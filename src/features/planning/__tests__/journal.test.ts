import { describe, expect, it } from "@jest/globals";

import { addDays as addDaysTo, EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { OccurrenceExecution } from "@/domain/planning/occurrenceExecutions";
import type { Program } from "@/domain/programs/Program";
import {
  creationDateParts,
  isJournalRoutineVisible,
  isRoutineActive,
  groupJournalByProgram,
  JOURNAL_NO_PROGRAM_GROUP,
  journalCounts,
  journalDateColumn,
  journalExerciseNames,
  journalGroupColor,
  journalRecurrenceLine,
  journalRepetitionLabel,
  journalSlotsLine,
  matchesJournalFilters,
  matchesRoutineSessionFilters,
  routineLastDate,
  routineProgress,
  sortJournal,
  isSameJournalName,
} from "@/features/planning/journal";
import { EMPTY_SESSION_FILTERS } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";

/** Journal des routines (D-535, DSF Journal § 3 et § 4) : compteurs, tri, ligne de récurrence, filtres. */
const TODAY = "2026-11-19"; // jeudi

const routine = (patch: Partial<Routine>): Routine => ({
  id: "r",
  name: "Genou",
  startDate: "2026-11-02",
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: "2026-12-28" } },
  entries: [{ id: "e", sessionId: "s", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "2026-11-12T09:00:00.000Z",
  updatedAt: "2026-11-12T09:00:00.000Z",
  ...patch,
});

describe("Journal — compteurs Actives / Terminées", () => {
  it("D-540 : active — un créneau à venir ou rattrapable, même date de fin passée ; terminée sinon", () => {
    const now = new Date(2026, 10, 19, 12, 0);
    const started = () => true;
    expect(isRoutineActive(routine({}), now)).toBe(true);
    // Date de fin passée, dernier créneau (lundi 16) non commencé : rattrapable 10 jours → active.
    expect(isRoutineActive(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2026-11-18" } } }), now)).toBe(true);
    // … le même, commencé : plus rien à faire → terminée.
    expect(isRoutineActive(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2026-11-18" } } }), now, started)).toBe(false);
    // Créneau unique d'aujourd'hui : à venir.
    expect(isRoutineActive(routine({ repetition: null, startDate: TODAY }), now)).toBe(true);
    // Créneau unique d'il y a 18 jours, jamais fait : expiré (10 jours) → terminée.
    expect(isRoutineActive(routine({ repetition: null, startDate: "2026-11-01" }), now)).toBe(false);
    // Fin future, mais la seule occurrence restante a été retirée : terminée.
    expect(isRoutineActive(routine({ repetition: null, startDate: "2026-11-20", exclusions: ["2026-11-20T08:00"] }), now)).toBe(false);
    // « pendant N semaines » : borne comptée en semaines.
    expect(routineLastDate(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "FOR", count: 2 } } }))).toBe("2026-11-15");
    // « pendant N jours » : N jours depuis « Début le » compris.
    expect(routineLastDate(routine({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "FOR", count: 10 } } }))).toBe(addDaysTo(routine({}).startDate, 9));
    // Recette du 14/12/2026 (Hermann, Fin : « Pendant doit proposer l'unité jours aussi ») : unité propre à la borne « pendant ».
    expect(routineLastDate(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "FOR", count: 10, unit: "DAY" } } }))).toBe(addDaysTo(routine({}).startDate, 9));
    const list = [routine({}), routine({ id: "old", repetition: null, startDate: "2026-11-01" })];
    expect(journalCounts(list, (item) => isRoutineActive(item, now))).toEqual({ active: 1, finished: 1 });
  });
});

describe("D-540 — filtre « Actives » / « Terminées » du Journal", () => {
  it("par défaut, actives seules ; « Terminées » (ARCHIVED) les terminées ; les deux, toutes ; statut des séances ignoré", () => {
    expect(isJournalRoutineVisible(true, [], EMPTY_SESSION_FILTERS)).toBe(true);
    expect(isJournalRoutineVisible(false, [], EMPTY_SESSION_FILTERS)).toBe(false);
    const finished = { ...EMPTY_SESSION_FILTERS, statuses: new Set(["ARCHIVED" as const]) };
    expect(isJournalRoutineVisible(false, [], finished)).toBe(true);
    expect(isJournalRoutineVisible(true, [], finished)).toBe(false);
    const both = { ...EMPTY_SESSION_FILTERS, statuses: new Set(["ACTIVE" as const, "ARCHIVED" as const]) };
    expect(isJournalRoutineVisible(false, [], both) && isJournalRoutineVisible(true, [], both)).toBe(true);
  });
});

describe("Journal — tri et carte", () => {
  // D-695 (Hermann, 13/12/2026) : « Tri par défaut : date de début, la plus récente en haut. » [Création / modification —
  // remplacé.] À date de début égale : la plus récemment créée d'abord (interprétation technique).
  it("tri par défaut : date de début la plus récente en haut, quelles que soient création et modification", () => {
    const modified = routine({ id: "a", startDate: "2026-11-02", createdAt: "2026-10-20T08:00:00.000Z", updatedAt: "2026-12-15T08:00:00.000Z" });
    const latest = routine({ id: "b", startDate: "2027-01-04", createdAt: "2026-10-01T08:00:00.000Z", updatedAt: "2026-10-01T08:00:00.000Z" });
    const earliest = routine({ id: "c", startDate: "2026-09-01", createdAt: "2026-11-30T08:00:00.000Z", updatedAt: "2026-11-30T08:00:00.000Z" });
    const sameStartNewer = routine({ id: "d", startDate: "2026-11-02", createdAt: "2026-11-01T08:00:00.000Z", updatedAt: "2026-11-01T08:00:00.000Z" });
    expect(sortJournal([earliest, modified, latest, sameStartNewer]).map((item) => item.id)).toEqual(["b", "d", "a", "c"]);
  });

  // D-695 (Hermann, 14/12/2026) : « « au » en 10 suivi de la date de fin en 12 » — préfixe et date séparés.
  it("D-695 — colonne gauche : date de début, « au » + date de fin ; jamais d'année (recette du 14/12/2026, « Pas d'année »)", () => {
    expect(journalDateColumn(routine({}), TODAY)).toEqual({ start: "2 nov.", endPrefix: "au", end: "28 déc." });
    expect(journalDateColumn(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2027-02-01" } } }), TODAY)).toEqual({
      start: "2 nov.",
      endPrefix: "au",
      end: "1 févr.",
    });
    expect(journalDateColumn(routine({ startDate: "2025-12-29", repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "FOR", count: 5 } } }), TODAY)).toEqual({
      start: "29 déc.",
      endPrefix: "au",
      end: "2 janv.",
    });
    // Créneau unique : fin = début (interprétation technique).
    expect(journalDateColumn(routine({ repetition: null, startDate: "2026-12-15" }), TODAY)).toEqual({ start: "15 déc.", endPrefix: "au", end: "15 déc." });
    // Répétition sans borne lisible (absente du modèle aujourd'hui) : « sans fin », sans « au ».
    expect(journalDateColumn(routine({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "FOR", count: Number.POSITIVE_INFINITY } } }), TODAY)).toEqual({
      start: "2 nov.",
      endPrefix: "",
      end: "sans fin",
    });
  });

  // D-695 (Hermann, 14/12/2026) : fréquence en toutes lettres. [« Tous les N j », « k×/sem. », « k×/N sem. » — remplacé.]
  it("D-695 — fréquence : Tous les jours, Tous les N jours, k fois par semaine, Toutes les N semaines, Une seule fois", () => {
    const day = (every: number) => routine({ repetition: { unit: "DAY", every, weekdays: [], end: { kind: "UNTIL", date: "2026-12-28" } } });
    const week = (every: number, weekdays: (1 | 2 | 3 | 4 | 5 | 6 | 7)[]) => routine({ repetition: { unit: "WEEK", every, weekdays, end: { kind: "UNTIL", date: "2026-12-28" } } });
    expect(journalRepetitionLabel(day(1))).toBe("Tous les jours");
    expect(journalRepetitionLabel(day(2))).toBe("Tous les 2 jours");
    expect(journalRepetitionLabel(week(1, [1, 3, 5]))).toBe("3 fois par semaine");
    expect(journalRepetitionLabel(week(1, [1]))).toBe("1 fois par semaine");
    expect(journalRepetitionLabel(week(1, [1, 2, 3, 4, 5, 6, 7]))).toBe("Tous les jours");
    expect(journalRepetitionLabel(week(2, [1]))).toBe("Toutes les 2 semaines");
    expect(journalRepetitionLabel(week(2, [1, 4]))).toBe("2 fois toutes les 2 semaines");
    expect(journalRepetitionLabel(routine({ repetition: null }))).toBe("Une seule fois");
  });

  it("D-695 — ligne 2 : exercices de toutes les séances dans l'ordre, sans doublon", () => {
    expect(journalExerciseNames([{ movementNames: ["Squat", "Burpee"] }, { movementNames: ["Pompes", "squat", "Gainage"] }])).toEqual(["Squat", "Burpee", "Pompes", "Gainage"]);
    expect(journalExerciseNames([])).toEqual([]);
  });

  // D-695 (Hermann, 14/12/2026) : groupes par programme. [Pastille du programme sur la carte (`journalProgramPill`) — remplacé.]
  it("D-695 — groupes : programmes par date de début (récent d'abord), « Sans programme » en dernier, groupe vide absent, tri interne", () => {
    const program = (id: string, startDate: string, createdAt = "2026-10-01T08:00:00.000Z"): Program => ({
      id,
      name: id.toUpperCase(),
      objective: null,
      startDate,
      endDate: "2027-03-01",
      endFixed: false,
      painTracking: false,
      phaseTheme: "OCEAN",
      durationUnit: null,
      terminatedAt: null,
      createdAt,
      updatedAt: createdAt,
    });
    const programs = new Map([
      ["old", program("old", "2026-09-15")],
      ["new", program("new", "2026-11-01")],
      ["empty", program("empty", "2026-12-01")],
    ]);
    const list = [
      routine({ id: "o1", programId: "old", startDate: "2026-09-20" }),
      routine({ id: "free1", programId: null, startDate: "2026-10-01" }),
      routine({ id: "n1", programId: "new", startDate: "2026-11-02" }),
      routine({ id: "o2", programId: "old", startDate: "2026-12-08" }),
      routine({ id: "gone", programId: "deleted", startDate: "2026-12-10" }),
      routine({ id: "free2", startDate: "2026-11-23" }),
    ];
    const groups = groupJournalByProgram(list, programs);
    expect(groups.map((group) => group.key)).toEqual(["new", "old", JOURNAL_NO_PROGRAM_GROUP]);
    expect(groups.map((group) => group.routines.map((item) => item.id))).toEqual([["n1"], ["o2", "o1"], ["gone", "free2", "free1"]]);
    expect(groups[2]!.program).toBeNull();
    // Sans routine non rattachée : pas de groupe « Sans programme » ; aucune routine : aucun groupe.
    expect(groupJournalByProgram([list[0]!], programs).map((group) => group.key)).toEqual(["old"]);
    expect(groupJournalByProgram([], programs)).toEqual([]);
    // À date de début égale : le programme le plus récemment créé d'abord (interprétation technique).
    const twins = new Map([
      ["a", program("a", "2026-11-01", "2026-10-01T08:00:00.000Z")],
      ["b", program("b", "2026-11-01", "2026-10-05T08:00:00.000Z")],
    ]);
    expect(groupJournalByProgram([routine({ id: "1", programId: "a" }), routine({ id: "2", programId: "b" })], twins).map((group) => group.key)).toEqual(["b", "a"]);
    // Pastille : couleur 1 du thème (D-694).
    expect(journalGroupColor({ phaseTheme: "OCEAN" })).toBe("#D3E6F5");
  });

  it("cadre : date de création « 12 nov. » et année ; date illisible : rien d'inventé", () => {
    expect(creationDateParts(new Date(2026, 10, 12, 10).toISOString())).toEqual({ day: "12 nov.", year: "2026" });
    expect(creationDateParts("")).toBeNull();
  });

  it("ligne 3 : récurrence et borne (Figma « Calendrier — Journal — MVP »)", () => {
    expect(journalRecurrenceLine(routine({}), TODAY)).toBe("Chaque lundi et jeudi · jusqu’au 28 déc.");
    expect(journalRecurrenceLine(routine({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2026-11-30" } } }), TODAY)).toBe("Tous les jours · jusqu’au 30 nov.");
    expect(journalRecurrenceLine(routine({ repetition: null, startDate: "2026-11-18" }), TODAY)).toBe("Une seule fois · le 18 nov.");
    expect(journalRecurrenceLine(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [2], end: { kind: "FOR", count: 6 } } }), TODAY)).toBe("Chaque mardi · pendant 6 semaines");
    expect(journalRecurrenceLine(routine({ repetition: { unit: "WEEK", every: 1, weekdays: [2], end: { kind: "FOR", count: 20, unit: "DAY" } } }), TODAY)).toBe("Chaque mardi · pendant 20 jours");
    expect(journalRecurrenceLine(routine({ repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "FOR", count: 10 } } }), TODAY)).toBe("Tous les jours · pendant 10 jours");
    expect(journalRecurrenceLine(routine({ repetition: null, startDate: "2027-01-05" }), TODAY)).toBe("Une seule fois · le 5 janv. 2027");
  });
});

describe("Journal — filtres (feuille du Catalogue des séances)", () => {
  const session = (patch: Partial<SessionCatalogueProjection>) => ({ id: "s", status: "ACTIVE", categories: [], bodyZoneIds: [], labelId: null, format: "FREE", ...patch }) as unknown as SessionCatalogueProjection;
  it("une routine est retenue quand l'une de ses séances l'est", () => {
    const cardio = session({ categories: [{ id: "cardio", name: "Cardio", color: "#000" }] });
    const genou = session({ bodyZoneIds: ["genou"] });
    const byCategory = { ...EMPTY_SESSION_FILTERS, categoryIds: new Set(["cardio"]) };
    expect(matchesJournalFilters([genou, cardio], byCategory)).toBe(true);
    expect(matchesJournalFilters([genou], byCategory)).toBe(false);
    expect(matchesJournalFilters([genou], { ...EMPTY_SESSION_FILTERS, bodyZoneIds: new Set(["genou"]) })).toBe(true);
  });
  // Hermann, 27/12/2026 (« A ») : Format réel — une routine est retenue quand l'une de ses séances a un mouvement joué dans un format choisi.
  it("Format : une routine est retenue quand un mouvement de l'une de ses séances est joué dans un format choisi", () => {
    const hiit = session({ movements: [{ key: "m", name: "m", volume: null, image: null, format: "HIIT" }] });
    const free = session({ movements: [{ key: "n", name: "n", volume: null, image: null, format: "FREE" }] });
    const byHiit = { ...EMPTY_SESSION_FILTERS, movementFormats: new Set(["HIIT"] as const) };
    expect(matchesRoutineSessionFilters([free, hiit], byHiit)).toBe(true);
    expect(matchesRoutineSessionFilters([free], byHiit)).toBe(false);
    expect(isJournalRoutineVisible(true, [free], byHiit)).toBe(false);
    expect(isJournalRoutineVisible(true, [hiit], byHiit)).toBe(true);
    expect(matchesRoutineSessionFilters([free], EMPTY_SESSION_FILTERS)).toBe(true);
  });
});

describe("Journal — ligne 3 de la carte : créneaux à venir (recette du 20/11/2026, r20-j-deploye)", () => {
  const now = new Date(2026, 10, 19, 9, 0); // jeudi 19 novembre, 9 h : le créneau de 8 h du jour est passé
  it("« N créneaux, du X au Y », sans année ni date de début de la routine", () => {
    // Lundis et jeudis du 23/11 au 28/12 : 23, 26, 30 nov. ; 3, 7, 10, 14, 17, 21, 24, 28 déc.
    expect(journalSlotsLine(routine({}), TODAY, now)).toBe("11 créneaux, du 23 nov. au 28 déc.");
  });
  it("un seul créneau : « 1 créneau, le X »", () => {
    expect(journalSlotsLine(routine({ repetition: null, startDate: "2027-01-04" }), TODAY, now)).toBe("1 créneau, le 4 janv.");
  });
  it("aucun créneau à venir", () => {
    expect(journalSlotsLine(routine({ repetition: null, startDate: TODAY }), TODAY, now)).toBe("Aucun créneau à venir");
  });
});

describe("D-695 — barre d'avancement : créneaux complétés / créneaux planifiés", () => {
  // Lundis et jeudis du 2 nov. au 28 déc. 2026 : 17 créneaux.
  const execution = (key: string, businessStatus: OccurrenceExecution["businessStatus"], patch: Partial<OccurrenceExecution> = {}): OccurrenceExecution => ({
    routineId: "r",
    occurrenceKey: `${key}T08:00`,
    rank: 1,
    executionId: `x-${key}-${patch.rank ?? 1}-${businessStatus}-${patch.startedAt ?? ""}`,
    sessionId: "s",
    startedAt: `${key}T08:05:00.000Z`,
    businessStatus,
    ...patch,
  });

  it("vide tant qu'aucun créneau n'est complété", () => {
    expect(routineProgress(routine({}), [])).toEqual({ completed: 0, planned: 17, ratio: 0 });
    expect(routineProgress(routine({ repetition: null, exclusions: ["2026-11-02T08:00"] }), [])).toEqual({ completed: 0, planned: 0, ratio: 0 });
  });

  it("seuls les créneaux complétés comptent ; partiels, arrêtés, non terminés et autres routines exclus", () => {
    const executions = [
      execution("2026-11-02", "COMPLETED"),
      execution("2026-11-05", "COMPLETED"),
      execution("2026-11-09", "PARTIAL"),
      execution("2026-11-12", "INTERRUPTED"),
      execution("2026-11-16", null),
      execution("2026-11-19", "COMPLETED", { routineId: "other" }),
    ];
    expect(routineProgress(routine({}), executions)).toEqual({ completed: 2, planned: 17, ratio: 2 / 17 });
  });

  it("créneau supprimé hors du compte ; séance rejouée : la dernière Exécution fait foi ; parcours : toutes les séances complétées", () => {
    // Retrait d'un créneau : 16 planifiés.
    const withExclusion = routine({ exclusions: ["2026-11-23T08:00"] });
    const replayed = [
      execution("2026-11-02", "PARTIAL", { startedAt: "2026-11-02T08:05:00.000Z" }),
      execution("2026-11-02", "COMPLETED", { startedAt: "2026-11-02T18:00:00.000Z" }),
      execution("2026-11-05", "COMPLETED", { startedAt: "2026-11-05T08:05:00.000Z" }),
      execution("2026-11-05", "INTERRUPTED", { startedAt: "2026-11-05T18:00:00.000Z" }),
    ];
    expect(routineProgress(withExclusion, replayed)).toEqual({ completed: 1, planned: 16, ratio: 1 / 16 });
    const parcours = routine({ entries: [{ id: "e1", sessionId: "s", frequency: EVERY_TIME }, { id: "e2", sessionId: "t", frequency: EVERY_TIME }] });
    const half = [execution("2026-11-02", "COMPLETED")];
    expect(routineProgress(parcours, half).completed).toBe(0);
    const both = [...half, execution("2026-11-02", "COMPLETED", { rank: 2, sessionId: "t" })];
    expect(routineProgress(parcours, both).completed).toBe(1);
  });
});

// Recette du 14/12/2026 (Hermann, Routines : « le nom de la routine ne doit pas être rappelé lorsqu'il est identique à celui affiché
// sur la carte »).
describe("isSameJournalName — suffixe « (2) » d'une ancienne duplication (recette du 14/12/2026, 17 h)", () => {
  it("nom de carte « … (2) » : identique à la séance ; un nom différent reste différent", () => {
    expect(isSameJournalName("30´´ Balancer genou puis 3x 15 contraction", "30´´ Balancer genou puis 3x 15 contraction (2)")).toBe(true);
    expect(isSameJournalName("Gainage", "Gainage (12)")).toBe(true);
    expect(isSameJournalName("Gainage (2)", "Gainage (2)")).toBe(true);
    expect(isSameJournalName("Gainage", "Gainage dos (2)")).toBe(false);
  });
});

describe("isSameJournalName", () => {
  it("identique au nom de la carte (espaces de bord ignorés) ; différent sinon, casse comprise", () => {
    expect(isSameJournalName("Alpha", "Alpha")).toBe(true);
    expect(isSameJournalName(" Alpha ", "Alpha")).toBe(true);
    expect(isSameJournalName("Alpha", "Genou")).toBe(false);
    expect(isSameJournalName("Alpha", "Alpha + Bravo")).toBe(false);
    expect(isSameJournalName("alpha", "Alpha")).toBe(false);
    // Constat c signalé de nouveau (14/12/2026, 14 h) : accents composés ou non, espaces consécutifs ou insécables.
    expect(isSameJournalName("Re\u0301e\u0301ducation  genou", "R\u00e9\u00e9ducation\u00a0genou")).toBe(true);
  });
});
