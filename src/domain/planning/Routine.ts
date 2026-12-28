import type { ProgramMilestone } from "@/domain/programs/programMilestones";

/**
 * Planification — modèle de domaine de la Routine (créneau + liste ordonnée de contenus).
 *
 * Sources : chapitre 04 « Routine », chapitre 09 « Entité Routine » et « Règles de planification »,
 * chapitre 10 RM-043 à RM-050, D-328 à D-331, D-244 ; D-449 (26/10/2026) : la Séance est le seul contenu
 * planifiable — chaque entrée référence donc une Séance (`sessionId`).
 *
 * Invariant (chapitre 04) : le créneau produit les occurrences ; un contenu ne fait que les filtrer.
 *
 * Unités livrées : créneau unique (répétition « aucune ») et unités Semaine (RM-047 : ancrage sur la semaine
 * contenant le début, multiplicateur 1..12 — D-244 —, jours sélectionnés, bornes inclusives) et Jour (RM-257, D-526 :
 * tous les N jours depuis « Début le », jusqu'à une date incluse ou pendant N jours). L'unité Mois est retirée (D-526, 18/11/2026) : une
 * Routine en mois enregistrée ailleurs n'est pas interprétée par ce modèle (RM-264).
 *
 * Dates : date civile locale `AAAA-MM-JJ`, heure locale `HH:MM` ; aucune conversion de fuseau.
 */

/** Date civile locale, `AAAA-MM-JJ`. */
export type LocalDate = string;
/** Heure locale, `HH:MM` (24 h). */
export type LocalTime = string;
/** Jour de la semaine, lundi = 1 … dimanche = 7 (rangée L M M J V S D). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/** D-244 : fréquence hebdomadaire entière de 1 à 12 semaines incluses. */
export const WEEK_MULTIPLIER_MIN = 1;
export const WEEK_MULTIPLIER_MAX = 12;

/**
 * Recette du 14/12/2026 (Hermann, KO « Rappel ») : « Ajouter 4h et 24h. Retirer Autre (et la modale associée) » — délais proposés
 * après « Sans » : 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 24 h ; plus de délai personnalisé dans la planification. Un délai enregistré
 * hors de cette liste (ancien « Autre ») reste valide et s'affiche tel quel.
 * [D-697 (Hermann, 13/12/2026) : « une roulette Sans, 5 min, 15 min, 30 min, 1 h, 2 h, Autre… » — délais 5, 15, 30, 60, 120 et
 * « Autre… » (roulette heures / minutes, D-524) — remplacé.]
 * [D-524 (18/11/2026) : délais proposés 15 min, 30 min, 1 h (rangée Sans / 15′ / 30′ / 1h / Autre) — remplacé.]
 * [RM-054a : 5 min, 15 min, 30 min, 1 h — « 5 min » retirée par D-524 — remplacé.]
 */
export const REMINDER_PRESETS = [5, 15, 30, 60, 120, 240, 1440] as const;
/** D-243 : délai maximal du rappel, 24 h. */
export const REMINDER_MAX_MINUTES = 24 * 60;

/**
 * D-331 : borne de fin — `UNTIL` (« jusqu'au », une date incluse) ou `FOR` (« pendant », un nombre d'unités de
 * l'unité de récurrence, comptées depuis la semaine d'ancrage). La conversion entre les deux formes à la bascule
 * reste ouverte (point ouvert 4) : aucune conversion n'est faite.
 * Recette du 14/12/2026 (Hermann, KO « Fin ») : « Pendant doit proposer l'unité jours aussi » — `unit` : unité du « pendant »
 * (jours ou semaines), quelle que soit l'unité de la répétition ; absente : l'unité de la répétition (routines antérieures, migration
 * 058 ; enregistrée seulement quand elle diffère). Unité effective : `forEndUnit`. Semaines : comptées depuis la semaine d'ancrage ;
 * jours : depuis « Début le » compris (`endDateForCount`). [« pendant » toujours compté dans l'unité de la répétition — remplacé.]
 */
export type RoutineEnd =
  | { readonly kind: "UNTIL"; readonly date: LocalDate }
  | { readonly kind: "FOR"; readonly count: number; readonly unit?: RoutineEndUnit };

/** Unité de « pendant N » — Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») : jours, semaines ou mois. [Jours ou semaines (KO « Fin », 14/12/2026) — remplacé.] */
export type RoutineEndUnit = "DAY" | "WEEK" | "MONTH";

export type RoutineRepetition =
  | {
      readonly unit: "WEEK";
      /** Toutes les N semaines (1..12). */
      readonly every: number;
      /** Jours retenus, au moins un, ordre croissant. */
      readonly weekdays: readonly Weekday[];
      readonly end: RoutineEnd;
    }
  | {
      /** RM-257 : tous les N jours depuis « Début le » ; aucune rangée de jours (D-520). */
      readonly unit: "DAY";
      readonly every: number;
      /** Toujours vide : la rangée des jours n'existe que pour l'unité semaines. */
      readonly weekdays: readonly Weekday[];
      /**
       * « jusqu'au » ou « pendant N jours » (recette du 19/11/2026 : « avec l'option "jour", l'option "pendant" n'est pas
       * disponible, c'est à corriger »). [RM-257 : « jusqu'au » seulement — remplacé.]
       */
      readonly end: RoutineEnd;
    };

/**
 * Dernière date couverte par « pendant N » : unité Semaine, N semaines civiles depuis celle de « Début le » (D-331) ;
 * unité Jour, N jours depuis « Début le » compris. [Hypothèse technique, 19/11/2026 : décompte des jours depuis « Début
 * le » inclus, par analogie avec les semaines comptées depuis la semaine d'ancrage.]
 */
/**
 * Fin de « pendant N » : jours depuis « Début le » compris ; semaines de 7 jours depuis « Début le » (Hermann, 18/12/2026 : « Pas de
 * semaines civiles » ; [semaines civiles comptées depuis la semaine d'ancrage, D-331 — remplacé ; routines enregistrées reprises par la
 * migration 069]) ; mois comptés depuis « Début le » (Hermann, 19/12/2026 ; [mois civils — remplacé, routines reprises par la
 * migration 071]).
 */
export function endDateForCount(unit: RoutineEndUnit, startDate: LocalDate, count: number): LocalDate {
  if (unit === "MONTH") return monthsEnd(startDate, count);
  return unit === "DAY" ? addDays(startDate, count - 1) : addDays(startDate, count * 7 - 1);
}

/**
 * Hermann, 19/12/2026 : « un mois se compte à partir de la date de début (19/12 + 1 mois → 18/01), jamais jusqu'à la fin du mois
 * calendaire » — même quantième N mois plus tard moins un jour ; quantième absent du mois d'arrivée : dernier jour de ce mois (même
 * règle que la durée du programme, D-543 : 31 janvier + 1 mois → 28 février). [Unité Mois (recette du 14/12/2026) : N mois civils
 * depuis celui de « Début le », jusqu'au dernier jour du N-ième, interprétation de Claude — remplacé.]
 */
export function monthsEnd(startDate: LocalDate, count: number): LocalDate {
  const [year, month, day] = startDate.split("-").map(Number) as [number, number, number];
  const index = year * 12 + (month - 1) + count;
  const endYear = Math.floor(index / 12);
  const endMonth = (index % 12) + 1;
  const last = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
  const target = `${String(endYear).padStart(4, "0")}-${String(endMonth).padStart(2, "0")}-`;
  return day > last ? (`${target}${String(last).padStart(2, "0")}` as LocalDate) : addDays(`${target}${String(day).padStart(2, "0")}` as LocalDate, -1);
}

/** Ancienne fin de « pendant N mois » (mois civils, avant le 19/12/2026) : lue seulement par la migration 071. */
export function lastDayOfMonthAfter(startDate: LocalDate, count: number): LocalDate {
  const [year, month] = startDate.split("-").map(Number) as [number, number];
  const index = year * 12 + (month - 1) + count - 1;
  const endYear = Math.floor(index / 12);
  const endMonth = (index % 12) + 1;
  const lastDay = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
  return `${String(endYear).padStart(4, "0")}-${String(endMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}` as LocalDate;
}

/** Plus petit nombre de mois, comptés depuis « Début le », qui couvre jusqu'à `endDate` incluse (unité Mois du « pendant »). */
export function monthsCovered(startDate: LocalDate, endDate: LocalDate): number {
  let count = 1;
  while (count < 1200 && monthsEnd(startDate, count) < endDate) count += 1;
  return count;
}

/**
 * Recette du 14/12/2026 (KO « Fin ») : unité effective du « pendant » — celle choisie (`end.unit`), sinon celle de la répétition.
 * Borne « jusqu'au » : l'unité de la répétition (sans effet).
 */
export function forEndUnit(repetition: Pick<RoutineRepetition, "unit" | "end">): RoutineEndUnit {
  return repetition.end.kind === "FOR" ? (repetition.end.unit ?? repetition.unit) : repetition.unit;
}

/**
 * Multiplicateur de l'unité Jour : 1 à 31 (recette du 19/11/2026 au soir, pj-roulette : « Il n'y a que 12 jours dans
 * popover, mettre 31 jours »). [1..12, mêmes bornes que les semaines (hypothèse technique du 18/11/2026) — remplacé.]
 */
export const DAY_MULTIPLIER_MIN = 1;
export const DAY_MULTIPLIER_MAX = 31;

/** RM-253 : le cycle de rotation compte 1 à 7 créneaux. */
export const CYCLE_MAX = 7;

/**
 * D-329 : fréquence d'un contenu « x fois sur n », sans unité ; `positions` = rangs retenus parmi 1..n.
 * Valeur initiale « à chaque fois » (x = n = 1).
 */
export type ContentFrequency = { readonly x: number; readonly n: number; readonly positions: readonly number[] };

export const EVERY_TIME: ContentFrequency = { x: 1, n: 1, positions: [1] };

export type RoutineEntry = {
  readonly id: string;
  /** D-449 : la Séance est le seul contenu planifiable. */
  readonly sessionId: string;
  readonly frequency: ContentFrequency;
};

export type Routine = {
  readonly id: string;
  /**
   * D-695 (Hermann, 13/12/2026) : « Noms des routines : aucun suffixe ni index. Deux routines de même nom se distinguent par leur
   * programme. » — nom non unique. [D-563 nom (23/11/2026) : unique parmi les routines actives (`routineNameKey`), premier nom
   * libre « Tabata (2) » (`firstFreeRoutineName`) — remplacé.]
   * D-553 (21/11/2026) : nom de la Routine — généré par défaut (`nameGenerated`), ou personnalisé.
   * Nom généré : celui de la Séance, ou les noms des Séances dans l'ordre reliés par « + » (`generatedRoutineName`), enregistré
   * à chaque écriture ; l'affichage le recalcule depuis la composition (`routineDisplayName`).
   * [D-522 / RM-258 / RM-261 : nom libre, unique parmi les planifications ; vide pour une planification antérieure au 18/11/2026
   * (RM-264) — remplacé.]
   */
  readonly name: string;
  /**
   * D-553 : mode du nom, stocké explicitement (jamais déduit d'une comparaison de textes) — vrai : nom généré, qui suit la
   * composition ; faux ou absent : nom personnalisé, fixe (migration 036 : routines existantes nommées = personnalisées).
   */
  readonly nameGenerated?: boolean;
  /** Début le (date incluse). */
  readonly startDate: LocalDate;
  /** Une seule heure par créneau (chapitre 09). */
  readonly time: LocalTime;
  /** `null` : répétition désactivée — créneau unique. */
  readonly repetition: RoutineRepetition | null;
  /** Liste ordonnée, au moins une entrée (RM-043). */
  readonly entries: readonly RoutineEntry[];
  /**
   * R-04 (CE-UI-03 §15) : occurrences retirées une à une (« Seulement cette occurrence »), identifiées par leur
   * date/heure d'origine `AAAA-MM-JJTHH:MM`.
   */
  readonly exclusions: readonly string[];
  /** D-060 / RM-044 : zéro ou un rappel, en minutes avant l'occurrence ; `null` : interrupteur Rappel sur Non. */
  readonly reminderMinutes: number | null;
  /**
   * D-536 (modèle validé le 20/11/2026, q21-modele) : occurrences modifiées à la main ou commencées. Absent : aucune.
   */
  readonly overrides?: readonly OccurrenceOverride[];
  /**
   * [D-537 : routine archivée — plus utilisé depuis D-540 (20/11/2026), qui supprime l'archivage des routines. Colonne conservée
   * (migration 034), jamais écrite ni lue par les règles.]
   */
  readonly archivedAt?: string | null;
  /**
   * PROG-CAT-01 (21/11/2026, D-549 ; migration 035) : programme auquel la routine est rattachée. Absent ou `null` : aucun
   * (rattachement facultatif). La fenêtre du programme borne les dates de la routine (ch04, « Le Programme »).
   */
  readonly programId?: string | null;
  /**
   * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) : échéance du programme qui porte le début ou la fin de la routine.
   * Absente ou `null` : « À une date ». La référence fait foi ; `startDate` et la borne « jusqu'au » en sont la date calculée,
   * recalculée quand l'échéance bouge (`resolveRoutineMilestones`). Seulement pour une routine rattachée ; fin : routine répétée.
   */
  readonly startMilestone?: ProgramMilestone | null;
  readonly endMilestone?: ProgramMilestone | null;
  /**
   * Lot 1 des programmes (11/12/2026 ; plan directeur PR #475, T2) : jours de repos du programme rattaché, déjà classés par la
   * version du calendrier de chaque jour (T1), par mode. Rempli au seul chargement des routines (`SqliteRoutineRepository`), jamais
   * enregistré. Absent : aucun repos (routine sans programme, ou programme sans repos) — occurrences inchangées.
   */
  readonly programRestDays?: ProgramRestDays;
  /**
   * D-711 (Hermann, 20/12/2026) : « Semaines allégées » d'une routine d'un programme en cycles — réglage daté, « modifiable à tout
   * moment pour les semaines à venir » : chaque changement vaut à partir de sa date (`from`). Absent ou vide : hors programme en cycles.
   */
  readonly deload?: readonly DeloadChange[];
  /**
   * D-711 : jours des phases allégées du programme rattaché. Rempli au seul chargement des routines (`SqliteRoutineRepository`), jamais
   * enregistré, comme `programRestDays`. Absent : aucun jour allégé.
   */
  readonly programDeloadDays?: readonly LocalDate[];
  /**
   * D-719, position dans le cycle (registre ch. 07, commit cca97c05d ; Hermann, 26/12/2026) : « La position choisie dans le cycle
   * (décalage depuis son début) vaut pour tous les cycles. » Début et Jusqu'au en jours depuis le début du cycle, dans sa charge ;
   * `CYCLE_END` : la fin de la charge de chaque cycle (D-719, commit 9fa706da3 : « Jusqu'au égal à la fin de la charge suit la fin de
   * chaque charge, même allongée »). Absente : routine continue, du début à la fin (routines planifiées avant cette règle).
   */
  readonly cycleWindow?: CycleWindow;
  /** D-719 : cycles du programme rattaché (charge et allégée). Remplis au seul chargement, jamais enregistrés, comme `programDeloadDays`. */
  readonly programCycles?: readonly CycleSpan[];
  /**
   * D-713 (Hermann, 21/12/2026) : planification datée de la routine par ses paliers — « les créneaux à venir suivent la planification
   * du palier en vigueur à leur date ». Chaque tranche vaut à partir de `from` ; un champ absent reprend la planification de la routine
   * (Réf.). Avant la première tranche : planification de la routine. Remplie au seul chargement (`routine_level_schedules`, écrite par
   * les paliers), jamais enregistrée avec la routine. Absente ou vide : créneaux inchangés.
   */
  readonly levelSchedule?: readonly LevelScheduleSegment[];
  /**
   * D-721 (Hermann, 28/12/2026 : « si une séance est manquée, on ne peut que la replanifier, pas l'exécuter » ; oui à « une séance
   * ponctuelle planifiée pour remplacer une séance manquée annule-t-elle la manquée ? ») : séance ponctuelle planifiée par « Replanifier »
   * depuis le tableau de bord du programme, liée au créneau manqué qu'elle remplace. Une fois réalisée, la séance manquée compte comme
   * réalisée ; le nombre de séances prévues du programme ne change pas (`periodItemsOf`). Absent : routine ordinaire (migration 081).
   */
  readonly replacesSlot?: ReplacedSlot;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/** D-721 : créneau manqué remplacé — routine, date/heure d'origine du créneau (`AAAA-MM-JJTHH:MM`) et séance. */
export type ReplacedSlot = { readonly routineId: string; readonly occurrenceKey: string; readonly sessionId: string };

/**
 * D-711 : réglage « Semaines allégées » — séries réduites de 30, 40, 50 (par défaut) ou 60 %, ou Pause (aucun créneau pendant les
 * phases allégées).
 */
export type DeloadMode = 30 | 40 | 50 | 60 | "PAUSE";
export const DELOAD_MODES: readonly DeloadMode[] = [30, 40, 50, 60, "PAUSE"];
export const DEFAULT_DELOAD_MODE: DeloadMode = 50;
export type DeloadChange = { readonly from: LocalDate; readonly mode: DeloadMode };

/** D-713 : tranche de la planification datée ; champ absent = planification de la routine (Réf.). */
export type LevelScheduleSegment = {
  readonly from: LocalDate;
  readonly unit?: "DAY" | "WEEK";
  readonly every?: number;
  readonly weekdays?: readonly Weekday[];
};

/** D-711 : réglage en vigueur un jour donné (le premier réglage avant sa date) ; `null` : aucun. */
export function deloadModeOn(changes: readonly DeloadChange[] | undefined, date: LocalDate): DeloadMode | null {
  if (changes === undefined || changes.length === 0) return null;
  const sorted = [...changes].sort((a, b) => a.from.localeCompare(b.from));
  let mode = sorted[0]!.mode;
  for (const change of sorted) if (change.from <= date) mode = change.mode;
  return mode;
}

/** D-711 : réglage à partir de `from` (les jours passés gardent le leur) ; un réglage déjà daté du même jour est remplacé. */
export function withDeloadMode(changes: readonly DeloadChange[] | undefined, mode: DeloadMode, from: LocalDate): DeloadChange[] {
  const kept = (changes ?? []).filter((change) => change.from < from);
  if (deloadModeOn(kept, from) === mode && kept.length > 0) return kept;
  return [...kept, { from, mode }];
}

/** D-711 : jour d'une phase allégée où la routine réduit ses séries (pourcentage), `null` sinon (hors phase allégée, ou Pause). */
export function deloadPercentOn(routine: Pick<Routine, "deload" | "programDeloadDays">, date: LocalDate): 30 | 40 | 50 | 60 | null {
  if (routine.programDeloadDays === undefined || !routine.programDeloadDays.includes(date)) return null;
  const mode = deloadModeOn(routine.deload, date);
  return mode === null || mode === "PAUSE" ? null : mode;
}

/** D-711 : jour d'une phase allégée où la routine est en pause (aucun créneau). */
export function deloadPausedOn(routine: Pick<Routine, "deload" | "programDeloadDays">, date: LocalDate): boolean {
  return routine.programDeloadDays !== undefined && routine.programDeloadDays.includes(date) && deloadModeOn(routine.deload, date) === "PAUSE";
}

/** Jours de repos d'un programme, par mode (D-633 ; D-674). */
export type ProgramRestDays = { readonly integrated: readonly LocalDate[]; readonly inserted: readonly LocalDate[] };

/**
 * Séance d'une occurrence enregistrée (D-536, point 4) : séance de la routine (`ROUTINE`, désactivable, jamais retirée)
 * ou ajoutée à la main à ce seul créneau (`ADDED`, retirable). `active` faux : pastille désactivée, la séance n'est pas
 * jouée et ne compte pas pour « Complétée » (point 5).
 */
export type OccurrenceSession = {
  readonly sessionId: string;
  /** Entrée de la routine d'origine ; `null` pour une séance ajoutée à la main. */
  readonly entryId: string | null;
  readonly origin: "ROUTINE" | "ADDED";
  readonly active: boolean;
  /**
   * D-568 / RM-276 (23/11/2026) : séance supprimée depuis l'Agenda avec trace (« Supprimée ») — toujours inactive ; l'occurrence
   * garde sa date et son heure prévues et peut être rétablie tant que sa date n'est pas passée. Absent : pas de trace (séance
   * active, désactivée à la main, ou retirée avant le 23/11/2026 — aucune reprise rétroactive).
   */
  readonly deleted?: true;
};

/**
 * Occurrence enregistrée (D-536 ; Hermann, 20/11/2026 : « Une occurrence modifiée à la main est enregistrée avec les seuls
 * groupes modifiés (date et heure ; séances, actives ou non, ajoutées ou de la routine ; rappel) ; les autres groupes
 * continuent de suivre la routine. Une occurrence commencée est enregistrée en entier. ») Chaque groupe vaut `null` (ou
 * `reminderOverridden` faux) tant qu'il suit la routine.
 */
export type OccurrenceOverride = {
  /** Date/heure d'origine `AAAA-MM-JJTHH:MM` : identité, inchangée quand l'occurrence est déplacée. */
  readonly key: string;
  /** Rang dans la suite du créneau, conservé pour une occurrence que la routine ne produit plus. */
  readonly index: number;
  /** Groupe « date et heure » : `null` = suit la routine. */
  readonly date: LocalDate | null;
  readonly time: LocalTime | null;
  /** Groupe « séances » : `null` = suit la routine. */
  readonly sessions: readonly OccurrenceSession[] | null;
  /** Groupe « rappel ». */
  readonly reminderOverridden: boolean;
  readonly reminderMinutes: number | null;
  /** Non `null` : occurrence commencée (lancement de sa première séance), figée — D-536, point 1. */
  readonly startedAt: string | null;
  /**
   * D-554 / RM-273 (21/11/2026) : créneau ajouté à la main hors de la répétition (Plan). Il appartient à la routine sans modifier
   * sa répétition ; sa date et son heure sont toujours enregistrées (groupe « date et heure » modifié à la main). Absent : issue de
   * la répétition.
   */
  readonly added?: boolean;
  /**
   * D-674 B2 et B3 (Hermann, 11/12/2026) : date ou heure changée à la main (Agenda), retour aux valeurs prévues compris, ou première
   * séance d'une routine créée avec un programme. La séance reste à sa date, même un jour de repos, y compris si le repos est ajouté
   * ensuite. `date` nul avec la marque : la date d'origine (`key`), jamais décalée. Absent : pas de marque (forme antérieure).
   */
  readonly manualDateTime?: boolean;
};

/** Brouillon du formulaire de planification (CE-UI-05) : la Routine sans identité ni horodatage. */
/** D-719 : position d'une routine dans le cycle (jours depuis le début du cycle). */
export type CycleWindow = { readonly start: number; readonly end: number | "CYCLE_END" };
/** D-719 : un cycle d'un programme — début et fin de sa charge, fin de son allégée (`end` = `loadEnd` sans allégée). */
export type CycleSpan = { readonly start: LocalDate; readonly loadEnd: LocalDate; readonly end: LocalDate };

export type RoutineDraft = Omit<Routine, "id" | "createdAt" | "updatedAt" | "exclusions" | "reminderMinutes"> & {
  readonly exclusions?: readonly string[];
  readonly reminderMinutes?: number | null;
};

/**
 * D-553 (21/11/2026) : nom par défaut d'une Routine — nom de la Séance s'il n'y en a qu'une ; sinon les noms des Séances dans
 * l'ordre, séparés par « + ». Une Séance inconnue (supprimée) est omise.
 */
export function generatedRoutineName(sessionNames: readonly (string | undefined)[]): string {
  return sessionNames.filter((name): name is string => name !== undefined && name.trim() !== "").join(" + ");
}

/**
 * D-553 : nom affiché d'une Routine (Journal, filtre, ligne « Ⓟ » de l'Agenda) — nom généré recalculé depuis la composition
 * actuelle, nom personnalisé tel quel. Repli sur le nom enregistré si aucune Séance n'est connue.
 */
export function routineDisplayName(routine: Pick<Routine, "name" | "nameGenerated" | "entries">, nameOf: (sessionId: string) => string | undefined): string {
  if (routine.nameGenerated !== true) return routine.name;
  const generated = generatedRoutineName(routine.entries.map((entry) => nameOf(entry.sessionId)));
  return generated !== "" ? generated : routine.name;
}

/*
 * [D-563 nom (Hermann, 23/11/2026) : clé de comparaison des noms de routine (`routineNameKey`, sans casse, accents ni espaces de
 * bord) et premier nom libre « Tabata (2) », « Tabata (3) »… (`firstFreeRoutineName`) — remplacé par D-695 (Hermann, 13/12/2026) :
 * « Noms des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux routines dupliquées. » ; fonctions retirées, sans
 * autre usage.]
 */

export type RoutineValidationIssue =
  | "NO_CONTENT"
  | "INVALID_DATE"
  | "INVALID_TIME"
  | "INVALID_MULTIPLIER"
  | "NO_WEEKDAY"
  | "INVALID_END"
  | "END_BEFORE_START"
  | "INVALID_FREQUENCY"
  | "INVALID_REMINDER"
  /** Création dans le passé (Hermann, 23/12/2026) : début avant aujourd'hui, ou aucun créneau à venir. */
  | "IN_PAST"
  | "NAME_REQUIRED";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isLocalDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isLocalTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

export function isValidFrequency(frequency: ContentFrequency): boolean {
  const { x, n, positions } = frequency;
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(x) || x < 1 || x > n) return false;
  if (positions.length !== x) return false;
  const unique = new Set(positions);
  return unique.size === positions.length && positions.every((position) => Number.isInteger(position) && position >= 1 && position <= n);
}

/** CE-UI-05 §14 : validations à l'enregistrement. Liste vide = brouillon enregistrable. */
export function validateRoutineDraft(draft: RoutineDraft): readonly RoutineValidationIssue[] {
  const issues: RoutineValidationIssue[] = [];
  if (draft.entries.length === 0) issues.push("NO_CONTENT");
  if (draft.name.trim() === "") issues.push("NAME_REQUIRED");
  if (!isLocalDate(draft.startDate)) issues.push("INVALID_DATE");
  if (!isLocalTime(draft.time)) issues.push("INVALID_TIME");
  if (draft.entries.some((entry) => !isValidFrequency(entry.frequency))) issues.push("INVALID_FREQUENCY");
  const reminder = draft.reminderMinutes ?? null;
  if (reminder !== null && (!Number.isInteger(reminder) || reminder < 1 || reminder > REMINDER_MAX_MINUTES)) issues.push("INVALID_REMINDER");
  const repetition = draft.repetition;
  if (repetition !== null) {
    const [min, max] = repetition.unit === "WEEK" ? [WEEK_MULTIPLIER_MIN, WEEK_MULTIPLIER_MAX] : [DAY_MULTIPLIER_MIN, DAY_MULTIPLIER_MAX];
    if (!Number.isInteger(repetition.every) || repetition.every < min || repetition.every > max) {
      issues.push("INVALID_MULTIPLIER");
    }
    if (repetition.unit === "WEEK" && repetition.weekdays.length === 0) issues.push("NO_WEEKDAY");
    if (repetition.end.kind === "UNTIL") {
      if (!isLocalDate(repetition.end.date)) issues.push("INVALID_END");
      else if (isLocalDate(draft.startDate) && repetition.end.date < draft.startDate) issues.push("END_BEFORE_START");
    } else if (
      !Number.isInteger(repetition.end.count) ||
      repetition.end.count < 1 ||
      (repetition.end.unit !== undefined && repetition.end.unit !== "WEEK" && repetition.end.unit !== "DAY" && repetition.end.unit !== "MONTH")
    ) {
      issues.push("INVALID_END");
    }
  }
  return issues;
}

// ——— Arithmétique de dates civiles locales ———

export function parseLocalDate(value: LocalDate): Date {
  const match = DATE_PATTERN.exec(value);
  if (match === null) throw new Error(`Date locale invalide : ${value}`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatLocalDate(date: Date): LocalDate {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(value: LocalDate, days: number): LocalDate {
  const date = parseLocalDate(value);
  // Construction par composantes civiles : un changement d'heure ne décale jamais la date.
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

/** Lundi = 1 … dimanche = 7. */
export function weekdayOf(value: LocalDate): Weekday {
  const day = parseLocalDate(value).getDay();
  return (day === 0 ? 7 : day) as Weekday;
}

/** Lundi de la semaine contenant `value`. */
export function mondayOf(value: LocalDate): LocalDate {
  return addDays(value, 1 - weekdayOf(value));
}

/** Nombre de jours civils de `from` à `to` (négatif si `to` précède). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  const a = parseLocalDate(from);
  const b = parseLocalDate(to);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
}

export function occurrenceKey(date: LocalDate, time: LocalTime): string {
  return `${date}T${time}`;
}

/** Instant local d'une occurrence (fuseau de l'appareil). */
export function occurrenceInstant(date: LocalDate, time: LocalTime): Date {
  const day = parseLocalDate(date);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
}

