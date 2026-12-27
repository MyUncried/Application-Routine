import type { ProgramMilestone } from "@/domain/programs/programMilestones";
import {
  type CycleWindow,
  type DeloadMode,
  generatedRoutineName,
  addDays,
  daysBetween,
  endDateForCount,
  EVERY_TIME,
  forEndUnit,
  monthsCovered,
  type LocalDate,
  type LocalTime,
  type Routine,
  type RoutineDraft,
  type RoutineEntry,
  type Weekday,
} from "@/domain/planning/Routine";
import { DEFAULT_CYCLE, entriesWithGrid, gridFromEntries, normalizedGrid, type PlanningGrid, withCycle } from "@/features/planning/planningGrid";
import { strings } from "@/shared/i18n";

/**
 * Brouillon du formulaire de planification (CE-UI-12, 18/11/2026) — état local pur, jamais persisté avant Enregistrer.
 *
 * - Nom (D-522, RM-258) : tant qu'il n'a pas été saisi, il suit la sélection — une seule séance : son nom ; plusieurs :
 *   vide (obligatoire). Une planification existante garde son nom ; sans nom, elle reste vide, à compléter (RM-264).
 * - Répétition (D-520, RM-257) : « toutes les » / « tous les » / « aucune », nombre, unité (jours ou semaines), borne de
 *   fin ; jours de la semaine pour l'unité semaines seulement. Borne « jusqu'au » date ou « pendant » N semaines (D-331),
 *   rétablie par la recette du 19/11/2026 (d4 : « l'option "pendant" a disparu, il faut la réintégrer ») ; la bascule
 *   convertit l'une dans l'autre (recette du 17/11/2026, d4). Unité Jour : « jusqu'au » date ou « pendant » N jours (recette
 *   du 19/11/2026 : « avec l'option "jour", l'option "pendant" n'est pas disponible, c'est à corriger »). [« pendant »
 *   réservé à l'unité semaines (RM-257) — remplacé.]
 * - Grille (D-519) : lignes dans l'ordre des entrées.
 * - Rappel (D-524) : `null` = « Sans ».
 *
 * Valeurs initiales techniques (aucune règle ne les fixe) : heure pleine suivante si la date est aujourd'hui, sinon
 * 08:00 ; répétition « aucune » ; à l'activation : toutes les semaines, jusqu'au + 4 semaines.
 * Recette du 14/12/2026 (Hermann, constat d) : « Quand la ligne des jours apparaît, aucun jour de la semaine ne doit être
 * sélectionné par défaut (le bouton valider doit alors être grisé car au moins une journée doit être sélectionnée) » — jours vides
 * au départ et au passage aux semaines (`NO_WEEKDAY` bloque l'enregistrement). [À l'activation : le jour de « Début le » coché —
 * remplacé.]
 */
export type RepetitionUnit = "WEEK" | "DAY";

export type FormDraft = {
  /** Nom saisi ; ignoré tant que `nameEdited` est faux (nom généré, D-553). */
  readonly name: string;
  /**
   * D-553 (21/11/2026) : vrai dès que l'utilisateur modifie le champ — nom personnalisé, fixe ; faux : nom généré, qui suit la
   * composition. Enregistré tel quel (`Routine.nameGenerated` = non `nameEdited`), jamais déduit du texte.
   */
  readonly nameEdited: boolean;
  readonly entries: readonly RoutineEntry[];
  readonly grid: PlanningGrid;
  readonly startDate: LocalDate;
  readonly time: LocalTime;
  /** Faux : répétition « aucune » (créneau unique). Les autres réglages sont conservés dans le brouillon. */
  readonly repetitionOn: boolean;
  readonly unit: RepetitionUnit;
  readonly every: number;
  readonly weekdays: readonly Weekday[];
  /**
   * PLANIF-PENDANT-JUSQUAU (14/12/2026, classe A : D-520, RM-047a, RM-257) : les lignes « Pendant » et « Jusqu'au » sont toujours
   * affichées et liées ; la borne enregistrée est celle de la dernière ligne modifiée (`withEndCount` → « pendant »,
   * `withEndDate` → « jusqu'au »).
   */
  readonly endKind: "UNTIL" | "FOR";
  readonly endDate: LocalDate;
  /**
   * « pendant » : nombre d'unités — semaines civiles comptées depuis celle de « Début le » (D-331), ou jours comptés depuis
   * « Début le » compris.
   */
  readonly endCount: number;
  /**
   * Recette du 14/12/2026 (Hermann, KO « Fin ») : « Pendant doit proposer l'unité jours aussi » — unité du « pendant », jours ou
   * semaines, indépendante de celle de la répétition (enregistrée dans `RoutineEnd.unit` quand elle en diffère). [« pendant »
   * compté dans l'unité de la répétition — remplacé.]
   * PLANIF-PENDANT-JUSQUAU (14/12/2026) : « N semaines (ou N jours si la Répétition est en jours) », roulette « sans unité » —
   * l'unité du « pendant » est de nouveau celle de la répétition (RM-257) ; `endUnit` la suit (`withUnit`, `draftFromRoutine`).
   * [Unité propre du « pendant » (recette du 14/12/2026, KO « Fin ») — remplacé.]
   * Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : unité propre du « pendant », choisie dans sa roulette (jours, semaines, mois), indépendante de la répétition.
   * [Unité de la répétition (PLANIF-PENDANT-JUSQUAU, RM-257) — remplacé.]
   */
  readonly endUnit: EndUnit;
  /** Délai du rappel en minutes ; `null` : « Sans » (D-524). */
  readonly reminderMinutes: number | null;
  /**
   * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) : début et fin « À une échéance » du programme (routine rattachée) ;
   * `null` : « À une date ». Les dates du brouillon restent les dates calculées de l'échéance.
   */
  readonly startMilestone: ProgramMilestone | null;
  readonly endMilestone: ProgramMilestone | null;
  /** D-711 : « Semaines allégées » choisi (programme en cycles) ; `null` : aucun réglage (hors programme en cycles). */
  readonly deloadMode: DeloadMode | null;
  /** D-719 : position dans le cycle (programme en cycles) ; `null` : aucune (début et fin du cycle par défaut). */
  readonly cycleWindow: CycleWindow | null;
};

export const DEFAULT_END_WEEKS = 4;
/** Bornes de « pendant N » (stepper de la version du 17/11/2026 : 1 à 520), pour les semaines comme pour les jours. */
export const END_COUNT_MIN = 1;
export const END_COUNT_MAX = 520;

/** Unité du « pendant » : jours, semaines ou mois (recette du 14/12/2026, 15 h 45). */
export type EndUnit = "DAY" | "WEEK" | "MONTH";

/**
 * Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : valeurs proposées par la roulette du « pendant », de 1 au maximum de son unité.
 * [1 à 520 quelle que soit l'unité — remplacé.]
 */
export const END_COUNT_UNIT_MAX: Readonly<Record<EndUnit, number>> = { DAY: 31, WEEK: 52, MONTH: 18 };

/** Nombre de semaines civiles, depuis celle de « Début le », couvertes jusqu'à `endDate` incluse. */
export function weeksUntil(startDate: LocalDate, endDate: LocalDate): number {
  // Hermann, 18/12/2026 : semaines entières de 7 jours depuis « Début le ». [Semaines civiles qui contiennent la date (D-331) — remplacé.]
  return Math.max(END_COUNT_MIN, Math.min(END_COUNT_MAX, Math.floor((daysBetween(startDate, endDate) + 1) / 7)));
}

/**
 * Durée exacte de « Début le » à la fin incluse (Hermann, 18/12/2026 : « Pourquoi est-ce que la modale affiche deux semaines, et pas
 * […] le nombre de jours exact ? » ; « Toujours » ; « Jusqu'à 31 jours : le nombre de jours. Pas de semaines civiles ») : « N semaines »
 * pour N × 7 jours ; sinon les jours jusqu'à 31 ; au-delà, N semaines et J jours (roulette en semaines sur N).
 */
export function exactDuring(startDate: LocalDate, endDate: LocalDate): { readonly unit: "DAY" | "WEEK"; readonly count: number; readonly extraDays: number } {
  const days = Math.max(1, daysBetween(startDate, endDate) + 1);
  if (days % 7 === 0) return { unit: "WEEK", count: days / 7, extraDays: 0 };
  if (days <= END_COUNT_UNIT_MAX.DAY) return { unit: "DAY", count: days, extraDays: 0 };
  return { unit: "WEEK", count: Math.floor(days / 7), extraDays: days % 7 };
}

/** Fin à une date ou à une échéance : « pendant » prend la durée exacte (`exactDuring`) ; les mois gardent leur unité. */
function withExactDuring(form: FormDraft): FormDraft {
  if (form.endKind !== "UNTIL" || form.endUnit === "MONTH") return form;
  const during = exactDuring(form.startDate, form.endDate);
  return { ...form, endUnit: during.unit, endCount: Math.min(END_COUNT_MAX, during.count) };
}

/** Date de fin équivalente à « pendant N semaines » (semaines civiles comptées depuis celle de « Début le »). */
export function endDateForWeeks(startDate: LocalDate, count: number): LocalDate {
  return endDateForCount("WEEK", startDate, count);
}

/** Nombre d'unités couvertes de « Début le » à `endDate` incluse : semaines civiles, ou jours (« Début le » compris). */
export function countUntil(unit: EndUnit, startDate: LocalDate, endDate: LocalDate): number {
  if (unit === "WEEK") return weeksUntil(startDate, endDate);
  if (unit === "MONTH") return Math.max(END_COUNT_MIN, Math.min(END_COUNT_MAX, monthsCovered(startDate, endDate)));
  return Math.max(END_COUNT_MIN, Math.min(END_COUNT_MAX, daysBetween(startDate, endDate) + 1));
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function defaultTime(date: LocalDate, now: Date): LocalTime {
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (date !== today) return "08:00";
  const nextHour = Math.min(23, now.getHours() + 1);
  return `${pad(nextHour)}:00`;
}

/** Grille d'une nouvelle planification : au moins `DEFAULT_CYCLE` créneaux, les créneaux ajoutés pointés pour toutes les séances. */
function defaultGrid(entries: readonly RoutineEntry[]): PlanningGrid {
  const grid = gridFromEntries(entries);
  return grid.cycle >= DEFAULT_CYCLE ? grid : withCycle(grid, DEFAULT_CYCLE);
}

export function initialDraft(date: LocalDate, entries: readonly RoutineEntry[], now: Date, reminderMinutes: number | null = null): FormDraft {
  return {
    name: "",
    nameEdited: false,
    entries,
    // Recette du 27/12/2026 (Hermann : « réduire le nombre de colonnes par défaut à 2 […] par défaut les deux colonnes et tous leurs
    // points sont sélectionnées ») : nouvelle planification sur deux créneaux, tous pointés ; une planification existante garde son
    // cycle (`draftFromRoutine`). [Un seul créneau au départ (RM-260) — remplacé.]
    grid: defaultGrid(entries),
    startDate: date,
    time: defaultTime(date, now),
    repetitionOn: false,
    unit: "WEEK",
    every: 1,
    // Recette du 14/12/2026 (constat d) : aucun jour coché par défaut. [`[weekdayOf(date)]` — remplacé.]
    weekdays: [],
    endKind: "UNTIL",
    // Hermann, 18/12/2026 (semaines de 7 jours) : 4 semaines exactes, « Début le » compris. [`addDays(date, 28)` — remplacé.]
    endDate: addDays(date, DEFAULT_END_WEEKS * 7 - 1),
    endCount: DEFAULT_END_WEEKS,
    endUnit: "WEEK",
    reminderMinutes,
    startMilestone: null,
    endMilestone: null,
    deloadMode: null,
    cycleWindow: null,
  };
}

export function draftFromRoutine(
  routine: Pick<Routine, "entries" | "startDate" | "time" | "repetition" | "startMilestone" | "endMilestone" | "deload" | "cycleWindow"> & {
    readonly name?: string;
    readonly nameGenerated?: boolean;
    readonly reminderMinutes?: number | null;
  },
): FormDraft {
  const repetition = routine.repetition;
  const endUnit: EndUnit = repetition === null ? "WEEK" : forEndUnit(repetition);
  const endDate =
    repetition === null
      ? addDays(routine.startDate, DEFAULT_END_WEEKS * 7)
      : repetition.end.kind === "UNTIL"
        ? repetition.end.date
        : endDateForCount(endUnit, routine.startDate, repetition.end.count);
  const draft: FormDraft = {
    // D-553 (21/11/2026) : un nom généré continue de suivre la composition ; un nom personnalisé reste fixe. [RM-264 : une
    // planification existante garde son nom, même vide (à compléter), et ne suit plus la sélection — remplacé.]
    name: routine.name ?? "",
    nameEdited: routine.nameGenerated !== true,
    entries: routine.entries,
    grid: gridFromEntries(routine.entries),
    startDate: routine.startDate,
    time: routine.time,
    repetitionOn: repetition !== null,
    unit: repetition?.unit ?? "WEEK",
    every: repetition?.every ?? 1,
    // Recette du 14/12/2026 (constat d) : sans répétition en semaines, aucun jour coché. [`[weekdayOf(routine.startDate)]` —
    // remplacé.]
    weekdays: repetition !== null && repetition.unit === "WEEK" ? repetition.weekdays : [],
    endKind: repetition?.end.kind ?? "UNTIL",
    endDate,
    endCount: repetition !== null && repetition.end.kind === "FOR" ? repetition.end.count : countUntil(endUnit, routine.startDate, endDate),
    endUnit,
    reminderMinutes: routine.reminderMinutes ?? null,
    startMilestone: routine.startMilestone ?? null,
    endMilestone: repetition === null ? null : (routine.endMilestone ?? null),
    // D-711 : réglage en vigueur (le dernier daté ; un changement ne vaut qu'à partir de sa date, jamais dans le futur).
    deloadMode: routine.deload === undefined || routine.deload.length === 0 ? null : [...routine.deload].sort((a, b) => a.from.localeCompare(b.from)).at(-1)!.mode,
    cycleWindow: routine.cycleWindow ?? null,
  };
  // Recette du 14/12/2026, 15 h 45 : le « pendant » garde son unité enregistrée. [PLANIF-PENDANT-JUSQUAU : recompté dans l'unité
  // de la répétition — remplacé.] Fin à une date ou une échéance : durée exacte (Hermann, 18/12/2026).
  return withExactDuring(draft);
}

/**
 * D-553 (21/11/2026) : nom effectif — saisi (personnalisé), sinon nom généré : nom de la Séance, ou noms des Séances dans
 * l'ordre reliés par « + ». [RM-258 : nom de l'unique séance, sinon vide et obligatoire — remplacé.]
 */
export function effectiveName(form: Pick<FormDraft, "name" | "nameEdited" | "entries">, nameOf: (sessionId: string) => string | undefined): string {
  if (form.nameEdited) return form.name;
  return generatedRoutineName(form.entries.map((entry) => nameOf(entry.sessionId)));
}

export function toRoutineDraft(form: FormDraft, name: string): RoutineDraft {
  const entries = entriesWithGrid(form.entries, form.grid);
  // Recette du 14/12/2026 (KO « Fin ») : unité du « pendant » enregistrée seulement quand elle diffère de celle de la répétition.
  const forEnd = { kind: "FOR", count: form.endCount, ...(form.endUnit !== form.unit ? { unit: form.endUnit } : {}) } as const;
  return {
    name,
    ...(form.nameEdited ? {} : { nameGenerated: true }),
    startDate: form.startDate,
    time: form.time,
    entries,
    reminderMinutes: form.reminderMinutes,
    // D-698 : retirées par le service hors programme ; la fin, seulement avec une répétition.
    startMilestone: form.startMilestone,
    endMilestone: form.repetitionOn ? form.endMilestone : null,
    repetition: !form.repetitionOn
      ? null
      : form.unit === "WEEK"
        ? {
            unit: "WEEK",
            every: form.every,
            weekdays: [...form.weekdays].sort((a, b) => a - b),
            end: form.endKind === "FOR" ? forEnd : { kind: "UNTIL", date: form.endDate },
          }
        : {
            unit: "DAY",
            every: form.every,
            weekdays: [],
            end: form.endKind === "FOR" ? forEnd : { kind: "UNTIL", date: form.endDate },
          },
  };
}

/**
 * CE-UI-04 / D-499 : la sélection validée remplace la liste. Une Séance déjà présente garde sa place, son identité
 * d'entrée et sa ligne de la grille ; une Séance nouvellement cochée est ajoutée en fin de liste, dans l'ordre de
 * sélection (D-519 : ordre des lignes = ordre de sélection), jouée dans tous les créneaux du cycle.
 */
export function applySelection(entries: readonly RoutineEntry[], selected: readonly string[], newId: () => string): RoutineEntry[] {
  const kept = entries.filter((entry) => selected.includes(entry.sessionId));
  const added = selected
    .filter((sessionId) => !kept.some((entry) => entry.sessionId === sessionId))
    .map((sessionId) => ({ id: newId(), sessionId, frequency: EVERY_TIME }));
  return [...kept, ...added];
}

/**
 * Sélection appliquée au brouillon : lignes conservées avec leurs points, nouvelles lignes pointées dans tous les créneaux.
 * [Hypothèse technique, 18/11/2026 : aucune règle ne fixe les points d'une séance ajoutée ; « à chaque fois » reprend la
 * valeur de départ de la grille (RM-260 : « au départ … tous les points posés »).]
 * Recette du 27/12/2026 (Hermann : « on supprime A de la planification : B reste avec deux créneau dont un pas utilisé (une fois sur
 * deux). Ca ne doit pas arriver ») : la grille est ensuite normalisée (`normalizedGrid`) — créneau resté vide retiré ou rempli, séance
 * restée seule jouée dans tous ses créneaux, au moins deux créneaux. [Lignes conservées telles quelles, créneau vide possible — remplacé.]
 */
export function withSelection(form: FormDraft, selected: readonly string[], newId: () => string): FormDraft {
  const entries = applySelection(form.entries, selected, newId);
  const points = entries.map((entry) => {
    const previous = form.entries.findIndex((item) => item.id === entry.id);
    return previous >= 0 ? (form.grid.points[previous] ?? []) : Array.from({ length: form.grid.cycle }, () => true);
  });
  return { ...form, entries, grid: normalizedGrid({ cycle: form.grid.cycle, points }) };
}

/** Chapitre 10 / recette du 17/11/2026 (d3) : le dernier jour coché ne peut pas être décoché. */
export function toggleWeekday(weekdays: readonly Weekday[], day: Weekday): Weekday[] {
  if (weekdays.includes(day)) return weekdays.length === 1 ? [...weekdays] : weekdays.filter((value) => value !== day);
  return [...weekdays, day].sort((a, b) => a - b);
}

/** D-223 : titre contextuel selon le nombre de contenus. */
export function formTitle(count: number): string {
  const t = strings.planning.form;
  if (count === 0) return t.titleEmpty;
  return count === 1 ? t.titleSession : t.titleRoute;
}

/** RM-257 : accord du libellé de répétition avec l'unité (« toutes les » semaines, « tous les » jours). */
export function everyLabel(unit: RepetitionUnit): string {
  return unit === "WEEK" ? strings.planning.form.everyFeminine : strings.planning.form.everyMasculine;
}

/** Unité accordée au nombre (« semaine » / « semaines », « jour » / « jours »). */
export function unitLabel(unit: EndUnit, count: number): string {
  const units = unit === "WEEK" ? strings.planning.weekUnit : unit === "MONTH" ? strings.planning.monthUnit : strings.planning.dayUnit;
  return count === 1 ? units.singular : units.plural;
}

/** Libellé d'un délai de rappel (Figma `12650:27854`) : « 15' », « 1h », « 1h20 ». */
export function reminderLabel(minutes: number): string {
  if (minutes < 60) return `${minutes}’`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
}

/**
 * Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : unité du « pendant » tournée dans sa roulette — le nombre est recompté depuis la date de fin, dans la limite de
 * l'unité (`END_COUNT_UNIT_MAX`) ; « jusqu'au » garde sa date quand le nombre tient dans la roulette, sinon les deux lignes
 * prennent ce maximum ; « pendant » prend la date de son nombre. [PLANIF-PENDANT-JUSQUAU : `endInUnit`, unité de la répétition
 * suivie — remplacé.]
 */
export function withEndUnit(form: FormDraft, unit: EndUnit): FormDraft {
  if (form.endUnit === unit) return form;
  const counted = countUntil(unit, form.startDate, form.endDate);
  const endCount = Math.min(counted, END_COUNT_UNIT_MAX[unit]);
  const recount = form.endKind === "FOR" || endCount !== counted;
  return { ...form, endUnit: unit, endCount, endDate: recount ? endDateForCount(unit, form.startDate, endCount) : form.endDate };
}

/**
 * Libellé de la ligne « Pendant » (PLANIF-PENDANT-JUSQUAU) : « 2 semaines », « 10 jours » — unité de la répétition (RM-257).
 */
export function duringValueLabel(form: Pick<FormDraft, "endCount" | "endUnit"> & Partial<Pick<FormDraft, "endKind" | "startDate" | "endDate">>): string {
  const label = `${form.endCount} ${unitLabel(form.endUnit, form.endCount)}`;
  // Hermann, 18/12/2026 : au-delà de 31 jours, « 6 semaines et 3 jours ».
  if (form.endKind !== "UNTIL" || form.endUnit !== "WEEK" || form.startDate === undefined || form.endDate === undefined) return label;
  const extra = daysBetween(form.startDate, form.endDate) + 1 - form.endCount * 7;
  if (extra <= 0) return label;
  return strings.planning.form.duringWeeksAndDays.replace("{weeks}", label).replace("{days}", `${extra} ${unitLabel("DAY", extra)}`);
}

/** Bascule « jusqu'au » ↔ « pendant » : la valeur de l'autre forme est recalculée (recette du 17/11/2026, d4). */
export function withEndKind(form: FormDraft): FormDraft {
  return form.endKind === "UNTIL"
    ? { ...form, endKind: "FOR", endCount: countUntil(form.endUnit, form.startDate, form.endDate) }
    : { ...form, endKind: "UNTIL", endDate: endDateForCount(form.endUnit, form.startDate, form.endCount) };
}

/**
 * Ligne « Pendant » modifiée (RM-047a) : la date « jusqu'au » suit — dimanche de la N-ième semaine civile, ou début + N − 1 en
 * jours. PLANIF-PENDANT-JUSQUAU : la borne enregistrée devient « pendant ».
 */
export function withEndCount(form: FormDraft, endCount: number): FormDraft {
  const count = Math.max(END_COUNT_MIN, Math.min(END_COUNT_MAX, endCount));
  return { ...form, endKind: "FOR", endCount: count, endDate: endDateForCount(form.endUnit, form.startDate, count) };
}

// [`withEndUnit` (recette du 14/12/2026, KO « Fin » : unité propre du « pendant ») — retiré par PLANIF-PENDANT-JUSQUAU.]

/**
 * Ligne « Jusqu'au » modifiée (RM-047a) : le nombre « pendant » suit — semaines civiles qui contiennent la date, ou jours début
 * compris. PLANIF-PENDANT-JUSQUAU : la borne enregistrée devient « jusqu'au ».
 */
export function withEndDate(form: FormDraft, endDate: LocalDate): FormDraft {
  return withExactDuring({ ...form, endKind: "UNTIL", endDate, endCount: countUntil(form.endUnit, form.startDate, endDate) });
}

/** « Début le » changé : « pendant » garde son nombre d'unités ; « jusqu'au » garde sa date si elle reste après. */
export function withStartDate(form: FormDraft, startDate: LocalDate): FormDraft {
  if (form.endKind === "FOR") return { ...form, startDate, endDate: endDateForCount(form.endUnit, startDate, form.endCount) };
  const endDate = form.endDate < startDate ? startDate : form.endDate;
  return withExactDuring({ ...form, startDate, endDate, endCount: countUntil(form.endUnit, startDate, endDate) });
}

/**
 * Changement d'unité de la répétition. Recette du 14/12/2026 (KO « Fin ») : le « pendant » a sa propre unité — la borne reste
 * inchangée (forme, nombre, unité et date de fin). Constat d : au passage aux semaines, aucun jour coché.
 * [Le nombre du « pendant » était recompté dans la nouvelle unité (« pendant 2 semaines » devenait « pendant 14 jours » depuis un
 * lundi) — remplacé. Unité Jour : « pendant » devenait « jusqu'au » (RM-257) — remplacé par la recette du 19/11/2026.]
 */
export function withUnit(form: FormDraft, unit: RepetitionUnit): FormDraft {
  if (form.unit === unit) return form;
  // Recette du 14/12/2026, 15 h 45 : le « pendant » a de nouveau sa propre unité — borne inchangée. [PLANIF-PENDANT-JUSQUAU
  // (RM-257) : le « pendant » suivait l'unité de la répétition, recompté — remplacé.]
  return { ...form, unit, ...(unit === "WEEK" ? { weekdays: [] } : {}) };
}

/**
 * Réordonnancement dans le tableau (recette du 19/11/2026 au soir, q19-deplacement : « Ajouter le réordonnancement dans le
 * tableau ») : la ligne `from` passe au rang `to` avec ses points ; l'ordre des lignes est l'ordre des séances de
 * l'occurrence (D-519). [D-523 : ordre de sélection, sans réordonnancement — remplacé.]
 */
export function moveRow(form: FormDraft, from: number, to: number): FormDraft {
  const count = form.entries.length;
  if (from === to || from < 0 || to < 0 || from >= count || to >= count) return form;
  const move = <T,>(list: readonly T[]): T[] => {
    const next = [...list];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved as T);
    return next;
  };
  return { ...form, entries: move(form.entries), grid: { cycle: form.grid.cycle, points: move(form.grid.points) } };
}

/**
 * D-697 (Hermann, 13/12/2026) : préfixe de la colonne gauche de la roulette Répétition — « Tous les », « Toutes les » avec
 * semaines. « L'accord n'est jamais un choix proposé » : il suit l'unité.
 */
export function everyPrefix(unit: RepetitionUnit): string {
  return unit === "WEEK" ? strings.planning.form.everyPrefixFeminine : strings.planning.form.everyPrefixMasculine;
}

/**
 * D-697 : valeur de la ligne Répétition — « Toutes les 2 semaines », « Tous les jours »… ou « Aucune ». Au singulier, formes
 * naturelles (« Toutes les semaines », « Tous les jours »), comme `formatRecurrence` et la synthèse.
 */
export function repetitionLabel(form: Pick<FormDraft, "repetitionOn" | "unit" | "every">): string {
  const p = strings.planning;
  if (!form.repetitionOn) return p.form.repetitionNone;
  if (form.unit === "DAY") return form.every === 1 ? p.calendar.everyDay : p.calendar.everyDays.replace("{count}", String(form.every));
  return form.every === 1 ? p.summary.everyWeek : p.summary.everyWeeks.replace("{count}", String(form.every));
}

/** D-697 : valeur de la ligne Fin — « Jusqu'au 12 oct. 2026 » ou « Pendant 4 semaines » (`formatDate` : date courte de l'écran). */
export function endLabel(form: Pick<FormDraft, "endKind" | "endDate" | "endCount" | "endUnit">, formatDate: (date: LocalDate) => string): string {
  const t = strings.planning.form;
  return form.endKind === "UNTIL"
    ? t.endUntilValue.replace("{date}", formatDate(form.endDate))
    : t.endDuringValue.replace("{count}", String(form.endCount)).replace("{unit}", unitLabel(form.endUnit, form.endCount));
}

/**
 * D-697 : valeur de la ligne Rappel et libellés de sa roulette — « 15 min », « 1 h », « 1 h 30 » ; `null` : « Sans ».
 * [Libellés courts « 15' », « 1h », « 1h20 » des boutons (`reminderLabel`, Figma `12650:27854`) — remplacés à l'écran.]
 */
export function reminderValueLabel(minutes: number | null): string {
  const r = strings.planning.reminder;
  if (minutes === null) return r.none;
  if (minutes < 60) return r.minutesValue.replace("{count}", String(minutes));
  const hours = String(Math.floor(minutes / 60));
  const rest = minutes % 60;
  return rest === 0 ? r.hoursValue.replace("{hours}", hours) : r.hoursMinutesValue.replace("{hours}", hours).replace("{minutes}", String(rest).padStart(2, "0"));
}
