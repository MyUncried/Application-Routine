import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import { CommonActions } from "expo-router/react-navigation";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { databaseWriteVersion } from "@/shared/utils/writeVersion";
import { displayKey, displayMemory } from "@/features/planning/calendarMemory";

import { useCurrentDay } from "./useCurrentDay";
import Reanimated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ActionSheetIOS, Alert, Animated, Easing, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { addDays, formatLocalDate, type LocalDate, type Routine } from "@/domain/planning/Routine";
import {
  draftFromProgram,
  emptyProgramDraft,
  validateProgramDraft,
  type Program,
  type ProgramDraft,
} from "@/domain/programs/Program";
import { cycleAttachedRoutine, programMilestoneCalendar, resolveRoutineMilestones } from "@/domain/planning/routineMilestones";
import { addPhase, changePeriodMode, currentPeriods, duplicatePhaseNames, insertPhase, removalChoices, removePhase, resizePhase, terminatePhase, type FixedEndOption, type InsertSide, type MutationContext, type MutationRefusal, type MutationResult } from "@/domain/programs/phaseMutations";
import { cycleSpans, addCycle, cycleRemovalChoices, deloadDays, deloadPhaseIds, insertCycle, isCycleSetting, isLoadPhase, removeCycle } from "@/domain/programs/deloadCycles";
import { balancedSetting, computeProgramCalendar, computeProgramStructure, partialWeekGap, settingForDuration, settingForNewEnd, settingForNewStart, structureVersions, withNewVersion, type ProgramCalendar } from "@/domain/programs/programCalendar";
import { hasInsertedRest, initialCalendarSetting, isWeeklyPeriod, newProgramSetting, phasesDriveDuration, serializeCalendarSetting, type CalendarSetting, type CalendarVersion, type PeriodMode } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { ModalHeader } from "@/shared/ui/ModalHeaderActions";
import { useHostScreenFocused } from "@/shared/ui/useHostScreenFocused";
import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningPopover, PlanningWheel, PlanningWheelPopover, type PopoverAnchor } from "@/features/planning/PlanningWheelPopover";
import { CreateMenu } from "@/features/sessions/CreateMenu";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { strings } from "@/shared/i18n";
import { finalActionContentPadding } from "@/shared/ui/finalAction";
import { FloatingCreateButton, type FloatingCreateAnchor } from "@/shared/ui/FloatingCreateButton";
import { FLOATING_BOTTOM_GAP } from "@/shared/ui/floatingCreatePosition";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { CONTEXT_BAND_FADE_HEIGHT, ScreenShell } from "@/shared/ui/ScreenShell";
import { NativeSheetTop } from "@/shared/ui/SheetFixedTop";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { switchNudge } from "@/shared/ui/switchNudge";
import { colors, dimensions, layout, spacing, switchOffColors, type } from "@/shared/ui/tokens";

import {
  boundedEnd,
  DURATION_MAX,
  DURATION_MIN,
  durationCovering,
  durationEnd,
  periodDayCount,
  unitLabel,
  type DurationUnit,
  type PeriodDuration,
} from "./programPeriod";
import { OutsidePeriodDialog } from "./OutsidePeriodDialog";
import { DEFAULT_PHASE_THEME, phaseColorMap, phaseCycleRoles, phaseDarkColor } from "@/domain/programs/phaseThemes";
import { PHASE_THEME_LIST_HEIGHT, PhaseThemeDots, PhaseThemeList, themeName } from "./PhaseThemePicker";
import { CALENDAR_HEIGHT, CALENDAR_ZONE_HEIGHT, PeriodDrawer, UNIT_WHEEL_WIDTH, usePeriodCalendarWidth, WHEEL_HEIGHT } from "./PeriodDrawer";
import { PhaseCard, PhaseHeader, type PhaseItem, type PhaseTime } from "./ProgramPhases";
import { ProgramStructureCard, SEGMENT_ZONE, Segmented } from "./ProgramStructureCard";
import { planDuration, ProgramPlan, type PhaseMenuOption } from "./ProgramPlan";
import { buildDescriptivePlan } from "./planDescription";
import { buildProgramPlan, canShift, defaultPlanView, isDescriptiveView, openingDay, shiftWindow, windowFor, type PlanWindow, type ProgramPlanModel } from "./programPlanModel";
import { routineLevelsLine, routineRhythmText, routineSessionText, routineSessionsLine } from "./routineCardPresentation";
import { ProgramRoutineCard } from "./ProgramRoutineCard";
import type { LevelStart, RoutineLevelSummary } from "./RoutineLevelService";
import type { ProgramPlanView } from "@/domain/programs/ProgramRepository";
import { firstRealizedDates, type AgendaExecution } from "@/domain/planning/occurrenceExecutions";
import { routineOccurrences, type Occurrence } from "@/domain/planning/occurrences";
import { primeRoutineOpening } from "@/features/planning/routineOpeningRelay";
import { executedProjections, mergeAgendaExecutions } from "@/features/planning/agendaCards";
import { sessionsDurationLabel } from "@/features/planning/agendaFormat";
import { formatSpokenTime } from "@/features/planning/planningSummary";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import type { CatalogueCategoryRef, SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { ProgramSettingPhrase } from "./ProgramSettingPhrase";
import { CollisionDialog } from "@/features/planning/CollisionDialog";
import type { CollisionView } from "@/features/planning/PlanningService";
import { formatDayMonthYear, formatWeekdayDayMonthYear } from "./programPresentation";
import {
  programDraftStructure,
  releaseProgramDraftStructure,
  releaseRoutineLevelsDraft,
  requestProgramRoutineEdit,
  requestProgramSheet,
  routineLevelsDraft,
  seedPendingRoutineLevels,
  shareProgramDraftStructure,
  type AttachedRoutine,
  type ProgramRoutineChange,
} from "./programSheetRelay";
import { useProgramService } from "./ProgramServiceContext";
import { ProgramTerminationDialog } from "./ProgramCatalogue";
import type { ProgramDeletionMode, ProgramDeletionPlan, ProgramDraftScope, ProgramDraftState, ProgramEdit, ProgramService } from "./ProgramService";
import { PainConsentDialog } from "./PainConsentSheet";
import { FadeText, FadeView } from "@/shared/ui/Fade";
import {
  DELOAD_CYCLES_MAX,
  DELOAD_CYCLES_MIN,
  DELOAD_DEFAULT_CYCLES,
  DELOAD_DEFAULT_LOAD_PERIODS,
  DELOAD_LOAD_MAX,
  DELOAD_LOAD_MIN,
  BLOCKS_DEFAULT_PERIODS,
  BLOCKS_MAX_PERIODS,
  BLOCKS_MIN_PERIODS,
  blocksSetting,
  deloadSetting,
  mondayOnOrAfter,
  RECOVERY_DEFAULT_PERIODS,
  RECOVERY_MAX_PERIODS,
  RECOVERY_MIN_PERIODS,
  recoverySetting,
  TARGET_DATE_DEFAULT_WEEKS,
  targetDateSetting,
  type ProgramFormat,
} from "@/domain/programs/programFormats";
import { PainTrackingSymbol } from "./PainTrackingSymbol";
import { ProgramFormatHeader } from "./ProgramFormatHeader";
import { MOTION_FADE_MS } from "@/shared/ui/motion";

/**
 * Créer ou configurer un programme (CE-PROG-02 ; D-548, D-549, D-551 ; Figma « PROG — 13 » `12848:47314`) — modale iOS
 * (feuille native, comme la planification) au-dessus du catalogue.
 *
 * - En-tête : croix (fermer sans enregistrer), titre (« Créer un programme » ou « Modifier le programme », contre-recette du
 *   23/11/2026, m ; [« Nouveau programme » ou nom du programme — remplacé]), coche (D-499 : active quand
 *   le nom, la date de début et la date de fin sont renseignés et cohérents) qui enregistre.
 * - Zone de contexte Programmes : nom et objectif, modifiables d'un toucher.
 * - Période : « Du … au … » ; valeurs modifiables au format de la planification (`Pill`) et calendrier de la planification
 *   (`DateCalendar`, lot 5, 23/11/2026). [Dates bleues sans cadre, calendrier natif `UICalendarView` (D-563) — remplacés.]
 * - Planifications : routines rattachées (glisser à gauche : retirer du programme ; toucher : modifier la routine dans la
 *   planification, contre-recette du 23/11/2026, l), « + Planifier une séance », « Rattacher une routine existante ».
 * - Suivi de la douleur : interrupteur natif ; sans accord, la fenêtre de consentement (« PROG — 13b ») s'ouvre au centre, sur un
 *   voile gris, la modale restant ouverte (contre-recette du 23/11/2026, a). [Feuille native posée sur la modale — remplacée.]
 *
 * Recette du 23/11/2026 (p4-croix, Hermann : « La croix doit tout annuler ») : rattachements et retraits restent dans la modale
 * jusqu'à la coche ; la croix, ou la fermeture de la feuille par le geste, supprime les routines planifiées depuis la modale et
 * le programme enregistré pour les planifier (`ProgramService.discardModalWork`). Un nouveau programme est toujours enregistré
 * avant « + Planifier une séance » (la routine doit désigner un programme existant) ; « Rattacher… » ne l'enregistre plus.
 * [Interprétations techniques du 21/11/2026 — rattachement, retrait et planification appliqués aussitôt, croix limitée aux
 * champs du programme — remplacées.] L'accord au suivi de la douleur, valable pour toute l'application, n'est pas annulé.
 */

const t = strings.programs.sheet;
const ROW_ACTION_WIDTH = 90;
const DURATION_COUNTS = Array.from({ length: DURATION_MAX - DURATION_MIN + 1 }, (_, index) => DURATION_MIN + index);
/** [Interprétation] « pendant » choisi sans fin connue : 1 jour (borne basse de D-543). */
const DEFAULT_DURATION: PeriodDuration = { unit: "DAY", count: DURATION_MIN };
const tp = strings.programs.period;
/** Roue de la durée, seconde colonne : 0 = jours, 1 = semaines (D-633). */
// Hermann, 18/12/2026 (« Veux-tu ajouter l'unité « mois » à la roulette de la durée du programme ? » — « Oui ») : jours | semaines |
// mois. [Jours | semaines — remplacé.]
const WHEEL_UNIT_ORDER: readonly DurationUnit[] = ["DAY", "WEEK", "MONTH"];
const WHEEL_UNITS = [0, 1, 2];
/**
 * Lot 3 (A-E1 : « en création, actif dès qu'il y a un nom ») : période par défaut d'un nouveau programme — à partir d'aujourd'hui,
 * 4 semaines. [Choix fait pendant le développement (C8), à confirmer : CE-PROG-02-C prévoit une période par défaut sans la
 * fixer.]
 */
const DEFAULT_WEEKS = 4;

/** D-704, Cycles avec allègement : structure de départ (PROG 13j : 3 cycles, charge de 3 périodes suivie d'une période allégée). */
function deloadCreationSetting(start: LocalDate): CalendarSetting {
  return balancedSetting(deloadSetting(newProgramSetting(DEFAULT_WEEKS * 7), DELOAD_DEFAULT_CYCLES, DELOAD_DEFAULT_LOAD_PERIODS, deloadNames, freshPhaseId), start);
}

/** D-704 (20/12/2026) : Objectif date — échéance par défaut, 16 semaines après le début (PROG 13l) [interprétation]. */
function defaultDeadline(start: LocalDate): LocalDate {
  return addDays(start, TARGET_DATE_DEFAULT_WEEKS * 7 - 1);
}

/** D-704 (20/12/2026) : structure de départ d'un format (Reprise : 6 périodes ; Blocs : 9 ; Objectif date : échéance par défaut). */
function formatCreationSetting(format: ProgramFormat | undefined, start: LocalDate): CalendarSetting {
  const base = newProgramSetting(DEFAULT_WEEKS * 7);
  switch (format) {
    case "DELOAD":
      return deloadCreationSetting(start);
    case "RECOVERY":
      return balancedSetting(recoverySetting(base, RECOVERY_DEFAULT_PERIODS, recoveryNames, freshPhaseId), start);
    case "BLOCKS":
      return balancedSetting(blocksSetting(base, BLOCKS_DEFAULT_PERIODS, blocksNames, freshPhaseId), start);
    case "TARGET_DATE":
      return targetDateSetting(base, start, defaultDeadline(start), tn.targetDateNames, freshPhaseId);
    default:
      return base;
  }
}

/**
 * D-701 (20/12/2026, Hermann : « par défaut aujourd'hui si c'est un lundi, sinon le lundi suivant ») : en hebdomadaire (défaut), le
 * programme créé commence un lundi. [Aujourd'hui — remplacé.]
 */
function creationDraft(today: LocalDate): ProgramDraft {
  const start = mondayOnOrAfter(today);
  return { ...emptyProgramDraft(), startDate: start, endDate: addDays(start, DEFAULT_WEEKS * 7 - 1) };
}

/**
 * Lot 2 (D-635 ; O1, A-E3) : créneaux à venir que la coche retirera. Période raccourcie : « N créneaux seront supprimés » (D-543,
 * O1) ; sinon, créneaux déjà hors période (A-E3) : « Ajuster les dates » / « Annuler ». [D-543 : fin avancée seulement — remplacé.]
 */
type Shortening = { readonly count: number; readonly shortened: boolean };

/** D-696 (13/12/2026) : la copie a sa propre feuille (`ProgramCopySheet`). [`duplicateOf` : copie ouverte ici — remplacé.] */
/** D-704 : `format` — création ouverte depuis la page « Nouveau programme » (carte de création du format). */
type Params = { readonly programId?: string; readonly format?: ProgramFormat };
type PeriodRow = "START" | "DURATION" | "END" | "PERIOD" | "THEME" | "CYCLES" | "LOAD" | "SPAN";
/** D-704, Cycles avec décharge : valeurs des roulettes (interprétation, 19/12/2026). */
const DELOAD_CYCLE_VALUES = Array.from({ length: DELOAD_CYCLES_MAX - DELOAD_CYCLES_MIN + 1 }, (_, index) => DELOAD_CYCLES_MIN + index);
const DELOAD_LOAD_VALUES = Array.from({ length: DELOAD_LOAD_MAX - DELOAD_LOAD_MIN + 1 }, (_, index) => DELOAD_LOAD_MIN + index);
const tn = strings.programs.newProgram;
const deloadNames = { load: (n: number) => fillTemplate(tn.loadPhase, { n: String(n) }), deload: (n: number) => fillTemplate(tn.deloadPhase, { n: String(n) }) };
const recoveryNames = [tn.recoveryNames[0], tn.recoveryNames[1], tn.recoveryNames[2]] as const;
const blocksNames = [tn.blocksNames[0], tn.blocksNames[1], tn.blocksNames[2]] as const;
/** D-704 (20/12/2026) : roulette « Durée » de Reprise et de Blocs, en périodes. */
const RECOVERY_SPAN_VALUES = Array.from({ length: RECOVERY_MAX_PERIODS - RECOVERY_MIN_PERIODS + 1 }, (_, index) => RECOVERY_MIN_PERIODS + index);
const BLOCKS_SPAN_VALUES = Array.from({ length: BLOCKS_MAX_PERIODS - BLOCKS_MIN_PERIODS + 1 }, (_, index) => BLOCKS_MIN_PERIODS + index);
/** D-701 : roulette des lundis du Début, 52 semaines avant et 104 après la référence [interprétation]. */
const MONDAYS_BEFORE = 52;
const MONDAYS_AFTER = 104;
/** D-701 : durée d'une période personnalisée, de 1 à 60 jours (roulette « N jours »). */
const PERIOD_DAY_VALUES = Array.from({ length: 60 }, (_, index) => index + 1);

export function ProgramSheetScreen({ params }: { readonly params: Params }) {
  const router = useRouter();
  const navigation = useNavigation();
  // Recette du 21/12/2026, points 208 et 209 (Hermann : « rattacher une routine existante, sélectionne des routines > appuyer sur valider,
  // puis rapidement après annuler le programme : on retourne sur la page nouveau programme, la page est figée, le bouton flottant est par
  // dessus la page, il est actif mais ne génère aucune action ») : fermer l'écran pendant que la feuille de Rattacher ou de la
  // planification se referme encore laissait l'écran natif affiché, vide et inerte. La fermeture attend la fin de la transition de retour
  // (`useHostScreenFocused`, même cause que la recette du 26/11/2026).
  const hostSettled = useHostScreenFocused();
  const pendingExitRef = useRef<(() => void) | null>(null);
  // D-704 : créé depuis un format, l'écran et la page « Nouveau programme » se ferment (retour au catalogue). Recette du 22/12/2026
  // (Hermann : « Il faut conserver le fondu » ; « je ne veux rien voir de l'écran du format des programmes lorsque je ferme l'écran des
  // programmes. Rien. Juste la page des catalogues. ») : la page « Nouveau programme » devient transparente et se ferme en fondu avec
  // l'écran (paramètre `closeFade`, lu par ses options et par la page) ; fermeture à l'image suivante, une fois les animations posées.
  const closeScreen = () => {
    if (creationFormat === null) {
      router.back();
      return;
    }
    const host = navigation.getState()?.routes.find((route) => route.name === "program-new");
    if (host !== undefined) navigation.dispatch({ ...CommonActions.setParams({ closeFade: "1" }), source: host.key });
    navigation.setOptions({ animation: "fade" });
    requestAnimationFrame(() => router.dismiss(2));
  };
  const exitWhenSettled = (exit: () => void) => {
    if (hostSettled) exit();
    else pendingExitRef.current = exit;
  };
  useEffect(() => {
    if (!hostSettled || pendingExitRef.current === null) return;
    const exit = pendingExitRef.current;
    pendingExitRef.current = null;
    exit();
  }, [hostSettled]);
  const programs = useProgramService();
  /*
   * Règle « Affichage en un temps » (Hermann, 27/12/2026 : « Là aussi des problème d'affichage de la page. Ne peux tu pas appliquer des
   * principes d'affichage et des tests automatiques sur ce sujet ? » ; décision du même jour sur le Calendrier : « quand les données sont
   * en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés
   * ensuite ») : ouverture déjà affichée de ce programme, gardée tant qu'aucune écriture n'a eu lieu, le même jour (programme, versions,
   * vue, routines, catalogue des séances et brouillon de l'édition vide, calculé avant l'affichage comme toujours). L'écran démarre
   * dessus, complet au premier rendu, sans relire ni recalculer. [Chaque ouverture lisait et calculait tout, puis s'affichait en trois
   * temps (vidéo du 27/12/2026, 19:08) — remplacé.]
   */
  const [opening] = useState(() => (params.programId === undefined ? undefined : openingFromMemory(programs, params.programId)));
  const [openVersion] = useState(() => databaseWriteVersion());
  const [draft, setDraft] = useState<ProgramDraft | null>(() => {
    if (params.programId !== undefined) return opening === undefined ? null : draftFromProgram(opening.entry.program);
    // Hermann, 24/12/2026 : format enregistré avec le programme (carte du catalogue).
    const base = { ...creationDraft(programs.today()), ...(params.format === undefined ? {} : { format: params.format }) };
    if (params.format === undefined || params.format === "FREE" || base.startDate === null) return base;
    // D-704 : formats à phases — fin calculée par la structure de départ ; Objectif date : fin fixe (l'échéance), non désactivable.
    const start = base.startDate;
    const initial = formatCreationSetting(params.format, start);
    return {
      ...base,
      endDate: computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting: initial }]).end,
      ...(params.format === "TARGET_DATE" ? { endFixed: true } : {}),
    };
  });
  // Programme enregistré (configuration, ou nouveau programme enregistré avant de planifier) ; `null` : création.
  const [stored, setStored] = useState<Program | null>(opening?.entry.program ?? null);
  // Routines rattachées enregistrées ; retraits et rattachements de la modale, écrits à la coche (p4-croix).
  const [routines, setRoutines] = useState<readonly Routine[]>(opening?.entry.routines ?? EMPTY_ROUTINES);
  const [attaching, setAttaching] = useState<readonly AttachedRoutine[]>([]);
  const [detaching, setDetaching] = useState<ReadonlySet<string>>(() => new Set());
  /*
   * Recette du 26/12/2026, test 764 (Hermann : « Après la suppression ou la terminaison d'une routine, le bouton enregistrer n'apparaît
   * pas. Appuyer sur la croix Annuler n'annule pas la suppression ou la terminaison. ») : routines supprimées ou terminées dans le
   * brouillon, écrites par « Enregistrer » ; la croix les oublie. [Suppression écrite dès la confirmation — remplacé.]
   */
  const [deleting, setDeleting] = useState<ReadonlySet<string>>(() => new Set());
  // Travail à défaire si la modale est fermée sans la coche : programme enregistré pour planifier, routines planifiées.
  const createdProgramRef = useRef<string | null>(null);
  const committedRef = useRef(false);
  /**
   * D-716, complément du 26/12/2026 (registre c5f9fc6df ; Hermann : « Planification ouverte depuis un programme : sa coche n'écrit
   * rien, elle valide dans le brouillon du programme, paliers compris. Seul « Enregistrer » du programme écrit tout, en une
   * transaction. La croix du programme abandonne tout. ») : routines planifiées, modifiées ou rattachées depuis cet écran, telles
   * qu'elles seront, avec leurs paliers ; écrites par « Enregistrer » (`commitEdit`), oubliées par « Abandonner ».
   * [Routines et paliers écrits par la planification, instantanés pris au chargement (18/12/2026) ou au rattachement (25/12/2026, M)
   * et rétablis par la croix ; routine planifiée depuis le programme supprimée par la croix (p4-croix) — remplacé.]
   */
  const [routineChanges, setRoutineChanges] = useState<ReadonlyMap<string, ProgramRoutineChange>>(new Map());
  const keepRoutineChange = useCallback((change: ProgramRoutineChange) => {
    setRoutineChanges((current) => new Map(current).set(change.routineId, change));
  }, []);
  /*
   * D-727 (29/12/2026) : fenêtre Paliers ouverte depuis la carte de la routine — au retour, les paliers validés par sa coche rejoignent
   * le brouillon du programme (D-716 : écrits par « Enregistrer », oubliés par « Abandonner ») ; une routine sans autre modification
   * n'est pas réécrite (`draft` nul) ; la croix de la fenêtre ne laisse rien.
   */
  const levelsReturnRef = useRef<{ readonly routineId: string; readonly routine: Routine } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const opened = levelsReturnRef.current;
      if (opened === null) return;
      levelsReturnRef.current = null;
      const matrix = routineLevelsDraft(opened.routineId)?.pending ?? null;
      releaseRoutineLevelsDraft();
      if (matrix === null) return;
      const levels = {
        ...matrix,
        levels: matrix.levels.map((level) => ({ ...level, routineId: opened.routineId })),
        parameters: matrix.parameters.map((parameter) => ({ ...parameter, routineId: opened.routineId })),
      };
      setRoutineChanges((current) => {
        const change = current.get(opened.routineId);
        return new Map(current).set(
          opened.routineId,
          change !== undefined ? { ...change, levels } : { routineId: opened.routineId, isNew: false, draft: null, routine: opened.routine, levels, keptCollisions: [] },
        );
      });
    }, []),
  );
  const dropRoutineChange = (routineId: string) =>
    setRoutineChanges((current) => {
      if (!current.has(routineId)) return current;
      const next = new Map(current);
      next.delete(routineId);
      return next;
    });
  const programsRef = useRef(programs);
  useEffect(() => {
    programsRef.current = programs;
  }, [programs]);
  // Croix : seul le programme enregistré pour planifier ou rattacher (nouveau programme) reste à supprimer.
  useEffect(
    () => () => {
      if (committedRef.current) return;
      const programToDelete = createdProgramRef.current;
      if (programToDelete === null) return;
      void programsRef.current.discardModalWork([], programToDelete).catch((error: unknown) => {
        console.error("Le travail de la modale du programme n'a pas pu être annulé.", error);
      });
    },
    [],
  );
  // Lot 3 (D-673) : carte unique de la période, ouverte depuis la zone de contexte ; ligne dont le calendrier (ou la roue) est
  // affiché. Recette du 12/12/2026 : la carte est présentée en modale (voir `PlanningPopover` plus bas).
  // D-704 : format choisi sur la page « Nouveau programme » (création seulement) ; la carte de création s'ouvre aussitôt.
  const creationFormat: ProgramFormat | null = params.programId === undefined ? (params.format ?? null) : null;
  const [cardOpen, setCardOpen] = useState(creationFormat !== null);
  // Recette du 20/12/2026 : depuis un format, l'écran du programme reste invisible (la carte est posée sur la page des formats)
  // jusqu'à la validation de la carte, puis apparaît en fondu.
  const [screenShown, setScreenShown] = useState(creationFormat === null);
  const cardRow = creationFormat !== null ? styles.formatCardRow : null;
  const [deloadShape, setDeloadShape] = useState({ cycles: DELOAD_DEFAULT_CYCLES, load: DELOAD_DEFAULT_LOAD_PERIODS });
  // D-704 (20/12/2026) : « Durée » de Reprise et de Blocs, en périodes.
  const [formatSpan, setFormatSpan] = useState(creationFormat === "BLOCKS" ? BLOCKS_DEFAULT_PERIODS : RECOVERY_DEFAULT_PERIODS);
  const [selectedRow, setSelectedRow] = useState<PeriodRow | null>(null);
  /**
   * Recette du 15/12/2026 (Hermann : « Quand les modales de la durée du programme et de la structure des repos s'ouvrent, elle
   * doivent s'ouvrir avec toutes les ligne repliées, et dans un second temps la ligne sélectionnée s'ouvre ») : ligne touchée
   * dépliée une fois la modale affichée (`onShow`). [Ligne dépliée dès l'ouverture — remplacé.]
   */
  const pendingRowRef = useRef<PeriodRow | null>(null);
  /** D-701 : raison d'un changement de période refusé, à la place de l'explication grise. */
  const [periodReason, setPeriodReason] = useState<string | null>(null);
  /**
   * Recette du 12/12/2026 (Hermann : « Aucun des paramètres modifiés dans la modale ne doivent changer le statut du bouton tant que la
   * modale n'est pas fermée. Lorsqu'elle l'est le bouton peut changer de statut et réouvrir la modale fait apparaître les choix déjà
   * validés, pas encore enregistrés ») : état d'« Enregistrer » relevé à l'ouverture de la modale de la période, affiché tant qu'elle est
   * ouverte. Les choix s'appliquent au brouillon dès qu'ils sont faits (la modale rouverte les montre).
   */
  const [canSaveAtOpen, setCanSaveAtOpen] = useState(false);
  /** Modale des dates : brouillon et réglage à son ouverture, rétablis par la croix (Hermann, 18/12/2026). */
  const cardSnapshotRef = useRef<{ draft: ProgramDraft | null; setting: CalendarSetting | null; selectedPhaseId: string | null; selectedRoutineId: string | null } | null>(null);
  // D-690 : sélecteur de structure ouvert (carte centrée, comme la carte de la période).
  const [structureOpen, setStructureOpen] = useState(false);
  const [wheelUnit, setWheelUnit] = useState<DurationUnit>("WEEK");
  const [menuOpen, setMenuOpen] = useState(false);
  /**
   * Lot 3 (D-633, D-670 P1) : réglage temporel en cours (périodes, repos, durée prescrite L). L fixe la fin, calculée par le
   * calendrier du domaine (intégré : début + L − 1 ; inséré : L-ième jour d'entraînement). `null` : pas encore chargé.
   */
  const [setting, setSetting] = useState<CalendarSetting | null>(() =>
    params.programId === undefined ? formatCreationSetting(params.format, mondayOnOrAfter(programs.today())) : (opening?.entry.setting ?? null),
  );
  const [storedSetting, setStoredSetting] = useState<CalendarSetting | null>(opening?.entry.setting ?? null);
  const [versions, setVersions] = useState<readonly CalendarVersion[]>(opening?.entry.versions ?? EMPTY_VERSIONS);
  // Lot 3 (D-633, D-670) : phase sélectionnée (sa carte s'affiche) ; roue de sa durée (périodes, appliquée à la fermeture).
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);
  // Lot 4 (D-672) : plan du programme — données de l'Agenda sur la période, vue et plage, sélection (routine, jour du calendrier).
  const sessionService = useContext(SessionServiceContext);
  // Jour courant relu au premier plan et à minuit (PERF-PROGRAMMES, 27/12/2026) : `today()` lu à chaque rendu avant la compilation de
  // l'écran par le React Compiler, jamais figé. [`programs.today()` dans le rendu — remplacé.]
  const todayOf = useCallback(() => programs.today(), [programs]);
  const currentDay = useCurrentDay(todayOf);
  const [projections, setProjections] = useState<ReadonlyMap<string, SessionCatalogueProjection>>(opening?.entry.projections ?? EMPTY_PROJECTIONS);
  // Affichage en un temps (27/12/2026) : catalogue des séances lu (prêt, vide ou en échec) — l'écran l'attend pour s'afficher.
  const [catalogueSettled, setCatalogueSettled] = useState(opening !== undefined);
  const markCatalogueSettled = useCallback(() => setCatalogueSettled(true), []);
  const [planReload, setPlanReload] = useState(0);
  const [planWindow, setPlanWindow] = useState<PlanWindow | null>(null);
  const [storedPlanView, setStoredPlanView] = useState<ProgramPlanView | null | undefined>(opening === undefined ? undefined : opening.entry.planView);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<LocalDate | null>(null);
  const [phaseWheel, setPhaseWheel] = useState<{ readonly anchor: PopoverAnchor; readonly id: string; readonly periods: number } | null>(null);
  const [phaseNotice, setPhaseNotice] = useState<string | null>(null);
  // « Terminer la phase » qui avance la fin : créneaux à retirer, confirmés comme un raccourcissement (D-543).
  const [terminateConfirm, setTerminateConfirm] = useState<{ readonly setting: CalendarSetting; readonly count: number } | null>(null);
  const phaseSeqRef = useRef(0);
  const phaseDurationRef = useRef<View>(null);
  const [floatingAnchor, setFloatingAnchor] = useState<FloatingCreateAnchor | null>(null);
  const actionZone = usePrimaryActionZone();
  const insets = useSafeAreaInsets();
  // Recette du 12/12/2026 : largeur imposée aux calendriers de la carte de la période (largeur intérieure du panneau de la modale).
  const calendarWidth = usePeriodCalendarWidth();
  const [shortening, setShortening] = useState<Shortening | null>(null);
  // Recette du lot 2 (11/12/2026, B24, Hermann : « Il faut un message de confirmation ») : routine dont « Retirer » attend la
  // confirmation. [Glisser puis la coche, sans fenêtre — remplacé.]
  const [detachAsked, setDetachAsked] = useState<{ readonly id: string; readonly name: string } | null>(null);
  // Lot 2b (B09, B12, B15) : collisions créées par l'extension de la période, présentées à la coche.
  const [periodCollisions, setPeriodCollisions] = useState<{ readonly view: CollisionView; readonly adjustment: Shortening } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [swipeLocked, setSwipeLocked] = useState(false);
  const [consentAsked, setConsentAsked] = useState(false);
  const formRef = useRef<ScrollView>(null);
  // Liste et tableau (D-692) : position du plan dans la page, et position visée en attente de cette mesure.
  const planY = useRef<number | null>(null);
  const pendingPlanAnchor = useRef<{ readonly y: number; readonly top: number } | null>(null);
  // Vue changée au contrôle (Hermann, 13/12/2026) : la position verticale de la page ne bouge plus ; seule l'ouverture de l'écran positionne.
  const planViewChanged = useRef(false);
  // Éléments figés du plan (Hermann, 13/12/2026) : défilement de la page, suivi nativement, et haut du plan dans la page.
  const [pageScrollY] = useState(() => new Animated.Value(0));
  // Recette du 18/12/2026 (constat d, Hermann) : frise au jour, phase touchée, clavier ouvert — la carte et le plan montent et descendent
  // avec le clavier, dans le même mouvement, pour que le champ reste visible. Pendant la saisie du nom de la phase, le point où le plan se
  // fige recule de la hauteur du clavier, dans l'animation du clavier : le plan défile avec la carte au lieu de la recouvrir.
  const [keyboardLift] = useState(() => new Animated.Value(0));
  const [stickyScrollY] = useState(() => Animated.subtract(pageScrollY, keyboardLift));
  const phaseNameFocused = useRef(false);
  // Recette du 19/12/2026 (vidéo de Hermann, 01:00 : le champ Nom passe encore sous le plan) : l'événement « focus » arrive en JS après
  // l'annonce du clavier, le recul n'était jamais déclenché. Le toucher du champ (avant le clavier) le décide ; un focus tardif le
  // rattrape. [Décision au seul focus — remplacé.]
  const phaseNameTouchedAt = useRef(0);
  const keyboardShown = useRef<number | null>(null);
  const liftKeyboard = useRef<(toValue: number, duration: number) => void>(() => undefined);
  useEffect(() => {
    if (Platform.OS !== "ios") return undefined;
    const move = (toValue: number, duration: number) =>
      Animated.timing(keyboardLift, { toValue, duration: duration > 0 ? duration : 250, easing: Easing.bezier(0.17, 0.59, 0.4, 0.77), useNativeDriver: true }).start();
    liftKeyboard.current = move;
    const shown = Keyboard.addListener("keyboardWillShow", (event) => {
      keyboardShown.current = event.endCoordinates.height;
      if (phaseNameFocused.current || Date.now() - phaseNameTouchedAt.current < 1500) move(event.endCoordinates.height, event.duration);
    });
    const hidden = Keyboard.addListener("keyboardWillHide", (event) => {
      keyboardShown.current = null;
      move(0, event.duration);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [keyboardLift]);
  // Position et dimensions de la page. Changement de vue après un défilement figé (Hermann, 13/12/2026 : « problème d'affichage du
  // calendrier ... dès qu'on arrive sur la vue calendrier à partir d'une vue qui a défilé avec une zone figée ») : la page raccourcit
  // sans événement de défilement, la position mémorisée du figé reste celle de l'ancienne vue. La position est ramenée dans la page, et
  // la valeur animée avec elle ; sinon, elle est inchangée (changement de vue sans déplacement vertical, 13/12/2026).
  const pageMetrics = useRef({ y: 0, content: 0, viewport: 0 });
  const onPageScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    pageMetrics.current.y = event.nativeEvent.contentOffset.y;
  };
  const clampPageScroll = () => {
    const { y, content, viewport } = pageMetrics.current;
    if (content <= 0 || viewport <= 0) return;
    const max = Math.max(0, content - viewport);
    if (y <= max + 0.5) return;
    pageMetrics.current.y = max;
    pageScrollY.setValue(max);
    formRef.current?.scrollTo({ y: max, animated: false });
  };
  const [planTop, setPlanTop] = useState<number | null>(null);
  // Hermann, 19/12/2026 (« Tu as bloqué le défilement vertical jusqu'au contrôle segmenté ») : hauteur visible de la page, pour que le
  // défilement atteigne toujours le point où le plan se fige (ligne du contrôle segmenté en haut), même quand le contenu tient à l'écran.
  // [— remplacé le 25/12/2026 (Hermann : « Le contenu de l'écran ne doit pas défiler si tout le contenu tient sur l'écran ») : seulement
  // quand le contenu dépasse la hauteur visible (`contentFits`).]
  const [pageViewport, setPageViewport] = useState(0);
  // Hermann, 19/12/2026 (vidéo : « quand tout tient on n'a pas besoin de ce rebond ») : contenu réduit à sa hauteur minimale (tout tient
  // sous le plan figé) → aucun rebond de la page.
  const pageMinHeight = useRef<number | null>(null);
  const [pageFits, setPageFits] = useState(false);
  /*
   * Recette du 25/12/2026, L (Hermann : « Le contenu de l'écran ne doit pas défiler si tout le contenu tient sur l'écran ») : bas naturel
   * du contenu (repère posé après le dernier élément) ; tout tient dans la hauteur visible → ni défilement, ni rebond, ni hauteur
   * minimale. [19/12/2026 : défilement jusqu'au plan figé même quand le contenu tient à l'écran — remplacé le 25/12/2026.]
   */
  const [contentBottom, setContentBottom] = useState<number | null>(null);
  // D-565 (recette du 23/11/2026, constat f) : verrou posé tout de suite sur la vue native (comme l'Agenda) ; sinon la liste prenait
  // le geste et l'annulait — la routine revenait à sa position précédente (« rebond »).
  const lockList = useCallback((locked: boolean) => {
    const form = formRef.current;
    try {
      if (form !== null) form.setNativeProps({ scrollEnabled: !locked });
    } catch {
      // Vue native indisponible (tests, démontage) : l'état de l'écran suffit.
    }
    setSwipeLocked(locked);
  }, []);
  const savingRef = useRef(false);
  /** Lot 1 (T3) : empreinte de la dernière projection ; `null` : aucune. */
  const fingerprintRef = useRef<{ readonly value: string; readonly routineIds: readonly string[] } | null>(null);
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);
  /**
   * Recette du lot 2 (11/12/2026, l2-raccourcir — Hermann : « Cela me va ») : période déjà acceptée dans la modale (enregistrée,
   * étendue, ou raccourcie puis confirmée). Un raccourcissement par rapport à elle ouvre « N créneaux seront supprimés » dès la
   * fermeture du calendrier ou de la roulette ; « Annuler » rend cette période, « Confirmer » l'accepte et la coche enregistre
   * sans redemander. Rien n'est écrit avant la coche (p4-croix). [Confirmation à la coche — remplacée.]
   */
  const acceptedRef = useRef<{ readonly start: LocalDate; readonly end: LocalDate; readonly duration: PeriodDuration } | null>(null);
  const confirmedRef = useRef<{ readonly start: LocalDate; readonly end: LocalDate } | null>(null);
  const [periodCheck, setPeriodCheck] = useState<number | null>(null);
  const draftStart = draft?.startDate ?? null;
  const draftEnd = draft?.endDate ?? null;
  // D-633 : durée affichée en semaines si elle en est un nombre entier, sinon en jours.
  // D-703 (« Semaine partielle ») : en hebdomadaire, quand les phases font la durée, semaines du calendrier touchées (la semaine partielle
  // compte comme une semaine), comme les cadres des phases.
  const duration: PeriodDuration = useMemo(
    () =>
      draftStart !== null && draftEnd !== null && setting !== null && setting.prescribedDays >= 1
        ? isWeeklyPeriod(setting) && phasesDriveDuration(setting)
          ? { unit: "WEEK", count: Math.ceil((setting.prescribedDays + partialWeekGap(setting, draftStart)) / 7) }
          : durationOfDays(setting.prescribedDays)
        : DEFAULT_DURATION,
    [draftStart, draftEnd, setting],
  );
  // Recette du lot 2 (l2-raccourcir) : la question du raccourcissement s'ouvre à la fermeture du calendrier ou de la roue.
  // Recette du 12/12/2026 : à la fermeture de la modale de la période.
  const pickerOpen = cardOpen;
  useEffect(() => {
    if (pickerOpen || periodCheck !== null || stored === null || draftStart === null || draftEnd === null) return undefined;
    const accepted = acceptedRef.current ?? { start: stored.startDate, end: stored.endDate, duration };
    if (draftStart <= accepted.start && draftEnd >= accepted.end) {
      acceptedRef.current = { start: draftStart, end: draftEnd, duration };
      return undefined;
    }
    let cancelled = false;
    const kept = routines.filter((routine) => !detaching.has(routine.id)).map((routine) => routine.id);
    const reconfirmed = attaching.filter((item) => item.period.start !== draftStart || item.period.end !== draftEnd).map((item) => item.routine.id);
    programs.periodAdjustment([...kept, ...reconfirmed], { start: stored.startDate, end: stored.endDate }, { start: draftStart, end: draftEnd }).then(
      (adjustment) => {
        if (cancelled) return;
        if (adjustment.shortened && adjustment.count > 0) setPeriodCheck(adjustment.count);
        else acceptedRef.current = { start: draftStart, end: draftEnd, duration };
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [programs, pickerOpen, periodCheck, stored, draftStart, draftEnd, duration, routines, detaching, attaching]);

  // Chargement : configuration (programme existant). [Ou copie (Dupliquer, décision de Hermann du 21/11/2026) — remplacé par D-696.]
  useEffect(() => {
    let cancelled = false;
    const source = params.programId;
    // Affichage en un temps (27/12/2026) : ouverture reprise de la mémoire — programme et versions déjà là, rien à relire.
    if (source === undefined || opening !== undefined) return undefined;
    Promise.all([programs.getProgram(source), programs.calendarVersions(source)]).then(
      ([program, loaded]) => {
        if (cancelled) return;
        if (program === null) {
          routerRef.current.back();
          return;
        }
        const last = loaded[loaded.length - 1]?.setting ?? initialCalendarSetting(1);
        setStored(program);
        setDraft(draftFromProgram(program));
        setVersions(loaded);
        setStoredSetting(last);
        // [Copie (« Dupliquer ») : le rythme (périodes, repos, phases) était repris, sans les dates (choix du lot 3, C17) — remplacé par
        // D-696.]
        setSetting(last);
      },
      () => routerRef.current.back(),
    );
    return () => {
      cancelled = true;
    };
  }, [params.programId, programs, opening]);

  const storedId = stored?.id ?? null;
  // Recette du 15/12/2026, point 101 : structure du brouillon retirée quand la modale se ferme.
  useEffect(() => (storedId === null ? undefined : () => releaseProgramDraftStructure(storedId)), [storedId]);
  const loadRoutines = useCallback(() => {
    if (storedId === null) {
      setRoutines([]);
      return;
    }
    programs.routinesOf(storedId).then(
      (list) => setRoutines(list),
      () => undefined,
    );
  }, [programs, storedId]);
  // Contre-recette du 23/11/2026 (l) : une routine rattachée dans la modale (pas encore enregistrée dans le programme) peut avoir
  // été modifiée depuis sa ligne ; elle est relue au retour (supprimée entre-temps : retirée de la liste).
  const attachingRef = useRef(attaching);
  useEffect(() => {
    attachingRef.current = attaching;
  }, [attaching]);
  const refreshAttaching = useCallback(() => {
    const requested = new Set(attachingRef.current.map((item) => item.routine.id));
    if (requested.size === 0) return;
    programs.routinesByIds([...requested]).then(
      (list) => {
        const fresh = new Map(list.map((routine) => [routine.id, routine]));
        setAttaching((current) =>
          current.flatMap((item) => {
            if (!requested.has(item.routine.id)) return [item];
            const routine = fresh.get(item.routine.id);
            return routine === undefined ? [] : [{ ...item, routine }];
          }),
        );
      },
      () => undefined,
    );
  }, [programs]);
  // Recette du 25/12/2026, L (« l'écran est tronqué, on ne voit plus les phases en entier, le control segmenté coupe les vues ») : la page
  // n'ajuste sa réserve au clavier que lorsqu'elle est au premier plan. Sous une feuille (Planifier, Paliers), le clavier de la feuille
  // la faisait défiler de sa hauteur (primitive iOS : clavier « ouvert pour une autre raison »), sans retour à la fermeture (classe D).
  const [pageFocused, setPageFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setPageFocused(true);
      return () => setPageFocused(false);
    }, []),
  );
  // Retour de la planification ou de « Rattacher… » : la liste est relue.
  // Performance des listes (règle permanente, décision de Hermann du 27/12/2026, règle 4 : « Un retour au premier plan ne relit que si
  // une écriture a eu lieu depuis la dernière lecture ») : routines et brouillon relus seulement après une écriture en base (version des
  // écritures) ; sans suivi des écritures (doubles de test), relus à chaque retour comme avant. [Relus à chaque retour — remplacé.]
  // `undefined` : jamais lu ; `null` : écritures non suivies.
  // Jour dans la clé : un retour au premier plan un autre jour relit aussi (le brouillon dépend de la date du jour), comme avant.
  // Affichage en un temps (27/12/2026) : ouverture reprise de la mémoire — routines lues à cette version, ce jour : rien à relire.
  const focusReadRef = useRef<{ readonly version: number | null; readonly storedId: string | null; readonly day: LocalDate } | undefined>(
    opening === undefined ? undefined : { version: opening.version, storedId: opening.entry.program.id, day: opening.day },
  );
  useFocusEffect(
    useCallback(() => {
      const version = databaseWriteVersion();
      const day = programs.today();
      const previous = focusReadRef.current;
      const written = previous !== undefined && (version === null || previous.version !== version || previous.day !== day);
      if (previous !== undefined && !written && previous.storedId === storedId) return;
      focusReadRef.current = { version, storedId, day };
      loadRoutines();
      refreshAttaching();
      // Vidéo du 27/12/2026, 19:00 : état actif / terminé des routines lu en arrière-plan (gardé jusqu'à la prochaine écriture) — la
      // planification d'une routine terminée s'ouvre d'emblée en « Routine terminée ».
      if (storedId !== null) programs.prefetchRoutineActivity?.();
      // Brouillon : recalculé au retour seulement après une écriture (le premier calcul suit le chargement du programme).
      if (written) setPlanReload((count) => count + 1);
    }, [loadRoutines, refreshAttaching, storedId, programs]),
  );
  // Lot 4 (D-672) : vue mémorisée du programme (aucune : vue par défaut de D-633).
  useEffect(() => {
    // Affichage en un temps (27/12/2026) : vue reprise de la mémoire avec l'ouverture.
    if (storedId === null || opening?.entry.program.id === storedId) return;
    let live = true;
    programs.planView(storedId).then(
      (view) => {
        if (live) setStoredPlanView(view);
      },
      () => {
        if (live) setStoredPlanView(null);
      },
    );
    return () => {
      live = false;
    };
  }, [programs, storedId, opening]);
  // Lot 4 (D-672) : période du plan (celle du brouillon).
  const planStart = draft?.startDate ?? null;
  const planEnd = draft?.endDate ?? null;
  /*
   * Brouillon du programme (refonte A, Hermann, 26/12/2026 : « Un seul objet "brouillon du programme" : programme, routines (ajoutées,
   * retirées, modifiées) et paliers, tels qu'ils seront enregistrés […] calculé par la même logique que l'enregistrement » ; « Tous les
   * lecteurs lisent cet objet et rien d'autre ») : l'édition en cours (`draftEdit`) est appliquée à blanc par `ProgramService.draft` —
   * routines, plan (mêmes données que l'Agenda), paliers sur la frise, synthèses des paliers et état « modifié ». Un seul calcul à la
   * fois ; la dernière édition est recalculée à la fin du précédent. [Plan relu de la base, routines, frise et paliers recalculés à
   * l'écran (`followedRoutines`, `withMilestones`, `cycleAttachedRoutine`, `levelStarts` du brouillon) — remplacé.]
   */
  const draftEdit = useMemo<ProgramEdit | null>(
    () =>
      draft === null
        ? null
        : {
            programId: stored?.id ?? null,
            // Nom vide (enregistrement refusé) : le brouillon reste calculé avec le nom enregistré.
            draft: draft.name.trim() === "" ? { ...draft, name: stored?.name || "—" } : draft,
            detach: [...detaching],
            attach: attaching.map((item) => item.routine.id),
            routines: [...routineChanges.values()],
            remove: [...deleting],
            adjust: true,
            fingerprint: null,
            ...(setting === null ? {} : { setting }),
          },
    [draft, stored, detaching, attaching, routineChanges, deleting, setting],
  );
  /*
   * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 ; audit F01) : jamais deux fois le même calcul — une
   * édition identique à la dernière calculée (même contenu) n'est pas recalculée ; le retour au premier plan ne relance le calcul qu'après
   * une écriture (`planReload`). L'affichage précédent reste pendant un calcul. À l'ouverture, comme avant, rien n'est affiché avant le
   * brouillon (règle de Hermann du 27/12/2026 : « je ne suis pas d'accord pour que tu changes le comportement sans me dire » ; l'état
   * enregistré peut différer du brouillon d'une édition vide). `unedited` : aucune modification (mêmes champs, même calendrier, aucune
   * routine rattachée, retirée, supprimée ni modifiée) — la planification ouverte d'ici lit alors l'état enregistré si le brouillon l'a
   * confirmé identique.
   */
  const edited =
    draft !== null &&
    (attaching.length > 0 ||
      detaching.size > 0 ||
      deleting.size > 0 ||
      // D-716 (26/12/2026) : routine planifiée, modifiée ou rattachée dans le brouillon, paliers compris.
      routineChanges.size > 0 ||
      (stored !== null && !sameDraft(draft, draftFromProgram(stored))) ||
      (setting !== null && storedSetting !== null && serializeCalendarSetting(setting) !== serializeCalendarSetting(storedSetting)));
  const unedited = stored !== null && !edited;
  const draftEditRef = useRef(draftEdit);
  const uneditedRef = useRef(unedited);
  useEffect(() => {
    draftEditRef.current = draftEdit;
    uneditedRef.current = unedited;
  }, [draftEdit, unedited]);
  // Affichage en un temps (27/12/2026) : ouverture reprise de la mémoire — brouillon de la même édition, à la même version, ce jour (heure
  // de référence du plan : cette ouverture, comme un calcul).
  const [draftState, setDraftState] = useState<DraftShown | null>(() =>
    opening === undefined ? null : { ...opening.entry.draft, plan: opening.entry.draft.plan === null ? null : { ...opening.entry.draft.plan, loadedAt: Date.now() } },
  );
  // Affichage en un temps (27/12/2026) : premier calcul du brouillon terminé (réussi ou non) — l'écran l'attend pour s'afficher.
  const [draftSettled, setDraftSettled] = useState(opening !== undefined);
  const draftStateRef = useRef(draftState);
  useEffect(() => {
    draftStateRef.current = draftState;
  }, [draftState]);
  const draftInputRef = useRef<DraftInput | null>(null);
  const draftRunningRef = useRef(false);
  const draftLiveRef = useRef(true);
  /** Clé du dernier calcul affiché (ou en cours) : une demande identique n'est pas recalculée. */
  const draftDoneRef = useRef<string | null>(opening?.entry.draftKey ?? null);
  /** Édition sans modification dont le brouillon s'est révélé identique à l'état enregistré (`differs` faux). */
  const savedMatchesRef = useRef<ProgramEdit | null>(null);
  useEffect(
    () => () => {
      draftLiveRef.current = false;
    },
    [],
  );
  // Un seul calcul à la fois ; la dernière demande est calculée à la fin du précédent (boucle, sans appel récursif).
  const pumpDraft = useCallback(
    () => runDraftQueue(programs, { input: draftInputRef, running: draftRunningRef, live: draftLiveRef, done: draftDoneRef }, (edit, state) => {
      // Brouillon d'une édition vide identique à l'état enregistré : la planification ouverte d'ici lit l'état enregistré (audit F02).
      savedMatchesRef.current = !state.differs ? edit : null;
      const plan = state.plan;
      setDraftState({
        edit,
        state,
        plan:
          plan === null
            ? null
            : { occurrences: plan.occurrences, deletedOccurrences: plan.deletedOccurrences, executions: mergeAgendaExecutions(plan.allExecutions, plan.executions), snapshots: plan.snapshots, loadedAt: Date.now() },
      });
    }, () => setDraftSettled(true)),
    [programs],
  );
  useEffect(() => {
    if (draftEdit === null || planStart === null || planEnd === null) return;
    const key = `${planReload}|${planStart}|${planEnd}|${serializeEdit(draftEdit)}`;
    const current = draftInputRef.current;
    // Ouverture reprise de la mémoire : même édition que le brouillon gardé — la planification ouverte d'ici lit l'état enregistré s'il
    // s'est révélé identique (audit F02), comme après un calcul.
    if (current === null && opening !== undefined && key === opening.entry.draftKey) savedMatchesRef.current = opening.entry.draft.state.differs ? null : draftEdit;
    // Même demande que la précédente : l'édition affichée reste celle du calcul (rien n'a changé).
    draftInputRef.current = current !== null && current.key === key ? current : { edit: draftEdit, from: planStart, to: planEnd, key };
    void pumpDraft();
  }, [draftEdit, planStart, planEnd, planReload, pumpDraft, opening]);
  const planData = draftState?.plan ?? null;
  // D-703, « Paliers sur la frise » : début de chaque palier, lu dans le brouillon (routines rattachées et planifiées comprises).
  const levelStarts = draftState?.state.levelStarts ?? EMPTY_LEVEL_STARTS;
  // D-703 (22/12/2026) : « Terminer le programme » depuis la dernière phase en fin fixe (confirmation PROG 7c).
  const [endingProgram, setEndingProgram] = useState<ProgramDeletionPlan | null>(null);
  const endingRef = useRef(false);
  /**
   * Hermann, 22/12/2026 (« Modale des dates — ligne Thème de couleurs », PROG 13e) : à l'ouverture de la liste des thèmes, la ligne monte
   * en haut de la carte, la liste entière visible dessous ; à la fermeture, tout revient à sa place. Recette du 25/12/2026 : le bas de la
   * carte ne bouge pas, seul le haut s'élève. Recette du 27/12/2026 (réponse « A » à l'analyse du défilement) : porté par le tiroir et la
   * zone qui défile de la carte (`PeriodDrawer` `revealAnchor`, `RevealScrollView`), d'un seul mouvement. [Défilement mené par l'écran
   * (minuterie, puis valeur animée) et bas figé par l'écran (`themeLift`) — remplacés.]
   */
  // Recette du 15/12/2026, point 101 : la planification et la fenêtre Paliers ouvertes depuis cette modale voient le brouillon (structure,
  // routines et paliers tels qu'ils seront enregistrés : `read`), pas seulement l'état enregistré.
  // Audit F02 (27/12/2026) : sans modification, lecture dans l'état enregistré (aucun brouillon rejoué) ; lectures demandées ensemble pour
  // une même édition : un seul brouillon (`withDraft` les regroupe). Structure déposée après le rendu (aucun effet sur l'affichage : lue
  // seulement par la planification ouverte ensuite). [Déposée pendant le rendu — remplacé.]
  const shownVersions = draftState?.state.versions ?? null;
  const shownCalendar = useMemo(() => (shownVersions === null || shownVersions.length === 0 ? null : computeProgramCalendar(shownVersions)), [shownVersions]);
  const sharedStart = draft?.startDate ?? null;
  const sharedEnd = draft?.endDate ?? null;
  const sharedStructure = useMemo(
    () =>
      storedId === null || shownCalendar === null || shownVersions === null || sharedStart === null || sharedEnd === null
        ? null
        : {
            programId: storedId,
            period: { start: sharedStart, end: shownCalendar.end },
            calendar: programMilestoneCalendar(shownCalendar, sharedStart),
            phases: shownVersions[shownVersions.length - 1]!.setting.phases,
            versions: shownVersions,
            read: <T,>(read: (scope: ProgramDraftScope) => Promise<T>) => {
              const edit = draftEditRef.current;
              if (edit === null) return Promise.resolve(null);
              return uneditedRef.current && edit.programId !== null && savedMatchesRef.current === edit
                ? programs.withSaved(edit.programId, (scope) => read(scope))
                : programs.withDraft(edit, read);
            },
            // Hermann, 30/12/2026 (« Oui accélère ») : Paliers lus dans le brouillon affiché, s'il est celui de l'édition en cours.
            levelEditor: (routineId: string) => {
              const shown = draftStateRef.current;
              return shown !== null && shown.edit === draftEditRef.current && shown.state.levelEditors !== undefined ? shown.state.levelEditors.get(routineId) : undefined;
            },
          },
    [storedId, shownCalendar, shownVersions, sharedStart, sharedEnd, programs],
  );
  useEffect(() => {
    if (sharedStructure !== null) shareProgramDraftStructure(sharedStructure);
  }, [sharedStructure]);
  const themeRowRef = useRef<View>(null);
  /*
   * Règle « Affichage en un temps » (Hermann, 27/12/2026 : « Ne peux tu pas appliquer des principes d'affichage et des tests automatiques
   * sur ce sujet ? ») : un programme ouvert (« Modifier le programme ») n'affiche son contenu qu'une fois tout prêt — programme, vue
   * mémorisée, catalogue des séances et premier brouillon — : la frise, ses phases et ses routines apparaissent ensemble. [Rangée des
   * phases seule (vue pas encore lue), puis frise sans routine (brouillon en cours), puis routines — remplacé.] Création : inchangée.
   */
  const contentReady =
    params.programId === undefined ||
    (draft !== null && storedPlanView !== undefined && (draftSettled || planStart === null || planEnd === null) && (sessionService === null || catalogueSettled));
  // Ouverture complète, sans modification, à la version des écritures de l'ouverture : gardée pour la prochaine ouverture.
  useEffect(() => {
    if (params.programId === undefined || !contentReady || !unedited || stored === null || storedSetting === null || draftState === null || draftEdit === null) return;
    if (planReload !== 0 || storedPlanView === undefined || planStart === null || planEnd === null) return;
    const version = databaseWriteVersion();
    if (version === null || version !== openVersion) return;
    const editKey = serializeEdit(draftEdit);
    if (serializeEdit(draftState.edit) !== editKey) return;
    openingMemoryOf(programs).set(openingKeyOf(version, programs.today(), stored.id), {
      program: stored,
      versions,
      setting: storedSetting,
      planView: storedPlanView,
      routines,
      draft: draftState,
      draftKey: `0|${planStart}|${planEnd}|${editKey}`,
      projections,
    });
  }, [params.programId, contentReady, unedited, stored, storedSetting, draftState, draftEdit, planReload, storedPlanView, planStart, planEnd, openVersion, programs, versions, routines, projections]);
  // Catalogue des séances lu à la racine de l'écran (même position pendant l'attente et après) : il n'est ni démonté ni relu à l'affichage.
  const catalogueReader =
    sessionService !== null ? <CatalogueProjections onChange={setProjections} onSettled={markCatalogueSettled} readVersion={opening?.version} /> : null;
  if (draft === null || !contentReady)
    return (
      <>
        {catalogueReader}
        <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>{null}</ScreenShell>
      </>
    );

  const issues = validateProgramDraft(draft);
  // A-E1 : actif dès qu'une modification valide existe ; grisé si le brouillon est invalide ou identique ; en création, dès que
  // le brouillon est valide (période par défaut : un nom suffit).
  // `edited` : calculé avant (choix entre l'état enregistré et le brouillon), même règle.
  // Refonte A (Hermann, 26/12/2026 : « bouton "Enregistrer" (affiché dès que le brouillon diffère de l'état enregistré) » ; croix et
  // « Terminer la phase » sur le même état) : une édition dont le brouillon calculé est identique à l'état enregistré n'est pas une
  // modification. Brouillon pas encore calculé pour l'édition en cours : l'édition fait foi.
  const changed =
    params.programId === undefined ||
    stored === null ||
    (edited &&
      (draftState !== null && draftEdit !== null && (draftState.edit === draftEdit || serializeEdit(draftState.edit) === serializeEdit(draftEdit)) ? draftState.state.differs : true));
  // Recette du 18/12/2026, constat c : deux phases d'un même programme ne portent pas le même nom (sans tenir compte des majuscules ni des
  // espaces en trop) ; enregistrement impossible tant qu'un nom est en double. Un nom vide n'est pas comparé.
  const duplicatePhaseIds = duplicatePhaseNames(setting?.phases ?? []);
  const canSave = issues.length === 0 && duplicatePhaseIds.size === 0 && !saving && changed;
  const update = (patch: Partial<ProgramDraft>) => {
    setHint(false);
    setDraft((current) => (current === null ? current : { ...current, ...patch }));
  };

  /** Enregistre les champs du programme ; rend le programme enregistré, ou `null` en cas d'échec. */
  const persist = async (): Promise<Program | null> => {
    // Recette du 25/12/2026, point J (Hermann : « Programme cycle, semaine allégée en Pause : des séances restent planifiées sur les
    // semaines allégées ») : un programme en cycles créé par « + » est enregistré avec ses phases (charges et allégées). Enregistré sans
    // elles, ses créneaux étaient générés sans les semaines allégées jusqu'à la coche (D-711, « Pause : aucun créneau »).
    if (stored === null && setting !== null && isCycleSetting(setting)) {
      const created = await programs.commitEdit({ programId: null, draft, detach: [], attach: [], adjust: false, fingerprint: null, setting });
      if (created.status === "SAVED") {
        setStored(created.program);
        return created.program;
      }
    }
    const result = stored === null ? await programs.createProgram(draft) : await programs.updateProgram(stored.id, draft);
    if (result.status !== "SAVED") return null;
    setStored(result.program);
    return result.program;
  };

  /**
   * D-543 / lot 2 (D-635 ; B10, B11, O1, A-E3) : la coche compte d'abord les créneaux à venir des routines du programme qui
   * sortiraient de la période, bornes liées suivies ; s'il y en a, la confirmation s'ouvre ; « Confirmer » (ou « Ajuster les
   * dates ») enregistre et les retire, « Annuler » n'enregistre rien. Une routine rattachée dans la modale n'est comptée que si
   * la période a changé depuis son « Ajuster les dates ».
   */
  const save = () => {
    if (!canSave || savingRef.current) return;
    const before = stored === null ? null : { start: stored.startDate, end: stored.endDate };
    const startDate = draft.startDate;
    const endDate = draft.endDate;
    const kept = routines.filter((routine) => !detaching.has(routine.id) && !deleting.has(routine.id)).map((routine) => routine.id);
    const reconfirmed = attaching.filter((item) => item.period.start !== startDate || item.period.end !== endDate).map((item) => item.routine.id);
    // Lot 1 des programmes (T3, R3-03) : empreinte des faits lus par la projection, prise avant toute confirmation ; relue sous verrou
    // à l'enregistrement.
    const concerned = [...kept, ...detaching, ...attaching.map((item) => item.routine.id)];
    savingRef.current = true;
    setSaving(true);
    programs
      .editFingerprint(stored?.id ?? null, concerned)
      .then(async (fingerprint) => {
        fingerprintRef.current = { value: fingerprint, routineIds: concerned };
        if (startDate === null || endDate === null) return { adjustment: { count: 0, shortened: false }, collisions: null };
        const after = { start: startDate, end: endDate };
        const adjustment = await programs.periodAdjustment([...kept, ...reconfirmed], before, after);
        // Lot 2b (B09, B12) : collisions créées par les bornes liées qui suivent la période (programme enregistré seulement).
        const collisions = before === null ? null : await programs.periodCollisions(kept, before, after);
        return { adjustment, collisions };
      })
      .then(
      ({ adjustment, collisions }) => {
        savingRef.current = false;
        setSaving(false);
        if (collisions !== null && collisions.collisions.length > 0) {
          setPeriodCollisions({ view: collisions, adjustment });
          return;
        }
        continueSave(adjustment, startDate, endDate);
      },
      () => {
        savingRef.current = false;
        setSaving(false);
        setSaveFailed(true);
      },
    );
  };

  /** Suite de la coche après le contrôle des collisions : confirmation des créneaux hors période, puis écriture. */
  const continueSave = (adjustment: Shortening, startDate: LocalDate | null, endDate: LocalDate | null) => {
    // Raccourcissement déjà confirmé à la fermeture du calendrier (recette du 11/12/2026) : la coche ne redemande pas.
    const confirmed = confirmedRef.current;
    const alreadyConfirmed = adjustment.shortened && confirmed !== null && confirmed.start === startDate && confirmed.end === endDate;
    if (adjustment.count > 0 && !alreadyConfirmed) setShortening(adjustment);
    else commit();
  };

  const commit = () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    // Lot 1 des programmes (T3) : programme, rattachements et créneaux hors période (lot 2) en une seule transaction. Empreinte
    // divergente (une occurrence a commencé entre-temps, par exemple) : rien n'est écrit, message d'échec existant ; la coche suivante
    // refait la projection et les confirmations.
    programs
      .commitEdit({
        programId: stored?.id ?? null,
        draft,
        detach: [...detaching],
        attach: attaching.map((item) => item.routine.id),
        routines: [...routineChanges.values()],
        remove: [...deleting],
        adjust: true,
        fingerprint: fingerprintRef.current,
        ...(setting === null ? {} : { setting }),
      })
      .then(async (result) => {
        if (result.status !== "SAVED") return null;
        // Test 764 : routines supprimées ou terminées dans le brouillon — écrites par l'enregistrement (`remove`), dans sa transaction.
        setStored(result.program);
        // [d3 (23/11, Hermann) : snackbar du nombre de créneaux supprimés — remplacé le 11/12/2026, recette du lot 2 (Hermann : « Il
        // n'est pas nécessaire d'afficher le snackbar avec le nombre de créneaux supprimés, il a déjà été mentionné dans la fenêtre
        // de confirmation »).]
        return result.program;
      })
      .then(
      (program) => {
        savingRef.current = false;
        setSaving(false);
        if (program !== null) {
          committedRef.current = true;
          // D-704 : créé depuis un format, l'écran et la page « Nouveau programme » se ferment (retour au catalogue).
          exitWhenSettled(closeScreen);
        } else setSaveFailed(true);
      },
      (error: unknown) => {
        console.error("Le programme n'a pas pu être enregistré.", error);
        savingRef.current = false;
        setSaving(false);
        setSaveFailed(true);
      },
    );
  };

  /** Programme existant pour « + Planifier » et « Rattacher… » : un nouveau programme valide est d'abord enregistré. */
  const withStoredProgram = (then: (program: Program) => void) => {
    if (stored !== null) {
      then(stored);
      return;
    }
    if (issues.length > 0) {
      setHint(true);
      return;
    }
    persist().then(
      (program) => {
        if (program === null) {
          setSaveFailed(true);
          return;
        }
        createdProgramRef.current = program.id;
        then(program);
      },
      () => setSaveFailed(true),
    );
  };

  /**
   * Hermann, 20/12/2026 : « en quittant l'écran du programme, retour à l'écran d'origine (liste des programmes), jamais à la page de
   * choix du format ». Créé depuis un format, la croix ferme aussi la page « Nouveau programme », comme l'enregistrement (D-704).
   * [Croix : retour à la page des formats — remplacé.]
   */
  const leave = () => exitWhenSettled(closeScreen);
  const plan = () =>
    withStoredProgram((program) => {
      // D-716 (26/12/2026) : la coche de la planification rend la nouvelle routine au brouillon (créée par « Enregistrer »).
      requestProgramRoutineEdit({ programId: program.id, routineId: null, change: null, onValidate: keepRoutineChange });
      router.push({ pathname: "/planning", params: { programId: program.id } });
    });
  /**
   * Contre-recette du 23/11/2026 (l, Hermann : « Puisque je peux créer une routine à partir de l'écran du programme, je dois
   * pouvoir la modifier de là aussi : […] appuyer sur la ligne de la routine doit l'ouvrir en modification, en modale ») : même
   * feuille de planification que le Journal (`/planning`, `routineId`). La modification est enregistrée par la planification
   * elle-même, comme depuis le Journal : la croix de la modale du programme ne l'annule pas (seules les routines planifiées
   * depuis la modale sont supprimées, p4-croix). [Croix sans effet sur la modification — remplacé le 18/12/2026 (routines du
   * programme) et le 25/12/2026 (routines rattachées dans la modale) : la croix annule tout ce qui a été fait depuis l'ouverture.]
   */
  const edit = (routineId: string) => {
    setRevealed(null);
    // Recette du 25/12/2026 (M, Hermann : « Oui, la croix d'un programme doit annuler tout ce qui a été fait depuis l'ouverture du
    // programme ») : une routine rattachée dans la modale s'ouvre déjà rattachée à ce programme (ligne « Paliers » comprise), telle
    // qu'elle sera ; ses modifications suivent l'annulation du programme (instantané pris au rattachement). Nouveau programme : d'abord
    // enregistré, comme pour « + Planifier » (supprimé par la croix).
    // D-716 (26/12/2026) : la planification s'ouvre sur la routine telle que le brouillon la garde (paliers validés compris) ; sa
    // coche y rend la modification, sans rien écrire.
    const change = routineChanges.get(routineId) ?? null;
    // Recette du 27/12/2026, test n°776 (Hermann : « ajout d'un cycle entre 1 et 2 […] Dans l'écran Paliers le cycle supplémentaire
    // n'apparaît pas, et les cycles sont décalés ») : les paliers validés ne sont plus recopiés comme « en attente » de la planification
    // rouverte — copie figée avant le cycle ajouté ; planification et fenêtre Paliers les lisent dans le brouillon du programme, qui les
    // contient (schéma recopié au cycle ajouté, D-719). [Paliers validés déposés en attente (`seedPendingRoutineLevels`) — remplacé.]
    const openInDraft = (programId: string) => {
      requestProgramRoutineEdit({ programId, routineId, change, onValidate: keepRoutineChange });
    };
    const pending = attaching.find((item) => item.routine.id === routineId)?.routine;
    if (pending !== undefined || change?.isNew === true) {
      withStoredProgram((program) => {
        const base = change?.routine ?? pending!;
        // Refonte A : la routine telle que le brouillon la montre (rattachée à ce programme).
        const shown = listed.find((routine) => routine.id === routineId) ?? base;
        primeRoutineOpening({ routine: { ...shown, programId: program.id }, program, startedOn: startedOn.get(routineId) ?? null });
        openInDraft(program.id);
        router.push({ pathname: "/planning", params: { routineId } });
      });
      return;
    }
    // Correction acceptée le 17/12/2026 (diagnostic du 17/12, échéances « Début de Course » / « Fin de Course ») : une routine dont
    // les échéances sont recalculées dans le brouillon s'ouvre telle qu'elle sera (dates affichées), plus avec ses dates enregistrées.
    // Refonte A : toujours telle que le brouillon la montre.
    const shown = listed.find((routine) => routine.id === routineId);
    // Vidéo iPhone de Hermann du 27/12/2026, 19:00 (« une page blanche, puis des informations affichées dans un drôle d'ordre ») :
    // le programme enregistré, déjà lu par cet écran, est déposé avec la routine — la planification ne l'attend plus. [Programme non
    // déposé (`undefined`, relu par la planification) — remplacé.]
    if (shown !== undefined) primeRoutineOpening({ routine: shown, program: stored !== null && shown.programId === stored.id ? stored : undefined, startedOn: startedOn.get(routineId) ?? null });
    openInDraft(storedId ?? DRAFT_PROGRAM_ID);
    router.push({ pathname: "/planning", params: { routineId } });
  };
  /**
   * D-727 (Hermann, 29/12/2026) : ligne Paliers de la carte — « avec paliers, […] ouvre directement la matrice des paliers. Sans palier :
   * « Ajouter des paliers » en bleu → ouvre « Choisir les paramètres » ». Même fenêtre Paliers que depuis la planification, ouverte sur la
   * routine telle que le brouillon la montre ; D-716 : sa coche n'écrit rien, elle valide dans le brouillon du programme (repris au retour,
   * `takeLevelsReturn`), sa croix abandonne. Routine terminée : consultation seule (recette du 26/12/2026, test 756).
   */
  const openLevels = (routineId: string, create: boolean) => {
    setRevealed(null);
    const change = routineChanges.get(routineId) ?? null;
    const open = (programId: string) => {
      const shown = listed.find((routine) => routine.id === routineId);
      if (shown === undefined) return;
      const routine = { ...shown, programId };
      seedPendingRoutineLevels(routine, change?.isNew === true, null);
      levelsReturnRef.current = { routineId, routine };
      const consultation = change?.isNew !== true && programs.peekRoutineActivity?.()?.get(routineId) === false;
      router.push({ pathname: "/routine-levels", params: { routineId, ...(create && !consultation ? { create: "1" } : {}), ...(consultation ? { consultation: "1" } : {}) } });
    };
    if (change?.isNew === true || attaching.some((item) => item.routine.id === routineId)) {
      withStoredProgram((program) => open(program.id));
      return;
    }
    open(storedId ?? DRAFT_PROGRAM_ID);
  };
  // p4-rattacher : plusieurs routines, rendues sans écriture ; la période du brouillon sert aux décomptes (D-566).
  const attach = () => {
    if (draft.startDate === null || draft.endDate === null || issues.length > 0) {
      setHint(true);
      return;
    }
    requestProgramSheet({
      kind: "attach",
      period: { start: draft.startDate, end: draft.endDate },
      excluded: new Set([...routines.filter((routine) => !detaching.has(routine.id)), ...attaching.map((item) => item.routine)].map((routine) => routine.id)),
      released: detaching,
      programId: storedId ?? DRAFT_PROGRAM_ID,
      onRoutineChange: keepRoutineChange,
      onAttach: (added) => {
        const ids = new Set(added.map((item) => item.routine.id));
        setDetaching((current) => new Set([...current].filter((id) => !ids.has(id))));
        // Une routine retirée puis rattachée de nouveau redevient une routine enregistrée du programme.
        setAttaching((current) => [...current, ...added.filter((item) => !routines.some((routine) => routine.id === item.routine.id))]);
      },
    });
    router.push("/program-attach");
  };
  const detach = (routineId: string) => {
    setRevealed(null);
    // D-716 (26/12/2026) : routine retirée — sa modification dans le brouillon est oubliée ; planifiée ici, elle n'est pas créée.
    dropRoutineChange(routineId);
    if (attaching.some((item) => item.routine.id === routineId)) {
      setAttaching((current) => current.filter((item) => item.routine.id !== routineId));
      return;
    }
    if (routineChanges.get(routineId)?.isNew === true) return;
    setDetaching((current) => new Set([...current, routineId]));
  };
  const askDetach = (routine: Pick<Routine, "id" | "name">) => {
    setRevealed(null);
    setDetachAsked({ id: routine.id, name: routine.name });
  };
  /**
   * Hermann, 19/12/2026 (autres constats, c) : « Supprimer » (rouge) à côté de « Retirer » ; confirmation native « Supprimer la
   * routine <nom> ? », « Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées. », bouton « Supprimer »
   * destructif ; toucher en dehors annule (bouton d'annulation de la feuille iOS, comme la suppression d'une phase). Suppression
   * [appliquée aussitôt (interprétation : comme dans le Journal, D-537) ; la croix du programme ne la rétablit pas — remplacé le 26/12/2026,
   * test 764 : suppression ou terminaison écrite par « Enregistrer », annulée par la croix.]
   */
  const askDelete = (routine: Pick<Routine, "id" | "name">) => {
    setRevealed(null);
    // Hermann, 26/12/2026 : routine commencée (au moins une séance réalisée) — « Terminer la routine ? Ses séances réalisées
    // restent dans le programme. » ; jamais commencée : confirmation de suppression inchangée.
    // Hermann, 02/01/2027 : une séance replanifiée exécutée (D-721) garde la routine d'origine — terminée, pas supprimée.
    const started = startedOn.has(routine.id) || listed.some((item) => item.replacesSlot?.routineId === routine.id && startedOn.has(item.id));
    const title = started ? t.endRoutineTitle : fillTemplate(t.deleteRoutineTitle, { name: routine.name });
    const message = started ? t.endRoutineMessage : t.deleteRoutineMessage;
    const action = started ? t.endRoutine : t.deleteRoutine;
    const run = () => {
      // D-716 (26/12/2026) : routine planifiée ici, pas encore créée — retirée du brouillon seulement.
      const unsaved = routineChanges.get(routine.id)?.isNew === true;
      dropRoutineChange(routine.id);
      // Test 764 : routine enregistrée — supprimée (ou terminée) à l'enregistrement du programme seulement.
      if (!unsaved) setDeleting((current) => new Set([...current, routine.id]));
      setAttaching((current) => current.filter((item) => item.routine.id !== routine.id));
      setDetaching((current) => (current.has(routine.id) ? new Set([...current].filter((id) => id !== routine.id)) : current));
      setSelectedRoutineId((current) => (current === routine.id ? null : current));
    };
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { title, message, options: [action, t.detachCancel], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
        (choice) => {
          if (choice === 0) run();
        },
      );
      return;
    }
    Alert.alert(title, message, [{ text: t.detachCancel, style: "cancel" }, { text: action, style: "destructive", onPress: run }], { cancelable: true });
  };
  // D-706 : une routine commencée (première séance réalisée) ne suit plus son échéance de début.
  const startedOn = firstRealizedDates((planData?.executions ?? []).map((execution) => ({ ...execution, routineId: execution.link?.routineId ?? null })));
  // Refonte A : routines du programme lues dans le brouillon — enregistrées, rattachées, planifiées ici, modifiées, terminées (test 764),
  // dans l'ordre de l'écran. Routine rattachée : son programme d'origine reste affiché jusqu'à l'enregistrement.
  const draftRoutines = new Map((draftState?.state.routines ?? []).map((routine) => [routine.id, routine] as const));
  const attachedFrom = new Map(attaching.map((item) => [item.routine.id, item.routine.programId ?? null] as const));
  const listed: readonly Routine[] = [
    ...new Set([
      ...routines.map((routine) => routine.id),
      ...attaching.map((item) => item.routine.id),
      ...[...routineChanges.values()].filter((change) => change.isNew).map((change) => change.routineId),
      ...draftRoutines.keys(),
    ]),
  ].flatMap((id) => {
    const routine = draftRoutines.get(id);
    if (routine === undefined) return [];
    return attachedFrom.has(id) ? [{ ...routine, programId: attachedFrom.get(id) ?? null }] : [routine];
  });

  // D-551 : activer sans accord ouvre la feuille de consentement ; Autoriser enregistre l'accord et active l'interrupteur ;
  // Annuler le laisse désactivé. Les activations suivantes ne redemandent pas l'accord.
  const togglePain = (value: boolean) => {
    if (!value) {
      update({ painTracking: false });
      return;
    }
    programs.painConsentAt().then(
      (consent) => {
        if (consent !== null) {
          update({ painTracking: true });
          return;
        }
        // Contre-recette du 23/11/2026 (a) : fenêtre centrée sur un voile gris, la modale du programme reste ouverte.
        setConsentAsked(true);
      },
      () => setSaveFailed(true),
    );
  };
  const answerConsent = (allow: boolean) => {
    setConsentAsked(false);
    if (!allow) return;
    programs.grantPainConsent().then(
      () => update({ painTracking: true }),
      () => setSaveFailed(true),
    );
  };

  /**
   * Lot 3 (D-633, D-673 ; Figma PROG 13c `14409:25937`) : Durée et Fin se recalculent l'une l'autre. Nouveau début : sans fin
   * fixe, la durée est gardée et la fin suit ; avec une fin fixe, la fin reste et la durée devient la variable (D-673).
   */
  const current = setting ?? initialCalendarSetting(1);
  const previewVersions = (start: LocalDate, next: CalendarSetting): CalendarVersion[] =>
    versions.length === 0 ? [{ effectiveFrom: start, anchorDate: start, setting: next }] : withNewVersion(versions, next, start, programs.today());
  /** Nouveau réglage ou nouveau début : la fin est celle du calendrier (D-633 ; P1 en inséré). */
  const setPeriod = (start: LocalDate, proposed: CalendarSetting) => {
    // D-703 : « Les phases font la durée » — durée = somme des phases (phases affichées) ; sans phases, la phase unique couvre la durée.
    const next = proposed.prescribedDays < 1 ? proposed : balancedSetting(proposed, start);
    setSetting(next);
    if (next.prescribedDays < 1) {
      update({ startDate: start });
      return;
    }
    update({ startDate: start, endDate: computeProgramCalendar(previewVersions(start, next)).end });
  };
  /** D-704, Objectif date : phases recalculées à rebours depuis l'échéance (nouveau début, nouvelle échéance, nouveau rythme). */
  const retarget = (start: LocalDate, deadline: LocalDate, base: CalendarSetting) =>
    setPeriod(start, targetDateSetting(base, start, deadline < start ? start : deadline, tn.targetDateNames, (index) => freshPhaseId(index)));
  const changeStart = (picked: LocalDate) => {
    // D-701 (20/12/2026) : en hebdomadaire, le début est un lundi.
    const value = periodWeekly ? mondayOnOrAfter(picked) : picked;
    if (draft.endDate === null) {
      update({ startDate: value });
      return;
    }
    if (creationFormat === "TARGET_DATE") {
      retarget(value, draft.endDate, current);
      return;
    }
    // D-673 : avec une fin fixe, la fin reste (ramenée au début si elle le précède) et la durée devient la variable.
    const end = draft.endDate < value ? value : draft.endDate;
    // D-690 : les repos restent calés sur leur premier repos ; début après lui : premier repos de la série postérieur au début.
    setPeriod(value, settingForNewStart(current, value, end, draft.endFixed === true, draft.startDate ?? undefined));
  };
  const changeEnd = (value: LocalDate) => {
    if (draft.startDate === null) {
      update({ endDate: value });
      return;
    }
    if (creationFormat === "TARGET_DATE") {
      retarget(draft.startDate, value, current);
      return;
    }
    setPeriod(draft.startDate, settingForNewEnd(current, draft.startDate, value));
  };
  const changeSetting = (next: CalendarSetting) => {
    if (draft.startDate === null || draft.endDate === null) setSetting(next);
    else setPeriod(draft.startDate, next);
  };
  /** Roue de la durée, dans la carte (une durée suppose un début). */
  const openWheel = () => {
    if (draft.startDate === null) return;
    // Mois gardés à la réouverture tant que la période fait un nombre exact de mois.
    const exactMonths =
      draft.durationUnit === "MONTH" && draft.endDate !== null && durationEnd(draft.startDate, durationCovering(draft.startDate, boundedEnd(draft.startDate, draft.endDate), "MONTH")) === boundedEnd(draft.startDate, draft.endDate);
    setWheelUnit(exactMonths ? "MONTH" : duration.unit === "WEEK" ? "WEEK" : "DAY");
    setSelectedRow("DURATION");
  };
  /**
   * Bloc de la zone de contexte : ouvre la carte unique ; Durée ouvre aussitôt sa roue ; Début ou Fin, son calendrier.
   * Recette du 12/12/2026 (Hermann : « Appuyer sur les dates de début et de fin, ou le nombre de semaine ouvre la même modale
   * iOS, par dessus l'écran, fond grisé, cliquer en dehors la ferme ») : la carte s'ouvre en modale ; seul le fond grisé la
   * ferme. [Carte dans la liste, refermée par un nouveau toucher du bloc ; Durée en roue séparée — remplacé.]
   */
  const toggleCard = (row: PeriodRow | null) => {
    if (row === null) {
      // D-633, 20/12/2026 : « avec suivi de la douleur » ouvre la modale des dates, sans ligne dépliée.
      if (!cardOpen) {
        cardSnapshotRef.current = { draft, setting, selectedPhaseId, selectedRoutineId };
        setCanSaveAtOpen(canSave);
        setSelectedRow(null);
        pendingRowRef.current = null;
        setCardOpen(true);
      }
      return;
    }
    if (!cardOpen) {
      // Recette du 27/12/2026 (Hermann, n° 752 : « a l'ouverture de la modale, la date ou la durée ne doit pas s'étendre, la modale
      // s'ouvre avec ses champs repliés par défaut ») : quelle que soit la valeur touchée, aucune ligne ne se déplie à l'ouverture.
      // [Ligne touchée dépliée une fois la modale affichée (15/12/2026) — remplacé.]
      cardSnapshotRef.current = { draft, setting, selectedPhaseId, selectedRoutineId };
      setCanSaveAtOpen(canSave);
      setSelectedRow(null);
      pendingRowRef.current = null;
      setCardOpen(true);
      return;
    }
    if (row === "DURATION") {
      setSelectedRow(null);
      openWheel();
      return;
    }
    setSelectedRow(row);
  };
  /** Modale de la période affichée : fondu de l'écran rétabli. [La ligne touchée se déplie (Durée : sa roue) — remplacé le 27/12/2026.] */
  const showPendingRow = () => {
    // Hermann, 20/12/2026 (« il se passe presque une seconde entre l'appui et l'affichage de la modale ») : depuis un format, l'écran
    // transparent s'ouvre sans fondu (`app/_layout.tsx`) — il est invisible, seule la carte apparaît, avec son propre fondu. Carte
    // affichée : le fondu de l'écran est rétabli, toutes les fermetures restent en fondu comme avant.
    if (creationFormat !== null) navigation.setOptions({ animation: "fade" });
    const row = pendingRowRef.current;
    pendingRowRef.current = null;
    if (row === null || rowLocked(row)) return;
    if (row === "DURATION") openWheel();
    else setSelectedRow(row);
  };
  const closeCard = () => {
    pendingRowRef.current = null;
    setPeriodReason(null);
    setCardOpen(false);
    setSelectedRow(null);
  };
  /**
   * Hermann, 18/12/2026 : « mettre un bouton croix et valider, mettre le titre "Programme", appuyer en dehors de la modale ne fait
   * rien ». Comme la carte des repos (16/12/2026) : la croix rétablit les dates et le réglage de l'ouverture, la coche les garde.
   * [Un toucher en dehors fermait en gardant les changements — remplacé.]
   */
  const cancelCard = () => {
    const snapshot = cardSnapshotRef.current;
    cardSnapshotRef.current = null;
    if (snapshot !== null) {
      setDraft(snapshot.draft);
      setSetting(snapshot.setting);
      setSelectedPhaseId(snapshot.selectedPhaseId);
      setSelectedRoutineId(snapshot.selectedRoutineId);
    }
    closeCard();
  };
  const validateCard = () => {
    cardSnapshotRef.current = null;
    setScreenShown(true);
    closeCard();
  };
  /**
   * D-704, Cycles avec décharge : « Nombre de cycles », « Charge (3 périodes, suivie d'une période de décharge) » ; Charge 1,
   * Décharge 1, Charge 2… ; Pendant et Fin calculés (`setPeriod`, comme toute structure de phases).
   */
  /** D-704 (20/12/2026) : « Durée » de Reprise ou de Blocs — phases recalculées. */
  const changeSpan = (periods: number) => {
    setFormatSpan(periods);
    if (draft.startDate === null) return;
    const next = creationFormat === "BLOCKS" ? blocksSetting(current, periods, blocksNames, (index) => freshPhaseId(index)) : recoverySetting(current, periods, recoveryNames, (index) => freshPhaseId(index));
    setPeriod(draft.startDate, next);
  };
  const changeDeload = (cycles: number, load: number) => {
    setDeloadShape({ cycles, load });
    if (draft.startDate === null) return;
    setPeriod(draft.startDate, deloadSetting(current, cycles, load, deloadNames, (index) => freshPhaseId(index)));
  };
  const selectRow = (row: PeriodRow) => {
    if (rowLocked(row)) return;
    if (row === "DURATION" && selectedRow !== "DURATION") {
      openWheel();
      return;
    }
    setSelectedRow((current) => (current === row ? null : row));
  };
  /**
   * D-703 (Hermann, 15/12/2026) : « Pendant » et « Fin » calculés, en gris, non modifiables quand les phases font la durée — sauf avec une
   * seule phase, où « Pendant » règle sa durée. Sans phases (phase unique masquée), Pendant et Fin se saisissent comme avant.
   */
  // Hermann, 18/12/2026 : « Phases activées : le champ Durée […] doit être grisé, non modifiable ». [Phase unique : « Pendant » règle sa
  // durée (D-703) — remplacé ; elle se règle dans sa carte, sur l'écran du programme.]
  // D-704 (20/12/2026) : Objectif date — la Fin est l'échéance, réglable ; la Durée est calculée.
  const rowLocked = (key: PeriodRow) => (key === "DURATION" ? phasesDriveDuration(current) : key === "END" ? creationFormat !== "TARGET_DATE" && phasesDriveDuration(current) : false);
  /**
   * D-703 : interrupteur « Phases ». Activé à la création : la phase 1 dure une période ; activé plus tard : elle garde la durée du
   * programme. La phase 1 est alors sélectionnée, sa carte ouverte. Désactivé : la phase unique reste dans les données, sans cadre.
   * Plusieurs phases : l'interrupteur reste activé [interprétation : les phases se suppriment par leur menu].
   */
  const togglePhases = (on: boolean) => {
    const sole = current.phases[0];
    if (sole === undefined) return;
    if (!on) {
      if (current.phases.length > 1) return;
      setSelectedPhaseId(null);
      changeSetting({ ...current, phasesHidden: true });
      return;
    }
    const { phasesHidden: _hidden, ...shown } = current;
    changeSetting(stored === null ? { ...shown, phases: [{ ...sole, periods: 1, adjustDays: 0 }] } : shown);
    setSelectedRoutineId(null);
    setSelectedPhaseId(sole.id);
  };
  // D-702 (Hermann, 22/12/2026) : sans phases, avec des repos insérés, la durée saisie est la durée totale, repos compris.
  const totalTyped = current.phasesHidden === true && hasInsertedRest(current);
  const prescribed =
    draft.startDate !== null && draft.endDate !== null
      ? totalTyped
        ? periodDayCount(draft.startDate, draft.endDate)
        : Math.max(1, current.prescribedDays)
      : duration.count;
  const wheelCount =
    wheelUnit === "MONTH"
      ? draft.startDate !== null && draft.endDate !== null
        ? durationCovering(draft.startDate, boundedEnd(draft.startDate, draft.endDate), "MONTH").count
        : duration.count
      : wheelUnit === "WEEK"
        ? Math.ceil(prescribed / 7)
        : prescribed;
  const changeWheel = (unit: DurationUnit, count: number) => {
    if (draft.startDate === null) return;
    // Mois : fin au même quantième du mois d'arrivée moins un jour (D-543) ; la phase unique dure ces jours.
    if (totalTyped) {
      const end = unit === "MONTH" ? durationEnd(draft.startDate, { unit, count }) : addDays(draft.startDate, count * (unit === "WEEK" ? 7 : 1) - 1);
      setPeriod(draft.startDate, settingForNewEnd(current, draft.startDate, end));
      return;
    }
    if (unit === "MONTH") {
      setPeriod(draft.startDate, settingForDuration(current, draft.startDate, periodDayCount(draft.startDate, durationEnd(draft.startDate, { unit, count }))));
      return;
    }
    // D-703 : « Pendant » règle la phase unique. Affichée, en semaines : N semaines du calendrier, semaine partielle comprise.
    const days = count * (unit === "WEEK" ? 7 : 1);
    const prescribed = current.phasesHidden !== true && unit === "WEEK" ? days - partialWeekGap(current, draft.startDate) : days;
    setPeriod(draft.startDate, settingForDuration(current, draft.startDate, prescribed));
  };
  // M8 (D-633) : une séance du programme est passée ou commencée. [Approximation : une routine du programme a déjà commencé.]
  const periodModeLocked = listed.some((routine) => routine.startDate <= currentDay);
  /**
   * D-701 (Hermann, 14 et 15/12/2026) : « Hebdomadaire » = période calendaire du lundi au dimanche ; « Personnalisée » = période
   * glissante de N jours depuis le début du programme. Le changement passe par le domaine (`changePeriodMode` : M8, validation) ;
   * un refus écrit sa raison sous la ligne.
   */
  const periodWeekly = isWeeklyPeriod(current);
  const changePeriod = (mode: PeriodMode, days: number) => {
    const result = changePeriodMode({ ...current, periodDays: days, periodUnit: "DAY" }, mode, mode !== current.periodMode && periodModeLocked, draft.endFixed === true);
    if (result.status === "OK") {
      setPeriodReason(null);
      // D-701 (20/12/2026) : « Passer de Personnalisé à Hebdomadaire recale le Début sur le lundi suivant (le jour même s'il est un
      // lundi), sans toast. »
      const oldStart = draft.startDate;
      const newStart = mode === "CALENDAR" && oldStart !== null ? mondayOnOrAfter(oldStart) : oldStart;
      if (creationFormat === "TARGET_DATE" && newStart !== null && draft.endDate !== null) {
        retarget(newStart, draft.endDate, result.setting);
        return;
      }
      if (newStart !== null && oldStart !== null && newStart !== oldStart && draft.endDate !== null) {
        const end = draft.endDate < newStart ? newStart : draft.endDate;
        setPeriod(newStart, settingForNewStart(result.setting, newStart, end, draft.endFixed === true, oldStart));
        return;
      }
      // D-703, fin fixe : la fin reste ; la dernière phase absorbe l'écart [interprétation].
      if (draft.endFixed === true && draft.startDate !== null && draft.endDate !== null && phasesDriveDuration(result.setting))
        setPeriod(draft.startDate, settingForNewEnd(result.setting, draft.startDate, draft.endDate));
      else changeSetting(result.setting);
      return;
    }
    const issue = result.issues?.[0];
    setPeriodReason(
      result.reason === "OCCURRENCES_STARTED"
        ? strings.programs.setting.reasonStarted
        : issue === "REST_LONGER_THAN_PERIOD"
          ? strings.programs.setting.reasonRestLongerThanPeriod
          : issue === "REST_INSERTED_CALENDAR_NOT_WEEKS"
            ? strings.programs.setting.reasonCalendarWeeks
            : strings.programs.setting.reasonInvalid,
    );
  };
  // ——— Phases (lot 3 ; D-633, D-670, A07 ; mutations du domaine M1 à M7) ———
  const today = currentDay;
  // D-701 (20/12/2026) : lundis proposés par la roulette du Début [plage : interprétation] ; Objectif date : jamais avant aujourd'hui.
  const firstMonday = creationFormat === "TARGET_DATE" ? mondayOnOrAfter(today) : addDays(mondayOnOrAfter(today), -7 * MONDAYS_BEFORE);
  const startMonday = draft.startDate !== null && creationFormat !== "TARGET_DATE" && mondayOnOrAfter(draft.startDate) < firstMonday ? mondayOnOrAfter(draft.startDate) : firstMonday;
  const mondays = Array.from({ length: MONDAYS_BEFORE + MONDAYS_AFTER + 1 }, (_, index) => addDays(startMonday, 7 * index));
  // D-703, fin fixe (22/12/2026) : « Le début peut bouger tant que le programme n'a pas commencé : nouveau début jamais dans le passé,
  // aucune séance réalisée (D-706) ». Début d'aujourd'hui : programme commencé [interprétation].
  const startMovable = (start: LocalDate | null) => start !== null && start > today && startedOn.size === 0;
  const contextFor = (start: LocalDate | null, base: CalendarSetting): MutationContext | null =>
    // Structure appliquée immédiatement (Hermann, 13/12/2026) : phases, plan et mutations lisent la structure, pas les versions des séances.
    start === null || base.prescribedDays < 1
      ? null
      : { calendar: computeProgramStructure(previewVersions(start, base)), today, endFixed: draft.endFixed === true, anchorDate: start, startMovable: startMovable(start) };
  const context = contextFor(draft.startDate, current);
  // P-2 (Hermann, 12/12/2026) : nom propre à la phase, vide par défaut ; vide, la phase affiche le nom du programme et le suit.
  const programName = draft.name.trim() === "" ? t.namePlaceholder : draft.name.trim();
  // D-703 (« Avec phases : Nom vide avec le libellé gris « Phase 1 » ») : phases affichées, une phase sans nom porte « Phase N ».
  const phasesShown = current.phasesHidden !== true;
  const defaultPhaseName = (index: number) => fillTemplate(tph.defaultName, { n: String(index + 1) });
  const phaseName = (name: string | undefined, index: number) => (name === undefined || name.trim() === "" ? (phasesShown ? defaultPhaseName(index) : programName) : name);
  const phaseItems: PhaseItem[] = current.phases.map((phase, index) => ({
    id: phase.id,
    name: phaseName(phase.name, index),
    storedName: phase.name ?? "",
    // Hermann, 18/12/2026 : « la durée de la première phase doit refléter sa durée réelle […] Ecrire X semaine et Y jours si besoin » ;
    // période personnalisée : « Retirer "N périodes" du sous titre des phases » → « 30 jours ». [Périodes (D-703) — remplacé.]
    durationText: realPhaseText(context?.calendar ?? null, phase.id, current) ?? periodsText(currentPeriods(current, null, phase.id), current.periodDays),
    time: phaseTimeOf(context?.calendar ?? null, phase.id, today),
  }));
  const selectedPhase = phaseItems.find((phase) => phase.id === selectedPhaseId) ?? null;
  // D-711 : programme « Cycles avec allègement » — « le « + » d'une phase (et l'appui long « Ajouter avant / après ») ajoute un cycle
  // entier, Charge N puis Allégée N ; supprimer une charge supprime aussi son Allégée ».
  const cyclic = isCycleSetting(current);
  const addResult = context === null ? null : cyclic ? addCycle(current, ["c", "d"], deloadNames, context) : addPhase(current, "c", context);
  // D-703, fin fixe : sans choix possible, le geste reste proposé et affiche l'alerte de la fin fixe.
  const offered = (result: MutationResult) => result.status !== "REFUSED" || result.reason === "FIXED_END";
  const addAvailable = addResult !== null && offered(addResult);
  // D-703 (PROG 19c) : « + » de la phase sélectionnée, insertion juste après elle (même règle que « Ajouter une phase après »).
  const insertion = (id: string, targetId: string, side: InsertSide, ctx: MutationContext): MutationResult =>
    cyclic ? insertCycle(current, [id, `${id}-d`], targetId, side, deloadNames, ctx) : insertPhase(current, id, targetId, side, ctx);
  const addAfterAvailable = context !== null && selectedPhaseId !== null && offered(insertion("plus", selectedPhaseId, "AFTER", context));
  const newPhaseId = () => {
    phaseSeqRef.current += 1;
    return freshPhaseId(phaseSeqRef.current);
  };
  /**
   * Nom par défaut « Phase N » de la phase ajoutée (position à l'ajout ; choix C19 du lot 3). Seule la phase ajoutée est nommée : la
   * phase unique coupée par le premier « + » garde son nom, vide par défaut (P-2, P-4).
   */
  const named = (next: CalendarSetting, added: string | undefined): CalendarSetting => ({
    ...next,
    phases: next.phases.map((phase, index) => (phase.id === added && phase.name === undefined ? { ...phase, name: fillTemplate(tph.defaultName, { n: String(index + 1) }) } : phase)),
  });
  const applyPhaseResult = (result: MutationResult, select?: string | null, added?: string, title?: string) => {
    if (result.status === "REFUSED") {
      if (result.reason === "FIXED_END") Alert.alert(tph.fixedEndAlert);
      else setPhaseNotice(phaseReason(result.reason));
      return;
    }
    // Un choix qui déplace le début (fin fixe) passe par le nouveau début ; la fin, recalculée, reste la même.
    const apply = (next: CalendarSetting, start: LocalDate | null) => {
      setPhaseNotice(null);
      if (start !== null && start !== draft.startDate) setPeriod(start, named(next, added));
      else changeSetting(named(next, added));
      if (select !== undefined) setSelectedPhaseId(select);
    };
    if (result.status === "OK") apply(result.setting, null);
    else chooseFixedEnd(result.options, title, (option) => apply(option.setting, option.start));
  };
  /**
   * D-703, « Fin fixe — la fin ne bouge pas » (Hermann, 22/12/2026) : feuille d'actions native des choix restants ; un seul choix :
   * appliqué sans feuille ; toucher en dehors annule (iOS 26 : l'action d'annulation répond au toucher en dehors). [Confirmations de
   * report ou d'avancement de la fin — remplacées.]
   */
  const fixedEndLabel = (option: FixedEndOption) => {
    const name = phaseItems.find((phase) => phase.id === option.phaseId)?.name ?? "";
    if (option.choice === "SHORTEN_NEXT") return fillTemplate(tph.shortenPhase, { name });
    if (option.choice === "ADVANCE_START") return tph.advanceStart;
    if (option.choice === "DELAY_START") return tph.delayStart;
    return fillTemplate(tph.extendPhase, { name });
  };
  const chooseFixedEnd = (options: readonly FixedEndOption[], title: string | undefined, run: (option: FixedEndOption) => void) => {
    if (options.length === 1) {
      run(options[0]!);
      return;
    }
    const labels = options.map(fixedEndLabel);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions({ ...(title === undefined ? {} : { title }), options: [...labels, tph.cancel], cancelButtonIndex: options.length }, (choice) => {
        const option = options[choice];
        if (option !== undefined) run(option);
      });
      return;
    }
    Alert.alert(title ?? "", undefined, [...options.map((option, index) => ({ text: labels[index], onPress: () => run(option) })), { text: tph.cancel, style: "cancel" as const }]);
  };
  // D-703 : « + » ajoute une phase à la fin, de même durée que la précédente ; elle est sélectionnée. [Moitié prise sur la précédente
  // (P5), premier « + » qui coupe la phase unique (P-4) — remplacés.]
  const addPhaseAction = () => {
    if (context === null) return;
    const id = newPhaseId();
    if (cyclic) {
      applyPhaseResult(addCycle(current, [id, newPhaseId()], deloadNames, context), id, id);
      return;
    }
    applyPhaseResult(addPhase(current, id, context), id, id);
  };
  // D-703 : « Ajouter une phase avant / après » (menu contextuel) ; la phase insérée est sélectionnée.
  const insertPhaseAction = (targetId: string, side: InsertSide) => {
    if (context === null) return;
    const id = newPhaseId();
    if (cyclic) {
      applyPhaseResult(insertCycle(current, [id, newPhaseId()], targetId, side, deloadNames, context), id, id);
      return;
    }
    applyPhaseResult(insertPhase(current, id, targetId, side, context), id, id);
  };
  const renamePhase = (id: string, name: string) =>
    changeSetting({ ...current, phases: current.phases.map((phase) => (phase.id === id ? { ...phase, name } : phase)) });
  /**
   * D-703 (Hermann, 15/12/2026) : appui long sur une phase, menu contextuel natif — « Ajouter une phase avant », « Ajouter une phase
   * après », « Supprimer la phase » (rouge, seulement si la phase n'a pas commencé ; « Terminer la phase » pour la phase en cours).
   * Une insertion impossible (sa place est passée ou en cours) n'est pas proposée [interprétation].
   */
  /**
   * Recette du 15/12/2026, point 95 (Hermann : « Période calendaire : après confirmation de la terminaison de la phase, rien de
   * particulier ne se passe ») : en hebdomadaire, une phase en cours qui finit déjà cette semaine ne peut pas finir plus tôt ;
   * « Terminer la phase » n'est alors pas proposé [interprétation retenue par Claude, à valider : option masquée plutôt qu'un message].
   * Arbitrage de Hermann du 16/12/2026 (« 105 - La phase se termine déjà dimanche ») : l'option reste proposée ; la toucher affiche
   * « La phase se termine déjà dimanche. » (en période glissante : « … déjà ce soir. » [interprétation]). [Option masquée — remplacé.]
   */
  const terminates = (id: string) => {
    if (context === null) return false;
    return terminatePhase(current, id, context).status !== "REFUSED";
  };
  const terminatesNothing = (id: string) => {
    if (context === null) return false;
    const result = terminatePhase(current, id, context);
    return result.status !== "REFUSED" && result.setting === current;
  };
  // Recette du 25/12/2026, point F (Hermann : « l'option terminer la phase existe toujours alors qu'on a déjà appuyé sur Terminer la
  // phase. Il faut que l'option soit « Phase terminée manuellement », grisée et inactive ») : phase terminée par l'utilisateur et que
  // « Terminer la phase » ne changerait plus. Une phase qui finit d'elle-même cette semaine garde l'arbitrage du point 105.
  const markTerminated = (setting: CalendarSetting, id: string): CalendarSetting | null =>
    setting.phases.some((phase) => phase.id === id && phase.terminated !== true)
      ? { ...setting, phases: setting.phases.map((phase) => (phase.id === id ? { ...phase, terminated: true as const } : phase)) }
      : null;
  const terminatedManually = (id: string) => current.phases.some((phase) => phase.id === id && phase.terminated === true) && terminatesNothing(id);
  const endsProgram = (id: string) =>
    stored !== null && draft.endFixed === true && phaseItems[phaseItems.length - 1]?.id === id && phaseItems.find((phase) => phase.id === id)?.time === "CURRENT";
  const phaseMenu = (id: string): readonly PhaseMenuOption[] => {
    if (context === null) return [];
    const item = phaseItems.find((phase) => phase.id === id);
    if (item === undefined) return [];
    const options: PhaseMenuOption[] = [];
    // Recette du 25/12/2026, point N : en cycles, « un cycle » à la place de « une phase » dans ce menu.
    if (offered(insertion("menu", id, "BEFORE", context)))
      options.push({ key: "before", label: cyclic ? tph.addCycleBefore : tph.addBefore, destructive: false, run: () => insertPhaseAction(id, "BEFORE") });
    if (offered(insertion("menu", id, "AFTER", context)))
      options.push({ key: "after", label: cyclic ? tph.addCycleAfter : tph.addAfter, destructive: false, run: () => insertPhaseAction(id, "AFTER") });
    // D-711 : en cycles, la suppression retire le cycle entier ; proposée seulement si le cycle peut l'être (aucune de ses phases commencée).
    const deletable = cyclic ? item.time === "FUTURE" && removeCycle(current, id, deloadNames, context, "END").status !== "REFUSED" : item.time === "FUTURE" && current.phases.length > 1;
    // Recette du 26/12/2026, point N (Hermann : « programme en cycle, appui long sur une phase : remplacer « Supprimer la phase » par
    // « Supprimer le cycle » dans le popover. »).
    if (deletable) options.push({ key: "delete", label: cyclic ? tph.deleteCycle : tph.delete, destructive: true, run: () => deletePhase(id) });
    // D-703 (Hermann, 22/12/2026, registre 50eefe8ea) : dernière phase en fin fixe, « Terminer le programme » à la place de « Terminer
    // la phase » — action et confirmation de la liste des programmes (PROG 7c) ; aucune phase allongée, la fin planifiée ne bouge pas.
    // [Entrée non proposée (blocage provisoire, À CLARIFIER) — remplacé.]
    else if (endsProgram(id))
      options.push({ key: "terminate-program", label: tph.terminateProgram, destructive: false, run: askEndProgram });
    // Recette du 25/12/2026, point F (Hermann : « Oui, si la phase est déjà terminée. ») : même option grisée et inactive que la carte.
    else if (item.time === "CURRENT" && stored !== null && terminatedManually(id))
      options.push({ key: "terminated", label: tph.terminatedManually, destructive: false, disabled: true, run: () => undefined });
    else if (item.time === "CURRENT" && stored !== null && terminates(id)) options.push({ key: "terminate", label: tph.terminate, destructive: false, run: () => terminate(id) });
    return options;
  };
  /**
   * M3 : supprimer une phase à venir, à l'enregistrement. D-703 (Hermann, 18/12/2026) : fin libre, le programme raccourcit, sans
   * question ; fin fixe, feuille d'actions native « Supprimer la phase <nom> ? » — « Allonger <phase précédente> », « Allonger <phase
   * suivante> », « Retarder le début du programme » (si le programme n'a pas commencé ; D-703 du 22/12/2026) ; un choix sans objet
   * n'apparaît pas, un seul s'applique sans feuille (`chooseFixedEnd`). [« Avancer la fin du programme » — remplacé le 22/12/2026.
   * Durée rendue à la précédente (P6), deux phases : la restante couvre tout le programme (P-5) — remplacés.]
   */
  const deletePhase = (id: string) => {
    if (context === null) return;
    if (draft.endFixed !== true) {
      // D-711 : cycle entier (la charge et son allégée), mêmes reports D-703 appliqués à sa durée.
      applyPhaseResult(cyclic ? removeCycle(current, id, deloadNames, context, "END") : removePhase(current, id, context, "END"), null);
      return;
    }
    const index = phaseItems.findIndex((phase) => phase.id === id);
    if (index < 0) return;
    const result = cyclic ? cycleRemovalChoices(current, id, deloadNames, context) : removalChoices(current, [id], context);
    applyPhaseResult(result, null, undefined, fillTemplate(tph.deleteTitle, { name: phaseItems[index]!.name }));
  };
  const openPhaseDuration = (id: string, periods: number) => {
    phaseDurationRef.current?.measureInWindow((x, y, width, height) => setPhaseWheel({ anchor: { x, y, width, height }, id, periods }));
  };
  /**
   * D-703 (Hermann, 15/12/2026) : durée d'une phase. Fin libre : les suivantes et la fin se décalent, sans question. Fin fixe (22/12/2026) :
   * feuille d'actions des choix de `resizePhase` (`chooseFixedEnd`), la fin ne bouge pas. [Phase qui suit compensant d'office, puis
   * confirmation de déplacer la fin — remplacé. M6, dialogue « Repousser le programme / Réduire la phase suivante » (D-670) — remplacé.]
   */
  const resizeFlow = (id: string, periods: number) => {
    if (context === null || periods === currentPeriods(current, context.calendar, id)) return;
    applyPhaseResult(resizePhase(current, id, periods, context));
  };
  /**
   * M7 (D-633, A07, P7) : « Terminer la phase » en cours, confirmé par le dialogue natif (« Terminer » / « Annuler »). D-703 : fin
   * libre, la fin avance ; fin fixe, la phase qui suit s'allonge (dernière phase : « Terminer le programme », D-703 du 22/12/2026).
   * [Dernière phase en fin fixe, message annonçant la nouvelle fin — remplacé le 22/12/2026.]
   * Écrit aussitôt ; si la fin avance et retire des créneaux, « N créneaux seront supprimés » est confirmé d'abord (D-543).
   * [Choix « Avancer la fin du programme » / « Allonger la phase suivante » (D-670) — remplacé.]
   */
  const terminateFlow = (id: string, base: CalendarSetting) => {
    if (stored === null) return;
    const baseContext = contextFor(stored.startDate, base);
    if (baseContext === null) return;
    const index = base.phases.findIndex((phase) => phase.id === id);
    if (index < 0) return;
    const name = phaseName(base.phases[index]?.name, index);
    const lead = base.periodMode === "CALENDAR" ? tph.terminateWeek : tph.terminateTonight;
    const result = terminatePhase(base, id, baseContext);
    if (result.status !== "OK") {
      if (result.status === "REFUSED") setPhaseNotice(phaseReason(result.reason));
      return;
    }
    Alert.alert(fillTemplate(tph.terminateTitle, { name }), lead, [
      { text: tph.terminate, onPress: () => confirmTermination(result.setting) },
      { text: tph.cancel, style: "cancel" },
    ]);
  };
  const confirmTermination = (next: CalendarSetting) => {
    if (stored === null) return;
    const end = computeProgramCalendar(previewVersions(stored.startDate, next)).end;
    programs.periodAdjustment(routines.map((routine) => routine.id), { start: stored.startDate, end: stored.endDate }, { start: stored.startDate, end }).then(
      (adjustment) => {
        if (adjustment.count > 0) setTerminateConfirm({ setting: next, count: adjustment.count });
        else commitSetting(next);
      },
      () => setSaveFailed(true),
    );
  };
  /** Écriture immédiate d'un réglage (« Terminer la phase ») : l'écran reste ouvert sur le programme enregistré. */
  const commitSetting = (next: CalendarSetting) => {
    if (stored === null || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    programs
      .commitEdit({ programId: stored.id, draft: draftFromProgram(stored), detach: [], attach: [], adjust: true, fingerprint: null, setting: next })
      .then(async (result) => {
        if (result.status !== "SAVED") throw new Error(result.status);
        const loaded = await programs.calendarVersions(result.program.id);
        setStored(result.program);
        setDraft(draftFromProgram(result.program));
        setVersions(loaded);
        const last = loaded[loaded.length - 1]?.setting ?? next;
        setSetting(last);
        setStoredSetting(last);
        loadRoutines();
      })
      .then(
        () => {
          savingRef.current = false;
          setSaving(false);
        },
        (error: unknown) => {
          console.error("La phase n'a pas pu être terminée.", error);
          savingRef.current = false;
          setSaving(false);
          setSaveFailed(true);
        },
      );
  };
  const askEndProgram = () => {
    if (stored === null) return;
    programs.deletionPlan(stored.id).then(
      (plan) => {
        if (plan !== null) setEndingProgram(plan);
      },
      (error: unknown) => console.error("Le programme n'a pas pu être terminé.", error),
    );
  };
  const endProgram = (mode: ProgramDeletionMode) => {
    if (stored === null || endingRef.current) return;
    endingRef.current = true;
    setEndingProgram(null);
    programs.deleteProgram(stored.id, mode).then(
      () => leave(),
      (error: unknown) => {
        endingRef.current = false;
        console.error("Le programme n'a pas pu être terminé.", error);
      },
    );
  };
  const terminate = (id: string) => {
    if (stored === null) return;
    if (terminatesNothing(id)) {
      // Recette du 25/12/2026, test 718 (Hermann : « je termine une phase qui doit se terminer dans la semaine. Lorsque je fais un appui
      // long, le popover affiche toujours l'option de terminer la phase, au lieu de mentionner que le cycle est déjà terminé ») : le
      // message du point 105 est gardé ; la phase reçoit la marque de sa fin manuelle, sans changer de dates (« Phase terminée
      // manuellement » ensuite). Brouillon modifié : message seul, aucune écriture partielle (A07) [interprétation].
      const marked = changed ? null : markTerminated(current, id);
      Alert.alert(isWeeklyPeriod(current) ? tph.terminateAlreadyWeek : tph.terminateAlreadyTonight, undefined, [
        { text: tph.terminateAlreadyOk, onPress: () => (marked === null ? undefined : commitSetting(marked)) },
      ]);
      return;
    }
    if (!changed) {
      terminateFlow(id, current);
      return;
    }
    // A07 : aucune mutation partielle ni annulation trompeuse.
    Alert.alert(tph.draftTitle, tph.draftMessage, [
      { text: tph.draftSave, onPress: save },
      {
        text: tph.draftDiscard,
        style: "destructive",
        onPress: () => {
          const base = storedSetting ?? current;
          setDraft(draftFromProgram(stored));
          setSetting(base);
          setAttaching([]);
          setDetaching(new Set());
          terminateFlow(id, base);
        },
      },
      { text: tph.back, style: "cancel" },
    ]);
  };
  // Durée courante (dernière phase : celle de sa bande, P3) — la même que dans son cadre.
  const selectedPeriods =
    selectedPhaseId === null ? 0 : context !== null ? currentPeriods(current, context.calendar, selectedPhaseId) : (current.phases.find((phase) => phase.id === selectedPhaseId)?.periods ?? 0);
  const overflow = context?.calendar.overflow ?? 0;

  // ——— Plan du programme (lot 4 ; D-633, D-672) ———
  const planCalendar = context?.calendar ?? null;
  const categories = new Map<string, CatalogueCategoryRef>();
  for (const projection of projections.values()) for (const category of projection.categories) categories.set(category.id, category);
  // Correction acceptée le 17/12/2026 (même diagnostic) : créneaux à venir non commencés d'une routine recalculée pris dans la routine
  // affichée, comme sa barre. [Créneaux de la routine enregistrée jusqu'à l'enregistrement du programme — remplacé.]
  const startedSlots = new Set((planData?.executions ?? []).flatMap((execution) => (execution.link === null ? [] : [`${execution.link.routineId}|${execution.link.occurrenceKey}`])));
  const slotStarted = (routineId: string, key: string) => startedSlots.has(`${routineId}|${key}`);
  // Refonte A : créneaux du brouillon, tels que le dépôt les fournira après l'enregistrement (semaines allégées, position dans le cycle,
  // créneaux par palier compris). [Créneaux des routines recalculées à l'écran (`withDraftDeload`, `routineOccurrences`) — remplacé.]
  const planOccurrences: readonly Occurrence[] = planData?.occurrences ?? [];
  const planModel: ProgramPlanModel | null =
    planCalendar === null || draft.startDate === null
      ? null
      : buildProgramPlan({
          calendar: planCalendar,
          versions: structureVersions(previewVersions(draft.startDate, current)),
          today,
          routines: listed,
          occurrences: planOccurrences,
          deletedOccurrences: planData?.deletedOccurrences ?? [],
          executions: planData?.executions ?? [],
          projections,
          executionProjections: executedProjections(planData?.snapshots ?? EMPTY_SNAPSHOTS, categories),
          isPlannable: (sessionId) => projections.get(sessionId)?.status === "ACTIVE",
          now: planData?.loadedAt ?? 0,
          displayName: (routine) => routine.name,
        });
  // Vue à l'ouverture : la dernière choisie pour ce programme, sinon celle de D-633 ; plage contenant aujourd'hui ou le début.
  // Nouveau programme : aucune vue mémorisée.
  const knownView = storedId === null ? null : storedPlanView;
  const initialView = planModel === null || knownView === undefined ? null : (knownView ?? defaultPlanView(planModel.start, planModel.end, today));
  const effectiveWindow: PlanWindow | null =
    planModel === null
      ? null
      : planWindow !== null
        ? windowFor(planWindow.view, planModel.start, planModel.end, planWindow.first)
        : initialView === null
          ? null
          : windowFor(initialView, planModel.start, planModel.end, openingDay(planModel.start, planModel.end, today));
  const shiftPlan = (shift: -1 | 1) => {
    if (planModel === null || effectiveWindow === null) return;
    setPlanWindow(shiftWindow(effectiveWindow, planModel.start, planModel.end, shift));
  };
  // Changement de vue : période du jour sélectionné (calendrier), sinon du premier jour visible ; mémorisé aussitôt, hors brouillon.
  const changePlanView = (view: ProgramPlanView) => {
    if (planModel === null || effectiveWindow === null || view === effectiveWindow.view) return;
    const anchor = effectiveWindow.view === "MONTH" && selectedDay !== null ? selectedDay : effectiveWindow.first;
    setPlanWindow(windowFor(view, planModel.start, planModel.end, anchor));
    setStoredPlanView(view);
    planViewChanged.current = true;
    pendingPlanAnchor.current = null;
    // Vue calendrier : pas de cadres des phases (recette du 12/12/2026), donc plus de phase choisie ni de sa carte.
    if (view === "MONTH") setSelectedPhaseId(null);
    if (storedId !== null) programs.setPlanView(storedId, view).catch((error: unknown) => console.error("La vue du plan n'a pas pu être mémorisée.", error));
  };
  // Sélection (D-672) : une phase ou une routine ; un élément disparu n'est plus sélectionné (sa carte disparaît).
  const selectedRoutine = listed.find((routine) => routine.id === selectedRoutineId) ?? null;
  const selectRoutine = (routineId: string) => {
    setSelectedPhaseId(null);
    setSelectedRoutineId((current) => (current === routineId ? null : routineId));
  };
  const phaseNames = new Map(phaseItems.map((phase) => [phase.id, phase.name]));
  // D-694 : couleur de chaque phase, dans l'ordre des phases du réglage en cours (puis celles des réglages précédents, à la suite).
  // Cycles avec allègement (Hermann, 24/12/2026) : allègement de la couleur de sa charge, en plus clair (`phaseColorMap`).
  const phaseColors = phaseColorMap(
    draft.phaseTheme ?? DEFAULT_PHASE_THEME,
    [...phaseItems.map((phase) => phase.id), ...(planCalendar?.phases.map((span) => span.id) ?? [])],
    phaseCycleRoles([current, ...versions.map((version) => version.setting)]),
  );
  // Liste et tableau (D-692, essai) : volumes prévus séance par séance — composition de la séance aujourd'hui ; palier du jour au lot 5.
  const descriptiveShown = planModel !== null && effectiveWindow !== null && isDescriptiveView(effectiveWindow.view);
  const descriptivePlan =
    descriptiveShown
      ? buildDescriptivePlan(planModel, (mark) => (mark.sessionId === null ? [] : (projections.get(mark.sessionId)?.exerciseVolumes ?? [])), current, effectiveWindow.view === "LIST" ? "WEEK" : "PERIOD")
      : undefined;
  // Positionnement de la liste et du tableau sur la semaine de référence (D-692) : à l'ouverture de l'écran seulement, la page défile
  // jusqu'à elle, sous la zone de contexte. Changement de vue au contrôle : aucune modification de la position verticale (Hermann, 13/12/2026).
  const scrollToPlan = (y: number, top: number) => {
    if (planViewChanged.current) return;
    if (planY.current === null) {
      pendingPlanAnchor.current = { y, top };
      return;
    }
    // Sous la ligne de vue figée (et l'intertitre figé de la liste), sans marge : `y` en tient compte (Hermann, 13/12/2026).
    formRef.current?.scrollTo({ y: Math.max(0, planY.current + y - top), animated: true });
  };
  const onPlanLayout = (event: LayoutChangeEvent) => {
    planY.current = event.nativeEvent.layout.y;
    setPlanTop(event.nativeEvent.layout.y);
    const pending = pendingPlanAnchor.current;
    if (pending !== null) {
      pendingPlanAnchor.current = null;
      scrollToPlan(pending.y, pending.top);
    }
  };
  /** Volume de la phase (D-633, D-672) : prévu ; une fois commencée, réalisé / prévu, en séances et en durée. */
  const phaseVolume = (id: string): string | null => {
    const span = planCalendar?.phases.find((phase) => phase.id === id);
    if (planModel === null || span === undefined || span.bandStart === null || span.bandEnd === null) return null;
    const count = planModel.count(span.bandStart, span.bandEnd);
    const sessions = fillTemplate(count.planned === 1 ? tpl.sessionsOne : tpl.sessionsMany, { count: String(count.planned) });
    const planned = planDuration(count.plannedSeconds, count.nature);
    if (count.planned === 0) return tpl.noSessionPlanned;
    if (span.bandStart > today) return `${sessions} · ${planned}`;
    return `${count.done} / ${sessions} · ${planDuration(count.doneSeconds)} / ${planned}`;
  };
  /*
   * D-727 (Hermann, 29/12/2026 ; Figma PROG 18e) : carte de la routine sélectionnée — noms des séances, ligne Planification (« 2 jours
   * toutes les 2 semaines », sans nom des jours ; « Séance de 12'35" à 8 h ») et ligne Paliers. « Retirer la phrase de synthèse actuelle,
   * dont « N séances pendant la phase allégée » : ne jamais écrire ce que la frise montre (période, phase allégée, emplacement des
   * paliers). » [Ligne « Planning » (Hermann, 13/12/2026 : durée d'une séance, séances par semaine, total sur la phase ; D-711 : semaines
   * allégées) — remplacée.]
   */
  const routineCardTexts = (routine: Routine) => {
    // D-718 (Hermann, 27/12/2026) : la séance archivée d'un parcours « ne compte ni dans la durée ni dans le décompte du parcours ».
    const own = routine.entries
      .map((entry) => projections.get(entry.sessionId))
      .filter((projection): projection is SessionCatalogueProjection => projection !== undefined && projection.status !== "ARCHIVED");
    const names = [...new Set(own.map((projection) => projection.name))];
    const summary = draftState?.state.levelSummaries.get(routine.id) ?? null;
    const count = summary?.count ?? 0;
    return {
      sessions: routineSessionsLine(routine.name, names),
      planning: { rhythm: routineRhythmText(routine.repetition), session: routineSessionText(sessionsDurationLabel(own), formatSpokenTime(routine.time)) },
      // D-715 : pas de paliers sans répétition — ligne absente, sauf paliers déjà définis.
      levels: routine.repetition === null && count === 0 ? null : routineLevelsLine(draftState?.state.levelOutlooks?.get(routine.id) ?? null, summary?.nature ?? null, count, today),
    };
  };
  const selectedTexts = selectedRoutine === null ? null : routineCardTexts(selectedRoutine);
  const selectedCard =
    selectedTexts === null
      ? null
      : {
          texts: selectedTexts,
          planningLabel: fillTemplate(strings.programs.plan.routineCard.planningAccessibility, { value: `${selectedTexts.planning.rhythm}, ${selectedTexts.planning.session}` }),
          levelsLabel:
            selectedTexts.levels === null || selectedTexts.levels.kind === "ADD"
              ? strings.programs.plan.routineCard.addLevels
              : fillTemplate(strings.programs.levels.rowAccessibility, { value: [selectedTexts.levels.primary, selectedTexts.levels.secondary].filter((part) => part !== null).join(", ") }),
        };

  // D-673 : avec des repos insérés (qui reportent la fin), la date de fin ne peut pas être fixée.
  const fixedUnavailable = !(draft.endFixed === true) && hasInsertedRest(current);
  // Hermann, 19/12/2026 (« Pour les 3 mois, si le choix de l'utilisateur est en mois et que ça tombe juste, oui ») : durée choisie en mois
  // dans la roue et période d'un nombre exact de mois → « 3 mois ». [Durée réelle en semaines ou en jours dans tous les cas — remplacé.]
  // Unité enregistrée avec le programme (migration 070, « Oui » du 19/12/2026) : retrouvée à la réouverture.
  const exactMonths =
    draft.durationUnit === "MONTH" && draft.startDate !== null && draft.endDate !== null
      ? durationCovering(draft.startDate, boundedEnd(draft.startDate, draft.endDate), "MONTH")
      : null;
  const monthsShown =
    exactMonths !== null && draft.startDate !== null && draft.endDate !== null && durationEnd(draft.startDate, exactMonths) === boundedEnd(draft.startDate, draft.endDate)
      ? exactMonths.count
      : null;
  /**
   * D-702, « Durée et fin d’un programme avec repos insérés » (Hermann, 22/12/2026, « je valide ») : durée réelle de Début à Fin, repos
   * insérés compris, dans l’unité actuelle. [P1 du 11/12/2026 : durée d’entraînement — remplacé.] Calcul de la fin inchangé.
   */
  // Durée affichée de la structure saisie (bande de contexte), comme les phases : calendrier de la saisie, sans attendre le brouillon.
  const draftSetting = setting ?? initialCalendarSetting(1);
  const draftVersions =
    draft.startDate === null || draftSetting.prescribedDays < 1
      ? null
      : versions.length === 0
        ? [{ effectiveFrom: draft.startDate, anchorDate: draft.startDate, setting: draftSetting }]
        : withNewVersion(versions, draftSetting, draft.startDate, programs.today());
  const draftCalendar = draftVersions === null ? null : computeProgramCalendar(draftVersions);
  const insertedRestDays =
    draftCalendar === null || draft.startDate === null || draft.endDate === null || !hasInsertedRest(current)
      ? 0
      : draftCalendar.days.filter((day) => day.restMode === "INSERTED" && day.date >= draft.startDate! && day.date <= draft.endDate!).length;
  const shownDuration: PeriodDuration =
    insertedRestDays === 0 || draft.startDate === null || draft.endDate === null
      ? duration
      : isWeeklyPeriod(current) && phasesDriveDuration(current)
        ? { unit: "WEEK", count: Math.ceil((periodDayCount(draft.startDate, draft.endDate) + partialWeekGap(current, draft.startDate)) / 7) }
        : durationOfDays(periodDayCount(draft.startDate, draft.endDate));
  const durationText =
    draft.startDate === null || draft.endDate === null
      ? t.chooseDate
      : monthsShown !== null
        ? `${monthsShown} ${unitLabel("MONTH", monthsShown)}`
        : `${shownDuration.count} ${unitLabel(shownDuration.unit, shownDuration.count)}`;
  const restShare =
    insertedRestDays === 0
      ? null
      : periodWeekly && insertedRestDays % 7 === 0
        ? `${insertedRestDays / 7} ${unitLabel("WEEK", insertedRestDays / 7)}`
        : `${insertedRestDays} ${unitLabel("DAY", insertedRestDays)}`;
  const restShareLine =
    restShare === null ? null : (
      <Text style={styles.periodHint} testID="program-period-duration-rests">
        {fillTemplate(t.durationRests, { value: restShare })}
      </Text>
    );
  // D-704 (22/12/2026) : libellés des cartes de création ; la carte des dates d’un programme existant les garde.
  const durationLabel = creationFormat !== null ? t.programDuration : t.duration;
  const cyclesCard = creationFormat === "DELOAD";
  // Hermann, 18/12/2026 : ligne « Période » sous « Structuré par phases » ; « Rythme des phases » quand il y a des phases.
  const periodLabel = cyclesCard ? tn.cyclePeriod : phasesShown ? t.phaseRhythm : t.period;
  const periodValue = periodWeekly ? (cyclesCard ? tn.cyclePeriodWeek : t.periodWeekly) : `${current.periodDays} ${t.periodDays}`;
  const periodHint = cyclesCard
    ? tn.cyclePeriodHint
    : phasesShown
    ? periodWeekly
      ? t.phaseRhythmWeeklyHint
      : fillTemplate(t.phaseRhythmCustomHint, { days: String(current.periodDays) })
    : periodWeekly
      ? t.periodWeeklyHint
      : t.periodCustomHint;
  const periodLine = (
    <>
        {/* Hermann, 18/12/2026 : « mettre la ligne "Période" sous la ligne Phases, remplacer "Période" par "Rythme des phases" » (avec des
            phases ; sans phases : « Période »). [Juste avant le thème (D-701) — remplacé.] D-701 : ligne « Période » (Figma PROG 13c `14409:25937`, PROG 13g `14827:26928`) — valeur à droite
            (« Hebdomadaire » ou « N jours »), explication grise dessous ; déployée : segmenté natif « Hebdomadaire | Personnalisée »,
            puis, en personnalisée, roulette native « N jours ». */}
        <Pressable
          onPress={() => {
            setPeriodReason(null);
            selectRow("PERIOD");
          }}
          accessibilityRole="button"
          accessibilityLabel={`${periodLabel}, ${periodValue}`}
          accessibilityState={{ selected: selectedRow === "PERIOD" }}
          testID="program-period-period"
        >
          <View style={[styles.periodRow, cardRow]}>
            <Text style={styles.periodRowLabel} testID="program-period-period-label">
              {periodLabel}
            </Text>
            <View style={[styles.periodRowValue, selectedRow === "PERIOD" ? styles.periodRowValueSelected : null]}>
              <Text style={styles.periodRowValueText} testID="program-period-period-value">
                {periodValue}
              </Text>
            </View>
          </View>
          <Text style={styles.periodHint} testID="program-period-period-hint">
            {periodReason ?? periodHint}
          </Text>
        </Pressable>
        <PeriodDrawer open={selectedRow === "PERIOD"} height={SEGMENT_ZONE + (periodWeekly ? 0 : WHEEL_HEIGHT)} separator={<View style={styles.separator} />} testID="program-period-period-drawer">
          <View style={styles.periodSegmentZone}>
            <Segmented
              options={[
                { value: "CALENDAR", label: t.periodWeekly, available: periodWeekly || !periodModeLocked },
                { value: "ROLLING", label: t.periodCustom, available: !periodWeekly || !periodModeLocked },
              ]}
              value={current.periodMode}
              onChange={(mode) => (mode === current.periodMode ? undefined : changePeriod(mode as PeriodMode, mode === "CALENDAR" ? 7 : current.periodDays))}
              testID="program-period-mode-segmented"
            />
          </View>
          {periodWeekly ? null : (
            // Règle des mouvements (motion.ts ; Hermann, 16/12/2026) : la roulette apparaît et disparaît en fondu.
            <FadeView style={styles.wheel} testID="program-period-days-wheel-zone">
              <PlanningWheel
                height={WHEEL_HEIGHT}
                columns={[
                  {
                    values: PERIOD_DAY_VALUES,
                    selected: current.periodDays,
                    unit: t.periodDays,
                    onChange: (days) => changePeriod("ROLLING", days),
                    accessibilityLabel: fillTemplate(t.periodDaysAccessibility, { value: String(current.periodDays) }),
                    testID: "program-period-days-wheel",
                  },
                ]}
                android={null}
              />
            </FadeView>
          )}
        </PeriodDrawer>
    </>
  );
  const startText = draft.startDate === null ? t.chooseDate : formatDayMonthYear(draft.startDate);
  const endText = draft.endDate === null ? t.chooseDate : formatDayMonthYear(draft.endDate);
  const endFixed = draft.endFixed === true;
  const phaseTheme = draft.phaseTheme ?? DEFAULT_PHASE_THEME;

  // Contre-recette du 23/11/2026 (m) : « Créer un programme » (création, copie) ; « Modifier le programme » (programme ouvert
  // depuis le catalogue). Un nouveau programme enregistré pour planifier reste en création.
  const title = params.programId === undefined ? t.titleNew : t.titleEdit;
  // Hermann, 19/12/2026 (vidéo : à la disparition du clavier, le nom de la phase reste derrière le plan) : « le glissement du cadre des
  // informations de la phase, ou de la routine, ne glisse sous le plan que s'il chevauche le bouton enregistrer lorsqu'il existe, ou le
  // bas du cadre quand il n'existe pas. Dans le cas contraire il reste "figé" au plan sans glisser dessous. » — réserve basse jusqu'au
  // haut d'« Enregistrer » affiché, sinon nulle (bas de l'écran). [D-634 (C21) : au-dessus d'« Enregistrer » et du bouton « + »
  // superposés, plus l'espacement standard — remplacé sur cet écran.]
  const saveShown = cardOpen || structureOpen ? canSaveAtOpen : canSave;
  const bottomReserve = saveShown ? actionZone.scrollReserve - finalActionContentPadding(Platform.OS, insets.bottom).top : 0;
  // Recette du 25/12/2026, L : tout le contenu tient dans la hauteur visible de la page. Régression du 01/01/2027 (Hermann : « si le
  // contenu n'est pas visible sur tout l'écran il doit normalement glisser vers le haut jusqu'au contrôle segmenté, puis se figer et
  // continuer de glisser vers le haut sous la frise ») : la zone basse (dégradé d'« Enregistrer ») reste posée même quand le bouton est
  // masqué ; un contenu qui finit sous elle n'est pas visible et ne « tient » donc pas. [Réserve nulle sans « Enregistrer » — remplacé.]
  const visibleBottomReserve = actionZone.scrollReserve - finalActionContentPadding(Platform.OS, insets.bottom).top;
  const contentFits = contentBottom !== null && pageViewport > 0 && contentBottom + visibleBottomReserve <= pageViewport + 0.5;

  const summary = (label: string, value: string, row: PeriodRow, testID: string, trailing?: ReactNode, ref?: RefObject<View | null>) => (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={() => toggleCard(row)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      accessibilityState={{ expanded: cardOpen }}
      style={styles.summaryBlock}
      testID={testID}
    >
      <Text style={styles.summaryLabel}>{label}</Text>
      <View style={styles.summaryValueLine}>
        <Text style={styles.summaryValue} numberOfLines={1}>
          {value}
        </Text>
        {trailing}
      </View>
    </Pressable>
  );
  const row = (key: PeriodRow, label: string, value: string, testID: string, ref?: RefObject<View | null>, leading?: ReactNode) => (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={rowLocked(key) ? undefined : () => selectRow(key)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      accessibilityState={{ selected: selectedRow === key, disabled: rowLocked(key) }}
      style={[styles.periodRow, cardRow]}
      testID={testID}
    >
      <Text style={styles.periodRowLabel}>{label}</Text>
      <View style={[styles.periodRowValue, selectedRow === key ? styles.periodRowValueSelected : null, leading !== undefined ? styles.periodRowValueLeading : null]}>
        {leading}
        <Text style={[styles.periodRowValueText, rowLocked(key) ? styles.periodRowValueComputed : null]}>{value}</Text>
      </View>
    </Pressable>
  );
  /**
   * D-633, 20/12/2026 (Hermann : « uniquement le cadenas barré ou pas », « Oui ») : « Date de fin », cadenas bleu touchable devant la date —
   * ouvert = fin libre, fermé = fin fixe ; toucher le cadenas bascule, toucher la date la modifie. Objectif date : fermé, grisé, non
   * modifiable (D-704). [Interprétation C1 : fin fixe indisponible (repos insérés) → grisé, non touchable, message inchangé.] Règles de fin
   * libre / fixe inchangées. [Ligne « Fin » et interrupteur « Date de fin fixe » — remplacés.]
   */
  const endRow = () => {
    const lockDisabled = fixedUnavailable || creationFormat === "TARGET_DATE";
    return row(
      "END",
      creationFormat !== null ? t.programEnd : t.endDate,
      endText,
      "program-period-end",
      undefined,
      <EndLock fixed={endFixed} disabled={lockDisabled} onToggle={() => update({ endFixed: !endFixed })} />,
    );
  };

  // Phases (D-633, PROG 16 et 17) : « Sans phase » avec « + », ou en-tête des phases, et leurs messages.
  const selectPhase = (id: string) => {
    setSelectedRoutineId(null);
    setSelectedPhaseId((current) => (current === id ? null : id));
  };
  const phaseNotices =
    phaseNotice === null && overflow <= 0 ? null : (
      <>
        {phaseNotice === null ? null : (
          <FadeText style={styles.notice} accessibilityLiveRegion="polite" testID="program-phase-notice">
            {phaseNotice}
          </FadeText>
        )}
        {overflow > 0 ? (
          <Text style={styles.notice} testID="program-phase-overflow">
            {fillTemplate(overflow === 1 ? tph.overflowOne : tph.overflowMany, { count: String(overflow) })}
          </Text>
        ) : null}
      </>
    );
  const phasesBlock = (
    <>
      <PhaseHeader
        phases={phaseItems}
        selectedId={selectedPhase?.id ?? null}
        onSelect={selectPhase}
        onAddFirst={addPhaseAction}
        addAvailable={addAvailable}
      />
      {phaseNotice === null ? null : (
        <FadeText style={styles.notice} accessibilityLiveRegion="polite" testID="program-phase-notice">
          {phaseNotice}
        </FadeText>
      )}
      {overflow > 0 ? (
        <Text style={styles.notice} testID="program-phase-overflow">
          {fillTemplate(overflow === 1 ? tph.overflowOne : tph.overflowMany, { count: String(overflow) })}
        </Text>
      ) : null}
    </>
  );
  return (
    <>
    {catalogueReader}
    <GestureHandlerRootView style={styles.gestureRoot}>
    <ScreenFade shown={screenShown}>
    <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>
      {/* Lot 3 (D-633, CE-PROG-02-C) : plein écran au gabarit de la composition — en-tête fixe (croix, titre), pas de coche. */}
      {/* Recette du 12/12/2026 (Hermann : « mettre la zone de contexte au bon format standard (courbure, sous le bouton d'action,
          dégradé, transparent…) » ; « il y a un composant standard à utiliser ») : haut standard `NativeSheetTop` — en-tête
          (croix, titre, pas de coche), zone de contexte `ContextBand` fondue vers la transparence avec halo et courbure sous la
          croix, posés par-dessus la liste qui défile derrière ; marge haute de la zone sûre (plein écran).
          [En-tête `FixedHeader` et bande pleine propre à l'écran — remplacé.] */}
      <NativeSheetTop
        title={title}
        onClose={() => {
          // D-716 (Hermann, 26/12/2026) : « Quitter le programme avec des modifications non enregistrées demande « Enregistrer » ou
          // « Abandonner » (même principe que A07) » — toute modification du programme (champs, période, phases, repos, routines
          // planifiées, rattachées, retirées ou modifiées, paliers). Création : travail fait depuis l'ouverture (routine planifiée ou
          // rattachée, routine ou paliers modifiés). « Abandonner » rétablit tout (croix p4-croix) ; « Enregistrer » est la coche.
          // [Seuls les paliers et les routines modifiés demandaient confirmation (« Continuer » / « Annuler les modifications ») —
          // remplacé.]
          const work = attaching.length > 0 || routineChanges.size > 0;
          if (!(params.programId === undefined ? work : changed)) {
            leave();
            return;
          }
          // Recette du 26/12/2026 (r2512-routine-rattachee-croix, Hermann : « Retirer l'option "Enregistrer" de la fenêtre de
          // dialogue, ne conserver que "Abandonner" et "Annuler" (remplacer "Abandonner" par "Confirmer" et "Retour" par
          // "Annuler") ») : « Confirmer » abandonne les modifications et quitte ; « Annuler » reste sur le programme.
          // [Même dialogue que A07 (Enregistrer, Abandonner, Retour) — remplacé.]
          Alert.alert(tph.draftTitle, t.leaveMessage, [
            { text: t.leaveDiscard, style: "destructive" as const, onPress: leave },
            { text: t.leaveCancel, style: "cancel" as const },
          ]);
        }}
        closeAccessibilityLabel={t.cancel}
        headerBackground={colors.catalogueProgramsBackground}
        bandColor={colors.catalogueProgramsContext}
        topInset={insets.top}
        band={
      /* Zone de contexte : nom, puis Début, Durée, Fin (libellé gris, valeur bleue) ; cadenas après une fin fixe (D-673). */
      <View style={styles.bandContent} testID="program-context">
        <TextInput
          value={draft.name}
          onChangeText={(name) => update({ name })}
          placeholder={t.namePlaceholder}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t.nameAccessibility}
          style={styles.name}
          returnKeyType="done"
          testID="program-name"
        />
        <View style={styles.summary}>
          {summary(t.start, startText, "START", "program-start-date")}
          {summary(t.duration, durationText, "DURATION", "program-duration")}
          {summary(t.end, endText, "END", "program-end-date", endFixed ? <LockGlyph testID="program-end-fixed-lock" /> : undefined)}
        </View>
      </View>
        }
        renderScroll={(topHeight) => (
      <SwipeScrollLockContext.Provider value={lockList}>
        <Animated.ScrollView
          ref={formRef}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: pageScrollY } } }], { useNativeDriver: true, listener: onPageScroll })}
          onContentSizeChange={(_, height) => {
            pageMetrics.current.content = height;
            setPageFits(pageMinHeight.current !== null && height <= pageMinHeight.current + 0.5);
            clampPageScroll();
          }}
          onLayout={(event) => {
            pageMetrics.current.viewport = event.nativeEvent.layout.height;
            setPageViewport(event.nativeEvent.layout.height);
            clampPageScroll();
          }}
          scrollEventThrottle={16}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          style={styles.scroll}
          bounces={!pageFits && !contentFits}
          contentContainerStyle={[
            styles.content,
            { paddingTop: topHeight + spacing[8], paddingBottom: bottomReserve },
            // Défilement minimal jusqu'au plan figé (contrôle segmenté en haut) ; au-delà, le cadre ne glisse sous le plan que s'il
            // chevauche « Enregistrer » ou le bas de l'écran (réserve basse ci-dessus).
            planTop !== null && pageViewport > 0 && !contentFits ? { minHeight: (pageMinHeight.current = pageViewport + Math.max(0, planTop - topHeight)) } : null,
          ]}
          keyboardShouldPersistTaps="handled"
          // Hermann, 13/12/2026 (« quand on appuie sur la valeur du champ Nom, le champ doit monter en même temps, de manière
          // parfaitement synchronisée, et rester au dessus du clavier ») : primitive iOS — la vue défilante ajuste sa réserve au clavier
          // et amène le champ actif au-dessus de lui dans l'animation même du clavier.
          automaticallyAdjustKeyboardInsets={pageFocused}
          scrollEnabled={!swipeLocked && !contentFits}
          testID="program-form"
        >
          {/* Phrase de réglage (D-633), toujours affichée, avec ou sans phase. */}
          {/* D-690 : résumé du sélecteur de structure ; le toucher ouvre la carte (« Enregistrer » figé tant qu'elle est ouverte, R5). */}
          <ProgramSettingPhrase
            setting={current}
            onOpen={() => {
              if (!structureOpen) setCanSaveAtOpen(canSave);
              setStructureOpen(true);
            }}
            painTracking={draft.painTracking}
            onOpenDates={() => toggleCard(null)}
          />

          {/* D-633, 20/12/2026 (Hermann : « Ne devrais-je pas avoir l'option sur la douleur sur la première modale, et sur la modale de
              date, plutôt que sur l'écran de la vue planification », « Ok ») : la ligne « Suivi de la douleur » quitte l'écran, le plan
              remonte. [Ligne pleine largeur sous la phrase (recette du 12/12/2026) — remplacée.] */}

          {/* Plan du programme (lot 4 ; D-633, D-672 ; PROG 19 à 21). Recette du 12/12/2026 (Hermann : « Mettre la ligne de sélection
              de la vue au dessus des phases (voir Figma) ») : PROG 13 et 19 — ligne de titre, puis phases, puis frise ou calendrier.
              [Phases au-dessus de la ligne de titre — remplacé.] Sans plan (pas encore de début), les phases seules. */}
          {planModel !== null && effectiveWindow !== null ? (
            <View onLayout={onPlanLayout} collapsable={false} style={styles.planLayer} testID="program-plan-layer">
            <ProgramPlan
              sticky={planTop === null ? undefined : { scrollY: stickyScrollY, start: planTop - topHeight, cover: topHeight }}
              descriptive={descriptivePlan}
              onAnchor={(y) => scrollToPlan(y, topHeight)}
              onOpenMovement={(movementId) => router.push({ pathname: "/movement-sheet", params: { movementId } })}
              phases={phasesShown ? phasesBlock : undefined}
              dayPhases={phasesShown ? { items: phaseItems, selectedId: selectedPhase?.id ?? null, onSelect: selectPhase, onAddAfter: (id) => insertPhaseAction(id, "AFTER"), addAfterAvailable, colors: phaseColors, menu: phaseMenu } : undefined}
              phaseNotices={phaseNotices}
              model={planModel}
              window={effectiveWindow}
              canPrevious={canShift(effectiveWindow, planModel.start, planModel.end, -1)}
              canNext={canShift(effectiveWindow, planModel.start, planModel.end, 1)}
              onShift={shiftPlan}
              onScrollWindow={(first) => setPlanWindow({ view: "DAY", first })}
              onChangeView={changePlanView}
              phaseNames={phaseNames}
              phaseColors={phaseColors}
              selectedRoutineId={selectedRoutine?.id ?? null}
              onSelectRoutine={selectRoutine}
              levelStarts={levelStarts}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
            />
            </View>
          ) : phasesShown ? (
            phasesBlock
          ) : null}
          {/* Routine sélectionnée : frise au jour seulement (Hermann, 13/12/2026 : « pas de liste de routines » sous la liste, les
              tableaux et le calendrier). Glisser à gauche : « Retirer » (comme l'ancienne liste). D-727 (29/12/2026) : la ligne
              Planification ouvre la planification, la ligne Paliers la matrice ou « Choisir les paramètres ». [Toucher la carte :
              planification — remplacé.] */}
          {selectedRoutine === null || effectiveWindow?.view !== "DAY" ? null : (
            <View style={styles.routineCardShell}>
              <SwipeActionsRow
                actions={[
                  { key: "detach", label: t.detach, backgroundColor: colors.movementLevelAction, onPress: () => askDetach(selectedRoutine) },
                  { key: "delete", label: t.deleteRoutine, backgroundColor: colors.danger, onPress: () => askDelete(selectedRoutine) },
                ]}
                revealed={revealed === selectedRoutine.id}
                onReveal={() => setRevealed(selectedRoutine.id)}
                onHide={() => setRevealed((current) => (current === selectedRoutine.id ? null : current))}
                // D-727 : seules les deux lignes de la carte s'ouvrent ; ailleurs, l'appui est neutre.
                onPress={() => undefined}
                accessibilityLabel={selectedRoutine.name}
                extraAccessibilityActions={[
                  { name: "planning", label: selectedCard!.planningLabel, onAction: () => edit(selectedRoutine.id) },
                  ...(selectedCard!.texts.levels === null ? [] : [{ name: "levels", label: selectedCard!.levelsLabel, onAction: () => openLevels(selectedRoutine.id, selectedCard!.texts.levels!.kind === "ADD") }]),
                  { name: "detach", label: fillTemplate(t.detachAccessibility, { name: selectedRoutine.name }), onAction: () => askDetach(selectedRoutine) },
                  { name: "delete", label: fillTemplate(t.deleteRoutineTitle, { name: selectedRoutine.name }), onAction: () => askDelete(selectedRoutine) },
                ]}
                actionWidth={ROW_ACTION_WIDTH}
                nativeGesture
                testID="program-routine-card-swipe"
              >
                <ProgramRoutineCard
                  name={selectedRoutine.name}
                  sessions={selectedCard!.texts.sessions}
                  planning={selectedCard!.texts.planning}
                  levels={selectedCard!.texts.levels}
                  onPlanning={() => {
                    if (revealed !== selectedRoutine.id) edit(selectedRoutine.id);
                  }}
                  onLevels={() => {
                    if (revealed !== selectedRoutine.id) openLevels(selectedRoutine.id, selectedCard!.texts.levels?.kind === "ADD");
                  }}
                  planningAccessibilityLabel={selectedCard!.planningLabel}
                  levelsAccessibilityLabel={selectedCard!.levelsLabel}
                />
              </SwipeActionsRow>
            </View>
          )}
          {/* Liste et tableau (Hermann, 13/12/2026 : « En fin de vue liste et de vue tableau, retire le cadre d'information sur les phases
              et la liste des routines ») : ni carte de la phase sélectionnée ni routines du programme sous ces vues. */}
          {selectedPhase === null || descriptiveShown ? null : (
            // Frise au jour, 12/12/2026 (Hermann : « 10 points de plus entre le bas du tableau et la carte de la phase sélectionnée »).
            // Hermann, 13/12/2026 : « Sélection de la phase : les informations en dessous doivent apparaître en fondu lent, idem pour leur
            // disparition ».
            <FadeView style={styles.phaseCardGap} testID="program-phase-card-fade">
            <PhaseCard
              phase={selectedPhase}
              sole={current.phases.length === 1}
              namePlaceholder={phaseName(undefined, current.phases.findIndex((phase) => phase.id === selectedPhase.id))}
              placeholderMuted={phasesShown}
              duplicateName={duplicatePhaseIds.has(selectedPhase.id)}
              volumeText={phaseVolume(selectedPhase.id)}
              periodsText={periodsText(selectedPeriods, current.periodDays)}
              onRename={(name) => renamePhase(selectedPhase.id, name)}
              onOpenDuration={() => openPhaseDuration(selectedPhase.id, selectedPeriods)}
              durationAnchor={phaseDurationRef}
              onDelete={() => deletePhase(selectedPhase.id)}
              onTerminate={() => (endsProgram(selectedPhase.id) ? askEndProgram() : terminate(selectedPhase.id))}
              terminable={endsProgram(selectedPhase.id) || terminates(selectedPhase.id)}
              terminateLabel={endsProgram(selectedPhase.id) ? tph.terminateProgram : undefined}
              terminatedManually={!endsProgram(selectedPhase.id) && terminatedManually(selectedPhase.id)}
              onNamePressIn={() => {
                phaseNameTouchedAt.current = effectiveWindow?.view === "DAY" ? Date.now() : 0;
              }}
              onNameFocus={() => {
                phaseNameFocused.current = effectiveWindow?.view === "DAY";
                if (phaseNameFocused.current && keyboardShown.current !== null) liftKeyboard.current(keyboardShown.current, 250);
              }}
              onNameBlur={() => {
                phaseNameFocused.current = false;
              }}
            />
            </FadeView>
          )}

          {/* Routines du programme (D-544) : liste retirée de toutes les vues (Hermann, 13/12/2026 : « à la fin, retirer l'ancienne liste
              de routines qui s'affiche sous le cadre »). La routine se choisit dans la frise au jour ; sa carte ouvre la planification et
              propose « Retirer ». [Lignes du Journal sous le plan, glisser « Retirer » (B24) — remplacé.] */}
          {hint ? (
            <FadeText style={styles.notice} accessibilityLiveRegion="polite" testID="program-save-first">
              {t.saveBeforePlanning}
            </FadeText>
          ) : null}
          {saveFailed ? (
            <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="program-save-error">
              {t.saveFailed}
            </FadeText>
          ) : null}
          {/* Recette du 25/12/2026, L : repère du bas naturel du contenu (hauteur nulle ; écart du contenu annulé : hauteur inchangée). */}
          <View
            style={styles.formEnd}
            pointerEvents="none"
            accessible={false}
            onLayout={(event) => {
              const bottom = event.nativeEvent.layout.y;
              setContentBottom((current) => (current !== null && Math.abs(current - bottom) < 0.5 ? current : bottom));
            }}
            testID="program-form-end"
          />
        </Animated.ScrollView>
        {/* Catalogue des séances : lu à la racine de l'écran (affichage en un temps, 27/12/2026). [Lu ici — remplacé.] */}
      </SwipeScrollLockContext.Provider>
        )}
      />
      {/* « Enregistrer » pleine largeur en bas (D-633) ; activation A-E1. */}
      <PrimaryActionZone onContentHeightChange={actionZone.onContentHeightChange} testID="program-bottom-action">
        <SaveFade enabled={cardOpen || structureOpen ? canSaveAtOpen : canSave}>
          <PrimaryActionButton label={t.saveLabel} accessibilityLabel={t.save} onPress={save} disabled={!(cardOpen || structureOpen ? canSaveAtOpen : canSave)} testID="program-save" />
        </SaveFade>
      </PrimaryActionZone>
      {/* Durée : roue native à deux colonnes, nombre et unité (jours | semaines) — D-633 ; `@expo/ui`, comme « pendant N » de la
          planification (REWORK06 : primitive native). */}
      {/* Carte unique de la période (D-673, PROG 13c) : Début, Pendant, Fin ; calendrier ou roue sous la ligne choisie ; « Date de
          fin fixe » en dernier. Recette du 12/12/2026 : modale standard des sélecteurs (`PlanningPopover` : par-dessus l'écran,
          fond grisé, un toucher en dehors ferme), posée sous la partie pleine de la zone de contexte ; la roue de la durée est
          dans la carte (pas de modale depuis une modale). */}
      {/* Sélecteur de structure (D-690, PROG 13d). */}
      <ProgramStructureCard
        open={structureOpen}
        onDismiss={() => setStructureOpen(false)}
        setting={current}
        start={draft.startDate}
        end={draft.endDate}
        endFixed={draft.endFixed === true}
        onChange={changeSetting}
        programName={draft.name}
      />
      <PlanningPopover
        anchor={cardOpen ? { x: 0, y: insets.top + dimensions.header.contentHeight, width: 0, height: dimensions.contextBand.height - CONTEXT_BAND_FADE_HEIGHT } : null}
        // Pleine largeur dans les marges de l'écran (le panneau est borné par `PlanningPopover`).
        width={Number.POSITIVE_INFINITY}
        onDismiss={cancelCard}
        dismissOnOutsidePress={false}
        onShow={showPendingRow}
        // D-690 (Hermann, 12/12/2026 : « Carte de période existante : la centrer verticalement et réduire ses lignes à 44 points,
        // comme PROG 13c. ») [Posée sous la partie pleine de la zone de contexte — remplacé.]
        centered
        // Recette du 20/12/2026 : carte d'un format, toute la hauteur utile (sans réserve pour l'en-tête).
        headerClearance={creationFormat === null}
        // Recette du 20/12/2026 (Hermann : « la photo avec les boutons ne dois jamais disparaître ») : en-tête du format fixe, hors
        // de la zone qui défile.
        // Recette du 27/12/2026 (Hermann, vidéo du thème de couleurs : « la photo qui a disparu ») : dans la modale des dates ouverte
        // depuis le programme, l'en-tête (croix, « Programme », coche) est fixe aussi — il ne défile plus avec la liste des thèmes.
        // [En-tête dans la zone qui défile — remplacé.]
        fixedHeader={
          cardOpen ? (
            <View style={[styles.card, styles.formatCardTop]}>
              {/* Recette du 20/12/2026 (Hermann : « Quand on annule la modale de date à partir de l'écran du Programme on doit retourner
                  sur le programme, pas sur le format. ») : croix vers les formats seulement à la première ouverture. */}
              {creationFormat !== null ? (
                <ProgramFormatHeader format={creationFormat} onCancel={screenShown ? cancelCard : () => router.back()} onValidate={validateCard} canValidate={draft.name.trim().length > 0} />
              ) : stored?.format != null ? (
                // Recette du 27/12/2026 (Hermann : « Création d'un programme, affichage de la modale, la photo est là. Enregistrement du
                // programme, ouverture du programme, ouverture de la modale : pas de photo. ») : photo du format enregistré (migration 076),
                // comme à la création. [En-tête sans photo pour un programme enregistré — remplacé.] Programme sans format : en-tête simple.
                <ProgramFormatHeader
                  format={stored.format}
                  onCancel={cancelCard}
                  onValidate={validateCard}
                  canValidate
                  cancelLabel={strings.programs.setting.cancel}
                  validateLabel={strings.programs.setting.validate}
                  testIDPrefix="program-period"
                />
              ) : (
                <ModalHeader
                  title={t.periodCardTitle}
                  titleNumberOfLines={1}
                  onCancel={cancelCard}
                  cancelLabel={strings.programs.setting.cancel}
                  onValidate={validateCard}
                  validateEnabled
                  validateLabel={strings.programs.setting.validate}
                  testIDPrefix="program-period"
                />
              )}
            </View>
          ) : undefined
        }
        testID="program-period-popover"
      >
        {cardOpen ? (
            <View
              style={[styles.card, styles.periodCard, styles.formatCardBody]}
              testID="program-period"
            >
              {/* D-704 : « Lignes : Nom (devient le titre de l'écran du programme), Début, puis les lignes du format… » (carte ouverte depuis un format). */}
              {creationFormat !== null ? (
                <>
                  <View style={[styles.periodRow, cardRow]}>
                    <Text style={styles.periodRowLabel}>{tn.name}</Text>
                    <TextInput
                      value={draft.name}
                      onChangeText={(name) => update({ name })}
                      placeholder={t.namePlaceholder}
                      placeholderTextColor="#9E9EA6"
                      accessibilityLabel={t.nameAccessibility}
                      style={styles.formatNameInput}
                      returnKeyType="done"
                      testID="program-format-name"
                    />
                  </View>
                  <View style={styles.separator} />
                </>
              ) : null}
              <View style={styles.separator} />
              {/* Recette du 12/12/2026 (Hermann : « le calendrier doit s'ouvrir sous la date qui est sélectionnée, en mode tiroir, et se
                  fermer de la même manière » ; « C'est pénible de ne pas pouvoir stabiliser de simples marges. Vérifie, fais une analyse
                  tellement approfondie et corrige ») : un tiroir sous chaque ligne, séparateur conservé sous la ligne. Contenu de hauteur
                  fixe, créé une fois à l'ouverture de la modale et seulement découvert (`PeriodDrawer` : le calendrier natif fige
                  l'espacement de ses semaines à sa création). [Tiroir `DrawerReveal`, contenu recréé à chaque ouverture — remplacé.] */}
              {/* D-701 (20/12/2026) : en hebdomadaire, « la roulette du Début ne propose que des lundis, affichés avec le jour ». */}
              {row("START", t.start, periodWeekly && draft.startDate !== null ? formatWeekdayDayMonthYear(draft.startDate) : startText, "program-period-start")}
              {periodWeekly && Platform.OS === "ios" ? (
                <PeriodDrawer open={selectedRow === "START"} height={WHEEL_HEIGHT} separator={<View style={styles.separator} />} testID="program-period-start-drawer">
                  <View style={styles.wheel}>
                    <PlanningWheel
                      height={WHEEL_HEIGHT}
                      columns={[
                        {
                          values: mondays.map((_, index) => index),
                          selected: Math.max(0, mondays.indexOf(mondayOnOrAfter(draft.startDate ?? today))),
                          format: (index) => formatWeekdayDayMonthYear(mondays[index] ?? today),
                          onChange: (index) => {
                            const monday = mondays[index];
                            if (monday !== undefined) changeStart(monday);
                          },
                          accessibilityLabel: t.start,
                          testID: "program-period-start-wheel",
                          width: UNIT_WHEEL_WIDTH * 3,
                        },
                      ]}
                      android={null}
                    />
                  </View>
                </PeriodDrawer>
              ) : (
                <PeriodDrawer open={selectedRow === "START"} height={CALENDAR_ZONE_HEIGHT} separator={<View style={styles.separator} />} testID="program-period-start-drawer">
                  <View style={styles.periodCalendar}>
                    <DateCalendar
                      value={draft.startDate ?? formatLocalDate(new Date())}
                      {...(creationFormat === "TARGET_DATE" ? { minimum: today } : {})}
                      width={calendarWidth}
                      height={CALENDAR_HEIGHT}
                      compact
                      onChange={changeStart}
                      testID="program-date-panel"
                    />
                  </View>
                </PeriodDrawer>
              )}
              {creationFormat === "DELOAD" ? (
                <>
                  {/* D-704, Cycles avec allègement (PROG 13j ; Hermann, 22/12/2026) : Début, Période, Semaines de charge, Nombre de cycles,
                      Durée du programme et Fin calculées. [Nombre de cycles avant Charge, Période après Fin — remplacé.] */}
                  <View style={styles.separator} />
                  {periodLine}
                  <View style={styles.separator} />
                  {row("LOAD", periodWeekly ? tn.loadWeeks : tn.loadPeriods, String(deloadShape.load), "program-format-load")}
                  <Text style={styles.periodHint} testID="program-format-load-hint">
                    {periodWeekly ? tn.loadHintWeek : tn.loadHintPeriod}
                  </Text>
                  <PeriodDrawer open={selectedRow === "LOAD"} height={WHEEL_HEIGHT} separator={<View style={styles.separator} />} testID="program-format-load-drawer">
                    <View style={styles.wheel}>
                      <PlanningWheel
                        height={WHEEL_HEIGHT}
                        columns={[{ values: DELOAD_LOAD_VALUES, selected: deloadShape.load, format: (value) => periodsText(value, current.periodDays), onChange: (load) => changeDeload(deloadShape.cycles, load), accessibilityLabel: tn.load, testID: "program-format-load-wheel", width: UNIT_WHEEL_WIDTH * 2 }]}
                        android={
                          <NumberWheelPicker
                            value={deloadShape.load}
                            accessibilityLabel={tn.load}
                            onCancel={() => setSelectedRow(null)}
                            onValidate={(load) => {
                              setSelectedRow(null);
                              changeDeload(deloadShape.cycles, Math.max(DELOAD_LOAD_MIN, Math.min(DELOAD_LOAD_MAX, load)));
                            }}
                            cancelAccessibilityLabel={tp.shortenedCancel}
                            validateAccessibilityLabel={tp.validate}
                          />
                        }
                      />
                    </View>
                  </PeriodDrawer>
                  <View style={styles.separator} />
                  {row("CYCLES", tn.cycles, String(deloadShape.cycles), "program-format-cycles")}
                  <PeriodDrawer open={selectedRow === "CYCLES"} height={WHEEL_HEIGHT} separator={<View style={styles.separator} />} testID="program-format-cycles-drawer">
                    <View style={styles.wheel}>
                      <PlanningWheel
                        height={WHEEL_HEIGHT}
                        columns={[{ values: DELOAD_CYCLE_VALUES, selected: deloadShape.cycles, onChange: (cycles) => changeDeload(cycles, deloadShape.load), accessibilityLabel: tn.cycles, testID: "program-format-cycles-wheel" }]}
                        android={
                          <NumberWheelPicker
                            value={deloadShape.cycles}
                            accessibilityLabel={tn.cycles}
                            onCancel={() => setSelectedRow(null)}
                            onValidate={(cycles) => {
                              setSelectedRow(null);
                              changeDeload(Math.max(DELOAD_CYCLES_MIN, Math.min(DELOAD_CYCLES_MAX, cycles)), deloadShape.load);
                            }}
                            cancelAccessibilityLabel={tp.shortenedCancel}
                            validateAccessibilityLabel={tp.validate}
                          />
                        }
                      />
                    </View>
                  </PeriodDrawer>
                  <View style={styles.separator} />
                  {row("DURATION", durationLabel, durationText, "program-period-duration")}
                  {restShareLine}
                  <View style={styles.separator} />
                  {endRow()}
                </>
              ) : creationFormat === "RECOVERY" || creationFormat === "BLOCKS" ? (
                <>
                  {/* D-704 (20/12/2026) : Reprise et Blocs — « seul réglage « Durée » » ; Fin calculée (gris). */}
                  <View style={styles.separator} />
                  {row("SPAN", durationLabel, insertedRestDays === 0 ? periodsText(formatSpan, current.periodDays) : durationText, "program-format-span")}
                  {restShareLine}
                  <PeriodDrawer open={selectedRow === "SPAN"} height={WHEEL_HEIGHT} separator={<View style={styles.separator} />} testID="program-format-span-drawer">
                    <View style={styles.wheel}>
                      <PlanningWheel
                        height={WHEEL_HEIGHT}
                        columns={[
                          {
                            values: creationFormat === "BLOCKS" ? BLOCKS_SPAN_VALUES : RECOVERY_SPAN_VALUES,
                            selected: formatSpan,
                            format: (value) => periodsText(value, current.periodDays),
                            onChange: changeSpan,
                            accessibilityLabel: t.duration,
                            testID: "program-format-span-wheel",
                            width: UNIT_WHEEL_WIDTH * 2,
                          },
                        ]}
                        android={
                          <NumberWheelPicker
                            value={formatSpan}
                            accessibilityLabel={t.duration}
                            onCancel={() => setSelectedRow(null)}
                            onValidate={(periods) => {
                              setSelectedRow(null);
                              const [min, max] = creationFormat === "BLOCKS" ? [BLOCKS_MIN_PERIODS, BLOCKS_MAX_PERIODS] : [RECOVERY_MIN_PERIODS, RECOVERY_MAX_PERIODS];
                              changeSpan(Math.max(min, Math.min(max, periods)));
                            }}
                            cancelAccessibilityLabel={tp.shortenedCancel}
                            validateAccessibilityLabel={tp.validate}
                          />
                        }
                      />
                    </View>
                  </PeriodDrawer>
                  <View style={styles.separator} />
                  {endRow()}
                </>
              ) : creationFormat === "TARGET_DATE" ? (
                <>
                  {/* D-704 (20/12/2026) : Objectif date — Durée calculée (gris) ; Fin = l'échéance, au calendrier, jamais avant le début. */}
                  <View style={styles.separator} />
                  {row("DURATION", durationLabel, durationText, "program-period-duration")}
                  {restShareLine}
                  <View style={styles.separator} />
                  {endRow()}
                  <Text style={styles.periodHint} testID="program-format-target-hint">
                    {tn.targetDateHint}
                  </Text>
                  <PeriodDrawer open={selectedRow === "END"} height={CALENDAR_ZONE_HEIGHT} separator={<View style={styles.separator} />} testID="program-period-end-drawer">
                    <View style={styles.periodCalendar}>
                      <DateCalendar
                        value={draft.endDate ?? draft.startDate ?? today}
                        {...(draft.startDate !== null && selectedRow === "END" ? { minimum: draft.startDate } : {})}
                        width={calendarWidth}
                        height={CALENDAR_HEIGHT}
                        compact
                        onChange={changeEnd}
                        testID="program-date-panel"
                      />
                    </View>
                  </PeriodDrawer>
                </>
              ) : (
                <>
                {/* D-703 (Hermann, 15/12/2026) : « Programme libre, avec ou sans phases : interrupteur « Phases » » — après Début, à la place
                    des lignes du format (D-704) ; interrupteur natif, comme « Date de fin fixe ». */}
                <View style={styles.separator} />
                <View style={[styles.switchRow, cardRow]}>
                  <Text style={styles.periodRowLabel} testID="program-phases-label">
                    {t.phases}
                  </Text>
                  <Switch
                    {...switchOffColors}
                    style={switchNudge}
                    value={phasesShown}
                    onValueChange={togglePhases}
                    disabled={current.phases.length > 1}
                    accessibilityLabel={t.phases}
                    testID="program-phases-switch"
                  />
                </View>
                <View style={styles.separator} />
                {periodLine}
                <View style={styles.separator} />
                {/* Hermann, 18/12/2026 : « remplacer le texte "Pendant" par "Durée" ». [« Pendant » — remplacé.] */}
                {row("DURATION", durationLabel, durationText, "program-period-duration")}
                  {restShareLine}
                <PeriodDrawer open={selectedRow === "DURATION"} height={WHEEL_HEIGHT} separator={<View style={styles.separator} />} testID="program-period-duration-drawer">
                  <View style={styles.wheel} testID="program-period-wheel">
                      <PlanningWheel
                      height={WHEEL_HEIGHT}
                      columns={[
                        {
                          values: DURATION_COUNTS,
                          selected: wheelCount,
                          onChange: (count) => changeWheel(wheelUnit, count),
                          accessibilityLabel: fillTemplate(tp.countAccessibility, { value: String(wheelCount) }),
                          testID: "program-period-count-wheel",
                        },
                        {
                          values: WHEEL_UNITS,
                          selected: WHEEL_UNIT_ORDER.indexOf(wheelUnit),
                          format: (value) => unitLabel(WHEEL_UNIT_ORDER[value] ?? "DAY", wheelCount),
                          onChange: (value) => {
                            const unit: DurationUnit = WHEEL_UNIT_ORDER[value] ?? "DAY";
                            setWheelUnit(unit);
                            // Unité enregistrée avec le programme (migration 070, Hermann, 19/12/2026).
                            update({ durationUnit: unit });
                            if (draft.startDate !== null && draft.endDate !== null) changeWheel(unit, durationCovering(draft.startDate, boundedEnd(draft.startDate, draft.endDate), unit).count);
                          },
                          accessibilityLabel: fillTemplate(tp.unitAccessibility, { value: unitLabel(wheelUnit, wheelCount) }),
                          testID: "program-period-unit-wheel",
                          width: UNIT_WHEEL_WIDTH,
                        },
                      ]}
                      android={
                        <NumberWheelPicker
                          value={wheelCount}
                          accessibilityLabel={fillTemplate(tp.countAccessibility, { value: String(wheelCount) })}
                          onCancel={() => setSelectedRow(null)}
                          onValidate={(count) => {
                            setSelectedRow(null);
                            changeWheel(wheelUnit, Math.max(DURATION_MIN, Math.min(DURATION_MAX, count)));
                          }}
                          cancelAccessibilityLabel={tp.shortenedCancel}
                          validateAccessibilityLabel={tp.validate}
                        />
                      }
                      />
                  </View>
                </PeriodDrawer>
                <View style={styles.separator} />
                {endRow()}
                <PeriodDrawer open={selectedRow === "END"} height={CALENDAR_ZONE_HEIGHT} separator={<View style={styles.separator} />} testID="program-period-end-drawer">
                  <View style={styles.periodCalendar}>
                    {/* Recette du 21/12/2026 (Hermann : « programme libre, hebdomadaire : lorsqu'on fait défiler les dates, l'application plante » ; rapports de plantage : assertion de UICalendarView dans setMinimumDate) : la borne basse suivait chaque cran de la roulette du Début alors que ce calendrier, replié, restait monté. Elle n'est posée que tiroir de Fin ouvert. */}
                    <DateCalendar
                      value={draft.endDate ?? draft.startDate ?? formatLocalDate(new Date())}
                      {...(draft.startDate !== null && selectedRow === "END" ? { minimum: draft.startDate } : {})}
                      width={calendarWidth}
                      height={CALENDAR_HEIGHT}
                      compact
                      onChange={changeEnd}
                      testID="program-date-panel"
                    />
                  </View>
                </PeriodDrawer>
                </>
              )}
              {/* D-633, 20/12/2026 : ligne « Date de fin fixe » supprimée, remplacée par le cadenas de « Date de fin ». */}
              {fixedUnavailable ? (
                <Text style={[styles.notice, styles.cardNotice]} testID="program-end-fixed-reason">
                  {t.endFixedUnavailable}
                </Text>
              ) : null}
              {creationFormat !== null && creationFormat !== "FREE" && creationFormat !== "DELOAD" ? (
                <>
                  <View style={styles.separator} />
                  {periodLine}
                </>
              ) : null}
              {/* D-633, 20/12/2026 : « Suivi de la douleur » juste avant « Thème de couleurs », dans la carte de création et la modale des
                  dates ; consentement inchangé (D-551 : feuille à la première activation). */}
              <View style={styles.separator} />
              <View style={[styles.switchRow, cardRow]} testID="program-pain">
                {/* Hermann, 20/12/2026 : symbole juste après le libellé (Figma PROG 13i à 13m, 20, à 6), décoratif. */}
                <View style={styles.painLabelRow} testID="program-pain-label">
                  <Text style={styles.periodRowLabel}>{t.painTracking}</Text>
                  <PainTrackingSymbol size={20} testID="program-pain-symbol" />
                </View>
                <Switch
                  {...switchOffColors}
                  style={switchNudge}
                  value={draft.painTracking}
                  onValueChange={togglePain}
                  accessibilityLabel={t.painTracking}
                  testID="program-pain-switch"
                />
              </View>
              {/* D-733 (Hermann, 31/12/2026) : option « Effort de la séance », désactivée par défaut, juste après le suivi de la douleur ;
                  roulette 0–10 sur l'écran de synthèse. */}
              <View style={styles.separator} />
              <View style={[styles.switchRow, cardRow]} testID="program-effort">
                <Text style={styles.periodRowLabel}>{t.effortTracking}</Text>
                <Switch
                  {...switchOffColors}
                  style={switchNudge}
                  value={draft.effortTracking === true}
                  onValueChange={(value) => update({ effortTracking: value })}
                  accessibilityLabel={t.effortTracking}
                  testID="program-effort-switch"
                />
              </View>
              {/* D-694 (Hermann, 13/12/2026 : « le mettre avec le choix des dates » ; « retirer le titre du thème à côté des couleurs ») :
                  « Thème de couleurs » en dernière ligne, six pastilles du thème ; déployée comme les autres lignes, la liste des thèmes ;
                  toucher un thème l'applique (PROG 13e). */}
              <View style={styles.separator} />
              <Pressable
                onPress={() => selectRow("THEME")}
                accessibilityRole="button"
                accessibilityLabel={`${strings.programs.phaseThemes.label}, ${themeName(phaseTheme)}`}
                accessibilityState={{ selected: selectedRow === "THEME" }}
                style={[styles.periodRow, cardRow]}
                ref={themeRowRef}
                testID="program-period-theme"
              >
                <Text style={styles.periodRowLabel}>{strings.programs.phaseThemes.label}</Text>
                <View style={[styles.periodRowValue, styles.periodThemeValue, selectedRow === "THEME" ? styles.periodRowValueSelected : null]}>
                  <PhaseThemeDots theme={phaseTheme} testID="program-period-theme-dots" />
                </View>
              </Pressable>
              <PeriodDrawer open={selectedRow === "THEME"} height={PHASE_THEME_LIST_HEIGHT} contentAtTop revealAnchor={themeRowRef} separator={<View style={styles.separator} />} testID="program-period-theme-drawer">
                {/* Hermann, 20/12/2026 : « appuyer sur un thème de couleur doit directement refermer la liste des couleurs ». */}
                <PhaseThemeList
                  value={phaseTheme}
                  onChange={(theme) => {
                    update({ phaseTheme: theme });
                    setSelectedRow(null);
                  }}
                />
              </PeriodDrawer>
              {creationFormat !== null && creationFormat !== "FREE" ? (
                <>
                  {/* D-704 : « Les formats à phases affichent dessous la « Structure créée » (frise). » Couleurs des phases selon le thème. */}
                  {/* Recette du 20/12/2026 (Hermann : « Retire le texte "structure crée" ») : frise seule. [Libellé « Structure créée » — retiré.] */}
                  <View style={styles.separator} />
                  <View style={styles.structureFrieze} testID="program-format-structure">
                    {current.phases.map((phase, index) => {
                      const background = phaseColorMap(phaseTheme, current.phases.map((item) => item.id), phaseCycleRoles([current])).get(phase.id) ?? colors.border;
                      return (
                        <View key={phase.id} style={[styles.structureChip, { flex: phase.periods, backgroundColor: background }]} testID={`program-format-structure-${index}`}>
                          <Text style={[styles.structureChipText, { color: phaseDarkColor(background) }]} numberOfLines={1}>
                            {creationFormat === "DELOAD" && index % 2 === 1 ? tn.deloadShort : phase.name}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </>
              ) : null}
            </View>
        ) : null}
        {/* Recette du 20/12/2026 (Hermann : « Le message de consentement lors de l'activation du suivi de la douleur n'apparaît pas ») :
            l'interrupteur est dans la modale des dates (D-633), une `Modal` native ; une seconde `Modal` rendue à la racine de l'écran
            n'est pas présentée par iOS tant que la première est ouverte. La fenêtre de consentement est donc rendue dans la modale des
            dates, qui la présente. [Fenêtre rendue à la racine de l'écran — remplacé.] */}
        {cardOpen ? <PainConsentDialog visible={consentAsked} onCancel={() => answerConsent(false)} onAllow={() => answerConsent(true)} /> : null}
      </PlanningPopover>
      {/* Durée d'une phase : roue native du nombre de périodes ; appliquée à la fermeture (D-670). */}
      <PlanningWheelPopover
        anchor={phaseWheel?.anchor ?? null}
        columns={
          phaseWheel === null
            ? []
            : [
                {
                  values: PHASE_PERIODS,
                  selected: phaseWheel.periods,
                  onChange: (periods) => setPhaseWheel((wheel) => (wheel === null ? wheel : { ...wheel, periods })),
                  unit: current.periodDays === 7 ? unitLabel("WEEK", phaseWheel.periods) : fillTemplate(tph.periodsUnit, { days: String(current.periodDays) }),
                  accessibilityLabel: fillTemplate(tph.durationAccessibility, { value: String(phaseWheel.periods) }),
                  testID: "program-phase-duration-wheel",
                },
              ]
        }
        onDismiss={() => {
          const wheel = phaseWheel;
          setPhaseWheel(null);
          if (wheel !== null) resizeFlow(wheel.id, wheel.periods);
        }}
        android={
          phaseWheel === null ? null : (
            <NumberWheelPicker
              value={phaseWheel.periods}
              accessibilityLabel={fillTemplate(tph.durationAccessibility, { value: String(phaseWheel.periods) })}
              onCancel={() => setPhaseWheel(null)}
              onValidate={(periods) => {
                const wheel = phaseWheel;
                setPhaseWheel(null);
                resizeFlow(wheel.id, Math.max(1, periods));
              }}
              cancelAccessibilityLabel={tph.cancel}
              validateAccessibilityLabel={tp.validate}
            />
          )
        }
        testID="program-phase-duration-popover"
      />
      {terminateConfirm !== null ? (
        <DecisionDialog
          title={terminateConfirm.count === 1 ? tp.shortenedOne : fillTemplate(tp.shortenedMany, { count: String(terminateConfirm.count) })}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message=""
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={tp.shortenedCancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={tp.shortenedConfirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setTerminateConfirm(null)}
          onConfirm={() => {
            const next = terminateConfirm.setting;
            setTerminateConfirm(null);
            commitSetting(next);
          }}
          testIDPrefix="program-terminate-shortened"
        />
      ) : null}
      {shortening !== null && !shortening.shortened ? (
        <OutsidePeriodDialog
          count={shortening.count}
          context="JOURNAL"
          onAdjust={() => {
            setShortening(null);
            commit();
          }}
          onCancel={() => setShortening(null)}
          testIDPrefix="program-outside"
        />
      ) : null}
      {endingProgram !== null ? <ProgramTerminationDialog plan={endingProgram} onCancel={() => setEndingProgram(null)} onTerminate={endProgram} /> : null}
      {shortening !== null && shortening.shortened ? (
        <DecisionDialog
          title={shortening.count === 1 ? tp.shortenedOne : fillTemplate(tp.shortenedMany, { count: String(shortening.count) })}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message=""
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={tp.shortenedCancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={tp.shortenedConfirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setShortening(null)}
          onConfirm={() => {
            setShortening(null);
            commit();
          }}
          testIDPrefix="program-shortened"
        />
      ) : null}
      {periodCheck !== null ? (
        <DecisionDialog
          title={periodCheck === 1 ? tp.shortenedOne : fillTemplate(tp.shortenedMany, { count: String(periodCheck) })}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message=""
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={tp.shortenedCancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={tp.shortenedConfirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => {
            const accepted = acceptedRef.current ?? (stored === null ? null : { start: stored.startDate, end: stored.endDate, duration });
            if (accepted !== null) {
              update({ startDate: accepted.start, endDate: accepted.end });
            }
            setPeriodCheck(null);
          }}
          onConfirm={() => {
            if (draft.startDate !== null && draft.endDate !== null) {
              acceptedRef.current = { start: draft.startDate, end: draft.endDate, duration };
              confirmedRef.current = { start: draft.startDate, end: draft.endDate };
            }
            setPeriodCheck(null);
          }}
          testIDPrefix="program-period-check"
        />
      ) : null}
      {periodCollisions !== null ? (
        <CollisionDialog
          view={periodCollisions.view}
          onModify={() => setPeriodCollisions(null)}
          onKeep={() => {
            const { view, adjustment } = periodCollisions;
            setPeriodCollisions(null);
            programs.acceptCollisions(view.collisions.flatMap((entry) => entry.pairs)).then(
              () => continueSave(adjustment, draft.startDate, draft.endDate),
              () => setSaveFailed(true),
            );
          }}
          testIDPrefix="program-collision"
        />
      ) : null}
      {detachAsked !== null ? (
        <DecisionDialog
          title={fillTemplate(t.detachTitle, { name: detachAsked.name })}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText, textAlign: "center" }}
          message=""
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={t.detachCancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={t.detach}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setDetachAsked(null)}
          onConfirm={() => {
            const id = detachAsked.id;
            setDetachAsked(null);
            detach(id);
          }}
          testIDPrefix="program-detach"
        />
      ) : null}
    </ScreenShell>
    </ScreenFade>
      {/* Recette du 20/12/2026 (constat : « Le bouton flottant a changé ») : bouton « + » et menu Créer hors de l'écran en fondu —
          le verre natif ne se rend pas sous une opacité animée ; le bouton apparaît avec l'écran (`revealed` : verre animé nativement). */}
      {/* Bouton flottant « + » : ajouter une routine existante, planifier une séance. D-703 (Hermann, 15/12/2026) : « Le bouton flottant
          est réservé aux routines et aux séances ». [« Ajouter une phase » (D-633) — remplacé : cadre « + » et menu des phases.] */}
      <FloatingCreateButton
        variant="plus"
        accessibilityLabel={strings.shared.floatingCreate.openCreateMenu}
        onPress={() => setMenuOpen(true)}
        bottom={actionZone.scrollReserve - finalActionContentPadding(Platform.OS, insets.bottom).top + FLOATING_BOTTOM_GAP}
        // Hermann, 02/01/2027 (cahier 914) : « Il ne faut pas que le bouton disparaisse » ; « je ne veux pas qu'elle disparaisse. Il
        // n'y a pas de raison pour cela ». [D-727, 29/12/2026 : « Le bouton + flottant est masqué tant qu'une routine est
        // sélectionnée, et revient à la désélection » — remplacé.]
        hidden={menuOpen}
        revealed={screenShown}
        onAnchorChange={setFloatingAnchor}
        testID="program-floating-create"
      />
      {menuOpen ? (
        <CreateMenu
          anchor={floatingAnchor}
          options={[
            {
              key: "attach",
              label: t.attach,
              icon: "cycle",
              onPress: () => {
                setMenuOpen(false);
                attach();
              },
              testID: "program-attach",
            },
            {
              key: "plan",
              label: t.planSession,
              icon: "session",
              onPress: () => {
                setMenuOpen(false);
                plan();
              },
              testID: "program-plan",
            },
          ]}
          onCancel={() => setMenuOpen(false)}
          cancelLabel={strings.shared.floatingCreate.closeCreateMenu}
          cancelTestID="program-create-menu-cancel"
        />
      ) : null}
    </GestureHandlerRootView>
    </>
  );
}


/**
 * Cadenas de « Date de fin » dans la carte (D-633, 20/12/2026) : fermé = fin fixe, ouvert = fin libre (anse relevée), bleu ; grisé et non
 * touchable quand la bascule est impossible. Hermann, 20/12/2026 : « Réutilise le cadenas qu'il y a sur l'écran du programme » —
 * `LockGlyph`. [Symboles iOS `lock.open` / `lock` — remplacés.]
 */
function EndLock({ fixed, disabled, onToggle }: { readonly fixed: boolean; readonly disabled: boolean; readonly onToggle: () => void }) {
  const tint = disabled ? colors.textSecondary : colors.primary;
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      disabled={disabled}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={fixed ? t.endFixed : t.endFree}
      accessibilityState={{ disabled }}
      style={styles.endLock}
      testID="program-end-lock"
    >
      <View pointerEvents="none">
        <LockGlyph open={!fixed} color={tint} testID={fixed ? "program-end-lock-closed" : "program-end-lock-open"} />
      </View>
    </Pressable>
  );
}

/** Cadenas de la fin fixe (D-673, PROG 13c) : anse et corps bleus, 10 × 12, à droite de la date de fin. */
function LockGlyph({ testID, open = false, color }: { readonly testID: string; readonly open?: boolean; readonly color?: string }) {
  return (
    <View style={styles.lock} accessibilityLabel={t.endFixed} testID={testID}>
      <View style={[styles.lockShackle, color !== undefined ? { borderColor: color } : null, open ? styles.lockShackleOpen : null]} />
      <View style={[styles.lockBody, color !== undefined ? { backgroundColor: color } : null]} />
    </View>
  );
}

const tph = strings.programs.phases;
const tpl = strings.programs.plan;
const EMPTY_PROJECTIONS: ReadonlyMap<string, SessionCatalogueProjection> = new Map();
const EMPTY_SNAPSHOTS: PlanData["snapshots"] = new Map();
/** Programme pas encore enregistré : identité provisoire pour lire une routine rattachée « dans le programme » (jamais écrite). */
const DRAFT_PROGRAM_ID = "draft-program";
const EMPTY_LEVEL_STARTS: ReadonlyMap<string, readonly LevelStart[]> = new Map();
const EMPTY_ROUTINES: readonly Routine[] = [];
const EMPTY_VERSIONS: readonly CalendarVersion[] = [];

/** État affiché du brouillon : édition calculée, résultat, plan (mêmes données que l'Agenda). */
type DraftShown = { readonly edit: ProgramEdit; readonly state: ProgramDraftState; readonly plan: PlanData | null };

/**
 * Règle « Affichage en un temps » (Hermann, 27/12/2026) : ouverture complète d'un programme, sans modification — programme, versions,
 * réglage enregistré, vue mémorisée, routines, projections du catalogue des séances et brouillon de l'édition vide (clé de sa demande).
 * Clé : version des écritures de l'ouverture, jour, programme (`calendarMemory`, même mécanisme que les onglets du Calendrier) ; une
 * écriture ou un autre jour : la clé ne correspond plus, l'écran lit et calcule comme avant. Portée : service des programmes ; capacité :
 * 4 programmes (règle 4 de « Performance des listes et des chargements »). Sans version des écritures (doubles de test) : rien n'est gardé.
 */
type ProgramOpening = {
  readonly program: Program;
  readonly versions: readonly CalendarVersion[];
  readonly setting: CalendarSetting;
  readonly planView: ProgramPlanView | null;
  readonly routines: readonly Routine[];
  readonly draft: DraftShown;
  readonly draftKey: string;
  readonly projections: ReadonlyMap<string, SessionCatalogueProjection>;
};
const OPENING_CAPACITY = 4;
const openingMemoryOf = (programs: ProgramService) => displayMemory<ProgramOpening>(programs, "program-sheet-opening", OPENING_CAPACITY);
const openingKeyOf = (version: number | null, day: LocalDate, programId: string) => displayKey(version === null ? null : String(version), day, programId);
/** Ouverture gardée pour ce programme, à la version courante et ce jour ; `undefined` sinon. */
function openingFromMemory(programs: ProgramService, programId: string): { readonly entry: ProgramOpening; readonly version: number; readonly day: LocalDate } | undefined {
  const version = databaseWriteVersion();
  if (version === null) return undefined;
  const day = programs.today();
  const entry = openingMemoryOf(programs).get(openingKeyOf(version, day, programId));
  return entry === undefined ? undefined : { entry, version, day };
}

type DraftInput = { readonly edit: ProgramEdit; readonly from: LocalDate; readonly to: LocalDate; readonly key: string };

/**
 * File des calculs de l'état affiché par la modale du programme (27/12/2026) : un seul calcul à la fois ; à la fin d'un calcul, la
 * dernière demande est calculée si elle diffère de la dernière calculée.
 */
async function runDraftQueue(
  programs: ProgramService,
  refs: {
    readonly input: { current: DraftInput | null };
    readonly running: { current: boolean };
    readonly live: { current: boolean };
    readonly done: { current: string | null };
  },
  show: (edit: ProgramEdit, state: ProgramDraftState) => void,
  settled: () => void = () => undefined,
): Promise<void> {
  if (refs.running.current) return;
  refs.running.current = true;
  try {
    for (;;) {
      const input = refs.input.current;
      if (!refs.live.current || input === null || input.key === refs.done.current) return;
      refs.done.current = input.key;
      try {
        const state = await programs.draft(input.edit, input.from, input.to);
        if (refs.live.current && state !== null && refs.input.current === input) show(input.edit, state);
        // Affichage en un temps (27/12/2026) : calcul de la dernière demande terminé (sans résultat compris).
        if (refs.live.current && refs.input.current === input) settled();
      } catch (error: unknown) {
        // Calcul en échec : une nouvelle demande identique le relance.
        if (refs.done.current === input.key) refs.done.current = null;
        console.error("Le brouillon du programme n'a pas pu être calculé.", error);
        if (refs.input.current === input) {
          // Affichage en un temps : en échec, l'écran s'affiche tout de même (comme avant, sans le brouillon).
          if (refs.live.current) settled();
          return;
        }
      }
    }
  } finally {
    refs.running.current = false;
  }
}

/** Contenu d'une édition (tableaux, `Map` et `Set` compris) : deux éditions identiques donnent le même texte. */
function serializeEdit(edit: ProgramEdit): string {
  return JSON.stringify(edit, (_key, value: unknown) => (value instanceof Map ? { map: [...value] } : value instanceof Set ? { set: [...value] } : value));
}

type PlanData = {
  readonly occurrences: readonly Occurrence[];
  readonly deletedOccurrences: readonly Occurrence[];
  readonly executions: readonly AgendaExecution[];
  readonly snapshots: Awaited<ReturnType<ProgramService["planData"]>>["snapshots"];
  readonly loadedAt: number;
};

/** Projections du Catalogue (durées, noms, Séances actives) pour le plan ; rendu seulement si le service des Séances existe. */
function CatalogueProjections({
  onChange,
  onSettled,
  readVersion,
}: {
  readonly onChange: (projections: ReadonlyMap<string, SessionCatalogueProjection>) => void;
  /** Affichage en un temps (27/12/2026) : catalogue lu (prêt, vide ou en échec). */
  readonly onSettled: () => void;
  /** Affichage en un temps (27/12/2026) : projections déjà reprises de la mémoire, lues à cette version des écritures. */
  readonly readVersion?: number | null;
}) {
  const { state, reload } = useSessionCatalogue();
  // Performance des listes (décision de Hermann du 27/12/2026, règle 4) : relues au retour seulement après une écriture (version des
  // écritures) ; sans suivi, à chaque retour comme avant. [Relues à chaque retour — remplacé.]
  const readAt = useRef<number | null | undefined>(readVersion ?? undefined);
  useFocusEffect(
    useCallback(() => {
      const version = databaseWriteVersion();
      if (version !== null && readAt.current === version) return;
      readAt.current = version;
      reload();
    }, [reload]),
  );
  useEffect(() => {
    if (state.status === "ready") onChange(new Map(state.sessions.map((session) => [session.id, session])));
    else if (state.status === "empty") onChange(EMPTY_PROJECTIONS);
    if (state.status !== "loading") onSettled();
  }, [state, onChange, onSettled]);
  return null;
}
/** Roue de la durée d'une phase : 1 à 104 périodes. */
const PHASE_PERIODS = Array.from({ length: 104 }, (_, index) => index + 1);

/** Jours de la bande d'une phase (P3 : la dernière s'étend jusqu'à la fin) ; à défaut, ses périodes. */
/**
 * Hermann, 13/12/2026 : « Le bouton Enregistrer n'apparaît en fondu lent que si il est activé » — invisible tant qu'il est
 * désactivé, il apparaît en fondu lent quand il s'active et disparaît de même ; à l'ouverture, aucun fondu. Sa place reste réservée
 * (bouton flottant et réserve de défilement inchangés). [Bouton grisé visible — remplacé.]
 */
/** Recette du 20/12/2026 : écran du programme invisible sous la carte d'un format, puis en fondu (`MOTION_FADE_MS`) ; à l'ouverture, aucun fondu. */
function ScreenFade({ shown, children }: { readonly shown: boolean; readonly children: ReactNode }) {
  const opacity = useSharedValue(shown ? 1 : 0);
  // Recette du 22/12/2026, point 209 (Hermann : « le bouton flottant reste, il est actif » ; traces : écran toujours monté, croix sans
  // effet) : au blocage, seul le contenu de ce conteneur était invisible, et donc inerte (iOS ne transmet aucun toucher à une vue
  // invisible) ; le « + », posé hors du fondu, restait affiché. Le fondu terminé, le conteneur n'a plus de style animé : opacité 1
  // portée par React seul. Le fondu d'apparition est inchangé.
  const [settled, setSettled] = useState(shown);
  const [previousShown, setPreviousShown] = useState(shown);
  if (previousShown !== shown) {
    setPreviousShown(shown);
    setSettled(false);
  }
  useEffect(() => {
    opacity.set(
      withTiming(shown ? 1 : 0, { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System }, (finished) => {
        if (finished === true && shown) scheduleOnRN(setSettled, true);
      }),
    );
  }, [shown, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    // Pas de blocage des touchers : la carte (modale) couvre l'écran tant qu'il est invisible.
    <Reanimated.View style={settled ? [styles.gestureRoot, SETTLED_FADE] : [styles.gestureRoot, style]} testID="program-screen-fade">
      {children}
    </Reanimated.View>
  );
}
const SETTLED_FADE = { opacity: 1 } as const;
function SaveFade({ enabled, children }: { readonly enabled: boolean; readonly children: ReactNode }) {
  const opacity = useSharedValue(enabled ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(enabled ? 1 : 0, { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System }));
  }, [enabled, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Reanimated.View style={style} pointerEvents={enabled ? "auto" : "none"} accessibilityElementsHidden={!enabled} importantForAccessibility={enabled ? "auto" : "no-hide-descendants"} testID="program-save-fade">
      {children}
    </Reanimated.View>
  );
}

/** Passée, en cours ou à venir (même lecture que le domaine, `phaseMutations`). */
function phaseTimeOf(calendar: ProgramCalendar | null, id: string, today: LocalDate): PhaseTime {
  const span = calendar?.phases.find((phase) => phase.id === id);
  if (span === undefined || span.bandStart === null || span.bandStart > today) return "FUTURE";
  return span.bandEnd !== null && span.bandEnd < today ? "PAST" : "CURRENT";
}

/** Durée d'une phase en périodes (D-633) : semaines (périodes de 7 jours), sinon périodes de N jours. */
/** Identifiant d'une phase créée à l'écran (horodatage + rang ; hors rendu, appelé par les actions seulement). */
function freshPhaseId(sequence: number): string {
  return `phase-${Date.now().toString(36)}-${sequence}`;
}

/** Durée réelle d'une phase (jours de sa bande) : hebdomadaire, « N semaines », « N jours » ou « X semaines et Y jours » ; personnalisée, « N jours ». */
function realPhaseText(calendar: ProgramCalendar | null, phaseId: string, setting: CalendarSetting): string | null {
  if (calendar === null) return null;
  const days = calendar.days.filter((day) => day.phaseId === phaseId).length;
  if (days === 0) return null;
  const inDays = `${days} ${unitLabel("DAY", days)}`;
  if (setting.periodMode !== "CALENDAR" || days < 7) return inDays;
  const weeks = Math.floor(days / 7);
  const extra = days % 7;
  const inWeeks = `${weeks} ${unitLabel("WEEK", weeks)}`;
  return extra === 0 ? inWeeks : fillTemplate(strings.planning.form.duringWeeksAndDays, { weeks: inWeeks, days: `${extra} ${unitLabel("DAY", extra)}` });
}

function periodsText(periods: number, periodDays: number): string {
  return periodDays === 7 ? `${periods} ${unitLabel("WEEK", periods)}` : fillTemplate(periods === 1 ? strings.programs.phases.periodsOne : strings.programs.phases.periodsMany, { count: String(periods), days: String(periodDays) });
}

function phaseReason(reason: MutationRefusal): string {
  const r = strings.programs.phases.reasons;
  switch (reason) {
    case "FIXED_END":
      return r.fixedEnd;
    case "NEXT_TOO_SHORT":
      return r.nextTooShort;
    case "BELOW_CONSUMED":
      return r.belowConsumed;
    case "PROGRAM_TOO_SHORT":
      return r.tooShort;
    case "PREVIOUS_SINGLE_PERIOD":
      return r.previousSingle;
    case "PHASE_PAST_OR_CURRENT":
      return r.pastOrCurrent;
    default:
      return r.invalid;
  }
}

/** D-633 : durée prescrite en semaines si elle en est un nombre entier, sinon en jours. */
function durationOfDays(days: number): PeriodDuration {
  return days % 7 === 0 ? { unit: "WEEK", count: days / 7 } : { unit: "DAY", count: days };
}

/** Champs comparés par A-E1 (« Enregistrer » grisé si le brouillon est identique à l'enregistré). */
function sameDraft(a: ProgramDraft, b: ProgramDraft): boolean {
  return (
    a.name === b.name &&
    a.objective === b.objective &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate &&
    a.painTracking === b.painTracking &&
    (a.effortTracking ?? false) === (b.effortTracking ?? false) &&
    (a.endFixed ?? false) === (b.endFixed ?? false) &&
    (a.phaseTheme ?? DEFAULT_PHASE_THEME) === (b.phaseTheme ?? DEFAULT_PHASE_THEME) &&
    (a.durationUnit ?? null) === (b.durationUnit ?? null)
  );
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
  // Figma PROG 13c : zone de contexte #EFE8FF, nom Inter Semi Bold 20, blocs Début / Durée / Fin (libellé 12 gris, valeur 15 bleue).
  // Marges, hauteur, fond et fondu portés par `ContextBand` (`NativeSheetTop`, recette du 12/12/2026).
  bandContent: { gap: spacing[8] },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 20, color: colors.textPrimary, padding: 0 },
  summary: { flexDirection: "row", gap: spacing[12] },
  summaryBlock: { flex: 1, minHeight: 40, justifyContent: "center", gap: 2 },
  summaryLabel: { ...type.supporting, color: colors.textSecondary },
  summaryValueLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  summaryValue: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary, flexShrink: 1 },
  lock: { width: 10, height: 12, alignItems: "center" },
  lockShackle: { width: 7, height: 6, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.primary, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  lockBody: { width: 10, height: 6, borderRadius: 1.5, backgroundColor: colors.primary },
  // Recette du 20/12/2026 (Hermann : « lorsqu'il est ouvert le loquet doit toujours toucher le socle, là il est décollé », puis « petit
  // souci de placement du loquet ») : anse non relevée, basculée à droite — pied gauche posé sur la moitié droite du socle, pied droit
  // au-delà du bord. [translateX 3 et translateY -2, puis translateX 1.5 — remplacés.]
  lockShackleOpen: { transform: [{ translateX: 4.5 }] },
  endLock: { justifyContent: "center", alignItems: "center" },
  // Recette du 20/12/2026 (Hermann : « Décaler un peu le cadenas vers la gauche ») : 10 entre le cadenas et la date. [6 — remplacé.]
  periodRowValueLeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  scroll: { flex: 1 },
  // Plan au-dessus du contenu qui suit : ses éléments figés le recouvrent pendant le défilement (Hermann, 13/12/2026).
  planLayer: { zIndex: 1 },
  // Contenu à 24 pt des bords (CE-PROG-02-C), cartes séparées de 12.
  // Marge haute : hauteur mesurée du haut fixe, plus 8 (comme la planification).
  content: { paddingHorizontal: layout.screenGutter, gap: spacing[12] },
  formEnd: { height: 0, marginTop: -spacing[12] },
  card: { backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  // Dans le panneau de la modale (recette du 12/12/2026) : pleine largeur du panneau.
  periodCard: { alignSelf: "stretch" },
  // PROG 13c / 13d (D-690) : lignes de 44.
  periodRow: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16] },
  periodRowLabel: { ...type.body, fontSize: 15, color: colors.textPrimary },
  // D-701 (PROG 13g) : explication grise, plus petite, sous la ligne « Période » ; segmenté centré dessous.
  periodHint: { ...type.supporting, fontSize: 12, color: colors.textSecondary, paddingHorizontal: spacing[16], marginTop: -spacing[8], paddingBottom: spacing[8] },
  periodSegmentZone: { height: SEGMENT_ZONE },
  periodRowValue: { paddingHorizontal: spacing[8], paddingVertical: 4, borderRadius: 8 },
  periodRowValueSelected: { backgroundColor: colors.contextBand },
  // Pastilles du thème (Figma PROG 13e : fond actif 30 de haut).
  periodThemeValue: { height: 30, justifyContent: "center" },
  periodRowValueText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  // D-703 : valeur calculée, non modifiable — gris des valeurs calculées de « Dupliquer le programme » (Figma PROG 7d, #9E9EA6).
  periodRowValueComputed: { color: "#9E9EA6" },
  calendar: { alignItems: "center", paddingVertical: spacing[8] },
  wheel: { alignItems: "center" },
  // Recette du 12/12/2026 (Hermann : « Réduire l'espace avant la première ligne du calendrier (mois année) et la barre de
  // séparation » ; « L'espace après le calendrier est trop grand aussi ») : aucune marge ajoutée, ni dessus ni dessous (seules les
  // marges internes du calendrier natif restent).
  periodCalendar: { flex: 1, alignItems: "center" },
  painLabelRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  switchRow: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[8] },
  label: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: colors.textPrimary },
  // D-544 : routines à 8 du haut de la carte, 8 entre elles.
  routineCardShell: { borderRadius: 12, overflow: "hidden" },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
  // Hermann, 20/12/2026 : « le nom écrit doit être en gras et en noir ». [Inter Regular — remplacé.]
  formatNameInput: { flex: 1, marginLeft: spacing[16], textAlign: "right", fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: 15, color: colors.textPrimary, paddingVertical: 0 },
  structureFrieze: { flexDirection: "row", gap: 3, paddingHorizontal: spacing[16], paddingTop: spacing[12], paddingBottom: spacing[16] },
  // Recette du 20/12/2026 (Hermann : « Réduis un peu la hauteur des lignes ») : lignes de la carte d'un format à 40. [44 (D-690) — remplacé sur cette carte.]
  formatCardRow: { height: 40 },
  // En-tête fixe (photo, croix, coche) et corps défilant de la carte d'un format : une seule carte à l'œil.
  formatCardTop: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  formatCardBody: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  structureChip: { height: 28, borderRadius: 6, alignItems: "center", justifyContent: "center", paddingHorizontal: 2, minWidth: 14 },
  structureChipText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 10 },
  // [Groupe « Suivi de la douleur » sous la phrase (PROG 13 / 19 ; marges 12 et 9 du 12/12/2026) — retiré le 20/12/2026 (D-633).]
  phaseCardGap: { marginTop: 10 },
  notice: { ...type.supporting, color: colors.textSecondary },
  error: { ...type.supporting, color: colors.danger },
  cardNotice: { paddingHorizontal: spacing[16], paddingBottom: spacing[8] },
});
