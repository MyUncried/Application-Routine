import * as Crypto from "expo-crypto";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";

import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import {
  CYCLE_MAX,
  DAY_MULTIPLIER_MAX,
  DAY_MULTIPLIER_MIN,
  firstFreeRoutineName,
  formatLocalDate,
  routineNameKey,
  occurrenceInstant,
  REMINDER_MAX_MINUTES,
  REMINDER_PRESETS,
  validateRoutineDraft,
  WEEK_MULTIPLIER_MAX,
  WEEK_MULTIPLIER_MIN,
  WEEKDAYS,
  type LocalDate,
  type LocalTime,
  type RoutineEntry,
  type Weekday,
} from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { DATE_PANEL_WIDTH, DateCalendar, Pill } from "@/features/planning/PlanningControls";
import { usePlanningService } from "@/features/planning/PlanningServiceContext";
import {
  applySelection,
  draftFromRoutine,
  effectiveName,
  END_COUNT_MAX,
  END_COUNT_MIN,
  everyLabel,
  formTitle,
  initialDraft,
  reminderLabel,
  toggleWeekday,
  toRoutineDraft,
  unitLabel,
  withEndCount,
  withEndDate,
  withEndKind,
  withSelection,
  withStartDate,
  withUnit,
  type FormDraft,
  moveRow,
} from "@/features/planning/planningDraft";
import { gridIssues, rowMention, togglePoint, withCycle, type PlanningGrid } from "@/features/planning/planningGrid";
import { occurrenceForm, occurrenceSessions, toggleOccurrencePoint, withOccurrenceSelection, type OccurrenceEditing } from "@/features/planning/occurrenceDraft";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { requestPlanningSheet } from "@/features/planning/planningSheetRelay";
import { PlanningSelection } from "@/features/planning/PlanningSelection";
import { formatPlanningSynthesis } from "@/features/planning/planningSummary";
import { PlanningPopover, PlanningWheelPopover, type PopoverAnchor } from "@/features/planning/PlanningWheelPopover";
import { DurationWheelPicker } from "@/features/sessions/DurationWheelPicker";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { formatCatalogueSessionDuration, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { strings } from "@/shared/i18n";
import { appLocaleTag, appUses24HourClock } from "@/shared/i18n/locale";
import { DRAG_HANDLE_SIZE, DragHandleDots } from "@/features/activities/sheetTable";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ScreenShell } from "@/shared/ui/ScreenShell";
import { NativeSheetTop } from "@/shared/ui/SheetFixedTop";
import type { Program } from "@/domain/programs/Program";
import { maxEndCount, reframedInWindow, windowStartMinimum, withinWindow, type ProgramWindow } from "@/features/planning/programWindow";
import type { CollisionPair } from "@/domain/planning/collisions";
import { CollisionDialog, overlapNotice } from "@/features/planning/CollisionDialog";
import { postPlanningNotice } from "@/features/planning/planningNotice";
import type { CollisionView } from "@/features/planning/PlanningService";

import { NoSessionInPeriodDialog, OutsidePeriodDialog } from "@/features/programs/OutsidePeriodDialog";
import { pendingBoundedRoutineEdit, releaseBoundedRoutineEdit } from "@/features/programs/programSheetRelay";
import { withinProgramPeriod } from "@/domain/programs/programMembership";
import { useOptionalProgramService } from "@/features/programs/ProgramServiceContext";
import { colors, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FadeText, FadeView } from "@/shared/ui/Fade";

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
 */

const t = strings.planning.form;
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
const END_COUNTS = Array.from({ length: END_COUNT_MAX - END_COUNT_MIN + 1 }, (_, index) => END_COUNT_MIN + index);
const twoDigits = (value: number) => String(value).padStart(2, "0");
/** D-524 : délai présélectionné quand les notifications sont déjà autorisées (recette du 18/11/2026, k12 « Remettre 15' par défaut »). */
const DEFAULT_REMINDER_MINUTES = 15;
/** Rappel « Autre » : heures 0..24, minutes par pas de 5 (grille de l'ancienne feuille), 24 h au plus (D-243). */
const REMINDER_HOURS = Array.from({ length: 25 }, (_, index) => index);
const REMINDER_MINUTES_STEP = Array.from({ length: 12 }, (_, index) => index * 5);
const POINT_SIZE = 18;
const COLUMN_WIDTH = 26;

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
};

/** `occurrence` : modification d'une occurrence seule depuis l'Agenda (D-536, point 4, 20/11/2026). */
type Mode = { readonly kind: "create" } | { readonly kind: "edit"; readonly routineId: string } | { readonly kind: "occurrence"; readonly editing: OccurrenceEditing };

type Popover = { readonly kind: "EVERY" | "END_COUNT" | "REMINDER" | "TIME" | "START" | "END"; readonly anchor: PopoverAnchor };

function todayLocal(): LocalDate {
  return formatLocalDate(new Date());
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

function measure(ref: RefObject<View | null>, then: (anchor: PopoverAnchor) => void) {
  const node = ref.current;
  if (node === null) return;
  node.measureInWindow((x, y, width, height) => then({ x, y, width, height }));
}

export function PlanningScreen({ params }: { readonly params: Params }) {
  const router = useRouter();
  const planning = usePlanningService();
  const { state: catalogue, reload } = useSessionCatalogue();
  // Nouvelle planification : brouillon immédiat ; modification et duplication : brouillon lu ci-dessous.
  const fresh = params.routineId === undefined && params.duplicateOf === undefined && params.addTo === undefined;
  const [initialEntries] = useState(() =>
    fresh && params.sessionId !== undefined ? applySelection([], [params.sessionId], () => Crypto.randomUUID()) : [],
  );
  const [mode, setMode] = useState<Mode | null>(() => (fresh ? { kind: "create" } : null));
  const [form, setForm] = useState<FormDraft | null>(() =>
    fresh ? initialDraft(params.date !== undefined && params.date >= todayLocal() ? params.date : todayLocal(), initialEntries, new Date()) : null,
  );
  // « Autre » choisi : la valeur personnalisée remplace le libellé « Autre », même si elle vaut un délai proposé.
  const [customChosen, setCustomChosen] = useState(false);
  const [popover, setPopover] = useState<Popover | null>(null);
  // Une ligne du tableau est portée (réordonnancement) : le formulaire fige son défilement.
  const [reordering, setReordering] = useState(false);
  // Recette du 22/11/2026 (constat d) : message « nom du parcours changé ».
  const [notice, setNotice] = useState<string | null>(null);
  // D-563 nom (Hermann, 23/11/2026) : noms des routines actives (création : proposition du premier nom libre, nom saisi déjà
  // pris) ; message « Ce nom est déjà utilisé » rendu par l'enregistrement ; nom saisi dans cet écran (`nameTyped`) — un nom
  // saisi n'est jamais remplacé, un nom non saisi (par défaut ou enregistré) reçoit le premier nom libre.
  const [activeNames, setActiveNames] = useState<readonly string[] | null>(null);
  const [nameTakenShown, setNameTakenShown] = useState(false);
  // D-563 nom (Hermann, 23/11/2026, réponse 3 : « Non, pendant la saisie ») : en modification, la routine modifiée est-elle
  // active (contrôle en direct du nom saisi contre les autres routines actives) ?
  const [editedActive, setEditedActive] = useState(false);
  // Même information que `nameTyped`, lisible au rendu (contrôle en direct).
  const [nameTypedShown, setNameTypedShown] = useState(false);
  const nameTyped = useRef(false);
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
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
  const loadedForm = useRef<FormDraft | null>(null);
  const reminderTouched = useRef(false);
  // Délai choisi pendant que les notifications étaient refusées : appliqué au retour de Réglages s'il est autorisé.
  const pendingReminder = useRef<(() => void) | null>(null);
  const everyRef = useRef<View>(null);
  const endCountRef = useRef<View>(null);
  const reminderRef = useRef<View>(null);
  const startDateRef = useRef<View>(null);
  const timeRef = useRef<View>(null);
  const endDateRef = useRef<View>(null);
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
    } else if (params.routineId !== undefined && params.occurrenceKey !== undefined) {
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
    } else if (params.routineId !== undefined) {
      const routineId = params.routineId;
      planning.getRoutine(routineId).then((routine) => {
        if (cancelled) return;
        if (routine === null) {
          routerRef.current.back();
          return;
        }
        setMode({ kind: "edit", routineId });
        const loaded = draftFromRoutine(routine);
        loadedForm.current = loaded;
        // B21 : dates ramenées dans la période dès l'ouverture.
        setForm(boundedEdit === null ? loaded : reframedInWindow(loaded, boundedEdit.period, todayLocal()));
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
  }, [params.routineId, params.duplicateOf, params.occurrenceKey, params.addTo, params.date, planning, boundedEdit]);

  // PROG-CAT-01 (Hermann, 21/11/2026, point 5) : programme présélectionné (création depuis un programme) ou programme de la
  // routine modifiée ; ses dates bornent « Début le », « jusqu'au » et « pendant ». Sans service (tests isolés) : aucun.
  const programs = useOptionalProgramService();
  const [program, setProgram] = useState<Program | null>(null);
  const [routineProgramId, setRoutineProgramId] = useState<string | null>(null);
  useEffect(() => {
    if (params.routineId === undefined || params.programId !== undefined) return undefined;
    let cancelled = false;
    planning.getRoutine(params.routineId).then(
      (routine) => {
        if (!cancelled) setRoutineProgramId(routine?.programId ?? null);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [params.routineId, params.programId, planning]);
  const programId = params.programId ?? routineProgramId;
  // Recette du 23/11/2026 (h, g2 — Hermann : « Journal : je dois pouvoir attacher / détacher un programme d'une routine » ;
  // « Agenda : je dois pouvoir attacher / détacher un programme de l'occurrence d'une routine ») : programme choisi dans le menu
  // de la ligne Programme — `undefined` : inchangé ; `null` : aucun. Appliqué à l'enregistrement. Programmes proposés : ceux qui
  // ne sont pas terminés (D-545).
  const [chosenProgramId, setChosenProgramId] = useState<string | null | undefined>(undefined);
  const [programList, setProgramList] = useState<readonly Program[]>([]);
  const programChoosable = programs !== null && params.routineId !== undefined && params.programId === undefined;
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
  const programChanged = chosenProgramId !== undefined && chosenProgramId !== routineProgramId;
  useEffect(() => {
    if (programs === null || programId === null) return undefined;
    let cancelled = false;
    programs.getProgram(programId).then(
      (found) => {
        if (!cancelled) setProgram(found);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [programs, programId]);
  const programWindow: ProgramWindow | null = program === null ? null : { start: program.startDate, end: program.endDate };
  // Programme affiché et appliqué à l'enregistrement : le choix du menu, sinon celui de la routine (ou de la création).
  const selectedProgram: Program | null =
    chosenProgramId === undefined ? program : chosenProgramId === null ? null : (programList.find((item) => item.id === chosenProgramId) ?? null);
  // Nouvelle routine d'un programme : le brouillon reste dans la fenêtre (une routine existante n'est jamais réécrite d'office).
  const boundCreation = params.programId !== undefined && mode?.kind === "create";
  // Ajustement pendant le rendu (état dérivé du programme lu) : `withinWindow` rend le même objet une fois dans la fenêtre.
  if (boundCreation && programWindow !== null && form !== null) {
    const next = withinWindow(form, programWindow, todayLocal());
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
  // D-563 nom : noms des routines actives, lus à l'ouverture d'une création (nouvelle routine, programme, Agenda, duplication)
  // ou d'une modification depuis le Journal (autres routines actives, hors la routine modifiée).
  const creating = mode?.kind === "create";
  const editedRoutineId = mode?.kind === "edit" ? mode.routineId : null;
  useEffect(() => {
    if (!creating && editedRoutineId === null) return undefined;
    let cancelled = false;
    planning.activeRoutines().then(
      (routines) => {
        if (cancelled) return;
        setActiveNames(routines.filter((routine) => routine.id !== editedRoutineId).map((routine) => routine.name));
        setEditedActive(editedRoutineId !== null && routines.some((routine) => routine.id === editedRoutineId));
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [creating, editedRoutineId, planning]);

  if (form === null || mode === null) return <ScreenShell>{null}</ScreenShell>;

  const update = (patch: Partial<FormDraft>) => setForm((current) => (current === null ? current : { ...current, ...patch }));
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

  // Contenus indisponibles (Séance archivée ou supprimée) : retirés à l'enregistrement, jamais de référence fantôme.
  const available = (entry: RoutineEntry) => catalogue.status !== "ready" || projections.get(entry.sessionId)?.status === "ACTIVE";
  const rows = form.entries.flatMap((entry, row) => (available(entry) ? [{ entry, points: form.grid.points[row] ?? [] }] : []));
  const shown: FormDraft = { ...form, entries: rows.map((item) => item.entry), grid: { cycle: form.grid.cycle, points: rows.map((item) => item.points) } };
  const removed = form.entries.length - rows.length;
  // D-563 nom (Hermann, 23/11/2026) : à la création, le nom par défaut (D-553) déjà pris par une routine active est remplacé par
  // le premier nom libre (« Tabata (2) »), modifiable ; ce nom proposé est enregistré comme nom personnalisé (fixe), un nom
  // suffixé ne pouvant pas suivre la composition. Le nom par défaut libre reste généré. [Interprétation technique : le mode du
  // nom proposé.]
  const isTaken = (value: string) => activeNames !== null && value.trim() !== "" && activeNames.some((other) => routineNameKey(other) === routineNameKey(value));
  const defaultName = effectiveName(shown, nameOf);
  const proposal = mode.kind === "create" && !shown.nameEdited && activeNames !== null && isTaken(defaultName) ? firstFreeRoutineName(defaultName, activeNames) : null;
  const named: FormDraft = proposal === null ? shown : { ...shown, name: proposal, nameEdited: true };
  const name = effectiveName(named, nameOf);
  const draft = toRoutineDraft(named, name);
  // Occurrence seule : le nom reste celui de la routine (ni saisie ni contrôle) ; au moins une séance active dans le créneau.
  const editing = mode.kind === "occurrence" ? mode.editing : null;
  const nameMissing = editing === null && name.trim() === "";
  // D-563 nom : nom saisi déjà pris — message sous le champ pendant la saisie, rien n'est enregistré. En modification (Hermann,
  // 23/11/2026 : « pendant la saisie »), le nom saisi d'une routine active est comparé aux autres routines actives ; une routine
  // terminée que la modification réactive reste contrôlée par le service à l'enregistrement (`nameTakenShown`). [Contrôle à
  // la coche seulement en modification — remplacé.]
  const typedNameTaken =
    editing === null && shown.nameEdited && isTaken(name) && (mode.kind === "create" || (mode.kind === "edit" && nameTypedShown && editedActive));
  const nameTaken = editing === null && !nameMissing && (typedNameTaken || nameTakenShown);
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
  const canSave = blocking.length === 0 && !typedNameTaken && !saving && catalogue.status === "ready";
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
    boundedEdit !== null ? boundedEdit.period : selectedProgram === null ? null : { start: selectedProgram.startDate, end: selectedProgram.endDate };
  const boundWindow = occurrenceOutside ? null : mode.kind === "edit" ? editWindow : programWindow;
  // Routine modifiée (au-delà du seul programme) : recette du 21/11/2026, sans changement rien n'est enregistré.
  const routineChanged = () => {
    const before = loadedForm.current;
    return before === null || JSON.stringify(toRoutineDraft(before, before.name)) !== JSON.stringify(toRoutineDraft(form, form.name));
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
      if (!routineChanged() && !programChanged) {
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
      // D-563 nom (Hermann, 23/11/2026) : la routine réécrite (restée ou redevenue active) vérifie son nom avant toute
      // confirmation ; nom pris : l'écran reste ouvert (`applyNameTaken`). Seul le programme change : la routine n'est pas
      // réécrite, rien à vérifier.
      if (!routineChanged()) {
        confirmEdit();
        return;
      }
      planning.routineNameProposal(draft, routineId).then(
        (taken) => (taken === null ? confirmEdit() : applyNameTaken(taken)),
        () => confirmEdit(),
      );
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
    if (editWindow !== null) setForm((current) => (current === null ? current : reframedInWindow(current, editWindow, todayLocal())));
  };

  /**
   * Après l'enregistrement : programme choisi (h, g2), puis D-566 « Supprimer » (« Ajuster les dates »). [Snackbar du nombre de
   * créneaux supprimés (d3) — remplacée le 11/12/2026, recette du lot 2.]
   */
  const afterSave = async <T extends { readonly status: string }>(result: T): Promise<T> => {
    const routineId = routineIdOf(mode);
    if (result.status !== "SAVED" || routineId === null) return result;
    if (programChanged && programs !== null) {
      if (chosenProgramId === null || chosenProgramId === undefined) await programs.detachRoutine(routineId);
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
   * D-563 nom (Hermann, 23/11/2026) : nom pris par une routine active — l'écran reste ouvert, message « Ce nom est déjà utilisé »
   * sous le champ, rien n'est enregistré. Un nom non saisi dans cet écran (nom par défaut, ou nom enregistré d'une routine
   * réactivée) est remplacé par le premier nom libre ; un nom saisi est gardé tel quel.
   */
  const applyNameTaken = (taken: string) => {
    setNameTakenShown(true);
    if (!nameTyped.current) update({ name: taken, nameEdited: true });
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
    const checkedDraft = mode.kind === "create" && params.programId !== undefined ? { ...draft, programId: params.programId } : draft;
    planning.draftCollisions(mode.kind === "edit" ? mode.routineId : null, checkedDraft).then(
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

  const write = (kept: readonly CollisionPair[], overlap: string | null) => {
    if (savingRef.current) return;
    setModifyCount(null);
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    const writing: Promise<{ readonly status: string; readonly proposal?: string }> =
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
          : planning.createRoutine(params.programId !== undefined ? { ...draft, programId: params.programId } : draft);
    const saved = mode.kind === "create" ? writing : writing.then(afterSave);
    // Lot 2b (B16) : paires gardées mémorisées après l'écriture ; B14 : snackbar lue par l'écran qui reprend le focus.
    const request = saved.then(async (result) => {
      if (result.status !== "SAVED") return result;
      const created = (result as { readonly routine?: { readonly id: string } }).routine?.id;
      await planning.acceptCollisions(kept, created);
      if (overlap !== null) postPlanningNotice(overlap, Date.now(), OVERLAP_NOTICE_MS);
      return result;
    });
    request.then(
      (result) => {
        savingRef.current = false;
        setSaving(false);
        if (result.status === "SAVED") router.back();
        else if (result.status === "NAME_TAKEN" && result.proposal !== undefined) applyNameTaken(result.proposal);
        else setSaveFailed(true);
      },
      (error: unknown) => {
        console.error("La planification n'a pas pu être enregistrée.", error);
        savingRef.current = false;
        setSaving(false);
        setSaveFailed(true);
      },
    );
  };

  // « Changer » : « Catalogue des séances » en feuille posée sur ce formulaire (recette du 17/11/2026, f/g). La sélection
  // validée remplace la liste (D-499) ; ✕ conserve la liste antérieure.
  const openSelection = () => {
    requestPlanningSheet({
      kind: "selection",
      initial: form.entries.map((entry) => entry.sessionId),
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

  // D-545 : modale « Rattacher un programme » — le programme affiché y est sélectionné ; le choix (ou « Aucun ») est appliqué à
  // l'enregistrement, avec la question D-566 si des créneaux à venir tombent hors de la période du programme choisi.
  const openProgramChoice = () => {
    requestPlanningSheet({ kind: "program", selectedId: selectedProgram?.id ?? null, onChoose: setChosenProgramId });
    router.push("/planning-program");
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

  const chooseReminder = (minutes: number | null, custom: boolean) => {
    reminderTouched.current = true;
    if (minutes === null) {
      setCustomChosen(false);
      update({ reminderMinutes: null });
      return;
    }
    withReminderPermission(() => {
      setCustomChosen(custom);
      update({ reminderMinutes: minutes });
    });
  };

  const openReminderWheel = () => {
    reminderTouched.current = true;
    const start = form.reminderMinutes ?? DEFAULT_REMINDER_MINUTES;
    withReminderPermission(() => {
      setCustomChosen(true);
      update({ reminderMinutes: start });
      measure(reminderRef, (rect) => setPopover({ kind: "REMINDER", anchor: { x: rect.x + (rect.width * 4) / 5, y: rect.y, width: rect.width / 5, height: rect.height } }));
    });
  };

  const openPopover = (kind: Popover["kind"], ref: RefObject<View | null>) => measure(ref, (anchor) => setPopover({ kind, anchor }));
  const changeStartDate = (startDate: LocalDate) => setForm((current) => (current === null ? current : withStartDate(current, startDate)));
  const multiplierBounds = form.unit === "WEEK" ? [WEEK_MULTIPLIER_MIN, WEEK_MULTIPLIER_MAX] : [DAY_MULTIPLIER_MIN, DAY_MULTIPLIER_MAX];
  const everyValues = Array.from({ length: multiplierBounds[1]! - multiplierBounds[0]! + 1 }, (_, index) => multiplierBounds[0]! + index);
  const reminder = form.reminderMinutes;
  const customReminder = reminder !== null && (customChosen || !(REMINDER_PRESETS as readonly number[]).includes(reminder));
  const fullSynthesis = formatPlanningSynthesis(draft, slotDurationLabel(shown.entries, shown.grid, projections));
  const synthesis = overflowing === fullSynthesis ? formatPlanningSynthesis(draft, slotDurationLabel(shown.entries, shown.grid, projections), true) : fullSynthesis;
  const setReminderParts = (hours: number, minutes: number) =>
    update({ reminderMinutes: Math.max(5, Math.min(REMINDER_MAX_MINUTES, hours * 60 + (hours === 24 ? 0 : minutes))) });

  return (
    <ScreenShell>
      <NativeSheetTop
        title={formTitle(rows.length)}
        onClose={close}
        closeAccessibilityLabel={t.cancel}
        validate={{ onPress: save, enabled: canSave, accessibilityLabel: t.save }}
        headerBackground={colors.background}
        band={
          <View style={styles.contextBand}>
            {/* D-553 (21/11/2026) : nom généré (Séance, ou noms reliés par « + ») tant qu'il n'est pas modifié ; personnalisé
                ensuite. [D-522 / RM-258 : nom libre, unique ; copié de la séance quand une seule est planifiée — remplacé.] */}
            <TextInput
              value={name}
              onChangeText={(value) => {
                // D-563 nom : nom saisi — jamais remplacé par une proposition ; le message de l'enregistrement précédent s'efface.
                nameTyped.current = true;
                setNameTypedShown(true);
                setNameTakenShown(false);
                update({ name: value, nameEdited: true });
              }}
              placeholder={t.namePlaceholder}
              placeholderTextColor={colors.textSecondary}
              // Occurrence seule (D-536, point 1 du prompt de la mission 2) : « Le nom reste celui de la routine. »
              editable={editing === null}
              accessibilityLabel={t.nameAccessibility}
              style={styles.name}
              returnKeyType="done"
              testID="planning-name"
            />
            {/* D-553 (21/11/2026) : nom vidé → « Nom obligatoire ». D-563 nom (Hermann, 23/11/2026) : nom pris par une routine
                active → « Ce nom est déjà utilisé ». [D-553 : doublons autorisés — remplacé pour les routines actives.] */}
            {nameMissing || nameTaken ? (
              <FadeText style={styles.nameError} accessibilityLiveRegion="polite" testID="planning-name-error">
                {nameMissing ? t.nameRequired : t.nameTaken}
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
            {removed > 0 ? (
              <FadeText style={styles.notice} testID="planning-unavailable">
                {fillTemplate(t.unavailableContent, { count: String(removed) })}
              </FadeText>
            ) : null}

            {/* Carte 1 (D-521) : Programme ; Début le [date] à [heure]. Programme : aucune notion de programme dans KODJO. */}
            <View style={styles.card} testID="planning-slot">
              <View style={styles.line}>
                <Text style={styles.label}>{t.program}</Text>
                {/* D-545 (Hermann, 23/11/2026) : en modification depuis le Journal, la ligne ouvre la modale « Rattacher un
                    programme » (feuille native). [Menu SwiftUI natif (recette du 23/11/2026, h) — remplacé ; sa largeur, mesurée
                    une fois par `Host matchContents`, tronquait le nom après un changement de répétition (constat b).]
                    x18 (Hermann : « On ne doit pas pouvoir modifier le programme depuis l'agenda. Le champ doit être visible mais
                    non éditable. ») : occurrence de l'Agenda — valeur fixe. [Menu depuis l'Agenda (g2) — remplacé.] */}
                {programChoosable && mode.kind === "edit" ? (
                  <Pill
                    label={selectedProgram?.name ?? t.programNone}
                    onPress={openProgramChoice}
                    accessibilityLabel={fillTemplate(t.programMenuAccessibility, { value: selectedProgram?.name ?? t.programNone })}
                    testID="planning-program"
                  />
                ) : (
                  <View style={styles.pill} accessible accessibilityLabel={`${t.program} : ${shownProgram?.name ?? t.programNone}`} testID="planning-program">
                    <Text style={styles.pillText}>{shownProgram?.name ?? t.programNone}</Text>
                  </View>
                )}
              </View>
              <View style={styles.line}>
                <Text style={styles.label}>{t.start}</Text>
                <Text style={styles.label}>{t.on}</Text>
                <View ref={startDateRef} collapsable={false}>
                  <Pill label={formatShortDate(form.startDate)} onPress={() => openPopover("START", startDateRef)} accessibilityLabel={`${t.datePicker}, ${formatShortDate(form.startDate)}`} testID="planning-start-date" />
                </View>
                <Text style={styles.label}>{t.at}</Text>
                <View ref={timeRef} collapsable={false}>
                  <Pill label={form.time} onPress={() => openPopover("TIME", timeRef)} accessibilityLabel={`${t.timePicker}, ${form.time}`} testID="planning-start-time" />
                </View>
              </View>
            </View>

            {/* Carte 2 (D-520, RM-257) : Répétition sans interrupteur. Absente pour une occurrence seule : la récurrence ne se
                change pas depuis l'Agenda (D-536, point 4). */}
            {editing !== null ? null : (
            <View style={styles.card} testID="planning-repetition">
              <View style={styles.repetition}>
                <Text style={[styles.label, styles.repetitionLabel]}>{t.repetition}</Text>
                <View style={styles.repetitionValues}>
                  <View style={styles.wrapLine}>
                    <Pill
                      label={form.repetitionOn ? everyLabel(form.unit) : t.none}
                      onPress={() => update({ repetitionOn: !form.repetitionOn })}
                      accessibilityLabel={fillTemplate(t.repetitionKindAccessibility, { value: form.repetitionOn ? everyLabel(form.unit) : t.none })}
                      testID="planning-repetition-kind"
                    />
                    {form.repetitionOn ? (
                      <>
                        <View ref={everyRef} collapsable={false}>
                          <Pill
                            label={String(form.every)}
                            onPress={() => openPopover("EVERY", everyRef)}
                            accessibilityLabel={`${form.every} ${unitLabel(form.unit, form.every)}`}
                            testID="planning-every"
                          />
                        </View>
                        <Pill
                          label={unitLabel(form.unit, form.every)}
                          onPress={() => setForm((current) => (current === null ? current : withUnit(current, current.unit === "WEEK" ? "DAY" : "WEEK")))}
                          accessibilityLabel={fillTemplate(t.unitAccessibility, { value: unitLabel(form.unit, form.every) })}
                          testID="planning-unit"
                        />
                      </>
                    ) : null}
                  </View>
                  {form.repetitionOn ? (
                    <FadeView style={styles.wrapLine}>
                      {/* Recette du 19/11/2026 (d4) : « jusqu'au » ↔ « pendant » (D-331), pour les semaines et, depuis la recette
                          du 19/11/2026 au soir, pour les jours. */}
                      <Pill
                        label={form.endKind === "UNTIL" ? t.until : t.during}
                        onPress={() => setForm((current) => (current === null ? current : withEndKind(current)))}
                        accessibilityLabel={fillTemplate(t.endKindAccessibility, { value: form.endKind === "UNTIL" ? t.until : t.during })}
                        testID="planning-end-kind"
                      />
                      {form.endKind === "FOR" ? (
                        <>
                          <View ref={endCountRef} collapsable={false}>
                            <Pill
                              label={String(form.endCount)}
                              onPress={() => openPopover("END_COUNT", endCountRef)}
                              accessibilityLabel={fillTemplate(t.endCountAccessibility, { count: String(form.endCount), unit: unitLabel(form.unit, form.endCount) })}
                              testID="planning-end-count"
                            />
                          </View>
                          <Text style={[styles.pillText, styles.untilWord]}>{unitLabel(form.unit, form.endCount)}</Text>
                        </>
                      ) : (
                        <View ref={endDateRef} collapsable={false}>
                          <Pill label={formatShortDate(form.endDate)} onPress={() => openPopover("END", endDateRef)} accessibilityLabel={`${t.endDatePicker}, ${formatShortDate(form.endDate)}`} testID="planning-end-date" />
                        </View>
                      )}
                    </FadeView>
                  ) : null}
                  {/* D-520 : jours de la semaine pour l'unité semaines seulement, de « toutes les » au bord droit. */}
                  {form.repetitionOn && form.unit === "WEEK" ? (
                    <FadeView style={styles.weekdays} testID="planning-weekdays">
                      {WEEKDAYS.map((day: Weekday) => {
                        const selected = form.weekdays.includes(day);
                        return (
                          <Pressable
                            key={day}
                            onPress={() => update({ weekdays: toggleWeekday(form.weekdays, day) })}
                            accessibilityRole="checkbox"
                            accessibilityLabel={strings.planning.weekdayNames[day - 1]}
                            accessibilityState={{ checked: selected }}
                            style={[styles.weekday, selected ? styles.weekdaySelected : null]}
                            testID={`planning-weekday-${day}`}
                          >
                            <Text style={[styles.weekdayLabel, selected ? styles.weekdayLabelSelected : null]}>{strings.planning.weekdayLetters[day - 1]}</Text>
                          </Pressable>
                        );
                      })}
                    </FadeView>
                  ) : null}
                </View>
              </View>
            </View>
            )}

            {/* Carte 3 (D-519, RM-253 à RM-256) : Séance par créneau. */}
            <View style={styles.card} testID="planning-grid">
              <Text style={styles.label}>{t.slotsTitle}</Text>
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
              {shown.grid.cycle > CYCLE_MAX ? (
                <FadeText style={styles.notice} testID="planning-cycle-too-long">
                  {fillTemplate(t.cycleTooLong, { n: String(shown.grid.cycle) })}
                </FadeText>
              ) : null}
            </View>

            {/* Carte 4 (D-524) : Rappel sans interrupteur — Sans / 15' / 30' / 1h / Autre, de même largeur. */}
            <View style={[styles.card, styles.reminderCard]} testID="planning-reminder">
              <Text style={styles.label}>{tReminder.title}</Text>
              <View ref={reminderRef} collapsable={false} style={styles.reminderOptions}>
                <SegmentedControl
                  options={[
                    { value: "NONE", label: tReminder.none },
                    ...REMINDER_PRESETS.map((minutes) => ({ value: String(minutes), label: reminderLabel(minutes) })),
                    { value: "OTHER", label: customReminder ? reminderLabel(reminder) : tReminder.other, accessibilityLabel: tReminder.customTitle },
                  ]}
                  value={reminder === null ? "NONE" : customReminder ? "OTHER" : String(reminder)}
                  onChange={(value) => {
                    if (value === "OTHER") openReminderWheel();
                    else chooseReminder(value === "NONE" ? null : Number(value), false);
                  }}
                  labelStyle={styles.reminderOption}
                  testID="planning-reminder-options"
                />
              </View>
            </View>

            {saveFailed ? (
              <FadeText style={styles.error} accessibilityLiveRegion="polite" testID="planning-save-error">
                {t.saveError}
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

      {/* D-520 : roulettes natives en popover près du champ — fond grisé, ni titre, ni bouton. */}
      <PlanningWheelPopover
        anchor={popover?.kind === "EVERY" ? popover.anchor : null}
        columns={[{ values: everyValues, selected: form.every, onChange: (every) => update({ every }), accessibilityLabel: t.repetition, testID: "planning-every-wheel" }]}
        onDismiss={() => setPopover(null)}
        android={
          <NumberWheelPicker
            value={form.every}
            accessibilityLabel={t.repetition}
            onCancel={() => setPopover(null)}
            onValidate={(every) => {
              setPopover(null);
              update({ every: Math.max(multiplierBounds[0]!, Math.min(multiplierBounds[1]!, every)) });
            }}
            cancelAccessibilityLabel={tReminder.cancel}
            validateAccessibilityLabel={tReminder.validate}
          />
        }
        testID="planning-every-popover"
      />
      <PlanningWheelPopover
        anchor={popover?.kind === "END_COUNT" ? popover.anchor : null}
        columns={[
          {
            values: boundWindow === null ? END_COUNTS : END_COUNTS.filter((count) => count <= maxEndCount(form.unit, form.startDate, boundWindow.end)),
            selected: form.endCount,
            onChange: (count) => setForm((current) => (current === null ? current : withEndCount(current, count))),
            accessibilityLabel: t.during,
            testID: "planning-end-count-wheel",
          },
        ]}
        onDismiss={() => setPopover(null)}
        android={
          <NumberWheelPicker
            value={form.endCount}
            accessibilityLabel={t.during}
            onCancel={() => setPopover(null)}
            onValidate={(count) => {
              setPopover(null);
              setForm((current) => (current === null ? current : withEndCount(current, count)));
            }}
            cancelAccessibilityLabel={tReminder.cancel}
            validateAccessibilityLabel={tReminder.validate}
          />
        }
        testID="planning-end-count-popover"
      />
      <PlanningWheelPopover
        anchor={popover?.kind === "REMINDER" ? popover.anchor : null}
        columns={[
          {
            values: REMINDER_HOURS,
            selected: Math.floor((reminder ?? DEFAULT_REMINDER_MINUTES) / 60),
            onChange: (hours) => setReminderParts(hours, (reminder ?? DEFAULT_REMINDER_MINUTES) % 60),
            unit: tReminder.hours,
            accessibilityLabel: tReminder.hours,
            testID: "planning-reminder-hours",
          },
          {
            values: REMINDER_MINUTES_STEP,
            selected: ((reminder ?? DEFAULT_REMINDER_MINUTES) % 60) - (((reminder ?? DEFAULT_REMINDER_MINUTES) % 60) % 5),
            onChange: (minutes) => setReminderParts(Math.floor((reminder ?? DEFAULT_REMINDER_MINUTES) / 60), minutes),
            format: twoDigits,
            unit: tReminder.minutes,
            accessibilityLabel: tReminder.minutes,
            testID: "planning-reminder-minutes",
          },
        ]}
        onDismiss={() => setPopover(null)}
        android={
          <DurationWheelPicker
            totalSeconds={reminder ?? DEFAULT_REMINDER_MINUTES}
            valueGrid={Array.from({ length: REMINDER_MAX_MINUTES / 5 }, (_, index) => (index + 1) * 5)}
            units={TIME_UNITS}
            minutesAccessibilityLabel={tReminder.hours}
            secondsAccessibilityLabel={tReminder.minutes}
            cancelAccessibilityLabel={tReminder.cancel}
            validateAccessibilityLabel={tReminder.validate}
            onCancel={() => setPopover(null)}
            onValidate={(minutes) => {
              setPopover(null);
              update({ reminderMinutes: minutes });
            }}
          />
        }
        testID="planning-reminder-popover"
      />

      {/* Heure (recette du 19/11/2026, k19) : roulette native heures / minutes en popover, sans titre ni bouton. */}
      <PlanningWheelPopover
        anchor={popover?.kind === "TIME" ? popover.anchor : null}
        columns={appUses24HourClock ? [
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
        ] : twelveHourColumns(timeToDuration(form.time), (minutes) => update({ time: durationToTime(minutes) }))}
        onDismiss={() => setPopover(null)}
        android={
          <DurationWheelPicker
            totalSeconds={timeToDuration(form.time)}
            maxTotalSeconds={TIME_MAX_MINUTES}
            units={TIME_UNITS}
            minutesAccessibilityLabel={tReminder.hours}
            secondsAccessibilityLabel={tReminder.minutes}
            cancelAccessibilityLabel={tReminder.cancel}
            validateAccessibilityLabel={tReminder.validate}
            onCancel={() => setPopover(null)}
            onValidate={(minutes) => {
              setPopover(null);
              update({ time: durationToTime(minutes) });
            }}
          />
        }
        testID="planning-time-popover"
      />
      {/* Dates (recette du 19/11/2026, k19) : calendrier natif en popover, sans titre ni bouton ; le jour touché s'applique. */}
      <PlanningPopover
        anchor={popover?.kind === "START" || popover?.kind === "END" ? popover.anchor : null}
        width={DATE_PANEL_WIDTH}
        onDismiss={() => setPopover(null)}
        testID="planning-date-popover"
      >
        {popover?.kind === "START" || popover?.kind === "END" ? (
          <DateCalendar
            value={popover.kind === "START" ? form.startDate : form.endDate}
            minimum={
              popover.kind === "START" ? (boundWindow === null ? todayLocal() : windowStartMinimum(boundWindow, todayLocal())) : form.startDate
            }
            {...(boundWindow !== null ? { maximum: boundWindow.end } : {})}
            onChange={(value) => {
              if (popover.kind === "START") changeStartDate(value);
              else setForm((current) => (current === null ? current : withEndDate(current, value)));
            }}
          />
        ) : null}
      </PlanningPopover>
      <View pointerEvents="none" style={[styles.noticeAnchor, { bottom: insets.bottom + spacing[16] }]}>
        <TransientNotification message={notice} onDismiss={() => setNotice(null)} durationMs={RENAMED_NOTICE_MS} testID="planning-renamed-notice" />
      </View>
    </ScreenShell>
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
  readonly onChangeSessions: () => void;
  /** Réordonnancement des lignes (séances) du tableau. */
  readonly onMove: (from: number, to: number) => void;
  /** Une ligne est portée : le formulaire fige son défilement. */
  readonly onDraggingChange: (dragging: boolean) => void;
}) {
  const columns = Array.from({ length: CYCLE_MAX }, (_, index) => index);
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
          const active = column < grid.cycle;
          const muted = focused && column !== focusColumn;
          return (
            <Pressable
              key={column}
              disabled={focused}
              onPress={() => onCycle(column + 1)}
              accessibilityRole="button"
              accessibilityLabel={fillTemplate(t.columnAccessibility, { n: String(column + 1) })}
              accessibilityState={{ selected: column + 1 === grid.cycle }}
              hitSlop={4}
              style={styles.gridColumn}
              testID={`planning-column-${column + 1}`}
            >
              <Text style={[styles.columnLabel, active && !muted ? null : styles.columnInactive]} testID={muted ? `planning-column-${column + 1}-muted` : undefined}>
                {fillTemplate(t.column, { n: String(column + 1) })}
              </Text>
            </Pressable>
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
            {reorderable ? (
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={fillTemplate(t.reorderHandle, { name })}
                accessibilityActions={[
                  ...(row > 0 ? [{ name: "moveUp", label: t.moveUp }] : []),
                  ...(row < names.length - 1 ? [{ name: "moveDown", label: t.moveDown }] : []),
                ]}
                onAccessibilityAction={(event) => {
                  if (event.nativeEvent.actionName === "moveUp") onMove(row, row - 1);
                  if (event.nativeEvent.actionName === "moveDown") onMove(row, row + 1);
                }}
                hitSlop={8}
                style={styles.rowHandle}
                testID={`planning-row-${row}-handle`}
              >
                <View style={styles.rowHandleDots}>
                  <DragHandleDots />
                </View>
              </View>
            ) : null}
            <View style={styles.gridNames}>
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
  contextBand: { paddingHorizontal: layout.screenGutter, gap: spacing[8] },
  name: { ...type.screenTitle, color: colors.textPrimary, padding: 0 },
  nameError: { ...type.supporting, color: colors.danger },
  // D-521 : synthèse en 14 px.
  synthesis: { ...type.body, color: colors.textSecondary },
  scroll: { flex: 1 },
  // D-521 : marges d'écran 16, cartes espacées de 12.
  scrollContent: { paddingHorizontal: layout.screenGutter, paddingBottom: spacing[24], gap: spacing[12] },
  notice: { ...type.label, color: colors.textSecondary },
  // D-521 : fond et trait de la carte du Profil (`GuidanceSettingsForm`, variante écran), rayon 12, marges 12.
  card: { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.background, borderRadius: 12, padding: spacing[12], gap: spacing[12] },
  line: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing[8] },
  wrapLine: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing[8] },
  // Figma `12650:27854` : libellés 16 regular, valeurs 16 semi-bold.
  label: { ...type.body, fontSize: 16, lineHeight: 20, color: colors.textPrimary },
  pill: { minHeight: 32, paddingHorizontal: spacing[8], borderRadius: 8, backgroundColor: colors.border, justifyContent: "center" },
  pillText: { ...type.segmentedLabel, color: colors.primary },
  untilWord: { paddingHorizontal: spacing[8] },
  repetition: { flexDirection: "row", alignItems: "flex-start", gap: spacing[8] },
  repetitionLabel: { paddingTop: 6 },
  repetitionValues: { flex: 1, gap: spacing[12] },
  weekdays: { flexDirection: "row", justifyContent: "space-between" },
  weekday: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
  },
  weekdaySelected: { backgroundColor: colors.selection, borderColor: colors.selection },
  weekdayLabel: { ...type.label, color: colors.textSecondary },
  weekdayLabelSelected: { color: colors.background },
  gridHeader: { flexDirection: "row", alignItems: "center", minHeight: 32 },
  gridNames: { flex: 1, paddingRight: spacing[4] },
  gridColumn: { width: COLUMN_WIDTH, alignItems: "center", justifyContent: "center", minHeight: 32 },
  change: { ...type.listCardTitle, color: colors.primary },
  columnLabel: { ...type.supporting, fontFamily: type.listCardTitle.fontFamily, color: colors.textPrimary },
  columnInactive: { color: colors.textSecondary, opacity: 0.6 },
  gridRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing[4] },
  gridSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.cardsBorder },
  // Poignée de réordonnancement (`icon/poignee`, comme les lignes de la Composition), devant le nom.
  rowHandle: { width: 20, alignItems: "flex-start", justifyContent: "center" },
  // r20-ordre (20/11/2026) : six points de la modale des paramètres d'exécution, même taille et même répartition.
  rowHandleDots: { ...DRAG_HANDLE_SIZE, justifyContent: "space-between", paddingVertical: 2 },
  rowDragging: { zIndex: 1, opacity: 0.9, backgroundColor: colors.background },
  rowName: { ...type.supporting, fontFamily: type.listCardTitle.fontFamily, color: colors.textPrimary },
  rowMention: { ...type.supporting, fontSize: 10, lineHeight: 13, color: colors.textSecondary },
  point: { width: POINT_SIZE, height: POINT_SIZE, borderRadius: POINT_SIZE / 2, borderWidth: 1.5, borderColor: colors.cardsBorder },
  pointPlayed: { backgroundColor: colors.selection, borderColor: colors.selection },
  // Créneaux autres que celui de l'occurrence ouverte : grisés (D-536, point 4). [Opacité : choix technique, sans maquette.]
  pointMuted: { opacity: 0.3 },
  reminderCard: { flexDirection: "row", alignItems: "center" },
  reminderOptions: { flex: 1 },
  reminderOption: { ...type.listCardTitle },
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
