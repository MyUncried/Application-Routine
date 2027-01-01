import { describe, expect, it } from "@jest/globals";

import type { Routine } from "@/domain/planning/Routine";
import type { FeedbackFeeling } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ProgramExecutionFeedback } from "@/domain/programs/ProgramRepository";
import { periodDoneOf } from "@/features/planning/PlanningService";
import { dashboardTracking } from "@/features/programs/programCarousel";
import { timelineRuns, verdictText } from "@/features/programs/ProgramDashboardScreen";
import {
  ADHERENCE_ACTION_MIN_MISSED,
  ADHERENCE_DECLINE_WEEKS,
  ADHERENCE_LOW_PERCENT,
  adherenceTile,
  adherenceVerdict,
  byDurationOrder,
  bySessionsOrder,
  completeTile,
  computeProgramDashboard,
  COUNT_AXIS_STEPS,
  dashboardAxis,
  DURATION_AXIS_STEPS,
  feelingTile,
  missedSlotKey,
  painTile,
  PERCENT_AXIS_STEPS,
  programTile,
  programWeekOf,
  untreatedMissedCount,
  type ProgramAdherence,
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
    expect(result.missed).toEqual([{ routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA", date: "2030-08-09", name: "Mobilité genou", lateDays: 5, durationSeconds: 2700, replacement: null }]);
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

/** Hermann, 28/12/2026 : frise d'avancement chronologique — une case par séance prévue, dans l'ordre des créneaux. */
describe("Frise d'avancement (Synthèse)", () => {
  it("N cases dans l'ordre des créneaux : réalisées, manquée, puis à venir ; remplacée par une replanifiée réalisée : bleue (D-721)", () => {
    const pending = dashboard([r1, r2, r3]).timeline;
    expect(pending).toHaveLength(10);
    expect(pending.filter((status) => status === "DONE")).toHaveLength(3);
    expect(pending.filter((status) => status === "MISSED")).toHaveLength(1);
    expect(pending.slice(pending.lastIndexOf("MISSED") + 1).every((status) => status !== "MISSED")).toBe(true);
    expect(pending.at(-1)).toBe("PENDING");
    const replanned = dashboard([r1, r2, r3], [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }]).timeline;
    expect(replanned.filter((status) => status === "DONE")).toHaveLength(4);
    expect(replanned).not.toContain("MISSED");
    expect(replanned.indexOf("DONE")).toBe(pending.indexOf("DONE"));
  });

  it("cases voisines de même couleur fusionnées", () => {
    expect(timelineRuns(["DONE", "DONE", "MISSED", "DONE", "PENDING", "PENDING"])).toEqual([
      { status: "DONE", start: 0, count: 2 },
      { status: "MISSED", start: 2, count: 1 },
      { status: "DONE", start: 3, count: 1 },
      { status: "PENDING", start: 4, count: 2 },
    ]);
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
 * Tuiles Douleur et Ressenti — Hermann, 28/12/2026, harmonisation avec la carte du carrousel (DSF § 2) : moyenne des 8 dernières valeurs ;
 * flèche : 4 dernières contre 4 précédentes, rien s'il y a moins de 2 valeurs de chaque côté. [Moyennes de la semaine en cours — remplacé.]
 */
// Hermann, 28/12/2026 : « Les deux utilisent la douleur notée APRÈS la séance (fin de séance), comme les colonnes de la carte ».
const after = (executionId: string, start: Date, painAfter: number | null): ProgramExecutionFeedback => ({ executionId, startedAt: start.toISOString(), feeling: "GOOD", painAfter });
const painDashboard = (items: readonly ProgramExecutionFeedback[], options: { readonly tracking?: boolean; readonly other?: readonly ProgramExecutionFeedback[] } = {}) =>
  computeProgramDashboard({
    program: { startDate: "2030-08-05", endDate: "2030-08-25", painTracking: options.tracking ?? true },
    phases: [],
    reads: readsOf([r1, r2], DONE, new Map(), [{ programId: "p1", executionId: "z", startedAt: at(6).toISOString(), value: 9 }], new Map([["p1", items], ["p2", options.other ?? []]])),
    programId: "p1",
    sessions: SESSIONS,
    now: NOW,
  });
const series = (values: readonly number[]) => values.map((value, index) => after(`s${index}`, new Date(2030, 7, 5 + index, 8, 0), value));

describe("Tuile Douleur — Hermann, 28/12/2026 (harmonisation, douleur d'après séance)", () => {
  it("douleurs de fin de séance de ce programme, dans l'ordre chronologique ; ni relevé avant la séance, ni séance sans douleur notée", () => {
    const pain = painDashboard([after("b2", at(12, 18), 7), after("a1", at(5), 4), after("b1", at(12), 2), after("b3", at(13), null)], { other: [after("c1", at(13, 9), 10)] }).pain!;
    expect(pain.readings).toEqual([4, 2, 7]);
  });

  it("moyenne des 8 derniers relevés ; flèche : 4 derniers contre 4 précédents (baisse et hausse)", () => {
    // 10 relevés : les 8 derniers (1, 1, 1, 1, 5, 5, 5, 5) → 3,0 ; 5,0 contre 1,0 → +4 pts.
    expect(painTile(painDashboard(series([9, 9, 1, 1, 1, 1, 5, 5, 5, 5])).pain!)).toEqual({ average: 3, delta: 4 });
    expect(painTile(painDashboard(series([6, 6, 6, 6, 2, 2, 2, 2])).pain!)).toEqual({ average: 4, delta: -4 });
  });

  it("égal, ou moins de 2 relevés de chaque côté : pas de flèche ; sans relevé : aucune valeur", () => {
    expect(painTile(painDashboard(series([3, 3, 3, 3])).pain!)).toEqual({ average: 3, delta: null });
    expect(painTile(painDashboard(series([3, 5, 4])).pain!)).toEqual({ average: 4, delta: null });
    // 4 relevés : 2 contre 2.
    expect(painTile(painDashboard(series([6, 6, 2, 2])).pain!)).toEqual({ average: 4, delta: -4 });
    expect(painTile(painDashboard([]).pain!)).toEqual({ average: null, delta: null });
  });

  it("même valeur que la carte du carrousel pour les mêmes séances", () => {
    const items = series([7, 6, 5, 5, 4, 4, 3, 3, 2, 2]);
    const card = dashboardTracking(true, items);
    expect(card.kind === "PAIN" ? card.value : null).toBe(painTile(painDashboard(items).pain!).average);
  });

  it("suivi de la douleur inactif (D-551) : pas de tuile, même avec des relevés", () => {
    expect(painDashboard(series([3, 4]), { tracking: false }).pain).toBeNull();
  });
});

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
const feltSeries = (feelings: readonly FeedbackFeeling[]) => feelings.map((feeling, index) => felt(`f${index}`, new Date(2030, 7, 5 + index, 8, 0), feeling));

describe("Tuile Ressenti — Hermann, 28/12/2026 (harmonisation)", () => {
  it("douleur non suivie : tuile Ressenti, pas de tuile Douleur ; douleur suivie : l'inverse", () => {
    expect(feelingDashboard([]).pain).toBeNull();
    expect(feelingDashboard([]).feeling).not.toBeNull();
    expect(feelingDashboard([], true).feeling).toBeNull();
    expect(feelingDashboard([], true).pain).not.toBeNull();
  });

  it("libellé le plus proche de la moyenne des 8 dernières séances, ressentis de ce programme seulement ; en hausse", () => {
    // Mal, Neutre, Bien, Très bien, Neutre (2, 3, 4, 5, 3) → 3,4 → Neutre ; 3 dernières (4) contre 2 précédentes (2,5) → en hausse.
    const tile = feelingTile(feelingDashboard(feltSeries(["BAD", "NEUTRAL", "GOOD", "VERY_GOOD", "NEUTRAL"]), false, [felt("c1", at(13), "VERY_BAD")]).feeling!);
    expect(tile).toEqual({ level: "NEUTRAL", trend: "UP" });
  });

  it("en baisse ; égal ou moins de 2 séances de chaque côté : pas de flèche ; sans ressenti : aucune valeur", () => {
    expect(feelingTile(feelingDashboard(feltSeries(["VERY_GOOD", "VERY_GOOD", "BAD", "BAD"])).feeling!)).toEqual({ level: "GOOD", trend: "DOWN" });
    expect(feelingTile(feelingDashboard(feltSeries(["GOOD", "GOOD", "GOOD", "GOOD"])).feeling!)).toEqual({ level: "GOOD", trend: null });
    expect(feelingTile(feelingDashboard(feltSeries(["GOOD"])).feeling!)).toEqual({ level: "GOOD", trend: null });
    expect(feelingTile(feelingDashboard([]).feeling!)).toEqual({ level: null, trend: null });
  });

  it("même valeur que la carte du carrousel pour les mêmes séances (8 dernières)", () => {
    const items = feltSeries(["VERY_BAD", "VERY_BAD", "VERY_BAD", "GOOD", "GOOD", "VERY_GOOD", "GOOD", "NEUTRAL", "GOOD", "VERY_GOOD"]);
    const card = dashboardTracking(false, items);
    expect(card.kind === "FEELING" ? card.value : null).toBe(feelingTile(feelingDashboard(items).feeling!).level);
  });
});

/**
 * Écran Adhérence (D-728, DSF § 10) — demande de Hermann du 29/12/2026 : séances échues, réalisées ou manquées, au jour PRÉVU du créneau ;
 * à venir et encore rattrapables exclues ; faite en avance ou remplacée (D-721) = réalisée à sa date prévue ; taux = réalisées ÷ (réalisées
 * + manquées) ; par routine, par jour de la semaine, par semaine ; seuils des actions (80 %, 2 manquées, 2 semaines).
 */
describe("Écran Adhérence — regroupements et actions (D-728, Hermann, 29/12/2026)", () => {
  /** Mercredi 21 août, midi (semaine 3). */
  const LATER = new Date(2030, 7, 21, 12, 0);
  /** Routine du vendredi à 18 h, « Renfo » (9, 16, 23 août). */
  const r4: Routine = { ...r1, id: "r4", name: "Renfo soir", startDate: "2030-08-09", time: "18:00", repetition: { unit: "WEEK", every: 1, weekdays: [5], end: { kind: "UNTIL", date: "2030-08-25" } }, entries: [{ id: "e4", sessionId: "sB", frequency: { x: 1, n: 1, positions: [1] } }] };

  it("une séance encore rattrapable n'est pas comptée ; à venir exclues ; jour prévu du créneau", () => {
    const { adherence } = dashboard([r1, r2]);
    // r1 : 5, 7 (partielle), 12 réalisées ; 9 manquée ; 14 (8 h) rattrapable jusqu'au 16 — r2 (6 août) rattrapable 10 jours : absente.
    expect(adherence.routines).toEqual([{ routineId: "r1", name: "Mobilité", done: 3, missed: 1, percent: 75 }]);
    expect(adherence.weekdays.map((day) => day.percent)).toEqual([100, null, 100, null, 0, null, null]);
    // S1 : 4 prévues (r1 ×3, r2), 2 réalisées, 1 manquée, 1 rattrapable ; S2 : 1 réalisée, 2 à venir ou rattrapables.
    expect(adherence.weeks.map(({ planned, done, missed, pending }) => [planned, done, missed, pending])).toEqual([
      [4, 2, 1, 1],
      [3, 1, 0, 2],
      [3, 0, 0, 3],
    ]);
    // Aucun seuil atteint : 75 % mais 1 manquée ; vendredi 0 % mais 1 manquée ; une seule semaine complète.
    expect(adherence.actions).toEqual({ routine: null, weekday: null, decline: false });
  });

  it("faite en avance et remplacée par une replanifiée réalisée (D-721) : réalisées à leur date prévue", () => {
    const done: readonly Done[] = [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }, { id: "x5", routineId: "r1", key: "2030-08-16T08:00", sessionId: "sA", start: at(13, 9), minutes: 40 }];
    const { adherence } = dashboard([r1, r2, r3], done);
    expect(adherence.routines).toEqual([{ routineId: "r1", name: "Mobilité", done: 5, missed: 0, percent: 100 }]);
    // Vendredi : le 9 (remplacé, réalisé le mardi 13) et le 16 (fait le mardi 13) comptent le vendredi.
    expect(adherence.weekdays[4]).toEqual({ weekday: 5, done: 2, missed: 0, percent: 100 });
    expect(adherence.weekdays[1]).toEqual({ weekday: 2, done: 0, missed: 0, percent: null });
    expect(adherence.weeks[1]).toEqual({ week: 2, planned: 3, done: 2, missed: 0, pending: 1 });
  });

  it("seuils atteints : routine la plus basse avec au moins 2 manquées, jour à 2 manquées d'une seule routine, 2 semaines complètes sous 80 %", () => {
    const { adherence, counts } = dashboard([r1, r2], DONE, new Map(), LATER);
    // r2 : 0 % mais 1 manquée (pas d'action) ; r1 : 3 / 7 = 43 %, 4 manquées.
    expect(adherence.routines.map((routine) => [routine.routineId, routine.done, routine.missed, routine.percent])).toEqual([
      ["r2", 0, 1, 0],
      ["r1", 3, 4, 43],
    ]);
    expect(adherence.actions.routine).toMatchObject({ routineId: "r1", percent: 43, sessionId: "sA" });
    // Vendredi : 9 et 16 manquées (r1 seule) → planification de r1.
    expect(adherence.weekdays.map((day) => day.percent)).toEqual([67, 0, 50, null, 0, null, null]);
    expect(adherence.actions.weekday).toEqual({ weekday: 5, percent: 0, routineName: "Mobilité", target: { kind: "ROUTINE", routineId: "r1" } });
    // S1 : 2 / 4 = 50 % ; S2 : 1 / 3 = 33 % → baisse ; S3 en cours : 1 manquée, 2 à venir ou rattrapables.
    expect(adherence.weeks[2]).toEqual({ week: 3, planned: 3, done: 0, missed: 1, pending: 2 });
    expect(adherence.actions.decline).toBe(true);
    // Même calcul que la tuile Adhérence.
    expect(adherence.routines.reduce((sum, routine) => sum + routine.done + routine.missed, 0)).toBe(counts.done + counts.missed);
  });

  it("plusieurs routines manquées ce jour-là : l'Agenda au prochain jour de ce nom ; la phrase cite la routine qui en a le plus", () => {
    const { adherence } = dashboard([r1, r2, r4], DONE, new Map(), LATER);
    // Vendredi : r1 (9, 16) et r4 (9 ; le 16 reste rattrapable jusqu'au 23) → 3 manquées, 2 routines.
    expect(adherence.weekdays[4]).toMatchObject({ done: 0, missed: 3, percent: 0 });
    expect(adherence.actions.weekday).toEqual({ weekday: 5, percent: 0, routineName: "Mobilité", target: { kind: "AGENDA", day: "2030-08-23" } });
  });

  it("aucune action si tout est au-dessus du seuil", () => {
    const all: readonly Done[] = [5, 7, 9, 12].map((day) => ({ id: `d${day}`, routineId: "r1", key: `2030-08-${String(day).padStart(2, "0")}T08:00`, sessionId: "sA", start: at(day), minutes: 30 }));
    const { adherence } = dashboard([r1, r2], all);
    expect(adherence.routines).toEqual([{ routineId: "r1", name: "Mobilité", done: 4, missed: 0, percent: 100 }]);
    expect(adherence.actions).toEqual({ routine: null, weekday: null, decline: false });
  });

  it("seuils nommés : 80 %, 2 manquées, 2 semaines", () => {
    expect([ADHERENCE_LOW_PERCENT, ADHERENCE_ACTION_MIN_MISSED, ADHERENCE_DECLINE_WEEKS]).toEqual([80, 2, 2]);
  });
});

describe("Séances manquées — « Ignorer » (Hermann, 29/12/2026, D-721)", () => {
  it("retirée de la liste, toujours comptée comme manquée (compteurs, frise, Adhérence)", () => {
    const result = computeProgramDashboard({
      program: { startDate: "2030-08-05", endDate: "2030-08-25" },
      phases: [],
      reads: { ...readsOf([r1, r2], DONE), ignoredMissed: new Set([missedSlotKey({ routineId: "r1", occurrenceKey: "2030-08-09T08:00", sessionId: "sA" })]) },
      programId: "p1",
      sessions: SESSIONS,
      now: NOW,
    });
    expect(result.missed).toEqual([]);
    expect(result.counts.missed).toBe(1);
    expect(result.timeline.filter((status) => status === "MISSED")).toHaveLength(1);
    expect(result.adherence.routines[0]).toMatchObject({ missed: 1 });
  });
});

/**
 * Séances manquées déplacées dans l'écran Adhérence — demande de Hermann du 01/01/2027 (D-721, D-728, DSF § 5 et § 10) : carte Par routine
 * de l'écran Programme (réalisées / planifiées sur tout le programme, manquées, à venir, routines terminées), verdict en tête de l'écran
 * Adhérence et nombre de séances manquées à traiter.
 */
describe("Par routine de l'écran Programme (Hermann, 01/01/2027)", () => {
  it("réalisées / planifiées sur tout le programme ; manquées (ignorées comprises) et à venir ; le plus de séances prévues d'abord", () => {
    const result = computeProgramDashboard({
      program: { startDate: "2030-08-05", endDate: "2030-08-25" },
      phases: [],
      reads: { ...readsOf([r2, r1], DONE), ignoredMissed: new Set(["r1|2030-08-09T08:00|sA"]) },
      programId: "p1",
      sessions: SESSIONS,
      now: NOW,
    });
    expect(result.routineProgress).toEqual([
      { routineId: "r1", name: "Mobilité", planned: 9, done: 3, missed: 1, pending: 5, finished: false },
      { routineId: "r2", name: "Renfo", planned: 1, done: 0, missed: 0, pending: 1, finished: false },
    ]);
  });

  it("routine terminée : tous ses créneaux passés et réalisés ; la séance replanifiée ne s'ajoute pas, elle compte à la place du créneau", () => {
    const replanned = [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }, { id: "x5", routineId: "r2", key: "2030-08-06T18:00", sessionId: "sB", start: at(6, 18), minutes: 30 }];
    const result = dashboard([r1, r2, r3], replanned);
    expect(result.routineProgress.map((line) => [line.routineId, line.done, line.planned, line.missed, line.finished])).toEqual([
      ["r1", 4, 9, 0, false],
      ["r2", 1, 1, 0, true],
    ]);
  });
});

describe("Verdict de l'écran Adhérence et séances manquées à traiter (Hermann, 01/01/2027)", () => {
  const LATER = new Date(2030, 7, 21, 12, 0);

  it("règle déclenchée : « À corriger : » constat puis cartes concernées, dans l'ordre de l'écran", () => {
    const verdict = adherenceVerdict(dashboard([r1, r2], DONE, new Map(), LATER).adherence);
    expect(verdict).toMatchObject({ kind: "FIX", routine: { name: "Mobilité", percent: 43 }, decline: true });
    expect(verdictText(verdict)).toBe(
      "À corriger : Mobilité n’est suivie qu’à 43 %, surtout le vendredi. L’adhérence baisse depuis 2 semaines. Voir Adhérence par semaine, Par jour de la semaine et Par routine.",
    );
  });

  it("exemple de Figma : routine et jour de la même routine → « Voir Par jour de la semaine et Par routine. »", () => {
    const adherence = {
      routines: [{ routineId: "a", name: "Étirements du soir", done: 1, missed: 2, percent: 33 }],
      weekdays: [],
      weeks: [],
      actions: {
        routine: { routineId: "a", name: "Étirements du soir", done: 1, missed: 2, percent: 33, sessionId: "s" },
        weekday: { weekday: 7, percent: 33, routineName: "Étirements du soir", target: { kind: "ROUTINE", routineId: "a" } },
        decline: false,
      },
    } as ProgramAdherence;
    expect(verdictText(adherenceVerdict(adherence))).toBe("À corriger : Étirements du soir n’est suivie qu’à 33 %, surtout le dimanche. Voir Par jour de la semaine et Par routine.");
  });

  it("sans règle : « Rien à corriger : » et la raison — tout au-dessus de 80 %, une seule manquée, ou aucune séance échue", () => {
    const single = adherenceVerdict(dashboard([r1, r2]).adherence);
    expect(single).toEqual({ kind: "SINGLE_MISSED", routine: { name: "Mobilité", percent: 75 }, weekday: { weekday: 5, percent: 0 } });
    expect(verdictText(single)).toBe("Rien à corriger : Mobilité est à 75 % et le vendredi à 0 %, mais pour une seule séance manquée.");
    expect(verdictText({ kind: "SINGLE_MISSED", routine: { name: "Mobilité douce", percent: 75 }, weekday: { weekday: 7, percent: 75 } })).toBe(
      "Rien à corriger : Mobilité douce et le dimanche sont à 75 %, mais pour une seule séance manquée.",
    );
    const all = [5, 7, 9, 12].map((day) => ({ id: `d${day}`, routineId: "r1", key: `2030-08-${String(day).padStart(2, "0")}T08:00`, sessionId: "sA", start: at(day), minutes: 30 }));
    expect(verdictText(adherenceVerdict(dashboard([r1], all).adherence))).toBe("Rien à corriger : chaque routine et chaque jour sont suivis à plus de 80 %.");
    expect(verdictText(adherenceVerdict(dashboard([r1], [], new Map(), new Date(2030, 7, 5, 7, 0)).adherence))).toBe("Rien à corriger : aucune séance prévue n’est encore passée.");
  });

  it("à traiter : manquées ni ignorées ni replanifiées ; une replanifiée à son tour manquée compte de nouveau", () => {
    expect(untreatedMissedCount(dashboard([r1, r2], DONE, new Map(), LATER).missed)).toBe(5);
    expect(untreatedMissedCount(dashboard([r1, r2, { ...r3, startDate: "2030-08-23" }], DONE, new Map(), LATER).missed)).toBe(4);
    expect(untreatedMissedCount(dashboard([r1, r2, { ...r3, startDate: "2030-08-02" }], DONE, new Map(), LATER).missed)).toBe(5);
    // Ignorée : absente de la liste, donc pas à traiter.
    const ignored = computeProgramDashboard({
      program: { startDate: "2030-08-05", endDate: "2030-08-25" },
      phases: [],
      reads: { ...readsOf([r1, r2], DONE), ignoredMissed: new Set(["r1|2030-08-09T08:00|sA"]) },
      programId: "p1",
      sessions: SESSIONS,
      now: LATER,
    });
    expect(untreatedMissedCount(ignored.missed)).toBe(4);
  });

  it("créneaux manqués : la plus en retard en premier", () => {
    expect(dashboard([r1, r2], DONE, new Map(), LATER).missed.map((item) => item.occurrenceKey)).toEqual([
      "2030-08-06T18:00",
      "2030-08-09T08:00",
      "2030-08-14T08:00",
      "2030-08-16T08:00",
      "2030-08-19T08:00",
    ]);
  });
});
