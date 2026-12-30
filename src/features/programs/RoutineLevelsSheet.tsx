import { Button as SwiftUIButton, Host, Image as SwiftUIImage, Menu, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { accessibilityLabel as swiftUIAccessibilityLabel, contentShape as swiftUIContentShape, frame as swiftUIFrame, shapes as swiftUIShapes } from "@expo/ui/swift-ui/modifiers";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActionSheetIOS, Alert, Animated, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import Reanimated, { Easing, SlideInRight, SlideOutLeft, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EligibleParameter } from "@/domain/planning/levelApplication";
import {
  effectivePlanning,
  formatCompactRepetition,
  formatCompactWeekdays,
  referencePlanning,
  repetitionTrend,
  weekdaysTrend,
  type PlanningTrend,
  type PlanningValues,
} from "@/domain/planning/levelPlanning";
import { DAY_MULTIPLIER_MAX, DAY_MULTIPLIER_MIN, WEEK_MULTIPLIER_MAX, WEEK_MULTIPLIER_MIN, type LocalDate } from "@/domain/planning/Routine";
import { formatWeekdaysPhrase } from "@/features/planning/planningSummary";
import { WeekdayPills } from "@/features/planning/WeekdayPills";
import type { PlanningTracked, TrackedParameter } from "@/domain/planning/RoutineLevelRepository";
import { cycleGroups, LevelMatrixError, opensCycle, rankInCycle, type LevelNature, type RoutineLevel } from "@/domain/planning/routineLevels";
import { MediaPreview, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { CIRCUIT_HIDE_DURATION_MS, CIRCUIT_REVEAL_BEZIER, CIRCUIT_REVEAL_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { EditableCell, EditableFieldScope, fieldSequence } from "@/features/activities/EditableField";
import { PlanningWheelPopover, type PopoverAnchor, type WheelColumn } from "@/features/planning/PlanningWheelPopover";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { catalogueColors } from "@/shared/ui/catalogueContext";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { SheetGradient } from "@/shared/ui/SheetGradient";
import { estimatedSheetHeight, NativeSheetTop, SHEET_ACTIONS_TOP_INSET } from "@/shared/ui/SheetFixedTop";
import { FadeText, FadeView } from "@/shared/ui/Fade";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";
import { PrimaryActionButton, PrimaryActionZone, usePrimaryActionZone } from "@/shared/ui/PrimaryActionZone";
import { colors, spacing } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

import {
  addLevel,
  addSchemaLevel,
  startCycleSchema,
  CYCLE_SCHEMA_NATURES,
  cycleSchemaNature,
  deleteLevel,
  deleteSchemaLevel,
  draftOf,
  findEligible,
  matrixInput,
  referenceValues,
  setLevelPlanning,
  setPlanningTracked,
  setLevelValue,
  setLevelPhase,
  setNature,
  setPassValue,
  missingLevelPhase,
  withStartedLevelPhases,
  withoutVanishedPhases,
  setTracked,
  trackedKey,
  type LevelMatrixDraft,
  type TrackedChoice,
} from "./levelMatrixDraft";
import {
  formatLevelValue,
  formatPassValue,
  isMatrixParameter,
  levelTrend,
  editText,
  canAddLevelAfter,
  levelPhaseChoices,
  levelPhasePosition,
  levelOutOfPhases,
  natureChoices,
  parameterLabel,
  parameterName,
  parseEditText,
  parsePassText,
  passEditText,
  passRowLabel,
  unreachedMessage,
  passUnitOf,
  storedValue,
  valueEntryMode,
} from "./levelMatrixPresentation";
import { programDraftStructure, routineLevelsDraft, setPendingRoutineLevels, type RoutineLevelsDraft } from "./programSheetRelay";
import type { RoutineLevelEditor, RoutineLevelService } from "./RoutineLevelService";

/**
 * Paliers d'une routine — matrice (lot 5, étape 5C ; CE-PROG-04 ; Figma PROG 14 `13973:25338`) et paramètres suivis (PROG 14b
 * `13993:25406`) ; plan détaillé § 4. Feuille native (✕ / titre / coche), zone de contexte du catalogue des programmes.
 * - « Passer au palier suivant » : règle de passage (feuille d'actions native) ; transition de phase si le programme a des phases.
 * - Matrice : libellés fixes à gauche, colonnes qui défilent horizontalement (au-delà de 4 paliers) ; référence en lecture seule,
 *   palier actif sur fond lavande « actif », paliers passés grisés et en lecture seule ; ▲ ▼ ou « modifié », sans couleur.
 * - Toucher une valeur ouvre la roue native (REWORK06) ; toucher l'en-tête d'un palier : insérer après, supprimer (sauf actif et passés).
 * - « + Palier » (en-tête de la colonne des libellés) ajoute un palier en fin ; « + Ajouter un paramètre » (dernière ligne du
 *   tableau) ouvre « Paramètres suivis » (recette du 27/12/2026). [« + Paramètre » dans l'en-tête, « + Ajouter un palier » sous le
 *   tableau — remplacé.]
 * - Ligne des titres de colonnes (et bande des cycles) collante pendant le défilement vertical (recette du 27/12/2026).
 * Rien n'est écrit avant la coche (`saveMatrix`, point d'écriture : consolidation, nature datée du jour, premier palier).
 * [Section « Planification » de la maquette (répétition, grille) : lot 6 — absente.]
 */
const t = strings.programs.levels;
/**
 * Recette du 14/12/2026 (Hermann) : référence et paliers alignés à droite quel que soit leur nombre ; « 3 paliers + la
 * référence présentés simultanément au maximum, au delà le tableau déroule » (colonnes élargies en conséquence) ;
 * référence en gris et figée pendant le défilement ; lignes des exercices sur toute la largeur, non bornées par les
 * colonnes ; ligne « Passer au palier suivant » juste au-dessus de la ligne « Passage après ».
 * Recette du 14/12/2026, suite (Hermann) : « Passer au palier suivant » à la taille des autres textes ; « Marquer une séparation avec le
 * tableau, deux cadres distincts » ; « Remonter le cadre du tableau » (tableau en haut, cadre du passage dessous) ; « Sortir "Actif" de
 * la cellule » (au-dessus du tableau) ; « + Paramètre », intitulés des paliers et noms des mouvements plus grands. Le cadre du passage
 * et la mention « actif » suivent le défilement des paliers (même décalage, fil natif).
 */
const LABEL_WIDTH = 128;
/** Fondu du haut fixe sur le dégradé (`SheetFixedTop`, `GRADIENT_TOP_FADE`) : l'en-tête collant commence sous sa part opaque. */
const STICKY_FADE = spacing[12];
const VISIBLE_LEVELS = 3;
const MIN_COLUMN_WIDTH = 46;
/** Largeur d'une colonne de palier : la référence et trois paliers se partagent la largeur à droite des libellés. */
function levelColumnWidth(matrixWidth: number): number {
  return matrixWidth === 0 ? 60 : Math.max(MIN_COLUMN_WIDTH, Math.floor((matrixWidth - LABEL_WIDTH) / (VISIBLE_LEVELS + 1)));
}
const REF_BACKGROUND = "#EEF0F4";
const ROW_HEIGHT = 34;
const GROUP_HEIGHT = 42;
const HEADER_HEIGHT = 32;
/** D-719 : ligne « Cycle » au-dessus des en-têtes de paliers (Figma PROG 14c, bande des cycles, 24 px). */
const CYCLE_BAND_HEIGHT = 24;
/** D-719 : largeur sous laquelle « Cycle N » devient « CN » (« quand la place manque »). */
const CYCLE_LABEL_MIN_WIDTH = 56;
const PASS_HEIGHT = 44;
/** Recette du 27/12/2026 : dernière ligne du tableau « + Ajouter un paramètre » (hauteur de l'ancien bouton « + Ajouter un palier »). */
const ADD_ROW_HEIGHT = PASS_HEIGHT;
/** D-713 : ligne des pastilles des jours, juste sous la ligne Jours (recette du 21/12/2026). [Sous le tableau — remplacé.] */
const DAYS_ROW_HEIGHT = 48;
const DAYS_EASING = Easing.bezier(...CIRCUIT_REVEAL_BEZIER);
const ACTIVE_BACKGROUND = "#EAEAFF";
const HEADER_BAND = "#F5F7FA";
const RULE = "#E3E6EE";
const MUTED = "#9499A8";
const SECONDARY = "#595E66";
const PHOTO = "#EEF0F6";

type ParameterRow = { readonly kind: "PARAMETER"; readonly key: string; readonly parameter: TrackedParameter; readonly eligible: EligibleParameter | undefined };
type MatrixRow =
  | { readonly kind: "GROUP"; readonly key: string; readonly name: string; readonly photo: EligibleParameter["photo"]; readonly elementKind: EligibleParameter["elementKind"] | null }
  | ParameterRow;

/** Recette du 21/12/2026 (point 3) : un circuit ou un cycle n'a pas de photo — ni gabarit, ni vide devant son nom. */
const hasPhoto = (elementKind: EligibleParameter["elementKind"] | null | undefined) => elementKind !== "CIRCUIT" && elementKind !== "CYCLE";

/** Photo de l'exercice dans le gabarit (premier média, comme le plan du programme) ; gabarit vide sans média. */
function ElementPhoto({ photo, testID }: { readonly photo: EligibleParameter["photo"]; readonly testID: string }) {
  const resolveUri = useMediaUriResolver();
  const box = { width: 32, height: 32 };
  if (photo == null) return <View style={styles.photo} testID={`${testID}-empty`} />;
  return (
    <View style={styles.photo}>
      <MediaPreview
        uri={resolveUri(photo.uri)}
        isVideo={photo.isVideo}
        imageStyle={box}
        fallbackStyle={styles.photo}
        crop={{ box, view: photo.view }}
        imageTestID={testID}
        fallbackTestID={`${testID}-fallback`}
      />
    </View>
  );
}

/** Ligne du choix des jours : même mouvement que le tiroir qu'elle remplace (PeriodDrawer : durées et courbe des tiroirs de la composition). */
function DaysMotion({ open, progress }: { readonly open: boolean; readonly progress: SharedValue<number> }) {
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    const duration = reduceMotion ? 0 : open ? CIRCUIT_REVEAL_DURATION_MS : CIRCUIT_HIDE_DURATION_MS;
    progress.set(withTiming(open ? 1 : 0, { duration, easing: DAYS_EASING }));
  }, [open, progress, reduceMotion]);
  return null;
}

function elementName(parameter: Pick<EligibleParameter, "elementKind" | "elementName">): string {
  return parameter.elementName ?? (parameter.elementKind === "CYCLE" ? t.cycle : t.circuit);
}

const choiceOf = (parameter: Pick<TrackedParameter, "sessionId" | "elementId" | "parameterKey">) => trackedKey(parameter as TrackedChoice);

/** Lignes de la matrice : paramètres suivis dans l'ordre des séances et des éléments, groupés par élément. */
export function matrixRows(editor: RoutineLevelEditor, parameters: readonly TrackedParameter[]): MatrixRow[] {
  const order = new Map<string, number>();
  let rank = 0;
  for (const session of editor.sessions) {
    for (const eligible of session.parameters) order.set(trackedKey({ sessionId: session.sessionId, elementId: eligible.elementId, parameterKey: eligible.parameterKey }), (rank += 1));
  }
  const rankOf = (parameter: TrackedParameter) => order.get(choiceOf(parameter)) ?? 1e9 + parameter.position;
  const sorted = [...parameters].sort((a, b) => rankOf(a) - rankOf(b));
  const rows: MatrixRow[] = [];
  let group: string | null = null;
  for (const parameter of sorted) {
    const eligible = findEligible(editor, parameter);
    const groupKey = `${parameter.sessionId}|${parameter.elementId}`;
    if (groupKey !== group) {
      group = groupKey;
      rows.push({ kind: "GROUP", key: groupKey, name: eligible === undefined ? t.none_value : elementName(eligible), photo: eligible?.photo ?? null, elementKind: eligible?.elementKind ?? null });
    }
    rows.push({ kind: "PARAMETER", key: parameter.id, parameter, eligible });
  }
  return rows;
}

/**
 * Valeur de passage en cours de saisie au clavier (Hermann, 14/12/2026 : « Tu peux passer Passage après au clavier aussi »).
 * [Remplace la roue en popover du passage (5C).]
 */
/**
 * Recette du 18/12/2026, constat e : décalage initial du tableau pour que la colonne du palier actif soit visible — aucun palier après
 * lui : dernière colonne affichée ; un palier après lui : avant-dernière ; deux ou plus : première colonne à droite de Réf. Borné à la
 * zone défilante ; sans palier actif : 0.
 */
export function activeLevelOffset(levelIds: readonly string[], activeId: string | null, columnWidth: number, scrollWidth: number, max: number): number {
  const index = activeId === null ? -1 : levelIds.indexOf(activeId);
  if (index < 0) return 0;
  const after = levelIds.length - 1 - index;
  const offset = after >= 2 ? index * columnWidth : (index + 1 + after) * columnWidth - scrollWidth;
  return Math.max(0, Math.min(max, offset));
}

type PassEdit = { readonly levelId: string; readonly unit: "DAY" | "WEEK" | "SESSION"; readonly text: string };

/** D-708 : minimum du déclenchement — 0 pour P1 (dès le début), 1 pour les paliers suivants. */
// D-719 corrigé : premier palier de chaque cycle au minimum 0, comme P1 (D-708).
const passMinimum = (draft: LevelMatrixDraft, levelId: string): number => (draft.levels[0]?.id === levelId || (draft.cycleSchema === true && opensCycle(draft.levels, levelId)) ? 0 : 1);

function applyPassEdit(draft: LevelMatrixDraft, edit: PassEdit): LevelMatrixDraft {
  const parsed = parsePassText(edit.text, edit.unit, passMinimum(draft, edit.levelId));
  return parsed === null ? draft : setPassValue(draft, edit.levelId, parsed.value, parsed.unit);
}

/**
 * Valeur d'un palier en cours de saisie au clavier (Hermann, 14/12/2026 : « Utiliser le clavier plutôt que les modales pour la
 * modification des valeurs de palier »). Appliquée en quittant la cellule (autre cellule, touche hors du clavier, coche) ; une saisie
 * vide ou invalide laisse la valeur inchangée. [Remplace la roue en popover des valeurs (5C) ; la roue reste pour « Passage après ».]
 */
type CellEdit = { readonly key: string; readonly levelId: string; readonly parameterId: string; readonly eligible: EligibleParameter; readonly text: string };

/** D-713 : saisie de la répétition d'un palier — nombre au clavier, unité au bouton de la barre. */
type RepetitionEdit = { readonly levelId: string; readonly unit: "DAY" | "WEEK"; readonly text: string };

/** D-713 : répétition saisie appliquée au palier et aux suivants ; bornée comme la planification (semaines 1 à 12, jours 1 à 31). */
function applyRepetitionEdit(draft: LevelMatrixDraft, edit: RepetitionEdit): LevelMatrixDraft {
  const value = Number.parseInt(edit.text, 10);
  if (!Number.isFinite(value)) return draft;
  const [min, max] = edit.unit === "WEEK" ? [WEEK_MULTIPLIER_MIN, WEEK_MULTIPLIER_MAX] : [DAY_MULTIPLIER_MIN, DAY_MULTIPLIER_MAX];
  return setLevelPlanning(draft, edit.levelId, { repetition: { unit: edit.unit, every: Math.max(min, Math.min(max, value)) } });
}

const tp = strings.programs.levels.planning;
const planningLabels = {
  weeks: (n: number) => fillTemplate(tp.weeksShort, { n: String(n) }),
  days: (n: number) => fillTemplate(tp.daysShort, { n: String(n) }),
};
const weekdayLabels = { all: tp.allDays, count: (n: number) => fillTemplate(tp.daysCount, { n: String(n) }) };

/** « Toutes les N jours / semaines » (libellés de la planification), lu par VoiceOver. */
function repetitionSpoken(planning: PlanningValues): string {
  const s = strings.planning.summary;
  const d = strings.planning.synthesis;
  if (planning.unit === "WEEK") return planning.every === 1 ? s.everyWeek : s.everyWeeks.replace("{count}", String(planning.every));
  const days = planning.every === 1 ? d.everyDay : d.everyDays.replace("{count}", String(planning.every));
  return days.charAt(0).toUpperCase() + days.slice(1);
}

const trendMark = (trend: PlanningTrend) => (trend === "UP" ? " ▲" : trend === "DOWN" ? " ▼" : "");

function applyEdit(draft: LevelMatrixDraft, cell: CellEdit): LevelMatrixDraft {
  const number = parseEditText(cell.eligible, cell.text);
  return number === null ? draft : setLevelValue(draft, cell.levelId, cell.parameterId, storedValue(cell.eligible, number));
}

/**
 * Feuille des paliers prête à afficher à partir des données lues (brouillon de la matrice, paliers en attente de la planification, phases).
 * Partagé par la lecture et par les données déjà lues dans le brouillon du programme (Hermann, 30/12/2026, « Oui accélère »).
 */
function preparedLevels(loaded: RoutineLevelEditor, today: LocalDate, planningDraft: RoutineLevelsDraft | null, consultation: boolean): { readonly editor: RoutineLevelEditor; readonly draft: LevelMatrixDraft } {
  // D-705, Par phase : un palier déjà commencé sans phase enregistrée prend celle où il a commencé ; les paliers à venir restent
  // sans phase (Hermann, 18/12/2026). [Phase attribuée d'office à chaque palier — remplacé.]
  const loadedDraft = draftOf(loaded, today);
  // Constat h : paliers déjà validés et en attente de la coche de la planification. D-716 (Hermann, 26/12/2026) : toute routine
  // ouverte depuis la planification, pas seulement une nouvelle. [Nouvelle routine seulement (`isNew`) — remplacé.]
  const pendingMatrix = planningDraft !== null ? planningDraft.pending : null;
  const draft = withoutVanishedPhases(
    pendingMatrix === null ? loadedDraft : { ...loadedDraft, levels: [...pendingMatrix.levels].sort((a, b) => a.position - b.position), parameters: pendingMatrix.parameters, values: pendingMatrix.values, nature: pendingMatrix.nature, planningTracked: pendingMatrix.planningTracked ?? loadedDraft.planningTracked },
    loaded.phaseIds,
  );
  const activated = (levelId: string) => {
    const index = loaded.levelPhaseIndex.get(levelId);
    return index === undefined ? undefined : loaded.phaseIds[index];
  };
  // D-719 : schéma des cycles — le mode vaut pour les paliers suivants de chaque cycle (séances ou temps passé) ; le premier palier
  // démarre au début de la charge.
  const shown = draft.cycleSchema === true ? { ...draft, nature: cycleSchemaNature(draft.nature) } : draft.nature === "PHASE_TRANSITION" ? withStartedLevelPhases(draft, activated) : draft;
  return { editor: withDraftPhaseNames(loaded), draft: consultation ? { ...shown, pastIds: new Set(shown.levels.map((level) => level.id)) } : shown };
}

/**
 * Hermann, 18/12/2026 (« quand je change le nom d'une phase […] la roulette des paliers n'est pas mise à jour ») : feuille ouverte
 * depuis le programme en cours de modification — noms des phases du brouillon (structure déposée par l'écran du programme, point 101),
 * plus ceux enregistrés. Un nom vidé reprend le nom du programme, comme à la lecture.
 */
function withDraftPhaseNames(editor: RoutineLevelEditor): RoutineLevelEditor {
  const draft = programDraftStructure(editor.programId);
  if (draft === null) return editor;
  const names = new Map(draft.phases.map((phase) => [phase.id, phase.name]));
  return {
    ...editor,
    phaseNames: editor.phaseIds.map((id, index) => {
      if (!names.has(id)) return editor.phaseNames[index] ?? "";
      const name = names.get(id);
      return name === undefined || name.trim() === "" ? (editor.programName ?? "") : name;
    }),
  };
}

type ActionOption = { readonly label: string; readonly destructive?: boolean; readonly onPress: () => void };

/** Feuille d'actions native (iOS) ; alerte native ailleurs. */
function showActions(title: string, options: readonly ActionOption[]) {
  if (Platform.OS === "ios") {
    const labels = [...options.map((option) => option.label), t.cancel];
    const destructive = options.findIndex((option) => option.destructive === true);
    ActionSheetIOS.showActionSheetWithOptions(
      { title, options: labels, cancelButtonIndex: labels.length - 1, ...(destructive >= 0 ? { destructiveButtonIndex: destructive } : {}) },
      (index) => options[index]?.onPress(),
    );
    return;
  }
  Alert.alert(title, undefined, [
    ...options.map((option) => ({ text: option.label, onPress: option.onPress, style: option.destructive === true ? ("destructive" as const) : ("default" as const) })),
    { text: t.cancel, style: "cancel" as const },
  ]);
}

export function RoutineLevelsSheet({
  service,
  routineId,
  today,
  now,
  newId,
  onClose,
  consultation = false,
  create = false,
}: {
  readonly service: RoutineLevelService;
  readonly routineId: string;
  readonly today: LocalDate;
  readonly now: () => string;
  readonly newId: () => string;
  readonly onClose: () => void;
  /**
   * Recette du 26/12/2026, test 756 suite (Hermann : « La ligne « Paliers » reste touchable et ouvre la fenêtre Paliers en consultation
   * seule : valeurs grises, ni « + Paramètre », ni « + Ajouter un palier », ni menu du mode ; pas de coche, la croix ferme ») : routine
   * terminée — tous les paliers lus comme passés (grisés, non modifiables).
   */
  readonly consultation?: boolean;
  /**
   * D-727 (Hermann, 29/12/2026 ; Figma PROG 14d) : création des paliers depuis « Ajouter des paliers » de la carte de la routine — la
   * fenêtre s'ouvre sur « Choisir les paramètres » ; « Valider » remplace son contenu par la matrice des paliers, par glissement dans la
   * même fenêtre, sans la fermer ; la croix abandonne la création.
   */
  readonly create?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const palette = catalogueColors("programs");
  const reduceMotion = useReduceMotion();
  // Hermann, 30/12/2026 : dégradé de l'en-tête collant posé d'emblée (hauteur attendue, corrigée par la mesure). [0 jusqu'à la mesure — remplacé.]
  const { height: windowHeight } = useWindowDimensions();
  const [sheetHeight, setSheetHeight] = useState(() => estimatedSheetHeight(windowHeight));
  // Constats g et h (18/12/2026) : routine réglée dans la planification ouverte (même non validée) ; nouvelle routine : paliers en attente.
  const [planningDraft] = useState(() => routineLevelsDraft(routineId));
  // Hermann, 30/12/2026 (« Oui accélère ») : ouverte depuis la modale du programme, données déjà lues dans le brouillon affiché — feuille
  // complète dès le premier rendu (règle « Affichage en un temps », 4), sans rejouer le brouillon. [Brouillon rejoué à l'ouverture — remplacé.]
  const [preloaded] = useState(() => {
    const known = planningDraft === null ? undefined : programDraftStructure(planningDraft.routine.programId)?.levelEditor?.(routineId);
    return known == null ? null : preparedLevels(known, today, planningDraft, consultation);
  });
  const [editor, setEditor] = useState<RoutineLevelEditor | null>(preloaded?.editor ?? null);
  const [draft, setDraft] = useState<LevelMatrixDraft | null>(preloaded?.draft ?? null);
  const [page, setPage] = useState<"MATRIX" | "TRACKED" | "CHOOSE">(create && !consultation ? "CHOOSE" : "MATRIX");
  // D-727 : matrice arrivée de « Choisir les paramètres » — elle entre par glissement (la page des paramètres sort à gauche).
  const [fromChoose, setFromChoose] = useState(false);
  const [saving, setSaving] = useState(false);
  const [passEdit, setPassEdit] = useState<PassEdit | null>(null);
  const [cellEdit, setCellEdit] = useState<CellEdit | null>(null);
  // D-713 : répétition en saisie ; case Jours encadrée (pastilles sous le tableau).
  const [repetitionEdit, setRepetitionEdit] = useState<RepetitionEdit | null>(null);
  const [daysLevelId, setDaysLevelId] = useState<string | null>(null);
  // Recette du 18/12/2026, constat b (« Précédent » et « Suivant » ferment le clavier) : champ quitté par Précédent / Suivant, gardé
  // monté jusqu'à ce que le suivant ait pris le focus ; le retirer avant ferme le clavier. Démonté à sa perte de focus.
  // Constat b : entrées natives des champs montés (en saisie ou préparés), pour Précédent / Suivant.
  const fieldInputs = useRef(new Map<string, TextInput>());
  /** Taille de la puce « Paliers déclenchés » : zone touchable du menu natif posé par-dessus. */
  const [chipSize, setChipSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  /*
   * Hermann, 16/12/2026 : « je dois pouvoir choisir jours ou semaine, c'est la modale avec le chiffre puis l'unité. C'était comme cela
   * avant » — durée de passage : roue nombre puis unité, rétablie telle qu'avant le 14/12 (5C). Le nombre de séances reste au clavier
   * (14/12/2026). [Clavier avec suffixe « 10 j » (14/12), puis option « En jours » de la barre (16/12) — retirés.]
   */
  // D-705, Par phase : même roulette, une colonne des phases qui restent à partir de la phase de départ du palier (`phaseStart`).
  const [passWheel, setPassWheel] = useState<{ readonly anchor: PopoverAnchor; readonly level: RoutineLevel; readonly value: number; readonly unit: "DAY" | "WEEK" | "PHASE"; readonly phaseStart?: number } | null>(null);
  const passCells = useRef(new Map<string, View | null>());
  const [matrixWidth, setMatrixWidth] = useState(0);
  const [scrollX] = useState(() => new Animated.Value(0));
  const followX = useMemo(() => Animated.multiply(scrollX, -1), [scrollX]);
  /*
   * Recette du 15/12/2026 (Hermann : « Les colonnes du tableau des critères de palier ne sont plus synchronisées avec les paliers eux
   * mêmes […] nombre, déplacement de colonnes, valeur des critères ») : le décalage suivi hors du pilote natif — la valeur est connue de
   * JS, aucun rendu (palier ajouté, supprimé, valeur saisie) ne remet la bande du passage à zéro pendant que le tableau reste défilé ;
   * décalage ramené dans les bornes quand la largeur des paliers change. [Animated.event avec `useNativeDriver: true` — remplacé.]
   */
  const levelsScroll = useRef<ScrollView>(null);
  // Constat e (18/12/2026) : défilement initial vers le palier actif, une fois.
  const activeRevealed = useRef(false);
  // [Recette du 15/12/2026, constat j : texte sélectionné au focus (`setSelection`) — remplacé le 16/12/2026 par le champ clavier de
  // KODJO (`LevelEntryCell`) : la première frappe remplace la valeur, sans sélection native.]
  const levelsOffset = useRef(0);
  /*
   * Hermann, 19/12/2026 : « je ne voyais pas sur le tableau qu'il y avait une colonne P4… il faut un petit triangle vers la droite, comme
   * dans le tableau des formats » : même triangle que les tableaux des Formats (ForTimeBlocks), à droite des colonnes tant qu'il reste des
   * paliers cachés ; à la dernière colonne, inversé avant la première colonne visible ; apparition et disparition en fondu.
   */
  const [levelsAtEnd, setLevelsAtEnd] = useState(false);
  const levelsSpan = useRef({ content: 0, visible: 0 });
  const updateLevelsEnd = useCallback((x: number) => {
    const { content, visible } = levelsSpan.current;
    const next = content > visible + 1 && x + visible >= content - 1;
    setLevelsAtEnd((current) => (current === next ? current : next));
  }, []);
  const onLevelsScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false }), [scrollX]);
  useEffect(() => {
    const id = scrollX.addListener(({ value }) => {
      levelsOffset.current = value;
      updateLevelsEnd(value);
    });
    return () => scrollX.removeListener(id);
  }, [scrollX, updateLevelsEnd]);
  const levelCount = draft?.levels.length ?? 0;
  useEffect(() => {
    const width = levelColumnWidth(matrixWidth);
    levelsSpan.current = { content: levelCount * width, visible: Math.min(levelCount, VISIBLE_LEVELS) * width };
    updateLevelsEnd(levelsOffset.current);
  }, [levelCount, matrixWidth, updateLevelsEnd]);

  const skipFirstLoad = useRef(preloaded !== null);
  useEffect(() => {
    if (skipFirstLoad.current) {
      skipFirstLoad.current = false;
      return undefined;
    }
    let alive = true;
    // Refonte A (26/12/2026) : ouverte depuis la planification d'une routine du programme ouvert dans sa modale — paliers lus dans le
    // brouillon du programme (tels que « Enregistrer » les écrirait : schéma du cycle, cycles ajoutés), routine telle que la planification
    // la règle. Ailleurs : état enregistré.
    const draftRead = planningDraft === null ? undefined : programDraftStructure(planningDraft.routine.programId)?.read;
    const loading =
      draftRead !== undefined
        ? draftRead((scope) => scope.levelService?.editor(routineId, today, undefined, planningDraft!.routine) ?? Promise.resolve(null)).then((loaded) => loaded ?? null)
        : service.editor(routineId, today, (programId) => programDraftStructure(programId)?.versions ?? null, planningDraft?.routine ?? null);
    void loading.then((loaded) => {
      if (!alive || loaded === null) return;
      const prepared = preparedLevels(loaded, today, planningDraft, consultation);
      setEditor(prepared.editor);
      setDraft(prepared.draft);
    });
    return () => {
      alive = false;
    };
  }, [service, routineId, today, planningDraft, consultation]);

  const references = useMemo(() => (editor === null || draft === null ? new Map<string, unknown>() : referenceValues(editor, draft.parameters)), [editor, draft]);

  const save = useCallback(async () => {
    if (draft === null || saving) return;
    setSaving(true);
    // Saisie en cours : appliquée avant l'enregistrement (la coche peut être touchée clavier ouvert).
    const edited = cellEdit === null ? draft : applyEdit(draft, cellEdit);
    const passed = passEdit === null ? edited : applyPassEdit(edited, passEdit);
    const final = repetitionEdit === null ? passed : applyRepetitionEdit(passed, repetitionEdit);
    setCellEdit(null);
    setPassEdit(null);
    setRepetitionEdit(null);
    setDraft(final);
    try {
      // D-716 (Hermann, 26/12/2026) : « La coche d'une fenêtre imbriquée n'écrit rien : elle valide dans la fenêtre qui l'a ouverte
      // (Paliers → planification de la routine → programme) » — ouverte depuis la planification, paliers gardés et enregistrés par sa
      // coche ; sa croix les abandonne. Ouverte ailleurs (carte de routine) : enregistrés ici, comme avant. [Constat h : routine pas
      // encore créée seulement (`isNew`) ; routine enregistrée : paliers écrits par cette coche — remplacé.]
      if (planningDraft !== null) setPendingRoutineLevels(routineId, matrixInput(final));
      else await service.saveMatrix(routineId, matrixInput(final), now());
      onClose();
    } catch {
      setSaving(false);
      Alert.alert(t.saveFailed);
    }
  }, [draft, cellEdit, passEdit, repetitionEdit, saving, service, routineId, now, onClose, planningDraft]);

  const update = (change: (current: LevelMatrixDraft) => LevelMatrixDraft) => setDraft((current) => (current === null ? current : change(current)));

  // Ligne du choix des jours (recette du 21/12/2026) : avancement partagé par la ligne, les intervalles des colonnes et les lignes suivantes.
  const daysProgress = useSharedValue(0);
  const daysSpacerStyle = useAnimatedStyle(() => ({ height: daysProgress.value * DAYS_ROW_HEIGHT }));
  const daysShiftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: daysProgress.value * DAYS_ROW_HEIGHT }] }));

  // Hermann, 30/12/2026 (vidéo de l'ouverture des Paliers : « Quelle est cette animation ? il faut nettoyer et optimiser l'affichage du
  // tableau des paliers lorsqu'on ouvre la fenêtre de la modale ») : pendant la lecture, le cadre permanent de la feuille (fond, en-tête
  // fixe) est déjà en place, sans indicateur ; le tableau s'y pose en une fois (règle « Affichage en un temps », 5). Même arbre que la
  // feuille chargée (`key="matrix"`, `EditableFieldScope`, en-tête) : l'en-tête n'est pas remonté, la croix ne réapparaît pas.
  // [Feuille vide avec indicateur de chargement, puis en-tête et tableau — remplacé.]
  if (editor === null || draft === null) {
    const noop = () => {};
    if (create && !consultation) {
      return (
        <View style={[styles.sheet, { backgroundColor: palette.background }]} testID="routine-levels-loading">
          <NativeSheetTop title={t.chooseTitle} onClose={onClose} closeAccessibilityLabel={t.chooseCancel} topInset={SHEET_ACTIONS_TOP_INSET} headerBackground={palette.background} renderScroll={() => null} />
        </View>
      );
    }
    return (
      <Reanimated.View key="matrix" style={styles.sheet}>
        <EditableFieldScope canPrevious={false} canNext={false} onPrevious={noop} onNext={noop} onClose={noop}>
          <View style={[styles.sheet, { backgroundColor: palette.background }]} onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)} testID="routine-levels-loading">
            <NativeSheetTop
              title={t.title}
              onClose={onClose}
              closeAccessibilityLabel={t.cancel}
              {...(consultation ? {} : { validate: { onPress: noop, enabled: false, accessibilityLabel: t.save } })}
              headerBackground={palette.background}
              topInset={SHEET_ACTIONS_TOP_INSET}
              gradient
              renderScroll={() => null}
            />
          </View>
        </EditableFieldScope>
      </Reanimated.View>
    );
  }

  const confirmTracked = (selection: readonly TrackedChoice[], planning: PlanningTracked) => {
    update((current) => setPlanningTracked(setTracked(current, selection, { newId, today, reference: (choice) => findEligible(editor, choice)?.reference }), planning));
    if (!planning.weekdays) setDaysLevelId(null);
    setPage("MATRIX");
  };

  if (page === "TRACKED") {
    return <TrackedParametersPage editor={editor} draft={draft} onCancel={() => setPage("MATRIX")} onConfirm={confirmTracked} />;
  }

  if (page === "CHOOSE") {
    return (
      <Reanimated.View key="choose" style={styles.sheet} exiting={reduceMotion ? undefined : SlideOutLeft.duration(MOTION_MOVE_MS)}>
        <TrackedParametersPage
          editor={editor}
          draft={draft}
          choose
          onCancel={onClose}
          onConfirm={(selection, planning) => {
            setFromChoose(true);
            confirmTracked(selection, planning);
          }}
        />
      </Reanimated.View>
    );
  }

  // D-719 : schéma des cycles — paliers renumérotés dans chaque cycle.
  const schema = draft.cycleSchema === true;
  // D-719 (26/12/2026) : programme en cycles — charges de la routine, pour le schéma créé par le premier palier ajouté.
  const cycleLoads = editor.deloadMode === undefined ? [] : editor.routinePhases.map((index) => editor.phaseIds[index]).filter((id): id is string => id !== undefined);
  const rankOf = (level: RoutineLevel) => (schema ? (rankInCycle(draft.levels, level.id) ?? level.position) : level.position);
  const opening = (level: RoutineLevel) => schema && opensCycle(draft.levels, level.id);
  // D-719 corrigé : premier palier d'un cycle sans valeur enregistrée — 0 (début de la charge).
  const withPass = (level: RoutineLevel): RoutineLevel => (opening(level) && level.passValue === null ? { ...level, passValue: 0 } : level);
  const cycles = schema ? cycleGroups(draft.levels) : [];
  const bandHeight = schema ? CYCLE_BAND_HEIGHT : 0;
  // Recette du 27/12/2026 (Hermann : « Retirer la zone de contexte, le nom de la routine et le texte de synthèse ») : plus de phrase
  // de synthèse. [`levelsSubtitle` (programme · palier actif depuis le …) sous le nom de la routine — remplacé.]
  const rows = matrixRows(editor, draft.parameters);
  const columns: readonly (RoutineLevel | "REF")[] = ["REF", ...draft.levels];
  // D-705, Par phase : phases de chaque palier ; `null` : palier non atteint (colonne grisée).
  // D-705, Par phase (point « Mode Par phase ») : phases de la routine (identifiants), phase de chaque palier ; « Non atteint » :
  // palier sans phase dans la routine. [Durée du palier en phases (`levelPhaseSpans`) — remplacé.]
  const byPhase = draft.nature === "PHASE_TRANSITION" && !schema;
  // Hermann, 19/12/2026 (autres constats, a) : au moins un palier et aucun paramètre suivi — coche grisée, phrase grise sous le tableau ;
  // sans palier, l'enregistrement reste possible.
  // Hermann, 21/12/2026 (point 4) : un paramètre de Planification suivi compte comme les autres.
  const tracked = draft.planningTracked;
  const planningShown = tracked.repetition || tracked.weekdays;
  const noTrackedParameter = draft.levels.length > 0 && draft.parameters.length === 0 && !planningShown;
  // D-709 : tous les paliers déjà commencés (aucun à venir) — choix du mode grisé.
  const noUpcoming = draft.levels.length > 0 && draft.levels.every((level) => draft.pastIds.has(level.id) || level.id === draft.activeId);
  const routinePhaseIds = editor.routinePhases.map((index) => editor.phaseIds[index]!).filter((id) => id !== undefined);
  const phaseNameOf = (position: number) => editor.phaseNames[editor.routinePhases[position] ?? -1] ?? t.none_value;
  const unreached = byPhase ? unreachedMessage(draft.levels, routinePhaseIds) : null;
  const canAdd = !byPhase || canAddLevelAfter(draft.levels, null, routinePhaseIds);
  const columnWidth = levelColumnWidth(matrixWidth);
  const scrollWidth = Math.min(draft.levels.length, VISIBLE_LEVELS) * columnWidth;
  const levelsHidden = draft.levels.length > VISIBLE_LEVELS;
  // Lignes des exercices, pleine largeur, posées par-dessus les colonnes.
  const rowTops: number[] = [];
  // D-713 : section « Planification » (titre, Répétition, Jours) avant les éléments de la séance. Hermann, 21/12/2026 (point 4) :
  // affichée seulement si un paramètre de Planification est suivi, avec ses seules lignes suivies. [Toujours affichée — remplacé.]
  const planningRowCount = planningShown ? 1 + (tracked.repetition ? 1 : 0) + (tracked.weekdays ? 1 : 0) : 0;
  // Recette du 27/12/2026 : bande des cycles et titres des colonnes sortis du corps du tableau (en-tête collant) ; positions comptées
  // depuis le haut du corps. [Depuis le haut du tableau, bande et titres compris — remplacé.]
  let rowTop = planningRowCount * ROW_HEIGHT;
  for (const row of rows) {
    rowTops.push(rowTop);
    rowTop += row.kind === "GROUP" ? GROUP_HEIGHT : ROW_HEIGHT;
  }

  /*
   * Hermann, 16/12/2026 : « Pas de bouton Annuler, cliquer en dehors annule l'action » ; menu déroulant natif accepté (« j'ai déjà
   * répondu oui »). iOS : `Menu` SwiftUI sous la puce, comme `CircuitNatureMenu` (coche sur le choix actuel). Ailleurs : feuille
   * d'actions. [Feuille « Paliers déclenchés » avec ✕ (`LevelTriggerSheet`, constat d du 15/12) — retirée.]
   */
  const activatedPhase = (levelId: string) => {
    const index = editor.levelPhaseIndex.get(levelId);
    return index === undefined ? undefined : editor.phaseIds[index];
  };
  const choose = (nature: LevelNature) =>
    update((current) => (nature === "PHASE_TRANSITION" ? withStartedLevelPhases(setNature(current, nature), activatedPhase) : setNature(current, nature)));
  // D-719 : schéma des cycles — séances ou temps passé pour les paliers suivants de chaque cycle.
  const choices = schema ? CYCLE_SCHEMA_NATURES : natureChoices(editor.hasPhases);
  const chooseNature = () =>
    showActions(
      t.passNext,
      choices.map((nature: LevelNature) => ({ label: t.natureChoices[nature], onPress: () => choose(nature) })),
    );

  const levelActions = (level: RoutineLevel) => {
    // Par phase : insertion seulement s'il reste une phase après ce palier ; le palier inséré n'a pas de phase (Hermann, 18/12/2026).
    // D-719 : schéma des cycles — insertion et suppression au même rang dans chaque cycle.
    const options: ActionOption[] =
      byPhase && !canAddLevelAfter(draft.levels, level.id, routinePhaseIds)
        ? []
        : [{ label: t.insertAfter, onPress: () => update((current) => (schema ? addSchemaLevel(current, newId, level.id) : addLevel(current, newId(), level.id, references, null))) }];
    if (!draft.protectedIds.has(level.id)) {
      options.push({
        label: t.removeLevel,
        destructive: true,
        onPress: () =>
          update((current) => {
            try {
              return schema ? deleteSchemaLevel(current, level.id) : deleteLevel(current, level.id);
            } catch (error) {
              if (error instanceof LevelMatrixError) return current;
              throw error;
            }
          }),
      });
    }
    if (options.length === 0) return;
    showActions(fillTemplate(t.levelActions, { rank: String(rankOf(level)) }), options);
  };


  /*
   * D-713 (Hermann, 21/12/2026 ; Figma PROG 14) : section « Planification » en tête du tableau — Répétition et Jours de chaque palier.
   * Réf. = planification de la routine ; palier sans valeur propre = Réf. ; palier passé figé et grisé (D-709) ; flèches comme les
   * valeurs [interprétation, À CLARIFIER : période plus courte ou plus de jours = ▲].
   */
  const planningReference = editor.planningReference;
  const planningOf = (column: RoutineLevel | "REF"): PlanningValues | null =>
    column === "REF" ? referencePlanning(planningReference) : effectivePlanning(column, planningReference, editor.planningFallback);

  const repetitionCell = (column: RoutineLevel | "REF", index: number, valueStyle: object) => {
    const isRef = column === "REF";
    const planning = planningOf(column);
    const past = !isRef && draft.pastIds.has(column.id);
    const text = planning === null ? t.none_value : formatCompactRepetition(planning, planningLabels);
    const trend = isRef ? null : repetitionTrend(planningOf(columns[index - 1]!), planning);
    const cellTestID = `levels-repetition-${isRef ? "ref" : column.position}`;
    const spoken = planning === null ? `${tp.repetition}, ${t.none_value}` : `${tp.repetition}, ${repetitionSpoken(planning)}`;
    const shown = (
      <Text style={[styles.value, valueStyle]} numberOfLines={1}>
        {text}
        {trend !== null ? <Text style={styles.trend}>{trendMark(trend)}</Text> : null}
      </Text>
    );
    if (isRef || past || planning === null) {
      return (
        <View key="repetition" style={styles.valueCell} accessible accessibilityLabel={spoken} accessibilityState={{ disabled: true }} testID={cellTestID}>
          {shown}
        </View>
      );
    }
    // Champ KODJO toujours monté, comme les valeurs (Précédent / Suivant sans refermer le clavier).
    const key = `repetition|${column.id}`;
    const editing = repetitionEdit?.levelId === column.id ? repetitionEdit : null;
    const standby = editing === null;
    return (
      <View key="repetition" style={styles.valueCell} testID={editing !== null ? cellTestID : undefined}>
        <Pressable
          style={[styles.standbyDisplay, { opacity: standby ? 1 : 0 }]}
          pointerEvents={standby ? "auto" : "none"}
          onPress={() => openField(key)}
          accessibilityRole="button"
          accessibilityLabel={spoken}
          testID={standby ? cellTestID : undefined}
        >
          {shown}
        </Pressable>
        <View collapsable={false} style={[styles.fieldOverflow, { opacity: standby ? 0 : 1 }]} pointerEvents={standby ? "none" : "auto"}>
          <EditableCell
            mode="cellInteger"
            displayValue={text}
            editText={editing !== null ? editing.text : String(planning.every)}
            onChangeText={(value) => setRepetitionEdit((current) => (current?.levelId === column.id ? { ...current, text: value } : current))}
            onDone={() => commitRepetitionEdit(column.id)}
            accessibilityLabel={spoken}
            autoFocus={editing !== null}
            inputRef={(node) => {
              if (node === null) fieldInputs.current.delete(key);
              else fieldInputs.current.set(key, node);
            }}
            testID={`levels-repetition-input-${column.position}`}
          />
        </View>
      </View>
    );
  };

  const daysCell = (column: RoutineLevel | "REF", index: number, valueStyle: object) => {
    const isRef = column === "REF";
    const planning = planningOf(column);
    const past = !isRef && draft.pastIds.has(column.id);
    // D-713 : « Répétition en jours : la ligne Jours suit la même dépendance que dans la planification de la routine » — « — ».
    const weekly = planning !== null && planning.unit === "WEEK";
    const editable = !isRef && !past && weekly;
    const text = planning === null || !weekly ? t.none_value : formatCompactWeekdays(planning.weekdays, columnWidth - 12, weekdayLabels);
    const trend = isRef ? null : weekdaysTrend(planningOf(columns[index - 1]!), planning);
    const selected = !isRef && daysLevelId === column.id;
    return (
      <Pressable
        key="days"
        style={styles.valueCell}
        disabled={!editable}
        onPress={() => (isRef ? undefined : openDays(column))}
        accessibilityRole={editable ? "button" : undefined}
        accessibilityState={{ selected, disabled: !editable }}
        accessibilityLabel={`${tp.weekdays}, ${weekly ? formatWeekdaysPhrase(planning.weekdays) : t.none_value}`}
        testID={`levels-days-${isRef ? "ref" : column.position}`}
      >
        <View style={styles.daysValue}>
          {/* Case encadrée en fondu (règle des transitions). */}
          {selected ? <FadeView style={styles.daysFrame} pointerEvents="none" testID={`levels-days-frame-${isRef ? "ref" : column.position}`} /> : null}
          <Text style={[styles.value, valueStyle]} numberOfLines={1}>
            {text}
            {trend !== null ? <Text style={styles.trend}>{trendMark(trend)}</Text> : null}
          </Text>
        </View>
      </Pressable>
    );
  };

  const cellValue = (row: ParameterRow, column: RoutineLevel | "REF") =>
    column === "REF" ? references.get(row.parameter.id) : draft.values.get(column.id)?.get(row.parameter.id);

  const matrixColumn = (column: RoutineLevel | "REF", index: number) => {
    const isRef = column === "REF";
    const active = !isRef && column.id === draft.activeId;
    const past = !isRef && draft.pastIds.has(column.id);
    const notReached = !isRef && byPhase && levelOutOfPhases(draft.levels, column, routinePhaseIds);
    const valueStyle = isRef ? styles.valueReference : past || notReached ? styles.valuePast : styles.valueEditable;
    return (
      <View key={isRef ? "ref" : column.id} style={[{ width: columnWidth }, isRef ? styles.columnReference : null, active ? styles.columnActive : null]} testID={isRef ? "levels-column-ref" : `levels-column-${column.position}`}>
        {/* Recette du 27/12/2026 : titre de la colonne dans l'en-tête collant (`columnTitle`). [Titre en tête de chaque colonne — remplacé.] */}
        {/* D-713 : section « Planification » — titre, Répétition, Jours (lignes suivies seulement, point 4). */}
        {planningShown ? <View style={[styles.planningSpacer, isRef ? styles.planningSpacerPlain : null]} testID={isRef ? "levels-planning-spacer-ref" : undefined} /> : null}
        {tracked.repetition ? repetitionCell(column, index, valueStyle) : null}
        {tracked.weekdays ? daysCell(column, index, valueStyle) : null}
        {tracked.weekdays ? <Reanimated.View style={daysSpacerStyle} /> : null}
        {rows.map((row) => {
          if (row.kind === "GROUP") return <View key={row.key} style={styles.groupSpacer} />;
          const eligible = row.eligible;
          const value = cellValue(row, column);
          const trend = isRef || eligible === undefined ? null : levelTrend(eligible, cellValue(row, columns[index - 1]!), value);
          const editable = !isRef && !past && eligible !== undefined;
          const key = `${row.parameter.id}|${isRef ? "ref" : column.id}`;
          const cellTestID = `levels-cell-${row.parameter.id}-${isRef ? "ref" : column.position}`;
          const editing = cellEdit?.key === key ? cellEdit : null;
          // Constat b (recette du 19/12/2026, vidéo de Hermann : le clavier se referme à chaque « Suivant ») : le champ précédent et le
          // suivant du champ en saisie sont préparés, invisibles, pour recevoir le focus dans le toucher même (comme les tableaux des
          // Formats) ; le champ quitté n'est plus démonté avant que le suivant ait le focus. [Champ monté après le toucher, focus différé — remplacé.]
          // Recette du 19/12/2026 (vidéos de Hermann : clavier refermé puis rouvert à chaque passage ; « On utilise déjà un clavier avec le
          // focus par ligne puis colonne dans les paramètres d'exécution ») : comme les tableaux des Formats, chaque champ modifiable reste
          // monté en permanence, structure identique au repos et en saisie (seules l'opacité et la réception des touchers changent).
          // [Seuls le précédent et le suivant du champ en saisie préparés — remplacé.]
          const standby = editing === null && editable && eligible !== undefined && eligible.parameterKey !== "MOVEMENT";
          if ((editing !== null || standby) && eligible !== undefined && !isRef) {
            return (
              <View key={key} style={styles.valueCell} testID={editing !== null ? cellTestID : undefined}>
                <Pressable
                  style={[styles.standbyDisplay, { opacity: standby ? 1 : 0 }]}
                  pointerEvents={standby ? "auto" : "none"}
                  onPress={() => openField(key)}
                  testID={standby ? cellTestID : undefined}
                >
                  <Text style={[styles.value, valueStyle]} numberOfLines={1}>
                    {formatLevelValue(eligible, value)}
                    {trend === "UP" || trend === "DOWN" ? <Text style={styles.trend}>{trend === "UP" ? " ▲" : " ▼"}</Text> : null}
                  </Text>
                  {trend === "CHANGED" ? <Text style={styles.modified}>{t.modified}</Text> : null}
                </Pressable>
                {/* Traces iPhone du 19/12/2026 (clavier fermé puis rouvert à chaque passage) : enveloppe native stable (jamais aplatie),
                    seule son opacité change — sinon le champ natif est recréé en passant de préparé à en saisie et perd le clavier. */}
                <View collapsable={false} style={[styles.fieldOverflow, { opacity: standby ? 0 : 1 }]} pointerEvents={standby ? "none" : "auto"}>
                  <EditableCell
                    mode={valueEntryMode(eligible)}
                    displayValue={formatLevelValue(eligible, value)}
                    editText={editing !== null ? editing.text : editText(eligible, value ?? references.get(row.parameter.id))}
                    onChangeText={(text) => setCellEdit((current) => (current?.key === key ? { ...current, text } : current))}
                    onDone={() => commitEdit(key)}
                    accessibilityLabel={fillTemplate(t.wheel, { label: parameterLabel(eligible), value: formatLevelValue(eligible, value) })}
                    autoFocus={editing !== null}
                    inputRef={(node) => {
                      if (node === null) fieldInputs.current.delete(key);
                      else fieldInputs.current.set(key, node);
                    }}
                    testID={`levels-input-${row.parameter.id}-${column.position}`}
                  />
                </View>
              </View>
            );
          }
          return (
            <Pressable
              key={key}
              style={styles.valueCell}
              disabled={!editable}
              onPress={() => {
                if (eligible === undefined || isRef) return;
                if (eligible.parameterKey === "MOVEMENT") {
                  // Niveau du mouvement (C46) : un autre niveau de sa famille, par la feuille d'actions native ; reporté à droite.
                  if (cellEdit !== null) commitEdit(cellEdit.key);
                  showActions(
                    t.movementLevelTitle,
                    (eligible.movementLevels ?? []).map((level) => ({
                      label: fillTemplate(t.movementLevelOption, { rank: String(level.rank), name: level.name }),
                      onPress: () => update((current) => setLevelValue(current, column.id, row.parameter.id, level.id)),
                    })),
                  );
                  return;
                }
                openCell(row, column);
              }}
              testID={cellTestID}
            >
              <Text style={[styles.value, valueStyle]} numberOfLines={1}>
                {eligible === undefined ? t.none_value : formatLevelValue(eligible, value)}
                {trend === "UP" || trend === "DOWN" ? <Text style={styles.trend}>{trend === "UP" ? " ▲" : " ▼"}</Text> : null}
              </Text>
              {trend === "CHANGED" ? <Text style={styles.modified}>{t.modified}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    );
  };

  /**
   * Recette du 27/12/2026 (Hermann : « La première ligne avec les titres de colonnes doit toujours être visible pendant le défilement ») :
   * titre d'une colonne (Réf., P1…), dans l'en-tête collant du tableau ; les titres des paliers suivent le défilement horizontal des
   * colonnes (même décalage que le cadre du passage). Toucher le titre d'un palier : insérer après, supprimer (inchangé).
   */
  const columnTitle = (column: RoutineLevel | "REF") => {
    const isRef = column === "REF";
    const active = !isRef && column.id === draft.activeId;
    return (
      <View key={isRef ? "ref" : column.id} style={[{ width: columnWidth }, isRef ? styles.columnReference : null]}>
        <Pressable
          style={[styles.columnHeader, isRef ? styles.columnReference : null]}
          disabled={isRef || consultation}
          onPress={isRef || consultation ? undefined : () => levelActions(column)}
          accessibilityRole={isRef ? undefined : "button"}
          testID={isRef ? "levels-header-ref" : `levels-header-${column.position}`}
        >
          <Text style={[styles.headerText, active ? styles.headerActive : null]}>{isRef ? t.reference : fillTemplate(t.levelColumn, { rank: String(rankOf(column)) })}
            {active ? <Text testID="levels-active-mark">{t.activeMark}</Text> : null}
          </Text>
        </Pressable>
      </View>
    );
  };

  /** D-719 : filet vertical entre deux cycles — dans l'en-tête collant et dans le corps du tableau (recette du 27/12/2026). */
  const cycleRulesOverlay = (part: "head" | "body", bottom = 0) => (
    <View style={[styles.cycleRules, { width: scrollWidth, bottom }]} pointerEvents="none" testID={part === "body" ? "levels-cycle-rules" : "levels-cycle-rules-head"}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: followX }] }]}>
        {cycles.slice(1).map((group) => (
          <View
            key={group[0]!.id}
            style={[styles.cycleRule, { left: draft.levels.findIndex((level) => level.id === group[0]!.id) * columnWidth }]}
            testID={part === "body" ? `levels-cycle-rule-${group[0]!.position}` : `levels-cycle-rule-head-${group[0]!.position}`}
          />
        ))}
      </Animated.View>
    </View>
  );

  /** Ajout d'un palier en fin (« + Palier », recette du 27/12/2026 ; geste de l'ancien « + Ajouter un palier », inchangé). */
  const addLevelAtEnd = () =>
    update((current) =>
      schema
        ? addSchemaLevel(current, newId, null)
        : cycleLoads.length > 0 && current.levels.length === 0
          ? startCycleSchema(current, newId, cycleLoads, references)
          : addLevel(current, newId(), null, references, null),
    );

  /**
   * Cellule « Déclenchement » d'une colonne (cadre du passage, sous le tableau ; D-708, Hermann, 18/12/2026 : chaque palier porte ce
   * qui le déclenche, le dernier compris ; Réf. « — »). Palier passé ou actif : déjà déclenché, non modifiable [interprétation, comme
   * Par phase]. [« Durée du palier », dernier palier « Jusqu’à la fin » non modifiable (D-705) — remplacés.]
   */
  const passColumn = (column: RoutineLevel | "REF") => {
    const isRef = column === "REF";
    const active = !isRef && column.id === draft.activeId;
    const past = !isRef && draft.pastIds.has(column.id);
    // D-709 (Hermann, 18/12/2026) : palier passé ou actif — déclenchement figé, affiché dans le mode qui l'a déclenché, grisé ; le mode
    // choisi ne vaut que pour les paliers à venir. [Tous les paliers affichés dans le mode choisi ; actif en bleu — remplacé.]
    const started = past || active;
    const nature = !isRef && started ? (editor.levelTriggerNature?.get(column.id) ?? draft.nature) : draft.nature;
    const valueStyle = started ? styles.valuePast : styles.valueEditable;
    const passUnit = isRef ? null : passUnitOf(nature, column);
    const passEditable = !isRef && !past && !active && passUnit !== null;
    const testID = `levels-pass-${isRef ? "ref" : column.position}`;
    const frame = [{ width: columnWidth }, isRef ? styles.columnReference : null, active ? styles.columnActive : null];
    // D-719 corrigé (registre ch. 07, Hermann, 26/12/2026) : premier palier de chaque cycle — valeur dans le critère choisi, « 0 séance » ou
    // « 0 semaine » par défaut (début de la charge ; D-708 : P1 au minimum 0), en bleu et modifiable comme les autres paliers.
    // [« Début charge », non modifiable — remplacé.]
    if (nature === "PHASE_TRANSITION" && !schema) {
      // Par phase (D-705, point « Mode Par phase », Hermann, 17/12/2026) : chaque palier, P1 et le dernier compris, porte la phase au
      // début de laquelle il commence, en petit ; toucher la cellule ouvre la roulette des phases après celle du palier précédent
      // [et avant celle du suivant — remplacé le 18/12/2026]. Palier dont la phase n'est plus dans la routine : « Non atteint », grisé. Palier passé ou actif : déjà commencé, non
      // modifiable [interprétation]. [Durée en phases (« Marche → Course »), dernier palier « Jusqu’à la fin » — remplacés.]
      // Hermann, 18/12/2026 : palier sans phase : « — », à choisir ; roulette jusqu'à la dernière phase de la routine.
      const position = isRef ? null : levelPhasePosition(column, routinePhaseIds);
      const unreachedColumn = !isRef && levelOutOfPhases(draft.levels, column, routinePhaseIds);
      const choices = isRef ? [] : levelPhaseChoices(draft.levels, column.id, routinePhaseIds);
      const phaseEditable = !isRef && !past && !active && !unreachedColumn && choices.length > 0;
      const text = isRef || (position === null && !unreachedColumn) ? t.none_value : position === null ? t.durationUnreached : phaseNameOf(position);
      return (
        <View key={isRef ? "ref" : column.id} style={frame}>
          <Pressable
            ref={(view) => {
              if (!isRef) passCells.current.set(column.id, view);
            }}
            style={styles.passCell}
            disabled={!phaseEditable}
            onPress={() => {
              const value = position !== null && choices.includes(position) ? position : choices[0];
              if (isRef || value === undefined) return;
              if (cellEdit !== null) commitEdit(cellEdit.key);
              passCells.current.get(column.id)?.measureInWindow((x, y, width, height) => setPassWheel({ anchor: { x, y, width, height }, level: column, value, unit: "PHASE" }));
            }}
            testID={testID}
          >
            <Text style={[styles.phaseName, started || unreachedColumn ? styles.valuePast : null]} numberOfLines={2}>
              {text}
            </Text>
          </Pressable>
        </View>
      );
    }
    // Hermann, 19/12/2026 : « Mets 3 séances sur deux lignes, le chiffre sur la première » ; « Semaines en entiers, jours aussi, les
    // deux sur deux lignes ». [« 3 séances » sur une ligne ; jours et semaines sur une ligne — remplacés.]
    const passText = (stored: RoutineLevel) => {
      const level = withPass(stored);
      const text = formatPassValue(nature, level);
      return passUnitOf(nature, level) !== null && level.passValue !== null ? text.replace(" ", "\n") : text;
    };
    const passKey = isRef ? null : `pass|${column.id}`;
    const passEditing = isRef ? null : passEdit?.levelId === column.id ? passEdit : null;
    // Constat b : champ du déclenchement préparé, invisible, quand il précède ou suit le champ en saisie.
    const passStandby = !isRef && passEditing === null && passEditable && passUnit === "SESSION" && passKey !== null;
    if (!isRef && passKey !== null && (passEditing !== null || passStandby)) {
      return (
        <View key={column.id} style={frame}>
          <View style={styles.passCell} testID={passEditing !== null ? testID : undefined}>
            <Pressable
              style={[styles.standbyDisplay, { opacity: passStandby ? 1 : 0 }]}
              pointerEvents={passStandby ? "auto" : "none"}
              onPress={() => openField(passKey)}
              testID={passStandby ? testID : undefined}
            >
              <Text style={[styles.value, valueStyle]} numberOfLines={2}>
                {passText(column)}
              </Text>
            </Pressable>
            <View collapsable={false} style={[styles.fieldOverflow, { opacity: passStandby ? 0 : 1 }]} pointerEvents={passStandby ? "none" : "auto"}>
              <EditableCell
                mode="cellInteger"
                displayValue={formatPassValue(draft.nature, withPass(column))}
                editText={passEditing !== null ? passEditing.text : passEditText(withPass(column))}
                onChangeText={(text) => setPassEdit((current) => (current?.levelId === column.id ? { ...current, text } : current))}
                onDone={() => commitPassEdit(column.id)}
                accessibilityLabel={passRowLabel()}
                autoFocus={passEditing !== null}
                inputRef={(node) => {
                  if (node === null) fieldInputs.current.delete(passKey);
                  else fieldInputs.current.set(passKey, node);
                }}
                testID={`levels-pass-input-${column.position}`}
              />
            </View>
          </View>
        </View>
      );
    }
    return (
      <View key={isRef ? "ref" : column.id} style={frame}>
        <Pressable
          ref={(view) => {
            if (!isRef) passCells.current.set(column.id, view);
          }}
          style={styles.passCell}
          disabled={!passEditable}
          onPress={() => {
            if (isRef || passUnit === null) return;
            if (passUnit === "SESSION") {
              openPass(column);
              return;
            }
            if (cellEdit !== null) commitEdit(cellEdit.key);
            const value = Math.max(column.passValue ?? 0, passMinimum(draft, column.id));
            passCells.current.get(column.id)?.measureInWindow((x, y, width, height) => setPassWheel({ anchor: { x, y, width, height }, level: column, value, unit: passUnit }));
          }}
          testID={testID}
        >
          {!isRef && nature === "MANUAL" ? (
            // D-708 : « Manuel », non modifiable — en petit sur deux lignes, comme le nom de la phase (présentation de « Jusqu’au passage »).
            <Text style={[styles.phaseName, started ? styles.valuePast : null]} numberOfLines={2}>
              {formatPassValue(nature, column)}
            </Text>
          ) : (
            <Text style={[styles.value, isRef ? styles.valuePast : valueStyle]} numberOfLines={2}>
              {isRef ? t.none_value : passText(column)}
            </Text>
          )}
        </Pressable>
      </View>
    );
  };

  /** Bande alignée sur les paliers et décalée avec leur défilement (mention « actif », cellules du passage). */
  const followLevels = (render: (level: RoutineLevel) => React.ReactNode, testID: string) => (
    <View style={{ width: scrollWidth, overflow: "hidden" }} testID={testID}>
      <Animated.View style={[styles.columns, { transform: [{ translateX: followX }] }]}>{draft.levels.map(render)}</Animated.View>
    </View>
  );

  /** Fin de la saisie d'une valeur de passage : appliquée, clavier refermé. */
  const commitPassEdit = (levelId: string) => {
    setPassEdit((current) => {
      if (current === null || current.levelId !== levelId) return current;
      update((base) => applyPassEdit(base, current));
      return null;
    });
  };

  /** Fin de la saisie d'une cellule : valeur appliquée (et reportée sur les paliers suivants), clavier refermé. */
  const commitEdit = (key: string) => {
    setCellEdit((current) => {
      if (current === null || current.key !== key) return current;
      update((base) => applyEdit(base, current));
      return null;
    });
  };

  /** D-713 : fin de la saisie de la répétition : appliquée (palier et suivants), clavier refermé. */
  const commitRepetitionEdit = (levelId: string) => {
    setRepetitionEdit((current) => {
      if (current === null || current.levelId !== levelId) return current;
      update((base) => applyRepetitionEdit(base, current));
      return null;
    });
  };

  /** D-713 : saisie en cours (valeur, passage, répétition) appliquée avant d'en ouvrir une autre. */
  const commitOpenEdits = () => {
    if (cellEdit !== null) commitEdit(cellEdit.key);
    if (passEdit !== null) commitPassEdit(passEdit.levelId);
    if (repetitionEdit !== null) commitRepetitionEdit(repetitionEdit.levelId);
  };

  /** D-713 : ouvre la saisie de la répétition d'un palier (clavier numérique, unité au bouton de la barre). */
  const openRepetition = (level: RoutineLevel) => {
    const planning = planningOf(level);
    if (planning === null) return;
    if (cellEdit !== null) commitEdit(cellEdit.key);
    if (passEdit !== null) commitPassEdit(passEdit.levelId);
    reveal(level);
    setRepetitionEdit((current) => {
      if (current !== null) update((base) => applyRepetitionEdit(base, current));
      return { levelId: level.id, unit: planning.unit, text: String(planning.every) };
    });
  };

  /** D-713 : case Jours encadrée, pastilles du palier sous le tableau ; une autre case Jours change de palier ; la même la referme. */
  const openDays = (level: RoutineLevel) => {
    commitOpenEdits();
    reveal(level);
    setDaysLevelId((current) => (current === level.id ? null : level.id));
  };

  /** Colonne du palier visible dans la bande défilante (Précédent / Suivant vers une colonne masquée). */
  const reveal = (level: RoutineLevel) => {
    const x = draft.levels.findIndex((item) => item.id === level.id) * columnWidth;
    const offset = levelsOffset.current;
    const target = x < offset ? x : x + columnWidth > offset + scrollWidth ? x + columnWidth - scrollWidth : null;
    if (target !== null) levelsScroll.current?.scrollTo({ x: target, animated: true });
  };

  /** Ouvre la saisie d'une valeur : la saisie en cours (valeur ou passage) est appliquée. */
  const openCell = (row: ParameterRow, level: RoutineLevel) => {
    const eligible = row.eligible;
    if (eligible === undefined) return;
    if (passEdit !== null) commitPassEdit(passEdit.levelId);
    if (repetitionEdit !== null) commitRepetitionEdit(repetitionEdit.levelId);
    reveal(level);
    const key = `${row.parameter.id}|${level.id}`;
    const value = cellValue(row, level);
    setCellEdit((current) => {
      if (current !== null) update((base) => applyEdit(base, current));
      return { key, levelId: level.id, parameterId: row.parameter.id, eligible, text: editText(eligible, value ?? references.get(row.parameter.id)) };
    });
  };

  /** Ouvre la saisie d'une valeur de passage. */
  const openPass = (level: RoutineLevel) => {
    const unit = passUnitOf(draft.nature, level);
    if (unit === null) return;
    if (cellEdit !== null) commitEdit(cellEdit.key);
    if (repetitionEdit !== null) commitRepetitionEdit(repetitionEdit.levelId);
    reveal(level);
    setPassEdit((current) => {
      if (current !== null) update((base) => applyPassEdit(base, current));
      return { levelId: level.id, unit, text: passEditText(withPass(level)) };
    });
  };

  /*
   * Champ éditable standard (recette du 16/12/2026) : Précédent / Suivant dans l'ordre du tableau — chaque ligne de paramètre, paliers
   * modifiables de gauche à droite (niveau du mouvement exclu : feuille d'actions), puis la ligne du passage.
   */
  // Constat b (18/12/2026) : d'une ligne à l'autre dans la colonne d'un palier (ligne du déclenchement en dernier), puis de la dernière
  // ligne d'un palier à la première du suivant. [Ligne par ligne, tous les paliers de chaque paramètre, puis le passage — remplacé.]
  // D-713 : la répétition du palier en tête de sa colonne (section « Planification »).
  type FieldRef = { readonly id: string; readonly row: ParameterRow | null; readonly level: RoutineLevel; readonly repetition?: true };
  const fields: FieldRef[] = [];
  for (const level of draft.levels) {
    if (draft.pastIds.has(level.id)) continue;
    if (planningReference !== null && tracked.repetition) fields.push({ id: `repetition|${level.id}`, row: null, level, repetition: true });
    for (const row of rows) {
      if (row.kind === "GROUP" || row.eligible === undefined || row.eligible.parameterKey === "MOVEMENT") continue;
      fields.push({ id: `${row.parameter.id}|${level.id}`, row, level });
    }
    if (level.id !== draft.activeId && passUnitOf(draft.nature, level) === "SESSION") fields.push({ id: `pass|${level.id}`, row: null, level });
  }
  const activeField = cellEdit?.key ?? (passEdit !== null ? `pass|${passEdit.levelId}` : repetitionEdit !== null ? `repetition|${repetitionEdit.levelId}` : null);
  const neighbours = fieldSequence(
    fields.map((field) => field.id),
    activeField,
  );
  const openField = (id: string | null) => {
    const field = fields.find((item) => item.id === id);
    if (field === undefined) return;
    if (field.repetition === true) openRepetition(field.level);
    else if (field.row === null) openPass(field.level);
    else openCell(field.row, field.level);
    // Constat b : focus donné dans le toucher même au champ préparé (déjà monté) — le clavier reste ouvert.
    fieldInputs.current.get(field.id)?.focus();
  };
  const closeFields = () => {
    commitOpenEdits();
    Keyboard.dismiss();
  };
  // D-713 : bouton d'unité de la barre pendant la saisie de la répétition (liste « jours | semaines »). Recette du 25/12/2026, H
  // (Hermann : « il faut retirer le cadre englobant et le texte distance, conserver les deux options chacune dans un cadre de même largeur
  // mais ajustée au minimum, et centrés horizontalement sur l'écran ») : liste sans cadre (`bare`). [Modèle Distance (cadre « Distance »,
  // libellé, deux unités) — remplacé.]
  const repetitionUnitMenu =
    repetitionEdit === null
      ? null
      : {
          bare: true,
          label: repetitionEdit.unit === "WEEK" ? tp.unitWeeks : tp.unitDays,
          accessibilityLabel: fillTemplate(tp.unitSpoken, { unit: repetitionEdit.unit === "WEEK" ? tp.unitWeeks : tp.unitDays }),
          choices: (["DAY", "WEEK"] as const).map((unit) => ({
            key: unit,
            label: unit === "WEEK" ? tp.unitWeeks : tp.unitDays,
            selected: repetitionEdit.unit === unit,
            enabled: true,
            onPick: () => setRepetitionEdit((current) => (current === null ? current : { ...current, unit })),
          })),
        };
  const daysLevel = draft.levels.find((level) => level.id === daysLevelId);
  const daysPlanning = daysLevel === undefined ? null : planningOf(daysLevel);
  const daysOpen = tracked.weekdays && daysLevel !== undefined && !draft.pastIds.has(daysLevel.id) && daysPlanning !== null && daysPlanning.unit === "WEEK";
  // Recette du 21/12/2026 (Hermann : « Faire apparaître / disparaître la ligne du choix des jours juste au dessous de la ligne Jours ») :
  // la ligne s'ouvre dans le tableau, sous la ligne Jours, et repousse les lignes suivantes ; même mouvement que le tiroir qu'elle
  // remplace (PeriodDrawer : durées et courbe des tiroirs de la composition). [Tiroir sous le tableau — remplacé.]
  const daysTop = planningRowCount * ROW_HEIGHT;
  // Roue de la durée de passage (rétablie) : nombre de 1 à 52, puis « jours | sem. » ; appliquée à la fermeture (D-670). D-708 : de 0
  // à 52 pour P1 (0 : dès le début).
  const passWheelColumns = (): WheelColumn[] =>
    passWheel === null
      ? []
      : passWheel.unit === "PHASE"
        ? [
            {
              // D-705, Par phase : phases de la routine après celle du palier précédent, jusqu'à la dernière (Hermann, 18/12/2026).
              values: levelPhaseChoices(draft.levels, passWheel.level.id, routinePhaseIds),
              selected: passWheel.value,
              format: phaseNameOf,
              onChange: (value) => setPassWheel((current) => (current === null ? current : { ...current, value })),
              width: 240,
              accessibilityLabel: fillTemplate(t.wheel, { label: passRowLabel(), value: phaseNameOf(passWheel.value) }),
              testID: "levels-phase-wheel",
            },
          ]
        : [
          {
            values: Array.from({ length: 53 - passMinimum(draft, passWheel.level.id) }, (_, index) => index + passMinimum(draft, passWheel.level.id)),
            selected: passWheel.value,
            onChange: (value) => setPassWheel((current) => (current === null ? current : { ...current, value })),
            accessibilityLabel: fillTemplate(t.wheel, { label: passRowLabel(), value: String(passWheel.value) }),
            testID: "levels-pass-wheel",
          },
          {
            values: [0, 1],
            selected: passWheel.unit === "DAY" ? 0 : 1,
            format: (value) => (value === 0 ? t.days : t.weeks),
            onChange: (value) => setPassWheel((current) => (current === null ? current : { ...current, unit: value === 0 ? "DAY" : "WEEK" })),
            width: 96,
            accessibilityLabel: passWheel.unit === "DAY" ? t.days : t.weeks,
            testID: "levels-pass-unit-wheel",
          },
        ];
  const closePassWheel = () => {
    const target = passWheel;
    setPassWheel(null);
    if (target === null) return;
    // Par phase : phase de départ choisie. [Nombre de phases (`phaseCountOf`) — remplacé.]
    const unit = target.unit;
    if (unit === "PHASE") {
      const phaseId = routinePhaseIds[target.value];
      if (phaseId !== undefined) update((current) => setLevelPhase(current, target.level.id, phaseId, routinePhaseIds));
      return;
    }
    update((current) => setPassValue(current, target.level.id, target.value, unit));
  };

  return (
    <Reanimated.View key="matrix" style={styles.sheet} entering={fromChoose && !reduceMotion ? SlideInRight.duration(MOTION_MOVE_MS) : undefined}>
    <EditableFieldScope
      canPrevious={neighbours.previous !== null}
      canNext={neighbours.next !== null}
      onPrevious={() => openField(neighbours.previous)}
      onNext={() => openField(neighbours.next)}
      onClose={closeFields}
      unitMenu={repetitionUnitMenu}
    >
    <View style={[styles.sheet, { backgroundColor: palette.background }]} onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)} testID="routine-levels-sheet">
      {/* Recette du 27/12/2026 (Hermann, écran « Paliers ») : « Retirer la zone de contexte, le nom de la routine et le texte de
          synthèse. Remonter le cadre avec le tableau des paramètres et des paliers. Appliquer le même dégradé de couleur que l'écran
          "Planifier un parcours". » (`gradient`, sans `band`) ; « Abaisser les boutons de la croix et de la coche de manière à ce que la
          marge avec le bord en haut soit égale à la marge actuellement avec le bord à gauche (croix) et à droite (coche). Centrer
          verticalement le titre "Paliers" avec les boutons. » (`SHEET_ACTIONS_TOP_INSET`). [Zone de contexte des Programmes
          (`palette.context`) portant le nom de la routine et la synthèse — remplacé.] */}
      <NativeSheetTop
        title={t.title}
        onClose={onClose}
        closeAccessibilityLabel={t.cancel}
        {...(consultation ? {} : { validate: { onPress: () => void save(), enabled: !saving && !noTrackedParameter && !missingLevelPhase(draft, (level) => levelOutOfPhases(draft.levels, level, routinePhaseIds)), accessibilityLabel: t.save } })}
        headerBackground={palette.background}
        topInset={SHEET_ACTIONS_TOP_INSET}
        gradient
        renderScroll={(topHeight) => (
          <ScrollView
            // Recette du 27/12/2026 (Hermann : « La première ligne avec les titres de colonnes doit toujours être visible pendant le
            // défilement ») : en-tête collant natif du `ScrollView` (premier enfant), comme le Plan (PlanScreen) ; la marge haute du
            // contenu passe dans cet en-tête, pour qu'il reste à sa place dès le premier point de défilement. [Marge haute du contenu
            // (`paddingTop`) ; titres en tête de chaque colonne — remplacé.]
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[24] }]}
            stickyHeaderIndices={[0]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            testID="routine-levels-scroll"
          >
            <View style={styles.stickyTop} pointerEvents="box-none" testID="routine-levels-sticky-header">
              {/* Fond de l'en-tête collant : le dégradé de la feuille, peint aux mêmes hauteurs (l'en-tête collé part du haut de la feuille),
                  pour que les lignes ne passent pas au-dessus des titres sans bande visible. [Fond uni de la feuille sous la part fondue de
                  la zone de contexte — remplacé avec la zone (27/12/2026).] */}
              {sheetHeight > 0 ? <SheetGradient sheetHeight={sheetHeight} testID="routine-levels-sticky-gradient" /> : null}
              {/* Sous l'en-tête fixe (posé par-dessus), jusqu'au début de son fondu. */}
              <View style={{ height: Math.max(0, topHeight - STICKY_FADE) }} pointerEvents="none" />
              {/* Fondu de l'en-tête fixe et marge : les lignes ne passent pas au-dessus des titres (comme le Plan). */}
              <View style={styles.stickyZone} pointerEvents="box-none">
                <View style={[styles.card, styles.matrixHead]} testID="routine-levels-matrix-head">
                  {schema ? (
                // D-719 (demande de Hermann du 26/12/2026) : ligne « Cycle » au-dessus des en-têtes — « Cycle 1 », « Cycle 2 »… sur les colonnes
                // de chaque cycle (« C1 », « C2 »… quand la place manque) ; défile avec les paliers.
                <View style={styles.cycleBand} testID="levels-cycle-band">
                  <View style={[styles.labels, styles.cycleBandLabel]}>
                    <Text style={styles.cycleText}>{t.cycleRow}</Text>
                  </View>
                  <View style={{ width: columnWidth }} />
                  <View style={{ width: scrollWidth, overflow: "hidden" }}>
                    <Animated.View style={[styles.columns, { transform: [{ translateX: followX }] }]}>
                      {cycles.map((group) => {
                        const at = group[0]!.startPhaseId == null ? -1 : (editor.cycleLoadIds ?? []).indexOf(group[0]!.startPhaseId);
                        const n = String(at + 1);
                        const width = group.length * columnWidth;
                        return (
                          <View key={group[0]!.id} style={[styles.cycleCell, { width }]} testID={`levels-cycle-${group[0]!.position}`}>
                            <Text style={styles.cycleText} numberOfLines={1}>
                              {at < 0 ? t.none_value : fillTemplate(width >= CYCLE_LABEL_MIN_WIDTH ? t.cycleColumn : t.cycleColumnShort, { n })}
                            </Text>
                          </View>
                        );
                      })}
                    </Animated.View>
                  </View>
                </View>
              ) : null}
                  <View style={styles.matrixColumns}>
                    <View style={styles.labels}>
                      {/* Recette du 27/12/2026 (Hermann : « ajouter un palier à la place de "+ Paramètre" (mettre "+ Palier") ») ; D-705, Par
                          phase : grisé faute de phase. [« + Paramètre » (paramètres suivis) — déplacé en dernière ligne du tableau.] */}
                      {consultation ? (
                        <View style={styles.labelHeader} />
                      ) : (
                        <Pressable
                          style={styles.labelHeader}
                          onPress={addLevelAtEnd}
                          disabled={!canAdd}
                          accessibilityRole="button"
                          accessibilityState={{ disabled: !canAdd }}
                          testID="routine-levels-add-level"
                        >
                          <Text style={[styles.addLevelHeader, canAdd ? null : styles.valuePast]}>{t.addLevel}</Text>
                        </Pressable>
                      )}
                    </View>
                    {columnTitle("REF")}
                    {followLevels((level) => columnTitle(level), "routine-levels-header-follow")}
                  </View>
                  {levelsHidden && !levelsAtEnd ? (
                    <FadeView style={[styles.moreLevels, { top: bandHeight + (HEADER_HEIGHT - 13) / 2 }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no" testID="routine-levels-more" />
                  ) : null}
                  {levelsHidden && levelsAtEnd ? (
                    <FadeView style={[styles.moreLevelsBefore, { left: LABEL_WIDTH + columnWidth + 2, top: bandHeight + (HEADER_HEIGHT - 13) / 2 }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no" testID="routine-levels-more-before" />
                  ) : null}
                  {schema ? cycleRulesOverlay("head") : null}
                </View>
              </View>
            </View>
            {/* Palier actif : astérisque à côté de son titre, expliquée dans la légende (Hermann, 14/12/2026). [Remplace la mention « actif » au-dessus du tableau.] */}
            <View
              style={[styles.card, styles.matrix]}
              onLayout={(event) => setMatrixWidth(event.nativeEvent.layout.width)}
              testID="routine-levels-matrix"
            >
              <View style={styles.matrixColumns}>
                <View style={styles.labels}>
                  {/* D-713 : section « Planification » avant les éléments de la séance. */}
                  {planningShown ? (
                    <View style={styles.planningTitleCell} testID="levels-planning-section">
                      <Text style={styles.planningTitle} numberOfLines={1}>
                        {tp.section}
                      </Text>
                    </View>
                  ) : null}
                  {tracked.repetition ? (
                    <View style={styles.labelCell} testID="levels-planning-repetition-label">
                      <Text style={styles.label} numberOfLines={1}>
                        {tp.repetition}
                      </Text>
                    </View>
                  ) : null}
                  {tracked.weekdays ? (
                    <View style={styles.labelCell} testID="levels-planning-weekdays-label">
                      <Text style={styles.label} numberOfLines={1}>
                        {tp.weekdays}
                      </Text>
                    </View>
                  ) : null}
                  {tracked.weekdays ? <Reanimated.View style={daysSpacerStyle} /> : null}
                  {rows.map((row) =>
                    row.kind === "GROUP" ? (
                      <View key={row.key} style={styles.groupSpacer} />
                    ) : (
                      <View key={row.key} style={styles.labelCell}>
                        <Text style={styles.label} numberOfLines={1}>
                          {row.eligible === undefined ? t.none_value : parameterLabel(row.eligible)}
                        </Text>
                      </View>
                    ),
                  )}
                </View>
                {matrixColumn("REF", 0)}
                <Animated.ScrollView
                  horizontal
                  // Constat b (traces iPhone du 19/12/2026 : « Suivant » ne reçoit jamais le toucher — clavier fermé puis perte du focus) :
                  // sans cette règle, la bande horizontale (keyboardShouldPersistTaps « never » par défaut) capte tout toucher, barre du
                  // clavier comprise, et ferme le clavier. Même règle que le tableau des Formats. [Valeur par défaut — remplacé.]
                  keyboardShouldPersistTaps="handled"
                  style={{ width: scrollWidth, flexGrow: 0 }}
                  showsHorizontalScrollIndicator={false}
                  bounces={draft.levels.length > VISIBLE_LEVELS}
                  onScroll={onLevelsScroll}
                  scrollEventThrottle={16}
                  ref={levelsScroll}
                  onContentSizeChange={(contentWidth: number) => {
                    updateLevelsEnd(levelsOffset.current);
                    // Paliers retirés ou zone élargie : le décalage ne dépasse jamais la fin ; tableau et passage recalés ensemble.
                    const max = Math.max(0, contentWidth - scrollWidth);
                    if (!activeRevealed.current) {
                      activeRevealed.current = true;
                      const target = activeLevelOffset(draft.levels.map((level) => level.id), draft.activeId, columnWidth, scrollWidth, max);
                      if (target > 0) {
                        levelsOffset.current = target;
                        scrollX.setValue(target);
                        levelsScroll.current?.scrollTo({ x: target, animated: false });
                        return;
                      }
                    }
                    if (levelsOffset.current <= max) return;
                    levelsOffset.current = max;
                    scrollX.setValue(max);
                    levelsScroll.current?.scrollTo({ x: max, animated: false });
                  }}
                  testID="routine-levels-columns"
                >
                  <View style={styles.columns}>{draft.levels.map((level, index) => matrixColumn(level, index + 1))}</View>
                </Animated.ScrollView>
              </View>
              {/* D-713 : case Jours touchée — pastilles L M M J V S D du palier (composant de la planification), sous la ligne Jours. */}
              <DaysMotion open={daysOpen} progress={daysProgress} />
              {tracked.weekdays ? (
                <Reanimated.View
                  style={[styles.daysZone, { top: daysTop }, daysSpacerStyle]}
                  pointerEvents={daysOpen ? "auto" : "none"}
                  accessibilityElementsHidden={!daysOpen}
                  importantForAccessibility={daysOpen ? "auto" : "no-hide-descendants"}
                  testID="routine-levels-days-drawer"
                >
                  <View style={styles.daysRow} testID="routine-levels-days-row">
                    <Text style={styles.label} numberOfLines={1}>
                      {tp.weekdays}
                    </Text>
                    <WeekdayPills
                      selected={daysPlanning?.weekdays ?? []}
                      onChange={(weekdays) => {
                        if (daysLevel !== undefined) update((current) => setLevelPlanning(current, daysLevel.id, { weekdays }));
                      }}
                      testID="routine-levels-weekdays"
                      dayTestID={(day) => `routine-levels-weekday-${day}`}
                    />
                  </View>
                </Reanimated.View>
              ) : null}
              {/* Recette du 27/12/2026 (Hermann : « en dernière ligne "+ Ajouter un paramètre" ») : ouvre « Paramètres suivis ». */}
              {consultation ? null : (
                <Pressable style={styles.addParameterRow} onPress={() => setPage("TRACKED")} accessibilityRole="button" testID="routine-levels-add-parameter">
                  <Text style={styles.addParameterRowText}>{t.addParameter}</Text>
                </Pressable>
              )}
              {rows.map((row, index) =>
                row.kind === "GROUP" ? (
                  <Reanimated.View key={`group-${row.key}`} style={[styles.groupRow, { top: rowTops[index] }, tracked.weekdays ? daysShiftStyle : null]} pointerEvents="none" testID={`levels-group-${row.key}`}>
                    {hasPhoto(row.elementKind) ? <ElementPhoto photo={row.photo} testID={`levels-photo-${row.key}`} /> : null}
                    <Text style={styles.groupName} numberOfLines={1}>
                      {row.name}
                    </Text>
                  </Reanimated.View>
                ) : null,
              )}
              {/* D-719 : filet vertical entre deux cycles, sur toute la hauteur du tableau (bande des cycles comprise) ; en-tête collant :
                  sa part de l'en-tête dans celui-ci (recette du 27/12/2026). */}
              {schema ? cycleRulesOverlay("body", consultation ? 0 : ADD_ROW_HEIGHT) : null}
            </View>
            {noTrackedParameter ? (
              <FadeText style={styles.unreached} testID="routine-levels-no-parameter">
                {t.noParameter}
              </FadeText>
            ) : null}
            <View style={styles.card} testID="routine-levels-pass-card">
              <View style={styles.natureRow} testID="routine-levels-nature-row">
                <Text style={styles.natureText}>{t.passNext}</Text>
                {noUpcoming ? (
                  // D-709 : aucun palier à venir — le choix est grisé.
                  <View style={styles.chip} accessible accessibilityRole="button" accessibilityState={{ disabled: true }} accessibilityLabel={`${t.passNext}, ${t.natureChoices[draft.nature]}`} testID="routine-levels-nature-disabled">
                    <Text style={[styles.chipText, styles.chipTextDisabled]}>{t.natureChoices[draft.nature]}</Text>
                    <KodjoIcon name="control-chevron-down" size={12} tintColor={SECONDARY} />
                  </View>
                ) : Platform.OS === "ios" ? (
                  <View
                    collapsable={false}
                    onLayout={(event) => {
                      const { width, height } = event.nativeEvent.layout;
                      setChipSize((current) => (current !== null && current.width === width && current.height === height ? current : { width, height }));
                    }}
                  >
                    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.chip}>
                      <Text style={styles.chipText}>{t.natureChoices[draft.nature]}</Text>
                      <KodjoIcon name="control-chevron-down" size={12} tintColor={colors.primary} />
                    </View>
                    <Host key={draft.nature} style={StyleSheet.absoluteFill} testID="routine-levels-nature">
                      <Menu
                        label={
                          <SwiftUIText modifiers={[...(chipSize === null ? [] : [swiftUIFrame({ width: chipSize.width, height: chipSize.height })]), swiftUIContentShape(swiftUIShapes.rectangle())]}>
                            {" "}
                          </SwiftUIText>
                        }
                        modifiers={[swiftUIAccessibilityLabel(`${t.passNext}, ${t.natureChoices[draft.nature]}`)]}
                      >
                        {choices.map((nature: LevelNature) => (
                          <SwiftUIButton key={nature} onPress={() => choose(nature)} testID={`routine-levels-nature-${nature}`}>
                            {nature === draft.nature
                              ? [<SwiftUIText key="title">{t.natureChoices[nature]}</SwiftUIText>, <SwiftUIImage key="check" systemName="checkmark" />]
                              : [<SwiftUIText key="title">{t.natureChoices[nature]}</SwiftUIText>]}
                          </SwiftUIButton>
                        ))}
                      </Menu>
                    </Host>
                  </View>
                ) : (
                  <Pressable
                    style={styles.chip}
                    onPress={chooseNature}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.passNext}, ${t.natureChoices[draft.nature]}`}
                    testID="routine-levels-nature"
                  >
                    <Text style={styles.chipText}>{t.natureChoices[draft.nature]}</Text>
                    <KodjoIcon name="control-chevron-down" size={12} tintColor={colors.primary} />
                  </Pressable>
                )}
              </View>
              <View style={styles.passRow} testID="routine-levels-pass-row">
                <View style={[styles.labels, styles.passLabelCell]}>
                  <Text style={styles.passLabel}>{passRowLabel()}</Text>
                </View>
                {passColumn("REF")}
                {followLevels((level) => passColumn(level), "routine-levels-pass-follow")}
              </View>
            </View>
            {unreached !== null ? (
              <Text style={styles.unreached} testID="routine-levels-unreached">
                {unreached}
              </Text>
            ) : null}
            {rows.length === 0 ? <Text style={styles.empty}>{t.empty}</Text> : null}
            {/* D-711 : « Sous le tableau, rappel gris en lecture seule : « Semaines allégées : séries −50 % du palier en cours. » (valeur
                choisie) ou « Semaines allégées : en pause. » » (programme en cycles). */}
            {editor.deloadMode !== undefined ? (
              <Text style={styles.legend} testID="routine-levels-deload">
                {editor.deloadMode === "PAUSE" ? t.deloadPause : fillTemplate(t.deloadSeries, { n: String(editor.deloadMode ?? 50) })}
              </Text>
            ) : null}
            <Text style={styles.legend}>{t.legend}</Text>
            {/* D-705, Par phase : nouveau palier sur la première phase après le dernier ; plus de phase : « + Palier » grisé et message.
                [Bouton « + Ajouter un palier » sous le tableau — remplacé le 27/12/2026 par « + Palier » dans l'en-tête du tableau.] */}
            {canAdd ? null : (
              <Text style={styles.unreached} testID="routine-levels-no-phase">
                {t.noPhaseLeft}
              </Text>
            )}
          </ScrollView>
        )}
      />
      <PlanningWheelPopover anchor={passWheel?.anchor ?? null} columns={passWheelColumns()} onDismiss={closePassWheel} android={null} testID="routine-levels-wheel" />
    </View>
    </EditableFieldScope>
    </Reanimated.View>
  );
}

/**
 * « Paramètres suivis » (PROG 14b) : séances, puis éléments repliables ; réglages éligibles dans l'ordre du référentiel ; coche bleue.
 *
 * `choose` — D-727 (Hermann, 29/12/2026 ; Figma PROG 14d), « Choisir les paramètres » (création des paliers) : « Titre « Choisir les
 * paramètres » ; ni nom de routine, ni sous-titre, ni zone de contexte. En-tête : croix à gauche, marge haute égale à la marge gauche ;
 * pas de coche. La croix abandonne la création. Liste entièrement dépliée : ni chevron ni résumé des réglages suivis. Circuits et
 * cycles : une seule ligne « Nombre de tours » (circuit) ou « Nombre de passages » (cycle), non indentée, en tête de la séance. Bouton
 * « Valider » fixe en bas (fondu au-dessus), inactif tant qu'aucun paramètre n'est coché. » La page ouverte par « + Ajouter un
 * paramètre » de la matrice est inchangée.
 * [« Circuits et cycles : une seule ligne … en tête de la séance » — remplacé le 29/12/2026 par une ligne par circuit ou cycle
 * (`chooseItems`).]
 */
/**
 * Hermann, 29/12/2026 (« Choisir les paramètres ») : « une ligne par circuit, sans retrait, placée juste avant les mouvements de ce
 * circuit : « Nombre de tours · <titre du circuit> » (« Circuit 1 », « Circuit 2 »… si le circuit n'a pas de titre). […] Même règle
 * pour les cycles : « Nombre de passages · <titre du cycle> ». » « Ne garder, par circuit, que le réglage qui fait progresser son
 * format, sur cette même ligne unique (même logique que D-720 pour l'allègement) : formats en tours (Tabata, 30/30, HIIT, For time,
 * circuit libre) : « Nombre de tours · <circuit> » ; AMRAP et EMOM : « Durée · <circuit> » (durée totale) ; Death by : aucune ligne.
 * Retirer de cet écran le temps limite du For time et les durées d'intervalle (EMOM, Tabata, 30/30, HIIT). »
 * Choix techniques (paramètres réels de la matrice, sans nouvelle règle de calcul) : AMRAP → durée du bloc (`FORMAT:blockSeconds`) ;
 * EMOM → tours (`ROUNDS`, 1 tour = 1 intervalle, comme D-720 : « EMOM : durée totale = tours »). Les mêmes réglages (temps limite,
 * intervalle, fenêtre) sont retirés des exercices portant un format (même liste `FORMAT:*`).
 */
const CHOOSE_HIDDEN_SETTINGS: ReadonlySet<string> = new Set(["FORMAT:timeCapSeconds", "FORMAT:intervalSeconds", "FORMAT:windowSeconds"]);

type ChooseItem =
  | { readonly kind: "LEVER"; readonly key: string; readonly parameter: EligibleParameter; readonly label: string }
  | { readonly kind: "ELEMENT"; readonly key: string; readonly name: string; readonly parameters: EligibleParameter[] };

/** Levier de progression d'un circuit ou d'un cycle (paramètres de l'élément lui-même) ; `null` : aucune ligne (Death by). */
function progressionLever(parameters: readonly EligibleParameter[]): { readonly parameter: EligibleParameter; readonly template: string } | null {
  const rounds = parameters.find((parameter) => parameter.parameterKey === "ROUNDS");
  if (parameters[0]?.elementKind === "CYCLE") return rounds === undefined ? null : { parameter: rounds, template: t.choosePasses };
  const formatKey = parameters[0]?.formatKey ?? null;
  if (formatKey === "DEATH_BY") return null;
  if (formatKey === "AMRAP") {
    const block = parameters.find((parameter) => parameter.parameterKey === "FORMAT:blockSeconds");
    // Hermann, 29/12/2026 : « AMRAP en plusieurs blocs : […] « Durée par bloc · <circuit> » (« Durée · <circuit> » pour un AMRAP d'un
    // seul bloc) » ; le nombre de blocs n'est pas proposé ici. Blocs : tours de la séance de référence.
    const blocks = block?.circuitRepeatCount ?? (typeof rounds?.reference === "number" ? rounds.reference : 1);
    return block === undefined ? null : { parameter: block, template: blocks > 1 ? t.chooseDurationPerBlock : t.chooseDuration };
  }
  if (rounds === undefined) return null;
  return { parameter: rounds, template: formatKey === "EMOM" ? t.chooseDuration : t.chooseRounds };
}

/** Contenu d'une séance dans « Choisir les paramètres » : ligne du levier de chaque circuit ou cycle, puis ses mouvements. */
export function chooseItems(sessionId: string, parameters: readonly EligibleParameter[]): ChooseItem[] {
  const groups: { key: string; parameters: EligibleParameter[] }[] = [];
  for (const parameter of parameters) {
    const key = `${sessionId}|${parameter.elementId}`;
    const last = groups[groups.length - 1];
    if (last?.key === key) last.parameters.push(parameter);
    else groups.push({ key, parameters: [parameter] });
  }
  const items: ChooseItem[] = [];
  let circuits = 0;
  let cycles = 0;
  for (const group of groups) {
    const first = group.parameters[0]!;
    if (first.elementKind === "EXERCISE") {
      const kept = group.parameters.filter((parameter) => !CHOOSE_HIDDEN_SETTINGS.has(parameter.parameterKey));
      if (kept.length > 0) items.push({ kind: "ELEMENT", key: group.key, name: elementName(first), parameters: kept });
      continue;
    }
    const rank = first.elementKind === "CYCLE" ? (cycles += 1) : (circuits += 1);
    const titled = first.elementName?.trim() ?? "";
    const name = titled !== "" ? titled : fillTemplate(first.elementKind === "CYCLE" ? t.cycleNumbered : t.circuitNumbered, { n: String(rank) });
    const lever = progressionLever(group.parameters);
    if (lever !== null) items.push({ kind: "LEVER", key: group.key, parameter: lever.parameter, label: fillTemplate(lever.template, { name }) });
  }
  return items;
}

function TrackedParametersPage({
  editor,
  draft,
  onCancel,
  onConfirm,
  choose = false,
}: {
  readonly editor: RoutineLevelEditor;
  readonly draft: LevelMatrixDraft;
  readonly onCancel: () => void;
  readonly onConfirm: (selection: readonly TrackedChoice[], planning: PlanningTracked) => void;
  readonly choose?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const palette = catalogueColors("programs");
  const actionZone = usePrimaryActionZone();
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(draft.parameters.map(choiceOf)));
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  // Hermann, 21/12/2026 (point 4 ; PROG 14b) : Répétition et Grille des séances proposées comme les autres paramètres.
  // Recette du 26/12/2026 (r2512-repetition-jours ; Hermann : « Si Répétition est sélectionné, "Grille des séances" est toujours
  // sélectionné. "Grille des séances" ne peut pas être désélectionné si Répétition est sélectionné. "Grille des séances" peut être
  // sélectionné seul, sans Répétition. ») : une Répétition suivie entraîne toujours la Grille des séances, dès l'ouverture.
  const [planning, setPlanning] = useState<PlanningTracked>(() => (draft.planningTracked.repetition ? { ...draft.planningTracked, weekdays: true } : draft.planningTracked));
  const flip = (set: ReadonlySet<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };
  const sessions = editor.sessions.map((session) => {
    // Hermann, 29/12/2026 : en création, une ligne par circuit ou cycle juste avant ses mouvements (`chooseItems`). [D-727 : tours
    // des circuits et passages des cycles en une seule carte en tête de la séance — remplacé.]
    if (choose) return { sessionId: session.sessionId, name: session.name, items: chooseItems(session.sessionId, session.parameters.filter(isMatrixParameter)) };
    const items: ChooseItem[] = [];
    for (const parameter of session.parameters.filter(isMatrixParameter)) {
      const key = `${session.sessionId}|${parameter.elementId}`;
      const last = items[items.length - 1];
      if (last?.kind === "ELEMENT" && last.key === key) last.parameters.push(parameter);
      else items.push({ kind: "ELEMENT", key, name: elementName(parameter), parameters: [parameter] });
    }
    return { sessionId: session.sessionId, name: session.name, items };
  });
  const nothingChecked = selected.size === 0 && !planning.repetition && !planning.weekdays;
  const keyOf = (sessionId: string, parameter: EligibleParameter) => trackedKey({ sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey });
  const confirm = () => {
    const selection: TrackedChoice[] = [];
    for (const session of editor.sessions) {
      for (const parameter of session.parameters) {
        if (selected.has(keyOf(session.sessionId, parameter))) selection.push({ sessionId: session.sessionId, elementId: parameter.elementId, parameterKey: parameter.parameterKey });
      }
    }
    onConfirm(selection, planning);
  };
  return (
    <View style={[styles.sheet, { backgroundColor: palette.background }]} testID={choose ? "routine-levels-choose" : "routine-levels-tracked"}>
      <NativeSheetTop
        title={choose ? t.chooseTitle : t.trackedTitle}
        onClose={onCancel}
        closeAccessibilityLabel={choose ? t.chooseCancel : t.trackedCancel}
        {...(choose
          ? { topInset: SHEET_ACTIONS_TOP_INSET }
          : {
              validate: { onPress: confirm, enabled: true, accessibilityLabel: t.trackedSave },
              bandColor: palette.context,
              band: (
                <View style={styles.band}>
                  <Text style={styles.routineName} numberOfLines={1}>
                    {editor.routineName}
                  </Text>
                  <Text style={styles.subtitle}>{t.trackedSubtitle}</Text>
                </View>
              ),
            })}
        headerBackground={palette.background}
        renderScroll={(topHeight) => (
          <ScrollView
            contentContainerStyle={[styles.content, { paddingTop: topHeight + spacing[8], paddingBottom: choose ? actionZone.scrollReserve + spacing[8] : insets.bottom + spacing[24] }]}
            {...(choose ? { scrollIndicatorInsets: { bottom: actionZone.scrollReserve } } : {})}
          >
            {/* Recette du 27/12/2026 (Hermann : « Les paramètres Répétition et Jours ne doivent pas apparaître dans la liste des paramètres
                disponible si aucun répétition n'a été définie au niveau de la planification ») : section Planification proposée seulement
                avec une répétition (planification ouverte, même non validée, sinon routine enregistrée — `planningReference`). */}
            {editor.planningReference === null ? null : (
            <View style={styles.trackedSection} testID="tracked-planning">
              <Text style={styles.sessionName}>{tp.section}</Text>
              <View style={styles.card}>
                {(["repetition", "weekdays"] as const).map((kind, index) => {
                  const checked = planning[kind];
                  // Recette du 26/12/2026 : Grille des séances verrouillée (cochée) tant que Répétition l'est.
                  const locked = kind === "weekdays" && planning.repetition;
                  return (
                    <Pressable
                      key={kind}
                      style={[styles.planningParameterRow, index > 0 ? styles.parameterRule : null]}
                      // Recette du 25/12/2026, I (Hermann : « sélection du paramètre Répétition : la ligne jour devrait être sélectionnée par
                      // défaut en même temps ») : cocher Répétition coche aussi Grille des séances (ligne « Jours » du tableau) ; chacune
                      // reste décochable seule. [« chacune reste décochable seule » — remplacé le 26/12/2026 : la Grille ne se décoche pas
                      // tant que Répétition est cochée ; décocher Répétition laisse la Grille cochée.]
                      onPress={() =>
                        setPlanning((current) =>
                          kind === "repetition"
                            ? current.repetition
                              ? { ...current, repetition: false }
                              : { ...current, repetition: true, weekdays: true }
                            : current.repetition
                              ? current
                              : { ...current, weekdays: !current.weekdays },
                        )
                      }
                      disabled={locked}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked, disabled: locked }}
                      testID={`tracked-planning-${kind}`}
                    >
                      <Text style={styles.parameterName}>{kind === "repetition" ? tp.repetition : tp.grid}</Text>
                      {checked ? <Text style={styles.check}>✓</Text> : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
            )}
            {sessions.map((session) => (
              <View key={session.sessionId} style={styles.trackedSection}>
                <Text style={styles.sessionName}>{session.name}</Text>
                {session.items.map((element) => {
                  if (element.kind === "LEVER") {
                    // Hermann, 29/12/2026 : ligne du circuit ou du cycle, sans retrait, juste avant ses mouvements.
                    const key = keyOf(session.sessionId, element.parameter);
                    const checked = selected.has(key);
                    return (
                      <View key={element.key} style={[styles.card, styles.elementCard]} testID={`tracked-lever-${element.key}`}>
                        <Pressable
                          style={styles.planningParameterRow}
                          onPress={() => setSelected((current) => flip(current, key))}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked }}
                          testID={`tracked-parameter-${key}`}
                        >
                          <Text style={styles.parameterName}>{element.label}</Text>
                          {checked ? <Text style={styles.check}>✓</Text> : null}
                        </Pressable>
                      </View>
                    );
                  }
                  const expanded = choose || open.has(element.key);
                  const chosen = element.parameters.filter((parameter) => selected.has(keyOf(session.sessionId, parameter)));
                  return (
                    <View key={element.key} style={[styles.card, styles.elementCard]}>
                      <Pressable
                        style={styles.elementRow}
                        onPress={() => setOpen((current) => flip(current, element.key))}
                        disabled={choose}
                        accessibilityRole={choose ? "header" : "button"}
                        accessibilityState={choose ? undefined : { expanded }}
                        testID={`tracked-element-${element.key}`}
                      >
                        {hasPhoto(element.parameters[0]?.elementKind) ? <ElementPhoto photo={element.parameters[0]?.photo ?? null} testID={`tracked-photo-${element.key}`} /> : null}
                        <View style={styles.elementText}>
                          <Text style={styles.elementName} numberOfLines={1}>
                            {element.name}
                          </Text>
                          {choose ? null : (
                            <Text style={styles.elementSummary} numberOfLines={1}>
                              {chosen.length === 0 ? t.trackedNone : chosen.map(parameterName).join(", ")}
                            </Text>
                          )}
                        </View>
                        {choose ? null : <KodjoIcon name={expanded ? "control-chevron-up" : "control-chevron-down"} size={14} tintColor={SECONDARY} />}
                      </Pressable>
                      {expanded
                        ? element.parameters.map((parameter, index) => {
                            const key = keyOf(session.sessionId, parameter);
                            const checked = selected.has(key);
                            return (
                              <Pressable
                                key={key}
                                style={[styles.parameterRow, index > 0 ? styles.parameterRule : null]}
                                onPress={() => setSelected((current) => flip(current, key))}
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked }}
                                testID={`tracked-parameter-${key}`}
                              >
                                <Text style={styles.parameterName}>{parameterName(parameter)}</Text>
                                {checked ? <Text style={styles.check}>✓</Text> : null}
                              </Pressable>
                            );
                          })
                        : null}
                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        )}
      />
      {choose ? (
        <PrimaryActionZone onContentHeightChange={actionZone.onContentHeightChange} background={palette.background} testID="routine-levels-choose-action-zone">
          <PrimaryActionButton
            label={t.chooseValidate}
            disabled={nothingChecked}
            onPress={() => {
              if (!nothingChecked) confirm();
            }}
            testID="routine-levels-choose-validate"
          />
        </PrimaryActionZone>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  band: { paddingHorizontal: spacing[16], gap: spacing[8] },
  routineName: { fontFamily: "Inter", fontWeight: "600", fontSize: 20, color: colors.textPrimary },
  subtitle: { fontFamily: "Inter", fontWeight: "500", fontSize: 14, color: "#666C7E" },
  content: { paddingHorizontal: spacing[16], gap: spacing[12] },
  card: { backgroundColor: "white", borderRadius: 12, overflow: "hidden" },
  cardText: { fontFamily: "Inter", fontSize: 15, color: colors.textPrimary },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: ACTIVE_BACKGROUND, borderRadius: 8, paddingLeft: 10, paddingRight: 8, paddingVertical: 4 },
  chipText: { fontFamily: "Inter", fontWeight: "600", fontSize: 13, color: colors.primary },
  chipTextDisabled: { color: SECONDARY },
  // Recette du 27/12/2026 : en-tête collant (bande des cycles, titres) et corps du tableau, un seul cadre à l'écran — coins arrondis en
  // haut pour l'en-tête, en bas pour le corps ; l'en-tête recouvre l'écart entre les deux.
  matrix: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  matrixHead: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  stickyTop: { marginBottom: -spacing[12], overflow: "hidden" },
  stickyZone: { paddingTop: STICKY_FADE + spacing[8] },
  addParameterRow: { height: ADD_ROW_HEIGHT, justifyContent: "center", paddingLeft: 12, borderTopWidth: 1, borderTopColor: RULE },
  addParameterRowText: { fontFamily: "Inter", fontWeight: "500", fontSize: 15, color: colors.primary },
  matrixColumns: { flexDirection: "row" },
  labels: { flex: 1, minWidth: LABEL_WIDTH },
  groupSpacer: { height: GROUP_HEIGHT },
  // D-713 : section « Planification » (Figma PROG 14).
  planningSpacer: { height: ROW_HEIGHT, borderTopWidth: 1, borderTopColor: RULE },
  /** Recette du 21/12/2026 (point 2) : ligne de titre « Planification » sans le fond de la colonne Réf. */
  planningSpacerPlain: { backgroundColor: "white" },
  planningTitleCell: { height: ROW_HEIGHT, justifyContent: "center", paddingLeft: 12, borderTopWidth: 1, borderTopColor: RULE },
  // Recette du 21/12/2026 (point 1) : même taille, graisse et couleur que le nom d'un élément (groupName). [13 — remplacé.]
  planningTitle: { fontFamily: "Inter", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  daysValue: { paddingHorizontal: 5, paddingVertical: 3, justifyContent: "center" },
  daysFrame: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 6 },
  // Zone de la ligne des jours : couvre toute la largeur du tableau ; contenu calé sur le bas (il sort de sous la ligne Jours).
  daysZone: { position: "absolute", left: 0, right: 0, overflow: "hidden", backgroundColor: "white" },
  daysRow: { position: "absolute", left: 0, right: 0, bottom: 0, height: DAYS_ROW_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: RULE },
  groupRow: { position: "absolute", left: 0, right: 0, height: GROUP_HEIGHT, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, backgroundColor: "white", borderTopWidth: 1, borderTopColor: RULE },
  natureRow: { height: PASS_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 12, paddingRight: 6 },
  natureText: { fontFamily: "Inter", fontSize: 13, color: colors.textPrimary },
  passRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: RULE },
  passLabelCell: { height: PASS_HEIGHT, justifyContent: "center", paddingLeft: 12 },
  labelHeader: { height: HEADER_HEIGHT, backgroundColor: HEADER_BAND, justifyContent: "center", paddingLeft: 12, borderBottomWidth: 1, borderBottomColor: RULE },
  // « + Palier » à la place de « + Paramètre » (27/12/2026), même présentation.
  addLevelHeader: { fontFamily: "Inter", fontWeight: "500", fontSize: 13, color: colors.primary },
  photo: { width: 32, height: 32, borderRadius: 8, overflow: "hidden", backgroundColor: PHOTO },
  groupName: { flex: 1, fontFamily: "Inter", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  labelCell: { height: ROW_HEIGHT, justifyContent: "center", paddingLeft: 12, borderTopWidth: 1, borderTopColor: RULE },
  label: { fontFamily: "Inter", fontSize: 13, color: colors.textPrimary },
  passCell: { height: PASS_HEIGHT, alignItems: "center", justifyContent: "center" },
  passLabel: { fontFamily: "Inter", fontWeight: "600", fontSize: 13, color: colors.textPrimary },
  phaseName: { fontFamily: "Inter", fontSize: 10, color: SECONDARY, textAlign: "center", paddingHorizontal: 2 },
  columns: { flexDirection: "row" },
  columnReference: { backgroundColor: REF_BACKGROUND },
  columnActive: { backgroundColor: ACTIVE_BACKGROUND },
  columnHeader: { height: HEADER_HEIGHT, alignItems: "center", justifyContent: "center", backgroundColor: HEADER_BAND, borderBottomWidth: 1, borderBottomColor: RULE },
  headerText: { fontFamily: "Inter", fontSize: 13, color: "#4A4A52" },
  // Triangle de défilement des paliers : celui des tableaux des Formats (8 × 13, ton #AEB4C6), centré sur l'en-tête des colonnes.
  moreLevels: {
    position: "absolute",
    top: (HEADER_HEIGHT - 13) / 2,
    right: 2,
    width: 0,
    height: 0,
    borderTopWidth: 6.5,
    borderBottomWidth: 6.5,
    borderLeftWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "#AEB4C6",
  },
  moreLevelsBefore: {
    position: "absolute",
    top: (HEADER_HEIGHT - 13) / 2,
    width: 0,
    height: 0,
    borderTopWidth: 6.5,
    borderBottomWidth: 6.5,
    borderRightWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: "#AEB4C6",
  },
  headerActive: { fontWeight: "600", color: colors.primary },
  // D-719 (Figma PROG 14c) : bande des cycles (fond de l'en-tête, filet dessous), texte 11 px #4A4A52, filet vertical entre deux cycles.
  cycleBand: { flexDirection: "row", height: CYCLE_BAND_HEIGHT, backgroundColor: HEADER_BAND, borderBottomWidth: 1, borderBottomColor: RULE },
  cycleBandLabel: { justifyContent: "center", paddingLeft: 12 },
  cycleCell: { height: CYCLE_BAND_HEIGHT - 1, alignItems: "center", justifyContent: "center" },
  cycleText: { fontFamily: "Inter", fontSize: 11, color: "#4A4A52" },
  cycleRules: { position: "absolute", top: 0, bottom: 0, right: 0, overflow: "hidden" },
  cycleRule: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: RULE },
  // Recette du 19/12/2026 (Hermann : « la taille du focus n'est pas conforme ») : le champ en saisie peut déborder de sa colonne
  // (comme la cellule des Formats), sa valeur tient sur une ligne.
  fieldOverflow: { marginHorizontal: -12, alignItems: "center" },
  standbyDisplay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  valueCell: { height: ROW_HEIGHT, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: RULE },
  value: { fontFamily: "Inter", fontSize: 12, textAlign: "center" },
  valueReference: { color: colors.textPrimary },
  valuePast: { fontWeight: "600", color: MUTED },
  valueEditable: { fontWeight: "700", color: colors.primary },
  trend: { fontWeight: "400", fontSize: 9, color: SECONDARY },
  modified: { fontFamily: "Inter", fontSize: 8, color: SECONDARY },
  legend: { fontFamily: "Inter", fontSize: 11, color: SECONDARY },
  unreached: { fontFamily: "Inter", fontSize: 13, color: SECONDARY },
  empty: { fontFamily: "Inter", fontSize: 13, color: SECONDARY },
  trackedSection: { gap: spacing[8] },
  sessionName: { fontFamily: "Inter", fontWeight: "600", fontSize: 17, color: colors.textPrimary },
  elementCard: { paddingHorizontal: 12 },
  elementRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8 },
  elementText: { flex: 1 },
  elementName: { fontFamily: "Inter", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  elementSummary: { fontFamily: "Inter", fontSize: 12, color: SECONDARY },
  parameterRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginLeft: 40 },
  parameterRule: { borderTopWidth: 1, borderTopColor: RULE },
  planningParameterRow: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 12 },
  parameterName: { fontFamily: "Inter", fontSize: 15, color: colors.textPrimary },
  check: { fontSize: 18, color: colors.primary },
});
