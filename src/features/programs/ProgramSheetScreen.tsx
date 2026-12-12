import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { addDays, formatLocalDate, type LocalDate, type Routine } from "@/domain/planning/Routine";
import {
  draftFromProgram,
  duplicateProgramDraft,
  emptyProgramDraft,
  validateProgramDraft,
  type Program,
  type ProgramDraft,
} from "@/domain/programs/Program";
import { computeProgramCalendar, settingForNewEnd, settingForNewStart, withNewVersion } from "@/domain/programs/programCalendar";
import { initialCalendarSetting, serializeCalendarSetting, type CalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import { JournalRoutineCard } from "@/features/planning/JournalRoutineCard";
import { DateCalendar } from "@/features/planning/PlanningControls";
import { PlanningWheelPopover, type PopoverAnchor } from "@/features/planning/PlanningWheelPopover";
import { CreateMenu } from "@/features/sessions/CreateMenu";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { NumberWheelPicker } from "@/features/sessions/NumberWheelPicker";
import { strings } from "@/shared/i18n";
import { finalActionContentPadding } from "@/shared/ui/finalAction";
import { FloatingCreateButton, type FloatingCreateAnchor } from "@/shared/ui/FloatingCreateButton";
import { FLOATING_BOTTOM_GAP, FLOATING_BUTTON_SIZE } from "@/shared/ui/floatingCreatePosition";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { FixedHeader, ScreenShell } from "@/shared/ui/ScreenShell";
import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { switchNudge } from "@/shared/ui/switchNudge";
import { colors, layout, spacing, switchOffColors, type } from "@/shared/ui/tokens";

import {
  boundedEnd,
  DURATION_MAX,
  DURATION_MIN,
  durationCovering,
  unitLabel,
  type DurationUnit,
  type PeriodDuration,
} from "./programPeriod";
import { OutsidePeriodDialog } from "./OutsidePeriodDialog";
import { ProgramSettingPhrase } from "./ProgramSettingPhrase";
import { CollisionDialog } from "@/features/planning/CollisionDialog";
import type { CollisionView } from "@/features/planning/PlanningService";
import { formatDayMonthYear, routineProgramFrame, routineProgramLine } from "./programPresentation";
import { requestProgramSheet, type AttachedRoutine } from "./programSheetRelay";
import { useProgramService } from "./ProgramServiceContext";
import { PainConsentDialog } from "./PainConsentSheet";
import { FadeText, FadeView } from "@/shared/ui/Fade";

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
const WHEEL_UNITS = [0, 1];
/**
 * Lot 3 (A-E1 : « en création, actif dès qu'il y a un nom ») : période par défaut d'un nouveau programme — à partir d'aujourd'hui,
 * 4 semaines. [Choix fait pendant le développement (C8), à confirmer : CE-PROG-02-C prévoit une période par défaut sans la
 * fixer.]
 */
const DEFAULT_WEEKS = 4;

function creationDraft(today: LocalDate): ProgramDraft {
  return { ...emptyProgramDraft(), startDate: today, endDate: addDays(today, DEFAULT_WEEKS * 7 - 1) };
}

/**
 * Lot 2 (D-635 ; O1, A-E3) : créneaux à venir que la coche retirera. Période raccourcie : « N créneaux seront supprimés » (D-543,
 * O1) ; sinon, créneaux déjà hors période (A-E3) : « Ajuster les dates » / « Annuler ». [D-543 : fin avancée seulement — remplacé.]
 */
type Shortening = { readonly count: number; readonly shortened: boolean };

type Params = { readonly programId?: string; readonly duplicateOf?: string };
type PeriodRow = "START" | "DURATION" | "END";

export function ProgramSheetScreen({ params }: { readonly params: Params }) {
  const router = useRouter();
  const programs = useProgramService();
  const [draft, setDraft] = useState<ProgramDraft | null>(() =>
    params.programId === undefined && params.duplicateOf === undefined ? creationDraft(programs.today()) : null,
  );
  // Programme enregistré (configuration, ou nouveau programme enregistré avant de planifier) ; `null` : création.
  const [stored, setStored] = useState<Program | null>(null);
  // Routines rattachées enregistrées ; retraits et rattachements de la modale, écrits à la coche (p4-croix).
  const [routines, setRoutines] = useState<readonly Routine[]>([]);
  const [attaching, setAttaching] = useState<readonly AttachedRoutine[]>([]);
  const [detaching, setDetaching] = useState<ReadonlySet<string>>(() => new Set());
  // Travail à défaire si la modale est fermée sans la coche : programme enregistré pour planifier, routines planifiées.
  const createdProgramRef = useRef<string | null>(null);
  const createdRoutinesRef = useRef<Set<string>>(new Set());
  const knownRoutinesRef = useRef<ReadonlySet<string> | null>(null);
  const committedRef = useRef(false);
  const programsRef = useRef(programs);
  useEffect(() => {
    programsRef.current = programs;
  }, [programs]);
  useEffect(
    () => () => {
      if (committedRef.current) return;
      const routinesToDelete = [...createdRoutinesRef.current];
      const programToDelete = createdProgramRef.current;
      if (routinesToDelete.length === 0 && programToDelete === null) return;
      programsRef.current.discardModalWork(routinesToDelete, programToDelete).catch((error: unknown) => {
        console.error("Le travail de la modale du programme n'a pas pu être annulé.", error);
      });
    },
    [],
  );
  // Lot 3 (D-673) : carte unique de la période, ouverte depuis la zone de contexte ; ligne dont le calendrier est affiché.
  const [cardOpen, setCardOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<PeriodRow | null>(null);
  const [wheelUnit, setWheelUnit] = useState<DurationUnit>("WEEK");
  const [menuOpen, setMenuOpen] = useState(false);
  /**
   * Lot 3 (D-633, D-670 P1) : réglage temporel en cours (périodes, repos, durée prescrite L). L fixe la fin, calculée par le
   * calendrier du domaine (intégré : début + L − 1 ; inséré : L-ième jour d'entraînement). `null` : pas encore chargé.
   */
  const [setting, setSetting] = useState<CalendarSetting | null>(() =>
    params.programId === undefined && params.duplicateOf === undefined ? initialCalendarSetting(DEFAULT_WEEKS * 7) : null,
  );
  const [storedSetting, setStoredSetting] = useState<CalendarSetting | null>(null);
  const [versions, setVersions] = useState<readonly CalendarVersion[]>([]);
  // A-E1 : une routine planifiée depuis l'écran est une modification (la croix la supprimerait).
  const [plannedHere, setPlannedHere] = useState(false);
  const [floatingAnchor, setFloatingAnchor] = useState<FloatingCreateAnchor | null>(null);
  const actionZone = usePrimaryActionZone();
  const insets = useSafeAreaInsets();
  const [countAnchor, setCountAnchor] = useState<PopoverAnchor | null>(null);
  const [shortening, setShortening] = useState<Shortening | null>(null);
  // Recette du lot 2 (11/12/2026, B24, Hermann : « Il faut un message de confirmation ») : routine dont « Retirer » attend la
  // confirmation. [Glisser puis la coche, sans fenêtre — remplacé.]
  const [detachAsked, setDetachAsked] = useState<{ readonly id: string; readonly name: string } | null>(null);
  // Lot 2b (B09, B12, B15) : collisions créées par l'extension de la période, présentées à la coche.
  const [periodCollisions, setPeriodCollisions] = useState<{ readonly view: CollisionView; readonly adjustment: Shortening } | null>(null);
  const countRef = useRef<View>(null);
  const durationSummaryRef = useRef<View>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [swipeLocked, setSwipeLocked] = useState(false);
  const [consentAsked, setConsentAsked] = useState(false);
  const formRef = useRef<ScrollView>(null);
  // D-565 (recette du 23/11/2026, constat f) : verrou posé tout de suite sur la vue native (comme l'Agenda) ; sinon la liste prenait
  // le geste et l'annulait — la routine revenait à sa position précédente (« rebond »).
  const lockList = useCallback((locked: boolean) => {
    try {
      formRef.current?.setNativeProps({ scrollEnabled: !locked });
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
  // Recette du lot 2 (11/12/2026, l2-allonger) : routines affichées telles que la coche les écrira (bornes liées suivies).
  const [followed, setFollowed] = useState<{ readonly source: readonly Routine[]; readonly key: string; readonly map: ReadonlyMap<string, Routine> } | null>(null);
  const draftStart = draft?.startDate ?? null;
  const draftEnd = draft?.endDate ?? null;
  // D-633 : durée affichée en semaines si elle en est un nombre entier, sinon en jours.
  const duration = draftStart !== null && draftEnd !== null && setting !== null && setting.prescribedDays >= 1 ? durationOfDays(setting.prescribedDays) : DEFAULT_DURATION;
  // Recette du lot 2 (l2-raccourcir) : la question du raccourcissement s'ouvre à la fermeture du calendrier ou de la roue.
  const pickerOpen = countAnchor !== null || (cardOpen && selectedRow !== null);
  useEffect(() => {
    if (stored === null || draftStart === null || draftEnd === null || routines.length === 0) return undefined;
    let cancelled = false;
    const key = `${draftStart}|${draftEnd}`;
    programs.followedRoutines(routines, { start: stored.startDate, end: stored.endDate }, { start: draftStart, end: draftEnd }).then(
      (list) => {
        if (!cancelled) setFollowed({ source: routines, key, map: new Map(list.map((routine) => [routine.id, routine])) });
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [programs, routines, stored, draftStart, draftEnd]);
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

  // Chargement : configuration (programme existant) ou copie (Dupliquer, décision de Hermann du 21/11/2026).
  useEffect(() => {
    let cancelled = false;
    const source = params.programId ?? params.duplicateOf;
    if (source === undefined) return undefined;
    Promise.all([programs.getProgram(source), programs.calendarVersions(source)]).then(
      ([program, loaded]) => {
        if (cancelled) return;
        if (program === null) {
          routerRef.current.back();
          return;
        }
        const last = loaded[loaded.length - 1]?.setting ?? initialCalendarSetting(1);
        if (params.programId !== undefined) {
          setStored(program);
          setDraft(draftFromProgram(program));
          setVersions(loaded);
          setStoredSetting(last);
        } else {
          setDraft(duplicateProgramDraft(program));
        }
        // Copie (« Dupliquer ») : le rythme (périodes, repos, phases) est repris, sans les dates [choix du lot 3, C17].
        setSetting(last);
      },
      () => routerRef.current.back(),
    );
    return () => {
      cancelled = true;
    };
  }, [params.programId, params.duplicateOf, programs]);

  const storedId = stored?.id ?? null;
  const loadRoutines = useCallback(() => {
    if (storedId === null) {
      setRoutines([]);
      return;
    }
    programs.routinesOf(storedId).then(
      (list) => {
        // Retour de « + Planifier une séance » : la routine créée est notée, pour être supprimée si la modale est annulée.
        const known = knownRoutinesRef.current;
        if (known !== null) {
          for (const routine of list) if (!known.has(routine.id)) createdRoutinesRef.current.add(routine.id);
          setPlannedHere(createdRoutinesRef.current.size > 0);
          knownRoutinesRef.current = null;
        }
        setRoutines(list);
      },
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
  // Retour de la planification ou de « Rattacher… » : la liste est relue.
  useFocusEffect(
    useCallback(() => {
      loadRoutines();
      refreshAttaching();
    }, [loadRoutines, refreshAttaching]),
  );

  if (draft === null) return <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>{null}</ScreenShell>;

  const issues = validateProgramDraft(draft);
  // A-E1 : actif dès qu'une modification valide existe ; grisé si le brouillon est invalide ou identique ; en création, dès que
  // le brouillon est valide (période par défaut : un nom suffit).
  const changed =
    params.programId === undefined ||
    stored === null ||
    attaching.length > 0 ||
    detaching.size > 0 ||
    plannedHere ||
    !sameDraft(draft, draftFromProgram(stored)) ||
    (setting !== null && storedSetting !== null && serializeCalendarSetting(setting) !== serializeCalendarSetting(storedSetting));
  const canSave = issues.length === 0 && !saving && changed;
  const update = (patch: Partial<ProgramDraft>) => {
    setHint(false);
    setDraft((current) => (current === null ? current : { ...current, ...patch }));
  };

  /** Enregistre les champs du programme ; rend le programme enregistré, ou `null` en cas d'échec. */
  const persist = async (): Promise<Program | null> => {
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
    const kept = routines.filter((routine) => !detaching.has(routine.id)).map((routine) => routine.id);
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
        adjust: true,
        fingerprint: fingerprintRef.current,
        ...(setting === null ? {} : { setting }),
      })
      .then((result) => {
        if (result.status !== "SAVED") return null;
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
          router.back();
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

  const plan = () =>
    withStoredProgram((program) => {
      knownRoutinesRef.current = new Set(routines.map((routine) => routine.id));
      router.push({ pathname: "/planning", params: { programId: program.id } });
    });
  /**
   * Contre-recette du 23/11/2026 (l, Hermann : « Puisque je peux créer une routine à partir de l'écran du programme, je dois
   * pouvoir la modifier de là aussi : […] appuyer sur la ligne de la routine doit l'ouvrir en modification, en modale ») : même
   * feuille de planification que le Journal (`/planning`, `routineId`). La modification est enregistrée par la planification
   * elle-même, comme depuis le Journal : la croix de la modale du programme ne l'annule pas (seules les routines planifiées
   * depuis la modale sont supprimées, p4-croix).
   */
  const edit = (routineId: string) => {
    setRevealed(null);
    router.push({ pathname: "/planning", params: { routineId } });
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
    if (attaching.some((item) => item.routine.id === routineId)) {
      setAttaching((current) => current.filter((item) => item.routine.id !== routineId));
      return;
    }
    setDetaching((current) => new Set([...current, routineId]));
  };
  const askDetach = (routine: Pick<Routine, "id" | "name">) => {
    setRevealed(null);
    setDetachAsked({ id: routine.id, name: routine.name });
  };
  const preview = followed !== null && followed.source === routines && followed.key === `${draft.startDate}|${draft.endDate}` ? followed.map : null;
  const listed = [
    ...routines.filter((routine) => !detaching.has(routine.id)).map((routine) => preview?.get(routine.id) ?? routine),
    ...attaching.map((item) => item.routine),
  ];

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
  const setPeriod = (start: LocalDate, next: CalendarSetting) => {
    setSetting(next);
    if (next.prescribedDays < 1) {
      update({ startDate: start });
      return;
    }
    update({ startDate: start, endDate: computeProgramCalendar(previewVersions(start, next)).end });
  };
  const changeStart = (value: LocalDate) => {
    if (draft.endDate === null) {
      update({ startDate: value });
      return;
    }
    // D-673 : avec une fin fixe, la fin reste (ramenée au début si elle le précède) et la durée devient la variable.
    const end = draft.endDate < value ? value : draft.endDate;
    setPeriod(value, settingForNewStart(current, value, end, draft.endFixed === true));
  };
  const changeEnd = (value: LocalDate) => {
    if (draft.startDate === null) {
      update({ endDate: value });
      return;
    }
    setPeriod(draft.startDate, settingForNewEnd(current, draft.startDate, value));
  };
  const changeSetting = (next: CalendarSetting) => {
    if (draft.startDate === null || draft.endDate === null) setSetting(next);
    else setPeriod(draft.startDate, next);
  };
  const openWheel = (anchor: RefObject<View | null>) => {
    if (draft.startDate === null) return;
    const unit: DurationUnit = duration.unit === "WEEK" ? "WEEK" : "DAY";
    setWheelUnit(unit);
    anchor.current?.measureInWindow((x, y, width, height) => setCountAnchor({ x, y, width, height }));
  };
  /** Bloc de la zone de contexte : ouvre la carte unique ; Durée ouvre aussitôt sa roue ; Début ou Fin, son calendrier. */
  const toggleCard = (row: PeriodRow) => {
    if (row === "DURATION") {
      setCardOpen(true);
      setSelectedRow(null);
      openWheel(durationSummaryRef);
      return;
    }
    if (cardOpen && row === selectedRow) {
      setCardOpen(false);
      setSelectedRow(null);
      return;
    }
    setCardOpen(true);
    setSelectedRow(row);
  };
  const selectRow = (row: PeriodRow) => {
    if (row === "DURATION") {
      setSelectedRow(null);
      openWheel(countRef);
      return;
    }
    setSelectedRow((current) => (current === row ? null : row));
  };
  const prescribed = draft.startDate !== null && draft.endDate !== null ? Math.max(1, current.prescribedDays) : duration.count;
  const wheelCount = wheelUnit === "WEEK" ? Math.ceil(prescribed / 7) : prescribed;
  const changeWheel = (unit: DurationUnit, count: number) => {
    if (draft.startDate === null) return;
    setPeriod(draft.startDate, { ...current, prescribedDays: count * (unit === "WEEK" ? 7 : 1) });
  };
  // Conséquence en inséré (P1) : jours de repos ajoutés dans la période.
  const insertedRestDays =
    current.rest !== null && current.restMode === "INSERTED" && draft.startDate !== null && current.prescribedDays >= 1
      ? computeProgramCalendar(previewVersions(draft.startDate, current)).days.filter((day) => day.rest).length
      : null;
  // M8 (D-633) : une séance du programme est passée ou commencée. [Approximation : une routine du programme a déjà commencé.]
  const periodModeLocked = listed.some((routine) => routine.startDate <= programs.today());
  // D-673 : avec des repos insérés (qui reportent la fin), la date de fin ne peut pas être fixée.
  const fixedUnavailable = !(draft.endFixed === true) && current.rest !== null && current.restMode === "INSERTED";
  const durationText = draft.startDate === null || draft.endDate === null ? t.chooseDate : `${duration.count} ${unitLabel(duration.unit, duration.count)}`;
  const startText = draft.startDate === null ? t.chooseDate : formatDayMonthYear(draft.startDate);
  const endText = draft.endDate === null ? t.chooseDate : formatDayMonthYear(draft.endDate);
  const endFixed = draft.endFixed === true;

  // Contre-recette du 23/11/2026 (m) : « Créer un programme » (création, copie) ; « Modifier le programme » (programme ouvert
  // depuis le catalogue). Un nouveau programme enregistré pour planifier reste en création.
  const title = params.programId === undefined ? t.titleNew : t.titleEdit;
  // D-634 (C21) : le dernier élément défile au-dessus de « Enregistrer » et du bouton « + » superposés.
  const bottomReserve = actionZone.scrollReserve + FLOATING_BUTTON_SIZE + FLOATING_BOTTOM_GAP + spacing[12];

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
  const row = (key: PeriodRow, label: string, value: string, testID: string, ref?: RefObject<View | null>) => (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={() => selectRow(key)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      accessibilityState={{ selected: selectedRow === key }}
      style={styles.periodRow}
      testID={testID}
    >
      <Text style={styles.periodRowLabel}>{label}</Text>
      <View style={[styles.periodRowValue, selectedRow === key || (key === "DURATION" && countAnchor !== null) ? styles.periodRowValueSelected : null]}>
        <Text style={styles.periodRowValueText}>{value}</Text>
      </View>
    </Pressable>
  );

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
    <ScreenShell backgroundColor={colors.catalogueProgramsBackground}>
      {/* Lot 3 (D-633, CE-PROG-02-C) : plein écran au gabarit de la composition — en-tête fixe (croix, titre), pas de coche. */}
      <FixedHeader title={title} onBack={() => router.back()} backAccessibilityLabel={t.cancel} closeIcon />
      {/* Zone de contexte : nom, puis Début, Durée, Fin (libellé gris, valeur bleue) ; cadenas après une fin fixe (D-673). */}
      <View style={styles.band} testID="program-context">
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
          {summary(t.duration, durationText, "DURATION", "program-duration", undefined, durationSummaryRef)}
          {summary(t.end, endText, "END", "program-end-date", endFixed ? <LockGlyph testID="program-end-fixed-lock" /> : undefined)}
        </View>
      </View>
      <SwipeScrollLockContext.Provider value={lockList}>
        <ScrollView
          ref={formRef}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: bottomReserve }]}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!swipeLocked}
          testID="program-form"
        >
          {cardOpen ? (
            // Carte unique (D-673, PROG 13c) : Début, Pendant, Fin ; calendrier sous la ligne choisie ; « Date de fin fixe » en dernier.
            <FadeView style={styles.card} testID="program-period">
              {row("START", t.start, startText, "program-period-start")}
              <View style={styles.separator} />
              {row("DURATION", tp.during, durationText, "program-period-duration", countRef)}
              <View style={styles.separator} />
              {row("END", t.end, endText, "program-period-end")}
              {selectedRow === "START" || selectedRow === "END" ? (
                <View style={styles.calendar}>
                  <DateCalendar
                    value={(selectedRow === "START" ? draft.startDate : draft.endDate) ?? draft.startDate ?? formatLocalDate(new Date())}
                    {...(selectedRow === "END" && draft.startDate !== null ? { minimum: draft.startDate } : {})}
                    onChange={(value) => (selectedRow === "START" ? changeStart(value) : changeEnd(value))}
                    testID="program-date-panel"
                  />
                </View>
              ) : null}
              <View style={styles.separator} />
              <View style={styles.switchRow}>
                <Text style={styles.label}>{t.endFixed}</Text>
                <Switch
                  {...switchOffColors}
                  style={switchNudge}
                  value={endFixed}
                  onValueChange={(value) => update({ endFixed: value })}
                  disabled={fixedUnavailable}
                  accessibilityLabel={t.endFixed}
                  testID="program-end-fixed-switch"
                />
              </View>
              {fixedUnavailable ? (
                <Text style={[styles.notice, styles.cardNotice]} testID="program-end-fixed-reason">
                  {t.endFixedUnavailable}
                </Text>
              ) : null}
            </FadeView>
          ) : null}

          {/* Phrase de réglage (D-633), toujours affichée, avec ou sans phase. */}
          <ProgramSettingPhrase
            setting={current}
            endFixed={draft.endFixed === true}
            periodModeLocked={periodModeLocked}
            insertedRestDays={insertedRestDays}
            onChange={changeSetting}
          />

          {/* Suivi de la douleur (D-551) : ligne pleine largeur avec interrupteur, consentement inchangé. */}
          <View style={[styles.card, styles.switchRow]} testID="program-pain">
            <Text style={styles.label}>{t.painTracking}</Text>
            <Switch
              {...switchOffColors}
              style={switchNudge}
              value={draft.painTracking}
              onValueChange={togglePain}
              accessibilityLabel={t.painTracking}
              testID="program-pain-switch"
            />
          </View>

          {/* Routines du programme (D-544) : lignes du Journal ; toucher : planification ; glisser : « Retirer » (B24). Le plan du
              programme (lot 4) les remplacera par ses barres. */}
          {listed.length === 0 ? (
            <Text style={styles.notice} testID="program-empty-plan">
              {t.emptyPlan}
            </Text>
          ) : (
            <View style={[styles.card, styles.routines]} testID="program-plannings">
              {listed.map((routine) => {
                const frame = routineProgramFrame(routine, draft);
                const line = routineProgramLine(routine, draft);
                return (
                  <SwipeActionsRow
                    key={routine.id}
                    actions={[{ key: "detach", label: t.detach, backgroundColor: colors.movementLevelAction, onPress: () => askDetach(routine) }]}
                    revealed={revealed === routine.id}
                    onReveal={() => setRevealed(routine.id)}
                    onHide={() => setRevealed((current) => (current === routine.id ? null : current))}
                    onPress={() => edit(routine.id)}
                    accessibilityLabel={`${routine.name}, ${line}`}
                    accessibilityHint={t.routineEditAccessibility}
                    extraAccessibilityActions={[{ name: "detach", label: fillTemplate(t.detachAccessibility, { name: routine.name }), onAction: () => askDetach(routine) }]}
                    actionWidth={ROW_ACTION_WIDTH}
                    nativeGesture
                    testID={`program-routine-${routine.id}-swipe`}
                  >
                    <JournalRoutineCard
                      compact
                      date={frame.day}
                      year={frame.year}
                      name={routine.name}
                      parcours={routine.entries.length > 1}
                      detail=""
                      slots={line}
                      planned
                      expanded={false}
                      onOpen={noop}
                      onToggleExpanded={noop}
                      testID={`program-routine-${routine.id}`}
                    />
                  </SwipeActionsRow>
                );
              })}
            </View>
          )}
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
        </ScrollView>
      </SwipeScrollLockContext.Provider>
      {/* « Enregistrer » pleine largeur en bas (D-633) ; activation A-E1. */}
      <PrimaryActionZone onContentHeightChange={actionZone.onContentHeightChange} testID="program-bottom-action">
        <PrimaryActionButton label={t.saveLabel} accessibilityLabel={t.save} onPress={save} disabled={!canSave} testID="program-save" />
      </PrimaryActionZone>
      {/* Bouton flottant « + » : ajouter une phase, ajouter une routine existante, planifier une séance (D-633). */}
      <FloatingCreateButton
        variant="plus"
        accessibilityLabel={strings.shared.floatingCreate.openCreateMenu}
        onPress={() => setMenuOpen(true)}
        bottom={actionZone.scrollReserve - finalActionContentPadding(Platform.OS, insets.bottom).top + FLOATING_BOTTOM_GAP}
        hidden={menuOpen}
        onAnchorChange={setFloatingAnchor}
        testID="program-floating-create"
      />
      {menuOpen ? (
        <CreateMenu
          anchor={floatingAnchor}
          options={[
            { key: "phase", label: t.addPhase, icon: "circuit", testID: "program-add-phase" },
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
      {/* Durée : roue native à deux colonnes, nombre et unité (jours | semaines) — D-633 ; `@expo/ui`, comme « pendant N » de la
          planification (REWORK06 : primitive native). */}
      <PlanningWheelPopover
        anchor={countAnchor}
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
            selected: wheelUnit === "WEEK" ? 1 : 0,
            format: (value) => unitLabel(value === 1 ? "WEEK" : "DAY", wheelCount),
            onChange: (value) => {
              const unit: DurationUnit = value === 1 ? "WEEK" : "DAY";
              setWheelUnit(unit);
              if (draft.startDate !== null && draft.endDate !== null) changeWheel(unit, durationCovering(draft.startDate, boundedEnd(draft.startDate, draft.endDate), unit).count);
            },
            accessibilityLabel: fillTemplate(tp.unitAccessibility, { value: unitLabel(wheelUnit, wheelCount) }),
            testID: "program-period-unit-wheel",
          },
        ]}
        onDismiss={() => setCountAnchor(null)}
        android={
          <NumberWheelPicker
            value={wheelCount}
            accessibilityLabel={fillTemplate(tp.countAccessibility, { value: String(wheelCount) })}
            onCancel={() => setCountAnchor(null)}
            onValidate={(count) => {
              setCountAnchor(null);
              changeWheel(wheelUnit, Math.max(DURATION_MIN, Math.min(DURATION_MAX, count)));
            }}
            cancelAccessibilityLabel={tp.shortenedCancel}
            validateAccessibilityLabel={tp.validate}
          />
        }
        testID="program-period-count-popover"
      />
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
      <PainConsentDialog visible={consentAsked} onCancel={() => answerConsent(false)} onAllow={() => answerConsent(true)} />
    </ScreenShell>
    </GestureHandlerRootView>
  );
}

function noop() {}

/** Cadenas de la fin fixe (D-673, PROG 13c) : anse et corps bleus, 10 × 12, à droite de la date de fin. */
function LockGlyph({ testID }: { readonly testID: string }) {
  return (
    <View style={styles.lock} accessibilityLabel={t.endFixed} testID={testID}>
      <View style={styles.lockShackle} />
      <View style={styles.lockBody} />
    </View>
  );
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
    (a.endFixed ?? false) === (b.endFixed ?? false)
  );
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
  // Figma PROG 13c : zone de contexte #EFE8FF, nom Inter Semi Bold 20, blocs Début / Durée / Fin (libellé 12 gris, valeur 15 bleue).
  band: {
    backgroundColor: colors.catalogueProgramsContext,
    paddingHorizontal: layout.screenGutter,
    paddingTop: spacing[8],
    paddingBottom: spacing[12],
    gap: spacing[8],
  },
  name: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 20, color: colors.textPrimary, padding: 0 },
  summary: { flexDirection: "row", gap: spacing[12] },
  summaryBlock: { flex: 1, minHeight: 40, justifyContent: "center", gap: 2 },
  summaryLabel: { ...type.supporting, color: colors.textSecondary },
  summaryValueLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  summaryValue: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary, flexShrink: 1 },
  lock: { width: 10, height: 12, alignItems: "center" },
  lockShackle: { width: 7, height: 6, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.primary, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  lockBody: { width: 10, height: 6, borderRadius: 1.5, backgroundColor: colors.primary },
  scroll: { flex: 1 },
  // Contenu à 24 pt des bords (CE-PROG-02-C), cartes séparées de 12.
  content: { paddingHorizontal: layout.screenGutter, paddingTop: spacing[12], gap: spacing[12] },
  card: { backgroundColor: colors.background, borderRadius: 12, overflow: "hidden" },
  periodRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16] },
  periodRowLabel: { ...type.body, fontSize: 15, color: colors.textPrimary },
  periodRowValue: { paddingHorizontal: spacing[8], paddingVertical: 4, borderRadius: 8 },
  periodRowValueSelected: { backgroundColor: colors.contextBand },
  periodRowValueText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.primary },
  calendar: { alignItems: "center", paddingVertical: spacing[8] },
  switchRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing[16], gap: spacing[8] },
  label: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: colors.textPrimary },
  // D-544 : routines à 8 du haut de la carte, 8 entre elles.
  routines: { paddingVertical: spacing[8], gap: spacing[8] },
  separator: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing[12] },
  notice: { ...type.supporting, color: colors.textSecondary },
  error: { ...type.supporting, color: colors.danger },
  cardNotice: { paddingHorizontal: spacing[16], paddingBottom: spacing[8] },
});
