import { useFocusEffect, useRouter } from "expo-router";
import { memo, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { validateForSave, type ExecutionParameters } from "@/domain/activities/ExecutionParameters";
import type { Movement } from "@/domain/activities/Movement";
import { rankMovements } from "@/domain/activities/movementSuggestion";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { ExecutionParametersSheet, FREE_FADE_LAYERS, SHEET_HEADER_NEUTRAL } from "@/features/activities/ExecutionParametersSheet";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import { MOVEMENT_FREE_EXERCISE_CONTEXT } from "@/features/activities/MovementScreen";
import { requestFilterSheet } from "@/features/activities/filterSheetRelay";
import { EMPTY_MOVEMENT_FILTERS, visibleMovementItems, type MovementCatalogueFilters } from "@/features/activities/movementCatalogueView";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SelectedMovementCard } from "@/features/activities/SelectedMovementCard";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { withoutPinned } from "@/features/sessions/formatCatalogueSelection";
import { PINNED_ZONE_MAX_RATIO } from "@/features/sessions/FormatModelScreen";
import {
  exerciseOfMovement,
  FREE_EXERCISE_RECOVERY_SECONDS,
  handFreeExerciseToComposition,
  handFreeExercisesToComposition,
  takeMovementHandedToFreeExercise,
} from "@/features/sessions/movementExercises";
import { DOMAIN_DEFAULTS, GPS_NOTICE_DURATION_MS, profileDefaultsOf } from "@/features/sessions/useMovementExerciseIntake";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { strings } from "@/shared/i18n";
import { CommandCircle, FilterCommand } from "@/shared/ui/CatalogueCommands";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { ModalHeader } from "@/shared/ui/ModalHeaderActions";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { FadeOnKeyChange, FadePressable, FadeText, FadeView } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { SearchMotionItem, SearchMotionProvider, useSearchListMotion } from "@/shared/ui/searchListMotion";

/**
 * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10 ; registre ch07 D-571 (2) et D-573 (5) de la branche de documentation) —
 * création d'un exercice libre : Créer un exercice → carte « Libre » → écran « Exercice libre — Choix du mouvement » (Figma
 * `13259:25991`) → page « Exercice libre » (Figma « Exercice libre — Modale de type format » `13269:26160`), dans la même feuille native
 * que la modale « Créer un exercice » (D-605, comme un format).
 *
 * - Choix du mouvement : coque du format (zone colorée grise, titre centré « Exercice libre », accroche), recherche, Filtrer, Trier
 *   (inactif, comme au catalogue des formats), Replier / déplier les piles, catalogue des mouvements ; un seul mouvement [plusieurs
 *   mouvements, tous posés ensemble — remplacé le 11/12/2026, recette de Hermann] ; ✓ inactif
 *   tant qu'aucun mouvement n'est choisi. Pas de « + Créer un mouvement » : un nom inexistant validé (touche Entrée du clavier) ouvre la
 *   fiche de création avec ce nom, comportement actuel de la création ; le mouvement enregistré revient ici et ouvre la page.
 * - Page : la feuille « Paramètres d'exécution » de l'exercice libre (`freeFormat`), rendue dans l'écran (`presentation="page"`) :
 *   mêmes champs et règles, aucun second stockage. « Changer » et Retour ramènent au choix du mouvement ; ✓ remet l'exercice à la
 *   Composition (`handFreeExerciseToComposition`) et retire les modales de création.
 *
 * Une fois créé, l'exercice se modifie depuis la Composition par la modale « Paramètres d'exécution » allégée commune.
 */
export function FreeExerciseScreen({ onClose, onDone }: { readonly onClose: () => void; readonly onDone: () => void }) {
  const router = useRouter();
  const service = useActivityDefinitionService();
  const profileService = useContext(ProfileServiceContext);
  const t = strings.executionParameters.sheet;
  const tFormat = strings.screens.formatModel;
  const tCatalogue = strings.screens.movement.catalogue;

  const [defaults, setDefaults] = useState(DOMAIN_DEFAULTS);
  // Lot 1 Distance / GPS (D-658) : message temporaire de la bascule GPS.
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (profileService === null || profileService === undefined) return undefined;
    profileService.getProfile().then(
      (profile) => {
        if (cancelled) return;
        setDefaults(profileDefaultsOf(profile));
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [profileService]);

  const [entries, setEntries] = useState<readonly MovementCatalogueEntry[]>([]);
  // Recette iPhone du 26/11/2026 (après-midi) : relecture du catalogue après la création d'un mouvement (il y figure au retour).
  const [catalogueVersion, setCatalogueVersion] = useState(0);
  useEffect(() => {
    const catalogue = service.movementCatalogue ?? null;
    if (catalogue === null) return undefined;
    let cancelled = false;
    catalogue.listEntries().then(
      (found) => {
        if (!cancelled) setEntries(found);
      },
      (error: unknown) => console.error("Les mouvements n'ont pas pu être lus.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [service, catalogueVersion]);

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<MovementCatalogueFilters>(EMPTY_MOVEMENT_FILTERS);
  const [filterLabels, setFilterLabels] = useState<readonly string[]>([]);
  const [collapsedPiles, setCollapsedPiles] = useState<ReadonlySet<string>>(new Set());
  const [pilesCollapsed, setPilesCollapsed] = useState(false);
  /**
   * Recette du 11/12/2026 (Hermann : « Il faut pouvoir apposer plusieurs cartes d'exercice en une fois sur une séance, donc sélectionner
   * plusieurs exercices de la page du catalogue, et que toutes les cartes soient posées sur la séance. ») : mouvements choisis, dans
   * l'ordre des touchers (comme la zone figée du catalogue d'un format, D-572). [Un seul mouvement (`chosen`) — remplacé le 11/12/2026.]
   */
  const [chosen, setChosen] = useState<readonly MovementCatalogueEntry[]>([]);
  const chosenIds = useMemo(() => new Set(chosen.map((entry) => entry.movement.id)), [chosen]);
  const toggleChosen = useCallback(
    (entry: MovementCatalogueEntry) =>
      setChosen((current) =>
        current.some((candidate) => candidate.movement.id === entry.movement.id)
          ? current.filter((candidate) => candidate.movement.id !== entry.movement.id)
          : [...current, entry],
      ),
    [],
  );
  const [page, setPage] = useState<{ readonly movement: Movement; readonly levelRank: number | null; readonly id: number } | null>(null);
  const pageCount = useRef(0);
  const recoveryRef = useRef(FREE_EXERCISE_RECOVERY_SECONDS);

  // Règle « Performance des listes » (Hermann, 27/12/2026, règles 8 et 13) : la saisie s'affiche aussitôt ; la liste suit la recherche
  // en différé (`useDeferredValue`), sans bloquer la frappe. Résultat identique une fois la saisie rendue. Classe D.
  const listedQuery = useDeferredValue(query);
  const items = useMemo(() => visibleMovementItems(entries, listedQuery, filters), [entries, listedQuery, filters]);
  // Recette iPhone du 26/11/2026 (après-midi), Hermann : « Le mouvement doit être en première ligne et figé par rapport au
  // défilement du catalogue, comme pour les autres formats. » — patron de la zone figée du catalogue des formats en modification
  // (D-572, `FormatModelScreen`) : le mouvement choisi est figé sous la recherche, en état sélectionné, sans recherche ni filtre ;
  // la liste dessous ne le montre plus ; le toucher le désélectionne (il revient dans la liste).
  const pinnedEntries = useMemo(
    () => {
      // Règle 6 du 27/12/2026 : recherche par `Map` (même résultat que `find`).
      const byId = new Map<string, MovementCatalogueEntry>();
      for (const entry of entries) if (!byId.has(entry.movement.id)) byId.set(entry.movement.id, entry);
      return chosen.map((picked) => byId.get(picked.movement.id) ?? picked);
    },
    [chosen, entries],
  );
  const listedItems = useMemo(() => (chosen.length === 0 ? items : withoutPinned(items, chosenIds)), [chosen.length, chosenIds, items]);
  // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres
  // remontent ») : filtres — fondu de toute la liste ; recherche — hors de la clé, cartes animées une par une (`SearchMotionItem`).
  // [Recherche dans la clé — remplacé.]
  const listKey = listContentKey({ filters });
  const searchIds = useMemo(() => listedItems.map((item) => item.key), [listedItems]);
  const searchMotion = useSearchListMotion({ query: listedQuery, contentKey: listKey, ids: searchIds });
  const windowHeight = useWindowDimensions().height;
  // Recette iPhone du 27/11/2026 (matin) : réserve de la zone d'action « Ajouter ce mouvement » en fin de liste.
  const actionZone = usePrimaryActionZone();
  // Recette iPhone du 26/11/2026 (après-midi), Hermann : fiche « Tester » trouvée pour « T » et « Te », pas pour « Tes ». La
  // recherche la trouve (`rankMovements`, début de mot) ; la liste, défilée plus bas pendant « T » / « Te », gardait sa position
  // sur une liste devenue courte et les résultats restaient hors de vue. Comme au catalogue des formats (recette du 05/11/2026,
  // s-fond), à chaque recherche ou filtre la liste repart de son début, juste sous la zone de recherche.
  const listRef = useRef<ScrollView>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ y: 0, animated: false });
  }, [listedQuery, filters]);
  const filterSummary =
    filterLabels.length === 0 ? null : filterLabels.length === 1 ? filterLabels[0]! : fillTemplate(tCatalogue.filters.activeSummary, { count: String(filterLabels.length) });

  // Recette du 04/12/2026 (Hermann, remarque b et cf2-poser-format : « après la sélection l'ancienne modale de définition des paramètres
  // d'exécution apparaît au lieu de poser le format déplié sur la composition de séance ») : comme un format (D-645), le mouvement choisi
  // est remis à la Composition, qui pose l'exercice libre en bas, déjà déplié ; les modales de création se retirent. Remarque m : aucune
  // Récupération par défaut (trait, non bloquant). [Page « Exercice libre » de réglage avant la pose (`setPage`, Récupération 30″) —
  // remplacée le 04/12/2026.]
  // Recette du 11/12/2026 : tous les mouvements choisis sont remis ensemble, dans l'ordre de la sélection.
  const openPage = useCallback(
    (movements: readonly Movement[]) => {
      Keyboard.dismiss();
      handFreeExercisesToComposition(
        movements.map((movement) => ({
          movement,
          parameters: exerciseOfMovement(movement, "free-page", defaults, true).executionParameters,
          recoverySeconds: null,
        })),
      );
      onDone();
    },
    [defaults, onDone],
  );
  // Entrée sur un mouvement trouvé, ou mouvement créé : il rejoint la sélection, puis tous sont posés.
  const poseWith = useCallback(
    (target: MovementCatalogueEntry) => {
      const all = chosenIds.has(target.movement.id) ? chosen : [...chosen, target];
      setChosen(all);
      openPage(all.map((entry) => entry.movement));
    },
    [chosen, chosenIds, openPage],
  );

  // Mouvement créé par la fiche de création (nom inexistant validé) : la page s'ouvre avec lui.
  useFocusEffect(
    useCallback(() => {
      const created = takeMovementHandedToFreeExercise();
      if (created === null) return;
      // Recette du 26/11/2026 (après-midi) : le mouvement créé est aussi le mouvement choisi — « Changer » le retrouve figé.
      // Recette du 11/12/2026 : il est posé avec les mouvements déjà choisis.
      setCatalogueVersion((version) => version + 1);
      poseWith({ movement: created, level: null, exerciseCount: 0, archived: false });
    }, [poseWith]),
  );

  // « Un nom inexistant validé crée le mouvement » : la touche Entrée sur un nom absent du catalogue ouvre la fiche de création avec
  // ce nom ; un nom existant choisit ce mouvement.
  // Recette iPhone du 30/11/2026 (constat F, Hermann : « exercice libre, rechercher un mouvement, sélectionner un mouvement
  // recherché : La fiche du mouvement s'ouvre, au lieu de valider la sélection et de venir sur la page des paramètres de l'exercice
  // libre. ») — cause retenue : la touche Entrée après une recherche partielle (« contrac », un seul résultat affiché) ouvrait la
  // fiche de création, le nom saisi n'étant pas exactement celui d'un mouvement. Désormais, Entrée valide le mouvement trouvé et ouvre
  // la page : nom exact, ou un seul mouvement dans les résultats. Sinon (aucun ou plusieurs résultats), la règle « un nom inexistant
  // validé crée le mouvement » reste : la fiche de création s'ouvre. [Nom exact : mouvement seulement choisi (sans la page) — remplacé.]
  const submitName = () => {
    const name = query.trim();
    if (name === "") return;
    const same = entries.find((entry) => !entry.archived && entry.movement.name.trim().toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"));
    // Recette iPhone du 01/12/2026 (r34-libre-recherche KO) : une recherche montre la pile entière d'un mouvement à variantes (b7-5,
    // `visibleMovementItems`) ; le « seul résultat » est le seul mouvement que la recherche trouve vraiment (`rankMovements`, même
    // règle que la liste), pas le nombre de cartes de la pile. [Cartes affichées comptées, pile comprise — remplacé le 01/12/2026.]
    // Résultats de la saisie exacte, même si la liste différée (27/12/2026) n'a pas encore suivi.
    const shown = (listedQuery === query ? items : visibleMovementItems(entries, query, filters)).flatMap((item) =>
      item.kind === "SINGLE" ? [item.entry] : item.members,
    );
    const matched = new Set(rankMovements(name, shown.map((entry) => entry.movement)).map((ranked) => ranked.id));
    const found = shown.filter((entry) => matched.has(entry.movement.id));
    const target = same ?? (found.length === 1 ? found[0]! : undefined);
    if (target !== undefined) {
      poseWith(target);
      return;
    }
    router.push({ pathname: "/movement", params: { context: MOVEMENT_FREE_EXERCISE_CONTEXT, name } });
  };

  // Règle « Performance des listes » (27/12/2026, règle 11) : carte mémoïsée, actions stables par identifiant.
  const openSheet = useCallback((movementId: string) => router.push({ pathname: "/movement-sheet", params: { movementId } }), [router]);
  const expandPile = useCallback(
    (pileKey: string) => setCollapsedPiles((current) => new Set([...current].filter((key) => key !== pileKey))),
    [],
  );

  if (page !== null) {
    const parameters = exerciseOfMovement(page.movement, "free-page", defaults, true).executionParameters;
    return (
      <View style={styles.root} testID="free-exercise-page">
        <ExecutionParametersSheet
          key={page.id}
          presentation="page"
          parent={parameters}
          baseline={null}
          profileSideRecoverySecondsDefault={defaults.sideRecoverySeconds}
          exerciseSignals="absent"
          // Nombre de phases fixé par la fiche du mouvement (D-573 point 6) ; durées modifiables.
          phaseStructureLocked
          nextPhaseId={page.movement.nextPhaseId}
          recovery={{
            seconds: FREE_EXERCISE_RECOVERY_SECONDS,
            onApply: (seconds) => {
              recoveryRef.current = seconds;
            },
          }}
          freeFormat
          // Lot 1 Distance / GPS (D-656 à D-659) : option Distance et mesure du résultat de l'exercice libre.
          distance={{ unitSystem: defaults.distanceUnitSystem, onNotice: setGpsNotice }}
          freeMovement={{
            movement: page.movement,
            levelRank: page.levelRank,
            // Recette iPhone du 01/12/2026 (constat j) : la photo de la carte ouvre la fiche du mouvement, comme dans un format.
            onPhotoPress: () => router.push({ pathname: "/movement-sheet", params: { movementId: page.movement.id } }),
          }}
          onChangeMovement={() => setPage(null)}
          movementName={page.movement.name}
          onApply={(applied: ExecutionParameters) => {
            const validated = validateForSave(applied, null);
            handFreeExerciseToComposition({
              movement: page.movement,
              parameters: validated.ok ? validated.value : applied,
              recoverySeconds: recoveryRef.current,
            });
            onDone();
          }}
          // Recette du 30/11/2026 (constat a) : croix de la page — ferme l'exercice libre sans l'ajouter. [Retour au choix — remplacé.]
          onCancel={onClose}
        />
        <View pointerEvents="box-none" style={styles.gpsNoticeAnchor}>
          <TransientNotification message={gpsNotice} onDismiss={() => setGpsNotice(null)} durationMs={GPS_NOTICE_DURATION_MS} testID="free-exercise-gps-notice" />
        </View>
      </View>
    );
  }

  // Recette iPhone du 01/12/2026 (r34-libre-recherche KO ; constat F du 29/11, Hermann : « rechercher un mouvement, sélectionner un
  // mouvement recherché : La fiche du mouvement s'ouvre, au lieu de valider la sélection et de venir sur la page des paramètres de
  // l'exercice libre. ») : pendant une recherche, toucher un résultat le choisit et ouvre la page — même effet que « Ajouter ce
  // mouvement » après un choix sans recherche. Sans recherche, le toucher choisit (ou retire) seulement, inchangé.
  // [Pendant une recherche, le toucher choisissait seulement (carte figée, catalogue resté ouvert) — remplacé le 01/12/2026.]
  // Recette du 11/12/2026 (sélection multiple) : pendant une recherche aussi, toucher un résultat l'ajoute à la sélection (carte figée)
  // sans poser, pour pouvoir en choisir d'autres. [Toucher pendant une recherche posait aussitôt le mouvement — remplacé le 11/12/2026.]
  const card = (entry: MovementCatalogueEntry, expandsPile?: string) => (
    <FreeExerciseCard
      key={entry.movement.id}
      entry={entry}
      selected={chosenIds.has(entry.movement.id)}
      expandsPile={expandsPile}
      onToggle={toggleChosen}
      onExpandPile={expandPile}
      onOpenSheet={openSheet}
    />
  );

  return (
    <View style={styles.root} testID="free-exercise-choice">
      {/* Recette iPhone du 26/11/2026 (soir), Hermann : « la liste la chevauche » (zone figée) ; recherche « ko » dès qu'il reste au
          plus deux résultats (« Tes », « bo », « rol », « etirement du m »…). Cause : dans une feuille native (`formSheet`),
          react-native-screens cherche une ScrollView par le chemin des PREMIERS sous-vues natives de l'écran et lui impose le cadre
          entier de la feuille (`RNSScreen.mm`, `applyFrameCorrectionForDescendantScrollView`). Fabric monte les enfants par zIndex
          croissant : depuis les zIndex de la zone de contexte, du fondu et de la recherche (8098288b), le premier enfant natif est la
          liste — tirée en haut de la feuille, ses premiers résultats passent sous la zone de contexte et la recherche — ou, avec un
          mouvement choisi, la ScrollView de la zone figée, étirée sur toute la hauteur et recouverte par la liste. Cette vue vide,
          non aplatie, est le premier enfant natif : aucune ScrollView n'est trouvée, chaque zone garde son cadre. */}
      <View collapsable={false} pointerEvents="none" style={styles.sheetScrollGuard} testID="free-exercise-sheet-scroll-guard" />
      <View style={[styles.context, { backgroundColor: SHEET_HEADER_NEUTRAL }]} testID="free-exercise-choice-context">
        <View style={styles.headerTop} />
        {/* Recette iPhone du 27/11/2026 (matin), Hermann : « Le bouton "valider" doit rester griser quand le catalogue est ouvert. » —
            ✓ toujours inactif sur le catalogue ; le mouvement passe à la page par « Ajouter ce mouvement » (zone d'action du bas).
            [✓ actif dès qu'un mouvement est choisi, ouvrant la page — remplacé le 27/11/2026.] */}
        <ModalHeader
          title={t.freeTitle}
          onCancel={onClose}
          cancelLabel={t.freeChooseCloseAccessibilityLabel}
          onValidate={() => undefined}
          validateEnabled={false}
          validateLabel={t.freeChooseValidateAccessibilityLabel}
          titleStyle={styles.title}
          testIDPrefix="free-exercise-choice"
        />
        <Text style={styles.tagline} testID="free-exercise-choice-tagline">
          {t.freeTagline}
        </Text>
      </View>
      <View pointerEvents="none" style={styles.fade}>
        {FREE_FADE_LAYERS.map((layer) => (
          <View key={layer.height} style={[styles.fadeLayer, { height: layer.height, opacity: layer.opacity, backgroundColor: SHEET_HEADER_NEUTRAL }]} />
        ))}
      </View>
      {/* Recette iPhone du 26/11/2026 : le catalogue défilait par-dessus la zone de contexte. Comme au catalogue des formats, la liste
          passe sous la zone de contexte et sous la recherche figée (fond blanc), et disparaît à leur bord. */}
      <View style={styles.searchBand} testID="free-exercise-search-zone">
      <View style={styles.searchZone}>
        <Text style={styles.sectionLabel}>{t.freeMovement}</Text>
        <View style={styles.commands}>
          <View style={styles.field}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={tFormat.searchPlaceholder}
              placeholderTextColor={SEARCH_PLACEHOLDER}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={submitName}
              style={[styles.searchInput, query.length > 0 ? styles.searchInputWithClear : styles.searchInputEmpty]}
              accessibilityLabel={tCatalogue.searchAccessibilityLabel}
              testID="free-exercise-search"
            />
            {query.length > 0 ? (
              <FadePressable
                onPress={() => setQuery("")}
                accessibilityRole="button"
                accessibilityLabel={tCatalogue.searchClear}
                hitSlop={8}
                style={styles.searchClear}
                testID="free-exercise-search-clear"
              >
                <KodjoIcon name="control-close" size={12} />
              </FadePressable>
            ) : null}
          </View>
          <FilterCommand
            label={strings.screens.sessions.filterAction}
            title={tCatalogue.filters.command}
            summary={filterSummary}
            clearLabel={tCatalogue.filters.clearAccessibility}
            editLabel={tCatalogue.filters.editAccessibility}
            onOpen={() => {
              requestFilterSheet({
                kind: "movements",
                filters,
                onApply: (next, labels) => {
                  setFilters(next);
                  setFilterLabels(labels);
                },
              });
              router.push("/catalogue-filters");
            }}
            onClear={() => {
              setFilters(EMPTY_MOVEMENT_FILTERS);
              setFilterLabels([]);
            }}
            testID="free-exercise-filter"
          />
          <CommandCircle label={strings.screens.sessions.sortAction} icon="sort" disabled testID="free-exercise-sort" />
          <Pressable
            onPress={() => {
              setCollapsedPiles(pilesCollapsed ? new Set() : new Set(items.flatMap((item) => (item.kind === "PILE" ? [item.key] : []))));
              setPilesCollapsed((value) => !value);
            }}
            accessibilityRole="button"
            accessibilityLabel={pilesCollapsed ? tFormat.expandPiles : tFormat.collapsePiles}
            accessibilityState={{ selected: pilesCollapsed }}
            hitSlop={5}
            style={[styles.pilesToggle, pilesCollapsed ? styles.pilesToggleOn : null]}
            testID="free-exercise-piles"
          >
            <View style={[styles.pilesGlyph, pilesCollapsed ? styles.pilesGlyphOn : null]} />
            <View style={[styles.pilesGlyph, pilesCollapsed ? styles.pilesGlyphOn : null]} />
            <View style={[styles.pilesGlyph, pilesCollapsed ? styles.pilesGlyphOn : null]} />
          </Pressable>
        </View>
      </View>
      </View>
      {/* Recette iPhone du 26/11/2026 (après-midi) : zone figée du mouvement choisi, sous la recherche — même patron et mêmes valeurs
          que la zone figée du catalogue des formats en modification (D-572) : fond blanc opaque, plafonnée à environ 40 % de la
          hauteur, mêmes retrait et écart que les cartes de la liste, marge sous la carte ; la liste défile dessous. */}
      {pinnedEntries.length > 0 ? (
        <FadeView style={[styles.pinnedZone, { maxHeight: windowHeight * PINNED_ZONE_MAX_RATIO }]} testID="free-exercise-pinned">
          <ScrollView style={styles.pinnedScroll} contentContainerStyle={styles.pinnedContent} keyboardShouldPersistTaps="handled" testID="free-exercise-pinned-scroll">
            {pinnedEntries.map((entry) => (
              <View key={entry.movement.id} style={styles.single}>
                <SelectedMovementCard
                  movement={entry.movement}
                  levelRank={entry.level?.rank ?? null}
                  selected
                  onPress={() => toggleChosen(entry)}
                  onPhotoPress={() => router.push({ pathname: "/movement-sheet", params: { movementId: entry.movement.id } })}
                  testID={`free-exercise-pinned-${entry.movement.id}`}
                />
              </View>
            ))}
          </ScrollView>
        </FadeView>
      ) : null}
      <ScrollView
        ref={listRef}
        style={styles.list}
        contentContainerStyle={[styles.listContent, { paddingBottom: actionZone.scrollReserve }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        testID="free-exercise-list"
      >
        {/* Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change à
            chaque fois. ») : recherche ou filtres changés — toute la liste est remplacée d'un seul fondu standard (`FadeOnKeyChange`, clé
            `listContentKey`), sans remontage. [Remplacement instantané — remplacé.] */}
        <FadeOnKeyChange remount={false} contentKey={listKey} style={styles.listFade} testID="free-exercise-list-fade">
        <SearchMotionProvider motion={searchMotion}>
        {listedQuery.trim().length > 0 && listedItems.length === 0 ? (
          <FadeText style={styles.noResult} testID="free-exercise-empty">
            {tFormat.noSearchResult}
          </FadeText>
        ) : null}
        {listedItems.map((item) => {
          if (item.kind === "SINGLE") {
            return (
              <SearchMotionItem key={item.key} style={styles.single}>
                {card(item.entry)}
              </SearchMotionItem>
            );
          }
          const collapsed = collapsedPiles.has(item.key);
          const top = item.members[0]!;
          return (
            <SearchMotionItem key={item.key} style={styles.family} testID={`free-exercise-family-${item.key}`}>
              {item.members.length > 1 ? (
                <Pressable
                  onPress={() =>
                    setCollapsedPiles((current) => {
                      const next = new Set(current);
                      if (next.has(item.key)) next.delete(item.key);
                      else next.add(item.key);
                      return next;
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={collapsed ? tFormat.expandPiles : tFormat.collapsePiles}
                  hitSlop={8}
                  style={styles.familyRail}
                  testID={`free-exercise-family-${item.key}-rail`}
                >
                  <View style={styles.familyRailLine} />
                </Pressable>
              ) : null}
              {collapsed
                ? // Pile repliée : la carte du dessus déplie la pile, sans changer le choix.
                  card(top, item.key)
                : item.members.map((entry) => card(entry))}
            </SearchMotionItem>
          );
        })}
        </SearchMotionProvider>
        </FadeOnKeyChange>
      </ScrollView>
      {/* Recette iPhone du 27/11/2026 (matin), Hermann : « Ajouter le bouton d'action en bas du catalogue "Ajouter ce mouvement". » —
          zone d'action partagée du catalogue des formats (`format-catalogue-add`) ; inactive tant qu'aucun mouvement n'est choisi ;
          valide le mouvement choisi et ouvre la page (le catalogue se referme).
          Réponse de Hermann du 27/11/2026 (lot 24, « sans mouvement choisi, remplacer le bouton grisé par "Fermer sans sélectionner" ? » :
          « Oui ») : sans choix, le bouton est actif, s'intitule « Fermer sans sélectionner » et ferme comme la croix (règle du catalogue
          des formats du 06/11/2026). [Bouton inactif sans choix — remplacé.] */}
      <PrimaryActionZone onContentHeightChange={actionZone.onContentHeightChange} testID="free-exercise-bottom-action">
        {/* Recette du 11/12/2026 : « Ajouter ces N mouvements » dès deux mouvements choisis ; tous sont posés ensemble. */}
        <PrimaryActionButton
          label={
            chosen.length === 0
              ? tFormat.closeWithoutSelecting
              : chosen.length === 1
                ? t.freeChooseAdd
                : fillTemplate(t.freeChooseAddMany, { count: String(chosen.length) })
          }
          onPress={() => {
            if (chosen.length === 0) onClose();
            else openPage(chosen.map((entry) => entry.movement));
          }}
          testID="free-exercise-add"
        />
      </PrimaryActionZone>
    </View>
  );
}

/** Valeurs du catalogue des formats (`FormatModelScreen`), mêmes écrans dans Figma. */
const PANEL = "#F9FAFC";
const LABEL = "#141414";
const SECTION = "#595E66";
const VALUE_COLOR = "#0508E5";
const SEARCH_PLACEHOLDER = "#B4B8C2";

/** Carte du catalogue de l'exercice libre (27/12/2026 : sortie de l'écran, mémoïsée ; rendu et touchers inchangés). */
const FreeExerciseCard = memo(function FreeExerciseCard({
  entry,
  selected,
  expandsPile,
  onToggle,
  onExpandPile,
  onOpenSheet,
}: {
  readonly entry: MovementCatalogueEntry;
  readonly selected: boolean;
  /** Carte du dessus d'une pile repliée : le toucher déplie la pile, sans changer le choix. */
  readonly expandsPile: string | undefined;
  readonly onToggle: (entry: MovementCatalogueEntry) => void;
  readonly onExpandPile: (pileKey: string) => void;
  readonly onOpenSheet: (movementId: string) => void;
}) {
  return (
    <SelectedMovementCard
      movement={entry.movement}
      levelRank={entry.level?.rank ?? null}
      selected={selected}
      // Plusieurs mouvements : toucher une carte l'ajoute à la sélection ; la toucher de nouveau la retire.
      onPress={expandsPile !== undefined ? () => onExpandPile(expandsPile) : () => onToggle(entry)}
      onPhotoPress={() => onOpenSheet(entry.movement.id)}
      testID={`free-exercise-card-${entry.movement.id}`}
    />
  );
});

const styles = StyleSheet.create({
  // Lot 1 Distance / GPS : message temporaire au-dessus de l'action finale de la page (Figma `13885:25006` : marges 24, bas à 84).
  gpsNoticeAnchor: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 96,
    height: 48,
  },
  root: { flex: 1, backgroundColor: "#FFFFFF", overflow: "hidden" },
  // Recette du 26/11/2026 (soir) : premier enfant natif sans ScrollView (voir le rendu) ; aucune place dans la mise en page.
  sheetScrollGuard: { height: 0 },
  // Zone de contexte, puis son fondu, puis la recherche figée, au-dessus de la liste qui défile dessous.
  context: { zIndex: 3 },
  // Place de la poignée de la feuille des paramètres : en-tête à la même hauteur que la page.
  headerTop: { height: 12 },
  title: { fontSize: 18 },
  // Accroche des modales de type format (Mali Medium Italic 14/20, #5C636E), comme la page.
  tagline: { fontFamily: "Mali_500Medium_Italic", fontSize: 14, lineHeight: 20, color: "#5C636E", textAlign: "center", paddingHorizontal: 8, paddingBottom: 8 },
  fade: { height: 12, marginBottom: -12, zIndex: 2 },
  fadeLayer: { position: "absolute", top: 0, left: 0, right: 0 },
  searchBand: { zIndex: 1, backgroundColor: "#FFFFFF" },
  searchZone: { marginHorizontal: 16, marginTop: 12, gap: 8, marginBottom: 8 },
  sectionLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: SECTION },
  commands: { flexDirection: "row", alignItems: "center", gap: 8 },
  field: { flex: 1, justifyContent: "center" },
  searchInput: { height: 44, borderRadius: 12, backgroundColor: PANEL, paddingHorizontal: 16, fontFamily: "Inter_400Regular", fontSize: 16, color: LABEL },
  searchInputEmpty: { fontSize: 14 },
  searchInputWithClear: { paddingRight: 36 },
  searchClear: { position: "absolute", right: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: "#DDE0E6", alignItems: "center", justifyContent: "center" },
  pilesToggle: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: "#C9CDD6", alignItems: "center", justifyContent: "center", gap: 2 },
  pilesToggleOn: { borderColor: VALUE_COLOR },
  pilesGlyph: { width: 14, height: 3, borderRadius: 1.5, borderWidth: 1, borderColor: "#7A7F8C" },
  pilesGlyphOn: { borderColor: VALUE_COLOR },
  // Recette du 26/11/2026 (après-midi) : zone figée du mouvement choisi, valeurs de `FormatModelScreen` (D-572 : `pinnedZone`,
  // `pinnedScroll`, `pinnedContent`, marge de 8 sous la dernière carte).
  pinnedZone: { backgroundColor: "#FFFFFF" },
  pinnedScroll: { flexGrow: 0 },
  pinnedContent: { marginHorizontal: 16, gap: 8, paddingTop: 4, paddingBottom: 8 },
  list: { flex: 1, overflow: "hidden" },
  listContent: { gap: 8, paddingTop: 4, paddingHorizontal: 16, paddingBottom: 24 },
  /** Fondu commun de la liste (27/12/2026) : même écart entre cartes que la liste. */
  listFade: { gap: 8 },
  noResult: { paddingHorizontal: 4, paddingVertical: 4, fontFamily: "Inter_400Regular", fontSize: 13, color: LABEL },
  single: { paddingLeft: 8 },
  family: { gap: 8, paddingLeft: 8 },
  familyRail: { position: "absolute", left: -6, top: 26, bottom: 26, width: 16, alignItems: "center", zIndex: 1 },
  familyRailLine: { width: 2, flex: 1, borderRadius: 1, backgroundColor: "#B9BDF5" },
});
