import { useRouter } from "expo-router";
import { memo, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Image } from "expo-image";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { sameValue } from "@/shared/utils/sameValue";
import { RevealProvider, RevealTarget, scrollReveal } from "@/shared/ui/RevealHighlight";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";

import { addDays, deloadPercentOn, formatLocalDate, mondayOf, parseLocalDate, weekdayOf, type LocalDate, type Routine } from "@/domain/planning/Routine";
import type { AgendaExecution, OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { Occurrence } from "@/domain/planning/occurrences";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { takePlanningNoticeEntry } from "@/features/planning/planningNotice";
import { primeOccurrenceOpening } from "@/features/planning/routineOpeningRelay";
import { PlanningNoticeHost } from "@/features/planning/PlanningNoticeHost";
import { agendaFooter, cardProgramLabels, dayPrefix, dayToPlace, dateLabel, footerAccessibility } from "@/features/planning/agendaFooter";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningPopover } from "@/features/planning/PlanningWheelPopover";
import { CALENDAR_HEIGHT, usePeriodCalendarWidth } from "@/features/programs/PeriodDrawer";
import type { CardProgram } from "@/features/programs/ProgramService";
import { buildAgendaGroups, executedProjections, mergeAgendaExecutions, type AgendaCard, type AgendaGroup, type AgendaListView } from "@/features/planning/agendaCards";
import { routineTitle } from "@/features/planning/journal";
import { ParcoursBadge } from "@/features/planning/ParcoursBadge";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SwipeActionsRow, type SwipeAction } from "@/features/activities/SwipeActionsRow";
import { usePlanningService } from "@/features/planning/PlanningServiceContext";
import { useOptionalProgramService } from "@/features/programs/ProgramServiceContext";
import { strings } from "@/shared/i18n";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { formatWeekLabel } from "@/features/planning/agendaFormat";
import { AGENDA_STATUS_COLOR, AgendaCardFooter, AgendaCardFrame, ParcoursRailStart, ParcoursStep, RoutineAgendaCard } from "@/features/planning/RoutineAgendaCard";
import { executionParams } from "@/features/execution/executionChain";
import { withExecutedComparison } from "@/features/execution/executedValues";
import { useBodyZonesReferential } from "@/features/activities/useBodyZonesReferential";
import { SessionCompositionTree } from "@/features/sessions/SessionCompositionTree";
import { projectSessionTree, projectSnapshotForCatalogue, type CatalogueCategoryRef, type CatalogueTreeLine, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { applyLevelToStructure, reduceVolume, type LevelAssignment } from "@/domain/planning/levelApplication";
import { useSessionService } from "@/features/sessions/SessionServiceContext";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { CALENDAR_PALETTE, calendarTabs, type CalendarView } from "@/features/planning/CalendarViewTabs";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { TodayIcon } from "@/features/planning/TodayIcon";
import { requestPlanningSheet } from "@/features/planning/planningSheetRelay";
import { agendaRoutineFilter, setAgendaRoutineFilter } from "@/features/planning/agendaRoutineFilter";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { useVisibleFocusEffect } from "@/shared/ui/TopTabPanes";
import { colors, dimensions, layout, spacing, type } from "@/shared/ui/tokens";
import { FadeOnKeyChange, FadeText, FadeView } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { traceLatency } from "@/shared/utils/latencyTrace";
import { displayKey, displayMemory, writeVersionOf } from "@/features/planning/calendarMemory";

/**
 * Calendrier — vue Agenda (ancienne vue Semaine, CE-UI-03 ; D-532 à D-534, CE-UI-15, DSF Agenda — Planning du
 * 19/11/2026 ; Figma « Agenda — Planning (proposition) » `12580:27335`).
 *
 * [Remplacé le 19/11/2026 (D-533, D-534) : la bande à deux lignes (intervalle « 3 – 9 août 2026 », Aujourd'hui en
 * pilule), les sections « N prévue(s) » et une carte de séance par contenu retenu. Désormais : zone de contexte à trois
 * lignes (mois en doubles flèches, semaine « du 16 au 22 » en flèches simples, « Aujourd'hui » en texte et Planifier) ;
 * rangée de sept cartes 46 × 64 ; liste regroupée par jour (trait fin entre deux jours) ; une carte par occurrence de
 * routine (`RoutineAgendaCard`), séances dans le déployé ; Dupliquer / Supprimer glissés pour la routine. Le reste
 * ci-dessous décrit le comportement conservé.]
 *
 * - En-tête : navigation Jour | Semaine | Mois (composant partagé des Catalogues). Jour et Mois sont hors de cette
 *   tranche : présents, indisponibles.
 * - Bande : semaine précédente/suivante, intervalle « 3 – 9 août 2026 », Aujourd'hui, Planifier.
 * - Barre des 7 jours (colonnes égales, points d'occurrence) ; sections journalières chronologiques « N prévue(s) ».
 *   RM-046 : toucher un jour place sa section en tête ; le défilement sélectionne le jour en tête.
 * - Une carte par contenu retenu d'une occurrence, dans l'ordre de la liste de la Routine (RM-043). Zone
 *   principale → modification de la Routine ; chevron → déployer (récurrence et composition) ; Démarrer → Exécution
 *   (contrat PRE-10 `/execution?sessionId=`) ; glissé → Dupliquer / Supprimer (CE-UI-03 §12).
 * Cartes, parcours et navigation du 23/12/2026 (Hermann ; Figma `15714:28800` Historique, `15714:29221` Agenda) : cartes
 * blanches avec photo (`RoutineAgendaCard`), bande pleine à deux lignes (« Semaine du 21 au 27 déc. » entre deux flèches, puis les
 * sept jours sur toute la largeur), Historique du plus récent au plus ancien, sans bouton « + ».
 * [Mois entre doubles flèches, rangée de jours entre flèches de semaine (D-538, D-559), bande fondue, rangées teintées — remplacés.]
 *
 * - Occurrences passées présentées et rejouables (D-525, remplace RM-049) ; une Séance archivée ou supprimée n'est
 *   plus proposée.
 */

const t = strings.planning;
/** D-538 : point de 4 par séance du jour. [5 — remplacé.] */
const DOT_SIZE = 4;
/** Maquette du 23/12/2026 : quatre points au plus. [3 — remplacé.] */
const MAX_DOTS = 4;
/** Actions glissées de 90, à la hauteur de la carte. [52 (DSF Agenda § 6) — remplacé.] */
const AGENDA_ACTION_WIDTH = 90;

/**
 * Suppression depuis l'Agenda : créneau entier (Routine à une Séance, D-537) ou Séance seule d'un parcours (D-553, arbitrage 9 ;
 * `sessionIndex` : rang dans la liste des séances de l'occurrence).
 */
type DeleteCandidate = { readonly routine: Routine; readonly occurrenceKey: string; readonly sessionIndex: number | null };

function todayLocal(): LocalDate {
  return formatLocalDate(new Date());
}

export function formatWeekRange(monday: LocalDate): string {
  const start = parseLocalDate(monday);
  const end = parseLocalDate(addDays(monday, 6));
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const sameYear = start.getFullYear() === end.getFullYear();
  const parts = (date: Date) => ({ day: String(date.getDate()), month: t.months[date.getMonth()]!, year: String(date.getFullYear()) });
  const left = sameMonth ? String(start.getDate()) : fillTemplate(sameYear ? t.dates.dayMonth : t.dates.dayMonthYear, parts(start));
  return fillTemplate(t.dates.range, { start: left, end: fillTemplate(t.dates.dayMonthYear, parts(end)) });
}

export function formatDayTitle(day: LocalDate): string {
  const date = parseLocalDate(day);
  return fillTemplate(t.dates.weekdayDayMonth, { weekday: t.weekdayNames[weekdayOf(day) - 1]!, day: String(date.getDate()), month: t.months[date.getMonth()]! });
}

export function plannedCountLabel(count: number): string {
  return fillTemplate(count === 1 ? t.calendar.planned.one : t.calendar.planned.other, { count: String(count) });
}

/** Doubles flèches du mois (Figma « icon/mois précédent / suivant », 30 × 24 : deux flèches décalées de 7). */
export function DoubleChevron({ source }: { readonly source: number }) {
  return (
    <View style={styles.doubleChevron}>
      <Image source={source} style={[styles.chevron, styles.chevronFirst]} accessible={false} />
      <Image source={source} style={[styles.chevron, styles.chevronSecond]} accessible={false} />
    </View>
  );
}

/** Liste continue de l'Agenda (constat C, 20/11/2026) : semaines chargées d'abord, ajoutées en fin de défilement, au plus. [Choix technique.] */
// Recette du 21/11/2026 (constat e — « l'Agenda met environ 2 s à s'afficher ») : deux semaines au premier affichage, les suivantes
// en fin de défilement. [Quatre semaines — remplacé ; choix technique.]
const AGENDA_WEEKS_INITIAL = 2;
const AGENDA_WEEKS_STEP = 4;
const AGENDA_WEEKS_MAX = 52;
/**
 * Recette du 23/12/2026 (Hermann : « Le défilement est saccadé ») : jours dessinés d'emblée à partir du jour placé en tête ; les
 * suivants arrivent un par image. [Toutes les semaines ajoutées en une fois — remplacé ; choix technique.]
 */
const DAYS_AT_ONCE = 3;
/** Jour de la liste : redessiné seulement si ce qu'il montre (`shown`) a changé. */
const DaySection = memo(
  function DaySection({ render }: { readonly shown: unknown; readonly render: () => ReactNode }) {
    return render();
  },
  (before, after) => sameValue(before.shown, after.shown),
);
/**
 * Semaines de la liste : `week`, la semaine ouverte ; `start` recule quand on remonte la liste, `weeks` compte depuis `start`.
 * Prolongée d'au plus `AGENDA_WEEKS_MAX` semaines de chaque côté de `week`.
 */
type AgendaRange = { readonly week: LocalDate; readonly start: LocalDate; readonly weeks: number };
/**
 * Règle de performance (27/12/2026) : paliers et valeurs des créneaux déjà calculés pour une version des écritures et un jour (`key`) :
 * créneaux traités (`routine|clé`), rangs et nombre de paliers par routine, valeurs par créneau et séance, séances lues.
 */
/**
 * Audit indépendant du 27/12/2026 (F05 : « différer les arbres hors écran/repliés ») : de quoi composer le détail déplié d'un créneau —
 * séance, valeurs du palier (`null` : séance de référence d'une phase allégée sans palier, D-719) et réduction de la phase allégée
 * (D-711). L'arbre n'est composé qu'au dépli (`levelTreeOf`), avec les mêmes règles qu'avant. [Arbres de tous les créneaux composés au
 * chargement — remplacé ; choix technique.]
 */
type LevelDetail = { readonly session: StructuredSession; readonly assignments: readonly LevelAssignment[] | null; readonly percent: number | null };
function levelTreeOf(detail: LevelDetail): readonly CatalogueTreeLine[] {
  if (detail.assignments === null) return projectSessionTree(reduceVolume(detail.session, detail.percent!));
  const levelled = { structure: applyLevelToStructure(detail.session, detail.assignments) };
  return projectSessionTree(detail.percent === null ? levelled : reduceVolume(levelled, detail.percent));
}
type LevelCache = {
  readonly key: string;
  readonly done: Set<string>;
  /**
   * Créneaux en cours de calcul et leur calcul : un autre chargement ne le relance pas, il l'attend (décision de Hermann du 27/12/2026,
   * affichage en un seul temps). [Ensemble des créneaux en cours, résultat publié à la fin du calcul — remplacé ; choix technique.]
   */
  readonly running: Map<string, Promise<void>>;
  readonly ranks: Map<string, { readonly ranks: Map<string, number>; readonly count: number }>;
  readonly details: Map<string, LevelDetail>;
  readonly sessions: Map<string, Promise<StructuredSession | null>>;
};
type LevelRanks = ReadonlyMap<string, { readonly ranks: ReadonlyMap<string, number>; readonly count: number }>;
type ProgramServiceOf = NonNullable<ReturnType<typeof useOptionalProgramService>>;
type SessionServiceOf = ReturnType<typeof useSessionService>;
/**
 * Paliers déjà calculés, par service des programmes (portée) : un seul cache, celui de la version des écritures et du jour courants
 * (capacité 1), partagé par l'Agenda et l'Historique — un onglet remonté reprend les créneaux déjà calculés. [Cache propre à l'écran,
 * perdu à chaque changement d'onglet — remplacé ; choix technique.]
 */
const levelCaches = new WeakMap<object, LevelCache>();
/** Données de l'Agenda nécessaires aux paliers (`agendaData`). */
type LevelInputs = { readonly routines: readonly Routine[]; readonly occurrences: readonly Occurrence[]; readonly executions: readonly OccurrenceExecution[]; readonly version?: string };
const NO_LEVELS: { readonly ranks: LevelRanks; readonly details: ReadonlyMap<string, LevelDetail> } = { ranks: new Map(), details: new Map() };

/**
 * Décision de Hermann du 27/12/2026 (« paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite » ; réponse : « oui ») :
 * paliers et valeurs des créneaux de `inputs`, calculés pendant le chargement — l'écran ne montre les cartes qu'avec eux. Mêmes calculs
 * qu'avant (`slotLevelsFor`, séances lues une fois par séance distincte) ; un créneau déjà calculé pour la version et le jour n'est pas
 * recalculé, un créneau en cours de calcul est attendu. [Calcul lancé par un effet après l'affichage des cartes, étiquettes ajoutées
 * ensuite — remplacé.]
 */
async function slotLevelsOf(
  programService: ProgramServiceOf | null,
  sessionService: SessionServiceOf,
  inputs: LevelInputs,
  loadKey: string,
): Promise<{ readonly ranks: LevelRanks; readonly details: ReadonlyMap<string, LevelDetail> }> {
  const service = programService?.routineLevels ?? null;
  if (service === null || programService === null) return NO_LEVELS;
  const { routines, occurrences, executions } = inputs;
  const today = programService.today();
  const cacheKey = `${inputs.version ?? loadKey}|${today}`;
  const known = levelCaches.get(programService);
  const cache: LevelCache =
    known?.key === cacheKey ? known : { key: cacheKey, done: new Set(), running: new Map(), ranks: new Map(), details: new Map(), sessions: new Map() };
  levelCaches.set(programService, cache);
  const attached = new Set(routines.filter((routine) => routine.programId != null).map((routine) => routine.id));
  // Créneaux pas encore calculés pour cette version et ce jour ; ceux en cours de calcul sont attendus.
  const pending = new Map<string, Occurrence[]>();
  const waits = new Set<Promise<void>>();
  for (const occurrence of occurrences) {
    const id = `${occurrence.routineId}|${occurrence.key}`;
    if (!attached.has(occurrence.routineId) || cache.done.has(id)) continue;
    const running = cache.running.get(id);
    if (running !== undefined) {
      waits.add(running);
      continue;
    }
    const list = pending.get(occurrence.routineId);
    if (list === undefined) pending.set(occurrence.routineId, [occurrence]);
    else list.push(occurrence);
  }
  const concerned = routines.filter((routine) => pending.has(routine.id));
  if (concerned.length > 0) {
    // Séances lues une fois tant que rien n'est écrit (une séance modifiée est prise telle qu'elle est au chargement suivant).
    const sessionOf = (sessionId: string) => {
      let read = cache.sessions.get(sessionId);
      if (read === undefined) {
        read = sessionService.getSessionForConsultation(sessionId);
        cache.sessions.set(sessionId, read);
      }
      return read;
    };
    const slotsByRoutine = new Map(concerned.map((routine) => [routine.id, pending.get(routine.id)!.map((occurrence) => ({ key: occurrence.key, date: occurrence.date }))] as const));
    const compute = async () => {
      const computed = await service.slotLevelsFor(concerned, today, slotsByRoutine, { executions });
      // Constat de Hermann du 27/12/2026 (« j'estime à 0,8s la transition entre les écrans Routine, Historique, Agenda ») et règle
      // permanente « Performance des listes » (règle 1) : séances des créneaux lues en une lecture groupée, mêmes séances qu'une à une.
      // [Une lecture par séance distincte — remplacé ; choix technique.]
      const needed = new Set<string>();
      for (const routine of concerned) {
        if (!computed.has(routine.id)) continue;
        for (const slot of computed.get(routine.id)?.slots.values() ?? []) for (const sessionId of slot.assignments.keys()) needed.add(sessionId);
        for (const occurrence of pending.get(routine.id)!)
          if (deloadPercentOn(routine, occurrence.key.slice(0, 10)) !== null) for (const content of occurrence.contents) needed.add(content.sessionId);
      }
      const missing = [...needed].filter((sessionId) => !cache.sessions.has(sessionId));
      if (missing.length > 1 && typeof sessionService.getSessionsForConsultation === "function") {
        const batch = sessionService.getSessionsForConsultation(missing);
        for (const sessionId of missing) cache.sessions.set(sessionId, batch.then((read) => read.get(sessionId) ?? null));
      }
      // Séances lues une à une (une lecture par séance distincte, jamais par créneau).
      for (const routine of concerned) {
        const own = pending.get(routine.id)!;
        // Calcul en échec (journalisé par le service) : la routine n'a ni palier ni valeurs, comme avant ; recalculée au chargement suivant.
        if (!computed.has(routine.id)) continue;
        const levels = computed.get(routine.id) ?? null;
        try {
          const details: [string, LevelDetail][] = [];
          for (const [key, slot] of levels?.slots ?? []) {
            // D-711 : créneau d'une phase allégée — séries, tableaux et tours réduits après le palier.
            const percent = deloadPercentOn(routine, key.slice(0, 10));
            for (const [sessionId, assignments] of slot.assignments) {
              const session = await sessionOf(sessionId);
              if (session === null) continue;
              details.push([`${routine.id}|${key}|${sessionId}`, { session, assignments, percent }]);
            }
          }
          // D-719 (registre ch. 07, Hermann, 26/12/2026 : « aucun palier par défaut […] la routine se répète à chaque cycle avec ses valeurs de
          // référence, la semaine allégée réduisant ces valeurs ») : créneau d'une phase allégée sans palier — séance de référence réduite.
          const covered = new Set(details.map(([id]) => id));
          for (const occurrence of own) {
            const percent = deloadPercentOn(routine, occurrence.key.slice(0, 10));
            if (percent === null) continue;
            for (const content of occurrence.contents) {
              const id = `${routine.id}|${occurrence.key}|${content.sessionId}`;
              if (covered.has(id)) continue;
              const session = await sessionOf(content.sessionId);
              if (session === null) continue;
              covered.add(id);
              details.push([id, { session, assignments: null, percent }]);
            }
          }
          for (const occurrence of own) cache.done.add(`${routine.id}|${occurrence.key}`);
          for (const [id, detail] of details) cache.details.set(id, detail);
          if (levels === null && details.length === 0) continue;
          const entry = cache.ranks.get(routine.id) ?? { ranks: new Map<string, number>(), count: 0 };
          for (const [key, slot] of levels?.slots ?? []) entry.ranks.set(key, slot.rank);
          cache.ranks.set(routine.id, { ranks: entry.ranks, count: levels === null ? entry.count : levels.count });
        } catch (error: unknown) {
          console.error("Les paliers des créneaux n'ont pas pu être lus.", routine.id, error);
        }
      }
    };
    // Résultat gardé pour sa version même si l'écran a changé entre-temps ; seule une version plus récente l'écarte.
    const work = compute()
      .catch((error: unknown) => console.error("Les paliers des créneaux n'ont pas pu être lus.", error))
      .finally(() => {
        for (const own of pending.values()) for (const occurrence of own) cache.running.delete(`${occurrence.routineId}|${occurrence.key}`);
      });
    for (const own of pending.values()) for (const occurrence of own) cache.running.set(`${occurrence.routineId}|${occurrence.key}`, work);
    waits.add(work);
  }
  await Promise.all(waits);
  if (cache.ranks.size === 0 && cache.details.size === 0) return NO_LEVELS;
  return { ranks: new Map([...cache.ranks].map(([routineId, entry]) => [routineId, { ranks: new Map(entry.ranks), count: entry.count }] as const)), details: new Map(cache.details) };
}

/**
 * Bas de carte (programme › phase, Hermann, 23/12/2026) lu pendant le chargement, avec les cartes (décision de Hermann du 27/12/2026,
 * affichage en un seul temps) ; gardé pour la version des écritures et les programmes demandés (capacité 1 par service), comme avant
 * où il n'était relu qu'avec des routines relues. `null` : lecture en échec (journalisée), le bas de carte précédent est gardé.
 * [Lu par un effet après l'affichage des cartes — remplacé.]
 */
const cardProgramReads = new WeakMap<object, { readonly key: string; readonly value: Promise<ReadonlyMap<string, CardProgram>> }>();
function cardProgramsOf(programService: ProgramServiceOf | null, routines: readonly Routine[], version: string | undefined): Promise<ReadonlyMap<string, CardProgram> | null> {
  if (programService === null) return Promise.resolve(new Map());
  const ids = new Set(routines.flatMap((routine) => (routine.programId == null ? [] : [routine.programId])));
  const key = version === undefined ? null : `${version}|${[...ids].sort().join(",")}`;
  const known = key === null ? undefined : cardProgramReads.get(programService);
  const value = known !== undefined && known.key === key ? known.value : programService.cardPrograms(ids);
  if (key !== null && value !== known?.value) {
    cardProgramReads.set(programService, { key, value });
    value.catch(() => {
      if (cardProgramReads.get(programService)?.value === value) cardProgramReads.delete(programService);
    });
  }
  return value.catch((error: unknown) => {
    console.error("Les programmes des cartes n'ont pas pu être lus.", error);
    return null;
  });
}

/**
 * Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide » ;
 * réponse : « oui ») : affichage complet d'une fenêtre de l'Agenda (données, paliers, bas de cartes), partagé par l'Agenda et
 * l'Historique (mêmes données, seule la liste construite diffère). Clé : version des écritures | jour | début | semaines.
 */
type AgendaDisplay = {
  readonly routines: readonly Routine[];
  readonly occurrences: readonly Occurrence[];
  readonly deletedOccurrences: readonly Occurrence[];
  readonly executions: readonly OccurrenceExecution[];
  readonly allExecutions: readonly AgendaExecution[];
  readonly snapshots: ReadonlyMap<string, SessionSnapshot>;
  readonly loadedAt: number;
  readonly version: string | null;
  readonly week: LocalDate;
  readonly levelRanks: LevelRanks;
  readonly levelDetails: ReadonlyMap<string, LevelDetail>;
  readonly programs: ReadonlyMap<string, CardProgram>;
};
/** Capacité : quelques fenêtres (ouverture, semaines voisines, liste prolongée). */
const AGENDA_MEMORY_CAPACITY = 4;
const agendaWindowKey = (version: string | null | undefined, window: AgendaRange) => displayKey(version, todayLocal(), window.start, String(window.weeks));
const openedOn = (week: LocalDate): AgendaRange => ({ week, start: week, weeks: AGENDA_WEEKS_INITIAL });
/**
 * Jours de la liste, du plus ancien au plus récent, dans l'Agenda et l'Historique (Hermann, 23/12/2026 : « Utilise la même logique de
 * défilement et de tri des séances de l'agenda dans l'historique des séances »). [Historique inversé, prolongé vers le passé — remplacé.]
 */
function daysOf(range: AgendaRange): LocalDate[] {
  return Array.from({ length: range.weeks * 7 }, (_, index) => addDays(range.start, index));
}
const KEEP_POSITION = { minIndexForVisible: 0 };
/** Écart entre la bande et l'en-tête du jour placé en tête (14, dont 8 portés par la section). */
const LIST_TOP = spacing[6];

export function CalendarWeekScreen({
  initialDay,
  revealExecutionId = null,
  list = "agenda",
  onChangeView = () => undefined,
}: {
  readonly initialDay?: LocalDate;
  /**
   * Réponse de Hermann du 31/12/2026 (écran Complètes) : une ligne des séances non terminées ouvre le Calendrier au jour de la séance,
   * « avec la séance concernée mise en évidence brièvement (défilement jusqu'à elle si besoin) ». Exécution visée ; `null` : aucune.
   */
  readonly revealExecutionId?: string | null;
  /**
   * D-714 (Hermann, 23/12/2026) : liste affichée — Agenda (ce qui est prévu, à la date prévue) ou Historique (ce qui s'est passé,
   * à la date réelle). Même écran : mêmes cartes, même navigation par semaine, même filtre.
   */
  readonly list?: AgendaListView;
  /** D-535 : onglet Journal de la barre de titre. */
  readonly onChangeView?: (view: CalendarView) => void;
} = {}) {
  const history = list === "history";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [planningNotice, setPlanningNotice] = useState<string | null>(null);
  const [planningNoticeDuration, setPlanningNoticeDuration] = useState<number | undefined>(undefined);
  const planning = usePlanningService();
  // Recette du 23/12/2026 : dernière lecture du catalogue reprise à l'ouverture, puis relue. Sans elle, rien n'est montré avant la
  // fin de la lecture. [Séances déjà faites affichées seules pendant la lecture (« Demain », puis « Aujourd'hui ») — remplacé.]
  // Constat de Hermann du 27/12/2026 (« j'estime à 0,8s la transition entre les écrans Routine, Historique, Agenda ») : catalogue relu
  // seulement après une écriture (`untilWrite`). [Relu à chaque ouverture de l'onglet — remplacé ; choix technique.]
  const { state: catalogue, reload: reloadCatalogue, cancelPending } = useSessionCatalogue({ fromLastRead: true, untilWrite: true });
  const catalogueRead = catalogue.status !== "loading";
  const [monday, setMonday] = useState<LocalDate>(() => mondayOf(initialDay ?? todayLocal()));
  // Recette du 20/11/2026 (constat C — Hermann : « Quand on défile les routines de l'agenda, la liste s'arrête à la fin de
  // la semaine. Elle doit continuer à la semaine suivante, et le carrousel de jours se mettre à jour. ») : la liste couvre
  // `range.weeks` semaines depuis `range.start`, prolongée en fin de défilement ; `monday` (carrousel) suit le défilement.
  // [Liste limitée à la semaine du carrousel — remplacé.]
  const [range, setRange] = useState<AgendaRange>(() => openedOn(mondayOf(initialDay ?? todayLocal())));
  const rangeRef = useRef(range);
  const [selectedDay, setSelectedDay] = useState<LocalDate>(() => initialDay ?? todayLocal());
  // D-539 (20/11/2026) : filtre par routine — `null` sans filtre. Il reste actif en changeant de semaine, de mois, avec
  // « Aujourd'hui », et tant qu'il n'est pas retiré [durée retenue par Claude, D-539 ; conservé pour la session de
  // l'application, en mémoire : interprétation technique].
  const [routineFilter, setRoutineFilterState] = useState<ReadonlySet<string> | null>(() => agendaRoutineFilter());
  // Décision de Hermann du 27/12/2026 (« quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide » ;
  // réponse : « oui ») : affichage complet déjà calculé pour la fenêtre ouverte, la version des écritures et le jour courants — repris
  // dès le premier rendu, puis relu comme avant au focus. Absent : chargement comme avant. [Onglet toujours ouvert vide — remplacé.]
  const programService = useOptionalProgramService();
  const sessionService = useSessionService();
  const agendaMemory = displayMemory<AgendaDisplay>(planning, "agenda", AGENDA_MEMORY_CAPACITY);
  const [remembered] = useState(() => agendaMemory.get(agendaWindowKey(writeVersionOf(planning), range)));
  const [routines, setRoutines] = useState<readonly Routine[]>(() => remembered?.routines ?? []);
  const [occurrences, setOccurrences] = useState<readonly Occurrence[]>(() => remembered?.occurrences ?? []);
  // D-568 / RM-276 : créneaux entièrement supprimés avec trace (cartes grises « Supprimée »).
  const [deletedOccurrences, setDeletedOccurrences] = useState<readonly Occurrence[]>(() => remembered?.deletedOccurrences ?? []);
  const [executions, setExecutions] = useState<readonly OccurrenceExecution[]>(() => remembered?.executions ?? []);
  // D-553 : toutes les Exécutions (Séances exécutées et « Hors planification »).
  const [allExecutions, setAllExecutions] = useState<readonly AgendaExecution[]>(() => remembered?.allExecutions ?? []);
  const [snapshots, setSnapshots] = useState<ReadonlyMap<string, SessionSnapshot>>(() => remembered?.snapshots ?? new Map());
  // Instant du dernier chargement : sépare les occurrences passées (rouge) des occurrences à venir (bleu).
  const [loadedAt, setLoadedAt] = useState(() => remembered?.loadedAt ?? 0);
  // Recette du 20/11/2026 (Hermann : « la liste apparaît avec un temps de décalage. Elle affiche d'abord "Aucune séance
  // planifiée cette semaine", puis affiche la liste ») : semaine ouverte effectivement chargée ; le message « semaine
  // vide » n'apparaît qu'une fois la semaine affichée chargée.
  const [loadedWeek, setLoadedWeek] = useState<LocalDate | null>(() => remembered?.week ?? null);
  // D-714 précisé (registre ch. 07, 26/12/2026 ; Hermann : « Agenda : le détail déplié affiche les valeurs du palier en vigueur à la
  // date du créneau (D-707), le même palier que l'étiquette « Palier N » de la carte » ; « Historique, séance manquée : les valeurs
  // prévues de son palier ») : palier et valeurs de chaque créneau lus en un seul calcul (`slotLevels`, règle du lancement), pour
  // l'étiquette du bas de carte comme pour le détail ; séance lue comme au lancement. [Lot 5, étape 5D ; recette du 16/12/2026, points
  // 64 et 65 ; recette du 17/12/2026 : palier projeté à la date de chaque créneau, valeurs du palier dans le déplié — règles conservées.]
  const [levelRanks, setLevelRanks] = useState<LevelRanks>(() => remembered?.levelRanks ?? new Map());
  const [levelDetails, setLevelDetails] = useState<ReadonlyMap<string, LevelDetail>>(() => remembered?.levelDetails ?? new Map());
  // Bas de carte (Hermann, 23/12/2026) : programme de la routine, avec la phase du jour du créneau.
  const [programs, setPrograms] = useState<ReadonlyMap<string, CardProgram>>(() => remembered?.programs ?? new Map());
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [revealed, setRevealed] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<DeleteCandidate | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  // Recette du 20/11/2026 (constat A — Hermann : « Quand on fait glisser gauche dans le journal ou l'agenda, la liste doit
  // rester figée. ») : verrou partagé des cartes à actions glissées (`SwipeScrollLockContext`), comme les Catalogues.
  const [swipeLocked, setSwipeLocked] = useState(false);
  const lockList = useCallback((locked: boolean) => {
    try {
      scrollRef.current?.setNativeProps({ scrollEnabled: !locked });
    } catch {
      // Vue native indisponible (tests, démontage) : l'état de l'écran suffit.
    }
    setSwipeLocked(locked);
  }, []);
  const sectionOffsets = useRef(new Map<LocalDate, number>());
  const programmaticScroll = useRef(false);
  /**
   * Recette du 22/11/2026 (c33-agenda-ouverture, c33-agenda-catalogue — Hermann : « L'agenda sélectionne Aujourd'hui dans la zone
   * de contexte, mais la liste est positionnée au début de la semaine ») : jour dont la section (ou la suivante s'il est vide)
   * passe en tête de liste dès qu'elle est mise en page (RM-046), à l'ouverture comme après un changement de semaine ou de mois.
   * `null` : rien à placer.
   */
  const [pendingScrollDay, setPendingScrollDay] = useState<LocalDate | null>(() => initialDay ?? todayLocal());
  /** Position (contenu) de la section à placer, mesurée à sa mise en page ; le défilement se fait dans un effet. */
  const [pendingScrollY, setPendingScrollY] = useState<{ readonly y: number } | null>(null);
  useEffect(() => {
    if (pendingScrollY === null) return;
    programmaticScroll.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, pendingScrollY.y - LIST_TOP), animated: false });
  }, [pendingScrollY]);
  const requestId = useRef(0);
  /** Semaines ajoutées en cours de lecture : une seule demande à la fois (recette du 23/12/2026). */
  const extending = useRef(false);
  /** Nombre de jours (non vides) dessinés ; voir `DAYS_AT_ONCE`. */
  const [mountLimit, setMountLimit] = useState(DAYS_AT_ONCE);
  /** Jours (non vides) dessinés avant la semaine ouverte, du plus proche au plus ancien. */
  const [earlierLimit, setEarlierLimit] = useState(0);
  const lastScrollY = useRef(0);
  /** Dernier prolongement demandé et nombre de jours non vides à ce moment ; voir l'effet qui poursuit au-delà des semaines vides. */
  const lastExtension = useRef<{ readonly toward: "earlier" | "later"; readonly filled: number } | null>(null);
  // Traces de latence (désactivées par défaut) : premier défilement qui suit l'appui sur un jour.
  const awaitingScrollTrace = useRef(false);
  useEffect(() => {
    if (loadedAt !== 0) traceLatency("Agenda : liste rendue avec les données");
  }, [loadedAt]);
  // Recette du 17/11/2026 (f3) : la dernière section doit pouvoir monter en tête ; la réserve basse suit sa hauteur.
  const [listHeight, setListHeight] = useState(0);
  // Hauteur de chaque section (recette du 23/11/2026) : la réserve basse suit la VRAIE dernière section. [Hauteur de la section
  // dernière au moment de sa mise en page — remplacé : périmée quand des semaines s'ajoutaient, elle réduisait la réserve et la
  // liste ne pouvait plus monter le jour choisi en tête.]
  // Règle de performance (Hermann, 27/12/2026 ; règle 15 : « Pas de `setState` dans `onLayout` ») : hauteurs gardées hors de l'état ;
  // seule celle de la dernière section, qui règle la réserve basse, est un état. [Un état des hauteurs de toutes les sections, l'écran
  // redessiné à chaque mise en page d'un jour — remplacé ; choix technique.]
  const sectionHeights = useRef(new Map<LocalDate, number>());
  const [lastSectionHeight, setLastSectionHeight] = useState(0);

  const projections = useMemo(() => {
    const map = new Map<string, SessionCatalogueProjection>();
    if (catalogue.status === "ready") for (const projection of catalogue.sessions) map.set(projection.id, projection);
    return map;
  }, [catalogue]);

  // Une Séance archivée ou supprimée n'est plus proposée (RM-206, même règle que pour un Exercice).
  const isPlannable = useCallback((sessionId: string) => projections.get(sessionId)?.status === "ACTIVE", [projections]);
  // D-718 (Hermann, 27/12/2026) : séance archivée gardée dans les créneaux, grisée « archivée », sautée au lancement.
  const isArchived = useCallback((sessionId: string) => projections.get(sessionId)?.status === "ARCHIVED", [projections]);

  const load = useCallback(
    (window: AgendaRange) => {
      const id = ++requestId.current;
      traceLatency("Agenda : lecture");
      // Décision de Hermann du 27/12/2026 (« paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite » ; réponse :
      // « oui ») : cartes, paliers et bas de cartes rendus ensemble, une fois tout lu ; l'affichage précédent reste pendant la lecture.
      // [Cartes rendues dès la lecture des créneaux, paliers puis programmes ajoutés ensuite — remplacé.]
      planning
        .agendaData(window.start, addDays(window.start, window.weeks * 7 - 1))
        .then((data) =>
          id !== requestId.current
            ? null
            : Promise.all([slotLevelsOf(programService, sessionService, data, `t${id}`), cardProgramsOf(programService, data.routines, data.version)]).then(
                ([levels, cardPrograms]) => ({ data, levels, cardPrograms }),
              ),
        )
        .then(
          (loaded) => {
            if (loaded === null || id !== requestId.current) return;
            const { data, levels, cardPrograms } = loaded;
            extending.current = false;
            traceLatency(`Agenda : ${data.occurrences.length} créneaux lus`);
            const at = Date.now();
            setRoutines(data.routines);
            setOccurrences(data.occurrences);
            setDeletedOccurrences(data.deletedOccurrences ?? []);
            setExecutions(data.executions);
            setAllExecutions(data.allExecutions);
            setSnapshots(data.snapshots);
            setLoadedAt(at);
            setLoadedWeek(window.week);
            setLoadFailed(false);
            setLevelRanks((current) => (levels.ranks.size === 0 && current.size === 0 ? current : levels.ranks));
            setLevelDetails((current) => (levels.details.size === 0 && current.size === 0 ? current : levels.details));
            if (cardPrograms !== null) setPrograms(cardPrograms);
            // Bas de cartes en échec : rien n'est gardé (relu au chargement suivant).
            if (cardPrograms !== null)
              agendaMemory.set(agendaWindowKey(data.version, window), {
                routines: data.routines,
                occurrences: data.occurrences,
                deletedOccurrences: data.deletedOccurrences ?? [],
                executions: data.executions,
                allExecutions: data.allExecutions,
                snapshots: data.snapshots,
                loadedAt: at,
                version: data.version ?? null,
                week: window.week,
                levelRanks: levels.ranks,
                levelDetails: levels.details,
                programs: cardPrograms,
              });
          },
          (error: unknown) => {
            if (id !== requestId.current) return;
            extending.current = false;
            console.error("Le calendrier n'a pas pu être chargé.", error);
            setLoadFailed(true);
          },
        );
    },
    [planning, programService, sessionService, agendaMemory],
  );

  // Onglet du Calendrier gardé en mémoire (Hermann, 27/12/2026) : effet de premier plan joué quand la vue est affichée, arrêté quand
  // elle est masquée (`useVisibleFocusEffect`). [`useFocusEffect` de l'écran, vue remontée à chaque changement d'onglet — remplacé.]
  useVisibleFocusEffect(
    useCallback(() => {
      reloadCatalogue();
      load(rangeRef.current);
      // d3 (23/11) : message laissé par une feuille qui vient de se fermer.
      const pendingNotice = takePlanningNoticeEntry();
      if (pendingNotice !== null) {
        setPlanningNoticeDuration(pendingNotice.durationMs);
        setPlanningNotice(pendingNotice.message);
      }
      return () => {
        cancelPending();
        setRevealed(null);
      };
    }, [reloadCatalogue, cancelPending, load]),
  );

  // Recette du 22/11/2026 (constat b) : Séance telle qu'exécutée (instantané), Catégories du référentiel déjà chargé.
  const executionProjections = useMemo(() => {
    const categories = new Map<string, CatalogueCategoryRef>();
    for (const projection of projections.values()) for (const category of projection.categories) categories.set(category.id, category);
    return executedProjections(snapshots, categories);
  }, [snapshots, projections]);
  const routinesById = useMemo(() => new Map(routines.map((routine) => [routine.id, routine])), [routines]);
  // Lot 5, étape 5D (plan détaillé § 4) : mention du palier sur les cartes des créneaux du jour et à venir, sans action.
  // [Palier actif d'aujourd'hui sur tous les créneaux — remplacé le 16/12/2026 (recette, points 64 et 65 ; Hermann : « afficher les
  // paliers tels qu'ils seront ») : palier projeté à la date de chaque créneau.]
  // D-714 précisé (registre ch. 07, 26/12/2026 ; Hermann : « Agenda : le détail déplié affiche les valeurs du palier en vigueur à la
  // date du créneau (D-707), le même palier que l'étiquette « Palier N » de la carte » ; « Historique, séance manquée : les valeurs
  // prévues de son palier ») : palier et valeurs de chaque créneau lus en un seul calcul (`slotLevels`, règle du lancement), pour
  // l'étiquette du bas de carte comme pour le détail ; séance lue comme au lancement. [Deux lectures séparées (rang projeté, valeurs
  // projetées sur les séances du catalogue), créneaux du jour et à venir seulement — remplacé.] [Lot 5, étape 5D ; recette du
  // 16/12/2026, points 64 et 65 ; recette du 17/12/2026 : palier projeté à la date de chaque créneau, valeurs du palier dans le
  // déplié — règles conservées.]
  // Paliers et valeurs calculés pendant le chargement (`slotLevelsOf`, décision de Hermann du 27/12/2026). [Calculés par un effet après
  // l'affichage des cartes — remplacé.] Règle permanente de performance des listes (Hermann, 27/12/2026) : un seul lot (`slotLevelsFor`),
  // résultats gardés pour la version des écritures et le jour, seuls les créneaux nouveaux calculés ; séances lues une fois.
  // D-714 précisé (26/12/2026) : Historique, séance exécutée — la Séance telle qu'exécutée (palier appliqué au lancement, valeur
  // réalisée de chaque série), lue au dépli. [Instantané figé au lancement, valeurs prévues — remplacé.]
  const [executedTrees, setExecutedTrees] = useState<ReadonlyMap<string, readonly CatalogueTreeLine[]>>(new Map());
  const requestedExecutions = useRef(new Set<string>());
  const readExecuted = (executionId: string | undefined) => {
    if (executionId === undefined || requestedExecutions.current.has(executionId)) return;
    requestedExecutions.current.add(executionId);
    const categories = new Map<string, CatalogueCategoryRef>();
    for (const projection of projections.values()) for (const category of projection.categories) categories.set(category.id, category);
    planning.executedSnapshot(executionId).then(
      (executed) => {
        // D-714 précisé (Hermann, 26/12/2026) : valeurs « réalisé / prévu », le prévu en gris. [Valeurs réalisées seules — remplacé.]
        if (executed !== null)
          setExecutedTrees((current) => new Map(current).set(executionId, withExecutedComparison(projectSnapshotForCatalogue(executed.snapshot, categories).tree, executed.comparison)));
      },
      (error: unknown) => {
        requestedExecutions.current.delete(executionId);
        console.error("Les valeurs exécutées n'ont pas pu être lues.", executionId, error);
      },
    );
  };
  const compositionOf = (card: AgendaCard, fallback: readonly CatalogueTreeLine[]) => {
    if (card.executed) return (card.executionId === undefined ? undefined : executedTrees.get(card.executionId)) ?? fallback;
    const occurrence = card.occurrence;
    if (occurrence === undefined || card.sessionId === null) return fallback;
    const detail = levelDetails.get(`${occurrence.routineId}|${occurrence.key}|${card.sessionId}`);
    return detail === undefined ? fallback : levelTreeOf(detail);
  };
  // D-714 précisé : l'Historique porte aussi le palier — appliqué (séance exécutée) ou prévu (séance manquée). [Créneaux du jour et à
  // venir seulement — remplacé.]
  const levelOf = (occurrence: Occurrence | undefined) => {
    if (occurrence === undefined) return "";
    const levels = levelRanks.get(occurrence.routineId);
    const rank = levels?.ranks.get(occurrence.key);
    return levels === undefined || rank === undefined ? "" : fillTemplate(strings.programs.levels.agendaLevel, { rank: String(rank), count: String(levels.count) });
  };
  // Bas de carte (Hermann, 23/12/2026) : programme de la routine, avec la phase du jour du créneau.
  // [Lu par un effet après l'affichage des cartes — remplacé le 27/12/2026 : lu pendant le chargement, `cardProgramsOf`.]
  const footerOf = (cards: readonly AgendaCard[]) => {
    const occurrence = cards.find((card) => card.occurrence !== undefined)?.occurrence;
    const programId = occurrence === undefined ? null : (routinesById.get(occurrence.routineId)?.programId ?? null);
    const program = occurrence === undefined || programId === null ? null : cardProgramLabels(programs.get(programId), occurrence.date);
    return agendaFooter({ cards, program, level: levelOf(occurrence) });
  };
  // Contre-recette du 23/11/2026 (constat i) : routines à plusieurs Séances, parcours à chaque créneau.
  const parcoursRoutines = useMemo(() => new Set(routines.filter((routine) => routine.entries.length > 1).map((routine) => routine.id)), [routines]);
  // D-560 (22/11/2026), développé le 23/11/2026 : routines sans répétition (créneau unique), créneaux marqués hors répétition.
  const singleSlotRoutines = useMemo(() => new Set(routines.filter((routine) => routine.repetition === null).map((routine) => routine.id)), [routines]);

  /**
   * D-553 (21/11/2026) : une carte par Séance (planifiée, exécutée ou hors planification), groupes de parcours sous le jour du
   * créneau (`buildAgendaGroups`). Statut par Séance : exécutée (Complétée, Partielle, Arrêtée), sinon à venir (bleu), manquée
   * (rouge) ou expirée (D-540). [Une carte par occurrence de routine (D-534) — remplacé.]
   */
  const groupsByDay = useMemo(
    () =>
      !catalogueRead
        ? new Map<LocalDate, AgendaGroup[]>()
        : buildAgendaGroups({
        occurrences,
        executions: mergeAgendaExecutions(allExecutions, executions),
        projections,
        isPlannable,
        isArchived,
        routineFilter,
        now: loadedAt,
        executionProjections,
        parcoursRoutines,
        deletedOccurrences,
        singleSlotRoutines,
        view: list,
      }),
    [catalogueRead, occurrences, allExecutions, executions, projections, isPlannable, isArchived, routineFilter, loadedAt, executionProjections, parcoursRoutines, deletedOccurrences, singleSlotRoutines, list],
  );

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(monday, index)), [monday]);
  /** Jours de la liste continue (constat C). */
  const listDays = useMemo(() => daysOf(range), [range]);

  // Décision de Hermann du 27/12/2026 (affichage aussitôt complet quand les données sont en mémoire) : zones déjà lues rendues dès le
  // premier rendu (`fromMemory`). [Vides jusqu'à la lecture, à chaque ouverture de l'onglet — remplacé.]
  const bodyZones = useBodyZonesReferential(0, true);
  const zoneName = useMemo(() => new Map(bodyZones.map((zone) => [zone.id, zone.name])), [bodyZones]);
  const zonesOf = (card: AgendaCard) => [
    ...new Set((card.projection?.bodyZoneIds ?? []).map((id) => zoneName.get(id)).filter((value): value is string => value !== undefined)),
  ];
  /** Ligne « Ⓟ » : nom de la Routine (généré ou personnalisé), jamais celui des Séances. */
  const parcoursNameOf = (group: AgendaGroup) => {
    const routine = group.routineId === null ? undefined : routinesById.get(group.routineId);
    if (routine === undefined) return "";
    const sessions = routine.entries.map((entry) => projections.get(entry.sessionId)).filter((projection): projection is SessionCatalogueProjection => projection !== undefined);
    return routineTitle(routine, sessions);
  };

  const changeWeek = (next: LocalDate, day: LocalDate) => {
    const window = openedOn(next);
    if (window.week !== rangeRef.current.week) setMountLimit(DAYS_AT_ONCE);
    setEarlierLimit(0);
    lastExtension.current = null;
    rangeRef.current = window;
    setMonday(next);
    setSelectedDay(day);
    setRange(window);
    setExpanded(new Set());
    setRevealed(null);
    // Recette du 23/11/2026 (c35-agenda-jour — Hermann : « Appuyer sur Aujourd'hui sélectionne toujours le bon jour dans la zone
    // de contexte, mais pas dans la liste ») : positions des sections conservées (une section qui bouge les remet à jour) ; le
    // jour choisi reste tenu en tête jusqu'au défilement de l'utilisateur. [Positions effacées à chaque changement de semaine
    // — remplacé : une semaine inchangée ne les remesurait pas, et la liste restait figée.]
    setPendingScrollDay(day);
    const known = dayToPlace(daysOf(window), day, (candidate) => (groupsByDay.get(candidate)?.length ?? 0) > 0 && sectionOffsets.current.has(candidate), history);
    // Après la mise en page : la liste garde d'elle-même sa position (`maintainVisibleContentPosition`), le placement passe ensuite.
    setPendingScrollY({ y: known === undefined ? 0 : sectionOffsets.current.get(known)! });
    load(window);
  };

  /**
   * Bout de la liste approché : semaines suivantes (constat C) ou précédentes (Hermann, 23/12/2026 : « quand j'atteins la fin ou le
   * début d'une semaine continuer le mouvement de glissement doit continuer de faire défiler la liste, sans avoir besoin de
   * cliquer sur les flèches du menu »). `step` : semaines ajoutées. [Semaines précédentes par la flèche seulement — remplacé.]
   */
  const extendRange = (toward: "earlier" | "later", step: number = AGENDA_WEEKS_STEP) => {
    const current = rangeRef.current;
    // Recette du 23/12/2026 : chaque événement de défilement redemandait des semaines pendant la lecture, jusqu'à 52 d'un coup.
    if (extending.current || mounting) return;
    const end = addDays(current.start, 7 * current.weeks);
    let window: AgendaRange;
    if (toward === "earlier") {
      const first = addDays(current.week, -7 * AGENDA_WEEKS_MAX);
      if (current.start <= first) return;
      const wanted = addDays(current.start, -7 * step);
      const start = wanted < first ? first : wanted;
      let weeks = current.weeks;
      for (let day = start; day < current.start; day = addDays(day, 7)) weeks += 1;
      window = { week: current.week, start, weeks };
    } else {
      // Historique : rien après aujourd'hui, aucune semaine à venir n'est lue.
      if (history && end > todayLocal()) return;
      const last = addDays(current.week, 7 * AGENDA_WEEKS_MAX);
      let weeks = current.weeks;
      for (let day = end, added = 0; day < last && added < step; day = addDays(day, 7), added += 1) weeks += 1;
      if (weeks === current.weeks) return;
      window = { ...current, weeks };
    }
    extending.current = true;
    lastExtension.current = { toward, filled: filledDays.length };
    rangeRef.current = window;
    setRange(window);
    load(window);
  };

  const selectDay = (day: LocalDate) => {
    traceLatency(`Agenda : appui sur le jour ${day}`, { press: true });
    awaitingScrollTrace.current = true;
    setSelectedDay(day);
    // RM-046 : la section du jour (ou la suivante s'il est vide) passe en tête de liste.
    const target = dayToPlace(listDays, day, (candidate) => (groupsByDay.get(candidate)?.length ?? 0) > 0 && sectionOffsets.current.has(candidate), history);
    const y = target === undefined ? undefined : sectionOffsets.current.get(target);
    // Recette du 23/11/2026 : le jour touché reste tenu en tête si la liste se remet en page (chargement, semaines ajoutées).
    setPendingScrollDay(day);
    if (y !== undefined) {
      programmaticScroll.current = true;
      traceLatency("Agenda : défilement demandé");
      scrollRef.current?.scrollTo({ y: Math.max(0, y - LIST_TOP), animated: true });
    }
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (awaitingScrollTrace.current) {
      awaitingScrollTrace.current = false;
      traceLatency("Agenda : premier événement de défilement");
    }
    // Recette du 23/11/2026 (plantage de 00h15 pendant le test de la liste) : seul le défilement de l'utilisateur ajoute des
    // semaines. [Aussi le défilement automatique — remplacé : le jour tenu en tête, replacé à chaque mise en page, pouvait
    // enchaîner les ajouts jusqu'à 52 semaines.]
    const upwards = contentOffset.y < lastScrollY.current;
    lastScrollY.current = contentOffset.y;
    if (programmaticScroll.current) return;
    // En remontant, moins de deux écrans au-dessus de la vue : semaines précédentes, lues avant d'atteindre le début.
    if (upwards && contentOffset.y < 2 * layoutMeasurement.height) extendRange("earlier");
    // En descendant, moins d'un écran de contenu sous la vue (réserve basse exclue) : semaines suivantes.
    if (!upwards && contentOffset.y + 2 * layoutMeasurement.height >= contentSize.height - listPaddingBottom) extendRange("later");
    const y = contentOffset.y + LIST_TOP + spacing[8];
    let top: LocalDate | null = null;
    for (const day of drawnDays) {
      const offset = sectionOffsets.current.get(day);
      if (offset !== undefined && offset <= y) top = day;
    }
    if (top === null || top === selectedDay) return;
    setSelectedDay(top);
    // Le carrousel passe à la semaine du jour en tête de liste, sans recharger ni replacer la liste.
    if (mondayOf(top) !== monday) setMonday(mondayOf(top));
  };

  /** D-539 : sélection validée dans la modale ; vide = filtre retiré. */
  const changeRoutineFilter = (selected: readonly string[]) => {
    const next = selected.length === 0 ? null : new Set(selected);
    setAgendaRoutineFilter(next);
    setRoutineFilterState(next);
    setExpanded(new Set());
    setRevealed(null);
  };

  /**
   * D-536, point 4 (20/11/2026) : depuis l'Agenda, toute modification ne concerne que l'occurrence, sans choix ; la routine
   * entière se modifie depuis le Journal. Une occurrence commencée n'est pas modifiable (point 1). [Ouverture de la
   * planification entière — remplacé.]
   */
  const openOccurrence = (card: AgendaCard) => {
    setRevealed(null);
    // D-553 (arbitrage 9) : le cadre gauche d'une Séance de parcours ouvre la modification de tout le créneau ; un créneau
    // commencé ne se modifie pas (D-536) ; une Exécution hors planification n'a pas de créneau.
    const occurrence = card.occurrence;
    // D-568 : une carte « Supprimée » ne s'ouvre pas ; elle se rétablit au glisser.
    if (occurrence === undefined || occurrence.started || card.deleted === true) return;
    // Vidéo du 27/12/2026, 19:00 (« une page blanche ») : créneau et routine déjà lus, déposés pour « Planifier » (première image).
    const routine = routinesById.get(occurrence.routineId);
    if (routine !== undefined) primeOccurrenceOpening({ routine, occurrence });
    router.push({ pathname: "/planning", params: { routineId: occurrence.routineId, occurrenceKey: occurrence.key } });
  };

  const duplicate = (routineId: string) => {
    setRevealed(null);
    router.push({ pathname: "/planning", params: { duplicateOf: routineId } });
  };

  /**
   * D-568 : « Rétablir » (glisser d'une carte « Supprimée »). Fonction appelée depuis les cartes construites au rendu : elle recharge
   * la fenêtre de l'état `range` (miroir de `rangeRef`) sans lire de référence (règle `react-hooks/refs`).
   */
  const restore = (routineId: string, occurrenceKey: string, sessionIndex: number | null) => {
    setActionFailed(false);
    planning.restoreOccurrence(routineId, occurrenceKey, sessionIndex).then(
      () => load(range),
      (error: unknown) => {
        console.error("L'action de planification a échoué.", error);
        setActionFailed(true);
        load(range);
      },
    );
  };

  const runAction = (action: () => Promise<unknown>) => {
    setDeleteCandidate(null);
    setActionFailed(false);
    action().then(
      () => load(rangeRef.current),
      (error: unknown) => {
        console.error("L'action de planification a échoué.", error);
        setActionFailed(true);
        load(rangeRef.current);
      },
    );
  };

  /**
   * Saut de date : « Semaine du … » ouvre le calendrier natif. [Doubles flèches du mois (D-538, c33-agenda-mois) — remplacé par la
   * maquette du 23/12/2026, où elles n'existent plus ; choix de Claude, à valider.]
   */
  const [choosingDate, setChoosingDate] = useState(false);
  const calendarWidth = usePeriodCalendarWidth();
  const shiftWeek = (weeks: -1 | 1) => {
    const next = addDays(monday, 7 * weeks);
    changeWeek(next, next);
  };

  /**
   * « Démarrer » (D-534) : première séance de la liste ordonnée de l'occurrence (contrat PRE-10 `/execution?sessionId=`) ;
   * plusieurs séances : la chaîne et le rang accompagnent la route, les suivantes s'enchaînent à la fin de chacune.
   * D-553 (arbitrage 8) : « Rattraper » sur une Séance non exécutée d'un créneau commencé lance cette Séance seule, rattachée à
   * son rang dans l'occurrence.
   */
  const start = (card: AgendaCard) => {
    setRevealed(null);
    const occurrence = card.occurrence;
    if (occurrence === undefined || card.sessionId === null) return;
    // Lot 1 des programmes (T3) : la date présentée accompagne le lancement, revalidée à la création de l'Exécution.
    const origin = { routineId: occurrence.routineId, occurrenceKey: occurrence.key, date: occurrence.date };
    if (card.action === "CATCH_UP_ONE") {
      router.push({ pathname: "/execution", params: executionParams([card.sessionId], 1, { ...origin, rank: card.position ?? 1 }) });
      return;
    }
    // Recette du 19/11/2026 au soir : l'Exécution est rattachée à l'occurrence (routine, date/heure d'origine, rang).
    const chain = occurrence.contents.map((content) => content.sessionId).filter((sessionId) => isPlannable(sessionId) && projections.has(sessionId));
    if (chain.length === 0) return;
    router.push({ pathname: "/execution", params: executionParams(chain, 1, origin) });
  };

  /** Photo de la Séance telle qu'exécutée ; instantané sans photo : celle de la Séance du catalogue. */
  const photoOf = (card: AgendaCard) =>
    card.executed && (card.projection?.mosaic?.length ?? 0) === 0 && card.sessionId !== null ? (projections.get(card.sessionId) ?? card.projection) : card.projection;

  // Réponse de Hermann du 31/12/2026 : carte d'une séance réalisée, mise en évidence quand elle est visée (`revealExecutionId`).
  const revealable = (card: AgendaCard, node: ReactNode) =>
    card.executionId === undefined ? node : (
      <RevealTarget revealKey={card.executionId} testID={`calendar-item-${card.key}-reveal`}>
        {node}
      </RevealTarget>
    );
  const renderCard = (card: AgendaCard, inParcours: boolean) => {
    const isExpanded = expanded.has(card.key);
    const occurrence = card.occurrence;
    const routine = occurrence === undefined ? undefined : routinesById.get(occurrence.routineId);
    const toggle = () => {
      if (!expanded.has(card.key) && card.executed) readExecuted(card.executionId);
      setExpanded((current) => {
        const next = new Set(current);
        if (next.has(card.key)) next.delete(card.key);
        else next.add(card.key);
        return next;
      });
    };
    // D-537 : un créneau commencé n'est pas supprimé ; D-553 (arbitrage 9) : une Séance de parcours non exécutée se supprime
    // seule, même dans un créneau commencé ; une Séance exécutée ne se supprime pas. Hors planification : aucune action glissée.
    const deletable = occurrence !== undefined && routine !== undefined && !card.executed && (inParcours || !occurrence.started);
    // D-568 / RM-276 (23/11/2026) : carte « Supprimée » — le glisser propose « Rétablir » tant que la date n'est pas passée, seul.
    const restoreActions: readonly SwipeAction[] =
      occurrence !== undefined && card.restorable === true
        ? [
            {
              key: "restore",
              label: t.calendar.restore,
              backgroundColor: colors.primary,
              onPress: () => {
                setRevealed(null);
                restore(occurrence.routineId, occurrence.key, inParcours ? (card.sessionIndex ?? null) : null);
              },
            },
          ]
        : [];
    const actions: readonly SwipeAction[] =
      card.deleted === true
        ? restoreActions
        : occurrence === undefined
        ? []
        : [
            { key: "duplicate", label: t.calendar.duplicate, backgroundColor: colors.movementLevelAction, onPress: () => duplicate(occurrence.routineId) },
            ...(deletable
              ? [
                  {
                    key: "delete",
                    label: t.calendar.delete,
                    backgroundColor: colors.danger,
                    onPress: () => {
                      setRevealed(null);
                      setDeleteCandidate({ routine: routine!, occurrenceKey: occurrence.key, sessionIndex: inParcours ? (card.sessionIndex ?? null) : null });
                    },
                  },
                ]
              : []),
          ];
    const startable = card.action !== null;
    // D-560 (22/11/2026), développé le 23/11/2026 : séance hors de la répétition d'une routine — Exécution hors planification ou
    // créneau ajouté hors répétition (créneau unique compris), annoncé au lecteur d'écran. 23/12/2026 : « Hors planification » est
    // écrit en bas de carte ; l'astérisque reste au seul créneau ajouté. [Astérisque pour les deux — remplacé.]
    const footer = inParcours ? null : footerOf([card]);
    const outsideMark = !card.planned ? t.calendar.unplannedAccessibility : card.addedSlot === true ? t.calendar.addedAccessibility : "";
    return (
      <View key={card.key} testID={`calendar-item-${card.key}`}>
        {/* DSF Agenda § 6 : la carte glisse de 180 et découvre Dupliquer (gris) et Supprimer (rouge). */}
        <SwipeActionsRow
          actions={actions}
          revealed={revealed === card.key}
          onReveal={() => setRevealed(card.key)}
          onHide={() => setRevealed((current) => (current === card.key ? null : current))}
          onPress={() => openOccurrence(card)}
          accessibilityLabel={[card.title, fillTemplate(t.calendar.timeAccessibility, { time: card.timeLabel }), card.duration, dateLabel(card, todayLocal()), outsideMark, card.planned && footer !== null ? footerAccessibility(footer) : "", card.deleted === true ? t.calendar.status.deleted : "", card.archived === true ? t.calendar.archived : ""].filter((part) => part !== "").join(", ")}
          accessibilityHint={t.calendar.openRoutine}
          accessibilityState={{ expanded: isExpanded }}
          extraAccessibilityActions={[
            { name: "toggle", label: isExpanded ? t.calendar.collapseRoutine : t.calendar.expandRoutine, onAction: toggle },
            ...(startable ? [{ name: "start", label: card.status === "MISSED" ? t.calendar.catchUp : t.calendar.start, onAction: () => start(card) }] : []),
          ]}
          actionWidth={AGENDA_ACTION_WIDTH}
          // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
          nativeGesture
          testID={`calendar-item-${card.key}-swipe`}
        >
          <RoutineAgendaCard
            time={card.timeLabel}
            duration={card.duration}
            name={card.title}
            projection={photoOf(card)}
            inParcours={inParcours}
            // [« — » d'une Séance suivante de parcours : pas d'heure, pas d'astérisque — choix de Claude.]
            timeMarked={card.planned && card.addedSlot === true && card.timeLabel !== "—"}
            date={card.archived === true ? t.calendar.archived : dateLabel(card, todayLocal())}
            dimmed={card.doneOn !== undefined}
            archived={card.archived === true}
            zones={zonesOf(card)}
            footer={footer}
            status={card.status}
            startable={startable}
            expanded={isExpanded}
            onOpen={() => openOccurrence(card)}
            onToggleExpanded={toggle}
            onStart={() => start(card)}
            testID={`calendar-item-${card.key}-card`}
          />
        </SwipeActionsRow>
        {isExpanded && card.projection !== undefined ? (
          // DSF Agenda § 6 : composition de la Séance sous la carte. D-553 : le nom de la Séance, titre de la carte, n'est pas
          // répété. [Nom de chaque séance au-dessus de sa composition (r20-recap) — remplacé.]
          <FadeView testID={`calendar-item-${card.key}-expanded-wrapper`}>
            <Pressable onPress={toggle} accessible={false} style={inParcours ? styles.expandedInParcours : styles.expanded} testID={`calendar-item-${card.key}-expanded`}>
              {/* Recette du 21/11/2026 (a31-deploye — Hermann : « Retirer le séparateur horizontal avant le nom du circuit / de
                  l'exercice ») : composition sans filet en tête. */}
              <SessionCompositionTree tree={compositionOf(card, card.projection.tree)} divider={false} testID={`calendar-item-${card.key}-composition`} />
            </Pressable>
          </FadeView>
        ) : null}
      </View>
    );
  };

  /**
   * Recette iPhone du 26/11/2026 (soir), remarque d — Hermann : « Agenda, glissé gauche : doit aussi être actif pour les
   * planifications de l'agenda » ; arbitrage du 27/11/2026 (option B) : la ligne « Ⓟ nom » d'un parcours glisse (règle unique)
   * et découvre « Dupliquer » (la routine, comme ses cartes) et « Supprimer » (tout le créneau du jour, même dialogue
   * « Supprimer ce créneau » ; absent si une Séance du créneau est commencée, D-537 ; trace « Supprimée » par Séance, D-568).
   * [Ligne Ⓟ sans action ; suppression du parcours Séance par Séance (spécification du 21/11/2026, § 8 point 9) — remplacé.]
   * [« Supprimer » absent quand toutes les Séances sont déjà « Supprimées » (rien à supprimer) ; bloc d'actions à la hauteur
   * de la ligne Ⓟ — choix de Claude.]
   */
  const renderParcoursHeader = (group: AgendaGroup) => {
    const occurrence = group.cards.find((card) => card.occurrence !== undefined)?.occurrence;
    const routine = group.routineId === null ? undefined : routinesById.get(group.routineId);
    const revealKey = `parcours-${group.key}`;
    const deletable = occurrence !== undefined && routine !== undefined && !occurrence.started && group.cards.some((card) => card.deleted !== true);
    const actions: readonly SwipeAction[] =
      occurrence === undefined || routine === undefined
        ? []
        : [
            { key: "duplicate", label: t.calendar.duplicate, backgroundColor: colors.movementLevelAction, onPress: () => duplicate(routine.id) },
            ...(deletable
              ? [
                  {
                    key: "delete",
                    label: t.calendar.delete,
                    backgroundColor: colors.danger,
                    onPress: () => {
                      setRevealed(null);
                      setDeleteCandidate({ routine, occurrenceKey: occurrence.key, sessionIndex: null });
                    },
                  },
                ]
              : []),
          ];
    return (
      <SwipeActionsRow
        actions={actions}
        revealed={revealed === revealKey}
        onReveal={() => setRevealed(revealKey)}
        onHide={() => setRevealed((current) => (current === revealKey ? null : current))}
        onPress={() => setRevealed(null)}
        accessibilityLabel={parcoursNameOf(group)}
        actionWidth={AGENDA_ACTION_WIDTH}
        // En-tête sans fond (le rail passe derrière lui) : les actions entrent par la droite, jamais dessous.
        slideActions
        nativeGesture
        testID={`calendar-parcours-${group.key}-swipe`}
      >
        <View style={styles.parcoursHeader}>
          <ParcoursBadge placement="alone" size={18} stroke={1.5} testID={`calendar-parcours-${group.key}-badge`} />
          <Text style={styles.parcoursName} numberOfLines={1} maxFontSizeMultiplier={1.6} testID={`calendar-parcours-${group.key}-name`}>
            {parcoursNameOf(group)}
          </Text>
        </View>
      </SwipeActionsRow>
    );
  };

  const renderParcoursFooter = (group: AgendaGroup) => {
    const footer = footerOf(group.cards);
    if (footer === null) return <View style={styles.parcoursEnd} />;
    return (
      <View style={styles.parcoursFooter}>
        <AgendaCardFooter footer={footer} testID={`calendar-parcours-${group.key}-footer`} />
      </View>
    );
  };

  const dayTitleOf = (day: LocalDate, groups: readonly AgendaGroup[]) => {
    const late = !history && groups.some((group) => group.cards.some((card) => card.status === "MISSED"));
    const prefix = dayPrefix(day, todayLocal(), late);
    return prefix === "" ? formatDayTitle(day) : `${prefix} · ${formatDayTitle(day)}`;
  };

  // Message « semaine vide » : première semaine de la liste sans occurrence ; les semaines suivantes s'affichent dessous.
  const lastDay = useMemo(() => [...listDays].reverse().find((day) => (groupsByDay.get(day)?.length ?? 0) > 0), [listDays, groupsByDay]);
  // Dernière section : sa hauteur déjà mesurée, avant l'affichage ; ses mises en page suivantes la mettent à jour.
  const lastDayRef = useRef<LocalDate | undefined>(lastDay);
  useLayoutEffect(() => {
    lastDayRef.current = lastDay;
    setLastSectionHeight(lastDay === undefined ? 0 : (sectionHeights.current.get(lastDay) ?? 0));
  }, [lastDay]);
  /**
   * Recette du 21/11/2026 (constat e — Hermann : « le glissement horizontal est saccadé ; après un appui sur une date, la mise en
   * couleur du jour et le repositionnement de la liste ne sont pas immédiats ») : les sections de la liste ne dépendent ni du
   * jour choisi ni de la semaine du carrousel ; elles ne sont plus recalculées à chaque toucher d'un jour ni pendant le
   * défilement, qui ne changent que le carrousel. [Choix technique.]
   */
  /** Jour à placer en tête (recette du 22/11/2026) : sa section, ou la première qui le suit, dès sa mise en page. */
  const pendingTarget = useMemo(
    () => (pendingScrollDay === null ? undefined : dayToPlace(listDays, pendingScrollDay, (candidate) => (groupsByDay.get(candidate)?.length ?? 0) > 0, history)),
    [pendingScrollDay, listDays, groupsByDay, history],
  );
  // Recette iPhone du 04/12/2026 (remarque q, Hermann : « Agenda, passage d'un jour à l'autre : décalage entre le moment où on
  // appuie et le moment où la liste défile ») : le jour à placer est lu par la mise en page des sections au moment où elle
  // arrive, sans faire dépendre les sections du jour touché — un toucher ne redessine plus toute la liste (règle du 21/11/2026
  // ci-dessus). [Jour à placer parmi les dépendances des sections — remplacé : choix technique.]
  const pendingTargetRef = useRef<LocalDate | undefined>(pendingTarget);
  useLayoutEffect(() => {
    pendingTargetRef.current = pendingTarget;
  }, [pendingTarget]);
  /** Tout ce qu'un jour montre ou emploie : il n'est redessiné que si cela change (recette du 23/12/2026). */
  const shownOf = (day: LocalDate, groups: readonly AgendaGroup[]) => [
    dayTitleOf(day, groups),
    groups.map((group) => {
      const occurrence = group.cards.find((card) => card.occurrence !== undefined)?.occurrence;
      return [
        group,
        group.routineId === null ? undefined : routinesById.get(group.routineId),
        group.parcours ? parcoursNameOf(group) : "",
        group.parcours ? footerOf(group.cards) : null,
        revealed === `parcours-${group.key}`,
        // Chaîne lancée par « Démarrer ».
        (occurrence?.contents ?? []).filter((content) => isPlannable(content.sessionId)).map((content) => content.sessionId),
        group.cards.map((card) => [
          zonesOf(card),
          group.parcours ? null : footerOf([card]),
          photoOf(card),
          revealed === card.key,
          expanded.has(card.key) ? compositionOf(card, card.projection?.tree ?? []) : null,
          card.restorable === true ? range : null,
        ]),
      ];
    }),
  ];
  const filledDays = useMemo(() => listDays.filter((day) => (groupsByDay.get(day)?.length ?? 0) > 0), [listDays, groupsByDay]);
  // Jours d'avant la semaine ouverte : dessinés un par image aussi, du plus proche au plus ancien, sans déplacer ce qui est à l'écran.
  const earlierDays = useMemo(() => filledDays.filter((day) => day < range.week), [filledDays, range.week]);
  const laterDays = useMemo(() => filledDays.filter((day) => day >= range.week), [filledDays, range.week]);
  const pendingEarlier = pendingTarget === undefined ? -1 : earlierDays.indexOf(pendingTarget);
  const earlierCount = Math.max(earlierLimit, pendingEarlier === -1 ? 0 : earlierDays.length - pendingEarlier);
  const mountedCount = Math.max(mountLimit, pendingTarget === undefined ? 0 : laterDays.indexOf(pendingTarget) + DAYS_AT_ONCE);
  const mountingEarlier = earlierCount < earlierDays.length;
  const mountingLater = mountedCount < laterDays.length;
  const mounting = mountingEarlier || mountingLater;
  useEffect(() => {
    if (!mountingLater && mountLimit >= mountedCount) return undefined;
    const frame = requestAnimationFrame(() => setMountLimit(mountingLater ? mountedCount + 1 : mountedCount));
    return () => cancelAnimationFrame(frame);
  }, [mountingLater, mountLimit, mountedCount]);
  useEffect(() => {
    if (!mountingEarlier) return undefined;
    const frame = requestAnimationFrame(() => setEarlierLimit(earlierCount + 1));
    return () => cancelAnimationFrame(frame);
  }, [mountingEarlier, earlierCount]);
  const drawnDays = useMemo(
    () => [...earlierDays.slice(Math.max(0, earlierDays.length - earlierCount)), ...laterDays.slice(0, mountedCount)],
    [earlierDays, earlierCount, laterDays, mountedCount],
  );
  // Semaines ajoutées toutes vides : la liste n'a pas grandi, le glissement ne pourrait pas continuer. Le reste est lu en une fois.
  const continueExtension = useEffectEvent(() => {
    const last = lastExtension.current;
    if (last === null || extending.current) return;
    lastExtension.current = null;
    if (filledDays.length === last.filled) extendRange(last.toward, 2 * AGENDA_WEEKS_MAX);
  });
  useEffect(() => {
    continueExtension();
  }, [occurrences]);
  /**
   * Règle de performance (Hermann, 27/12/2026 ; audit « sections reconstruites à chaque image du montage progressif ») : section d'un
   * jour composée une fois tant que ce qu'elle lit ne change pas ; un jour ajouté par le montage progressif ne recompose plus les jours
   * déjà dessinés. Mêmes sections qu'avant (un jour inchangé n'était déjà pas redessiné, `DaySection`). [Toutes les sections
   * recomposées et comparées à chaque jour ajouté — remplacé ; choix technique.]
   */
  const sectionOf = useMemo(
    () => {
      const built = new Map<LocalDate, ReactNode>();
      return function sectionFor(day: LocalDate): ReactNode {
        const known = built.get(day);
        if (known !== undefined) return known;
        const groups = groupsByDay.get(day) ?? [];
        const renderDay = () => (
          <View
            onLayout={(event) => {
              const y = event.nativeEvent.layout.y;
              sectionOffsets.current.set(day, y);
              const height = event.nativeEvent.layout.height;
              sectionHeights.current.set(day, height);
              if (day === lastDayRef.current) setLastSectionHeight(height);
              // Jour tenu en tête (recette du 22/11 et du 23/11/2026) : à chaque mise en page de sa section, jusqu'au défilement de
              // l'utilisateur. [Placé une seule fois — remplacé : la liste se remettait en page ensuite et le jour descendait.]
              if (day === pendingTargetRef.current) setPendingScrollY({ y });
            }}
            style={styles.section}
            testID={`calendar-section-${day}`}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {dayTitleOf(day, groups)}
              </Text>
            </View>
            {groups.map((group) =>
              group.parcours ? (
                // Une seule carte par parcours (Figma `15714:28421`). [Rangées décalées et lien noir (D-553) — remplacé.]
                <View key={group.key} style={styles.item}>
                  <AgendaCardFrame testID={`calendar-parcours-${group.key}`}>
                    <View>
                      <ParcoursRailStart testID={`calendar-parcours-${group.key}-link`} />
                      {renderParcoursHeader(group)}
                    </View>
                    {group.cards.map((card, index) => (
                      <ParcoursStep key={card.key} last={index === group.cards.length - 1} testID={`calendar-parcours-${group.key}-step-${index + 1}`}>
                        {revealable(card, renderCard(card, true))}
                      </ParcoursStep>
                    ))}
                    {renderParcoursFooter(group)}
                  </AgendaCardFrame>
                </View>
              ) : (
                <View key={group.key}>
                  {group.cards.map((card) => (
                    <View key={card.key} style={styles.item}>
                      <AgendaCardFrame testID={`calendar-item-${card.key}-frame`}>{revealable(card, renderCard(card, false))}</AgendaCardFrame>
                    </View>
                  ))}
                </View>
              ),
            )}
          </View>
        );
        const section = <DaySection key={day} shown={shownOf(day, groups)} render={renderDay} />;
        built.set(day, section);
        return section;
      };
    },
    // Les fonctions de rendu ne lisent que les valeurs ci-dessous, les références et les fonctions d'état.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, groupsByDay, expanded, revealed, routinesById, projections, isPlannable, zoneName, lastDay, levelDetails, levelRanks, executedTrees, programs],
  );
  const sections = useMemo(() => drawnDays.map(sectionOf), [drawnDays, sectionOf]);
  const drawnEarlier = Math.min(earlierCount, earlierDays.length);
  const bottomReserve = navigationBarTotalHeight() + insets.bottom + spacing[24];
  const anyItem = listDays.some((day) => day >= range.week && day < addDays(range.week, 7) && (groupsByDay.get(day)?.length ?? 0) > 0);
  const listPaddingBottom = Math.max(bottomReserve, listHeight - lastSectionHeight);

  return (
    // Réponse de Hermann du 31/12/2026 : séance visée amenée dans la liste (après le placement du jour en tête), puis mise en évidence.
    <RevealProvider
      target={revealExecutionId}
      reveal={scrollReveal(
        () => scrollRef.current as unknown as { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void } | null,
        () => lastScrollY.current,
        (y) => scrollRef.current?.scrollTo({ y, animated: true }),
      )}
    >
    {/* Haut d'écran partagé `TabbedScreen` (Hermann, 19/11/2026) : même en-tête à onglets et même bande que le Journal et les
        Catalogues. DSF Agenda § 2 : trois lignes centrées verticalement dans la bande, espacées de 6 — mois, semaine,
        « Aujourd'hui » et Planifier. */}
    <TabbedScreen
      title={t.calendar.title}
      palette={CALENDAR_PALETTE}
      tabs={calendarTabs(list, onChangeView)}
      // UI-FAB-01 (D-559) : bouton flottant calendrier « + » — créer un créneau unique au jour sélectionné (planification
      // pré-remplie, sans répétition : répétition « Aucune » par défaut de la planification). Même action que l'ancien
      // bouton Planifier de la zone de contexte, retiré ; le créneau porte l'astérisque « hors routine » (D-560, inchangé).
      // Historique : rien à créer (maquette du 23/12/2026). [Bouton dans les deux listes — remplacé.]
      {...(history
        ? {}
        : {
            floatingCreate: {
              variant: "calendar" as const,
              label: strings.shared.floatingCreate.createSlot,
              onPress: () => router.push({ pathname: "/planning", params: { date: selectedDay < todayLocal() ? todayLocal() : selectedDay } }),
            },
          })}
      context={{
        kind: "custom",
        layout: "centered",
        opaque: true,
        content: (
          // Figma `15714:28800` (23/12/2026) : semaine entre deux flèches, filet, sept jours, filet.
          <View style={styles.context} pointerEvents="box-none" testID="calendar-context">
            {/* Ligne 1, à gauche : « Aujourd'hui », calendrier portant le numéro du jour courant, zone de tap 34 × 34. */}
            <Pressable
              onPress={() => {
                const today = todayLocal();
                changeWeek(mondayOf(today), today);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.calendar.today}
              style={styles.todayButton}
              testID="calendar-today"
            >
              <TodayIcon day={parseLocalDate(todayLocal()).getDate()} current={selectedDay === todayLocal()} testID="calendar-today-icon" />
            </Pressable>
            {/* Ligne 1, au centre de l'écran : semaine affichée entre deux flèches ; la toucher ouvre le calendrier natif (iOS). */}
            <View style={styles.weekNavigation} pointerEvents="box-none" testID="calendar-week-navigation">
              <Pressable onPress={() => shiftWeek(-1)} accessibilityRole="button" accessibilityLabel={t.calendar.previousWeek} hitSlop={10} testID="calendar-previous-week">
                <Image source={require("../../../assets/icons/icon-precedent.svg")} style={styles.chevron} accessible={false} />
              </Pressable>
              <Pressable
                onPress={() => setChoosingDate(true)}
                disabled={Platform.OS !== "ios"}
                accessibilityRole="button"
                accessibilityLabel={formatWeekLabel(monday, todayLocal())}
                accessibilityHint={t.calendar.chooseWeek}
                hitSlop={{ top: 10, bottom: 10 }}
                style={styles.weekLabelBox}
                testID="calendar-week-choose"
              >
                <Text style={styles.weekLabel} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit testID="calendar-week-label">
                  {formatWeekLabel(monday, todayLocal())}
                </Text>
              </Pressable>
              <Pressable onPress={() => shiftWeek(1)} accessibilityRole="button" accessibilityLabel={t.calendar.nextWeek} hitSlop={10} testID="calendar-next-week">
                <Image source={require("../../../assets/icons/icon-suivant.svg")} style={styles.chevron} accessible={false} />
              </Pressable>
            </View>
            {/* Ligne 1, à droite : filtre par routine (D-539, DSF Agenda § 9), entonnoir sans cercle, zone de tap 34 × 34 ;
                contour gris sans filtre, silhouette pleine bleue filtre actif. */}
            <Pressable
              // D-539 mis à jour le 20/11/2026 (Hermann) : sans filtre, ouvre la modale ; icône bleue (filtre actif) :
              // désactive le filtre, sans ouvrir la modale. [Réouverture de la modale avec les routines cochées — remplacé.]
              onPress={() => {
                setRevealed(null);
                if (routineFilter !== null) {
                  changeRoutineFilter([]);
                  return;
                }
                requestPlanningSheet({ kind: "routineFilter", onValidate: changeRoutineFilter });
                router.push("/agenda-routine-filter");
              }}
              accessibilityRole="button"
              accessibilityLabel={routineFilter === null ? t.routineFilter.open : t.routineFilter.disable}
              accessibilityState={{ selected: routineFilter !== null }}
              {...(routineFilter !== null ? { accessibilityValue: { text: t.routineFilter.active } } : {})}
              style={styles.filterSlot}
              testID="calendar-routine-filter"
            >
              <Image
                source={routineFilter === null ? require("../../../assets/icons/icon-filtre-routine.svg") : require("../../../assets/icons/icon-filtre-routine-actif.svg")}
                style={styles.filterIcon}
                accessible={false}
                testID={`calendar-routine-filter-${routineFilter === null ? "inactive" : "active"}`}
              />
            </Pressable>
            <View style={styles.weekSeparator} pointerEvents="none" testID="calendar-week-separator" />
            {/* Ligne 2 : sept jours sur toute la largeur, un point par séance à la couleur de son état. */}
            <View style={styles.dayBar} accessibilityRole="tablist" testID="calendar-day-bar">
              {days.map((day, index) => {
                // D-568 (Figma `12906:184`) : une Séance supprimée n'a pas de point.
                const sessionsOfDay = (groupsByDay.get(day) ?? []).flatMap((group) =>
                  group.cards.filter((card) => card.deleted !== true).map((card) => ({ key: card.key, status: card.status })),
                );
                const selected = day === selectedDay;
                return (
                  <Pressable
                    key={day}
                    onPress={() => selectDay(day)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={
                      sessionsOfDay.length > 0
                        ? fillTemplate(t.calendar.dayAccessibility, { day: formatDayTitle(day), count: plannedCountLabel(sessionsOfDay.length) })
                        : fillTemplate(t.calendar.dayEmptyAccessibility, { day: formatDayTitle(day) })
                    }
                    style={[styles.dayCell, selected ? { backgroundColor: history ? colors.historyDaySelected : colors.background } : null]}
                    testID={`calendar-day-${day}`}
                  >
                    <Text style={[styles.dayShort, selected ? styles.dayShortSelected : null]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                      {t.weekdayShort[index]}
                    </Text>
                    <Text style={[styles.dayNumber, selected ? styles.dayNumberSelected : null]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                      {parseLocalDate(day).getDate()}
                    </Text>
                    <View style={styles.dots}>
                      {sessionsOfDay.slice(0, MAX_DOTS).map((session) => (
                        <View
                          key={session.key}
                          style={[styles.dot, { backgroundColor: AGENDA_STATUS_COLOR[session.status] }]}
                          testID={`calendar-day-${day}-dot`}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.bandSeparator} pointerEvents="none" testID="calendar-band-separator" />
          </View>
        ),
      }}
    >

      <SwipeScrollLockContext.Provider value={lockList}>
      {/* Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change à
          chaque fois. ») : filtre des routines changé — toute la liste est remplacée d'un seul fondu standard (`FadeOnKeyChange`, clé
          `listContentKey`), sans remontage : position de défilement et conservation native de la position (`maintainVisibleContentPosition`,
          semaines ajoutées au-dessus) inchangées. [Remplacement instantané — remplacé.] */}
      <FadeOnKeyChange
        remount={false}
        contentKey={listContentKey({ filters: routineFilter === null ? null : { routines: routineFilter } })}
        style={styles.list}
        testID="calendar-week-list-fade"
      >
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!swipeLocked}
        style={styles.list}
        contentContainerStyle={[styles.listContent, { paddingBottom: listPaddingBottom }]}
        onLayout={(event) => setListHeight(event.nativeEvent.layout.height)}
        onScroll={onScroll}
        onMomentumScrollEnd={() => {
          programmaticScroll.current = false;
        }}
        onScrollBeginDrag={() => {
          programmaticScroll.current = false;
          // Le défilement de l'utilisateur l'emporte sur un placement en attente (recette du 22/11/2026).
          setPendingScrollDay(null);
        }}
        scrollEventThrottle={32}
        // Semaines ajoutées au-dessus : les cartes à l'écran restent en place (conservation native de la position).
        maintainVisibleContentPosition={KEEP_POSITION}
        showsVerticalScrollIndicator={false}
        testID="calendar-week-list"
      >
        {loadFailed ? (
          <FadeText style={styles.message} testID="calendar-load-error">
            {t.calendar.loadError}
          </FadeText>
        ) : null}
        {actionFailed ? (
          <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="calendar-action-error">
            {t.calendar.actionError}
          </FadeText>
        ) : null}
        {sections.slice(0, drawnEarlier)}
        {/* À la place de la semaine ouverte : il ne bouge pas quand des semaines s'ajoutent avant elle. */}
        {!loadFailed && catalogueRead && !anyItem && loadedWeek === range.week ? (
          <FadeText style={styles.message} testID="calendar-week-empty">
            {list === "history" ? t.calendar.emptyHistoryWeek : t.calendar.emptyWeek}
          </FadeText>
        ) : null}
        {sections.slice(drawnEarlier)}
      </ScrollView>
      </FadeOnKeyChange>
      </SwipeScrollLockContext.Provider>

      {/* Recette du 20/11/2026 (constat D — Hermann : « Dans l'agenda on ne supprime que l'occurrence ») : un seul
          dialogue, titre seul ; l'occurrence est retirée, la routine reste (au Journal, grise s'il n'y a plus rien à venir).
          [Planification unique supprimée en entier ; choix « Seulement cette occurrence » / « Toutes les occurrences à
          venir » — remplacé.] */}
      {deleteCandidate !== null ? (
        <DecisionDialog
          // Recette du 20/11/2026 (Hermann : « Remettre le bouton Annuler à côté du bouton Confirmer, les deux au même format » —
          // suppression de routine et d'occurrence) : deux actions côte à côte du composant partagé. [« Annuler » en haut à gauche,
          // « Confirmer » pleine largeur (D-537) — remplacé.]
          title={deleteCandidate.sessionIndex === null ? t.deleteOccurrence.title : t.deleteOccurrence.sessionTitle}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message=""
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={t.deleteOccurrence.cancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={t.deleteOccurrence.confirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={() => {
            const { routine, occurrenceKey, sessionIndex } = deleteCandidate;
            runAction(() =>
              sessionIndex === null ? planning.excludeOccurrence(routine.id, occurrenceKey) : planning.removeOccurrenceSession(routine.id, occurrenceKey, sessionIndex),
            );
          }}
          testIDPrefix="planning-delete-occurrence"
        />
      ) : null}
      <PlanningPopover
        anchor={choosingDate ? { x: 0, y: 0, width: 0, height: 0 } : null}
        width={Number.POSITIVE_INFINITY}
        onDismiss={() => setChoosingDate(false)}
        centered
        testID="calendar-date-popover"
      >
        <View style={styles.datePanel}>
          <DateCalendar
            value={history && selectedDay > todayLocal() ? todayLocal() : selectedDay}
            {...(history ? { maximum: todayLocal() } : {})}
            width={calendarWidth}
            height={CALENDAR_HEIGHT}
            compact
            onChange={(day) => {
              setChoosingDate(false);
              changeWeek(mondayOf(day), day);
            }}
            testID="calendar-date-panel"
          />
        </View>
      </PlanningPopover>
      <PlanningNoticeHost message={planningNotice} onDismiss={() => setPlanningNotice(null)} testID="agenda-notice" {...(planningNoticeDuration !== undefined ? { durationMs: planningNoticeDuration } : {})} />
    </TabbedScreen>
    </RevealProvider>
  );
}

const styles = StyleSheet.create({
  // Bande de 115 ; marges gauche et droite de 16 portées par `ContextBand`, annulées par les filets.
  context: { height: dimensions.contextBand.height },
  todayButton: { position: "absolute", left: -5, top: 5, width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  weekNavigation: { position: "absolute", left: 40, right: 40, top: 10, height: 24, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing[12] },
  weekLabelBox: { minWidth: 184, flexShrink: 1 },
  weekLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, textAlign: "center" },
  weekSeparator: { position: "absolute", left: -layout.screenGutter, right: -layout.screenGutter, top: 44, height: 1, backgroundColor: colors.cardsBorder },
  bandSeparator: { position: "absolute", left: -layout.screenGutter, right: -layout.screenGutter, bottom: 0, height: 1, backgroundColor: colors.cardsBorder },
  // Doubles flèches du mois : encore employées par le Plan (`DoubleChevron`).
  doubleChevron: { width: 30, height: 24 },
  chevron: { width: 24, height: 24 },
  chevronFirst: { position: "absolute", left: 0, top: 0 },
  chevronSecond: { position: "absolute", left: 7, top: 0 },
  filterSlot: { position: "absolute", right: -5, top: 5, width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  filterIcon: { width: 24, height: 24 },
  dayBar: { position: "absolute", left: 0, right: 0, top: 53, height: 54, flexDirection: "row", justifyContent: "space-between" },
  dayCell: { width: 44, flexShrink: 1, height: 54, borderRadius: 10, paddingTop: 5, alignItems: "center", overflow: "hidden" },
  dayShort: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 13, lineHeight: 17, color: colors.textSecondary, textAlign: "center" },
  dayShortSelected: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: colors.textPrimary },
  dayNumber: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 16, lineHeight: 20, color: colors.textPrimary, textAlign: "center" },
  dayNumberSelected: { fontFamily: "Inter_700Bold", fontWeight: "700" },
  dots: { position: "absolute", top: 45, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 3 },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  datePanel: { alignItems: "center", minHeight: CALENDAR_HEIGHT },
  // Bande pleine : la liste commence sous elle, premier en-tête à 14 (6 + 8 de la section).
  list: { flex: 1 },
  listContent: { paddingTop: LIST_TOP },
  section: { paddingTop: spacing[8] },
  sectionHeader: { paddingHorizontal: layout.screenGutter, paddingBottom: spacing[10] },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: colors.textSecondary },
  item: { marginHorizontal: layout.screenGutter, marginBottom: spacing[10] },
  parcoursHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing[14], paddingTop: spacing[14], paddingBottom: spacing[12], gap: spacing[8] },
  // Contre-recette du 23/11/2026, lot 4 (constat e) : nom du parcours en gris, Inter Regular 15.
  parcoursName: {
    ...type.listCardTitle,
    fontFamily: type.supporting.fontFamily,
    fontWeight: type.supporting.fontWeight,
    lineHeight: undefined,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  parcoursEnd: { height: spacing[14] },
  parcoursFooter: { paddingHorizontal: spacing[14], paddingTop: spacing[12], paddingBottom: spacing[14] },
  // Composition déployée dans la carte (non dessinée dans la maquette ; choix de Claude).
  expanded: { paddingHorizontal: spacing[14], paddingBottom: spacing[14] },
  expandedInParcours: { paddingTop: spacing[8], paddingRight: spacing[14] },
  message: { ...type.body, color: colors.textSecondary, textAlign: "center", paddingVertical: spacing[24] },
  error: { ...type.supporting, color: colors.danger, marginTop: spacing[8], paddingHorizontal: layout.screenGutter },
});
