import { Button as SwiftUIButton, Host, Image as SwiftUIImage, Menu, Text as SwiftUIText } from "@expo/ui/swift-ui";
import {
  accessibilityLabel as swiftUIAccessibilityLabel,
  accessibilityValue as swiftUIAccessibilityValue,
  contentShape as swiftUIContentShape,
  frame as swiftUIFrame,
  shapes as swiftUIShapes,
} from "@expo/ui/swift-ui/modifiers";
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  Platform,
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ScrollView,
  type Insets,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Reanimated, { FadeIn, FadeOut, LinearTransition, ReduceMotion, scrollTo, useAnimatedKeyboard, useAnimatedReaction, useAnimatedRef, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  EXECUTION_BOUNDS,
  FIRST_POSITIVE_TARGET,
  WORK_PHASE_LIMITS,
  hasMissingPhaseDuration,
  isBilateral,
  numberTarget,
  rowDistanceUnit,
  seriesRowsOf,
  stopConditionOf,
  unsetTarget,
  type ExecutionMode,
  type ExecutionParameters,
  type ExecutionParametersInput,
  type ExecutionParametersViolation,
  type SeriesTarget,
  type SideOrder,
} from "@/domain/activities/ExecutionParameters";
import {
  applyRequestedTotal,
  commitSheetDraft,
  effectiveParameters,
  isRequestedTotalEditable,
  isSingleSeries,
  moveRow,
  moveWorkPhase,
  openSheetDraft,
  removeRow,
  removeWorkPhase,
  setCadenceBeep,
  setCountdown,
  setEnd,
  setMode,
  setModeWithDistance,
  setPendingDistanceUnit,
  setResultMeasure,
  toggleResultMeasurement,
  type ResultMeasureChoice,
  applyDistanceTargetText,
  convertDistanceCellToSystem,
  setDistanceCellUnit,
  toggleDistanceMeasurement,
  setLoadEnabled,
  setLoadValue,
  setSeriesCount,
  setSideMode,
  setSideOrder,
  setRepetitionsGoal,
  setSideRecovery,
  setStopCondition,
  setDistanceUnit,
  setRowTarget,
  setUniformPause,
  setUniformTarget,
  setVariable,
  setVariableFromSingleSeries,
  setWorkPhaseCount,
  undoRemoval,
  withoutUntouchedSecondSeries,
  type DefaultWorkPhaseLabel,
  type ExecutionSheetDraft,
} from "@/domain/activities/ExecutionParametersDraft";
import {
  computeIntrinsicDuration,
  hasDurationAmount,
  isCalculable,
  isWorkEstimable,
  totalDurationRange,
  totalDurationRoundings,
} from "@/domain/activities/executionCalculations";
import { formatPhraseDuration, formatPrimeDuration, spokenDurations } from "@/domain/activities/durationFormat";
import { incrementCycleRounding, phaseCycleIssues, type PhaseCycleIssues } from "@/domain/activities/phaseCycleFit";
import { formatLoadKg, loadToFill } from "@/domain/activities/exerciseLoad";
import { plannedWorkOfParameters } from "@/domain/sessions/formatModels";
import { AnchoredPanel } from "@/features/activities/AnchoredPanel";
import {
  CADENCE_OPTION_SECONDS,
  CADENCE_OPTIONS,
  cadenceOptionOf,
  type CadenceOption,
} from "@/features/activities/cadenceOption";
import {
  emomOverflowRanks,
  emomSheetIntervals,
  initialFormatSheetValue,
  withEmomSheetInterval,
  withEmomSheetIntervals,
  type FormatSheetContext,
  type FormatSheetRow,
  type FormatSheetValue,
} from "@/features/activities/FormatSettingsFrame";
import { cellDurationSeconds, cellIntegerValue, mmssDigitsOf, type CellBounds } from "@/features/activities/cellEntry";
import type { CircuitRole, FormatSettings } from "@/domain/sessions/formats";
import { KeyboardAccessoryBar, KeyboardAccessoryContext, type KeyboardAccessorySource } from "@/features/activities/KeyboardAccessoryBar";
import { KeyboardField, KeyboardFieldGrowContext } from "@/features/activities/KeyboardField";
import { loadOptionWidth } from "@/features/activities/loadOptionWidth";
import {
  SERIES_CHEVRON_GAP,
  seriesSelectedOptionWidth,
  seriesUnselectedOptionWidth,
} from "@/features/activities/seriesTypeOptionWidths";
import {
  DrawerFollowContext,
  SHEET_MOTION_MS,
  SheetMotionGroupMount,
  SheetMotionProvider,
  SheetMotionScrollView,
  SheetMotionView,
  SheetMotionWithoutEntering,
  useDrawerLayoutFollow,
  useSheetMotionReduced,
} from "@/features/activities/SheetMotion";
import {
  INITIAL_SHEET_SURFACE_STATE,
  keyboardFieldPhase,
  keyboardFieldRow,
  removalEnabled,
  sameSurface,
  scalarKeyboardField,
  sheetCommandsAbsorbed,
  sheetSurfaceReducer,
  type KeyboardFieldId,
  type SheetScalarField,
  type SheetSurface,
} from "@/features/activities/sheetSurface";
import {
  DraggableRow,
  StaticTableRow,
  TABLE_LABEL_OFFSET,
  InsertionGuide,
  RemoveRowButton,
  TABLE_BLOCK_SIDE_INSET,
  TABLE_CELL_HEIGHT,
  TABLE_CELL_WIDTH,
  TABLE_LABELLED_LEAD_WIDTH,
  TABLE_ROW_HEIGHT,
  TABLE_ROW_INSET,
  tableCellStyle,
  tableCellValueStyle,
  tableRowIdentity,
  tableStyles,
  UndoMessage,
  type DraggableRowLabels,
} from "@/features/activities/sheetTable";
import type { Movement } from "@/domain/activities/Movement";
import { SelectedMovementCard } from "@/features/activities/SelectedMovementCard";
import { keyboardFieldOrder, keyboardGlideProgress, rowTargetEditText, SHEET_KEYBOARD_BAR_ENABLED, useSheetKeyboard, type SheetKeyboardGlide } from "@/features/activities/useSheetKeyboard";
import { PHASE_ROW_TEST_ID, WorkPhasesTable, type WorkPhaseCellKind } from "@/features/activities/WorkPhasesTable";
import { ChoiceDialogCard, type ChoiceDialogChoice } from "@/features/sessions/DecisionDialog";
import { DrawerMotionContext, DrawerReveal } from "@/features/sessions/DrawerReveal";
import { INLINE_TABLE_FRAME, INLINE_TABLE_HEADER_HEIGHT, INLINE_TABLE_INSET, TABLE_ROW_SEPARATOR, tableHeadTextStyle } from "@/features/sessions/FormatTables";
import { RECOVERY_WHEEL_VALUES, WHEEL_TOTAL_DURATION_SECONDS_MAX } from "@/features/sessions/wheelPickerMath";
import { distanceInputText, smallestUnit, systemOfUnit, toggledUnit, type DistanceUnit, type DistanceUnitSystem } from "@/domain/activities/distance";
import { strings } from "@/shared/i18n";
import { decimalSeparator, formatDistanceValue } from "@/shared/i18n/format";
import { DisclosureControl } from "@/shared/ui/DisclosureControl";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { ModalHeader } from "@/shared/ui/ModalHeaderActions";
import { UNSELECTED_OPACITY } from "@/shared/ui/opacity";
import { useSwipeScrollLock } from "@/shared/ui/swipeScrollLock";
import {
  INLINE_OPTION_CONTENT_HEIGHT,
  INLINE_OPTION_CONTENT_RADIUS,
  INLINE_OPTION_WIDTHS,
  InlineFormatTintContext,
  InlineSegmentedSizeContext,
  SegmentedControl,
  type SegmentedControlOption,
  inlineChevronFrameStyle,
  inlineLabelStyle,
  inlineSelectedLabelStyle,
  useInlineSelectedChevronColor,
  useInlineSelectedLabelStyle,
} from "@/shared/ui/SegmentedControl";
import { EXECUTION_UNIT_HOLD_POLICY, InlineStepper } from "@/shared/ui/ProfileStepper";
import { nextGridValue, previousGridValue } from "@/domain/preferences/Profile";
import {
  DRAWER_BORDER,
  DRAWER_CARD_MARGIN,
  DRAWER_CONTROL_INSET,
  DRAWER_FRAME_HEIGHT,
  DRAWER_GAP,
  DRAWER_INSET,
  DRAWER_LINE_HEIGHT,
  DrawerBlock,
  DrawerColumns,
  DrawerFrame,
  DrawerLine,
  DrawerLink,
  DrawerTitle,
  MOVEMENT_DRAWER_LAYOUT,
} from "@/features/activities/MovementDrawerKit";
import { TRANSIENT_NOTIFICATION_DURATION_MS } from "@/shared/ui/TransientNotification";
import { colors, dimensions, fixedRadii, spacing, type } from "@/shared/ui/tokens";
import { VALUE_FIELD_HEIGHT, VALUE_FIELD_RADIUS, valueFieldColors } from "@/shared/ui/valueField";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { useHostScreenFocused } from "@/shared/ui/useHostScreenFocused";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { MOTION_FADE_MS, MOTION_MOVE_MS, MOTION_ZONE_MS } from "@/shared/ui/motion";
import { Fade, FADE_ENTERING, FadeText, FadeView } from "@/shared/ui/Fade";

/**
 * Constat C du 07/11/2026 : marge de révélation (12) réservée sous le contenu, au-dessus du clavier. Recette du 26/11/2026 (soir) : la
 * barre est rattachée au clavier natif (`InputAccessoryView`), comprise dans son cadre et dans sa hauteur. [Hauteur de la barre JS
 * (52) ajoutée à la marge, 64 — remplacée.]
 */
const KEYBOARD_BAR_SCROLL_RESERVE = 12;
/** Recette du 04/12/2026 (j, o) : corps de la feuille en place, jamais défilé par la saisie (la liste de la Composition défile). */
const INLINE_NO_SCROLL: { readonly current: null } = { current: null };
/**
 * Recette iPhone du 26/11/2026 (après-midi), point B : course du clavier sur laquelle la part de la barre (`KEYBOARD_BAR_SCROLL_RESERVE`)
 * s'ajoute progressivement à la remontée de la modale — aucun saut au premier instant de l'animation.
 */
const KEYBOARD_BAR_LIFT_RAMP = 120;
/** Recette du 27/11/2026 (matin) : défilement du corps synchronisé sur le clavier — aucun, ou demandé (départ à la prochaine image). */
const GLIDE_IDLE = -1;
const GLIDE_ARMED = -2;

/**
 * PRE-3 (CE-UI-10, SPECIFICATION-PARAMETRES-MODALE-v13, DSF Séries
 * variables / Bip de cadence) — feuille « Paramètres d'exécution » :
 * sous-brouillon ISOLÉ du parent.
 *
 * - Ouverture : copie des paramètres du parent (`openSheetDraft`).
 * - ✕ / retour système : abandon de toute l'ouverture (`onCancel`).
 * - ✓ : **grisé tant que le mode ou une cible active exigée est invalide**
 *   (v13 §6) ; la cellule concernée est signalée et un message en ligne
 *   nomme la Série à renseigner, même tableau replié. Valide → `onApply`
 *   remplace atomiquement les paramètres du parent, sans écriture SQLite.
 * - Un seul contrôle en place ouvert à la fois (roulette native ou
 *   segmenté), démonté à la fermeture ; en-tête fixe, corps défilant.
 * - Tableau variable rattaché à la ligne « Séries » dans un groupe (story 3.3) : poignée de
 *   glisser, numéro aligné à droite, steppers cible/Pause ; déplacement
 *   aussi offert par actions accessibles (même ordre métier).
 *
 * PRE-4 (story 1.1, adaptation minimale, AC22-AC24) : le Mode n'a plus que
 * deux options (`Durée`, `Répétitions`) ; une Cible `FAILURE` (ancien mode
 * « à l'échec » migré) s'affiche « à l’échec » en lecture, sans stepper ni
 * roulette, dans la Cible commune comme dans chaque cellule ; une Cible
 * `UNSET` s'affiche « — » avec le contour d'invalidité. Le ✓ applique la
 * validation unique `validateForSave` avec la ligne de base (H25). Aucune
 * Durée totale n'est proposée tant qu'une Cible est à l'échec. Le Sélecteur
 * de cible et les popovers viennent avec l'Epic 3.
 *
 * PRE-4 story 3.3 (AD-15, FR-03-05, FR-03-09, FR-04-01) :
 * - une seule surface ouverte dans toute la Feuille (`openSurface`, réducteur pur
 *   `sheetSurface.ts`, état d'interface, jamais dans le Brouillon) : popover du
 *   Mode, panneaux Changement de côté, Ordre des côtés et Régime, roues de la Cible
 *   commune et de la Durée totale, ou un champ ± ;
 * - l'interrupteur « Séries variables » est remplacé par le champ de Régime de la
 *   ligne `Séries` (`identiques` / `variables`) ; même panneau sans flèche que le
 *   Changement de côté et l'Ordre sur iOS (Q43), segmenté en ligne sur Android et
 *   le web ; non modifiable à N = 1 (P16) ;
 * - N, les Pauses, le Bip, le Compte à rebours et la Fin n'affichent au repos que
 *   leur valeur ; l'appui fait apparaître `InlineStepper`, inchangé (AD-16) ;
 * - Changement de côté non renseigné affiché `—` (FR-11-05).
 *
 * PRE-4 story 3.6, réduite par Q44 (Hermann, 2026-10-17 : ni Cellule active ni Pied
 * commun) — Tableau des séries variables (AD-8, AD-15, AD-16, FR-10-03, FR-12-05, Q13,
 * Q26, Q29, Q35, Q41) :
 * - [remplacé par PRE-5 story 2.6 : cellules à valeur seule, sans ± permanents] les
 *   cellules gardent leurs `InlineStepper` permanents ; la règle du pas de la Cible
 *   est celle du domaine (`stepTarget` : `FAILURE` → ± indisponibles, `UNSET` → + donne
 *   la valeur minimale, − indisponible ; hors bornes → valeur voisine dans le sens du geste) ;
 * - toucher la VALEUR d'une cellule de Cible (`30 s`, `à l’échec`, `—`) ouvre le
 *   Sélecteur de la story 3.4 (Durée) ou 3.5 (Répétitions) de cette ligne, dans le
 *   panneau sans flèche sous la cellule (Q41) ; ✓ applique à cette seule ligne, ✕ et
 *   toucher extérieur ferment sans appliquer ; une seule surface ouverte ;
 * - croix de retrait (`removeRow`) active seulement sans surface ni champ ± ouvert, puis
 *   « Série supprimée — Annuler » par le message d'ajustement existant (`undoRemoval`, Q29) ;
 * - glisser PRE-3 (`DraggableRow`) et actions accessibles monter / descendre inchangés.
 *
 * PRE-5 story 2.4 (AD-23, AD-24, AD-27, AD-28 ; FR-19 à FR-22, FR-26 à FR-28, FR-32) :
 * - quatre cadres gris (`SheetMotionView`) : Exécution (Mode, Condition d'arrêt) ;
 *   Séries (Type de série portant le nombre de séries, tableau, Durée ou Répétitions, Pause) ;
 *   Côtés ; Cadence et durée [remplacé le 01/11/2026, ordre de Hermann, point 3 : six blocs —
 *   Exécution, Phases du mouvement, Séries, Côtés, Cadence et durée, Récupération (à venir)]. Les
 *   panneaux sont placés par une seule fonction
 *   (`anchorTop` : y du cadre + y dans le cadre) et rendus hors des cadres ;
 * - Mode, Condition d'arrêt et Type de série sont des segmentés `inline` : plus de
 *   popover natif du Mode ni de panneau du Régime (`popover(mode | regime)` retirées) ;
 * - Condition d'arrêt : segmenté en identiques (`setStopCondition`), résultat dérivé
 *   en lecture seule en variables (`stopConditionOf`, seule autorité) ; à l'échec, la
 *   ligne de cible est masquée ; les roues de la Cible commune n'offrent plus
 *   « À l'échec », celle d'une cellule variable la garde en tête (Q8) ;
 * - stepper « Nombre de séries » de PRE-4 : règles, bornes, transitions et accessibilité
 *   inchangées (NR Δ38) ; recette du 20/10 (RC-15) : plus de ligne propre, le nombre est porté
 *   par l'option sélectionnée du Type de série (« 3 séries identiques » / « 3 séries variables »
 *   et chevron du tableau) ; son toucher révèle le stepper « − | 3 séries | + » dans l'option
 *   (Figma `9436:18305`), toucher la valeur le referme (RC-4). Même brique que le nombre de
 *   phases (`SegmentCountField`, story 2.8). Recette du 20/10 (RC-17) : la ligne s'intitule
 *   « Séries » ; stepper ouvert, le chevron du tableau est grisé et indisponible (son appui ferme
 *   le stepper) ; l'activation d'une cellule du tableau ferme le stepper (une seule surface).
 *
 * PRE-5 story 2.6 (AD-27, AD-28, FR-29 ; UX-DR3) — tableau des séries variables : bloc
 * blanc, lignes de 36, cellules à valeur seule (plus de ± permanents : Q44 remplacé).
 * Poignée, croix, repère d'insertion et message d'annulation viennent des briques partagées
 * (`sheetTable.tsx`), réutilisables par le tableau des phases (2.8).
 *
 * PRE-5, D-434 (décision de Hermann du 19/10 ; QD-434-1 à 4) — les cellules Cible (Durée en
 * « MM:SS », Répétitions en entier) et Pause (« MM:SS ») se saisissent au clavier numérique
 * natif, dans la cellule (`KeyboardField` en mode cellule, surface `keyboard`) ; la Charge
 * d'une ligne aussi, au clavier décimal. Plus de roue de cellule (`selector(rowTarget)`) ni
 * de ± de Pause de cellule (`stepper(rowPause)`). La barre du clavier porte « À l'échec »
 * pour une cellule Cible (`toggleRowFailure`) ; Précédent / Suivant parcourent le tableau
 * ligne par ligne, de gauche à droite.
 *
 * PRE-5 story 2.2 (AD-26, AD-27, FR-23 à FR-25, NFR-6) — essai du champ clavier de la
 * charge, posé à sa place définitive : ligne « Charge » (Avec / Sans) en dernier dans le
 * cadre Séries, avec le champ commun en identiques ; colonne Charge du tableau en
 * variables. Saisie au clavier décimal natif (`KeyboardField`), barre Précédent / Suivant /
 * « Fermer » (`KeyboardAccessoryBar`, iOS, rendue par la Feuille au-dessus du clavier depuis
 * la recette du 19/10, RC-1), surface `keyboard` et synchronisation focus /
 * surface / application dans un seul hook (`useSheetKeyboard`) ; la saisie en cours est
 * appliquée (`keyboard.flush`) avant toute autre transition du même geste.
 *
 * PRE-5 story 2.5 (AD-21, AD-24, AD-27, AD-28, D-431 ; FR-15 à FR-17, FR-30, FR-31) :
 * - cadre Côtés : « Changement de côté » en segmenté `inline` Avec / Sans (Avec ⇔
 *   `isBilateral`, Sans → Avec : `setSideMode(…, "RIGHT_LEFT", Profil)`, copie P3-10).
 *   Recette du 19/10 (RC-6, Figma `9462:18987`) : plus de ligne « Enchainement » ni de chevron
 *   de repli ; l'option Avec (N > 1) porte la notation de l'Enchainement (`sideOrderSubtitles`,
 *   nom accessible `sideOrders`) et, sélectionnée, ouvre le menu natif des deux notations
 *   (`SideOrderMenu`) [remplacé par PRE-7 story B.3 (B5, D-447) : déclencheur de taille fixe
 *   `SideOrderTrigger` et déroulant Figma `9462:18987` sur `AnchoredPanel` (`SideOrderDropdown`,
 *   surface `selector(sideOrder)`), toutes plates-formes ; menu natif et `Alert` retirés].
 *   Pause entre les côtés visible sous Avec. `popover(side | order)` retirées ;
 *   recette du 20/10 (RC-13) : la notation n'est affichée que si Avec est sélectionné (N > 1),
 *   dans une option élargie (146) ; sinon Avec affiche « Avec », de 62 comme Sans ;
 * - cadre Cadence et durée : « Cadence » en segmenté Autre / 1 s / Sans (RC-10)
 *   (`cadenceOptionOf`) ; Autre révèle le ± existant (`stepper(beep)`) sous la ligne.
 *   « Durée de l'exercice » porte le `DisclosureControl` existant, replié par défaut, qui
 *   masque Compte à rebours et Fin sans changer leurs valeurs ; ligne absente → signaux
 *   visibles sans chevron ; Exercice ouvert depuis une Séance (`exerciseSignals="absent"`) :
 *   ni signaux, ni chevron.
 *
 * PRE-5 story 2.8 (FR-2 à FR-9, FR-27 à FR-29, FR-32 ; AD-20, AD-24 à AD-27 ; D-432, D-434) —
 * phases de l'exercice, sans nouvelle règle métier (toutes viennent des transitions du
 * Brouillon de la story 2.1) :
 * - ligne « Phases de l'exercice » en tête du cadre Séries [remplacé le 01/11/2026 : « Phases du
 *   mouvement », bloc autonome entre Exécution et Séries], segmenté `inline` Avec / Sans (Sans
 *   par défaut ; Avec disponible si `canEnableWorkPhases` ou si des phases existent). Avec
 *   sélectionné affiche « n phases » (`selectedContent`) et le chevron existant du tableau
 *   (haut déployé, bas replié ; son appui ne fait que replier ou déployer). Toucher « n phases »
 *   révèle le stepper existant (`InlineStepper` sans pilule, 2..6, surface `stepper(phaseCount)`),
 *   toucher sa valeur le referme (RC-4) ; + et − passent par `setWorkPhaseCount`, − retire la
 *   dernière phase avec « Phase supprimée — Annuler » ;
 *   Recette du 20/10 (RC-16) : chevron rendu par le contenu (place réservée), option de 104 /
 *   150 ; réglage ouvert « − | n phases | chevron | + » sur `#EAEAFF`, chevron indisponible ;
 *   RC-17 : l'activation d'un champ du tableau (libellé, durée) ferme le réglage (une seule
 *   surface) et rend le chevron actif ;
 * - tableau des phases (`WorkPhasesTable`) : libellé au clavier texte et durée au clavier
 *   numérique MMSS (`keyboard(phaseLabel | phaseDuration)`), glisser, actions accessibles,
 *   croix (PRE-7 A2.1, D-438 : disponible dès deux phases, 2 → Sans ; Cible conservée, D-446) ;
 * - avec des phases, « Durée d'une série » était la somme, en lecture seule (PRE-7 A2.1, D-384) ;
 *   remplacé par D-446 (ci-dessous) ;
 * - ✓ : `commitSheetDraft` reçoit le libellé par défaut « Phase n » (normalisation FR-9).
 *
 * PRE-7 (D-446, arbitrage de Hermann du 26/10/2026 : les phases sont un motif cyclique de
 * guidage) : avec des phases, Répétitions et À l'échec restent disponibles, et « Durée d'une
 * série » garde sa pastille modifiable ordinaire (la durée de série n'est plus la somme des
 * phases). Complément du 26/10/2026 (R-2) : Variables reste disponible avec des phases, motif
 * commun à toutes les séries ; Avec suit `canEnableWorkPhases`.
 *
 * PRE-7 (A2.1, D-438, MFN-02, MFN-09, CE-UI-10) : `phaseStructureLocked` (occurrence de Séance)
 * rend indisponibles les contrôles de structure — Avec / Sans, nombre, croix, glisser et Monter /
 * Descendre, libellés (champ natif non modifiable) — et garde les durées modifiables ; `nextPhaseId`
 * (compteur du Mouvement) est transmis à `openSheetDraft`. États existants seulement ; l'état
 * verrouillé n'a pas de frame Figma (`NON VÉRIFIABLE`, ch13).
 */
export type ExecutionParametersSheetProps = {
  readonly parent: ExecutionParametersInput;
  /** PRE-4 (AD-13) : ligne de base relue à l'ouverture de l'Éditeur ; `null` (défaut) en création. */
  readonly baseline?: ExecutionParametersInput | null;
  /** Pause entre les côtés du Profil, copiée à l'ACTIVATION du changement de côté (P3-10). */
  readonly profileSideRecoverySecondsDefault: number;
  /**
   * PRE-5 story 2.5 (AC4, D-409, RM-218) : Compte à rebours et Fin d'exercice. `"present"`
   * (défaut) : rendus, repliés sous « Durée de l'exercice » quand cette ligne existe.
   * `"absent"` (Exercice ouvert depuis une Séance) : ni lignes ni chevron ; les valeurs du
   * Brouillon sont conservées telles quelles.
   */
  readonly exerciseSignals?: "present" | "absent";
  /**
   * PRE-6 story 3.3 (AD-37, AD-44, P42) : N hérité d'un Circuit de Séries, lu à l'ouverture
   * (`openSheetDraft(parent, { inheritedSeriesCount })`). Vrai : le nombre de séries est affiché
   * indisponible et aucune commande ne le change (stepper du nombre, croix de retrait) ; le
   * Régime et les autres réglages restent libres. Faux (défaut) : Feuille de PRE-5 inchangée.
   * Lu au montage de la Feuille (ouverture) seulement : un changement pendant l'ouverture est ignoré.
   */
  readonly inheritedSeriesCount?: boolean;
  /**
   * PRE-7 (A2.1, D-438, MFN-09, CE-UI-10) : structure des phases verrouillée (occurrence de
   * Séance copiée d'un geste). Vrai : Avec / Sans, nombre, croix, glisser et libellés
   * indisponibles ; les durées restent modifiables (D redérivée). Faux (défaut) : structure
   * modifiable (Catalogue, création locale non enregistrée). Lu au montage de la Feuille.
   */
  readonly phaseStructureLocked?: boolean;
  /**
   * PRE-7 (A2.1, MFN-02, MFN/AC30) : compteur monotone de phase du Mouvement, transmis à
   * `openSheetDraft` ; absent : max(`id`) + 1 (aucun Mouvement, création). Lu au montage.
   */
  readonly nextPhaseId?: number;
  readonly onApply: (parameters: ExecutionParameters) => void;
  readonly onCancel: () => void;
  /**
   * PRE-9, recette iPhone n° 2 du 31/10/2026 (constat d, Hermann : « appui sur une carte d'exercice,
   * la modale doit s'ouvrir plus lentement et s'arrêter moins brutalement. Fermeture de la modale de
   * bas en haut jusqu'à disparition, même vitesse que l'apparition ») : `"compositionCard"` —
   * feuille ouverte depuis une carte de la Composition : montée plus lente (`CARD_SHEET_MOTION_MS`,
   * ease-out), voile en fondu sur la même durée, et fermeture (✓, ✕, retour système) par le
   * mouvement inverse — la feuille redescend jusqu'à disparaître, voile en fondu, même durée — avant
   * `onApply` / `onCancel`. « Réduire les animations » : ni montée ni descente (D-7). Absent
   * (`"default"`) : prototype figé inchangé (montée 0,25 s, Modal en fondu, fermeture immédiate).
   * `"page"` (D-608, D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10, Figma « Exercice libre — Modale de type format »
   * `13269:26160`) : page « Exercice libre » de la création — contenu de la feuille rendu dans l'écran qui l'accueille (la feuille
   * native de « Créer un exercice »), sans `Modal`, voile ni poignée ; Retour (chevron) à la place de la croix.
   */
  /**
   * D-642 (Hermann, 03/12/2026 : « Oui, dépliage en place » ; Figma `13531:24738`, `13705:24401`) : `"inline"` — contenu complet de la
   * feuille rendu EN PLACE dans une carte de la Composition (exercice déplié, mouvement déployé d'un format) : comme la page, sans
   * `Modal` ni voile ; ni en-tête (✕ / ✓), ni défilement propre (la liste défile). Chaque modification valide est appliquée aussitôt par
   * la règle du ✓ (`handleValidate`, mêmes contrôles et mêmes messages), sans fermer.
   */
  readonly presentation?: "default" | "compositionCard" | "page" | "inline";
  /**
   * Hermann, 03/12/2026 (affichage) : « Retirer le cadre gris qui entoure les paramètres d'exécution d'un mouvement » — mouvement
   * déployé dans un format déplié : lignes sans cadre gris (ni fond, ni contour, ni arrondi). Hôte : `FormatModelScreen` en place.
   */
  readonly frameless?: boolean;
  /**
   * Hermann, 03/12/2026 (affichage) : « Un exercice libre ne respecte pas le nouveau format » ; « Il n'y a pas de raison pour que
   * l'exercice libre utilise des composants vraiment différents. » — exercice déplié en place dans la Composition : marges du format
   * déplié (lignes à 12 du bord de la carte) et tableaux des séries, identiques et variables, au rendu du tableau des mouvements du
   * format déplié (cadre à liseré `INLINE_TABLE_FRAME` à 6 du bord, bande d'en-tête de 32 et sa typographie `tableHeadTextStyle`,
   * cellules de 24 au rayon 10 des champs de valeur, séparateurs `TABLE_ROW_SEPARATOR`), fond blanc. Mêmes règles, même état, mêmes
   * champs clavier : seule la présentation change. Hôte : `useMovementExerciseIntake` en place (`inline`).
   */
  readonly formatLook?: boolean;
  /**
   * D-608 (D-573 point 5) : lien « Changer » du cadre Mouvement de l'exercice libre — retour au choix du mouvement. Absent : lien
   * non rendu. Ignoré hors `freeFormat`.
   */
  readonly onChangeMovement?: () => void;
  /**
   * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e (Hermann : « que les champs (et l'ensemble
   * de la ligne de couleur) soient identifiés en orange ») : phases « à vérifier » de l'Exercice, lues
   * à l'ouverture — leurs cellules de durée et la ligne « Phases » en orange (`toVerifyColors`, rendu
   * choisi sans maquette). « Paramètres à compléter » prime : une durée manquante garde son rouge et
   * la ligne n'est pas orange. Absent : aucun orange. [Remplacé le 31/10/2026, contre-recette n° 3
   * (cr4-verifier, Hermann : « ce n'est pas toute la ligne de la section phase du mouvement qui doit
   * être orange mais uniquement le cadre du contrôle « X phases » ») : le champ « n phases » (option
   * Avec sélectionnée) porte le cadre et le fond orange, la ligne reste neutre ; les cellules de durée
   * à vérifier, elles-mêmes des champs, gardent leur fond orange (lecture à confirmer) ; le rouge prime.]
   */
  readonly phasesToVerify?: readonly number[];
  /**
   * PRE-9 (ordre de Hermann du 01/11/2026, point 2 ; ch07 « Récupération de l'Exercice et défauts du
   * Profil », CE-UI-10 ligne 14, clôt REC-PARAM-01) : Récupération après exercice de l'Exercice de
   * Séance — bloc 6 « Récupération » (seule ligne), après Cadence et durée, réglée par la roulette de
   * durée existante (`DurationWheelPicker`, grille 0..300 s `RECOVERY_WHEEL_VALUES`, CE-T03-08).
   * `seconds` : valeur de l'Exercice ; `null` (ancien Exercice sans récupération) s'affiche 0 s. Le
   * ✓ de la feuille appelle `onApply(seconds)` avant `onApply` des paramètres ; ✕ ne change rien.
   * Absent (Exercice du Catalogue, fiche Mouvement : la récupération n'appartient qu'à l'Exercice de
   * Séance) : bloc absent.
   */
  readonly recovery?: { readonly seconds: number | null; readonly onApply: (seconds: number) => void };
  /**
   * D-681 (Hermann, 11/12/2026 ; Figma `13685:1528`) : For time déplié — « Pause entre les séries » Sans / Avec (Sans par défaut) ; les
   * durées se saisissent par tour dans le tableau du For time (ligne « Pause »). [Durée unique saisie dans cette ligne (D-680 (2)) —
   * remplacée.]
   */
  readonly seriesPause?: { readonly on: boolean; readonly onChange: (on: boolean) => void };
  /**
   * Hermann, 23/12/2026 : « Reprends Figma pour les paramètres globaux et des mouvements du For Time et développe les conformément à ce qui est spécifié (Figma et documentation) » (Figma `15170:27366`, spec §4 « For time : Charge · Pause ») : For time déplié — charges et pauses de chaque tour (celles de
   * la carte du mouvement), réglées par les cadres Charge et Pause du tiroir. `pauses` : une par tour sauf le dernier.
   */
  readonly forTimeTours?: {
    readonly loadOn: boolean;
    readonly loads: readonly (number | null)[];
    readonly pauseOn: boolean;
    readonly pauses: readonly (number | null)[];
    readonly onChange: (patch: { readonly loadOn?: boolean; readonly loads?: readonly (number | null)[]; readonly pauseOn?: boolean; readonly pauses?: readonly (number | null)[] }) => void;
  };
  /**
   * Recette du 16/12/2026 (Hermann : « La ligne de l'option Pause a disparue, pourquoi ? ») : mouvement déplié relu après une saisie au
   * tableau (feuille remontée) — « Autres paramètres » garde l'état ouvert ou fermé choisi (`open`, `onChange`). Absent : fermé à
   * l'ouverture, comme avant.
   */
  readonly advancedDisclosure?: { readonly open: boolean; readonly onChange: (open: boolean) => void };
  /**
   * PRE-9 (même décision, D-307) : l'Exercice n'a pas encore reçu le premier ✓ validant ses
   * paramètres. Chaque valeur initialisée depuis un défaut du Profil et présentée dans la feuille
   * est rendue dans son cadre (pastille de valeur) à fond orange : Récupération ; Pause entre les
   * côtés copiée du Profil à l'activation pendant cette ouverture ; Compte à rebours et Fin quand
   * ils sont affichés. Affichage seulement : ni valeur, ni calcul, ni couleur du texte ne changent ;
   * la valeur à renseigner (rouge) prime. Absent : rendu normal.
   */
  readonly profileDefaultsPending?: boolean;
  /**
   * Recette iPhone du 29/11/2026 (Hermann : « Un exercice libre bird-dog, 12 répétitions, ajouté à un circuit Progression de 3 tours alternés : des répétitions identiques sont ajoutées, mais pas affichées dans la modale. Il manque le tableau des séries variables avec les trois valeurs avec un statut "à vérifier". » ; arbitrage du même jour : toutes les valeurs, statut levé au ✓, composition seule) : séries recopiées à l'entrée en
   * alternance (`SessionDraftExercise.seriesToVerify`) — chaque valeur de la colonne Objectif du tableau sur fond orange
   * (`KeyboardField.toVerify`), pendant toute l'ouverture ; la valeur à renseigner (rouge) prime. Affichage seulement. Absent : rendu
   * normal.
   */
  readonly seriesToVerify?: boolean;
  /**
   * Recette iPhone du 29/11/2026 : modale d'un exercice de départ rapide ouverte depuis la Composition — en séries variables, la ligne
   * Séries et son tableau sont affichés. Absent (écran du format, D-604) : le tableau reste porté par l'écran du format.
   */
  readonly quickVariableTable?: boolean;
  /**
   * PRE-9 (CE-FMT-04 ; mise à jour consolidée des écrans Formats du 04/11/2026 §4.4, §6 bis 2) : réglages de
   * Format de l'Exercice selon son porteur (Rôle, Incrément, Intervalle, Durée, borne For time), cadre placé
   * sous Exécution ; appliqués par le ✓ avec les paramètres (`format.onApply`), ignorés par ✕. Contrôle EMOM
   * des durées : ✓ indisponible tant que le travail prévu atteint l'intervalle. Absent : aucun cadre.
   */
  readonly format?: FormatSheetContext;
  /**
   * Formats — saisie par la modale des paramètres d'exécution (16/11/2026, Hermann : « exercice en boucle : libellé "tours identiques /
   * variables" au lieu de "séries identiques / variables" ») : `"rounds"` compte les séries de la ligne « Séries » en tours.
   * Absent (`"series"`) : libellés inchangés.
   */
  readonly seriesWording?: "series" | "rounds";
  /**
   * D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : exercice d'un format à départ rapide (Tabata, 30/30, Renforcement, Progression,
   * À l'échec, Superset) — la modale ne présente que Charge et De chaque côté ; nom du format dans le titre. Les autres valeurs de
   * l'exercice ne changent pas (réglées par l'écran du format). Absent : exercice libre ou d'un format porteur (`format`).
   */
  readonly quickFormatName?: string;
  /**
   * D-606 (D-571 de la branche de documentation, Hermann, 25/11/2026 ; Formats § 9.8 ; Figma « Exercice libre — Modale de type format »
   * `13242:26255`) : exercice libre ouvert depuis la Composition — modale de type format : zone de contexte en tête (#FBF3E4, fondue),
   * titre « Exercice libre », accroche « Réglez librement chaque paramètre de l’exercice. » (Mali Medium Italic, comme les questionnaires),
   * intitulé « Paramètres d’exécution » au-dessus des cadres. Les champs, leurs règles et leur saisie restent ceux de la feuille.
   * Absent : présentation inchangée.
   */
  readonly freeFormat?: boolean;
  /**
   * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10 ; Figma « Exercice libre — Modale de type format » `13269:26160`) :
   * mouvement de l'exercice libre (nom, médias, zones, rang de Niveau), présenté avec ses phases dans le premier cadre de la modale.
   * Absent : ligne « Mouvement » seule. Ignoré hors `freeFormat`.
   */
  readonly freeMovement?: {
    readonly movement: Pick<Movement, "name" | "media" | "bodyZoneIds">;
    readonly levelRank: number | null;
    /** Recette iPhone du 01/12/2026 (constat j) : toucher la photo ouvre la fiche du mouvement, comme dans un format. */
    readonly onPhotoPress?: () => void;
  };
  /**
   * D-608 (D-573 point 2, Hermann, 26/11/2026 ; Formats § 9.10) : titre de la modale — nom du mouvement, « … » s'il est trop long
   * (remplace « Paramètres d'exécution » et « Paramètres d'exécution <format> »). Absent : titre précédent. L'exercice libre garde
   * « Exercice libre » (Figma « Exercice libre — Modale de type format » `13269:26160`).
   */
  readonly movementName?: string;
  /**
   * D-607 (D-572 points 2, 3 et 5, Hermann, 25/11/2026 ; Formats § 9.9) et D-608 (D-573 point 8) : format à départ rapide de l'exercice —
   * Cadence rétablie (Tabata, 30/30, HIIT, Renforcement, Superset, Progression) ; objectif de répétitions facultatif (Tabata, 30/30, HIIT),
   * cadres « Objectif de répétitions » + « Charge » puis « De chaque côté » + « Cadence » ; champ valeur du Renforcement ; tableau des
   * séries du Superset. Absent : règles de D-604 seules.
   */
  readonly quickFormatKey?: string;
  /**
   * D-608 (D-573 point 7) : couleur de la zone colorée de l'en-tête — couleur du format (`formatModelColors(...).background`).
   * Absente : gris neutre des modales génériques (#F1F2F5, Figma `13269:26351`).
   */
  readonly headerTint?: string;
  /**
   * D-604, interprétation à confirmer (25/11/2026) : départ rapide dont l'unité n'est pas imposée par le format (Renforcement, Progression,
   * À l'échec, Superset — choisie dans cette modale depuis le 16/11/2026) : la ligne Mode reste, sans quoi l'exercice ne pourrait pas
   * être complété. Tabata et 30/30 (Durée imposée) : absente.
   */
  readonly quickFormatUnitOpen?: boolean;
  /**
   * Lot 1 Distance / GPS (D-656 à D-659 ; CE-DIST-01, CE-DIST-02) : exercice libre — option « Distance » du Mode (bouton GPS), unité
   * de départ et défilement des unités selon les « Unités de distance » du Profil, « Mesure du résultat » en Durée à l'objectif.
   * `onNotice` : message temporaire de chaque bascule GPS, affiché par l'hôte. Absent (formats, lots 2 à 5) : rendu inchangé.
   */
  /** `resultMeasure: false` : Mode Distance sans « Autre résultat mesuré » (formats, D-693). */
  readonly distance?: { readonly unitSystem: DistanceUnitSystem; readonly onNotice?: (message: string) => void; readonly resultMeasure?: boolean };
  /**
   * Recette iPhone du 08/12/2026 (Hermann, f : « AMRAP un seul exercice en boucle : sélection du mode durée, après le message la durée
   * reste sélectionnée. Il faut que durée ne soit pas sélectionné (si un autre mode était déjà sélectionné, revenir dessus, si aucun mode
   * ne l'était, n'en sélectionner aucun). ») : mode refusé par l'hôte (format déplié en place) — l'hôte annonce le refus et renvoie
   * `true` ; le Mode du Brouillon reste celui d'avant (ou aucun). Absent : tout mode proposé est appliqué.
   */
  readonly modeRefused?: (mode: ExecutionMode) => boolean;
  /**
   * Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « il faut objectif > charge > pause > pause entre les côtés > cadence
   * (si ces deux derniers champs sont déjà sélectionnés avec une valeur) ») : format déplié en place — Précédent / Suivant de la feuille
   * enchaînent avec les cases du tableau du format. `onFields` : champs affichés de la feuille, dans l'ordre ; `focusRef` : donne le
   * focus à un champ de la feuille ; `step` : action vers le voisin d'un champ de la feuille dans l'ordre de l'hôte (`null` : aucun).
   * Absent : la feuille garde sa propre chaîne.
   */
  readonly keyboardChain?: SheetKeyboardChain;
};

const t = strings.executionParameters.sheet;

/** Chaîne du clavier partagée avec l'hôte (format déplié en place ; voir `keyboardChain`). */
export type SheetKeyboardChain = {
  readonly onFields: (fields: readonly KeyboardFieldId[]) => void;
  readonly focusRef: { current: ((field: KeyboardFieldId) => void) | null };
  readonly step: (field: KeyboardFieldId, delta: -1 | 1) => (() => void) | null;
  /**
   * Recette iPhone du 10/12/2026 (Hermann : « Lorsque la carte mouvement est déployée, le focus chargé se fait actuellement sur la ligne
   * sous la carte, au lieu de sur la carte ») : la valeur de la charge se saisit sur la carte du mouvement (case sous l'intervalle) — la
   * ligne Charge ne porte que Avec / Sans ; « Avec » donne le focus à la case de la carte. Absent : champ dans l'option Avec.
   */
  readonly focusLoad?: () => void;
};
/**
 * Recette du 07/11/2026 (Figma `11312:19699`) : Rôle à trois options (For time), segments de 70. [Remplacé le 29/11/2026 — Hermann,
 * recette du lot 24, constat a : « Largeur des cadres des options du champ Rôle (Buy_in, Tour, Buy-out) : ils doivent avoir la même
 * largeur que les cadres d’option du Mode et de la Condition d’arrêt » : `EXECUTION_OPTION_WIDTH` (94), deux ou trois options.]
 */
/** PRE-6 story 3.3 : nombre de séries imposé par le Circuit de Séries (hors du lexique `sheet`, voir `index.ts`). */
const circuitText = strings.executionParameters.circuit;

/** Type de série affiché par la ligne « Type de série » (FR-27) ; le Brouillon garde son booléen `variable`. */
type SeriesType = "VARIABLE" | "UNIFORM";
/** PRE-5 story 2.5 (FR-15) : option du segmenté « Changement de côté » ; le Brouillon garde `sideMode`. */
type SideChoice = "WITH" | "WITHOUT";
/** PRE-5 story 2.8 (FR-4) : option du segmenté « Phases de l'exercice » ; le Brouillon garde `workPhases`. */
type PhaseChoice = "WITH" | "WITHOUT";

/**
 * PRE-5 story 2.8 (FR-9, AD-20, QN-3) : libellé par défaut d'une phase selon sa position
 * (« Phase n »), tiré du lexique et fourni au domaine, qui n'importe pas l'i18n.
 */
const defaultPhaseLabel: DefaultWorkPhaseLabel = (position) => t.phaseDefault.replace("{n}", String(position));
/** PRE-5 story 2.8 (D-432) : valeur affichée du nombre de phases (« 3 phases », n ≥ 2). */
const phaseCountLabel = (count: number | null) =>
  count === null ? t.unset : (count === 1 ? t.workPhaseCountSingular : t.workPhaseCount).replace("{n}", String(count));

/**
 * PRE-5 story 2.8 (D-432) ; recette du 20/10 (RC-16) — largeur de l'option Avec de la ligne
 * « Phases de l'exercice », métriques Inter de l'application, constantes locales (aucun jeton
 * modifié, NFR-3). Le plus large libellé, « 4 phases » Semi Bold 12, mesure 53,0 :
 * - Sans sélectionné : 62 (largeur commune `narrow`, Sans garde toujours 62) ;
 * - Avec, réglage fermé : marge 17 (celle de « Sans », Regular 12 27,9 dans 62) + libellé 53,0 +
 *   écart 6 + chevron 10 + marge 17 = 103,0 → 104 ; la place du chevron est toujours réservée ;
 * - Avec, réglage ouvert (− | n phases | chevron | +) : marge 4 + − 28 + écart 8 + valeur 53,0 +
 *   écart 6 + chevron 10 + écart 8 + + 28 + marge 4 = 149,0 → 150.
 * Relevé à reporter dans Figma (`_bmad-output/pre5/ajustement-figma-phases.md`, § Géométrie).
 * PRE-7 (D-448, point 8, recette JA2 du 26/10/2026) : ligne « Phases du mouvement » ; option
 * fermée élargie pour séparer nettement le chevron du nombre : écart libellé–chevron 12
 * (`PHASE_CHEVRON_CLOSED_GAP`, 6 auparavant), soit 17 + 53,0 + 12 + 10 + 17 = 109,0 → 110. Le réglage
 * ouvert garde sa géométrie (150).
 */
// Recette iPhone du 28/11/2026, Hermann (textes à 13) : « 2 phases » 56,9 → 17 + 56,9 + 12 + 10 + 17 = 112,9 → 114. [110 — remplacé.]
const PHASE_OPTION_CLOSED_WIDTH = 114;
/**
 * D-608 (D-573 point 6, Hermann, 26/11/2026 ; Formats § 9.10) : « elles sont définies dans la fiche du mouvement, elles existent ou
 * non ; […] leur nombre est fixé » — la structure des phases (nombre, ordre, libellés) n'est jamais modifiée dans la feuille.
 */
const PHASE_STRUCTURE_FIXED = true;
/** D-608 (D-573 point 5, Figma `13269:26160`) : lignes de 38 dans la modale de l'exercice libre (44 ailleurs, Q42). */
export const FREE_ROW_HEIGHT = 38;
const FreeLayoutContext = createContext(false);
/**
 * Hermann, 03/12/2026 (affichage) : « La hauteur des lignes et des contrôles des paramètres d'exécution des mouvements doit être
 * identique à celle des paramètres globaux » — mouvement déployé d'un format en place (`frameless`) : lignes de 30 (+ trait = 31,
 * comme les lignes des paramètres globaux), segmentés de 26 (options de 20), pastilles de 24. Ailleurs : inchangé.
 */
const CompactRowsContext = createContext(false);
/** Recette iPhone du 07/12/2026 (Hermann : « Augmenter la marge en haut et en bas de chaque ligne de 2px ») : exercice libre déplié. */
const RowExtraPaddingContext = createContext(0);
const COMPACT_ROW_HEIGHT = 30;
// Hermann, 03/12/2026 : « compare "À la suite" avec "Répétitions" » — options de 26, comme le menu Exécution des paramètres
// globaux (`chip`, 26), cadre sans marge [cadre 26, options 20 — remplacé].
const COMPACT_SEGMENTED_SIZE = { height: 26, optionHeight: 26, padding: 0 } as const;
const COMPACT_PILL_HEIGHT = 24;
/** Exercice libre (présentation du 23/12/2026, règle 2) : options du Mode de 28 de haut, sans marge propre. */
/** Exercice libre (règle 3) : fond des boutons − et + (Figma `15278:27604`). */
const FREE_STEP_BUTTON = { backgroundColor: MOVEMENT_DRAWER_LAYOUT.stepButtonBackground } as const;
/** Hauteur des options du Mode du tiroir libre (28), reprise par la bascule Non | Oui des deux côtés. */
const FREE_MODE_SEGMENTED_SIZE_VALUE = MOVEMENT_DRAWER_LAYOUT.segmentedSize;
/** Partie A.4 : bascule Non | Oui de la carte des deux côtés, options 35 × 20 (Figma `15613:28542`, `15613:28543`). */
// Hermann, 23/12/2026 : « Mets les cadres Non / Oui d'exécution des deux côtés à la même taille que celui de durée » — hauteur des
// options du Mode (28). [35 × 20 — hauteur remplacée ; largeur conservée, celle de Durée ne tient pas à côté du titre.]
const FREE_SIDES_SEGMENTED_SIZE = FREE_MODE_SEGMENTED_SIZE_VALUE;
// Hermann, 23/12/2026 : « Augmente la largeur des cadres Oui et Non de "exécution des deux côtés" ». [35 — remplacé.]
const FREE_SIDES_OPTION_WIDTH = MOVEMENT_DRAWER_LAYOUT.yesNoOptionWidth;
/** Pictogrammes des options (Figma `15613:28533`…`15613:28541`) : Par côté D D G G, Alterné D G D G (plein = droite). */
const FREE_DOTS_BY_SIDE = [true, true, false, false] as const;
/** Ordre fixe des options des deux côtés : Alterné à gauche, Par côté à droite (Hermann, 23/12/2026 : « le cadre alterné reste à gauche »). */
const FREE_SIDE_ORDER_TILES: readonly SideOrder[] = ["BY_SERIES", "BY_SIDE"];
/** Largeur d'Alterné en tuile, quand Par côté est choisi. */
const FREE_SIDE_TILE_WIDTH = MOVEMENT_DRAWER_LAYOUT.sideTileWidth;
/** Place du bouton GPS à la fin de l'option Distance : carré de 28 et écart de 4 (écart des options du Mode). */
const FREE_GPS_SLOT = MOVEMENT_DRAWER_LAYOUT.gpsSlot;
/** Pastille « gauche » (contour) : teinte foncée de l'exercice libre atténuée, lisible sur les deux fonds. */
const FREE_SIDE_DOT_LIGHT_OPACITY = 0.35;
/** Changements de largeur et de place des cadres des deux côtés (« morphing ») ; apparitions en fondu (règle des mouvements). */
const FREE_SIDES_LAYOUT = LinearTransition.duration(MOTION_MOVE_MS).reduceMotion(ReduceMotion.System);
const FREE_SIDES_ENTERING = FadeIn.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System);
const FREE_SIDES_EXITING = FadeOut.duration(MOTION_FADE_MS).reduceMotion(ReduceMotion.System);
/** Hermann, 23/12/2026 : bascule Variables ↔ Identiques en fondu enchaîné, synchronisé avec la transition de place (`MOTION_ZONE_MS`). */
const FREE_SERIES_ENTERING = FadeIn.duration(MOTION_ZONE_MS).reduceMotion(ReduceMotion.System);
const FREE_SERIES_EXITING = FadeOut.duration(MOTION_ZONE_MS).reduceMotion(ReduceMotion.System);
const FREE_DOTS_BY_SERIES = [true, false, true, false] as const;
/** Stepper du Bip de cadence (Figma `15442:28340`, 146 de large). */
const FREE_BEEP_STEPPER_WIDTH = 146;
const FREE_MODE_SEGMENTED_SIZE = FREE_MODE_SEGMENTED_SIZE_VALUE;
// [`PHASE_OPTION_OPEN_WIDTH` (150, réglage − | n phases | chevron | + ouvert) — retiré le 06/11/2026 :
// la saisie au clavier garde la largeur de repos.]

/**
 * Surfaces de la Feuille (AD-15). [Roues de la Cible commune, de la Durée de l'exercice et de la
 * Récupération (`selector(commonTarget | total | recovery)`) et champs ± (`stepper(…)`) — remplacés
 * le 06/11/2026 (décision de Hermann, constat c) par la saisie au clavier (`scalarKeyboardField`).]
 */
/** PRE-7 story B.3 (B5) : déroulant de l'Enchainement (option Avec sélectionnée, N > 1). */
const SIDE_ORDER_SELECTOR: SheetSurface = { kind: "selector", selector: "sideOrder" };
/** Décision du 06/11/2026 : surface clavier d'une valeur hors tableau. */
const scalarSurface = (field: SheetScalarField): SheetSurface => ({ kind: "keyboard", field: scalarKeyboardField(field) });

/**
 * D-4 : temps laissé au cadre du segmenté pour rejoindre la valeur choisie, avant
 * le repli du sélecteur. Q40 (Hermann, 2026-10-17, E-14) : porté de 220 à 350 ms,
 * en cohérence avec `SHEET_MOTION_MS` (apparitions plus lentes).
 */
export const SELECTOR_SETTLE_MS = SHEET_MOTION_MS;

/** Réglage « Réduire les animations » : hook partagé (`@/shared/ui/useReduceMotion`), réexporté ici pour les consommateurs existants. */
export { useReduceMotion };

/**
 * PRE-5 story 2.6 (AD-27, FR-4) : briques du tableau extraites dans `sheetTable.tsx`,
 * ré-exportées ici pour les tests existants.
 */
export { dragDestination, TABLE_ROW_HEIGHT, tableRowIdentity } from "@/features/activities/sheetTable";

/**
 * [Q41 : panneaux sans flèche des roues (Cible commune, Durée de l'exercice, Récupération) —
 * remplacés le 06/11/2026 (décision de Hermann, constat c : saisie au clavier). Seul le déroulant
 * de l'Enchainement s'ouvre encore dans un `AnchoredPanel`.]
 */
type Box = { readonly y: number; readonly height: number };
const sameBox = (box: Box | undefined, y: number, height: number) => box !== undefined && box.y === y && box.height === height;
/**
 * PRE-5 story 2.4 (FR-26, AD-28) — les quatre cadres de la Feuille, dans l'ordre :
 * Exécution ; Séries ; Côtés ; Cadence et durée.
 * PRE-9 (ordre de Hermann du 01/11/2026, point 3 ; CE-UI-10, D-413) : six blocs — Exécution ;
 * Phases du mouvement ; Séries ; Côtés ; Cadence et durée ; Récupération. [« Le bloc Récupération
 * (point 2) n'est pas encore rendu » — remplacé le 01/11/2026 (point 2) : rendu pour un Exercice de
 * Séance (`recovery`), absent sinon.]
 */
type SheetFrame = "execution" | "phases" | "series" | "sides" | "cadence" | "recovery";
const SHEET_FRAMES: readonly SheetFrame[] = ["execution", "phases", "series", "sides", "cadence", "recovery"];
/** Boîte d'un cadre dans le contenu défilant (hôte des panneaux), mesurée par `onLayout`. */
type FrameBox = { readonly y: number; readonly height: number; readonly width: number };
/**
 * Message d'ajustement (D-5) : le retrait d'une ligne (story 3.6) ou d'une phase s'annule par
 * `undoRemoval` du Brouillon. [Remplacé le 09/11/2026 (recette PRE-10, d5) : l'Inversion du total ne
 * produit plus de message d'ajustement (« total », qui gardait l'état d'avant pour `Annuler`) ; une
 * durée non réalisable demande l'arrondi par une alerte native (`applyRequestedTotalSeconds`).]
 */
type Adjustment =
  | { readonly kind: "removal"; readonly message: string }
  /** PRE-5 story 2.8 (FR-8) : « Phase supprimée — Annuler », rendu sous le tableau des phases (`undoRemoval`). */
  | { readonly kind: "phaseRemoval"; readonly message: string };

/** Q41 : la zone de toucher extérieur couvre aussi les marges du corps défilant (`bodyContent`). */
const PANEL_OUTSIDE_INSETS = { top: spacing[12], right: spacing[24], bottom: spacing[24], left: spacing[24] };

/** Durée de montée de la feuille (prototype figé : ouverture 0,25 s, ease-out). */
const SHEET_ENTRY_DURATION_MS = MOTION_ZONE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 250 — remplacé.]
/**
 * PRE-9, recette iPhone n° 2 du 31/10/2026 (constat d) : feuille ouverte depuis une carte de la
 * Composition — montée plus lente, décélération plus douce (ease-out cubique sur 0,45 s au lieu de
 * 0,25 s) ; descente de fermeture à la même durée, courbe inverse (ease-in). Valeurs CHOISIES, à
 * valider sur iPhone.
 */
export const CARD_SHEET_MOTION_MS = MOTION_ZONE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 450 — remplacé.]
/**
 * Hauteur minimale des lignes de la Feuille : 44 pt, pour que les ± et les pastilles
 * aient une cible tactile verticale de 44 pt (NFR-09). Décision Q42 de Hermann du
 * 2026-10-17 (recette iPhone) ; remplace les 42 pt du DSF et du code PRE-3. Aucun jeton
 * modifié (`minTouchTarget` vaut 48 et sert à d’autres surfaces). PRE-5 story 2.6
 * (AD-28) : les lignes des tableaux passent à 36 (`TABLE_ROW_HEIGHT`, `sheetTable.tsx`).
 */
export const SHEET_ROW_MIN_HEIGHT = 44;

/**
 * Largeur DSF des steppers à 402 : premier niveau 137 (D-434 : plus de ± de Pause de
 * cellule ni de sa largeur de tableau, 128).
 */
const STEPPER_WIDTH = 137;

/** PRE-5 story 2.6 : libellés de la ligne déplaçable du tableau des séries (gabarits à `{n}`). */
const SERIES_ROW_LABELS: DraggableRowLabels = { handle: t.moveHandle, row: t.row, moveUp: t.moveUp, moveDown: t.moveDown };
const SERIES_ROW_TEST_ID = "execution-sheet-table-row";

/**
 * Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
 * s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière
 * fluide, sans apparition / disparition. ») — étape de la bascule Identiques ↔ Variables de l'exercice libre déplié :
 * - `"open"` : rendu où le tableau passe en Variables — la tête « Série 1 » apparaît en fondu à la place du nombre de séries, les
 *   lignes 2..N sont révélées par l'agrandissement du tableau (transition de place, aucune révélation propre) ;
 * - `"closing"` : rendu préparatoire du retour en Identiques (aucun changement visible) — il pose la sortie de chaque élément : tête
 *   « Série 1 » en fondu, lignes 2..N et « + Ajouter une série » affichées pendant que le tableau se raccourcit (`exit="hold"`) ;
 * - `"closed"` : rendu du retour en Identiques — le nombre de séries apparaît en fondu à la place de « Série 1 » ;
 * - `null` : aucune bascule en cours.
 */
type SeriesSwitch = "open" | "closing" | "closed" | null;
/** 08/12/2026 : tableau unique de l'exercice libre déplié — ligne des séries identiques (`null` en Variables) et étape de bascule. */
type SeriesTablePersistence = {
  readonly uniformRow: ReactNode | null;
  readonly switching: SeriesSwitch;
  /** Hermann, 23/12/2026 (exercice libre) : « Positionne correctement le tableau des séries là je vois deux cadres » — sans cadre propre. */
  readonly bare?: boolean;
};
/** PRE-5 story 2.2 (AD-28), D-434 : cellule clavier de 24 (Cible, Pause, Charge), cible tactile de 36. */
const KEYBOARD_CELL_HIT_SLOP = { top: (TABLE_ROW_HEIGHT - TABLE_CELL_HEIGHT) / 2, bottom: (TABLE_ROW_HEIGHT - TABLE_CELL_HEIGHT) / 2 };
/** PRE-5 story 2.2 : champ de la charge commune. */
const UNIFORM_LOAD_FIELD: KeyboardFieldId = { kind: "load", row: "uniform" };
/** D-434 : champs clavier d'une cellule du tableau des séries (ligne d'identité `row`). */
type RowCellKind = "rowTarget" | "rowPause" | "load";
const rowCellField = (kind: RowCellKind, row: number): KeyboardFieldId => ({ kind, row });
/** Option du segmenté de la ligne Charge (FR-23). */
type LoadChoice = "WITH" | "WITHOUT";

function seriesLabel(count: number | null): string {
  if (count === null) return t.unset;
  return `${count} ${count === 1 ? t.seriesSingular : t.seriesPlural}`;
}

/** Recette du 20/10 (RC-15) : option sélectionnée du Type de série (« 3 séries identiques », « 1 série identique »). */
function seriesTypeCountLabel(count: number, seriesType: SeriesType, wording: "series" | "rounds" = "series"): string {
  const rounds = wording === "rounds";
  const template =
    seriesType === "VARIABLE"
      ? count === 1
        ? rounds ? t.roundCountVariableSingular : t.seriesCountVariableSingular
        : rounds ? t.roundCountVariable : t.seriesCountVariable
      : count === 1
        ? rounds ? t.roundCountUniformSingular : t.seriesCountUniformSingular
        : rounds ? t.roundCountUniform : t.seriesCountUniform;
  return template.replace("{n}", String(count));
}

/**
 * PRE-9 (B.3, COMP §3) : roues de la Cible COMMUNE (séries identiques ; D-434 : jamais ouvertes depuis
 * une cellule du tableau). Une Cible commune 0 annulerait toutes les séries — volume total nul,
 * refusé (ARB-10) — : ces roues gardent la plus petite Cible positive, et leur position neutre
 * `00:00` (recette du 29/10) laisse ✓ indisponible. La Cible 0 se saisit dans une cellule du tableau.
 */
// Décision du 06/11/2026 (constat c) : mêmes bornes pour la saisie au clavier de la Cible commune, qui
// remplace ces roues (0 saisi y est ramené à la plus petite Cible positive, QD-434-3).
// [Constantes locales — exportées le 03/12/2026 (D-642) : mêmes bornes pour la saisie en place des cartes de la Composition.]
export const UNIFORM_DURATION_BOUNDS: CellBounds = { min: FIRST_POSITIVE_TARGET, max: EXECUTION_BOUNDS.durationTarget.max };
export const UNIFORM_REPETITIONS_BOUNDS: CellBounds = { min: FIRST_POSITIVE_TARGET, max: EXECUTION_BOUNDS.repetitionTarget.max };
/** Décision du 06/11/2026 : bornes du nombre de phases au clavier (celles du stepper remplacé, 2..6). */
const PHASE_COUNT_BOUNDS: CellBounds = { min: WORK_PHASE_LIMITS.controlMinCount, max: WORK_PHASE_LIMITS.maxCount };
/**
 * Décision du 06/11/2026 : bornes de la Récupération au clavier — celles de la grille de la roue
 * remplacée (`RECOVERY_WHEEL_VALUES`, 0..300 s, CE-T03-08) ; la saisie est à la seconde (le pas de la
 * grille, 1 / 5 / 30 s, était celui de la roue).
 */
const RECOVERY_BOUNDS: CellBounds = { min: RECOVERY_WHEEL_VALUES[0] ?? 0, max: RECOVERY_WHEEL_VALUES[RECOVERY_WHEEL_VALUES.length - 1] ?? 300 };

/**
 * Décision du 06/11/2026 : nombre de phases saisi au clavier, atteint par la transition existante
 * `setWorkPhaseCount`, une phase à la fois (ajout en fin à la durée de la dernière, retrait annulable de
 * la dernière, FR-5, FR-8) — seul le dernier retrait reste annulable (`pendingRemoval`).
 */
function stepWorkPhaseCount(base: ExecutionSheetDraft, count: number): ExecutionSheetDraft {
  let next = base;
  while (next.workPhases.length !== count) {
    const stepped = setWorkPhaseCount(next, next.workPhases.length + (count > next.workPhases.length ? 1 : -1));
    if (stepped === next) break;
    next = stepped;
  }
  return next;
}

/** Indice d'accessibilité d'une valeur signalée, selon la violation (PRE-4). */
const invalidHintFor = (code: ExecutionParametersViolation["code"]) =>
  code === "REQUIRED" ? t.invalidHint : t.invalidValueHint;

/** Valeur numérique affichée d'une Cible : `null` pour « — » (`UNSET`) ou une Cible non numérique. */
const targetNumber = (target: SeriesTarget): number | null => (target.kind === "NUMBER" ? target.value : null);
const secondsLabel = (value: number | null) => (value === null ? t.unset : formatPhraseDuration(value));
/**
 * Story 3.8 (AC2, AC4, FR-22-08, H23) : texte annoncé d'une valeur affichée. Le « — »
 * d'une valeur non renseignée est annoncé « aucune valeur » (lexique), jamais lu comme
 * un tiret ; toute autre valeur est annoncée telle qu'affichée.
 */
const spokenValue = (display: string) => (display === t.unset ? t.unsetSpoken : display);
/** Pause (« 0 s » compris) : formateur unique du domaine (AD-5). */
const pauseLabel = (value: number | null) => (value === null ? t.unset : formatPhraseDuration(value));
/** PRE-5 story 2.5 : valeur du ± de la Cadence (0 → « Sans », comme l'option du segmenté). */
// Hermann, 08/11/2026 au soir : « Partout veut bien dire partout » — M′SS″ / S″. [« 30 s » — remplacé le 08/11/2026 au soir.]
const beepLabel = (value: number | null) => (value === null ? t.unset : value === 0 ? t.cadenceOptions.NONE : formatPhraseDuration(value));
const repetitionsLabel = (value: number | null) => (value === null ? t.unset : `${value} ${t.repetitionsUnit}`);

/**
 * D-608 (D-573 point 7, Hermann, 26/11/2026 ; Figma « En-tête modal — Paramètres d'exécution », 386 × 60) : zone colorée en dégradé du
 * haut de la modale au bas de l'en-tête, pleine largeur, sans trait de séparation — couleur pleine puis fondue vers la transparence
 * (rampe des questionnaires, `ContextBand`). Gris neutre des modales génériques et de l'exercice libre.
 * [D-606 : zone de contexte #FBF3E4 de l'exercice libre, part fondue de 22 — remplacé le 26/11/2026 (Figma `13269:26160` : gris).]
 */
export const SHEET_HEADER_NEUTRAL = "#F1F2F5";
const FREE_FADE_HEIGHT = 12;
/** Part fondue de la zone colorée (partagée avec l'écran « Exercice libre — Choix du mouvement », D-608). */
export const FREE_FADE_LAYERS =Array.from({ length: 12 }, (_, index) => {
  const before = index / 12;
  const after = (index + 1) / 12;
  return { height: Number((FREE_FADE_HEIGHT * (1 - before)).toFixed(4)), opacity: Number((1 - (1 - after) / (1 - before)).toFixed(4)) };
});

export function ExecutionParametersSheet({
  parent,
  baseline = null,
  profileSideRecoverySecondsDefault,
  exerciseSignals = "present",
  inheritedSeriesCount = false,
  seriesWording = "series",
  phaseStructureLocked = false,
  nextPhaseId,
  onApply,
  onCancel,
  presentation = "default",
  frameless = false,
  formatLook = false,
  phasesToVerify,
  recovery,
  seriesPause,
  forTimeTours,
  advancedDisclosure,
  profileDefaultsPending = false,
  seriesToVerify = false,
  quickVariableTable = false,
  format,
  quickFormatName,
  quickFormatUnitOpen = false,
  distance: distanceContext,
  modeRefused,
  keyboardChain,
  freeFormat = false,
  freeMovement,
  onChangeMovement,
  movementName,
  quickFormatKey,
  headerTint = SHEET_HEADER_NEUTRAL,
}: ExecutionParametersSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const [draft, setDraft] = useState<ExecutionSheetDraft>(() => {
    const opened = openSheetDraft(parent, { inheritedSeriesCount, ...(nextPhaseId !== undefined ? { nextPhaseId } : {}) });
    // Recette iPhone du 07/11/2026 (Figma « Death by — Modale exercice, standard » `8598:31210` et « …, dans chaque intervalle » `11373:20396` ; référence Formats §12 et §14) : Condition d'arrêt À l'échec imposée au Death by.
    // Recette iPhone du 07/11/2026 (y-format-cadres, Hermann : « Paramètres Nombre de répétitions est mis à l'échec au lieu d'accueillir la
    // valeur Départ du tableau ») : l'objectif reste la valeur de départ ; À l'échec est seulement affiché, imposé. Un objectif déjà
    // converti « à l'échec » retrouve sa dernière valeur, sinon il est à renseigner. [Conversion de l'objectif en « à l'échec » dès
    // l'ouverture — remplacée.]
    if (format?.rows.includes("stopImposed") && stopConditionOf(effectiveParameters(opened)) === "FAILURE") return setStopCondition(opened, "TARGET");
    // Décisions de Hermann du 07/11/2026 (EMOM, points A2, A3, A5, A8, B, B9 ; Figma `8795:14588` et `8598:30515`), A2 : EMOM « À l'objectif » seul — appliqué dès l'ouverture.
    if (format?.rows.includes("stopTarget") && stopConditionOf(effectiveParameters(opened)) === "FAILURE") return setStopCondition(opened, "TARGET");
    // D-607 (D-572 point 6, Hermann, 25/11/2026 ; Formats § 9.9) : EMOM de plus d'un tour — tableau par série (objectif, intervalle,
    // charge) dès l'ouverture ; des séries identiques y sont présentées ligne à ligne, valeurs inchangées.
    if (format?.key === "EMOM" && opened.count > 1 && !opened.variable) return setVariable(opened, true);
    return opened;
  });
  // PRE-7 (A2.1) : verrou de structure lu à l'ouverture, comme N hérité.
  // D-608 (D-573 point 6, Hermann, 26/11/2026 ; Formats § 9.10) : les phases sont définies dans la fiche du mouvement — leur nombre
  // est fixé ; seule la valeur (durée) de chaque phase se modifie ici. [Structure modifiable hors occurrence d'un Mouvement enregistré
  // (PRE-7 A2.1 : ajout, retrait, déplacement, libellés) — remplacé le 26/11/2026 par D-608 (D-573 point 6).]
  const [structureLocked] = useState(phaseStructureLocked || PHASE_STRUCTURE_FIXED);
  /**
   * PRE-9 (01/11/2026, point 2) : Récupération de l'Exercice dans la feuille, lue à l'ouverture
   * (0 s sans récupération antérieure) ; transmise au parent par le ✓ seulement.
   */
  // Recette du 04/12/2026 (remarque m, Hermann : « il ne doit pas y avoir de valeur par défaut dans le champ Récupération, mais un trait
  // horizontal, non bloquant ») : `null` = aucune Récupération réglée (trait, ni rouge ni bloquant). [0 s par défaut — remplacé.]
  const [recoverySeconds, setRecoverySeconds] = useState<number | null>(() => recovery?.seconds ?? null);
  // PRE-9 (CE-FMT-04) : réglages de Format, locaux jusqu'au ✓.
  const [formatValue, setFormatValue] = useState<FormatSheetValue | null>(() => (format === undefined ? null : initialFormatSheetValue(format)));
  /**
   * PRE-9 (01/11/2026, point 2) : défauts du Profil non encore validés et côtés à l'ouverture — la
   * Pause entre les côtés n'est un défaut du Profil repris que si le changement de côté est activé
   * pendant cette ouverture (copie P3-10, `setSideMode`). Lus au montage.
   */
  const [openedPendingDefaults] = useState(profileDefaultsPending);
  const [openedBilateral] = useState(() => isBilateral(parent.sideMode));
  // Story 3.3 (AD-15) : surface ouverte unique — roue (panneau sur iOS), champ ± ou clavier.
  const [surface, dispatchSurface] = useReducer(sheetSurfaceReducer, INITIAL_SHEET_SURFACE_STATE);
  const openSurface = surface.open;
  const openKey = openSurface.kind === "none" ? null : openSurface.key;
  const isOpen = (target: SheetSurface) => sameSurface(openSurface, target);
  const [isTableFolded, setIsTableFolded] = useState(false);
  /**
   * Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
   * s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière
   * fluide, sans apparition / disparition. ») — exercice libre déplié : bascule Identiques ↔ Variables en cours (`SeriesSwitch`).
   */
  const [seriesSwitch, setSeriesSwitch] = useState<SeriesSwitch>(null);
  /**
   * PRE-5 story 2.8 (FR-4, FR-28) : tableau des phases replié par le chevron de l'option Avec ;
   * déployé à l'ouverture et à chaque activation. Le nombre et les phases n'en dépendent pas.
   * [Remplacé le 01/11/2026 pour l'ouverture (Hermann : « Lorsque la modale des paramètres s'ouvre,
   * le tableau des phases doit être fermé s'il n'y a aucune valeur à vérifier ou à renseigner. ») :
   * replié à l'ouverture, sauf si une durée de phase manque ou est « à vérifier » ; déployé à
   * chaque activation, inchangé.]
   */
  const [isPhasesFolded, setIsPhasesFolded] = useState(() => {
    const toVerify = new Set(phasesToVerify ?? []);
    const needsAttention = draft.workPhases.some(
      (phase) =>
        toVerify.has(phase.id) || !(typeof phase.durationSeconds === "number" && phase.durationSeconds >= WORK_PHASE_LIMITS.durationMin),
    );
    return !needsAttention;
  });
  /**
   * PRE-5 story 2.5 (AC4, AD-28) : section « Durée de l'exercice » déployée (Compte à rebours
   * et Fin rendus) ; repliée à l'ouverture de la Feuille. Indépendante de la valeur de durée.
   */
  const [isDurationExpanded, setIsDurationExpanded] = useState(false);
  /**
   * Q40 (Hermann, 2026-10-17, E-14) : tableau des séries variables « sélectionné ».
   * Vrai quand Hermann l'ouvre (passage du Type de série à Variables, dépliage par le
   * chevron) ou agit dedans (cellule, ±, glisser, déplacement) ; faux dès qu'il
   * sélectionne un autre champ hors du tableau (contrôle en place, segmenté du Mode,
   * roue de la Cible commune, ± d'une ligne hors tableau) ou quand le tableau se
   * replie ou se ferme. Faux à l'ouverture de la Feuille : aucun geste encore.
   */
  const [isTableSelected, setIsTableSelected] = useState(false);
  // Demande de Hermann du 04/12/2026 : deuxième série ajoutée par Variables à N = 1 (retirée au retour en Identiques sans saisie).
  const addedSecondSeries = useRef<ReturnType<typeof setVariableFromSingleSeries>["added"] | null>(null);
  // Recette du 20/10 (RC-14) : texte saisi dans la charge commune pendant son focus (largeur de l'option).
  const [uniformLoadEntry, setUniformLoadEntry] = useState<string | null>(null);
  /**
   * Décision du 06/11/2026 (constat c) : champ clavier de la Cadence révélé par Autre — demandé
   * (`requested`, focus à venir), ouvert (`open`, saisie en cours) ; rangé à la sortie du champ.
   */
  // [`beepReveal` (champ révélé sous la ligne : demandé, ouvert) — remplacé le 26/11/2026 : recette iPhone du 26/11/2026 (après-midi),
  // point C, Hermann : « Cadence « Autre » : même comportement que Charge. Aucun nouveau champ n'apparaît en dessous ; le focus se place
  // sur le champ « Autre », vide, fond rouge, en attente d'une valeur au clavier. » — `beepPending` : Autre choisi, valeur attendue.]
  const [beepPending, setBeepPending] = useState(false);
  // Texte tapé dans le champ « Autre » pendant son focus (une frappe lève l'attente à la sortie du champ).
  const beepEntryRef = useRef("");
  /**
   * Message d'ajustement existant (D-5, T-58) : Inversion du total (`previous` restauré
   * par Annuler) ou, story 3.6 (AD-8, FR-12-05), « Série supprimée — Annuler »
   * (`undoRemoval` du Brouillon, Q29, sans instantané propre). Toute modification du
   * Brouillon le retire (`update`).
   */
  const [adjustment, setAdjustment] = useState<Adjustment | null>(null);
  // Recette 1 (A-04) : le voile apparaît en fondu, sur place (Modal `fade`, prototype
  // figé : aucune translation du voile) ; seule la feuille garde sa montée depuis le bas.
  const reduceMotion = useReduceMotion();
  // Remarque e du 26/11/2026 : écran hôte au premier plan (voir `useHostScreenFocused`).
  const hostScreenFocused = useHostScreenFocused();
  const [sheetEntry] = useState(() => new Animated.Value(windowHeight));
  // PRE-9, recette iPhone n° 2 (constat d) : carte de la Composition — voile animé par la feuille
  // (Modal sans animation propre) et fermeture animée en cours (une seule).
  const cardMotion = presentation === "compositionCard";
  // D-608 (D-573 point 5) : page « Exercice libre » de la création, rendue dans l'écran hôte (sans `Modal`).
  // D-642 (03/12/2026) : le mode en place suit la page (aucune `Modal`), sauf l'en-tête et le défilement (voir `inlineMode`).
  const inlineMode = presentation === "inline";
  /**
   * D-689 (Hermann, 14/12/2026 : « lorsqu'on déploie une carte de mouvement pour la première fois pour rentrer les paramètres (ajout de
   * mouvements), ou si le Mode n'est pas encore renseigné, seule la ligne Mode doit être déployée, aucune option sélectionnée. Lorsqu'on
   * sélectionne une option, le reste des paramètres se déploie en tiroir ») : carte dépliée sans Mode — les lignes sous « Mode » sont
   * portées par un tiroir (`modeDrawer`), fermé tant que le Mode n'est pas choisi. Carte dépliée avec un Mode : rendu inchangé (aucun tiroir).
   */
  const [modeGated] = useState(() => inlineMode && parent.mode === null);
  // Audit Figma du 07/12/2026 (exercice libre déplié 13531:24738 / 13543:24368 / 13574:24318 ; D-627) : exercice libre déplié — Récupération sous le tableau des séries, puis « Paramètres avancés » repliable (De chaque
  // côté, Cadence), replié par défaut. [Avant : cadres Côtés, Cadence et durée, puis Récupération, toujours visibles — remplacé en place
  // pour l'exercice libre ; feuille et formats inchangés.]
  // Exercice libre déplié : en place, hors format (ni départ rapide, ni porteur).
  const advancedInline = inlineMode && (freeFormat || (quickFormatName === undefined && format === undefined));
  /**
   * Exercice libre, présentation du tiroir du mouvement (prompt de Hermann du 23/12/2026 et ses compléments : « Mission de présentation
   * uniquement » ; « réutiliser, ne pas créer » ; spec §4, Figma `15249:27521` et `15271:27562`) : exercice libre déplié dans la
   * Composition — cadres blancs (Mode et Autre résultat mesuré ; Séries | Durée ; Charge | Pause ; carte « Exécution des deux côtés ? » ;
   * lignes Bip de cadence et Phases du mouvement), contrôles existants repris tels quels. Formats et feuille hors Composition inchangés.
   */
  const freeDrawer = advancedInline && !freeFormat && quickFormatName === undefined && format === undefined;
  /**
   * Formats — Lot 1 (Hermann, 23/12/2026) : « Brancher le tiroir d'un mouvement dans un format sur ces composants, en ne conservant que les paramètres autorisés
   * par le format » ; « mouvement dans un For time ou un AMRAP : même présentation que l'exercice libre, seuls les paramètres autorisés »
   * (Figma `15170:27366`). Mouvement d'un For time ou d'un AMRAP déplié en place : corps du tiroir de l'exercice libre (`freeDrawerBody`),
   * les lignes propres au format gardant leurs contrôles et leurs conditions d'affichage. Autres formats et départs rapides : inchangés
   * (lots suivants). Clavier (ordre, raccourcis) : celui du format, inchangé.
   */
  const formatDrawer =
    inlineMode && !freeFormat && quickFormatName === undefined && format !== undefined && (format.key === "FOR_TIME" || format.key === "AMRAP");
  /** Présentation du tiroir partagée (socle `MovementDrawerKit`) : exercice libre ou mouvement d'un format. */
  const movementDrawer = freeDrawer || formatDrawer;
  // Largeur mesurée du tiroir (colonnes de 171 sur 350, règle 1) : alignement de « Pause entre les côtés » sur la colonne de droite.
  const [freeDrawerWidth, setFreeDrawerWidth] = useState(0);
  // Hermann, 10/12/2026 (For time : « séries variables : mettre le tableau au format d'exercice libre ; séries identiques : mettre un tableau
  // au format d'exercice libre ») : tableau des séries de l'exercice libre déplié pour un mouvement de For time déplié. Déclaré après
  // `format` (voir `freeSeriesInline` plus bas).
  // Hermann, 10/12/2026 (« Tu peux déjà aligner tous les formats avec les changements suivants : Lignes, Paramètres avancés, Tiroirs,
  // Clavier ») : en place — exercice libre déplié et mouvements d'un format déplié — lignes (+2 en haut et en bas), « Paramètres avancés »
  // repliable en tiroir, lignes en retrait. Géométrie et comportement des tableaux des séries : exercice libre seul (`advancedInline`),
  // traités format par format (points de Hermann à venir).
  const alignedInline = inlineMode;
  const [advancedOpen, setAdvancedOpen] = useState(() => advancedDisclosure?.open === true);
  const advancedLayoutFollow = useDrawerLayoutFollow();
  const toggleAdvanced = () => {
    // Essai du 09/12/2026 : garde UI posé avant toute nouvelle géométrie React, y compris pendant une transition de feuille en cours.
    advancedLayoutFollow.begin();
    advancedDisclosure?.onChange(!advancedOpen);
    setAdvancedOpen((open) => !open);
  };
  // Recette du 08/12/2026 : paramètres avancés au repos (aucun tiroir en mouvement) ; faux dès le toucher, jusqu'à la fin du mouvement.
  const [advancedStill, setAdvancedStill] = useState(true);
  const [seenAdvancedOpen, setSeenAdvancedOpen] = useState(advancedOpen);
  if (seenAdvancedOpen !== advancedOpen) {
    setSeenAdvancedOpen(advancedOpen);
    setAdvancedStill(false);
  }
  /**
   * Recette iPhone du 08/12/2026 (Hermann : « La même animation doit être appliquée pour les mouvements suivants : […] Déploiement et
   * repli des paramètres avancés […] ») : exercice libre déplié — paramètres avancés en tiroir, comme la carte dépliée. [Lignes posées et
   * retirées d'un coup — remplacé.] [Hors exercice libre déplié : toujours affichés, sans tiroir (inchangé) — remplacé le 10/12/2026 (D-673) : mouvements des formats dépliés compris ; feuille et page inchangées.]
   * Recette iPhone du 08/12/2026 (Hermann : « Paramètres avancés : ok pour le repli, pas pour le déploiement », vidéo
   * `ScreenRecording_12-08-2026_18-19-45`) : avec le tiroir de la carte (`DrawerReveal`, hauteur changée à chaque image), le cadre de
   * la carte s'allongeait d'avance, vide, et le contenu le rejoignait ensuite. Tiroir de la feuille (`SheetMotionView drawer`), comme les
   * lignes du tableau des séries : le cadre et les voisins suivent le bord du tiroir par la même transition. [`DrawerReveal` — remplacé.]
   */
  // [Retour de Hermann du même jour : « le retrait a été changé et n'est plus correct (il faut remettre le retrait comme avant, c'était
  // bien) » — `SheetMotionView drawer` retiré, tiroir de la carte (`DrawerReveal`) rétabli.]
  const advancedDrawer = (content: ReactNode): ReactNode =>
    alignedInline ? (
      <DrawerMotionContext.Provider value={reportAdvancedMotion}>
      <DrawerReveal open={advancedOpen} flowOpening testID="execution-sheet-advanced-drawer">
        {/* Recette iPhone du 08/12/2026 (Hermann : « chaque ligne semble se dévoiler de haut en bas [corrigé par Hermann ; « de bas en haut » au premier message] indépendamment sur sa ligne, mais elles
            n'apparaissent pas de dessous la ligne Paramètres avancés ») : les lignes montées avec le tiroir ne jouent plus leur propre
            révélation par le bas (séparateurs, lignes) ; seul le tiroir les dévoile, d'un seul bloc. */}
        <SheetMotionWithoutEntering active={!advancedStill}>
          <SheetMotionGroupMount>{content}</SheetMotionGroupMount>
        </SheetMotionWithoutEntering>
      </DrawerReveal>
      </DrawerMotionContext.Provider>
    ) : (
      content
    );
  // Hermann, 03/12/2026 : « les lignes des paramètres des mouvements ne sont pas toutes de la même hauteur, il faut standardiser.
  // Notamment les dernières lignes "de chaque côté" et "récupération" » — en place (`frameless`), le cadre d'une valeur (± / pastille)
  // n'impose plus 44 : même hauteur que les autres lignes (30 + trait).
  const compactStepperFrame = frameless ? { minHeight: COMPACT_ROW_HEIGHT } : null;
  // D-646 (ex-D-629, Hermann, 03/12/2026) : en place, teinte du format (ou de l'exercice libre) fournie par l'hôte — champs de valeur et
  // tableaux des séries sur `light`, libellés des options sélectionnées en bleu KODJO. Sans fournisseur : rendu inchangé.
  const formatTint = useContext(InlineFormatTintContext);
  const tintedField = frameless && formatTint !== null ? { backgroundColor: formatTint.light } : null;
  const tintedTable = formatLook && formatTint !== null ? { backgroundColor: formatTint.light } : null;
  const selectedLabelStyle = useInlineSelectedLabelStyle();
  const pageMode = presentation === "page" || inlineMode;
  const [scrimOpacity] = useState(() => new Animated.Value(cardMotion ? 0 : 1));
  const closingRef = useRef(false);
  const [isClosing, setIsClosing] = useState(false);
  // Recette 2 (T-15) : pendant le glisser d’une Série, le corps ne défile pas.
  // Sinon le défilement natif d’iOS prend le geste, déplace la feuille et
  // interrompt le responder : la ligne n’est jamais déposée.
  const [isDraggingRow, setIsDraggingRow] = useState(false);
  // Recette du 08/12/2026 (Hermann, i) : verrou de défilement de la liste hôte (Composition) pendant le glisser d'une série variable ;
  // sans hôte (modale, page) : sans effet. Rendu au démontage.
  const rowDragScrollLock = useSwipeScrollLock();
  // Q41 : géométrie des panneaux sans flèche (relevée à la mise en page, jamais estimée).
  // PRE-5 story 2.4 (AD-28) : boîte de chaque cadre dans le contenu défilant.
  const [frameBoxes, setFrameBoxes] = useState<Partial<Record<SheetFrame, FrameBox>>>({});
  // PRE-7 story B.3 (B5) : boîte de la ligne « Changement de côté », relative au cadre Côtés,
  // repère du déroulant de l'Enchainement (toutes plates-formes, arbitrage A3).
  const [sideRowBox, setSideRowBox] = useState<Box | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const viewportHeightRef = useRef(0);
  // PRE-7 (D-448, point 8) : dépliage de « Durée de l'exercice » en attente de défilement.
  const revealSignalsRef = useRef(false);
  // Recette du 19/10 (RC-1) : bas mesuré de la zone de la `Modal` (fenêtre), sinon la hauteur de la fenêtre.
  const scrimRef = useRef<View>(null);
  const [scrimBottom, setScrimBottom] = useState<number | null>(null);
  /**
   * Recette iPhone du 26/11/2026 (après-midi), point B, Hermann : « Le clavier pousse le cadre et la modale vers le haut en un seul
   * mouvement, parfaitement synchronisé avec les tableaux, à l'apparition comme à la disparition » ; « sans rebond du contenu » ; « Tout
   * le contenu de la modale reste visible au-dessus du clavier, autant que possible ». Modale (hors page) : la feuille entière est
   * translatée vers le haut, image par image, sur la position réelle du clavier natif (`useAnimatedKeyboard`, fil UI : même durée,
   * même courbe que le clavier iOS), de la hauteur du clavier et de sa barre, dans la limite de la place libre au-dessus de la feuille
   * (`sheetHeadroom`, haut maximal inchangé). Le reste éventuel (feuille déjà haute) devient une marge de défilement du corps
   * (`contentInset`, sans changement de mise en page), la ligne saisie étant ramenée au-dessus du clavier par la révélation existante.
   * [Réserve de la hauteur du clavier sous les cadres (D-607, `keyboardRoom`), réserve de la barre et course ajoutée par iOS
   * (`automaticallyAdjustKeyboardInsets`) — remplacées pour la modale : trois mouvements de durées et de courbes différentes (feuille
   * qui grandit en 350 ms, clavier, défilement) ; conservées pour la page « Exercice libre ».]
   */
  const animatedKeyboard = useAnimatedKeyboard();
  const sheetHeadroom = useSharedValue(0);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const sheetMaxHeight = windowHeight - insets.top - spacing[24];
  const keyboardLiftBar = SHEET_KEYBOARD_BAR_ENABLED ? KEYBOARD_BAR_SCROLL_RESERVE : 0;
  const keyboardLiftBottomInset = insets.bottom;
  // [Recette iPhone du 27/11/2026 (matin, DEATHBY3) : hauteur du clavier gardée pendant une alerte native (`keyboard.holdForAlert`) —
  // remplacée le 29/11/2026 : plus d'alerte native pour les arrondis (`choiceDialog`), le clavier reste ouvert.]
  const keyboardLiftStyle = useAnimatedStyle(() => {
    const height = animatedKeyboard.height.get();
    if (height <= 0) return { transform: [{ translateY: 0 }] };
    const wanted = height - keyboardLiftBottomInset + keyboardLiftBar * Math.min(1, height / KEYBOARD_BAR_LIFT_RAMP);
    return { transform: [{ translateY: -Math.max(0, Math.min(wanted, sheetHeadroom.get())) }] };
  });
  /**
   * Recette iPhone du 27/11/2026 (matin), « Barre du clavier synchronisée », Hermann : « L'écran se déplace vers le haut en un mouvement
   * saccadé » ; « composition de séance : l'écran saute vers le bas à la fermeture du clavier au lieu de glisser de manière
   * synchronisée. » — le défilement du corps suit, image par image, la même position du clavier que la remontée (`useAnimatedKeyboard`,
   * fil UI) : à l'apparition, la ligne saisie monte pendant l'animation du clavier (plus de second mouvement après) ; à la fermeture, le
   * corps redescend avec le clavier vers son défilement de repos (plus de saut au retrait de la marge). Modale et page, tous formats.
   */
  const bodyAnimatedRef = useAnimatedRef<ScrollView>();
  const glideFrom = useSharedValue(0);
  const glideTo = useSharedValue(0);
  const glideStart = useSharedValue(GLIDE_IDLE);
  const glideEnd = useSharedValue(0);
  useAnimatedReaction(
    () => animatedKeyboard.height.get(),
    (height) => {
      const start = glideStart.get();
      if (start === GLIDE_IDLE) return;
      const end = glideEnd.get();
      if (start === GLIDE_ARMED) {
        // Première image après la demande : départ de la course restante, dans le sens attendu ; sinon (clavier déjà arrivé), rien.
        glideStart.set(Math.abs(end - height) < 1 ? GLIDE_IDLE : height);
        return;
      }
      const progress = keyboardGlideProgress(height, start, end);
      const from = glideFrom.get();
      scrollTo(bodyAnimatedRef, 0, from + (glideTo.get() - from) * progress, false);
      if (progress >= 1) glideStart.set(GLIDE_IDLE);
    },
  );
  const contentHeightRef = useRef(0);
  // Corps : référence ordinaire (révélation, défilements existants) et référence du fil UI (`scrollTo` image par image).
  const bodyRef = useCallback(
    (node: ScrollView | null) => {
      scrollRef.current = node;
      if (node !== null && typeof bodyAnimatedRef === "function") bodyAnimatedRef(node);
    },
    [bodyAnimatedRef],
  );
  /*
   * Recette iPhone du 29/11/2026 (lot 24, KO r26-deathby-progression v3), Hermann : « Fermeture du clavier iOS ; tu écris que c'est
   * imposé, mais cela ne me va pas » ; « La partie basse de l'écran est un mixte de la modale des paramètres coupé, et de l'écran de
   * modification de séance. Trois écrans au total sans aucune cohérence. » — les propositions d'arrondi (durée de série, incrément du
   * Death by, durée de l'exercice) ne sont plus des alertes natives (`Alert.alert` retire le clavier, la feuille redescendait) : une
   * carte de décision est rendue dans la feuille, sur un voile, au-dessus du clavier (`ChoiceDialogCard`). Le champ garde son focus,
   * le clavier et la feuille ne bougent pas. [Alerte native et retenue du clavier (`holdForAlert`, lot 24) — remplacées.]
   */
  const [choiceDialog, setChoiceDialog] = useState<{
    readonly title: string;
    readonly message: string;
    readonly choices: readonly ChoiceDialogChoice[];
    readonly cancel: ChoiceDialogChoice | null;
  } | null>(null);
  const choiceDialogPlaceStyle = useAnimatedStyle(() => ({ paddingBottom: animatedKeyboard.height.get() }));
  // Point B du 26/11/2026 : « Le champ et son cadre grossissent légèrement pendant le focus et la frappe » (`KeyboardFieldGrowContext`).
  const keyboardFieldGrow = useMemo(() => ({ reduceMotion }), [reduceMotion]);

  /**
   * PRE-5 story 2.2 : application d'une saisie au clavier (mise à jour fonctionnelle du
   * Brouillon) ; un changement retire le message d'ajustement, comme `update`.
   */
  /**
   * Décision de Hermann du 09/11/2026 (recette PRE-10, constat d ; arbitrages « À la saisie »,
   * « Inférieur / Supérieur ») : une durée de série qui n'est pas un multiple de la durée des phases du
   * mouvement demande, par une alerte native, l'arrondi au multiple inférieur ou supérieur.
   */
  function askPhaseRounding(entry: PhaseCycleIssues["notMultiple"][number], cycleSeconds: number, variable: boolean) {
    const message = (variable ? t.phaseCycleRoundMessageRow.replace("{n}", String(entry.rank + 1)) : t.phaseCycleRoundMessage)
      .replace("{target}", formatPhraseDuration(entry.targetSeconds))
      .replace("{cycle}", formatPhraseDuration(cycleSeconds));
    const roundTo = (seconds: number) => () =>
      setDraft((current) => (current.variable ? setRowTarget(current, entry.rank, numberTarget(seconds)) : setUniformTarget(current, numberTarget(seconds))));
    // Multiple supérieur au-delà de la borne de la cible (58′55″) : seul l'arrondi inférieur est proposé.
    const choices = [entry.lowerSeconds, entry.upperSeconds].filter((seconds): seconds is number => seconds !== null);
    // Réponse de Hermann du 27/11/2026 (lot 24, « l'arrondi de la durée de série a sûrement le même défaut que celui du Death by. Je le
    // corrige aussi ? » : « oui ») ; recette du 29/11/2026 : carte dans la feuille, clavier gardé (`choiceDialog`).
    setChoiceDialog({
      title: t.phaseCycleRoundTitle,
      message,
      choices: choices.map((seconds) => ({
        label: t.phaseCycleRoundTo.replace("{duration}", formatPhraseDuration(seconds)),
        onPress: () => {
          setChoiceDialog(null);
          roundTo(seconds)();
        },
      })),
      cancel: null,
    });
  }

  /**
   * Recette iPhone du 26/11/2026 (soir, Hermann : « Death by : Incrément par tour d'un exercice qui a un mouvement avec des phases :
   * l'incrément doit être un multiple de la somme des phases (message d'information avec proposition inférieure, supérieure, ou
   * annuler). Ce n'est pas une obligation. ») — même alerte native que l'arrondi de la durée de série, avec « Annuler » (valeur saisie
   * gardée). Le signe (toujours + pour le Death by) n'est pas touché.
   */
  function askIncrementRounding(incrementSeconds: number, cycleSeconds: number | null, max: number) {
    const rounding = incrementCycleRounding(incrementSeconds, cycleSeconds, max);
    if (rounding === null || cycleSeconds === null) return;
    const ft = strings.executionParameters.format;
    const choices = [rounding.lowerSeconds, rounding.upperSeconds].filter((seconds): seconds is number => seconds !== null);
    // Recette iPhone du 27/11/2026 (matin, DEATHBY3, Hermann : « Il ne faut que l'écran reste tel quel pendant le message (le clavier ne
    // disparaît pas). ») ; recette du 29/11/2026 : carte dans la feuille, clavier gardé (`choiceDialog`).
    setChoiceDialog({
      title: ft.incrementCycleTitle,
      message: ft.incrementCycleMessage.replace("{increment}", formatPhraseDuration(incrementSeconds)).replace("{cycle}", formatPhraseDuration(cycleSeconds)),
      choices: choices.map((seconds) => ({
        label: ft.incrementCycleRoundTo.replace("{duration}", formatPhraseDuration(seconds)),
        onPress: () => {
          setChoiceDialog(null);
          setFormatSetting("incrementPerRound", seconds);
        },
      })),
      cancel: { label: ft.incrementCycleKeep, onPress: () => setChoiceDialog(null) },
    });
  }

  function commitKeyboard(apply: (current: ExecutionSheetDraft) => ExecutionSheetDraft) {
    const next = apply(draft);
    // Durée de série saisie : contrôle immédiat de l'arrondi au motif des phases (voir `askPhaseRounding`).
    if (next !== draft) {
      const after = phaseCycleIssues(effectiveParameters(next));
      const previousRows = seriesRowsOf(effectiveParameters(draft));
      const entered = after.notMultiple.find((entry) => {
        const previous = previousRows[entry.rank]?.target;
        return previous?.kind !== "NUMBER" || previous.value !== entry.targetSeconds;
      });
      if (entered !== undefined && after.cycleSeconds !== null) askPhaseRounding(entered, after.cycleSeconds, next.variable);
    }
    // Décision du 06/11/2026 : un nombre de phases réduit au clavier retire la dernière phase comme le
    // − du stepper remplacé (`setWorkPhaseCount`) — même message « Phase supprimée — Annuler » (FR-8).
    if (next !== draft) {
      setAdjustment(
        next.pendingRemoval?.kind === "phase" && next.pendingRemoval !== draft.pendingRemoval
          ? { message: t.phaseRemoved, kind: "phaseRemoval" }
          : null,
      );
    }
    setDraft((current) => apply(current));
  }
  useEffect(() => {
    // D-7 : « Réduire les animations » → feuille en place, sans montée.
    if (closingRef.current) return;
    if (reduceMotion) {
      sheetEntry.stopAnimation();
      sheetEntry.setValue(0);
      scrimOpacity.stopAnimation();
      scrimOpacity.setValue(1);
      return;
    }
    const easing = Easing.out(Easing.cubic);
    const animation = cardMotion
      ? Animated.parallel([
          Animated.timing(sheetEntry, { toValue: 0, duration: CARD_SHEET_MOTION_MS, easing, useNativeDriver: true }),
          Animated.timing(scrimOpacity, { toValue: 1, duration: CARD_SHEET_MOTION_MS, easing, useNativeDriver: true }),
        ])
      : Animated.timing(sheetEntry, {
          toValue: 0,
          duration: SHEET_ENTRY_DURATION_MS,
          easing,
          useNativeDriver: true,
        });
    animation.start();
    return () => animation.stop();
  }, [sheetEntry, scrimOpacity, cardMotion, reduceMotion]);

  /**
   * PRE-9, recette iPhone n° 2 (constat d) : fermeture d'une feuille ouverte depuis une carte — la
   * feuille redescend jusqu'à disparaître et le voile s'efface, à la durée de la montée, puis `done`
   * (`onApply` / `onCancel`). Une seule fermeture ; « Réduire les animations » ou autre présentation :
   * `done` immédiat.
   */
  function closeAnimated(done: () => void) {
    if (!cardMotion || reduceMotion) {
      done();
      return;
    }
    if (closingRef.current) return;
    closingRef.current = true;
    setIsClosing(true);
    sheetEntry.stopAnimation();
    scrimOpacity.stopAnimation();
    const easing = Easing.in(Easing.cubic);
    Animated.parallel([
      Animated.timing(sheetEntry, { toValue: windowHeight, duration: CARD_SHEET_MOTION_MS, easing, useNativeDriver: true }),
      Animated.timing(scrimOpacity, { toValue: 0, duration: CARD_SHEET_MOTION_MS, easing, useNativeDriver: true }),
    ]).start(() => done());
  }

  // Story 3.6 (AD-15, « Ligne disparue ») : après toute transition du Brouillon, une Cellule
  // active ou un Sélecteur de ligne dont la ligne n'existe plus est retiré (règle défensive).
  useEffect(() => {
    dispatchSurface({ type: "rows", rowIds: draft.rowIds });
  }, [draft.rowIds]);
  // PRE-5 story 2.8 (« Phase disparue ») : même règle pour un champ clavier de phase (et le
  // stepper du nombre de phases quand il n'en reste aucune).
  useEffect(() => {
    dispatchSurface({ type: "phases", phaseIds: draft.workPhases.map((phase) => phase.id) });
  }, [draft.workPhases]);

  useEffect(() => {
    if (!adjustment) return;
    const timer = setTimeout(() => setAdjustment(null), TRANSIENT_NOTIFICATION_DURATION_MS);
    return () => clearTimeout(timer);
  }, [adjustment]);

  const effective = effectiveParameters(draft);
  // Décision du 09/11/2026 (constat d) : durée de série inférieure au motif des phases → alerte bloquante.
  const phaseIssues = phaseCycleIssues(effective);
  const phaseBelow = phaseIssues.belowRanks.length > 0;
  const phaseBelowRankSet = new Set(phaseIssues.belowRanks);
  const effectiveFirst = seriesRowsOf(effective)[0] ?? { target: unsetTarget(), pauseSeconds: 0, loadKg: 0 };
  // Décision de Hermann du 16/11/2026 (« La modale ne doit pas fixer la charge à 0,25 kg quand on choisit « Avec », mais un champ avec
  // un trait horizontal et un fond rouge ») : « Avec » sans charge saisie — « — » sur fond rouge (champ commun et cellules), ✓
  // indisponible jusqu'à la saisie. [0,25 kg posé à l'activation — remplacé le 16/11/2026.]
  const loadPending = loadToFill(effective);
  const single = isSingleSeries(draft);
  const bilateral = isBilateral(draft.sideMode);
  const showVariableTable = draft.variable && !single;
  // Demande de Hermann du 04/12/2026 : Variables toujours disponible ; seul un N = 1 imposé par un Circuit (AD-37) le laisse indisponible.
  const variableUnavailable = single && draft.inheritedSeriesCount;
  // Type de série affiché : Variables seulement à N ≥ 2 ; à N = 1, l'état effectif est uniforme (P16).
  const seriesTypeValue: SeriesType = showVariableTable ? "VARIABLE" : "UNIFORM";
  // PRE-5 story 2.4 (FR-2) : avec des phases, Répétitions, À l'échec et Variables sont
  // indisponibles (valeur réelle affichée) ; le domaine refuse d'ailleurs ces transitions.
  const hasWorkPhases = draft.workPhases.length > 0;
  // PRE-9, recette iPhone n° 2 du 31/10/2026 (constat a, Hermann : « Si la durée d'une phase manque
  // dans un exercice, le cadre de l'option phase doit être rouge lorsque le tableau des phases est
  // replié ») : au moins une durée de phase manquante (vide ou 0 s, `hasMissingPhaseDuration`) et
  // tableau replié → ligne « Phases de l'exercice » en rouge (`Row.invalid`). [Remplacé le 31/10/2026,
  // contrôle de la recette n° 2 (cr2-phases-rouge, Hermann : « Seul le cadre du champ du nombre de
  // phases doit être rouge. Pas toute la ligne. ») : cadre rouge de l'option Avec sélectionnée
  // (« n phases », `SegmentedControl` option `invalid`), la ligne reste neutre.]
  // [Remplacé le 31/10/2026, contre-recette n° 3 (cr4-rouge, Hermann : « Tableau de phase déplié et
  // le cadre du Champ « X phases » à une couleur de fond toujours bleue. Ce n'est pas le cadre de la
  // ligne qui doit être rouge mais le cadre du champ. ») : la condition « tableau replié » est
  // retirée — le champ « n phases » est rouge (fond `dangerSurface`, cadre `danger`, sans le violet
  // de la sélection) tant qu'une durée de phase manque, tableau replié ou déplié.]
  const hasMissingPhase = draft.workPhases.some(
    (phase) => !(typeof phase.durationSeconds === "number" && phase.durationSeconds >= WORK_PHASE_LIMITS.durationMin),
  );
  const isPhaseCountIncomplete = hasWorkPhases && hasMissingPhase;
  // PRE-9, recette iPhone n° 2 (constat e) : phases « à vérifier » lues à l'ouverture, encore
  // présentes et renseignées ; ligne « Phases » orange sauf si une durée manque (le rouge prime).
  // [Remplacé le 31/10/2026, contre-recette n° 3 (cr4-verifier) : seul le champ « n phases » est
  // orange, jamais la ligne.]
  const [openingPhasesToVerify] = useState(() => new Set(phasesToVerify ?? []));
  const toVerifyPhaseIds = new Set(
    draft.workPhases
      .filter((phase) => openingPhasesToVerify.has(phase.id) && typeof phase.durationSeconds === "number" && phase.durationSeconds >= WORK_PHASE_LIMITS.durationMin)
      .map((phase) => phase.id),
  );
  const isPhaseCountToVerify = toVerifyPhaseIds.size > 0 && !hasMissingPhase;
  // AD-23 : seule autorité de la Condition d'arrêt, sur l'état effectif.
  const stopCondition = stopConditionOf(effective);
  // FR-21 : en identiques à l'échec, la ligne de cible (Durée ou Répétitions) est masquée.
  // Death by (Formats §12, « Condition d'arrêt Death by ») : ne pas appliquer ce masquage — Nombre de répétitions
  // (objectif de départ) visible à l'échec.
  const deathBySheet = format?.key === "DEATH_BY";
  // D-607 : le Renforcement et le Superset (départ rapide) retrouvent la valeur de la série (répétitions ou durée selon le Mode).
  // Hermann, 11/12/2026 (For time) : « Lorsque je sélectionne séries identiques, la ligne nombre de répétitions / objectif de durée ne
  // doit pas apparaître » — la valeur se saisit dans le Tour 1 du tableau (D-681 (7)). Écran du For time (feuille en place) seulement : la
  // modale ouverte de la composition, sans tableau, garde sa ligne.
  // Hermann, 11/12/2026 (For time, « en boucle : tours » ; buy-in / buy-out à plusieurs mouvements : tours) : ligne « Tours ».
  const seriesTypeLabel = format?.key === "FOR_TIME" && seriesWording === "rounds" ? t.seriesTypeRounds : t.seriesType;
  // Hermann, 17/12/2026 (AMRAP, mouvement en boucle : « supprimer les lignes Rôle […], Objectif de... (déjà dans le tableau), incrément
  // par tour (déjà dans le tableau). Ajouter la ligne cadence dans autres paramètres, en deuxième position ») : AMRAP déplié en place.
  const amrapInline = inlineMode && format?.key === "AMRAP";
  const uniformTargetShown =
    !(inlineMode && format?.key === "FOR_TIME") &&
    !amrapInline &&
    !showVariableTable &&
    // D-688 (D-688 provisoire de la branche documentaire) (2) (Hermann, 14/12/2026) : la ligne « Condition d'arrêt » disparaît ; la Cible commune reste affichée à l'échec (valeur
    // « À l'échec ») et son bouton du clavier porte seul la condition. Départ rapide (Renforcement / À l'échec) : inchangé.
    // [Masquée à l'échec (FR-21), hors Death by — remplacé le 14/12/2026 hors départ rapide.]
    (stopCondition !== "FAILURE" || deathBySheet || quickFormatName === undefined) &&
    (quickFormatName === undefined || quickFormatKey === "STRENGTH" || quickFormatKey === "SUPERSET");
  /*
   * D-607 (D-572 point 7) et D-608 (D-573 point 9), Hermann, 25-26/11/2026 ; Figma « AMRAP — Modale exercice simple, à l’échec »
   * `11260:19348` et « …, durée à l’échec » `11275:19598` : AMRAP à l'échec — la ligne « Nombre de répétitions par tour » (Répétitions)
   * ou « Durée par tour » (Durée) reste affichée, grisée, valeur « — ».
   */
  // [D-688 (1), 14/12/2026 : ligne grisée remplacée par la Cible commune affichée à l'échec (`uniformTargetShown`), modifiable au
  // clavier — sans la ligne « Condition d'arrêt », la ligne grisée ne permettait plus de revenir à l'objectif.]
  // Recette iPhone du 07/11/2026 (Figma « Death by — Modale exercice, standard » `8598:31210` et « …, dans chaque intervalle » `11373:20396` ; référence Formats §12 et §14) : ni Pause après chaque série (remplacée par l'Intervalle), ni Durée de l'exercice (mesurée à
  // l'exécution) ; ligne Séries « Jusqu'à l'échec » pour l'Exercice autonome, absente dans un Circuit porteur.
  // D-608 : un AMRAP seul porte aussi la ligne Rôle (« duration » : durée de l'AMRAP seul) — il n'est pas un membre de Circuit.
  const amrapMemberSheet = format?.key === "AMRAP" && format.rows.includes("role") && !format.rows.includes("duration");
  /*
   * Recette du 17/11/2026 (Hermann : « Temps de repos supprimés en For time : • Pause après chaque série. • Pause de changement de
   * côté. • Repos entre les tours. • Repos entre les séries (mode « À la suite »). • Récupération après un exercice. […] Ces lignes
   * n'apparaissent ni dans les paramètres d'exécution, ni dans le questionnaire, ni dans le récapitulatif du For time. • Les valeurs déjà
   * saisies sont ignorées, sans être effacées ni modifiées dans les autres formats. ») : tout Exercice For time (autonome, ou membre d'un
   * Circuit For time quel que soit son Rôle) — ni Pause, ni Pause entre les côtés, ni Récupération ; valeurs gardées telles quelles.
   * [Pause retirée pour le seul buy-in / buy-out (`forTimeOnceSheet`, recette du 07/11/2026) — remplacé.]
   */
  const forTimeSheet = format?.key === "FOR_TIME";
  const freeSeriesInline = advancedInline || (inlineMode && forTimeSheet);
  // Hermann, 10/12/2026 (For time : « Supprime le tableau en ligne pour les séries fixes et variables ») : For time déplié — ligne
  // « Séries » seule, sans tableau ni « + Ajouter une série » (valeurs saisies sur la carte, tour par tour ; Figma `13685:1528`).
  const forTimeInlineNoTable = inlineMode && forTimeSheet;
  // D-681 : choix Sans / Avec de la pause entre les séries, affiché tout de suite (la carte peut rendre la feuille plus tard).
  // Le tiroir des « Autres paramètres » garde son contenu pendant son mouvement (`DrawerReveal`) : choix lu dans des références à jour.
  const [seriesPauseOn, setSeriesPauseOn] = useState(seriesPause?.on === true);
  const seriesPauseOnRef = useRef(seriesPauseOn);
  seriesPauseOnRef.current = seriesPauseOn;
  const seriesPauseRef = useRef(seriesPause);
  seriesPauseRef.current = seriesPause;
  useEffect(() => {
    setSeriesPauseOn(seriesPause?.on === true);
  }, [seriesPause?.on]);
  const durationRefused = format?.durationRefused === true && draft.mode !== "DURATION";
  // Recette du 17/11/2026 (Hermann, captures de « For time a changer » : « le problème de vérification du mode d'exécution n'est pas réglé. C'est au niveau de la composition de séance que le problème se pose ») : boucle déjà sans Répétitions (séance antérieure) — erreur en rouge, ✓ refusé tant que Répétitions n'est pas choisi.
  const loopWithoutRepetitions = format?.durationRefused === true && draft.mode === "DURATION";
  // D-531 / RM-271 (Hermann, 19/11/2026) : À l'échec (Max) grisé pour un membre de la boucle d'un AMRAP de plusieurs mouvements, message
  // court sous le cadre Exécution ; une valeur déjà à l'échec (séance antérieure) n'est pas changée d'office.
  const failureRefused = format?.failureRefused === true;
  // Règles de Hermann du 14/11/2026 (For time, FT-3, FT-4) : buy-in et buy-out, nombre de séries libre, identiques ou variables —
  // la ligne Séries revient. [Recette du 07/11/2026 (y-format-cadres) : ligne Séries retirée pour le buy-in et le buy-out — remplacé
  // le 14/11/2026 ; la ligne Pause reste retirée.]
  const noSeriesRow = amrapMemberSheet;
  /*
   * D-604 (Hermann, 25/11/2026 ; Formats § 9.7, Figma « … — Modale exercice » des formats) : la modale d'un exercice déjà dans la séance
   * n'affiche que les champs utiles dans son contexte. Exercice d'un format (EMOM, AMRAP, Death by, For time) : Mode, Condition d'arrêt,
   * Rôle (en circuit), Nombre de répétitions, Incrément, Intervalle, Charge, De chaque côté — et Séries pour le seul For time (en buy-in
   * ou buy-out : Nombre de répétitions à la place — remplacé le 29/11/2026 : Séries aussi). Retirés : Phases du mouvement, Cadence, Durée de l'exercice (ou durée maximum),
   * Récupération, Pause (et Pause entre les côtés). Départ rapide (`quickFormatName`) : Charge et De chaque côté seulement. Les valeurs
   * des champs retirés ne changent pas (ni affichées, ni réappliquées au ✓).
   */
  const leanFormat = format !== undefined;
  const quickScope = quickFormatName !== undefined;
  // D-607 / D-608 : réglages rétablis ou ajoutés par format à départ rapide (voir `quickFormatKey`).
  // Hermann, 10/12/2026 (D-676 ; Figma « Format Tabata / 30/30 / HIIT déplié, mouvement déployé » `13703:24378`, `13705:24401`,
  // `13706:24547`, « Mesure du résultat ») : « Résultat mesuré » remplace « Objectif de répétitions », juste avant « Charge ».
  // [« Objectif de répétitions » (D-607 / D-608) — remplacé ; valeur déjà enregistrée conservée, non affichée.]
  const quickResultMeasure = quickScope && quickFormatKey !== undefined && ["TABATA", "INTERVALS_30_30", "HIIT"].includes(quickFormatKey);
  const quickCadence = quickScope && quickFormatKey !== undefined && quickFormatKey !== "UNTIL_FAILURE";
  // Recette iPhone du 29/11/2026 : en séries variables, le tableau porte le nombre de séries (pas de ligne « Nombre de séries »).
  const quickValueRow = quickScope && quickFormatKey === "STRENGTH" && !(quickVariableTable && showVariableTable);
  const quickSeriesTable = quickScope && quickFormatKey === "SUPERSET";
  // D-632 (Hermann, 04/12/2026 ; Figma 13844:24930 et 13844:25132) : Progression — ligne Séries (Identiques | Variables, option
  // sélectionnée à droite) et son tableau ; nombre de séries commun au format (« Nombre de séries ») : ni nombre dans l'option, ni
  // ajout, ni croix, ni déplacement de série ; colonnes Répétitions, Charge, Pause.
  const quickProgression = quickScope && quickFormatKey === "PROGRESSION";
  // D-632 : Progression en séries identiques — une seule ligne « Chaque série » (Répétitions, Charge, Pause), même tableau.
  const progressionUniformTable =
    inlineMode && quickProgression && !showVariableTable && (effective.mode === "DURATION" || effective.mode === "REPETITIONS");
  // Recette iPhone du 30/11/2026 (constat G, Hermann : « Page à l'échec, modale des paramètres d'exécution : - ajouter la ligne du
  // nombre de séries sous la ligne mode - ajouter la ligne de la pause après la série. ») : À l'échec — « Nombre de séries » dans le
  // cadre Exécution, sous Mode ; « Pause après chaque série » dans le cadre Séries. Séries variables : le tableau porte le nombre et
  // la pause (pas de ligne).
  const quickFailureRows = quickScope && quickFormatKey === "UNTIL_FAILURE" && !(quickVariableTable && showVariableTable);
  // Recette iPhone du 29/11/2026 (Hermann : « Exercice Buy In et Buy Out : il fait pouvoir entre un nombre de series, fixes ou
  // variables, cette fonction était existante avant […] paramètres d'exécution : il faut la ligne du nombre de séries (fixes ou
  // variables), et le tableau associé. ») : buy-in et buy-out retrouvent la ligne Séries et son tableau, comme le rôle Tour (règle du
  // 14/11/2026, soir). [D-604 point 2 (25/11/2026) : « Nombre de répétitions à la place de Séries » pour un buy-in ou un buy-out,
  // sans ligne Séries (`forTimeOnce`) — remplacé le 29/11/2026.]
  // Séries variables déjà saisies (séance antérieure) : la ligne et son tableau restent, pour ne pas cacher les répétitions.
  const leanSeriesRow = forTimeSheet || showVariableTable;
  // Recette du 12/12/2026 (Hermann, autres remarques, a : « For Time, Buy In / Buy out : ajouter dans les paramètres du mouvement, sous
  // Mode, une ligne "Nombre de séries / tours" qui détermine le nombre de colonnes du tableau Buy-In / Buy-Out, sa valeur est 1 par
  // défaut ») : intitulé selon D-681 (14) — « Nombre de séries » (un seul mouvement dans le bloc), « Nombre de tours » (plusieurs).
  const forTimeBlockCountRow = forTimeSheet && !quickScope && (formatValue?.role === "BUY_IN" || formatValue?.role === "BUY_OUT");
  const blockCountLabel = seriesWording === "rounds" ? t.roundCountRow : t.seriesCountRow;
  // Recette iPhone du 29/11/2026 (Hermann : « Un exercice libre bird-dog, 12 répétitions, ajouté à un circuit Progression de 3 tours alternés : des répétitions identiques sont ajoutées, mais pas affichées dans la modale. Il manque le tableau des séries variables avec les trois valeurs avec un statut "à vérifier". ») : départ rapide (Progression, Renforcement, À l'échec…) en séries variables — la ligne Séries et
  // son tableau restent, comme dans les formats (`leanSeriesRow`), depuis la Composition seulement (`quickVariableTable` ; l'écran du
  // format porte son propre tableau, D-604). [Superset seul — remplacé le 29/11/2026.]
  const deathBySeriesRow = quickScope
    ? quickSeriesTable || quickProgression || (quickVariableTable && showVariableTable)
    : leanFormat
      ? // D-607 (D-572 point 6) : EMOM — le tableau par série s'affiche sans la ligne Séries (nombre de séries ou de tours réglé par
        // l'écran du format, D-604).
        !deathBySheet && !noSeriesRow && leanSeriesRow && format?.key !== "EMOM"
      : // [Hors D-604 : Death by autonome — ligne Séries « Jusqu'à l'échec » (`seriesUntilFailure`) — remplacé : tout Death by est un format.]
        !noSeriesRow;
  // Décisions de Hermann du 07/11/2026 (EMOM, points A2, A3, A5, A8, B, B9 ; Figma `8795:14588` et `8598:30515`) : EMOM — jamais de Pause (A8 : le repos est le temps restant de l'intervalle) ; Durée de l'exercice hors du
  // cadre Cadence (lecture seule sous l'Intervalle, ou absente) ; Récupération absente en alternance et dans chaque intervalle.
  const emomSheet = format?.key === "EMOM";
  /*
   * Recette iPhone du 07/11/2026 (y-format-cadres, Hermann) : « For time - exercice de type Buy in / Buy out : retirer la ligne Pause
   * après chaque série et la ligne Séries. » ; AMRAP, rôles Tour et Buy-in : « Lignes à retirer […] « Séries » […] « Pause après
   * chaque série » […] « Durée de l'exercice » ». Valeurs conservées dans le Brouillon, sans ligne.
   */
  // Recette iPhone du 26/11/2026 (après-midi, Hermann) : modale du Renforcement en trois cadres — Mode ; Nombre de répétitions, Nombre
  // de séries, Pause, Charge ; De chaque côté, Cadence. La Pause y revient.
  const noPauseRow =
    deathBySheet || emomSheet || noSeriesRow || forTimeSheet || leanFormat || (quickScope && !quickSeriesTable && !quickValueRow && !quickFailureRows);
  const noCadenceDuration = deathBySheet || emomSheet || amrapMemberSheet || leanFormat || quickScope;
  // Recette du 17/11/2026 (For time) : Récupération absente, sa valeur n'est pas réappliquée au ✓ (voir `handleValidate`).
  const recoveryShown = recovery !== undefined && !(format?.rows.includes("noRecovery") ?? false) && !forTimeSheet && !leanFormat && !quickScope;
  // y-format-cadres (07/11/2026, Hermann, maquette `11264:19453`) : AMRAP, rôle Buy-in — « Récupération grisée, à 0 s, non modifiable ».
  const recoveryLocked = format?.key === "AMRAP" && formatValue?.role === "BUY_IN";
  // y-format-cadres (07/11/2026, Hermann) : « EMOM : retirer la colonne Pause du tableau et redistribuer horizontalement les deux
  // colonnes restantes. » (le repos est le temps restant de l'intervalle).
  const tablePause = !emomSheet;
  // Recette du 16/11/2026 (Autres constats a, Hermann : « For Time, paramètre d'exécution : […] Les champs de valeur de la colonne
  // Pause devraient être désactivés, avec un trait horizontal, comme la colonne Charge. ») : tiret gris, sans saisie.
  const tablePauseLocked = format?.key === "FOR_TIME";
  // Q40 : jamais deux surlignages — le tableau n'est pas surligné tant qu'une surface hors
  // tableau est ouverte.
  // PRE-5 story 2.2, D-434 : le clavier d'une cellule (Cible, Pause, Charge) est une surface
  // DU tableau, qui reste sélectionné.
  // Recette iPhone du 26/11/2026 (après-midi), point B, Hermann : « La ligne n'est pas colorée au focus (contraste trop faible avec le
  // champ) » — dans la modale, le tableau n'est plus surligné pendant la saisie d'une de ses cellules (page inchangée).
  const rowKeyboardOpen = openSurface.kind === "keyboard" && keyboardFieldRow(openSurface.field) !== null;
  const tableSelected = isTableSelected && showVariableTable && !isTableFolded && (openSurface.kind === "none" || (pageMode && rowKeyboardOpen));
  // PRE-5 story 2.2 (FR-23) : champ de la charge commune, en identiques effectives avec la charge Avec.
  // Recette iPhone du 10/12/2026 (`keyboardChain.focusLoad`) : charge saisie sur la carte du mouvement, pas dans l'option Avec.
  const loadOnHost = keyboardChain?.focusLoad !== undefined;
  const uniformLoadShown = draft.loadEnabled && !showVariableTable && !loadOnHost;
  // Case Charge du tableau d'une ligne : la charge commune s'y lit aussi quand elle se saisit sur la carte du mouvement (For time, 10/12/2026).
  const uniformLoadCellShown = draft.loadEnabled && !showVariableTable;
  const uniformLoadActive = isOpen({ kind: "keyboard", field: UNIFORM_LOAD_FIELD });
  // Recette du 20/10 (RC-14) : option Avec de la Charge, de 62 si la charge commune (au repos, et
  // le texte saisi pendant le focus) y tient, sinon élargie au strict nécessaire.
  const uniformLoadText = loadPending ? t.unset : formatLoadKg(effectiveFirst.loadKg);
  const uniformLoadWidth = loadOptionWidth(uniformLoadText, ...(uniformLoadEntry === null ? [] : [uniformLoadEntry]));
  const totalEditable = isRequestedTotalEditable(draft);

  // PRE-5 story 2.8 (FR-9, AD-25) : disponibilité du ✓ et résultat avec le libellé par défaut
  // « Phase n ». PRE-7 (A1.1, D-438) : une phase à 0 ou à renseigner n'est plus retirée ; elle
  // rend ✓ indisponible (violation `workPhases` portant son `phaseId`).
  const validation = commitSheetDraft(draft, baseline, defaultPhaseLabel);
  // Indice par ligne signalée (rang 0-indexé) ; sa présence vaut signalement.
  const invalidRows = new Map(
    validation.ok
      ? []
      : validation.violations
          .filter((violation) => violation.field === "target" && violation.seriesNumber)
          .map((violation) => [violation.seriesNumber! - 1, invalidHintFor(violation.code)] as const),
  );
  const uniformTargetViolation =
    !validation.ok && !showVariableTable
      ? // PRE-7 (D-446) : seule la violation `target` marque la Cible commune, indépendante des
        // phases. La violation d'une durée de phase manquante (`phaseId`, D-438) marque sa seule
        // cellule ; une somme des phases hors de 1..3535 (`workPhases` sans `phaseId`, durée du
        // motif) marque les cellules de durée du tableau (`phaseSumOutOfRange`), jamais la Cible.
        validation.violations.find((violation) => violation.field === "target")
      : undefined;
  // PRE-7 (D-446) : somme des phases (durée du motif) hors de 1..3535 — même état invalide qu'une
  // durée manquante, sur toutes les cellules de durée, avec l'indice de la valeur non admise.
  const phaseSumViolation = validation.ok
    ? undefined
    : validation.violations.find((violation) => violation.field === "workPhases" && violation.phaseId === undefined);
  const phaseSumHint = phaseSumViolation ? invalidHintFor(phaseSumViolation.code) : undefined;
  const uniformTargetInvalid = uniformTargetViolation !== undefined;
  const uniformTargetHint = uniformTargetViolation ? invalidHintFor(uniformTargetViolation.code) : undefined;
  // Décision propriétaire D-2 (recette 1) : aucun message « Renseignez … » ; la saisie
  // incomplète reste signalée par le contour figé de la cellule et le ✓ indisponible.

  // Story 3.7 (AC1, AC2, AD-5, FR-14-01, P24) : la forme de la ligne Durée totale se lit
  // dans le domaine — nature du total intrinsèque (`computeIntrinsicDuration`, story 2.1)
  // et disponibilité de l'Inversion (`isRequestedTotalEditable`) ; la Feuille ne calcule
  // ni ne qualifie aucune durée. Montant si la nature en porte un
  // (`hasDurationAmount`) : `exact` (roulette si l'Inversion est disponible, sinon
  // lecture seule), `estimated` (≈, lecture seule), `lowerBound` (≥, mélange calculable,
  // lecture seule) ; aucun montant pour `omitted` et `incomplete` (H10, NFR-06). Recalcul à
  // chaque rendu du Brouillon (AC2). Autre saisie invalide (valeur hors bornes) : ligne
  // conservée avec « — », comportement existant (PRE4-2.1/AC9), aucun montant inventé.
  // D-433 (décision de Hermann du 19/10, AD-28) : la ligne est TOUJOURS affichée, à la même
  // place, en trois états : « Non calculable » quand la configuration seule exclut le calcul,
  // quelles que soient les valeurs (Répétitions sans cadence ; À l'échec en séries identiques ;
  // Mode choisi) — prime sur « — » ; « — » quand des données manquent (Mode non choisi, Cible à renseigner,
  // saisie invalide, ou tableau variable entièrement à l'échec, en attente d'arbitrage) ;
  // sinon la valeur, précédée de son symbole (« ≈ », « ≥ »). Ni formule, ni nature, ni
  // condition de modification changées ; « — » et « Non calculable » ne valent jamais zéro.
  // PRE-7 (R-2, D-446 §4) : en Répétitions, un motif de phases complet rend le total estimable
  // (« ≈ », R × motif) ; « Non calculable » reste réservé aux Répétitions sans motif ni cadence.
  // Un motif dont une durée manque est une donnée manquante (« — »), pas une exclusion.
  const totalNotCalculable =
    effective.mode !== null &&
    ((!isWorkEstimable(effective) && !hasMissingPhaseDuration(effective)) ||
    (effective.series.kind === "UNIFORM" && effective.series.target.kind === "FAILURE"));
  const totalResult = isCalculable(effective) ? computeIntrinsicDuration(effective) : null;
  const totalNature =
    !totalNotCalculable && totalResult !== null && hasDurationAmount(totalResult.kind) ? totalResult.kind : null;
  // PRE-7 (D-448, PH-5) : en Durée, une durée de phase manquante (ou à 0 s, point 6) n'empêche
  // pas le total calculable ; elle garde sa cellule rouge et le ✓ indisponible. Toute autre
  // violation masque le montant (« — »), comme avant.
  const onlyMissingPhaseDurations =
    !validation.ok &&
    effective.mode === "DURATION" &&
    validation.violations.every(
      (violation) => violation.field === "workPhases" && violation.code === "REQUIRED" && violation.phaseId !== undefined,
    );
  const totalSeconds =
    totalNature !== null && (validation.ok || onlyMissingPhaseDurations) ? totalResult?.seconds : undefined;
  // AC8 (AD-5, H8) : montant par le formateur unique ; préfixe `≥ ` du lexique (story 2.2).
  const totalAmount = totalSeconds === undefined ? null : formatPhraseDuration(totalSeconds);
  // D-433 : symbole collé à la valeur, avant elle, dans la même zone (jamais dans le titre).
  const totalText = totalNotCalculable
    ? t.totalNotCalculable
    : totalAmount === null
      ? t.unset
      : totalNature === "lowerBound"
        ? `${strings.shared.durationNature.lowerBoundPrefix}${totalAmount}`
        : totalNature === "estimated"
          ? `${strings.shared.durationNature.estimatedPrefix}${totalAmount}`
          : totalAmount;

  /** Changement venu d'un champ HORS du tableau : le tableau n'est plus sélectionné (Q40). */
  function update(next: ExecutionSheetDraft) {
    setIsTableSelected(false);
    setAdjustment(null);
    setDraft(next);
    // PRE-5 story 2.5 : l'Enchainement n'a plus de surface ; à N = 1 son menu est seulement
    // masqué (Q38, RC-6), le champ ± ouvert (N compris) reste ouvert (T22).
  }

  /**
   * PRE-5 story 2.4 : choix dans un segmenté en ligne hors du tableau (Mode, Condition
   * d'arrêt ; PRE-5 story 2.5 : Changement de côté, Enchainement, Cadence) — appliqué tout
   * de suite ; le tableau est désélectionné (Q40) et la surface ouverte se ferme, comme
   * l'ancien choix en panneau. Re-choisir l'option affichée ne modifie pas le Brouillon : le
   * message « Annuler » d'un retrait reste valable (Q29).
   */
  function chooseInline(
    transition: (base: ExecutionSheetDraft) => ExecutionSheetDraft,
    { keepPhasesTable = false }: { readonly keepPhasesTable?: boolean } = {},
  ) {
    // T10 : un panneau ou un sélecteur ouvert (Android, web : en ligne) se ferme sans
    // appliquer ; le choix touché n'est pas appliqué.
    if (openSurface.kind === "selector") {
      dispatchSurface({ type: "closeAll" });
      return;
    }
    if (!keepPhasesTable) foldPhasesTable();
    // PRE-5 story 2.2 (AD-27) : la saisie en cours est appliquée avant la transition.
    const next = transition(keyboard.flush(draft));
    if (next === draft) setIsTableSelected(false);
    else update(next);
    dispatchSurface({ type: "closeAll" });
  }

  /**
   * Q40 — sélection unique : le tableau devient la seule sélection visible. Toute
   * surface hors tableau ouverte se referme par son mécanisme habituel (sélecteur en
   * ligne démonté avec sa sortie animée, roulette fermée, champ ± rangé) ; sa ligne
   * n'est plus surlignée. Jamais deux surlignages.
   */
  function selectTable() {
    setIsTableSelected(true);
    foldPhasesTable();
    dispatchSurface({ type: "closeAll" });
  }

  /**
   * Recette iPhone du 29/10/2026 (Hermann : « Tableau des phases : […] le refermer (disparition lente
   * et progressive) lorsqu'on active un autre bouton / champ de la modale ») : toute activation d'une
   * commande ou d'un champ HORS des phases (segmentés, valeurs, roues, ±, champs clavier, tableau des
   * séries, chevrons) replie le tableau des phases, comme son chevron : mêmes phases, même nombre ;
   * il disparaît par sa sortie animée existante (révélation inversée par le bas, `SheetMotion`, Q41 :
   * sans fondu ; aucune sous « Réduire les animations »). Le chevron de l'option Avec le redéploie.
   * La ligne « Phases de l'exercice » (Avec, nombre, chevron) et les cellules des phases n'en font pas
   * partie.
   */
  function foldPhasesTable() {
    setIsPhasesFolded(true);
  }

  /** Q40 : action dans le tableau (cellule, glisser, déplacement) — le tableau est sélectionné. */
  function updateInTable(next: ExecutionSheetDraft) {
    update(next);
    selectTable();
  }

  /**
   * Story 3.6 (AD-15, T18, T23, FR-12-05, Q29) : croix de la ligne d'identité `row`.
   * Sans surface ni champ ± ouvert : la ligne est retirée sans confirmation et « Série
   * supprimée — Annuler » s'affiche par le message existant. Sinon, l'appui est un appui
   * extérieur : il range le champ ± sans retirer la ligne (T23 ; un panneau ouvert
   * intercepte l'appui par sa zone extérieure, T10).
   */
  function handleRemove(row: number) {
    setIsTableSelected(true);
    foldPhasesTable();
    if (!removalEnabled(surface)) {
      // L'appui range l'outil ouvert, quel qu'il soit, sans retirer : un champ ± (T23), un
      // Sélecteur ou un segmenté en ligne (Android, web), ou un panneau atteint directement.
      dispatchSurface(surface.open.kind === "stepper" ? { type: "outside" } : { type: "closeAll" });
      return;
    }
    const next = removeRow(draft, draft.rowIds.indexOf(row));
    if (next === draft) return;
    setDraft(next);
    setAdjustment({ message: t.seriesRemoved, kind: "removal" });
  }

  /**
   * D-5 : `Annuler` du message d'ajustement. Story 3.6 (T27, Q29) : pour un retrait, la
   * ligne est restaurée par `undoRemoval` (position, Cible, Pause, identité) ; l'appui ne
   * range rien : la surface est inchangée.
   */
  function handleAdjustmentUndo() {
    if (adjustment === null) return;
    // PRE-5 story 2.2 (AD-27) : la saisie en cours est appliquée d'abord. Si elle change la
    // charge, c'est une modification du Brouillon : elle est appliquée (message retiré) et
    // rien n'est annulé (Q29 : toute transition invalide l'annulation).
    const base = keyboard.flush(draft);
    if (base !== draft) {
      commitKeyboard(() => base);
      return;
    }
    setAdjustment(null);
    // PRE-5 story 2.8 (FR-8) : le retrait d'une phase s'annule de même (`undoRemoval`, Q29).
    setDraft(undoRemoval(draft));
  }

  /**
   * PRE-5 story 2.8 (FR-8, QR-1, AD-27) : croix de la phase d'identité `phaseId`, sur le modèle
   * de `handleRemove`. Sans surface ouverte : `removeWorkPhase` et « Phase supprimée — Annuler ».
   * Sinon l'appui range la surface ouverte sans retirer. PRE-7 (A2.1, D-438) : croix disponible dès
   * deux phases ; à deux, le retrait donne Sans, la Cible étant conservée (D-446), avec
   * le même message annulable (Annuler restitue les deux phases). Sous structure verrouillée : aucun
   * retrait (croix indisponible).
   */
  function handleRemovePhase(phaseId: number) {
    if (structureLocked) return;
    setIsTableSelected(false);
    if (!removalEnabled(surface)) {
      dispatchSurface(surface.open.kind === "stepper" ? { type: "outside" } : { type: "closeAll" });
      return;
    }
    const next = removeWorkPhase(draft, phaseId);
    if (next === draft) return;
    setDraft(next);
    setAdjustment({ message: t.phaseRemoved, kind: "phaseRemoval" });
  }

  // [PRE-5 story 2.8 (FR-4, FR-5, FR-8, D-432) à PRE-7 (A2.1) : `choosePhases` (Sans → Avec, Avec → Sans, réglage du nombre) et
  // `togglePhaseCount` — retirés le 26/11/2026 par D-608 (D-573 point 6) : plus d’option Avec / Sans, nombre de phases fixé.]

  /**
   * Décision du 06/11/2026 : toucher l'option qui porte une valeur saisie au clavier (« n phases »,
   * « n séries … ») ouvre le clavier sur ce champ (saisie en cours appliquée d'abord) ; s'il est déjà
   * ouvert, le clavier se ferme et la valeur est appliquée (RC-4 : toucher la valeur le referme).
   */
  function toggleScalarField(field: SheetScalarField) {
    if (isOpen(scalarSurface(field))) {
      keyboard.close();
      return;
    }
    const base = keyboard.flush(draft);
    if (base !== draft) commitKeyboard(() => base);
    keyboard.focusField(scalarKeyboardField(field));
  }

  /**
   * PRE-5 story 2.8 (FR-4, FR-28) : chevron de l'option Avec — replie ou déploie le tableau des
   * phases sans changer le nombre ni les phases ; la surface ouverte est rangée (T14).
   */
  function togglePhasesTable() {
    setIsTableSelected(false);
    dispatchSurface({ type: "closeAll" });
    setIsPhasesFolded((folded) => !folded);
  }

  /**
   * PRE-5 story 2.2, D-434 : focus d'un champ clavier — une cellule du tableau (Cible, Pause,
   * Charge) sélectionne le tableau, le champ de la charge commune le désélectionne (Q40).
   */
  function focusKeyboardField(field: KeyboardFieldId) {
    setIsTableSelected(keyboardFieldRow(field) !== null);
    // Recette du 29/10/2026 : un champ clavier hors des phases replie leur tableau (le nombre de
    // phases le laisse en place, comme son stepper remplacé le 06/11/2026, `keepPhasesTable`).
    if (keyboardFieldPhase(field) === null && !(field.kind === "scalar" && field.field === "phaseCount")) foldPhasesTable();
    keyboard.onFocus(field);
  }

  /**
   * PRE-5 story 2.2 (FR-23, AC5) : segmenté « Avec | Sans » de la ligne Charge. Avec (passage
   * Sans → Avec) : `setLoadEnabled(true)` (0,25 kg à la première activation, restauration
   * ensuite), tableau déplié s'il était replié. Recette du 19/10 (RC-2) : aucun focus, aucune
   * cellule active ; le clavier ne s'ouvre qu'au toucher d'un champ Charge. Recette du 20/10
   * (RC-14) : en séries identiques effectives, Avec ouvre le clavier dans l'option (focus de la
   * charge commune) ; en variables, RC-2 reste.
   */
  function chooseLoad(choice: LoadChoice) {
    // T10 : panneau ou sélecteur ouvert — fermeture sans appliquer.
    if (openSurface.kind === "selector") {
      dispatchSurface({ type: "closeAll" });
      return;
    }
    foldPhasesTable();
    const enabled = choice === "WITH";
    const activating = enabled && !draft.loadEnabled;
    const next = setLoadEnabled(keyboard.flush(draft), enabled);
    if (activating && showVariableTable && isTableFolded) setIsTableFolded(false);
    if (next === draft) setIsTableSelected(false);
    else update(next);
    dispatchSurface({ type: "closeAll" });
    // Format déplié : charge de la carte du mouvement, tableau des séries de la feuille compris (10/12/2026, tous les formats).
    if (enabled && keyboardChain?.focusLoad !== undefined) keyboardChain.focusLoad();
    else if (enabled && !showVariableTable) keyboard.focusField(UNIFORM_LOAD_FIELD);
  }

  /**
   * Toucher le champ d'une surface (AD-15) : T15, T16, T20, T24, T10 et second toucher
   * (fermeture), selon la surface déjà ouverte (`sheetSurfaceReducer`).
   */
  function toggle(target: SheetSurface, { keepPhasesTable = false }: { readonly keepPhasesTable?: boolean } = {}) {
    // Q40 : tous les champs à surface sont hors du tableau.
    setIsTableSelected(false);
    // Recette du 29/10/2026 : hors du réglage du nombre de phases, le tableau des phases se replie.
    if (!keepPhasesTable) foldPhasesTable();
    dispatchSurface({ type: "touch", surface: target });
  }

  /** Fermeture de la surface ouverte, par sa clé (✓, ✕, toucher extérieur, rappel natif) ; une autre clé est ignorée (T8). */
  function closeSurface(key: number | null) {
    if (key !== null) dispatchSurface({ type: "close", key });
  }

  /**
   * PRE-5 story 2.5 (AC1, FR-15, FR-16) : segmenté « Changement de côté » Avec / Sans.
   * Sans → Avec écrit `RIGHT_LEFT` et recopie la Pause entre les côtés du Profil (P3-10,
   * `setSideMode`) ; Avec re-choisi sur une valeur bilatérale (`RIGHT_LEFT` ou `LEFT_RIGHT`
   * historique) et Sans re-choisi sur `UNILATERAL` laissent le Brouillon inchangé.
   */
  function chooseSide(choice: SideChoice) {
    chooseInline((base) => {
      if (choice === "WITH") {
        return isBilateral(base.sideMode) ? base : setSideMode(base, "RIGHT_LEFT", profileSideRecoverySecondsDefault);
      }
      return base.sideMode === "UNILATERAL" ? base : setSideMode(base, "UNILATERAL", profileSideRecoverySecondsDefault);
    });
  }

  /**
   * PRE-7 story B.3 (B5, D-447) : toucher le déclencheur de l'option Avec ouvre (ou referme) le
   * déroulant de l'Enchainement, `selector(sideOrder)` ; la saisie en cours est appliquée d'abord.
   */
  function toggleSideOrderDropdown() {
    const base = keyboard.flush(draft);
    if (base !== draft) commitKeyboard(() => base);
    toggle(SIDE_ORDER_SELECTOR);
  }

  /**
   * PRE-5 story 2.5 (AC2, FR-17) ; recette du 19/10 (RC-6) ; PRE-7 story B.3 (B5) : choix d'une
   * rangée du déroulant de l'Enchainement — fonction dédiée, puisque `chooseInline` refuse tout
   * choix sous un Sélecteur ouvert (T10), ce qu'est le déroulant lui-même. `setSideOrder`
   * seulement si différent (même choix : Brouillon inchangé, « Annuler » d'un retrait valable,
   * Q29) ; le déroulant se ferme par sa clé.
   */
  /**
   * D-607 (D-572 point 1) : choix dans le menu natif iOS de l'Enchainement — aucun déroulant de la feuille n'est ouvert ; saisie en
   * cours appliquée d'abord, même règle de « même choix » que le déroulant.
   */
  function chooseNativeSideOrder(order: SideOrder) {
    const base = keyboard.flush(draft);
    if (base !== draft) commitKeyboard(() => base);
    if (base.sideOrder === order) setIsTableSelected(false);
    else update(setSideOrder(base, order));
  }

  /**
   * Recette iPhone du 26/11/2026 (soir) : notation choisie dans le menu natif ouvert depuis « Avec » non sélectionné — Avec est
   * activé (`setSideMode`, Pause entre les côtés du Profil, P3-10) avec cette notation ; menu fermé sans choix : rien n'est écrit.
   */
  function chooseNativeSide(order: SideOrder) {
    chooseInline((base) => {
      const withSides = isBilateral(base.sideMode) ? base : setSideMode(base, "RIGHT_LEFT", profileSideRecoverySecondsDefault);
      return withSides.sideOrder === order ? withSides : setSideOrder(withSides, order);
    });
  }

  function chooseSideOrder(order: SideOrder) {
    if (!isOpen(SIDE_ORDER_SELECTOR)) return;
    if (draft.sideOrder === order) setIsTableSelected(false);
    else update(setSideOrder(draft, order));
    closeSurface(openKey);
  }

  /**
   * PRE-5 story 2.5 (AC3, AD-24, FR-30) : segmenté « Cadence ». Autre ne change pas la valeur :
   * il ouvre (ou referme) le ± existant, `stepper(beep)`, sous la ligne. 1 s et Sans
   * (recette du 19/10, RC-10 : 2 s et 5 s ne sont plus des options) écrivent leur valeur par
   * `setCadenceBeep` (si elle diffère) et ferment la surface.
   * [Décision du 06/11/2026 (constat c) : le ± révélé est remplacé par un champ clavier révélé sous la
   * ligne, focalisé (clavier numérique ouvert) ; il disparaît à la sortie du champ. Autre touché de
   * nouveau pendant la saisie ferme le clavier (valeur appliquée).]
   */
  function chooseCadence(option: CadenceOption) {
    if (option !== "OTHER") {
      const seconds = CADENCE_OPTION_SECONDS[option];
      setBeepPending(false);
      chooseInline((base) => (base.cadenceBeepIntervalSeconds === seconds ? base : setCadenceBeep(base, seconds)));
      return;
    }
    // T10 : un panneau ou un sélecteur ouvert se ferme sans ouvrir le ±.
    if (openSurface.kind === "selector") {
      dispatchSurface({ type: "closeAll" });
      return;
    }
    if (isOpen(scalarSurface("beep"))) {
      keyboard.close();
      return;
    }
    setIsTableSelected(false);
    foldPhasesTable();
    // Recette iPhone du 26/11/2026 (après-midi), point C (« même comportement que Charge ») : Autre choisi depuis 1″ ou Sans — champ
    // « Autre » vide (« — »), fond rouge, ✓ indisponible jusqu'à la saisie ; une valeur personnalisée déjà choisie est reprise.
    if (cadenceOptionOf(draft.cadenceBeepIntervalSeconds) !== "OTHER") setBeepPending(true);
    // PRE-5 story 2.2 (AD-27) : la saisie en cours est appliquée d'abord.
    toggleScalarField("beep");
  }

  /**
   * PRE-5 story 2.5 (AC4, AD-28) : chevron de « Durée de l'exercice » — replie ou déplie
   * Compte à rebours et Fin, sans toucher la durée ni son édition (cible distincte de la
   * pastille). Toute surface ouverte est rangée, comme pour le chevron du tableau (T14).
   */
  function toggleDuration() {
    setIsTableSelected(false);
    foldPhasesTable();
    dispatchSurface({ type: "closeAll" });
    // PRE-7 (D-448, point 8) : au dépliage, défilement demandé à la mise en page de la ligne Fin.
    // Lu sur la valeur précédente de l'updater (deux touchers rapides : jamais une fermeture périmée).
    setIsDurationExpanded((expanded) => {
      revealSignalsRef.current = !expanded;
      return !expanded;
    });
  }

  /**
   * PRE-7 (D-448, point 8, recette JA2 du 26/10/2026) : à la mise en page de la ligne Fin qui suit
   * un dépliage de « Durée de l'exercice », le corps défile jusqu'au bas pour que Compte à rebours
   * et Fin soient visibles. Le cadre « Cadence et durée » est le dernier du corps : son bas est le
   * bas du contenu (aucune réserve de panneau, toute surface étant rangée au dépliage). [PRE-9,
   * 01/11/2026 : le bloc Récupération peut le suivre (Exercice de Séance, où Compte à rebours et Fin
   * sont absents) ; le défilement jusqu'au bas garde alors Fin au-dessus de lui.]
   */
  function revealSignals() {
    if (!revealSignalsRef.current) return;
    revealSignalsRef.current = false;
    scrollRef.current?.scrollToEnd({ animated: !reduceMotion });
  }

  /**
   * Story 3.8 (AC5, FR-22-11 ; AD-15 T10, T19) : avec un popover, un panneau ou une roue
   * ouvert, ✓ et ✕ de la Feuille (et le retour système) ne font que fermer cette surface,
   * sans appliquer sa valeur en cours ; VoiceOver compris, l'en-tête restant hors de la zone
   * de toucher extérieur. Renvoie vrai si l'appui a été absorbé.
   */
  function absorbSheetCommand() {
    if (!sheetCommandsAbsorbed(surface)) return false;
    dispatchSurface({ type: "closeAll" });
    return true;
  }

  // Changement de Rôle confirmé malgré la perte de valeurs (voir `handleValidate`).
  const roleLossConfirmed = useRef(false);
  /**
   * Précision de Hermann du 14/11/2026 (soir) : « le for Time a un nombre de tours. Dans la composition de séance si je transforme un exercice Buy In ou Buy Out en un exercice Tour, il doit héritier du nombre de Tours du circuit ». Paramètres et Rôle d'avant le changement de Rôle : chaque choix en repart (revenir au Rôle d'origine retrouve les
   * séries d'origine) ; la perte annoncée au ✓ se mesure sur eux.
   */
  const roleBase = useRef<{ readonly parameters: ExecutionParametersInput; readonly role: CircuitRole } | null>(null);
  function chooseRole(role: CircuitRole) {
    const current = formatValue?.role ?? null;
    const apply = () => {
      if (format?.seriesForRole !== undefined && current !== null && role !== current) {
        if (roleBase.current === null || roleBase.current.role === current) roleBase.current = { parameters: effectiveParameters(draft), role: current };
        const base = roleBase.current;
        const parameters = role === base.role ? base.parameters : format.seriesForRole(role, base.parameters);
        setDraft(openSheetDraft(parameters, { inheritedSeriesCount: role === "TOUR", nextPhaseId: draft.nextPhaseId }));
      }
      setFormatValue((value) => (value === null ? value : { ...value, role }));
    };
    // Recette du 14/11/2026 (Hermann, m6 : « Il faut que le message apparaisse au moment de la suppression pas au moment de la
    // validation des paramètres ») : les valeurs retirées par le Rôle choisi sont annoncées dès ce choix ; Annuler garde le Rôle
    // d'avant, Continuer l'applique (rien n'est redemandé au ✓). [Annonce au ✓ — remplacée.]
    const base = roleBase.current?.parameters ?? effectiveParameters(draft);
    const loss = format?.roleChangeLoss !== undefined && current !== null && role !== current && role !== format.role?.current ? format.roleChangeLoss(role, base) : null;
    if (loss !== null && loss.lost > 0) {
      const formatT = strings.executionParameters.format;
      const fill = (text: string) => text.replace("{role}", formatT.roles[role]).replace("{kept}", String(loss.kept)).replace("{count}", String(loss.lost));
      Alert.alert(formatT.roleLossTitle, fill(loss.lost === 1 ? formatT.roleLossMessageOne : formatT.roleLossMessageMany), [
        { text: formatT.roleLossCancel, style: "cancel" },
        {
          text: formatT.roleLossConfirm,
          style: "destructive",
          onPress: () => {
            roleLossConfirmed.current = true;
            apply();
          },
        },
      ]);
      return;
    }
    apply();
  }
  function handleValidate() {
    if (absorbSheetCommand()) return;
    validateAndApply();
  }

  /** ✓ sans la surface ouverte : règle d'application de la feuille (03/12/2026 : partagée avec le mode en place, D-642). */
  function validateAndApply() {
    // ✓ : une durée restée non multiple du motif (phase modifiée depuis la saisie) demande l'arrondi.
    const pendingRounding = phaseIssues.notMultiple[0];
    if (validation.ok && pendingRounding !== undefined && phaseIssues.cycleSeconds !== null) {
      askPhaseRounding(pendingRounding, phaseIssues.cycleSeconds, draft.variable);
      return;
    }
    // Recette iPhone du 26/11/2026 (après-midi), point C : Cadence « Autre » en attente de sa valeur — ✓ indisponible.
    // Hermann, 10/12/2026 (For time, « Ajoute la distance au Mode ») : For time déplié — les objectifs des tours se saisissent sur la carte
    // (cases rouges « — » à renseigner) ; un Mode choisi sans objectif encore saisi est appliqué, la carte demande les valeurs.
    // Recette du 16/12/2026 (Hermann : « Activer Charge n'affiche pas la ligne charge sous la ligne des objectifs du tableau en
    // colonnes ») : de même, « Avec » sans charge encore saisie est appliqué — les charges des tours se saisissent sur la carte.
    // [Objectif seul admis vide — remplacé.]
    // Hermann, 17/12/2026 (AMRAP : « L'activation de la Charge doit faire apparaître le champ Charge sous le champ objectif ») : AMRAP
    // déplié — même règle, l'objectif et la charge se saisissent au tableau.
    const forTimeTargetsToFill =
      (forTimeInlineNoTable || amrapInline) &&
      !validation.ok &&
      effective.mode !== null &&
      effective.sideMode !== null &&
      validation.violations.every((violation) => (violation.field === "target" || violation.field === "loadKg") && violation.code === "REQUIRED");
    const applicable: ExecutionParameters | null = validation.ok
      ? validation.value
      : forTimeTargetsToFill && effective.mode !== null && effective.sideMode !== null
        ? { ...effective, mode: effective.mode, sideMode: effective.sideMode }
        : null;
    if (applicable !== null && !emomOverflow && !phaseBelow && !formatIncrementMissing && !beepPending) {
      const value = applicable;
      // Décisions de Hermann du 07/11/2026 (EMOM, points A2, A3, A5, A8, B, B9 ; Figma `8795:14588` et `8598:30515`) : Récupération absente (alternance, dans chaque intervalle) — 0 s appliqué.
      const appliedRecovery = recoveryShown && !recoveryLocked ? recoverySeconds : 0;
      const appliedFormat = formatValue;
      // Correction 2 de Hermann du 14/11/2026 (For time, règle 5) : un changement de Rôle qui retire des valeurs est annoncé. [Au ✓
      // — remplacé par l'annonce au choix du Rôle (`chooseRole`, recette m6) ; reste ici le filet d'un Rôle choisi sans elle.]
      const loss =
        format?.roleChangeLoss !== undefined && appliedFormat?.role != null && appliedFormat.role !== format.role?.current
          ? format.roleChangeLoss(appliedFormat.role, roleBase.current?.parameters ?? value)
          : null;
      if (loss !== null && loss.lost > 0 && appliedFormat?.role != null && !roleLossConfirmed.current) {
        const formatT = strings.executionParameters.format;
        const fill = (text: string) =>
          text.replace("{role}", formatT.roles[appliedFormat.role!]).replace("{kept}", String(loss.kept)).replace("{count}", String(loss.lost));
        Alert.alert(formatT.roleLossTitle, fill(loss.lost === 1 ? formatT.roleLossMessageOne : formatT.roleLossMessageMany), [
          { text: formatT.roleLossCancel, style: "cancel" },
          {
            text: formatT.roleLossConfirm,
            style: "destructive",
            onPress: () => {
              roleLossConfirmed.current = true;
              validateAndApply();
            },
          },
        ]);
        return;
      }
      // [Demande du 14/11/2026 (soir) : nombre de séries commun au bloc, pertes des autres exercices annoncées — retiré le
      // 14/11/2026, recette m2 et m3 : « Les exercices de buy in (et de buy out) sont indépendants ».]
      closeAnimated(() => {
        // PRE-9 (01/11/2026, point 2) : Récupération appliquée au brouillon parent avec les paramètres.
        // Recette du 17/11/2026 (Hermann : « Les valeurs déjà saisies sont ignorées, sans être effacées ni modifiées ») : en For time,
        // Récupération ni affichée ni réappliquée — la valeur enregistrée reste telle quelle. [0 s appliqué comme une Récupération
        // absente — remplacé.]
        // D-604 : dans un format, la Récupération n'est ni affichée ni réappliquée — la valeur enregistrée reste telle quelle.
        if (!forTimeSheet && !leanFormat && !quickScope && appliedRecovery !== null) recovery?.onApply(appliedRecovery);
        // Précision du 14/11/2026 (soir), For time : séries déjà ajustées au Rôle choisi (`chooseRole`) — le Rôle est enregistré
        // d'abord, pour que ces séries ne soient pas lues comme un nouveau nombre de séries de l'ancien bloc (`withForTimeSeries`).
        const roleFirst = format !== undefined && appliedFormat !== null && roleBase.current !== null && appliedFormat.role !== format.role?.current;
        // D-607 : intervalles des tours partagés transmis seulement pour un membre de Circuit porteur EMOM.
        const shared = appliedFormat?.sharedIntervals ?? null;
        const applyFormat = (settings: FormatSettings, role: CircuitRole | null) =>
          shared === null ? format?.onApply(settings, role) : format?.onApply(settings, role, shared);
        if (roleFirst) applyFormat(appliedFormat.settings, appliedFormat.role);
        onApply(value);
        // CE-FMT-04 : réglages de Format appliqués après les paramètres (Rôle : replacement dans sa zone).
        if (!roleFirst && format !== undefined && appliedFormat !== null) applyFormat(appliedFormat.settings, appliedFormat.role);
      });
    }
  }

  /**
   * D-642 (Hermann, 03/12/2026 : « Oui, dépliage en place ») : en place, chaque changement du Brouillon, de la Récupération ou des réglages
   * de Format passe par la règle du ✓ (mêmes contrôles, mêmes messages, mêmes appels), sans fermer ni ranger la saisie en cours.
   */
  const inlineFirstRenderRef = useRef(true);
  useEffect(() => {
    if (!inlineMode) return;
    if (inlineFirstRenderRef.current) {
      inlineFirstRenderRef.current = false;
      return;
    }
    validateAndApply();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- appliqué à chaque changement de valeur seulement.
  }, [draft, recoverySeconds, formatValue]);

  function handleCancel() {
    if (absorbSheetCommand()) return;
    closeAnimated(onCancel);
  }

  /**
   * Story 3.7 : Durée de l'exercice demandée → Inversion (`applyRequestedTotal`). Décision du
   * 06/11/2026 (constat c) : appelée à la sortie du champ clavier (au lieu du ✓ de la roue remplacée,
   * qui fermait aussi sa surface). Décision de Hermann du 09/11/2026 (recette PRE-10, d5 : « Mettre le
   * même format de message que pour le phase avec les propositions d'arrondi inférieur et supérieur ») :
   * une durée réalisable s'applique telle quelle ; sinon une alerte native propose les durées
   * réalisables inférieure et supérieure, comme `askPhaseRounding` [remplace l'ajustement automatique
   * au total le plus proche et son message « Durée ajustée à … — Annuler »].
   */
  function applyRequestedTotalSeconds(requestedSeconds: number) {
    setIsTableSelected(false);
    if (!isRequestedTotalEditable(draft)) return;
    const roundings = totalDurationRoundings(effectiveParameters(draft), requestedSeconds, draft.inheritedSeriesCount);
    const applyTotal = (seconds: number) => {
      setDraft((current) => applyRequestedTotal(current, seconds)?.draft ?? current);
      setAdjustment(null);
    };
    if (roundings.exact !== null) {
      applyTotal(roundings.exact.totalSeconds);
      return;
    }
    // Durée au-delà du plafond de saisie (99′59″) : seul l'arrondi inférieur est proposé.
    const choices = [roundings.lower, roundings.upper]
      .filter((choice) => choice !== null && choice.totalSeconds <= WHEEL_TOTAL_DURATION_SECONDS_MAX)
      .map((choice) => choice!.totalSeconds);
    if (choices.length === 0) return;
    // Recette iPhone du 29/11/2026 : carte dans la feuille (`choiceDialog`) au lieu de l'alerte native.
    setChoiceDialog({
      title: t.totalRoundTitle,
      message: t.totalRoundMessage.replace("{total}", formatPhraseDuration(requestedSeconds)),
      choices: choices.map((seconds) => ({
        label: t.phaseCycleRoundTo.replace("{duration}", formatPhraseDuration(seconds)),
        onPress: () => {
          setChoiceDialog(null);
          applyTotal(seconds);
        },
      })),
      cancel: null,
    });
  }

  // Lot 1 Distance : « 400 m » dans l'unité commune de l'exercice (formateur partagé), « — » à renseigner.
  // Unité par série (08/12/2026) : une cellule de série variable passe sa propre unité.
  const distanceLabel = (value: number | null, unit?: DistanceUnit) =>
    value === null || draft.distance === undefined ? t.unset : formatDistanceValue(value, unit ?? draft.distance.unit);
  const targetLabel = effective.mode === "REPETITIONS" ? repetitionsLabel : effective.mode === "DISTANCE" ? distanceLabel : secondsLabel;
  // MAJ 04/11 §4.4 : contrôle EMOM des durées au seuil inclusif, dans la modale comme au récapitulatif.
  const emomOverflowDetail =
    format !== undefined && formatValue !== null && validation.ok
      ? emomOverflowRanks(format, formatValue, (rank) => plannedWorkOfParameters(validation.value, rank), seriesRowsOf(validation.value).length)
      : { ranks: [] as readonly number[], alone: false };
  const emomOverflow = emomOverflowDetail.ranks.length > 0;
  // Recette du 08/11/2026 : valeurs à modifier en fond rouge (cibles des séries en dépassement).
  const emomOverflowRankSet = new Set(emomOverflowDetail.ranks);
  const validateLabel = validation.ok
    ? t.validateAccessibilityLabel
    : `${t.validateAccessibilityLabel}, ${t.validateUnavailableSuffix}`;

  // [Q41 (Hermann, 2026-10-17, E-15) : roues de la Cible commune, de la Durée de l'exercice et de la
  // Récupération dans un panneau sans flèche (`AnchoredPanel`, iOS) ou en ligne (Android, web) —
  // remplacées le 06/11/2026, décision de Hermann (constat c : « Paramètre d'exécution : n'utiliser
  // que le clavier pour entrer les valeurs des champs, plus aucune roulette ou popover » ; « Oui » :
  // tous les champs de la fiche Exercice). Seul le déroulant de l'Enchainement garde son panneau.]

  /** PRE-5 story 2.4 (AD-28) : boîte d'un cadre dans le contenu défilant. */
  function trackFrame(frame: SheetFrame) {
    return (event: LayoutChangeEvent) => {
      const { y, height, width } = event.nativeEvent.layout;
      setFrameBoxes((current) => {
        const known = current[frame];
        return known !== undefined && known.y === y && known.height === height && known.width === width
          ? current
          : { ...current, [frame]: { y, height, width } };
      });
    };
  }

  // Story 3.4 (FR-08-02) ; PRE-5 story 2.4 (FR-21) : la Cible commune n'est saisie que si sa ligne
  // est affichée (masquée à l'échec). PRE-7 (D-446) : aussi avec des phases, la durée de série étant
  // indépendante du motif.
  const uniformTargetEditable = uniformTargetShown && effective.mode !== null;
  // Story 3.7 (AC3, FR-14-02) : Durée de l'exercice modifiable seulement si l'Inversion est
  // disponible (Durée, `identiques`, Cible numérique, N libre) et le montant connu ; sinon lecture seule.
  //
  // Bornes (AC4, FR-14-03, H8) : T(1)..T(99) des paramètres courants, lues dans le domaine
  // (`totalDurationRange`), sans aucun calcul ici. Plafond de 99:59 (`WHEEL_TOTAL_DURATION_SECONDS_MAX`,
  // deux chiffres de minutes) : celui de l'ancienne roue, qui est aussi celui de la saisie « MM:SS » au
  // clavier (quatre chiffres, `cellEntry`). Si T(1) ou le total courant le dépasse, la ligne `exact`
  // reste en lecture seule, annoncée non modifiable ; sinon les bornes sont T(1)..min(T(99), plafond).
  // Décision du 06/11/2026 : saisie au clavier « MM:SS » ; hors bornes, ramenée à la borne (QD-434-3).
  const totalRange = totalEditable && totalSeconds !== undefined ? totalDurationRange(effective) : null;
  const totalBounds =
    totalRange === null ||
    totalSeconds === undefined ||
    totalRange.min > WHEEL_TOTAL_DURATION_SECONDS_MAX ||
    totalSeconds > WHEEL_TOTAL_DURATION_SECONDS_MAX
      ? null
      : { min: totalRange.min, max: Math.min(totalRange.max, WHEEL_TOTAL_DURATION_SECONDS_MAX) };
  const totalEntrySeconds = totalBounds === null ? undefined : totalSeconds;
  // Story 3.7 (AC7, FR-14-05) : une ligne en lecture seule est annoncée d'un seul tenant —
  // libellé, nature (≈ « estimation », ≥ « total prévisionnel partiel »), montant sans
  // symbole, puis « non modifiable » — jamais par un tiret ni par le gris seul (la valeur
  // garde la couleur du texte). Saisie invalide (« — ») : libellé, nature si connue, puis
  // l'annonce dédiée `totalInvalidSpoken`. La ligne modifiable garde l'annonce de son champ.
  const totalNatureSpoken =
    totalNature === "estimated" ? t.totalEstimatedSpoken : totalNature === "lowerBound" ? t.totalLowerBoundSpoken : null;
  // D-433 : la ligne toujours présente annonce aussi « Non calculable » et « — » (données
  // manquantes), jamais un tiret ni zéro.
  const totalSpokenLabel = totalNotCalculable
    ? `${t.exerciseDuration}, ${t.totalNotCalculable}`
    : totalNature === null
      ? `${t.exerciseDuration}, ${t.totalMissingSpoken}`
      : totalEntrySeconds !== undefined
        ? undefined
        : [t.exerciseDuration, totalNatureSpoken, totalAmount === null ? t.totalInvalidSpoken : spokenDurations(totalAmount), totalAmount === null ? null : t.totalReadOnlySpoken]
            .filter((part) => part !== null)
            .join(", ");
  // PRE-5 story 2.5 (AC4, D-409, RM-218, AD-28) : Compte à rebours et Fin — absents pour un
  // Exercice ouvert depuis une Séance (ni lignes ni chevron) ; sinon repliés sous la ligne
  // « Durée de l'exercice », toujours présente (D-433), derrière son chevron.
  const signalsPresent = exerciseSignals === "present";
  const durationDisclosure = signalsPresent;
  const signalsShown = signalsPresent && isDurationExpanded;
  // PRE-5 story 2.5 (AC1) ; recette du 19/10 (RC-6) : Pause entre les côtés visible sous Avec,
  // sans chevron de repli. L'Enchainement, porté par l'option Avec, est masqué à N = 1 (Q38,
  // valeur conservée) : Avec y reprend son libellé.
  // Recette du 17/11/2026 (Hermann : « Temps de repos supprimés en For time : […] Pause de changement de côté ») : en For time, la
  // ligne Pause entre les côtés est absente sous Avec ; `sideRecoverySeconds` reste dans le Brouillon.
  // Recette du 18/11/2026 (emom-9, Hermann : « Le récapitulatif de l'EMOM en répétitions n'affiche plus la ligne « Pause entre les
  // côtés ». La valeur éventuellement saisie reste conservée dans le brouillon, sans effet ») : même principe ; EMOM en Durée inchangé.
  // Recette iPhone du 29/11/2026 (lot 24, constat b, Hermann : « page à l'échec : […] Lorsque c'est bilatéral, ajouter le paramètre de
  // la "Pause au changement de côté" ») : À l'échec, mouvement de chaque côté : ligne Pause entre les côtés dans sa modale.
  // [Interprétation : la modale du mouvement porte ses réglages de côté (De chaque côté) ; la page n'a pas de ligne par mouvement.]
  // Recette du 07/12/2026 (Hermann : « Si le changement de côté est activé, la pause au changement de côté est une variable avec une ligne visible, pourquoi a-t-elle disparu ? ») — régression de D-604 (25/11, commit 7d68c994c) corrigée : « De chaque côté » sur Avec montre toujours sa ligne Pause entre les côtés, dans tous les formats, sauf les deux
  // retraits écrits (For time, 17/11 ; EMOM en Répétitions, 18/11). [`format === undefined && (quickFormatName === undefined ||
  // quickFormatKey === "UNTIL_FAILURE")` (D-604, 25/11, puis lot 24, 29/11) — remplacé : la valeur comptait dans la durée sans ligne.]
  // Hermann, 24/12/2026 (correction du For time, paramètres des mouvements) : « exécution des deux côtés : il manque l'apparition de la pause entre les côtés lorsque "oui" est sélectionné, 1 séries et
  // plusieurs séries. Reprendre ce qui est fait pour l'exercice libre » — tiroir du mouvement d'un For time. [Pas de pause entre les côtés au
  // For time (17/11/2026, spec §4) — remplacé dans ce tiroir ; feuille d'un For time inchangée.]
  const sideSettingsShown = bilateral && (!forTimeSheet || formatDrawer) && !(emomSheet && draft.mode === "REPETITIONS");
  const sideOrderShown = !single;
  // AC3 : tant que la saisie de la Cadence est ouverte (Autre touché), l'option affichée est Autre.
  // [Décision du 06/11/2026 : la valeur se saisit au clavier, dans le champ révélé sous la ligne — remplacé le 26/11/2026 (recette
  // iPhone, après-midi, point C) : la valeur se saisit dans l'option Autre elle-même, comme la Charge dans Avec.]
  const beepFocused = isOpen(scalarSurface("beep"));
  const beepOpen = beepFocused || beepPending;
  const cadenceOption: CadenceOption | null = beepOpen ? "OTHER" : cadenceOptionOf(draft.cadenceBeepIntervalSeconds);
  // Point C : champ clavier porté par l'option Autre sélectionnée (attente, saisie ou valeur personnalisée).
  const beepFieldShown = cadenceOption === "OTHER";
  /**
   * PRE-5 story 2.4 (AD-28) — repère UNIQUE des panneaux, dans les coordonnées du contenu
   * défilant (l'hôte des panneaux, dont les cadres sont les enfants directs) : y du cadre
   * mesuré par `onLayout` + y dans ce cadre. Toute position de panneau passe par elle.
   */
  const anchorTop = (frame: SheetFrame, yInFrame: number) => (frameBoxes[frame]?.y ?? 0) + yInFrame;
  // Place sous le dernier cadre : si le déroulant de l'Enchainement dépasse le bas du contenu, une
  // réserve vide est ajoutée après les cadres, sans déplacer aucune ligne.
  const framesBottom = SHEET_FRAMES.reduce((bottom, frame) => {
    const box = frameBoxes[frame];
    return box === undefined ? bottom : Math.max(bottom, box.y + box.height);
  }, 0);

  /**
   * Décision de Hermann du 06/11/2026 (constat c) — genre de saisie et bornes d'une valeur hors
   * tableau saisie au clavier : celles des roues et des ± remplacés, inchangées. Durées en « MM:SS »
   * (chiffres frappés par la droite, `cellEntry`, comme les tableaux des Formats et les cellules du
   * tableau des séries) ; nombres de séries et de phases et Cible en Répétitions en entier.
   */
  /**
   * Recette iPhone du 07/11/2026 (Hermann : « Paramètres d'exécution : les lignes de texte et champs spécifiques aux formats
   * d'entraînement ne sont pas positionnés dans les cadres conformément à Figma […] Ils doivent être intégrés dans les cadres
   * existants. Par ailleurs la mention du nom du format dans un cadre séparé doit disparaître. ») — Figma « AMRAP — Modale
   * exercice, dans un circuit » `8598:30873`, « … simple, à la cible » `11255:19238`, « For time — Modale exercice, standard »
   * `8598:31560`, « … dans un circuit » `11312:19699`, « EMOM — Modale exercice, standard » `8795:14588`, « Death by — Modale
   * exercice, standard » `8598:31210`, « … dans chaque intervalle » `11373:20396` : Rôle dans le cadre Exécution, sous la
   * Condition d'arrêt ; Incrément et Intervalle dans le cadre Séries, avant la Charge ; Durée de l'exercice (AMRAP), Durée
   * maximum du For time et durée héritée du Circuit à la place de la valeur de « Durée de l'exercice » du cadre Cadence ;
   * nom du Format dans le titre de la feuille. Valeurs saisies au clavier (réponse de Hermann du 06/11 : « 1. Oui »). Les
   * réglages restent locaux jusqu'au ✓ (`format.onApply`). [Cadre séparé « {format} » à steppers ± (`FormatSettingsFrame`)
   * — remplacé.]
   */
  // Hermann, 17/12/2026 (AMRAP déplié, voir `amrapInline`) : ni Rôle (« on ne change plus de rôle à partir des paramètres »), ni
  // Incrément par tour (saisi au tableau, qui le demande s'il manque) ; valeurs inchangées.
  const formatShown = (row: FormatSheetRow) =>
    format !== undefined && formatValue !== null && format.rows.includes(row) && !(amrapInline && (row === "role" || row === "increment"));
  const formatSettings = formatValue?.settings ?? {};
  const formatNumber = (id: string, fallback: number) => (typeof formatSettings[id] === "number" ? (formatSettings[id] as number) : fallback);
  const formatDeathBy = format?.key === "DEATH_BY";
  const formatIncrement = formatNumber("incrementPerRound", formatDeathBy ? 1 : 0);
  const formatIncrementInDuration = (validation.ok ? validation.value.mode : draft.mode) === "DURATION";
  // AMRAP : grisé pour un buy-in (ou buy-out) ou à l'échec ; valeur conservée sans effet (CE-FMT-04).
  const formatIncrementLocked =
    !formatDeathBy &&
    (formatValue?.role === "BUY_IN" ||
      formatValue?.role === "BUY_OUT" ||
      // Recette iPhone du 26/11/2026 (soir) : À l'échec lu aussi sur le brouillon (`stopCondition`), pas seulement sur un brouillon valide —
      // un autre réglage incomplet ne doit pas rendre l'Incrément saisissable. [Seulement si `validation.ok` — étendu.]
      (validation.ok ? stopConditionOf(validation.value) : stopCondition) === "FAILURE");
  // Recette du 16/11/2026 (mp-charge, Hermann : « Incrément : il ne faut pas de valeur par défaut dans la modale ») : Incrément à renseigner.
  const formatIncrementMissing =
    formatShown("increment") &&
    !formatIncrementLocked &&
    // Recette iPhone du 26/11/2026 (après-midi), point D, Hermann (AMRAP) : « ne pas mettre "1 rép." ni "0" pour l'incrément, comme valeur
    // par défaut, mais un trait horizontal et un fond rouge » — AMRAP : Incrément jamais saisi (aucune valeur dans les réglages) à
    // renseigner, quelle que soit l'ouverture (Composition ou page du format). [Seulement si la page du format le demandait
    // (`incrementRequired`) — étendu.]
    // D-622, réponse de Hermann du 02/12/2026 (2) : Death by — incrément absent « vide, rouge, à compléter, comme pour l'AMRAP » (jamais
    // « + 1 » affiché par défaut). [AMRAP seul, ou page du format — étendu le 02/12/2026.]
    (format?.incrementRequired === true || format?.key === "AMRAP" || format?.key === "DEATH_BY") &&
    typeof formatSettings.incrementPerRound !== "number";
  const validateDisabled =
    (!validation.ok || emomOverflow || phaseBelow || formatIncrementMissing || loopWithoutRepetitions || beepPending) && !sheetCommandsAbsorbed(surface);
  /*
   * D-607 (D-572 point 6, D-573 point 1, Hermann, 25-26/11/2026 ; Formats § 9.9, § 9.10) : EMOM — intervalle propre à chaque série (ou
   * tour). Plus d'un tour : colonne Intervalle du tableau par série, à la place de la ligne Intervalle ; « Dans chaque intervalle »,
   * intervalles des tours du Circuit, partagés par ses mouvements (reportés au Circuit au ✓). Un tour, ou séries identiques : ligne
   * Intervalle, qui règle toutes les séries.
   */
  const emomIntervals = format !== undefined && formatValue !== null ? emomSheetIntervals(format, formatValue, Math.max(draft.count, 1)) : null;
  const emomIntervalColumn = emomIntervals !== null && showVariableTable && formatShown("interval");
  const emomIntervalRow = formatShown("interval") && !emomIntervalColumn;
  const formatIntervalSeconds = emomIntervals?.[0] ?? formatNumber("intervalSeconds", 60);
  const setEmomRowInterval = (rank: number, seconds: number) =>
    setFormatValue((current) => (current === null || format === undefined ? current : withEmomSheetInterval(format, current, Math.max(draft.count, 1), rank, seconds)));
  const formatDurationSeconds = formatNumber("durationSeconds", 12 * 60);
  const formatTimeCapSeconds = typeof formatSettings.timeCapSeconds === "number" ? formatSettings.timeCapSeconds : null;
  const setFormatSetting = (id: string, next: number | null) =>
    setFormatValue((current) => {
      if (current === null) return current;
      const { [id]: _previous, ...rest } = current.settings;
      return { ...current, settings: next === null ? rest : { ...rest, [id]: next } };
    });
  const formatIncrementText = (() => {
    if (formatIncrementMissing) return t.unset;
    // Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann (D-607) : « +0 rép. » seulement pour un incrément renseigné. AMRAP
    // grisé (buy-in, À l'échec) sans incrément saisi : « — », sans fond rouge (rien à renseigner).
    if (format?.key === "AMRAP" && typeof formatSettings.incrementPerRound !== "number") return t.unset;
    const magnitude = Math.abs(formatIncrement);
    const unit = formatIncrementInDuration ? formatPhraseDuration(magnitude) : `${magnitude} ${strings.executionParameters.format.repetitionsUnit}`;
    return `${formatIncrement < 0 ? "−" : "+"} ${unit}`;
  })();

  function scalarEntryOf(field: SheetScalarField, base: ExecutionSheetDraft): { readonly kind: "duration" | "integer"; readonly bounds: CellBounds } {
    switch (field) {
      case "formatIncrement":
        // Death by : ≥ + 1 ; AMRAP : magnitude, signe porté par « ± » de la barre du clavier.
        return formatIncrementInDuration
          ? { kind: "duration", bounds: { min: formatDeathBy ? 1 : 0, max: 3600 } }
          : { kind: "integer", bounds: { min: formatDeathBy ? 1 : 0, max: 999 } };
      case "formatInterval":
        return { kind: "duration", bounds: { min: 5, max: 3600 } };
      case "repetitionsGoal":
        return { kind: "integer", bounds: { min: 1, max: 999 } };
      case "formatDuration":
        // Recette du 18/11/2026 (Hermann, amrap-1 : « Durée de l'exercice : la solution refuse une durée inférieure à 1 minute ») : aucune
        // règle n'impose 1 min (FMT-26, registre des Formats : minimum 1 s) — durée strictement positive. [Minimum 60 s — remplacé.]
        return { kind: "duration", bounds: { min: 1, max: 180 * 60 } };
      case "formatTimeCap":
        return { kind: "duration", bounds: { min: 60, max: 180 * 60 } };
      case "phaseCount":
        return { kind: "integer", bounds: PHASE_COUNT_BOUNDS };
      case "count":
        return { kind: "integer", bounds: EXECUTION_BOUNDS.seriesCount };
      case "uniformTarget":
        return effectiveParameters(base).mode === "REPETITIONS"
          ? { kind: "integer", bounds: UNIFORM_REPETITIONS_BOUNDS }
          : { kind: "duration", bounds: UNIFORM_DURATION_BOUNDS };
      case "pause":
        return { kind: "duration", bounds: EXECUTION_BOUNDS.pauseSeconds };
      case "sideRecovery":
        return { kind: "duration", bounds: EXECUTION_BOUNDS.sideRecoverySeconds };
      case "beep":
        return { kind: "duration", bounds: EXECUTION_BOUNDS.cadenceBeepIntervalSeconds };
      case "total":
        return { kind: "duration", bounds: totalBounds ?? { min: 0, max: 0 } };
      case "countdown":
        return { kind: "duration", bounds: EXECUTION_BOUNDS.countdownSeconds };
      case "end":
        return { kind: "duration", bounds: EXECUTION_BOUNDS.endSeconds };
      case "recovery":
        return { kind: "duration", bounds: RECOVERY_BOUNDS };
    }
  }

  /** Décision du 06/11/2026 : valeur courante d'un champ hors tableau, ou `null` (Cible à renseigner ou à l'échec). */
  function scalarValueOf(field: SheetScalarField, base: ExecutionSheetDraft): number | null {
    const first = seriesRowsOf(effectiveParameters(base))[0];
    switch (field) {
      case "formatIncrement":
        // Incrément à renseigner (16/11/2026) : aucune valeur, la première saisie est appliquée même égale au repli.
        return formatIncrementMissing ? null : Math.abs(formatIncrement);
      case "formatInterval":
        return formatIntervalSeconds;
      case "repetitionsGoal":
        return base.repetitionsGoal ?? null;
      case "formatDuration":
        return formatDurationSeconds;
      case "formatTimeCap":
        return formatTimeCapSeconds;
      case "phaseCount":
        return base.workPhases.length;
      case "count":
        return base.count;
      case "uniformTarget":
        return first === undefined ? null : targetNumber(first.target);
      case "pause":
        return first?.pauseSeconds ?? 0;
      case "sideRecovery":
        return base.sideRecoverySeconds;
      case "beep":
        // Point C du 26/11/2026 : Autre en attente — aucune valeur (champ vide), la première saisie est appliquée.
        return beepPending ? null : base.cadenceBeepIntervalSeconds;
      case "total":
        return totalEntrySeconds ?? null;
      case "countdown":
        return base.countdownSeconds;
      case "end":
        return base.endSeconds;
      case "recovery":
        return recoverySeconds;
    }
  }

  /**
   * Décision du 06/11/2026 : sortie d'un champ hors tableau, par les transitions existantes du
   * Brouillon (celles des ± et des roues remplacés). Règles de la saisie au clavier de la Feuille
   * (D-434, QD-434-3 et 4, `cellEntry`) : secondes > 59 reportées, valeur hors bornes ramenée à la
   * borne ; champ vidé → 0 si 0 est permis (Pause, Pause entre les côtés, Cadence, Compte à rebours,
   * Fin, Récupération), Cible commune à renseigner (« — »), nombre de séries ou de phases et Durée de
   * l'exercice inchangés. Valeur inchangée : Brouillon rendu tel quel.
   */
  function applyScalar(base: ExecutionSheetDraft, field: SheetScalarField, text: string): ExecutionSheetDraft {
    // Lot 1 Distance (réponse 2, RM-285) : nombre lu dans l'unité choisie, longueur exacte.
    if (field === "uniformTarget" && effectiveParameters(base).mode === "DISTANCE") {
      const firstRow = seriesRowsOf(effectiveParameters(base))[0];
      const current = firstRow === undefined ? unsetTarget() : firstRow.target;
      return applyDistanceTargetText(base, current, base.distance?.unit ?? "m", text, (next, target, unit) => setDistanceUnit(setUniformTarget(next, target), unit));
    }
    const { kind, bounds } = scalarEntryOf(field, base);
    const value = kind === "duration" ? cellDurationSeconds(text, bounds) : cellIntegerValue(text, bounds);
    if (field === "uniformTarget") {
      if (effectiveParameters(base).mode === null) return base;
      const current = seriesRowsOf(effectiveParameters(base))[0]?.target;
      if (value === null) return current === undefined || current.kind === "UNSET" ? base : setUniformTarget(base, unsetTarget());
      return current?.kind === "NUMBER" && current.value === value ? base : setUniformTarget(base, numberTarget(value));
    }
    // D-607 : objectif de répétitions facultatif — champ vidé : aucun objectif.
    if (field === "repetitionsGoal") return value === (base.repetitionsGoal ?? null) ? base : setRepetitionsGoal(base, value);
    if (value === null || value === scalarValueOf(field, base)) return base;
    switch (field) {
      case "phaseCount":
        return structureLocked ? base : stepWorkPhaseCount(base, value);
      case "count":
        return base.inheritedSeriesCount ? base : setSeriesCount(base, value);
      case "pause":
        // [For time déplié : une pause pour toutes les séries (D-680 (2)) — remplacé par une pause par tour au tableau (D-681).]
        return setUniformPause(base, value);
      case "sideRecovery":
        return setSideRecovery(base, value);
      case "beep":
        return setCadenceBeep(base, value);
      case "countdown":
        return setCountdown(base, value);
      case "end":
        return setEnd(base, value);
      default:
        // Durée de l'exercice et Récupération : hors Brouillon (`applyExternalScalar`).
        return base;
    }
  }

  /**
   * Décision du 06/11/2026 : sortie des deux champs dont la valeur n'est pas une simple transition du
   * Brouillon — Récupération (état de la Feuille, transmis par le ✓) et Durée de l'exercice (Inversion
   * `applyRequestedTotal` et message d'ajustement existants, story 3.7).
   */
  function applyExternalScalar(field: SheetScalarField, text: string) {
    // Recette du 07/11/2026 : réglages de Format, état local de la feuille jusqu'au ✓.
    if (field === "formatIncrement" || field === "formatInterval" || field === "formatDuration" || field === "formatTimeCap") {
      const { kind, bounds } = scalarEntryOf(field, draft);
      const value = kind === "duration" ? cellDurationSeconds(text, bounds) : cellIntegerValue(text, bounds);
      if (field === "formatTimeCap") {
        // Champ vidé : « Aucune » (sans limite).
        setFormatSetting("timeCapSeconds", text.trim() === "" ? null : value);
        return;
      }
      if (value === null) return;
      if (field === "formatIncrement") {
        const changed = value !== scalarValueOf("formatIncrement", draft);
        setFormatSetting("incrementPerRound", formatIncrement < 0 ? -value : value);
        // Recette iPhone du 26/11/2026 (soir, Hermann) : Death by en Durée, mouvement à phases — incrément non multiple de la durée des
        // phases : message d'information (arrondi inférieur, supérieur, ou Annuler qui garde la saisie ; pas d'obligation).
        if (changed && formatDeathBy && formatIncrementInDuration) askIncrementRounding(value, phaseIssues.cycleSeconds, bounds.max);
      } else if (field === "formatInterval" && emomIntervals !== null) {
        // D-607 : la ligne Intervalle règle toutes les séries (ou tous les tours, partagés).
        setFormatValue((current) =>
          current === null || format === undefined ? current : withEmomSheetIntervals(format, current, emomIntervals.map(() => value)),
        );
      } else setFormatSetting(field === "formatInterval" ? "intervalSeconds" : "durationSeconds", value);
      return;
    }
    if (field === "recovery") {
      setRecoverySeconds(cellDurationSeconds(text, RECOVERY_BOUNDS) ?? 0);
      return;
    }
    if (field !== "total" || totalBounds === null) return;
    const seconds = cellDurationSeconds(text, totalBounds);
    if (seconds === null || seconds === totalSeconds) return;
    applyRequestedTotalSeconds(seconds);
  }

  // D-608 (D-573 point 5) : champs du cadre Durée de l’exercice (Durée, Compte à rebours, Fin), placés selon la présentation.
  const durationFields: readonly KeyboardFieldId[] = [
    ...(leanFormat || quickScope
      ? []
      : formatShown("duration")
      ? [scalarKeyboardField("formatDuration")]
      : formatShown("timeCap")
        ? [scalarKeyboardField("formatTimeCap")]
        : !formatShown("inheritedCap") && !noCadenceDuration && totalEntrySeconds !== undefined
          ? [scalarKeyboardField("total")]
          : []),
    ...(signalsShown && !noCadenceDuration ? [scalarKeyboardField("countdown"), scalarKeyboardField("end")] : []),
  ];
  // Décision du 06/11/2026 : champs hors tableau dans l'ordre de la Feuille, parcourus par Précédent /
  // Suivant (`keyboardFieldOrder`) ; la charge commune y garde sa place (cadre Séries).
  const outsideFields: readonly KeyboardFieldId[] = freeDrawer ? [
    // Exercice libre (présentation du 23/12/2026) : ordre des cadres du tiroir, de haut en bas ; mêmes champs qu'avant.
    ...(draft.inheritedSeriesCount || showVariableTable ? [] : [scalarKeyboardField("count")]),
    ...(uniformTargetEditable && !showVariableTable ? [scalarKeyboardField("uniformTarget")] : []),
    ...(uniformLoadShown ? [UNIFORM_LOAD_FIELD] : []),
    ...(showVariableTable || noPauseRow ? [] : [scalarKeyboardField("pause")]),
    ...(sideSettingsShown ? [scalarKeyboardField("sideRecovery")] : []),
    ...(beepFieldShown ? [scalarKeyboardField("beep")] : []),
    ...(hasWorkPhases && !structureLocked ? [scalarKeyboardField("phaseCount")] : []),
    ...(recoveryShown && !recoveryLocked ? [scalarKeyboardField("recovery")] : []),
  ] : [
    // Recette du 30/11/2026 (constat G) : À l'échec — Nombre de séries sous Mode, avant les phases.
    ...(quickFailureRows && !draft.inheritedSeriesCount ? [scalarKeyboardField("count")] : []),
    ...(hasWorkPhases && !structureLocked ? [scalarKeyboardField("phaseCount")] : []),
    ...(draft.inheritedSeriesCount || !deathBySeriesRow ? [] : [scalarKeyboardField("count")]),
    ...(uniformTargetEditable ? [scalarKeyboardField("uniformTarget")] : []),
    // D-632 : Progression en séries identiques — Répétitions puis Pause de la ligne « Chaque série ».
    ...(progressionUniformTable ? [scalarKeyboardField("uniformTarget"), scalarKeyboardField("pause")] : []),
    // Recette du 30/11/2026 (constat c) : exercice libre — Charge sous la valeur de la série, avant la Pause.
    ...(freeFormat && uniformLoadShown ? [UNIFORM_LOAD_FIELD] : []),
    // Renforcement (recette du 26/11/2026 après-midi) : Nombre de séries après le nombre de répétitions.
    ...(quickValueRow && !draft.inheritedSeriesCount ? [scalarKeyboardField("count")] : []),
    ...(showVariableTable || noPauseRow || formatShown("interval") ? [] : [scalarKeyboardField("pause")]),
    ...(formatShown("increment") && !formatIncrementLocked ? [scalarKeyboardField("formatIncrement")] : []),
    ...(emomIntervalRow ? [scalarKeyboardField("formatInterval")] : []),
    ...(uniformLoadShown && !freeFormat ? [UNIFORM_LOAD_FIELD] : []),
    // [For time déplié : champ « Pause entre les séries » (D-680 (2)) — remplacé par Sans / Avec et les pauses du tableau (D-681).]
    ...(sideSettingsShown ? [scalarKeyboardField("sideRecovery")] : []),
    // D-681 : For time déplié — Cadence (Autre / 1’’ / Sans) de l'exercice libre, dans « Autres paramètres ».
    ...(beepFieldShown && (((!leanFormat || quickCadence) && (!quickScope || quickCadence)) || forTimeInlineNoTable || amrapInline) ? [scalarKeyboardField("beep")] : []),
    // Recette du 30/11/2026 (constat d) : exercice libre — Durée de l'exercice sous la Cadence, comme les autres modales.
    // [D-608 (D-573 point 5) : cadre de la Durée de l'exercice avant le dernier cadre — remplacé.]
    ...durationFields,
    ...(recoveryShown && !recoveryLocked ? [scalarKeyboardField("recovery")] : []),
  ];
  // Recette du 27/11/2026 (matin) : géométrie du défilement synchronisé. Modale : haut du corps une fois remontée, déduit de la mise en
  // page (corps dernier enfant de la feuille ancrée en bas, remontée finale `keyboardLiftStyle`) ; page : non translatée, haut mesuré.
  const keyboardGlide: SheetKeyboardGlide = {
    bodyTopAt: (keyboardTop, measuredBodyTop) => {
      if (pageMode) return measuredBodyTop;
      const height = windowHeight - keyboardTop;
      const wanted = height - insets.bottom + keyboardLiftBar * Math.min(1, height / KEYBOARD_BAR_LIFT_RAMP);
      const lift = Math.max(0, Math.min(wanted, sheetMaxHeight - (sheetHeight ?? sheetMaxHeight)));
      return (scrimBottom ?? windowHeight) - insets.bottom - viewportHeightRef.current - lift;
    },
    // Recette du 30/11/2026 (constat B) : page — le bas du corps est à `insets.bottom` du bas de l'écran ; le clavier en recouvre
    // `windowHeight - insets.bottom - keyboardTop`, quel que soit le repère des mesures (écran ou feuille native).
    ...(pageMode
      ? {
          keyboardTopIn: (keyboardTop: number, measuredBodyTop: number) =>
            measuredBodyTop + viewportHeightRef.current - (windowHeight - insets.bottom - keyboardTop),
        }
      : {}),
    restingOffset: (offset) => Math.min(offset, Math.max(0, contentHeightRef.current - viewportHeightRef.current)),
    start: (from, to, endHeight) => {
      glideFrom.set(from);
      glideTo.set(to);
      glideEnd.set(endHeight);
      glideStart.set(GLIDE_ARMED);
    },
    stop: () => glideStart.set(GLIDE_IDLE),
  };
  // PRE-5 story 2.2 (AD-26, AD-27) : hook unique focus / surface / application de la saisie.
  const keyboard = useSheetKeyboard({
    draft,
    surface,
    dispatchSurface,
    commit: commitKeyboard,
    // PRE-5 story 2.8 (D-434) : une durée de phase active ne navigue qu'entre les durées des phases.
    order: keyboardFieldOrder(
      draft,
      !isTableFolded,
      draft.workPhases.length > 0 && !isPhasesFolded,
      openSurface.kind === "keyboard" ? openSurface.field : null,
      outsideFields,
      tablePause && !tablePauseLocked,
      emomIntervalColumn,
      freeDrawer,
    ),
    // Recette du 04/12/2026 (remarques j et o ; ca-visible, ca-precedent, Hermann : « l’appui sur le champ de la récupération fait
    // disparaitre le contenu des paramètres du mouvement » ; « le focus ne se fait pas correctement et l’écran saute ») — cause : en place,
    // le corps de la feuille (ScrollView non défilable, mais défilé par programme) était encore défilé vers le haut pour révéler le
    // champ au-dessus du clavier : son contenu sortait de la carte, pendant que la liste de la Composition défilait aussi. En place, seule
    // la liste de la Composition défile (D-642) : ni révélation ni défilement synchronisé du corps.
    scrollRef: inlineMode ? INLINE_NO_SCROLL : scrollRef,
    reduceMotion,
    ...(inlineMode ? {} : { glide: keyboardGlide }),
    scalars: {
      editText: (field) => {
        const value = scalarValueOf(field, draft);
        if (value === null) return "";
        // Lot 1 Distance : nombre dans l'unité commune, décimales de l'unité.
        if (field === "uniformTarget" && effectiveParameters(draft).mode === "DISTANCE" && draft.distance !== undefined) {
          return distanceInputText(value, draft.distance.unit, decimalSeparator);
        }
        return scalarEntryOf(field, draft).kind === "duration" ? mmssDigitsOf(value) : String(value);
      },
      apply: applyScalar,
      isExternal: (field) =>
        field === "total" ||
        field === "recovery" ||
        field === "formatIncrement" ||
        field === "formatInterval" ||
        field === "formatDuration" ||
        field === "formatTimeCap",
      external: applyExternalScalar,
      // D-607 : intervalle d'une ligne du tableau EMOM (rang de la ligne), état de la feuille jusqu'au ✓.
      rowInterval: {
        editText: (row) => {
          const seconds = emomIntervals?.[draft.rowIds.indexOf(row)];
          return seconds === undefined ? "" : mmssDigitsOf(seconds);
        },
        apply: (row, text) => {
          const rank = draft.rowIds.indexOf(row);
          const seconds = cellDurationSeconds(text, scalarEntryOf("formatInterval", draft).bounds);
          if (rank < 0 || seconds === null || seconds === emomIntervals?.[rank]) return;
          setEmomRowInterval(rank, seconds);
        },
      },
    },
  });
  // Décision du 06/11/2026 : la barre du clavier d'un champ hors tableau suit celle des Formats
  // (`animated` : apparitions, disparitions et états de Précédent / Suivant en fondu lent).
  const activeKeyboardField = keyboard.activeField;
  // Recette iPhone du 10/12/2026 (chaîne du clavier partagée, voir `keyboardChain`) : champs affichés seulement — De chaque côté et
  // Cadence sont sous « Paramètres avancés » fermés.
  const chainFields = keyboardChain === undefined ? [] : outsideFields.filter((field) => !(alignedInline && !advancedOpen && field.kind === "scalar" && (field.field === "sideRecovery" || field.field === "beep")));
  const chainSignature = JSON.stringify(chainFields);
  useEffect(() => {
    keyboardChain?.onFields(JSON.parse(chainSignature) as KeyboardFieldId[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chainSignature]);
  useEffect(() => {
    if (keyboardChain === undefined) return;
    keyboardChain.focusRef.current = keyboard.focusField;
  });
  const chainPrevious = keyboardChain !== undefined && activeKeyboardField !== null ? keyboardChain.step(activeKeyboardField, -1) : null;
  const chainNext = keyboardChain !== undefined && activeKeyboardField !== null ? keyboardChain.step(activeKeyboardField, 1) : null;
  // Lot 1 Distance (conception § 3 ; réponse 2 de Hermann) : unité de la cellule de distance active (en attente, sinon commune) ; chaque
  // appui passe à l'unité suivante du défilement du Profil, appliquée avec le nombre saisi à la validation de la cellule.
  const distanceFieldActive =
    distanceContext !== undefined &&
    effective.mode === "DISTANCE" &&
    draft.distance !== undefined &&
    activeKeyboardField !== null &&
    (activeKeyboardField.kind === "rowTarget" || (activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "uniformTarget"));
  // Unité par série (changement validé par Hermann le 08/12/2026) : le bouton montre l'unité de la cellule en cours de saisie.
  const activeCellUnit = (current: ExecutionSheetDraft): DistanceUnit => {
    if (activeKeyboardField !== null && activeKeyboardField.kind === "rowTarget") {
      const row = current.rows[current.rowIds.indexOf(activeKeyboardField.row)];
      if (row !== undefined) return rowDistanceUnit(row, current);
    }
    return current.distance?.unit ?? "m";
  };
  const shownDistanceUnit = draft.pendingDistanceUnit ?? activeCellUnit(draft);
  const distanceUniformEditText = (next: ExecutionSheetDraft): string => {
    const value = scalarValueOf("uniformTarget", next);
    return value === null || next.distance === undefined ? "" : distanceInputText(value, next.distance.unit, decimalSeparator);
  };
  /** Texte d'édition de la Cible commune d'un Brouillon (vide : à l'échec ou à renseigner). */
  const uniformTargetEditTextOf = (next: ExecutionSheetDraft): string => {
    const value = scalarValueOf("uniformTarget", next);
    if (value === null) return "";
    if (effectiveParameters(next).mode === "DISTANCE" && next.distance !== undefined) return distanceInputText(value, next.distance.unit, decimalSeparator);
    return scalarEntryOf("uniformTarget", next).kind === "duration" ? mmssDigitsOf(value) : String(value);
  };
  const distanceUnitButton = distanceFieldActive
    ? {
        label: shownDistanceUnit,
        accessibilityLabel: t.distance.unitSpoken.replace("{unit}", shownDistanceUnit),
        // Recette du 08/12/2026 (Hermann : « le bouton permet alors de changer d'unité dans ce système, sans voir les unités de l'autre
        // système ») : bascule dans le système de l'unité de la cellule. Même jour (autres remarques, a : « la valeur doit être convertie
        // dans l'unité choisie ») : la valeur tapée est validée, puis affichée convertie dans la nouvelle unité (`setDistanceCellUnit`).
        // [Unité en attente, nombre tapé gardé tel quel — remplacé.]
        onPress: () => {
          const field = activeKeyboardField;
          if (field === null) return;
          const row = field.kind === "rowTarget" ? field.row : null;
          const unit = toggledUnit(systemOfUnit(shownDistanceUnit), shownDistanceUnit);
          keyboard.replaceActiveValue(
            (applied) => setDistanceCellUnit(applied, row === null ? null : applied.rowIds.indexOf(row), unit),
            (next) => (row === null ? distanceUniformEditText(next) : rowTargetEditText(next, row)),
          );
        },
        // Appui long : système métrique ou impérial ; la longueur de la cellule est convertie (unité la plus lisible du système).
        systems: (["METRIC", "IMPERIAL"] as const).map((system) => ({
          key: system,
          label: t.distance.systems[system],
          selected: systemOfUnit(shownDistanceUnit) === system,
          onSelect: () => {
            const field = activeKeyboardField;
            if (field === null) return;
            const row = field.kind === "rowTarget" ? field.row : null;
            keyboard.replaceActiveValue(
              (applied) => convertDistanceCellToSystem(applied, row === null ? null : applied.rowIds.indexOf(row), system),
              (next) => (row === null ? distanceUniformEditText(next) : rowTargetEditText(next, row)),
            );
          },
        })),
      }
    : null;
  /*
   * Recette du 11/12/2026 (Hermann, autres remarques, b) : barre de saisie des objectifs — bouton d'unité au premier emplacement ; un
   * appui court ouvre la liste des unités sur 4 boutons (m / km, ou yd / mi, du système courant, puis Répétitions et Durée) ; un choix
   * change l'unité (Mode, ou unité de distance de la cellule, valeur convertie) et rétablit la barre. Appui long en Distance : système,
   * inchangé. [Bouton d'unité en Distance seulement, toucher m ↔ km — remplacé.]
   */
  const targetFieldActive =
    activeKeyboardField !== null &&
    (activeKeyboardField.kind === "rowTarget" || (activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "uniformTarget"));
  const activeTargetText = (next: ExecutionSheetDraft): string => {
    const field = activeKeyboardField;
    if (field !== null && field.kind === "rowTarget") return rowTargetEditText(next, field.row);
    return uniformTargetEditTextOf(next);
  };
  const keyboardSystem: DistanceUnitSystem =
    effective.mode === "DISTANCE" && draft.distance !== undefined ? systemOfUnit(shownDistanceUnit) : (distanceContext?.unitSystem ?? "METRIC");
  const [smallUnit, largeUnit]: readonly [DistanceUnit, DistanceUnit] = keyboardSystem === "METRIC" ? ["m", "km"] : ["yd", "mi"];
  const pickKeyboardMode = (mode: ExecutionMode) => {
    if (mode === draft.mode || modeRefused?.(mode) === true) return;
    keyboard.replaceActiveValue(
      (applied) => (distanceContext === undefined ? setMode(applied, mode) : setModeWithDistance(applied, mode, smallestUnit(distanceContext.unitSystem))),
      activeTargetText,
    );
  };
  const pickKeyboardDistanceUnit = (unit: DistanceUnit) => {
    const field = activeKeyboardField;
    if (field === null) return;
    if (distanceFieldActive) {
      const row = field.kind === "rowTarget" ? field.row : null;
      keyboard.replaceActiveValue(
        (applied) => setDistanceCellUnit(applied, row === null ? null : applied.rowIds.indexOf(row), unit),
        (next) => (row === null ? distanceUniformEditText(next) : rowTargetEditText(next, row)),
      );
      return;
    }
    if (modeRefused?.("DISTANCE") === true) return;
    keyboard.replaceActiveValue((applied) => setModeWithDistance(applied, "DISTANCE", unit), activeTargetText);
  };
  const keyboardUnitMenu =
    targetFieldActive && !(quickScope && !quickFormatUnitOpen && !quickValueRow && !quickFailureRows)
      ? {
          label: effective.mode === "DISTANCE" ? shownDistanceUnit : effective.mode === "DURATION" ? strings.executionParameters.sheet.keyboardBar.duration : strings.executionParameters.sheet.keyboardBar.repetitions,
          accessibilityLabel: distanceFieldActive ? (distanceUnitButton?.accessibilityLabel ?? "") : strings.executionParameters.sheet.keyboardBar.unitSpoken.replace("{unit}", effective.mode === "DURATION" ? strings.executionParameters.sheet.keyboardBar.duration : strings.executionParameters.sheet.keyboardBar.repetitions),
          choices: [
            ...[smallUnit, largeUnit].map((unit) => ({
              key: unit,
              label: unit,
              selected: distanceFieldActive && shownDistanceUnit === unit,
              enabled: distanceContext !== undefined,
              onPick: () => pickKeyboardDistanceUnit(unit),
            })),
            { key: "REPETITIONS", label: strings.executionParameters.sheet.keyboardBar.repetitions, selected: effective.mode === "REPETITIONS", enabled: true, onPick: () => pickKeyboardMode("REPETITIONS") },
            { key: "DURATION", label: strings.executionParameters.sheet.keyboardBar.duration, selected: effective.mode === "DURATION", enabled: !durationRefused, onPick: () => pickKeyboardMode("DURATION") },
          ],
          ...(distanceFieldActive && distanceUnitButton?.systems !== undefined ? { systems: distanceUnitButton.systems } : {}),
        }
      : null;
  /**
   * Recette iPhone du 08/12/2026 (Hermann, autres remarques, c : « clavier du tableau des séries fixes : le bouton "à l'échec" doit être
   * présenté aussi ») : Cible commune du tableau des séries identiques (exercice libre déplié, où la case reste affichée à l'échec) en
   * saisie — même bouton que les séries variables ; il bascule la Condition d'arrêt (`setStopCondition`), là où elle est modifiable (ni
   * imposée, ni refusée, ni For time).
   * D-688 (1) et (2) (Hermann, 14/12/2026) : la ligne « Condition d'arrêt » disparaît ; ce bouton la remplace partout où la Cible commune
   * est saisie (feuille, AMRAP, exercice libre déplié), et vaut pour toutes les séries. [Exercice libre déplié seulement — remplacé.]
   */
  const uniformFailureAllowed =
    !showVariableTable &&
    !(quickScope || forTimeSheet) &&
    !format?.rows.includes("stopImposed") &&
    !format?.rows.includes("stopTarget") &&
    !failureRefused;
  // D-688 (D-637 (2a), Hermann, 14/12/2026) : cases Cible des séries variables — même règle que la Cible commune : « À l'échec » présent
  // en exercice libre et en AMRAP (boucle de plusieurs mouvements comprise, D-607 point 7), absent en For time, EMOM et Death by
  // (condition imposée). Départ rapide (Progression, Renforcement / À l'échec) inchangé. [Présent pour toute case Cible — remplacé.]
  const cellFailureAllowed = !forTimeSheet && !format?.rows.includes("stopImposed") && !format?.rows.includes("stopTarget");
  const uniformFailureButton =
    uniformFailureAllowed && activeKeyboardField !== null && activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "uniformTarget"
      ? {
          selected: effectiveFirst.target.kind === "FAILURE",
          onPress: () =>
            keyboard.replaceActiveValue(
              (applied) => setStopCondition(applied, seriesRowsOf(effectiveParameters(applied))[0]?.target.kind === "FAILURE" ? "TARGET" : "FAILURE"),
              (next) => uniformTargetEditTextOf(next),
            ),
        }
      : null;
  const outsideKeyboardActive =
    activeKeyboardField !== null &&
    (activeKeyboardField.kind === "scalar" || (activeKeyboardField.kind === "load" && activeKeyboardField.row === "uniform"));
  // Mode de la barre gardé après la sortie du champ (la barre reste montée jusqu'à keyboardWillHide) ;
  // état ajusté pendant le rendu. Un changement de mode remonte la barre (`key`), jamais d'animation
  // sur des vues démontées.
  const [barAnimated, setBarAnimated] = useState(false);
  if (activeKeyboardField !== null && barAnimated !== outsideKeyboardActive) setBarAnimated(outsideKeyboardActive);

  /**
   * Décision de Hermann du 06/11/2026 (constat c) — valeur numérique hors tableau saisie au clavier
   * numérique dans sa pastille, à la place de la pastille qui ouvrait une roue ou un ± (`RevealStepper`,
   * `ValuePill`). Champ clavier de la Feuille (`KeyboardField`, D-434 : celui des cellules du tableau
   * des séries et de la charge commune, mêmes règles de composition `cellEntry` que les cases des
   * tableaux des Formats) au gabarit de la pastille de valeur : « MM:SS » en saisie (« 00:00 » atténué
   * tant que rien n'est tapé), première frappe qui remplace, barre Précédent / Suivant / Fermer. Fond
   * rouge d'une valeur à renseigner, orange d'un défaut du Profil (PRE-9, point 2), `#EAEAFF` en saisie.
   * Identifiants : `testID` (pastille), `${testID}-value`, `${testID}-input`.
   */
  const scalarField = (
    field: SheetScalarField,
    {
      display,
      accessibilityLabel,
      invalid = false,
      invalidHint,
      profileDefault = false,
      pendingOptional = false,
      inTable = false,
      inFrame = false,
      testID,
    }: {
      readonly display: string;
      /** Exercice libre (présentation du 23/12/2026) : valeur dans un cadre de 76, à la place du stepper dessiné (même champ). */
      readonly inFrame?: boolean;
      /** Cellule d'un tableau des séries au rendu du format déplié (`formatLook`) : cadre de cellule, sans la largeur de la pastille. */
      readonly inTable?: boolean;
      readonly accessibilityLabel: string;
      readonly invalid?: boolean;
      readonly invalidHint?: string;
      readonly profileDefault?: boolean;
      /** Recette du 04/12/2026 (Hermann, point 3) : valeur facultative non saisie — trait sur fond orange, ne bloque rien. */
      readonly pendingOptional?: boolean;
      readonly testID: string;
    },
  ) => {
    const keyboardField = scalarKeyboardField(field);
    return (
      <View style={inTable ? styles.formatTableCellSlot : inFrame ? styles.freeFrameValueSlot : [styles.stepperFrame, compactStepperFrame, { width: STEPPER_WIDTH }]} testID={`${testID}-frame`}>
        <KeyboardField
          mode={
            field === "uniformTarget" && effective.mode === "DISTANCE" ? "cellDecimal" : scalarEntryOf(field, draft).kind === "duration" ? "cellDuration" : "cellInteger"
          }
          displayValue={display}
          spokenDisplayValue={spokenValue(display)}
          editText={keyboard.editText(keyboardField)}
          active={isOpen(scalarSurface(field))}
          onFocus={() => focusKeyboardField(keyboardField)}
          onBlur={() => keyboard.onBlur(keyboardField)}
          onChangeText={(text) => keyboard.onChangeText(keyboardField, text)}
          inputRef={keyboard.register(keyboardField, SHEET_ROW_MIN_HEIGHT)}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={invalid ? invalidHint : profileDefault ? t.profileDefaultHint : undefined}
          invalid={invalid}
          toVerify={profileDefault || pendingOptional}
          hitSlop={VALUE_PILL_HIT_SLOP}
          // Recette iPhone du 07/12/2026 (Hermann : « laisser suffisamment de largeur à ce champ pour accueillir 1500 m ») : exercice libre
          // déplié — la valeur peut déborder de sa colonne de 60 de part et d'autre (80), centrée.
          style={inTable ? [styles.formatTableCell, freeSeriesInline ? styles.figmaCell : null] : inFrame ? [styles.valuePill, styles.freeStepperField] : frameless ? [styles.valuePill, { minHeight: COMPACT_PILL_HEIGHT, paddingVertical: 0 }, tintedField] : styles.valuePill}
          valueStyle={inTable ? tableCellValueStyle : inFrame ? styles.freeStepperValue : styles.valuePillText}
          entryGeneration={keyboard.entryGeneration}
          // Recette du 08/12/2026 (autres remarques, b et c) : Cible commune à l'échec — « À l'échec » affiché aussitôt, clavier ouvert.
          {...(field === "uniformTarget" && effectiveFirst.target.kind === "FAILURE" ? { focusedEmptyDisplay: t.failureTarget } : {})}
          testID={testID}
        />
      </View>
    );
  };

  // Recette du 07/11/2026 — lignes de Format dans les cadres existants (voir `formatShown`).
  const formatT = strings.executionParameters.format;
  const roleContext = format?.role;
  // Hermann, 10/12/2026 (For time : « Retire la ligne Rôle (on ne change pas le rôle de l'exercice) ») : For time déplié, sans ligne Rôle
  // (le rôle se lit au bloc de la carte : Buy-in, Mouvements, Buy-out). Valeur inchangée.
  const formatRoleRow =
    formatShown("role") && !forTimeInlineNoTable && roleContext !== undefined && formatValue !== null && formatValue.role !== null ? (
      <>
        <Separator />
        {/* Recette du 07/12/2026 (Hermann) : « For Time : supprimer le texte " Dernier exercice de la boucle..."
            lorsqu'il apparaît, quel que soit le format. » — l'indication sous la ligne Rôle est retirée ;
            l'option Tour indisponible reste grisée (gardes inchangées). */}
        <Row
          label={formatT.role}
          testID="execution-sheet-format-role-row"
        >
          <SegmentedControl<CircuitRole>
            variant="inline"
            optionWidth={EXECUTION_OPTION_WIDTH}
            options={roleContext.admitted.map((option) => ({
              value: option,
              label: formatT.roles[option],
              disabled: !roleContext.available.includes(option),
            }))}
            value={formatValue.role}
            onChange={chooseRole}
            accessibilityLabel={formatT.role}
            testID="execution-sheet-format-role-control"
          />
        </Row>
      </>
    ) : null;
  // D-604 : lignes au-dessus des lignes de format dans le cadre Séries (sinon, pas de séparateur de tête).
  const seriesLeadRows =
    deathBySeriesRow ||
    (uniformTargetShown && effective.mode !== null) ||
    (!showVariableTable && !noPauseRow && !formatShown("interval"));
  const formatSeriesRows = (
    <>
      {formatShown("increment") ? (
        <>
          {seriesLeadRows ? <Separator /> : null}
          <Row
            label={formatDeathBy ? formatT.incrementPerInterval : formatT.incrementPerRound}
            // Recette iPhone du 26/11/2026 (soir, Hermann, AMRAP : « Sélection "à l'échec" dans le tableau : "incrément par tour" dans la
            // modale doit être grisé ») : ligne non pertinente — titre grisé comme sa valeur « — » (`formatLockedLabel`, D-607 / D-608).
            {...(formatIncrementLocked
              ? { labelNode: <Text style={[styles.label, styles.formatLockedLabel]} testID="execution-sheet-format-increment-label">{formatT.incrementPerRound}</Text> }
              : {})}
            testID="execution-sheet-format-increment-row"
          >
            {formatIncrementLocked ? (
              <View style={[styles.stepperFrame, compactStepperFrame, { width: STEPPER_WIDTH }]}>
                <Text style={[styles.valuePillText, styles.formatLockedValue]} testID="execution-sheet-format-increment">
                  {formatIncrementText}
                </Text>
              </View>
            ) : (
              scalarField("formatIncrement", {
                display: formatIncrementText,
                invalid: formatIncrementMissing,
                invalidHint: formatIncrementMissing ? t.invalidHint : undefined,
                accessibilityLabel: formatDeathBy ? formatT.incrementPerInterval : formatT.incrementPerRound,
                testID: "execution-sheet-format-increment",
              })
            )}
          </Row>
        </>
      ) : null}
      {emomIntervalRow ? (
        <>
          {seriesLeadRows || formatShown("increment") ? <Separator /> : null}
          <Row
            label={formatT.interval}
            // [Message du dépassement sous la ligne Intervalle — déplacé sous l'en-tête le 08/11/2026 (recette, Autres constats).]
            testID="execution-sheet-format-interval-row"
          >
            {scalarField("formatInterval", {
              display: formatPhraseDuration(formatIntervalSeconds),
              accessibilityLabel: formatT.interval,
              invalid: emomOverflow,
              testID: "execution-sheet-format-interval",
            })}
          </Row>
        </>
      ) : null}
      {formatShown("durationReadOnly") && !leanFormat ? (
        <>
          <Separator />
          {/* Décisions de Hermann du 07/11/2026 (EMOM, points A2, A3, A5, A8, B, B9 ; Figma `8795:14588` et `8598:30515`) : Durée de l'exercice en lecture seule, N × intervalle, placée sous l'Intervalle. */}
          <Row
            label={t.exerciseDuration}
            // Figma « EMOM — Modale exercice, en alternance » `11856:24719` : « Déplier — Durée et signaux » conservé.
            labelAccessory={
              durationDisclosure ? (
                <DisclosureControl
                  expanded={isDurationExpanded}
                  onPress={toggleDuration}
                  framed={false}
                  accessibilityLabel={isDurationExpanded ? t.hideExerciseSignals : t.showExerciseSignals}
                  testID="execution-sheet-duration-disclosure"
                />
              ) : null
            }
            testID="execution-sheet-format-duration-readonly-row"
          >
            <Text style={styles.staticValue} testID="execution-sheet-format-duration-readonly">
              {formatPhraseDuration(emomIntervals !== null ? emomIntervals.reduce((total, seconds) => total + seconds, 0) : Math.max(draft.count, 1) * formatIntervalSeconds)}
            </Text>
          </Row>
        </>
      ) : null}
    </>
  );
  const formatDurationRow = formatShown("duration") ? (
    <Row label={t.exerciseDuration} testID="execution-sheet-format-duration-row">
      {scalarField("formatDuration", {
        display: formatPhraseDuration(formatDurationSeconds),
        accessibilityLabel: t.exerciseDuration,
        testID: "execution-sheet-format-duration",
      })}
    </Row>
  ) : formatShown("timeCap") ? (
    <Row label={formatT.timeCap} testID="execution-sheet-format-time-cap-row">
      {scalarField("formatTimeCap", {
        display: formatTimeCapSeconds === null ? formatT.noCap : formatPhraseDuration(formatTimeCapSeconds),
        accessibilityLabel: formatT.timeCap,
        testID: "execution-sheet-format-time-cap",
      })}
    </Row>
  ) : formatShown("inheritedCap") ? (
    <Row label={t.exerciseDuration} testID="execution-sheet-format-inherited-cap-row">
      <View style={[styles.stepperFrame, compactStepperFrame, { width: STEPPER_WIDTH }]}>
        <Text style={[styles.valuePillText, styles.formatLockedValue]} testID="execution-sheet-format-inherited-cap">
          {format?.inheritedCapText ?? formatT.noLimit}
        </Text>
      </View>
    </Row>
  ) : null;

  /**
   * Décision du 06/11/2026 (constat c) : propriétés clavier d'un nombre porté par une option de
   * segmenté (nombre de séries, nombre de phases), comme la charge commune (RC-14).
   */
  const segmentEntry = (field: SheetScalarField): SegmentCountEntry => {
    const keyboardField = scalarKeyboardField(field);
    return {
      editText: keyboard.editText(keyboardField),
      active: isOpen(scalarSurface(field)),
      onFocus: () => focusKeyboardField(keyboardField),
      onBlur: () => keyboard.onBlur(keyboardField),
      onChangeText: (text) => keyboard.onChangeText(keyboardField, text),
      inputRef: keyboard.register(keyboardField, SHEET_ROW_MIN_HEIGHT),
      entryGeneration: keyboard.entryGeneration,
    };
  };

  // PRE-5 story 2.4 (AC3, FR-27, R-01) : Mode en segmenté `inline`, « Répétitions | Durée »
  // (PR-01, Figma `8328:38193`) ; `null` : aucun segment sélectionné. PRE-7 (D-446) :
  // Répétitions reste disponible avec des phases (durées toujours en secondes).
  // Lot 1 Distance / GPS (D-656, D-658 ; CE-DIST-01, Figma « Exercice libre déplié — Distance, mesure GPS » `13885:25006`) : option
  // « Distance » en tête (ordre de « … Durée, mesure du résultat » `13910:25087` : Distance · Répétitions · Durée — ordre de l'écran
  // Distance `13885:25006` différent, À CLARIFIER) ; sélectionnée, elle porte le bouton GPS (cercle plein ou barré) et s'élargit (101) ;
  // la toucher alors bascule GPS / saisie, avec un message temporaire. Choisir le mode n'affiche aucun message.
  const gpsOn = draft.distance?.measurement !== "MANUAL";
  const distanceOptionSelectedContent = (
    <View pointerEvents="none" style={styles.distanceOptionContent} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={selectedLabelStyle} numberOfLines={1}>
        {t.modes.DISTANCE}
      </Text>
      <KodjoIcon
        name={gpsOn ? "gps-on" : "gps-off"}
        size={DISTANCE_GPS_OPTION_ICON_SIZE}
        tintColor={formatTint !== null ? colors.primary : colors.background}
        testID={gpsOn ? "execution-sheet-mode-gps-on" : "execution-sheet-mode-gps-off"}
      />
    </View>
  );
  const distanceOption =
    distanceContext === undefined
      ? []
      : [
          {
            value: "DISTANCE" as const,
            label: t.modes.DISTANCE,
            selectedContent: distanceOptionSelectedContent,
            ...(draft.mode === "DISTANCE"
              ? {
                  width: EXECUTION_OPTION_WIDTH + DISTANCE_GPS_OPTION_EXTRA,
                  accessibilityLabel: `${t.modes.DISTANCE}. ${t.distance.gpsToggleSpoken.replace("{state}", gpsOn ? t.distance.on : t.distance.off)}`,
                }
              : {}),
          },
        ];
  const chooseMode = (mode: ExecutionMode) => {
    // Recette du 08/12/2026 (Hermann, f) : « Il faut que durée ne soit pas sélectionné » — mode refusé : Brouillon inchangé, le segmenté
    // (contrôlé par `draft.mode`) reste sur le mode d'avant, ou sans sélection.
    if (mode !== draft.mode && modeRefused?.(mode) === true) return;
    // Tiroir libre (Hermann, 23/12/2026 : « Sépare en deux boutons Distance et le symbole GPS ») : le GPS a son propre bouton ; toucher
    // Distance déjà choisie ne fait rien.
    if (movementDrawer && mode === "DISTANCE" && draft.mode === "DISTANCE") return;
    if (distanceContext !== undefined && mode === "DISTANCE" && draft.mode === "DISTANCE") {
      // D-658 : toucher l'option déjà sélectionnée bascule le GPS ; message temporaire à chaque bascule.
      chooseInline((base) => toggleDistanceMeasurement(base));
      distanceContext.onNotice?.(gpsOn ? t.distance.gpsOffNotice : t.distance.gpsOnNotice);
      return;
    }
    chooseInline((base) =>
      distanceContext === undefined ? setMode(base, mode) : setModeWithDistance(base, mode, smallestUnit(distanceContext.unitSystem)),
    );
  };
  /*
   * Lot 1 Distance / GPS (D-659, CE-DIST-02 ; Figma « Exercice libre déplié — Durée, mesure du résultat » `13910:25087` et « … distance
   * parcourue (GPS) » `13911:25123`) : exercice libre en Durée à l'objectif seulement, sous « Condition d'arrêt » — menu natif à trois
   * choix (« Aucune » par défaut, « Nombre de répétitions », « Distance parcourue »), sans cible ; pour la distance, bouton GPS à droite
   * du chevron (activé par défaut), message temporaire à chaque bascule. Deux zones tactiles : libellé et chevron (menu), bouton GPS (44).
   */
  // Recette iPhone du 07/12/2026 (Hermann : « En mode durée + série variable le résultat mesuré n'apparaît que lorsque les durées sont
  // renseignées pour toutes les lignes du tableau, elle doit apparaître dès que le mode durée est sélectionné ») : masquée seulement quand
  // toutes les séries sont à l'échec. [À l'objectif seulement — précisé.]
  // Hermann, 10/12/2026 (For time : « pas de ligne Mesure du résultat, elle n'est pas pertinente sur ce format »).
  // D-688 (4) (Hermann, 14/12/2026) : règle lue sur la valeur des cellules (`stopConditionOf`), non plus sur une ligne — masquée quand
  // toutes les séries sont « À l'échec » ; affichée si au moins une série vise un objectif (séries mixtes comprises).
  // D-692 / D-693 : formats en Distance — pas d'« Autre résultat mesuré », comme le For time.
  const resultMeasureShown = ((distanceContext !== undefined && distanceContext.resultMeasure !== false && !forTimeSheet) || quickResultMeasure) && effective.mode === "DURATION" && stopCondition !== "FAILURE";
  // Recette iPhone du 09/12/2026 (« Résultat mesuré » en tiroir) : garde de suivi posé dès le rendu qui montre ou retire la ligne, avant
  // toute nouvelle géométrie ; libéré à la fin du tiroir (`reportAdvancedMotion`).
  const [seenResultMeasureShown, setSeenResultMeasureShown] = useState(resultMeasureShown);
  if (seenResultMeasureShown !== resultMeasureShown) {
    setSeenResultMeasureShown(resultMeasureShown);
    if (advancedInline) advancedLayoutFollow.begin();
  }
  const resultChoice: ResultMeasureChoice = draft.resultMeasure?.kind ?? "NONE";
  const resultGpsOn = draft.resultMeasure?.kind === "DISTANCE" && draft.resultMeasure.measurement === "GPS";
  /*
   * Recette iPhone du 07/12/2026 (Hermann, largeur du cadre « Mesure du résultat ») : « "Aucune" : même largeur que Variables /
   * Identiques ; Nombre de répétitions : même largeur que les deux cadres Variables et Identiques réunis (alignement bords gauche et
   * droit) ; Distance parcourue : aligner le bord du cadre à gauche avec le cadre Variables » — largeurs tirées des options du segmenté
   * Séries (largeur d'option, écart de 2, marge intérieure du cadre) ; le bouton GPS, carré de la hauteur d'une option, finit au bord
   * droit d'Identiques. Rendu à l'appel (après le calcul des largeurs des Séries).
   */
  const resultMeasureControl = () => {
    // Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « Reprendre la largeur de champ tel qu'on l'utilise dans l'exercice
    // libre ») : mêmes largeurs que l'exercice libre déplié. [Largeur des Séries sans cadre — remplacée pour ces formats.]
    const seriesOptionWidth = quickProgression || freeSeriesInline || quickResultMeasure ? EXECUTION_OPTION_WIDTH : frameless ? seriesOtherFramelessWidth : seriesUnselectedWidth;
    // Hermann, 23/12/2026 (exercice libre) : « Harmonise la hauteur du cadre des options (autre résultat mesuré, …) à la hauteur du cadre
    // de Durée » ; « Je parle du cadre des options de Autre résultat mesuré, il n'est pas à la même hauteur que Durée » — menu à la
    // hauteur des options du Mode (28). [Hauteur des options en place (`INLINE_OPTION_CONTENT_HEIGHT`) — remplacée dans le tiroir libre.]
    // Le tiroir libre est aussi `frameless` : sa hauteur passe avant la hauteur compacte (26). [Hauteur compacte dans le tiroir libre —
    // remplacée après la vérification iPhone de Hermann du 23/12/2026 : « les cadres durée et autre ne font PAS la même hauteur ».]
    const size = movementDrawer
      ? FREE_MODE_SEGMENTED_SIZE
      : frameless
        ? COMPACT_SEGMENTED_SIZE
        : { optionHeight: INLINE_OPTION_CONTENT_HEIGHT, padding: dimensions.parametersSheet.segmentedPadding };
    // Hermann, 23/12/2026 (exercice libre) : « Le cadre de l'option Autre résultat... doit être au minimum égal à celui de durée, et sinon
    // il doit aller à gauche jusqu'à Répétition » — largeur de l'option Durée du Mode ; plus large, jusqu'au bord gauche de Répétitions
    // (deux options et leur écart). [Largeurs des Séries dans le tiroir libre — remplacées.]
    const optionWidth = movementDrawer ? freeModeOptionWidth : seriesOptionWidth;
    const pair = movementDrawer ? 2 * freeModeOptionWidth + freeModeGap : 2 * seriesOptionWidth + RESULT_MEASURE_OPTION_GAP;
    const triggerWidth =
      resultChoice === "NONE" ? optionWidth : resultChoice === "REPETITIONS" ? pair : pair - RESULT_GPS_GAP - size.optionHeight;
    return (
    <View style={[styles.resultMeasureControl, { paddingRight: size.padding }]}>
      <NativeResultMeasureMenu
        width={triggerWidth}
        height={size.optionHeight}
        value={resultChoice}
        tint={formatTint}
        labelStyle={selectedLabelStyle}
        onChoose={(choice) => chooseInline((base) => setResultMeasure(base, choice))}
        testID="execution-sheet-result-measure"
      />
      {resultChoice === "DISTANCE" ? (
        <Pressable
          onPress={() => {
            chooseInline((base) => toggleResultMeasurement(base));
            distanceContext?.onNotice?.(resultGpsOn ? t.distance.gpsOffNotice : t.distance.gpsOnNotice);
          }}
          accessibilityRole="button"
          accessibilityLabel={t.distance.gpsToggleSpoken.replace("{state}", resultGpsOn ? t.distance.on : t.distance.off)}
          hitSlop={RESULT_GPS_HIT_SLOP}
          style={[styles.resultGpsButton, { width: size.optionHeight, height: size.optionHeight }, formatTint !== null ? { backgroundColor: formatTint.tint } : styles.resultGpsButtonPlain]}
          testID="execution-sheet-result-measure-gps"
        >
          <KodjoIcon name={resultGpsOn ? "gps-on" : "gps-off"} size={DISTANCE_GPS_ICON_SIZE} tintColor={colors.primary} testID={resultGpsOn ? "execution-sheet-result-gps-on" : "execution-sheet-result-gps-off"} />
        </Pressable>
      ) : null}
    </View>
    );
  };
  const modeControl = (
    <SegmentedControl<ExecutionMode>
      variant="inline"
      optionWidth={EXECUTION_OPTION_WIDTH}
      options={[
        ...distanceOption,
        { value: "REPETITIONS", label: t.modes.REPETITIONS },
        // Recette du 17/11/2026 (Hermann, autres remarques, a : « je suis capable de créer un for time avec deux exercices en durée si j'entre les paramètres dans la composition de séance. Par contre le démarrage de la est bloqué ») ; règle du 05/11/2026 (n-charge-colonne : « Pour le seul exercice restant en Répétitions, l'option Durée est désactivée, avec un message court ») et du 16/11/2026 (mp-duree-refusee : « Il faut au moins un exercice en répétition sur les exercices en boucle ») : Durée grisée, message court sous le cadre.
        // Remarque b du 14/12/2026 (Hermann : « Mode : dans les cas où la durée est grisée alors retirer dans ce cas l'option plutôt que de
        // la griser ») : Durée refusée retirée de la ligne Mode. [Option grisée (`disabled`) — remplacé.]
        ...(durationRefused ? [] : [{ value: "DURATION" as const, label: t.modes.DURATION }]),
      ]}
      value={draft.mode}
      onChange={chooseMode}
      accessibilityLabel={t.mode}
      testID="execution-sheet-mode-control"
    />
  );

  // [PRE-5 story 2.4 (AC4, AC5) : contrôle de la ligne « Condition d'arrêt » — retiré le 14/12/2026 avec la ligne, D-688 (1).]

  // PRE-5 story 2.4 (AC7, FR-27, FR-28, R-03) : Type de série en segmenté `inline`,
  // « Variables | Identiques ». Variables porte le chevron intérieur quand le tableau
  // existe : haut si déployé, bas si replié ; son appui replie ou déplie sans perte (ancien
  // `DisclosureControl`). Avec des phases, Variables est indisponible (FR-2).
  // Recette du 20/10 (RC-15, Figma `9436:18101`, `9439:18307`, `9436:18305`, `9445:18410`) : le
  // nombre de séries est porté par l'option sélectionnée (« 3 séries identiques », « 3 séries
  // variables » et chevron) ; son toucher révèle le stepper existant (1..99, mêmes pas, même
  // politique de maintien, `setSeriesCount`, surface `stepper(count)`) sur fond `#F2F2FF` dans
  // un segmenté de 32 (34 avant PRE-7 B.1) ; toucher la valeur le referme (RC-4). L'option non sélectionnée garde
  // « Variables » ou « Identiques ». À N = 1 (P16), le Type de série reste non modifiable :
  // Variables indisponible (au lieu du contrôle entier atténué), le nombre reste réglable.
  // Recette du 20/10 (RC-17, décisions de Hermann) : la ligne s'intitule « Séries » ; stepper
  // ouvert, le chevron du tableau est grisé et indisponible (jamais stepper et chevron actifs en
  // même temps) ; activer une cellule du tableau ouvre sa surface clavier, ce qui ferme le stepper
  // (une seule surface ouverte) et rend le chevron actif.
  // PRE-6 story 3.3 (AD-37) : sous N hérité, le stepper du nombre n'est jamais ouvert.
  // [Décision de Hermann du 06/11/2026 (constat c) : le stepper révélé est remplacé par la saisie au
  // clavier numérique du nombre dans l'option elle-même (« 3 séries identiques » au repos, chiffres
  // tapés en saisie, fond `#EAEAFF`), mêmes bornes 1..99 et même transition `setSeriesCount` à la
  // sortie du champ ; l'option garde sa largeur de repos.]
  const seriesCountOpen = !draft.inheritedSeriesCount && isOpen(scalarSurface("count"));
  const seriesChevron = seriesTypeValue === "VARIABLE";
  const seriesSelectedWidth = seriesSelectedOptionWidth({
    label: seriesTypeCountLabel(draft.count, seriesTypeValue, seriesWording),
    stepperValue: seriesLabel(draft.count),
    open: false,
    chevron: seriesChevron,
  });
  const seriesUnselectedWidth = seriesUnselectedOptionWidth(
    seriesTypeValue === "VARIABLE" ? "UNIFORM" : "VARIABLE",
    seriesSelectedWidth,
    windowWidth - SHEET_ROW_SIDE_WIDTH - spacing[8],
  );
  const seriesCountContent = (
    <SegmentCountField
      entry={segmentEntry("count")}
      closedLabel={seriesTypeCountLabel(draft.count, seriesTypeValue, seriesWording)}
      // PRE-6 story 3.3 (AD-37) : N imposé par le Circuit de Séries — valeur affichée, indisponible.
      disabled={draft.inheritedSeriesCount}
      disabledSuffix={circuitText.inheritedSeriesCountSuffix}
      disabledHint={circuitText.inheritedSeriesCount}
      accessibilityLabel={t.series}
      style={seriesChevron ? styles.seriesCountBeforeChevron : null}
      activeStyle={styles.segmentCountActiveField}
      testID="execution-sheet-series"
      textTestID="execution-sheet-series-value"
    />
  );
  /**
   * Écart 2 tranché le 03/12/2026 (recadrage de Hermann : « Un écart entre l'écran et le code est du travail à faire » ; Figma
   * `13547:24251`, `13745:24860`, `13543:24368`) : dans le contenu déplié EN PLACE de la Composition seulement (`inline`), des séries
   * identiques se présentent en tableau d'une ligne « Séries | Répétitions (ou Durée) | Charge | Pause ». Mêmes champs clavier, mêmes
   * règles, même état (`count`, `uniformTarget`, `pause`) ; seul leur rendu change. La feuille hors Composition est inchangée.
   */
  const inlineUniformTable =
    progressionUniformTable ||
    (inlineMode &&
      !showVariableTable &&
      !noPauseRow &&
      // Recette du 08/12/2026 (Hermann : « Condition d'arrêt à l'échec : le tableau des séries fixes et variables doivent être visibles
      // […] simplement la valeur du champ (répétitions, ou durée, ou distance) est "à l'échec" ») : exercice libre déplié — tableau aussi
      // à l'échec. [Masqué à l'échec avec la ligne de cible (FR-21) — remplacé pour ce rendu.]
      (uniformTargetShown || (advancedInline && !showVariableTable && stopCondition === "FAILURE")) &&
      // Recette iPhone du 07/12/2026 (Hermann : « En mode Distance le tableau des séries disparaît, pourquoi ? ») : tout Mode renseigné,
      // Distance comprise. [Durée ou Répétitions seulement — oubli de la revue des modes du lot 1, corrigé.]
      effective.mode !== null &&
      !freeFormat &&
      format === undefined &&
      quickFormatName === undefined &&
      !formatShown("interval"));
  // [Hermann, 10/12/2026 : For time déplié, séries identiques — tableau d'une ligne de l'exercice libre — remplacé le même jour (« Supprime
  // le tableau en ligne pour les séries fixes et variables ») : les valeurs du For time se saisissent sur la carte, tour par tour.]
  // Hermann, 03/12/2026 : « le cadre des options "variables" et "identiques" des séries doit avoir la même largeur que celle du mode et
  // de la condition d'arrêt » — en place (formats et exercice libre, `frameless`) : largeur totale de deux options d'Exécution (Mode,
  // Condition d'arrêt) ; libellés seuls : deux options égales ; nombre de séries affiché dans l'option choisie : elle garde sa largeur
  // (au moins celle d'une option d'Exécution), l'autre prend le reste, sans descendre sous la place de son libellé (le total peut alors
  // dépasser celui du Mode). Hors place : largeurs inchangées.
  const seriesFramelessTotal = EXECUTION_OPTION_WIDTH * 2 + SIDE_SEGMENT_GAP;
  const seriesSelectedFramelessWidth = Math.max(EXECUTION_OPTION_WIDTH, seriesSelectedWidth);
  const seriesOtherFramelessWidth = Math.max(
    seriesUnselectedOptionWidth(seriesTypeValue === "VARIABLE" ? "UNIFORM" : "VARIABLE", seriesSelectedFramelessWidth, 0),
    seriesFramelessTotal - SIDE_SEGMENT_GAP - seriesSelectedFramelessWidth,
  );
  const seriesTypeOption = (seriesType: SeriesType) =>
    // Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : exercice libre déplié — option seule, sans nombre ni chevron (le nombre se règle par « + Ajouter une série » et
    // la croix des lignes).
    quickProgression || freeSeriesInline
      ? { width: EXECUTION_OPTION_WIDTH }
      : frameless
      ? seriesType === seriesTypeValue && !inlineUniformTable
        ? { width: seriesSelectedFramelessWidth, selectedContent: seriesCountContent, ownSurface: seriesCountOpen }
        : { width: inlineUniformTable ? EXECUTION_OPTION_WIDTH : seriesOtherFramelessWidth }
      : seriesType === seriesTypeValue
        ? inlineUniformTable
          ? { width: seriesUnselectedWidth }
          : { width: seriesSelectedWidth, selectedContent: seriesCountContent, ownSurface: seriesCountOpen }
        : { width: seriesUnselectedWidth };
  const seriesTypeOptions: readonly SegmentedControlOption<SeriesType>[] = [
        {
          value: "VARIABLE",
          label: t.seriesTypes.VARIABLE,
          // PRE-7 (D-446, complément du 26/10/2026) : Variables reste disponible avec des phases.
          // Demande de Hermann du 04/12/2026 (« Il faut rendre cette option active tout le temps ») : disponible à N = 1, sauf N imposé
          // par un Circuit (AD-37 : le nombre ne peut pas passer à 2). [Indisponible à N = 1 (P16) — remplacé le 04/12/2026.]
          disabled: variableUnavailable,
          accessibilityLabel: variableUnavailable ? `${t.seriesTypes.VARIABLE}, ${t.disabledSuffix}` : undefined,
          chevron: showVariableTable && !quickProgression && !freeSeriesInline ? (isTableFolded ? "down" : "up") : undefined,
          chevronAccessibilityLabel: isTableFolded ? t.showTable : t.hideTable,
          // Recette du 20/10 (RC-17) : stepper ouvert, chevron visible mais indisponible (comme RC-16).
          chevronDisabled: seriesCountOpen,
          ...seriesTypeOption("VARIABLE"),
        },
        {
          value: "UNIFORM",
          label: t.seriesTypes.UNIFORM,
          ...seriesTypeOption("UNIFORM"),
        },
      ];
  const seriesTypeControl = (
    <SegmentedControl<SeriesType>
      variant="inline"
      optionWidth={INLINE_OPTION_WIDTHS.wide}
      // D-632 : Progression — option sélectionnée à droite (Figma 13844:24930 / 13844:25132).
      // Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : exercice libre déplié aussi — option sélectionnée à droite.
      options={(quickProgression || freeSeriesInline) && seriesTypeValue === "VARIABLE" ? [...seriesTypeOptions].reverse() : seriesTypeOptions}
      value={seriesTypeValue}
      onChange={chooseSeriesType}
      // RC-17 : chevron indisponible touché pendant le réglage — fermeture du stepper (« toucher
      // ailleurs »), sans changer le nombre ni l'état déployé / replié du tableau. Décision du
      // 06/11/2026 : pendant la saisie du nombre, le clavier se ferme (valeur appliquée).
      onChevronPress={seriesCountOpen ? keyboard.close : toggleTable}
      accessibilityLabel={seriesTypeLabel}
      testID="execution-sheet-series-type-control"
    />
  );
  // Story 3.4 (AC10, FR-06-05) : « — » (fond #FFF1F0) ou la durée formatée ; PRE-5 story
  // 2.4 (FR-21) : à l'échec, la ligne est masquée (le texte « à l’échec » reste une défense).
  // Story 3.5 (AC2) : en Répétitions, « 12 rép. » (« — » sur #FFF1F0 à renseigner).
  // [Story 3.4, 3.5 ; PRE-5 story 2.4 (AC6, FR-22) ; recette du 29/10/2026 : la pastille ouvrait la
  // roue de la Cible commune (`DurationWheelPicker` en Durée, `NumberWheelPicker` en Répétitions,
  // bornes 1..3535 s et 1..100, ouverture normalisée, ✓ / ✕) — remplacé le 06/11/2026 (décision de
  // Hermann, constat c) : la Cible commune se saisit au clavier dans sa pastille (« MM:SS » en Durée,
  // entier en Répétitions), mêmes bornes, valeur hors bornes ramenée à la borne (QD-434-3), champ
  // vidé → à renseigner (QD-434-4) ; `setUniformTarget` à la sortie. Aucune option « À l'échec » (en
  // identiques, `FAILURE` n'est écrit que par la Condition d'arrêt).]
  const uniformTargetText =
    effectiveFirst.target.kind === "FAILURE"
      ? t.failureTarget
      : effective.mode === "REPETITIONS"
        ? repetitionsLabel(targetNumber(effectiveFirst.target))
        : effective.mode === "DISTANCE"
          ? distanceLabel(targetNumber(effectiveFirst.target))
          : secondsLabel(targetNumber(effectiveFirst.target));
  const uniformTargetFieldOf = (inTable: boolean) => scalarField("uniformTarget", {
    inTable,
    display: uniformTargetText,
    accessibilityLabel: effective.mode === "REPETITIONS" ? t.repetitionsTarget : effective.mode === "DISTANCE" ? t.distance.goal : t.durationGoal,
    // Recette du 08/11/2026 au soir : Cible commune en fond rouge si une série dépasse l'intervalle EMOM.
    invalid: uniformTargetInvalid || emomOverflow || phaseBelow,
    invalidHint: uniformTargetHint,
    testID: "execution-sheet-target",
  });
  const uniformTargetField = uniformTargetFieldOf(false);
  // PRE-9 (01/11/2026, point 2) : Récupération — valeur de la feuille, transmise par le ✓. [Roulette
  // de la Récupération (grille 0..300 s, 1 / 5 / 30 s) — remplacée le 06/11/2026 (décision de Hermann,
  // constat c) par la saisie au clavier « MM:SS », bornes 0..300 s (`RECOVERY_BOUNDS`).]
  const recoveryText = recoverySeconds === null ? "—" : pauseLabel(recoverySeconds);
  // PRE-5 story 2.5 (AC1, FR-15, FR-16, R-02, R-08) : « Changement de côté » en segmenté
  // `inline`, Avec à gauche, Sans à droite, sans direction ; Avec ⇔ `isBilateral` (un
  // historique `RIGHT_LEFT` ou `LEFT_RIGHT` s'affiche Avec). Non renseigné (`null`) : aucune
  // option sélectionnée ; le ✓ produit Sans (domaine).
  // Recette du 19/10 (RC-6, Figma `9462:18986` / `9462:18987`) : la ligne « Enchainement » est
  // retirée ; l'option Avec porte la notation de l'Enchainement effectif (D-431,
  // police réduite), nom accessible « Avec, <libellé neutre> » (D-407). Sélectionnée, son contenu
  // est le déclencheur des deux notations (PRE-7 B.3 : `SideOrderTrigger`, qui ouvre le déroulant
  // `SideOrderDropdown` ; remplace le menu natif `SideOrderMenu`). À N = 1, Avec reprend
  // son libellé, sans menu (Q38, valeur conservée). Recette du 19/10 (RC-11 puis RC-12) : Sans de 62
  // (`narrow`, comme les autres Sans de la page), Avec de 146 (`notation`) portant la notation D-431
  // complète. Recette du 20/10 (RC-13, remplace RC-11 et RC-12 pour les largeurs) : Avec non
  // sélectionné (Sans, ou non renseigné) affiche « Avec », sans chevron, de 62 comme Sans ;
  // sélectionné à N > 1, il porte la notation et le chevron du menu dans 146 ; à N = 1, « Avec »
  // de 62. La largeur du segmenté varie (132 ou 216, comme le segment Phases) ; la ligne réserve
  // la plus grande (216, `SIDE_CONTROL_RESERVED_WIDTH`) : le libellé reste sur deux lignes.
  const sideChoice: SideChoice | null = draft.sideMode === null ? null : bilateral ? "WITH" : "WITHOUT";
  const sideOrder = effective.sideOrder;
  // PRE-7 story B.3 (B5, RC-13) : le déroulant n'existe que là où son déclencheur est rendu
  // (Avec sélectionné, N > 1).
  const sideOrderDropdownOpen = sideOrderShown && sideChoice === "WITH" && isOpen(SIDE_ORDER_SELECTOR);
  // Arbitrage A1 : bord haut de l'option Avec (segmenté de 32 centré dans la ligne, marge 3). Tant
  // que la ligne n'est pas mesurée : ligne de hauteur minimale en tête du cadre.
  const sideRow = sideRowBox ?? { y: 0, height: SHEET_ROW_MIN_HEIGHT };
  const sideOrderDropdownTop = anchorTop("sides", sideRow.y + (sideRow.height - SIDE_SEGMENT_HEIGHT) / 2 + SIDE_SEGMENT_PADDING);
  // Q41 : même réserve sous les cadres si le déroulant en dépassait le bas (défensif).
  const contentRoom = sideOrderDropdownOpen
    ? Math.max(0, Math.ceil(sideOrderDropdownTop + SIDE_ORDER_DROPDOWN_ROW_HEIGHT * 2 - framesBottom))
    : 0;
  const sideControl = (
    <SegmentedControl<SideChoice>
      variant="inline"
      optionWidth={INLINE_OPTION_WIDTHS.narrow}
      options={[
        sideOrderShown && sideChoice === "WITH"
          ? {
              value: "WITH",
              label: t.sideOrderSubtitles[sideOrder],
              accessibilityLabel: `${t.sideModeChoices.WITH}, ${t.sideOrders[sideOrder]}`,
              // PRE-9 (ordre de Hermann du 01/11/2026, point 5) : taille standard des options (plus
              // de `compact`), largeur adaptée au contenu (104 pour « DD… → GG… », Figma `9462:18978`).
              width: sideOrderOptionWidth(sideOrder),
              // D-607 (D-572 point 1, Hermann, 25/11/2026 : « « De chaque côté » : popover standard iOS ») : sur iOS, menu natif
              // (`Menu` SwiftUI d'`@expo/ui`, même hôte que la nature du Circuit) ; ailleurs, déroulant PRE-7 B.3 inchangé.
              // [iOS : déroulant Figma `9462:18987` (PRE-7 B.3) — remplacé le 26/11/2026.]
              selectedContent:
                Platform.OS === "ios" ? (
                  <NativeSideOrderMenu value={sideOrder} onChoose={chooseNativeSideOrder} testID="execution-sheet-side-order-menu" />
                ) : (
                  <SideOrderTrigger
                    value={sideOrder}
                    expanded={isOpen(SIDE_ORDER_SELECTOR)}
                    onPress={toggleSideOrderDropdown}
                    testID="execution-sheet-side-order-menu"
                  />
                ),
            }
          : {
              value: "WITH",
              label: t.sideModeChoices.WITH,
              // Recette iPhone du 26/11/2026 (soir), Hermann : « l'appui sur l'option Avec de "de chaque côté" doit ouvrir directement
              // le popover sans mettre de valeur par défaut » — iOS, Avec non sélectionné (N > 1) : l'option est le déclencheur du menu
              // natif ; rien n'est écrit avant le choix d'une notation (`chooseNativeSide`). [Avec écrivait `RIGHT_LEFT` et l'Enchainement
              // courant, le menu ne s'ouvrant qu'au second toucher — remplacé sur iOS.]
              ...(Platform.OS === "ios" && sideOrderShown
                ? { idleContent: <NativeSideOrderMenu value={null} onChoose={chooseNativeSide} testID="execution-sheet-side-with-menu" /> }
                : {}),
            },
        { value: "WITHOUT", label: t.sideModeChoices.WITHOUT },
      ]}
      value={sideChoice}
      onChange={chooseSide}
      accessibilityLabel={t.sideModeRow}
      testID="execution-sheet-side-control"
    />
  );
  // PRE-5 story 2.5 (AC3, AD-24, R-11) : « Cadence » en segmenté `inline` ; recette du 19/10
  // (RC-10) : Autre / 1 s / Sans, options de 62 comme celles de la Charge ; option affichée par
  // `cadenceOptionOf` (Autre tant que le ± est ouvert ; 2 s, 5 s et toute autre valeur → Autre).
  // PRE-7 story B.2 (B8, D-447, arbitrage A2) : une valeur personnalisée (classée Autre par
  // `cadenceOptionOf` : toute valeur hors 0 et 1, soit 2 à 10 avec la borne haute de
  // `EXECUTION_BOUNDS.cadenceBeepIntervalSeconds`) s'affiche à la place de « Autre » (« 3 s », annoncée « Autre, 3 s »),
  // suivie en direct pendant que le ± est ouvert ; à 0 ou 1 (± ouvert), l'option reste « Autre ».
  const cadenceCustomLabel =
    cadenceOptionOf(draft.cadenceBeepIntervalSeconds) === "OTHER" ? beepLabel(draft.cadenceBeepIntervalSeconds) : null;
  const cadenceControl = (
    <SegmentedControl<CadenceOption>
      variant="inline"
      optionWidth={INLINE_OPTION_WIDTHS.narrow}
      options={CADENCE_OPTIONS.map((option) => {
        const base =
          option === "OTHER" && cadenceCustomLabel !== null && !beepPending
            ? {
                value: option,
                // Audit Figma du 07/12/2026 (exercice libre 13543:24368) : « Autre · 4″ » dans l'exercice libre déplié (option élargie) ;
                // feuille et formats inchangés (« 4″ », règle PRE-5).
                // Recette du 08/12/2026 (Hermann : « Bouton "Autre" de la cadence : lorsqu'une valeur est renseignée ne pas changer la
                // largeur du cadre (même largeur que pour Sans et 1") ») : valeur seule, largeur commune. [« Autre · 4″ » élargi — remplacé.]
                label: cadenceCustomLabel,
                accessibilityLabel: spokenDurations(`${t.cadenceOptions.OTHER}, ${cadenceCustomLabel}`),
              }
            : // Accessibilité (08/11/2026 au soir) : « 1″ » lu « 1 seconde ».
              { value: option, label: t.cadenceOptions[option], accessibilityLabel: spokenDurations(t.cadenceOptions[option]) };
        if (option !== "OTHER" || !beepFieldShown) return base;
        // Recette iPhone du 26/11/2026 (après-midi), point C, Hermann : « Cadence « Autre » : même comportement que Charge. Aucun nouveau
        // champ n'apparaît en dessous ; le focus se place sur le champ « Autre », vide, fond rouge, en attente d'une valeur au clavier. »
        // Option Autre sélectionnée : champ clavier dans l'option (celui de la charge commune dans Avec) ; « — » sur fond rouge tant que
        // la valeur est attendue, sinon la valeur personnalisée.
        const beepField = scalarKeyboardField("beep");
        const beepText = beepPending ? t.unset : beepLabel(draft.cadenceBeepIntervalSeconds);
        return {
          ...base,
          accessibilityLabel: spokenDurations(`${t.cadenceOptions.OTHER}, ${spokenValue(beepText)}`),
          invalid: beepPending,
          invalidWithoutFrame: true,
          selectedContent: (
            <KeyboardField
              mode="cellDuration"
              displayValue={beepText}
              spokenDisplayValue={spokenValue(beepText)}
              invalid={beepPending}
              invalidWhileEmpty
              editText={keyboard.editText(beepField)}
              active={beepFocused}
              onFocus={() => {
                beepEntryRef.current = "";
                focusKeyboardField(beepField);
              }}
              onBlur={() => {
                // Une valeur tapée lève l'attente (appliquée par `applyScalar`) ; sortie sans frappe : l'attente reste.
                if (beepEntryRef.current !== "") setBeepPending(false);
                keyboard.onBlur(beepField);
              }}
              onChangeText={(text) => {
                beepEntryRef.current = text;
                keyboard.onChangeText(beepField, text);
              }}
              inputRef={keyboard.register(beepField, SHEET_ROW_MIN_HEIGHT)}
              accessibilityLabel={t.cadence}
              hitSlop={LOAD_SEGMENT_HIT_SLOP}
              // Recette du 08/12/2026 (Hermann : « le cadre du champ cadence n'est pas à hauteur règlementaire lorsqu'il y a le focus, prendre
              // exemple sur le champ récupération ») : rendu compact — hauteur 24 et rayon du champ Récupération.
              style={[styles.loadSegmentInput, { width: INLINE_OPTION_WIDTHS.narrow }, frameless ? styles.cadenceInputCompact : null]}
              valueStyle={[selectedLabelStyle, beepFocused || beepPending ? styles.loadSegmentInputActive : null]}
              entryGeneration={keyboard.entryGeneration}
              testID="execution-sheet-beep"
            />
          ),
        };
      })}
      value={cadenceOption}
      onChange={chooseCadence}
      accessibilityLabel={t.cadence}
      testID="execution-sheet-cadence-control"
    />
  );
  // PRE-5 story 2.4 (AC7, FR-04-01 de PRE-4) : choix du Type de série — même logique que
  // l'ancien panneau du Régime, sans cadre D-4 : le choix passe par `setVariable` (Brouillon,
  // inchangé) et ferme la surface ouverte.
  function chooseSeriesType(seriesType: SeriesType) {
    // T10 : panneau ou sélecteur ouvert — fermeture sans appliquer.
    if (openSurface.kind === "selector") {
      dispatchSurface({ type: "closeAll" });
      return;
    }
    // Recette du 20/10 (RC-15) : re-choisir le type affiché (zone de l'option hors valeur) ouvre ou
    // ferme le stepper du nombre de séries, comme le toucher de la valeur (même logique que
    // l'option Avec des phases) ; Brouillon et repli du tableau inchangés.
    if (seriesType === seriesTypeValue) {
      // PRE-6 story 3.3 (AD-37) : sous N hérité, aucun stepper du nombre ; le geste range
      // seulement la surface ouverte (saisie appliquée), comme un toucher ailleurs.
      if (draft.inheritedSeriesCount) {
        const base = keyboard.flush(draft);
        if (base !== draft) commitKeyboard(() => base);
        dispatchSurface({ type: "closeAll" });
        return;
      }
      toggleSeriesCount();
      return;
    }
    // Recette iPhone du 08/12/2026 (Hermann : « le tableau doit s'étendre et se raccourcir de manière fluide, sans apparition /
    // disparition ») : exercice libre déplié, Variables → Identiques en deux temps — ce rendu prépare la sortie des lignes (voir
    // `seriesSwitch`), le passage est appliqué par l'effet qui suit, au rendu suivant.
    if (freeSeriesInline && seriesType === "UNIFORM" && showVariableTable && !isTableFolded && seriesSwitch !== "closing") {
      setSeriesSwitch("closing");
      return;
    }
    foldPhasesTable();
    const variable = seriesType === "VARIABLE";
    // 08/12/2026 : Identiques → Variables — la tête « Série 1 » apparaît en fondu à la place de « Nb séries ».
    if (freeSeriesInline && variable) setSeriesSwitch("open");
    // PRE-5 story 2.2 (AD-27) : la saisie en cours est appliquée avant la transition.
    const base = keyboard.flush(draft);
    // Seul un passage effectif change le Brouillon et l'affichage.
    if (variable !== (seriesTypeValue === "VARIABLE")) {
      // Recette 1 (A-01) : passer en Variables présente le tableau déployé ; les données
      // restent celles du Brouillon.
      if (variable) setIsTableFolded(false);
      // Demande de Hermann du 04/12/2026 : à N = 1, Variables ouvre le tableau à deux séries, la deuxième à renseigner ; retour en
      // Identiques sans saisie dans cette deuxième série → une seule série. Sinon, conversions actuelles inchangées.
      const added = addedSecondSeries.current;
      addedSecondSeries.current = null;
      if (variable && single) {
        const opened = setVariableFromSingleSeries(base);
        addedSecondSeries.current = opened.added;
        update(opened.draft);
      } else {
        update(setVariable((!variable && added !== null ? withoutUntouchedSecondSeries(base, added) : null) ?? base, variable));
      }
      // Q40 : passer en Variables ouvre le tableau sélectionné.
      if (variable) setIsTableSelected(true);
    } else if (base !== draft) {
      commitKeyboard(() => base);
    }
    dispatchSurface({ type: "closeAll" });
  }
  // 08/12/2026 (voir `seriesSwitch`) : retour en Identiques appliqué après le rendu préparatoire ; fin de l'ouverture en Variables.
  // Rendu en cascade voulu : chaque étape de la bascule est un rendu distinct (sortie des éléments posée avant leur retrait).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (seriesSwitch === "closing") {
      chooseSeriesType("UNIFORM");
      setSeriesSwitch("closed");
    } else if (seriesSwitch !== null) setSeriesSwitch(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- appliqué au seul changement de l'étape de bascule.
  }, [seriesSwitch]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /**
   * Recette du 20/10 (RC-15, RC-4) : ouvre ou referme le stepper du nombre de séries (surface
   * `stepper(count)` existante), saisie en cours appliquée d'abord. [Décision du 06/11/2026 (constat
   * c) : le clavier numérique s'ouvre sur le nombre de séries, dans l'option ; ouvert, il se ferme.]
   */
  function toggleSeriesCount() {
    toggleScalarField("count");
  }

  // PRE-5 story 2.4 (AC7, FR-28) : chevron de Variables — reprend l'ancien
  // `DisclosureControl` : replier ou déplier sans perte de valeurs ni de mode.
  // RC-15 : il n'ouvre pas le stepper du nombre de séries (une surface ouverte est rangée, T14).
  // RC-17 : stepper ouvert, le chevron est indisponible et son appui ferme le stepper seulement
  // (`toggleSeriesCount`), au lieu d'appeler cette fonction.
  function toggleTable() {
    // Q40 : déplier sélectionne le tableau ; replier le désélectionne.
    // T14 : toute surface ouverte (champ ± compris) est rangée.
    if (isTableFolded) selectTable();
    else {
      setIsTableSelected(false);
      foldPhasesTable();
      dispatchSurface({ type: "closeAll" });
    }
    setIsTableFolded(!isTableFolded);
  }

  // D-5 : toucher le message le ferme SANS annuler l’ajustement ; seul « Annuler » (cadre
  // clair sur le fond sombre) restaure les valeurs précédant l’ajustement. Le conteneur
  // n’est pas un élément VoiceOver : texte et Annuler restent accessibles séparément.
  // Q41 : apparition et disparition par le bas, sans fondu (`SheetMotionView`, fil UI).
  // Story 3.6 (AD-8) : même message, même durée, pour « Série supprimée — Annuler », rendu
  // sous le tableau (sous la ligne `Séries` si le retrait ramène N à 1) au lieu de sous la
  // Durée totale.
  // PRE-5 story 2.6 (AD-27, FR-4) : message partagé avec le tableau des phases (`UndoMessage`).
  const adjustmentMessage =
    adjustment === null ? null : (
      <UndoMessage
        message={adjustment.message}
        undoLabel={strings.screens.exercise.adjustedTotalDurationUndoAction}
        onDismiss={() => setAdjustment(null)}
        onUndo={handleAdjustmentUndo}
        testID="execution-sheet-adjusted"
      />
    );

  /**
   * D-434 (décision de Hermann du 19/10 ; QD-434-1, QD-434-4) — cellule clavier `kind` de la
   * ligne d'identité `row` (numéro affiché `number`) : Cible (« MM:SS » en Durée, entier en
   * Répétitions ; au repos « 1 min 5 s », « 12 rép. », « à l’échec » ou « — » sur #FFF1F0),
   * Pause (« MM:SS » ; au repos « 0 s », « 1 min 30 s ») et Charge (clavier décimal). Le
   * focus sélectionne le tableau ; la saisie est appliquée à la sortie (`useSheetKeyboard`).
   */
  // Hermann, 03/12/2026 : exercice déplié — cellule des tableaux des formats (24, rayon 10 des champs de valeur), mêmes champs clavier.
  // Recette iPhone du 07/12/2026 (Hermann : « "à l'échec" doit être centré horizontalement sur sa colonne ») : exercice libre déplié —
  // la cellule peut déborder de sa colonne de 60 de part et d'autre (80), centrée.
  const tableCellFrame = formatLook
    ? [tableCellStyle, styles.keyboardCell, styles.formatTableCell, freeSeriesInline ? styles.figmaCell : null]
    : [tableCellStyle, styles.keyboardCell];
  const keyboardCell = (kind: RowCellKind, row: number, number: number): ReactNode => {
    const index = draft.rowIds.indexOf(row);
    const seriesRow = draft.rows[index];
    if (seriesRow === undefined || (kind === "rowTarget" && effective.mode === null)) {
      return <View style={tableStyles.emptyCell} />;
    }
    const prefix = `${SERIES_ROW_TEST_ID}-${number}`;
    // PRE-7 story B.2 (B10, D-447, arbitrage A3) : sous Sans, la colonne Charge reste présente ;
    // chaque cellule montre un tiret gris non éditable (aucun champ : ni focus, ni Précédent /
    // Suivant, `keyboardFieldOrder`), annoncé « Série n, charge, Sans ». La charge conservée
    // (RM-236) n'est ni affichée ni modifiée.
    if (kind === "load" && !draft.loadEnabled) {
      return (
        <View
          style={tableCellFrame}
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${t.rowLoad.replace("{n}", String(number))}, ${t.loadWithout}`}
          testID={`${prefix}-load-unset`}
        >
          <Text style={[tableCellValueStyle, styles.tableCellUnset]}>{t.unset}</Text>
        </View>
      );
    }
    // D-607 (D-572 point 6, D-573 point 1) : EMOM — la colonne de la Pause porte l'intervalle de la série (ou du tour, partagé).
    if (kind === "rowPause" && emomIntervalColumn) {
      const intervalField: KeyboardFieldId = { kind: "rowInterval", row };
      const seconds = emomIntervals?.[index] ?? null;
      return (
        <KeyboardField
          editText={keyboard.editText(intervalField)}
          active={isOpen({ kind: "keyboard", field: intervalField })}
          onFocus={() => focusKeyboardField(intervalField)}
          onBlur={() => keyboard.onBlur(intervalField)}
          onChangeText={(text: string) => keyboard.onChangeText(intervalField, text)}
          inputRef={keyboard.register(intervalField, TABLE_ROW_HEIGHT)}
          hitSlop={KEYBOARD_CELL_HIT_SLOP}
          style={tableCellFrame}
          valueStyle={tableCellValueStyle}
          entryGeneration={keyboard.entryGeneration}
          mode="cellDuration"
          displayValue={pauseLabel(seconds)}
          // Contrôle EMOM des durées : intervalle d'une série en dépassement en rouge (Formats § 7.6).
          invalid={emomOverflowRankSet.has(index)}
          accessibilityLabel={t.rowInterval.replace("{n}", String(number))}
          testID={`${prefix}-interval`}
        />
      );
    }
    if (kind === "rowPause" && tablePauseLocked) {
      return (
        <View
          style={tableCellFrame}
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${t.rowPause.replace("{n}", String(number))}, ${t.unsetSpoken}`}
          testID={`${prefix}-pause-unset`}
        >
          <Text style={[tableCellValueStyle, styles.tableCellUnset]}>{t.unset}</Text>
        </View>
      );
    }
    const field = rowCellField(kind, row);
    const common = {
      editText: keyboard.editText(field),
      active: isOpen({ kind: "keyboard", field }),
      onFocus: () => focusKeyboardField(field),
      onBlur: () => keyboard.onBlur(field),
      onChangeText: (text: string) => keyboard.onChangeText(field, text),
      inputRef: keyboard.register(field, TABLE_ROW_HEIGHT),
      // AD-28 : cible tactile de 36 (24 + 6 en haut et en bas).
      hitSlop: KEYBOARD_CELL_HIT_SLOP,
      style: tableCellFrame,
      valueStyle: tableCellValueStyle,
      entryGeneration: keyboard.entryGeneration,
    };
    if (kind === "rowTarget") {
      const mode = effective.mode === "REPETITIONS" || effective.mode === "DISTANCE" ? effective.mode : "DURATION";
      // Story 3.6 (FR-06-05) : « à l’échec » pour une Cible à l'échec, sinon la valeur ou « — ».
      const text =
        seriesRow.target.kind === "FAILURE"
          ? t.failureTarget
          : effective.mode === "DISTANCE"
            ? distanceLabel(targetNumber(seriesRow.target), rowDistanceUnit(seriesRow, draft))
            : targetLabel(targetNumber(seriesRow.target));
      const hint = invalidRows.get(index);
      return (
        <KeyboardField
          {...common}
          mode={mode === "DURATION" ? "cellDuration" : mode === "DISTANCE" ? "cellDecimal" : "cellInteger"}
          displayValue={text}
          // Story 3.8 (AC2) : une Cible « — » est annoncée « aucune valeur », jamais « tiret ».
          spokenDisplayValue={spokenValue(text)}
          // Recette du 08/11/2026 au soir : cible d'une série en dépassement EMOM en fond rouge.
          invalid={hint !== undefined || emomOverflowRankSet.has(index) || phaseBelowRankSet.has(index)}
          // Recette iPhone du 29/11/2026 : valeur recopiée à l'entrée en alternance, « à vérifier » (orange).
          toVerify={seriesToVerify}
          // Recette du 08/12/2026 (autres remarques, b) : « À l'échec » affiché aussitôt, clavier ouvert.
          {...(seriesRow.target.kind === "FAILURE" ? { focusedEmptyDisplay: t.failureTarget } : {})}
          accessibilityHint={hint}
          accessibilityLabel={t.rowTarget.replace("{n}", String(number)).replace("{field}", t.columns[mode])}
          testID={`${prefix}-target`}
        />
      );
    }
    if (kind === "rowPause") {
      return (
        <KeyboardField
          {...common}
          mode="cellDuration"
          displayValue={pauseLabel(seriesRow.pauseSeconds)}
          accessibilityLabel={t.rowPause.replace("{n}", String(number))}
          testID={`${prefix}-pause`}
        />
      );
    }
    return (
      <KeyboardField
        {...common}
        mode="cellDecimal"
        displayValue={loadPending ? t.unset : formatLoadKg(seriesRow.loadKg)}
        spokenDisplayValue={loadPending ? t.unsetSpoken : undefined}
        invalid={loadPending}
        invalidWhileEmpty
        accessibilityLabel={t.rowLoad.replace("{n}", String(number))}
        testID={`${prefix}-load`}
      />
    );
  };

  /**
   * PRE-5 story 2.8 (FR-6, D-434, AD-26) — cellule clavier `kind` de la phase d'identité
   * `phaseId` (numéro affiché `number`) :
   * - Libellé : `KeyboardField` en mode `text` (clavier texte, 20 points de code, Retour ferme,
   *   sans barre) ; au repos, le libellé ou « Phase n » s'il est vide (position courante) ;
   * - Durée : `KeyboardField` en mode `cellDuration` (« MM:SS » au focus) ; au repos « 9 s »,
   *   « 1 min 5 s » ou « — » sur #FFF1F0 (à renseigner).
   * La saisie est appliquée à la sortie (`useSheetKeyboard` : `setWorkPhaseLabel`,
   * `setWorkPhaseDuration`).
   */
  const phaseCell = (kind: WorkPhaseCellKind, phaseId: number, number: number): ReactNode => {
    const phase = draft.workPhases.find((current) => current.id === phaseId);
    if (phase === undefined) return null;
    const field: KeyboardFieldId = { kind, phase: phaseId };
    const common = {
      editText: keyboard.editText(field),
      active: isOpen({ kind: "keyboard", field }),
      onFocus: () => focusKeyboardField(field),
      onBlur: () => keyboard.onBlur(field),
      onChangeText: (text: string) => keyboard.onChangeText(field, text),
      inputRef: keyboard.register(field, TABLE_ROW_HEIGHT),
      // AD-28 : cible tactile de 36 (24 + 6 en haut et en bas).
      hitSlop: KEYBOARD_CELL_HIT_SLOP,
    };
    const prefix = `${PHASE_ROW_TEST_ID}-${number}`;
    if (kind === "phaseLabel" && structureLocked) {
      // PRE-7 (A2.1, D-438, MFN-09) : libellé d'une structure verrouillée — même champ natif, non
      // modifiable (`editable={false}`), même place et même texte lisible ; aucun clavier.
      return (
        <TextInput
          value={phase.label.trim() === "" ? defaultPhaseLabel(number) : phase.label}
          editable={false}
          accessibilityLabel={t.phaseLabel.replace("{n}", String(number))}
          accessibilityState={{ disabled: true }}
          // Recette iPhone du 26/11/2026 (soir), ligne d607-phases, Hermann : « Les textes du libellé doivent être noirs, pas en
          // gras. » [Semi Bold primaire des valeurs de cellule — remplacé pour le libellé non modifiable.]
          style={[tableCellValueStyle, styles.phaseLabelInput, styles.phaseLabelFixed]}
          testID={`${prefix}-label`}
        />
      );
    }
    if (kind === "phaseLabel") {
      return (
        <KeyboardField
          {...common}
          mode="text"
          displayValue={phase.label.trim() === "" ? defaultPhaseLabel(number) : phase.label}
          accessibilityLabel={t.phaseLabel.replace("{n}", String(number))}
          style={[tableCellValueStyle, styles.phaseLabelInput]}
          testID={`${prefix}-label`}
        />
      );
    }
    const text = secondsLabel(phase.durationSeconds);
    // PRE-7 (A1.1, D-438) : une durée à 0 s est non renseignée comme « — » ; elle bloque ✓ et sa cellule le signale.
    const missing = phase.durationSeconds === null || phase.durationSeconds < 1;
    return (
      <KeyboardField
        {...common}
        mode="cellDuration"
        displayValue={text}
        // Story 3.8 (AC2) : « — » annoncé « aucune valeur », jamais « tiret ».
        spokenDisplayValue={spokenValue(text)}
        invalid={missing || phaseSumViolation !== undefined}
        // Recette iPhone n° 2 (constat e) : durée reprise du Mouvement, « à vérifier » (orange).
        toVerify={toVerifyPhaseIds.has(phaseId)}
        accessibilityHint={missing ? t.invalidHint : phaseSumHint}
        accessibilityLabel={t.phaseDuration.replace("{n}", String(number))}
        style={[tableCellStyle, styles.keyboardCell]}
        valueStyle={tableCellValueStyle}
        entryGeneration={keyboard.entryGeneration}
        testID={`${prefix}-duration`}
      />
    );
  };

  // PRE-5 story 2.8 (FR-2, FR-4, FR-27, FR-28, D-432) : segmenté « Phases de l'exercice ».
  // Avec n'est disponible que si `canEnableWorkPhases` (PRE-7, D-446 : Mode renseigné, en Durée
  // ou Répétitions, à l'objectif ou à l'échec, séries identiques ou variables depuis le complément
  // du 26/10/2026) ou si des phases existent ; sinon indisponible, Sans affiché.
  // Sélectionné, Avec affiche « n phases » (réglage du nombre révélé au toucher) et le chevron
  // du tableau ; sa largeur suit l'état (constantes `PHASE_OPTION_*`).
  // PRE-7 (A2.1, D-438, MFN-09) : sous structure verrouillée, Avec (sans phase) et Sans (avec
  // phases) sont indisponibles, « n phases » est affiché indisponible sans réglage (comme N hérité),
  // le chevron du tableau reste actif (ni le nombre ni les phases n'en dépendent).
  // [Décision de Hermann du 06/11/2026 (constat c) : le réglage − | n phases | chevron | + est remplacé
  // par la saisie au clavier numérique du nombre dans l'option (« 3 phases » au repos, chiffres tapés
  // en saisie, fond `#EAEAFF`), bornes 2..6 ; l'option garde sa largeur de repos.]
  const phaseCountOpen = !structureLocked && isOpen(scalarSurface("phaseCount"));
  // D-608 (D-573 point 6, Hermann, 26/11/2026 ; Formats § 9.10 ; Figma `13278:26093` « Valeur — n phases (chevron) ») : avec des
  // phases, la ligne porte « n phases » (nombre fixé par la fiche du mouvement) et le chevron du tableau, qui permet de modifier la
  // valeur de chaque phase ; sans phases, aucune ligne. [Segmenté Avec / Sans, saisie du nombre de phases au clavier (PRE-5 story
  // 2.8, RC-16, décision du 06/11/2026) et option indisponible sous structure verrouillée (PRE-7 A2.1) — remplacés le 26/11/2026 par
  // D-608 (D-573 point 6, remplace l’option Avec / Sans de D-413 et D-448).]
  const freeModeOptionsCount = (distanceContext === undefined ? 0 : 1) + 1 + (durationRefused ? 0 : 1);
  const freeModeGap = 4;
  // Règle 2 : contrôle à 6 de chaque bord du cadre (liseré compris), options de même largeur espacées de 4.
  const freeModeOptionWidth =
    freeDrawerWidth > 0
      ? Math.floor((freeDrawerWidth - 2 * DRAWER_CONTROL_INSET - freeModeGap * (freeModeOptionsCount - 1)) / freeModeOptionsCount)
      : EXECUTION_OPTION_WIDTH;
  const phasesControl = (
    <SegmentedControl<PhaseChoice>
      variant="inline"
      optionWidth={INLINE_OPTION_WIDTHS.narrow}
      options={[
        {
          value: "WITH",
          label: phaseCountLabel(draft.workPhases.length),
          // Hermann, 23/12/2026 (exercice libre) : « Mets le bouton "N phases" à la bonne largeur (cadre de Durée) » — largeur d'une
          // option du Mode. [`PHASE_OPTION_CLOSED_WIDTH` dans le tiroir libre — remplacé.]
          width: movementDrawer ? freeModeOptionWidth : PHASE_OPTION_CLOSED_WIDTH,
          // Contrôle de la recette n° 2 (cr2-phases-rouge) et contre-recette n° 3 (cr4-rouge, cr4-verifier) : seul le cadre du champ
          // « n phases » est rouge (durée manquante) ou orange (à vérifier), le rouge prime.
          invalid: isPhaseCountIncomplete,
          toVerify: isPhaseCountToVerify,
          selectedContent: (
            <FixedPhaseCount
              count={draft.workPhases.length}
              folded={isPhasesFolded}
              onPress={togglePhasesTable}
              flagged={isPhaseCountIncomplete || isPhaseCountToVerify}
            />
          ),
        },
      ]}
      value="WITH"
      onChange={togglePhasesTable}
      accessibilityLabel={t.workPhases}
      testID="execution-sheet-phases-control"
    />
  );
  const activePhase = openSurface.kind === "keyboard" ? keyboardFieldPhase(openSurface.field) : null;
  // D-608 (D-573 point 6) : ligne « n phases » et tableau des phases — cadre « Phases du mouvement » (feuille générique) ou cadre
  // « Mouvement et phases » de l'exercice libre (D-573 point 5). Sans phases : aucune ligne.
  // Cadre Cadence et durée : Cadence, Durée de l'exercice, Compte à rebours, Fin. D-604 : absent dans un format. D-608 (D-573
  // point 5) : exercice libre — cadre de la Durée de l'exercice, placé avant le dernier cadre, sans la Cadence.
  // D-607 (D-572 point 1) : hauteur du clavier sous le corps de la feuille pendant une saisie (voir la réserve sous les cadres).
  // Point B du 26/11/2026 : réserve sous les cadres pour la page seulement ; la modale est remontée avec le clavier (`keyboardLiftStyle`).
  // [Réserve de la page (`keyboardRoom`, ajoutée et retirée d'un coup dans la mise en page) — remplacée le 27/11/2026 (matin) par la
  // marge de défilement ci-dessous, commune à la modale et à la page.]
  // Point B : part du clavier (et de sa barre) que la remontée ne couvre pas (feuille déjà haute) — marge de défilement du corps.
  // Recette du 27/11/2026 (matin) : aussi pour la page (sans remontée), et gardée jusqu'à la disparition du clavier (`insetFrame`) : le
  // corps redescend d'abord avec le clavier (`keyboardGlide`). [Retrait à `keyboardWillHide` (saut vers le bas) ; page : course ajoutée
  // par iOS (`automaticallyAdjustKeyboardInsets`) et réserve sous les cadres (`keyboardRoom`) — remplacés.]
  const keyboardScrollInset =
    // Recette du 04/12/2026 (j, o) : en place, aucune marge de défilement du corps (la liste de la Composition défile).
    inlineMode || keyboard.insetFrame === null
      ? 0
      : Math.max(
          0,
          (scrimBottom ?? windowHeight) -
            keyboard.insetFrame.screenY -
            insets.bottom +
            keyboardLiftBar -
            Math.max(0, sheetMaxHeight - (sheetHeight ?? sheetMaxHeight)),
        );
  /*
   * Recette iPhone du 30/11/2026 (constat H, Hermann : « modales des paramètres d'exécution, tous formats : N'utiliser qu'un cadre » ;
   * précisé le même jour : un seul cadre pour toutes les lignes, au lieu des cadres séparés) : les groupes de lignes (mouvement,
   * Exécution, Phases, Séries, Côtés, Cadence et durée, Récupération) forment un seul cadre continu — arrondi en haut du premier et en
   * bas du dernier, sans écart entre eux, séparés par un trait comme deux lignes. Chaque groupe garde sa vue (mesures `trackFrame`,
   * animations). Couleurs inchangées (cadre gris ; bandes de l'exercice libre). [Cadres espacés de 8 (FR-26) et bandes espacées de 10
   * (D-608) — remplacés.]
   */
  const executionFrameShown = !(quickScope && !quickFormatUnitOpen && !quickValueRow && !quickFailureRows);
  // D-689 : tiroir des lignes sous « Mode » (carte dépliée ouverte sans Mode, ligne Mode affichée) ; ouvert dès qu'un Mode est choisi.
  const modeDrawer = (content: ReactNode, testID: string): ReactNode =>
    modeGated && executionFrameShown ? (
      <DrawerMotionContext.Provider value={reportAdvancedMotion}>
        <DrawerReveal open={draft.mode !== null} appearOpen flowOpening testID={testID}>
          {content}
        </DrawerReveal>
      </DrawerMotionContext.Provider>
    ) : (
      content
    );
  const phasesFrameShown = !freeFormat && hasWorkPhases;
  const cadenceFrameShown = !(leanFormat || quickScope || (freeFormat && noCadenceDuration && !signalsShown));
  const firstFrame: JoinedFrame = freeFormat ? "movement" : executionFrameShown ? "execution" : phasesFrameShown ? "phases" : "series";
  const lastFrame: JoinedFrame = recoveryShown ? "recovery" : cadenceFrameShown ? "cadence" : "sides";
  const frameStyle = (frame: JoinedFrame) => [
    styles.frame,
    freeFormat ? styles.freeFrame : null,
    frameless ? styles.frameNone : null,
    frame === firstFrame ? null : styles.frameJoinedTop,
    frame === lastFrame ? null : styles.frameJoinedBottom,
  ];
  const frameDivider = (frame: JoinedFrame) => (frame === firstFrame ? null : <Separator testID={`execution-sheet-frame-${frame}-divider`} />);
  const cadenceFrame = !cadenceFrameShown ? null : (
    <SheetMotionView
      appear={false}
      onLayout={trackFrame("cadence")}
      style={frameStyle("cadence")}
      testID="execution-sheet-frame-cadence"
    >
      {frameDivider("cadence")}
      {/* PRE-5 story 2.5 (AC3) : Cadence ; Autre révèle sous la ligne, aligné à
          droite, le ± existant (0..10, pas 1, sans accélération). [Décision du
          06/11/2026 (constat c) : champ clavier « MM:SS » révélé et focalisé, bornes
          0..10 s (± — remplacé).] */}
      {/* D-608 (D-573 point 5) : exercice libre — la Cadence est dans le dernier cadre. */}
      {freeFormat ? null : (
      // Point C du 26/11/2026 : plus de champ révélé sous la ligne (`below`, `execution-sheet-beep-motion`) — saisie dans l'option Autre.
      <Row indentMark={alignedInline} label={t.cadence} testID="execution-sheet-row-beep">
        {cadenceControl}
      </Row>
      )}

      {/* D-433 : ligne « Durée de l'exercice » toujours présente, même place. [Sauf Death by : absente,
          mesurée à l'exécution — Formats §12, recette iPhone du 07/11/2026.] */}
      {/* Recette iPhone du 07/12/2026 (Hermann : « supprimer la ligne Durée de l'exercice ») : exercice libre déplié — ligne retirée. */}
      {noCadenceDuration || advancedInline ? null : (
      <>
        {freeFormat ? null : <Separator />}
        {formatDurationRow ?? (
        <Row
          label={t.exerciseDuration}
          // PRE-5 story 2.5 (AC4, AD-28) : chevron à 12 du libellé, cible distincte
          // de la pastille ; absent pour un Exercice ouvert depuis une Séance.
          labelAccessory={
            durationDisclosure ? (
              <DisclosureControl
                expanded={isDurationExpanded}
                onPress={toggleDuration}
                // PRE-7 B.1 (D-447, B7) : chevron sans cadre (Disclosure, Cadre Non).
                framed={false}
                accessibilityLabel={isDurationExpanded ? t.hideExerciseSignals : t.showExerciseSignals}
                testID="execution-sheet-duration-disclosure"
              />
            ) : null
          }
          accessibilityLabel={totalSpokenLabel}
          selected={isOpen(scalarSurface("total"))}
          testID="execution-sheet-row-total"
        >
          {/* Décision du 06/11/2026 (constat c) : Durée de l'exercice saisie au clavier
              « MM:SS » (roue et panneau — remplacés) ; Inversion à la sortie du champ. */}
          {totalEntrySeconds !== undefined ? (
            scalarField("total", {
              display: totalText,
              accessibilityLabel: t.exerciseDurationEditAccessibilityLabel,
              testID: "execution-sheet-total",
            })
          ) : (
            <Text style={styles.staticValue} testID="execution-sheet-total-text">
              {totalText}
            </Text>
          )}
        </Row>
        )}
      </>
      )}

      {/* PRE-5 story 2.5 (AC4) : repliés, Compte à rebours et Fin ne sont pas rendus ;
          leurs valeurs restent dans le Brouillon. */}
      {signalsShown ? (
        <>
          {freeFormat && noCadenceDuration ? null : <Separator />}
          <Row label={t.countdown} selected={isOpen(scalarSurface("countdown"))} testID="execution-sheet-row-countdown">
            {/* Décision du 06/11/2026 (constat c) : saisie au clavier « MM:SS » (± — remplacé). */}
            {scalarField("countdown", {
              display: pauseLabel(draft.countdownSeconds),
              accessibilityLabel: t.countdown,
              testID: "execution-sheet-countdown",
              // PRE-9 (01/11/2026, point 2) : défaut du Profil repris à la création.
              profileDefault: openedPendingDefaults,
            })}
          </Row>
          <Separator />
          <Row
            label={t.end}
            selected={isOpen(scalarSurface("end"))}
            onLayout={revealSignals}
            testID="execution-sheet-row-end"
          >
            {/* Décision du 06/11/2026 (constat c) : saisie au clavier « MM:SS » (± — remplacé). */}
            {scalarField("end", {
              display: pauseLabel(draft.endSeconds),
              accessibilityLabel: t.end,
              testID: "execution-sheet-end",
              // PRE-9 (01/11/2026, point 2) : défaut du Profil repris à la création.
              profileDefault: openedPendingDefaults,
            })}
          </Row>
        </>
      ) : null}
    </SheetMotionView>
    );
  // PRE-9 — ligne « Récupération » (bloc 6) ; D-608 (D-573 point 5) : exercice libre — dans le dernier cadre.
  const recoveryRow = !recoveryShown ? null : (
    <Row
      label={t.recovery}
      selected={isOpen(scalarSurface("recovery"))}
      testID="execution-sheet-row-recovery"
    >
      {/* Décision du 06/11/2026 (constat c) : saisie au clavier « MM:SS », 0..300 s
          (roulette et panneau — remplacés). */}
      {recoveryLocked ? (
        <View style={[styles.stepperFrame, compactStepperFrame, { width: STEPPER_WIDTH }]}>
          <Text style={[styles.valuePillText, styles.formatLockedValue]} testID="execution-sheet-recovery">
            {pauseLabel(0)}
          </Text>
        </View>
      ) : (
        scalarField("recovery", {
          display: recoveryText,
          accessibilityLabel: t.recovery,
          // [Fond orange « défaut du Profil » — retiré le 14/11/2026 : plus de Récupération par défaut.]
          // Recette du 04/12/2026 (Hermann, point 3) : « Récupération et Repos entre les tours ont comme valeur par défaut un trait
          // horizontal sur fond orange et aucune valeur héritée. Ils sont optionnels et ne bloquent rien. »
          pendingOptional: recoverySeconds === null,
          testID: "execution-sheet-recovery",
        })
      )}
    </Row>
  );
  // PRE-5 story 2.2 (FR-23) — ligne « Charge » (recette du 30/11/2026, constat c : rendue sous la valeur de la série dans l’exercice libre).
  // Champ de la charge commune (FR-23), dans l'option Avec du segmenté, ou entre − et + du stepper de l'exercice libre (23/12/2026).
  const uniformLoadInput = (free: boolean) => (
              <KeyboardField
                mode="cellDecimal"
                displayValue={uniformLoadText}
                // Hermann, 23/12/2026 (exercice libre) : « Retire la Couleur de fond rouge au champ Charge ». [Fond rouge « à renseigner »
                // dans le tiroir libre — remplacé ; conservé ailleurs.]
                invalid={free ? false : loadPending}
                invalidWhileEmpty
                editText={keyboard.editText(UNIFORM_LOAD_FIELD)}
                active={uniformLoadActive}
                onFocus={() => {
                  setUniformLoadEntry(keyboard.editText(UNIFORM_LOAD_FIELD));
                  focusKeyboardField(UNIFORM_LOAD_FIELD);
                }}
                onBlur={() => {
                  setUniformLoadEntry(null);
                  keyboard.onBlur(UNIFORM_LOAD_FIELD);
                }}
                onChangeText={(text) => {
                  setUniformLoadEntry(text);
                  keyboard.onChangeText(UNIFORM_LOAD_FIELD, text);
                }}
                inputRef={keyboard.register(UNIFORM_LOAD_FIELD, SHEET_ROW_MIN_HEIGHT)}
                accessibilityLabel={t.loadValue}
                hitSlop={LOAD_SEGMENT_HIT_SLOP}
                // Recette iPhone du 10/12/2026 (Hermann : « La taille de ce cadre lors du focus n'est pas standard ») : sans cadre, hauteur
                // compacte du champ, comme la Cadence. [Hauteur des options en cadre — remplacée sans cadre.]
                style={free ? [styles.valuePill, styles.freeStepperField] : [styles.loadSegmentInput, { width: uniformLoadWidth }, frameless ? styles.cadenceInputCompact : null]}
                // Charge à renseigner (fond rouge clair, 16/11/2026) : « — » en texte primaire, lisible comme sur le champ actif.
                valueStyle={free ? styles.freeStepperValue : [selectedLabelStyle, uniformLoadActive || loadPending ? styles.loadSegmentInputActive : null]}
                entryGeneration={keyboard.entryGeneration}
                testID="execution-sheet-load-input"
              />
  );
  const loadControl = (
      <SegmentedControl<LoadChoice>
        variant="inline"
        optionWidth={INLINE_OPTION_WIDTHS.narrow}
        options={[
          {
            value: "WITH",
            label: t.loadWith,
            width: uniformLoadShown ? uniformLoadWidth : undefined,
            // Le segment sous le champ annonce aussi la valeur affichée.
            accessibilityLabel: uniformLoadShown
              ? `${t.loadWith}, ${spokenValue(uniformLoadText)}`
              : undefined,
            invalid: uniformLoadShown && loadPending,
            // Recette du 16/11/2026 (mq-charge-rouge) : fond rouge, sans liseré.
            invalidWithoutFrame: true,
            selectedContent: uniformLoadShown ? uniformLoadInput(false) : undefined,
          },
          { value: "WITHOUT", label: t.loadWithout },
        ]}
        value={draft.loadEnabled ? "WITH" : "WITHOUT"}
        onChange={chooseLoad}
        accessibilityLabel={t.load}
        testID="execution-sheet-load-control"
      />
  );
  const loadRow = (
    <Row label={t.load} testID="execution-sheet-row-load">
      {loadControl}
    </Row>
  );
  const phasesGroup = !hasWorkPhases ? null : (
    <SheetMotionView
      appear={false}
      // Hermann, 23/12/2026 (exercice libre) : « Intègre le tableau des phases dans le cadre, il déborde » — dans le tiroir libre, groupe
      // sans marges négatives, contenu à 14 du bord du cadre comme les autres titres. [Marges du groupe de la feuille (−12) — remplacées.]
      style={[movementDrawer ? styles.freePhasesGroup : styles.variableGroup, isDraggingRow ? null : styles.variableGroupClip]}
      testID="execution-sheet-phases-group"
    >
      <Row
        label={t.workPhases}
        // Hermann, 23/12/2026 : « Met le texte Phases du mouvement au bon format » — titre des cadres du tiroir (Semi Bold 13).
        {...(movementDrawer ? { labelNode: <DrawerTitle>{t.workPhases}</DrawerTitle> } : {})}
        selected={phaseCountOpen}
        testID="execution-sheet-row-phases"
      >
        {/* Hermann, 23/12/2026 : cadres intérieurs à 6 du bord, symétriques (« oui, et ce doit être symétrique à gauche »). */}
        {movementDrawer ? <View style={styles.freeInnerRight}>{phasesControl}</View> : phasesControl}
      </Row>
      {/* Contre-recette iPhone du 30/10 (Hermann : « il ne faut pas de trait de
          séparation entre la ligne de paramètres et son tableau ») : le tableau
          déployé suit sa ligne sans séparateur. */}
      {/* Hermann, 23/12/2026 (exercice libre) : « pour le tableau des phases, la disparition est brutale, alors que le tiroir doit faire
          disparaître le tableau de bas en haut » — tableau en tiroir (`DrawerReveal`, mouvement signalé à la carte), comme « Autre
          résultat mesuré ». [Fondu — remplacé dans le tiroir libre.] */}
      {movementDrawer && hasWorkPhases ? (
        // Rappel lu à l'appel (défini plus bas ; `DrawerReveal` le garde par référence).
        <DrawerMotionContext.Provider value={(moving: boolean) => reportAdvancedMotion(moving)}>
        <DrawerReveal open={!isPhasesFolded} flowOpening testID="execution-sheet-phases-drawer">
        <WorkPhasesTable
          phases={draft.workPhases}
          activePhase={activePhase}
          onRemove={handleRemovePhase}
          removalActive={removalEnabled(surface)}
          onMove={(from, to) => update(moveWorkPhase(keyboard.flush(draft), from, to))}
          onDraggingChange={(dragging) => {
            setIsDraggingRow(dragging);
            if (dragging) {
              // AD-27 : saisie appliquée avant le glisser ; la surface ouverte est rangée.
              const base = keyboard.flush(draft);
              if (base !== draft) commitKeyboard(() => base);
              setIsTableSelected(false);
              dispatchSurface({ type: "closeAll" });
            }
          }}
          cell={phaseCell}
          bleed={TABLE_BLOCK_BLEED}
          structureLocked={structureLocked}
          // Audit Figma du 07/12/2026 (paramètres avancés dépliés, phases 13574:24318) : « Phase » / « Phase n » dans l'exercice libre déplié.
          labelled={advancedInline}
          removable={!movementDrawer}
          // Recette iPhone du 26/11/2026 (soir), ligne d607-phases, Hermann : « Remettre les symboles de croix inactifs à chaque ligne,
          // ils ont été remplacés par des symboles paramétrage » — croix indisponible (structure fixée, D-608) à chaque ligne.
          // [Interrupteur du son de chaque phase à la place de la croix (D-608, D-573 point 6, `onToggleSound` →
          // `toggleWorkPhaseSound`) — retiré de la modale ; son emplacement est À CLARIFIER.]
          style={styles.tableBlock}
        />
        </DrawerReveal>
        </DrawerMotionContext.Provider>
      ) : null}
      {!movementDrawer && hasWorkPhases && !isPhasesFolded ? (
        <Fade>
        <WorkPhasesTable
          phases={draft.workPhases}
          activePhase={activePhase}
          onRemove={handleRemovePhase}
          removalActive={removalEnabled(surface)}
          onMove={(from, to) => update(moveWorkPhase(keyboard.flush(draft), from, to))}
          onDraggingChange={(dragging) => {
            setIsDraggingRow(dragging);
            if (dragging) {
              // AD-27 : saisie appliquée avant le glisser ; la surface ouverte est rangée.
              const base = keyboard.flush(draft);
              if (base !== draft) commitKeyboard(() => base);
              setIsTableSelected(false);
              dispatchSurface({ type: "closeAll" });
            }
          }}
          cell={phaseCell}
          bleed={TABLE_BLOCK_BLEED}
          structureLocked={structureLocked}
          // Audit Figma du 07/12/2026 (paramètres avancés dépliés, phases 13574:24318) : « Phase » / « Phase n » dans l'exercice libre déplié.
          labelled={advancedInline}
          removable={!movementDrawer}
          // Recette iPhone du 26/11/2026 (soir), ligne d607-phases, Hermann : « Remettre les symboles de croix inactifs à chaque ligne,
          // ils ont été remplacés par des symboles paramétrage » — croix indisponible (structure fixée, D-608) à chaque ligne.
          // [Interrupteur du son de chaque phase à la place de la croix (D-608, D-573 point 6, `onToggleSound` →
          // `toggleWorkPhaseSound`) — retiré de la modale ; son emplacement est À CLARIFIER.]
          style={styles.tableBlock}
        />
        </Fade>
      ) : null}
      {adjustment?.kind === "phaseRemoval" ? adjustmentMessage : null}
    </SheetMotionView>
  );

  // PRE-7 story B.3 (B5, D-447, arbitrages A1 à A3) : déroulant de l'Enchainement sur
  // `AnchoredPanel`, toutes plates-formes, recouvrant exactement l'option Avec (bord haut, bord
  // droit, largeur de l’option × 88 ; 146 avant le 01/11/2026). Toucher extérieur ou échappement VoiceOver : fermeture par la clé, Brouillon
  // inchangé ; une rangée : `chooseSideOrder`.
  const sideOrderDropdown = sideOrderDropdownOpen ? (
    <AnchoredPanel
      key="sideOrder"
      placement={{ top: sideOrderDropdownTop, right: SIDE_ORDER_DROPDOWN_RIGHT }}
      onDismiss={() => closeSurface(openKey)}
      outsideInsets={PANEL_OUTSIDE_INSETS}
      testID="execution-sheet-side-order-panel"
    >
      <SideOrderDropdown value={sideOrder} onChoose={chooseSideOrder} testID="execution-sheet-side-order-menu" />
    </AnchoredPanel>
  ) : null;

  /**
   * Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
   * s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière
   * fluide, sans apparition / disparition. ») — exercice libre déplié : un seul tableau des séries (`VariableTable`, `persistent`),
   * monté au travers de la bascule Identiques ↔ Variables ; en Identiques, sa ligne est celle-ci (mêmes champs, mêmes colonnes et même
   * croix inactive qu'avant). Seule la tête de la ligne (nombre de séries) apparaît et disparaît, en fondu.
   * [Avant : tableau des séries identiques distinct, sous le groupe, démonté à la bascule pendant que le tableau des séries variables
   * apparaissait en fondu — remplacé pour ce rendu.]
   */
  const uniformInlineTable = inlineUniformTable && freeSeriesInline && !progressionUniformTable;
  const uniformInlineRow = (
    <SheetMotionView enter={false} exit="none" bleed={TABLE_ROW_INSET}>
      <StaticTableRow
        lead={
          <FadeView entering={seriesSwitch === "closed" ? FADE_ENTERING : undefined}>
            {scalarField("count", { display: String(draft.count), accessibilityLabel: t.seriesCountRow, inTable: true, testID: "execution-sheet-uniform-count" })}
          </FadeView>
        }
        style={styles.formatTableRow}
        testID="execution-sheet-uniform-table-row"
      >
        <View style={tableStyles.spacer} />
        <View style={[styles.tableCellSlot, styles.figmaColumn, styles.figmaTargetSlot]}>{uniformTargetFieldOf(true)}</View>
        <View style={styles.figmaGap} />
        <View style={[styles.tableCellSlot, styles.figmaColumn, styles.uniformLoadSlot]}>
          <Text style={[tableCellValueStyle, uniformLoadCellShown ? null : styles.tableCellUnset]} testID="execution-sheet-uniform-load">
            {uniformLoadCellShown ? uniformLoadText : t.unset}
          </Text>
        </View>
        <View style={styles.figmaGapAfterLoad} />
        <View style={[styles.tableCellSlot, styles.figmaColumn]}>
          {tablePauseLocked ? (
            <Text style={[tableCellValueStyle, styles.tableCellUnset]} accessibilityLabel={`${t.pause}, ${t.unsetSpoken}`} testID="execution-sheet-pause-unset">
              {t.unset}
            </Text>
          ) : (
            scalarField("pause", { display: pauseLabel(effectiveFirst.pauseSeconds), accessibilityLabel: t.pause, inTable: true, testID: "execution-sheet-pause" })
          )}
        </View>
        <RemoveRowButton
          accessibilityLabel={t.removeRow.replace("{n}", "1")}
          closesFieldHint={t.removeRowClosesFieldHint}
          disabled
          active={false}
          onPress={() => undefined}
          testID="execution-sheet-uniform-remove"
        />
      </StaticTableRow>
    </SheetMotionView>
  );
  const seriesTable = (persistent?: SeriesTablePersistence) => (
    <VariableTable
      formatLook={formatLook}
      draft={draft}
      mode={effective.mode}
      withPause={tablePause || emomIntervalColumn}
      pauseHeader={emomIntervalColumn ? t.columns.interval : undefined}
      onRemove={handleRemove}
      removalActive={removalEnabled(surface)}
      fixedRows={quickProgression}
      // Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : Série | Répétitions | Charge | Pause, lignes « Série n » (poignée et croix conservées).
      figmaColumns={freeSeriesInline}
      persistent={persistent}
      onMove={(from, to) => updateInTable(moveRow(keyboard.flush(draft), from, to))}
      onDraggingChange={(dragging) => {
        setIsDraggingRow(dragging);
        // Recette iPhone du 08/12/2026 (Hermann, i : « tableau de séries variables : déplacement d'une ligne : après
        // l'appui long, l'écran bouge en même temps que la ligne, il faut que l'écran reste figé pendant le
        // déplacement. ») : déplié en place, la liste qui porte la feuille (Composition) ne défile plus pendant le
        // glisser — verrou existant des cartes (`SwipeScrollLockContext`), rendu au lâcher.
        if (dragging) rowDragScrollLock.hold();
        else rowDragScrollLock.release();
        if (dragging) {
          // PRE-5 story 2.2 (AD-27) : saisie appliquée avant le glisser.
          const base = keyboard.flush(draft);
          if (base !== draft) commitKeyboard(() => base);
          selectTable();
        }
      }}
      cell={keyboardCell}
      activeRow={openSurface.kind === "keyboard" ? keyboardFieldRow(openSurface.field) : null}
    />
  );

  // RC-1 : bas réel de la zone de la `Modal` (coordonnées de la fenêtre), repère de la barre du clavier. Page : bas de l'écran hôte.
  /**
   * Recette iPhone du 08/12/2026 (paramètres avancés, trace Metro : un rendu de la feuille à chaque image du tiroir, la carte n'en
   * faisant plus) — cause : le cadre de la feuille en place mesure son bas à chaque changement de taille (`measureContainerBottom`,
   * `setScrimBottom`), donc à chaque image du tiroir ; ces rendus, validés pendant que Reanimated anime la hauteur de la zone, la
   * ramenaient à sa valeur React (même cause que la carte d'exercice libre). Pendant le mouvement du tiroir, la mesure attend sa fin.
   */
  const drawerMovingRef = useRef(false);
  const outerDrawerMotion = useContext(DrawerMotionContext);
  const measureContainerBottom = () => {
    if (drawerMovingRef.current) return;
    scrimRef.current?.measureInWindow((_x, y, _width, height) => {
      if (height > 0) setScrimBottom((current) => (current === y + height ? current : y + height));
    });
  };
  /** Tiroir des paramètres avancés : mouvement suivi ici (mesure retenue), et transmis au conteneur (carte de la Composition). */
  const reportAdvancedMotion = (moving: boolean) => {
    drawerMovingRef.current = moving;
    if (!moving) {
      // L'effet de DrawerReveal arrive après le retour dans le flux ; le garde reste actif pendant les deux trames UI suivantes.
      advancedLayoutFollow.finish();
      setAdvancedStill(true);
    }
    outerDrawerMotion?.(moving);
    if (!moving) measureContainerBottom();
  };
  /*
   * Exercice libre — tiroir du mouvement (prompt du 23/12/2026, règles 1 à 7 ; présentation seulement). Ordre : cadre Mode + Autre
   * résultat mesuré ; séries identiques : Séries | Durée, Charge | Pause et « + Personnaliser chaque série » ; séries variables : tableau,
   * « + Ajouter une série » et « Regrouper les séries » ; puis carte « Exécution des deux côtés ? », ligne Bip de cadence, ligne Phases du
   * mouvement. Contrôles et comportements : ceux du code (Mode, Résultat mesuré, champs au clavier, Charge Sans | Avec, De chaque côté,
   * Cadence, phases, Récupération), repris tels quels — écarts code / Figma listés au rapport de mission.
   */
  /*
   * Spec Composition des formats §4 (Hermann, 22/12/2026) — Charge, Pause et Pause entre les côtés de l'exercice libre : un stepper
   * seul (boutons − / + existants d'`InlineStepper`), trait « — » pour « sans » ou une valeur ; au toucher de la valeur, le clavier
   * numérique existant (`KeyboardField`) avec les raccourcis de valeurs courantes et « Sans ». Valeurs, bornes et défauts : ceux du code.
   * Pas des ± non décrits par la spec : grille des pauses du Profil (0..5, 10..120 par 5, 150..300 par 30) ; charge par 1 kg.
   */
  const freeStepper = (
    {
      value,
      min,
      max,
      stepRule,
      onStep,
      valueNode,
      accessibilityLabel,
      width,
      testID,
    }: {
      readonly value: number;
      readonly min: number;
      readonly max: number;
      readonly stepRule: (value: number, direction: 1 | -1) => number | "unavailable";
      readonly onStep: (next: number) => void;
      readonly valueNode: ReactNode;
      readonly accessibilityLabel: string;
      readonly width: number | undefined;
      readonly testID: string;
    },
  ) => (
    <InlineStepper
      appearance="bare"
      value={value}
      min={min}
      max={max}
      policy={EXECUTION_UNIT_HOLD_POLICY}
      formatValue={() => ""}
      stepRule={(current, direction) => stepRule(current ?? min, direction)}
      onChange={onStep}
      accessibilityLabel={accessibilityLabel}
      stepButtonStyle={FREE_STEP_BUTTON}
      {...(width === undefined ? {} : { width })}
      valueNode={valueNode}
      testID={testID}
    />
  );
  const gridStep = (bounds: CellBounds) => (current: number, direction: 1 | -1): number | "unavailable" => {
    const next = direction === 1 ? nextGridValue(current) : previousGridValue(current);
    const bounded = Math.min(bounds.max, Math.max(bounds.min, next));
    return bounded === current ? "unavailable" : bounded;
  };
  // Pas d'un stepper : saisie en cours appliquée d'abord (AD-27), puis la transition existante du Brouillon.
  const stepDraft = (transition: (base: ExecutionSheetDraft) => ExecutionSheetDraft) => {
    const base = keyboard.flush(draft);
    const next = transition(base);
    if (next !== draft) update(next);
  };
  const FREE_LOAD_MAX = 999;
  // Charge : −1 = trait « — » (Sans) ; + depuis le trait active la charge (valeurs restaurées, ou 1 kg si aucune) ; − sous 1 kg : Sans.
  const freeLoadValue = draft.loadEnabled ? effectiveFirst.loadKg : -1;
  const freeLoadStep = (current: number, direction: 1 | -1): number | "unavailable" => {
    if (direction === 1) return current >= FREE_LOAD_MAX ? "unavailable" : current < 0 ? 0 : Math.min(FREE_LOAD_MAX, Math.floor(current) + 1);
    if (current < 0) return "unavailable";
    const next = Math.ceil(current) - 1;
    return next <= 0 ? -1 : next;
  };
  const applyFreeLoad = (next: number) =>
    stepDraft((base) => {
      if (next < 0) return setLoadEnabled(base, false);
      if (!base.loadEnabled) {
        const enabled = setLoadEnabled(base, true);
        return loadToFill(effectiveParameters(enabled)) ? setLoadValue(enabled, "uniform", 1) : enabled;
      }
      return setLoadValue(base, "uniform", next);
    });
  // Raccourcis du clavier (spec §4) : pause 15″, 30″, 45″, 1′ et « Sans » ; charge « Sans » (valeurs courantes non décrites).
  const freeShortcuts = (() => {
    if (!freeDrawer || activeKeyboardField === null) return null;
    const pauseShortcut = (seconds: number) => ({
      label: seconds === 0 ? t.loadWithout : pauseLabel(seconds),
      spoken: seconds === 0 ? t.loadWithout : spokenValue(pauseLabel(seconds)),
      // Raccourci : valeur appliquée, puis le clavier se ferme (non décrit par la spec : strict minimum, signalé au rapport).
      onPress: () => {
        chooseInline((base) => setUniformPause(base, seconds));
        keyboard.close();
      },
      testID: `execution-sheet-shortcut-pause-${seconds}`,
    });
    // Hermann, 23/12/2026 (clavier de l'exercice libre) : « focus pause : réduire la largeur des boutons de valeur rapide, mettre 30", 1'00" et 1'30" par exemple » ;
    // « pause entre les côtés : comme le clavier Pause entre les séries » ; « cadence : mettre Sans uniquement, le reste n'apporte pas de
    // raccourcis ». [Pause : Sans, 15″, 30″, 45″, 1′ ; cadence : Sans, 1″, 2″, 3″, 5″ ; aucun raccourci sur la pause entre les côtés —
    // remplacés.]
    const FREE_PAUSE_SHORTCUTS = [30, 60, 90];
    if (activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "pause") return FREE_PAUSE_SHORTCUTS.map(pauseShortcut);
    if (activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "sideRecovery") {
      return FREE_PAUSE_SHORTCUTS.map((seconds) => ({
        label: pauseLabel(seconds),
        spoken: spokenValue(pauseLabel(seconds)),
        onPress: () => {
          chooseInline((base) => setSideRecovery(base, seconds));
          keyboard.close();
        },
        testID: `execution-sheet-shortcut-side-recovery-${seconds}`,
      }));
    }
    if (activeKeyboardField.kind === "scalar" && activeKeyboardField.field === "beep") {
      return [0].map((seconds) => ({
        label: seconds === 0 ? t.loadWithout : beepLabel(seconds),
        spoken: seconds === 0 ? t.loadWithout : spokenValue(beepLabel(seconds)),
        onPress: () => {
          chooseInline((base) => (base.cadenceBeepIntervalSeconds === seconds ? base : setCadenceBeep(base, seconds)));
          keyboard.close();
        },
        testID: `execution-sheet-shortcut-beep-${seconds}`,
      }));
    }
    if (activeKeyboardField.kind === "load" && activeKeyboardField.row === "uniform") {
      return [{ label: t.loadWithout, spoken: t.loadWithout, onPress: () => { chooseLoad("WITHOUT"); keyboard.close(); }, testID: "execution-sheet-shortcut-load-none" }];
    }
    return null;
  })();
  const freeStepperWidth = (frameWidth: number | undefined) => (frameWidth === undefined || frameWidth <= 0 ? undefined : frameWidth - 2 * DRAWER_INSET);
  const freeModeControl = (
    <SegmentedControl<ExecutionMode>
      variant="inline"
      fixedOrder
      inlineGap={freeModeGap}
      optionWidth={freeModeOptionWidth}
      options={[
        // Hermann, 23/12/2026 : « Sépare en deux boutons Distance et le symbole GPS, comme pour le contrôle Autre résultat mesuré / Distance
        // parcourue » — Distance choisie : option raccourcie, le bouton GPS (carré de 28) occupe la fin de sa place. [GPS dans l'option,
        // basculé par un second toucher — remplacé dans le tiroir libre.]
        ...(distanceContext === undefined
          ? []
          : [
              {
                value: "DISTANCE" as const,
                label: t.modes.DISTANCE,
                ...(draft.mode === "DISTANCE" ? { width: freeModeOptionWidth - FREE_GPS_SLOT, trailingSpace: FREE_GPS_SLOT } : {}),
              },
            ]),
        { value: "REPETITIONS", label: t.modes.REPETITIONS },
        ...(durationRefused ? [] : [{ value: "DURATION" as const, label: t.modes.DURATION }]),
      ]}
      value={draft.mode}
      onChange={chooseMode}
      accessibilityLabel={t.mode}
      testID="execution-sheet-mode-control"
    />
  );
  // Règle 4 : « Pause entre les côtés » alignée à gauche sur le cadre de droite (colonne de 171), à 10 du bord droit de la carte.
  const freeColumnWidth = freeDrawerWidth > 0 ? (freeDrawerWidth - DRAWER_GAP) / 2 : 0;
  // Hermann, 23/12/2026 : bord droit à 6 du bord du cadre, comme le Mode. [À 10 — remplacé.]
  const freeSideRecoveryWidth = freeColumnWidth > 0 ? freeColumnWidth - DRAWER_CONTROL_INSET : undefined;
  // Bande des deux côtés : largeur du cadre moins liseré (2) et marges (9 + 9) ; écart de 6 entre les cadres.
  const freeSidesBandWidth = freeDrawerWidth > 0 ? freeDrawerWidth - 2 * DRAWER_CONTROL_INSET : 0;
  // [Spec §4 (For time : Par côté à gauche, Alterné à droite, à parts égales, jamais de pause) — remplacé le 24/12/2026 : Hermann, 24/12/2026 (correction du For time, paramètres des mouvements),
  // « Reprendre ce qui est fait pour l'exercice libre ».]
  const freeSideSlotWidth = (order: SideOrder): number | undefined => {
    if (freeSidesBandWidth <= 0 || freeSideRecoveryWidth === undefined) return undefined;
    if (sideOrder === "BY_SERIES") return (freeSidesBandWidth - 6) / 2;
    return order === "BY_SERIES" ? FREE_SIDE_TILE_WIDTH : freeSidesBandWidth - FREE_SIDE_TILE_WIDTH - freeSideRecoveryWidth - 12;
  };
  // D-681 : « Pause entre les séries » Sans / Avec du For time (pauses saisies par tour) — même contrôle dans la ligne de la feuille et
  // dans le cadre Pause du tiroir d'un mouvement de format.
  const seriesPauseControl = (
    <SegmentedControl<"WITH" | "WITHOUT">
      variant="inline"
      optionWidth={INLINE_OPTION_WIDTHS.narrow}
      options={[
        { value: "WITH", label: t.loadWith },
        { value: "WITHOUT", label: t.loadWithout },
      ]}
      value={seriesPauseOn ? "WITH" : "WITHOUT"}
      onChange={(choice) => {
        if ((choice === "WITH") === seriesPauseOnRef.current) return;
        seriesPauseOnRef.current = choice === "WITH";
        setSeriesPauseOn(choice === "WITH");
        seriesPauseRef.current?.onChange(choice === "WITH");
      }}
      accessibilityLabel={t.seriesPause}
      testID="execution-sheet-series-pause-control"
    />
  );
  /*
   * Formats — Lot 1 (Hermann, 23/12/2026) : lignes propres au mouvement d'un format, dans les gabarits du socle — mêmes contrôles et mêmes conditions que la feuille
   * (Nombre de séries / tours des Buy-in et Buy-out, Type de série, Charge Avec / Sans, Pause entre les séries Sans / Avec du For time,
   * messages de refus). Valeurs par tour : sur la carte du mouvement (inchangé). [« Paramètres avancés » repliable (10/12/2026) — remplacé
   * dans ce tiroir : cadres des deux côtés et Bip de cadence toujours visibles, comme l'exercice libre et Figma `15170:27366`.]
   */
  const formatLoadTitle = <KodjoIcon name="load-weight" />;
  /*
   * Hermann, 23/12/2026 : « Reprends Figma pour les paramètres globaux et des mouvements du For Time et développe les conformément à ce qui est spécifié (Figma et documentation) » (Figma `15170:27366` ; spec §3 et §4) : cadres Charge et Pause du mouvement d'un For time — stepper à trait « — » (sans) ou
   * valeur ; « Égaliser » remplace la valeur quand les tours diffèrent et, au toucher, remet tous les tours à la valeur du premier tour
   * renseigné. − / + règlent tous les tours. Toucher le trait ou la charge : saisie sur la carte (commande « Avec » existante). Pas : ceux
   * de l'exercice libre (charge 1 kg, grille des pauses). [Type de série, Charge Avec / Sans et « Pause entre les séries » Sans / Avec du
   * Lot 1 — remplacés pour le For time.]
   */
  const forTimeTourFrames = (() => {
    if (forTimeTours === undefined) return null;
    const { loadOn, loads, pauseOn, pauses, onChange } = forTimeTours;
    const summary = (list: readonly (number | null)[]) => {
      const filled = list.filter((value): value is number => value !== null);
      if (filled.length === 0) return { kind: "none" as const, value: 0 };
      return { kind: filled.length === list.length && filled.every((value) => value === filled[0]) ? ("same" as const) : ("mixed" as const), value: filled[0]! };
    };
    const load = loadOn ? summary(loads) : { kind: "none" as const, value: 0 };
    const pause = pauseOn ? summary(pauses) : { kind: "none" as const, value: 0 };
    const all = (list: readonly (number | null)[], value: number) => list.map(() => value);
    const equalize = (onPress: () => void, testID: string) => (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t.freeDrawer.equalize} hitSlop={VALUE_PILL_HIT_SLOP} style={styles.forTimeEqualize} testID={testID}>
        {/* Hermann, 24/12/2026 (correction du For time, paramètres des mouvements) : « retirer le signe de charge entre les steppers ». [Signe de la charge devant « Égaliser » — remplacé.] */}
        <Text style={styles.forTimeEqualizeText}>{t.freeDrawer.equalize}</Text>
      </Pressable>
    );
    const focusLoad = () => keyboardChain?.focusLoad?.();
    return (
      <DrawerColumns testID="execution-sheet-format-load-row">
        <DrawerFrame title={t.columns.load} titleIcon={formatLoadTitle} testID="execution-sheet-row-load">
          {freeStepper({
            // Charge activée sans valeur (cases à saisir sur la carte) : 0, que − ramène au trait (Sans).
            value: load.kind === "none" ? (loadOn ? 0 : -1) : load.value,
            min: -1,
            max: FREE_LOAD_MAX,
            stepRule: freeLoadStep,
            onStep: (next) => onChange(next < 0 ? { loadOn: false } : { loadOn: true, loads: all(loads, next) }),
            valueNode:
              load.kind === "mixed" ? (
                equalize(() => onChange({ loads: all(loads, load.value) }), "execution-sheet-load-equalize")
              ) : (
                <Pressable
                  onPress={() => {
                    if (!loadOn) onChange({ loadOn: true });
                    focusLoad();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.load}, ${load.kind === "none" ? t.loadWithout : formatLoadKg(load.value)}`}
                  hitSlop={VALUE_PILL_HIT_SLOP}
                  testID={load.kind !== "none" ? "execution-sheet-load-value" : loadOn ? "execution-sheet-load-empty" : "execution-sheet-load-none"}
                >
                  <Text style={styles.freeStepperValue}>{load.kind === "none" ? t.unset : formatLoadKg(load.value)}</Text>
                </Pressable>
              ),
            accessibilityLabel: t.load,
            width: freeStepperWidth(freeColumnWidth),
            testID: "execution-sheet-load-stepper",
          })}
        </DrawerFrame>
        {/* Une pause par tour sauf le dernier (règle du 11/12/2026, inchangée). Hermann, 24/12/2026 (correction du For time, paramètres des mouvements) : « conserver le cadre de la pause entre les séries même
            quand il n'y a qu'une série, mettre un trait au niveau de la valeur, et désactiver la saisie » ; « remplacer "Pause entre les séries"
            par "Pause (séries)" ». [Un seul tour : pas de cadre Pause — remplacé.] */}
        {pauses.length === 0 ? (
          <DrawerFrame title={t.freeDrawer.seriesPauseShort} testID="execution-sheet-row-series-pause">
            {freeStepper({
              value: -1,
              min: -1,
              max: -1,
              stepRule: () => "unavailable",
              onStep: () => undefined,
              valueNode: (
                <Text style={styles.freeStepperValue} accessibilityLabel={`${t.freeDrawer.seriesPauseShort}, ${t.unsetSpoken}`} testID="execution-sheet-pause-disabled">
                  {t.unset}
                </Text>
              ),
              accessibilityLabel: t.freeDrawer.seriesPauseShort,
              width: freeStepperWidth(freeColumnWidth),
              testID: "execution-sheet-pause-stepper",
            })}
          </DrawerFrame>
        ) : (
          <DrawerFrame title={t.freeDrawer.seriesPauseShort} testID="execution-sheet-row-series-pause">
            {freeStepper({
              // Pause activée sans valeur (cases à saisir sur la carte) : 0, que − ramène au trait (Sans).
              value: pause.kind === "none" ? (pauseOn ? 0 : -1) : pause.value,
              min: -1,
              max: EXECUTION_BOUNDS.pauseSeconds.max,
              stepRule: (current, direction) =>
                direction === -1 && current <= 0 ? (current === 0 ? -1 : "unavailable") : gridStep(EXECUTION_BOUNDS.pauseSeconds)(Math.max(0, current), direction),
              onStep: (next) => onChange(next <= 0 ? { pauseOn: false } : { pauseOn: true, pauses: all(pauses, next) }),
              valueNode:
                pause.kind === "mixed" ? (
                  equalize(() => onChange({ pauses: all(pauses, pause.value) }), "execution-sheet-pause-equalize")
                ) : (
                  <Pressable
                    onPress={() => {
                      if (!pauseOn) onChange({ pauseOn: true });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.pause}, ${pause.kind === "none" ? t.loadWithout : pauseLabel(pause.value)}`}
                    hitSlop={VALUE_PILL_HIT_SLOP}
                    testID={pause.kind !== "none" ? "execution-sheet-pause-value" : pauseOn ? "execution-sheet-pause-empty" : "execution-sheet-pause-none"}
                  >
                    <Text style={styles.freeStepperValue}>{pause.kind === "none" ? t.unset : pauseLabel(pause.value)}</Text>
                  </Pressable>
                ),
              accessibilityLabel: t.pause,
              width: freeStepperWidth(freeColumnWidth),
              testID: "execution-sheet-pause-stepper",
            })}
          </DrawerFrame>
        )}
      </DrawerColumns>
    );
  })();
  const formatMovementRows = (
    <>
      {loopWithoutRepetitions ? (
        <FadeText style={styles.emomOverflowAlert} accessibilityRole="alert" testID="execution-sheet-loop-without-repetitions">
          {strings.screens.formatModel.loopWithoutRepetitions}
        </FadeText>
      ) : null}
      {failureRefused ? (
        <FadeText style={styles.durationRefusedNote} accessibilityRole="alert" testID="execution-sheet-max-refused">
          {strings.screens.formatModel.maxLocked}
        </FadeText>
      ) : null}
      {forTimeBlockCountRow ? (
        <DrawerLine title={blockCountLabel} testID="execution-sheet-row-block-count">
          {scalarField("count", { inFrame: true, display: String(draft.count), accessibilityLabel: blockCountLabel, testID: "execution-sheet-block-count" })}
        </DrawerLine>
      ) : null}
      {/* Hermann, 23/12/2026 : « Reprends Figma pour les paramètres globaux et des mouvements du For Time et développe les conformément à ce qui est spécifié (Figma et documentation) » : pas de « Tour fixe / variable » au For time (absent de Figma `15170:27366` et de la spec §4). */}
      {deathBySeriesRow && forTimeTourFrames === null ? (
        <DrawerLine title={seriesTypeLabel} testID="execution-sheet-row-series-type">
          <InlineSegmentedSizeContext.Provider value={FREE_MODE_SEGMENTED_SIZE}>
            {single ? (
              <Pressable onPress={ignorePress} accessible={false} testID="execution-sheet-series-type-absorb">
                {seriesTypeControl}
              </Pressable>
            ) : (
              seriesTypeControl
            )}
          </InlineSegmentedSizeContext.Provider>
        </DrawerLine>
      ) : null}
      <InlineSegmentedSizeContext.Provider value={FREE_MODE_SEGMENTED_SIZE}>
        {forTimeTourFrames !== null ? (
          forTimeTourFrames
        ) : forTimeInlineNoTable && seriesPause !== undefined ? (
          <DrawerColumns testID="execution-sheet-format-load-row">
            <DrawerFrame title={t.columns.load} titleIcon={formatLoadTitle} testID="execution-sheet-row-load">
              {loadControl}
            </DrawerFrame>
            <DrawerFrame title={t.freeDrawer.seriesPause} testID="execution-sheet-row-series-pause">
              {seriesPauseControl}
            </DrawerFrame>
          </DrawerColumns>
        ) : (
          <DrawerLine title={t.columns.load} titleIcon={formatLoadTitle} testID="execution-sheet-row-load">
            {loadControl}
          </DrawerLine>
        )}
      </InlineSegmentedSizeContext.Provider>
    </>
  );
  const freeDrawerBody = (
    <View
      style={[styles.freeDrawer, styles.freeDrawerRoot]}
      onLayout={(event) => {
        // Largeur utile des cadres : marges de la carte retirées.
        const width = Math.round(event.nativeEvent.layout.width) - 2 * DRAWER_CARD_MARGIN;
        setFreeDrawerWidth((current) => (current === width ? current : width));
      }}
      testID={formatDrawer ? "execution-sheet-format-drawer" : "execution-sheet-free-drawer"}
    >
      {/* Règle 2 : un seul cadre blanc pour le Mode et « Autre résultat mesuré », sans filet de séparation. */}
      <DrawerBlock style={styles.freeModeFrame} testID="execution-sheet-frame-execution">
        <InlineSegmentedSizeContext.Provider value={FREE_MODE_SEGMENTED_SIZE}>
          <View style={styles.freeModeRow} testID="execution-sheet-row-mode">
            {freeModeControl}
            {distanceContext !== undefined && draft.mode === "DISTANCE" ? (
              <Reanimated.View
                entering={FREE_SIDES_ENTERING}
                exiting={FREE_SIDES_EXITING}
                style={[styles.freeModeGps, { left: DRAWER_CONTROL_INSET - 1 + freeModeOptionWidth - FREE_MODE_SEGMENTED_SIZE.optionHeight }]}
              >
                <Pressable
                  onPress={() => {
                    chooseInline((base) => toggleDistanceMeasurement(base));
                    distanceContext.onNotice?.(gpsOn ? t.distance.gpsOffNotice : t.distance.gpsOnNotice);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t.distance.gpsToggleSpoken.replace("{state}", gpsOn ? t.distance.on : t.distance.off)}
                  hitSlop={RESULT_GPS_HIT_SLOP}
                  style={[
                    styles.resultGpsButton,
                    { width: FREE_MODE_SEGMENTED_SIZE.optionHeight, height: FREE_MODE_SEGMENTED_SIZE.optionHeight },
                    formatTint !== null ? { backgroundColor: formatTint.tint } : styles.resultGpsButtonPlain,
                  ]}
                  testID="execution-sheet-mode-gps"
                >
                  <KodjoIcon name={gpsOn ? "gps-on" : "gps-off"} size={DISTANCE_GPS_ICON_SIZE} tintColor={colors.primary} testID={gpsOn ? "execution-sheet-mode-gps-on" : "execution-sheet-mode-gps-off"} />
                </Pressable>
              </Reanimated.View>
            ) : null}
          </View>
        </InlineSegmentedSizeContext.Provider>
        {distanceContext !== undefined ? (
          <DrawerMotionContext.Provider value={reportAdvancedMotion}>
            <DrawerReveal open={resultMeasureShown} appearOpen flowOpening testID="execution-sheet-result-measure-drawer">
              <View style={styles.freeResultRow} testID="execution-sheet-row-result-measure">
                <DrawerTitle>{t.distance.resultMeasure}</DrawerTitle>
                {resultMeasureControl()}
              </View>
            </DrawerReveal>
          </DrawerMotionContext.Provider>
        ) : null}
      </DrawerBlock>
      {modeDrawer(
        <View style={styles.freeDrawer}>
          {/* Hermann, 23/12/2026 (vidéo) : « Revois l'animation du passage de séries, variables à des séries identiques, les fondus ne sont
              pas synchronisés » — tableau et cadres en fondu enchaîné sur la durée du déplacement des cadres du dessous (`MOTION_ZONE_MS`,
              celle de la transition de place de la feuille). [Remplacement instantané — remplacé.] */}
          {formatDrawer ? formatMovementRows : showVariableTable ? (
            <Reanimated.View key="free-series-variable" entering={FREE_SERIES_ENTERING} exiting={FREE_SERIES_EXITING} style={styles.freeDrawer}>
              <DrawerBlock style={styles.freeTableFrame} testID="execution-sheet-free-table">
                {seriesTable({ uniformRow: null, switching: seriesSwitch, bare: true })}
              </DrawerBlock>
              <View style={styles.freeLinks}>
                <DrawerLink
                  label={t.addSeries}
                  onPress={() => updateInTable(setSeriesCount(keyboard.flush(draft), draft.count + 1))}
                  disabled={draft.inheritedSeriesCount || draft.count >= EXECUTION_BOUNDS.seriesCount.max}
                  dimmed={draft.inheritedSeriesCount}
                  testID="execution-sheet-add-series"
                />
                {/* Même commande que l'option « Identiques » du Type de série (`chooseSeriesType`), présentée en lien. */}
                {/* Hermann, 23/12/2026 : « Ajoute le symbole de regroupement devant le texte "Regrouper les séries" » (Figma `15275:27623`). */}
                <DrawerLink
                  label={t.freeDrawer.groupSeries}
                  icon={<KodjoIcon name="group-series" testID="execution-sheet-group-series-icon" />}
                  onPress={() => chooseSeriesType("UNIFORM")}
                  testID="execution-sheet-group-series"
                />
              </View>
              {adjustment?.kind === "removal" ? adjustmentMessage : null}
            </Reanimated.View>
          ) : (
            <Reanimated.View key="free-series-uniform" entering={FREE_SERIES_ENTERING} exiting={FREE_SERIES_EXITING} style={styles.freeDrawer}>
              <DrawerColumns testID="execution-sheet-free-series-row">
                {/* Arbitrage de Hermann du 23/12/2026 (point 4) : Séries en stepper − / +, pas de 1, minimum 1 ; un appui sur la valeur ouvre
                    toujours le clavier. Bornes et transition du code (`EXECUTION_BOUNDS.seriesCount`, `setSeriesCount`). */}
                <DrawerFrame title={t.series} testID="execution-sheet-free-frame-series">
                  {freeStepper({
                    value: draft.count,
                    min: EXECUTION_BOUNDS.seriesCount.min,
                    max: EXECUTION_BOUNDS.seriesCount.max,
                    stepRule: (current, direction) => {
                      const next = Math.min(EXECUTION_BOUNDS.seriesCount.max, Math.max(EXECUTION_BOUNDS.seriesCount.min, current + direction));
                      return next === current ? "unavailable" : next;
                    },
                    onStep: (next) => stepDraft((base) => (base.inheritedSeriesCount ? base : setSeriesCount(base, next))),
                    valueNode: scalarField("count", { display: String(draft.count), accessibilityLabel: t.seriesCountRow, inFrame: true, testID: "execution-sheet-uniform-count" }),
                    accessibilityLabel: t.seriesCountRow,
                    width: freeStepperWidth(freeColumnWidth),
                    testID: "execution-sheet-series-stepper",
                  })}
                </DrawerFrame>
                <DrawerFrame title={t.columns[effective.mode ?? "REPETITIONS"]} testID="execution-sheet-free-frame-target">
                  {effective.mode === null ? null : scalarField("uniformTarget", {
                    inFrame: true,
                    display: uniformTargetText,
                    accessibilityLabel: effective.mode === "REPETITIONS" ? t.repetitionsTarget : effective.mode === "DISTANCE" ? t.distance.goal : t.durationGoal,
                    invalid: uniformTargetInvalid || emomOverflow || phaseBelow,
                    invalidHint: uniformTargetHint,
                    testID: "execution-sheet-target",
                  })}
                </DrawerFrame>
              </DrawerColumns>
              <DrawerColumns testID="execution-sheet-free-load-row">
                {/* Hermann, 23/12/2026 : « Déplace le symbole de la charge juste à droite du texte Charge ». [Symbole dans le stepper,
                    devant la valeur — remplacé.] */}
                <DrawerFrame title={t.columns.load} titleIcon={<KodjoIcon name="load-weight" />} testID="execution-sheet-row-load">
                  {freeStepper({
                    value: freeLoadValue,
                    min: -1,
                    max: FREE_LOAD_MAX,
                    stepRule: freeLoadStep,
                    onStep: applyFreeLoad,
                    // Trait « — » : toucher active la charge et ouvre le clavier (commande « Avec » existante, `chooseLoad`).
                    valueNode: uniformLoadShown ? (
                      uniformLoadInput(true)
                    ) : (
                      <Pressable onPress={() => chooseLoad("WITH")} accessibilityRole="button" accessibilityLabel={`${t.load}, ${t.loadWithout}`} hitSlop={VALUE_PILL_HIT_SLOP} testID="execution-sheet-load-none">
                        <Text style={styles.freeStepperValue}>{t.unset}</Text>
                      </Pressable>
                    ),
                    accessibilityLabel: t.load,
                    width: freeStepperWidth(freeColumnWidth),
                    testID: "execution-sheet-load-stepper",
                  })}
                </DrawerFrame>
                <DrawerFrame title={t.freeDrawer.seriesPause} testID="execution-sheet-row-pause">
                  {freeStepper({
                    value: effectiveFirst.pauseSeconds,
                    min: EXECUTION_BOUNDS.pauseSeconds.min,
                    max: EXECUTION_BOUNDS.pauseSeconds.max,
                    stepRule: gridStep(EXECUTION_BOUNDS.pauseSeconds),
                    onStep: (next) => stepDraft((base) => setUniformPause(base, next)),
                    valueNode: scalarField("pause", {
                      inFrame: true,
                      display: effectiveFirst.pauseSeconds === 0 ? t.unset : pauseLabel(effectiveFirst.pauseSeconds),
                      accessibilityLabel: t.pause,
                      testID: "execution-sheet-pause",
                    }),
                    accessibilityLabel: t.pause,
                    width: freeStepperWidth(freeColumnWidth),
                    testID: "execution-sheet-pause-stepper",
                  })}
                </DrawerFrame>
              </DrawerColumns>
              {/* Même commande que l'option « Variables » du Type de série (`chooseSeriesType`), présentée en lien sous Charge. */}
              <View style={styles.freeLinks}>
                {/* Hermann, 23/12/2026 : symbole « personnaliser » (inverse de Regrouper) à la place du « + ». */}
                <DrawerLink
                  label={t.freeDrawer.customizeSeries}
                  icon={<KodjoIcon name="customize-series" {...(variableUnavailable ? { tintColor: colors.disabled } : {})} testID="execution-sheet-customize-series-icon" />}
                  onPress={() => chooseSeriesType("VARIABLE")}
                  disabled={variableUnavailable}
                  testID="execution-sheet-customize-series"
                />
              </View>
            </Reanimated.View>
          )}
          {/* Règle 4 et partie A.4 du prompt (spec §4) : carte « Exécution des deux côtés ? » — titre et bascule Non | Oui ; avec Oui,
              options Par côté | Alterné (données de côté existantes : `RIGHT_LEFT` + `BY_SIDE` / `BY_SERIES`, transitions `chooseSide`
              et `chooseNativeSideOrder`) ; « Pause entre les côtés » à droite seulement avec Par côté, dans la condition actuelle
              (`sideSettingsShown`). L'ordre n'existe qu'à N > 1 (`sideOrderShown`, inchangé). */}
          {/* Hermann, 23/12/2026 (2e vidéo, après rechargement) : les cadres des deux côtés et du bip restaient en retard sur le reste de la
              carte. Même enveloppe que les phases (`SheetMotionView`, transition de place de la feuille, qui suit le tiroir). */}
          <SheetMotionView appear={false} testID="execution-sheet-motion-sides">
          <DrawerBlock testID="execution-sheet-frame-sides">
            <View
              style={styles.freeSidesHead}
              onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout;
                setSideRowBox((current) => (current !== null && sameBox(current, y, height) ? current : { y, height }));
              }}
              testID="execution-sheet-row-side"
            >
              <DrawerTitle>{t.freeDrawer.sidesTitle}</DrawerTitle>
              <InlineSegmentedSizeContext.Provider value={FREE_SIDES_SEGMENTED_SIZE}>
                <SegmentedControl<SideChoice>
                  variant="inline"
                  fixedOrder
                  optionWidth={FREE_SIDES_OPTION_WIDTH}
                  options={[
                    { value: "WITHOUT", label: t.freeDrawer.sidesNo },
                    { value: "WITH", label: t.freeDrawer.sidesYes },
                  ]}
                  value={sideChoice}
                  onChange={chooseSide}
                  accessibilityLabel={t.freeDrawer.sidesTitle}
                  testID="execution-sheet-side-control"
                />
              </InlineSegmentedSizeContext.Provider>
            </View>
            {/* Hermann, 23/12/2026 (organisation de l'exécution entre les côtés) : « Lorsqu'il n'y a qu'une série, la pause […] n'est pas
                dans un cadre mais une ligne en dessous de la première, séparée par un trait horizontal, avec les steppers à droite alignés
                avec les autres » ; « lorsqu'il y a plus d'une série, si "par côté" est sélectionné, la pause devient le cadre tel que
                définit actuellement, pas de changement mais une transition douce » ; « quand on appuie sur le symbole "alterné", il reste
                deux cadres de largeur identique, le cadre alterné reste à gauche. La transition ne doit pas être brusque mais par morphing ».
                Alterné toujours à gauche, Par côté à droite : les cadres changent de largeur sur place (`FREE_SIDES_LAYOUT`), la pause
                apparaît et disparaît en fondu. [Une série : cadre de pause dans la bande ; Alterné sélectionné : à droite, Par côté en
                tuile de 44 à gauche — remplacé.] */}
            {/* Hermann, 23/12/2026 (vidéo) : « Corrige le défaut de synchronisation de déplacement des deux lignes "Exécution des..." et
                "Bip..." » — plus d'animation de place propre à ces cadres (elle retardait leur déplacement sur celui du tiroir) ; la partie
                Oui s'ouvre et se ferme en tiroir (`DrawerReveal`, mouvement suivi par la carte). [`LinearTransition` sur le cadre des deux
                côtés et la ligne du bip — remplacé.] */}
            <DrawerMotionContext.Provider value={reportAdvancedMotion}>
            <DrawerReveal open={sideSettingsShown} appearOpen flowOpening testID="execution-sheet-sides-drawer">
            {!sideOrderShown ? (
              <Reanimated.View entering={FREE_SIDES_ENTERING} exiting={FREE_SIDES_EXITING} testID="execution-sheet-row-side-recovery">
                <View style={styles.freeSidesDivider} />
                <View style={styles.freeSidesRecoveryLine}>
                  <DrawerTitle>{t.sideRecovery}</DrawerTitle>
                  {freeStepper({
                    value: draft.sideRecoverySeconds,
                    min: EXECUTION_BOUNDS.sideRecoverySeconds.min,
                    max: EXECUTION_BOUNDS.sideRecoverySeconds.max,
                    stepRule: gridStep(EXECUTION_BOUNDS.sideRecoverySeconds),
                    onStep: (next) => stepDraft((base) => setSideRecovery(base, next)),
                    valueNode: scalarField("sideRecovery", {
                      inFrame: true,
                      display: pauseLabel(draft.sideRecoverySeconds),
                      accessibilityLabel: t.sideRecovery,
                      testID: "execution-sheet-side-recovery",
                      profileDefault: openedPendingDefaults && !openedBilateral,
                    }),
                    accessibilityLabel: t.sideRecovery,
                    width: freeStepperWidth(freeColumnWidth),
                    testID: "execution-sheet-side-recovery-stepper",
                  })}
                </View>
              </Reanimated.View>
            ) : (
              <Reanimated.View style={styles.freeSidesBand} entering={FREE_SIDES_ENTERING} exiting={FREE_SIDES_EXITING}>
                {FREE_SIDE_ORDER_TILES.map((order) => {
                  const selected = order === sideOrder;
                  const dots = order === "BY_SIDE" ? FREE_DOTS_BY_SIDE : FREE_DOTS_BY_SERIES;
                  // Hermann, 23/12/2026 : « la hauteur du cadre des options Par côté et alterné doit être celle de Charge » ; « lorsque Alterné
                  // est sélectionné les deux cadre doivent faire la même largeur » — largeurs calculées (`freeSideSlotWidth`), hauteur 76.
                  const slotWidth = freeSideSlotWidth(order);
                  const wide = sideOrder === "BY_SERIES" || order === "BY_SIDE";
                  return (
                    <Reanimated.View key={order} layout={FREE_SIDES_LAYOUT} style={slotWidth === undefined ? styles.freeSideOrderSlotWide : { width: slotWidth }}>
                      <Pressable
                        onPress={() => chooseNativeSideOrder(order)}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`${t.freeDrawer.sideOrders[order]}, ${t.sideOrders[order]}`}
                        style={[
                          selected || wide ? styles.freeSideOrderSelected : styles.freeSideOrderIdle,
                          // Hermann, 23/12/2026 : « La couleur de fond du cadre des options d'exécution des deux côtés, et des pastille n'est
                          // pas conforme au ton de l'exercice libre » — teinte de l'exercice libre (option choisie : `tint`, autre : `light`,
                          // comme les options du Mode). [#F8C6C6 et #E8EBF0 — remplacés.]
                          formatTint === null ? null : { backgroundColor: selected ? formatTint.tint : formatTint.light },
                        ]}
                        testID={`execution-sheet-side-order-${order}`}
                      >
                        {/* Hermann, 23/12/2026 : « Corrige le format de Par côté (taille des cercles, texte manquant) » — cadre large non choisi :
                            mêmes cercles et libellé que l'option choisie. Seule la tuile étroite (Alterné, quand Par côté est choisi) garde
                            les petits cercles sans texte. [Petits cercles sans libellé — remplacé.] */}
                        <View style={selected || wide ? styles.freeSideDots : styles.freeSideDotsSmall}>
                          {dots.map((filled, index) => (
                            <Fragment key={index}>
                            {/* Hermann, 23/12/2026 : « Lorsqu'il y a une pause entre les côtés, un cercle gris doit apparaître au milieu des
                                quatre cercles de l'illustration Par côté, il disparaît s'il n'y a pas de pause. » */}
                            {order === "BY_SIDE" && index === 2 && draft.sideRecoverySeconds > 0 ? (
                              <Reanimated.View
                                entering={FREE_SIDES_ENTERING}
                                exiting={FREE_SIDES_EXITING}
                                style={[styles.freeSidePauseDot, selected || wide ? null : styles.freeSidePauseDotSmall]}
                                testID="execution-sheet-side-pause-dot"
                              />
                            ) : null}
                            <KodjoIcon
                              name={selected || wide ? (filled ? "sides-dot-filled" : "sides-dot-outline") : filled ? "sides-dot-small-filled" : "sides-dot-small-outline"}
                              // Pastilles au ton de l'exercice libre (`dark`) : pleine (droite) opaque, contour (gauche) atténuée.
                              {...(formatTint === null ? {} : { tintColor: formatTint.dark, opacity: filled ? 1 : FREE_SIDE_DOT_LIGHT_OPACITY })}
                            />
                            </Fragment>
                          ))}
                        </View>
                        {selected || wide ? <Text style={[styles.freeSideOrderLabel, selected ? null : styles.freeSideOrderLabelIdle]}>{t.freeDrawer.sideOrders[order]}</Text> : null}
                      </Pressable>
                    </Reanimated.View>
                  );
                })}
                {sideOrder === "BY_SIDE" ? (
                  <Reanimated.View entering={FREE_SIDES_ENTERING} exiting={FREE_SIDES_EXITING} layout={FREE_SIDES_LAYOUT}>
                    <DrawerFrame
                      title={t.sideRecovery}
                      style={[styles.freeSideRecovery, freeSideRecoveryWidth === undefined ? null : { width: freeSideRecoveryWidth }]}
                      testID="execution-sheet-row-side-recovery"
                    >
                        {freeStepper({
                          value: draft.sideRecoverySeconds,
                          min: EXECUTION_BOUNDS.sideRecoverySeconds.min,
                          max: EXECUTION_BOUNDS.sideRecoverySeconds.max,
                          stepRule: gridStep(EXECUTION_BOUNDS.sideRecoverySeconds),
                          onStep: (next) => stepDraft((base) => setSideRecovery(base, next)),
                          valueNode: scalarField("sideRecovery", {
                            inFrame: true,
                            display: pauseLabel(draft.sideRecoverySeconds),
                            accessibilityLabel: t.sideRecovery,
                            testID: "execution-sheet-side-recovery",
                            profileDefault: openedPendingDefaults && !openedBilateral,
                          }),
                          accessibilityLabel: t.sideRecovery,
                          width: freeStepperWidth(freeSideRecoveryWidth),
                          testID: "execution-sheet-side-recovery-stepper",
                        })}
                    </DrawerFrame>
                  </Reanimated.View>
                ) : null}
              </Reanimated.View>
            )}
            </DrawerReveal>
            </DrawerMotionContext.Provider>
          </DrawerBlock>
          </SheetMotionView>
          {/* Règle 5 et partie A.1 (spec §4) : Bip de cadence, ligne de 38 ; stepper à trait (0 = Sans) ou valeur, pas de 1 s dans les
              bornes du code, icône haut-parleur ; clavier existant (`beep`) avec raccourcis. [Segmenté Autre / 1″ / Sans — remplacé.] */}
          {/* Hermann, 23/12/2026 : « Déplace le symbole du bip en dehors du stepper et mets le juste à droite de cadence » ; « Aligne le
              stepper gauche de cadence avec celui de Pause » — stepper de la largeur de celui de Pause, aligné à droite comme lui.
              [Symbole devant la valeur, stepper de 146 — remplacé.] */}
          <SheetMotionView appear={false} testID="execution-sheet-motion-beep">
          <DrawerLine title={t.freeDrawer.beep} titleIcon={<KodjoIcon name="cadence-speaker" />} testID="execution-sheet-row-beep">
            {freeStepper({
              value: draft.cadenceBeepIntervalSeconds,
              min: EXECUTION_BOUNDS.cadenceBeepIntervalSeconds.min,
              max: EXECUTION_BOUNDS.cadenceBeepIntervalSeconds.max,
              stepRule: (current, direction) => {
                const next = Math.min(EXECUTION_BOUNDS.cadenceBeepIntervalSeconds.max, Math.max(EXECUTION_BOUNDS.cadenceBeepIntervalSeconds.min, current + direction));
                return next === current ? "unavailable" : next;
              },
              onStep: (next) => stepDraft((base) => setCadenceBeep(base, next)),
              valueNode: scalarField("beep", {
                inFrame: true,
                display: draft.cadenceBeepIntervalSeconds === 0 ? t.unset : beepLabel(draft.cadenceBeepIntervalSeconds),
                accessibilityLabel: t.cadence,
                testID: "execution-sheet-beep",
              }),
              accessibilityLabel: t.cadence,
              width: freeStepperWidth(freeColumnWidth) ?? FREE_BEEP_STEPPER_WIDTH,
              testID: "execution-sheet-beep-stepper",
            })}
          </DrawerLine>
          </SheetMotionView>
          {/* Règle 5 : Phases du mouvement, cadre blanc pleine largeur ; sélecteur et tableau existants. */}
          {phasesGroup === null ? null : (
            <DrawerBlock style={styles.freeRowsFrame} testID="execution-sheet-frame-phases">
              {phasesGroup}
            </DrawerBlock>
          )}
          {/* Message existant du cycle des phases (décision du 09/11/2026), sous les phases. */}
          {phaseBelow && phaseIssues.cycleSeconds !== null ? (
            <FadeText style={styles.emomOverflowAlert} accessibilityRole="alert" testID="execution-sheet-phase-cycle-below">
              {t.phaseCycleBelow.replace("{cycle}", formatPhraseDuration(phaseIssues.cycleSeconds))}
            </FadeText>
          ) : null}
          {/* Récupération après l'exercice : ligne existante, conservée (règle 7 : rien d'existant n'est retiré). */}
          {/* Hermann, 23/12/2026 : « Retire le cadre de la récupération entre deux exercices, cette donnée sera renseignée directement
              de la composition de séance » (D-720 : la récupération quitte les paramètres ; valeur enregistrée conservée).
              [Cadre « Récupération » en bas du tiroir — remplacé.] */}
        </View>,
        "execution-sheet-mode-drawer-free",
      )}
    </View>
  );

  // D-608 (D-573 point 5) : page « Exercice libre » — contenu posé dans l'écran hôte, sans `Modal` ni voile.
  const frame = (content: ReactNode) =>
    inlineMode ? (
      <View ref={scrimRef} onLayout={measureContainerBottom} testID="execution-sheet-inline">
        {content}
      </View>
    ) : pageMode ? (
      <View ref={scrimRef} style={styles.pageRoot} onLayout={measureContainerBottom} testID="execution-sheet-page">
        {content}
      </View>
    ) : !hostScreenFocused ? (
      // Recette du 26/11/2026 (après-midi) : pendant le recouvrement, la `Modal` n'est pas montée du tout — sa vue hôte, plein
      // écran dans l'écran hôte, ne peut plus y rester sans feuille et bloquer les touchers (voir `useHostScreenFocused`).
      // [Avant : `Modal` montée avec `visible={false}` — remplacé.]
      null
    ) : (
    <Modal
      transparent
      // Remarque e du 26/11/2026 : retirée pendant qu'un écran poussé d'ailleurs (rappel touché) recouvre l'écran hôte,
      // présentée de nouveau au retour, une fois la transition terminée — sinon affichée sans toucher actif.
      visible
      // Constat d (carte de la Composition) : voile animé ci-dessous, à la durée de la feuille.
      animationType={cardMotion ? "none" : "fade"}
      onRequestClose={handleCancel}
      testID="execution-sheet-modal"
    >
      <View
        ref={scrimRef}
        style={[styles.scrim, cardMotion ? styles.scrimTransparent : null]}
        pointerEvents={isClosing ? "none" : "auto"}
        onLayout={measureContainerBottom}
        testID="execution-sheet-scrim"
      >
        {cardMotion ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.scrimShade, { opacity: scrimOpacity }]}
            testID="execution-sheet-scrim-shade"
          />
        ) : null}
        {content}
      </View>
    </Modal>
    );

  /**
   * PRE-5 story 2.2 (FR-25) — barre du clavier de la Feuille (« ← Précédent », « Suivant → », « Fermer », « À l'échec », « ± »).
   * Recette iPhone du 26/11/2026 (soir), Hermann : « La barre d'options du clavier n'est pas synchronisée » ; « Exercice libre,
   * cadence : le clavier n'est pas synchronisé » ; « exercice libre : le clavier doit présenter la barre d'option précédent - suivant
   * - Fermer » — barre RATTACHÉE au clavier natif (iOS) : chaque champ de la Feuille (`KeyboardField`, hors libellés de phase) porte
   * son `InputAccessoryView`, que le système monte et descend avec le clavier (modale et page « Exercice libre »). Toujours rendue :
   * sa hauteur est connue d'iOS dès le focus. [Barre en position absolue, remontée en JS (RC-1) — remplacée.]
   */
  const sheetKeyboardBar: KeyboardAccessorySource = {
    withText: false,
    bar: (
      <KeyboardAccessoryBar
        key={barAnimated ? "outside" : "table"}
        attached
        reduceMotion={reduceMotion}
        canPrevious={keyboardChain !== undefined ? chainPrevious !== null : keyboard.canPrevious}
        canNext={keyboardChain !== undefined ? chainNext !== null : keyboard.canNext}
        onPrevious={keyboardChain !== undefined ? () => chainPrevious?.() : keyboard.previous}
        onNext={keyboardChain !== undefined ? () => chainNext?.() : keyboard.next}
        onClose={keyboard.close}
        shortcuts={freeShortcuts}
        failure={keyboard.failureAvailable && cellFailureAllowed ? { selected: keyboard.failureSelected, onPress: keyboard.toggleFailure } : null}
        // Recette du 08/12/2026 (autres remarques, c) : Cible commune — « À l'échec » au premier emplacement de la barre des champs.
        option={uniformFailureButton === null ? null : { ...uniformFailureButton, label: strings.executionParameters.sheet.keyboardBar.failure, testID: "execution-sheet-keyboard-failure" }}
        // Recette du 07/11/2026 : Incrément par tour AMRAP signé (complément du 5 novembre, §8) — « ± » de la barre.
        // Recette iPhone du 09/12/2026 (Hermann, autres remarques b, arbitrage A) : même « ± » pour l'incrément par intervalle du Death by.
        sign={
          (format?.key === "AMRAP" || format?.key === "DEATH_BY") &&
          activeKeyboardField !== null &&
          activeKeyboardField.kind === "scalar" &&
          activeKeyboardField.field === "formatIncrement"
            ? { negative: formatIncrement < 0, onPress: () => setFormatSetting("incrementPerRound", -formatIncrement) }
            : null
        }
        // Lot 1 Distance (conception § 3) : bouton d'unité de la distance en cours de saisie.
        distanceUnit={keyboardUnitMenu === null ? distanceUnitButton : null}
        // Recette du 11/12/2026 (autres remarques, b) : liste des unités (objectifs).
        unitMenu={keyboardUnitMenu}
        // Décision du 06/11/2026 (constat c) : champs hors tableau — barre des Formats (fondu lent).
        animated={barAnimated}
      />
    ),
  };

  return frame(
        // Q39 (Hermann, 2026-10-17, E-13) : la montée (`sheetEntry`, fil natif, inchangée) porte sur un cadre transparent plein
        // écran ; la surface blanche, ancrée en bas à l'intérieur, glisse vers sa nouvelle hauteur (Reanimated, fil UI) quand une
        // ligne apparaît ou disparaît, au lieu de sauter. Page : ni montée ni ancrage en bas, la surface occupe l'écran hôte.
        <Animated.View
          style={inlineMode ? null : pageMode ? styles.pageRoot : [styles.sheetFrame, { transform: [{ translateY: sheetEntry }] }]}
          accessibilityViewIsModal={!pageMode}
          testID="execution-sheet"
        >
          <SheetMotionProvider reduceMotion={reduceMotion}>
            <DrawerFollowContext.Provider value={alignedInline ? advancedLayoutFollow.active : undefined}>
            <SheetMotionView
              appear={false}
              followDrawer={alignedInline ? advancedLayoutFollow.active : undefined}
              // Point B du 26/11/2026 : place libre au-dessus de la feuille, limite de sa remontée avec le clavier.
              {...(pageMode
                ? {}
                : {
                    onLayout: (event: LayoutChangeEvent) => {
                      const { height } = event.nativeEvent.layout;
                      sheetHeadroom.set(Math.max(0, sheetMaxHeight - height));
                      setSheetHeight((current) => (current === height ? current : height));
                    },
                  })}
              style={
                inlineMode
                  ? [styles.sheet, styles.inlineSheet]
                  : pageMode
                  ? [styles.sheet, styles.pageSheet, { paddingBottom: insets.bottom }]
                  : [styles.sheet, { maxHeight: sheetMaxHeight, paddingBottom: insets.bottom }, keyboardLiftStyle]
              }
              testID="execution-sheet-surface"
            >
              {/* D-642 (03/12/2026) : en place, ni en-tête ni part fondue — la carte porte le nom ; chaque modification s'applique. */}
              {inlineMode ? null : (
              <>
              <View
                style={[{ backgroundColor: headerTint }, pageMode ? styles.pageContext : null]}
                testID={freeFormat ? "execution-sheet-free-context" : "execution-sheet-header-tint"}
              >
              {/* Recette iPhone du 26/11/2026 (après-midi), point A, Hermann : « Pas de barre horizontale au-dessus du titre. Fermeture
                  uniquement par la croix (sans valider) ou la coche (valide) ; le glissé vers le bas est désactivé. » et « centrer
                  verticalement le texte avec les bords haut et bas de la zone colorée » : plus de poignée, la zone colorée se réduit à
                  l'en-tête, dont le titre est centré verticalement. [Poignée `handle` (50 × 4, marge haute 8) — retirée.] */}
              {pageMode ? <View style={styles.pageHeaderTop} /> : null}
              {/* En-tête « Fermer et valider » partagé (Complément du 5 novembre 2026, §18–§19). Story 3.8 (AC5) : ✓ grisé
                  (Brouillon invalide) mais surface ouverte — l'appui reste reçu pour fermer la surface (`absorbSheetCommand`) ;
                  l'état d'accessibilité suit l'activabilité réelle, le libellé garde « indisponible… » et le rendu reste grisé. */}
              <ModalHeader
                // Recette du 07/11/2026 : nom du Format dans le titre (Figma « Paramètres d'exécution AMRAP »).
                // D-608 : nom du mouvement sur une ligne, « … » s'il est trop long ; les autres titres restent non limités (T-61, AC7).
                // [Une ligne — remplacé le 26/11/2026, recette iPhone (après-midi), point A, Hermann : « Mettre le titre de la modale des
                // paramètres d'exécution sur deux lignes s'il est trop long » : deux lignes au plus, puis « … ».]
                {...(!freeFormat && movementName !== undefined && movementName.trim() !== "" ? { titleNumberOfLines: 2 } : {})}
                title={
                  freeFormat
                    ? t.freeTitle
                    : movementName !== undefined && movementName.trim() !== ""
                      ? movementName
                    : format !== undefined
                      ? `${t.title} ${strings.executionParameters.format.names[format.key]}`
                      : quickFormatName !== undefined
                        ? `${t.title} ${quickFormatName}`
                        : t.title
                }
                onCancel={handleCancel}
                // Recette iPhone du 30/11/2026 (constat a, Hermann : « Exercice libre, choix d'un mouvement sans utiliser la recherche,
                // puis « Ajouter ce mouvement » : remplacer le bouton retour par un bouton croix. ») : page « Exercice libre » — croix,
                // qui ferme sans ajouter (comme la croix du choix du mouvement) ; « Changer » ramène au choix du mouvement.
                // [Flèche de retour vers le choix du mouvement (`cancelIcon: "back"`) — remplacée.]
                cancelLabel={pageMode ? t.freeChooseCloseAccessibilityLabel : t.cancelAccessibilityLabel}
                onValidate={handleValidate}
                validateEnabled={validation.ok && !loopWithoutRepetitions && !beepPending}
                validateDisabled={validateDisabled}
                validateLabel={validateLabel}
                testIDPrefix="execution-sheet"
              />
              {freeFormat ? (
                <Text style={styles.freeTagline} testID="execution-sheet-free-tagline">
                  {t.freeTagline}
                </Text>
              ) : null}
              </View>
              {/* D-608 : part fondue de la zone colorée, même rampe que les questionnaires (`ContextBand`, D-224) ; plus de trait. */}
              <View pointerEvents="none" style={styles.freeFade} testID={freeFormat ? "execution-sheet-free-fade" : "execution-sheet-header-fade"}>
                {FREE_FADE_LAYERS.map((layer) => (
                  <View key={layer.height} style={[styles.freeFadeLayer, { height: layer.height, opacity: layer.opacity, backgroundColor: headerTint }]} />
                ))}
              </View>
              </>
              )}
              {/* Recette iPhone du 08/11/2026 (Autres constats, Hermann : « si on met 40 + 30 dans deux exercices différents de la même série
                  de la composition de séance, on ne peut sauvegarder (ok) mais il n'y a pas de message d'explication […] Même chose pour
                  tout type d'EMOM mais quand on met une durée sur un exercice supérieur à la durée de l'intervalle ») — cause : le message
                  était rendu sous la ligne Intervalle, absente pour un membre d'un Circuit EMOM « dans chaque intervalle » et souvent hors
                  de vue pendant la saisie des séries. Il est posé sous l'en-tête, à côté de ✓ indisponible, toujours visible. */}
              {/* [Message sous l'en-tête (08/11/2026 après-midi) — déplacé sous le cadre Séries le 08/11/2026 au soir (Hermann : « Mettre
                  le texte sous le tableau, sans le cadre gris »).] */}

              <SheetMotionScrollView
                ref={bodyRef}
                // Essai du 09/12/2026 : surface et corps suivent le même garde ; leurs transitions habituelles restent actives au repos.
                followDrawer={alignedInline ? advancedLayoutFollow.active : undefined}
                transition={alignedInline || (!inlineMode && advancedStill)}
                style={pageMode ? [styles.body, styles.pageBody] : styles.body}
                // Recette iPhone du 26/11/2026 (après-midi), point A, Hermann : « La hauteur de la modale s'adapte au contenu : aucun espace
                // superflu entre le dernier cadre et le bord de l'écran. » — modale : sous le dernier cadre, l'écart entre deux cadres
                // (puis la zone de l'indicateur d'accueil). [Marge basse de 24 — remplacée pour la modale ; page inchangée.]
                contentContainerStyle={inlineMode ? [styles.bodyContent, styles.inlineBodyContent, formatLook ? styles.inlineBodyFormatLook : null, frameless ? styles.inlineBodyFrameless : null, alignedInline ? styles.inlineBodyAdvanced : null] : pageMode ? styles.bodyContent : [styles.bodyContent, styles.bodyContentModal]}
                keyboardShouldPersistTaps="handled"
                // PRE-5 story 2.2 (FR-24, AD-26) : course de défilement sous le clavier (prop
                // standard iOS) et offset suivi pour ramener la ligne active au-dessus du clavier.
                // Point B du 26/11/2026 : page seulement ; la modale remonte avec le clavier et reçoit le reste en marge de défilement
                // (`keyboardScrollInset`), sans second mouvement ni rebond (`bounces`, point A : aucun glissé vers le bas).
                // Recette du 27/11/2026 (matin) : page comme modale — marge de défilement et défilement synchronisé sur le clavier
                // (`keyboardGlide`), sans la course ajoutée par iOS, qui défilait selon sa propre règle puis laissait la révélation
                // finir après le clavier. `scrollToOverflowEnabled` : le défilement synchronisé n'est pas borné avant l'arrivée de la marge.
                automaticallyAdjustKeyboardInsets={false}
                contentInset={{ bottom: keyboardScrollInset }}
                scrollIndicatorInsets={{ bottom: keyboardScrollInset }}
                scrollToOverflowEnabled
                {...(pageMode ? {} : { bounces: false })}
                onScroll={keyboard.onScroll}
                scrollEventThrottle={16}
                // D-642 (03/12/2026) : en place, c'est la liste de la Composition qui défile.
                scrollEnabled={!isDraggingRow && !inlineMode}
                onLayout={(event) => {
                  viewportHeightRef.current = event.nativeEvent.layout.height;
                }}
                onContentSizeChange={(_width, height) => {
                  contentHeightRef.current = height;
                  // Q41 : feuille à sa hauteur maximale et réserve ajoutée sous le groupe :
                  // le corps défile jusqu'au bas pour montrer le panneau en entier.
                  if (contentRoom > 0 && height > viewportHeightRef.current + 1) {
                    scrollRef.current?.scrollToEnd({ animated: !reduceMotion });
                  }
                }}
                testID="execution-sheet-body"
              >
                {/* Q41 : hôte des panneaux sans flèche — le groupe, la réserve éventuelle
                    sous le groupe, puis la zone de toucher extérieur et le panneau, rendus
                    au-dessus des lignes.
                    Story 3.3 (AD-15, T23) : un appui dans le corps qui n'atteint aucun
                    contrôle (libellé, fond du groupe, marge) range un champ ± ouvert, sans
                    bouton Annuler ; les valeurs restent dans le Brouillon de la Feuille.
                    Non accessible : n'altère pas le parcours VoiceOver des lignes. */}
                <FreeLayoutContext.Provider value={freeFormat}>
                <CompactRowsContext.Provider value={frameless}>
                <RowExtraPaddingContext.Provider value={alignedInline ? 2 : 0}>
                <InlineSegmentedSizeContext.Provider value={frameless ? COMPACT_SEGMENTED_SIZE : null}>
                {/* Point B du 26/11/2026 : champ actif agrandi dans la modale. Recette iPhone du 27/11/2026 (matin), Hermann :
                    « Exercice libre, modale paramètres d'exécution : le focus sur les champs ne respecte pas ce format » — aussi dans
                    la page « Exercice libre » (standard unique du focus). [Page sans agrandissement ni liseré — remplacé.] */}
                <KeyboardFieldGrowContext.Provider value={keyboardFieldGrow}>
                <KeyboardAccessoryContext.Provider value={sheetKeyboardBar}>
                <Pressable
                  onPress={() => dispatchSurface({ type: "outside" })}
                  accessible={false}
                  testID="execution-sheet-panel-host"
                >
                {/* T23 : la zone d'appui extérieur couvre aussi les marges du corps défilant
                    (dessus, côtés, et sous la dernière ligne), sous toutes les lignes. */}
                <Pressable
                  onPress={() => dispatchSurface({ type: "outside" })}
                  accessible={false}
                  style={styles.bodyOutside}
                  testID="execution-sheet-body-outside"
                />
                {/* PRE-5 story 2.4 (FR-26, AD-28) : quatre cadres gris arrondis, espacés de 8,
                    enfants directs de l'hôte des panneaux (repère `anchorTop`). Chaque cadre
                    glisse quand son contenu change (Q39) ; séparateurs seulement entre les
                    lignes d'un même cadre. */}
                {/* PRE-9 (CE-FMT-04) : réglages de Format de l'Exercice, dans les cadres existants (recette du 07/11/2026).
                    [Cadre séparé « {format} » — remplacé.] */}
                {/* D-608 (D-573 point 5, Hermann, 26/11/2026 ; Figma « Exercice libre — Modale de type format » `13269:26160`, « Cadre —
                    Mouvement et phases ») : le mouvement et ses phases dans un même cadre, en tête. « Changer » : aucun parcours de
                    changement du mouvement d'un exercice existant — action non rendue, À CLARIFIER. [Intitulé « Paramètres d'exécution »
                    au-dessus des cadres (D-606, Figma `13242:26255`) — remplacé le 26/11/2026 par D-608 (Figma `13269:26160`).] */}
                {movementDrawer ? freeDrawerBody : (<>
                {freeFormat ? (
                  <SheetMotionView
                    appear={false}
                    onLayout={trackFrame("phases")}
                    style={frameStyle("movement")}
                    testID="execution-sheet-frame-movement"
                  >
                    <Row label={t.freeMovement} labelNode={<Text style={styles.freeMovementLabel}>{t.freeMovement}</Text>} testID="execution-sheet-row-movement">
                      {/* D-608 (D-573 point 5, 26/11/2026) : « Changer » ramène au choix du mouvement (page de création). */}
                      {onChangeMovement !== undefined ? (
                        <Pressable
                          onPress={() => {
                            if (absorbSheetCommand()) return;
                            onChangeMovement();
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={t.freeChangeAccessibilityLabel}
                          hitSlop={8}
                          testID="execution-sheet-change-movement"
                        >
                          <Text style={styles.freeChangeLink}>{t.freeChange}</Text>
                        </Pressable>
                      ) : null}
                    </Row>
                    {freeMovement !== undefined ? (
                      <>
                        <Separator />
                        <SelectedMovementCard
                          movement={freeMovement.movement}
                          levelRank={freeMovement.levelRank}
                          onPhotoPress={freeMovement.onPhotoPress}
                          variant="row"
                          testID="execution-sheet-movement-card"
                        />
                      </>
                    ) : null}
                    {phasesGroup === null ? null : (
                      <>
                        <Separator />
                        {phasesGroup}
                      </>
                    )}
                  </SheetMotionView>
                ) : null}
                {/* Cadre Exécution : Mode, Condition d'arrêt. D-604 : absent en départ rapide (Charge et De chaque côté seulement). */}
                {/* Recette du 26/11/2026 (après-midi) : Renforcement — cadre 1 « Mode », toujours présent. */}
                {!executionFrameShown ? null : (
                <SheetMotionView
                  appear={false}
                  onLayout={trackFrame("execution")}
                  style={frameStyle("execution")}
                  testID="execution-sheet-frame-execution"
                >
                  {frameDivider("execution")}
                  {/* Recette du 08/12/2026 (Hermann : « ajoute 2px au dessus de la ligne des modes »). */}
                  <Row topSpace={alignedInline ? 2 : 0} label={t.mode} testID="execution-sheet-row-mode">
                    {modeControl}
                  </Row>
                  {modeDrawer(<>
                  {forTimeBlockCountRow ? (
                    <>
                      <Separator />
                      <Row label={blockCountLabel} selected={isOpen(scalarSurface("count"))} testID="execution-sheet-row-block-count">
                        {scalarField("count", {
                          display: String(draft.count),
                          accessibilityLabel: blockCountLabel,
                          testID: "execution-sheet-block-count",
                        })}
                      </Row>
                    </>
                  ) : null}
                  {/* Recette du 30/11/2026 (constat G) : À l'échec — Nombre de séries sous Mode. */}
                  {quickFailureRows ? (
                    <>
                      <Separator />
                      <Row label={t.seriesCountRow} selected={isOpen(scalarSurface("count"))} testID="execution-sheet-row-series-count">
                        {scalarField("count", {
                          display: String(draft.count),
                          accessibilityLabel: t.seriesCountRow,
                          testID: "execution-sheet-series-count",
                        })}
                      </Row>
                    </>
                  ) : null}
                  {/* D-688 (1) (Hermann, 14/12/2026) : plus de ligne « Condition d'arrêt » — la condition est portée par la cellule Cible
                      (bouton « À l'échec » du clavier). [Ligne « À l'échec | À l'objectif », absente en For time et en départ rapide
                      (D-607) — remplacé.] */}
                  {advancedInline && distanceContext !== undefined ? (
                    /*
                     * Recette iPhone du 09/12/2026 (Hermann : « je me rends compte que l'animation n'est pas en mode tiroir », vidéo
                     * `ScreenRecording_12-09-2026_11-43-45`) : exercice libre déplié — ligne en tiroir, comme « Paramètres avancés »
                     * (`DrawerReveal`, 800 ms) : à l'apparition la zone s'étend et la ligne sort de sous « Condition d'arrêt » ; au
                     * retrait la zone se referme vers le haut. Séparateur immobile au-dessus (recette du 08/12). Posée ouverte avec la
                     * carte. [`SheetMotionView drawer` — remplacé en place ; feuille inchangée.]
                     */
                    <DrawerMotionContext.Provider value={reportAdvancedMotion}>
                      <DrawerReveal
                        open={resultMeasureShown}
                        appearOpen
                        flowOpening
                        fixedTop={<View style={styles.separator} />}
                        testID="execution-sheet-result-measure-drawer"
                      >
                        <SheetMotionWithoutEntering>
                          <SheetMotionGroupMount>
                            <Row label={t.distance.resultMeasure} testID="execution-sheet-row-result-measure">
                              {resultMeasureControl()}
                            </Row>
                          </SheetMotionGroupMount>
                        </SheetMotionWithoutEntering>
                      </DrawerReveal>
                    </DrawerMotionContext.Provider>
                  ) : resultMeasureShown && !quickResultMeasure ? (
                    // Recette iPhone du 08/12/2026 (« Affichage / Disparition de la ligne des résultats mesurés ») : ligne en tiroir.
                    // [Ligne posée et retirée d'un coup — remplacé.]
                    // Recette du 08/12/2026 (« la ligne de séparation […] doit être présente tout le temps ») : séparateur immobile.
                    <SheetMotionView drawer fixedTop={<View style={styles.separator} />} testID="execution-sheet-result-measure-motion">
                      <Separator hidden />
                      <Row label={t.distance.resultMeasure} testID="execution-sheet-row-result-measure">
                        {resultMeasureControl()}
                      </Row>
                    </SheetMotionView>
                  ) : null}
                  {formatRoleRow}
                  </>, "execution-sheet-mode-drawer-execution")}
                </SheetMotionView>
                )}

                {/* PRE-9 (ordre de Hermann du 01/11/2026, point 3 ; CE-UI-10, D-413) : bloc
                    autonome « Phases du mouvement », entre Exécution et Séries — la ligne Avec /
                    Sans, puis le tableau des phases (déployé) et le message de retrait d'une
                    phase. Comportements des phases inchangés. [Remplacé le 01/11/2026 : PRE-5
                    story 2.8 (FR-4, FR-26, D-432) plaçait cette ligne en tête du cadre Séries,
                    suivie d'un séparateur.] Même groupe à découpe que le tableau des séries
                    (E-20 : une seule animation à l'apparition du tableau), découpe levée pendant
                    un glisser. */}
                {/* D-604 : Phases du mouvement absentes dans un format (valeurs conservées). */}
                {/* D-608 (D-573 point 6) : sans phases, aucun cadre ; exercice libre : phases dans le cadre du mouvement. */}
                {/* Recette iPhone du 26/11/2026 (après-midi), point E, Hermann : « Mouvement avec phases : je ne vois pas le tableau des
                    phases dans la modale des paramètres d'exécution. » — cause : le cadre était retiré dans toute modale de format
                    (`leanFormat`, `quickScope`, D-604), alors que D-608 point 6 vaut pour toutes les modales. Avec phases : ligne
                    « n phases » et tableau, dans la Composition comme dans les formats. [`leanFormat || quickScope ||` — retiré.] */}
                {/* D-689 : lignes sous « Mode » en tiroir tant que le Mode n'est pas choisi (`modeDrawer`). */}
                {modeDrawer(<>
                {freeFormat || phasesGroup === null ? null : (
                <SheetMotionView
                  appear={false}
                  onLayout={trackFrame("phases")}
                  style={frameStyle("phases")}
                  testID="execution-sheet-frame-phases"
                >
                  {frameDivider("phases")}
                  {phasesGroup}
                </SheetMotionView>
                )}
                {/* Story 2.8 (AC3b, PR-02, Figma `9207:18817`) : aucun séparateur après le tableau
                    des phases déployé ; sinon, séparateur entre les deux lignes.
                    [Remplacé le 30/10/2026 — contre-recette iPhone, Hermann : « il faut le trait
                    de séparation sous le tableau » : séparateur toujours présent.]
                    [Remplacé le 01/11/2026 — ordre de Hermann, point 3 : les phases forment leur
                    propre bloc ; l'écart de 8 entre blocs remplace ce séparateur.] */}

                {/* Cadre Séries : commence par la ligne Séries (Type de série portant le nombre de
                    séries, RC-15) et son tableau, puis Objectif de durée ou Répétitions et Pause en
                    identiques, puis Charge. */}
                <SheetMotionView
                  appear={false}
                  onLayout={trackFrame("series")}
                  style={frameStyle("series")}
                  testID="execution-sheet-frame-series"
                >
                  {frameDivider("series")}
                  {/* Recette du 20/10 (RC-15) : plus de ligne « Nombre de séries » ; le nombre est
                      porté par le segmenté du Type de série (NR Δ38 : règles et accessibilité du
                      stepper conservées, présentation remplacée). */}
                  {/* Q40 (Hermann, 2026-10-17, E-14) : tableau sélectionné (ouvert, ou action
                      dedans) = fond d'une ligne sélectionnée, sans contour, qui couvre la ligne
                      « Type de série » et le tableau ; sinon état normal. Le séparateur reste à
                      sa place (transparent si sélectionné) : rien ne bouge quand la sélection
                      change. Q39 : le groupe glisse quand le tableau apparaît ou disparaît. */}
                  <SheetMotionView
                    appear={false}
                    // E-20 (recette du 2026-10-18) : une seule animation à l'apparition du tableau —
                    // le groupe découpe son contenu et le révèle en s'agrandissant (transition de
                    // place), le tableau n'a plus de révélation propre (`enter={false}`). Découpe
                    // levée pendant un glisser, pour que la ligne portée suive le doigt.
                    style={[
                      styles.variableGroup,
                      // Recette iPhone du 07/12/2026 (Hermann : « Passage en séries variables, ne pas changer la couleur de fond de la zone ») :
                      // exercice libre déplié — aucun fond de sélection du tableau.
                      tableSelected && !freeSeriesInline ? styles.variableGroupSelected : null,
                      isDraggingRow ? null : styles.variableGroupClip,
                    ]}
                    testID="execution-sheet-variable-group"
                  >
                    {!deathBySeriesRow ? null : deathBySheet ? (
                      <Row label={t.seriesType} testID="execution-sheet-row-series-type">
                        <SegmentedControl<"VARIABLE" | "UNTIL_FAILURE">
                          variant="inline"
                          readOnly
                          optionWidth={INLINE_OPTION_WIDTHS.wide}
                          options={[
                            { value: "VARIABLE", label: t.seriesTypes.VARIABLE, disabled: true },
                            { value: "UNTIL_FAILURE", label: formatT.seriesUntilFailure },
                          ]}
                          value="UNTIL_FAILURE"
                          onChange={ignorePress}
                          accessibilityLabel={t.seriesType}
                          testID="execution-sheet-series-until-failure"
                        />
                      </Row>
                    ) : (
                    <Row extraBottom={!(showVariableTable && !isTableFolded) && !inlineUniformTable} label={seriesTypeLabel} testID="execution-sheet-row-series-type">
                      {single ? (
                        // P16, T23 : l'information non modifiable (Variables indisponible) absorbe
                        // l'appui (comme l'ancienne pastille du Régime) ; un champ ± ouvert reste
                        // ouvert. RC-15 : le nombre de séries, dans Identiques, reste réglable.
                        <Pressable onPress={ignorePress} accessible={false} testID="execution-sheet-series-type-absorb">
                          {seriesTypeControl}
                        </Pressable>
                      ) : (
                        seriesTypeControl
                      )}
                    </Row>
                    )}
                    {/* Story 3.6 (AC1) : le tableau suit la grille à cellules du DSF du 12/10,
                        sans retrait x52 : il commence au bord des lignes de premier niveau. */}
                    {/* Contre-recette iPhone du 30/10 (Hermann) : aucun séparateur entre la ligne
                        « Type de série » et son tableau déployé ; le séparateur sous le tableau
                        est celui de la ligne « Charge ». */}
                    {/* Recette iPhone du 08/12/2026 (Hermann : « le tableau doit s'étendre et se raccourcir de manière fluide, sans
                        apparition / disparition ») : exercice libre déplié — un seul tableau, en Identiques comme en Variables
                        (`seriesTable`, `persistent`), sans fondu d'ensemble ; il s'agrandit et se raccourcit par sa transition de place. */}
                    {forTimeInlineNoTable ? null : freeSeriesInline ? (
                      (showVariableTable && !isTableFolded) || uniformInlineTable ? (
                        seriesTable({ uniformRow: showVariableTable ? null : uniformInlineRow, switching: seriesSwitch })
                      ) : null
                    ) : showVariableTable && !isTableFolded ? (
                      <Fade>{seriesTable()}</Fade>
                    ) : null}
                    {/* Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : « + Ajouter une série » sous le tableau (même commande que le nombre de séries). */}
                    {/* Recette iPhone du 08/12/2026 (Hermann : « […] se raccourcir de manière fluide, sans apparition / disparition ») :
                        « + Ajouter une série », le message d'annulation d'un retrait et le séparateur qui les suit restent affichés au retour
                        en Identiques pendant que le groupe se raccourcit (sortie « tiroir », `exit="hold"`) ; dans le groupe, ils sont
                        révélés par son agrandissement au passage en Variables. [Séparateur auparavant sous le groupe, au-dessus de
                        « Charge » — même place à l'écran.] */}
                    {freeSeriesInline && !forTimeInlineNoTable && showVariableTable && !isTableFolded ? (
                      <SheetMotionView
                        appear={false}
                        // Recette iPhone du 08/12/2026 (Hermann : « Tableau des séries : […] pas pour la suppression ("+ Ajouter une série"
                        // chevauche la ligne supprimée) ») : la zone glisse vers sa place avec le tiroir de la ligne retirée. [`transition={false}`
                        // : elle sautait à sa place — remplacé.]
                        exit={seriesSwitch === "closing" ? "hold" : "reveal"}
                        testID="execution-sheet-add-series-zone"
                      >
                      <Pressable
                        onPress={() => updateInTable(setSeriesCount(keyboard.flush(draft), draft.count + 1))}
                        disabled={draft.inheritedSeriesCount || draft.count >= EXECUTION_BOUNDS.seriesCount.max}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: draft.inheritedSeriesCount || draft.count >= EXECUTION_BOUNDS.seriesCount.max }}
                        hitSlop={8}
                        // Recette iPhone du 07/12/2026 (Hermann : « décaler à gauche avec la ligne "Séries", rapprocher du bord du tableau »).
                        style={[styles.addSeries, styles.addSeriesInline]}
                        testID="execution-sheet-add-series"
                      >
                        <Text style={[styles.addSeriesText, draft.inheritedSeriesCount ? { color: colors.disabled } : null]}>{t.addSeries}</Text>
                      </Pressable>
                      {adjustment?.kind === "removal" ? adjustmentMessage : null}
                      {/* Recette du 08/12/2026 (Hermann : « Remettre une ligne de séparation entre "Ajouter une série" et la ligne Charge »). */}
                      <Separator testID="execution-sheet-add-series-divider" />
                      </SheetMotionView>
                    ) : adjustment?.kind === "removal" ? (
                      adjustmentMessage
                    ) : null}
                  </SheetMotionView>

                  {/* PRE-5 story 2.4 (FR-21) : à l'échec, la ligne de cible est masquée ; la
                      Pause reste visible. */}
                  {/*
                   * Recette iPhone du 01/11/2026 (m11-objectif, classe B, Hermann : « Ok. La transition
                   * entre les deux textes doit se faire en apparition/disparition en fondu ») : une
                   * seule ligne de cible pour les deux modes (elle reste en place au changement de
                   * mode) ; son titre passe de « Objectif de durée » à « Nombre de répétitions » (et
                   * inversement) en fondu croisé (`CrossFadeLabel`). [Avant : deux lignes distinctes,
                   * l'une retirée, l'autre révélée par le bas (Q41).]
                   */}
                  {/* Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du
                      tableau s'effacent et réapparaissent […] ») : exercice libre déplié — le tableau des séries identiques est le
                      tableau unique du groupe (`seriesTable`, ligne `uniformInlineRow`). [Recette du 07/12/2026 : tableau distinct rendu
                      ici, même cadre, même en-tête et mêmes colonnes — remplacé.] */}
                  {uniformInlineTable ? null : inlineUniformTable ? (
                    // Hermann, 03/12/2026 : « Il n'y a pas de raison pour que l'exercice libre utilise des composants vraiment différents » —
                    // cadre, bande d'en-tête, cellules et séparateur du tableau des mouvements du format déplié. [Tableau sur mesure
                    // (`inlineUniform*` : liseré gris clair, rayon 12, en-têtes Regular 12, ligne de 40) — remplacé.]
                    <FadeView style={[styles.formatTableFrame, tintedTable]} testID="execution-sheet-uniform-table">
                      <View style={[styles.formatTableHead, styles.formatUniformLine]}>
                        {[progressionUniformTable ? "" : t.series, t.columns[effective.mode ?? "REPETITIONS"], t.columns.load, t.columns.pause].map((head) => (
                          <View key={head} style={styles.formatUniformColumn}>
                            <Text style={[tableHeadTextStyle, styles.formatUniformHeadText]} numberOfLines={1}>
                              {head}
                            </Text>
                          </View>
                        ))}
                        {/* Audit Figma du 07/12/2026 (exercice libre, séries identiques 13543:24368) : place de la croix inactive en fin de ligne. */}
                        {advancedInline ? <View style={tableStyles.removeColumn} /> : null}
                      </View>
                      <View style={[styles.formatUniformLine, styles.formatTableRow, styles.formatUniformValues]} testID="execution-sheet-uniform-table-row">
                        <View style={styles.formatUniformColumn}>
                          {progressionUniformTable ? (
                            <FadeText style={tableCellValueStyle} numberOfLines={1} testID="execution-sheet-uniform-each-series">
                              {t.eachSeries}
                            </FadeText>
                          ) : (
                            scalarField("count", { display: String(draft.count), accessibilityLabel: t.seriesCountRow, inTable: true, testID: "execution-sheet-uniform-count" })
                          )}
                        </View>
                        <View style={styles.formatUniformColumn}>{uniformTargetFieldOf(true)}</View>
                        <View style={styles.formatUniformColumn}>
                          <Text style={[tableCellValueStyle, uniformLoadCellShown ? null : styles.tableCellUnset]} testID="execution-sheet-uniform-load">
                            {uniformLoadCellShown ? uniformLoadText : t.unset}
                          </Text>
                        </View>
                        <View style={styles.formatUniformColumn}>
                          {scalarField("pause", { display: pauseLabel(effectiveFirst.pauseSeconds), accessibilityLabel: t.pause, inTable: true, testID: "execution-sheet-pause" })}
                        </View>
                        {/* Audit Figma du 07/12/2026 (exercice libre, séries identiques 13543:24368) : croix inactive en fin de ligne (une seule ligne : rien à retirer). */}
                        {advancedInline ? (
                          <RemoveRowButton
                            accessibilityLabel={t.removeRow.replace("{n}", "1")}
                            closesFieldHint={t.removeRowClosesFieldHint}
                            disabled
                            active={false}
                            onPress={() => undefined}
                            testID="execution-sheet-uniform-remove"
                          />
                        ) : null}
                      </View>
                    </FadeView>
                  ) : null}
                  {!inlineUniformTable && uniformTargetShown && effective.mode !== null ? (
                    <>
                      {deathBySeriesRow ? <Separator /> : null}
                      <Row
                        label={effective.mode === "DURATION" ? t.durationGoal : t.repetitionsTarget}
                        labelNode={
                          <CrossFadeLabel
                            text={effective.mode === "DURATION" ? t.durationGoal : t.repetitionsTarget}
                            testID="execution-sheet-row-target-label"
                          />
                        }
                        selected={isOpen(scalarSurface("uniformTarget"))}
                        testID="execution-sheet-row-target"
                      >
                        {/* PRE-7 (D-446, remplace PRE-5 story 2.8 FR-3, AC6) : pastille modifiable
                            ordinaire, avec ou sans phases (durée de série indépendante du motif).
                            Décision du 06/11/2026 (constat c) : saisie au clavier dans la pastille
                            (roue de la Cible commune et son panneau — remplacés). */}
                        {uniformTargetField}
                      </Row>
                    </>
                  ) : null}
                  {/* Recette iPhone du 30/11/2026 (constat c, Hermann : « exercice libre : mettre la ligne charge sous la ligne Nombre de
                      répétition / Objectif de durée ») : exercice libre en identiques — Charge juste sous la valeur de la série. */}
                  {freeFormat && !showVariableTable ? (
                    <>
                      <Separator />
                      {loadRow}
                    </>
                  ) : null}
                  {/* Recette iPhone du 26/11/2026 (après-midi, Hermann) : Renforcement — « Nombre de séries » du mouvement, sous le
                      nombre de répétitions (le nombre global du Format est supprimé). Imposé par le Circuit en alternance. */}
                  {quickValueRow ? (
                    <>
                      <Separator />
                      <Row label={t.seriesCountRow} selected={isOpen(scalarSurface("count"))} testID="execution-sheet-row-series-count">
                        {scalarField("count", {
                          display: String(draft.count),
                          accessibilityLabel: t.seriesCountRow,
                          testID: "execution-sheet-series-count",
                        })}
                      </Row>
                    </>
                  ) : null}
                  {/* Recette iPhone du 07/11/2026 (Hermann : « il n'y a pas de ligne « Pause après chaque série » » ; Figma
                      « EMOM — Modale exercice, standard » `8795:14588` ; Formats §14 : l'Intervalle « remplace la Pause ») :
                      pas de Pause quand l'Exercice porte son Intervalle (EMOM, Death by). */}
                  {!inlineUniformTable && !showVariableTable && !noPauseRow && !formatShown("interval") ? (
                    <>
                      {quickFailureRows ? null : <Separator />}
                      <Row label={t.pause} selected={isOpen(scalarSurface("pause"))} testID="execution-sheet-row-pause">
                        {/* Décision du 06/11/2026 (constat c) : saisie au clavier « MM:SS » (± — remplacé). */}
                        {scalarField("pause", {
                          display: pauseLabel(effectiveFirst.pauseSeconds),
                          accessibilityLabel: t.pause,
                          testID: "execution-sheet-pause",
                        })}
                      </Row>
                    </>
                  ) : null}
                  {/* PRE-5 story 2.2 (FR-23, AC5) : ligne « Charge » en dernier dans le cadre
                      Séries — après la Pause en identiques, sous le groupe du tableau en
                      variables. PRE-5 story 2.7 (AC1, AD-28, Figma `9289:17849`) : en
                      identiques, le champ commun est le contenu de l'option Avec sélectionnée
                      (« 20 kg » dans le segment) ; son toucher lui donne le focus. En variables,
                      l'option garde « Avec » (`9290:17953`). Recette du 20/10 (RC-14) : même
                      saisie que les cellules (D-434, `cellDecimal`) ; Avec ouvre le clavier dans
                      l'option, élargie au strict nécessaire si la valeur ne tient pas dans 62. */}
                  {formatSeriesRows}
                  {/* D-607 (D-572 point 3) et D-608 (D-573 point 8 ; Figma « HIIT — Modale exercice » `13300:26522`) : Tabata, 30/30, HIIT —
                      « Objectif de répétitions » (facultatif, « — » sans valeur) puis « Charge », dans un même cadre. */}
                  {quickResultMeasure && resultMeasureShown ? (
                    <Fade>
                    <Row label={t.distance.resultMeasure} testID="execution-sheet-row-result-measure">
                      {resultMeasureControl()}
                    </Row>
                    </Fade>
                  ) : null}
                  {/* Recette du 30/11/2026 (constat c) : exercice libre en identiques — Charge déjà rendue sous la valeur de la série. */}
                  {freeFormat && !showVariableTable ? null : (
                    <>
                      {/* Recette du 04/12/2026 (remarque n, Hermann : « Exercice libre, tableau du nombre de séries : retirer la séparation
                          horizontale juste en dessous du tableau ») : aucun séparateur sous un tableau des séries au rendu du format déplié. */}
                      {(seriesLeadRows || formatShown("increment") || formatShown("interval") || (quickResultMeasure && resultMeasureShown)) &&
                      !inlineUniformTable &&
                      !(formatLook && showVariableTable && !isTableFolded) ? (
                        <Separator />
                      ) : null}
                      {/* Recette du 08/12/2026 (Hermann : « Remettre une ligne de séparation entre "Ajouter une série" et la ligne Charge ») :
                          séparateur rendu dans le groupe, sous « + Ajouter une série » (tableau des séries fluide, même date). */}
                      {loadRow}
                    </>
                  )}
                </SheetMotionView>

                {/* Audit Figma du 07/12/2026 (exercice libre déplié 13531:24738 / 13543:24368 / 13574:24318 ; D-627) : Récupération juste sous le tableau, puis la ligne « Paramètres avancés ». */}
                {alignedInline && recoveryShown ? (
                  <SheetMotionView appear={false} style={frameStyle("recovery")} testID="execution-sheet-frame-recovery">
                    {frameDivider("recovery")}
                    {recoveryRow}
                  </SheetMotionView>
                ) : null}
                {alignedInline ? (
                  <View style={frameStyle("sides")} testID="execution-sheet-frame-advanced">
                    {/* Recette iPhone du 07/12/2026 (Hermann : « remettre la ligne de séparation entre Récupération et Paramètres avancés »). */}
                    {/* Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « Mettre la ligne de séparation sous la ligne charge »). */}
                    {/* Hermann, 10/12/2026 (« Tous les formats : s'il manque une barre de séparation horizontale après Charge (paramètres de
                        mouvement), la rajouter »). */}
                    {recoveryShown || quickResultMeasure || leanFormat || quickScope ? <Separator testID="execution-sheet-frame-advanced-divider" /> : null}
                    <Row
                      label={t.advancedParameters}
                      // Recette du 07/12/2026 (Hermann : « Paramètres dépliés, le titre doit rester sur une ligne »).
                      labelNode={
                        <Text style={[styles.label, styles.advancedTitle]} numberOfLines={1}>
                          {t.advancedParameters}
                        </Text>
                      }
                      labelAccessory={
                        // Recette iPhone du 07/12/2026 (Hermann : « rapprocher un peu le chevron du texte ») : écart de 8 au lieu de 12.
                        <View style={styles.advancedChevron}>
                        <DisclosureControl
                          expanded={advancedOpen}
                          onPress={toggleAdvanced}
                          framed={false}
                          accessibilityLabel={advancedOpen ? t.hideAdvancedParameters : t.showAdvancedParameters}
                          testID="execution-sheet-advanced-disclosure"
                        />
                        </View>
                      }
                      testID="execution-sheet-row-advanced"
                    >
                      {advancedOpen ? null : (
                        <Text style={styles.advancedSummary} numberOfLines={1} testID="execution-sheet-advanced-summary">
                          {[
                            bilateral ? t.advancedSummarySides : null,
                            draft.cadenceBeepIntervalSeconds !== null && draft.cadenceBeepIntervalSeconds > 0
                              ? `${t.cadence.toLowerCase()} ${formatPrimeDuration(draft.cadenceBeepIntervalSeconds)}`
                              : null,
                          ]
                            .filter((part) => part !== null)
                            .join(" · ") || t.unset}
                        </Text>
                      )}
                    </Row>
                  </View>
                ) : null}
                {advancedDrawer(
                // Recette iPhone du 07/12/2026 (Hermann : « indenter De chaque côté et Cadence » ; « indenter "Pause entre les côtés" ») :
                // exercice libre déplié — lignes des paramètres avancés en retrait de 12, Pause entre les côtés de 24.
                indentWrap(alignedInline, <>
                {/* Cadre Côtés : Changement de côté (portant l'Enchainement, RC-6), Pause entre
                    les côtés. PRE-5 story 2.5 (AC1, AC2 ; Figma `9230:19534`) : lignes non
                    indentées (marge 12, comme le cadre Séries), libellés Regular 12, lignes de 44. */}
                <SheetMotionView
                  appear={false}
                  onLayout={trackFrame("sides")}
                  style={frameStyle("sides")}
                  testID="execution-sheet-frame-sides"
                >
                  {frameDivider("sides")}
                  <Row
                    indentMark={alignedInline}
                    label={t.sideModeRow}
                    // PRE-7 B.3 (B5) : repère du déroulant de l'Enchainement, relatif au cadre Côtés.
                    onLayout={(event) => {
                      const { y, height } = event.nativeEvent.layout;
                      setSideRowBox((current) => (current !== null && sameBox(current, y, height) ? current : { y, height }));
                    }}
                    testID="execution-sheet-row-side"
                  >
                    {/* RC-13 : place du segmenté le plus large réservée, segmenté aligné à droite. */}
                    <View style={styles.sideControlSlot} testID="execution-sheet-side-control-slot">
                      {sideControl}
                    </View>
                  </Row>
                  {sideSettingsShown ? (
                    <>
                      {/* Q38 (Hermann, 2026-10-17, E-12) ; RC-6 : à N = 1, l'option Avec n'a ni
                          notation ni menu ; l'Enchainement choisi reste dans le Brouillon
                          (`draft.sideOrder`) et réapparaît dès N ≥ 2 ; la normalisation
                          effective « Un côté après l’autre » à N = 1 est inchangée (FR-12-04).
                          Le stepper du nombre de séries n'en est pas modifié (NR Δ38). */}
                      <Separator />
                      {indentWrap(alignedInline, <>
                      <Row
                        indentMark={alignedInline}
                        label={t.sideRecovery}
                        longLabel
                        selected={isOpen(scalarSurface("sideRecovery"))}
                        testID="execution-sheet-row-side-recovery"
                      >
                        {/* Décision du 06/11/2026 (constat c) : saisie au clavier « MM:SS » (± — remplacé). */}
                        {scalarField("sideRecovery", {
                          display: pauseLabel(draft.sideRecoverySeconds),
                          accessibilityLabel: t.sideRecovery,
                          testID: "execution-sheet-side-recovery",
                          // PRE-9 (01/11/2026, point 2) : copiée du Profil à l'activation pendant
                          // cette ouverture, avant le premier ✓ de l'Exercice.
                          profileDefault: openedPendingDefaults && !openedBilateral,
                        })}
                      </Row>
                      </>)}
                    </>
                  ) : null}
                  {/* D-607 (D-572 point 2) et D-608 (D-573 point 8 ; Figma « HIIT — Modale exercice » `13300:26522`) : format à départ
                      rapide — Cadence rétablie, en dernier, dans le cadre de « De chaque côté » (hors À l'échec). */}
                  {/* D-608 (D-573 point 5, Figma `13269:26419` « Cadre — Côté, cadence et récupération ») : exercice libre — les trois
                      dernières lignes (De chaque côté, Cadence, Récupération) dans ce même cadre. */}
                  {/* D-681 (Hermann, 11/12/2026 ; Figma `13685:1528`) : For time déplié — « └ Pause entre les séries » Sans / Avec (Sans par
                      défaut, option sélectionnée à droite) sous « De chaque côté » ; jouée entre deux séries (D-680). [Première ligne, durée
                      unique (D-680 (2)) — remplacée.] */}
                  {forTimeInlineNoTable && seriesPause !== undefined ? (
                    <>
                      <Separator />
                      <Row indentMark={alignedInline} label={t.seriesPause} longLabel testID="execution-sheet-row-series-pause">
                        {seriesPauseControl}
                      </Row>
                    </>
                  ) : null}
                  {/* Hermann, 17/12/2026 : AMRAP déplié — Cadence en deuxième ligne des « Autres paramètres », sous « De chaque côté ». */}
                  {quickCadence || freeFormat || forTimeInlineNoTable || amrapInline ? (
                    <>
                      <Separator />
                      {/* Point C du 26/11/2026 : saisie de la Cadence dans l'option Autre (plus de champ révélé sous la ligne). */}
                      {/* Hermann, 10/12/2026 (formats alignés : Paramètres avancés) : format à départ rapide déplié — Cadence en retrait. */}
                      <Row indentMark={alignedInline && !freeFormat} label={t.cadence} testID="execution-sheet-row-beep">
                        {cadenceControl}
                      </Row>
                    </>
                  ) : null}
                  {/* Recette du 30/11/2026 (constat d) : exercice libre — Durée de l'exercice sous la Cadence (cadre « Cadence et durée »,
                      joint), puis Récupération. [Récupération dans ce cadre (D-608, D-573 point 5) — déplacée sous la durée.] */}
                </SheetMotionView>

                {cadenceFrame}
                </>)
                )}

                {/* PRE-9 — bloc 6 « Récupération » (ordre de Hermann du 01/11/2026, point 2 ; CE-UI-10
                    ligne 14 ; ch07 « Récupération de l'Exercice et défauts du Profil ») : seule ligne
                    « Récupération », pastille de valeur et roulette de durée existante (panneau sous
                    la ligne sur iOS, en ligne ailleurs, comme Durée de l'exercice). Exercice de
                    Séance seulement. `revealSignals` défile jusqu'au bas du contenu : ce cadre suit
                    Cadence et durée, dont Compte à rebours et Fin restent au-dessus de lui. */}
                {recoveryShown && !alignedInline ? (
                  <SheetMotionView
                    appear={false}
                    onLayout={trackFrame("recovery")}
                    style={frameStyle("recovery")}
                    testID="execution-sheet-frame-recovery"
                  >
                    {frameDivider("recovery")}
                    {recoveryRow}
                  </SheetMotionView>
                ) : null}
                {/* Recette du 30/11/2026 (constat H) : messages sous le cadre unique (ils étaient entre deux cadres). */}
                {/* Recette du 12/12/2026 (Hermann : « For Time : Supprime le texte "au moins un exercice reste en répétition..." qui se
                    trouve sous autres paramètres. C'est valable pour tous les formats qui afficheraient ce type de message. ») : plus de
                    message sous les cadres pour la Durée refusée ; l'option reste grisée. [Message `lastRepetitionsLocked` — remplacé.] */}
                {loopWithoutRepetitions ? (
                  <FadeText style={styles.emomOverflowAlert} accessibilityRole="alert" testID="execution-sheet-loop-without-repetitions">
                    {strings.screens.formatModel.loopWithoutRepetitions}
                  </FadeText>
                ) : null}
                {failureRefused ? (
                  <FadeText style={styles.durationRefusedNote} accessibilityRole="alert" testID="execution-sheet-max-refused">
                    {strings.screens.formatModel.maxLocked}
                  </FadeText>
                ) : null}
                {/* Recette iPhone du 08/11/2026 au soir (e-emom-message, Hermann : « Mettre le texte sous le tableau, sans le cadre gris
                    - mettre les valeurs à modifier en fond rouge - un message différent si la durée de la série d'un exercice dépasse déjà
                    l'intervalle « la durée de la série dépasse la durée de l'intervalle » ») : message sous le cadre Séries, hors cadre. */}
                {emomOverflow ? (
                  <FadeText style={styles.emomOverflowAlert} accessibilityRole="alert" testID="execution-sheet-format-emom-overflow">
                    {emomOverflowDetail.alone ? formatT.emomSeriesOverflow : strings.screens.composition.emomOverflow}
                  </FadeText>
                ) : null}
                {/* Décision du 09/11/2026 (recette PRE-10, constat d) : même place et même style que le message EMOM. */}
                {phaseBelow && phaseIssues.cycleSeconds !== null ? (
                  <FadeText style={styles.emomOverflowAlert} accessibilityRole="alert" testID="execution-sheet-phase-cycle-below">
                    {t.phaseCycleBelow.replace("{cycle}", formatPhraseDuration(phaseIssues.cycleSeconds))}
                  </FadeText>
                ) : null}
                </>, "execution-sheet-mode-drawer")}
                </>)}

                {/* Recette iPhone du 07/11/2026 (constat C, Hermann : « Paramètre d’exécution : la dernière ligne Récupération ne s’affiche
                    pas entièrement au dessus de la barre d’option du clavier ») : la course ajoutée par iOS sous le clavier
                    (`automaticallyAdjustKeyboardInsets`) ne compte pas la barre du clavier ; une réserve de sa hauteur (plus la marge de
                    révélation) permet de remonter la dernière ligne au-dessus de la barre. */}
                {/* D-607 (D-572 point 1, Hermann, 25/11/2026 : « le clavier ne doit jamais masquer le champ saisi (Charge notamment) : la
                    feuille se remonte ou défile au-dessus du clavier ») : réserve de la hauteur du clavier sous les cadres pendant une saisie.
                    Une feuille plus courte que sa hauteur maximale (départ rapide : Charge et De chaque côté seulement) grandit d'autant et
                    remonte ses lignes au-dessus du clavier ; à sa hauteur maximale, la réserve donne la course de défilement nécessaire à la
                    révélation (`revealDelta`). [La course ajoutée par iOS (`automaticallyAdjustKeyboardInsets`) ne couvre qu'un corps
                    défilant plus haut que le clavier : une feuille courte, recouverte, ne pouvait pas montrer le champ.] */}
                {/* [Réserves de la page (`execution-sheet-keyboard-room`, `execution-sheet-keyboard-bar-room`) — remplacées le 27/11/2026
                    (matin) par la marge de défilement `keyboardScrollInset`, commune à la modale et à la page.] */}
                {contentRoom > 0 ?<View style={{ height: contentRoom }} testID="execution-sheet-panel-room" /> : null}
                {sideOrderDropdown}
                </Pressable>
                </KeyboardAccessoryContext.Provider>
                </KeyboardFieldGrowContext.Provider>
                </InlineSegmentedSizeContext.Provider>
                </RowExtraPaddingContext.Provider>
                </CompactRowsContext.Provider>
                </FreeLayoutContext.Provider>
              </SheetMotionScrollView>
            </SheetMotionView>
            </DrawerFollowContext.Provider>
          </SheetMotionProvider>
          {choiceDialog !== null ? (
            <Reanimated.View style={[styles.choiceDialogBackdrop, choiceDialogPlaceStyle]} testID="execution-sheet-choice-dialog">
              <ChoiceDialogCard
                title={choiceDialog.title}
                message={choiceDialog.message}
                choices={choiceDialog.choices}
                cancel={choiceDialog.cancel}
                testIDPrefix="execution-sheet-choice-dialog"
              />
            </Reanimated.View>
          ) : null}
          {/* [PRE-5 story 2.2 (FR-25), recette du 19/10 (RC-1) : barre du clavier rendue par la Feuille en position absolue au bas de
              la zone de la `Modal` et remontée en JS au-dessus du clavier — remplacée le 26/11/2026 (soir) par la barre native
              rattachée à chaque champ (`sheetKeyboardBar`, `KeyboardAccessoryContext`).] */}
        </Animated.View>,
  );
}

/**
 * PRE-5 story 2.6 (AD-27, AD-28, FR-29, UX-DR3) — tableau des séries variables : bloc
 * blanc, lignes de 36, cellules à valeur seule, sans stepper permanent. Glisser PRE-3,
 * actions accessibles, croix et « Série supprimée — Annuler » viennent des briques partagées
 * (`sheetTable.tsx`).
 *
 * D-434 (décision de Hermann du 19/10) : les cellules Cible, Pause et Charge sont des champs
 * clavier, rendus par la Feuille (`cell`) ; plus de roue de cellule ni de ± de Pause révélé
 * sous la ligne.
 */
function VariableTable({
  formatLook = false,
  draft,
  mode,
  withPause = true,
  pauseHeader,
  onRemove,
  removalActive,
  onMove,
  onDraggingChange,
  cell,
  activeRow = null,
  fixedRows = false,
  figmaColumns = false,
  persistent,
}: {
  /** Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : exercice libre déplié — en-tête « Série », lignes « Série n », Charge avant Pause. */
  figmaColumns?: boolean;
  /**
   * Recette iPhone du 08/12/2026 (bascule Identiques ↔ Variables fluide) : exercice libre déplié — tableau unique, monté dans les deux
   * types de série ; `uniformRow` : ligne des séries identiques (Identiques) ou `null` (Variables). Absent : rendu antérieur inchangé.
   */
  persistent?: SeriesTablePersistence;
  /**
   * D-632 (Hermann, 04/12/2026) : Progression — nombre de séries commun au format : ni croix, ni déplacement de série ; colonnes
   * Répétitions, Charge, Pause. Défaut faux : rendu inchangé.
   */
  fixedRows?: boolean;
  /** Hermann, 03/12/2026 : exercice déplié de la Composition — cadre, en-tête, lignes et séparateurs du tableau du format déplié. */
  formatLook?: boolean;
  draft: ExecutionSheetDraft;
  mode: ExecutionMode | null;
  /** Recette iPhone du 30/11/2026 (r29-libelle-focus, Hermann : « Le cadre est caché par la séparation horizontale ») : ligne dont une case est en saisie — au-dessus de ses voisines et sans découpe, le champ agrandi n'est plus recouvert par le trait de la ligne suivante. */
  activeRow?: number | null;
  /** EMOM (y-format-cadres, 07/11/2026) : sans colonne Pause, Cible et Charge réparties sur la largeur. */
  withPause?: boolean;
  /** D-607 (D-572 point 6) : titre de la deuxième colonne (EMOM : « Intervalle ») ; absent : « Pause ». */
  pauseHeader?: string;
  onRemove: (row: number) => void;
  /** Story 3.6 (T18, T23) : la croix retire ; sinon son appui range d'abord l'outil ouvert. */
  removalActive: boolean;
  onMove: (from: number, to: number) => void;
  onDraggingChange: (dragging: boolean) => void;
  /** D-434 : cellule clavier `kind` de la ligne d'identité `row` (numéro affiché `number`). */
  cell: (kind: RowCellKind, row: number, number: number) => ReactNode;
}) {
  const rows = draft.rows;
  // D-646 : tableau des séries de l'exercice libre déplié sur la couleur claire (`light`) fournie par l'hôte.
  const formatTint = useContext(InlineFormatTintContext);
  // Recette 2 (T-15, demande de Hermann) : repère d’insertion pendant le glisser.
  const [drag, setDrag] = useState<{ readonly from: number; readonly to: number } | null>(null);
  const guideBefore = drag === null || drag.to === drag.from ? null : drag.to < drag.from ? drag.to : drag.to + 1;
  function handleDrag(next: { readonly from: number; readonly to: number } | null) {
    setDrag(next);
    onDraggingChange(next !== null);
  }
  // Recette du 19/10 (RC-5) : ligne saisie (identité), de l'appui sur la poignée à la fin de son insertion.
  const [liftedRow, setLiftedRow] = useState<number | null>(null);
  const unclipped = drag !== null || liftedRow !== null;
  const insertionGuide = (before: number) => <InsertionGuide testID={`execution-sheet-table-insertion-guide-before-${before}`} />;
  const uniform = persistent !== undefined && persistent.uniformRow !== null;
  const persistentSwitch = persistent?.switching;
  const header = (
    <View style={formatLook ? [tableStyles.header, styles.formatTableHead] : tableStyles.header} testID={uniform ? "execution-sheet-uniform-table-header" : "execution-sheet-table-header"}>
      {/* Audit Figma du 07/12/2026 (Progression 13844:24930) : Progression — en-tête « Série » au-dessus des libellés « Série n ». */}
      {figmaColumns && !fixedRows ? (
        // Recette iPhone du 07/12/2026 (Hermann : « remplacer le titre de colonne par "#", le centrer par rapport aux champs "Série N" »).
        <View style={[tableStyles.headerLead, styles.seriesLeadHead]}>
          {persistent === undefined ? (
            <Text style={[tableStyles.columnHeader, tableHeadTextStyle, styles.seriesLeadHeadText]} numberOfLines={1} testID="execution-sheet-table-header-series">
              {t.seriesNumberColumn}
            </Text>
          ) : uniform ? (
            // 08/12/2026 : titre de la colonne de tête en fondu enchaîné sur place (« Nb séries » ↔ « # »), seul titre qui change.
            <FadeText key="count" style={[tableStyles.columnHeader, tableHeadTextStyle, styles.seriesLeadHeadText]} numberOfLines={1} testID="execution-sheet-uniform-header-count">
              {t.seriesCountColumn}
            </FadeText>
          ) : (
            <FadeText key="number" style={[tableStyles.columnHeader, tableHeadTextStyle, styles.seriesLeadHeadText]} numberOfLines={1} testID="execution-sheet-table-header-series">
              {t.seriesNumberColumn}
            </FadeText>
          )}
        </View>
      ) : fixedRows || figmaColumns ? (
        <View style={[tableStyles.headerLead, { width: TABLE_LABELLED_LEAD_WIDTH, justifyContent: "center" }]}>
          <Text style={formatLook ? [tableStyles.columnHeader, tableHeadTextStyle, { textAlign: "left" }] : [tableStyles.columnHeader, { textAlign: "left" }]} testID="execution-sheet-table-header-series">
            {t.seriesColumn}
          </Text>
        </View>
      ) : (
        <View style={tableStyles.headerLead} />
      )}
      {/* PRE-5 story 2.7 : même écart d'amorce rétrécissable que les lignes. */}
      {/* Recette iPhone du 07/11/2026 (a-emom-table, Hermann : « Les colonnes cible et charge ne sont pas distribuées
          horizontalement à équidistance ») : sans Pause, trois espaces égaux (avant Cible, entre Cible et Charge, après Charge). */}
      {/* Recette iPhone du 07/12/2026 (Hermann : « Décaler les colonnes Distance, Charge et Pause vers la droite (il y a de l'espace avant
          la croix) ») : exercice libre déplié — l'espace libre passe après la colonne de tête. */}
      <View style={withPause && !figmaColumns ? tableStyles.leadGap : tableStyles.spacer} testID="execution-sheet-table-header-lead-gap" />
      {mode !== null ? (
        <FadeText style={formatLook ? [tableStyles.columnHeader, tableHeadTextStyle, figmaColumns ? [styles.figmaHeaderText, styles.figmaTargetHeader] : null] : tableStyles.columnHeader}>{t.columns[mode]}</FadeText>
      ) : (
        <View style={tableStyles.emptyCell} />
      )}
      {withPause && !fixedRows && !figmaColumns ? (
        <>
          <View style={figmaColumns ? styles.figmaGap : tableStyles.cellGap} />
          <Text style={formatLook ? [tableStyles.columnHeader, tableHeadTextStyle, figmaColumns ? styles.figmaColumn : null] : tableStyles.columnHeader} testID="execution-sheet-table-header-pause">
            {pauseHeader ?? t.columns.pause}
          </Text>
        </>
      ) : null}
      {/* PRE-5 story 2.2 : colonne Charge (titre non interactif), après la Pause. PRE-7 story
          B.2 (B10) : toujours présente, sous Avec comme sous Sans (jamais recréée au passage). */}
      <View style={withPause ? (figmaColumns ? styles.figmaGap : tableStyles.cellGap) : tableStyles.spacer} />
      <Text style={formatLook ? [tableStyles.columnHeader, tableHeadTextStyle, figmaColumns ? styles.figmaHeaderText : null] : tableStyles.columnHeader} testID="execution-sheet-table-header-load">
        {t.columns.load}
      </Text>
      {withPause && (fixedRows || figmaColumns) ? (
        <>
          <View style={figmaColumns ? styles.figmaGapAfterLoad : tableStyles.cellGap} />
          <Text style={formatLook ? [tableStyles.columnHeader, tableHeadTextStyle, figmaColumns ? styles.figmaHeaderText : null] : tableStyles.columnHeader} testID="execution-sheet-table-header-pause">
            {pauseHeader ?? t.columns.pause}
          </Text>
        </>
      ) : null}
      {figmaColumns ? null : <View style={tableStyles.spacer} />}
      {/* Story 3.6 : place de la colonne des croix de retrait. */}
      <View style={tableStyles.removeColumn} />
    </View>
  );
  const rowNodes = (
    <>
      {rows.map((row, index) => {
        // Identité de la ligne (AD-2), jamais son rang : sans identité (Brouillon incohérent),
        // la ligne reste affichée, mais sans champ ni croix, qui la désignent.
        const rowId = tableRowIdentity(draft.rowIds, index);
        return (
          <Fragment key={rowId === null ? `rank-${index}` : `row-${rowId}`}>
            {guideBefore === index ? insertionGuide(index + 1) : null}
            <SeriesTableRow
              index={index}
              rowId={rowId}
              active={rowId !== null && rowId === activeRow}
              count={rows.length}
              mode={mode}
              onRemove={onRemove}
              removalActive={removalActive}
              onMove={onMove}
              onDrag={handleDrag}
              lifted={rowId !== null && liftedRow === rowId}
              onLiftedChange={(lifted) => {
                if (rowId === null) return;
                setLiftedRow((current) => (lifted ? rowId : current === rowId ? null : current));
              }}
              clip={!unclipped}
              cell={(kind) => (rowId === null ? <View style={tableStyles.emptyCell} /> : cell(kind, rowId, index + 1))}
              inheritedSeriesCount={draft.inheritedSeriesCount}
              withPause={withPause}
              formatLook={formatLook}
              fixedRows={fixedRows}
              figmaColumns={figmaColumns}
              persistentSwitch={persistentSwitch}
            />
          </Fragment>
        );
      })}
      {guideBefore === rows.length ? insertionGuide(rows.length + 1) : null}
    </>
  );
  if (persistent !== undefined) {
    // Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
    // s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de
    // manière fluide, sans apparition / disparition. ») — exercice libre déplié : un seul cadre et un seul en-tête, montés au travers
    // de la bascule Identiques ↔ Variables ; seule la tête de colonne et de la première ligne change, en fondu enchaîné sur place.
    // Le cadre porte sa découpe et sa transition de place (E-20) : il s'agrandit vers le bas en révélant les lignes 2..N, et se
    // raccourcit de bas en haut en recouvrant les lignes retirées, restées affichées (`exit="hold"`, `SeriesTableRow`).
    return (
      <SheetMotionView
        appear={false}
        style={[
          ...(formatLook ? [styles.formatTableFrame, styles.formatVariableFrame, formatTint !== null ? { backgroundColor: formatTint.light } : null] : [tableStyles.block, styles.tableBlock]),
          unclipped ? null : styles.variableGroupClip,
          persistent?.bare === true ? styles.freeTableBare : null,
        ]}
        testID={uniform ? "execution-sheet-uniform-table" : "execution-sheet-table"}
      >
        {header}
        {uniform ? (
          persistent.uniformRow
        ) : (
          // E-20 : lignes montées d'un bloc au passage en Variables, sans révélation propre (le cadre les révèle en s'agrandissant).
          <SheetMotionGroupMount>
            {rowNodes}
          </SheetMotionGroupMount>
        )}
      </SheetMotionView>
    );
  }
  return (
    // Q39 : la hauteur du tableau suit les lignes en glissant. Q41 : le tableau et
    // chaque ligne ajoutée ou retirée (N change) sont révélés par le bas, sans fondu.
    // Recette du 19/10 (RC-5) : les lignes portent une transition de place (les autres
    // lignes se décalent visiblement à la dépose), sauf la ligne saisie, portée par
    // `DraggableRow` jusqu'à la fin de son insertion ; pendant le glisser et l'insertion,
    // la découpe est levée pour que la ligne portée suive le doigt.
    // PRE-5 story 2.6 (UX-DR3) : le cadre de découpe déborde de la marge du groupe jusqu'à
    // `TABLE_BLOCK_SIDE_INSET` du contour (`bleed`) ; le bloc blanc le remplit.
    <SheetMotionView
      enter={false}
      clip={!unclipped}
      bleed={formatLook ? FORMAT_TABLE_BLEED : TABLE_BLOCK_BLEED}
      style={formatLook ? [styles.formatTableFrame, styles.formatVariableFrame, formatTint !== null ? { backgroundColor: formatTint.light } : null] : [tableStyles.block, styles.tableBlock]}
      testID="execution-sheet-table"
    >
      {/* E-20 : à l'apparition du tableau, ses lignes ne se révèlent pas séparément. */}
      <SheetMotionGroupMount>
      {header}
      {rowNodes}
      </SheetMotionGroupMount>
    </SheetMotionView>
  );
}

/**
 * PRE-5 story 2.6 — ligne du tableau des séries : poignée et numéro (`DraggableRow`),
 * cellule Cible, cellule Pause, cellule Charge (charge Avec), croix. D-434 : les cellules
 * sont des champs clavier (`cell`), sans contrôle révélé sous la ligne.
 */
function SeriesTableRow({
  index,
  rowId,
  active = false,
  count,
  mode,
  onRemove,
  removalActive,
  onMove,
  onDrag,
  lifted,
  onLiftedChange,
  clip,
  cell,
  inheritedSeriesCount,
  withPause,
  formatLook = false,
  fixedRows = false,
  figmaColumns = false,
  persistentSwitch,
}: {
  /**
   * Recette iPhone du 08/12/2026 (bascule Identiques ↔ Variables fluide, voir `SeriesSwitch`) : ligne du tableau unique de l'exercice
   * libre déplié — tête en fondu (« Série 1 » à la bascule) ; au retour en Identiques (`"closing"`), la première ligne est retirée sans
   * animation propre (ses cellules sont remplacées sur place par celles, identiques, de la ligne des séries identiques ; seule sa tête
   * disparaît en fondu), les suivantes restent affichées pendant que le tableau se raccourcit. Absent : rendu antérieur inchangé.
   */
  persistentSwitch?: SeriesSwitch;
  /** D-632 : Progression — ligne non déplaçable, sans croix, Charge avant Pause. */
  fixedRows?: boolean;
  /** Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : « Série n », Charge avant Pause, ligne déplaçable avec sa croix. */
  figmaColumns?: boolean;
  /** Hermann, 03/12/2026 : exercice déplié — ligne au retrait et au séparateur du tableau du format déplié. */
  formatLook?: boolean;
  index: number;
  rowId: number | null;
  count: number;
  mode: ExecutionMode | null;
  onRemove: (row: number) => void;
  removalActive: boolean;
  onMove: (from: number, to: number) => void;
  onDrag: (state: { readonly from: number; readonly to: number } | null) => void;
  /** Recette du 19/10 (RC-5) : ligne saisie (cadre au-dessus des autres, sans transition de place). */
  lifted: boolean;
  onLiftedChange: (lifted: boolean) => void;
  clip: boolean;
  /** D-434 : cellule clavier de cette ligne. */
  cell: (kind: RowCellKind) => ReactNode;
  /** PRE-6 story 3.3 (AD-37) : N hérité d'un Circuit de Séries — croix indisponible. */
  inheritedSeriesCount: boolean;
  /** EMOM (y-format-cadres, 07/11/2026) : sans cellule Pause. */
  withPause: boolean;
  /** Recette iPhone du 30/11/2026 (r29-libelle-focus, Hermann : « Le cadre est caché par la séparation horizontale ») : ligne dont une case est en saisie — au-dessus de ses voisines et sans découpe, le champ agrandi n'est plus recouvert par le trait de la ligne suivante. */
  active?: boolean;
}) {
  const number = index + 1;
  const testID = `${SERIES_ROW_TEST_ID}-${number}`;
  const closing = persistentSwitch === "closing";
  return (
    <SheetMotionView
      // RC-5 : les autres lignes se décalent visiblement ; la ligne saisie est portée par `DraggableRow`.
      transition={lifted ? false : "row"}
      exit={closing ? (index === 0 ? "none" : "hold") : "reveal"}
      // Recette iPhone du 08/12/2026 (« Ajout / suppression d'une ligne du tableau des séries ») : ligne ajoutée ou retirée en tiroir.
      drawer
      // Recette du 08/12/2026 (« la ligne de séparation entre les deux dernières lignes […] ne doit jamais disparaître ») : trait de tête
      // immobile (sauf ligne saisie, portée par le doigt).
      {...(lifted ? {} : { fixedTop: <View style={[seriesRowSeparatorStyles.line, formatLook ? seriesRowSeparatorStyles.format : null]} testID={`${testID}-fixed-separator`} /> })}
      raised={lifted || active}
      clip={clip && !active}
      // La marge des lignes porte la zone tactile de la poignée (AD-28).
      bleed={TABLE_ROW_INSET}
      testID={`${testID}-motion`}
    >
      <DraggableRow
        compactNumber
        index={index}
        count={count}
        onMove={(to) => onMove(index, to)}
        onDrag={onDrag}
        onLiftedChange={onLiftedChange}
        labels={SERIES_ROW_LABELS}
        testIDPrefix={SERIES_ROW_TEST_ID}
        leadGap={withPause && !figmaColumns}
        movable={!fixedRows}
        // Audit Figma du 07/12/2026 (Progression 13844:24930) : Progression (lignes figées) — « Série n », sans poignée (D-632).
        labelled={fixedRows || figmaColumns}
        handleHidden={fixedRows}
        leadFade={persistentSwitch === undefined ? undefined : { enter: persistentSwitch === "open" && index === 0, exit: closing && index === 0 }}
        {...(formatLook ? { style: styles.formatTableRow } : {})}
      >
        {withPause && !figmaColumns ? null : <View style={tableStyles.spacer} testID={`${testID}-lead-space`} />}
        {mode !== null ? (
          <FadeView
            // 08/12/2026 : au retour en Identiques, la cible reste affichée telle quelle (remplacée sur place, ou recouverte par le tableau qui se raccourcit).
            {...(closing ? { exiting: undefined } : null)}
            style={[styles.tableCellSlot, figmaColumns ? [styles.figmaColumn, styles.figmaTargetSlot] : null]}
            testID={`${testID}-target-cell`}
          >
            {cell("rowTarget")}
          </FadeView>
        ) : (
          <View style={tableStyles.emptyCell} />
        )}
        {withPause && !fixedRows && !figmaColumns ? (
          <>
            <View style={figmaColumns ? styles.figmaGap : tableStyles.cellGap} />
            <View style={[styles.tableCellSlot, figmaColumns ? styles.figmaColumn : null]} testID={`${testID}-pause-cell`}>
              {cell("rowPause")}
            </View>
          </>
        ) : null}
        {/* PRE-5 story 2.2 (FR-23) : cellule Charge au clavier décimal, après un écart de 7.
            PRE-7 story B.2 (B10) : emplacement toujours monté ; sous Sans, `cell` y rend le tiret. */}
        <View style={withPause ? (figmaColumns ? styles.figmaGap : tableStyles.cellGap) : tableStyles.spacer} />
        <View style={[styles.tableCellSlot, figmaColumns ? styles.figmaColumn : null]} testID={`${testID}-load-cell`}>
          {cell("load")}
        </View>
        {withPause && (fixedRows || figmaColumns) ? (
          <>
            <View style={figmaColumns ? styles.figmaGapAfterLoad : tableStyles.cellGap} />
            <View style={[styles.tableCellSlot, figmaColumns ? styles.figmaColumn : null]} testID={`${testID}-pause-cell`}>
              {cell("rowPause")}
            </View>
          </>
        ) : null}
        {figmaColumns ? null : <View style={tableStyles.spacer} />}
        {fixedRows ? <View style={tableStyles.removeColumn} /> : (
        <RemoveRowButton
          accessibilityLabel={t.removeRow.replace("{n}", String(number))}
          closesFieldHint={t.removeRowClosesFieldHint}
          // PRE-6 story 3.3 (AD-37) : un retrait changerait N, imposé par le Circuit de Séries.
          disabled={count <= 1 || rowId === null || inheritedSeriesCount}
          disabledHint={inheritedSeriesCount ? circuitText.inheritedSeriesCount : undefined}
          active={removalActive}
          onPress={() => {
            if (rowId !== null) onRemove(rowId);
          }}
          testID={`${testID}-remove`}
        />
        )}
      </DraggableRow>
    </SheetMotionView>
  );
}

/**
 * Ligne de la Feuille. Q39, Q41 : elle est révélée par le bas sans fondu et glisse
 * quand sa place change (fil UI).
 *
 * Q41 (Hermann, 2026-10-17, E-15) — cadre de sélection :
 * - le fond de sélection est un calque d'arrière-plan en position absolue
 *   (`${testID}-selection`), qui déborde de `GROUP_PADDING` de part et d'autre :
 *   sélectionner ou désélectionner ne change ni marge, ni padding, ni largeur, ni
 *   position du texte, et ne déclenche donc aucune transition de place (le
 *   mouvement « droite-gauche-droite » venait des marges négatives de Q40 animées
 *   par la transition de place) ;
 * - `below` : contrôle affiché sur une ligne en dessous (sélecteur ou roulette en
 *   ligne, Android et web), rendu DANS le même cadre : un seul fond couvre la ligne
 *   et son contrôle.
 *
 * PRE-5 story 2.5 (AC4, AD-28) — `labelAccessory` : contrôle placé à 12 du libellé (chevron
 * de « Durée de l'exercice »), cible distincte de la valeur. Avec une annonce regroupée
 * (`accessibilityLabel`), le regroupement passe du trait entier à la valeur seule (libellé
 * masqué pour l'accessibilité, annonce inchangée) : le chevron reste un élément à part.
 */
function Row({
  indentMark = false,
  extraBottom = true,
  topSpace = 0,
  label,
  labelNode,
  labelAccessory = null,
  longLabel = false,
  below = null,
  onLayout,
  accessibilityLabel,
  children,
  testID,
}: {
  label: string;
  /** Recette du 01/11/2026 (m11-objectif) : rendu du titre à la place du texte simple (`CrossFadeLabel`). */
  labelNode?: ReactNode;
  labelAccessory?: ReactNode;
  /**
   * Ligne dont le champ est en saisie. Recette iPhone du 27/11/2026 (matin) : sans effet sur le rendu (standard unique du focus :
   * la ligne ne change pas de couleur) ; gardée par les appelants. [Fond `colors.stepperSurface` de la ligne — retiré.]
   */
  selected?: boolean;
  /**
   * [PRE-9, recette iPhone n° 2 du 31/10/2026 (constat a) : `invalid`, ligne à compléter en rouge —
   * retiré le même jour (cr2-phases-rouge : « Seul le cadre du champ du nombre de phases doit être
   * rouge. Pas toute la ligne. »), voir `SegmentedControl` option `invalid`.]
   * [PRE-9, recette iPhone n° 2 (constat e) : `toVerify`, ligne « à vérifier » — toute la ligne en
   * orange (fond `toVerifyColors.surface`, bord 1 `toVerifyColors.border`) — retiré le 31/10/2026,
   * contre-recette n° 3 (cr4-verifier : « ce n'est pas toute la ligne de la section phase du
   * mouvement qui doit être orange mais uniquement le cadre du contrôle « X phases » »), voir
   * `SegmentedControl` option `toVerify`.]
   */
  longLabel?: boolean;
  below?: ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
  /**
   * Story 3.7 (AC7) : présent, la ligne (libellé et valeur) devient un seul élément
   * d'accessibilité portant cette annonce ; absent, rendu et accessibilité inchangés.
   */
  accessibilityLabel?: string;
  /** Recette iPhone du 07/12/2026 (Hermann : « mettre un petit symbole de type "|_" à gauche des textes indentés ») : angle devant le libellé. */
  indentMark?: boolean;
  /** Recette du 08/12/2026 : sans les 2 du bas (ligne posée sur le tableau des séries). */
  extraBottom?: boolean;
  /** Espace ajouté au-dessus de la ligne seulement. */
  topSpace?: number;
  children: ReactNode;
  testID: string;
}) {
  const grouped = accessibilityLabel === undefined ? null : { accessible: true, accessibilityRole: "text" as const, accessibilityLabel };
  // Recette iPhone du 30/11/2026 (constat E, Hermann : « exercice libre : s'assurer que chaque ligne a une hauteur identique. De
  // manière générale toutes les lignes sans exception de toutes les modales des paramètres d'exécution de tous les formats doivent
  // avoir la même hauteur. ») : une seule hauteur de ligne (44), exercice libre compris. [D-608 (D-573 point 5) : lignes de 38 dans
  // la page de l'exercice libre (`rowFree`) — remplacé.]
  const compactRows = useContext(CompactRowsContext);
  const extraPadding = useContext(RowExtraPaddingContext);
  // Recette du 08/12/2026 (Hermann : « j'ai demandé d'ajouter 2px à ce qui existait déjà ») : hauteur de ligne existante + 2 en haut et
  // + 2 en bas, contenu centré — un remplissage à l'intérieur de la hauteur minimale ne changeait que les lignes à contrôle haut.
  const baseRowHeight = compactRows ? COMPACT_ROW_HEIGHT : SHEET_ROW_MIN_HEIGHT;
  // Recette du 08/12/2026 (Hermann : « ne pas changer l'espace avant et après le tableau des séries » ; « laisse le format du tableau tel
  // qu'il est ») : la ligne posée sur le tableau ne gagne que ses 2 du haut ; le tableau n'est pas touché.
  const rowStyle = [
    styles.row,
    compactRows || extraPadding > 0 ? { minHeight: baseRowHeight + (extraBottom ? 2 : 1) * extraPadding } : null,
    extraBottom ? null : { paddingTop: extraPadding },
    topSpace > 0 ? { marginTop: topSpace } : null,
  ];
  const labelTextOnly = labelNode ?? (
    <Text
      style={[styles.label, longLabel ? styles.longLabel : null]}
      // Regroupement porté par la valeur : le libellé n'est pas annoncé une seconde fois.
      accessibilityElementsHidden={labelAccessory !== null && grouped !== null ? true : undefined}
      importantForAccessibility={labelAccessory !== null && grouped !== null ? "no" : undefined}
    >
      {label}
    </Text>
  );
  const labelText = indentMark ? (
    <View style={styles.indentLabel}>
      <View pointerEvents="none" style={styles.indentMark} testID={`${testID}-indent-mark`} />
      {labelTextOnly}
    </View>
  ) : (
    labelTextOnly
  );
  return (
    <SheetMotionView bleed={GROUP_PADDING} onLayout={onLayout} testID={testID}>
      <View
        pointerEvents="none"
        // Recette iPhone du 26/11/2026 (après-midi), point B, Hermann : « La ligne n'est pas colorée au focus (contraste trop faible avec
        // le champ). » — dans la modale, la ligne d'un champ en saisie garde son fond ; le champ grossit (`KeyboardFieldGrowContext`).
        // [Page « Exercice libre » (`compact`, non citée) : inchangée. — remplacé :] recette iPhone du 27/11/2026 (matin), Hermann :
        // « (la ligne change toujours de couleur, pas de liseré, pas de grossissement) » — la ligne ne change plus de couleur dans la
        // page non plus (standard unique du focus, `fieldFocus`). [Fond de la ligne sélectionnée dans la modale, puis dans la page — retirés.]
        style={styles.selectionBackground}
        testID={`${testID}-selection`}
      />
      {labelAccessory === null ? (
        <View style={rowStyle} {...grouped} testID={`${testID}-line`}>
          {labelText}
          {children}
        </View>
      ) : (
        <View style={rowStyle} testID={`${testID}-line`}>
          <View style={styles.labelGroup}>
            {labelText}
            {labelAccessory}
          </View>
          <View {...grouped} testID={`${testID}-value-group`}>
            {children}
          </View>
        </View>
      )}
      {below}
    </SheetMotionView>
  );
}

/**
 * Recette iPhone du 01/11/2026 (m11-objectif, classe B, Hermann : « La transition entre les deux textes
 * doit se faire en apparition/disparition en fondu ») — titre d'une ligne qui change de texte : l'ancien
 * disparaît en fondu pendant que le nouveau apparaît en fondu, à la même place (sortie Reanimated, posée
 * là où elle était). Durée : celle des mouvements de la Feuille (`SHEET_MOTION_MS`, 350 ms). Seule
 * exception au « aucune opacité animée » de Q41 (17/10), par cette décision explicite et pour ce seul
 * titre. « Réduire les animations » : changement immédiat (`useSheetMotionReduced`, filet
 * `ReduceMotion.System`). Le premier texte n'est pas animé (titre présent à l'ouverture).
 */
export const ROW_LABEL_CROSSFADE_MS = MOTION_FADE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : SHEET_MOTION_MS — remplacé.]
const rowLabelFadeIn = FadeIn.duration(ROW_LABEL_CROSSFADE_MS).reduceMotion(ReduceMotion.System);
const rowLabelFadeOut = FadeOut.duration(ROW_LABEL_CROSSFADE_MS).reduceMotion(ReduceMotion.System);

function CrossFadeLabel({ text, testID }: { readonly text: string; readonly testID: string }) {
  const reduced = useSheetMotionReduced();
  // Premier texte : sans fondu (présent à l'ouverture de la Feuille) ; dès le premier changement, fondu.
  const [firstText] = useState(text);
  const [changed, setChanged] = useState(false);
  if (!changed && text !== firstText) setChanged(true);
  const animated = !reduced && (changed || text !== firstText);
  return (
    <View style={styles.crossFadeLabel} testID={`${testID}-frame`}>
      <Reanimated.Text
        key={text}
        entering={animated ? rowLabelFadeIn : undefined}
        exiting={reduced ? undefined : rowLabelFadeOut}
        style={styles.label}
        testID={testID}
      >
        {text}
      </Reanimated.Text>
    </View>
  );
}

/** Appui absorbé sans effet (pastille non modifiable ; segmenté en lecture seule). */
const ignorePress = () => undefined;

/**
 * Décision du 06/11/2026 (constat c) : propriétés clavier d'un nombre porté par une option de segmenté
 * (`segmentEntry` de la Feuille, branché sur `useSheetKeyboard`).
 */
type SegmentCountEntry = {
  readonly editText: string;
  readonly active: boolean;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  readonly onChangeText: (text: string) => void;
  readonly inputRef: (input: TextInput | null) => void;
  readonly entryGeneration: number;
};

/**
 * PRE-5 story 2.8 (FR-4, FR-5, D-432, RC-4, AD-16) ; recette du 20/10 (RC-15) — contenu de l'option
 * sélectionnée d'un segmenté `inline` qui porte un nombre (le chevron éventuel est rendu après lui
 * par `SegmentedControl`) : « n phases » (Avec des Phases de l'exercice) ou « n séries identiques /
 * variables » (Type de série).
 *
 * [Fermé : le libellé, dont le toucher révélait `InlineStepper` (− | valeur | +) — remplacé le
 * 06/11/2026, décision de Hermann (constat c : « n'utiliser que le clavier pour entrer les valeurs
 * des champs ») :] le libellé est un champ clavier de la Feuille (`KeyboardField`, `cellInteger`,
 * comme la charge commune dans son option, RC-14) — au repos le libellé, en saisie les chiffres tapés
 * (« 0 » atténué tant que rien n'est tapé) sur le fond `#EAEAFF` du champ actif, texte primaire ; la
 * valeur est appliquée à la sortie du champ (Précédent / Suivant / Fermer de la barre du clavier).
 * Identifiants : `testID` (champ), `${testID}-value` (libellé), `${testID}-input`.
 *
 * PRE-6 story 3.3 (AD-37, RM-247) ; PRE-7 (A2.1, D-438) : nombre imposé (`disabled`) — libellé affiché
 * avec l'état indisponible existant (`unselected`), sans saisie ; le nom accessible se termine par
 * `disabledSuffix` et `disabledHint` l'explique (`${testID}-toggle`, texte `textTestID`).
 */
function SegmentCountField({
  entry,
  closedLabel,
  accessibilityLabel,
  style,
  activeStyle,
  testID,
  textTestID,
  closedAccessory,
  closedHitSlop,
  disabled = false,
  disabledSuffix,
  disabledHint,
  closedLabelStyle,
}: {
  entry: SegmentCountEntry;
  closedLabel: string;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  /** Style du champ en saisie (fond, rayon). */
  activeStyle?: StyleProp<ViewStyle>;
  testID: string;
  textTestID: string;
  /** RC-16 : contenu après le libellé (chevron du tableau des phases). */
  closedAccessory?: ReactNode;
  /** RC-16 : marge de toucher du libellé (par défaut 44 de haut). */
  closedHitSlop?: Insets;
  disabled?: boolean;
  disabledSuffix?: string;
  disabledHint?: string;
  /** PRE-9, contre-recette n° 3 : style du libellé au repos (par défaut `inlineSelectedLabelStyle`, blanc). */
  closedLabelStyle?: StyleProp<TextStyle>;
}) {
  // D-646 : libellé par défaut en bleu KODJO sur la teinte du format (blanc sur le violet sinon).
  const selectedLabelStyle = useInlineSelectedLabelStyle();
  const content = disabled ? (
    <Pressable
      onPress={ignorePress}
      disabled
      accessibilityRole="button"
      accessibilityLabel={
        disabledSuffix !== undefined ? `${accessibilityLabel}, ${closedLabel}, ${disabledSuffix}` : `${accessibilityLabel}, ${closedLabel}`
      }
      accessibilityHint={disabledHint}
      accessibilityState={{ expanded: false, disabled: true }}
      hitSlop={closedHitSlop ?? SEGMENT_COUNT_HIT_SLOP}
      style={[style, styles.unselected]}
      testID={`${testID}-toggle`}
    >
      <Text style={closedLabelStyle ?? selectedLabelStyle} testID={textTestID}>
        {closedLabel}
      </Text>
    </Pressable>
  ) : (
    <KeyboardField
      mode="cellInteger"
      displayValue={closedLabel}
      editText={entry.editText}
      active={entry.active}
      onFocus={entry.onFocus}
      onBlur={entry.onBlur}
      onChangeText={entry.onChangeText}
      inputRef={entry.inputRef}
      accessibilityLabel={accessibilityLabel}
      hitSlop={closedHitSlop ?? SEGMENT_COUNT_HIT_SLOP}
      style={[styles.segmentCountField, style, entry.active ? activeStyle : null]}
      valueStyle={[closedLabelStyle ?? selectedLabelStyle, entry.active ? styles.segmentCountActiveLabel : null]}
      entryGeneration={entry.entryGeneration}
      testID={testID}
    />
  );
  return closedAccessory === undefined ? (
    content
  ) : (
    <View style={styles.phaseCountClosed}>
      {content}
      {closedAccessory}
    </View>
  );
}

/**
 * D-608 (D-573 point 6, Hermann, 26/11/2026 ; Figma `13278:26093` « Valeur — n phases (chevron) ») : contenu de l’option « n phases »
 * — nombre fixé par la fiche du mouvement, suivi du chevron du tableau ; tout le contenu replie ou déploie le tableau des phases.
 * [PRE-5 story 2.8, RC-16 : `PhaseCountField`, nombre saisi au clavier (2..6) et chevron distinct — remplacé le 26/11/2026 par D-608.]
 */
function FixedPhaseCount({
  count,
  folded,
  onPress,
  flagged,
}: {
  count: number;
  folded: boolean;
  onPress: () => void;
  /** Contre-recette n° 3 (cr4-rouge, cr4-verifier) : option signalée, libellé et chevron en couleur primaire sur fond clair. */
  flagged: boolean;
}) {
  const chevronTestID = "execution-sheet-phases-control-WITH-chevron";
  // D-646 : sur la teinte du format, libellé bleu KODJO et chevron `dark`.
  const selectedLabelStyle = useInlineSelectedLabelStyle();
  const selectedChevronColor = useInlineSelectedChevronColor();
  return (
    // Le nombre (non modifiable) et le chevron replient ou déploient le tableau ; le chevron porte l’annonce VoiceOver.
    <Pressable onPress={onPress} accessible={false} hitSlop={PHASE_COUNT_CLOSED_HIT_SLOP} style={styles.phaseCountClosed} testID="execution-sheet-phase-count-toggle">
      <Text
        style={flagged ? [inlineSelectedLabelStyle, styles.phaseCountFlaggedLabel] : selectedLabelStyle}
        accessibilityLabel={`${t.workPhaseCountLabel}, ${phaseCountLabel(count)}`}
        testID="execution-sheet-phase-count-value"
      >
        {phaseCountLabel(count)}
      </Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={folded ? t.showPhases : t.hidePhases}
        accessibilityState={{ expanded: !folded }}
        hitSlop={PHASE_CHEVRON_HIT_SLOP}
        style={[inlineChevronFrameStyle, styles.phaseChevronClosed]}
        testID={chevronTestID}
      >
        <KodjoIcon
          name={folded ? "control-chevron-down" : "control-chevron-up"}
          size={dimensions.catalogueDisclosure.chevronDisplaySize}
          tintColor={flagged ? colors.primary : selectedChevronColor}
          testID={`${chevronTestID}-icon`}
        />
      </Pressable>
    </Pressable>
  );
}

const SIDE_ORDERS: readonly SideOrder[] = ["BY_SIDE", "BY_SERIES"];

/**
 * Recette du 19/10 (RC-6, Figma `9462:18987`) — contenu de l'option Avec sélectionnée du
 * Changement de côté (N > 1) : notation de l'Enchainement (D-431, Semi Bold 10, blanc) et
 * chevron existant de `KodjoIcon`, à 6 l'un de l'autre, sur toute l'option (146 × 26, RC-12).
 *
 * PRE-7 story B.3 (B5, D-447 ; remplace le menu natif SwiftUI `Menu` de RC-6 et l'`Alert` hors
 * iOS) : ce contenu est un déclencheur React Native de TAILLE FIXE (146 × 26), qui ouvre le
 * déroulant Figma de l'Enchainement (`SideOrderDropdown`, surface `selector(sideOrder)`). Cause
 * du défaut B5 : l'hôte SwiftUI (`Host`) du menu natif hébergeait la notation par
 * `RNHostView matchContents`, dimensionné sur son contenu ; après fermeture et réouverture de la
 * Feuille, sa taille n'était plus celle de l'option et la notation en débordait. Sans hôte natif,
 * la notation est mise en page par l'option elle-même : elle y tient toujours.
 *
 * VoiceOver : bouton nommé « Enchainement », valeur annoncée par le libellé neutre (`sideOrders`,
 * D-407), la notation n'étant pas lue ; état déployé tant que le déroulant est ouvert.
 *
 * [Remplacé le 01/11/2026 — ordre de Hermann, point 5 (CE-UI-10 §8) : notation « DD… → GG… » ou
 * « DG → DG → … » en Semi Bold 12 (taille standard des options, sans réduction), largeur adaptée
 * au contenu (`sideOrderOptionWidth` : 104 pour « DD… → GG… », Figma `9462:18978`) au lieu de
 * 146 × 26 en Semi Bold 10.]
 */
function SideOrderTrigger({
  value,
  expanded,
  onPress,
  testID,
}: {
  value: SideOrder;
  expanded: boolean;
  onPress: () => void;
  testID: string;
}) {
  // D-646 : sur la teinte du format, notation bleu KODJO et chevron `dark`.
  const selectedLabelStyle = useInlineSelectedLabelStyle();
  const selectedChevronColor = useInlineSelectedChevronColor();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.sideSequence}
      accessibilityValue={{ text: t.sideOrders[value] }}
      accessibilityState={{ expanded }}
      style={[styles.sideOrderTrigger, { width: sideOrderOptionWidth(value) }]}
      testID={testID}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.sideOrderTriggerContent}
      >
        <Text style={selectedLabelStyle} testID={`${testID}-notation`}>
          {t.sideOrderSubtitles[value]}
        </Text>
        <View style={inlineChevronFrameStyle}>
          <KodjoIcon
            name="control-chevron-down"
            size={dimensions.catalogueDisclosure.chevronDisplaySize}
            tintColor={selectedChevronColor}
          />
        </View>
      </View>
    </Pressable>
  );
}

/**
 * PRE-7 story B.3 (B5, D-447 ; Figma `9462:18987`) — contenu du déroulant de l'Enchainement, porté
 * par `AnchoredPanel` (conteneur de positionnement : zone de toucher extérieur, panneau modal pour
 * VoiceOver, geste d'échappement) : deux rangées de 44 sur la largeur de l'option Avec (146,
 * arbitrage A1), dans l'ordre D-431 (`BY_SIDE` puis `BY_SERIES`, arbitrage A2). La notation choisie
 * est sur le violet de sélection (Semi Bold 10, blanc), l'autre sur `colors.surface` (Regular 10,
 * gris des options non sélectionnées) ; le chevron vers le haut est dans la première rangée.
 * Toucher une rangée appelle `onChoose` (le parent ferme le déroulant et n'écrit l'Enchainement que
 * s'il change). Rôle menu, rangées de rôle élément de menu nommées par leur libellé neutre
 * (`sideOrders`, D-407), la choisie annoncée sélectionnée.
 *
 * [Remplacé le 01/11/2026 — ordre de Hermann, point 5 (CE-UI-10 §8, Figma `9462:18987`) : largeur
 * de l'option Avec (104 avec « DD… → GG… » choisie) au lieu de 146 ; notations en 12 (Semi Bold
 * choisie, Regular sinon) au lieu de 10.]
 */
/**
 * D-607 (D-572 point 1) : Enchainement de « De chaque côté » — menu natif iOS (`Menu` SwiftUI d'`@expo/ui`, hôte `Host` /
 * `RNHostView`, comme `CircuitNatureMenu`) : le déclencheur garde le dessin de `SideOrderTrigger` ; les deux notations, la courante
 * cochée.
 */
/*
 * Recette iPhone du 26/11/2026 (soir), Hermann : « l'appui sur l'option Avec de "de chaque côté" doit ouvrir directement le popover
 * sans mettre de valeur par défaut » — `value` `null` : Avec non sélectionné, le déclencheur est l'option « Avec » elle-même
 * (`SideWithIdleTrigger`, taille fixe de l'option) ; aucune notation cochée ; le choix d'une notation active Avec avec elle
 * (`chooseNativeSide`). Constat « l'appui sur Avec n'ouvre plus le popover iOS » et « le cadre de l'option DD..-> GG.. est trop
 * étroit, le texte est affiché avec une ligne vide » : l'hôte `Host matchContents` / `RNHostView matchContents` se dimensionne sur
 * son contenu (boucle décrite par `CircuitNatureMenu`, story 7.9, et par le défaut B5 de PRE-7 B.3) — un contenu qui change de
 * largeur est mis en page dans l'ancienne taille. L'hôte est remonté à chaque changement de déclencheur (`key`), comme
 * `CircuitNatureMenu`, et la largeur de « DD… → GG… » est élargie (aucun `numberOfLines` : PRE-4 story 3.8 AC7). Cause du toucher
 * perdu : hypothèse (hôte mal dimensionné, le toucher tombant sur la zone de sélection de l'option), à vérifier sur iPhone.
 */
/*
 * Recette iPhone du 27/11/2026 (matin), Hermann : « DD..>DG se présente toujours sur deux lignes, la deuxième est vide » ; « EMOM /
 * For Time - Le texte Avec du changement de côté se présente dans son cadre sur une première ligne avec une deuxième vide. IL n'est
 * plus centré verticalement. » — l'élargissement de la notation (lot 23) n'a rien changé : le texte tient dans son déclencheur ; le
 * défaut vient de l'hôte natif dimensionné sur son contenu (`matchContents`, boucle circulaire Yoga ↔ SwiftUI), qui peut garder une
 * taille plus haute que le déclencheur, contenu calé en haut. L'hôte prend désormais la taille FIXE de l'option (largeur de l'option,
 * hauteur de 26) ; SwiftUI centre le libellé du menu dans ce cadre. Cause : hypothèse (Jest ne joue pas l'hôte natif), à vérifier sur
 * iPhone. [`Host matchContents` — remplacé.]
 */
/*
 * Recette iPhone du 29/11/2026 (lot 24, KO r28-dd-gg et r28-avec-centre), Hermann : « Mets un peu de marge pour que cela tienne sur
 * une ligne une bonne fois pour toute » (captures : « DD… → GG… » et « Avec » dessinés au-dessus de leur cadre, Tabata et À l'échec).
 * Cause : le texte ne manque pas de largeur ; il était dessiné DANS le libellé du menu natif (`RNHostView matchContents`), que
 * SwiftUI place et dimensionne lui-même — la taille fixe de l'hôte (lot 24) n'y a rien changé. Le texte est désormais dessiné par
 * React Native, dans l'option, centré (même rendu que les autres options) ; l'hôte du menu natif est posé par-dessus, à la taille de
 * l'option, avec un libellé SwiftUI vide qui en prend toute la surface au toucher (`frame`, `contentShape`). Le menu reste le menu
 * natif iOS (D-607). [Libellé du menu = `RNHostView matchContents` hébergeant le déclencheur — remplacé.]
 */
/**
 * Lot 1 Distance / GPS (D-659) : menu natif iOS de « Mesure du résultat » (`Menu` SwiftUI d'`@expo/ui`, patron de
 * `NativeSideOrderMenu`) : le déclencheur dessiné (valeur et chevron, sur la teinte de l'exercice) reçoit le toucher par l'hôte du menu.
 */
/** Recette du 07/12/2026 : retrait des paramètres avancés de l'exercice libre déplié ; ailleurs, structure inchangée (fragment). */
function indentWrap(active: boolean, children: ReactElement): ReactElement {
  return active ? <View style={styles.advancedIndent}>{children}</View> : children;
}

function NativeResultMeasureMenu({
  width,
  height,
  value,
  tint,
  labelStyle,
  onChoose,
  testID,
}: {
  width: number;
  height: number;
  value: ResultMeasureChoice;
  tint: { readonly tint: string; readonly dark: string } | null;
  labelStyle: StyleProp<TextStyle>;
  onChoose: (choice: ResultMeasureChoice) => void;
  testID: string;
}) {
  const choices: readonly ResultMeasureChoice[] = ["NONE", "REPETITIONS", "DISTANCE"];
  const [size, setSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  return (
    <View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSize((current) => (current?.width === width && current.height === height ? current : { width, height }));
        }}
        style={[styles.resultMeasureTrigger, { width, height }, tint !== null ? { backgroundColor: tint.tint } : styles.resultMeasureTriggerPlain]}
        testID={`${testID}-trigger`}
      >
        <Text style={labelStyle} numberOfLines={1} testID={`${testID}-value`}>
          {t.distance.resultMeasures[value]}
        </Text>
        <KodjoIcon name="control-chevron-down" size={dimensions.catalogueDisclosure.chevronDisplaySize} tintColor={tint?.dark ?? colors.background} />
      </View>
      {size === null ? null : (
        <Host key={value} style={[StyleSheet.absoluteFill, size]} testID={`${testID}-host`}>
          <Menu
            label={
              <SwiftUIText modifiers={[swiftUIFrame({ width: size.width, height: size.height }), swiftUIContentShape(swiftUIShapes.rectangle())]}>
                {" "}
              </SwiftUIText>
            }
            modifiers={[swiftUIAccessibilityLabel(t.distance.resultMeasure), swiftUIAccessibilityValue(t.distance.resultMeasures[value])]}
          >
            {choices.map((choice) => (
              <SwiftUIButton key={choice} modifiers={[swiftUIAccessibilityLabel(t.distance.resultMeasures[choice])]} onPress={() => onChoose(choice)} testID={`${testID}-${choice}`}>
                {choice === value
                  ? [<SwiftUIText key="title">{t.distance.resultMeasures[choice]}</SwiftUIText>, <SwiftUIImage key="check" systemName="checkmark" />]
                  : [<SwiftUIText key="title">{t.distance.resultMeasures[choice]}</SwiftUIText>]}
              </SwiftUIButton>
            ))}
          </Menu>
        </Host>
      )}
    </View>
  );
}

function NativeSideOrderMenu({ value, onChoose, testID }: { value: SideOrder | null; onChoose: (order: SideOrder) => void; testID: string }) {
  const hostSize = { width: value === null ? INLINE_OPTION_WIDTHS.narrow : sideOrderOptionWidth(value), height: INLINE_OPTION_CONTENT_HEIGHT };
  return (
    <View style={hostSize}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {value === null ? (
          <SideWithIdleTrigger testID={testID} />
        ) : (
          <SideOrderTrigger value={value} expanded={false} onPress={ignorePress} testID={testID} />
        )}
      </View>
      <Host key={value ?? "idle"} style={[StyleSheet.absoluteFill, hostSize]} testID={`${testID}-host`}>
        <Menu
          label={
            <SwiftUIText modifiers={[swiftUIFrame({ width: hostSize.width, height: hostSize.height }), swiftUIContentShape(swiftUIShapes.rectangle())]}>
              {" "}
            </SwiftUIText>
          }
          modifiers={
            value === null
              ? [swiftUIAccessibilityLabel(`${t.sideModeRow}, ${t.sideModeChoices.WITH}`)]
              : [swiftUIAccessibilityLabel(t.sideSequence), swiftUIAccessibilityValue(t.sideOrders[value])]
          }
        >
          {SIDE_ORDERS.map((order) => (
            <SwiftUIButton key={order} modifiers={[swiftUIAccessibilityLabel(t.sideOrders[order])]} onPress={() => onChoose(order)} testID={`${testID}-${order}`}>
              {order === value
                ? [<SwiftUIText key="title">{t.sideOrderSubtitles[order]}</SwiftUIText>, <SwiftUIImage key="check" systemName="checkmark" />]
                : [<SwiftUIText key="title">{t.sideOrderSubtitles[order]}</SwiftUIText>]}
            </SwiftUIButton>
          ))}
        </Menu>
    </Host>
    </View>
  );
}

/**
 * Recette iPhone du 26/11/2026 (soir) : option « Avec » non sélectionnée, dessinée comme le libellé de l'option du segmenté
 * (`inlineLabelStyle`), sur toute l'option (62 × 26) pour que l'hôte du menu natif en reçoive tout le toucher.
 */
function SideWithIdleTrigger({ testID }: { testID: string }) {
  return (
    <View style={[styles.sideOrderTrigger, { width: INLINE_OPTION_WIDTHS.narrow }]} testID={`${testID}-idle`}>
      <Text style={inlineLabelStyle}>
        {t.sideModeChoices.WITH}
      </Text>
    </View>
  );
}

function SideOrderDropdown({
  value,
  onChoose,
  testID,
}: {
  value: SideOrder;
  onChoose: (order: SideOrder) => void;
  testID: string;
}) {
  return (
    <View
      accessibilityRole="menu"
      accessibilityLabel={t.sideSequence}
      style={[styles.sideOrderDropdown, { width: sideOrderOptionWidth(value) }]}
      testID={`${testID}-menu`}
    >
      {SIDE_ORDERS.map((order, index) => {
        const chosen = order === value;
        return (
          <Pressable
            key={order}
            onPress={() => onChoose(order)}
            accessibilityRole="menuitem"
            accessibilityLabel={t.sideOrders[order]}
            accessibilityState={{ selected: chosen }}
            style={[styles.sideOrderDropdownRow, chosen ? styles.sideOrderDropdownRowChosen : null]}
            testID={`${testID}-${order}`}
          >
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.sideOrderTriggerContent}
            >
              <Text
                style={chosen ? inlineSelectedLabelStyle : styles.sideOrderDropdownLabel}
                testID={`${testID}-${order}-notation`}
              >
                {t.sideOrderSubtitles[order]}
              </Text>
              {index === 0 ? (
                <View style={inlineChevronFrameStyle} testID={`${testID}-chevron`}>
                  <KodjoIcon
                    name="control-chevron-up"
                    size={dimensions.catalogueDisclosure.chevronDisplaySize}
                    tintColor={chosen ? colors.background : SIDE_ORDER_UNCHOSEN_COLOR}
                  />
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Q40 : `hidden` garde la place du séparateur, rendu transparent (groupe sélectionné). */
const seriesRowSeparatorStyles = StyleSheet.create({
  line: { height: 1, backgroundColor: colors.divider },
  format: { backgroundColor: TABLE_ROW_SEPARATOR },
});

function Separator({ hidden = false, testID }: { hidden?: boolean; testID?: string }) {
  return <SheetMotionView style={[styles.separator, hidden ? styles.separatorHidden : null]} testID={testID} />;
}

/**
 * Géométrie de référence (402) : groupe à x24 (354), lignes à x36 (séparateur 330) —
 * traduites en marges relatives pour 360/440. PRE-5 story 2.5 : plus aucune ligne
 * indentée (cadre Côtés à la marge 12, Figma `9230:19534`).
 */
const GROUP_PADDING = 12;
/** PRE-5 story 2.5 (AC4, FR-31) : écart entre le libellé « Durée de l'exercice » et son chevron. */
const LABEL_ACCESSORY_GAP = 12;

/**
 * PRE-5 story 2.4 (UX-DR1, PR-03 ; relevé Figma en lecture seule du 19/10, cadres
 * `9230:19461`, `9230:44699`) — constantes locales, aucun jeton modifié (NFR-3) :
 * fond des cadres `#EFF0F2`, contour blanc de 1, rayon 12, cadres espacés de 8 ;
 * libellés de ligne Inter Regular 12 (plus petits que les valeurs). Les lignes gardent
 * 44 de haut (Q42 ; 41 dans Figma).
 */
/** Recette du 30/11/2026 (constat H) : groupes de lignes réunis en un seul cadre, dans l'ordre de la feuille. */
type JoinedFrame = "movement" | "execution" | "phases" | "series" | "sides" | "cadence" | "recovery";
const FRAME_BACKGROUND = "#EFF0F2";
const FRAME_BORDER_WIDTH = 1;
const FRAME_RADIUS = 12;
const FRAME_GAP = 8;
/** D-608 (Figma `13278:26097`) : fond des bandes de la modale de l'exercice libre. */
const FREE_BAND_BACKGROUND = "#F9FAFC";
const FREE_BAND_GAP = 10;
// Recette iPhone du 28/11/2026, Hermann : titres de ligne `type.parametersText` (13/16). [12 — remplacé.]
const ROW_LABEL_FONT_SIZE = type.parametersText.fontSize;
/** Bord des lignes depuis le bord extérieur d'un cadre (contour + marge) : alignement des panneaux. */
const FRAME_INSET = FRAME_BORDER_WIDTH + GROUP_PADDING;
/**
 * PRE-5 story 2.6 (UX-DR3) : débord du tableau dans la marge du groupe, pour que le bloc
 * blanc soit à `TABLE_BLOCK_SIDE_INSET` du contour du cadre.
 */
const TABLE_BLOCK_BLEED = GROUP_PADDING - TABLE_BLOCK_SIDE_INSET;
/**
 * Hermann, 03/12/2026 (exercice déplié, `formatLook`) : tableaux des séries dans le cadre du tableau du format déplié — bord du cadre à
 * `INLINE_TABLE_INSET` (6) du bord de la carte, soit 6 dans la marge du groupe (lignes à 12) ; contenu à 12 du bord de la carte
 * (retrait 6 + liseré 1 + 5), comme la photo et le titre du tableau des mouvements.
 */
const FORMAT_TABLE_BLEED = GROUP_PADDING - INLINE_TABLE_INSET;
const FORMAT_TABLE_CONTENT_INSET = GROUP_PADDING - INLINE_TABLE_INSET - INLINE_TABLE_FRAME.borderWidth;
/**
 * FR-20 : option unique « À l'objectif et à l'échec » du résultat dérivé mixte — même
 * largeur totale que les deux options (2 × 106 + l'écart de 2 du segmenté), choix
 * d'intégration (le libellé ne tient pas dans 106).
 */
// Recette iPhone du 28/11/2026, Hermann : « Sur la modale des paramètres […], mets tous les textes à 13, et les cadres à 32 de hauteur, ajuste les largeurs si nécessaires » ; « Réduis un peu la marge à l'intérieur des cadres de la condition d'arrêt et du mode, de manière à ce que le titre condition d'arrêt puisse se retrouver sur une seule ligne » ; « Applique ce format pour toutes les modales des paramètres d'exécution, sans exception […] assure-toi de bien utiliser les tokens ».
// Mode et Condition d'arrêt : options de 94 (`dimensions.parametersSheet.executionOptionWidth`). [106 (`INLINE_OPTION_WIDTHS.wide`) — remplacé.]
const EXECUTION_OPTION_WIDTH = dimensions.parametersSheet.executionOptionWidth;
/**
 * Lot 1 Distance (Figma `13885:25033`) : option Distance sélectionnée, bouton GPS de 20. Recette iPhone du 07/12/2026 (Hermann :
 * « réduit la largeur du cadre distance uniquement pour que le titre "Mode" tienne sur une seule ligne » ; puis « le "e" de mode est
 * encore sur la deuxième ligne, réduit encore les marges du bouton distance » ; enfin « met la largeur du cadre distance égale aux deux
 * autres, réduit la marge à droite et à gauche dans le cadre ») : largeur des autres options (76), écart de 2, bouton GPS de 18 dans
 * l'option, libellé sur une ligne. [101 (76 + 25), écart de 10 ; 88, écart de 4 ; 80, écart de 2 — remplacés.]
 */
const DISTANCE_GPS_OPTION_EXTRA = 0;
const DISTANCE_GPS_OPTION_ICON_SIZE = 18;
const DISTANCE_GPS_ICON_SIZE = 20;
/** D-659 : bouton GPS de « Distance parcourue » — cible tactile de 44 autour d'un bouton de 28. */
const RESULT_GPS_HIT_SLOP = { top: 9, bottom: 9, left: 4, right: 9 } as const;
/** Écart entre deux options d'un segmenté `inline` (`SegmentedControl`, INLINE_GAP) et entre le menu et le bouton GPS. */
const RESULT_MEASURE_OPTION_GAP = 2;
const RESULT_GPS_GAP = 8;
/** RC-6 (Figma `9462:18988`) : écart entre la notation de l'Enchainement et son chevron. */
const SIDE_ORDER_CHEVRON_GAP = 6;
/**
 * PRE-7 story B.3 (B5, Figma `9462:18987`) — géométrie du déroulant de l'Enchainement, constantes
 * locales (`tokens.ts` inchangé). Deux rangées de 44 (88 au total) sur la largeur de l'option Avec
 * (146, `INLINE_OPTION_WIDTHS.notation` ; arbitrage A1 : Figma mesure 144, largeur de l'option sous
 * RC-6, portée à 146 par RC-12 / RC-13). Rayon des options `inline` (5). Gris Regular des options
 * non sélectionnées du segmenté (`#4A4A52`, non exporté par `SegmentedControl`, aucun jeton
 * équivalent) pour la notation non choisie.
 */
const SIDE_ORDER_DROPDOWN_ROW_HEIGHT = 44;
/** Figma `9462:18987` : marge intérieure gauche des rangées (notation à x 8). */
const SIDE_ORDER_DROPDOWN_ROW_INSET = 8;
const SIDE_ORDER_UNCHOSEN_COLOR = "#4A4A52";
/**
 * Police des notations et hauteur de ligne des libellés `inline` (16). PRE-9 (ordre de Hermann du
 * 01/11/2026, point 5 ; CE-UI-10 §8) : taille standard des options (12, Figma `9462:18979`), sans
 * réduction. [Remplacé le 01/11/2026 : police réduite de 10 (RC-6).]
 */
// Recette iPhone du 28/11/2026, Hermann : `type.parametersText`. [12 — remplacé.]
const SIDE_ORDER_LABEL_SIZE = type.parametersText.fontSize;
/**
 * PRE-9 (ordre de Hermann du 01/11/2026, point 5 ; Figma `9462:18978` / `9462:18987`) — option Avec
 * portant la notation : largeur adaptée au contenu — marge 8, notation, écart 6, chevron 10, marge
 * 8. Largeur de la notation en Inter Semi Bold 12 : « DD… → GG… » 72 (relevé Figma, d'où 104) ;
 * « DG → DG → … » 82 relevé en Regular dans le déroulant, porté à 84 en Semi Bold (estimation
 * d'intégration, non tirée de Figma). Constantes locales, aucun jeton modifié.
 */
const SIDE_ORDER_OPTION_INSET = 8;
const SIDE_ORDER_CHEVRON_FRAME = 10;
// Recette iPhone du 26/11/2026 (soir), Hermann : « le cadre de l'option DD..-> GG.. est trop étroit, le texte est affiché avec une
// ligne vide » — « DD… → GG… » porté à 84 (option de 116), comme « DG → DG → … » ; la place réservée de la ligne (la plus large)
// est inchangée. [72 (relevé Figma `9462:18978`, option de 104) — remplacé.]
// Recette iPhone du 28/11/2026, Hermann (textes à 13) : largeur au prorata, 84 × 13 / 12 = 91. [84 — remplacé.]
// Recette iPhone du 29/11/2026 (lot 24), Hermann : « Mets un peu de marge pour que cela tienne sur une ligne une bonne fois pour toute » :
// 91 → 96 (option de 128). [91 — remplacé.]
const SIDE_ORDER_NOTATION_WIDTH: Readonly<Record<SideOrder, number>> = { BY_SIDE: 96, BY_SERIES: 96 };
function sideOrderOptionWidth(order: SideOrder): number {
  return SIDE_ORDER_OPTION_INSET * 2 + SIDE_ORDER_NOTATION_WIDTH[order] + SIDE_ORDER_CHEVRON_GAP + SIDE_ORDER_CHEVRON_FRAME;
}
const SIDE_ORDER_LABEL_LINE_HEIGHT = type.parametersText.lineHeight;
/**
 * PRE-7 story B.3 (B5, arbitrage A1) — repères du segmenté `inline` du Changement de côté (relevé
 * UX-DR1 de `SegmentedControl` : cadre de 32, marge intérieure 3, écart 2 entre options ; non
 * exportés). Le déroulant recouvre exactement l'option Avec : bord haut de l'option (3 sous le haut
 * du cadre, lui-même centré dans la ligne) et bord droit de l'option (marge 3 + Sans 62 + écart 2
 * depuis le bord droit du segmenté, aligné sur celui de la ligne).
 */
// Recette iPhone du 28/11/2026, Hermann : jetons `dimensions.parametersSheet` (segmenté de 38, marge 3). [32 — remplacé.]
const SIDE_SEGMENT_HEIGHT = dimensions.parametersSheet.segmentedHeight;
const SIDE_SEGMENT_PADDING = dimensions.parametersSheet.segmentedPadding;
const SIDE_SEGMENT_GAP = 2;
// Contrôle segmenté du 04/11/2026 (Hermann : « on choisit l'option d'aligner l'option sélectionnée à droite » ; « le
// popover de changement de côté est tronqué lorsque Avec est sélectionné ») : Avec, sélectionné, est désormais la dernière
// option, à droite — le déroulant part du bord droit du segmenté, marge seule. [Marge + Sans 62 + écart 2 — remplacé.]
const SIDE_ORDER_DROPDOWN_RIGHT = FRAME_INSET + SIDE_SEGMENT_PADDING;
/**
 * Recette du 20/10 (RC-13) : place réservée au segmenté « Changement de côté » dans sa ligne, celle
 * du plus large (Avec 146 + Sans 62 + écart 2 + marges 2 × 3 = 216, RC-12), pour que le libellé
 * reste sur deux lignes quand le segmenté se réduit à 132 (Avec et Sans de 62).
 * [Remplacé le 01/11/2026 — ordre de Hermann, point 5 : la ligne « De chaque côté » tient sur une
 * ligne ; place réservée = option Avec la plus large (`sideOrderOptionWidth`, « DG → DG → … ») +
 * Sans 62 + écart 2 + marges 2 × 3, pour que le libellé ne bouge pas quand le segmenté change.]
 */
const SIDE_CONTROL_RESERVED_WIDTH =
  Math.max(sideOrderOptionWidth("BY_SIDE"), sideOrderOptionWidth("BY_SERIES")) + INLINE_OPTION_WIDTHS.narrow + SIDE_SEGMENT_GAP + SIDE_SEGMENT_PADDING * 2;
/** Recette du 20/10 (RC-14) : charge commune (option de 26) portée à une cible de 44 de haut, dans la ligne de 44. */
// Recette iPhone du 28/11/2026, Hermann : option de 32 portée à 44. [9, option de 26 — remplacé.]
const LOAD_SEGMENT_HIT_SLOP = {
  top: (SHEET_ROW_MIN_HEIGHT - dimensions.parametersSheet.fieldHeight) / 2,
  bottom: (SHEET_ROW_MIN_HEIGHT - dimensions.parametersSheet.fieldHeight) / 2,
};
/**
 * PRE-5 story 2.8 (NFR-7) : « n phases » (texte de 16) porté à une cible de 44 de haut, dans la
 * ligne de 44, sans agrandir le dessin ; le reste de l'option Avec (re-choisie) a le même effet.
 */
const SEGMENT_COUNT_HIT_SLOP = { top: 14, bottom: 14 };
/**
 * Recette du 20/10 (RC-16) : géométrie du contenu de l'option Avec des phases (voir
 * `PHASE_OPTION_*_WIDTH`). Fermé : marges 17, écart 6 libellé–chevron ; le libellé (16 de haut)
 * touche jusqu'au bord gauche de l'option et sur 44 de haut ; le chevron (10) jusqu'au bord droit,
 * 44 de haut, sans recouvrir le libellé (écart partagé 3 / 3). Ouvert : marges 4 ; − [8] valeur [6]
 * chevron [8] + ; les cercles gardent leur marge de 8 (44 de large) ; le chevron indisponible ne
 * prend que l'écart de 6 à sa gauche. Segmenté de 34 et fond de 28 (32 depuis PRE-7 B.1, B3) (rayon 5 des options).
 */
const PHASE_OPTION_INSET = 17;
// PRE-7 (D-448, point 8) : écart libellé–chevron de l'option fermée, 12 (6 auparavant). [Écart de 6 du
// réglage ouvert (`PHASE_CHEVRON_GAP`) — retiré avec ce réglage le 06/11/2026 (saisie au clavier).]
const PHASE_CHEVRON_CLOSED_GAP = 12;
const PHASE_COUNT_CLOSED_HIT_SLOP = { top: 14, bottom: 14, left: PHASE_OPTION_INSET, right: PHASE_CHEVRON_CLOSED_GAP / 2 };
const PHASE_CHEVRON_HIT_SLOP = { top: 17, bottom: 17, left: PHASE_CHEVRON_CLOSED_GAP / 2, right: PHASE_OPTION_INSET };
/**
 * Recette du 20/10 (RC-15, Figma `9436:18348`) : segmenté du Type de série de 34 (32 depuis PRE-7 B.1, B3) quand le stepper du
 * nombre de séries (28) est ouvert, 32 au repos ; stepper sur fond `#F2F2FF` (`colors.stepperSurface`),
 * rayon 14 (moitié de sa hauteur).
 */
/**
 * PRE-7 story B.1 (D-447, B3 ; CE-UI-10 §9, révision 24/10) — hauteur commune des boutons et
 * champs éditables de la Feuille : 32, celle du segmenté `inline` (une légère augmentation est
 * admise pour la pastille, auparavant ≈ 24). Les pastilles de 32 partagent le rayon 8 du segmenté
 * et la marge horizontale 12 des boutons actifs de Séries (B4). Les champs de saisie (pastilles,
 * steppers ouverts) sont sur `color/surface` ; les steppers ouverts restent arrondis (rayon 16, comme
 * leurs cercles). Les hauteurs ouvertes de Séries et Phases, égales au défaut du segmenté, restent
 * explicites. Constantes locales, aucun jeton modifié.
 */
const SHEET_CONTROL_HEIGHT = dimensions.parametersSheet.fieldHeight;
const SHEET_CONTROL_RADIUS = fixedRadii[8];
const SHEET_FIELD_INSET = spacing[12];
/** Pastille de 32 portée à une cible de 44 de haut, sans recouvrir les lignes voisines. */
const VALUE_PILL_HIT_SLOP = { top: (SHEET_ROW_MIN_HEIGHT - SHEET_CONTROL_HEIGHT) / 2, bottom: (SHEET_ROW_MIN_HEIGHT - SHEET_CONTROL_HEIGHT) / 2 };
/**
 * RC-15 : place d'une ligne de premier niveau hors libellé et contrôle — marges du corps (2 × 24),
 * contour (2 × 1) et marge (2 × 12) du cadre : 74 (328 à 402, 301 à 375).
 */
const SHEET_ROW_SIDE_WIDTH = spacing[24] * 2 + FRAME_BORDER_WIDTH * 2 + GROUP_PADDING * 2;
/** PRE-5 story 2.8 (Figma `9207:18817`) : cellule Libellé de 24 de haut, rayon 8 (gabarit des cellules). */
const PHASE_LABEL_CELL_RADIUS = 8;

const styles = StyleSheet.create({
  // Recette iPhone du 07/12/2026 : titre de la colonne de tête (« # », « Nb séries ») centré sur la zone des libellés « Série n », après la
  // place de la poignée ; texte plus large que la zone centré de part et d'autre.
  seriesLeadHead: {
    width: TABLE_LABELLED_LEAD_WIDTH,
    paddingLeft: TABLE_LABEL_OFFSET,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  seriesLeadHeadText: {
    width: 80,
    textAlign: "center",
  },
  // Recette iPhone du 07/12/2026 (Hermann : « décaler les colonnes vers la droite, il y a trop d'espace avec la croix, pas assez avec la colonne
  // des séries ») : exercice libre déplié — géométrie Figma (`13885:25006`, `13531:24738`) : colonnes de 60, écart de 20, aucun écart
  // avant la croix ; l'espace libre est entre la colonne de tête et la première colonne.
  figmaColumn: { width: 60, flexShrink: 1, alignItems: "center" },
  // Recette du 07/12/2026 (Hermann : « décaler charge de 6px à droite, répétition de 4 px ») : écart cible → Charge 22, Charge → Pause 10.
  figmaGap: { width: 22, flexShrink: 1 },
  // Recette iPhone du 07/12/2026 (Hermann : « décale les colonnes Charge et Répétition à droite de 4x » ; « Répétition est sur deux
  // lignes ») : colonne de la cible et Charge décalées de 4 (écart Charge → Pause de 16) ; titres sur 80, centrés sur leur colonne.
  figmaTargetSlot: { marginLeft: 8 },
  figmaGapAfterLoad: { width: 10, flexShrink: 1 },
  figmaHeaderText: { width: 80, marginHorizontal: -10 },
  figmaTargetHeader: { marginLeft: -2 },
  figmaCell: { marginHorizontal: -10 },
  uniformLoadSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  // Lot 1 Distance (Figma `13885:25033`) : libellé puis bouton GPS ; écart de 2 (recette du 07/12/2026, cadre de 76, sans marge).
  distanceOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  // D-659 (Figma `13911:25123`) : menu (valeur et chevron) puis bouton GPS, écart de 8 ; cadres alignés sur les options des Séries.
  resultMeasureControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resultMeasureTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: INLINE_OPTION_CONTENT_RADIUS,
  },
  resultMeasureTriggerPlain: {
    backgroundColor: colors.selection,
  },
  resultGpsButton: {
    borderRadius: INLINE_OPTION_CONTENT_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
  resultGpsButtonPlain: {
    backgroundColor: colors.segmentedInactiveSurface,
  },
  // RC-16 : contenu fermé de l'option Avec des phases — libellé, écart 6, chevron.
  // Décision du 06/11/2026 (constat c) : nombre de séries ou de phases saisi au clavier dans l'option —
  // champ de la hauteur du contenu de l'option, libellé centré ; en saisie, fond `#EAEAFF` du champ actif
  // (posé par `KeyboardField`) arrondi comme le contenu de l'option, texte primaire.
  segmentCountField: {
    minHeight: INLINE_OPTION_CONTENT_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  segmentCountActiveField: {
    borderRadius: INLINE_OPTION_CONTENT_RADIUS,
    paddingHorizontal: spacing[4],
  },
  segmentCountActiveLabel: {
    color: colors.primary,
  },
  phaseCountClosed: {
    flexDirection: "row",
    alignItems: "center",
  },
  phaseChevronClosed: {
    marginLeft: PHASE_CHEVRON_CLOSED_GAP,
  },
  // PRE-9, contre-recette n° 3 : « n phases » fermé sur le fond clair d'une option signalée.
  phaseCountFlaggedLabel: {
    color: colors.primary,
  },
  // RC-15 (Figma `9445:18450`) : écart de 6 entre la valeur et le chevron (4 du segmenté + 2).
  seriesCountBeforeChevron: {
    marginRight: SERIES_CHEVRON_GAP - spacing[4],
  },
  // RC-13 : place du segmenté le plus large, segmenté aligné à droite et centré verticalement.
  sideControlSlot: {
    minWidth: SIDE_CONTROL_RESERVED_WIDTH,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  // RC-6 ; PRE-7 B.3 (B5) : déclencheur du déroulant de l'Enchainement, de taille fixe, sur toute
  // l'option Avec (146 × 26, RC-12) ; aucun hôte natif dimensionné sur son contenu.
  sideOrderTrigger: {
    height: INLINE_OPTION_CONTENT_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  // Notation et chevron, à 6 l'un de l'autre, centrés (déclencheur et rangées du déroulant).
  sideOrderTriggerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SIDE_ORDER_CHEVRON_GAP,
  },
  // PRE-7 B.3 (B5, Figma `9462:18987`) : déroulant de 146 × 88, rayon des options `inline`.
  sideOrderDropdown: {
    height: SIDE_ORDER_DROPDOWN_ROW_HEIGHT * 2,
    borderRadius: INLINE_OPTION_CONTENT_RADIUS,
    overflow: "hidden",
  },
  // Rangée non choisie sur `colors.surface` ; la choisie sur le violet de sélection. Figma
  // `9462:18987` : contenu aligné à gauche, marge intérieure 8 (notation à x 8 dans les deux
  // rangées, chevron après l'écart de 6).
  sideOrderDropdownRow: {
    height: SIDE_ORDER_DROPDOWN_ROW_HEIGHT,
    paddingHorizontal: SIDE_ORDER_DROPDOWN_ROW_INSET,
    alignItems: "flex-start",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  sideOrderDropdownRowChosen: {
    backgroundColor: colors.selection,
  },
  // Notation non choisie : Regular 10, gris des options non sélectionnées.
  sideOrderDropdownLabel: {
    fontFamily: type.supporting.fontFamily,
    fontWeight: type.supporting.fontWeight,
    fontSize: SIDE_ORDER_LABEL_SIZE,
    lineHeight: SIDE_ORDER_LABEL_LINE_HEIGHT,
    color: SIDE_ORDER_UNCHOSEN_COLOR,
    textAlign: "center",
  },
  scrim: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: colors.overlayScrim,
  },
  // PRE-9, recette iPhone n° 2 (constat d) : voile porté par `scrimShade`, en fondu avec la feuille.
  scrimTransparent: {
    backgroundColor: "transparent",
  },
  scrimShade: {
    backgroundColor: colors.overlayScrim,
  },
  // D-608 (D-573 point 5) : page « Exercice libre » — la surface occupe l'écran hôte (feuille native, coins portés par elle).
  pageRoot: {
    flex: 1,
  },
  // D-642 (03/12/2026) : contenu de la feuille déplié en place dans une carte — fond de la carte, à la hauteur du contenu.
  inlineSheet: {
    backgroundColor: "transparent",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  // Écart 2 (03/12/2026) : séries identiques en tableau d'une ligne, en place (Figma `13547:24251`). Hermann, 03/12/2026 : cadre, bande
  // d'en-tête, cellules et séparateur du tableau des mouvements du format déplié (`formatTable*`). [`inlineUniform*` — remplacés.]
  formatUniformLine: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: FORMAT_TABLE_CONTENT_INSET,
  },
  formatUniformValues: {
    height: TABLE_ROW_HEIGHT,
  },
  formatUniformColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  formatUniformHeadText: {
    textAlign: "center",
  },
  // Hermann, 03/12/2026 : cadre du tableau des mouvements du format déplié (`INLINE_TABLE_FRAME`), à `INLINE_TABLE_INSET` du bord de la
  // carte (lignes à 12), fond blanc (exercice : pas de couleur de format).
  formatTableFrame: {
    ...INLINE_TABLE_FRAME,
    marginHorizontal: -FORMAT_TABLE_BLEED,
    marginVertical: spacing[4],
  },
  // Tableau des séries variables : la découpe est celle du groupe (ligne portée, champ agrandi), le cadre ne rogne pas.
  formatVariableFrame: {
    overflow: "visible",
    paddingHorizontal: 0,
  },
  // Bande d'en-tête de 32 (Figma `13638:24367`).
  formatTableHead: {
    minHeight: INLINE_TABLE_HEADER_HEIGHT,
    height: INLINE_TABLE_HEADER_HEIGHT,
    paddingHorizontal: FORMAT_TABLE_CONTENT_INSET,
  },
  // Ligne : séparateur du tableau des mouvements, sur toute la largeur du cadre ; contenu à 12 du bord de la carte.
  formatTableRow: {
    borderTopWidth: 1,
    borderTopColor: TABLE_ROW_SEPARATOR,
    paddingHorizontal: FORMAT_TABLE_CONTENT_INSET,
  },
  // Cellule des tableaux des formats (`valueField` : 24, rayon 10 ; sans fond au repos), largeur de son texte.
  formatTableCell: {
    minHeight: VALUE_FIELD_HEIGHT,
    borderRadius: VALUE_FIELD_RADIUS,
    paddingHorizontal: spacing[12],
    alignItems: "center",
    justifyContent: "center",
  },
  formatTableCellSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  inlineBodyContent: {
    paddingHorizontal: spacing[8],
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
  },
  // Recette iPhone du 07/12/2026 (Hermann : « Aligner la marge entre la ligne Cadence et le bord bas du cadre ») : exercice libre déplié —
  // même marge sous la dernière ligne qu'au-dessus de la première (4).
  inlineBodyAdvanced: {
    paddingBottom: spacing[4],
  },
  // Hermann, 03/12/2026 : exercice déplié — marges du format déplié (lignes à 12 du bord de la carte, 4 en haut, 8 sous le contenu).
  // Hermann, 03/12/2026 : « aligner les cadres des options des paramètres des mouvements à droite avec les cadres des options des
  // paramètres globaux » — en place (formats et exercice libre), lignes à 12 du bord de la carte, comme les paramètres globaux.
  inlineBodyFrameless: {
    paddingHorizontal: 0,
  },
  inlineBodyFormatLook: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  pageSheet: {
    flex: 1,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  // Recette iPhone du 26/11/2026 : en page, le contenu défilait par-dessus la zone de contexte (titre, boutons). Zone de contexte au
  // premier plan, au-dessus de son fondu (zIndex 1) ; le corps est rogné et passe dessous, comme au choix du mouvement.
  pageContext: {
    zIndex: 2,
  },
  pageBody: {
    overflow: "hidden",
  },
  // Place de la poignée, absente en page (la feuille native n'en a pas) : l'en-tête reste à la hauteur des écrans de format.
  pageHeaderTop: {
    height: spacing[12],
  },
  // Figma `13269:26160` : « Changer », Inter Semi Bold 12, bleu de marque.
  freeChangeLink: {
    fontFamily: "Inter_600SemiBold",
    fontSize: type.parametersText.fontSize,
    color: colors.primary,
  },
  // Q39 : cadre transparent de la montée ; la surface reste ancrée en bas à l'intérieur.
  // Recette du 29/11/2026 : voile des propositions d'arrondi sur toute la zone de la feuille ; la carte est centrée au-dessus du clavier.
  choiceDialogBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlayScrim,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[16],
  },
  sheetFrame: {
    flex: 1,
    justifyContent: "flex-end",
    pointerEvents: "box-none",
  },
  // DSF : feuille blanche ancrée en bas, coins supérieurs 24, rognage.
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: fixedRadii[24],
    borderTopRightRadius: fixedRadii[24],
    overflow: "hidden",
  },
  handle: {
    alignSelf: "center",
    width: 50,
    height: 4,
    borderRadius: 2,
    marginTop: spacing[8],
    backgroundColor: colors.disabled,
  },
  // D-606 (Figma `13242:26255`) : zone de contexte #FBF3E4 sous l'en-tête, accroche Mali Medium Italic 14/20 #5C636E centrée,
  // intitulé « Paramètres d’exécution » Inter 11 #595E66.
  freeTagline: {
    fontFamily: "Mali_500Medium_Italic",
    fontSize: type.parametersText.fontSize,
    lineHeight: type.parametersText.lineHeight,
    color: "#5C636E",
    textAlign: "center",
    paddingHorizontal: spacing[8],
    paddingBottom: spacing[8],
  },
  freeFade: {
    height: FREE_FADE_HEIGHT,
    marginBottom: -FREE_FADE_HEIGHT,
    zIndex: 1,
  },
  freeFadeLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  freeSection: {
    fontFamily: "Inter_400Regular",
    fontSize: type.parametersText.fontSize,
    color: "#595E66",
    marginTop: spacing[8],
  },
  headerDivider: {
    height: 1,
    marginHorizontal: spacing[12],
    backgroundColor: colors.divider,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: spacing[24],
    paddingTop: spacing[12],
    paddingBottom: spacing[24],
    gap: spacing[8],
  },
  // Point A du 26/11/2026 : modale — aucun espace superflu sous le dernier cadre.
  bodyContentModal: {
    paddingBottom: FRAME_GAP,
  },
  // PRE-5 story 2.4 (FR-26, UX-DR1) : cadre gris arrondi, contour blanc.
  frame: {
    backgroundColor: FRAME_BACKGROUND,
    borderWidth: FRAME_BORDER_WIDTH,
    borderColor: colors.background,
    borderRadius: FRAME_RADIUS,
    paddingHorizontal: GROUP_PADDING,
    paddingVertical: spacing[4],
  },
  // Hermann, 03/12/2026 : mouvement déployé d'un format — sans cadre gris.
  frameNone: {
    backgroundColor: "transparent",
    borderWidth: 0,
    borderRadius: 0,
    // Hermann, 03/12/2026 : pas de marge verticale propre aux groupes — toutes les lignes ont la même hauteur.
    paddingVertical: 0,
  },
  // Cadres espacés de 8 (FR-26).
  frameSpaced: {
    marginTop: FRAME_GAP,
  },
  // D-608 (D-573 point 5, Figma `13269:26362` « Quatre groupes de paramètres ») : exercice libre — bandes pleine largeur (#F9FAFC),
  // sans contour ni arrondi, écart de 10 ; lignes à 12 du bord.
  freeFrame: {
    marginHorizontal: -spacing[24],
    borderRadius: 0,
    borderWidth: 0,
    backgroundColor: FREE_BAND_BACKGROUND,
    paddingVertical: 0,
    marginTop: FREE_BAND_GAP,
  },
  // Recette du 30/11/2026 (constat H) : groupe joint au précédent (aucun écart, ni arrondi, ni bord, ni marge) — le trait de
  // séparation (`frameDivider`) les sépare comme deux lignes.
  frameJoinedTop: {
    marginTop: 0,
    borderTopWidth: 0,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingTop: 0,
  },
  // Groupe joint au suivant.
  frameJoinedBottom: {
    borderBottomWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingBottom: 0,
  },
  // Figma `13272:26095` : « Mouvement », Inter Medium 12, texte primaire.
  freeMovementLabel: {
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    fontSize: type.parametersText.fontSize,
    color: colors.textPrimary,
  },
  // DSF Séries variables : ligne « Type de série » (ex-« Séries », story 3.3) + tableau. Q40 (Hermann, 2026-10-17, E-14)
  // remplace le cadre fixe X-3 (contour 1,5 + fond 6665:24616) : état normal sans
  // fond ni contour ; marges négatives compensées, aucun texte ne bouge.
  freePhasesGroup: { paddingHorizontal: DRAWER_INSET - 1, borderRadius: fixedRadii[12] },
  variableGroup: {
    marginHorizontal: -GROUP_PADDING,
    paddingHorizontal: GROUP_PADDING,
    borderRadius: fixedRadii[12],
  },
  // Q40 : tableau sélectionné — fond d'une ligne sélectionnée, sans contour.
  variableGroupSelected: {
    backgroundColor: colors.stepperSurface,
  },
  variableGroupClip: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: SHEET_ROW_MIN_HEIGHT,
    gap: spacing[8],
  },
  // DSF : ligne sélectionnée (roulette ou segmenté), rayon 12. Q40 (Hermann,
  // 2026-10-17, E-14) : liseré foncé retiré ; le fond reste. Q41 (E-15) : le fond
  // est un calque absolu sous la ligne (et son contrôle en ligne), débordant de
  // `GROUP_PADDING` de chaque côté ; la ligne elle-même garde le même style,
  // sélectionnée ou non (aucune marge ni padding de sélection).
  selectionBackground: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -GROUP_PADDING,
    right: -GROUP_PADDING,
    borderRadius: fixedRadii[12],
  },
  // [`selectionBackgroundSelected` (fond `colors.stepperSurface` de la ligne sélectionnée) — retiré le 27/11/2026 (matin), standard
  // unique du focus : la ligne ne change pas de couleur.]
  // [PRE-9, recette iPhone n° 2 du 31/10/2026 : `selectionBackgroundInvalid` (ligne rouge, constat a)
  // retiré le même jour (cr2-phases-rouge) ; `selectionBackgroundToVerify` (ligne orange, constat e)
  // retiré le 31/10/2026, contre-recette n° 3 (cr4-verifier) — cadre porté par le champ « n phases ».]
  // Story 3.3 (T23) : zone d'appui extérieur étendue aux marges de `bodyContent`.
  bodyOutside: {
    position: "absolute",
    top: -PANEL_OUTSIDE_INSETS.top,
    right: -PANEL_OUTSIDE_INSETS.right,
    bottom: -PANEL_OUTSIDE_INSETS.bottom,
    left: -PANEL_OUTSIDE_INSETS.left,
  },
  // Story 3.3 : cadre d'un champ ± hors tableau, fermé comme ouvert (même largeur, même place ;
  // zone de toucher d'au moins 44 de haut). PRE-7 B.1 (D-447, B6) : contenu aligné à droite,
  // comme Durée de l'exercice — pastille fermée et stepper ouvert sur le même bord droit.
  // Exercice libre (présentation du 23/12/2026) : tiroir du mouvement — 8 entre tous les cadres (règle 1).
  freeDrawer: { gap: DRAWER_GAP },
  // Hermann, 23/12/2026 : « Il n'y a pas de marge entre le contenu de l'exercice et son cadre global, il faut une marge. Il faut une
  // marge avant le contrôle du choix des modes. » Présentation seule (classe D).
  freeDrawerRoot: { padding: DRAWER_CARD_MARGIN },
  // Règle 2 : 6 au-dessus du Mode, 6 entre le Mode et la ligne, 6 en dessous (liseré compris).
  // Hauteur de référence des lignes du tiroir (Hermann, 23/12/2026 : « Je trouve que la hauteur du Mode est la référence ») : 40.
  freeModeFrame: { paddingVertical: DRAWER_CONTROL_INSET - 1 },
  freeModeGps: { position: "absolute", top: 0 },
  freeModeRow: { height: 28, paddingHorizontal: DRAWER_CONTROL_INSET - 1, alignItems: "flex-start", justifyContent: "center" },
  freeResultRow: {
    height: 28 + DRAWER_CONTROL_INSET,
    paddingTop: DRAWER_CONTROL_INSET,
    paddingLeft: DRAWER_INSET - 1,
    paddingRight: DRAWER_CONTROL_INSET - 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  freeTableFrame: { overflow: "hidden" },
  // Tableau des séries dans le cadre blanc du tiroir libre : un seul cadre (celui du tiroir). [Cadre du tableau dans le cadre — remplacé.]
  freeTableBare: { borderWidth: 0, marginHorizontal: 0, marginVertical: 0, borderRadius: 0, backgroundColor: "transparent" },
  freeRowsFrame: { paddingHorizontal: DRAWER_INSET - 1 - spacing[12] < 0 ? 0 : DRAWER_INSET - 1 - spacing[12] },
  freeLinks: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: DRAWER_INSET },
  // Règle 4 : titre et contrôle sur la première ligne, contrôle à 5 du haut et du bas de la ligne.
  // Hermann, 23/12/2026 : « Harmonise la hauteur des cadres blancs du Mode d'exécution, de l'exécution des deux côtés, du bip de
  // cadence » ; « la hauteur du Mode est la référence » — en-tête à 40, liseré compris. [4 au-dessus et au-dessous de la bascule
  // (30) — remplacé.]
  freeSidesHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: DRAWER_LINE_HEIGHT - 2,
    paddingLeft: DRAWER_INSET - 1,
    // Hermann, 23/12/2026 : « Tous les cadres ne sont pas alignés à gauche ni à droite » — réponse : « oui [à 6 du bord, comme le
    // Mode], et ce doit être symétrique à gauche ». [Marges de 10 (liseré compris) — remplacées.]
    paddingRight: DRAWER_CONTROL_INSET - 1,
  },
  freeSidesBand: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: DRAWER_CONTROL_INSET - 1, paddingRight: DRAWER_CONTROL_INSET - 1, paddingBottom: 7 },
  freeInnerRight: { marginRight: DRAWER_CONTROL_INSET - DRAWER_INSET },
  // Partie A.4 : option sélectionnée de 76 de haut (pictogramme et libellé), option non sélectionnée 44 × 44 (pictogramme seul).
  freeSideOrderSlotWide: { flex: 1 },
  // Une série : ligne de la pause sous l'en-tête, séparée par un trait ; stepper à 14 du bord droit, comme les autres.
  freeSidesDivider: { height: 1, backgroundColor: DRAWER_BORDER, marginHorizontal: DRAWER_INSET - 1 },
  freeSidesRecoveryLine: {
    height: DRAWER_LINE_HEIGHT - 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: DRAWER_INSET - 1,
    paddingRight: DRAWER_INSET - 1,
  },
  freeSideOrderSelected: { height: DRAWER_FRAME_HEIGHT, borderRadius: 6, backgroundColor: "#F8C6C6", alignItems: "center", paddingTop: 22, gap: 10 },
  // Option non choisie : hauteur de Charge (76), largeur de son emplacement. [44 × 44 — remplacé.]
  freeSideOrderIdle: { height: DRAWER_FRAME_HEIGHT, borderRadius: 6, backgroundColor: "#E8EBF0", alignItems: "center", justifyContent: "center" },
  freeSideDots: { flexDirection: "row", alignItems: "center", gap: 4 },
  // Pause entre les côtés : cercle gris au milieu de l'illustration Par côté (taille des cercles voisins).
  freeSidePauseDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.disabled },
  freeSidePauseDotSmall: { width: 6, height: 6, borderRadius: 3 },
  freeSideDotsSmall: { flexDirection: "row", gap: 2 },
  // Hermann, 23/12/2026 : « Augmente la taille du texte de ces deux contrôles à celle des autres contrôles » — 13 (`type.parametersText`),
  // comme les options du Mode. [11 — remplacé.]
  freeSideOrderLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: type.parametersText.fontSize, color: colors.primary, textAlign: "center" },
  // Option non choisie : libellé comme une option non choisie du Mode (regular, gris).
  freeSideOrderLabelIdle: { fontFamily: "Inter_400Regular", fontWeight: "400", color: "#4A4A52" },
  freeSideRecovery: { flex: 0, backgroundColor: "#F3F4F7", borderWidth: 0, borderRadius: 6 },
  freeFrameValueSlot: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Règle 3 : valeur du stepper Bold 18 bleue, sans pastille au repos (fonds de saisie, à renseigner et à vérifier conservés).
  freeStepperField: { backgroundColor: "transparent", paddingHorizontal: 4 },
  freeStepperValue: { fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: 18, color: colors.primary },
  // Figma `15438:28331` : « Égaliser », Semi Bold 13, bleu, pictogramme de la charge devant (6).
  forTimeEqualize: { flexDirection: "row", alignItems: "center", gap: 4 },
  forTimeEqualizeText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, color: colors.primary },
  forTimeFrameSpacer: { flex: 1 },
  stepperFrame: {
    minHeight: SHEET_ROW_MIN_HEIGHT,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  // AD-11 : élément sans effet (croix de retrait indisponible).
  unselected: {
    opacity: UNSELECTED_OPACITY,
  },
  // PRE-5 story 2.4 (PR-03) : libellé de ligne Inter Regular 12.
  label: {
    fontFamily: type.supporting.fontFamily,
    fontWeight: type.supporting.fontWeight,
    fontSize: ROW_LABEL_FONT_SIZE,
    lineHeight: type.parametersText.lineHeight,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  // PRE-5 story 2.5 (AC4) : libellé suivi de son chevron, à 12 (« Durée de l'exercice »).
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: LABEL_ACCESSORY_GAP,
  },
  // PRE-5 story 2.5 (AC3) : ± de la Cadence révélé sous la ligne, aligné à droite.
  revealedStepperLine: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingBottom: spacing[4],
  },
  // DSF : « Pause entre les côtés » sur deux lignes, largeur 180 à 402.
  longLabel: {
    maxWidth: 180,
  },
  // Recette du 01/11/2026 (m11-objectif) : cadre du titre en fondu croisé (le texte sortant y reste posé).
  crossFadeLabel: {
    flexShrink: 1,
  },
  flex: {
    flex: 1,
  },
  // PRE-7 B.1 (B3) : pastille de valeur de 32 (hauteur minimale : le texte agrandi n'est pas
  // rogné), rayon 8 et marges 12 harmonisés avec le segmenté, fond `color/surface` des champs.
  valuePill: {
    backgroundColor: colors.surface,
    borderRadius: SHEET_CONTROL_RADIUS,
    minHeight: SHEET_CONTROL_HEIGHT,
    justifyContent: "center",
    paddingVertical: spacing[4],
    paddingHorizontal: SHEET_FIELD_INSET,
  },
  // Valeur à renseigner : fond rouge léger, sans liseré (Q35, 2026-10-17 ; jeton
  // `color.dangerSurface`, #FFF1F0).
  valuePillInvalid: {
    backgroundColor: valueFieldColors.toComplete,
  },
  // PRE-9 (ordre de Hermann du 01/11/2026, point 2 ; ch07 « Récupération de l'Exercice et défauts du
  // Profil ») : valeur initialisée depuis un défaut du Profil, avant le premier ✓ de l'Exercice — fond
  // orange du cadre de la valeur, sans liseré, comme le rouge de la valeur à renseigner. Orange pâle de
  // l'état « Paramètre à vérifier » (`toVerifyColors.surface`) réutilisé : rendu choisi sans maquette,
  // texte inchangé ; à juger en recette.
  valuePillProfileDefault: {
    backgroundColor: valueFieldColors.toVerify,
  },
  valuePillText: {
    ...type.editableValue,
    color: colors.primary,
  },
  // Recette iPhone du 26/11/2026 (soir), remarque c, Hermann : « Durée de l'exercice, toutes les modales : la taille du texte est
  // supérieure aux autres de la modale, réaligner. » — taille et interligne des valeurs de la modale (`type.editableValue`, 13/16),
  // graisse et couleur inchangées. [`type.body` (14/17) — remplacé.]
  staticValue: {
    ...type.body,
    fontSize: type.editableValue.fontSize,
    lineHeight: type.editableValue.lineHeight,
    color: colors.textPrimary,
  },
  // Recette du 07/11/2026 : valeur de Format non modifiable (Incrément grisé, durée héritée du Circuit), même pastille, gris.
  formatLockedValue: {
    color: colors.disabled,
    textAlign: "center",
  },
  // D-607 / D-608 : titre grisé d'une ligne affichée sans saisie (AMRAP à l'échec).
  formatLockedLabel: {
    color: colors.disabled,
  },
  formatAlert: {
    ...type.parametersText,
    color: colors.danger,
    paddingBottom: spacing[8],
  },
  // Recette du 08/11/2026 au soir : message du dépassement EMOM sous le cadre Séries, sans cadre.
  // Message court de la Durée refusée (même texte et même place, sous le cadre, que l'écran du Format).
  // Audit Figma du 07/12/2026 (exercice libre, séries variables 13531:24738) : action « + Ajouter une série » sous le tableau.
  addSeries: { alignSelf: "flex-start", paddingHorizontal: spacing[12], paddingVertical: spacing[8] },
  addSeriesInline: { paddingHorizontal: 0, paddingTop: 2, paddingBottom: spacing[8] },
  addSeriesText: { ...type.parametersText, color: colors.primary },
  // Audit Figma du 07/12/2026 (13531:24738) : résumé de la ligne « Paramètres avancés » repliée.
  // Recette iPhone du 07/12/2026 (Hermann : « aligner le trait et le texte de synthèse à droite avec la récupération ») : bord droit du
  // texte au bord droit de la valeur de la Récupération (marge intérieure de la pastille).
  advancedSummary: { ...type.parametersText, color: colors.textSecondary, flexShrink: 1, textAlign: "right", paddingRight: SHEET_FIELD_INSET },
  // Recette du 07/12/2026 (Hermann : « Rapprocher le chevron du texte Paramètres avancés ») : écart de 4.
  advancedChevron: { marginLeft: -8 },
  advancedTitle: { flexShrink: 0 },
  advancedIndent: { marginLeft: 12 },
  // Angle « |_ » de 8 dans la marge du retrait (le libellé ne bouge pas : -11 + 8 + 3 = 0), coin à mi-hauteur du texte.
  indentLabel: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  // Recette du 07/12/2026 (Hermann : « existe-t-il le même symbole plus petit, et mettre un espace après ») : 6 × 6, espace de 5.
  indentMark: { width: 6, height: 6, marginLeft: -9, marginRight: 5, marginTop: -5, borderLeftWidth: 1, borderBottomWidth: 1, borderColor: colors.textSecondary },
  durationRefusedNote: {
    ...type.parametersText,
    color: colors.textSecondary,
    paddingHorizontal: spacing[12],
    marginTop: -spacing[4],
  },
  emomOverflowAlert: {
    ...type.parametersText,
    color: colors.danger,
    paddingHorizontal: spacing[12],
    marginTop: spacing[4],
  },
  separator: {
    height: 1,
    backgroundColor: colors.divider,
  },
  separatorHidden: {
    backgroundColor: "transparent",
  },

  // PRE-5 story 2.6 (UX-DR3) : le bloc blanc remplit le cadre de découpe élargi par `bleed`.
  tableBlock: {
    marginHorizontal: -TABLE_BLOCK_BLEED,
  },
  // Colonne d'une cellule du tableau (71, rétrécissable sur un écran étroit).
  tableCellSlot: {
    width: TABLE_CELL_WIDTH,
    flexShrink: 1,
  },
  // D-434 : cellule clavier (gabarit `TableCell` 71 × 24, rayon 8) à la largeur de sa colonne.
  // Recette iPhone du 30/11/2026 (r29-libelle-focus, Hermann : « La largeur du cadre est trop importante, utiliser une marge standard
  // et égale à gauche et à droite du texte par rapport à leur cadre pour tous les champs lorsqu'ils ont le focus ») : case ajustée à sa
  // valeur, marge de 12 de chaque côté, centrée dans sa colonne — comme la pastille des valeurs hors tableau. [Largeur de la colonne
  // (`width: "100%"`) — remplacée.]
  keyboardCell: {
    width: "auto",
    alignSelf: "center",
    paddingHorizontal: spacing[12],
  },
  // PRE-7 story B.2 (B10, A3) : tiret de la cellule Charge sous Sans, teinte des options indisponibles.
  tableCellUnset: {
    color: colors.disabled,
  },
  // PRE-5 story 2.8 (FR-6, Figma `9207:18817`) : cellule Libellé au clavier texte — `TextInput`
  // visible de 76 × 24 (largeur de sa colonne), rayon 8, valeur Semi Bold 13 primaire centrée ;
  // fond `#EAEAFF` en saisie (posé par `KeyboardField`). iOS : la hauteur de ligne du texte est
  // retirée (texte et curseur décentrés sinon), comme le champ de la charge commune.
  // Recette iPhone du 26/11/2026 (soir), ligne d607-phases : libellé de phase (non modifiable, D-608) en noir, Regular.
  phaseLabelFixed: {
    fontFamily: type.body.fontFamily,
    fontWeight: type.body.fontWeight,
    color: colors.textPrimary,
  },
  // Recette iPhone du 30/11/2026 (r29-libelle-focus) : champ ajusté au libellé, marge de 12 de chaque côté, centré dans sa colonne
  // (standard des champs en saisie). [Largeur de la colonne, marge de 4 — remplacées.]
  phaseLabelInput: {
    width: "auto",
    maxWidth: "100%",
    alignSelf: "center",
    height: TABLE_CELL_HEIGHT,
    borderRadius: PHASE_LABEL_CELL_RADIUS,
    lineHeight: undefined,
    paddingVertical: 0,
    paddingHorizontal: spacing[12],
    textAlign: "center",
  },
  // PRE-5 story 2.7 (AC1, AD-28, Figma `9289:17849`) : champ de la charge commune dans
  // l'option Avec sélectionnée — plein cadre de l'option (62 × 26, rayon 5), texte centré ;
  // au repos, libellé blanc Semi Bold 12 de l'option sélectionnée sur le cadre violet. Recette
  // du 20/10 (RC-14) : cellule `cellDecimal` (D-434 : valeur dessinée par un `Text`, entrée
  // native transparente), de la largeur de l'option (élargie si la valeur ne tient pas).
  cadenceInputCompact: { height: COMPACT_PILL_HEIGHT, borderRadius: SHEET_CONTROL_RADIUS },
  loadSegmentInput: {
    height: INLINE_OPTION_CONTENT_HEIGHT,
    borderRadius: INLINE_OPTION_CONTENT_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
  // Actif : fond `#EAEAFF` du champ actif (posé par `KeyboardField`) et texte primaire (le
  // blanc serait illisible sur ce fond clair).
  loadSegmentInputActive: {
    color: colors.primary,
  },
});
