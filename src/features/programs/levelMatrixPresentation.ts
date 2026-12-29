import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import { formatDistance, MICROMETRES_PER_UNIT, isDistanceUnit } from "@/domain/activities/distance";
import { formatLoadKg } from "@/domain/activities/exerciseLoad";
import type { EligibleParameter } from "@/domain/planning/levelApplication";
import type { LevelNature, RoutineLevel } from "@/domain/planning/routineLevels";
import { mmssDigitsOf } from "@/features/activities/cellEntry";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { formatDecimal } from "@/shared/i18n/format";

/**
 * Matrice des paliers — présentation (lot 5, étape 5C ; CE-PROG-04 ; Figma PROG 14 `13973:25338` ; plan détaillé § 4). Fonctions
 * pures : libellés, valeurs, tendance ▲ ▼ par rapport à la colonne précédente, roues de saisie.
 */
const t = strings.programs.levels;

type Parameter = Pick<EligibleParameter, "parameterKey" | "mode" | "distanceUnit" | "movementLevels" | "formatKey" | "circuitRepeatCount" | "emomIntervalSeconds">;

/**
 * Hermann, 29/12/2026 : « EMOM : oui, même libellé et même unité partout. La matrice affiche une durée (« 12 min »), calculée comme
 * nombre de tours × intervalle ; la valeur enregistrée reste le nombre de tours. Saisie en minutes, par pas d'un intervalle (1 min pour
 * un EMOM d'une minute, 2 min pour un EMOM de 2 minutes). Ne jamais afficher « Tours » pour un EMOM, ni dans « Choisir les
 * paramètres » ni dans la matrice. » Intervalle : celui du circuit (`windowSeconds`) ; absent, 1 min (valeur initiale du format).
 * [Choix technique : intervalle qui n'est pas un nombre entier de minutes — durée « M′SS″ » (`formatPrimeDuration`), saisie en
 * minutes et secondes, arrondie au multiple de l'intervalle le plus proche.]
 */
const EMOM_DEFAULT_INTERVAL_SECONDS = 60;

/** Intervalle (secondes) des tours d'un circuit EMOM, `null` pour tout autre paramètre. */
export function emomRoundsInterval(parameter: Parameter): number | null {
  if (parameter.parameterKey !== "ROUNDS" || parameter.formatKey !== "EMOM") return null;
  const interval = parameter.emomIntervalSeconds;
  return isNumber(interval) && interval > 0 ? interval : EMOM_DEFAULT_INTERVAL_SECONDS;
}

/** EMOM : saisie en minutes entières quand l'intervalle est un nombre entier de minutes. */
const emomInMinutes = (interval: number) => interval % 60 === 0;

/**
 * Hermann, 29/12/2026 : « AMRAP en plusieurs blocs : […] la ligne fait évoluer la durée de chaque bloc […]. Libellé honnête dans ce
 * cas : « Durée par bloc · <circuit> » (« Durée · <circuit> » pour un AMRAP d'un seul bloc), dans « Choisir les paramètres » comme
 * dans la matrice. » Nombre de blocs : celui de la séance de référence (`circuitRepeatCount`). `null` : pas un AMRAP connu.
 */
export function amrapBlockLabel(parameter: Parameter): string | null {
  if (parameter.parameterKey !== "FORMAT:blockSeconds" || parameter.formatKey !== "AMRAP") return null;
  return (parameter.circuitRepeatCount ?? 1) > 1 ? t.blockDurationEach : t.blockDurationSingle;
}

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/**
 * Paramètres modifiables dans la matrice à ce premier jet : objectif numérique (répétitions, durée, distance) ; le tableau des séries
 * variables (en bloc) et l'objectif « Échec » ou non défini ne sont pas proposés (C51). Le mouvement (autre niveau) non plus (C46).
 */
export function isMatrixParameter(parameter: EligibleParameter): boolean {
  if (parameter.parameterKey === "SERIES_TABLE") return false;
  // Niveau du mouvement : seulement dans une famille d'au moins deux niveaux (C46).
  if (parameter.parameterKey === "MOVEMENT") return (parameter.movementLevels?.length ?? 0) >= 2;
  if (parameter.parameterKey === "TARGET") return isRecord(parameter.reference) && parameter.reference.kind === "NUMBER";
  return true;
}

function targetKey(parameter: Parameter): "TARGET_REPETITIONS" | "TARGET_DURATION" | "TARGET_DISTANCE" {
  return parameter.mode === "DURATION" ? "TARGET_DURATION" : parameter.mode === "DISTANCE" ? "TARGET_DISTANCE" : "TARGET_REPETITIONS";
}

/** Libellé court d'une ligne de la matrice. */
export function parameterLabel(parameter: Parameter): string {
  const key = parameter.parameterKey;
  // Hermann, 29/12/2026 : jamais « Tours » pour un EMOM ; AMRAP « Durée par bloc » / « Durée ». [« Tours », « Durée du bloc » — remplacés.]
  if (emomRoundsInterval(parameter) !== null) return t.emomDuration;
  const block = amrapBlockLabel(parameter);
  if (block !== null) return block;
  if (key === "TARGET") return t.parameters[targetKey(parameter)];
  if (key.startsWith("FORMAT:")) {
    const setting = key.slice(7) as keyof typeof t.parameters;
    return t.parameters[setting] ?? setting;
  }
  return t.parameters[key as keyof typeof t.parameters] ?? key;
}

/** Nom long d'un réglage dans « Paramètres suivis » (PROG 14b). */
export function parameterName(parameter: Parameter): string {
  const key = parameter.parameterKey;
  if (key === "TARGET") return t.parameterNames[targetKey(parameter)];
  // Hermann, 29/12/2026 : jamais « Tours » pour un EMOM, ni « Nombre de tours » (« + Ajouter un paramètre », résumés). La durée du bloc
  // d'AMRAP garde son nom sur cette page (décision limitée à « Choisir les paramètres » et à la matrice).
  if (emomRoundsInterval(parameter) !== null) return t.emomDuration;
  if (key === "FORMAT:blockSeconds") return t.parameters.blockSeconds;
  if (key in t.parameterNames) return t.parameterNames[key as keyof typeof t.parameterNames];
  return parameterLabel(parameter);
}

const SECONDS_SETTINGS = new Set(["durationSeconds", "blockSeconds", "timeCapSeconds", "intervalSeconds", "windowSeconds"]);

/** Rang du niveau choisi dans la famille du mouvement (1 = le plus facile), `null` s'il n'en fait plus partie. */
export function movementRank(parameter: Parameter, value: unknown): number | null {
  return typeof value === "string" ? (parameter.movementLevels?.find((level) => level.id === value)?.rank ?? null) : null;
}

/** Valeur numérique comparable d'un paramètre (objectif : sa valeur ; niveau : son rang), `null` si elle n'en a pas. */
export function numericValue(parameter: Parameter, value: unknown): number | null {
  if (parameter.parameterKey === "MOVEMENT") return movementRank(parameter, value);
  if (parameter.parameterKey === "TARGET") return isRecord(value) && value.kind === "NUMBER" && isNumber(value.value) ? value.value : null;
  return isNumber(value) ? value : null;
}

/*
 * Recette du 16/12/2026 (Hermann : « la durée en format sexagésimal » non respectée) : durées au format standard de KODJO, M′SS″
 * (`formatPrimeDuration`, comme la modale « Paramètres d'exécution »). Le constat j du 15/12 (« le format est 00:00 et pas 00'00'' »)
 * décrivait ce défaut ; il avait été lu à tort comme une demande. [« 01:30 » (`formatClock`, 15/12/2026) — retiré.]
 */

/** Valeur affichée ; « — » : aucune valeur (§ 2.6). */
export function formatLevelValue(parameter: Parameter, value: unknown): string {
  if (value === undefined || value === null) return t.none_value;
  const key = parameter.parameterKey;
  if (key === "MOVEMENT") {
    const rank = movementRank(parameter, value);
    return rank === null ? t.none_value : fillTemplate(t.movementLevel, { rank: String(rank) });
  }
  if (key === "TARGET") {
    if (isRecord(value) && value.kind === "FAILURE") return t.failure;
    const number = numericValue(parameter, value);
    if (number === null) return t.none_value;
    if (parameter.mode === "DURATION") return formatPrimeDuration(number);
    if (parameter.mode === "DISTANCE" && isDistanceUnit(parameter.distanceUnit)) return formatDistance(number, parameter.distanceUnit);
    return String(number);
  }
  if (key === "SERIES_TABLE") return Array.isArray(value) ? fillTemplate(t.seriesCount, { count: String(value.length) }) : t.none_value;
  if (!isNumber(value)) return t.none_value;
  const interval = emomRoundsInterval(parameter);
  if (interval !== null) {
    // Hermann, 29/12/2026 : EMOM affiché en durée, nombre de tours × intervalle (« 12 min »). [Nombre de tours — remplacé.]
    const seconds = value * interval;
    return emomInMinutes(interval) ? fillTemplate(t.emomMinutes, { count: String(seconds / 60) }) : formatPrimeDuration(seconds);
  }
  if (key === "LOAD") return value === 0 ? t.noLoad : formatLoadKg(value);
  if (key === "PAUSE" || (key.startsWith("FORMAT:") && SECONDS_SETTINGS.has(key.slice(7)))) return formatPrimeDuration(value);
  return String(value);
}

export type LevelTrend = "UP" | "DOWN" | "CHANGED" | null;

/** Sens de la difficulté : plus = plus difficile, sauf la pause (plus courte = plus difficile). Autres réglages : « modifié ». */
function harderWhen(parameter: Parameter): "MORE" | "LESS" | null {
  const key = parameter.parameterKey;
  if (key === "PAUSE") return "LESS";
  if (key === "SERIES_COUNT" || key === "TARGET" || key === "LOAD" || key === "ROUNDS" || key === "MOVEMENT") return "MORE";
  if (key === "FORMAT:durationSeconds" || key === "FORMAT:incrementPerRound") return "MORE";
  return null;
}

/**
 * Tendance d'une valeur par rapport à la colonne précédente (référence pour le premier palier) : ▲ plus difficile, ▼ plus facile,
 * « modifié » quand le sens n'est pas défini ; rien si la valeur est inchangée ou absente (« — »). Jamais de couleur verte ou rouge.
 */
export function levelTrend(parameter: Parameter, previous: unknown, value: unknown): LevelTrend {
  if (value === undefined || previous === undefined || JSON.stringify(previous) === JSON.stringify(value)) return null;
  const before = numericValue(parameter, previous);
  const after = numericValue(parameter, value);
  const harder = harderWhen(parameter);
  if (before === null || after === null || harder === null) return "CHANGED";
  return (after > before) === (harder === "MORE") ? "UP" : "DOWN";
}

// ——— Roues de saisie (roue native, REWORK06) ———

export type MatrixWheel =
  | { readonly kind: "NUMBER"; readonly values: readonly number[]; readonly format: (value: number) => string }
  | { readonly kind: "DURATION" };

function range(from: number, to: number, step = 1): number[] {
  const values: number[] = [];
  for (let value = from; value <= to + 1e-9; value += step) values.push(Math.round(value * 1000) / 1000);
  return values;
}

/** Roue d'un paramètre : nombre (séries, tours, répétitions, charge, distance) ou durée (minutes, secondes). */
export function parameterWheel(parameter: Parameter): MatrixWheel {
  const key = parameter.parameterKey;
  if (key === "PAUSE" || (key.startsWith("FORMAT:") && SECONDS_SETTINGS.has(key.slice(7)))) return { kind: "DURATION" };
  if (key === "TARGET" && parameter.mode === "DURATION") return { kind: "DURATION" };
  if (key === "TARGET" && parameter.mode === "DISTANCE" && isDistanceUnit(parameter.distanceUnit)) {
    const unit = parameter.distanceUnit;
    const per = MICROMETRES_PER_UNIT[unit];
    const steps = unit === "km" || unit === "mi" ? range(0.1, 50, 0.1) : range(10, 10000, 10);
    return { kind: "NUMBER", values: steps.map((step) => Math.round(step * per)), format: (value) => formatDistance(value, unit) };
  }
  if (key === "LOAD") return { kind: "NUMBER", values: range(0, 200, 0.5), format: (value) => (value === 0 ? t.noLoad : formatLoadKg(value)) };
  if (key === "TARGET") return { kind: "NUMBER", values: range(1, 200), format: String };
  if (key === "FORMAT:incrementPerRound") return { kind: "NUMBER", values: range(0, 50), format: String };
  return { kind: "NUMBER", values: range(1, 50), format: String };
}

// ——— Saisie au clavier (Hermann, 14/12/2026 : « Utiliser le clavier plutôt que les modales pour la modification des valeurs de palier ») ———

/**
 * Recette du 16/12/2026 (Hermann : « Écran Paliers, clavier : pourquoi cette régression avec un focus qui montre les barres de sélection
 * verticales alors que cela a été abandonné pour Kodjo ? Ne peux-tu pas réutiliser le complètement du clavier déjà utilisé dans la
 * solution ? ») : saisie des cellules de KODJO (`KeyboardField`, D-434) — durée « MM:SS » remplie par la droite, charge et distance au
 * clavier décimal (comme la Distance de la modale « Paramètres d'exécution »), sinon entier ; la première frappe remplace la valeur,
 * aucune sélection native. [Claviers `numbers-and-punctuation`, `decimal-pad`, `number-pad` d'un `TextInput` visible, texte
 * sélectionné au focus (constat j du 15/12/2026) — remplacés.]
 */
export type ValueEntryMode = "cellDuration" | "cellDecimal" | "cellInteger";

export function valueEntryMode(parameter: Parameter): ValueEntryMode {
  // Hermann, 29/12/2026 : EMOM saisi en minutes (entier) ; intervalle hors minute entière : minutes et secondes.
  const interval = emomRoundsInterval(parameter);
  if (interval !== null) return emomInMinutes(interval) ? "cellInteger" : "cellDuration";
  if (parameterWheel(parameter).kind === "DURATION") return "cellDuration";
  if (parameter.parameterKey === "LOAD" || (parameter.parameterKey === "TARGET" && parameter.mode === "DISTANCE")) return "cellDecimal";
  return "cellInteger";
}

/** Texte de saisie à l'ouverture du clavier (remplacé par la première frappe) ; durée : chiffres « MMSS » (90 s → « 0130 »). */
export function editText(parameter: Parameter, value: unknown): string {
  const number = numericValue(parameter, value);
  if (number === null) return "";
  const interval = emomRoundsInterval(parameter);
  if (interval !== null) return emomInMinutes(interval) ? String((number * interval) / 60) : mmssDigitsOf(number * interval);
  if (parameterWheel(parameter).kind === "DURATION") return mmssDigitsOf(number);
  if (parameter.parameterKey === "TARGET" && parameter.mode === "DISTANCE" && isDistanceUnit(parameter.distanceUnit)) {
    return formatDecimal(Math.round((number / MICROMETRES_PER_UNIT[parameter.distanceUnit]) * 1000) / 1000);
  }
  return parameter.parameterKey === "LOAD" ? formatDecimal(number) : String(number);
}

/**
 * Nombre saisi, dans l'unité stockée (secondes, micromètres, kg, entier) ; `null` : saisie vide ou invalide (valeur inchangée).
 * Durée : « m:ss », ou des chiffres seuls lus en minutes et secondes — les deux derniers sont les secondes (constat j, Hermann :
 * « entrer 130 donne 2'10, j'aimerais entrer les valeurs directement en mode minutes secondes » : 130 → 1:30 ; 45 → 0:45) ; des
 * secondes de 60 ou plus sont refusées (valeur inchangée). [Chiffres seuls lus en secondes — remplacé.] Décimales avec virgule ou
 * point ; minimum de la roue d'origine respecté.
 */
export function parseEditText(parameter: Parameter, text: string): number | null {
  const raw = text.trim().replace(",", ".");
  if (raw === "") return null;
  const interval = emomRoundsInterval(parameter);
  if (interval !== null) return parseEmomText(raw, interval);
  const spec = parameterWheel(parameter);
  if (spec.kind === "DURATION") {
    const match = /^(\d+)(?::(\d{1,2}))?$/.exec(raw);
    if (match === null) return null;
    const digits = match[1]!;
    const [minutes, seconds] = match[2] !== undefined ? [Number(digits), Number(match[2])] : [Number(digits.slice(0, -2) || "0"), Number(digits.slice(-2))];
    if (seconds >= 60) return null;
    const total = minutes * 60 + seconds;
    if (parameter.parameterKey === "TARGET" && total < 1) return null;
    return total;
  }
  if (!/^\d+(\.\d+)?$/.test(raw) && !/^\.\d+$/.test(raw)) return null;
  const number = Number(raw);
  if (!Number.isFinite(number)) return null;
  if (parameter.parameterKey === "TARGET" && parameter.mode === "DISTANCE" && isDistanceUnit(parameter.distanceUnit)) {
    const micrometres = Math.round(number * MICROMETRES_PER_UNIT[parameter.distanceUnit]);
    return micrometres > 0 ? micrometres : null;
  }
  if (parameter.parameterKey === "LOAD") return Math.round(number * 100) / 100;
  const integer = Math.round(number);
  return integer >= (spec.values[0] ?? 0) ? integer : null;
}

/**
 * EMOM (Hermann, 29/12/2026 : « Saisie en minutes, par pas d'un intervalle […] ; la valeur enregistrée reste le nombre de tours ») :
 * minutes entières (ou « m:ss » / chiffres lus en minutes et secondes si l'intervalle n'est pas une minute entière), converties en
 * nombre de tours, arrondi au multiple de l'intervalle le plus proche, au moins un tour. `null` : saisie vide, invalide ou nulle.
 */
function parseEmomText(raw: string, interval: number): number | null {
  let seconds: number;
  if (emomInMinutes(interval)) {
    if (!/^\d+$/.test(raw)) return null;
    seconds = Number(raw) * 60;
  } else {
    const match = /^(\d+)(?::(\d{1,2}))?$/.exec(raw);
    if (match === null) return null;
    const digits = match[1]!;
    const [minutes, rest] = match[2] !== undefined ? [Number(digits), Number(match[2])] : [Number(digits.slice(0, -2) || "0"), Number(digits.slice(-2))];
    if (rest >= 60) return null;
    seconds = minutes * 60 + rest;
  }
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return Math.max(1, Math.round(seconds / interval));
}

/** Valeur stockée à partir du nombre choisi (objectif : `{ kind: "NUMBER", value }`). */
export function storedValue(parameter: Parameter, number: number): unknown {
  return parameter.parameterKey === "TARGET" ? { kind: "NUMBER", value: number } : number;
}

/** Valeur la plus proche d'une roue (une valeur de référence hors pas reste sélectionnable au plus près). */
export function nearestWheelValue(values: readonly number[], value: number): number {
  return values.reduce((best, candidate) => (Math.abs(candidate - value) < Math.abs(best - value) ? candidate : best), values[0] ?? value);
}

// ——— Passage ———

/** Unité de la valeur de passage selon la nature ; `null` : aucune valeur (manuel, transition de phase). */
export function passUnitOf(nature: LevelNature, level: Pick<RoutineLevel, "passUnit">): "DAY" | "WEEK" | "SESSION" | null {
  if (nature === "SESSIONS") return "SESSION";
  if (nature === "DURATION") return level.passUnit === "DAY" ? "DAY" : "WEEK";
  return null;
}

/**
 * Intitulé de la ligne sous « Paliers déclenchés » : « Déclenchement » dans tous les modes (D-708, Hermann, 18/12/2026). [« Durée du
 * palier » en séances, durée et manuel, « Phase » en Par phase (D-705) — remplacés par D-708.] [Intitulé selon le critère et ligne
 * absente en manuel (Hermann, 14/12/2026) — remplacés par D-705.]
 */
export function passRowLabel(): string {
  return t.triggerRow;
}

/** Texte proposé au clavier pour la valeur de passage (sélectionné à l'ouverture). */
export function passEditText(level: Pick<RoutineLevel, "passValue">): string {
  return level.passValue === null ? "" : String(level.passValue);
}

/**
 * Valeur de passage saisie au clavier (Hermann, 14/12/2026 : « Tu peux passer Passage après au clavier aussi ») : un entier au moins
 * égal à `minimum` (D-708 : 0 pour P1, 1 pour les paliers suivants ; [≥ 1 pour tous — remplacé]) ; pour une durée, l'unité de la
 * colonne est gardée, ou changée par un suffixe (« 10 j », « 3 s », « 2 sem. »). `null` : saisie vide ou invalide (valeur inchangée).
 */
export function parsePassText(text: string, unit: "DAY" | "WEEK" | "SESSION", minimum = 1): { readonly value: number; readonly unit: "DAY" | "WEEK" | "SESSION" } | null {
  const match = /^(\d+)\s*([a-zA-Zàé.]*)$/.exec(text.trim());
  if (match === null) return null;
  const value = Number(match[1]);
  if (!Number.isInteger(value) || value < minimum) return null;
  const suffix = (match[2] ?? "").toLowerCase().replace(".", "");
  if (suffix === "") return { value, unit };
  if (unit === "SESSION") return null;
  if (/^(j|jours?|d|days?)$/.test(suffix)) return { value, unit: "DAY" };
  if (/^(s|sem|semaines?|w|wk|weeks?)$/.test(suffix)) return { value, unit: "WEEK" };
  return null;
}

/**
 * Par phase (D-705, point « Mode Par phase », Hermann, 17/12/2026 : « chaque palier choisit sa phase conformément à leur progression ») :
 * phase de chaque palier, position dans `routinePhaseIds` ; `null` : « Non atteint » (aucune phase, ou phase hors de la routine,
 * supprimée ensuite). [Durée du palier en phases (« Marche → Course », `levelPhaseSpans`) — remplacé.]
 */
export function levelPhasePosition(level: Pick<RoutineLevel, "startPhaseId">, routinePhaseIds: readonly string[]): number | null {
  if (level.startPhaseId == null) return null;
  const position = routinePhaseIds.indexOf(level.startPhaseId);
  return position < 0 ? null : position;
}

/**
 * Plancher de chaque palier (positions, dans l'ordre des paliers) : sa phase si elle est choisie, sinon la position qui suit le plancher
 * du palier précédent (la plus tôt possible) ; `Infinity` : palier non atteint (phase hors de la routine) et paliers suivants.
 */
function levelPhaseFloors(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], routinePhaseIds: readonly string[]): Map<string, number> {
  const floors = new Map<string, number>();
  let previous = -1;
  for (const level of [...levels].sort((x, y) => x.position - y.position)) {
    const position = level.startPhaseId == null ? previous + 1 : routinePhaseIds.indexOf(level.startPhaseId);
    previous = previous === Number.POSITIVE_INFINITY || position < 0 ? Number.POSITIVE_INFINITY : position;
    floors.set(level.id, previous);
  }
  return floors;
}

/**
 * Phases proposées à la roulette d'un palier (positions) : toutes les phases de la routine après celle du palier précédent, jusqu'à la
 * dernière (P1 : depuis la première). Hermann, 18/12/2026 : « Premier palier il peut choisir parmi toutes les phases […]. Chaque palier
 * suivant peut choisir les phases qui suivent celle qui a été choisie » ; « il faut à chaque fois filtrer les phases qui traversent la
 * routine » ; pas de limite avant la phase du palier suivant. [Bornée avant la phase du palier suivant — remplacé.]
 */
export function levelPhaseChoices(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], levelId: string, routinePhaseIds: readonly string[]): number[] {
  const ordered = [...levels].sort((x, y) => x.position - y.position);
  const at = ordered.findIndex((level) => level.id === levelId);
  const floor = at <= 0 ? -1 : (levelPhaseFloors(ordered, routinePhaseIds).get(ordered[at - 1]!.id) ?? Number.POSITIVE_INFINITY);
  const choices: number[] = [];
  for (let index = floor + 1; index < routinePhaseIds.length; index += 1) choices.push(index);
  return choices;
}

/**
 * Un palier peut-il être ajouté après `afterLevelId` (`null` : en fin) : il reste une phase après le plancher de ce palier. Le nouveau
 * palier n'a pas de phase (Hermann, 18/12/2026 : « aucune phase pré renseignée »). [Phase suivante attribuée d'office — remplacé.]
 */
export function canAddLevelAfter(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], afterLevelId: string | null, routinePhaseIds: readonly string[]): boolean {
  const ordered = [...levels].sort((x, y) => x.position - y.position);
  const previous = afterLevelId === null ? ordered[ordered.length - 1] : ordered.find((level) => level.id === afterLevelId);
  const floor = previous === undefined ? -1 : (levelPhaseFloors(ordered, routinePhaseIds).get(previous.id) ?? Number.POSITIVE_INFINITY);
  return floor + 1 < routinePhaseIds.length;
}

/** Palier non atteint (D-705) : sa phase est choisie mais n'est plus dans la routine. Un palier sans phase n'est pas « non atteint ». */
export function levelUnreached(level: Pick<RoutineLevel, "startPhaseId">, routinePhaseIds: readonly string[]): boolean {
  return level.startPhaseId != null && !routinePhaseIds.includes(level.startPhaseId);
}

/**
 * Recette du 18/12/2026, constat i (« quand des paliers n'ont plus de phase attribuable, la coche reste inactive sans explication ») :
 * palier non atteint — sa phase n'est plus dans la routine, ou il n'a pas de phase et aucune ne reste après celle du palier précédent
 * (règle et message de D-705).
 */
export function levelOutOfPhases(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], level: Pick<RoutineLevel, "id" | "startPhaseId">, routinePhaseIds: readonly string[]): boolean {
  return levelUnreached(level, routinePhaseIds) || (level.startPhaseId == null && levelPhaseChoices(levels, level.id, routinePhaseIds).length === 0);
}

/** Message sous la matrice (D-705) : « La routine se termine avant P3 : … » pour le premier palier non atteint ; `null` sinon. */
export function unreachedMessage(levels: readonly Pick<RoutineLevel, "id" | "position" | "startPhaseId">[], routinePhaseIds: readonly string[]): string | null {
  const first = [...levels].sort((x, y) => x.position - y.position).find((level) => levelOutOfPhases(levels, level, routinePhaseIds));
  return first === undefined ? null : fillTemplate(t.unreached, { rank: String(first.position) });
}

/**
 * Cellule « Déclenchement » (D-708, Hermann, 18/12/2026) : ce qui déclenche ce palier — « 8 séances », « 0 séance », « 2 sem. »,
 * « 10 j », « Manuel » en manuel ; le dernier palier aussi. Par phase, le nom de la phase est affiché par l'écran. [« Durée du palier »,
 * « Jusqu’au passage » en manuel, « Jusqu’à la fin » au dernier palier (D-705) — remplacés par D-708.] [« Passage après » : « 8 »,
 * « 10 jours », « — » au dernier palier — remplacé par D-705.]
 */
export function formatPassValue(nature: LevelNature, level: Pick<RoutineLevel, "passValue" | "passUnit">): string {
  if (nature === "MANUAL") return t.triggerManual;
  const unit = passUnitOf(nature, level);
  if (unit === null || level.passValue === null) return t.none_value;
  const count = String(level.passValue);
  if (unit === "SESSION") return level.passValue === 0 ? t.durationSessionNone : level.passValue === 1 ? t.durationSessionOne : fillTemplate(t.durationSessions, { count });
  if (unit === "DAY") return level.passValue === 0 ? t.durationDayNone : level.passValue === 1 ? t.durationDayOne : fillTemplate(t.durationDays, { count });
  return level.passValue === 0 ? t.durationWeekNone : level.passValue === 1 ? t.durationWeekOne : fillTemplate(t.durationWeeks, { count });
}

/** Natures proposées : la transition de phase seulement si le programme a des phases (A10). */
export function natureChoices(hasPhases: boolean): readonly LevelNature[] {
  return hasPhases ? ["MANUAL", "DURATION", "SESSIONS", "PHASE_TRANSITION"] : ["MANUAL", "DURATION", "SESSIONS"];
}

/**
 * Synthèse des paliers (ligne « Paliers » de la planification, carte de routine) : « Aucun », « 4 paliers définis · P2 actif », ou leur
 * nombre avant activation ; suivie du critère de déclenchement en toutes lettres, comme la pastille « Paliers déclenchés » (Hermann,
 * 17/12/2026 : « Ajoute le critère de déclenchement du palier sur ces deux écrans » ; libellé complet).
 */
export function levelsSummaryText(summary: { readonly count: number; readonly activeRank: number | null; readonly nature?: LevelNature } | null): string {
  if (summary === null || summary.count === 0) return t.rowNone;
  const count =
    summary.activeRank !== null
      ? summary.count === 1
        ? t.summaryOneActive
        : fillTemplate(t.summary, { rank: String(summary.activeRank), count: String(summary.count) })
      : summary.count === 1
        ? t.summaryOne
        : fillTemplate(t.summaryWaiting, { count: String(summary.count) });
  return summary.nature === undefined ? count : `${count} · ${t.natureChoices[summary.nature]}`;
}

/** Sous-titre : « <programme> · palier N actif depuis le <date> », ou « Aucun palier ». */
export function levelsSubtitle(input: { readonly programName: string | null; readonly activeRank: number | null; readonly activeSince: string | null }): string {
  if (input.activeRank === null || input.activeSince === null) return input.programName === null ? t.none : `${input.programName} · ${t.none}`;
  const values = { program: input.programName ?? "", rank: String(input.activeRank), date: input.activeSince };
  return fillTemplate(input.programName === null ? t.activeSinceNoProgram : t.activeSince, values);
}
