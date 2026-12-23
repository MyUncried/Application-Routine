import { useEffect, useRef, useState, type Dispatch, type RefObject } from "react";
import {
  Dimensions,
  Keyboard,
  Platform,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type TextInput,
} from "react-native";

import { EXECUTION_BOUNDS, numberTarget, rowDistanceUnit, seriesRowsOf, unsetTarget, WORK_PATTERN_DURATION_BOUNDS } from "@/domain/activities/ExecutionParameters";
import { distanceInputText } from "@/domain/activities/distance";
import {
  applyDistanceTargetText,
  effectiveParameters,
  isSingleSeries,
  normalizeDraftLoad,
  setLoadValue,
  setRowPause,
  setRowDistanceUnit,
  setRowTarget,
  setWorkPhaseDuration,
  setWorkPhaseLabel,
  toggleRowFailure,
  type ExecutionSheetDraft,
} from "@/domain/activities/ExecutionParametersDraft";
import { parseLoadText } from "@/domain/activities/exerciseLoad";
import { cellDurationSeconds, cellIntegerValue, cellPhaseDurationSeconds, mmssDigitsOf } from "@/features/activities/cellEntry";
import {
  isPhaseKeyboardField,
  sameKeyboardField,
  type KeyboardFieldId,
  type SheetScalarField,
  type SheetSurfaceEvent,
  type SheetSurfaceState,
} from "@/features/activities/sheetSurface";
import { decimalSeparator, formatDecimal } from "@/shared/i18n/format";

/**
 * PRE-5 story 2.2 (AD-26, AD-27, FR-23 à FR-25, NFR-6) — hook UNIQUE de synchronisation
 * entre le focus natif des champs clavier de la Feuille (`KeyboardField`), la surface
 * ouverte (`sheetSurface.ts`, surface `keyboard`) et l'application de la saisie au
 * Brouillon (transitions de la story 2.1 seulement : `setLoadValue`, `normalizeDraftLoad`,
 * par `parseLoadText`).
 *
 * - Le champ garde son texte local pendant la frappe ; la saisie n'est appliquée qu'à la
 *   sortie du champ (`onBlur`), à Précédent / Suivant, ou par `flush` avant toute autre
 *   transition du même geste. Une sortie sans changement de valeur ne déclenche aucune
 *   transition (`pendingRemoval` intact).
 * - Fermeture du clavier (sortie sans passage à un autre champ) : règles du zéro
 *   (`normalizeDraftLoad`) ; jamais pendant Précédent / Suivant.
 * - Toute autre surface (✓ / ✕ absorbés, autre champ, appui extérieur, `closeAll`) retire
 *   le focus natif du champ.
 * - Révélation (FR-24) : à l'apparition du clavier et à chaque changement de champ, la
 *   ligne du champ actif est ramenée au-dessus du clavier (marge de 12, Figma `9292:18077`)
 *   par le défilement du corps existant de la Feuille.
 * - Recette du 19/10 (RC-1) : `InputAccessoryView` ne s'affiche pas dans la `Modal` de la
 *   Feuille ; la barre Précédent / Suivant / « Fermer » est rendue par la Feuille au-dessus
 *   du clavier. Le hook suit le cadre du clavier (événements `Keyboard` standards,
 *   `keyboardWill…` sur iOS) et la hauteur mesurée de la barre, que la révélation retire du
 *   haut du clavier : la ligne active reste entière au-dessus de la barre (marge 12).
 * - Recette du 19/10 (RC-2) : aucune ouverture automatique ; le clavier ne s'ouvre qu'au
 *   toucher d'un champ. Recette du 20/10 (RC-14) : exception de la charge commune — passer
 *   à Avec en séries identiques ouvre le clavier dans l'option (`focusField`) ; en séries
 *   variables, RC-2 reste.
 * - D-434 (décision de Hermann du 19/10, QD-434-1 à 4) : les cellules Cible et Pause du
 *   tableau des séries variables sont aussi des champs clavier (texte d'édition « MMSS »
 *   pour une durée, chiffres pour des Répétitions), appliqués à la sortie par les
 *   transitions existantes `setRowTarget` et `setRowPause` (bornes existantes, secondes
 *   reportées, cellule vidée → 0 s ou à renseigner, `cellEntry.ts`). Précédent / Suivant
 *   parcourent le tableau ligne par ligne, de gauche à droite (Cible, Pause, Charge), sans
 *   en sortir (QD-434-2). La barre porte « À l'échec » pour une cellule Cible
 *   (`toggleRowFailure`, valeur numérique mémorisée et restituée).
 * - PRE-5 story 2.8 (D-434, FR-6, AD-26) : libellé de phase (clavier texte, sans barre) et
 *   durée de phase (« MMSS », mêmes règles que les cellules du tableau des séries : bornes
 *   `WORK_PATTERN_DURATION_BOUNDS` (PRE-9 B.3), secondes reportées, vidée → à renseigner), appliqués à
 *   la sortie par les transitions existantes `setWorkPhaseLabel` et `setWorkPhaseDuration`.
 *   Précédent / Suivant ne parcourent que les durées du tableau des phases ; la barre n'a pas
 *   « À l'échec ».
 */

/** Champ de charge : charge commune, ou ligne d'identité (`rowIds`). */
export type LoadFieldRow = number | "uniform";

/** Mise à jour fonctionnelle du Brouillon par la Feuille (qui retire aussi le message d'ajustement s'il change). */
export type KeyboardCommit = (apply: (draft: ExecutionSheetDraft) => ExecutionSheetDraft) => void;

/** Marge entre le bas de la ligne active et le haut du clavier (Figma `9292:18077`). */
export const KEYBOARD_REVEAL_MARGIN = 12;

/** Hauteur nominale de la barre du clavier, avant sa mesure (Figma `9292:18077`). */
export const KEYBOARD_ACCESSORY_NOMINAL_HEIGHT = 44;

/**
 * RC-1 : barre rendue par la Feuille sur iOS seulement. Sur Android, la fenêtre de la
 * `Modal` peut être redimensionnée par le clavier (position non recettée) : le clavier
 * natif seul y suffit, comme avant (AC2).
 */
export const SHEET_KEYBOARD_BAR_ENABLED = Platform.OS === "ios";

/** Clavier affiché : haut de son cadre (coordonnées de l'écran) et durée de son animation. */
export type KeyboardFrame = { readonly screenY: number; readonly duration: number };

/**
 * Recette du 27/11/2026 (matin, DEATHBY3) — retenue du clavier pendant une alerte native : `hidden`, le clavier a disparu pendant
 * l'alerte ; `releasing`, choix fait, retour du clavier attendu (au plus `KEYBOARD_ALERT_RETURN_MS`).
 */
export type AlertHold = { hidden: boolean; releasing: boolean; timer: ReturnType<typeof setTimeout> | null; readonly onEnd: () => void };

/** Attente du retour du clavier après le choix dans l'alerte ; au-delà, la disparition est appliquée. */
export const KEYBOARD_ALERT_RETURN_MS = 800;

/**
 * D-434 (QD-434-2) — ordre de Précédent / Suivant : en séries variables effectives, tableau
 * déplié, colonne par colonne (recette du 01/12/2026, Hermann) : toutes les lignes de la Cible
 * (si un Mode est choisi), puis toutes celles de la Pause (ou de l'Intervalle), puis toutes
 * celles de la Charge (si la charge est Avec) ; aucun champ hors du tableau. [Remplacé le
 * 01/12/2026 : « chaque ligne de gauche à droite (Cible, Pause, Charge), puis la ligne
 * suivante ».] Sinon, les champs
 * de charge (`loadFieldOrder` : la charge commune en identiques effectives).
 *
 * Décision de Hermann du 06/11/2026 (constat c, saisie au clavier de tous les champs de la fiche
 * Exercice) : champ actif HORS tableau (valeur `scalar`, charge commune) — Précédent / Suivant
 * parcourent `outside`, les champs hors tableau affichés dans l'ordre de la Feuille (fourni par
 * elle), comme la barre des questionnaires de Formats (« L'appui sur suivant permet de passer d'une
 * valeur à l'autre », Hermann, 05/11/2026). Le tableau des séries et celui des phases gardent leur
 * parcours propre, sans en sortir (QD-434-2).
 */
export function keyboardFieldOrder(
  draft: ExecutionSheetDraft,
  tableVisible: boolean,
  phasesVisible = false,
  active: KeyboardFieldId | null = null,
  outside: readonly KeyboardFieldId[] = [],
  /** EMOM (y-format-cadres, 07/11/2026) : tableau sans colonne Pause. */
  withPause = true,
  /** D-607 (D-572 point 6) : EMOM — colonne Intervalle, à la place de la Pause. */
  withInterval = false,
  /**
   * Hermann, 23/12/2026 (clavier de l'exercice libre) : « Séquence variable identique, d'abord par ligne puis colonne (inchangé) » — colonnes parcourues dans l'ordre des
   * séries identiques et du tableau : Cible, Charge, Pause. Faux : Cible, Pause, Charge (inchangé hors de l'exercice libre).
   */
  loadBeforeRest = false,
): readonly KeyboardFieldId[] {
  // PRE-5 story 2.8 (D-434) : durée de phase active — seules les durées des phases, dans
  // l'ordre du tableau déployé (jamais un libellé ni une charge).
  if (active !== null && active.kind === "phaseDuration") {
    return phasesVisible ? draft.workPhases.map((phase): KeyboardFieldId => ({ kind: "phaseDuration", phase: phase.id })) : [];
  }
  if (active !== null && outside.length > 0 && (active.kind === "scalar" || (active.kind === "load" && active.row === "uniform"))) {
    return outside;
  }
  if (!draft.variable || isSingleSeries(draft)) {
    return loadFieldOrder(draft, tableVisible).map((row): KeyboardFieldId => ({ kind: "load", row }));
  }
  if (!tableVisible) return [];
  const withTarget = effectiveParameters(draft).mode !== null;
  // Recette iPhone du 01/12/2026 (Hermann) : « Paramètres d'exécution, déplacement dans un tableau en appuyant sur suivant /
  // précédent : il faut que le déplacement se fasse sur les lignes d'une même colonne, puis sur les lignes de la colonne
  // suivante, etc. » — Cible de chaque série, puis Pause (ou Intervalle) de chaque série, puis Charge de chaque série.
  // [Remplacé le 01/12/2026 : D-434 (QD-434-2) « chaque ligne de gauche à droite (Cible, Pause, Charge), puis la ligne
  // suivante » (parcours ligne par ligne).]
  const rows = draft.rowIds.slice(0, draft.rows.length);
  const restKind = withInterval ? "rowInterval" : withPause ? "rowPause" : null;
  const rest = restKind !== null ? rows.map((row): KeyboardFieldId => ({ kind: restKind, row })) : [];
  const loads = draft.loadEnabled ? rows.map((row): KeyboardFieldId => ({ kind: "load", row })) : [];
  return [
    ...(withTarget ? rows.map((row): KeyboardFieldId => ({ kind: "rowTarget", row })) : []),
    ...(loadBeforeRest ? [...loads, ...rest] : [...rest, ...loads]),
  ];
}

/**
 * Ordre de navigation entre les champs de charge (FR-25) : aucun sous Sans ; la charge
 * commune en séries identiques effectives (N = 1 compris) ; en variables, les lignes dans
 * l'ordre du tableau, seulement si le tableau est déplié.
 */
export function loadFieldOrder(draft: ExecutionSheetDraft, tableVisible: boolean): readonly LoadFieldRow[] {
  if (!draft.loadEnabled) return [];
  if (!draft.variable || isSingleSeries(draft)) return ["uniform"];
  return tableVisible ? draft.rowIds.slice(0, draft.rows.length) : [];
}

/** Charge affichée d'un champ (paramètres effectifs pour la charge commune), ou `null` si la ligne n'existe plus. */
export function loadOfField(draft: ExecutionSheetDraft, row: LoadFieldRow): number | null {
  if (row === "uniform") return seriesRowsOf(effectiveParameters(draft))[0]?.loadKg ?? null;
  const index = draft.rowIds.indexOf(row);
  return index < 0 ? null : (draft.rows[index]?.loadKg ?? null);
}

/** Texte d'édition d'une charge : le nombre seul au séparateur « , » (« 20 », « 1,25 ») ; vide pour 0 ; kg jamais saisi. */
export function loadEditText(kg: number | null): string {
  if (kg === null || kg === 0) return "";
  return formatDecimal(kg);
}

/**
 * Révélation (FR-24, AC4) : défilement à ajouter pour que la ligne [`rowTop`, `rowBottom`]
 * (coordonnées de la fenêtre) soit entièrement visible entre le haut du corps défilant
 * (`bodyTop`) et le haut du clavier moins la marge de 12 ; 0 si elle l'est déjà.
 */
export function revealDelta(rowTop: number, rowBottom: number, bodyTop: number, keyboardTop: number): number {
  const limit = keyboardTop - KEYBOARD_REVEAL_MARGIN;
  if (rowBottom > limit) return rowBottom - limit;
  if (rowTop < bodyTop) return rowTop - bodyTop;
  return 0;
}

/**
 * D-607 (D-572 point 1, Hermann, 25/11/2026 : « Le clavier ne doit jamais masquer le champ saisi (Charge notamment) : la feuille se
 * remonte ou défile au-dessus du clavier ») — réserve à ajouter sous le contenu de la feuille pendant une saisie : la part du corps
 * défilant (bas à `bodyBottom`, coordonnées de la fenêtre) recouverte par le clavier (haut à `keyboardTop`) ; 0 clavier fermé ou
 * sans recouvrement. Ajoutée au contenu, elle fait grandir une feuille courte (ancrée en bas) d'autant : ses lignes passent au-dessus
 * du clavier ; à la hauteur maximale, elle donne la course de défilement que `revealDelta` utilise.
 */
export function keyboardBodyReserve(bodyBottom: number, keyboardTop: number | null): number {
  if (keyboardTop === null || keyboardTop <= 0) return 0;
  return Math.max(0, Math.ceil(bodyBottom - keyboardTop));
}

/**
 * Recette iPhone du 27/11/2026 (matin), « Barre du clavier synchronisée », Hermann : « L'apparition du clavier n'est plus synchronisée
 * avec le défilement de l'écran (c'est variable d'un format à l'autre) » ; « L'écran se déplace vers le haut en un mouvement saccadé » ;
 * « composition de séance : l'écran saute vers le bas à la fermeture du clavier au lieu de glisser de manière synchronisée. » —
 * défilement du corps porté par la course du clavier : avancement (0 → 1) d'un défilement commencé quand le clavier était à
 * `startHeight` et qui finit avec lui à `endHeight` (hauteurs `useAnimatedKeyboard`, fil UI). Fonction worklet.
 */
export function keyboardGlideProgress(height: number, startHeight: number, endHeight: number): number {
  "worklet";
  const span = endHeight - startHeight;
  if (Math.abs(span) < 1) return 1;
  return Math.min(1, Math.max(0, (height - startHeight) / span));
}

/**
 * Recette du 27/11/2026 (matin) : défilement du corps fourni par la Feuille, synchronisé sur le clavier natif (iOS).
 * - `bodyTopAt` : haut du corps défilant (fenêtre) une fois le clavier arrivé (haut à `keyboardTop`), connaissant le haut mesuré
 *   maintenant (`measuredBodyTop`, modale en cours de remontée : la Feuille le déduit de sa mise en page, sans la translation) ;
 * - `restingOffset` : défilement maximal sans la marge du clavier (fermeture) ;
 * - `start` : défilement de `from` à `to`, porté par la course restante du clavier jusqu'à la hauteur `endHeight` ;
 * - `stop` : fin du suivi (clavier arrivé).
 */
export type SheetKeyboardGlide = {
  readonly bodyTopAt: (keyboardTop: number, measuredBodyTop: number) => number;
  /**
   * Recette iPhone du 30/11/2026 (constat B, Hermann : « Focus sur « Pause entre les côtés » et « Récupération » : le clavier remonte
   * mais par dessus le champ avec le focus. ») — haut du clavier (`keyboardTop`, écran) exprimé dans le repère des mesures du corps
   * (`measuredBodyTop`). Absent : même repère (écran). Page dans une feuille native : les mesures peuvent être relatives à la feuille ;
   * la Feuille le déduit du bas du corps, à hauteur connue au-dessus du bas de l'écran (hypothèse, à confirmer sur iPhone).
   */
  readonly keyboardTopIn?: (keyboardTop: number, measuredBodyTop: number) => number;
  readonly restingOffset: (offset: number) => number;
  readonly start: (from: number, to: number, endHeight: number) => void;
  readonly stop: () => void;
};

/**
 * Sortie d'un champ de charge (AD-19, §9-10) : texte illisible ou négatif → Brouillon
 * inchangé (valeur précédente) ; vide → 0 ; sinon la valeur, arrondie par la transition.
 * Si la charge du champ ne change pas, le Brouillon est rendu tel quel (aucune transition,
 * `pendingRemoval` intact).
 */
export function applyLoadEdit(draft: ExecutionSheetDraft, row: LoadFieldRow, text: string): ExecutionSheetDraft {
  const parsed = parseLoadText(text);
  if (parsed.kind === "invalid") return draft;
  const next = setLoadValue(draft, row === "uniform" ? "uniform" : { rowId: row }, parsed.kind === "empty" ? null : parsed.kg);
  if (next === draft) return draft;
  return loadOfField(next, row) === loadOfField(draft, row) ? draft : next;
}

/**
 * D-434 — texte d'édition de la Cible d'une ligne : « MMSS » en mode Durée (65 → « 0105 »),
 * le nombre en mode Répétitions ; vide pour une Cible à l'échec ou à renseigner (la cellule
 * affiche alors « 00:00 » ou « 0 », QD-434-4) ou une ligne disparue.
 */
export function rowTargetEditText(draft: ExecutionSheetDraft, row: number): string {
  const target = draft.rows[draft.rowIds.indexOf(row)]?.target;
  const mode = effectiveParameters(draft).mode;
  if (target === undefined || target.kind !== "NUMBER" || mode === null) return "";
  // Lot 1 Distance : nombre affiché dans l'unité commune (décimales de l'unité, séparateur de la région).
  if (mode === "DISTANCE") return draft.distance === undefined ? "" : distanceInputText(target.value, rowDistanceUnit(draft.rows[draft.rowIds.indexOf(row)]!, draft), decimalSeparator);
  return mode === "DURATION" ? mmssDigitsOf(target.value) : String(target.value);
}

/** D-434 — texte d'édition « MMSS » de la Pause d'une ligne (0 → « 0000 ») ; vide si la ligne n'existe plus. */
export function rowPauseEditText(draft: ExecutionSheetDraft, row: number): string {
  const pause = draft.rows[draft.rowIds.indexOf(row)]?.pauseSeconds;
  return pause === undefined ? "" : mmssDigitsOf(pause);
}

/**
 * D-434 (QD-434-3, QD-434-4) — sortie de la cellule Cible d'une ligne : durée « MMSS »
 * (secondes > 59 reportées) ou Répétitions, ramenée dans les bornes existantes ; vidée → à
 * renseigner (0 n'est pas permis). Valeur inchangée : Brouillon rendu tel quel.
 * [PRE-9 B.3, COMP §3 du 28/10 : « 0 n'est pas permis » remplacé — 0 saisi est une Cible 0
 * (participation volontairement absente) ; vidée reste « — », à renseigner, jamais 0.]
 */
export function applyRowTargetEdit(draft: ExecutionSheetDraft, row: number, text: string): ExecutionSheetDraft {
  const index = draft.rowIds.indexOf(row);
  const current = draft.rows[index]?.target;
  const mode = effectiveParameters(draft).mode;
  if (current === undefined || mode === null) return draft;
  // Unité par série (08/12/2026) : l'unité choisie ne vaut que pour cette série.
  if (mode === "DISTANCE") {
    return applyDistanceTargetText(draft, current, rowDistanceUnit(draft.rows[index]!, draft), text, (base, target, unit) =>
      setRowDistanceUnit(setRowTarget(base, index, target), index, unit),
    );
  }
  const value =
    text === ""
      ? null
      : mode === "DURATION"
        ? cellDurationSeconds(text, EXECUTION_BOUNDS.durationTarget)
        : cellIntegerValue(text, EXECUTION_BOUNDS.repetitionTarget);
  if (value === null) return current.kind === "UNSET" ? draft : setRowTarget(draft, index, unsetTarget());
  return current.kind === "NUMBER" && current.value === value ? draft : setRowTarget(draft, index, numberTarget(value));
}

/** D-434 (QD-434-3, QD-434-4) — sortie de la cellule Pause d'une ligne : bornes existantes, vidée → 0 s. */
export function applyRowPauseEdit(draft: ExecutionSheetDraft, row: number, text: string): ExecutionSheetDraft {
  const index = draft.rowIds.indexOf(row);
  const current = draft.rows[index]?.pauseSeconds;
  const value = cellDurationSeconds(text, EXECUTION_BOUNDS.pauseSeconds) ?? 0;
  return current === undefined || current === value ? draft : setRowPause(draft, index, value);
}

/** PRE-5 story 2.8 : phase d'identité `phase`, ou `undefined` si elle n'existe plus. */
const phaseOf = (draft: ExecutionSheetDraft, phase: number) => draft.workPhases.find((current) => current.id === phase);

/** PRE-5 story 2.8 (FR-6) : texte d'édition du libellé d'une phase (vide si elle n'existe plus). */
export function phaseLabelEditText(draft: ExecutionSheetDraft, phase: number): string {
  return phaseOf(draft, phase)?.label ?? "";
}

/**
 * PRE-5 story 2.8 (FR-6) : sortie du libellé d'une phase par `setWorkPhaseLabel` (refus
 * au-delà de 20 points de code dans la transition) ; inchangé ou phase disparue : Brouillon
 * rendu tel quel.
 */
export function applyPhaseLabelEdit(draft: ExecutionSheetDraft, phase: number, text: string): ExecutionSheetDraft {
  const current = phaseOf(draft, phase);
  return current === undefined || current.label === text ? draft : setWorkPhaseLabel(draft, phase, text);
}

/** PRE-5 story 2.8 (D-434) : texte d'édition « MMSS » de la durée d'une phase ; vide si à renseigner ou disparue. */
export function phaseDurationEditText(draft: ExecutionSheetDraft, phase: number): string {
  const duration = phaseOf(draft, phase)?.durationSeconds;
  return duration === undefined || duration === null ? "" : mmssDigitsOf(duration);
}

/**
 * PRE-5 story 2.8 (D-434, QD-434-3, QD-434-4) : sortie de la durée d'une phase — mêmes règles
 * que la cellule Cible du tableau des séries (bornes `EXECUTION_BOUNDS.durationTarget`,
 * secondes > 59 reportées, hors bornes ramenée à la borne, vidée → à renseigner `null`), puis
 * `setWorkPhaseDuration` (D redérivée). Valeur inchangée : Brouillon rendu tel quel.
 */
export function applyPhaseDurationEdit(draft: ExecutionSheetDraft, phase: number, text: string): ExecutionSheetDraft {
  const current = phaseOf(draft, phase);
  if (current === undefined) return draft;
  // PRE-7 (D-448, point 6) : 0 s saisi reste 0 s (cellule rouge, ✓ refusé) ; vidée → `null`.
  const value = cellPhaseDurationSeconds(text, WORK_PATTERN_DURATION_BOUNDS);
  return current.durationSeconds === value ? draft : setWorkPhaseDuration(draft, phase, value);
}

type Edit = { readonly field: KeyboardFieldId; text: string; initial: string };
type Registered = { readonly input: TextInput; readonly rowHeight: number };

const fieldKey = (field: KeyboardFieldId) =>
  field.kind === "scalar"
    ? `scalar:${field.field}`
    : isPhaseKeyboardField(field)
      ? `${field.kind === "phaseLabel" ? "phase" : "phaseDuration"}:${field.phase}`
      : `${field.kind}:${field.row}`;

/**
 * Décision de Hermann du 06/11/2026 (constat c) — valeurs HORS tableau saisies au clavier, fournies
 * par la Feuille, qui seule connaît leurs bornes et leurs transitions :
 * - `editText` : texte d'édition au focus (« MMSS » d'une durée, chiffres d'un entier) ;
 * - `apply` : sortie du champ appliquée au Brouillon (fonction pure ; Brouillon rendu tel quel si la
 *   valeur ne change pas ou n'est pas dans le Brouillon) ;
 * - `external` : sortie d'un champ dont la valeur n'est pas une simple transition du Brouillon
 *   (Récupération, état de la Feuille ; Durée de l'exercice, Inversion et message d'ajustement),
 *   appelée hors de toute mise à jour fonctionnelle, à la sortie du champ ou à Précédent / Suivant.
 */
export type ScalarKeyboardFields = {
  readonly editText: (field: SheetScalarField) => string;
  readonly apply: (draft: ExecutionSheetDraft, field: SheetScalarField, text: string) => ExecutionSheetDraft;
  readonly isExternal: (field: SheetScalarField) => boolean;
  readonly external: (field: SheetScalarField, text: string) => void;
  /**
   * D-607 (D-572 point 6, Hermann, 25/11/2026) : EMOM — intervalle d'une ligne du tableau (`rowInterval`), valeur hors Brouillon
   * (réglage de Format de la feuille) : texte d'édition et application à la sortie du champ, comme les valeurs externes.
   */
  readonly rowInterval?: { readonly editText: (row: number) => string; readonly apply: (row: number, text: string) => void };
};

const NO_SCALARS: ScalarKeyboardFields = {
  editText: () => "",
  apply: (draft) => draft,
  isExternal: () => false,
  external: () => undefined,
};

/** Application d'une édition prise (fonction pure du Brouillon). */
function applyEdit(
  draft: ExecutionSheetDraft,
  edit: Pick<Edit, "field" | "text" | "initial">,
  scalars: ScalarKeyboardFields = NO_SCALARS,
): ExecutionSheetDraft {
  // Réponse 2 de Hermann : une unité choisie au clavier s'applique au nombre en cours, même inchangé.
  const pendingUnit = draft.pendingDistanceUnit !== undefined && (edit.field.kind === "rowTarget" || (edit.field.kind === "scalar" && edit.field.field === "uniformTarget"));
  if (edit.text === edit.initial && !pendingUnit) return draft;
  switch (edit.field.kind) {
    case "scalar":
      return scalars.apply(draft, edit.field.field, edit.text);
    case "load":
      return applyLoadEdit(draft, edit.field.row, edit.text);
    case "rowTarget":
      return applyRowTargetEdit(draft, edit.field.row, edit.text);
    case "rowPause":
      return applyRowPauseEdit(draft, edit.field.row, edit.text);
    case "rowInterval":
      // D-607 : hors Brouillon (`takeExternal`).
      return draft;
    case "phaseLabel":
      return applyPhaseLabelEdit(draft, edit.field.phase, edit.text);
    case "phaseDuration":
      return applyPhaseDurationEdit(draft, edit.field.phase, edit.text);
  }
}

export type SheetKeyboard = {
  /** Champ clavier ouvert (surface `keyboard`), ou `null`. */
  readonly activeField: KeyboardFieldId | null;
  /** Clavier affiché (cadre suivi par les événements `Keyboard`), ou `null`. */
  readonly keyboardFrame: KeyboardFrame | null;
  /**
   * Recette du 27/11/2026 (matin) : cadre du clavier gardé jusqu'à sa disparition complète (`keyboardDidHide`) — marge de défilement
   * du corps retirée seulement une fois le défilement de fermeture terminé, sans saut.
   */
  readonly insetFrame: KeyboardFrame | null;
  /** RC-1 : barre Précédent / Suivant / « Fermer » à rendre (clavier affiché pour un champ numérique, iOS). */
  readonly accessoryVisible: boolean;
  /** D-434 : « À l'échec » rendu dans la barre (cellule Cible d'une ligne). */
  readonly failureAvailable: boolean;
  /** D-434 : la cellule Cible active est à l'échec, sans frappe depuis (état annoncé de « À l'échec »). */
  readonly failureSelected: boolean;
  /** D-434 : bascule cible numérique ↔ À l'échec de la cellule Cible active. */
  toggleFailure: () => void;
  /**
   * Recette du 08/12/2026 (système d'unités de la distance) : applique la saisie en cours, transforme le Brouillon et reprend le texte
   * d'édition du champ actif (`textOf`), sans sortie du champ.
   */
  replaceActiveValue: (update: (applied: ExecutionSheetDraft) => ExecutionSheetDraft, textOf: (next: ExecutionSheetDraft) => string) => void;
  /**
   * D-434 : génération de la saisie en cours ; change quand la valeur du champ actif est
   * remplacée sans sortie du champ (« À l'échec ») : le champ reprend alors son texte
   * d'édition et la frappe suivante remplace de nouveau.
   */
  readonly entryGeneration: number;
  /** RC-1 : hauteur mesurée de la barre rendue par la Feuille. */
  setAccessoryHeight: (height: number) => void;
  readonly canPrevious: boolean;
  readonly canNext: boolean;
  /** Référence de l'entrée d'un champ ; `rowHeight` : hauteur de sa ligne (36 en tableau, 44 sinon). */
  register: (field: KeyboardFieldId, rowHeight: number) => (input: TextInput | null) => void;
  /** Texte d'édition d'un champ au moment du focus. */
  editText: (field: KeyboardFieldId) => string;
  onFocus: (field: KeyboardFieldId) => void;
  onBlur: (field: KeyboardFieldId) => void;
  onChangeText: (field: KeyboardFieldId, text: string) => void;
  /** Applique la saisie en cours à `draft` (synchrone) ; le `onBlur` qui suit n'applique plus rien. */
  flush: (draft: ExecutionSheetDraft) => ExecutionSheetDraft;
  previous: () => void;
  next: () => void;
  /** « Fermer » : applique et ferme le clavier. */
  close: () => void;
  /**
   * Recette du 20/10 (RC-14) : donne le focus natif au champ `field` après le rendu en cours
   * (le champ de la charge commune n'existe qu'une fois Avec appliqué au Brouillon).
   */
  focusField: (field: KeyboardFieldId) => void;
  /**
   * Recette iPhone du 27/11/2026 (matin, DEATHBY3, Hermann : « Il ne faut que l'écran reste tel quel pendant le message (le clavier ne
   * disparaît pas). ») — à appeler juste avant une alerte native (`Alert.alert`) ouverte pendant une saisie qui continue (Suivant /
   * Précédent) : l'alerte de React Native prend la fenêtre clé (`RCTAlertController`, nouvelle `UIWindow` `makeKeyAndVisible`), ce qui
   * retire le clavier ; pendant l'alerte, cette disparition n'est pas répercutée (cadre gardé, champ non fermé). La fonction rendue,
   * appelée au choix de l'utilisateur, rend le focus au champ voulu ; le cadre suit de nouveau le clavier à son retour (ou est retiré
   * si le clavier ne revient pas). `onEnd` : fin de la retenue. `null` : aucune saisie qui continue (rien n'est retenu).
   */
  holdForAlert: (onEnd: () => void) => (() => void) | null;
  /** Défilement du corps (offset courant, pour la révélation). */
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

export function useSheetKeyboard({
  draft,
  surface,
  dispatchSurface,
  commit,
  order,
  scrollRef,
  reduceMotion,
  scalars = NO_SCALARS,
  glide,
}: {
  draft: ExecutionSheetDraft;
  surface: SheetSurfaceState;
  dispatchSurface: Dispatch<SheetSurfaceEvent>;
  commit: KeyboardCommit;
  /** Champs clavier navigables par Précédent / Suivant, dans l'ordre des lignes. */
  order: readonly KeyboardFieldId[];
  scrollRef: RefObject<ScrollView | null>;
  reduceMotion: boolean;
  /** Décision du 06/11/2026 : valeurs hors tableau saisies au clavier (fournies par la Feuille). */
  scalars?: ScalarKeyboardFields;
  /** Recette du 27/11/2026 (matin) : défilement du corps synchronisé sur le clavier (iOS), fourni par la Feuille. */
  glide?: SheetKeyboardGlide;
}): SheetKeyboard {
  /**
   * Décision du 06/11/2026 : sortie d'une valeur hors Brouillon (`external`) — appelée une fois, hors
   * des mises à jour fonctionnelles, seulement si la saisie a changé.
   */
  const takeExternal = (edit: Pick<Edit, "field" | "text" | "initial"> | null) => {
    if (edit === null || edit.text === edit.initial) return;
    if (edit.field.kind === "rowInterval") {
      scalars.rowInterval?.apply(edit.field.row, edit.text);
      return;
    }
    if (edit.field.kind !== "scalar" || !scalars.isExternal(edit.field.field)) return;
    scalars.external(edit.field.field, edit.text);
  };
  const inputsRef = useRef(new Map<string, Registered>());
  // Champ qui a le focus natif (événements `focus` / `blur`).
  const focusedRef = useRef<KeyboardFieldId | null>(null);
  // Champ voulu : le focalisé, ou le voisin choisi par Précédent / Suivant ; `null` à la fermeture.
  const wantedRef = useRef<KeyboardFieldId | null>(null);
  const editRef = useRef<Edit | null>(null);
  const keyboardTopRef = useRef<number | null>(null);
  const accessoryHeightRef = useRef(KEYBOARD_ACCESSORY_NOMINAL_HEIGHT);
  // RC-1 : cadre du clavier (position de la barre) et genre du dernier champ focalisé. Le
  // genre n'est pas effacé à la sortie : un passage direct d'un champ de charge à l'autre
  // (sortie puis prise de focus) ne fait ni disparaître ni réapparaître la barre.
  const [keyboardFrame, setKeyboardFrame] = useState<KeyboardFrame | null>(null);
  const [insetFrame, setInsetFrame] = useState<KeyboardFrame | null>(null);
  // Recette du 27/11/2026 (matin) : clavier affiché ou en cours d'apparition (entre `keyboardWillShow` et `keyboardWillHide`).
  const shownRef = useRef(false);
  const glideRef = useRef(glide);
  useEffect(() => {
    glideRef.current = glide;
  });
  const [focusedKind, setFocusedKind] = useState<KeyboardFieldId["kind"] | null>(null);
  // D-434 : frappe reçue depuis la prise du champ (état de « À l'échec ») ; génération de la saisie.
  const [typed, setTyped] = useState(false);
  const [entryGeneration, setEntryGeneration] = useState(0);
  // RC-14 : focus demandé (`focusField`), donné après le rendu qui monte le champ.
  const pendingFocusRef = useRef<KeyboardFieldId | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const offsetRef = useRef(0);
  // Recette du 27/11/2026 (matin, DEATHBY3) : retenue du clavier pendant une alerte native (`holdForAlert`).
  const alertHoldRef = useRef<AlertHold | null>(null);
  /** Recette du 27/11/2026 (matin, DEATHBY3) : fin de la retenue ; clavier non revenu → sa disparition est appliquée. */
  const endAlertHold = () => {
    const hold = alertHoldRef.current;
    if (hold === null) return;
    alertHoldRef.current = null;
    if (hold.timer !== null) clearTimeout(hold.timer);
    if (hold.hidden) {
      keyboardTopRef.current = null;
      setKeyboardFrame(null);
      // Intégration DEATHBY3 × CLAVIER2 : la marge (`insetFrame`) n'est retirée qu'à la fermeture complète, retenue pendant l'alerte.
      setInsetFrame(null);
      shownRef.current = false;
    }
    hold.onEnd();
  };
  const reduceMotionRef = useRef(reduceMotion);
  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  });

  const activeField = surface.open.kind === "keyboard" ? surface.open.field : null;
  const activeIndex = activeField === null ? -1 : order.findIndex((field) => sameKeyboardField(field, activeField));
  const canPrevious = activeIndex > 0;
  const canNext = activeIndex >= 0 && activeIndex < order.length - 1;

  /** Révélation (FR-24, AC4) : ligne du champ voulu entièrement au-dessus du clavier et de sa barre (RC-1). */
  function reveal() {
    const wanted = wantedRef.current;
    const shownTop = keyboardTopRef.current;
    // Recette du 26/11/2026 (soir) : la barre est rattachée au clavier natif (`InputAccessoryView`) — le haut du cadre du clavier
    // (événements `Keyboard`) est déjà celui de la barre. [Hauteur mesurée de la barre JS retirée du haut du clavier (RC-1) — remplacée.]
    const keyboardTop = shownTop === null || wanted === null ? null : shownTop;
    const scroll = scrollRef.current;
    const entry = wanted === null ? undefined : inputsRef.current.get(fieldKey(wanted));
    if (entry === undefined || keyboardTop === null || scroll === null) return;
    const body = typeof scroll.getNativeScrollRef === "function" ? scroll.getNativeScrollRef() : null;
    if (body === null || typeof entry.input.measureInWindow !== "function") return;
    entry.input.measureInWindow((_x, y, _width, height) => {
      const center = y + height / 2;
      const rowTop = center - entry.rowHeight / 2;
      const rowBottom = center + entry.rowHeight / 2;
      body.measureInWindow((_bx, bodyTop) => {
        const localKeyboardTop = glideRef.current?.keyboardTopIn?.(keyboardTop, bodyTop) ?? keyboardTop;
        const delta = revealDelta(rowTop, rowBottom, bodyTop, localKeyboardTop);
        if (delta === 0) return;
        scroll.scrollTo({ y: Math.max(0, offsetRef.current + delta), animated: !reduceMotionRef.current });
      });
    });
  }

  /**
   * Recette du 27/11/2026 (matin) : à l'apparition du clavier, la ligne du champ voulu est ramenée au-dessus du clavier PENDANT son
   * animation, du même mouvement que la remontée de la modale (`glide.start`), et non plus après (`keyboardDidShow`, second mouvement).
   * Les deux mesures sont demandées ensemble : leur différence (ligne dans le corps) ne dépend pas de la translation en cours.
   */
  function planGlide(keyboardTop: number, keyboardHeight: number) {
    const current = glideRef.current;
    const wanted = wantedRef.current;
    const scroll = scrollRef.current;
    const entry = wanted === null ? undefined : inputsRef.current.get(fieldKey(wanted));
    if (current === undefined || entry === undefined || scroll === null) return;
    const body = typeof scroll.getNativeScrollRef === "function" ? scroll.getNativeScrollRef() : null;
    if (body == null || typeof body.measureInWindow !== "function" || typeof entry.input.measureInWindow !== "function") return;
    let row: { readonly top: number; readonly bottom: number } | null = null;
    let bodyTop: number | null = null;
    const plan = () => {
      if (row === null || bodyTop === null) return;
      const top = current.bodyTopAt(keyboardTop, bodyTop);
      const localKeyboardTop = current.keyboardTopIn?.(keyboardTop, bodyTop) ?? keyboardTop;
      const delta = revealDelta(row.top - bodyTop, row.bottom - bodyTop, 0, localKeyboardTop - top);
      if (delta <= 0) return;
      const from = offsetRef.current;
      current.start(from, from + delta, keyboardHeight);
    };
    entry.input.measureInWindow((_x, y, _width, height) => {
      const center = y + height / 2;
      row = { top: center - entry.rowHeight / 2, bottom: center + entry.rowHeight / 2 };
      plan();
    });
    body.measureInWindow((_bx, measuredTop) => {
      bodyTop = measuredTop;
      plan();
    });
  }

  useEffect(() => {
    // RC-1 : cadre du clavier pour la barre — `Will` sur iOS (la barre monte avec le
    // clavier), `Did` ailleurs (Android n'émet pas les `Will`).
    const ios = Platform.OS === "ios";
    // Recette du 27/11/2026 (matin, DEATHBY3) : pendant une alerte native (`holdForAlert`), la disparition du clavier et ses
    // changements de cadre ne sont pas répercutés ; après le choix, son retour l'est.
    const held = () => alertHoldRef.current !== null && !alertHoldRef.current.releasing;
    const follow = (event: KeyboardEvent) => {
      if (held()) return;
      const frame = { screenY: event.endCoordinates.screenY, duration: event.duration ?? 0 };
      setKeyboardFrame(frame);
      // Recette du 27/11/2026 (matin) : un cadre de fermeture (`keyboardWillChangeFrame`, clavier sous l'écran) ne retire pas la marge.
      if (event.endCoordinates.screenY < Dimensions.get("screen").height - 1) setInsetFrame(frame);
    };
    const subscriptions = [
      Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", follow),
      ...(ios
        ? [
            Keyboard.addListener("keyboardWillChangeFrame", follow),
            // Recette du 27/11/2026 (matin) : défilement synchronisé à l'apparition (clavier fermé avant) et à la fermeture.
            Keyboard.addListener("keyboardWillShow", (event) => {
              if (held() || shownRef.current) return;
              shownRef.current = true;
              planGlide(event.endCoordinates.screenY, event.endCoordinates.height);
            }),
            Keyboard.addListener("keyboardWillHide", () => {
              // Intégration DEATHBY3 × CLAVIER2 : pendant une alerte, la modale garde sa place (aucune redescente).
              if (alertHoldRef.current !== null) return;
              shownRef.current = false;
              const current = glideRef.current;
              if (current === undefined) return;
              const from = offsetRef.current;
              const to = current.restingOffset(from);
              if (to < from) current.start(from, to, 0);
            }),
          ]
        : []),
      Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => {
        if (alertHoldRef.current !== null) {
          alertHoldRef.current.hidden = true;
          return;
        }
        setKeyboardFrame(null);
      }),
      // Révélation : après l'animation du clavier (course de défilement déjà ajustée). Recette du 27/11/2026 (matin) : filet de
      // sécurité — la ligne a déjà été ramenée pendant l'animation (`planGlide`) ; rien ne bouge si elle est visible.
      Keyboard.addListener("keyboardDidShow", (event) => {
        if (held()) return;
        glideRef.current?.stop();
        keyboardTopRef.current = event.endCoordinates.screenY;
        if (alertHoldRef.current !== null) {
          alertHoldRef.current.hidden = false;
          endAlertHold();
        }
        reveal();
      }),
      Keyboard.addListener("keyboardDidHide", () => {
        if (alertHoldRef.current !== null) return;
        glideRef.current?.stop();
        keyboardTopRef.current = null;
        setInsetFrame(null);
      }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
    // `reveal` ne lit que des références.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function editTextOf(field: KeyboardFieldId): string {
    switch (field.kind) {
      case "load":
        return loadEditText(loadOfField(draft, field.row));
      case "rowTarget":
        return rowTargetEditText(draft, field.row);
      case "rowPause":
        return rowPauseEditText(draft, field.row);
      case "rowInterval":
        return scalars.rowInterval?.editText(field.row) ?? "";
      case "phaseLabel":
        return phaseLabelEditText(draft, field.phase);
      case "phaseDuration":
        return phaseDurationEditText(draft, field.phase);
      case "scalar":
        return scalars.editText(field.field);
    }
  }

  function onFocus(field: KeyboardFieldId) {
    // Décision du 06/11/2026 (constat c) : focus d'un autre champ arrivé avant la perte de focus du
    // précédent — la saisie en cours du précédent est appliquée d'abord, jamais perdue.
    const previous = editRef.current;
    if (previous !== null && !sameKeyboardField(previous.field, field)) {
      editRef.current = null;
      const taken = { field: previous.field, text: previous.text, initial: previous.initial };
      commit((current) => applyEdit(current, taken, scalars));
      takeExternal(taken);
    }
    focusedRef.current = field;
    wantedRef.current = field;
    setFocusedKind(field.kind);
    setTyped(false);
    const text = editTextOf(field);
    editRef.current = { field, text, initial: text };
    dispatchSurface({ type: "touch", surface: { kind: "keyboard", field } });
    // Toucher direct d'un autre champ, clavier déjà affiché : aucun nouveau `keyboardDidShow`.
    if (keyboardTopRef.current !== null) reveal();
  }

  function onBlur(field: KeyboardFieldId) {
    if (focusedRef.current !== null && sameKeyboardField(focusedRef.current, field)) focusedRef.current = null;
    const edit = editRef.current !== null && sameKeyboardField(editRef.current.field, field) ? editRef.current : null;
    if (edit !== null) editRef.current = null;
    // Aucun passage à un autre champ (Précédent / Suivant) : c'est une fermeture. Recette du 27/11/2026 (matin, DEATHBY3) : sauf
    // perte du focus causée par une alerte native (`holdForAlert`) — le champ reste voulu, son focus lui est rendu après le choix.
    const closing = wantedRef.current !== null && sameKeyboardField(wantedRef.current, field) && alertHoldRef.current === null;
    if (closing) wantedRef.current = null;
    if (edit !== null || closing) {
      const taken = edit === null ? null : { field: edit.field, text: edit.text, initial: edit.initial };
      commit((current) => {
        const applied = taken === null ? current : applyEdit(current, taken, scalars);
        return closing && field.kind === "load" ? normalizeDraftLoad(applied) : applied;
      });
      takeExternal(taken);
    }
    if (closing) dispatchSurface({ type: "blur", field });
  }

  function onChangeText(field: KeyboardFieldId, text: string) {
    const edit = editRef.current;
    if (edit !== null && sameKeyboardField(edit.field, field)) {
      edit.text = text;
      // Revue D-434 : saisie revenue à sa valeur de départ (frappe puis Retour arrière) = sans frappe.
      setTyped(text !== edit.initial);
    }
  }

  /**
   * D-434 : « À l'échec » de la barre, cellule Cible active. La frappe en cours est d'abord
   * appliquée (la cellule affichait une valeur numérique), puis la Cible de la ligne bascule
   * (`toggleRowFailure`). Le champ garde le focus ; sa saisie repart du nouveau texte
   * d'édition (« 00:00 » à l'échec), la frappe suivante remplace.
   */
  function toggleFailure() {
    const field = wantedRef.current;
    if (field === null || field.kind !== "rowTarget") return;
    const edit = editRef.current !== null && sameKeyboardField(editRef.current.field, field) ? editRef.current : null;
    const taken = edit === null ? null : { field: edit.field, text: edit.text, initial: edit.initial };
    const apply = (base: ExecutionSheetDraft) => {
      const applied = taken === null ? base : applyEdit(base, taken, scalars);
      return toggleRowFailure(applied, applied.rowIds.indexOf(field.row));
    };
    const text = rowTargetEditText(apply(draft), field.row);
    if (edit !== null) {
      edit.text = text;
      edit.initial = text;
    }
    commit(apply);
    setTyped(false);
    setEntryGeneration((generation) => generation + 1);
  }

  function replaceActiveValue(update: (applied: ExecutionSheetDraft) => ExecutionSheetDraft, textOf: (next: ExecutionSheetDraft) => string) {
    const field = wantedRef.current;
    if (field === null) return;
    const edit = editRef.current !== null && sameKeyboardField(editRef.current.field, field) ? editRef.current : null;
    const taken = edit === null ? null : { field: edit.field, text: edit.text, initial: edit.initial };
    const apply = (base: ExecutionSheetDraft) => update(taken === null ? base : applyEdit(base, taken, scalars));
    const text = textOf(apply(draft));
    if (edit !== null) {
      edit.text = text;
      edit.initial = text;
    }
    commit(apply);
    setTyped(false);
    setEntryGeneration((generation) => generation + 1);
  }

  function flush(base: ExecutionSheetDraft): ExecutionSheetDraft {
    const edit = editRef.current;
    if (edit === null) return base;
    // Décision du 06/11/2026 : une valeur hors Brouillon (Récupération, Durée de l'exercice) n'est pas
    // prise ici ; elle l'est à la sortie du champ, qui suit (focus retiré par la surface).
    if ((edit.field.kind === "scalar" && scalars.isExternal(edit.field.field)) || edit.field.kind === "rowInterval") return base;
    const next = applyEdit(base, edit, scalars);
    edit.initial = edit.text;
    return next;
  }

  // Toute autre surface que le clavier du champ voulu (✓ / ✕ absorbés, autre surface,
  // appui extérieur, `closeAll`, ligne disparue) retire le focus natif du champ.
  useEffect(() => {
    const focused = focusedRef.current;
    if (focused === null) return;
    const wanted = wantedRef.current;
    const open = surface.open;
    if (open.kind === "keyboard" && wanted !== null && sameKeyboardField(open.field, wanted)) return;
    const entry = inputsRef.current.get(fieldKey(focused));
    if (entry !== undefined) entry.input.blur();
    // Champ démonté (ligne disparue, tableau replié) : aucune perte de focus ne viendra.
    else onBlur(focused);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface.open]);

  // RC-14 : après l'effet précédent (même rendu), qui a pu retirer le focus d'un autre champ.
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (pending === null) return;
    pendingFocusRef.current = null;
    inputsRef.current.get(fieldKey(pending))?.input.focus();
  }, [focusRequest]);

  function step(delta: -1 | 1) {
    const current = wantedRef.current;
    if (current === null) return;
    const index = order.findIndex((field) => sameKeyboardField(field, current));
    const neighbour = index < 0 ? undefined : order[index + delta];
    if (neighbour === undefined) return;
    // Saisie appliquée sans règles du zéro (jamais pendant Précédent / Suivant).
    const edit = editRef.current;
    if (edit !== null) {
      const taken = { field: edit.field, text: edit.text, initial: edit.initial };
      edit.initial = edit.text;
      commit((base) => applyEdit(base, taken, scalars));
      takeExternal(taken);
    }
    wantedRef.current = neighbour;
    setTyped(false);
    dispatchSurface({ type: "touch", surface: { kind: "keyboard", field: neighbour } });
    inputsRef.current.get(fieldKey(neighbour))?.input.focus();
    reveal();
  }

  function close() {
    const focused = focusedRef.current;
    if (focused === null) return;
    inputsRef.current.get(fieldKey(focused))?.input.blur();
  }

  function holdForAlert(onEnd: () => void): (() => void) | null {
    // Aucune saisie qui continue (clavier fermé, « Fermer », appui extérieur) : la fermeture voulue suit son cours.
    if (wantedRef.current === null || alertHoldRef.current !== null) return null;
    const hold: AlertHold = { hidden: false, releasing: false, timer: null, onEnd };
    alertHoldRef.current = hold;
    return () => {
      if (alertHoldRef.current !== hold || hold.releasing) return;
      hold.releasing = true;
      const wanted = wantedRef.current;
      if (!hold.hidden || wanted === null) {
        endAlertHold();
        return;
      }
      // Focus rendu au champ voulu (le voisin choisi par Suivant / Précédent) : sans effet s'il l'a gardé (iOS le remontre alors
      // avec la fenêtre de l'application redevenue clé).
      inputsRef.current.get(fieldKey(wanted))?.input.focus();
      hold.timer = setTimeout(endAlertHold, KEYBOARD_ALERT_RETURN_MS);
    };
  }

  function register(field: KeyboardFieldId, rowHeight: number) {
    const key = fieldKey(field);
    return (input: TextInput | null) => {
      if (input === null) {
        if (inputsRef.current.get(key)?.input !== undefined) inputsRef.current.delete(key);
        return;
      }
      inputsRef.current.set(key, { input, rowHeight });
    };
  }

  const activeTarget =
    activeField !== null && activeField.kind === "rowTarget" ? draft.rows[draft.rowIds.indexOf(activeField.row)]?.target : undefined;

  return {
    activeField,
    keyboardFrame,
    insetFrame,
    accessoryVisible: SHEET_KEYBOARD_BAR_ENABLED && keyboardFrame !== null && focusedKind !== null && focusedKind !== "phaseLabel",
    failureAvailable: activeTarget !== undefined,
    failureSelected: activeTarget?.kind === "FAILURE" && !typed,
    toggleFailure,
    replaceActiveValue,
    entryGeneration,
    setAccessoryHeight: (height) => {
      if (height <= 0 || height === accessoryHeightRef.current) return;
      accessoryHeightRef.current = height;
      // Barre agrandie (texte agrandi), clavier affiché : la ligne active reste au-dessus.
      if (keyboardTopRef.current !== null) reveal();
    },
    canPrevious,
    canNext,
    register,
    editText: editTextOf,
    onFocus,
    onBlur,
    onChangeText,
    flush,
    previous: () => step(-1),
    next: () => step(1),
    close,
    focusField: (field) => {
      pendingFocusRef.current = field;
      setFocusRequest((request) => request + 1);
    },
    holdForAlert,
    onScroll: (event) => {
      offsetRef.current = event.nativeEvent.contentOffset.y;
    },
  };
}
