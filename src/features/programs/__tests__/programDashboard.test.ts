import { describe, expect, it } from "@jest/globals";

import type { Routine } from "@/domain/planning/Routine";
import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ProgramExecutionFeedback, ProgramPainReading } from "@/domain/programs/ProgramRepository";
import { periodDoneOf } from "@/features/planning/PlanningService";
import {
  adherenceTile,
  byDurationOrder,
  bySessionsOrder,
  completeTile,
  computeProgramDashboard,
  COUNT_AXIS_STEPS,
  dashboardAxis,
  DURATION_AXIS_STEPS,
  feelingTile,
  painTile,
  PERCENT_AXIS_STEPS,
  programTile,
  programWeekOf,
} from "@/features/programs/programDashboard";
import { at, DONE, NOW, r1, r2, r3, readsOf, SESSIONS, type Done } from "@/test-utils/programDashboardFixtures";

/**
 * Tableau de bord d'un programme (D-722, DSF du 28/12/2026 ; D-721 pour les séances manquées) — calculs chiffrés. Demande de Hermann
 * (27-28/12/2026) : « Calculs uniquement sur les séances exécutées (définition de séance réalisée de D-717) et les séances prévues ; aucune
 * estimation ». Une suite verte ne remplace pas la recette sur iPhone.
 *
 * Programme du lundi 5 au dimanche 25 août 2030 (3 semaines). Routine r1 : lundi, mercredi, vendredi à 8 h, « Mobilité genou » (9 séances) ;
 * routine r2 : mardi 6 août à 18 h, « Renfo » (1 séance). N = 10. Aujourd'hui : mercredi 14 août, midi (semaine 2).
 */

const dashboard = (routines: readonly Routine[], done: readonly Done[] = DONE, distances: ReadonlyMap<string, number> = new Map([["x3", 2_000_000_000]]), now = NOW) =>
  computeProgramDashboard({
    program: { startDate: "2030-08-05", endDate: "2030-08-25" },
    phases: [
      { name: "Phase 1", start: "2030-08-05", days: 7 },
      { name: "Phase 2", start: "2030-08-12", days: 14 },
    ],
    reads: readsOf(routines, done, distances),
    programId: "p1",
    sessions: SESSIONS,
    now,
  });

describe("Tableau de bord — séances réalisées, manquées, fin de programme (DSF § 3, D-717, D-721)", () => {
  it("3 réalisées (partielle comprise), 1 manquée (délai écoulé), 10 en fin de programme ; semaine 2 sur 3, phase 2/2", () => {
    const result = dashboard([r1, r2]);
    expect(result.counts).toEqual({ done: 3, missed: 1, total: 10, completed: 2 });
    expect([result.currentWeek, result.totalWeeks]).toEqual([2, 3]);
    expect(result.phase).toEqual({ index: 2, total: 2 });
    // Mercredi 14 à 8 h : délai jusqu'au vendredi 16 — pas encore manquée ; mardi 6 (dernier créneau de r2) : 10 jours de délai.
    expect(result.missed).toEqual([{ routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA", date: "2030-08-09", name: "Mobilité genou", lateDays: 5, durationSeconds: 2700 }]);
  });

  it("semaines du lundi au dimanche, S1 = semaine du début", () => {
    expect(programWeekOf("2030-08-07", "2030-08-05")).toBe(1);
    expect(programWeekOf("2030-08-07", "2030-08-11")).toBe(1);
    expect(programWeekOf("2030-08-07", "2030-08-12")).toBe(2);
  });
});

describe("Tableau de bord — Synthèse : cumul, semaine en cours et variation (DSF § 3)", () => {
  it("durée réalisée 2 h 15 ; cette semaine 60 min contre 75 min lundi-mercredi précédents : −20 % ; histogramme S1, S2", () => {
    const { duration } = dashboard([r1, r2]);
    expect(duration.total).toBe(8100);
    expect(duration.thisWeek).toBe(3600);
    expect(duration.variation).toBe(-20);
    expect(duration.weeks).toEqual([
      { week: 1, value: 4500, current: false },
      { week: 2, value: 3600, current: true },
    ]);
  });

  it("distance mesurée 2 km, semaine précédente à 0 : pas de % ; aucune distance mesurée : tuile absente", () => {
    const { distance } = dashboard([r1, r2]);
    expect(distance).toMatchObject({ total: 2_000_000_000, thisWeek: 2_000_000_000, variation: null });
    expect(dashboard([r1, r2], DONE, new Map()).distance).toBeNull();
  });
});

describe("Tableau de bord — Cumul à ce jour par catégorie et par zone (DSF § 4)", () => {
  it("Séances : réalisées / prévues et manquées par ligne ; une séance compte dans chacune de ses zones (non additif)", () => {
    const { cumul } = dashboard([r1, r2]);
    expect([...cumul.categories].sort(bySessionsOrder)).toEqual([
      { key: "c1", name: "Mobilité", planned: 9, done: 3, missed: 1, seconds: 8100 },
      { key: "c2", name: "Renforcement", planned: 1, done: 0, missed: 0, seconds: 0 },
    ]);
    expect([...cumul.zones].sort(bySessionsOrder).map((line) => [line.name, line.done, line.planned, line.missed])).toEqual([
      ["Genou", 3, 10, 1],
      ["Hanche", 3, 9, 1],
    ]);
  });

  it("Durée : temps réalisé par ligne, tri décroissant", () => {
    const { cumul } = dashboard([r1, r2]);
    expect([...cumul.categories].sort(byDurationOrder).map((line) => [line.name, line.seconds])).toEqual([
      ["Mobilité", 8100],
      ["Renforcement", 0],
    ]);
  });
});

describe("Tableau de bord — Évolution et Répartition (DSF § 6, § 7)", () => {
  it("Séances : réalisé cumulé 20 % puis 30 % de N ; prévu 40 / 70 / 100 % ; écart −3 séances (prévues à ce jour non réalisées)", () => {
    const { evolution } = dashboard([r1, r2]);
    expect(evolution.donePercent).toEqual([20, 30]);
    expect(evolution.plannedPercent).toEqual([40, 70, 100]);
    expect(evolution.gap).toBe(3);
  });

  it("Durée : temps cumulé 75 min puis 2 h 15 (unité commune des trois cartes, mêmes séances réalisées)", () => {
    const result = dashboard([r1, r2]);
    expect(result.evolution.cumulatedSeconds).toEqual([4500, 8100]);
    expect(result.distribution.CATEGORY.weeks[0]!.get("c1")).toEqual({ sessions: 2, seconds: 4500 });
    expect(result.distribution.CATEGORY.weeks[1]!.get("c1")).toEqual({ sessions: 1, seconds: 3600 });
    expect(result.distribution.ZONE.values.map((value) => [value.name, value.sessions, value.seconds])).toEqual([
      ["Genou", 3, 8100],
      ["Hanche", 3, 8100],
    ]);
    // Répartition sans les manquées : aucune valeur pour la catégorie Renforcement (rien de réalisé).
    expect(result.distribution.CATEGORY.values.map((value) => value.key)).toEqual(["c1"]);
  });

  it("bandes de phase en semaines du programme, phase en cours marquée", () => {
    expect(dashboard([r1, r2]).bands).toEqual([
      { name: "Phase 1", from: 0, to: 1, current: false },
      { name: "Phase 2", from: 1, to: 3, current: true },
    ]);
  });
});

describe("Axe des ordonnées — Hermann, 28/12/2026 : « Les Graphiques : il manque l'ordonnée du tableau »", () => {
  it("pas ronds, maximum arrondi au pas supérieur, 3 à 5 graduations depuis 0", () => {
    expect(dashboardAxis(100, 100, PERCENT_AXIS_STEPS)).toEqual({ max: 100, ticks: [0, 25, 50, 75, 100] });
    expect(dashboardAxis(3, 2, COUNT_AXIS_STEPS)).toEqual({ max: 3, ticks: [0, 1, 2, 3] });
    expect(dashboardAxis(5, 2, COUNT_AXIS_STEPS)).toEqual({ max: 6, ticks: [0, 2, 4, 6] });
    expect(dashboardAxis(75, 60, COUNT_AXIS_STEPS)).toEqual({ max: 80, ticks: [0, 20, 40, 60, 80] });
    expect(dashboardAxis(130, 60, COUNT_AXIS_STEPS)).toEqual({ max: 150, ticks: [0, 50, 100, 150] });
    expect(dashboardAxis(8100, 3600, DURATION_AXIS_STEPS)).toEqual({ max: 10800, ticks: [0, 3600, 7200, 10800] });
    expect(dashboardAxis(5400, 3600, DURATION_AXIS_STEPS)).toEqual({ max: 5400, ticks: [0, 1800, 3600, 5400] });
    expect(dashboardAxis(60 * 3600, 3600, DURATION_AXIS_STEPS)).toEqual({ max: 216000, ticks: [0, 72000, 144000, 216000] });
    for (const max of [0.4, 1, 7, 13, 99, 1234, 98765]) {
      const axis = dashboardAxis(max, 1, COUNT_AXIS_STEPS);
      expect(axis.ticks.length).toBeGreaterThanOrEqual(3);
      expect(axis.ticks.length).toBeLessThanOrEqual(5);
      expect(axis.max).toBeGreaterThanOrEqual(max);
      expect(axis.ticks[0]).toBe(0);
      expect(axis.ticks.at(-1)).toBe(axis.max);
    }
  });

  it("sans donnée (tout à 0, ou valeur non finie) : échelle minimale, jamais de maximum nul", () => {
    expect(dashboardAxis(0, 2, COUNT_AXIS_STEPS)).toEqual({ max: 2, ticks: [0, 1, 2] });
    expect(dashboardAxis(0, 60, COUNT_AXIS_STEPS)).toEqual({ max: 60, ticks: [0, 20, 40, 60] });
    expect(dashboardAxis(0, 3600, DURATION_AXIS_STEPS)).toEqual({ max: 3600, ticks: [0, 900, 1800, 2700, 3600] });
    expect(dashboardAxis(Number.NaN, 2, COUNT_AXIS_STEPS).max).toBe(2);
  });
});

describe("Tuile Programme — Hermann, 28/12/2026 : « il manque les quatre tuiles en haut de la page avec les indicateurs »", () => {
  it("séances réalisées sur N (D-717), en % arrondi ; N = 0 : 0 %", () => {
    expect(programTile({ done: 18, missed: 2, total: 36 })).toEqual({ percent: 50, done: 18, total: 36 });
    expect(programTile({ done: 1, missed: 0, total: 3 })).toEqual({ percent: 33, done: 1, total: 3 });
    expect(programTile({ done: 0, missed: 0, total: 0 })).toEqual({ percent: 0, done: 0, total: 0 });
    expect(programTile(dashboard([r1, r2]).counts)).toEqual({ percent: 30, done: 3, total: 10 });
  });
});

describe("Bandes de phase — Hermann, 28/12/2026 : « chaque phase doit avoir la couleur de fond utilisée dans le programme »", () => {
  it("la couleur de la phase du programme est portée par sa bande", () => {
    const result = computeProgramDashboard({
      program: { startDate: "2030-08-05", endDate: "2030-08-25" },
      phases: [
        { name: "Phase 1", start: "2030-08-05", days: 7, color: "#E6E1FA" },
        { name: "Phase 2", start: "2030-08-12", days: 14, color: "#D5F0E3" },
      ],
      reads: readsOf([r1, r2], DONE),
      programId: "p1",
      sessions: SESSIONS,
      now: NOW,
    });
    expect(result.bands.map((band) => band.color)).toEqual(["#E6E1FA", "#D5F0E3"]);
  });
});

describe("D-721 — Replanifier puis réaliser fait disparaître la manquée ; N inchangé", () => {
  it("replanifiée non réalisée : la manquée reste ; réalisée : elle compte comme réalisée, la séance replanifiée ne s'ajoute pas à N", () => {
    const pending = dashboard([r1, r2, r3]);
    expect(pending.counts).toEqual({ done: 3, missed: 1, total: 10, completed: 2 });
    const replanned = [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }];
    const after = dashboard([r1, r2, r3], replanned);
    expect(after.counts).toEqual({ done: 4, missed: 0, total: 10, completed: 3 });
    expect(after.missed).toEqual([]);
    expect(after.duration.total).toBe(8100 + 2400);
    // Même règle pour le « x / N » du carrousel.
    expect(periodDoneOf([r1, r2, r3], "2030-08-05", "2030-08-25", () => false, readsOf([r1, r2, r3], replanned).executions)).toMatchObject({ done: 4, total: 10 });
  });
});

describe("Aucune valeur estimée", () => {
  it("Exécution réalisée sans fin enregistrée : comptée comme réalisée, sans durée ; aucune Exécution : tout à zéro", () => {
    const withoutEnd = [...DONE.slice(0, 2), { ...DONE[2]!, minutes: null }];
    const result = dashboard([r1, r2], withoutEnd, new Map());
    expect(result.counts.done).toBe(3);
    expect(result.duration.total).toBe(4500);
    const empty = dashboard([r1, r2], [], new Map(), new Date(2030, 7, 5, 6, 0));
    expect(empty.counts).toEqual({ done: 0, missed: 0, total: 10, completed: 0 });
    expect(empty.duration).toMatchObject({ total: 0, thisWeek: 0, variation: null });
    expect(empty.distance).toBeNull();
    expect(empty.evolution.gap).toBeNull();
  });
});

/**
 * Programme terminé — Hermann, 28/12/2026 : « Le tableau de bord de suivi du programme doit rester actif pour les programmes terminés ».
 * Même programme, lu le mardi 10 septembre 2030 (fin le 25 août) : toutes les séances non réalisées sont manquées.
 */
describe("Tableau de bord — programme terminé (Hermann, 28/12/2026)", () => {
  const AFTER = new Date(2030, 8, 10, 12, 0);

  it("3 réalisées, 7 manquées sur 10 ; toute la durée (S3 / 3), sans semaine en cours ni phase en cours", () => {
    const result = dashboard([r1, r2], DONE, new Map([["x3", 2_000_000_000]]), AFTER);
    expect(result.finished).toBe(true);
    expect(result.counts).toEqual({ done: 3, missed: 7, total: 10, completed: 2 });
    expect([result.currentWeek, result.totalWeeks]).toEqual([3, 3]);
    expect(result.phase).toBeNull();
    expect(result.bands.map((band) => band.current)).toEqual([false, false]);
    expect(result.duration.total).toBe(8100);
    expect(result.duration.weeks).toEqual([
      { week: 1, value: 4500, current: false },
      { week: 2, value: 3600, current: false },
      { week: 3, value: 0, current: false },
    ]);
    // Cumul sur toute la durée : Mobilité 3 / 9 (6 manquées), Renforcement 0 / 1 (1 manquée) ; Genou 3 / 10.
    const line = (lines: readonly { key: string; done: number; planned: number; missed: number }[], key: string) => lines.find((candidate) => candidate.key === key);
    expect(line(result.cumul.categories, "c1")).toMatchObject({ done: 3, planned: 9, missed: 6, seconds: 8100 });
    expect(line(result.cumul.categories, "c2")).toMatchObject({ done: 0, planned: 1, missed: 1 });
    expect(line(result.cumul.zones, "z1")).toMatchObject({ done: 3, planned: 10, missed: 7 });
    // Manquées conservées, la plus ancienne d'abord ; Évolution jusqu'à la dernière semaine, écart 7.
    expect(result.missed.map((item) => item.date)).toEqual(["2030-08-06", "2030-08-09", "2030-08-14", "2030-08-16", "2030-08-19", "2030-08-21", "2030-08-23"]);
    expect(result.evolution.donePercent).toEqual([20, 30, 30]);
    expect(result.evolution.gap).toBe(7);
  });

  it("terminé avant sa date de fin (D-547) : terminé aussi, sur toute la durée", () => {
    const result = computeProgramDashboard({
      program: { startDate: "2030-08-05", endDate: "2030-08-25", terminatedAt: "2030-08-13T09:00:00.000Z" },
      phases: [{ name: "Phase 1", start: "2030-08-05", days: 21 }],
      reads: readsOf([r1, r2], DONE),
      programId: "p1",
      sessions: SESSIONS,
      now: NOW,
    });
    expect(result.finished).toBe(true);
    expect([result.currentWeek, result.totalWeeks]).toEqual([3, 3]);
    expect(result.phase).toBeNull();
  });

  it("programme en cours : inchangé (pas terminé, semaine 2 en cours)", () => {
    const result = dashboard([r1, r2]);
    expect(result.finished).toBe(false);
    expect(result.currentWeek).toBe(2);
    expect(result.duration.weeks.at(-1)).toEqual({ week: 2, value: 3600, current: true });
  });
});

/**
 * Tuiles Adhérence et Complètes — règles de Hermann du 28/12/2026 : « Adhérence = réalisées ÷ (réalisées + manquées). Une séance encore
 * rattrapable ne compte ni au numérateur ni au dénominateur […] Réalisée = terminée, partielle ou abandonnée (D-717), y compris un
 * rattrapage ou une séance faite en avance » ; « Complètes = terminées ÷ réalisées ».
 */
describe("Tuile Adhérence — Hermann, 28/12/2026", () => {
  it("18 réalisées, 2 manquées : 90 %, « 18 / 20 » ; dénominateur nul : aucune valeur", () => {
    expect(adherenceTile({ done: 18, missed: 2 })).toEqual({ percent: 90, done: 18, total: 20 });
    expect(adherenceTile({ done: 0, missed: 0 })).toEqual({ percent: null, done: 0, total: 0 });
    expect(adherenceTile({ done: 0, missed: 3 })).toEqual({ percent: 0, done: 0, total: 3 });
  });

  it("mêmes compteurs que la Synthèse ; la séance rattrapable du mercredi 14 (8 h) n'est pas comptée : 3 / 4 = 75 %", () => {
    const result = dashboard([r1, r2]);
    // Créneaux passés : 5, 6 (r2, rattrapable jusqu'au 16), 7, 9 (manquée), 12, 14 (rattrapable) ; réalisées 5, 7, 12.
    expect(adherenceTile(result.counts)).toEqual({ percent: 75, done: 3, total: 4 });
  });

  it("un rattrapage (créneau du 9 fait le 11) et une séance faite en avance (créneau du 16 fait le 13) comptent comme réalisées", () => {
    const caughtUp = dashboard([r1, r2], [...DONE, { id: "x5", routineId: "r1", key: "2030-08-09T08:00", sessionId: "sA", start: at(11), minutes: 40 }]);
    expect(adherenceTile(caughtUp.counts)).toEqual({ percent: 100, done: 4, total: 4 });
    const early = dashboard([r1, r2], [...DONE, { id: "x6", routineId: "r1", key: "2030-08-16T08:00", sessionId: "sA", start: at(13), minutes: 40 }]);
    expect(adherenceTile(early.counts)).toEqual({ percent: 80, done: 4, total: 5 });
  });
});

describe("Tuile Complètes — Hermann, 28/12/2026", () => {
  it("16 terminées sur 18 réalisées : 89 % ; aucune réalisée : aucune valeur", () => {
    expect(completeTile({ done: 18, completed: 16 })).toEqual({ percent: 89, completed: 16, done: 18 });
    expect(completeTile({ done: 0, completed: 0 })).toEqual({ percent: null, completed: 0, done: 0 });
  });

  it("partielle et abandonnée comptent comme non complètes : 2 terminées sur 4 réalisées = 50 %", () => {
    const result = dashboard([r1, r2], [...DONE, { id: "x7", routineId: "r2", key: "2030-08-06T18:00", sessionId: "sB", start: at(6, 18), minutes: 10, status: "INTERRUPTED" }]);
    expect(completeTile(result.counts)).toEqual({ percent: 50, completed: 2, done: 4 });
  });
});

/**
 * Tuile Douleur — Hermann, 28/12/2026 : « relevé AVANT la séance (celui de la première séance du jour) » ; « valeur = moyenne des relevés de
 * la semaine en cours (du lundi à aujourd'hui) ; flèche = écart avec la moyenne de la semaine précédente entière, en points » ; « tuile
 * affichée seulement si le suivi de la douleur est actif pour le programme (D-551) ». Aujourd'hui : mercredi 14 août ; semaine en cours du
 * lundi 12 au 14 ; semaine précédente du lundi 5 au dimanche 11.
 */
const reading = (executionId: string, start: Date, value: number, programId = "p1"): ProgramPainReading => ({ programId, executionId, startedAt: start.toISOString(), value });
const painDashboard = (painBefore: readonly ProgramPainReading[], options: { readonly tracking?: boolean; readonly now?: Date; readonly terminatedAt?: string } = {}) =>
  computeProgramDashboard({
    program: { startDate: "2030-08-05", endDate: "2030-08-25", painTracking: options.tracking ?? true, ...(options.terminatedAt === undefined ? {} : { terminatedAt: options.terminatedAt }) },
    phases: [],
    reads: readsOf([r1, r2], DONE, new Map(), painBefore),
    programId: "p1",
    sessions: SESSIONS,
    now: options.now ?? NOW,
  });

const WEEK = [
  reading("a1", at(5), 4),
  reading("a2", at(7), 4),
  reading("b1", at(12), 2),
  // Seconde séance du lundi 12 : pas le relevé du jour (celui de la première séance).
  reading("b2", at(12, 18), 7),
  reading("b3", at(13, 18), 3),
  reading("b4", at(14), 2),
  // Relevé d'un autre programme : ignoré.
  reading("c1", at(13, 9), 10, "p2"),
];

describe("Tuile Douleur — Hermann, 28/12/2026", () => {
  it("moyenne de la semaine (2, 3, 2 → 2,3), première séance du jour seulement, relevés de ce programme seulement ; baisse de 1,7 pt", () => {
    const pain = painDashboard(WEEK).pain!;
    expect(pain.days).toEqual([
      { day: "2030-08-05", value: 4 },
      { day: "2030-08-07", value: 4 },
      { day: "2030-08-12", value: 2 },
      { day: "2030-08-13", value: 3 },
      { day: "2030-08-14", value: 2 },
    ]);
    expect(painTile(pain)).toEqual({ average: 2.3, delta: -1.7 });
  });

  it("la première séance du jour l'emporte quel que soit l'ordre de lecture", () => {
    const pain = painDashboard([reading("b2", at(12, 18), 7), reading("b1", at(12), 2)]).pain!;
    expect(pain.days).toEqual([{ day: "2030-08-12", value: 2 }]);
  });

  it("douleur en hausse : écart positif (flèche ↑ orange à l'écran)", () => {
    expect(painTile(painDashboard([reading("a1", at(6), 2), reading("b1", at(13), 5)]).pain!)).toEqual({ average: 5, delta: 3 });
  });

  it("égal : pas de flèche ; semaine précédente sans relevé : pas de flèche", () => {
    expect(painTile(painDashboard([reading("a1", at(6), 3), reading("b1", at(13), 3)]).pain!)).toEqual({ average: 3, delta: null });
    expect(painTile(painDashboard([reading("b1", at(13), 3)]).pain!)).toEqual({ average: 3, delta: null });
  });

  it("aucun relevé cette semaine (seulement la semaine précédente, ou aucun) : aucune valeur (« — / 10 »)", () => {
    expect(painTile(painDashboard([reading("a1", at(6), 3)]).pain!)).toEqual({ average: null, delta: null });
    expect(painTile(painDashboard([]).pain!)).toEqual({ average: null, delta: null });
  });

  it("suivi de la douleur inactif (D-551) : pas de tuile, même avec des relevés", () => {
    expect(painDashboard(WEEK, { tracking: false }).pain).toBeNull();
  });

  it("programme terminé : la dernière semaine du programme (du lundi 19 au dimanche 25) et la semaine d'avant", () => {
    const readings = [reading("a1", at(13), 5), reading("b1", at(19), 2), reading("b2", at(24, 10), 3)];
    const pain = painDashboard(readings, { now: new Date(2030, 8, 10, 12, 0) }).pain!;
    expect(pain.reference).toBe("2030-08-25");
    expect(painTile(pain)).toEqual({ average: 2.5, delta: -2.5 });
  });

  it("programme arrêté avant sa fin (D-547) : la semaine de l'arrêt et la semaine d'avant", () => {
    const readings = [reading("a1", at(6), 5), reading("b1", at(12), 2), reading("b2", at(19), 9)];
    const pain = painDashboard(readings, { terminatedAt: new Date(2030, 7, 13, 9, 0).toISOString() }).pain!;
    expect(pain.reference).toBe("2030-08-13");
    expect(painTile(pain)).toEqual({ average: 2, delta: -3 });
  });
});

/**
 * Tuile Ressenti — Hermann, 28/12/2026 : « remplacer la tuile douleur par une tuile Ressenti lorsque la douleur n'est pas suivie ».
 * Aujourd'hui : mercredi 14 août ; semaine en cours du lundi 12 au 14 ; semaine précédente du 5 au 11.
 */
const felt = (executionId: string, start: Date, feeling: FeedbackFeeling): ProgramExecutionFeedback => ({ executionId, startedAt: start.toISOString(), feeling, painAfter: null });
const feelingDashboard = (items: readonly ProgramExecutionFeedback[], tracking = false, other: readonly ProgramExecutionFeedback[] = []) =>
  computeProgramDashboard({
    program: { startDate: "2030-08-05", endDate: "2030-08-25", painTracking: tracking },
    phases: [],
    reads: readsOf([r1, r2], DONE, new Map(), [], new Map([["p1", items], ["p2", other]])),
    programId: "p1",
    sessions: SESSIONS,
    now: NOW,
  });

describe("Tuile Ressenti — Hermann, 28/12/2026", () => {
  it("douleur non suivie : tuile Ressenti, pas de tuile Douleur ; douleur suivie : l'inverse", () => {
    expect(feelingDashboard([]).pain).toBeNull();
    expect(feelingDashboard([]).feeling).not.toBeNull();
    expect(feelingDashboard([], true).feeling).toBeNull();
    expect(feelingDashboard([], true).pain).not.toBeNull();
  });

  it("niveau moyen des séances de la semaine (Bien, Très bien, Neutre → Bien), ressentis de ce programme seulement ; en hausse", () => {
    const items = [felt("a1", at(6), "BAD"), felt("a2", at(8), "NEUTRAL"), felt("b1", at(12), "GOOD"), felt("b2", at(12, 18), "VERY_GOOD"), felt("b3", at(14), "NEUTRAL")];
    const tile = feelingTile(feelingDashboard(items, false, [felt("c1", at(13), "VERY_BAD")]).feeling!);
    expect(tile).toEqual({ level: "GOOD", trend: "UP" });
  });

  it("en baisse ; égal ou semaine précédente sans ressenti : pas de flèche", () => {
    expect(feelingTile(feelingDashboard([felt("a1", at(6), "VERY_GOOD"), felt("b1", at(13), "BAD")]).feeling!)).toEqual({ level: "BAD", trend: "DOWN" });
    expect(feelingTile(feelingDashboard([felt("a1", at(6), "GOOD"), felt("b1", at(13), "GOOD")]).feeling!)).toEqual({ level: "GOOD", trend: null });
    expect(feelingTile(feelingDashboard([felt("b1", at(13), "GOOD")]).feeling!)).toEqual({ level: "GOOD", trend: null });
  });

  it("aucun ressenti cette semaine : aucune valeur", () => {
    expect(feelingTile(feelingDashboard([felt("a1", at(6), "GOOD")]).feeling!)).toEqual({ level: null, trend: null });
  });
});
