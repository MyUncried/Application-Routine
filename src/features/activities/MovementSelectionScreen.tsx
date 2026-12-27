import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementCatalogueList } from "@/features/activities/MovementCatalogueList";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import { MovementCounterToggles } from "@/features/activities/MovementCounterToggles";
import { SelectedMovementCard } from "@/features/activities/SelectedMovementCard";
import { requestFilterSheet } from "@/features/activities/filterSheetRelay";
import {
  sameMovementSummary,
  toggledMovementCounter,
  type MovementCatalogueSummary,
  type MovementCounter,
} from "@/features/activities/movementCatalogueCounters";
import {
  countActiveFilters,
  EMPTY_MOVEMENT_FILTERS,
  visibleMovementItems,
  type MovementCatalogueFilters,
} from "@/features/activities/movementCatalogueView";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { clearMovementsPinnedForSelection, movementsPinnedForSelection } from "@/features/sessions/formatCatalogueSelection";
import { PINNED_ZONE_MAX_RATIO } from "@/features/sessions/FormatModelScreen";
import { handMovementsToComposition, handMovementsToFormat, movementsInSession } from "@/features/sessions/movementExercises";
import { strings } from "@/shared/i18n";
import { catalogueColors, CONTEXT_ZONE_GEOMETRY, countLabel } from "@/shared/ui/catalogueContext";
import { FilterCommand } from "@/shared/ui/CatalogueCommands";
import { CatalogueContextZone } from "@/shared/ui/CatalogueContextZone";
import { FINAL_ACTION_BUTTON_HEIGHT } from "@/shared/ui/finalAction";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { ContextBand, FixedHeader, ScreenShell } from "@/shared/ui/ScreenShell";
import { colors, spacing, type } from "@/shared/ui/tokens";
import { FadeView } from "@/shared/ui/Fade";

/**
 * PRE-9 A.2 (ARB-22a : « La sélection des Mouvements réutilise le parcours existant du Catalogue ;
 * les Mouvements choisis deviennent des Exercices configurés dans la Séance » ; Q6 ; D-449) —
 * « Utiliser un mouvement existant » depuis la Composition. Remplace, pour la Composition, la
 * sélection des anciennes définitions du Catalogue, qui n'y est plus atteignable. [PRE-9 A.3 du
 * 04/11/2026 : cette sélection et les définitions elles-mêmes sont supprimées.]
 * [01/11/2026 — ordre de Hermann, ch13 CE-T03-08 « Menu Créer — état cible » : l'entrée « Utiliser un
 * mouvement existant » est retirée du menu Créer ; cet écran n'est plus atteint depuis la
 * Composition. Conservé sans suppression (aucune demande de retrait de l'écran).]
 * [Recette iPhone du 01/11/2026 (m11-menu, Hermann : « il faut intégrer de nouveau l'option du menu
 * « utiliser un mouvement existant » ») : entrée rétablie, 2e du menu Créer ; cet écran est de nouveau
 * atteint depuis la Composition.]
 *
 * Réutilise sans les recopier : la liste du Catalogue des Mouvements (`MovementCatalogueList`, en
 * mode sélection : piles, Niveaux, recherche, filtres, Mouvements actifs seuls), la recherche et la
 * commande Filtrer de la zone de contexte du Catalogue (`CatalogueCommands`, `MovementFilterSheet`),
 * la barre Annuler / Ajouter de l'ancienne sélection (zone d'action principale, D-444). Aucun
 * Mouvement n'est créé ni modifié.
 *
 * « Ajouter » relit le Catalogue : les Mouvements choisis, encore actifs, sont remis à la
 * Composition dans l'ordre de présentation du Catalogue (même règle que l'ancienne sélection :
 * jamais l'ordre des touchers, V2-CAT-01 plan §4.4) ; la Composition en fait des Exercices insérés
 * selon ARB-07, puis ouvre leurs paramètres (`useMovementExerciseIntake`).
 *
 * Recette iPhone CAT.1 du 30/10/2026, constat a) (Hermann : « Réutiliser le contenu et format de la
 * zone de contexte du catalogue des mouvements, sans le bouton "Créer" ») : la bande reprend la zone
 * de contexte du Catalogue des Mouvements (`CatalogueContextZone`, mêmes marges) — « N familles ·
 * N mouvements » (mêmes compteurs activables), Rechercher, Filtre, Tri (indisponible, comme au
 * Catalogue), « N résultats » en état filtré — sans Créer. Les piles dont un Mouvement déjà utilisé
 * est masqué s'ouvrent dépliées (`MovementCatalogueList`, `pilesHidingIds`).
 */
/** `inSheet` (essai du 04/11/2026) : présenté en feuille native iOS — pas de marge de zone sûre en haut. */
export function MovementSelectionScreen({ inSheet = false }: { readonly inSheet?: boolean } = {}) {
  const router = useRouter();
  /**
   * PRE-9 C.3 (référence Formats du 02/11/2026 §7.1 à §7.3) : modale du Catalogue ouverte par un
   * questionnaire ou un récapitulatif de Format (`purpose`) — sélection multiple des mouvements de la
   * boucle et du buy-in (« Mouvement du buy-in » ; [unique pour le buy-in — remplacé le 08/11/2026]) ; le champ Rechercher reprend le texte
   * déjà saisi (`query`). [C.2 du 01/11 : carte « Exercice » de « Créer » (`single`, `then`) — retirée
   * le 02/11/2026 avec la grille.]
   */
  const params = useLocalSearchParams<{ purpose?: string; query?: string }>();
  const purpose = params.purpose === "format-loop" ? "LOOP" : params.purpose === "format-buy-in" ? "BUY_IN" : null;
  // Recette du 11/12/2026 (Hermann : « Il n'est plus possible d'ajouter plusieurs exercices en Buy-In sur un For Time (vérifier avec
  // les autres formats concernés) ») : sélection multiple aussi pour le buy-in (For time, AMRAP), conformément à la recette du
  // 08/11/2026 (« Il faut retirer la limite d'un exercice […] ») et au registre ch07. [Choix unique du buy-in (02/11/2026) — remplacé
  // le 08/11/2026, resté ici et visible depuis D-645 (03/12/2026).]
  const single = false;
  const actionZone = usePrimaryActionZone();
  const service = useActivityDefinitionService();
  const catalogue = useMemo(() => service.movementCatalogue, [service]);
  const tCatalogue = strings.screens.movement.catalogue;
  const tSelection = strings.screens.activities.selection;
  const [query, setQuery] = useState(typeof params.query === "string" ? params.query : "");
  const [filters, setFilters] = useState<MovementCatalogueFilters>(EMPTY_MOVEMENT_FILTERS);
  const [filterLabels, setFilterLabels] = useState<readonly string[]>([]);
  // Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des mouvements : Filtres ») : même
  // feuille native iOS que dans le Catalogue (même composant, cohérence), route `selection-filters` du parcours de
  // création. [Modale React Native rendue ici — remplacée.]
  const openFilters = () => {
    requestFilterSheet({
      kind: "movements",
      filters,
      onApply: (next, labels) => {
        setFilters(next);
        setFilterLabels(labels);
      },
    });
    router.push("/selection-filters");
  };
  /**
   * Recette du 04/12/2026 (cf2-modifier-mvts, Hermann : « à la modification de la liste des mouvements déjà sélectionnés dans un format,
   * la modale du catalogue doit s'afficher avec les mouvements déjà sélectionnés en première position, figés, la liste leur passe
   * dessous. Si on désélectionne un mouvement, il sort de la liste figée ; sélectionner un ou plusieurs mouvements le/les place en
   * position figée ») : « + Modifier » d'un format déplié en place remet les mouvements de la section (`markMovementsPinnedForSelection`)
   * — même comportement que le catalogue du format en modification (D-572, Formats § 9.9) : sélection initiale, zone figée des
   * mouvements sélectionnés dans l'ordre de la sélection, liste dessous sans eux (`excludedIds`). [Hors modification : inchangé —
   * remplacé le 07/12/2026, voir `pinning`.]
   */
  const [pinnedAtOpening] = useState(() => (purpose !== null ? movementsPinnedForSelection() : null));
  useEffect(() => clearMovementsPinnedForSelection(), []);
  /**
   * Recette iPhone du 04/12/2026 (cf2-modifier-mvts, Hermann) — modale ouverte depuis un format (`purpose`) seulement :
   * - « la carte des mouvements du catalogue est à un ancien format (uniquement pour les format, c'est ok pour l'exercice libre) » :
   *   cartes de la liste = carte partagée « Mouvement sélectionné » (`SelectedMovementCard`, `appearance: "SELECTED_MOVEMENT"`),
   *   celle des mouvements figés ;
   * - « Cliquer sur la photo doit faire apparaître la fiche du mouvement » : photo d'une carte figée ou de la liste → Fiche du
   *   mouvement (`/movement-sheet`), même chemin que le catalogue d'un format et l'exercice libre ;
   * - « Il faut retirer le bouton d'action Annuler en bas de l'écran, car il existe déjà la croix en haut de la modale » : seule la
   *   croix ferme. Hors format (« Utiliser un mouvement existant » de la Composition) : inchangé.
   */
  const fromFormat = purpose !== null;
  // Recette du 07/12/2026 (cf2-modifier-mvts v4, Hermann : « Les mouvements sont figés lors d'une modification, mais ne le sont pas à
  // la première sélection, ils doivent l'être aussi lors de la première sélection. ») : depuis un format, zone figée et liste sans les
  // sélectionnés aussi à la première sélection (« + Ajouter », aucun mouvement remis), même composant qu'en modification.
  // [Mouvements remis par « + Modifier » (`replacing`) seuls — remplacé le 07/12/2026.]
  const pinning = fromFormat;
  const openMovementSheet = (movementId: string) => router.push({ pathname: "/movement-sheet", params: { movementId } });
  const { height: windowHeight } = useWindowDimensions();
  const [selected, setSelected] = useState<ReadonlyMap<string, Movement>>(new Map());
  // En modification, Catalogue relu une fois : mouvements de la section sélectionnés à l'ouverture (dans leur ordre), Niveaux des
  // cartes figées (comme la liste).
  // Recette iPhone du 04/12/2026 (cf2-modifier-mvts, Hermann : « Appuyer sur un autre mouvement : il se positionne en dernière
  // position des mouvements sélectionnés puis disparait » ; « Désélectionner un mouvement sélectionné ne le fait pas retourner dans
  // le catalogue, il se resélectionne automatiquement ») : les deux constats reviennent à la sélection de l'ouverture réimposée
  // après un toucher. Elle n'est donc posée qu'une fois (`seededRef`), sans écraser les touchers déjà faits ; une nouvelle lecture
  // du Catalogue ne met plus à jour que les Niveaux des cartes figées. [Chaque lecture réimposait la sélection de l'ouverture
  // (`setSelected(new Map(pinnedAtOpening…))`) — remplacé le 04/12/2026.]
  const seededRef = useRef(false);
  const [catalogueEntries, setCatalogueEntries] = useState<readonly MovementCatalogueEntry[]>([]);
  useEffect(() => {
    if (!pinning || catalogue === null) return undefined;
    let cancelled = false;
    catalogue.listEntries().then(
      (entries) => {
        if (cancelled) return;
        setCatalogueEntries(entries);
        if (seededRef.current) return;
        seededRef.current = true;
        const byId = new Map(entries.map((entry) => [entry.movement.id, entry.movement] as const));
        const openingIds = pinnedAtOpening ?? [];
        const opening = openingIds.flatMap((id) => (byId.has(id) ? [[id, byId.get(id)!] as const] : []));
        // Touchers faits avant la lecture (liste déjà affichée) : gardés, après les mouvements de l'ouverture.
        setSelected((current) => new Map([...opening, ...[...current].filter(([id]) => !openingIds.includes(id))]));
      },
      (error: unknown) => console.error("Le catalogue des mouvements n'a pas pu être lu.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [catalogue, pinnedAtOpening, pinning]);
  const [isAdding, setIsAdding] = useState(false);
  const [inSessionIds] = useState(movementsInSession);
  const [counter, setCounter] = useState<MovementCounter | null>(null);
  const [summary, setSummary] = useState<MovementCatalogueSummary | null>(null);
  const handleSummary = useCallback((next: MovementCatalogueSummary | null) => {
    setSummary((current) => (sameMovementSummary(current, next) ? current : next));
  }, []);
  const tContext = strings.screens.catalogueContext;
  const results =
    countActiveFilters(filters) === 0
      ? null
      : summary !== null
        ? countLabel(summary.displayed, { one: tContext.resultsOne, many: tContext.resultsMany })
        : "";
  const addingRef = useRef(false);

  const filterSummary =
    filterLabels.length === 0
      ? null
      : filterLabels.length === 1
        ? filterLabels[0]!
        : fillTemplate(tCatalogue.filters.activeSummary, { count: String(filterLabels.length) });
  const selectedIds = useMemo(() => new Set(selected.keys()), [selected]);
  // Règle « Performance des listes » (Hermann, 27/12/2026, règle 6) : entrées indexées une fois par lecture (même résultat que `find`).
  // La lecture de l'écran, celle de la liste et celle d'« Ajouter » sont une même lecture, gardée jusqu'à la prochaine écriture
  // (`MovementCatalogueService.listEntries`). Classe D.
  const entriesById = useMemo(() => {
    const byId = new Map<string, MovementCatalogueEntry>();
    for (const entry of catalogueEntries) if (!byId.has(entry.movement.id)) byId.set(entry.movement.id, entry);
    return byId;
  }, [catalogueEntries]);
  const pinnedEntries = useMemo(
    () =>
      pinning
        ? [...selected.values()].map(
            (movement) => entriesById.get(movement.id) ?? { movement, level: null, exerciseCount: 0, archived: false },
          )
        : [],
    [entriesById, pinning, selected],
  );

  function toggle(movement: Movement) {
    setSelected((current) => {
      const next = new Map(single ? [...current].filter(([id]) => id === movement.id) : current);
      if (next.has(movement.id)) next.delete(movement.id);
      else next.set(movement.id, movement);
      return next;
    });
  }

  async function add() {
    if (addingRef.current || selected.size === 0 || catalogue === null) return;
    addingRef.current = true;
    setIsAdding(true);
    try {
      const entries = await catalogue.listEntries();
      // Ordre de présentation du Catalogue, sans recherche ni filtre ; Mouvements actifs seuls (Q6).
      const ordered = visibleMovementItems(entries, "", EMPTY_MOVEMENT_FILTERS)
        .flatMap((item) => (item.kind === "PILE" ? item.members : [item.entry]))
        .filter((entry) => !entry.archived && selected.has(entry.movement.id))
        .map((entry) => entry.movement);
      if (purpose !== null) handMovementsToFormat(ordered, purpose);
      else handMovementsToComposition(ordered);
      router.back();
    } catch (error) {
      console.error("Le catalogue des mouvements n'a pas pu être relu.", error);
      addingRef.current = false;
      setIsAdding(false);
    }
  }

  const count = selected.size;
  const addLabel =
    count > 0
      ? `${tSelection.addAction} ${count} ${count === 1 ? strings.screens.sessions.card.activitySingular : strings.screens.sessions.card.activityPlural}`
      : tSelection.addAction;

  // D-501 révisée (Hermann, 08/11/2026 : « la modale "Catalogue des mouvements" ouverte depuis la Composition (fond blanc et
  // bande lilas à remplacer par les couleurs du catalogue des mouvements) ») : fond, zone de contexte et fondu du bas aux
  // couleurs du Catalogue des mouvements. [Avant : fond blanc et bande `colors.contextBand` (lilas) — remplacé.]
  const palette = catalogueColors("movements");

  return (
    <ScreenShell backgroundColor={palette.background}>
      {/* Lot 51 (cf2-modifier-mvts) : en-tête et zone de contexte jamais comprimés quand la hauteur disponible diminue. */}
      <View style={styles.top} testID="movement-selection-top">
      <FixedHeader
        title={purpose === "BUY_IN" ? strings.screens.formatModel.buyInPickerTitle : strings.screens.activities.addToSession.existingActivity}
        onBack={() => router.back()}
        backAccessibilityLabel={tSelection.backAccessibilityLabel}
        {...(inSheet ? { topInset: 0, centeredTitle: true } : {})}
      />
      <ContextBand color={palette.context} padding={{ top: CONTEXT_ZONE_GEOMETRY.paddingTop, bottom: CONTEXT_ZONE_GEOMETRY.paddingBottom }}>
        <CatalogueContextZone
          summary={
            summary !== null ? (
              <MovementCounterToggles
                summary={summary}
                active={counter}
                onToggle={(touched) => setCounter((current) => toggledMovementCounter(current, touched))}
            />
            ) : null
          }
          results={results}
          search={{
            value: query,
            onChangeText: setQuery,
            placeholder: tCatalogue.searchPlaceholder,
            accessibilityLabel: tCatalogue.searchAccessibilityLabel,
            clearLabel: tCatalogue.searchClear,
            testID: "movement-selection-search",
          }}
          sortLabel={strings.screens.sessions.sortAction}
          filter={
            <FilterCommand
              label={strings.screens.sessions.filterAction}
              title={tCatalogue.filters.command}
              summary={filterSummary}
              clearLabel={tCatalogue.filters.clearAccessibility}
              editLabel={tCatalogue.filters.editAccessibility}
              onOpen={openFilters}
              onClear={() => {
                setFilters(EMPTY_MOVEMENT_FILTERS);
                setFilterLabels([]);
              }}
              testID="movement-selection-filter"
            />
          }
        />
      </ContextBand>
      </View>

      <View style={styles.body} testID="movement-selection-body">
      {/* Lot 51 du 06/12/2026 (cf2-modifier-mvts, KO, Hermann : « Appuyer sur Rechercher déplace les cartes figées vers le haut, idem
          après avoir appuyé sur filtrer », capture : cartes figées sur le titre et la recherche) : zone figée dans le corps de l'écran,
          qui la découpe — elle ne peut plus passer sur l'en-tête ni sur la zone de contexte quand la hauteur disponible diminue
          (clavier, feuille des filtres). [Zone figée sœur de l'en-tête et du corps — remplacé.] */}
      {pinnedEntries.length > 0 ? (
        <FadeView style={[styles.pinnedZone, { maxHeight: windowHeight * PINNED_ZONE_MAX_RATIO }]} testID="movement-selection-pinned">
          <ScrollView style={styles.pinnedScroll} contentContainerStyle={styles.pinnedContent} keyboardShouldPersistTaps="handled" testID="movement-selection-pinned-scroll">
            {pinnedEntries.map((entry) => (
              <SelectedMovementCard
                key={entry.movement.id}
                movement={entry.movement}
                levelRank={entry.level?.rank ?? null}
                selected
                onPress={() => toggle(entry.movement)}
                onPhotoPress={() => openMovementSheet(entry.movement.id)}
                testID={`movement-selection-pinned-${entry.movement.id}`}
              />
            ))}
          </ScrollView>
        </FadeView>
      ) : null}

        <MovementCatalogueList
          reloadToken={0}
          query={query}
          filters={filters}
          counter={counter}
          onSummaryChange={handleSummary}
          onOpenMovement={() => undefined}
          onCreateVariant={() => undefined}
          {...(pinning ? { excludedIds: selectedIds } : {})}
          selection={{
            selectedIds,
            inSessionIds,
            onToggle: toggle,
            bottomInset: actionZone.scrollReserve,
            ...(fromFormat ? { appearance: "SELECTED_MOVEMENT" as const, onPhotoPress: openMovementSheet } : {}),
          }}
        />
      </View>

      <PrimaryActionZone
        onContentHeightChange={actionZone.onContentHeightChange}
        background={palette.background}
        contentStyle={styles.bottomAction}
        testID="movement-selection-bottom-action"
      >
        {/* Recette du 04/12/2026 (cf2-modifier-mvts) : depuis un format, plus d'Annuler — la croix du haut ferme la modale. */}
        {fromFormat ? null : (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={tSelection.cancelAccessibilityLabel}
            style={styles.cancelAction}
            testID="movement-selection-cancel"
          >
            <Text style={styles.cancelLabel}>{tSelection.cancelAccessibilityLabel}</Text>
          </Pressable>
        )}
        <PrimaryActionButton
          label={addLabel}
          onPress={() => {
            void add();
          }}
          disabled={count === 0 || isAdding}
          style={styles.addAction}
          testID="movement-selection-add"
          labelTestID="movement-selection-add-label"
        />
      </PrimaryActionZone>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
  },
  pinnedZone: { flexShrink: 0 },
  top: { flexShrink: 0 },
  // Zone figée (D-572) : même retrait et même écart que dans le catalogue du format en modification.
  pinnedScroll: { flexGrow: 0 },
  pinnedContent: { marginHorizontal: 16, gap: 8, paddingTop: 4, paddingBottom: 8 },
  bottomAction: {
    flexDirection: "row",
    gap: spacing[12],
  },
  cancelAction: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: FINAL_ACTION_BUTTON_HEIGHT,
    borderRadius: 24,
    backgroundColor: colors.dialogNeutralActionBackground,
  },
  cancelLabel: {
    ...type.button,
    color: colors.dialogNeutralActionText,
  },
  addAction: {
    flex: 1,
  },
});
