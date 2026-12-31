import type { MovementGesturalFamily } from "@/domain/activities/Movement";
import { useRouter } from "expo-router";
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { listAssignableBodyZones } from "@/domain/body-zones/BodyZone";
import type { MovementClassification } from "@/domain/catalogue/catalogueFilters";
import { movementSpecialtyIds } from "@/domain/catalogue/dimensionReferentials";
import { formatLocalDate, parseLocalDate, type Routine } from "@/domain/planning/Routine";
import { requestFilterSheet } from "@/features/activities/filterSheetRelay";
import { TWO_LINE_CONTEXT_HEIGHT, TwoLineCatalogueContext } from "@/features/activities/MovementCatalogueContext";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import {
  routineDimensionGroups,
  routineDimensionMenu,
  routineDimensionPills,
  routineDimensionSelection,
  toggledSelection,
  withRoutineDimension,
  type DimensionReferentials,
  type DimensionTexts,
  type RoutineDimension,
} from "@/features/catalogue/catalogueDimensionMenus";
import { importedMovementClassifications } from "@/features/catalogue/importedMovements";
import { creationDateParts, matchesJournalQuery, routineLastDate, routineTitle } from "@/features/planning/journal";
import { JournalRoutineCard } from "@/features/planning/JournalRoutineCard";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import {
  effectiveSessionFilters,
  classificationKey,
  countActiveSessionFilters,
  EMPTY_SESSION_FILTERS,
  matchesRoutineFilterCriteria,
  matchesSessionFilters,
  type MovementClassificationKeys,
  type SessionCatalogueFilters,
} from "@/features/sessions/sessionCatalogueFilters";
import { isOnlyMovementFormatsOn, optionCountFilters, withOnlyMovementFormats } from "@/features/sessions/sessionCatalogueContext";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { readRoutineFilterOptions } from "@/features/sessions/SessionFilterSheet";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";
import { CatalogueSearchField, CommandCircle } from "@/shared/ui/CatalogueCommands";
import {
  DimensionFilterRow,
  DimensionMenu,
  DimensionPanelLayer,
  MENU_BOUNDS_MARGIN,
  type MenuAnchor,
  type PanelGeometry,
} from "@/shared/ui/CatalogueDimensionFilters";
import { countLabel } from "@/shared/ui/catalogueContext";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { ScreenShell } from "@/shared/ui/ScreenShell";
import { NativeSheetTop, SHEET_ACTIONS_TOP_INSET } from "@/shared/ui/SheetFixedTop";
import { SHEET_GRADIENT_BOTTOM, sheetGradientColorAt } from "@/shared/ui/SheetGradient";
import { colors, dimensions, spacing, type } from "@/shared/ui/tokens";
import { FadeOnKeyChange, FadeText } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";

/**
 * `active` (D-553, arbitrage 3) : routines actives proposées avant les terminées ; absent : active.
 * `lastUpcoming` : date du dernier créneau à venir (`null` : aucun).
 */
export type RoutineFilterChoice = { readonly routine: Routine; readonly upcoming: number; readonly lastUpcoming?: string | null; readonly active?: boolean };

/**
 * Recette du 26/12/2026 (Hermann : « retirer l'option étiquette et l'option actives, les séances actives sont filtrées par défaut (on
 * n'affiche pas les séances archivées) ») : une routine est retenue si l'une de ses séances actives répond à tous les critères choisis ;
 * aucun critère : toute routine est retenue (les terminées restent proposées, D-540 point 6). [Filtres du Journal hors statut, séances
 * archivées comprises — remplacé.]
 */
export function matchesRoutineFilter(
  sessions: readonly SessionCatalogueProjection[],
  filters: SessionCatalogueFilters,
  classifications: ReadonlyMap<string, MovementClassificationKeys>,
  programId: string | null = null,
): boolean {
  // Hermann, 26/12/2026 : « ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique » : routine rattachée à l'un des programmes choisis.
  const programs = filters.programIds;
  if (programs !== undefined && programs.size > 0 && (programId === null || !programs.has(programId))) return false;
  const { programIds: _programs, ...criteria } = filters;
  if (countActiveSessionFilters(criteria) === 0) return true;
  const sessionFilters = { ...criteria, statuses: new Set<never>(), labelIds: new Set<string>(), formats: new Set<never>() };
  return sessions.some((session) => matchesSessionFilters(session, sessionFilters) && matchesRoutineFilterCriteria(session, filters, classifications));
}

/** Routine proposée avec ses séances (projections du catalogue) et son programme : ce que lisent la recherche et les filtres. */
export type RoutineFilterCandidate = { readonly routine: Routine; readonly sessions: readonly SessionCatalogueProjection[] };

/**
 * Chiffres des fenêtres des pastilles (Hermann, 28/12/2026 : lignes du catalogue des séances dans « Filtrer par routine ») — même règle
 * par facettes qu'au catalogue des Séances (`sessionOptionCounts`), mais en routines, puisque la liste montre des routines : chiffre de
 * chaque option, cochée ou non = routines qui la portent, la recherche et les filtres des AUTRES dimensions appliqués ; 0 : option
 * grisée. Aucun nouveau critère : `matchesRoutineFilter` et `matchesJournalQuery`, inchangés.
 */
export function routineOptionCounts(
  candidates: readonly RoutineFilterCandidate[],
  query: string,
  filters: SessionCatalogueFilters,
  classifications: ReadonlyMap<string, MovementClassificationKeys>,
  dimension: RoutineDimension,
  optionIds: readonly string[],
): ReadonlyMap<string, number> {
  const searched = candidates.filter((candidate) => matchesJournalQuery(candidate.routine, candidate.sessions, query));
  return new Map(
    optionIds.map((id) => {
      // D-731 étendue : compteurs des puces Format selon l'interrupteur « Uniquement ces formats » (même règle qu'au catalogue des Séances).
      const own = optionCountFilters(filters, dimension, id, routineDimensionSelection(filters, dimension), (next, selection) => withRoutineDimension(next, dimension, selection));
      return [id, searched.filter((candidate) => matchesRoutineFilter(candidate.sessions, own, classifications, candidate.routine.programId ?? null)).length] as const;
    }),
  );
}

/**
 * Clés de classification des Mouvements importés pour ce filtre. Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités […] dans
 * le filtre par routine de l'Agenda ? » — « Oui ») : spécialités rattachées aux 18 par la table de correspondance des catalogues
 * (CrossFit → Cross-training) ; non rattachées : ignorées, comme dans les catalogues. [Clés `catalogueId` + `id` des fiches importées —
 * remplacé le 27/12/2026.] Familles gestuelles : clés `catalogueId` + `id`, inchangées.
 * Mouvements personnels (Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la
 * fiche mouvement. ») : spécialités saisies dans leur fiche (`ownSpecialties`), même règle que les catalogues (`movementSpecialtyIds`).
 * Familles gestuelles saisies d'un mouvement personnel (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une fiche
 * créée aussi ») : mêmes clés, elles priment sur celles d'une fiche importée (`ownFamilies`).
 */
export function routineClassificationKeys(
  byMovement: ReadonlyMap<string, MovementClassification>,
  ownSpecialties: ReadonlyMap<string, readonly string[]> = new Map(),
  ownFamilies: ReadonlyMap<string, readonly { readonly catalogueId: string; readonly id: string }[]> = new Map(),
): ReadonlyMap<string, MovementClassificationKeys> {
  const keys = new Map<string, MovementClassificationKeys>();
  for (const movementId of new Set([...byMovement.keys(), ...ownSpecialties.keys(), ...ownFamilies.keys()])) {
    const value = byMovement.get(movementId);
    const families = ownFamilies.get(movementId);
    keys.set(movementId, {
      specialties: new Set(movementSpecialtyIds((value?.specialties ?? []).map((item) => item.label), ownSpecialties.get(movementId))),
      gesturalFamilies: new Set((families !== undefined && families.length > 0 ? families : value?.gesturalFamilies ?? []).map(classificationKey)),
    });
  }
  return keys;
}

/** « 15 novembre » : mois en toutes lettres, sans année (recette du 21/11/2026, f25-alignement). */
function dayMonthLong(day: string): string {
  const date = parseLocalDate(day);
  return fillTemplate(strings.planning.dates.dayMonth, { day: String(date.getDate()), month: strings.planning.months[date.getMonth()]! });
}

/**
 * Ligne 3 de la carte réduite (recette du 21/11/2026, f23-modale, Hermann) : « 10 créneaux à venir jusqu'au 15 novembre » ;
 * « Aucun créneau à venir » s'il n'y en a pas. « jusqu'au » : dernier créneau à venir. [D-539 : « 6 à venir, jusqu'au
 * 28/12/2026 », dernière date de la routine — remplacé.]
 */
export function routineFilterSlotsLine(choice: RoutineFilterChoice): string {
  const t = strings.planning.routineFilter;
  if (choice.upcoming === 0) return t.slotsNone;
  const date = dayMonthLong(choice.lastUpcoming ?? routineLastDate(choice.routine));
  if (choice.upcoming === 1) return fillTemplate(t.slotsOne, { date });
  return fillTemplate(t.slots, { count: String(choice.upcoming), date });
}

/**
 * Libellé du bouton (D-539, mis à jour le 20/11/2026) : « Filtrer N routines », « Filtrer 1 routine ». Sans sélection, le
 * bouton est désactivé. [« Afficher toutes les routines » — retiré.] [« Filtrer 0 routines » sur le bouton désactivé :
 * formule appliquée telle quelle, à confirmer.]
 */
export function routineFilterButtonLabel(count: number): string {
  const t = strings.planning.routineFilter;
  return count === 1 ? t.applyOne : fillTemplate(t.applyMany, { count: String(count) });
}

/**
 * Modale « Filtrer par routine » de l'Agenda (D-539, DSF Agenda § 9, 20/11/2026 ; Figma « P-Calendrier — Semaine — Filtre par
 * routine — Choix de la routine (proposition) » `12795:25088`) — version simplifiée de l'écran Journal :
 * - le fond de la zone de contexte du Journal part du haut de la modale ; l'en-tête (✕ en haut à gauche, titre) est posé
 *   dessus, puis Rechercher (largeur disponible), Filtre et Tri à droite, sans compteurs ni « Planifier » ; même
 *   fonctionnement que le Journal (recherche, feuille des filtres du Catalogue des séances, tri inactif) ;
 * - une carte du Journal par routine, réduite au nom et à « X à venir, jusqu'au jj/mm/aaaa », case à cocher à droite ;
 *   sélection multiple ; la modale s'ouvre toujours sans routine cochée (elle n'est ouverte que filtre inactif) ;
 * - en bas, « Filtrer N routines » (« Filtrer 1 routine »), désactivé sans sélection.
 * [D-539 mis à jour le 20/11/2026 (Hermann) : précoche du filtre en cours et « Afficher toutes les routines » — retirés.]
 *
 * Hermann, 28/12/2026 (« Historique / Agenda, fenêtre "Filtrer par routine" ») :
 * - « Abaisser la croix et de la coche de manière à ce que la marge avec le bord en haut soit égale à la marge actuellement avec le bord
 *   à gauche (croix) et à droite (coche). Centrer verticalement le titre avec les boutons. » — `SHEET_ACTIONS_TOP_INSET` (haut du cercle
 *   à 16 du bord, comme sa marge gauche), titre centré dans la hauteur des boutons (`FixedHeader`). La feuille n'a pas de coche : la
 *   validation est le bouton du bas.
 * - « Remplacer la zone de contexte colorée par un effet de fondu doux et moderne sans coupure nette en haut de la modale « Filtrer par
 *   routine », il s'agit d'un dégradé linéaire vertical placé en arrière-plan de la vue principale » — fond `SheetGradient` (couleur de
 *   l'ancienne zone de contexte, #EAEAFF, puis #F2F2F7 à 37,5 % et jusqu'en bas), celui de « Planifier un parcours » et des Paliers.
 * - « Appliquer les deux lignes de recherche / tri et des filtres du catalogue des séances à la place de la ligne de recherche et de
 *   filtre actuelle » — `TwoLineCatalogueContext` : recherche et Tri (inactif, comme avant et comme au catalogue), puis bouton rond de la
 *   feuille globale et pastilles (`DimensionFilterRow`, fenêtres `DimensionPanelLayer`). Critères, recherche et résultats inchangés.
 * [Fond de la zone de contexte du Journal (`ContextBand`, halo sous ✕) sous l'en-tête ; ligne Rechercher, Filtre (`FilterCommand`,
 * résumé des choix) et Tri — remplacés le 28/12/2026.]
 * Hermann, 28/12/2026 (« oui une pastille Programme ») : pastille Programmes en tête de rangée, même critère que la section de la feuille
 * globale, qui la garde ; absente sans programme (`programs` absent ou vide, ainsi au rattachement d'un programme).
 */
export function RoutineFilterSheet({
  choices,
  loading,
  sessions,
  onClose,
  onValidate,
  texts,
  onPressDate,
  dimmed,
  programs,
}: {
  readonly choices: readonly RoutineFilterChoice[];
  readonly loading: boolean;
  readonly sessions: ReadonlyMap<string, SessionCatalogueProjection>;
  readonly onClose: () => void;
  readonly onValidate: (selected: readonly string[]) => void;
  /**
   * Recette du 23/11/2026 (p4-rattacher, Hermann : « la modale de sélection des routines doit être identique à celle du filtre des
   * routines ») : même modale pour « Rattacher des routines existantes » d'un programme — titre, ligne des créneaux de chaque
   * carte et libellé du bouton propres à l'appelant ; absent : filtre de l'Agenda.
   */
  readonly texts?: {
    readonly title: string;
    readonly empty: string;
    readonly slotsLine: (choice: RoutineFilterChoice) => string;
    readonly buttonLabel: (count: number) => string;
  };
  /**
   * Contre-recette du 23/11/2026 (c, Hermann, modale de rattachement d'un programme) : « appuyer sur la date de chaque carte doit
   * permettre d'ouvrir la modale planification en modification » ; absent : toucher la date coche ou décoche (filtre de l'Agenda).
   */
  readonly onPressDate?: (choice: RoutineFilterChoice) => void;
  /** Même recette : « afficher le cadre avec le nom et l'année en gris » pour les cartes désignées ; absent : aucune. */
  readonly dimmed?: (choice: RoutineFilterChoice) => boolean;
  /** Hermann, 26/12/2026 : « ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique » : programmes non terminés proposés par la feuille des filtres (Agenda, Historique) ; absent : aucun. */
  readonly programs?: readonly { readonly id: string; readonly name: string }[];
}) {
  const t = strings.planning.routineFilter;
  const title = texts?.title ?? t.title;
  const slotsLine = texts?.slotsLine ?? routineFilterSlotsLine;
  const buttonLabel = texts?.buttonLabel ?? routineFilterButtonLabel;
  const tJournal = strings.planning.journal;
  const tSessions = strings.screens.sessions;
  const router = useRouter();
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SessionCatalogueFilters>(EMPTY_SESSION_FILTERS);
  // [Libellés des choix de la feuille globale, résumé de la commande Filtre — retirés avec elle le 28/12/2026 : le bouton rond plein
  // signale un filtre actif, comme au catalogue des Séances.]
  // Spécialités et Familles gestuelles des Mouvements importés (registre des catalogues), lues une fois ; spécialités saisies des
  // mouvements personnels (27/12/2026), lues avec elles (une lecture en échec laisse les mouvements personnels sans spécialité).
  const referentials = useContext(ReferentialServiceContext);
  const [classifications, setClassifications] = useState<ReadonlyMap<string, MovementClassificationKeys>>(() => new Map());
  useEffect(() => {
    let cancelled = false;
    const ownSpecialties =
      referentials !== null && typeof referentials.listMovementSpecialties === "function"
        ? referentials.listMovementSpecialties().catch((error: unknown) => {
            console.error("Les spécialités des mouvements personnels n'ont pas pu être lues.", error);
            return new Map<string, readonly string[]>();
          })
        : Promise.resolve(new Map<string, readonly string[]>());
    const ownFamilies =
      referentials !== null && typeof referentials.listMovementGesturalFamilies === "function"
        ? referentials.listMovementGesturalFamilies().catch((error: unknown) => {
            console.error("Les familles gestuelles des mouvements personnels n'ont pas pu être lues.", error);
            return new Map<string, readonly MovementGesturalFamily[]>();
          })
        : Promise.resolve(new Map<string, readonly MovementGesturalFamily[]>());
    Promise.all([importedMovementClassifications(), ownSpecialties, ownFamilies]).then(
      ([{ byMovement }, own, families]) => {
        if (!cancelled) setClassifications(routineClassificationKeys(byMovement, own, families));
      },
      (error: unknown) => console.error("Les classifications des mouvements importés n'ont pas pu être lues.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [referentials]);
  const sessionsOf = (routine: Routine) =>
    routine.entries.map((entry) => sessions.get(entry.sessionId)).filter((projection): projection is SessionCatalogueProjection => projection !== undefined);
  // Recherche du Journal et filtres propres à cette modale (recette du 26/12/2026) ; les routines terminées restent proposées (D-540, point 6).
  // D-553 (21/11/2026, arbitrage 3) : une ligne par Routine — actives d'abord, puis terminées, chaque groupe par ordre alphabétique
  // du nom affiché ; plusieurs lignes peuvent porter le même nom, la sélection porte sur l'identifiant.
  const visible = useMemo(
    () =>
      choices
        .filter((choice) => {
          const routineSessions = sessionsOf(choice.routine);
          return matchesJournalQuery(choice.routine, routineSessions, query) && matchesRoutineFilter(routineSessions, filters, classifications, choice.routine.programId ?? null);
        })
        .map((choice) => ({ choice, title: routineTitle(choice.routine, sessionsOf(choice.routine)), active: choice.active !== false }))
        .sort((a, b) => (a.active !== b.active ? (a.active ? -1 : 1) : a.title.localeCompare(b.title, appLocaleTag, { sensitivity: "base" })))
        .map((item) => item.choice),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choices, sessions, query, filters, classifications],
  );
  const kept = selected.filter((id) => choices.some((choice) => choice.routine.id === id));
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  const today = formatLocalDate(new Date());
  // Recette du 21/11/2026 (a31-filtre-lignes) : la liste réserve la hauteur du bouton du bas ; la dernière carte reste atteignable.
  const actionZone = usePrimaryActionZone();

  // Hermann, 28/12/2026 (lignes du catalogue des séances) : valeurs des pastilles — catégories et zones actives, comme la feuille globale
  // du filtre par routine ; matériel par nom, celui de sa section (`readRoutineFilterOptions`). Une lecture en échec laisse sa pastille
  // sans valeur.
  const [dimensionReferentials, setDimensionReferentials] = useState<DimensionReferentials>({ categories: [], bodyZones: [] });
  const [equipmentNames, setEquipmentNames] = useState<readonly string[]>([]);
  useEffect(() => {
    if (referentials === null) return undefined;
    let cancelled = false;
    const read = <T,>(load: () => Promise<readonly T[]>) =>
      load().catch((error: unknown) => {
        console.error("Les catégories ou les zones corporelles du filtre par routine n'ont pas pu être chargées.", error);
        return [] as readonly T[];
      });
    void Promise.all([
      read(() => referentials.listCategories()),
      read(() => referentials.listBodyZones()),
      readRoutineFilterOptions(typeof referentials.listEquipment === "function" ? () => referentials.listEquipment() : null),
    ]).then(([categories, bodyZones, options]) => {
      if (cancelled) return;
      setDimensionReferentials({
        categories: categories.filter((category) => category.isActive).map((category) => ({ id: category.id, name: category.name })),
        bodyZones: listAssignableBodyZones(bodyZones).map((zone) => ({ id: zone.id, name: zone.name })),
      });
      setEquipmentNames(options.equipment);
    });
    return () => {
      cancelled = true;
    };
  }, [referentials]);
  const tDimensions = strings.screens.catalogueContext.dimensions;
  const dimensionTexts: DimensionTexts = {
    labels: tDimensions,
    clearPill: (dimension) => tDimensions.clearPill.replace("{dimension}", dimension),
    onlyFormats: { one: tDimensions.onlyFormatsPillOne, many: tDimensions.onlyFormatsPillMany },
  };
  // Hermann, 28/12/2026 (« oui une pastille Programme ») : pastille et titre de sa fenêtre = titre de la section « Programmes » de la
  // feuille globale (même critère `programIds`, mêmes programmes) ; chiffres en routines comme les autres pastilles (`routineOptionCounts`).
  const programsLabel = tSessions.catalogueFilters.programs;
  const [openMenu, setOpenMenu] = useState<RoutineDimension | null>(null);
  const [panelGeometry, setPanelGeometry] = useState<PanelGeometry | null>(null);
  // Couche des fenêtres : toute la feuille (pas de couche des onglets dans une feuille native, `TabsOverlaySlot` rend sur place) ; repère
  // et place mesurés ici — du bas des deux lignes au haut du bouton du bas, marges déduites.
  const host = useRef<View>(null);
  const [hostFrame, setHostFrame] = useState<{ readonly top: number; readonly height: number }>({ top: 0, height: 0 });
  const lines = useRef<View>(null);
  const [linesTop, setLinesTop] = useState<number | null>(null);
  const linesBottom = linesTop === null ? hostFrame.top : linesTop + TWO_LINE_CONTEXT_HEIGHT;
  const menuBounds = { top: linesBottom + MENU_BOUNDS_MARGIN, bottom: hostFrame.top + hostFrame.height - actionZone.scrollReserve - MENU_BOUNDS_MARGIN };
  // Cache rond du bouton des filtres : couleur du dégradé au centre de la rangée (fond uni sur le dégradé, sans disque visible).
  const maskColor =
    linesTop === null
      ? SHEET_GRADIENT_BOTTOM
      : sheetGradientColorAt(linesTop - hostFrame.top + TWO_LINE_CONTEXT_HEIGHT - dimensions.catalogueCommand.touchTarget / 2, hostFrame.height);
  const candidates = useMemo(
    () =>
      choices.map((choice) => ({
        routine: choice.routine,
        sessions: choice.routine.entries
          .map((entry) => sessions.get(entry.sessionId))
          .filter((projection): projection is SessionCatalogueProjection => projection !== undefined),
      })),
    [choices, sessions],
  );
  const openSheet = () => {
    setOpenMenu(null);
    requestFilterSheet({
      kind: "sessions",
      routines: true,
      ...(programs !== undefined ? { programs } : {}),
      filters,
      onApply: (next) => setFilters(next),
    });
    router.push("/catalogue-filters");
  };
  const panel = ((): { readonly key: string; readonly anchorKey: string | null; readonly render: (anchor: MenuAnchor) => ReactNode } | null => {
    if (openMenu === null) return null;
    const dimension = openMenu;
    const selection = routineDimensionSelection(filters, dimension);
    const groups = routineDimensionGroups(dimension, dimensionReferentials, equipmentNames, programs ?? []);
    const counts = routineOptionCounts(candidates, query, filters, classifications, dimension, groups.flatMap((group) => group.values.map((value) => value.id)));
    return {
      key: dimension,
      anchorKey: dimension,
      render: (anchor) => (
        <DimensionMenu
          anchor={anchor}
          title={dimension === "programs" ? programsLabel : tDimensions.menuTitles[dimension]}
          groups={routineDimensionMenu(groups, dimension, counts)}
          selected={selection}
          onToggle={(id) => setFilters(withRoutineDimension(filters, dimension, toggledSelection(selection, id, counts.get(id) ?? null)))}
          footerLabel={countLabel(visible.length, { one: t.matchingOne, many: t.matchingMany })}
          footerAction={
            selection.size === 0
              ? null
              : { label: tDimensions.clear.replace("{count}", String(selection.size)), onPress: () => setFilters(withRoutineDimension(filters, dimension, new Set())) }
          }
          // D-731 étendue (Hermann, 31/12/2026 : « Cet interrupteur doit exister dans les autres filtres de format (routine, agenda,
          // historique) ») : même ligne qu'au catalogue des Séances, toujours affichée (recette du 31/12/2026).
          onlyFormats={
            dimension === "formats"
              ? {
                  label: tDimensions.onlyFormats,
                  help: tDimensions.onlyFormatsHelp,
                  value: isOnlyMovementFormatsOn(filters),
                  onChange: (only) => setFilters(withOnlyMovementFormats(filters, only)),
                }
              : null
          }
          onDismiss={() => setOpenMenu(null)}
          testID="routine-filter-dimension-menu"
        />
      ),
    };
  })();

  return (
    <ScreenShell backgroundColor={colors.background}>
      <NativeSheetTop
        title={title}
        onClose={onClose}
        closeAccessibilityLabel={t.close}
        headerBackground={colors.background}
        topInset={SHEET_ACTIONS_TOP_INSET}
        gradient
        band={
          <View
            ref={lines}
            style={styles.lines}
            pointerEvents="box-none"
            onLayout={() => lines.current?.measureInWindow?.((_x, y) => setLinesTop(y))}
            testID="routine-filter-commands"
          >
            <TwoLineCatalogueContext
              testID="routine-filter-context"
              chipsTestID="routine-filter-chips"
              line1={
                <>
                  <CatalogueSearchField
                    value={query}
                    onChangeText={setQuery}
                    placeholder={tJournal.searchPlaceholder}
                    accessibilityLabel={tJournal.searchPlaceholder}
                    clearLabel={tSessions.catalogueFilters.clearAccessibility}
                    appearance="ROUNDED"
                    testID="routine-filter-search"
                  />
                  <CommandCircle label={tJournal.sort} icon="sort" disabled testID="routine-filter-sort" />
                </>
              }
              row2={
                <DimensionFilterRow
                  pills={routineDimensionPills(dimensionReferentials, equipmentNames, filters, dimensionTexts, { values: programs ?? [], label: tSessions.catalogueFilters.programPill })}
                  filterActive={countActiveSessionFilters(filters) > 0}
                  roundLabel={tDimensions.openSheet}
                  roundClearLabel={tDimensions.clearAll}
                  openKey={openMenu}
                  // Bouton rond : plein, il efface tous les filtres ; sinon il ouvre la feuille globale (comme au catalogue des Séances).
                  onPressRound={() => {
                    if (countActiveSessionFilters(filters) > 0) {
                      setOpenMenu(null);
                      setFilters(EMPTY_SESSION_FILTERS);
                    } else openSheet();
                  }}
                  onPressPill={(key) => setOpenMenu((current) => (current === key ? null : (key as RoutineDimension)))}
                  onGeometry={setPanelGeometry}
                  onClearPill={(key) => setFilters(withRoutineDimension(filters, key as RoutineDimension, new Set()))}
                  maskColor={maskColor}
                  testID="routine-filter-dimension-filters"
                  roundTestID="routine-filter-filter"
                />
              }
            />
          </View>
        }
        renderScroll={(topHeight) => (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.list, { paddingTop: topHeight + spacing[8], paddingBottom: actionZone.scrollReserve + spacing[8] }]}
            scrollIndicatorInsets={{ bottom: actionZone.scrollReserve }}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            testID="routine-filter-list"
          >
            {/* Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change
                à chaque fois. ») : recherche ou filtres changés — toute la liste est remplacée d'un seul fondu standard (`FadeOnKeyChange`, clé
                `listContentKey`), sans remontage ; cadre de la feuille et défilement inchangés. [Remplacement instantané — remplacé.]
                Règle précisée par Hermann le 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et
                les autres remontent ») : la recherche ne fait plus partie de la clé ; seul un changement de filtre refait le fondu de toute
                la liste. [Clé `{ filters, query }` — remplacé le 28/12/2026.] */}
            <FadeOnKeyChange remount={false} contentKey={listContentKey({ filters: effectiveSessionFilters(filters) })} testID="routine-filter-list-fade">
            {loading ? <ActivityIndicator color={colors.primary} /> : null}
            {!loading && choices.length === 0 ? (
              <FadeText style={styles.message} testID="routine-filter-empty">
                {texts?.empty ?? t.empty}
              </FadeText>
            ) : null}
            {!loading && choices.length > 0 && visible.length === 0 ? (
              <FadeText style={styles.message} testID="routine-filter-no-result">
                {t.noResult}
              </FadeText>
            ) : null}
            {visible.map((choice) => {
              const created = creationDateParts(choice.routine.createdAt);
              const routineSessions = sessionsOf(choice.routine);
              const name = routineTitle(choice.routine, routineSessions);
              // Contre-recette du 23/11/2026 (c) : options du cadre transmises seulement quand l'appelant les fournit (rendu du
              // filtre de l'Agenda inchangé).
              const selection = {
                checked: selected.includes(choice.routine.id),
                onToggle: () => toggle(choice.routine.id),
                ...(onPressDate !== undefined ? { onOpen: () => onPressDate(choice) } : {}),
                ...(dimmed?.(choice) === true ? { dimmed: true } : {}),
              };
              return (
                <View key={choice.routine.id} style={styles.item}>
                  <JournalRoutineCard
                    date={created?.day ?? ""}
                    year={created?.year ?? ""}
                    name={name}
                    // D-553 (21/11/2026, § 5) : même présentation que le Journal — Ⓟ après le nom de Routine d'un parcours.
                    parcours={choice.routine.entries.length > 1}
                    detail=""
                    slots={slotsLine(choice)}
                    planned={choice.upcoming > 0 && routineLastDate(choice.routine) >= today}
                    expanded={false}
                    onOpen={() => undefined}
                    onToggleExpanded={() => undefined}
                    selection={selection}
                    testID={`routine-filter-card-${choice.routine.id}`}
                  />
                </View>
              );
            })}
            </FadeOnKeyChange>
          </ScrollView>
        )}
      />
      {/* Bouton primaire en bas, sans trait de séparation (DSF Agenda § 9). */}
      {/* Hermann, 28/12/2026 (« #F2F2F7 uni jusqu'en bas de l'écran ») : le fondu de la zone du bouton arrive sur le bas du dégradé, et
          non sur du blanc. */}
      <PrimaryActionZone onContentHeightChange={actionZone.onContentHeightChange} background={SHEET_GRADIENT_BOTTOM} testID="routine-filter-action-zone">
        <PrimaryActionButton
          label={buttonLabel(kept.length)}
          disabled={kept.length === 0}
          onPress={() => {
            if (kept.length > 0) onValidate(kept);
          }}
          testID="routine-filter-apply"
        />
      </PrimaryActionZone>
      {/* Fenêtres des pastilles : voile, fenêtre et fondus du catalogue des Séances (`DimensionPanelLayer`), au-dessus de la liste et du
          bouton du bas ; transparente au toucher sans fenêtre ouverte. */}
      <View
        ref={host}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        onLayout={() => host.current?.measureInWindow?.((_x, y, _width, height) => setHostFrame({ top: y, height }))}
        testID="routine-filter-dimension-host"
      >
        <DimensionPanelLayer
          panel={panel}
          geometry={panelGeometry}
          hostTop={hostFrame.top}
          bounds={menuBounds}
          onDismiss={() => setOpenMenu(null)}
          testID="routine-filter-dimension-panel"
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  // Deux lignes du catalogue des Séances, posées sous l'en-tête sur le dégradé (hauteur de leur bande dans les catalogues).
  lines: { height: TWO_LINE_CONTEXT_HEIGHT },
  scroll: { flex: 1 },
  // Cartes espacées de 8 (Figma : 58 de pas pour des lignes de 52 + marges de 3).
  list: { paddingBottom: spacing[24] },
  item: { paddingBottom: spacing[8] + 6 },
  message: { ...type.body, color: colors.textSecondary, textAlign: "center", paddingVertical: spacing[24] },
});
