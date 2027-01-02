import * as Crypto from "expo-crypto";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Reanimated, { FadeIn, FadeOut } from "react-native-reanimated";

import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { Button as SwiftUIButton, ContextMenu, Host, Image as SwiftUIImage, Menu, RNHostView, Section, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { accessibilityLabel as swiftUIAccessibilityLabel, contentShape as swiftUIContentShape, frame as swiftUIFrame, shapes as swiftUIShapes } from "@expo/ui/swift-ui/modifiers";
import {
  CYCLE_MAX,
  DEFAULT_DELOAD_MODE,
  DELOAD_MODES,
  withDeloadMode,
  type DeloadMode,
  DAY_MULTIPLIER_MAX,
  addDays,
  DAY_MULTIPLIER_MIN,
  formatLocalDate,
  occurrenceInstant,
  REMINDER_PRESETS,
  validateRoutineDraft,
  WEEK_MULTIPLIER_MAX,
  WEEK_MULTIPLIER_MIN,
  type CycleWindow,
  type LocalDate,
  type LocalTime,
  type ReplacedSlot,
  type RoutineEntry,
} from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { formatWeekdayDayMonth } from "@/features/programs/programPresentation";
import { programMilestoneCalendar, type MilestoneCalendar } from "@/domain/planning/routineMilestones";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { dayNumber } from "@/domain/planning/dayNumber";
import { cycleSpans, isCycleSetting, isLoadPhase } from "@/domain/programs/deloadCycles";
import { canonicalMilestone, milestoneChoices, milestoneDate, PROGRAM_END, sameMilestone, withFallback, type MilestoneChoice, type ProgramMilestone } from "@/domain/programs/programMilestones";
import { milestoneLabel as milestoneText } from "@/features/programs/milestoneLabel";
import type { CalendarVersion, PhaseSetting } from "@/domain/programs/ProgramStructure";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { ReplannedSessionsSection } from "@/features/planning/ReplannedSessionsSection";
import { WeekdayPills } from "@/features/planning/WeekdayPills";
import { usePlanningService } from "@/features/planning/PlanningServiceContext";
import {
  applySelection,
  draftFromRoutine,
  effectiveName,
  END_COUNT_MIN,
  END_COUNT_UNIT_MAX,
  duringValueLabel,
  everyPrefix,
  formTitle,
  initialDraft,
  reminderValueLabel,
  repetitionLabel,
  toRoutineDraft,
  unitLabel,
  withEndCount,
  withEndDate,
  withEndUnit,
  withSelection,
  withStartDate,
  withUnit,
  type EndUnit,
  type FormDraft,
  moveRow,
} from "@/features/planning/planningDraft";
import { FIXED_COLUMNS, gridIssues, rowMention, togglePoint, withCycle, withoutColumn, type PlanningGrid } from "@/features/planning/planningGrid";
import { occurrenceForm, occurrenceSessions, toggleOccurrencePoint, withOccurrenceSelection, type OccurrenceEditing } from "@/features/planning/occurrenceDraft";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { requestPlanningSheet } from "@/features/planning/planningSheetRelay";
import { PlanningSelection } from "@/features/planning/PlanningSelection";
import { formatPlanningSynthesis } from "@/features/planning/planningSummary";
import { PlanningWheel, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { SEGMENT_ZONE, Segmented } from "@/features/programs/ProgramStructureCard";
import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, UNIT_WHEEL_WIDTH, usePeriodCalendarWidth, WHEEL_HEIGHT } from "@/features/programs/PeriodDrawer";
import { DurationWheelPicker } from "@/features/sessions/DurationWheelPicker";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { formatCatalogueSessionDuration, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { takeOccurrenceOpening, takeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { strings } from "@/shared/i18n";
import { appLocaleTag, appUses24HourClock } from "@/shared/i18n/locale";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { ScreenShell } from "@/shared/ui/ScreenShell";
import { NativeSheetTop, SHEET_ACTIONS_TOP_INSET } from "@/shared/ui/SheetFixedTop";
import { programStatus, type Program } from "@/domain/programs/Program";
import { endOnRhythm, maxEndCount, reframedInWindow, windowStartMinimum, withinWindow, type ProgramWindow } from "@/features/planning/programWindow";
import type { CollisionPair } from "@/domain/planning/collisions";
import { CollisionDialog, overlapNotice } from "@/features/planning/CollisionDialog";
import { postPlanningNotice } from "@/features/planning/planningNotice";
import { DRAFT_ROUTINE_ID } from "@/features/planning/PlanningService";
import type { CollisionView, PendingReplacement } from "@/features/planning/PlanningService";

import { NoSessionInPeriodDialog, OutsidePeriodDialog } from "@/features/programs/OutsidePeriodDialog";
import { pendingBoundedRoutineEdit, programDraftStructure, releaseBoundedRoutineEdit, releaseRoutineLevelsDraft, routineLevelsDraft, shareRoutineLevelsDraft, takeProgramRoutineEdit } from "@/features/programs/programSheetRelay";
import { withinProgramPeriod } from "@/domain/programs/programMembership";
import { useOptionalProgramService } from "@/features/programs/ProgramServiceContext";
import { levelsSummaryText } from "@/features/programs/levelMatrixPresentation";
import type { LevelMatrixInput, RoutineLevelSummary } from "@/features/programs/RoutineLevelService";
import { colors, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Fade, FadeScope, FadeText } from "@/shared/ui/Fade";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/** Lot 2b (B14, Hermann, 12/12/2026 : « Snackbar 2 s ») : durée du message de recouvrement. */
const OVERLAP_NOTICE_MS = 2000;

/**
 * Planifier un parcours / une séance (CE-UI-12, D-519 à D-526, RM-253 à RM-264 ; 18/11/2026). Figma « Prototype MVP » :
 * grille `12650:27854`, cycle étendu `12624:29713`, séance seule `12652:28035`, date `12652:28155`, Rappel personnalisé
 * `12652:28306`, nombre de semaines `12652:28447`.
 *
 * Feuille native iOS (modale, D-522) : en-tête standard (✕, titre, coche) ; zone de contexte avec le nom de la
 * planification (texte libre, unique, RM-258 / RM-261) et la synthèse en 14 (RM-259) ; quatre cartes grises (D-521) :
 * Programme et Début le ; Répétition (D-520, RM-257) ; Séance par créneau (grille, D-519) ; Rappel (D-524).
 *
 * Parcours : Calendrier → Planifier → « Catalogue des séances » (cases rondes numérotées, coche d'en-tête, D-499) →
 * formulaire → coche : Enregistrer. Depuis une occurrence : modification ; Dupliquer : brouillon copié (RM-123) ; depuis
 * une Séance (« Planifier » du glisser à gauche) : Séance préremplie, nom copié (RM-258).
 *
 * Date, heure, nombre de semaines, « pendant » et Rappel « Autre » : sélecteur natif en popover près du champ, sans titre
 * ni bouton, fermé par un toucher sur le voile (D-520 ; recette du 19/11/2026, k19, k13, e2 : unités des roues du rappel
 * et de l'heure). Valeurs en bleu KODJO (recette du 19/11/2026, k8 : « mettre les textes de date et d'heure en bleu
 * Kodjo »). Borne « pendant » rétablie (recette du 19/11/2026, d4).
 *
 * [Remplacés le 18/11/2026 (D-523) : interrupteurs Répétition et Rappel, unité segmentée Jour · Semaine · Mois, stepper du
 * nombre de semaines, « pendant », liste réordonnable et feuille « Fréquence » (CE-UI-11), récapitulatif protégé en bas.]
 *
 * D-697 (Hermann, 13/12/2026 ; Figma « P-Planifier une séance — Format en lignes » `14734:26662`, Répétition `14737:26984`, Fin
 * `14737:27095`, Rappel `14737:27245`) : « Sections grises arrondies, une ligne par réglage : libellé à gauche, valeur en bleu à
 * droite, sans pastille. Toucher une ligne la déplie sur place, avec la valeur sur fond bleu clair. Une seule ligne dépliée à la
 * fois. Ordre : Programme, Début ; Répétition, Fin, Jours ; Séance par créneau ; Paliers, Rappel. » Modèle : la carte de la période
 * du programme (`ProgramSheetScreen`, lignes de 44, tiroirs `PeriodDrawer`, calendrier intégré `DateCalendar`, roulettes natives
 * `PlanningWheel`) et le segmenté natif de la carte de structure (`Segmented`). Seul le format change : contenu, règles, validation,
 * calculs et enregistrement inchangés.
 * [Phrases à valeurs en pastilles (« Début le … à … », « toutes les 2 semaines jusqu'au … »), sélecteurs en popover près du champ
 * et rangée de boutons du Rappel (Sans / 15′ / 30′ / 1h / Autre) — remplacés par D-697.]
 * À CLARIFIER (D-697) : « Paliers : synthèse ; ouvre la matrice existante » — aucune matrice de paliers n'existe encore dans le
 * code : ligne non ajoutée (pas d'emplacement vide), à reprendre quand la matrice existera.
 */

/** Ligne « Séance manquée le … » au-dessus du calendrier de Début (Replanifier). */
const MISSED_LINE_HEIGHT = 24;
const t = strings.planning.form;
/** D-719 : position par défaut dans le cycle — « Par défaut : début et fin du cycle ». */
const DEFAULT_CYCLE_WINDOW: CycleWindow = { start: 0, end: "CYCLE_END" };
/** D-715 : matrice vide — paliers supprimés (répétition « Aucune »). */
const NO_LEVELS: LevelMatrixInput = { levels: [], parameters: [], values: new Map(), nature: "MANUAL" };
/** Recette du 22/11/2026 (c35-journal-nom — Hermann : « Il faut mettre une durée de 2s »). [Une seconde — remplacé.] */
const RENAMED_NOTICE_MS = 2000;
const tReminder = strings.planning.reminder;
/** Roulette de l'heure : 00:00 à 23:59, à la minute. */
const TIME_MAX_MINUTES = 23 * 60 + 59;
const TIME_UNITS = { major: tReminder.hours, minor: tReminder.minutes, majorWidth: 56, minorWidth: 64 } as const;
const TIME_HOURS = Array.from({ length: 24 }, (_, index) => index);
const TIME_MINUTES = Array.from({ length: 60 }, (_, index) => index);
/** J1.8 (24/11/2026, norme iOS) : iPhone réglé sur 12 heures — heures 1 à 12 et colonne AM / PM. */
const TIME_HOURS_12 = Array.from({ length: 12 }, (_, index) => index + 1);
const TIME_PERIODS = [0, 1];
// Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : nombres proposés selon l'unité du « pendant » ; un nombre enregistré au-delà (ancienne routine, « jusqu'au » lointain)
// reste proposé à sa place. [1 à 520 — remplacé.]
function endCountsFor(unit: EndUnit, current: number): number[] {
  const values = Array.from({ length: END_COUNT_UNIT_MAX[unit] - END_COUNT_MIN + 1 }, (_, index) => END_COUNT_MIN + index);
  return current > END_COUNT_UNIT_MAX[unit] ? [...values, current] : values;
}
/** Unités de la roulette du « pendant », dans l'ordre jours, semaines, mois. */
const END_UNITS: readonly EndUnit[] = ["DAY", "WEEK", "MONTH"];
const twoDigits = (value: number) => String(value).padStart(2, "0");
/** D-524 : délai présélectionné quand les notifications sont déjà autorisées (recette du 18/11/2026, k12 « Remettre 15' par défaut »). */
const DEFAULT_REMINDER_MINUTES = 15;
/*
 * [Rappel « Autre » : roulette heures 0..24 et minutes par pas de 5 (`REMINDER_HOURS`, `REMINDER_MINUTES_STEP`) — retirée par la
 * recette du 14/12/2026 (Hermann, KO « Rappel ») : « Retirer Autre (et la modale associée) ».]
 */
const POINT_SIZE = 18;
const COLUMN_WIDTH = 26;
/**
 * Roulette du Rappel : valeur 0 = « Sans », sinon le délai en minutes. Recette du 14/12/2026 (KO « Rappel ») : Sans, 5 min, 15 min,
 * 30 min, 1 h, 2 h, 4 h, 24 h ; un délai enregistré hors de la liste (ancien « Autre ») y est ajouté à sa place dans l'ordre, pour que
 * la sélection reste exacte [interprétation retenue : la ligne affiche la valeur enregistrée telle quelle].
 * [D-697 : « Sans » (index 0), délais proposés, « Autre… » (dernier index) — remplacé.]
 * Colonne gauche de la Répétition : « Aucune » (0) ou le préfixe accordé (1). Unité : jours (0), semaines (1).
 * À CLARIFIER (D-697) : la roulette de Figma propose aussi « mois » ; l'unité Mois est retirée du modèle (D-526, `Routine.ts`) et
 * D-697 garde le même contenu qu'avant — seules les unités du modèle (jours, semaines) sont proposées.
 */
export function reminderWheelValues(current: number | null): number[] {
  const presets: number[] = [...REMINDER_PRESETS];
  if (current !== null && !presets.includes(current)) presets.push(current);
  return [0, ...presets.sort((a, b) => a - b)];
}
// Recette du 14/12/2026 (constat b, 14 h) : « retirer Aucune de la roulette » — colonne gauche réduite au préfixe accordé.
// [`REPETITION_KINDS` = [0 (« Aucune »), 1 (préfixe)] — remplacé.]
const REPETITION_PREFIX = [1];
const REPETITION_UNITS = [0, 1];
/** Largeurs des colonnes de la roulette Répétition (« Toutes les », nombre) et de la roulette du Rappel. */
const PREFIX_WHEEL_WIDTH = 116;
const NUMBER_WHEEL_WIDTH = 56;
const REMINDER_WHEEL_WIDTH = 120;

/** `addTo` + `date` (D-554, DSF Plan § 7) : ajouter à la routine `addTo` un créneau ce jour-là, hors de sa répétition. */
/** `programId` (PROG-CAT-01, D-549) : « + Planifier une séance » depuis un programme — programme présélectionné, non modifiable. */
type Params = {
  readonly routineId?: string;
  readonly duplicateOf?: string;
  readonly sessionId?: string;
  readonly date?: string;
  readonly occurrenceKey?: string;
  readonly addTo?: string;
  readonly programId?: string;
  /**
   * D-721 (Hermann, 28/12/2026 : « si une séance est manquée, on ne peut que la replanifier, pas l'exécuter ») : « Replanifier » depuis le
   * tableau de bord du programme — créneau manqué remplacé (avec `sessionId` et `programId`) ; planification d'une séance seule, liée à
   * ce créneau.
   */
  readonly replaces?: ReplacedSlot;
  /** D-728 (Hermann, 29/12/2026) : « Espacer les séances → » depuis l'écran Adhérence — ligne Répétition dépliée à l'ouverture. */
  readonly openRepetition?: boolean;
};

/** `occurrence` : modification d'une occurrence seule depuis l'Agenda (D-536, point 4, 20/11/2026). */
type Mode = { readonly kind: "create" } | { readonly kind: "edit"; readonly routineId: string } | { readonly kind: "occurrence"; readonly editing: OccurrenceEditing };

/**
 * D-697 : ligne dépliée (une seule à la fois). Début porte deux valeurs touchables séparément : la date (calendrier) et l'heure
 * (roulette). [Popovers près du champ (`EVERY`, `END_COUNT`, `REMINDER`, `TIME`, `START`, `END`) — remplacés.]
 */
// PLANIF-PENDANT-JUSQUAU (14/12/2026) : lignes « Pendant » (`FOR`) et « Jusqu'au » (`UNTIL`). [Ligne « Fin » (`END`) — remplacée.]
/** D-698 : largeur de la roulette des échéances (« Début de Retour à la course »). */
const MILESTONE_WHEEL_WIDTH = 280;

type OpenRow = "PROGRAM" | "START_DATE" | "START_TIME" | "REPETITION" | "FOR" | "UNTIL" | "REMINDER";

/** Recette du 14/12/2026 (KO « Format ») : lignes visibles au plus dans le tiroir de la ligne Programme (au-delà : défilement). */
const PROGRAM_DRAWER_ROWS = 6;
const ROW_HEIGHT = 44;

function todayLocal(): LocalDate {
  return formatLocalDate(new Date());
}

/** D-706 : routine commencée (`start` non nul) — le début reste `start` après un recadrage des dates ; la fin est gardée. */
function keptStart(form: FormDraft, start: LocalDate | null): FormDraft {
  return start === null || form.startDate === start ? form : withStartDate(form, start);
}

function timeToDate(date: LocalDate, time: LocalTime): Date {
  return occurrenceInstant(date, time);
}

/**
 * Durée de la synthèse (RM-259) : séances jouées au premier créneau du cycle. Une séance : libellé de sa carte ; plusieurs :
 * somme, précédée de « ≥ » si une durée n'est pas exacte. [Hypothèse technique, 18/11/2026 : RM-259 ne dit pas quelle durée
 * afficher quand les créneaux d'un parcours diffèrent ; le premier créneau est celui de la première occurrence.]
 */
export function slotDurationLabel(
  entries: readonly RoutineEntry[],
  grid: PlanningGrid,
  projections: ReadonlyMap<string, SessionCatalogueProjection>,
): string {
  const played = entries.filter((_, row) => grid.points[row]?.[0] === true).map((entry) => projections.get(entry.sessionId));
  const known = played.filter((projection): projection is SessionCatalogueProjection => projection !== undefined);
  if (known.length === 0) return "";
  if (known.length === 1) return formatCatalogueSessionDuration(known[0]!.duration, known[0]!.forTimeBound);
  if (known.some((projection) => projection.forTimeBound === null)) return "";
  const seconds = known.reduce((total, projection) => total + (projection.forTimeBound ?? Math.max(0, projection.duration.seconds)), 0);
  const exact = known.every((projection) => projection.forTimeBound === undefined && projection.duration.kind === "exact");
  return exact ? formatPhraseDuration(seconds) : `${strings.shared.durationNature.lowerBoundPrefix}${formatPhraseDuration(seconds)}`;
}

/** D-698 : structure du programme lue pour les échéances (calendrier, phases, rythme) ; `versions` : la lecture d'origine. */
type ProgramStructure = {
  readonly programId: string;
  readonly calendar: MilestoneCalendar | null;
  readonly phases: readonly PhaseSetting[];
  readonly periodDays?: number;
  readonly versions?: readonly CalendarVersion[];
};

/** Structure tirée des versions du calendrier (dernière version : phases et rythme) — même calcul qu'à la lecture (27/12/2026). */
function structureOf(programId: string, versions: readonly CalendarVersion[]): ProgramStructure {
  if (versions.length === 0) return { programId, calendar: null, phases: [], versions };
  const last = [...versions].sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0)).at(-1)!;
  return { programId, calendar: computeProgramCalendar(versions), phases: last.setting.phases, periodDays: last.setting.periodDays, versions };
}

/** Constat h (18/12/2026) : identifiant provisoire de la routine en création, pour l'écran Paliers (rien n'est enregistré sous ce nom). */
const NEW_ROUTINE_LEVELS_ID = "planning-new-routine";

/** Création refusée : planification dans le passé (Hermann, 23/12/2026). */
const inPast = (result: { readonly status: string; readonly issues?: readonly string[] }): boolean => result.issues?.includes("IN_PAST") === true;

export function PlanningScreen({ params }: { readonly params: Params }) {
  const router = useRouter();
  const planning = usePlanningService();
  // KO `d697-format` (14/12/2026, 14 h : page blanche à l'ouverture d'une routine) : le Catalogue déjà lu (Journal, Agenda…) est
  // affiché d'emblée ; la relecture suit.
  const { state: catalogue, reload } = useSessionCatalogue({ fromLastRead: true });
  // Nouvelle planification : brouillon immédiat ; modification et duplication : brouillon lu ci-dessous.
  const fresh = params.routineId === undefined && params.duplicateOf === undefined && params.addTo === undefined;
  // Recette du 14/12/2026, 15 h 40 (Hermann : « Le problème de la page blanche n'est pas résolu ») : routine et programme déjà lus
  // par le Journal, déposés à l'ouverture (`routineOpeningRelay`) — le formulaire est prêt dès la première image de la feuille ;
  // aucune lecture de la routine ni de son programme n'est attendue. Absents : lecture comme avant.
  const [opening] = useState(() =>
    params.routineId !== undefined &&
    params.occurrenceKey === undefined &&
    params.programId === undefined &&
    pendingBoundedRoutineEdit(params.routineId) === null
      ? takeRoutineOpening(params.routineId)
      : null,
  );
  // D-706 : routine commencée connue du Journal — formulaire sans échéance de début.
  const [openedForm] = useState(() => (opening === null ? null : opening.startedOn != null ? { ...draftFromRoutine(opening.routine), startMilestone: null } : draftFromRoutine(opening.routine)));
  // Vidéo iPhone de Hermann du 27/12/2026, 19:00 et décision du 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche
  // aussitôt, complet, sans écran vide ») : créneau et routine déjà lus par l'Agenda ou le Plan (`primeOccurrenceOpening`) — formulaire
  // du créneau prêt dès la première image ; absents : lus comme avant.
  const [occurrenceOpening] = useState(() =>
    params.routineId !== undefined && params.occurrenceKey !== undefined && params.addTo === undefined ? takeOccurrenceOpening(params.routineId, params.occurrenceKey) : null,
  );
  const [openedOccurrence] = useState(() =>
    occurrenceOpening === null || occurrenceOpening.occurrence.started ? null : occurrenceForm(occurrenceOpening.routine, occurrenceOpening.occurrence, () => Crypto.randomUUID()),
  );
  const [initialEntries] = useState(() =>
    fresh && params.sessionId !== undefined ? applySelection([], [params.sessionId], () => Crypto.randomUUID()) : [],
  );
  const [mode, setMode] = useState<Mode | null>(() =>
    fresh
      ? { kind: "create" }
      : opening !== null
        ? { kind: "edit", routineId: opening.routine.id }
        : openedOccurrence !== null
          ? { kind: "occurrence", editing: openedOccurrence.editing }
          : null,
  );
  const [form, setForm] = useState<FormDraft | null>(() =>
    fresh ? initialDraft(params.date !== undefined && params.date >= todayLocal() ? params.date : todayLocal(), initialEntries, new Date()) : (openedForm ?? openedOccurrence?.form ?? null),
  );
  // [« Autre » choisi (`customChosen`) — retiré par la recette du 14/12/2026 (KO « Rappel »).]
  // Recette du 14/12/2026 (Hermann, KO « Format » : « un texte rouge "Nom obligatoire" apparaît et disparaît ») : le message ne
  // s'affiche qu'après une saisie de l'utilisateur dans le champ du nom.
  const [nameTouched, setNameTouched] = useState(false);
  const reduceMotion = useReduceMotion();
  // D-697 : une seule ligne dépliée à la fois.
  const [openRow, setOpenRow] = useState<OpenRow | null>(params.openRepetition === true ? "REPETITION" : null);
  const calendarWidth = usePeriodCalendarWidth();
  /**
   * Hermann, 01/01/2027 (D-721) : séances replanifiées non réalisées des créneaux manqués de la routine ouverte (cadre « Séances
   * replanifiées »). Lues pour une routine enregistrée ouverte entière ; chaque changement est enregistré aussitôt, puis relu.
   */
  const replannedRoutineId = params.routineId !== undefined && params.occurrenceKey === undefined && params.addTo === undefined ? params.routineId : null;
  const [replacements, setReplacements] = useState<readonly PendingReplacement[]>([]);
  const reloadReplacements = useCallback(() => {
    if (replannedRoutineId === null) return;
    planning.pendingReplacements(replannedRoutineId).then(setReplacements, (error: unknown) => console.error("Les séances replanifiées n'ont pas pu être lues.", error));
  }, [planning, replannedRoutineId]);
  useEffect(reloadReplacements, [reloadReplacements]);
  const moveReplacement = (routineId: string, date: LocalDate, time: LocalTime) => {
    setReplacements((current) => current.map((item) => (item.routineId === routineId ? { ...item, date, time } : item)));
    planning.moveReplacement(routineId, date, time).then(reloadReplacements, (error: unknown) => {
      console.error("La séance replanifiée n'a pas pu être déplacée.", error);
      reloadReplacements();
    });
  };
  const deleteReplacement = (routineId: string) => {
    setReplacements((current) => current.filter((item) => item.routineId !== routineId));
    planning.deleteRoutine(routineId).then(reloadReplacements, (error: unknown) => {
      console.error("La séance replanifiée n'a pas pu être supprimée.", error);
      reloadReplacements();
    });
  };
  // Une ligne du tableau est portée (réordonnancement) : le formulaire fige son défilement.
  const [reordering, setReordering] = useState(false);
  // Recette du 22/11/2026 (constat d) : message « nom du parcours changé ».
  const [notice, setNotice] = useState<string | null>(null);
  // D-695 (Hermann, 13/12/2026) : « Noms des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux routines dupliquées.
  // Deux routines de même nom se distinguent par leur programme. » [D-563 nom (23/11/2026) : noms des routines actives lus à
  // l'ouverture, premier nom libre proposé (« Tabata (2) »), message « Ce nom est déjà utilisé » pendant la saisie et à
  // l'enregistrement — remplacé et retiré.]
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState<false | "ERROR" | "IN_PAST">(false);
  // Constat E (Hermann, 20/11/2026) : « Modification dans le Journal : « N créneaux à venir seront modifiés. » ».
  const [modifyCount, setModifyCount] = useState<number | null>(null);
  // D-566 / lot 2 (D-635) : routine d'un programme modifiée depuis le Journal — créneaux à venir hors de la période (`before` :
  // avant le début, B04) ; « Ajuster les dates » retire ces créneaux après l'enregistrement. B21 : aucune séance dans la période.
  const [outsideCount, setOutsideCount] = useState<{ readonly count: number; readonly before: number } | null>(null);
  // Lot 2b (B15) : collisions présentées avant l'écriture (voir `commit`).
  const [collisionView, setCollisionView] = useState<CollisionView | null>(null);
  const [noneInPeriod, setNoneInPeriod] = useState(false);
  const removeOutsideRef = useRef(false);
  // Lot 2 (D-635, B21) : planification ouverte par « Modifier les dates » depuis « Rattacher » — dates bornées par la période,
  // rattachement rendu à la modale du programme après l'enregistrement.
  const [boundedEdit] = useState(() => pendingBoundedRoutineEdit(params.routineId));
  /**
   * D-716, complément du 26/12/2026 (registre c5f9fc6df ; Hermann : « Planification ouverte depuis un programme : sa coche n'écrit
   * rien, elle valide dans le brouillon du programme, paliers compris. Seul « Enregistrer » du programme écrit tout, en une
   * transaction. […] Hors programme : la coche de la planification reste l'enregistrement, inchangée. ») : demande déposée par l'écran
   * du programme (routine du programme, rattachée ou planifiée depuis lui, « Modifier les dates » du rattachement). Absente : la coche
   * enregistre, comme avant. [D-716 du 26/12 : coche enregistrant la routine et ses paliers depuis le programme — remplacé.]
   */
  const [programEdit] = useState(() =>
    params.occurrenceKey !== undefined || params.addTo !== undefined || params.duplicateOf !== undefined
      ? null
      : params.routineId !== undefined
        ? takeProgramRoutineEdit(params.routineId)
        : params.programId !== undefined
          ? takeProgramRoutineEdit(null)
          : null,
  );
  /** Routine planifiée depuis le programme, pas encore créée (brouillon du programme). */
  const programNew = programEdit !== null && (programEdit.routineId === null || programEdit.change?.isNew === true);
  /*
   * Recette du 26/12/2026, test 756 suite (Hermann : « Routine terminée : la planification s'ouvre en consultation seule ; toutes les
   * valeurs sont grises et non éditables ; pas de coche de validation, la croix ferme. La ligne « Paliers » reste touchable et ouvre la
   * fenêtre Paliers en consultation seule ») : routine terminée (D-540 : aucun créneau à venir ni rattrapable) ouverte depuis le programme
   * (cahier, n° 764). Depuis le Journal, la modification qui réactive une routine terminée reste possible (DSF Journal).
   */
  /*
   * Vidéo iPhone de Hermann du 27/12/2026, 19:00 (« Corriger l'affichage, une page blanche, puis des informations affichées dans un
   * drôle d'ordre ») et décision du 27/12/2026 sur le Calendrier (« quand les données sont en mémoire, l'écran s'affiche aussitôt,
   * complet, sans écran vide ; [les informations] sont calculées avant l'affichage, et non ajoutées ensuite ») : l'état terminé est
   * connu avant le premier affichage — lu en mémoire (`peekRoutineActivity`) s'il l'est déjà, sinon attendu par le formulaire
   * (`undefined` : pas encore connu ; `formReady`). La feuille ne montre jamais l'état modifiable d'une routine terminée.
   * [État modifiable affiché, puis « Routine terminée » à l'arrivée de la lecture — remplacé.]
   * Routine consultée : celle de la modification ouverte depuis le programme (même routine que `mode.routineId`, connue dès l'ouverture).
   */
  const consultedId = programEdit !== null && params.routineId !== undefined ? params.routineId : null;
  const [consultationState, setConsultation] = useState<boolean | undefined>(() => {
    if (consultedId === null) return false;
    const known = typeof planning.peekRoutineActivity === "function" ? planning.peekRoutineActivity() : undefined;
    return known === undefined ? undefined : known.get(consultedId) === false;
  });
  const consultation = consultationState === true;
  useEffect(() => {
    if (consultedId === null) return undefined;
    let live = true;
    planning.routineActivity().then(
      (activity) => {
        if (live) setConsultation(activity.get(consultedId) === false);
      },
      // Lecture en échec : formulaire modifiable, comme avant.
      () => {
        if (live) setConsultation((current) => current ?? false);
      },
    );
    return () => {
      live = false;
    };
  }, [planning, consultedId]);
  useEffect(() => {
    const routineId = boundedEdit?.routineId;
    return () => {
      if (routineId !== undefined) releaseBoundedRoutineEdit(routineId);
    };
  }, [boundedEdit]);
  // RM-259 : la synthèse dont les jours ne tenaient pas, mémorisée pour passer à « X jours par semaine ».
  const [overflowing, setOverflowing] = useState<string | null>(null);
  const savingRef = useRef(false);
  // Recette du 21/11/2026 (Journal, Hermann : « Si la routine n'a pas été modifiée, valider n'affiche pas le message de
  // confirmation de modification ») : brouillon lu à l'ouverture d'une modification depuis le Journal.
  const loadedForm = useRef<FormDraft | null>(openedForm);
  // D-711 : réglage daté des semaines allégées de la routine ouverte (les jours passés gardent le leur).
  const [storedDeload, setStoredDeload] = useState(() => opening?.routine.deload);
  // D-706 : date de la première séance réalisée de la routine modifiée (`null` : pas commencée ; `undefined` : pas encore lue).
  const [startedOn, setStartedOn] = useState<LocalDate | null | undefined>(() => (opening !== null ? opening.startedOn : null));
  useEffect(() => {
    if (opening === null || opening.startedOn !== undefined) return undefined;
    let cancelled = false;
    planning.firstRealizedDate(opening.routine.id).then(
      (date) => {
        if (!cancelled) setStartedOn(date);
      },
      () => {
        if (!cancelled) setStartedOn(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [opening, planning]);
  const reminderTouched = useRef(false);
  // Délai choisi pendant que les notifications étaient refusées : appliqué au retour de Réglages s'il est autorisé.
  const pendingReminder = useRef<(() => void) | null>(null);
  // L'écran se ferme par la navigation ; son identité ne doit pas relancer la lecture du brouillon.
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    reload();
  }, [reload]);

  // D-524 : nouvelle planification — 15 min présélectionnées si les notifications sont déjà autorisées ; sinon « Sans »,
  // l'autorisation n'étant demandée qu'au premier choix d'un délai (RM-052).
  useEffect(() => {
    if (!fresh) return undefined;
    let cancelled = false;
    planning.reminderPermissionGranted().then(
      (granted) => {
        if (cancelled || !granted || reminderTouched.current) return;
        setForm((current) => (current === null || current.reminderMinutes !== null ? current : { ...current, reminderMinutes: DEFAULT_REMINDER_MINUTES }));
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [fresh, planning]);

  // Retour de Réglages : le délai choisi s'applique si les notifications sont désormais autorisées (recette du 19/11/2026, k14).
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      const pending = pendingReminder.current;
      if (state !== "active" || pending === null) return;
      pendingReminder.current = null;
      planning.reminderPermissionGranted().then((granted) => (granted ? pending() : undefined), () => undefined);
    });
    return () => subscription.remove();
  }, [planning]);

  // Recette du 17/11/2026 (e3) : notifications retirées dans Réglages → le rappel revient à « Sans » (RM-053 ; recette du
  // 19/11/2026, k14 : sans texte sous la carte).
  const reminderOn = form !== null && form.reminderMinutes !== null;
  useEffect(() => {
    if (!reminderOn) return undefined;
    let cancelled = false;
    const check = () => {
      planning.reminderPermissionGranted().then(
        (granted) => {
          if (cancelled || granted) return;
          setForm((current) => (current === null ? current : { ...current, reminderMinutes: null }));
        },
        () => undefined,
      );
    };
    check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [reminderOn, planning]);

  // Chargement du brouillon d'une modification ou d'une duplication.
  useEffect(() => {
    let cancelled = false;
    if (params.addTo !== undefined && params.date !== undefined) {
      // D-554 (DSF Plan § 7, point 1) : modale du créneau pré-remplie avec la date touchée et l'heure habituelle de la routine ;
      // pour un parcours, le créneau entier.
      planning.prepareAddedOccurrence(params.addTo, params.date).then((found) => {
        if (cancelled) return;
        if (found === null) {
          routerRef.current.back();
          return;
        }
        const built = occurrenceForm(found.routine, found.occurrence, () => Crypto.randomUUID());
        setMode({ kind: "occurrence", editing: { ...built.editing, adding: true } });
        setForm(built.form);
      }, () => routerRef.current.back());
    } else if (params.routineId !== undefined && params.occurrenceKey !== undefined && openedOccurrence === null) {
      planning.getOccurrence(params.routineId, params.occurrenceKey).then((found) => {
        if (cancelled) return;
        // D-536, point 1 : une occurrence commencée n'est pas modifiable.
        if (found === null || found.occurrence.started) {
          routerRef.current.back();
          return;
        }
        const built = occurrenceForm(found.routine, found.occurrence, () => Crypto.randomUUID());
        setMode({ kind: "occurrence", editing: built.editing });
        setForm(built.form);
      }, () => routerRef.current.back());
    } else if (params.routineId !== undefined && params.occurrenceKey === undefined && opening === null) {
      const routineId = params.routineId;
      Promise.all([planning.getRoutine(routineId), planning.firstRealizedDate(routineId)]).then(([routine, started]) => {
        if (cancelled) return;
        if (routine === null) {
          routerRef.current.back();
          return;
        }
        setMode({ kind: "edit", routineId });
        // D-706 : routine commencée — début gardé, sans échéance de début.
        setStartedOn(started);
        const loaded = started === null ? draftFromRoutine(routine) : { ...draftFromRoutine(routine), startMilestone: null };
        loadedForm.current = loaded;
        setStoredDeload(routine.deload);
        // B21 : dates ramenées dans la période dès l'ouverture (D-706 : début d'une routine commencée inchangé).
        setForm(boundedEdit === null ? loaded : keptStart(reframedInWindow(loaded, boundedEdit.period, todayLocal()), started === null ? null : loaded.startDate));
      }, () => routerRef.current.back());
    } else if (params.duplicateOf !== undefined) {
      planning.prepareDuplicate(params.duplicateOf).then((draft) => {
        if (cancelled) return;
        if (draft === null) {
          routerRef.current.back();
          return;
        }
        setMode({ kind: "create" });
        setForm(draftFromRoutine(draft));
      }, () => routerRef.current.back());
    }
    return () => {
      cancelled = true;
    };
  }, [params.routineId, params.duplicateOf, params.occurrenceKey, params.addTo, params.date, planning, boundedEdit, opening, openedOccurrence]);

  // PROG-CAT-01 (Hermann, 21/11/2026, point 5) : programme présélectionné (création depuis un programme) ou programme de la
  // routine modifiée ; ses dates bornent « Début le », « jusqu'au » et « pendant ». Sans service (tests isolés) : aucun.
  const programs = useOptionalProgramService();
  // `undefined` : programme de la routine pas encore lu (recette du 14/12/2026, KO « Format » : le formulaire attend cette lecture).
  const [routineProgramId, setRoutineProgramId] = useState<string | null | undefined>(() =>
    params.routineId === undefined || params.programId !== undefined
      ? null
      : opening !== null
        ? (opening.routine.programId ?? null)
        : openedOccurrence !== null && occurrenceOpening !== null
          ? (occurrenceOpening.routine.programId ?? null)
          : undefined,
  );
  /*
   * Vidéo iPhone de Hermann du 27/12/2026, 19:00 (page blanche à l'ouverture d'une routine depuis l'écran du programme) et décision du
   * 27/12/2026 (« quand les données sont en mémoire, l'écran s'affiche aussitôt, complet, sans écran vide ») : programme et calendrier
   * déjà lus (`peekProgram`, `peekCalendarVersions`, gardés jusqu'à la prochaine écriture) sont pris dès la première image ; sinon,
   * lus comme avant, le formulaire les attend. [Toujours attendus, même déjà lus — remplacé.]
   */
  const [openingProgramId] = useState<string | null | undefined>(() => params.programId ?? routineProgramId);
  const [program, setProgram] = useState<Program | null>(() => {
    if (opening !== null && opening.program !== undefined) return opening.program;
    const kept = openingProgramId == null ? undefined : programs?.peekProgram?.(openingProgramId);
    return kept ?? null;
  });
  useEffect(() => {
    if (params.routineId === undefined || params.programId !== undefined || opening !== null || openedOccurrence !== null) return undefined;
    let cancelled = false;
    planning.getRoutine(params.routineId).then(
      (routine) => {
        if (!cancelled) setRoutineProgramId(routine?.programId ?? null);
      },
      () => {
        if (!cancelled) setRoutineProgramId(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [params.routineId, params.programId, planning, opening, openedOccurrence]);
  const programId = params.programId ?? routineProgramId ?? null;
  // Recette du 23/11/2026 (h, g2 — Hermann : « Journal : je dois pouvoir attacher / détacher un programme d'une routine » ;
  // « Agenda : je dois pouvoir attacher / détacher un programme de l'occurrence d'une routine ») : programme choisi dans le menu
  // de la ligne Programme — `undefined` : inchangé ; `null` : aucun. Appliqué à l'enregistrement. Programmes proposés : ceux qui
  // ne sont pas terminés (D-545).
  // Recette du 14/12/2026 (Hermann, KO « Format » : « Planifier une nouvelle séance : Programme n'ouvre pas la liste des programmes
  // (ouverture du tiroir vers le bas avec la liste d'une ligne par programme) ») : le programme se choisit aussi à la création (sans
  // programme imposé) ; en modification depuis le Journal comme avant. x18 : jamais depuis l'Agenda (occurrence seule).
  // [Choix réservé à la modification d'une routine (`params.routineId`) — remplacé.]
  const [chosenProgramId, setChosenProgramId] = useState<string | null | undefined>(undefined);
  // Lot 5, étape 5D (plan détaillé § 4) : ligne « Paliers [Aucun | synthèse] » d'une routine enregistrée rattachée à un programme ;
  // la toucher ouvre la matrice (PROG 14). Synthèse relue au retour de la matrice.
  // D-715 (Hermann, 26/12/2026) : « Paliers pour toute routine, avec ou sans programme » — ligne affichée dès que la routine est lue,
  // rattachée ou non. [Routine rattachée à un programme seulement (`routineProgramId != null`) — remplacé.]
  const levelsRoutineId = params.routineId !== undefined && params.occurrenceKey === undefined && routineProgramId !== undefined ? params.routineId : null;
  const [levelsSummary, setLevelsSummary] = useState<RoutineLevelSummary | null>(null);
  /**
   * Règle de performance (Hermann, 27/12/2026) et audit indépendant du 27/12/2026 (F02 : « la même fonction `loadLevels` est installée à
   * la fois dans `useEffect` et dans `useFocusEffect` ») : une demande identique déjà en cours est partagée, jamais relancée — ouverte
   * depuis le programme, la synthèse lue dans le brouillon n'est plus calculée deux fois à l'ouverture. Le retour de la matrice relit
   * toujours (aucune demande en cours). [Deux lectures identiques à l'ouverture — remplacé ; choix technique.]
   */
  const levelsRequest = useRef<{ readonly key: string; readonly loading: Promise<RoutineLevelSummary | null> } | null>(null);
  const loadLevels = useCallback(() => {
    const service = programs?.routineLevels ?? null;
    if (levelsRoutineId === null || service === null || programs === null) return undefined;
    let cancelled = false;
    // Recette du 25/12/2026 (d711-ajout-cycle-v2) : ouverte depuis la modale d'un programme, phases du brouillon (cycle ajouté sans
    // enregistrer : palier de sa charge compté, comme sur la frise et dans la fenêtre Paliers).
    // Refonte A (26/12/2026) : ouverte depuis la modale du programme, synthèse lue dans le brouillon du programme (paliers validés,
    // schéma du cycle compris) ; ailleurs, état enregistré.
    const draftRead = programDraftStructure(routineProgramId)?.read;
    const today = programs.today();
    const key = `${levelsRoutineId}|${routineProgramId ?? ""}|${today}|${draftRead !== undefined ? "draft" : "saved"}`;
    let request = levelsRequest.current;
    if (request === null || request.key !== key) {
      const loading = draftRead !== undefined ? draftRead((scope) => scope.levelService?.summary(levelsRoutineId, today) ?? Promise.resolve(null)).then((summary) => summary ?? null) : service.summary(levelsRoutineId, today, null);
      const started = { key, loading };
      request = started;
      levelsRequest.current = started;
      const release = () => {
        if (levelsRequest.current === started) levelsRequest.current = null;
      };
      loading.then(release, release);
    }
    request.loading.then(
      (summary) => {
        if (!cancelled) setLevelsSummary(summary);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [levelsRoutineId, programs, routineProgramId]);
  useEffect(loadLevels, [loadLevels]);
  useFocusEffect(loadLevels);
  // Constat h (18/12/2026) : paliers d'une routine pas encore créée, validés dans l'écran Paliers et enregistrés à sa création.
  // D-716 (Hermann, 26/12/2026) : aussi pour une routine enregistrée — paliers validés dans l'écran Paliers, enregistrés par la coche
  // de cette fenêtre, abandonnés par sa croix (`releaseRoutineLevelsDraft` au démontage). [Routine enregistrée : paliers écrits par
  // l'écran Paliers — remplacé.]
  const pendingLevelsId = levelsRoutineId ?? NEW_ROUTINE_LEVELS_ID;
  const [pendingLevelsSummary, setPendingLevelsSummary] = useState<RoutineLevelSummary | null>(null);
  useFocusEffect(
    useCallback(() => {
      const pendingMatrix = routineLevelsDraft(pendingLevelsId)?.pending ?? null;
      setPendingLevelsSummary(pendingMatrix === null ? null : { count: pendingMatrix.levels.length, activeRank: null, nature: pendingMatrix.nature });
    }, [pendingLevelsId]),
  );
  useEffect(() => releaseRoutineLevelsDraft, []);
  /*
   * D-715 (Hermann, 26/12/2026) : « Routine qui a des paliers, répétition passée à « Aucune » : confirmation native « Les paliers de cette
   * routine seront supprimés. » (Confirmer / Annuler). Confirmé : la ligne disparaît et les paliers sont supprimés à l'enregistrement.
   * Annulé : la répétition revient à sa valeur précédente. » Revenir ensuite à une répétition (sans enregistrer) garde les paliers.
   */
  const [levelsCleared, setLevelsCleared] = useState(false);
  // Segmenté natif remonté après Annuler : il revient à la valeur précédente.
  const [repetitionKey, setRepetitionKey] = useState(0);
  const [programList, setProgramList] = useState<readonly Program[]>([]);
  // D-716 (26/12/2026) : ouverte depuis l'écran d'un programme, la routine reste dans ce programme (son retrait se fait depuis
  // l'écran du programme) ; la ligne Programme n'est pas proposée.
  const programChoosable = programs !== null && programEdit === null && params.programId === undefined && params.occurrenceKey === undefined && params.addTo === undefined;
  useEffect(() => {
    if (!programChoosable || programs === null) return undefined;
    let cancelled = false;
    programs.listPrograms().then(
      (list) => {
        if (!cancelled) setProgramList(list);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [programChoosable, programs]);
  const programChanged = chosenProgramId !== undefined && chosenProgramId !== (routineProgramId ?? null);
  // Programme dont la lecture est terminée (trouvé ou non) : le formulaire n'apparaît qu'ensuite (KO « Format »).
  // Programme déposé par le Journal : déjà lu.
  // Vidéo du 27/12/2026, 19:00 : programme déjà lu (`peekProgram`) — lecture terminée dès l'ouverture.
  const [programReadId, setProgramReadId] = useState<string | null>(() =>
    opening !== null && opening.program !== undefined
      ? (opening.routine.programId ?? null)
      : openingProgramId != null && programs?.peekProgram?.(openingProgramId) !== undefined
        ? openingProgramId
        : null,
  );
  useEffect(() => {
    if (programs === null || programId === null) return undefined;
    let cancelled = false;
    programs.getProgram(programId).then(
      (found) => {
        if (cancelled) return;
        setProgram(found);
        setProgramReadId(programId);
      },
      () => {
        if (!cancelled) setProgramReadId(programId);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [programs, programId]);
  const programResolved = routineProgramId !== undefined && (programs === null || programId === null || programReadId === programId);
  // Recette du 15/12/2026, point 101 : ouverte depuis la modale d'un programme, la planification lit la structure en cours de
  // modification (période, phases) ; sinon, celle qui est enregistrée.
  const periodOf = (item: Program): ProgramWindow => programDraftStructure(item.id)?.period ?? { start: item.startDate, end: item.endDate };
  const programWindow: ProgramWindow | null = program === null ? null : periodOf(program);
  // Programme affiché et appliqué à l'enregistrement : le choix du menu, sinon celui de la routine (ou de la création).
  const selectedProgram: Program | null =
    chosenProgramId === undefined ? program : chosenProgramId === null ? null : (programList.find((item) => item.id === chosenProgramId) ?? null);
  // Nouvelle routine d'un programme : le brouillon reste dans la fenêtre (une routine existante n'est jamais réécrite d'office).
  // Recette du 14/12/2026 (KO « Format ») : aussi pour le programme choisi dans le tiroir à la création [interprétation : même effet
  // que la création depuis un programme, PROG-CAT-01 — dates bornées par sa période].
  const creationProgramId: string | null = params.programId ?? (mode?.kind === "create" && typeof chosenProgramId === "string" ? chosenProgramId : null);
  const boundCreation = creationProgramId !== null && mode?.kind === "create";
  // Constat h (18/12/2026) : nouvelle routine d'un programme — ligne « Paliers » dès la création, avant de valider.
  // D-715 : aussi pour une nouvelle routine sans programme (`newLevels`, programme `null`). [Nouvelle routine d'un programme seulement — remplacé.]
  const newLevels = mode?.kind === "create" && params.occurrenceKey === undefined && params.addTo === undefined;
  const newLevelsProgramId = newLevels ? creationProgramId : null;
  const creationWindow: ProgramWindow | null =
    params.programId !== undefined ? programWindow : selectedProgram === null ? null : periodOf(selectedProgram);
  // D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) : calendrier du programme (dates des phases) pour les échéances du
  // début et de la fin ; sans calendrier lisible, les seules dates du programme (début et fin du programme).
  const structureProgramId = chosenProgramId === undefined ? programId : chosenProgramId;
  const [programStructure, setProgramStructure] = useState<ProgramStructure | null>(() => {
    // Vidéo du 27/12/2026, 19:00 : calendrier déjà lu (`peekCalendarVersions`) — structure connue dès la première image.
    const kept = openingProgramId == null ? undefined : programs?.peekCalendarVersions?.(openingProgramId);
    return kept === undefined || openingProgramId == null ? null : structureOf(openingProgramId, kept);
  });
  useEffect(() => {
    if (programs === null || structureProgramId === null) return undefined;
    let cancelled = false;
    programs.calendarVersions(structureProgramId).then(
      (versions) => {
        if (cancelled) return;
        setProgramStructure((current) => {
          // Même lecture que celle déjà prise à l'ouverture : rien ne change.
          if (current !== null && current.programId === structureProgramId && current.versions === versions) return current;
          return structureOf(structureProgramId, versions);
        });
      },
      () => {
        if (!cancelled) setProgramStructure({ programId: structureProgramId, calendar: null, phases: [] });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [programs, structureProgramId]);
  // Le formulaire attend le calendrier du programme de la routine (aucun libellé d'échéance ne change pendant l'ouverture).
  const structureResolved = programs === null || programId === null || programStructure?.programId === programId;
  const draftStructure = programDraftStructure(selectedProgram?.id);
  const milestoneContext: { readonly calendar: MilestoneCalendar; readonly phases: readonly PhaseSetting[] } | null =
    selectedProgram === null
      ? null
      : draftStructure !== null
        ? { calendar: programMilestoneCalendar(draftStructure.calendar, draftStructure.period.start), phases: draftStructure.phases }
        : programStructure?.programId === selectedProgram.id && programStructure.calendar !== null
        ? { calendar: programMilestoneCalendar(programStructure.calendar, selectedProgram.startDate), phases: programStructure.phases }
        : { calendar: { start: selectedProgram.startDate, end: selectedProgram.endDate, phases: [] }, phases: [] };
  // D-698 : une nouvelle routine rattachée finit par défaut « À une échéance, Fin du programme » (une seule fois par programme
  // choisi ; une routine dupliquée garde les siennes).
  const [milestoneDefaultFor, setMilestoneDefaultFor] = useState<string | null>(null);
  /*
   * D-711 (registre ch. 07 ; Hermann, 20/12/2026 ; Figma « P-Planifier une séance — Format en lignes, Semaines allégées ») : programme
   * « Cycles avec allègement » — « La planification s'ouvre préréglée : Programme fixé ; Début « Début de Charge 1 », grisé, non
   * modifiable (l'heure reste modifiable) ; Pendant et Jusqu'au « Fin du programme », grisés, non modifiables » ; « Routine créée en cours
   * de programme : Début = aujourd'hui, verrouillé » ; « Semaines allégées » : Séries −50 % par défaut.
   */
  // D-721 / DSF du tableau de bord § 5 (« Planifier pré-rempli (séance, programme, sans répétition) ») : séance replanifiée — séance
  // seule, sans les préréglages des cycles (répétition, semaines allégées).
  // Hermann, 02/01/2027 (test 964, option 1) : « Replanifier » — date du créneau manqué, en rouge au-dessus du calendrier de Début.
  const missedDate = params.replaces !== undefined ? (params.replaces.occurrenceKey.slice(0, 10) as LocalDate) : null;
  const cycleProgram = selectedProgram !== null && milestoneContext !== null && isCycleSetting({ phases: milestoneContext.phases }) && params.replaces === undefined;
  const [cycleDefaultFor, setCycleDefaultFor] = useState<string | null>(null);
  const [deloadSize, setDeloadSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  // Ajustement pendant le rendu (état dérivé du programme lu) : `withinWindow` rend le même objet une fois dans la fenêtre.
  if (boundCreation && creationWindow !== null && form !== null) {
    let next = withinWindow(form, creationWindow, todayLocal());
    if (params.duplicateOf === undefined && creationProgramId !== milestoneDefaultFor) {
      setMilestoneDefaultFor(creationProgramId);
      next = { ...withEndDate(next, creationWindow.end), startMilestone: null, endMilestone: PROGRAM_END };
    }
    if (cycleProgram && milestoneContext !== null && creationProgramId !== cycleDefaultFor) {
      setCycleDefaultFor(creationProgramId);
      const firstLoad = milestoneContext.phases.find(isLoadPhase);
      const loadMilestone: ProgramMilestone | null = firstLoad === undefined ? null : { kind: "PHASE_START", phaseId: firstLoad.id };
      const loadStart = loadMilestone === null ? null : milestoneDate(loadMilestone, milestoneContext.calendar);
      const startsLater = loadStart !== null && loadStart >= todayLocal();
      next = withEndDate(
        { ...next, startDate: startsLater ? loadStart : todayLocal(), startMilestone: startsLater ? loadMilestone : null, endMilestone: PROGRAM_END, deloadMode: next.deloadMode ?? DEFAULT_DELOAD_MODE, repetitionOn: true },
        milestoneContext.calendar.end,
      );
    }
    if (next !== form) setForm(next);
  }

  const projections = useMemo(() => {
    const map = new Map<string, SessionCatalogueProjection>();
    if (catalogue.status === "ready") for (const projection of catalogue.sessions) map.set(projection.id, projection);
    return map;
  }, [catalogue]);
  const activeSessions = useMemo(
    () => (catalogue.status === "ready" ? catalogue.sessions.filter((projection) => projection.status === "ACTIVE") : []),
    [catalogue],
  );
  // CE-UI-03 : « + Planifier » ouvre d'abord la sélection à cases, dans cette même feuille (recette du 18/11/2026).
  const [selecting, setSelecting] = useState(() => fresh && initialEntries.length === 0);
  // [D-563 nom : noms des routines actives lus à l'ouverture d'une création ou d'une modification — retiré par D-695
  // (13/12/2026).]

  if (form === null || mode === null) return <ScreenShell>{null}</ScreenShell>;

  // Recette du 14/12/2026 (Hermann, KO « Format » : « Ouvrir une routine existante : le nom du programme s'ajoute pendant
  // l'ouverture, la synthèse de la zone de contexte change pendant l'ouverture ») : le formulaire n'est rendu qu'une fois la routine,
  // son programme et les séances (noms, durées) lus — rien ne change pendant l'ouverture.
  // Vidéo du 27/12/2026, 19:00 : l'état terminé (titre « Routine terminée », lecture seule) fait partie de ce qui est connu avant
  // l'affichage (`consultationState`).
  const formReady = catalogue.status !== "loading" && programResolved && structureResolved && startedOn !== undefined && consultationState !== undefined;

  const update = (patch: Partial<FormDraft>) => setForm((current) => (current === null ? current : { ...current, ...patch }));
  /** D-715 : répétition « Aucune » d'une routine qui a des paliers — confirmation native ; paliers supprimés à l'enregistrement. */
  const chooseRepetitionOn = (value: string) => {
    const on = value === "ON";
    if (on) {
      setLevelsCleared(false);
      // Recette du 27/12/2026 (Hermann, test 797 : « changement de la répétition d'une routine à aucune, puis de aucune à répétition :
      // la durée de la routine se trouve réduite sans raison apparente ») : en cycles, une routine enregistrée sans répétition n'a plus
      // de fin ; la répétition retrouve la fin par défaut d'une routine de cycles (fin du programme, comme à la création). [Fin par
      // défaut d'une routine sans répétition (cinq semaines après le début) — remplacé.]
      if (cycleProgram && mode.kind !== "occurrence" && milestoneContext !== null && form !== null && !form.repetitionOn && form.endMilestone === null) {
        setForm({ ...withEndDate(form, milestoneContext.calendar.end), repetitionOn: true, endMilestone: PROGRAM_END });
        return;
      }
      update({ repetitionOn: true });
      return;
    }
    const known = levelsRoutineId !== null ? (pendingLevelsSummary ?? levelsSummary) : pendingLevelsSummary;
    // Recette du 27/12/2026 (Hermann : « La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune ») : programme en
    // cycles compris — confirmation et paliers supprimés (D-715). [D-719 : « Aucune » en cycles gardait les paliers — remplacé.]
    if (form === null || !form.repetitionOn || levelsCleared || known === null || known.count === 0) {
      update({ repetitionOn: false });
      return;
    }
    Alert.alert(t.levelsRemovedConfirm, undefined, [
      { text: t.levelsRemovedCancel, style: "cancel", onPress: () => setRepetitionKey((key) => key + 1) },
      {
        text: t.levelsRemovedConfirmAction,
        style: "destructive",
        onPress: () => {
          setLevelsCleared(true);
          update({ repetitionOn: false });
        },
      },
    ]);
  };
  const close = () => router.back();
  const nameOf = (sessionId: string) => projections.get(sessionId)?.name;

  if (selecting) {
    return (
      <PlanningSelection
        sessions={activeSessions}
        loading={catalogue.status === "loading"}
        failed={catalogue.status === "error"}
        initial={[]}
        onCancel={close}
        onValidate={(selected) => {
          setForm((current) => (current === null ? current : withSelection(current, selected, () => Crypto.randomUUID())));
          setSelecting(false);
        }}
      />
    );
  }

  if (!formReady) return <ScreenShell>{null}</ScreenShell>;

  // Contenus indisponibles (Séance archivée ou supprimée) : retirés à l'enregistrement, jamais de référence fantôme. [Séance
  // archivée retirée — remplacé le 27/12/2026 par D-718, voir `kept` ci-dessous.]
  const available = (entry: RoutineEntry) => catalogue.status !== "ready" || projections.get(entry.sessionId)?.status === "ACTIVE";
  const rows = form.entries.flatMap((entry, row) => (available(entry) ? [{ entry, points: form.grid.points[row] ?? [] }] : []));
  const shown: FormDraft = { ...form, entries: rows.map((item) => item.entry), grid: { cycle: form.grid.cycle, points: rows.map((item) => item.points) } };
  // D-718 (Hermann, 27/12/2026 : dans un parcours, « la séance archivée reste » ; « Restauration de la séance : dans un parcours, la
  // séance grisée redevient disponible ») : une Séance archivée n'est ni affichée ni comptée dans la durée, mais reste dans la routine
  // enregistrée (son rang et ses pastilles, `form.grid`) ; seule une Séance supprimée est retirée. [Séance archivée retirée à
  // l'enregistrement — remplacé.]
  const archivedEntry = (entry: RoutineEntry) => catalogue.status === "ready" && projections.get(entry.sessionId)?.status === "ARCHIVED";
  const keptRows = form.entries.flatMap((entry, row) => (available(entry) || archivedEntry(entry) ? [{ entry, points: form.grid.points[row] ?? [] }] : []));
  const kept: FormDraft = { ...form, entries: keptRows.map((item) => item.entry), grid: { cycle: form.grid.cycle, points: keptRows.map((item) => item.points) } };
  const archivedCount = keptRows.length - rows.length;
  const removed = form.entries.length - keptRows.length;
  // D-695 (Hermann, 13/12/2026) : le nom par défaut (D-553) est gardé tel quel, même porté par une autre routine — une routine
  // dupliquée garde le nom de l'originale. [D-563 nom (23/11/2026) : nom par défaut pris remplacé par le premier nom libre
  // (« Tabata (2) ») ; nom saisi pris signalé « Ce nom est déjà utilisé » et bloquant — remplacé.]
  const name = effectiveName(shown, nameOf);
  // D-711 : réglage des semaines allégées, à partir d'aujourd'hui (« modifiable à tout moment pour les semaines à venir »).
  const cycleRoutine = cycleProgram && mode.kind !== "occurrence";
  const draft = {
    ...toRoutineDraft(kept, name),
    ...(cycleRoutine ? { deload: withDeloadMode(storedDeload, shown.deloadMode ?? DEFAULT_DELOAD_MODE, todayLocal()) } : {}),
    // D-719 : position dans le cycle (début et fin du cycle par défaut).
    ...(cycleRoutine ? { cycleWindow: shown.cycleWindow ?? DEFAULT_CYCLE_WINDOW } : {}),
  };
  // Occurrence seule : le nom reste celui de la routine (ni saisie ni contrôle) ; au moins une séance active dans le créneau.
  const editing = mode.kind === "occurrence" ? mode.editing : null;
  // KO « Format » (14/12/2026) : « Nom obligatoire » seulement après une saisie qui vide le nom. [Dès que le nom effectif est vide,
  // y compris pendant la lecture des séances — remplacé.]
  const nameMissing = editing === null && nameTouched && name.trim() === "";
  const blocking =
    editing === null
      ? [...validateRoutineDraft(draft), ...gridIssues(shown.grid)]
      : [
          // Recette du 21/11/2026 (c22-5 — Hermann : « La règle "chaque séance doit avoir au moins une pastille" a du sens dans le
          // Journal, où l'on modifie la grille de la routine entière. Elle ne doit pas s'appliquer à la modification d'un seul
          // créneau ») : la fréquence d'une ligne sans pastille n'est pas contrôlée ici.
          ...validateRoutineDraft(draft).filter((issue) => issue !== "NAME_REQUIRED" && issue !== "INVALID_FREQUENCY"),
          ...(shown.grid.points.some((row) => row[editing.column] === true) ? [] : ["EMPTY_SLOT" as const]),
        ];
  const canSaveForm = blocking.length === 0 && !saving && catalogue.status === "ready";
  // Lot 2 (D-635 ; D-669 A11, O2 ; B13) : en modification depuis le Journal, les dates sont bornées par la période du programme
  // de la routine (ou du programme choisi), comme à la création. Une routine qui déborde déjà (A-E3) reçoit « Ajuster les dates »
  // à l'enregistrement. [Recette du 23/11/2026 (d4) : dates non bornées en modification, créneaux gardés hors programme (D-566)
  // — remplacé.]
  // D-564 / D-567 (lot 4, x10 — Hermann : « les créneaux en dehors de la période du programme sont toujours affectés au programme
  // dans l'agenda : il faut que la valeur soit "Aucun" et qu'ils ne soient plus affectés au programme ») : une occurrence de
  // l'Agenda datée hors de la période n'appartient pas au programme — valeur « Aucun », dates non bornées par le programme.
  const occurrenceOutside = mode.kind === "occurrence" && selectedProgram !== null && !withinProgramPeriod(selectedProgram, form.startDate);
  const shownProgram = occurrenceOutside ? null : selectedProgram;
  const editWindow: ProgramWindow | null =
    boundedEdit !== null ? boundedEdit.period : selectedProgram === null ? null : periodOf(selectedProgram);
  const boundWindow = occurrenceOutside ? null : mode.kind === "edit" ? editWindow : mode.kind === "create" ? creationWindow : programWindow;
  // Routine modifiée (au-delà du seul programme) : recette du 21/11/2026, sans changement rien n'est enregistré.
  const routineChanged = () => {
    const before = loadedForm.current;
    return before === null || JSON.stringify(toRoutineDraft(before, before.name)) !== JSON.stringify(toRoutineDraft(form, form.name)) || (cycleRoutine && (before.deloadMode !== form.deloadMode || JSON.stringify(before.cycleWindow) !== JSON.stringify(form.cycleWindow)));
  };
  const routineIdOf = (current: Mode) =>
    current.kind === "edit" ? current.routineId : current.kind === "occurrence" && current.editing.adding !== true ? current.editing.routineId : null;

  /** D-536, point 2 : confirmation du nombre de créneaux concernés, seulement si la routine elle-même change. */
  const askModify = (routineId: string) => {
    if (!routineChanged()) {
      commit();
      return;
    }
    planning.pendingSlotCount(routineId, draft).then(
      (count) => (count > 0 ? setModifyCount(count) : commit()),
      () => commit(),
    );
  };

  const save = () => {
    if (!canSave || savingRef.current) return;
    removeOutsideRef.current = false;
    // D-536, point 2 : modification de la routine depuis le Journal — confirmation du nombre de créneaux concernés.
    if (mode.kind === "edit" && modifyCount === null) {
      if (!routineChanged() && !programChanged && !levelsCleared && routineLevelsDraft(mode.routineId)?.pending == null) {
        // Rien n'a changé : pas de confirmation, rien n'est enregistré (la routine ne remonte pas dans le Journal).
        router.back();
        return;
      }
      const routineId = mode.routineId;
      const confirmEdit = () => {
        // D-566 / lot 2 (D-635) : routine d'un programme (actuel ou choisi) — créneaux à venir hors de sa période, brouillon
        // compris ; aucun dans la période : B21.
        if (selectedProgram !== null) {
          planning.draftPeriodCounts(routineId, selectedProgram.startDate, selectedProgram.endDate, draft).then(
            (counts) =>
              counts.inside === 0 && counts.outside > 0
                ? setNoneInPeriod(true)
                : counts.outside > 0
                  ? setOutsideCount({ count: counts.outside, before: counts.before })
                  : askModify(routineId),
            () => askModify(routineId),
          );
          return;
        }
        askModify(routineId);
      };
      // [D-563 nom (23/11/2026) : la routine réécrite vérifiait son nom avant toute confirmation (`routineNameProposal`) —
      // retiré par D-695 (13/12/2026) : homonymes autorisés.]
      confirmEdit();
      return;
    }
    // [Recette du 23/11/2026 (g2) : programme choisi depuis une occurrence de l'Agenda, question D-566 au rattachement — retiré
    // le 23/11/2026 (x18) : le programme n'est plus modifiable depuis l'Agenda.]
    commit();
  };

  /**
   * D-566 : réponse à la question des créneaux hors période, puis enregistrement. Lot 6, 23/11/2026 (y2 — Hermann : « Dans ce
   * cas, il ne faut pas afficher la deuxième fenêtre ») : la question tient lieu de confirmation. [Confirmation D-536
   * « N créneaux à venir seront modifiés » à la suite — remplacée.]
   */
  const answerOutside = () => {
    setOutsideCount(null);
    removeOutsideRef.current = true;
    commit();
  };

  /** B21 : « Modifier les dates » — le brouillon est ramené dans la période ; l'écran reste ouvert. */
  const editDatesInPeriod = () => {
    setNoneInPeriod(false);
    if (editWindow !== null) setForm((current) => (current === null ? current : keptStart(reframedInWindow(current, editWindow, todayLocal()), startedOn === null ? null : current.startDate)));
  };

  /**
   * Après l'enregistrement : programme choisi (h, g2), puis D-566 « Supprimer » (« Ajuster les dates »). [Snackbar du nombre de
   * créneaux supprimés (d3) — remplacée le 11/12/2026, recette du lot 2.]
   */
  const afterSave = async <T extends { readonly status: string }>(result: T): Promise<T> => {
    const routineId = routineIdOf(mode);
    if (result.status !== "SAVED" || routineId === null) return result;
    if (programChanged && programs !== null) {
      // Hermann, 02/01/2027 (classe B) : « Aucun » sort la routine du programme pour la garder — séances replanifiées non faites
      // supprimées ; routine commencée : scission, suite hors programme à partir de la date réglée (`leaveProgram`). [Détachement seul
      // (`detachRoutine`) — remplacé.]
      if (chosenProgramId === null || chosenProgramId === undefined) await programs.leaveProgram(routineId, form?.startDate ?? todayLocal());
      else await programs.attachRoutine(routineId, chosenProgramId);
    }
    const periodProgram = selectedProgram;
    if (removeOutsideRef.current && periodProgram !== null) {
      // [Snackbar du nombre de créneaux supprimés (d3) — remplacée le 11/12/2026, recette du lot 2 : le nombre figure déjà dans la
      // fenêtre « Ajuster les dates ».]
      await planning.removeOutsidePeriod(routineId, periodProgram.startDate, periodProgram.endDate);
    }
    boundedEdit?.onSaved();
    return result;
  };

  /**
   * Lot 2b des programmes (B14, B15, B22, B23 ; arbitrages de Hermann du 12/12/2026) : avant d'écrire une routine créée ou
   * modifiée, collisions effectives (même séance, même jour, O3) — fenêtre « Garder les deux » / « Modifier » — et recouvrement
   * informatif (même séance, jamais le même jour) — snackbar de 2 s après l'enregistrement. Une occurrence seule, ou une
   * modification du seul programme, n'est pas contrôlée [interprétation : le contrôle porte sur la routine].
   */
  const commit = () => {
    if (savingRef.current) return;
    setModifyCount(null);
    const checked = mode.kind === "create" || (mode.kind === "edit" && routineChanged());
    if (!checked) {
      write([], null);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    const checkedDraft = mode.kind === "create" && creationProgramId !== null ? { ...draft, programId: creationProgramId } : draft;
    planning.draftCollisions(mode.kind === "edit" && !programNew ? mode.routineId : null, checkedDraft).then(
      (view) => {
        savingRef.current = false;
        setSaving(false);
        if (view.collisions.length > 0) setCollisionView(view);
        else write([], overlapNotice(view));
      },
      () => {
        savingRef.current = false;
        setSaving(false);
        write([], null);
      },
    );
  };

  const keepBoth = () => {
    const view = collisionView;
    setCollisionView(null);
    if (view !== null) write(view.collisions.flatMap((entry) => entry.pairs), overlapNotice(view));
  };

  /**
   * D-716, complément du 26/12/2026 : coche de la planification ouverte depuis un programme — la routine telle qu'elle sera (mêmes
   * règles que l'enregistrement), ses paliers validés et les paires gardées sont rendus au brouillon du programme ; rien n'est écrit.
   */
  const validateInProgram = (editing: NonNullable<typeof programEdit>, kept: readonly CollisionPair[], overlap: string | null) => {
    if (mode.kind !== "edit" && mode.kind !== "create") return;
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    const routineId = mode.kind === "edit" ? mode.routineId : (editing.change?.routineId ?? Crypto.randomUUID());
    const levelsKey = mode.kind === "create" ? NEW_ROUTINE_LEVELS_ID : routineId;
    const levels = levelsCleared ? NO_LEVELS : (routineLevelsDraft(levelsKey)?.pending ?? editing.change?.levels ?? null);
    const routineDraft = programNew ? { ...draft, programId: editing.programId } : draft;
    const preview = programNew ? planning.previewCreation(routineDraft, routineId) : planning.previewUpdate(routineId, draft);
    preview.then(
      (result) => {
        savingRef.current = false;
        setSaving(false);
        if (result.status !== "SAVED") {
          setSaveFailed(inPast(result) ? "IN_PAST" : "ERROR");
          return;
        }
        const resolve = (id: string) => (id === DRAFT_ROUTINE_ID ? routineId : id);
        editing.onValidate({
          routineId,
          isNew: programNew,
          draft: routineDraft,
          routine: result.routine,
          levels:
            levels === null
              ? null
              : {
                  ...levels,
                  levels: levels.levels.map((level) => ({ ...level, routineId })),
                  parameters: levels.parameters.map((parameter) => ({ ...parameter, routineId })),
                },
          keptCollisions: [
            ...(editing.change?.keptCollisions ?? []),
            ...kept.map((pair) => ({ ...pair, own: { ...pair.own, routineId: resolve(pair.own.routineId) }, other: { ...pair.other, routineId: resolve(pair.other.routineId) } })),
          ],
        });
        if (overlap !== null) postPlanningNotice(overlap, Date.now(), OVERLAP_NOTICE_MS);
        router.back();
      },
      (error: unknown) => {
        console.error("La planification n'a pas pu être validée.", error);
        savingRef.current = false;
        setSaving(false);
        setSaveFailed("ERROR");
      },
    );
  };

  const write = (kept: readonly CollisionPair[], overlap: string | null) => {
    if (savingRef.current) return;
    if (programEdit !== null && (mode.kind === "edit" || mode.kind === "create")) {
      setModifyCount(null);
      validateInProgram(programEdit, kept, overlap);
      return;
    }
    setModifyCount(null);
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    const writing: Promise<{ readonly status: string }> =
      mode.kind === "occurrence"
        ? (mode.editing.adding === true ? planning.addOccurrence(mode.editing.routineId, {
              date: form.startDate,
              time: form.time,
              sessions: occurrenceSessions(shown, mode.editing),
              reminderMinutes: form.reminderMinutes,
            }) : planning.updateOccurrence(mode.editing.routineId, mode.editing.key, {
              date: form.startDate,
              time: form.time,
              sessions: occurrenceSessions(shown, mode.editing),
              reminderMinutes: form.reminderMinutes,
            }))
        : mode.kind === "edit"
          ? // Seul le programme change (h) : la routine n'est pas réécrite.
            routineChanged()
            ? planning.updateRoutine(mode.routineId, draft)
            : Promise.resolve({ status: "SAVED" })
          : planning.createRoutine(
              creationProgramId !== null
                ? { ...draft, programId: creationProgramId, ...(params.replaces !== undefined ? { replacesSlot: params.replaces } : {}) }
                : draft,
            );
    const saved = mode.kind === "create" ? writing : writing.then(afterSave);
    // Lot 2b (B16) : paires gardées mémorisées après l'écriture ; B14 : snackbar lue par l'écran qui reprend le focus.
    const request = saved.then(async (result) => {
      if (result.status !== "SAVED") return result;
      const created = (result as { readonly routine?: { readonly id: string } }).routine?.id;
      // Constat h : paliers validés avant la création de la routine, enregistrés maintenant. D-716 : aussi ceux d'une routine
      // enregistrée, validés dans l'écran Paliers ouvert depuis cette fenêtre.
      const levelsTarget = mode.kind === "create" ? created : mode.kind === "edit" ? mode.routineId : undefined;
      // D-715 : répétition passée à « Aucune » après confirmation — paliers supprimés.
      const pendingMatrix = levelsCleared
        ? NO_LEVELS
        : mode.kind === "create" ? (routineLevelsDraft(NEW_ROUTINE_LEVELS_ID)?.pending ?? null) : mode.kind === "edit" ? (routineLevelsDraft(mode.routineId)?.pending ?? null) : null;
      const levelService = programs?.routineLevels ?? null;
      // D-719 (registre ch. 07, Hermann, 26/12/2026 : « des paliers ne sont créés que si on souhaite des paliers, sinon il n'y en a pas et la
      // routine est simplement répétée à chaque cycle ») : aucun palier par défaut. [D-711 : paliers créés d'office, un par phase de charge —
      // remplacé.]
      if (pendingMatrix !== null && levelsTarget !== undefined && levelService !== null && programs !== null) {
        await levelService.saveMatrix(
          levelsTarget,
          {
            ...pendingMatrix,
            levels: pendingMatrix.levels.map((level) => ({ ...level, routineId: levelsTarget })),
            parameters: pendingMatrix.parameters.map((parameter) => ({ ...parameter, routineId: levelsTarget })),
          },
          programs.currentStamp(),
        );
      }
      await planning.acceptCollisions(kept, created);
      if (overlap !== null) postPlanningNotice(overlap, Date.now(), OVERLAP_NOTICE_MS);
      return result;
    });
    request.then(
      (result) => {
        savingRef.current = false;
        setSaving(false);
        if (result.status === "SAVED") router.back();
        // [D-563 nom : « NAME_TAKEN » — écran ouvert, premier nom libre — retiré par D-695 (13/12/2026).]
        else setSaveFailed(inPast(result) ? "IN_PAST" : "ERROR");
      },
      (error: unknown) => {
        console.error("La planification n'a pas pu être enregistrée.", error);
        savingRef.current = false;
        setSaving(false);
        setSaveFailed("ERROR");
      },
    );
  };

  // « Changer » : « Catalogue des séances » en feuille posée sur ce formulaire (recette du 17/11/2026, f/g). La sélection
  // validée remplace la liste (D-499) ; ✕ conserve la liste antérieure.
  const openSelection = () => {
    requestPlanningSheet({
      kind: "selection",
      initial: form.entries.map((entry) => entry.sessionId),
      // Recette du 14/12/2026 (Hermann, constat f : le catalogue des séances « apparaît parfois en s'assemblant en direct pendant
      // l'ouverture ») : séances déjà lues par ce formulaire, transmises à la feuille — rien n'est lu pendant son ouverture.
      ...(catalogue.status === "ready" ? { sessions: activeSessions } : {}),
      onValidate: (selected) => {
        if (editing !== null) {
          // Occurrence seule : les séances de la routine restent (désactivables) ; ajout ou retrait des séances ajoutées.
          const next = withOccurrenceSelection(form, editing, selected, () => Crypto.randomUUID());
          setMode({ kind: "occurrence", editing: { ...next.editing, ...(editing.adding === true ? { adding: true } : {}) } });
          setForm(next.form);
          return;
        }
        setForm((current) => (current === null ? current : withSelection(current, selected, () => Crypto.randomUUID())));
      },
    });
    router.push("/planning-selection");
  };

  /**
   * Recette du 14/12/2026 (Hermann, KO « Format ») : la ligne Programme ouvre un tiroir (comme les autres lignes) — « Aucun » puis une
   * ligne par programme non terminé (D-545), le programme affiché coché. Le choix est appliqué à l'enregistrement, avec la question
   * D-566 si des créneaux à venir d'une routine existante tombent hors de la période du programme choisi (inchangé).
   * [D-545 (23/11/2026) : modale « Rattacher un programme » (route `/planning-program`, cartes du catalogue) — remplacée ici ; la
   * route reste en place.]
   */
  const chooseProgram = (id: string | null) => {
    setChosenProgramId(id);
    setOpenRow(null);
    // D-698 : les échéances d'un autre programme ne s'appliquent pas ; les dates restent (création : défaut du nouveau programme).
    // Hermann, 02/01/2027 (classe B, point 3) : « Échéances liées au programme (Début à une échéance, Fin du programme) : converties en
    // dates fixes à la bascule sur « Aucun », lignes déverrouillées et modifiables avant enregistrement » — les dates réelles actuelles
    // restent ; routine commencée : la suite hors programme commence au plus tôt aujourd'hui (début déverrouillé, `startLocked`).
    if (id !== (selectedProgram?.id ?? null)) {
      const leavingStarted = id === null && mode.kind === "edit" && startedOn != null && routineProgramId != null;
      update(leavingStarted && form !== null && form.startDate < todayLocal() ? { startMilestone: null, endMilestone: null, startDate: todayLocal() } : { startMilestone: null, endMilestone: null });
    }
  };

  /**
   * RM-052 / RM-053 : autorisation demandée au premier choix d'un délai ; refus → « Sans ». Recette du 19/11/2026 (k14,
   * e3) : choisir de nouveau un délai alors que les notifications sont refusées ouvre un message natif proposant de les
   * autoriser. iOS ne repose jamais sa demande d'autorisation après un refus : « Autoriser » ouvre directement la page des
   * notifications de Routine dans Réglages, et le délai s'applique au retour si elles y ont été autorisées.
   */
  const withReminderPermission = (apply: () => void) => {
    if (form.reminderMinutes !== null) {
      apply();
      return;
    }
    planning.reminderPermissionStatus().then(
      (status) => {
        if (status === "granted") apply();
        else if (status === "undetermined") planning.ensureReminderPermission().then((granted) => (granted ? apply() : undefined), () => undefined);
        else
          Alert.alert(tReminder.deniedTitle, tReminder.deniedMessage, [
            { text: tReminder.deniedCancel, style: "cancel" },
            {
              text: tReminder.deniedSettings,
              onPress: () => {
                pendingReminder.current = apply;
                Linking.openSettings().catch(() => {
                  pendingReminder.current = null;
                });
              },
            },
          ]);
      },
      () => undefined,
    );
  };

  const chooseReminder = (minutes: number | null) => {
    reminderTouched.current = true;
    if (minutes === null) {
      update({ reminderMinutes: null });
      return;
    }
    withReminderPermission(() => update({ reminderMinutes: minutes }));
  };

  // [« Autre… » (D-697, D-524) : délai personnalisé par la roulette heures / minutes sous la roulette des délais
  // (`chooseCustomReminder`) — retiré par la recette du 14/12/2026 (KO « Rappel ») : « Retirer Autre (et la modale associée) ».]

  const toggleRow = (row: OpenRow) => setOpenRow((current) => (current === row ? null : row));
  const changeStartDate = (startDate: LocalDate) => setForm((current) => (current === null ? current : withStartDate(current, startDate)));
  const boundsOf = (unit: FormDraft["unit"]) => (unit === "WEEK" ? [WEEK_MULTIPLIER_MIN, WEEK_MULTIPLIER_MAX] : [DAY_MULTIPLIER_MIN, DAY_MULTIPLIER_MAX]);
  const multiplierBounds = boundsOf(form.unit);
  const everyValues = Array.from({ length: multiplierBounds[1]! - multiplierBounds[0]! + 1 }, (_, index) => multiplierBounds[0]! + index);
  const reminder = form.reminderMinutes;
  // KO « Fin » (14/12/2026) : « pendant » borné par le programme. PLANIF-PENDANT-JUSQUAU : dans l'unité de la répétition ; une date
  // « jusqu'au » en cours de dernière semaine compte cette semaine (RM-047a) — son nombre reste proposé.
  const endCounts = endCountsFor(form.endUnit, form.endCount);
  const endCountValues =
    boundWindow === null ? endCounts : endCounts.filter((count) => count <= Math.max(form.endCount, maxEndCount(form.endUnit, form.startDate, boundWindow.end)));
  /**
   * PLANIF-PENDANT-JUSQUAU : roulette « Pendant » tournée — la date « jusqu'au » suit (RM-047a). Au-delà de la fin du programme
   * (semaine entamée par la fin du programme), la borne devient « jusqu'à la fin du programme », qui ne peut être dépassée.
   */
  // Hermann, 19/12/2026 (autres constats, b) : rythme des phases du programme de la routine (brouillon du programme s'il est ouvert).
  const rhythmDays: number | null =
    shownProgram === null
      ? null
      : (draftStructure?.versions?.at(-1)?.setting.periodDays ?? (programStructure?.programId === shownProgram.id ? programStructure.periodDays : undefined) ?? null);
  /**
   * Hermann, 19/12/2026 (autres constats, b) : « Pendant » en mois dans un programme — fin ramenée au multiple du rythme des phases
   * le plus proche, enregistrée « jusqu'au » cette date ; la roulette garde les mois choisis, la ligne « Pendant » affiche la durée
   * réelle (`duringShown`). Hors programme : décompte des mois seul.
   */
  const onRhythm = (next: FormDraft): FormDraft =>
    rhythmDays === null || rhythmDays < 1 || next.endUnit !== "MONTH" ? next : { ...next, endKind: "UNTIL", endDate: endOnRhythm(next.startDate, next.endDate, rhythmDays) };
  const duringShown = (shownForm: FormDraft): string =>
    rhythmDays !== null && shownForm.endUnit === "MONTH" && shownForm.endKind === "UNTIL" ? duringValueLabel(withEndDate({ ...shownForm, endUnit: "DAY" }, shownForm.endDate)) : duringValueLabel(shownForm);
  const changeEndCount = (count: number) =>
    setForm((current) => {
      if (current === null) return current;
      // Recette du 15/12/2026 (Hermann : « Si une échéance est sélectionnée pour la fin, le Pendant […] doit rester actif. Si on change
      // pendant, Fin est recalculé avec la date exacte ») : la fin passe « À une date ».
      const next = onRhythm(withEndCount({ ...current, endMilestone: null }, count));
      return boundWindow !== null && next.endDate > boundWindow.end ? withEndDate(next, boundWindow.end) : next;
    });
  /** Recette du 14/12/2026, 15 h 45 (Hermann … : unité du « pendant » tournée ; bornée par le programme comme le nombre. */
  const changeEndUnit = (unit: EndUnit) =>
    setForm((current) => {
      if (current === null) return current;
      const next = onRhythm(withEndUnit({ ...current, endMilestone: null }, unit));
      return boundWindow !== null && next.endDate > boundWindow.end ? withEndDate(next, boundWindow.end) : next;
    });
  const showEndAndDays = editing === null && form.repetitionOn;
  const synthesisInput = { ...draft, deloadMode: cycleRoutine ? (shown.deloadMode ?? DEFAULT_DELOAD_MODE) : null };
  const fullSynthesis = formatPlanningSynthesis(synthesisInput, slotDurationLabel(shown.entries, shown.grid, projections));
  const synthesis = overflowing === fullSynthesis ? formatPlanningSynthesis(synthesisInput, slotDurationLabel(shown.entries, shown.grid, projections), true) : fullSynthesis;
  // Constats b et k (14/12/2026) : fondus à la durée de la règle des mouvements ; « Réduire les animations » : immédiat.
  const fadeMs = reduceMotion ? 0 : MOTION_FADE_MS;
  // KO « Format » : programmes du tiroir — « Aucun », puis les programmes non terminés (D-545) ; le programme affiché reste proposé.
  const today = todayLocal();
  const drawerPrograms = programList.filter((item) => programStatus(item, today) === "ACTIVE" || item.id === selectedProgram?.id);

  /*
   * D-698 (Hermann, 14/12/2026 ; Figma « Début à une échéance » 14821:26824, « Fin à une échéance » 14820:26788) : routine
   * rattachée — Début et Fin « À une date | À une échéance » (segmenté natif de la carte de structure). Échéance : ligne
   * « Échéance » (roulette des échéances, noms seuls), puis « Heure » pour le début ; Pendant et Jusqu'au calculés, grisés, non
   * modifiables pour la fin. Hors programme et occurrence seule : rien ne change.
   */
  const milestonesShown = editing === null && shownProgram !== null && milestoneContext !== null;
  // D-711 : routine d'un programme en cycles — Début, Pendant et Jusqu'au verrouillés, à la création comme après.
  const cycleMode = milestonesShown && cycleProgram;
  /*
   * D-719, position dans le cycle (registre ch. 07, commit cca97c05d ; Hermann, 26/12/2026) : « Programme en cycles, planification d'une
   * routine : Début et Jusqu'au sont modifiables, en bleu, bornés par le cycle entier (charge et semaine allégée comprises). Par défaut :
   * début et fin du cycle. L'heure reste modifiable. » Commit 9fa706da3 : « Bornes de Début et Jusqu'au : la phase de charge du cycle,
   * pas la semaine allégée. Jusqu'au égal à la fin de la charge suit la fin de chaque charge, même allongée. » [Bornes : le cycle entier,
   * charge et semaine allégée comprises — remplacé.] « Cycle affiché pour ce réglage : le cycle en cours, ou le premier si le programme
   * n'a pas commencé » [programme terminé : le dernier — interprétation]. La date enregistrée de la routine reste son premier jour
   * (aucune séance avant) ; Début et Jusqu'au règlent sa position, valable pour tous les cycles. [D-711 / D-719 : Début « Début du
   * cycle » et Jusqu'au « Fin du cycle », grisés — remplacé.]
   */
  const shownCycle = (() => {
    if (!cycleMode || milestoneContext === null) return null;
    const cycles = cycleSpans(milestoneContext.phases, milestoneContext.calendar);
    return cycles.find((cycle) => cycle.start <= today && today <= cycle.end) ?? (cycles[0] !== undefined && today < cycles[0].start ? cycles[0] : (cycles.at(-1) ?? null));
  })();
  const cycleWindow = form.cycleWindow ?? DEFAULT_CYCLE_WINDOW;
  const cycleDateOf = (offset: number) => {
    const date = addDays(shownCycle!.start, offset);
    return date > shownCycle!.loadEnd ? shownCycle!.loadEnd : date;
  };
  const cycleStartDate = shownCycle === null ? null : cycleDateOf(cycleWindow.start);
  const cycleEndDate = shownCycle === null ? null : cycleWindow.end === "CYCLE_END" ? shownCycle.loadEnd : cycleDateOf(cycleWindow.end);
  const chooseCycleStart = (date: LocalDate) => {
    if (shownCycle === null) return;
    const start = dayNumber(date) - dayNumber(shownCycle.start);
    const end = cycleWindow.end !== "CYCLE_END" && cycleWindow.end < start ? start : cycleWindow.end;
    update({ cycleWindow: { start, end } });
  };
  const chooseCycleEnd = (date: LocalDate) => {
    if (shownCycle === null) return;
    update({ cycleWindow: { start: cycleWindow.start, end: date >= shownCycle.loadEnd ? "CYCLE_END" : dayNumber(date) - dayNumber(shownCycle.start) } });
  };
  const cycleEdit = shownCycle !== null;
  // D-706 : début verrouillé (modification d'une routine commencée). D-719 : en cycle, Début est une position, toujours modifiable.
  // Hermann, 02/01/2027 : routine commencée qui sort du programme (« Aucun ») — début de la suite hors programme modifiable.
  const leavingProgram = mode.kind === "edit" && chosenProgramId === null && routineProgramId != null;
  const startLocked = !cycleMode && mode.kind === "edit" && startedOn != null && !leavingProgram;
  const startFollows = milestonesShown && !cycleMode && !startLocked && form.startMilestone !== null;
  const endFollows = milestonesShown && form.repetitionOn && form.endMilestone !== null;
  const milestoneLabel = (milestone: ProgramMilestone) => milestoneText(milestone, milestoneContext?.phases ?? []);
  const startChoices: readonly MilestoneChoice[] =
    milestoneContext === null ? [] : milestoneChoices(milestoneContext.calendar, "START", today, form.startMilestone === null ? {} : { keep: form.startMilestone });
  /*
   * Recette du 15/12/2026 (Hermann : « il faut que la modale Fin n'affiche que les phases postérieures à celle choisie dans début si
   * une a été choisie » ; « Il faut mettre une valeur par défaut, par exemple "À redéfinir" si la valeur actuelle n'est plus
   * compatible ») : fin compatible — jamais avant le début, et, avec un début « Début de <phase> », la fin de cette phase ou d'une
   * phase suivante, ou la fin du programme. Une fin à une échéance devenue incompatible s'affiche aussitôt « À redéfinir » ;
   * l'enregistrement attend un nouveau choix.
   */
  const phaseIndexOf = (milestone: ProgramMilestone | null): number | null => {
    if (milestone === null || milestoneContext === null) return null;
    const shown = withFallback(milestone, milestoneContext.calendar.phases);
    return shown.kind === "PHASE_START" || shown.kind === "PHASE_END" ? milestoneContext.calendar.phases.findIndex((phase) => phase.id === shown.phaseId) : null;
  };
  const startPhaseIndex = startFollows ? phaseIndexOf(form.startMilestone) : null;
  const endAllowed = (milestone: ProgramMilestone) => {
    if (milestoneContext === null) return true;
    if (milestoneDate(milestone, milestoneContext.calendar) < form.startDate) return false;
    const index = phaseIndexOf(milestone);
    return startPhaseIndex === null || index === null || index >= startPhaseIndex;
  };
  const endToRedefine = endFollows && !endAllowed(form.endMilestone!);
  const endChoices: readonly MilestoneChoice[] =
    milestoneContext === null
      ? []
      : milestoneChoices(milestoneContext.calendar, "END", today, {
          notBefore: form.startDate,
          ...(form.endMilestone === null || endToRedefine ? {} : { keep: form.endMilestone }),
        }).filter((choice) => endAllowed(choice.milestone));
  const canSave = canSaveForm && !endToRedefine;
  /** Date de fin d'une échéance : jamais avant le début, jamais après la fin du programme (D-698). */
  const endDateOf = (milestone: ProgramMilestone, startDate: LocalDate, calendar: MilestoneCalendar) => {
    const date = milestoneDate(milestone, calendar);
    return date < startDate ? startDate : date > calendar.end ? calendar.end : date;
  };
  /** Début à une échéance (`null` : « À une date », date gardée) ; jamais avant aujourd'hui ; une fin à une échéance suit. */
  const chooseStartMilestone = (milestone: ProgramMilestone | null) =>
    setForm((current) => {
      if (current === null || milestoneContext === null) return current;
      if (milestone === null) return { ...current, startMilestone: null };
      const date = milestoneDate(milestone, milestoneContext.calendar);
      const moved = withStartDate(current, date < today ? today : date);
      const next = current.endMilestone === null ? moved : withEndDate(moved, endDateOf(current.endMilestone, moved.startDate, milestoneContext.calendar));
      return { ...next, startMilestone: milestone };
    });
  /** Fin à une échéance (`null` : « À une date », Pendant et Jusqu'au gardés) ; la borne enregistrée devient « jusqu'au ». */
  const chooseEndMilestone = (milestone: ProgramMilestone | null) =>
    setForm((current) => {
      if (current === null || milestoneContext === null) return current;
      if (milestone === null) return { ...current, endMilestone: null };
      return { ...withEndDate(current, endDateOf(milestone, current.startDate, milestoneContext.calendar)), endMilestone: milestone };
    });
  /** `redefine` : première position « À redéfinir » (valeur incompatible), sélectionnée ; tourner la roulette choisit une échéance. */
  const milestoneColumn = (
    choices: readonly MilestoneChoice[],
    current: ProgramMilestone | null,
    onPick: (milestone: ProgramMilestone) => void,
    testID: string,
    redefine = false,
  ): WheelColumn => ({
    values: [...(redefine ? [-1] : []), ...choices.map((_, index) => index)],
    // Écart du 17/12/2026 : début de la première phase = « Début du programme » (une seule ligne).
    selected: redefine ? -1 : Math.max(0, choices.findIndex((choice) => current !== null && sameMilestone(choice.milestone, canonicalMilestone(current, milestoneContext?.calendar.phases ?? [])))),
    onChange: (index) => {
      const choice = choices[index];
      if (choice !== undefined) onPick(choice.milestone);
    },
    format: (index) => (index === -1 ? t.toRedefine : choices[index] === undefined ? "" : milestoneLabel(choices[index]!.milestone)),
    width: MILESTONE_WHEEL_WIDTH,
    accessibilityLabel: t.milestoneWheel,
    testID,
  });
  /** Segmenté du tiroir de la ligne Début : le tiroir reste ouvert, le calendrier ou la roulette prend la suite. */
  const changeStartBound = (value: "DATE" | "MILESTONE") =>
    chooseStartMilestone(value === "DATE" ? null : (form.startMilestone ?? startChoices[0]?.milestone ?? null));
  /** Première valeur de la ligne Début : la date, ou le nom de l'échéance (D-698). */
  // D-711 : routine d'un programme en cycles — « Début de Charge 1 » grisé (ou la date, routine créée en cours de programme).
  // D-711 demande « Début de Charge 1 » même pour la première phase (la règle du 17/12/2026, « Début du programme », reste ailleurs).
  const cycleStartPhase = cycleMode && form.startMilestone?.kind === "PHASE_START" ? milestoneContext?.phases.find((phase) => phase.id === (form.startMilestone as { readonly phaseId: string }).phaseId) : undefined;
  // D-719 (registre ch. 07, Hermann, 26/12/2026) : programme en cycles — Début « Début du cycle », grisé (affichage seulement : la date
  // enregistrée reste le début de la Charge 1). [D-711 : « Début de Charge 1 » — remplacé.]
  const startValue = cycleMode
    ? cycleStartDate === null
      ? t.cycleStart
      : formatShortDate(cycleStartDate)
    : cycleStartPhase !== undefined && (cycleStartPhase.name ?? "").trim() !== ""
      ? fillTemplate(t.milestonePhaseStart, { name: cycleStartPhase.name! })
      : startFollows || (cycleMode && form.startMilestone !== null)
        ? milestoneLabel(form.startMilestone!)
        : formatShortDate(form.startDate);
  /**
   * D-719 (registre ch. 07, Hermann, 26/12/2026) : Pendant « 1 cycle · <durée du cycle> » — première charge et sa semaine allégée, du début
   * de l'une à la fin de l'autre (en semaines, en jours si le compte n'est pas rond). Affichage seulement.
   */
  const cycleDuring = (() => {
    if (!cycleMode || milestoneContext === null) return "";
    const at = milestoneContext.phases.findIndex(isLoadPhase);
    const load = at < 0 ? undefined : milestoneContext.phases[at];
    const deload = at < 0 ? undefined : milestoneContext.phases[at + 1];
    const span = (id: string | undefined) => (id === undefined ? undefined : milestoneContext.calendar.phases.find((candidate) => candidate.id === id));
    const first = span(load?.id)?.bandStart ?? null;
    const last = (deload !== undefined && !isLoadPhase(deload) ? span(deload.id)?.bandEnd : span(load?.id)?.bandEnd) ?? null;
    if (first === null || last === null) return t.cycleDuringBare;
    const days = dayNumber(last) - dayNumber(first) + 1;
    const weeks = days % 7 === 0 ? days / 7 : null;
    const units = weeks !== null ? strings.planning.weekUnit : strings.planning.dayUnit;
    const count = weeks ?? days;
    return fillTemplate(t.cycleDuring, { duration: `${count} ${count === 1 ? units.singular : units.plural}` });
  })();
  /** Segmenté du tiroir de la ligne Fin : le tiroir reste ouvert, le calendrier ou la roulette prend la suite. */
  const changeEndBound = (value: "DATE" | "MILESTONE") => chooseEndMilestone(value === "DATE" ? null : (form.endMilestone ?? PROGRAM_END));
  /** Valeur de la ligne Fin (routine rattachée) : la date, ou le nom de l'échéance (D-698). */
  const endValue = endToRedefine ? t.toRedefine : endFollows ? milestoneLabel(form.endMilestone!) : formatShortDate(form.endDate);

  /** D-697 : changement d'unité (roulette) ; le nombre est ramené dans les bornes de la nouvelle unité (1..12 semaines, 1..31 jours). */
  const changeUnit = (unit: FormDraft["unit"]) =>
    setForm((current) => {
      if (current === null || current.unit === unit) return current;
      const next = withUnit(current, unit);
      const [min, max] = boundsOf(unit);
      return { ...next, every: Math.max(min!, Math.min(max!, next.every)) };
    });
  /** D-697 : valeur bleue d'une ligne, sur fond bleu clair quand sa ligne est dépliée (comme `row` de `ProgramSheetScreen`). */
  /**
   * `crossFade` — recette du 14/12/2026 (Hermann, constat k : « idem pour les textes qui sont mis à jour ») : le nouveau texte apparaît
   * en fondu pendant que l'ancien disparaît en fondu, à sa place (élément re-créé à chaque texte, `entering` / `exiting`).
   */
  const rowValue = (text: string, open: boolean, crossFade = false) => (
    <View style={[styles.rowValue, open ? styles.rowValueSelected : null]}>
      {crossFade ? (
        <Reanimated.Text
          key={text}
          entering={FadeIn.duration(fadeMs)}
          exiting={FadeOut.duration(fadeMs)}
          style={[styles.rowValueText, consultation ? styles.rowValueLocked : null]}
          numberOfLines={1}
          testID="planning-row-value-crossfade"
        >
          {text}
        </Reanimated.Text>
      ) : (
        <Text style={[styles.rowValueText, consultation ? styles.rowValueLocked : null]} numberOfLines={1}>
          {text}
        </Text>
      )}
    </View>
  );
  /** D-697 : ligne de 44 — libellé à gauche, valeur à droite ; la toucher la déplie sur place, ou la replie. */
  const row = (key: OpenRow, label: string, text: string, testID: string, crossFade = false) => (
    <Pressable
      disabled={consultation}
      onPress={() => toggleRow(key)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${text}`}
      accessibilityState={{ expanded: openRow === key }}
      style={styles.row}
      testID={testID}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      {rowValue(text, openRow === key, crossFade)}
    </Pressable>
  );
  const separator = <View style={styles.separator} />;
  // D-711 : ligne grisée, non modifiable (Pendant, Jusqu'au d'une routine d'un programme en cycles).
  const lockedRow = (label: string, text: string, testID: string) => (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${text}`} accessibilityState={{ disabled: true }} testID={testID}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValue}>
        <Text style={[styles.rowValueText, styles.rowValueLocked]} numberOfLines={1}>
          {text}
        </Text>
      </View>
    </View>
  );
  /*
   * D-711 : « Ligne « Semaines allégées » — dans le cadre Répétition, après « Jusqu'au ». Menu natif : Séries −30 %, −40 %, −50 % (par
   * défaut), −60 %, Pause. » iOS : `Menu` SwiftUI posé sur la valeur (même procédé que le choix du mode des paliers) ; Android : liste du
   * système.
   */
  const deloadValue: DeloadMode = form.deloadMode ?? DEFAULT_DELOAD_MODE;
  const chooseDeload = (value: DeloadMode) => update({ deloadMode: value });
  const deloadLabel = `${t.deloadRow}, ${t.deloadChoices[deloadValue]}`;
  const deloadRow = (
    <View style={styles.row} testID="planning-deload-row">
      <Text style={styles.rowLabel}>{t.deloadRow}</Text>
      {Platform.OS === "ios" ? (
        <View
          collapsable={false}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setDeloadSize((current) => (current !== null && current.width === width && current.height === height ? current : { width, height }));
          }}
        >
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {rowValue(t.deloadChoices[deloadValue], false, true)}
          </View>
          <Host key={String(deloadValue)} style={StyleSheet.absoluteFill} testID="planning-deload">
            <Menu
              label={
                <SwiftUIText modifiers={[...(deloadSize === null ? [] : [swiftUIFrame({ width: deloadSize.width, height: deloadSize.height })]), swiftUIContentShape(swiftUIShapes.rectangle())]}>
                  {" "}
                </SwiftUIText>
              }
              modifiers={[swiftUIAccessibilityLabel(deloadLabel)]}
            >
              {DELOAD_MODES.map((value) => (
                <SwiftUIButton key={String(value)} onPress={() => chooseDeload(value)} testID={`planning-deload-${value}`}>
                  {value === deloadValue
                    ? [<SwiftUIText key="title">{t.deloadChoices[value]}</SwiftUIText>, <SwiftUIImage key="check" systemName="checkmark" />]
                    : [<SwiftUIText key="title">{t.deloadChoices[value]}</SwiftUIText>]}
                </SwiftUIButton>
              ))}
            </Menu>
          </Host>
        </View>
      ) : (
        <Pressable
          onPress={() =>
            Alert.alert(t.deloadRow, undefined, [
              ...DELOAD_MODES.map((value) => ({ text: t.deloadChoices[value], onPress: () => chooseDeload(value) })),
              { text: tReminder.cancel, style: "cancel" as const },
            ])
          }
          accessibilityRole="button"
          accessibilityLabel={deloadLabel}
          testID="planning-deload"
        >
          {rowValue(t.deloadChoices[deloadValue], false, true)}
        </Pressable>
      )}
    </View>
  );
  // D-719 (26/12/2026) : aucun palier par défaut — « Paliers : Aucun » avant la création. [D-711 : paliers annoncés avant la création, un
  // par phase de charge traversée (`cycleLevelsPreview`) — remplacé.]
  const calendar = (value: LocalDate, minimum: LocalDate, maximum: LocalDate | undefined, onPick: (date: LocalDate) => void, testID: string) => (
    <View style={styles.calendar}>
      <DateCalendar
        value={value}
        minimum={minimum}
        {...(maximum === undefined ? {} : { maximum })}
        width={calendarWidth}
        height={CALENDAR_HEIGHT}
        compact
        onChange={onPick}
        testID={testID}
      />
    </View>
  );
  // Heure (recette du 19/11/2026, k19 ; J1.8) : roulette native heures / minutes, ou 1-12 et AM / PM.
  // Hermann, 01/01/2027 (D-721) : roulette de l'heure d'une séance replanifiée — celle de la ligne Début.
  const timeColumnsFor = (time: LocalTime, onChange: (time: LocalTime) => void, testID: string): WheelColumn[] =>
    appUses24HourClock
      ? [
          {
            values: TIME_HOURS,
            selected: Math.floor(timeToDuration(time) / 60),
            onChange: (hours) => onChange(durationToTime(hours * 60 + (timeToDuration(time) % 60))),
            format: twoDigits,
            unit: tReminder.hours,
            accessibilityLabel: tReminder.hours,
            testID: `${testID}-hours`,
          },
          {
            values: TIME_MINUTES,
            selected: timeToDuration(time) % 60,
            onChange: (minutes) => onChange(durationToTime(Math.floor(timeToDuration(time) / 60) * 60 + minutes)),
            format: twoDigits,
            unit: tReminder.minutes,
            accessibilityLabel: tReminder.minutes,
            testID: `${testID}-minutes`,
          },
        ]
      : twelveHourColumns(timeToDuration(time), (minutes) => onChange(durationToTime(minutes)));
  const timeColumns: WheelColumn[] = appUses24HourClock
    ? [
        {
          values: TIME_HOURS,
          selected: Math.floor(timeToDuration(form.time) / 60),
          onChange: (hours) => update({ time: durationToTime(hours * 60 + (timeToDuration(form.time) % 60)) }),
          format: twoDigits,
          unit: tReminder.hours,
          accessibilityLabel: tReminder.hours,
          testID: "planning-time-hours",
        },
        {
          values: TIME_MINUTES,
          selected: timeToDuration(form.time) % 60,
          onChange: (minutes) => update({ time: durationToTime(Math.floor(timeToDuration(form.time) / 60) * 60 + minutes) }),
          format: twoDigits,
          unit: tReminder.minutes,
          accessibilityLabel: tReminder.minutes,
          testID: "planning-time-minutes",
        },
      ]
    : twelveHourColumns(timeToDuration(form.time), (minutes) => update({ time: durationToTime(minutes) }));
  /**
   * D-697 : « Répétition dépliée : une roulette à trois colonnes. À gauche : « Aucune », ou le préfixe « Tous les », accordé
   * automatiquement (« Toutes les » avec semaines). L'accord n'est jamais un choix proposé. Au centre : le nombre. À droite :
   * l'unité. « Aucune » masque le nombre, l'unité et les lignes Fin et Jours. » [Pastilles « aucune / toutes les », nombre (roulette
   * en popover) et unité (bascule) — remplacées.]
   * Recette du 14/12/2026 (Hermann, constat b : « lorsqu'on passe de Aucune à Toutes les, les transitions doivent se faire en
   * fondu ») : le nombre et l'unité restent à leur place et s'effacent ou apparaissent en fondu (`hidden`). [Colonnes retirées de la
   * roulette avec « Aucune » — remplacé.]
   */
  // Recette du 14/12/2026 (Hermann, 14 h) — constat b : « Mettre un contrôle segmenté Aucune - Programmée, retirer Aucune de la
  // roulette » ; constat a : « lorsqu'on passe de Aucune à Toutes les, la transition se fait après un temps de latence de presque
  // 1 seconde » (la roulette ne rend son choix qu'à l'arrêt ; le segmenté, au toucher). La roulette ne règle plus que le rythme.
  const repetitionColumns: WheelColumn[] = [
    {
      values: REPETITION_PREFIX,
      selected: 1,
      format: () => everyPrefix(form.unit),
      width: PREFIX_WHEEL_WIDTH,
      onChange: () => undefined,
      accessibilityLabel: t.repetition,
      testID: "planning-repetition-kind-wheel",
    },
    {
      values: everyValues,
      selected: form.every,
      width: NUMBER_WHEEL_WIDTH,
      onChange: (every: number) => update({ every }),
      accessibilityLabel: `${form.every} ${unitLabel(form.unit, form.every)}`,
      testID: "planning-every-wheel",
    },
    {
      values: REPETITION_UNITS,
      selected: form.unit === "WEEK" ? 1 : 0,
      format: (value: number) => unitLabel(value === 1 ? "WEEK" : "DAY", form.every),
      width: UNIT_WHEEL_WIDTH,
      onChange: (value: number) => changeUnit(value === 1 ? "WEEK" : "DAY"),
      accessibilityLabel: t.unitWheel,
      testID: "planning-unit-wheel",
    },
  ];
  /**
   * Roulette du Rappel — recette du 14/12/2026 (KO « Rappel ») : Sans, 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 24 h (et un ancien délai
   * personnalisé enregistré, à sa place). [D-697 : Sans, 5 min, 15 min, 30 min, 1 h, 2 h, Autre… — remplacé.]
   */
  const reminderColumns: WheelColumn[] = [
    {
      values: reminderWheelValues(reminder),
      selected: reminder ?? 0,
      format: (value) => (value === 0 ? tReminder.none : reminderValueLabel(value)),
      width: REMINDER_WHEEL_WIDTH,
      onChange: (value) => chooseReminder(value === 0 ? null : value),
      accessibilityLabel: tReminder.wheel,
      testID: "planning-reminder-wheel",
    },
  ];
  // [Rappel « Autre » (D-524) : roulette heures / minutes (`customReminderColumns`) — retirée par la recette du 14/12/2026.]
  /**
   * Roulette du « pendant » — PLANIF-PENDANT-JUSQUAU (14/12/2026, D-520) : « roulette native du nombre, de 1 à 520, sans unité » ;
   * l'unité est celle de la répétition (valeur de la ligne). [Recette du 14/12/2026, KO « Fin » : nombre et unité (jours | semaines)
   * — remplacé.]
   * Recette du 14/12/2026, 15 h 45 : nombre (31 jours, 52 semaines, 18 mois au plus) et unité. [Nombre seul, de 1 à 520, dans l'unité
   * de la répétition — remplacé.]
   */
  const endCountColumns: WheelColumn[] = [
    {
      values: endCountValues,
      selected: form.endCount,
      width: NUMBER_WHEEL_WIDTH,
      onChange: changeEndCount,
      accessibilityLabel: fillTemplate(t.endCountAccessibility, { count: String(form.endCount), unit: unitLabel(form.endUnit, form.endCount) }),
      testID: "planning-end-count-wheel",
    },
    // Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : colonne des unités jours, semaines, mois.
    {
      values: [0, 1, 2],
      selected: END_UNITS.indexOf(form.endUnit),
      format: (value: number) => unitLabel(END_UNITS[value]!, form.endCount),
      width: UNIT_WHEEL_WIDTH,
      onChange: (value: number) => changeEndUnit(END_UNITS[value]!),
      accessibilityLabel: t.unitWheel,
      testID: "planning-end-unit-wheel",
    },
  ];
  const startMinimum = boundWindow === null ? todayLocal() : windowStartMinimum(boundWindow, todayLocal());

  // `FadeScope` : les éléments présents quand le formulaire apparaît (après la lecture, KO « Format ») ne fondent pas ; seuls les
  // changements pendant l'usage fondent (règle des mouvements, `Fade.tsx`).
  return (
    <FadeScope>
    <ScreenShell>
      {/* Recette du 27/12/2026 (Hermann) : « Abaisser les boutons de la croix et de la coche de manière à ce que la marge avec le bord
          en haut soit égale à la marge actuellement avec le bord à gauche (croix) et à droite (coche). Centrer verticalement le titre
          "Planifier un parcours" avec les boutons. » (`SHEET_ACTIONS_TOP_INSET`) ; « Remplacer la zone de contexte colorée par un effet
          de fondu doux et moderne sans coupure nette en haut de la modale » (`gradient`, `SheetGradient`) ; « Mettre l'information du
          nom du parcours et en dessous de la synthèse dans un cadre, en conservant leur police actuelle » (`nameFrame`). [Zone de
          contexte `ContextBand` (#EAEAFF fondu vers la transparence, halos sous ✕ et coche) portant nom et synthèse — remplacé.]
          Test 764 v2 (27/12/2026, Hermann : « Changer le titre de la modale de planification et écrire "Routine terminée" ») : routine
          terminée ouverte en consultation seule → titre « Routine terminée ». */}
      <NativeSheetTop
        title={consultation ? t.titleFinished : formTitle(rows.length)}
        onClose={close}
        closeAccessibilityLabel={t.cancel}
        {...(consultation ? {} : { validate: { onPress: save, enabled: canSave, accessibilityLabel: t.save } })}
        headerBackground={colors.background}
        topInset={SHEET_ACTIONS_TOP_INSET}
        gradient
        band={
          <View style={styles.nameFrame} testID="planning-name-frame">
            {/* D-553 (21/11/2026) : nom généré (Séance, ou noms reliés par « + ») tant qu'il n'est pas modifié ; personnalisé
                ensuite. [D-522 / RM-258 : nom libre, unique ; copié de la séance quand une seule est planifiée — remplacé.] */}
            <TextInput
              value={name}
              onChangeText={(value) => {
                setNameTouched(true);
                update({ name: value, nameEdited: true });
              }}
              placeholder={t.namePlaceholder}
              placeholderTextColor={colors.textSecondary}
              // Occurrence seule (D-536, point 1 du prompt de la mission 2) : « Le nom reste celui de la routine. »
              editable={editing === null && !consultation}
              accessibilityLabel={t.nameAccessibility}
              style={[styles.name, consultation ? styles.rowValueLocked : null]}
              returnKeyType="done"
              testID="planning-name"
            />
            {/* D-553 (21/11/2026) : nom vidé → « Nom obligatoire ». D-695 (Hermann, 13/12/2026) : homonymes autorisés. [D-563 nom
                (23/11/2026) : nom pris par une routine active → « Ce nom est déjà utilisé » — remplacé.] */}
            {nameMissing ? (
              <FadeText style={styles.nameError} accessibilityLiveRegion="polite" testID="planning-name-error">
                {t.nameRequired}
              </FadeText>
            ) : null}
            {/* RM-259 : synthèse en 14 ; « X jours par semaine » quand les jours ne tiennent pas. */}
            <Text
              style={styles.synthesis}
              onTextLayout={(event) => {
                if (synthesis === fullSynthesis && event.nativeEvent.lines.length > 2 && overflowing !== fullSynthesis) setOverflowing(fullSynthesis);
              }}
              accessibilityLiveRegion="polite"
              testID="planning-synthesis"
            >
              {synthesis}
            </Text>
          </View>
        }
        renderScroll={(topHeight) => (
          <ScrollView
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, { paddingTop: topHeight + spacing[8] }]}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={!reordering}
            testID="planning-form"
          >
            {/* D-718 (Hermann, 27/12/2026 : « L'avertissement « séance indisponible » sur la routine : texte lisible, style d'alerte, plus
                en gris secondaire. ») [Gris secondaire (`styles.notice`) — remplacé.] */}
            {removed > 0 ? (
              <FadeText style={styles.unavailableNotice} testID="planning-unavailable">
                {fillTemplate(t.unavailableContent, { count: String(removed) })}
              </FadeText>
            ) : null}
            {archivedCount > 0 ? (
              <FadeText style={styles.unavailableNotice} testID="planning-archived">
                {fillTemplate(archivedCount === 1 ? t.archivedContentOne : t.archivedContentMany, { count: String(archivedCount) })}
              </FadeText>
            ) : null}

            {/* Section 1 (D-697) : Programme, Début. [Carte 1 (D-521) : « Début le [date] à [heure] » en pastilles — remplacé.] */}
            <View style={styles.section} testID="planning-slot">
              {/* D-697 : « Programme : ouvre le choix du programme existant (D-579) ». Recette du 14/12/2026 (KO « Format ») : tiroir
                  vers le bas, une ligne par programme, en création comme en modification depuis le Journal. x18 (Hermann : « On ne doit
                  pas pouvoir modifier le programme depuis l'agenda. Le champ doit être visible mais non éditable. ») et programme
                  imposé (création depuis un programme) : valeur fixe. [Modale « Rattacher un programme » (D-545), en modification
                  seulement — remplacée.] */}
              {programChoosable && (mode.kind === "edit" || mode.kind === "create") ? (
                <>
                  <Pressable
                    disabled={consultation}
                    onPress={() => toggleRow("PROGRAM")}
                    accessibilityRole="button"
                    accessibilityLabel={fillTemplate(t.programMenuAccessibility, { value: selectedProgram?.name ?? t.programNone })}
                    accessibilityState={{ expanded: openRow === "PROGRAM" }}
                    style={styles.row}
                    testID="planning-program"
                  >
                    <Text style={styles.rowLabel}>{t.program}</Text>
                    {rowValue(selectedProgram?.name ?? t.programNone, openRow === "PROGRAM")}
                  </Pressable>
                  <PeriodDrawer
                    open={openRow === "PROGRAM"}
                    height={Math.min(drawerPrograms.length + 1, PROGRAM_DRAWER_ROWS) * ROW_HEIGHT}
                    separator={separator}
                    testID="planning-program-drawer"
                  >
                    <ScrollView nestedScrollEnabled accessibilityLabel={t.programDrawer} testID="planning-program-list">
                      {[null, ...drawerPrograms].map((item, index) => {
                        const id = item?.id ?? null;
                        const checked = id === (selectedProgram?.id ?? null);
                        return (
                          <Pressable
                            key={id ?? "none"}
                            onPress={() => chooseProgram(id)}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: checked }}
                            accessibilityLabel={item?.name ?? t.programNone}
                            style={[styles.programOption, index > 0 ? styles.programOptionSeparator : null]}
                            testID={`planning-program-option-${id ?? "none"}`}
                          >
                            <Text style={styles.programOptionLabel} numberOfLines={1}>
                              {item?.name ?? t.programNone}
                            </Text>
                            {checked ? <KodjoIcon name="check-sound-chosen" testID={`planning-program-option-${id ?? "none"}-check`} /> : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </PeriodDrawer>
                </>
              ) : (
                <View style={styles.row} accessible accessibilityLabel={`${t.program} : ${shownProgram?.name ?? t.programNone}`} testID="planning-program">
                  <Text style={styles.rowLabel}>{t.program}</Text>
                  {rowValue(shownProgram?.name ?? t.programNone, false)}
                </View>
              )}
              {separator}
              {/* D-697 : « Début : la date et l'heure, deux valeurs touchables séparément. La date ouvre le calendrier intégré, l'heure
                  la roulette. » */}
              {/* Recette du 15/12/2026 (Hermann : « Fusionne les lignes début et Date : première valeur […], quand on clique le
                  contrôle segmenté apparaît en haut en petit au dessus de la modale des échéance ou de la roulette, en fonction de ce
                  qu'on a choisi ») : une seule ligne « Début » — date ou échéance, puis l'heure ; la première valeur déplie le segmenté
                  « À une date | À une échéance » (routine rattachée), puis le calendrier ou la roulette des échéances.
                  [D-698 : ligne « Début » portant le segmenté, puis « Date » (date et heure) ou « Échéance » et « Heure » — remplacé.] */}
              {/* D-706 (Hermann, 17/12/2026 : « on ne peut pas déplacer le début d'une routine qui a déjà commencé ») : routine commencée —
                  la date de début grisée, non modifiable, avec l'explication ; ni calendrier ni échéance. L'heure reste modifiable
                  (Hermann, 17/12/2026 : « Heure modifiable »). */}
              <View style={styles.row}>
                <Text style={styles.rowLabel}>{t.start}</Text>
                <View style={styles.rowValues}>
                  {startLocked || consultation ? (
                    <View style={styles.rowValue} accessible accessibilityLabel={`${t.datePicker}, ${startValue}`} accessibilityState={{ disabled: true }} testID="planning-start-date-locked">
                      <Text style={[styles.rowValueText, styles.rowValueLocked]} numberOfLines={1}>
                        {startValue}
                      </Text>
                    </View>
                  ) : (
                  <Pressable
                    onPress={() => toggleRow("START_DATE")}
                    accessibilityRole="button"
                    accessibilityLabel={startFollows ? `${t.milestone}, ${startValue}` : `${t.datePicker}, ${startValue}`}
                    accessibilityState={{ expanded: openRow === "START_DATE" }}
                    testID="planning-start-date"
                  >
                    {rowValue(startValue, openRow === "START_DATE", true)}
                  </Pressable>
                  )}
                  <Pressable
                    disabled={consultation}
                    onPress={() => toggleRow("START_TIME")}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.timePicker}, ${form.time}`}
                    accessibilityState={{ expanded: openRow === "START_TIME" }}
                    testID="planning-start-time"
                  >
                    {rowValue(form.time, openRow === "START_TIME")}
                  </Pressable>
                </View>
              </View>
              {startLocked && startedOn != null ? (
                <Text style={[styles.notice, styles.startedNotice]} testID="planning-start-locked-notice">
                  {fillTemplate(t.startedOn, { date: formatShortDate(startedOn!) })}
                </Text>
              ) : null}
              <PeriodDrawer
                open={openRow === "START_DATE" && !startLocked}
                height={(milestonesShown && !cycleMode ? SEGMENT_ZONE : 0) + (startFollows ? WHEEL_HEIGHT : CALENDAR_ZONE_HEIGHT + (missedDate !== null ? MISSED_LINE_HEIGHT : 0))}
                heightDurationMs={fadeMs}
                separator={separator}
                testID="planning-start-date-drawer"
              >
                {milestonesShown && !cycleMode ? (
                  <View style={styles.segmentZone}>
                    <Segmented
                      options={[
                        { value: "DATE", label: t.boundDate, available: true },
                        { value: "MILESTONE", label: t.boundMilestone, available: true },
                      ]}
                      value={startFollows ? "MILESTONE" : "DATE"}
                      onChange={(next) => changeStartBound(next === "MILESTONE" ? "MILESTONE" : "DATE")}
                      testID="planning-start-bound"
                    />
                  </View>
                ) : null}
                {startFollows ? (
                  <View style={styles.wheel}>
                    <PlanningWheel height={WHEEL_HEIGHT} columns={[milestoneColumn(startChoices, form.startMilestone, chooseStartMilestone, "planning-start-milestone-wheel")]} android={null} />
                  </View>
                ) : cycleMode && shownCycle !== null && cycleStartDate !== null ? (
                  calendar(cycleStartDate, shownCycle.start, shownCycle.loadEnd, chooseCycleStart, "planning-start-calendar")
                  // Test 964 (Hermann, 02/01/2027 : « Remets le format précédent, et débrouille-toi pour que les lignes soient resserré telles
                  // qu'elles étaient avant ») : « Replanifier » reprend le calendrier de la ligne Début. [D-721 : calendrier ouvert sur le mois du
                  // créneau manqué, date marquée en rouge (UICalendarView, module kodjo-calendar) — remplacé : ce calendrier ne tient pas le format.]
                  // Hermann, 02/01/2027 (option 1) : date du créneau manqué écrite en rouge juste au-dessus du calendrier.
                ) : (
                  <>
                    {missedDate !== null ? (
                      <Text style={styles.missedLine} numberOfLines={1} testID="planning-start-missed-date">
                        {fillTemplate(t.missedOn, { date: formatWeekdayDayMonth(missedDate) })}
                      </Text>
                    ) : null}
                    {calendar(form.startDate, startMinimum, boundWindow?.end, changeStartDate, "planning-start-calendar")}
                  </>
                )}
              </PeriodDrawer>
              <PeriodDrawer open={openRow === "START_TIME"} height={WHEEL_HEIGHT} separator={separator} testID="planning-start-time-drawer">
                <View style={styles.wheel}>
                  <PlanningWheel
                    height={WHEEL_HEIGHT}
                    columns={timeColumns}
                    android={
                      <DurationWheelPicker
                        totalSeconds={timeToDuration(form.time)}
                        maxTotalSeconds={TIME_MAX_MINUTES}
                        units={TIME_UNITS}
                        minutesAccessibilityLabel={tReminder.hours}
                        secondsAccessibilityLabel={tReminder.minutes}
                        cancelAccessibilityLabel={tReminder.cancel}
                        validateAccessibilityLabel={tReminder.validate}
                        onCancel={() => setOpenRow(null)}
                        onValidate={(minutes) => {
                          setOpenRow(null);
                          update({ time: durationToTime(minutes) });
                        }}
                      />
                    }
                  />
                </View>
              </PeriodDrawer>

            {/* Section 2 (D-697) : Répétition, Jours, Fin. Absente pour une occurrence seule : la récurrence ne se change pas depuis
                l'Agenda (D-536, point 4). [Carte 2 (D-520, RM-257) : phrase « toutes les 2 semaines jusqu'au … » en pastilles —
                remplacée.]
                Recette du 14/12/2026 (Hermann) — constat a : « mettre la ligne des jours avant la ligne Fin » [ordre D-697 Répétition,
                Fin, Jours — remplacé] ; constat b : Jours et Fin apparaissent et disparaissent en fondu avec « Aucune » ; constat c :
                « lorsqu'on passe de Jours à Semaine, la ligne jour doit apparaître et disparaître en tiroir ». */}
            {editing !== null ? null : (
              // Recette du 15/12/2026 (Hermann : « Un seul cadre de Programme à Fin ») : Répétition, Jours, Pendant et Fin dans le cadre
              // de Programme et Début. [Deux cadres (D-697) — remplacé.]
              <View testID="planning-repetition">
                {separator}
                {row("REPETITION", t.repetition, repetitionLabel(form), "planning-repetition-row")}
                {/* Recette du 14/12/2026 (constats a et b, 14 h) : segmenté natif « Aucune | Programmée » en tête du tiroir ; la
                    roulette (préfixe accordé, nombre, unité) suit seulement « Programmée », la hauteur du tiroir s'ajuste au même
                    rythme que les fondus. [Roulette seule, « Aucune » dans sa colonne gauche — remplacé.] */}
                <PeriodDrawer
                  open={openRow === "REPETITION"}
                  height={SEGMENT_ZONE + (form.repetitionOn ? WHEEL_HEIGHT : 0)}
                  heightDurationMs={fadeMs}
                  separator={separator}
                  testID="planning-repetition-drawer"
                >
                  <View style={styles.segmentZone}>
                    <Segmented
                      key={repetitionKey}
                      options={[
                        { value: "NONE", label: t.repetitionNone, available: true },
                        { value: "ON", label: t.repetitionScheduled, available: true },
                      ]}
                      value={form.repetitionOn ? "ON" : "NONE"}
                      onChange={chooseRepetitionOn}
                      testID="planning-repetition-segmented"
                    />
                  </View>
                  {/* Roulette toujours montée (aucun délai d'apparition) : sous « Aucune », hors du tiroir, sans touchers ni VoiceOver. */}
                  <View
                    style={styles.wheel}
                    pointerEvents={form.repetitionOn ? "auto" : "none"}
                    accessibilityElementsHidden={!form.repetitionOn}
                    importantForAccessibility={form.repetitionOn ? "auto" : "no-hide-descendants"}
                    testID="planning-repetition-wheel-zone"
                  >
                    <PlanningWheel height={WHEEL_HEIGHT} columns={repetitionColumns} fadeMs={fadeMs} android={null} />
                  </View>
                </PeriodDrawer>
                {showEndAndDays ? (
                  <Fade testID="planning-end-and-days">
                    {/* D-697 : « Jours : les pastilles L M M J V S D directement dans la ligne, sans dépliage. Ligne affichée seulement
                        pour l'unité semaines (règle inchangée, D-520). » Constat c : tiroir de la hauteur d'une ligne (`PeriodDrawer`),
                        ouvert pour l'unité semaines ; son séparateur suit le tiroir. */}
                    <PeriodDrawer open={form.unit === "WEEK"} height={ROW_HEIGHT} separator={separator} testID="planning-weekdays-drawer">
                      <View style={styles.row} testID="planning-weekdays-row">
                        <Text style={styles.rowLabel}>{t.weekdays}</Text>
                        {/* D-713 : pastilles extraites (`WeekdayPills`), reprises par la ligne Jours des paliers ; rendu inchangé. */}
                        <View pointerEvents={consultation ? "none" : "auto"} style={consultation ? styles.consultationControl : null}>
                          <WeekdayPills selected={form.weekdays} onChange={(weekdays) => update({ weekdays })} testID="planning-weekdays" dayTestID={(day) => `planning-weekday-${day}`} />
                        </View>
                      </View>
                    </PeriodDrawer>
                    {separator}
                    {/* PLANIF-PENDANT-JUSQUAU (14/12/2026, classe A : D-520, RM-047a, RM-257 ; Figma « P-Planifier une séance — Format en
                        lignes, Jusqu’au déplié » et « …, Pendant déplié ») : deux lignes toujours affichées et liées — « Pendant »
                        (« 2 semaines », roulette native du nombre) puis « Jusqu’au » (« 11 oct. 2026 », calendrier) ; une seule dépliée à la
                        fois ; modifier l'une met l'autre à jour aussitôt, même dépliée. Textes en fondu enchaîné (constat k).
                        [D-697 : ligne unique « Fin » (« Jusqu'au 12 oct. 2026 » ou « Pendant 4 semaines ») dépliant un segmenté natif
                        « Pendant | Jusqu'au », le calendrier ou la roulette en fondu enchaîné — remplacé.] */}
                    {/* Recette du 15/12/2026 (Hermann : « Même chose pour les lignes Fin et Jusqu'à », après la ligne Début fusionnée) :
                        routine rattachée — une seule ligne « Fin » (date ou nom de l'échéance) ; elle déplie le segmenté « À une date | À
                        une échéance » en haut, puis le calendrier ou la roulette des fins. Hors programme : Pendant et Jusqu'au inchangés.
                        [D-698 : ligne « Fin » portant le segmenté, puis « Échéance », Pendant et Jusqu'au — remplacé.]
                        Recette du 15/12/2026, suite (Hermann : « Remet la ligne pendant avant la ligne fin. Si une échéance est sélectionnée
                        pour la fin, le Pendant est grisé. Il doit rester actif. Si on change pendant, Fin est recalculé avec la date
                        exacte ») : Pendant, puis Fin ; Pendant toujours modifiable — le tourner fait passer la fin « À une date », à la date
                        exacte. [Fin avant Pendant ; Pendant grisé et calculé à une échéance — remplacé.] */}
                    {cycleMode ? lockedRow(t.duringOption, cycleDuring, "planning-for-row") : row("FOR", t.duringOption, duringShown(form), "planning-for-row", true)}
                    <PeriodDrawer open={openRow === "FOR"} height={WHEEL_HEIGHT} separator={separator} testID="planning-for-drawer">
                      <View style={styles.wheel}>
                        <PlanningWheel
                          height={WHEEL_HEIGHT}
                          columns={endCountColumns}
                          android={
                            <NumberWheelPicker
                              value={form.endCount}
                              accessibilityLabel={t.during}
                              onCancel={() => setOpenRow(null)}
                              onValidate={(count) => {
                                setOpenRow(null);
                                changeEndCount(count);
                              }}
                              cancelAccessibilityLabel={tReminder.cancel}
                              validateAccessibilityLabel={tReminder.validate}
                            />
                          }
                        />
                      </View>
                    </PeriodDrawer>
                    {separator}
                    {cycleMode ? (
                      <>
                        {cycleEdit && cycleStartDate !== null && cycleEndDate !== null ? (
                          <>
                            {row("UNTIL", t.end, formatShortDate(cycleEndDate), "planning-until-row", true)}
                            <PeriodDrawer open={openRow === "UNTIL"} height={CALENDAR_ZONE_HEIGHT} separator={separator} testID="planning-until-drawer">
                              {calendar(cycleEndDate, cycleStartDate, shownCycle!.loadEnd, chooseCycleEnd, "planning-end-calendar")}
                            </PeriodDrawer>
                          </>
                        ) : (
                          <>
                            {lockedRow(t.end, t.cycleEnd, "planning-until-row")}
                            {separator}
                          </>
                        )}
                        {consultation ? lockedRow(t.deloadRow, t.deloadChoices[deloadValue], "planning-deload-row") : deloadRow}
                      </>
                    ) : milestonesShown ? (
                      <>
                        {row("UNTIL", t.end, endValue, "planning-until-row", true)}
                        <PeriodDrawer
                          open={openRow === "UNTIL"}
                          height={SEGMENT_ZONE + (endFollows ? WHEEL_HEIGHT : CALENDAR_ZONE_HEIGHT)}
                          heightDurationMs={fadeMs}
                          separator={separator}
                          testID="planning-until-drawer"
                        >
                          <View style={styles.segmentZone}>
                            <Segmented
                              options={[
                                { value: "DATE", label: t.boundDate, available: true },
                                { value: "MILESTONE", label: t.boundMilestone, available: true },
                              ]}
                              value={endFollows ? "MILESTONE" : "DATE"}
                              onChange={(next) => changeEndBound(next === "MILESTONE" ? "MILESTONE" : "DATE")}
                              testID="planning-end-bound"
                            />
                          </View>
                          {endFollows ? (
                            <View style={styles.wheel}>
                              <PlanningWheel height={WHEEL_HEIGHT} columns={[milestoneColumn(endChoices, form.endMilestone, chooseEndMilestone, "planning-end-milestone-wheel", endToRedefine)]} android={null} />
                            </View>
                          ) : (
                            calendar(form.endDate, form.startDate, boundWindow?.end, (value) => setForm((current) => (current === null ? current : withEndDate(current, value))), "planning-end-calendar")
                          )}
                        </PeriodDrawer>
                      </>
                    ) : (
                      <>
                        {row("UNTIL", t.untilOption, formatShortDate(form.endDate), "planning-until-row", true)}
                        <PeriodDrawer open={openRow === "UNTIL"} height={CALENDAR_ZONE_HEIGHT} separator={separator} testID="planning-until-drawer">
                          {calendar(form.endDate, form.startDate, boundWindow?.end, (value) => setForm((current) => (current === null ? current : withEndDate(current, value))), "planning-end-calendar")}
                        </PeriodDrawer>
                      </>
                    )}
                  </Fade>
                ) : null}
              </View>
            )}
            </View>

            {cycleMode ? (
              <Text style={styles.cycleNotice} testID="planning-cycle-notice">
                {fillTemplate(t.cycleNotice, { start: formatShortDate(milestoneContext!.calendar.start), end: formatShortDate(milestoneContext!.calendar.end) })}
              </Text>
            ) : null}
            {/* Carte 3 (D-519, RM-253 à RM-256) : Séance par créneau. Recette du 14/12/2026 (Hermann, constat j : « Écran Planifier un
                parcours : mettre « Séances par créneau » et non pas « Séance par créneau » ») : pluriel pour un parcours (plusieurs
                séances), singulier pour une séance seule. */}
            <View style={styles.card} testID="planning-grid">
              {/* Recette du 27/12/2026 (Hermann : « Ajouter un texte d'action "+ Ajouter un créneau" aligné à droite de "Séances par
                  créneau", pour pouvoir ajouter des colonnes ») : le créneau ajouté est pointé pour toutes les séances (RM-260) ; au
                  plus 7 créneaux (RM-253), action grisée au-delà. Absente pour une occurrence seule (cycle non modifiable, D-536). */}
              <View style={styles.slotsHeader}>
                <Text style={[styles.label, styles.slotsTitle]} testID="planning-slots-title">
                  {rows.length > 1 ? t.slotsTitlePlural : t.slotsTitle}
                </Text>
                {editing === null ? (
                  <Pressable
                    onPress={() => update({ grid: withCycle(form.grid, form.grid.cycle + 1) })}
                    disabled={consultation || form.grid.cycle >= CYCLE_MAX}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: consultation || form.grid.cycle >= CYCLE_MAX }}
                    hitSlop={8}
                    style={consultation ? styles.consultationControl : null}
                    testID="planning-add-slot"
                  >
                    <Text style={[styles.change, form.grid.cycle >= CYCLE_MAX ? styles.columnInactive : null]}>{t.addSlot}</Text>
                  </Pressable>
                ) : null}
              </View>
              <View pointerEvents={consultation ? "none" : "auto"} style={consultation ? styles.consultationControl : null} testID={consultation ? "planning-grid-consultation" : undefined}>
              <SlotGrid
                grid={shown.grid}
                names={shown.entries.map((entry) => nameOf(entry.sessionId) ?? "—")}
                focusColumn={editing?.column}
                onChange={(grid) => {
                  // Les lignes affichées sont celles des séances disponibles : la grille du brouillon suit les mêmes lignes.
                  const points = form.entries.map((entry, row) => {
                    const index = shown.entries.indexOf(entry);
                    return index >= 0 ? grid.points[index]! : form.grid.points[row]!;
                  });
                  update({ grid: { cycle: grid.cycle, points } });
                }}
                onCycle={(cycle) => update({ grid: withCycle(form.grid, cycle) })}
                onRemoveColumn={(column) => update({ grid: withoutColumn(form.grid, column) })}
                locked={consultation}
                onChangeSessions={openSelection}
                onMove={(from, to) => {
                  const moved = moveRow(form, form.entries.indexOf(shown.entries[from]!), form.entries.indexOf(shown.entries[to]!));
                  // Recette du 22/11/2026 (constat d, c35-journal-nom — Hermann : « le snackbar apparaît après le message de
                  // confirmation de la modification, au lieu d'apparaître dès que le changement d'ordre est effectué. Il faut mettre
                  // une durée de 2s ») : routine modifiée au nom généré — message dès le déplacement, deux secondes.
                  // [Message d'une seconde sur le Journal après l'enregistrement — remplacé.]
                  if (mode.kind === "edit" && !form.nameEdited && effectiveName(moved, nameOf) !== effectiveName(form, nameOf)) setNotice(strings.planning.journal.renamedNotice);
                  setForm(moved);
                }}
                onDraggingChange={setReordering}
              />
              </View>
              {shown.grid.cycle > CYCLE_MAX ? (
                <FadeText style={styles.notice} testID="planning-cycle-too-long">
                  {fillTemplate(t.cycleTooLong, { n: String(shown.grid.cycle) })}
                </FadeText>
              ) : null}
            </View>

            {/* Hermann, 01/01/2027 (D-721) : cadre « Séances replanifiées » entre « Séance par créneau » et « Paliers », affiché s'il
                existe au moins une séance replanifiée non réalisée. */}
            {editing === null ? (
              <ReplannedSessionsSection
                replacements={replacements}
                minimum={todayLocal()}
                rowStyles={{ section: styles.section, row: styles.row, rowLabel: styles.rowLabel, rowValues: styles.rowValues, title: styles.label }}
                separator={separator}
                rowValue={(text, open) => (
                  <View style={[styles.rowValue, open ? styles.rowValueSelected : null]}>
                    <Text style={styles.rowValueText} numberOfLines={1}>
                      {text}
                    </Text>
                  </View>
                )}
                calendar={(value, minimum, onPick, testID) => calendar(value, minimum, undefined, onPick, testID)}
                timeColumnsFor={timeColumnsFor}
                onMove={moveReplacement}
                onDelete={deleteReplacement}
              />
            ) : null}

            {/* Section 4 (D-697) : Rappel — valeur « 15 min », « Sans »… ; dépliée, une roulette. Recette du 14/12/2026 (KO
                « Rappel ») : Sans, 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 24 h, sans « Autre… » ni roulette heures / minutes ; un
                ancien délai personnalisé s'affiche tel quel et figure dans la roulette à sa place. [D-697 : « Autre… » ouvrait la
                roulette heures / minutes (D-524) sous la première — retiré. Carte 4 (D-524) : rangée de boutons Sans / 15' / 30' / 1h /
                Autre — remplacée.] */}
            <View style={styles.section} testID="planning-reminder">
              {/* D-697 : « Ordre : … ; Paliers, Rappel » ; « Paliers : ouvre la matrice existante » (lot 5, étape 5D). */}
              {/* D-715 (Hermann, 26/12/2026) : « Paliers » seulement avec une répétition ; « Aucune » : ligne masquée. */}
              {/* D-719 (26/12/2026) : « La ligne « Paliers » reste affichée [en programme en cycles], puisque la séance revient à chaque
                  cycle. La règle « pas de paliers sans répétition » (D-715) ne vaut que hors programme en cycles. » */}
              {/* Recette du 27/12/2026 (Hermann : « La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune ») : exception
                  D-719 des programmes en cycles — remplacée. */}
              {form.repetitionOn && programs?.routineLevels != null && ((levelsRoutineId !== null && (chosenProgramId === undefined || chosenProgramId === routineProgramId)) || newLevels) ? (
                <>
                  <Pressable
                    onPress={() => {
                      // Constats g et h (18/12/2026) : l'écran Paliers lit la routine telle que réglée ici, même non validée.
                      const id = levelsRoutineId ?? NEW_ROUTINE_LEVELS_ID;
                      const stamp = programs.currentStamp();
                      shareRoutineLevelsDraft(
                        { ...draft, id, programId: levelsRoutineId !== null ? routineProgramId : newLevelsProgramId, exclusions: draft.exclusions ?? [], reminderMinutes: draft.reminderMinutes ?? null, createdAt: stamp, updatedAt: stamp },
                        levelsRoutineId === null,
                      );
                      router.push({ pathname: "/routine-levels", params: { routineId: id, ...(consultation ? { consultation: "1" } : {}) } });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={fillTemplate(strings.programs.levels.rowAccessibility, { value: levelsSummaryText(levelsRoutineId !== null ? (pendingLevelsSummary ?? levelsSummary) : (pendingLevelsSummary ?? null)) })}
                    style={styles.row}
                    testID="planning-levels"
                  >
                    <Text style={styles.rowLabel}>{strings.programs.levels.row}</Text>
                    {rowValue(levelsSummaryText(levelsRoutineId !== null ? (pendingLevelsSummary ?? levelsSummary) : (pendingLevelsSummary ?? null)), false)}
                  </Pressable>
                  {separator}
                </>
              ) : null}
              {row("REMINDER", tReminder.title, reminderValueLabel(reminder), "planning-reminder-row")}
              <PeriodDrawer open={openRow === "REMINDER"} height={WHEEL_HEIGHT} separator={separator} testID="planning-reminder-drawer">
                <View style={styles.wheel}>
                  <PlanningWheel height={WHEEL_HEIGHT} columns={reminderColumns} android={null} />
                </View>
              </PeriodDrawer>
            </View>

            {saveFailed ? (
              <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="planning-save-error">
                {saveFailed === "IN_PAST" ? t.pastError : t.saveError}
              </FadeText>
            ) : null}
          </ScrollView>
        )}
      />

      {outsideCount !== null ? (
        <OutsidePeriodDialog
          confirmTone="primary"
          count={outsideCount.count}
          before={outsideCount.before}
          after={outsideCount.count - outsideCount.before}
          // Lot 4 (x9, x10) : programme choisi dans la modale = rattachement (« de ce programme ») ; sinon modification depuis
          // le Journal (« du programme »).
          context={programChanged ? "ATTACH" : "JOURNAL"}
          onAdjust={answerOutside}
          onCancel={() => setOutsideCount(null)}
          // Lot 6 (y2) : modification depuis le Journal — titre « Modifier la routine », la question en texte.
          title={strings.planning.modifyRoutine.outsideTitle}
          testIDPrefix="planning-outside"
        />
      ) : null}
      {noneInPeriod ? <NoSessionInPeriodDialog onEdit={editDatesInPeriod} onCancel={() => setNoneInPeriod(false)} testIDPrefix="planning-none" /> : null}
      {collisionView !== null ? (
        <CollisionDialog view={collisionView} onKeep={keepBoth} onModify={() => setCollisionView(null)} testIDPrefix="planning-collision" />
      ) : null}
      {modifyCount !== null ? (
        <DecisionDialog
          // Recette du 21/11/2026 (Journal, Hermann : « Dans le message de modification, mettre "Annuler" sur la même ligne que
          // "Confirmer", avec les mêmes dimensions ») : comme les fenêtres de suppression. [« Annuler » en haut — remplacé.]
          title={strings.planning.modifyRoutine.title}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message={
            modifyCount === 1
              ? strings.planning.modifyRoutine.messageOne
              : fillTemplate(strings.planning.modifyRoutine.messageMany, { count: String(modifyCount) })
          }
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={strings.planning.modifyRoutine.cancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={strings.planning.modifyRoutine.confirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setModifyCount(null)}
          onConfirm={commit}
          testIDPrefix="planning-modify"
        />
      ) : null}
      <View pointerEvents="none" style={[styles.noticeAnchor, { bottom: insets.bottom + spacing[16] }]}>
        <TransientNotification message={notice} onDismiss={() => setNotice(null)} durationMs={RENAMED_NOTICE_MS} testID="planning-renamed-notice" />
      </View>
    </ScreenShell>
    </FadeScope>
  );
}

/**
 * Grille créneaux × rotation (D-519, Figma `12650:27854`, `12624:29713`) : en-tête « Changer » (toujours visible) et
 * colonnes #1 à #7 — actives jusqu'à la longueur du cycle ; une ligne par séance avec sa mention calculée ; un point par
 * créneau joué. Toucher un numéro de colonne règle la longueur du cycle (RM-253, RM-260) ; toucher un point le bascule,
 * sauf s'il est le dernier de sa ligne ou de sa colonne (RM-254, RM-262).
 * [Interprétation, 18/11/2026 : « toucher un numéro de colonne ouvre le sélecteur numéroté » — le numéro touché devient
 * la longueur du cycle, comme une case numérotée ; aucune fenêtre supplémentaire. À confirmer sur iPhone.]
 */
/** Appui long avant de porter une ligne du tableau (même geste que l'ancienne liste des contenus et la Composition). */
const ROW_LONG_PRESS_MS = 500;

/**
 * Déplacement d'une ligne du tableau (recette du 19/11/2026 au soir, q19-deplacement) — repris de l'ancienne liste des
 * contenus (`useEntryDrag`, recette du 17/11/2026) : `Pan` natif activé après l'appui long sur la ligne ; la ligne portée
 * suit le doigt, les lignes franchies se décalent.
 */
function useRowDrag(count: number, rowHeight: number, onMove: (from: number, to: number) => void, onDraggingChange: (dragging: boolean) => void) {
  const [drag, setDrag] = useState<{ readonly index: number; readonly dy: number } | null>(null);
  const dragRef = useRef<{ readonly index: number; readonly dy: number } | null>(null);
  const setDragState = (next: { readonly index: number; readonly dy: number } | null) => {
    const was = dragRef.current !== null;
    dragRef.current = next;
    setDrag(next);
    if (was !== (next !== null)) onDraggingChange(next !== null);
  };
  const targetOf = (current: { readonly index: number; readonly dy: number }) =>
    Math.max(0, Math.min(count - 1, current.index + Math.round(current.dy / rowHeight)));
  const gesture = (index: number) =>
    Gesture.Pan()
      .enabled(count > 1)
      .activateAfterLongPress(ROW_LONG_PRESS_MS)
      .runOnJS(true)
      .onStart(() => setDragState({ index, dy: 0 }))
      .onUpdate((event) => {
        const current = dragRef.current;
        if (current !== null) setDragState({ ...current, dy: event.translationY });
      })
      .onEnd((_event, success) => {
        const current = dragRef.current;
        setDragState(null);
        if (!success || current === null) return;
        const to = targetOf(current);
        if (to !== current.index) onMove(current.index, to);
      })
      .onFinalize(() => {
        if (dragRef.current !== null) setDragState(null);
      })
      .withTestId(`planning-row-drag-${index}`);
  const offset = (index: number) => {
    if (drag === null) return 0;
    if (index === drag.index) return drag.dy;
    const to = targetOf(drag);
    if (index > drag.index && index <= to) return -rowHeight;
    if (index < drag.index && index >= to) return rowHeight;
    return 0;
  };
  return { drag, gesture, offset };
}

function SlotGrid({
  grid,
  names,
  focusColumn,
  onChange,
  onCycle,
  onRemoveColumn,
  locked = false,
  onChangeSessions,
  onMove,
  onDraggingChange,
}: {
  readonly grid: PlanningGrid;
  readonly names: readonly string[];
  /**
   * Occurrence seule (D-536, point 4) : « Seul le créneau de l'occurrence ouverte est coloré (en-tête et pastille), les autres
   * sont grisés » ; seule cette colonne se modifie, sans changement de cycle ; les lignes se réordonnent (recette du 21/11/2026, c22-6).
   */
  readonly focusColumn?: number;
  readonly onChange: (grid: PlanningGrid) => void;
  readonly onCycle: (cycle: number) => void;
  /** Recette du 27/12/2026 : suppression d'un créneau (base 0) par appui long sur son titre, sauf les deux premiers. */
  readonly onRemoveColumn: (column: number) => void;
  /** Consultation : aucun menu de suppression. */
  readonly locked?: boolean;
  readonly onChangeSessions: () => void;
  /** Réordonnancement des lignes (séances) du tableau. */
  readonly onMove: (from: number, to: number) => void;
  /** Une ligne est portée : le formulaire fige son défilement. */
  readonly onDraggingChange: (dragging: boolean) => void;
}) {
  // Recette du 27/12/2026 (Hermann : « Séances par créneau : réduire le nombre de colonnes par défaut à 2, les aligner à droite ») :
  // seules les colonnes du cycle sont affichées, calées à droite (le nom occupe la largeur restante) ; un cycle existant de plus de 7
  // créneaux (RM-263) affiche les 7 premières. [Colonnes #1 à #7 toujours affichées, inactives grisées (D-519) — remplacé.]
  const columns = Array.from({ length: Math.min(grid.cycle, CYCLE_MAX) }, (_, index) => index);
  const [rowHeight, setRowHeight] = useState(40);
  const { drag, gesture, offset } = useRowDrag(names.length, rowHeight, onMove, onDraggingChange);
  const focused = focusColumn !== undefined;
  // Recette du 21/11/2026 (c22-6 — Hermann : « L'ordre choisi est conservé pour ce créneau seulement ») : les lignes se
  // réordonnent aussi pour un créneau seul. [Sans réordonnancement pour un créneau seul (D-536, point 4) — remplacé.]
  const reorderable = names.length > 1;
  return (
    <GestureHandlerRootView testID="planning-slot-grid">
      <View style={styles.gridHeader}>
        <Pressable onPress={onChangeSessions} accessibilityRole="button" hitSlop={8} style={styles.gridNames} testID="planning-change">
          <Text style={styles.change}>{t.change}</Text>
        </Pressable>
        {columns.map((column) => {
          const muted = focused && column !== focusColumn;
          const label = fillTemplate(t.column, { n: String(column + 1) });
          // Toucher un numéro règle encore la longueur du cycle seulement pour ramener à 7 un cycle existant trop long (RM-263, message
          // « touchez un numéro de colonne ») ; sinon le cycle se règle par « + Ajouter un créneau » et l'appui long (27/12/2026), et
          // un simple toucher ne retire plus les colonnes suivantes ni les deux premières. [RM-253 : « Sa longueur se règle en touchant un
          // numéro de colonne » — remplacé hors du cas RM-263.]
          const resizable = !focused && grid.cycle > CYCLE_MAX && column >= FIXED_COLUMNS - 1;
          // Recette du 27/12/2026 (Hermann : « un appui long sur le titre d'un colonne permet de la supprimer via un popover, les deux
          // premières colonnes ne peuvent être supprimées ») : menu contextuel natif iOS (`ContextMenu` d'`@expo/ui`, même voie que les
          // phases du Plan, D-703) ; ailleurs, alerte native à l'appui long.
          const removable = !focused && !locked && column >= FIXED_COLUMNS;
          const nativeMenu = removable && Platform.OS === "ios";
          const header = (
            <Pressable
              key={column}
              disabled={!resizable && (!removable || nativeMenu)}
              onPress={resizable ? () => onCycle(column + 1) : undefined}
              onLongPress={removable && !nativeMenu ? () => confirmRemoveColumn(label, () => onRemoveColumn(column)) : undefined}
              accessibilityRole="button"
              accessibilityLabel={fillTemplate(t.columnAccessibility, { n: String(column + 1) })}
              accessibilityState={{ selected: column + 1 === grid.cycle }}
              {...(removable ? { accessibilityActions: [{ name: "delete", label: t.removeSlot }], onAccessibilityAction: () => onRemoveColumn(column) } : {})}
              hitSlop={4}
              style={styles.gridColumn}
              testID={`planning-column-${column + 1}`}
            >
              <Text style={[styles.columnLabel, muted ? styles.columnInactive : null]} testID={muted ? `planning-column-${column + 1}-muted` : undefined}>
                {label}
              </Text>
            </Pressable>
          );
          if (!nativeMenu) return header;
          return (
            <Host key={column} style={styles.gridColumnMenu} testID={`planning-column-${column + 1}-menu`}>
              <ContextMenu modifiers={[swiftUIContentShape(swiftUIShapes.roundedRectangle({ cornerRadius: 6 }), "contextMenuPreview")]}>
                <ContextMenu.Items>
                  <Section title={label}>
                    <SwiftUIButton label={t.removeSlot} role="destructive" onPress={() => onRemoveColumn(column)} testID={`planning-column-${column + 1}-remove`} />
                  </Section>
                </ContextMenu.Items>
                <ContextMenu.Trigger>
                  <RNHostView matchContents>{header}</RNHostView>
                </ContextMenu.Trigger>
              </ContextMenu>
            </Host>
          );
        })}
      </View>
      {names.map((name, row) => {
        const line = grid.points[row] ?? [];
        const dy = offset(row);
        return (
          <GestureDetector key={`${row}-${name}`} gesture={gesture(row)}>
          <View
            onLayout={row === 0 ? (event) => setRowHeight(Math.max(1, event.nativeEvent.layout.height)) : undefined}
            style={[styles.gridRow, row > 0 ? styles.gridSeparator : null, dy !== 0 ? { transform: [{ translateY: dy }] } : null, drag?.index === row ? styles.rowDragging : null]}
            testID={`planning-row-${row}`}
          >
            {/* Recette du 14/12/2026 (Hermann, constat g : « Planifier un parcours : retire les symboles de déplacement devant le nom
                des séances ») : plus de poignée visible. Le déplacement reste : appui long sur la ligne (geste porté par toute la
                ligne, `useRowDrag`) ; VoiceOver : actions Monter / Descendre sur le nom. [D-697 : « poignée de déplacement devant
                chaque séance » (six points, `DragHandleDots`) — remplacé.] */}
            <View
              style={styles.gridNames}
              {...(reorderable
                ? {
                    accessible: true,
                    accessibilityRole: "adjustable" as const,
                    accessibilityLabel: fillTemplate(t.reorderHandle, { name }),
                    accessibilityActions: [
                      ...(row > 0 ? [{ name: "moveUp", label: t.moveUp }] : []),
                      ...(row < names.length - 1 ? [{ name: "moveDown", label: t.moveDown }] : []),
                    ],
                    onAccessibilityAction: (event: { readonly nativeEvent: { readonly actionName: string } }) => {
                      if (event.nativeEvent.actionName === "moveUp") onMove(row, row - 1);
                      if (event.nativeEvent.actionName === "moveDown") onMove(row, row + 1);
                    },
                  }
                : {})}
              testID={`planning-row-${row}-name`}
            >
              <Text style={styles.rowName} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.rowMention} testID={`planning-row-${row}-mention`}>
                {`(${rowMention(line.slice(0, grid.cycle))})`}
              </Text>
            </View>
            {columns.map((column) => {
              const active = column < grid.cycle;
              const played = active && line[column] === true;
              const muted = focused && column !== focusColumn;
              return (
                <Pressable
                  key={column}
                  disabled={!active || muted}
                  onPress={() => onChange(focused ? toggleOccurrencePoint(grid, row, column) : togglePoint(grid, row, column))}
                  accessibilityRole="checkbox"
                  accessibilityLabel={fillTemplate(t.pointAccessibility, { name, n: String(column + 1) })}
                  accessibilityState={{ checked: played, disabled: !active }}
                  hitSlop={4}
                  style={styles.gridColumn}
                  testID={`planning-point-${row}-${column + 1}`}
                >
                  <View style={[styles.point, played ? styles.pointPlayed : null, muted ? styles.pointMuted : null]} />
                </Pressable>
              );
            })}
          </View>
          </GestureDetector>
        );
      })}
    </GestureHandlerRootView>
  );
}

/** Repli hors iOS de l'appui long sur un titre de colonne (27/12/2026) : alerte native avec l'action destructive. */
function confirmRemoveColumn(title: string, remove: () => void) {
  Alert.alert(title, undefined, [
    { text: t.removeSlot, style: "destructive", onPress: remove },
    { text: strings.programs.phases.cancel, style: "cancel" },
  ]);
}

/** Date courte (« 18 nov. 2026 »), comme l'affichait le sélecteur compact. */
export function formatShortDate(value: LocalDate): string {
  return timeToDate(value, "12:00").toLocaleDateString(appLocaleTag, { day: "numeric", month: "short", year: "numeric" });
}

/** Minutes depuis minuit ↔ heure (« 08:00 »). */
export function durationToTime(minutes: number): LocalTime {
  const bounded = Math.max(0, Math.min(23 * 60 + 59, minutes));
  return `${String(Math.floor(bounded / 60)).padStart(2, "0")}:${String(bounded % 60).padStart(2, "0")}`;
}

export function timeToDuration(time: LocalTime): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}


const styles = StyleSheet.create({
  // Message temporaire (constat d) : ancrage des Catalogues, en bas de l'écran.
  noticeAnchor: { position: "absolute", left: layout.screenGutter, right: layout.screenGutter, height: minTouchTarget },
  // Recette du 27/12/2026 (« dans un cadre ») : cadre des sections de la feuille (fond, trait, rayon 12), marges 12.
  // [`contextBand` : contenu de la zone de contexte, sans cadre — remplacé.]
  nameFrame: { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.background, borderRadius: 12, padding: spacing[12], gap: spacing[8] },
  name: { ...type.screenTitle, color: colors.textPrimary, padding: 0 },
  nameError: { ...type.supporting, color: colors.danger },
  // D-521 : synthèse en 14 px.
  synthesis: { ...type.body, color: colors.textSecondary },
  scroll: { flex: 1 },
  // D-521 : marges d'écran 16, cartes espacées de 12.
  scrollContent: { paddingHorizontal: layout.screenGutter, paddingBottom: spacing[24], gap: spacing[12] },
  notice: { ...type.label, color: colors.textSecondary },
  // D-718 : avertissement d'alerte, lisible (texte courant, rouge d'alerte).
  unavailableNotice: { ...type.body, color: colors.danger },
  // D-521 : fond et trait de la carte du Profil (`GuidanceSettingsForm`, variante écran), rayon 12, marges 12.
  card: { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.background, borderRadius: 12, padding: spacing[12], gap: spacing[12] },
  // D-697 : sections grises arrondies (même fond et même trait que la carte de la grille), lignes de 44 séparées d'un trait,
  // comme la carte de la période du programme (PROG 13c / 13d, `ProgramSheetScreen`). [Pastilles grises à valeur bleue
  // (`pill`, `pillText`), phrases sur plusieurs lignes (`line`, `wrapLine`, `repetition`) — remplacées.]
  section: { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.background, borderRadius: 12, overflow: "hidden" },
  row: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[8] },
  // Recette du 14/12/2026 (Hermann, constat i : « Ligne Programme : la valeur du champ de texte n'est pas alignée à droite ») : le
  // libellé garde sa largeur, la valeur est poussée à droite (`marginLeft: "auto"`) et son texte aligné à droite, même raccourci
  // dans une valeur rétrécie (nom de programme long). [Valeur rétrécie au texte calé à gauche — remplacé.]
  rowLabel: { ...type.body, fontSize: 15, color: colors.textPrimary, flexShrink: 0 },
  rowValues: { flexDirection: "row", alignItems: "center", gap: spacing[4] },
  rowValue: { flexShrink: 1, marginLeft: "auto", paddingHorizontal: spacing[8], paddingVertical: 4, borderRadius: 8 },
  // D-697 : « la valeur sur fond bleu clair » quand sa ligne est dépliée.
  rowValueSelected: { backgroundColor: colors.contextBand },
  rowValueText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary, textAlign: "right" },
  // D-706 : date de début verrouillée, grisée (gris des valeurs non modifiables de la feuille de copie).
  rowValueLocked: { color: "#9E9EA6" },
  // Recette du 26/12/2026 (test 756 suite) : contrôle sans couleur réglable (pastilles des jours, grille), grisé en consultation.
  consultationControl: { opacity: 0.4 },
  // D-711 (Figma, planification « Semaines allégées ») : phrase grise sous le cadre Répétition.
  cycleNotice: { ...type.caption, color: colors.textSecondary, paddingHorizontal: spacing[16], marginTop: -spacing[8], marginBottom: spacing[8] },
  startedNotice: { paddingHorizontal: spacing[16], paddingBottom: spacing[8] },
  // KO « Format » (14/12/2026) : lignes du tiroir Programme — nom à gauche, coche à droite pour le programme affiché.
  programOption: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[8] },
  programOptionSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginHorizontal: spacing[12], paddingHorizontal: spacing[4] },
  programOptionLabel: { ...type.body, fontSize: 15, color: colors.textPrimary, flexShrink: 1 },
  // Constat k : calendrier et roulette de la Fin superposés en haut de la zone, en fondu enchaîné.
  segmentZone: { height: SEGMENT_ZONE },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
  calendar: { flex: 1, alignItems: "center" },
  missedLine: { ...type.supporting, color: colors.danger, height: MISSED_LINE_HEIGHT, lineHeight: MISSED_LINE_HEIGHT, textAlign: "center" },
  wheel: { height: WHEEL_HEIGHT, alignItems: "center", justifyContent: "center" },
  // Figma `12650:27854` : libellés 16 regular (titre « Séance par créneau »).
  label: { ...type.body, fontSize: 16, lineHeight: 20, color: colors.textPrimary },
  // [Pastilles L M M J V S D (D-697) : styles déplacés dans `WeekdayPills` (D-713), inchangés.]
  gridHeader: { flexDirection: "row", alignItems: "center", minHeight: 32 },
  // Recette du 27/12/2026 (Hermann : « Séances par créneau : […] "+ Ajouter un créneau" aligné à droite de "Séances par créneau" ») :
  // titre à gauche, action à droite sur la même ligne (style du « Changer » de la grille).
  slotsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing[8] },
  slotsTitle: { flexShrink: 1 },
  // Recette du 27/12/2026 (Hermann : « Utiliser toute la largeur disponible jusqu'à la première colonne (en conservant une marge) pour le
  // nom de la séance ») : le nom occupe toute la largeur laissée par les seules colonnes du cycle, calées à droite ; marge de 4
  // conservée avant la première.
  gridNames: { flex: 1, paddingRight: spacing[4] },
  gridColumn: { width: COLUMN_WIDTH, alignItems: "center", justifyContent: "center", minHeight: 32 },
  gridColumnMenu: { width: COLUMN_WIDTH, height: 32 },
  change: { ...type.listCardTitle, color: colors.primary },
  columnLabel: { ...type.supporting, fontFamily: type.listCardTitle.fontFamily, color: colors.textPrimary },
  columnInactive: { color: colors.textSecondary, opacity: 0.6 },
  gridRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing[4] },
  gridSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.cardsBorder },
  // [Poignée de réordonnancement devant le nom (`rowHandle`, `rowHandleDots`) — retirée par la recette du 14/12/2026, constat g.]
  rowDragging: { zIndex: 1, opacity: 0.9, backgroundColor: colors.background },
  // Recette du 27/12/2026 (Hermann : « Augmenter la taille du texte du nom des séances ») : 15 semi-gras (titre des cartes de liste).
  // [12 semi-gras (`type.supporting`) — remplacé.]
  rowName: { ...type.listCardTitle, color: colors.textPrimary },
  rowMention: { ...type.supporting, fontSize: 10, lineHeight: 13, color: colors.textSecondary },
  point: { width: POINT_SIZE, height: POINT_SIZE, borderRadius: POINT_SIZE / 2, borderWidth: 1.5, borderColor: colors.cardsBorder },
  pointPlayed: { backgroundColor: colors.selection, borderColor: colors.selection },
  // Créneaux autres que celui de l'occurrence ouverte : grisés (D-536, point 4). [Opacité : choix technique, sans maquette.]
  pointMuted: { opacity: 0.3 },
  error: { ...type.label, color: colors.danger },
});

/**
 * J1.8 « Gestion des langues » (24/11/2026, choix « A » de Hermann : norme iOS) : roulette de l'heure d'un iPhone réglé sur
 * 12 heures — heures 1 à 12, minutes, AM / PM. `total` : minutes depuis minuit ; `onChange` reçoit la nouvelle valeur.
 */
export function twelveHourColumns(total: number, onChange: (minutes: number) => void) {
  const hour24 = Math.floor(total / 60);
  const minute = total % 60;
  const period = hour24 >= 12 ? 1 : 0;
  return [
    {
      values: TIME_HOURS_12,
      selected: hour24 % 12 === 0 ? 12 : hour24 % 12,
      onChange: (hour12: number) => onChange(((hour12 % 12) + period * 12) * 60 + minute),
      format: String,
      accessibilityLabel: tReminder.hours,
      testID: "planning-time-hours",
    },
    {
      values: TIME_MINUTES,
      selected: minute,
      onChange: (value: number) => onChange(hour24 * 60 + value),
      format: twoDigits,
      accessibilityLabel: tReminder.minutes,
      testID: "planning-time-minutes",
    },
    {
      values: TIME_PERIODS,
      selected: period,
      onChange: (value: number) => onChange(((hour24 % 12) + value * 12) * 60 + minute),
      format: (value: number) => tReminder.periodValues[value] ?? "",
      accessibilityLabel: tReminder.period,
      testID: "planning-time-period",
    },
  ];
}
