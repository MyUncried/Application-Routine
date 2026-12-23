import { describe, expect, it } from "@jest/globals";

import {
  addTrackedParameter,
  deriveLevelPassages,
  firstLevelActivation,
  insertLevel,
  LevelMatrixError,
  natureOn,
  pastLevelIds,
  projectLevelStarts,
  projectSlotLevels,
  protectedLevelIds,
  removeLevel,
  type LevelCalendarDay,
  type LevelDerivationInput,
  type LevelMatrix,
  type RoutineLevel,
} from "@/domain/planning/routineLevels";

/** Lot 5, étape 5A — critères P5B-1 à P5B-8 du plan détaillé (§ 2.6). */

const level = (position: number, passValue: number | null = 3, passUnit: RoutineLevel["passUnit"] = "DAY"): RoutineLevel => ({
  id: `L${position}`,
  routineId: "r",
  position,
  name: null,
  passValue,
  passUnit,
});

const active: LevelCalendarDay = { rest: false, restMode: null, phaseId: null };

function input(overrides: Partial<LevelDerivationInput>): LevelDerivationInput {
  return {
    levels: [level(1), level(2), level(3)],
    natures: [{ effectiveFrom: "2026-11-01", nature: "DURATION" }],
    passages: [{ levelId: "L1", effectiveOn: "2026-11-29", origin: "START" }],
    dayOf: () => active,
    lastDay: null,
    hasPhases: false,
    completions: [],
    today: "2026-12-20",
    ...overrides,
  };
}

const restBetween = (from: string, to: string, mode: "INTEGRATED" | "INSERTED") => (date: string): LevelCalendarDay =>
  date >= from && date <= to ? { rest: true, restMode: mode, phaseId: null } : active;

describe("routineLevels — dérivation des passages", () => {
  it("P5B-2 : deux échéances dans un repos intégré — un passage le 8, le suivant le 11 (Q5-3 A)", () => {
    const result = deriveLevelPassages(input({ dayOf: restBetween("2026-12-01", "2026-12-07", "INTEGRATED"), today: "2026-12-12" }));
    expect(result.passages).toEqual([
      { levelId: "L2", effectiveOn: "2026-12-08", origin: "RULE" },
      { levelId: "L3", effectiveOn: "2026-12-11", origin: "RULE" },
    ]);
    expect(result.activeLevelId).toBe("L3");
  });

  it("P5B-1 : durée en repos intégré (s'écoule) et en repos inséré (suspendue)", () => {
    // D-708 : le déclenchement est porté par le palier suivant.
    const levels = [level(1, 0), level(2, 5)];
    const integrated = deriveLevelPassages(input({ levels, passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }], dayOf: restBetween("2026-12-02", "2026-12-03", "INTEGRATED") }));
    expect(integrated.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-06", origin: "RULE" }]);
    const inserted = deriveLevelPassages(input({ levels, passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }], dayOf: restBetween("2026-12-02", "2026-12-03", "INSERTED") }));
    expect(inserted.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-08", origin: "RULE" }]);
  });

  it("durée en semaines : 1 semaine = 7 jours", () => {
    const result = deriveLevelPassages(input({ levels: [level(1, 0, "WEEK"), level(2, 1, "WEEK")], passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }] }));
    expect(result.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-08", origin: "RULE" }]);
  });

  it("P5B-3 : après N séances — complétées à ce palier seulement ; un jour de repos compte (D-674) ; passage au premier jour actif", () => {
    const levels = [level(1, 2, "SESSION"), level(2, 2, "SESSION")];
    const base = {
      levels,
      natures: [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" as const }],
      passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" as const }],
      dayOf: restBetween("2026-12-05", "2026-12-05", "INTEGRATED"),
    };
    const one = deriveLevelPassages(input({ ...base, completions: [{ date: "2026-12-02", levelId: "L1" }, { date: "2026-12-03", levelId: null }] }));
    expect(one.passages).toEqual([]);
    const two = deriveLevelPassages(input({ ...base, completions: [{ date: "2026-12-02", levelId: "L1" }, { date: "2026-12-05", levelId: "L1" }] }));
    expect(two.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-06", origin: "RULE" }]);
    const sameDay = deriveLevelPassages(input({ ...base, completions: [{ date: "2026-12-02", levelId: "L1" }, { date: "2026-12-02", levelId: "L1" }] }));
    expect(sameDay.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-02", origin: "RULE" }]);
  });

  it("P5B-4 : transition de phase réelle ; reprise de la même phase sans passage (D-668) ; sans phase → Manuel (A10)", () => {
    const phases = (date: string): LevelCalendarDay => {
      if (date >= "2026-12-05" && date <= "2026-12-06") return { rest: true, restMode: "INTEGRATED", phaseId: "A" };
      return { rest: false, restMode: null, phaseId: date < "2026-12-10" ? "A" : "B" };
    };
    const natures = [{ effectiveFrom: "2026-11-01", nature: "PHASE_TRANSITION" as const }];
    const base = { natures, levels: [level(1, null, null), level(2, null, null), level(3, null, null)], passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" as const }], dayOf: phases };
    expect(deriveLevelPassages(input({ ...base, hasPhases: true })).passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-10", origin: "RULE" }]);
    expect(deriveLevelPassages(input({ ...base, hasPhases: false })).passages).toEqual([]);
    expect(natureOn(natures, "2026-12-01", false)).toBe("MANUAL");
  });

  it("P5B-5 : changement de nature avec seuil déjà atteint — aucun passage avant le changement (A-P2, Q5-6 A)", () => {
    const natures = [
      { effectiveFrom: "2026-11-01", nature: "MANUAL" as const },
      { effectiveFrom: "2026-12-10", nature: "DURATION" as const },
    ];
    const result = deriveLevelPassages(input({ natures, levels: [level(1, 3), level(2)], passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }] }));
    expect(result.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-10", origin: "RULE" }]);
  });

  it("P5B-6 : la dérivation repart du dernier passage enregistré — passages antérieurs inchangés", () => {
    const passages = [
      { levelId: "L1", effectiveOn: "2026-11-29", origin: "START" as const },
      { levelId: "L2", effectiveOn: "2026-12-02", origin: "RULE" as const },
    ];
    const result = deriveLevelPassages(input({ passages, dayOf: restBetween("2026-12-03", "2026-12-30", "INSERTED") }));
    expect(result.passages).toEqual([]);
    expect(result.activeLevelId).toBe("L2");
  });

  it("P5B-8 : dernier palier — aucun passage ; Manuel — aucun passage dérivé", () => {
    expect(deriveLevelPassages(input({ passages: [{ levelId: "L3", effectiveOn: "2026-11-01", origin: "RULE" }] })).passages).toEqual([]);
    expect(deriveLevelPassages(input({ natures: [] })).passages).toEqual([]);
  });

  it("bornée par la fin du programme ; activation future : aucun palier encore actif", () => {
    expect(deriveLevelPassages(input({ lastDay: "2026-12-03" })).passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-02", origin: "RULE" }]);
    expect(deriveLevelPassages(input({ passages: [{ levelId: "L1", effectiveOn: "2027-01-01", origin: "START" }] }))).toEqual({ activeLevelId: null, passages: [] });
  });

  it("16/12/2026 (recette, points 64 et 65) : palier projeté de chaque créneau à venir, sans changer le palier actif", () => {
    const slot = (date: string, started = false) => ({ key: `${date}T09:00`, date, started });
    // Après N séances (1 par palier) : chaque créneau planifié non commencé compte comme fait au palier qu'il aura.
    const sessions = input({
      levels: [level(1, 1, "SESSION"), level(2, 1, "SESSION"), level(3, 1, "SESSION")],
      natures: [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" }],
      passages: [{ levelId: "L1", effectiveOn: "2026-12-14", origin: "START" }],
      today: "2026-12-15",
    });
    const projected = projectSlotLevels(sessions, [slot("2026-12-15"), slot("2026-12-17"), slot("2026-12-20"), slot("2026-12-22")]);
    expect([...projected.values()]).toEqual(["L1", "L2", "L3", "L3"]);
    expect(deriveLevelPassages(sessions).activeLevelId).toBe("L1");
    // Un créneau commencé (partiel) ne compte pas ; un créneau passé n'est pas projeté.
    const partial = projectSlotLevels(sessions, [slot("2026-12-10"), slot("2026-12-15", true), slot("2026-12-17")]);
    expect([...partial.entries()]).toEqual([["2026-12-15T09:00", "L1"], ["2026-12-17T09:00", "L1"]]);
    // Après une durée (3 jours) : passage à l'échéance.
    const duration = projectSlotLevels(input({ passages: [{ levelId: "L1", effectiveOn: "2026-12-14", origin: "START" }], today: "2026-12-15" }), [slot("2026-12-16"), slot("2026-12-17"), slot("2026-12-21")]);
    expect([...duration.values()]).toEqual(["L1", "L2", "L3"]);
    // Au début de chaque phase : passage au premier jour actif de la phase suivante.
    const phases = projectSlotLevels(
      input({
        natures: [{ effectiveFrom: "2026-11-01", nature: "PHASE_TRANSITION" }],
        passages: [{ levelId: "L1", effectiveOn: "2026-12-14", origin: "START" }],
        hasPhases: true,
        dayOf: (date) => ({ rest: false, restMode: null, phaseId: date < "2027-01-04" ? "A" : "B" }),
        today: "2026-12-15",
      }),
      [slot("2026-12-15"), slot("2027-01-03"), slot("2027-01-13")],
    );
    expect([...phases.values()]).toEqual(["L1", "L1", "L2"]);
  });

  it("17/12/2026 (point 64 v2) : valeur de passage lue comme l'écran l'affiche, quelle que soit l'unité enregistrée", () => {
    // Saisie en séances, puis « Après une durée définie » : l'écran affiche « 2 sem. » ; le passage a lieu après 2 semaines.
    const weeks = deriveLevelPassages(input({ levels: [level(1, 2, "SESSION"), level(2, 2, "SESSION")], passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }] }));
    expect(weeks.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-15", origin: "RULE" }]);
    // Saisie en jours, puis « Après N séances » : 3 séances.
    const sessions = deriveLevelPassages(
      input({
        levels: [level(1, 3, "DAY"), level(2, 3, "DAY")],
        natures: [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" }],
        passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }],
        completions: ["2026-12-02", "2026-12-03", "2026-12-04"].map((date) => ({ date, levelId: "L1" })),
      }),
    );
    expect(sessions.passages).toEqual([{ levelId: "L2", effectiveOn: "2026-12-04", origin: "RULE" }]);
  });

  it("D-703 (17/12/2026) : début de chaque palier sur la frise — passages enregistrés puis dérivés jusqu'à la fin, règles existantes", () => {
    // Durée : 3 jours par palier depuis le 29/11 ; aujourd'hui le 30/11 ; projection jusqu'au 10/12.
    const duration = projectLevelStarts(input({ today: "2026-11-30" }), [], "2026-12-10");
    expect(duration.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["L1", "2026-11-29"], ["L2", "2026-12-02"], ["L3", "2026-12-05"]]);
    // Séances : les créneaux planifiés non commencés comptent ; un créneau commencé non complété ne compte pas.
    const slots = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].map((date, index) => ({ key: `k${index}`, date, started: index === 0 }));
    const sessions = projectLevelStarts(input({ today: "2026-12-01", levels: [level(1, 2, "SESSION"), level(2, 2, "SESSION")], natures: [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" }] }), slots, "2026-12-10");
    // Hermann, 18/12/2026 : le palier commence à sa première séance (comme l'agenda) — 12/02 et 12/03 en L1, L2 au créneau du 12/04.
    // [Jour de la 2e séance (12/03) — remplacé.]
    expect(sessions.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["L1", "2026-11-29"], ["L2", "2026-12-04"]]);
    // Hermann, 18/12/2026 (« Après N séances : KO ») : P1 déclenché après 2 séances de la référence ; les créneaux planifiés de la
    // référence comptent, puis ceux de P1 pour P2.
    const fromReference = projectLevelStarts(
      input({ today: "2026-12-01", passages: [], referenceStart: "2026-12-01", levels: [level(1, 2, "SESSION"), level(2, 2, "SESSION")], natures: [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" }] }),
      ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"].map((date, index) => ({ key: `k${index}`, date, started: false })),
      "2026-12-10",
    );
    // Première séance de chaque palier (12/01 et 12/02 en référence, 12/03 et 12/04 en P1).
    expect(fromReference.map((passage) => [passage.levelId, passage.effectiveOn])).toEqual([["L1", "2026-12-03"], ["L2", "2026-12-05"]]);
    // Manuel : aucun passage futur.
    expect(projectLevelStarts(input({ today: "2026-11-30", natures: [{ effectiveFrom: "2026-11-01", nature: "MANUAL" }] }), [], "2026-12-10")).toHaveLength(1);
  });

  it("D-705 (cas du 17/01) : palier démarré sur des repos en début de phase ; le suivant commence au début de la phase qui suit, même sur un repos intégré (14/02)", () => {
    // Renforcement jusqu'au 16/01 ; Marche à partir du 17/01, 17 et 18/01 en repos intégrés ; Course à partir du 14/02, 14 et 15/02 en repos.
    const dayOf = (date: string): LevelCalendarDay => {
      const phaseId = date < "2027-01-17" ? "renfo" : date < "2027-02-14" ? "marche" : "course";
      const rest = ["2027-01-17", "2027-01-18", "2027-02-14", "2027-02-15"].includes(date);
      return { rest, restMode: rest ? "INTEGRATED" : null, phaseId };
    };
    const derivation = deriveLevelPassages(
      input({ dayOf, hasPhases: true, natures: [{ effectiveFrom: "2026-11-01", nature: "PHASE_TRANSITION" }], passages: [{ levelId: "L1", effectiveOn: "2027-01-17", origin: "START" }], lastDay: "2027-02-20", today: "2027-02-20" }),
    );
    expect(derivation.passages).toEqual([{ levelId: "L2", effectiveOn: "2027-02-14", origin: "RULE" }]);
    // Agenda : la première séance de P2 est la suivante (16/02).
    const slots = ["2027-02-12", "2027-02-16"].map((date) => ({ key: date, date, started: false }));
    const projected = projectSlotLevels(
      input({ dayOf, hasPhases: true, natures: [{ effectiveFrom: "2026-11-01", nature: "PHASE_TRANSITION" }], passages: [{ levelId: "L1", effectiveOn: "2027-01-17", origin: "START" }], lastDay: "2027-02-20", today: "2027-02-10" }),
      slots,
    );
    expect([...projected.values()]).toEqual(["L1", "L2"]);
  });

  it("D-705 Par phase : chaque palier commence au début de sa phase ; paliers sautant une phase ; phase insérée ; « Non atteint »", () => {
    // Phases A (jusqu'au 09/12), B (10 au 19/12), C (20 au 29/12), D (à partir du 30/12).
    const dayOf = (date: string): LevelCalendarDay => ({ rest: false, restMode: null, phaseId: date < "2026-12-10" ? "A" : date < "2026-12-20" ? "B" : date < "2026-12-30" ? "C" : "D" });
    const on = (position: number, phaseId: string | null): RoutineLevel => ({ ...level(position, null, null), startPhaseId: phaseId });
    const phaseInput = (levels: RoutineLevel[], phases = dayOf) =>
      input({ dayOf: phases, levels, hasPhases: true, natures: [{ effectiveFrom: "2026-11-01", nature: "PHASE_TRANSITION" }], passages: [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" }], today: "2027-01-10" });
    const dates = (levels: RoutineLevel[], phases = dayOf) => deriveLevelPassages(phaseInput(levels, phases)).passages.map((passage) => [passage.levelId, passage.effectiveOn]);
    // Une phase par palier.
    expect(dates([on(1, "A"), on(2, "B"), on(3, "C")])).toEqual([["L2", "2026-12-10"], ["L3", "2026-12-20"]]);
    // Paliers sautant une phase : P1 sur A (A et B), P2 sur C, P3 sur D.
    expect(dates([on(1, "A"), on(2, "C"), on(3, "D")])).toEqual([["L2", "2026-12-20"], ["L3", "2026-12-30"]]);
    // Phase B' insérée plus tard entre A et C : elle appartient à P1, les réglages ne changent pas.
    const inserted = (date: string): LevelCalendarDay => ({ rest: false, restMode: null, phaseId: date < "2026-12-10" ? "A" : date < "2026-12-15" ? "B2" : date < "2026-12-20" ? "B" : date < "2026-12-30" ? "C" : "D" });
    expect(dates([on(1, "A"), on(2, "C")], inserted)).toEqual([["L2", "2026-12-20"]]);
    // Palier « Non atteint » (sans phase) : jamais atteint, ni les suivants.
    expect(dates([on(1, "A"), on(2, "B"), on(3, null)])).toEqual([["L2", "2026-12-10"]]);
    // Phase supprimée ensuite (absente du calendrier) : jamais atteint.
    expect(dates([on(1, "A"), on(2, "X")])).toEqual([]);
  });

  it("Q5-7 A : premier palier actif dès l'enregistrement, ou au début de la routine s'il est postérieur", () => {
    expect(firstLevelActivation("2026-12-01", "2026-12-14")).toBe("2026-12-14");
    expect(firstLevelActivation("2027-01-04", "2026-12-14")).toBe("2027-01-04");
  });
});

describe("routineLevels — matrice", () => {
  const reference = new Map<string, unknown>([["p1", 10]]);
  const empty: LevelMatrix = { levels: [], values: new Map() };

  it("premier palier = référence ; nouveau palier = copie du précédent ; insertion renumérote", () => {
    const one = insertLevel(empty, { id: "a", routineId: "r", afterLevelId: null, reference });
    expect(one.values.get("a")).toEqual(reference);
    const withEdit: LevelMatrix = { levels: one.levels.map((l) => ({ ...l, passValue: 4, passUnit: "DAY" })), values: new Map([["a", new Map([["p1", 12]])]]) };
    const two = insertLevel(withEdit, { id: "b", routineId: "r", afterLevelId: null, reference });
    expect(two.values.get("b")).toEqual(new Map([["p1", 12]]));
    expect(two.levels.map((l) => [l.id, l.position, l.passValue])).toEqual([["a", 1, 4], ["b", 2, 4]]);
    const three = insertLevel(two, { id: "c", routineId: "r", afterLevelId: "a", reference });
    expect(three.levels.map((l) => [l.id, l.position])).toEqual([["a", 1], ["c", 2], ["b", 3]]);
  });

  it("palier actif et passés non supprimables ; suppression d'un futur renumérote", () => {
    let matrix = insertLevel(empty, { id: "a", routineId: "r", afterLevelId: null, reference });
    matrix = insertLevel(matrix, { id: "b", routineId: "r", afterLevelId: null, reference });
    matrix = insertLevel(matrix, { id: "c", routineId: "r", afterLevelId: null, reference });
    const protectedIds = protectedLevelIds([{ levelId: "a", effectiveOn: "2026-12-01", origin: "START" }], [{ levelId: "b", effectiveOn: "2026-12-05", origin: "RULE" }], "2026-12-10");
    expect(() => removeLevel(matrix, "b", protectedIds)).toThrow(LevelMatrixError);
    expect(removeLevel(matrix, "c", protectedIds).levels.map((l) => l.id)).toEqual(["a", "b"]);
    expect(pastLevelIds(matrix.levels, "b")).toEqual(new Set(["a"]));
  });

  it("Q5-5 A : paramètre ajouté en cours — passés « — », actif et futurs = référence", () => {
    let matrix = insertLevel(empty, { id: "a", routineId: "r", afterLevelId: null, reference });
    matrix = insertLevel(matrix, { id: "b", routineId: "r", afterLevelId: null, reference });
    const added = addTrackedParameter(matrix, "p2", 30, new Set(["a"]));
    expect(added.values.get("a")?.has("p2")).toBe(false);
    expect(added.values.get("b")?.get("p2")).toBe(30);
  });
});

describe("D-708 — chaque palier porte ce qui le déclenche (Hermann, 18/12/2026)", () => {
  const sessions = [{ effectiveFrom: "2026-11-01", nature: "SESSIONS" as const }];
  const start = [{ levelId: "L1", effectiveOn: "2026-12-01", origin: "START" as const }];
  const done = (levelId: string | null, ...days: string[]) => days.map((date) => ({ date, levelId }));

  it("P1 à 0 : actif dès le début dans chaque mode (séances, durée, manuel, Par phase)", () => {
    const levels = [level(1, 0, "SESSION"), level(2, 3, "SESSION")];
    for (const nature of ["SESSIONS", "DURATION", "MANUAL", "PHASE_TRANSITION"] as const) {
      const result = deriveLevelPassages(input({ levels, natures: [{ effectiveFrom: "2026-11-01", nature }], passages: start, hasPhases: true, today: "2026-12-01" }));
      expect([nature, result.activeLevelId, result.passages]).toEqual([nature, "L1", []]);
    }
  });

  it("P1 à 2 semaines : la référence s'exécute d'abord, P1 commence 14 jours après", () => {
    const levels = [level(1, 2, "WEEK"), level(2, 1, "WEEK")];
    const before = deriveLevelPassages(input({ levels, passages: [], referenceStart: "2026-12-01", today: "2026-12-14" }));
    expect(before).toEqual({ activeLevelId: null, passages: [] });
    const after = deriveLevelPassages(input({ levels, passages: [], referenceStart: "2026-12-01", today: "2026-12-16" }));
    expect(after).toEqual({ activeLevelId: "L1", passages: [{ levelId: "L1", effectiveOn: "2026-12-15", origin: "RULE" }] });
  });

  it("P1 à 8 séances : séances complétées dans la référence, depuis son début", () => {
    const levels = [level(1, 8, "SESSION"), level(2, 2, "SESSION")];
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"];
    const base = { levels, natures: sessions, passages: [], referenceStart: "2026-12-01", today: "2026-12-10" };
    // Une séance avant le début de la référence ne compte pas.
    expect(deriveLevelPassages(input({ ...base, completions: done(null, "2026-11-30", ...days) })).activeLevelId).toBeNull();
    const result = deriveLevelPassages(input({ ...base, completions: done(null, ...days, "2026-12-08") }));
    expect(result).toEqual({ activeLevelId: "L1", passages: [{ levelId: "L1", effectiveOn: "2026-12-08", origin: "RULE" }] });
  });

  it("P2 après N séances exécutées dans P1", () => {
    const levels = [level(1, 0, "SESSION"), level(2, 3, "SESSION"), level(3, 9, "SESSION")];
    const result = deriveLevelPassages(input({ levels, natures: sessions, passages: start, completions: done("L1", "2026-12-02", "2026-12-03", "2026-12-04"), today: "2026-12-10" }));
    expect(result).toEqual({ activeLevelId: "L2", passages: [{ levelId: "L2", effectiveOn: "2026-12-04", origin: "RULE" }] });
  });

  it("P2 après la durée passée dans P1", () => {
    const levels = [level(1, 0, "DAY"), level(2, 10, "DAY"), level(3, 20, "DAY")];
    const result = deriveLevelPassages(input({ levels, passages: start, today: "2026-12-15" }));
    expect(result).toEqual({ activeLevelId: "L2", passages: [{ levelId: "L2", effectiveOn: "2026-12-11", origin: "RULE" }] });
  });

  it("dernier palier : jusqu'à la fin de la routine", () => {
    const levels = [level(1, 0, "DAY"), level(2, 2, "DAY")];
    const result = deriveLevelPassages(input({ levels, passages: start, today: "2027-03-01" }));
    expect(result).toEqual({ activeLevelId: "L2", passages: [{ levelId: "L2", effectiveOn: "2026-12-03", origin: "RULE" }] });
  });

  it("nouveau palier : P1 créé à 0 ; palier suivant copié, au moins 1", () => {
    const empty = insertLevel({ levels: [], values: new Map() }, { id: "L1", routineId: "r", afterLevelId: null, reference: new Map() });
    expect(empty.levels[0]!.passValue).toBe(0);
    const second = insertLevel(empty, { id: "L2", routineId: "r", afterLevelId: null, reference: new Map() });
    expect(second.levels[1]!.passValue).toBe(1);
  });

  it("recette du 18/12/2026, point 147 : séances faites avant le début de la routine, après l'enregistrement des paliers — elles comptent pour la référence", () => {
    const base = {
      levels: [level(1, 2, "SESSION"), level(2, 3, "SESSION")],
      natures: [{ effectiveFrom: "2026-12-18", nature: "SESSIONS" as const }],
      passages: [],
      referenceStart: "2026-12-26",
      completions: [{ date: "2026-12-18", levelId: null }, { date: "2026-12-18", levelId: null }, { date: "2026-12-17", levelId: null }],
    };
    // Sans date d'enregistrement : rien ne compte avant le 26 (le palier recule à chaque séance faite).
    expect(deriveLevelPassages(input({ ...base, today: "2026-12-26" })).activeLevelId).toBeNull();
    // Paliers enregistrés le 18 : les deux séances du 18 comptent (pas celle du 17) ; P1 commence au début de la routine.
    const counted = deriveLevelPassages(input({ ...base, referenceCountFrom: "2026-12-18", today: "2026-12-26" }));
    expect([counted.activeLevelId, counted.passages]).toEqual(["L1", [{ levelId: "L1", effectiveOn: "2026-12-26", origin: "RULE" }]]);
    expect(deriveLevelPassages(input({ ...base, referenceCountFrom: "2026-12-18", today: "2026-12-20" })).activeLevelId).toBeNull();
    // Agenda : premier créneau du 26 en P1.
    const slots = ["2026-12-26", "2026-12-27"].map((date, index) => ({ key: `k${index}`, date, started: false }));
    expect([...projectSlotLevels(input({ ...base, referenceCountFrom: "2026-12-18", today: "2026-12-18" }), slots)]).toEqual([["k0", "L1"], ["k1", "L1"]]);
  });
});
