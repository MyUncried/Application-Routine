import { normalizeSearchText } from "@/domain/activities/movementSuggestion";
import { groupOccurrenceExecutions, occurrenceExecutionKey, occurrenceExecutionStatus, type OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import { isRoutineActiveAt, periodOccurrences, routineOccurrences, type IsOccurrenceStarted } from "@/domain/planning/occurrences";
import { endDateForCount, forEndUnit, generatedRoutineName, routineDisplayName, occurrenceInstant, parseLocalDate, type LocalDate, type Routine } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { phaseColor, phaseDeepColor } from "@/domain/programs/phaseThemes";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { duringLabel, formatRecurrence } from "@/features/planning/planningSummary";
import { matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import { matchesSessionQuery } from "@/features/sessions/sessionCatalogueContext";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";

/**
 * Journal des routines (D-535, DSF Journal du 19/11/2026) — lecture seule des Routines existantes : aucune donnée
 * nouvelle dans le domaine ni dans la persistance.
 */
const t = strings.planning;

/** « 26 nov. » (mois abrégé, sans année). */
function shortDayMonth(date: Date): string {
  return fillTemplate(t.dates.dayMonth, { day: String(date.getDate()), month: t.monthsShort[date.getMonth()]! });
}

/** Dernière date que la Routine peut produire (« jusqu'au », « pendant N semaines » ou « N jours », ou le jour unique). */
export function routineLastDate(routine: Routine): LocalDate {
  const repetition = routine.repetition;
  if (repetition === null) return routine.startDate;
  if (repetition.end.kind === "UNTIL") return repetition.end.date;
  return endDateForCount(forEndUnit(repetition), routine.startDate, repetition.end.count);
}

/**
 * D-540 (Hermann, 20/11/2026) : « Active » — au moins un créneau à venir ou rattrapable, même si la date de fin est passée ;
 * « Terminée » sinon. État calculé (`isRoutineActiveAt`). [D-535 : « au moins une occurrence en cours ou à venir (aujourd'hui
 * compris) » — remplacé.]
 */
export function isRoutineActive(routine: Routine, now: Date, isStarted?: IsOccurrenceStarted): boolean {
  return isRoutineActiveAt(routine, now, isStarted);
}

export function journalCounts(routines: readonly Routine[], isActive: (routine: Routine) => boolean): { readonly active: number; readonly finished: number } {
  const active = routines.filter(isActive).length;
  return { active, finished: routines.length - active };
}

/**
 * D-695 (Hermann, 13/12/2026) : « Tri par défaut : date de début, la plus récente en haut. » [DSF § 4 : date de création /
 * modification, la plus récente en haut — remplacé.] À date de début égale : la plus récemment créée d'abord. [Départage :
 * interprétation technique, à confirmer.]
 */
export function sortJournal(routines: readonly Routine[]): Routine[] {
  const newestFirst = (a: string, b: string) => (a === b ? 0 : a < b ? 1 : -1);
  return [...routines].sort((a, b) => newestFirst(a.startDate, b.startDate) || newestFirst(a.createdAt, b.createdAt));
}

/** Date de création (cadre de la carte) : « 12 nov. » et « 2026 ». */
export function creationDateParts(createdAt: string): { readonly day: string; readonly year: string } | null {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return { day: shortDayMonth(date), year: String(date.getFullYear()) };
}

/** « 28 déc. » ; l'année s'ajoute quand elle diffère de celle d'aujourd'hui. D-714 : aussi pour les mentions de l'Agenda. */
export function shortDate(day: LocalDate, today: LocalDate): string {
  const date = parseLocalDate(day);
  if (day.slice(0, 4) === today.slice(0, 4)) return shortDayMonth(date);
  return fillTemplate(t.dates.dayMonthYear, { day: String(date.getDate()), month: t.monthsShort[date.getMonth()]!, year: String(date.getFullYear()) });
}

/**
 * D-695 (Hermann, 13/12/2026) : colonne gauche de la carte — « la date de début et, dessous, « au » + la date de fin. L'année
 * n'apparaît que si elle diffère de l'année en cours. « sans fin » si la routine n'a pas de date de fin. La date de création ne
 * s'affiche plus. » [Date de création et année (`creationDateParts`) — remplacé dans le Journal.]
 * [Interprétations techniques, à confirmer : toute routine du modèle est bornée (« jusqu'au » ou « pendant N ») ; sa fin est la
 * dernière date qu'elle peut produire (`routineLastDate`) ; un créneau unique (sans répétition) finit le jour de son début
 * (« au 15 déc. ») ; « sans fin » n'est rendu que pour une répétition sans borne lisible, qui n'existe pas aujourd'hui.]
 */
export function journalDateColumn(routine: Routine, today: LocalDate): { readonly start: string; readonly endPrefix: string; readonly end: string } {
  // Recette du 14/12/2026 (Hermann, capture : « Pas d'année ») : jour + mois abrégé seulement, comme Figma (« 11 janv. »).
  // [« L'année n'apparaît que si elle diffère de l'année en cours » — remplacé.]
  void today;
  const start = dayMonth(routine.startDate);
  const repetition = routine.repetition;
  const bounded = repetition === null || repetition.end.kind === "UNTIL" || Number.isFinite(repetition.end.count);
  // D-695 (Hermann, 14/12/2026) : « « au » en 10 suivi de la date de fin en 12 Regular gris » — préfixe et date séparés ;
  // « sans fin » sans préfixe. [« au 15 déc. » en un seul texte — remplacé.]
  if (!bounded) return { start, endPrefix: "", end: t.journal.endless };
  return { start, endPrefix: t.journal.endPrefix, end: dayMonth(routineLastDate(routine)) };
}

/**
 * D-695 (Hermann, 14/12/2026) : ligne 3 — « la fréquence en toutes lettres (« Tous les jours », « Tous les 2 jours », « 3 fois par
 * semaine », « Toutes les 2 semaines », « 1 fois par mois ») ». [13/12/2026 : à droite de la ligne 2, « Tous les N j »,
 * « N×/sem. », « k×/N sem. » — remplacé.] Interprétations techniques, à confirmer :
 * - unité Jour, tous les jours : « Tous les jours » ; tous les N jours : « Tous les N jours » ;
 * - unité Semaine, chaque semaine : « k fois par semaine » (k jours retenus), « Tous les jours » quand les 7 jours le sont ;
 * - unité Semaine, toutes les N semaines (N > 1) : « Toutes les N semaines » pour un seul jour retenu, « k fois toutes les N
 *   semaines » pour k jours ;
 * - créneau unique (sans répétition) : « Une seule fois » (libellé existant du Journal) ;
 * - « 1 fois par mois » : aucune source — l'unité Mois est retirée du modèle (D-526) ; jamais rendu.
 */
export function journalRepetitionLabel(routine: Routine): string {
  const repetition = routine.repetition;
  if (repetition === null) return t.journal.once;
  if (repetition.unit === "DAY") {
    return repetition.every <= 1 ? t.journal.repeatDaily : fillTemplate(t.journal.repeatEveryDays, { count: String(repetition.every) });
  }
  const count = Math.max(1, new Set(repetition.weekdays).size);
  if (repetition.every <= 1) {
    if (count >= 7) return t.journal.repeatDaily;
    return count === 1 ? t.journal.repeatOncePerWeek : fillTemplate(t.journal.repeatPerWeek, { count: String(count) });
  }
  const weeks = String(repetition.every);
  return count === 1 ? fillTemplate(t.journal.repeatEveryWeeks, { weeks }) : fillTemplate(t.journal.repeatPerWeeks, { count: String(count), weeks });
}

/** D-695 (Hermann, 14/12/2026) : groupe de la vue Routines — un programme, ou « Sans programme » (`program` à `null`). */
export type JournalGroup = { readonly key: string; readonly program: Program | null; readonly routines: readonly Routine[] };

/** Clé du groupe « Sans programme ». */
export const JOURNAL_NO_PROGRAM_GROUP = "no-program";

/**
 * D-695 (Hermann, 14/12/2026) : « Grouper les routines par programme. […] Le groupe « Sans programme » vient en dernier […]. Les
 * programmes sont rangés par date de début, la plus récente en premier. Un groupe vide n'est pas affiché. » ; « Dans chaque
 * groupe, les routines sont triées par date de début, la plus récente en haut » (`sortJournal`). Les groupes sont construits sur
 * les routines déjà retenues (recherche, filtres, Actives / Terminées) : un programme sans routine retenue n'a pas de groupe.
 * [Interprétations techniques, à confirmer : une routine rattachée à un programme introuvable (supprimé, non chargé) va dans
 * « Sans programme » ; à date de début égale, le programme le plus récemment créé d'abord.]
 * [13/12/2026 : liste unique triée par date de début, programme dans une pastille sur la carte — remplacé.]
 */
export function groupJournalByProgram(routines: readonly Routine[], programs: ReadonlyMap<string, Program>): JournalGroup[] {
  const byProgram = new Map<string, Routine[]>();
  const orphans: Routine[] = [];
  for (const routine of routines) {
    const program = routine.programId === undefined || routine.programId === null ? undefined : programs.get(routine.programId);
    if (program === undefined) {
      orphans.push(routine);
      continue;
    }
    const list = byProgram.get(program.id);
    if (list === undefined) byProgram.set(program.id, [routine]);
    else list.push(routine);
  }
  const newestFirst = (a: string, b: string) => (a === b ? 0 : a < b ? 1 : -1);
  const groups: JournalGroup[] = [...byProgram.entries()]
    .map(([id, list]) => ({ key: id, program: programs.get(id)!, routines: sortJournal(list) }))
    .sort((a, b) => newestFirst(a.program!.startDate, b.program!.startDate) || newestFirst(a.program!.createdAt, b.program!.createdAt));
  if (orphans.length > 0) groups.push({ key: JOURNAL_NO_PROGRAM_GROUP, program: null, routines: sortJournal(orphans) });
  return groups;
}

/** D-695 (Hermann, 14/12/2026) : pastille de l'en-tête de groupe — « la couleur 1 du thème du programme » (D-694). */
export function journalGroupColor(program: Pick<Program, "phaseTheme">): string {
  return phaseColor(program.phaseTheme, 0);
}

/** D-638 (Hermann, 14/12/2026) : teinte foncée du programme — barres de la bande et traits épais des cartes (`phaseDeepColor` de la couleur 1). */
export function journalGroupDeepColor(program: Pick<Program, "phaseTheme">): string {
  return phaseDeepColor(journalGroupColor(program));
}

/**
 * D-695 (Hermann, 13/12/2026) : barre d'avancement — « Part remplie = créneaux complétés / créneaux planifiés de la routine. Les
 * partiels, arrêtés, supprimés et expirés ne comptent pas » ; vide tant qu'aucun créneau n'est complété. D-695 (Hermann,
 * 14/12/2026) : même règle pour la jauge de la colonne gauche. [Barre sur la largeur de la carte — remplacé.]
 * - planifiés : créneaux de la routine, passés et à venir (`routineOccurrences`), traces de créneaux supprimés exclues ;
 * - complétés : créneaux au statut « Complétée » (`occurrenceExecutionStatus` : chaque séance jouée menée à son terme, la
 *   dernière Exécution de chaque rang faisant foi).
 * [Interprétations techniques, à confirmer : un créneau supprimé ne compte ni au numérateur ni au dénominateur ; un créneau
 * partiel, arrêté ou expiré reste au dénominateur.]
 */
export function routineProgress(
  routine: Routine,
  executions: readonly OccurrenceExecution[],
  isStarted?: IsOccurrenceStarted,
): { readonly completed: number; readonly planned: number; readonly ratio: number } {
  const occurrences = routineOccurrences(routine, isStarted);
  const groups = groupOccurrenceExecutions(executions.filter((execution) => execution.routineId === routine.id));
  const completed = occurrences.filter(
    (occurrence) => occurrenceExecutionStatus(occurrence.contents.length, groups.get(occurrenceExecutionKey(routine.id, occurrence.key)) ?? []) === "COMPLETED",
  ).length;
  const planned = occurrences.length;
  return { completed, planned, ratio: planned === 0 ? 0 : Math.min(1, completed / planned) };
}

/**
 * D-695 (Hermann, 13/12/2026) : ligne 3 — « la liste des exercices dans l'ordre (de toutes les séances pour un parcours) » :
 * noms des mouvements de chaque séance (`movementNames`), dans l'ordre des séances de la routine. [Interprétation technique, à
 * confirmer : un exercice déjà cité par une séance précédente du parcours n'est pas répété.] [Zones corporelles (ligne 2) et
 * « N créneaux, du … au … » (ligne 3, `journalSlotsLine`) — retirées de la carte.] D-695 (Hermann, 14/12/2026) : ligne 2, « séparés
 * par « · » et tronquée par « + », 12 Regular gris, sans symbole » (inchangé).
 * [D-695 du 13/12/2026 : pastille du programme (couleur 1 du thème, « Sans programme » en gris) sur la ligne 2 de la carte
 * (`journalProgramPill`) — remplacé le 14/12/2026 par le regroupement par programme (`groupJournalByProgram`).]
 */
export function journalExerciseNames(sessions: readonly Pick<SessionCatalogueProjection, "movementNames">[]): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const session of sessions) {
    for (const name of session.movementNames) {
      const key = normalizeSearchText(name);
      if (key === "" || seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
  }
  return names;
}

/** Occurrences à venir (instant ≥ `now`) de la routine, retraits exclus. */
export function upcomingOccurrenceCount(routine: Routine, today: LocalDate, now: Date): number {
  const last = routineLastDate(routine);
  if (last < today) return 0;
  return periodOccurrences([routine], today, last).filter((occurrence) => occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now.getTime()).length;
}

/** Créneaux de la routine, passés et à venir, retraits exclus (message de suppression du Journal, constat D du 20/11/2026). */
export function routineSlotCount(routine: Routine): number {
  return periodOccurrences([routine], routine.startDate, routineLastDate(routine)).length;
}

/** « 26 nov. », sans année. */
function dayMonth(day: LocalDate): string {
  return shortDayMonth(parseLocalDate(day));
}

/**
 * Ligne 3 de la carte (recette du 20/11/2026, r20-j-deploye — Hermann : « Replacer le terme occurrences par créneau
 * "N créneaux, du X mois au Y mois" et c'est tout, pas de date de début ni d'année, et "Aucun créneau à venir" s'il n'y
 * en n'a pas ») : créneaux à venir, du premier au dernier. [Interprétation technique : « du … au … » borne les créneaux à
 * venir ; un seul créneau : « 1 créneau, le 26 nov. ».]
 */
export function journalSlotsLine(routine: Routine, today: LocalDate, now: Date, isStarted?: IsOccurrenceStarted): string {
  const last = routineLastDate(routine);
  // Recette du 22/11/2026 (constat c — Hermann : « cela doit faire mention des occurrences planifiées ») : un créneau à venir déjà
  // exécuté (séance faite en avance) n'est pas compté.
  const upcoming =
    last < today
      ? []
      : periodOccurrences([routine], today, last, isStarted).filter(
          (occurrence) => !occurrence.started && occurrenceInstant(occurrence.date, occurrence.time).getTime() >= now.getTime(),
        );
  if (upcoming.length === 0) return t.journal.slotsNone;
  if (upcoming.length === 1) return fillTemplate(t.journal.slotsOne, { date: dayMonth(upcoming[0]!.date) });
  return fillTemplate(t.journal.slotsMany, {
    count: String(upcoming.length),
    start: dayMonth(upcoming[0]!.date),
    end: dayMonth(upcoming[upcoming.length - 1]!.date),
  });
}

/**
 * Information du déployé (recette du 19/11/2026 au soir, constat E) : « 12 occurrences à venir · du 3 nov. au 28 déc. » ;
 * créneau unique : « … · le 18 nov. ».
 */
export function journalInfoLine(routine: Routine, today: LocalDate, now: Date): string {
  const count = upcomingOccurrenceCount(routine, today, now);
  const upcoming = count === 0 ? t.journal.upcomingNone : count === 1 ? t.journal.upcomingOne : fillTemplate(t.journal.upcomingMany, { count: String(count) });
  const last = routineLastDate(routine);
  const dates =
    last === routine.startDate
      ? fillTemplate(t.journal.single, { date: shortDate(routine.startDate, today) })
      : fillTemplate(t.journal.period, { start: shortDate(routine.startDate, today), end: shortDate(last, today) });
  return `${upcoming} · ${dates}`;
}

/**
 * Ligne 3 de la carte (DSF Journal § 3 ; Figma « Calendrier — Journal — MVP ») : « Chaque lundi et jeudi · jusqu'au
 * 28 déc. », « Tous les jours · jusqu'au 30 nov. », « Une seule fois · le 18 nov. » ; borne « pendant » :
 * « … · pendant 6 semaines ».
 */
export function journalRecurrenceLine(routine: Routine, today: LocalDate): string {
  const repetition = routine.repetition;
  if (repetition === null) return `${t.journal.once} · ${t.journal.on} ${shortDate(routine.startDate, today)}`;
  const end =
    repetition.end.kind === "UNTIL"
      ? `${t.journal.until} ${shortDate(repetition.end.date, today)}`
      : duringLabel(forEndUnit(repetition), repetition.end.count);
  return `${formatRecurrence(routine)} · ${end}`;
}

/**
 * D-553 (21/11/2026) : nom de Routine affiché (Journal, filtre de l'Agenda, ligne « Ⓟ » d'un parcours) — nom généré recalculé
 * depuis les Séances (`sessions` : projections connues), nom personnalisé tel quel ; repli sur les noms reliés par « + ».
 * [Routine sans nom : séances séparées par des virgules — remplacé.]
 */
export function routineTitle(routine: Routine, sessions: readonly SessionCatalogueProjection[]): string {
  const byId = new Map(sessions.map((session) => [session.id, session.name]));
  const name = routineDisplayName(routine, (sessionId) => byId.get(sessionId));
  return name.trim() !== "" ? name : generatedRoutineName(sessions.map((session) => session.name));
}

/**
 * Recette du 14/12/2026 (Hermann, Routines : « le nom de la routine ne doit pas être rappelé lorsqu'il est identique à celui
 * affiché sur la carte ») : nom d'une séance de la zone dépliée identique au nom de la carte (`routineTitle`) — espaces de bord
 * ignorés, casse et accents comptés (« identique »).
 */
export function isSameJournalName(sessionName: string, cardName: string): boolean {
  // Recette du 14/12/2026 (Hermann, 14 h, constat c, signalé de nouveau : « le nom de la séance ne doit pas être rappelé sur la zone
  // dépliée lorsqu'il est identique à celui affiché sur la carte ») : identique à l'œil — même forme Unicode (accents composés ou
  // non), espaces consécutifs ou insécables réduits à un. [Comparaison des seuls espaces de bord — complétée.]
  const visible = (value: string) => value.normalize("NFC").replace(/\s+/gu, " ").trim();
  // Recette du 14/12/2026, 17 h (constat c, 3e signalement) — cause relevée dans le journal de l'iPhone : routine dupliquée avant
  // D-695, nom enregistré « … contraction (2) » (suffixe ajouté par l'ancienne règle D-563, retiré par D-695 : « Retire le « (2) »
  // ajouté aux routines dupliquées »), coupé sur la carte avant le suffixe. Le suffixe « (N) » de la carte est ignoré.
  const card = visible(cardName).replace(/ \(\d+\)$/u, "");
  return visible(sessionName) === visible(cardName) || visible(sessionName) === card;
}

/** Recherche : nom de la routine, ou nom d'une de ses séances ou de leurs exercices (même règle que le Catalogue). */
export function matchesJournalQuery(routine: Routine, sessions: readonly SessionCatalogueProjection[], query: string): boolean {
  const needle = normalizeSearchText(query);
  if (needle.length === 0) return true;
  if (normalizeSearchText(routine.name).includes(needle)) return true;
  return sessions.some((session) => matchesSessionQuery(session, query));
}

/**
 * Filtres (DSF Journal § 4) : ceux du Catalogue des séances, réutilisés tels quels — une routine est retenue quand l'une
 * de ses séances l'est. [À CLARIFIER (D-535) : l'écran de filtre du Journal n'est pas dessiné ; « spécialité » et
 * « programme » n'existent pas dans le modèle.]
 */
export function matchesJournalFilters(sessions: readonly SessionCatalogueProjection[], filters: SessionCatalogueFilters): boolean {
  return sessions.some((session) => matchesSessionFilters(session, filters));
}

/**
 * Filtres du Journal hors statut, sur les séances de la routine, quel que soit le statut des séances (D-540 : au Journal, le
 * statut porte sur la routine). Aucun critère choisi : toute routine est retenue. Format (Hermann, 27/12/2026, « A ») : une routine est
 * retenue quand l'une de ses séances a un mouvement joué dans un format choisi (`movementFormats`, `matchesMovementFormats`).
 */
export function matchesRoutineSessionFilters(sessions: readonly SessionCatalogueProjection[], filters: SessionCatalogueFilters): boolean {
  const criteria = filters.categoryIds.size + filters.bodyZoneIds.size + filters.labelIds.size + filters.formats.size + (filters.movementFormats?.size ?? 0);
  if (criteria === 0) return true;
  return matchesJournalFilters(sessions, { ...filters, statuses: new Set(["ACTIVE", "ARCHIVED"]) });
}

/**
 * D-540 (20/11/2026) : liste par défaut du Journal = routines actives ; le statut « Terminées » du filtre (valeur `ARCHIVED`
 * de la feuille partagée) montre les terminées ; les deux statuts, toutes. [D-537 : routine archivée visible avec
 * « Archivées » seulement — remplacé.]
 */
export function isJournalRoutineVisible(active: boolean, sessions: readonly SessionCatalogueProjection[], filters: SessionCatalogueFilters): boolean {
  const statuses = filters.statuses.size === 0 ? new Set(["ACTIVE"]) : filters.statuses;
  if (!statuses.has(active ? "ACTIVE" : "ARCHIVED")) return false;
  return matchesRoutineSessionFilters(sessions, filters);
}
