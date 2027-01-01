import { useRouter } from "expo-router";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { firstRealizedDates, type OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { IsOccurrenceStarted } from "@/domain/planning/occurrences";
import { listAssignableBodyZones } from "@/domain/body-zones/BodyZone";
import { userEquipmentValues } from "@/domain/catalogue/dimensionReferentials";
import { listAssignableCategories } from "@/domain/categories/Category";
import { formatLocalDate, type Routine } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { requestFilterSheet } from "@/features/activities/filterSheetRelay";
import { CALENDAR_PALETTE, calendarTabs, type CalendarView } from "@/features/planning/CalendarViewTabs";
import {
  groupJournalByProgram,
  journalDateColumn,
  journalExerciseNames,
  journalGroupColor,
  journalGroupDeepColor,
  journalRepetitionLabel,
  isSameJournalName,
  routineProgress,
  routineTitle,
  sortJournal,
} from "@/features/planning/journal";
import { JOURNAL_ROW_HEIGHT, JournalRoutineCard, JournalRoutineExpansion } from "@/features/planning/JournalRoutineCard";
import {
  countJournalFilters,
  journalDimensionGroups,
  journalDimensionMenu,
  journalDimensionPills,
  journalDimensionSelection,
  journalOptionCounts,
  visibleJournal,
  withJournalDimension,
  type JournalCandidate,
  type JournalDimension,
  type JournalFilterTexts,
  type JournalStatus,
} from "@/features/planning/journalFilters";
import { toggledSelection, type DimensionReferentials } from "@/features/catalogue/catalogueDimensionMenus";
import { isOnlyMovementFormatsOn, withOnlyMovementFormats } from "@/features/sessions/sessionCatalogueContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionCatalogueContextBand } from "@/features/sessions/SessionCatalogueContextBand";
import { SwipeActionsRow, type SwipeAction } from "@/features/activities/SwipeActionsRow";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { DrawerReveal } from "@/features/sessions/DrawerReveal";
import { AccentBar, GradientFill, SILVER_BAND_STOPS } from "@/features/planning/silverGlass";
import { PainTrackingSymbol } from "@/features/programs/PainTrackingSymbol";
import { formatPeriod } from "@/features/programs/programPresentation";
import { useOptionalProgramService } from "@/features/programs/ProgramServiceContext";
import type { RoutineLevelSummary } from "@/features/programs/RoutineLevelService";
import type { RoutineDeletionPlan } from "@/features/planning/PlanningService";
import { usePlanningService } from "@/features/planning/PlanningServiceContext";
import { primeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { takePlanningNoticeEntry } from "@/features/planning/planningNotice";
import { effectiveSessionFilters, EMPTY_SESSION_FILTERS, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { SessionCompositionTree } from "@/features/sessions/SessionCompositionTree";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { strings } from "@/shared/i18n";
import { countLabel } from "@/shared/ui/catalogueContext";
import {
  DimensionFilterRow,
  DimensionMenu,
  DimensionPanelLayer,
  MENU_BOUNDS_MARGIN,
  type MenuAnchor,
  type PanelGeometry,
} from "@/shared/ui/CatalogueDimensionFilters";
import { TabsOverlaySlot, useTabsOverlayTop } from "@/shared/ui/TabsOverlayHost";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { CONTEXT_BAND_FADE_HEIGHT } from "@/shared/ui/ScreenShell";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { useVisibleFocusEffect } from "@/shared/ui/TopTabPanes";
import { colors, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { FadeOnKeyChange, FadeText } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { SearchMotionFlatList, SearchMotionItem, SearchMotionProvider, useSearchListMotion } from "@/shared/ui/searchListMotion";
import { traceLatency } from "@/shared/utils/latencyTrace";
import { displayKey, displayMemory, keptRead, writeVersionOf } from "@/features/planning/calendarMemory";

/**
 * Calendrier — Journal des routines (D-535, DSF Journal du 19/11/2026 ; Figma « Calendrier — Journal — MVP »
 * `1992:5510`). Remplace la vue Jour : la liste des routines créées, et non leur planification dans le temps — une carte
 * par routine, quelle que soit sa récurrence ou son nombre de séances.
 *
 * - Zone de contexte : D-725 (Hermann, 29/12/2026 : « Onglet Routines — filtres en pastilles, comme le catalogue des Séances ») — bande
 *   du catalogue des Séances (`SessionCatalogueContextBand`) : ligne 1 recherche « Rechercher (N routines)… » et tri ; ligne 2 bouton
 *   filtre puis pastilles Statut, Programme, Spécialité, Catégorie, Zones, Format, Matériel (`DimensionFilterRow`, panneaux
 *   `DimensionPanelLayer`, `journalFilters`). [Bande 402 × 115 (`CatalogueContextZone`) : ligne 1 « Actives N · Terminées N », ligne 2
 *   Rechercher, Filtre, Tri — remplacé le 29/12/2026.] Aucune navigation par date.
 * - Liste : cartes espacées de 4 (D-695, 14/12/2026), sans séparateur, sans date de regroupement. [Cartes espacées de 8 —
 *   remplacé.]
 * - Tri par défaut : D-695 (Hermann, 13/12/2026) — date de début, la plus récente en haut (`sortJournal`). [Création /
 *   modification, la plus récente en haut — remplacé.] Le contrôle Tri reste celui des Catalogues (présent, inactif) : aucun
 *   autre ordre n'est défini.
 * - Groupes : D-695 (Hermann, 14/12/2026) — routines groupées par programme (`groupJournalByProgram`) ; en-tête : pastille de la
 *   couleur 1 du thème et nom du programme (15 Semi Bold) à gauche, dates du programme (12 gris) au bord droit ; « Sans
 *   programme » en dernier, sans pastille ni dates ; programmes par date de début, la plus récente en premier ; groupe vide non
 *   affiché ; routines triées par date de début dans chaque groupe ; 4 entre les cartes. En-têtes dans la liste (Figma : non
 *   collants). Recherche, filtres et compteurs inchangés : les groupes sont construits sur les routines retenues.
 * - Carte : D-695 — dates de début et de fin, jauge d'avancement, exercices, fréquence (`JournalRoutineCard`). [13/12/2026 :
 *   pastille du programme sur la carte, barre d'avancement sur la largeur — remplacé.]
 * - Filtres : D-725 — pastilles et feuille globale du catalogue des Séances ; une routine correspond à une valeur dès qu'une de ses
 *   séances l'a ; Statut (Actives / Terminées) et Programme propres à l'onglet. [Feuille des filtres du Catalogue des séances seule,
 *   statut des compteurs ; À CLARIFIER (D-535) — remplacé le 29/12/2026.]
 * - Toucher la carte la déploie (filet, puis composition des séances, comme l'Agenda) ; le crayon ouvre la routine.
 *   Recette du 14/12/2026 (Hermann, Routines) : déploiement et repli en tiroir, zone dépliée aux repères et au fond de la carte,
 *   nom de séance identique à celui de la carte non rappelé.
 */
/**
 * Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide » ;
 * réponse : « oui ») : affichage complet du Journal (Routines) gardé pour la version des écritures et le jour (`calendarMemory`).
 */
type JournalDisplay = {
  readonly routines: readonly Routine[];
  readonly activity: ReadonlyMap<string, boolean>;
  readonly isStarted: IsOccurrenceStarted;
  readonly executions: readonly OccurrenceExecution[];
  readonly programs: ReadonlyMap<string, Program>;
  readonly levelSummaries: ReadonlyMap<string, RoutineLevelSummary>;
};

/**
 * Paliers des cartes (« 1er palier sur N », autres remarques du 17/12/2026, b) calculés pendant le chargement, avec les cartes
 * (décision de Hermann du 27/12/2026). Règle permanente de performance des listes (Hermann, 27/12/2026 : « La performance s'est dégradée
 * sérieusement sur l'ensemble […] de l'affichage des listes ») : synthèses de toutes les routines en lectures groupées, sur les routines et
 * les Exécutions déjà lues par `journalData` (`summariesFor`, même calcul que `summary`). `null` : calcul en échec (paliers précédents
 * gardés, comme avant). [Calculées par un effet après l'affichage des cartes — remplacé.]
 */
function levelSummariesOf(
  programService: ReturnType<typeof useOptionalProgramService>,
  routines: readonly Routine[],
  executions: readonly OccurrenceExecution[],
  key: string | null,
): Promise<ReadonlyMap<string, RoutineLevelSummary> | null> {
  const service = programService?.routineLevels ?? null;
  if (service === null || programService === null) return Promise.resolve(new Map());
  const attached = routines.filter((routine) => routine.programId != null);
  const today = programService.today();
  // Constat de Hermann du 27/12/2026 (« j'estime à 0,8s la transition entre les écrans Routine, Historique, Agenda ») : synthèses gardées
  // pour la version des écritures et le jour (`keptRead`) — un retour sur l'onglet sans écriture ne les recalcule pas (aucune requête, même
  // résultat). [Recalculées à chaque ouverture de l'onglet — remplacé ; choix technique.]
  return keptRead(programService, "journal-level-summaries", key === null ? null : `${key}|${today}`, () =>
    service
      .summariesFor(attached, today, { executions })
      .then((summaries) => new Map([...summaries].filter((entry): entry is [string, RoutineLevelSummary] => entry[1] !== null && entry[1].count > 0)) as ReadonlyMap<string, RoutineLevelSummary>),
  ).then(
    (summaries) => summaries,
    () => null,
  );
}

/** Programmes du Journal par identifiant, construits une fois par liste lue (même liste gardée : même table, aucun rendu inutile). */
const programTables = new WeakMap<readonly Program[], ReadonlyMap<string, Program>>();
function programTableOf(list: readonly Program[]): ReadonlyMap<string, Program> {
  let table = programTables.get(list);
  if (table === undefined) {
    table = new Map(list.map((program) => [program.id, program]));
    programTables.set(list, table);
  }
  return table;
}

/** Même état actif / terminé pour chaque routine (le Journal garde alors l'état déjà affiché : aucun rendu inutile). */
function sameActivity(left: ReadonlyMap<string, boolean>, right: ReadonlyMap<string, boolean>): boolean {
  if (left.size !== right.size) return false;
  for (const [id, active] of left) if (right.get(id) !== active) return false;
  return true;
}

/**
 * Défilement de la liste bloqué pendant un glissé (verrou partagé des cartes, recette du 20/11/2026). Hors du composant : le compilateur
 * React ne compile pas un composant qui contient ce `try` (règle permanente « Performance des listes », règle 12 ; choix technique).
 */
function setListScrollEnabled(list: { readonly setNativeProps: (props: { [key: string]: unknown }) => void } | null, enabled: boolean): void {
  if (list === null) return;
  try {
    list.setNativeProps({ scrollEnabled: enabled });
  } catch {
    // Vue native indisponible (tests, démontage) : l'état de l'écran suffit.
  }
}

/** Ligne de la liste du Journal : en-tête de groupe (programme) ou carte de routine (D-695). */
type JournalGroup = ReturnType<typeof groupJournalByProgram>[number];
type JournalRow =
  | { readonly kind: "header"; readonly group: JournalGroup }
  | { readonly kind: "routine"; readonly routine: Routine; readonly program: JournalGroup["program"] };
const NO_ROWS: readonly JournalRow[] = [];
const NO_IDS: readonly string[] = [];
const journalRowKey = (row: JournalRow) => (row.kind === "header" ? `group-${row.group.key}` : row.routine.id);
/**
 * Liste virtualisée (constat de Hermann du 27/12/2026, règle permanente « Performance des listes », règle 10) : de quoi remplir l'écran
 * au premier rendu (lignes de 82 à 90), puis cinq écrans autour de l'écran visible, comme le Catalogue des séances. Pas de
 * `getItemLayout` : une carte dépliée change de hauteur. Choix technique.
 */
const JOURNAL_INITIAL_ROWS = 10;
const JOURNAL_WINDOW_SCREENS = 5;

export function JournalScreen({ onChangeView }: { readonly onChangeView: (view: CalendarView) => void }) {
  const t = strings.planning.journal;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const planning = usePlanningService();
  // Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide ;
  // paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite » ; réponse : « oui ») : dernier catalogue lu repris à
  // l'ouverture (noms et exercices des cartes dès le premier rendu), puis relu comme avant. [Catalogue vide à chaque ouverture, ligne des
  // exercices ajoutée ensuite — remplacé.]
  // Constat de Hermann du 27/12/2026 (« j'estime à 0,8s la transition entre les écrans Routine, Historique, Agenda ») : catalogue relu
  // seulement après une écriture (`untilWrite`). [Relu à chaque ouverture de l'onglet — remplacé ; choix technique.]
  const { state: catalogue, reload: reloadCatalogue, cancelPending } = useSessionCatalogue({ fromLastRead: true, untilWrite: true });
  // Même décision : affichage complet déjà calculé pour la version des écritures et le jour courants, repris dès le premier rendu
  // (cartes, compteurs, groupes, paliers), puis relu comme avant au focus. Absent : chargement comme avant.
  const journalMemory = displayMemory<JournalDisplay>(planning, "journal", 1);
  const [remembered] = useState(() => journalMemory.get(displayKey(writeVersionOf(planning), formatLocalDate(new Date()))));
  const [routines, setRoutines] = useState<readonly Routine[] | null>(() => remembered?.routines ?? null);
  const [activeRoutines, setActiveRoutines] = useState<ReadonlyMap<string, boolean>>(() => remembered?.activity ?? new Map());
  // Recette du 22/11/2026 (constat c) : créneaux déjà exécutés. D-695 : Exécutions liées, pour la barre d'avancement (créneaux
  // complétés). [Ligne 3 « N créneaux à venir » — retirée par D-695.]
  const [isStarted, setIsStarted] = useState<IsOccurrenceStarted | undefined>(() => remembered?.isStarted);
  const [executions, setExecutions] = useState<readonly OccurrenceExecution[]>(() => remembered?.executions ?? []);
  // D-695 (14/12/2026, D-694) : programmes, pour les en-têtes de groupe (nom, dates, couleur 1 du thème). Sans service (tests
  // isolés) : aucun — toutes les routines dans « Sans programme ». [13/12/2026 : pastille de la ligne 2 de la carte — remplacé.]
  const programService = useOptionalProgramService();
  // Lot 5, étape 5D (plan détaillé § 4) : palier actif des routines qui en ont, et passage manuel « Passer au palier suivant »
  // (consolidé, point d'écriture). Lecture seule sinon. Calculé pendant le chargement (`load`), avec les cartes.
  const [levelSummaries, setLevelSummaries] = useState<ReadonlyMap<string, RoutineLevelSummary>>(() => remembered?.levelSummaries ?? new Map());
  // D-710 (Hermann, 18/12/2026) : « Palier X sur Y » et « Passer au palier suivant » retirés de la carte dépliée ; le passage manuel se
  // fait depuis la synthèse de séance. [Ligne et action dans la carte dépliée (lot 5) — remplacées.]
  const [programs, setPrograms] = useState<ReadonlyMap<string, Program>>(() => remembered?.programs ?? new Map());
  const [loadFailed, setLoadFailed] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  // D-725 (Hermann, 29/12/2026) : filtres posés hors Statut (pastilles et feuille globale). Le Statut est porté à part.
  const [filters, setFilters] = useState<SessionCatalogueFilters>(EMPTY_SESSION_FILTERS);
  // D-725 (Hermann, 29/12/2026 : « Pastille Statut : choix unique Actives (en cours ou à venir) / Terminées (date de fin passée), avec
  // leur nombre ; toujours renseignée, Actives par défaut ») : statut choisi dans la pastille. [Recette du 21/11/2026 et lot 5 du
  // 23/11/2026 (constat a) : compteurs « Actives N · Terminées N » de la zone de contexte, « Actives » par défaut, le retoucher
  // l'enlevait (toutes les routines) — remplacé le 29/12/2026.]
  const [status, setStatus] = useState<JournalStatus>("ACTIVE");
  // D-725 : panneau de la pastille ouverte (`DimensionPanelLayer`, comme au catalogue des Séances).
  const [openMenu, setOpenMenu] = useState<JournalDimension | null>(null);
  const [panelGeometry, setPanelGeometry] = useState<PanelGeometry | null>(null);
  // Valeurs des pastilles : catégories et zones actives, matériel du référentiel (comme au catalogue des Séances).
  const referentialService = useContext(ReferentialServiceContext);
  const [dimensionReferentials, setDimensionReferentials] = useState<DimensionReferentials>(NO_REFERENTIALS);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<{ readonly routine: Routine; readonly plan: RoutineDeletionPlan } | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeDuration, setNoticeDuration] = useState<number | undefined>(undefined);
  const requestId = useRef(0);
  // Recette du 20/11/2026 (constat A — Hermann : « Quand on fait glisser gauche dans le journal ou l'agenda, la liste doit
  // rester figée. ») : verrou partagé des cartes à actions glissées (`SwipeScrollLockContext`), comme les Catalogues.
  const listRef = useRef<FlatList<JournalRow>>(null);
  const [swipeLocked, setSwipeLocked] = useState(false);
  const lockList = useCallback((locked: boolean) => {
    setListScrollEnabled(listRef.current, !locked);
    setSwipeLocked(locked);
  }, []);

  const load = useCallback(() => {
    const id = ++requestId.current;
    // Version des écritures avant la lecture : une écriture pendant la lecture rend l'affichage gardé inutilisable (clé périmée).
    const key = displayKey(writeVersionOf(planning), formatLocalDate(new Date()));
    // D-540 : état actif / terminé calculé par le service (créneaux commencés, rattrapables, expirés).
    // Recette iPhone du 08/12/2026 (Agenda <> Routines) : une seule lecture des routines et des Exécutions liées.
    traceLatency("Routines : lecture");
    // D-725 : valeurs des pastilles (catégories, zones, matériel), lues une fois par version des écritures (`keptRead` : un retour sur
    // l'onglet sans écriture ne relit rien) ; sans effet sur l'affichage des cartes (les pastilles n'en ont besoin qu'une valeur choisie).
    if (referentialService !== null)
      void keptRead(referentialService, "journal-dimension-referentials", displayKey(writeVersionOf(planning)), () => readDimensionReferentials(referentialService)).then(
        (read) => {
          if (id === requestId.current) setDimensionReferentials(read);
        },
      );
    // Constat de Hermann du 27/12/2026 : programmes gardés pour la version des écritures (`keptRead`, partagés avec le Plan).
    const programsRead: Promise<ReadonlyMap<string, Program> | null> =
      programService === null
        ? Promise.resolve(null)
        : keptRead(programService, "programs", displayKey(writeVersionOf(planning)), () => programService.listPrograms()).then(
            (list) => programTableOf(list),
            (error: unknown) => {
              console.error("Les programmes n'ont pas pu être chargés.", error);
              return null;
            },
          );
    // Décision de Hermann du 27/12/2026 (« paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite » ; réponse :
    // « oui ») : routines, groupes et paliers rendus ensemble, une fois tout lu ; l'affichage précédent reste pendant la lecture.
    // [Routines rendues dès leur lecture, programmes et paliers ajoutés ensuite — remplacé.]
    planning
      .journalData()
      .then((data) => {
        traceLatency(`Routines : ${data.routines.length} routines lues`);
        return id !== requestId.current ? null : Promise.all([programsRead, levelSummariesOf(programService, data.routines, data.executions, key)]).then(([read, summaries]) => ({ data, read, summaries }));
      })
      .then(
        (loaded) => {
          if (loaded === null || id !== requestId.current) return;
          const { data, read, summaries } = loaded;
          // Constat de Hermann du 27/12/2026 : données identiques à celles affichées (lectures gardées, même état actif / terminé) —
          // mêmes références, aucun nouveau rendu de la liste.
          setRoutines(data.routines);
          setActiveRoutines((current) => (sameActivity(current, data.activity) ? current : data.activity));
          setIsStarted(() => data.isStarted);
          setExecutions(data.executions);
          setLoadFailed(false);
          if (read !== null) setPrograms(read);
          if (summaries !== null) setLevelSummaries(summaries);
          // Programmes ou paliers en échec : rien n'est gardé (relus au chargement suivant).
          if ((read !== null || programService === null) && summaries !== null)
            journalMemory.set(key, {
              routines: data.routines,
              activity: data.activity,
              isStarted: data.isStarted,
              executions: data.executions,
              programs: read ?? new Map(),
              levelSummaries: summaries,
            });
        },
        (error: unknown) => {
          if (id !== requestId.current) return;
          console.error("Le journal n'a pas pu être chargé.", error);
          setLoadFailed(true);
        },
      );
  }, [planning, programService, journalMemory, referentialService]);

  // Onglet du Calendrier gardé en mémoire (Hermann, 27/12/2026) : effet de premier plan joué quand la vue est affichée, arrêté quand
  // elle est masquée (`useVisibleFocusEffect`). [`useFocusEffect` de l'écran, vue remontée à chaque changement d'onglet — remplacé.]
  useVisibleFocusEffect(
    useCallback(() => {
      reloadCatalogue();
      load();
      // Recette du 23/11/2026 (d3) : message laissé par la feuille « Planifier » qui vient de se fermer.
      const pendingNotice = takePlanningNoticeEntry();
      if (pendingNotice !== null) {
        setNoticeDuration(pendingNotice.durationMs);
        setNotice(pendingNotice.message);
      }
      return () => {
        cancelPending();
        setRevealed(null);
        // D-725 : panneau d'une pastille fermé quand l'onglet est masqué.
        setOpenMenu(null);
      };
    }, [reloadCatalogue, cancelPending, load]),
  );

  useEffect(() => {
    if (routines !== null) traceLatency("Routines : liste rendue");
  }, [routines]);
  const projections = useMemo(() => {
    const map = new Map<string, SessionCatalogueProjection>();
    if (catalogue.status === "ready") for (const projection of catalogue.sessions) map.set(projection.id, projection);
    return map;
  }, [catalogue]);

  const today = formatLocalDate(new Date());
  // Hermann, 01/01/2027 (D-721) : « les routines ponctuelles créées par « Replanifier » (replacesSlot) n'ont plus de carte » — elles se
  // modifient depuis la fenêtre Planifier de la routine d'origine (cadre « Séances replanifiées »).
  const all = useMemo(() => sortJournal((routines ?? []).filter((routine) => routine.replacesSlot === undefined)), [routines]);
  // Décision de Hermann du 27/12/2026 (« on montre l'écran complet une fois tout prêt ») : cartes et compteurs montrés une fois les
  // routines et le catalogue lus (noms et exercices des cartes viennent du catalogue). [Cartes montrées avant la lecture du catalogue,
  // noms et exercices ajoutés ensuite — remplacé.]
  const ready = routines !== null && catalogue.status !== "loading";
  /**
   * Règle de performance (Hermann, 27/12/2026 ; règle 13 : « Dérivations lourdes en `useMemo`. Jamais dans le corps du rendu, ni dans le
   * JSX d'une ligne ») : avancement de chaque routine calculé une fois par chargement, l'historique regroupé par routine d'abord (même
   * calcul, `routineProgress`). [Calculé dans le rendu de chaque ligne, à chaque rendu de l'écran — remplacé ; choix technique.]
   */
  const progressOf = useMemo(() => {
    const byRoutine = new Map<string, OccurrenceExecution[]>();
    for (const execution of executions) {
      const list = byRoutine.get(execution.routineId);
      if (list === undefined) byRoutine.set(execution.routineId, [execution]);
      else list.push(execution);
    }
    return new Map((routines ?? []).map((routine) => [routine.id, routineProgress(routine, byRoutine.get(routine.id) ?? [], isStarted).ratio] as const));
  }, [routines, executions, isStarted]);
  const isActive = (routine: Routine) => activeRoutines.get(routine.id) === true;
  const sessionsOf = (routine: Routine) =>
    routine.entries.map((entry) => projections.get(entry.sessionId)).filter((projection): projection is SessionCatalogueProjection => projection !== undefined);
  // D-725 : routines avec leurs séances (catalogue déjà lu) et leur statut, une fois par lecture — liste, recherche, pastilles et chiffres
  // des panneaux en dérivent, sans lecture de plus (règle permanente « Performance des listes »).
  const candidates = useMemo<readonly JournalCandidate[]>(
    () =>
      all.map((routine) => ({
        routine,
        sessions: routine.entries.map((entry) => projections.get(entry.sessionId)).filter((projection): projection is SessionCatalogueProjection => projection !== undefined),
        active: activeRoutines.get(routine.id) === true,
      })),
    [all, projections, activeRoutines],
  );
  const visible = visibleJournal(candidates, status, query, filters, programs).map((candidate) => candidate.routine);
  // D-695 (Hermann, 14/12/2026) : groupes par programme, sur les routines retenues (un groupe vide n'est pas affiché).
  const rows = groupJournalByProgram(visible, programs).flatMap((group) => [
    { kind: "header" as const, group },
    ...group.routines.map((routine) => ({ kind: "routine" as const, routine, program: group.program })),
  ]);
  // Règle « Animation des listes » : compteur ou filtres — fondu de toute la liste. Décision de Hermann du 28/12/2026 (« La liste se
  // mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ») : la recherche n'est plus dans la clé,
  // ses changements animent les lignes une par une (`useSearchListMotion`). [Recherche dans la clé — remplacé.]
  const listKey = listContentKey({ filters: effectiveSessionFilters(filters), scope: status });
  const searchMotion = useSearchListMotion({ query, contentKey: listKey, ids: ready ? rows.map(journalRowKey) : NO_IDS });

  const tSessions = strings.screens.sessions;
  const tDimensions = strings.screens.catalogueContext.dimensions;
  const tMatching = { one: strings.planning.routineFilter.matchingOne, many: strings.planning.routineFilter.matchingMany };
  const filterTexts: JournalFilterTexts = {
    statusLabel: t.statusPill,
    statusValues: { ACTIVE: t.filterActive, ARCHIVED: t.filterFinished },
    programLabel: tSessions.catalogueFilters.programPill,
    noProgram: strings.planning.plan.noProgram,
    labels: tDimensions,
    clearPill: (dimension) => tDimensions.clearPill.replace("{dimension}", dimension),
    onlyFormats: { one: tDimensions.onlyFormatsPillOne, many: tDimensions.onlyFormatsPillMany },
  };
  const filterActive = countJournalFilters(filters) > 0;
  // D-725 (« même bouton filtre » que le catalogue des Séances) : feuille globale du catalogue des Séances — Statut (Actives / Terminées),
  // Spécialité, Catégories, Zones, Format, Matériel ; pied « N routines correspondantes ». Le Statut choisi dans la feuille devient celui
  // de la pastille ; aucun ou les deux : Statut inchangé (toujours renseigné). [Le Programme reste dans sa pastille — remplacé.]
  // Hermann, 29/12/2026 (« ajouter le programme ») : la feuille porte aussi la section Programme, mêmes valeurs que sa pastille
  // (programmes des routines du Statut affiché, puis « Sans programme »).
  const statusOf = (next: SessionCatalogueFilters): JournalStatus => (next.statuses.size === 1 ? [...next.statuses][0]! : status);
  const openSheet = () => {
    setOpenMenu(null);
    requestFilterSheet({
      kind: "sessions",
      filters: { ...filters, statuses: new Set([status]) },
      statusLabels: { active: t.filterActive, archived: t.filterFinished },
      programs: journalDimensionGroups("programs", dimensionReferentials, candidates, status, filters, programs, filterTexts).flatMap((group) =>
        group.values.map((value) => ({ id: value.id, name: value.label })),
      ),
      countOf: (next) => visibleJournal(candidates, statusOf(next), query, { ...next, statuses: new Set() }, programs).length,
      countTexts: tMatching,
      userEquipment: userEquipmentValues(dimensionReferentials.equipment ?? []),
      onApply: (next) => {
        setStatus(statusOf(next));
        setFilters({ ...next, statuses: new Set() });
      },
    });
    router.push("/catalogue-filters");
  };
  // D-725 : place des panneaux — du bas de la zone de contexte au haut de la barre d'onglets, marges déduites (comme au catalogue).
  const overlayTop = useTabsOverlayTop();
  const [menuHostTop, setMenuHostTop] = useState(0);
  const menuHost = useRef<View>(null);
  const [contextBottom, setContextBottom] = useState(0);
  const body = useRef<View>(null);
  const { height: windowHeight } = useWindowDimensions();
  const menuBounds = { top: contextBottom + MENU_BOUNDS_MARGIN, bottom: windowHeight - navigationBarTotalHeight() - MENU_BOUNDS_MARGIN };
  const panel = ((): { readonly key: string; readonly anchorKey: string | null; readonly render: (anchor: MenuAnchor) => ReactNode } | null => {
    if (openMenu === null) return null;
    const dimension = openMenu;
    const groups = journalDimensionGroups(dimension, dimensionReferentials, candidates, status, filters, programs, filterTexts);
    const counts = journalOptionCounts(candidates, status, query, filters, programs, dimension, groups.flatMap((group) => group.values.map((value) => value.id)));
    const selection = journalDimensionSelection(filters, status, dimension);
    const title = dimension === "status" ? t.statusPill : dimension === "programs" ? tSessions.catalogueFilters.programs : tDimensions.menuTitles[dimension];
    return {
      key: dimension,
      anchorKey: dimension,
      render: (anchor) => (
        <DimensionMenu
          anchor={anchor}
          title={title}
          groups={journalDimensionMenu(groups, dimension, counts)}
          selected={selection}
          onToggle={(id) => {
            // Statut : choix unique, toujours renseigné (la valeur choisie reste choisie).
            if (dimension === "status") {
              if ((counts.get(id) ?? 0) > 0 || id === status) setStatus(id as JournalStatus);
              return;
            }
            setFilters(withJournalDimension(filters, dimension, toggledSelection(selection, id, counts.get(id) ?? null)));
          }}
          footerLabel={countLabel(visible.length, tMatching)}
          footerAction={
            dimension === "status" || selection.size === 0
              ? null
              : { label: tDimensions.clear.replace("{count}", String(selection.size)), onPress: () => setFilters(withJournalDimension(filters, dimension, new Set())) }
          }
          // D-731 : même option qu'au catalogue des Séances, seulement avec au moins un format coché.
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
          testID="journal-dimension-menu"
        />
      ),
    };
  })();

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // D-553 : nom généré ou personnalisé (`routineTitle`).
  const titleOf = (routine: Routine, sessions: readonly SessionCatalogueProjection[]) => routineTitle(routine, sessions);

  const openRoutine = (routineId: string) => {
    setRevealed(null);
    // Recette du 14/12/2026, 15 h 40 (page blanche, KO `d697-format`) : routine et programme déjà lus, déposés pour « Planifier ».
    const routine = routines?.find((item) => item.id === routineId);
    if (routine !== undefined) {
      primeRoutineOpening({
        routine,
        program: routine.programId === undefined || routine.programId === null ? null : programs.get(routine.programId),
        // D-706 : début verrouillé dès la première séance réalisée, connu dès la première image.
        startedOn: firstRealizedDates(executions).get(routine.id) ?? null,
      });
    }
    router.push({ pathname: "/planning", params: { routineId } });
  };

  const removeRoutine = (routineId: string) => {
    setDeleteCandidate(null);
    setActionFailed(false);
    planning.deleteRoutine(routineId).then(
      () => load(),
      (error: unknown) => {
        console.error("La planification n'a pas pu être supprimée.", error);
        setActionFailed(true);
        load();
      },
    );
  };

  /**
   * Constat de Hermann du 27/12/2026 (« j'estime à 0,8s la transition entre les écrans Routine, Historique, Agenda ») et règle permanente
   * « Performance des listes » (règle 10 : « Liste virtualisée au-delà d'environ 20 éléments ») : ligne de la liste (en-tête de groupe ou
   * carte), rendue par la liste virtualisée — seules les lignes proches de l'écran sont dessinées à l'ouverture de l'onglet. Mêmes lignes,
   * même ordre. [Toutes les cartes dessinées d'un coup dans une `ScrollView` — remplacé ; choix technique.]
   */
  const renderRow = (row: JournalRow, index: number) => {
    if (row.kind === "header") {
      const { key, program } = row.group;
      // D-638 (Hermann, 14/12/2026 ; DSF Routines — couleurs des programmes § 1 et 2 ; Figma « Calendrier — Journal — MVP ») :
      // bande pleine largeur d'écran, angles droits, 42, sans liseré — couleur 1 du thème du programme en aplat (`journalGroupColor`),
      // argent en dégradé vertical pour « Sans programme » ; barres de 6 aux bords de l'écran, teinte foncée du programme
      // (`journalGroupDeepColor`), argent foncé sans programme ; nom en petites capitales imitées, dates à droite ; 28 au-dessus
      // (12 pour la première bande), 12 au-dessous. Dans la liste (non collant). [D-695 : en-tête de 32 sur le fond de l'écran,
      // pastille de la couleur 1 devant le nom en 15, 4 au-dessous — remplacé.]
      return (
        <View key={`group-${key}`} style={[styles.groupBlock, index === 0 ? styles.groupBlockFirst : null]} testID={`journal-group-${key}-block`}>
        <View
          style={[styles.groupHeader, program === null ? null : { backgroundColor: journalGroupColor(program) }]}
          testID={`journal-group-${key}`}
        >
          {program === null ? <GradientFill stops={SILVER_BAND_STOPS} direction="vertical" testID={`journal-group-${key}-silver`} /> : null}
          <AccentBar accent={program === null ? null : journalGroupDeepColor(program)} style={styles.groupBar} testID={`journal-group-${key}-bar-left`} />
          <AccentBar accent={program === null ? null : journalGroupDeepColor(program)} style={[styles.groupBar, styles.groupBarRight]} testID={`journal-group-${key}-bar-right`} />
          <View style={styles.groupProgram} testID={`journal-group-${key}-program`}>
            <SmallCapsTitle text={program === null ? strings.planning.plan.noProgram : program.name} testID={`journal-group-${key}-name`} />
            {/* Hermann, 20/12/2026 : symbole du suivi de la douleur après le nom, une fois par programme (Figma « Calendrier — Journal — MVP », 20, à 8). */}
            {program?.painTracking ? <PainTrackingSymbol size={20} announced testID={`journal-group-${key}-pain`} /> : null}
          </View>
          {program === null ? null : (
            <Text style={styles.groupDates} numberOfLines={1} maxFontSizeMultiplier={1.6} testID={`journal-group-${key}-dates`}>
              {formatPeriod(program)}
            </Text>
          )}
        </View>
        </View>
      );
    }
    const routine = row.routine;
    const sessions = sessionsOf(routine);
    // D-695 : date de début et « au » + date de fin. [Date de création et année — remplacé.]
    const dates = journalDateColumn(routine, today);
    const isExpanded = expanded.has(routine.id);
    const name = titleOf(routine, sessions);
    // Recette du 19/11/2026 au soir (constat C) : glisser vers la gauche découvre Dupliquer et Supprimer, comme l'Agenda.
    const actions: readonly SwipeAction[] = [
      {
        key: "duplicate",
        label: strings.planning.calendar.duplicate,
        backgroundColor: colors.movementLevelAction,
        onPress: () => {
          setRevealed(null);
          router.push({ pathname: "/planning", params: { duplicateOf: routine.id } });
        },
      },
      {
        key: "delete",
        // Recette du 22/11/2026 (r22-j-supprimer) : « Terminer ». [« Supprimer » — remplacé.]
        label: strings.planning.journal.finish,
        backgroundColor: colors.danger,
        onPress: () => {
          setRevealed(null);
          planning.deletionPlan(routine.id).then(
            (plan) => {
              if (plan !== null) setDeleteCandidate({ routine, plan });
            },
            () => setActionFailed(true),
          );
        },
      },
    ];
    return (
      <View key={routine.id} style={styles.item} testID={`journal-item-${routine.id}`}>
        <SwipeActionsRow
          actions={actions}
          revealed={revealed === routine.id}
          onReveal={() => setRevealed(routine.id)}
          onHide={() => setRevealed((current) => (current === routine.id ? null : current))}
          onPress={() => toggle(routine.id)}
          accessibilityLabel={name}
          accessibilityState={{ expanded: isExpanded }}
          extraAccessibilityActions={[{ name: "open", label: t.edit, onAction: () => openRoutine(routine.id) }]}
          actionsHeight={JOURNAL_ROW_HEIGHT}
          actionWidth={JOURNAL_ACTION_WIDTH}
          actionsRightMargin={layout.screenGutter}
          // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
          nativeGesture
          testID={`journal-item-${routine.id}-swipe`}
        >
          <JournalRoutineCard
            date={dates.start}
            endPrefix={dates.endPrefix}
            end={dates.end}
            name={name}
            parcours={routine.entries.length > 1}
            // D-695 : exercices, fréquence et avancement. [Zones corporelles et « N créneaux, du … au … » — retirés de la
            // carte. 13/12/2026 : pastille du programme — remplacée par l'en-tête de groupe.]
            repetition={journalRepetitionLabel(routine)}
            exercises={journalExerciseNames(sessions)}
            progress={progressOf.get(routine.id) ?? 0}
            // Autres remarques du 17/12/2026, b : « 1er palier sur N » à droite de la ligne 3 ; sans palier, rien.
            level={(() => {
              const levels = levelSummaries.get(routine.id);
              return levels === undefined || levels.activeRank === null || levels.count === 0 ? null : { rank: levels.activeRank, count: levels.count };
            })()}
            planned={isActive(routine)}
            // D-638 : verre argenté, traits à la teinte foncée du programme (argent foncé sans programme).
            glass={{ accent: row.program === null ? null : journalGroupDeepColor(row.program) }}
            expanded={isExpanded}
            onOpen={() => openRoutine(routine.id)}
            onToggleExpanded={() => toggle(routine.id)}
            testID={`journal-card-${routine.id}`}
          />
        </SwipeActionsRow>
        {/* Recette du 14/12/2026 (Hermann, Routines : « lorsque je replie une carte, le contenu de la routine disparaît après que
            la routine de dessous ne soit remontée à sa place, il y a un chevauchement » ; « l'apparition et la disparition des
            éléments de la routine doivent se faire en tiroir ») : zone dépliée dans un tiroir (`DrawerReveal`, mouvement des
            tiroirs de la composition et des programmes) — à l'ouverture la zone s'étend de haut en bas et son contenu sort de
            sous la carte ; à la fermeture elle se raccourcit de bas en haut, le contenu disparaît sous la carte pendant que les
            cartes du dessous remontent avec son bord bas, sans chevauchement. « Réduire les animations » : immédiat. En cours
            de fermeture : retirée de l'accessibilité (le tiroir garde son dernier contenu pendant le mouvement : masquage porté
            par l'enveloppe). [Zone en fondu (`FadeView`), montée et démontée d'un coup — remplacé.] */}
        <View accessibilityElementsHidden={!isExpanded} importantForAccessibility={isExpanded ? "auto" : "no-hide-descendants"} testID={`journal-item-${routine.id}-drawer-host`}>
        <DrawerReveal open={isExpanded} testID={`journal-item-${routine.id}-drawer`}>
          {/* Déployé (DSF Journal § 4) : récapitulation des jours planifiés (recette du 19/11/2026 au soir, constat A),
          // puis composition. Recette du 20/11/2026 (r20-j-deploye — Hermann) : « conserver chaque lundi... retirer le
          // symbole, retirer la phrase sur le nombre de créneaux » ; « Retirer la première ligne de séparation » ;
          // « réduire un peu l'espace vertical entre le nom de la séance et la dernière ligne de la séance précédente
          // (cas du parcours) ». [Filet en tête, symbole du calendrier et ligne « N occurrences à venir · du … au … »
          // — remplacés.]
          // Recette du 20/11/2026 (r21-j-deploye — Hermann) : « Lorsqu'il n'y a pas de planification, retirer la ligne
          // vierge qui suit le cadre, retirer la séparation horizontale » ; « mettre le nom de la / des séance/s dans tous
          // les cas dans la zone déployée ». [Ligne de récurrence vide conservée ; nom réservé aux parcours — remplacé.]
          // [« Pas de planification » = pas de répétition (récurrence vide) ; filet retiré sous la première séance :
          // interprétations techniques.]
          // Recette du 21/11/2026 (a31-journal — Hermann : « supprimer la première ligne avec les jours de la semaine
          // affichés (informations visible en regardant la planification) ») : plus de récurrence en tête. [« Chaque
          // lundi… » en tête du déployé (r20-j-deploye) — remplacé.]
          // Recette du 14/12/2026 (Hermann, Routines : « les bandes verticales colorées à gauche et à droite doivent
          // apparaître aussi pour couvrir la hauteur du texte déplié » ; « le fond de la zone de texte dépliée doit aussi
          // être coloré de la couleur de la carte ») : `JournalRoutineExpansion`, collée à la carte. */}
          {/* Recette du 14/12/2026 (Hermann, Routines : « en mode déployé réduis aussi la hauteur du cadre de manière à ce que la
              marge en bas soit égale à celle d'en haut ») : la composition (`SessionCompositionTree`) porte 4 au-dessus et 8
              au-dessous de ses lignes ; marge du bas de la zone ramenée à celle du haut — 8 sous la dernière ligne quand le nom
              de la séance ouvre la zone (8 au-dessus), 12 quand la composition l'ouvre (8 + 4). [8 + 8 = 16 en bas — remplacé.] */}
          <JournalRoutineExpansion
            planned={isActive(routine)}
            glass={{ accent: row.program === null ? null : journalGroupDeepColor(row.program) }}
            // Recette du 14/12/2026, 15 h 40 (« déployées aussi ») : marges du haut et du bas réduites de 2, toujours égales —
            // 6 et 6 quand le nom ouvre la zone, 10 et 10 quand la composition l'ouvre. [8 et 8, 12 et 12 — remplacé.]
            topPadding={spacing[8] - 2}
            bottomPadding={(sessions.length > 0 && !isSameJournalName(sessions[0]!.name, name) ? 0 : spacing[4]) - 2}
            testID={`journal-item-${routine.id}-expanded`}
          >
            <View style={styles.expandedSessions}>
              {sessions.map((session, rank) => (
                <View key={`${session.id}-${rank}`} testID={`journal-item-${routine.id}-session-${rank}`}>
                  {/* Recette du 14/12/2026 (Hermann, 14 h, constat d : « cas d'un parcours, la barre de séparation doit être au
                      dessus du nom de la séance, pas en dessous ») : filet entre deux séances, au-dessus du nom. [Filet en tête de la
                      composition (`SessionCompositionTree`, `divider`), sous le nom — remplacé.] */}
                  {rank > 0 ? <View style={styles.sessionDivider} testID={`journal-item-${routine.id}-session-${rank}-divider`} /> : null}
                  {/* Recette du 14/12/2026 (Hermann, Routines : « le nom de la routine ne doit pas être rappelé lorsqu'il est
                      identique à celui affiché sur la carte ») : nom de la séance omis quand il est celui de la carte (routine
                      d'une séance au nom de la routine) ; conservé quand il diffère (séances d'un parcours, nom personnalisé).
                      [r21-j-deploye : « mettre le nom de la / des séance/s dans tous les cas dans la zone déployée » —
                      remplacé pour le nom identique à celui de la carte.] */}
                  {isSameJournalName(session.name, name) ? null : (
                    <Text style={styles.expandedSession} testID={`journal-item-${routine.id}-session-${rank}-name`}>
                      {session.name}
                    </Text>
                  )}
                  <SessionCompositionTree
                    tree={session.tree}
                    divider={false}
                    testID={`journal-item-${routine.id}-composition-${rank}`}
                  />
                </View>
              ))}
            </View>
          </JournalRoutineExpansion>
        </DrawerReveal>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
    {/* Haut d'écran partagé `TabbedScreen` (Hermann, 19/11/2026) : barre de titre à onglets du Calendrier et zone de contexte. D-725
        (Hermann, 29/12/2026) : bande du catalogue des Séances — recherche « Rechercher (N routines)… » et tri, puis bouton filtre et
        pastilles. [Ligne 1 « Actives N · Terminées N » (`ContextCounters`), ligne 2 Rechercher, Filtre (`FilterCommand`), Tri — remplacé.] */}
    <TabbedScreen
      title={strings.planning.calendar.title}
      palette={CALENDAR_PALETTE}
      tabs={calendarTabs("journal", onChangeView)}
      context={{
        kind: "custom",
        layout: "centered",
        content: (
          <SessionCatalogueContextBand
            total={ready ? visible.length : null}
            query={query}
            onChangeQuery={setQuery}
            texts={{
              placeholder: t.searchPlaceholder,
              countPlaceholder: (total) => t.searchRoutinesCount.replace("{routines}", countLabel(total, { one: t.routinesOne, many: t.routinesMany })),
              accessibilityLabel: t.searchAccessibility,
              clearLabel: t.searchClear,
              sortLabel: t.sort,
              testID: "journal-context",
              searchTestID: "journal-search",
            }}
            dimensionRow={
              <DimensionFilterRow
                pills={journalDimensionPills(dimensionReferentials, candidates, status, filters, programs, filterTexts)}
                // D-725 : « Bouton filtre actif seulement si un filtre autre que le Statut est posé ».
                filterActive={filterActive}
                roundLabel={tDimensions.openSheet}
                roundClearLabel={tDimensions.clearAll}
                openKey={openMenu}
                // Bouton rond : plein, il efface tous les filtres (le Statut reste) ; sinon il ouvre la feuille globale.
                onPressRound={() => {
                  setOpenMenu(null);
                  if (filterActive) setFilters(EMPTY_SESSION_FILTERS);
                  else openSheet();
                }}
                onPressPill={(key) => setOpenMenu((current) => (current === key ? null : (key as JournalDimension)))}
                onGeometry={setPanelGeometry}
                onClearPill={(key) => {
                  if (key !== "status") setFilters(withJournalDimension(filters, key as Exclude<JournalDimension, "status">, new Set()));
                }}
                maskColor={CALENDAR_PALETTE.context}
                testID="journal-dimension-filters"
                roundTestID="journal-filter"
              />
            }
          />
        ),
      }}
      // UI-FAB-01 (D-558, D-559) : bouton flottant calendrier « + » — créer une routine (planification habituelle, même action
      // que l'ancien bouton Planifier de la zone de contexte, retiré).
      floatingCreate={{
        variant: "calendar",
        label: strings.shared.floatingCreate.createRoutine,
        onPress: () => router.push({ pathname: "/planning", params: { date: today } }),
      }}
    >

      <View ref={body} style={styles.listFade} onLayout={() => body.current?.measureInWindow?.((_x, y) => setContextBottom(y + CONTEXT_BAND_FADE_HEIGHT))} testID="journal-body">
      <SwipeScrollLockContext.Provider value={lockList}>
      {/* Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change à
          chaque fois. ») : compteur (Planifiées, Terminées), filtres ou recherche changés — toute la liste est remplacée d'un seul fondu
          standard (`FadeOnKeyChange`, clé `listContentKey`), sans remontage (position de défilement gardée). [Remplacement instantané
          — remplacé.] [Recherche : fondu de toute la liste — remplacé le 28/12/2026 par l'animation ligne par ligne
          (`SearchMotionProvider`, décision de Hermann).] */}
      <FadeOnKeyChange remount={false} contentKey={listKey} style={styles.listFade} testID="journal-list-fade">
      <SearchMotionProvider motion={searchMotion}>
      <SearchMotionFlatList
        ref={listRef}
        data={ready ? rows : NO_ROWS}
        keyExtractor={journalRowKey}
        renderItem={({ item, index }) => <SearchMotionItem>{renderRow(item, index)}</SearchMotionItem>}
        initialNumToRender={JOURNAL_INITIAL_ROWS}
        windowSize={JOURNAL_WINDOW_SCREENS}
        scrollEnabled={!swipeLocked}
        style={styles.list}
        // Comme le Catalogue : la liste remonte sous la part fondue de la bande et défile derrière elle.
        contentContainerStyle={[styles.listContent, { paddingBottom: navigationBarTotalHeight() + insets.bottom + spacing[24] }]}
        showsVerticalScrollIndicator={false}
        // Messages de la liste (erreur, liste vide, aucun résultat) au-dessus des lignes, comme avant.
        ListHeaderComponent={
          loadFailed || actionFailed || (ready && visible.length === 0) ? (
            <>
            {loadFailed ? (
              <FadeText style={styles.message} testID="journal-load-error">
                {t.loadError}
              </FadeText>
            ) : null}
            {ready && !loadFailed && all.length === 0 ? (
              <FadeText style={styles.message} testID="journal-empty">
                {t.empty}
              </FadeText>
            ) : null}
            {actionFailed ? (
              <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="journal-action-error">
                {strings.planning.calendar.actionError}
              </FadeText>
            ) : null}
            {ready && all.length > 0 && visible.length === 0 ? (
              <FadeText style={styles.message} testID="journal-no-result">
                {t.noResult}
              </FadeText>
            ) : null}
            </>
          ) : null
        }
        testID="journal-list"
      />
      </SearchMotionProvider>
      </FadeOnKeyChange>
      </SwipeScrollLockContext.Provider>
      </View>

      {/* Recette du 23/11/2026 (d3) : nombre de créneaux supprimés par D-566 « Supprimer », message déposé par « Planifier ». */}
      <View pointerEvents="box-none" style={[styles.noticeAnchor, { bottom: navigationBarTotalHeight() + insets.bottom + spacing[16] }]}>
        <TransientNotification message={notice} onDismiss={() => {
          setNotice(null);
          setNoticeDuration(undefined);
        }} testID="journal-notice" {...(noticeDuration !== undefined ? { durationMs: noticeDuration } : {})} />
      </View>

      {deleteCandidate !== null ? (
        // Recette du 20/11/2026 (constat D — « Dans le Journal on supprime toutes les occurrences ») : la routine et tous ses
        // créneaux. [« Supprimer la planification ? » — remplacé.]
        // D-537 et recette du 20/11/2026 (r21-j-supprimer — Hermann : « le message ne doit pas inclure les créneaux déjà
        // exécutés dans le nombre annoncé, et ces créneaux ne doivent pas être supprimés. Seul les créneaux non exécutés
        // (passés et futurs) peuvent être effacés » ; sans créneau à supprimer : « enlever le texte et mettre dans le titre
        // "la routine <Nom de la routine> sera supprimée" »). Variantes « Titre seul » / « Titre et message ».
        <DecisionDialog
          // Recette du 20/11/2026 (Hermann : « Remettre le bouton Annuler à côté du bouton Confirmer, les deux au même format » —
          // suppression de routine et d'occurrence) : deux actions côte à côte du composant partagé. [« Annuler » en haut à gauche,
          // « Confirmer » pleine largeur (D-537) — remplacé.]
          title={
            deleteCandidate.plan.count === 0
              ? fillTemplate(strings.planning.deleteRoutine.titleNamed, { name: titleOf(deleteCandidate.routine, sessionsOf(deleteCandidate.routine)) })
              : strings.planning.deleteRoutine.title
          }
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message={deletionMessage(deleteCandidate.plan)}
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={strings.planning.deleteRoutine.cancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={strings.planning.deleteRoutine.confirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={() => removeRoutine(deleteCandidate.routine.id)}
          testIDPrefix="journal-delete"
        />
      ) : null}
    </TabbedScreen>
      {/* D-725 : panneaux des pastilles, dans la couche des onglets (au-dessus de la barre et du bouton flottant), comme au catalogue des
          Séances (`DimensionPanelLayer`). */}
      <View
        ref={menuHost}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        onLayout={() => menuHost.current?.measureInWindow?.((_x, y) => setMenuHostTop(y))}
        testID="journal-dimension-menu-host"
      >
        <TabsOverlaySlot>
          <DimensionPanelLayer
            panel={panel}
            geometry={panelGeometry}
            hostTop={overlayTop ?? menuHostTop}
            bounds={menuBounds}
            onDismiss={() => setOpenMenu(null)}
            testID="journal-dimension-panel"
          />
        </TabsOverlaySlot>
      </View>
    </View>
  );
}

const NO_REFERENTIALS: DimensionReferentials = { categories: [], bodyZones: [], equipment: [] };

/** D-725 : catégories et zones actives, matériel actif (comme au catalogue des Séances) ; une lecture en échec laisse sa liste vide. */
function readDimensionReferentials(service: ReferentialService): Promise<DimensionReferentials> {
  const safely = <T,>(read: (() => Promise<readonly T[]>) | null): Promise<readonly T[]> =>
    read === null
      ? Promise.resolve([])
      : read().catch((error: unknown) => {
          console.error("Les valeurs des filtres des routines n'ont pas pu être lues.", error);
          return [] as readonly T[];
        });
  return Promise.all([
    safely(typeof service.listCategories === "function" ? () => service.listCategories() : null),
    safely(typeof service.listBodyZones === "function" ? () => service.listBodyZones() : null),
    safely(typeof service.listEquipment === "function" ? () => service.listEquipment() : null),
  ]).then(([categories, bodyZones, equipment]) => ({
    categories: listAssignableCategories(categories).map(({ id, name }) => ({ id, name })),
    bodyZones: listAssignableBodyZones(bodyZones).map(({ id, name }) => ({ id, name })),
    equipment: equipment.filter((item) => item.isActive !== false).map(({ id, name }) => ({ id, name })),
  }));
}

/** Message du dialogue de suppression (D-537) : sans historique, « La routine et ses N créneaux… » ; avec, archivage. */
export function deletionMessage(plan: RoutineDeletionPlan): string {
  const tDelete = strings.planning.deleteRoutine;
  if (plan.count === 0) return "";
  if (plan.history) return plan.count === 1 ? tDelete.archiveOne : fillTemplate(tDelete.archiveMany, { count: String(plan.count) });
  return plan.count === 1 ? tDelete.messageOne : fillTemplate(tDelete.messageMany, { count: String(plan.count) });
}

/** D-638 (DSF Routines — couleurs des programmes § 1) : bande de 42 ; 28 au-dessus (12 pour la première), 12 au-dessous. */
const GROUP_BAND_HEIGHT = 42;
// Recette du 14/12/2026 (Hermann : « Réduit de 8 px l'espace entre le programme et la carte du dessus ») : 20. [28 (D-638) — remplacé.]
const GROUP_GAP_ABOVE = 20;
const GROUP_GAP_ABOVE_FIRST = 12;
const GROUP_GAP_BELOW = 12;

/**
 * D-638 (Hermann, 14/12/2026) : nom du programme en petites capitales imitées (Inter n'a pas la fonction) — tout en majuscules,
 * première lettre de chaque mot en 15, les autres en 12, Semi Bold, espacement des lettres +6 %.
 */
export function smallCapsParts(text: string): readonly { readonly text: string; readonly initial: boolean }[] {
  const parts: { text: string; initial: boolean }[] = [];
  for (const token of text.toLocaleUpperCase("fr-FR").split(/(\s+)/)) {
    if (token === "") continue;
    if (/^\s+$/.test(token)) {
      parts.push({ text: token, initial: false });
      continue;
    }
    const [first, ...rest] = Array.from(token);
    parts.push({ text: first!, initial: true });
    if (rest.length > 0) parts.push({ text: rest.join(""), initial: false });
  }
  return parts;
}

function SmallCapsTitle({ text, testID }: { readonly text: string; readonly testID: string }) {
  return (
    <Text style={styles.groupName} numberOfLines={1} maxFontSizeMultiplier={1.6} accessibilityLabel={text} testID={testID}>
      {smallCapsParts(text).map((part, index) => (
        <Text key={index} style={part.initial ? styles.groupInitial : null} testID={part.initial ? `${testID}-initial` : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}

/** Actions glissées de la taille de l'Agenda (DSF Agenda § 6 : 90 de large), de la hauteur de la carte. */
const JOURNAL_ACTION_WIDTH = 90;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Figma : « Planifiées » (« Actives » sur la maquette) et « Terminées » en gris #595E66, nombres en #333 (14).
  list: { flex: 1, marginTop: -CONTEXT_BAND_FADE_HEIGHT },
  /** Cadre du fondu commun de la liste (règle « Animation des listes », 27/12/2026). */
  listFade: { flex: 1 },
  // D-638 : 12 au-dessus de la première bande, portés par la bande (`groupBlockFirst`). [8 en haut de la liste — remplacé.]
  listContent: { paddingTop: CONTEXT_BAND_FADE_HEIGHT },
  // D-695 (Hermann, 14/12/2026) : « Espace de 4 pt entre les cartes ». [DSF Journal § 1 : cartes espacées de 8 — remplacé.]
  // D-638 (DSF Routines — couleurs des programmes § 1) : éléments empilés sans écart ; carte de 90 — 3 de marge interne en haut et
  // en bas autour du cadre de 84, soit 6 visibles entre deux cadres. [Recette du 14/12/2026 : cadre de 80, 2 au-dessus et 6
  // au-dessous — remplacé.]
  // Recette du 14/12/2026 (Hermann : « Réduit de 2px en haut et en bas la marge des cartes ») : 1 en haut et en bas, soit 2 visibles
  // entre deux cadres (carte de 86). [3 et 3 (D-638, carte de 90) — remplacé.]
  // Recette du 14/12/2026, 15 h 40 (« Réduire de 2 la marge en haut et en bas des cartes […], ne pas changer leur position ») :
  // carte de 80 (`JOURNAL_ROW_HEIGHT`), 3 en haut et en bas — pas de la liste inchangé (86), 6 visibles entre deux cadres.
  // [1 et 1 autour de la carte de 84 — remplacé.]
  item: { paddingTop: 3, paddingBottom: 3 },
  // D-638 (DSF Routines — couleurs des programmes § 1 et 2) : élément d'en-tête de 82 (28 + bande 42 + 12), 66 pour le premier (12 +
  // 42 + 12). Bande : pleine largeur, angles droits, sans liseré, texte centré verticalement ; nom à la marge de contenu (16), dates
  // à 10 de la marge droite. [D-695 : en-tête de 32, texte à 10 du haut, pastille de 10, 4 au-dessous — remplacé.]
  groupBlock: { paddingTop: GROUP_GAP_ABOVE, paddingBottom: GROUP_GAP_BELOW },
  groupBlockFirst: { paddingTop: GROUP_GAP_ABOVE_FIRST },
  groupHeader: {
    height: GROUP_BAND_HEIGHT,
    paddingLeft: layout.screenGutter,
    paddingRight: layout.screenGutter + 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[8],
  },
  groupBar: { position: "absolute", top: 0, bottom: 0, left: 0, width: 6 },
  groupBarRight: { left: undefined, right: 0 },
  groupProgram: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: spacing[8] },
  // Petites capitales imitées : Inter Semi Bold #141414 ; majuscules réduites en 12, initiales en 15 (`groupInitial`), +6 %.
  groupName: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, letterSpacing: 12 * 0.06, color: colors.textPrimary, flexShrink: 1 },
  groupInitial: { fontSize: 15, letterSpacing: 15 * 0.06 },
  groupDates: { ...type.supporting, lineHeight: undefined, color: colors.textSecondary, flexShrink: 0 },
  // [Zone dépliée aux marges de l'écran, 8 sous la carte (`expanded`) — remplacé le 14/12/2026 par `JournalRoutineExpansion`.]
  // Séances d'un parcours rapprochées (r20-j-deploye, 20/11/2026).
  expandedSessions: { gap: spacing[4] },
  // Même filet que celui de la composition (`SessionCompositionTree`) : 1, retrait de 8, couleur des séparateurs ; 4 au-dessus du nom.
  sessionDivider: { height: 1, marginHorizontal: spacing[8], marginBottom: spacing[4], backgroundColor: colors.divider },
  expandedSession: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 14, color: colors.textPrimary },
  message: { ...type.body, color: colors.textSecondary, textAlign: "center", paddingVertical: spacing[24] },
  error: { ...type.supporting, color: colors.danger, marginTop: spacing[8], paddingHorizontal: layout.screenGutter },
  // Message temporaire : ancrage des Catalogues (`SessionCatalogueList`), au-dessus de la barre de navigation.
  noticeAnchor: { position: "absolute", left: layout.screenGutter, right: layout.screenGutter, height: minTouchTarget },
});
