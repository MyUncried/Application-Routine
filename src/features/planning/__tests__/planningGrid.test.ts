import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, REMINDER_PRESETS } from "@/domain/planning/Routine";
import { commonCycle, entriesWithGrid, gridFromEntries, gridIssues, rowMention, togglePoint, withCycle, withoutColumn } from "@/features/planning/planningGrid";
import { effectiveName, endLabel, everyLabel, everyPrefix, initialDraft, reminderValueLabel, repetitionLabel, unitLabel } from "@/features/planning/planningDraft";

const entry = (id: string, x = 1, n = 1, positions: readonly number[] = [1]) => ({ id, sessionId: `s-${id}`, frequency: { x, n, positions } });

describe("grille créneaux × rotation (D-519, RM-253 à RM-256, RM-260 à RM-263)", () => {
  it("départ : #1 seul, tous les points posés, « à chaque fois »", () => {
    const grid = gridFromEntries([entry("a"), entry("b")]);
    expect(grid).toEqual({ cycle: 1, points: [[true], [true]] });
    expect(rowMention(grid.points[0]!)).toBe("à chaque fois");
  });

  it("cycle 1..7 : allonger pointe les nouvelles colonnes ; au-delà de 7, borné", () => {
    const grid = withCycle(gridFromEntries([entry("a")]), 3);
    expect(grid.points).toEqual([[true, true, true]]);
    expect(withCycle(grid, 9).cycle).toBe(7);
    expect(withCycle(grid, 0).cycle).toBe(1);
  });

  it("raccourcir : colonnes retirées avec leurs points ; ligne vidée → jouée partout ; le reste est conservé", () => {
    const grid = { cycle: 3, points: [[true, true, false], [false, false, true]] };
    expect(withCycle(grid, 2).points).toEqual([[true, true], [true, true]]);
    expect(withCycle({ cycle: 3, points: [[true, false, true], [false, true, true]] }, 2).points).toEqual([[true, false], [false, true]]);
  });

  it("au moins un point par ligne et par colonne ; colonne hors cycle sans effet", () => {
    const grid = { cycle: 2, points: [[true, true], [true, false]] };
    expect(togglePoint(grid, 1, 0)).toBe(grid); // dernier point de la ligne
    expect(togglePoint({ cycle: 2, points: [[true, false], [false, true]] }, 0, 0).points[0]![0]).toBe(true); // dernier de la colonne
    expect(togglePoint(grid, 0, 1)).toBe(grid); // dernier de la colonne 2
    expect(togglePoint(grid, 0, 0).points).toEqual([[false, true], [true, false]]);
    expect(togglePoint(grid, 0, 5)).toBe(grid);
  });

  it("mention « x fois sur n » calculée en direct ; une colonne → « à chaque fois »", () => {
    expect(rowMention([true, false, true])).toBe("2 fois sur 3");
    expect(rowMention([true])).toBe("à chaque fois");
  });

  it("enregistrement : n = cycle, positions = colonnes pointées", () => {
    const entries = [entry("a"), entry("b")];
    expect(entriesWithGrid(entries, { cycle: 3, points: [[true, true, true], [true, false, true]] }).map((item) => item.frequency)).toEqual([
      { x: 3, n: 3, positions: [1, 2, 3] },
      { x: 2, n: 3, positions: [1, 3] },
    ]);
  });

  it("planifications existantes : n différents → plus petit multiple commun, mêmes occurrences ; > 7 signalé", () => {
    const entries = [entry("a", 1, 2, [1]), entry("b", 2, 3, [1, 3])];
    expect(commonCycle(entries)).toBe(6);
    expect(gridFromEntries(entries).points).toEqual([
      [true, false, true, false, true, false],
      [true, false, true, true, false, true],
    ]);
    expect(gridIssues(gridFromEntries([entry("a", 1, 4, [1]), entry("b", 1, 3, [2])]))).toContain("CYCLE_TOO_LONG");
    expect(gridIssues({ cycle: 2, points: [[true, false]] })).toEqual(["EMPTY_SLOT"]);
    expect(gridIssues(gridFromEntries([{ ...entry("a"), frequency: EVERY_TIME }]))).toEqual([]);
  });

  // Recette du 27/12/2026 (Hermann : « réduire le nombre de colonnes par défaut à 2 […] tous leurs points sont sélectionnées » ; « un
  // appui long sur le titre d'un colonne permet de la supprimer via un popover, les deux premières colonnes ne peuvent être supprimées »).
  it("nouvelle planification : deux créneaux, tous les points posés ; planification existante : cycle enregistré", () => {
    expect(initialDraft("2030-08-05", [entry("a"), entry("b")], new Date(2030, 0, 1)).grid).toEqual({ cycle: 2, points: [[true, true], [true, true]] });
    expect(initialDraft("2030-08-05", [], new Date(2030, 0, 1)).grid.cycle).toBe(2);
    expect(gridFromEntries([entry("a")]).cycle).toBe(1);
    expect(gridFromEntries([entry("a", 1, 7, [3])]).cycle).toBe(7);
  });

  it("supprimer un créneau : ses points partent, les suivants avancent ; ligne vidée → jouée partout ; #1 et #2 non supprimables", () => {
    const grid = { cycle: 4, points: [[true, true, false, true], [false, false, true, false]] };
    expect(withoutColumn(grid, 2)).toEqual({ cycle: 3, points: [[true, true, true], [true, true, true]] });
    expect(withoutColumn(grid, 3)).toEqual({ cycle: 3, points: [[true, true, false], [false, false, true]] });
    expect(withoutColumn(grid, 0)).toBe(grid);
    expect(withoutColumn(grid, 1)).toBe(grid);
    expect(withoutColumn(grid, 4)).toBe(grid);
  });
});

describe("répétition et nom (RM-257, RM-258)", () => {
  it("accord de « toutes les » / « tous les » avec l'unité", () => {
    expect(everyLabel("WEEK")).toBe("toutes les");
    expect(everyLabel("DAY")).toBe("tous les");
    expect([unitLabel("WEEK", 1), unitLabel("WEEK", 2), unitLabel("DAY", 1), unitLabel("DAY", 3)]).toEqual(["semaine", "semaines", "jour", "jours"]);
  });

  // D-553 (21/11/2026) : nom généré — Séance seule, ou noms dans l'ordre reliés par « + » ; il suit la composition ; un nom
  // saisi reste fixe. [RM-258 : « vide à plusieurs » — remplacé.]
  it("nom : généré depuis les Séances (« + » à plusieurs), suit la composition ; saisie prioritaire (D-553)", () => {
    const nameOf = (sessionId: string) => ({ "s-a": "Alpha", "s-b": "Bravo" })[sessionId];
    expect(effectiveName({ name: "", nameEdited: false, entries: [entry("a")] }, nameOf)).toBe("Alpha");
    expect(effectiveName({ name: "", nameEdited: false, entries: [entry("a"), entry("b")] }, nameOf)).toBe("Alpha + Bravo");
    expect(effectiveName({ name: "", nameEdited: false, entries: [entry("b"), entry("a")] }, nameOf)).toBe("Bravo + Alpha");
    expect(effectiveName({ name: "Genou", nameEdited: true, entries: [entry("a"), entry("b")] }, nameOf)).toBe("Genou");
    expect(effectiveName({ name: "Genou", nameEdited: true, entries: [entry("a")] }, nameOf)).toBe("Genou");
    expect(effectiveName({ name: "", nameEdited: true, entries: [entry("a")] }, nameOf)).toBe("");
  });
});

describe("format en lignes (D-697, Hermann, 13/12/2026)", () => {
  it("préfixe de la roulette accordé automatiquement à l'unité : « Toutes les » avec semaines, « Tous les » avec jours", () => {
    expect(everyPrefix("WEEK")).toBe("Toutes les");
    expect(everyPrefix("DAY")).toBe("Tous les");
  });

  it("valeur de la ligne Répétition : formes naturelles au singulier, « Aucune » sans répétition", () => {
    expect(repetitionLabel({ repetitionOn: false, unit: "WEEK", every: 2 })).toBe("Aucune");
    expect(repetitionLabel({ repetitionOn: true, unit: "WEEK", every: 1 })).toBe("Toutes les semaines");
    expect(repetitionLabel({ repetitionOn: true, unit: "WEEK", every: 2 })).toBe("Toutes les 2 semaines");
    expect(repetitionLabel({ repetitionOn: true, unit: "DAY", every: 1 })).toBe("Tous les jours");
    expect(repetitionLabel({ repetitionOn: true, unit: "DAY", every: 3 })).toBe("Tous les 3 jours");
  });

  it("valeur de la ligne Fin : « Jusqu'au <date> » ou « Pendant N <unité> »", () => {
    const format = (date: string) => `<${date}>`;
    expect(endLabel({ endKind: "UNTIL", endDate: "2026-10-12", endCount: 4, endUnit: "WEEK" }, format)).toBe("Jusqu’au <2026-10-12>");
    expect(endLabel({ endKind: "FOR", endDate: "2026-10-12", endCount: 4, endUnit: "WEEK" }, format)).toBe("Pendant 4 semaines");
    expect(endLabel({ endKind: "FOR", endDate: "2026-10-12", endCount: 1, endUnit: "DAY" }, format)).toBe("Pendant 1 jour");
  });

  it("valeur et libellés du Rappel : Sans, 5 min, 15 min, 30 min, 1 h, 2 h, 4 h, 24 h, délais personnalisés", () => {
    expect([null, 5, 15, 30, 60, 120, 240, 1440].map(reminderValueLabel)).toEqual(["Sans", "5 min", "15 min", "30 min", "1 h", "2 h", "4 h", "24 h"]);
    expect([45, 90].map(reminderValueLabel)).toEqual(["45 min", "1 h 30"]);
    // Recette du 14/12/2026 (KO « Rappel ») : délais proposés de la roulette (« Sans » en plus, plus de « Autre… »).
    // [D-697 : 5, 15, 30, 60, 120 et « Autre… » — remplacé.]
    expect(REMINDER_PRESETS).toEqual([5, 15, 30, 60, 120, 240, 1440]);
  });
});
