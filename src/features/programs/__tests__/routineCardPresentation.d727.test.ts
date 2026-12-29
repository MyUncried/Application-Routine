import { describe, expect, it } from "@jest/globals";

import { routineLevelsLine, routineRhythmText, routineSessionText, routineSessionsLine } from "@/features/programs/routineCardPresentation";

/** D-727 (Hermann, 29/12/2026 ; Figma PROG 18e) — textes de la carte de la routine sélectionnée. */
describe("D-727 — carte de la routine sélectionnée", () => {
  it("séances : nom de la séance unique s'il diffère de la routine ; plusieurs séances « Séance A · Séance B · +1 »", () => {
    expect(routineSessionsLine("Force", ["Force"])).toBeNull();
    expect(routineSessionsLine("Force", ["Gainage"])).toBe("Gainage");
    expect(routineSessionsLine("Force", ["Séance A", "Séance B"])).toBe("Séance A · Séance B");
    expect(routineSessionsLine("Force", ["Séance A", "Séance B", "Séance C"])).toBe("Séance A · Séance B · +1");
    expect(routineSessionsLine("Force", [])).toBeNull();
  });

  it("planification : nombre de jours et rythme, sans le nom des jours ; « Séance de … à … »", () => {
    const end = { kind: "UNTIL", date: "2031-01-01" } as const;
    expect(routineRhythmText({ unit: "WEEK", every: 2, weekdays: [1, 4], end })).toBe("2 jours toutes les 2 semaines");
    expect(routineRhythmText({ unit: "WEEK", every: 1, weekdays: [1, 3, 5], end })).toBe("3 jours par semaine");
    expect(routineRhythmText({ unit: "WEEK", every: 1, weekdays: [2], end })).toBe("1 jour par semaine");
    expect(routineRhythmText({ unit: "DAY", every: 1, weekdays: [], end })).toBe("Tous les jours");
    expect(routineRhythmText({ unit: "DAY", every: 3, weekdays: [], end })).toBe("Tous les 3 jours");
    expect(routineSessionText("12'35\"", "8 h")).toBe("Séance de 12'35\" à 8 h");
    expect(routineSessionText("", "8 h")).toBe("Séance à 8 h");
  });

  it("paliers : « Palier N en cours », puis « Palier N+1 dans … » ; rien après le dernier", () => {
    const outlook = { starts: [], active: 2, next: { rank: 3, date: "2030-08-26", sessions: 4 } };
    expect(routineLevelsLine(outlook, "SESSIONS", 3, "2030-08-12")).toEqual({ kind: "LEVELS", primary: "Palier 2 en cours", secondary: "Palier 3 dans 4 séances" });
    expect(routineLevelsLine(outlook, "DURATION", 3, "2030-08-12")).toEqual({ kind: "LEVELS", primary: "Palier 2 en cours", secondary: "Palier 3 dans 2 semaines" });
    expect(routineLevelsLine(outlook, "DURATION", 3, "2030-08-25")).toMatchObject({ secondary: "Palier 3 dans 1 jour" });
    expect(routineLevelsLine({ ...outlook, active: 3, next: null }, "SESSIONS", 3, "2030-08-12")).toEqual({ kind: "LEVELS", primary: "Palier 3 en cours", secondary: null });
    expect(routineLevelsLine(null, null, 0, "2030-08-12")).toEqual({ kind: "ADD" });
    // Hermann, 29/12/2026 : avant le premier palier, « Paramètres de référence ».
    expect(routineLevelsLine({ ...outlook, active: null, next: { rank: 1, date: "2030-08-26", sessions: 4 } }, "SESSIONS", 3, "2030-08-12")).toEqual({ kind: "LEVELS", primary: "Paramètres de référence", secondary: "Palier 1 dans 4 séances" });
  });
});
