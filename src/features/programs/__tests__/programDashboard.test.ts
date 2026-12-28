import { describe, expect, it } from "@jest/globals";

import type { Routine } from "@/domain/planning/Routine";
import { periodDoneOf } from "@/features/planning/PlanningService";
import { byDurationOrder, bySessionsOrder, computeProgramDashboard, programWeekOf } from "@/features/programs/programDashboard";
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
    expect(result.counts).toEqual({ done: 3, missed: 1, total: 10 });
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

describe("D-721 — Replanifier puis réaliser fait disparaître la manquée ; N inchangé", () => {
  it("replanifiée non réalisée : la manquée reste ; réalisée : elle compte comme réalisée, la séance replanifiée ne s'ajoute pas à N", () => {
    const pending = dashboard([r1, r2, r3]);
    expect(pending.counts).toEqual({ done: 3, missed: 1, total: 10 });
    const replanned = [...DONE, { id: "x4", routineId: "r3", key: "2030-08-13T18:00", sessionId: "sA", start: at(13, 18), minutes: 40 }];
    const after = dashboard([r1, r2, r3], replanned);
    expect(after.counts).toEqual({ done: 4, missed: 0, total: 10 });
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
    expect(empty.counts).toEqual({ done: 0, missed: 0, total: 10 });
    expect(empty.duration).toMatchObject({ total: 0, thisWeek: 0, variation: null });
    expect(empty.distance).toBeNull();
    expect(empty.evolution.gap).toBeNull();
  });
});
