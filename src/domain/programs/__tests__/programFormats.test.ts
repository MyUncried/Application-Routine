import { describe, expect, it } from "@jest/globals";

import { deloadSetting, deloadShape, isProgramFormatAvailable } from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";

const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Décharge ${n}` };
const ids = (index: number) => `p${index}`;

describe("D-704 — formats de programme", () => {
  it("Programme libre et Cycles avec décharge proposés ; Blocs et Objectif date en attente (19/12/2026)", () => {
    expect(isProgramFormatAvailable("FREE")).toBe(true);
    expect(isProgramFormatAvailable("DELOAD")).toBe(true);
    expect(isProgramFormatAvailable("BLOCKS")).toBe(false);
    expect(isProgramFormatAvailable("TARGET_DATE")).toBe(false);
  });

  it("Cycles avec décharge : Charge 1, Décharge 1… ; durée = cycles × (charge + 1) périodes ; phases affichées", () => {
    const setting = deloadSetting(newProgramSetting(42), 3, 3, names, ids);
    expect(setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([
      ["Charge 1", 3],
      ["Décharge 1", 1],
      ["Charge 2", 3],
      ["Décharge 2", 1],
      ["Charge 3", 3],
      ["Décharge 3", 1],
    ]);
    expect(setting.phases[0]!.id).toBe("phase-1");
    expect(new Set(setting.phases.map((phase) => phase.id)).size).toBe(6);
    expect(setting.prescribedDays).toBe(84);
    expect(setting.phasesHidden).toBeUndefined();
    expect(setting.periodMode).toBe("CALENDAR");
    expect(deloadShape(setting)).toEqual({ cycles: 3, loadPeriods: 3 });
  });

  it("période personnalisée de 10 jours gardée ; bornes 1–12 cycles, 1–8 périodes de charge", () => {
    const base = { ...newProgramSetting(42), periodMode: "ROLLING" as const, periodDays: 10 };
    const setting = deloadSetting(base, 2, 4, names, ids);
    expect(setting.prescribedDays).toBe(100);
    expect(setting.periodDays).toBe(10);
    expect(deloadSetting(base, 40, 20, names, ids).phases).toHaveLength(24);
    expect(deloadSetting(base, 40, 20, names, ids).phases[0]!.periods).toBe(8);
    expect(deloadSetting(base, 0, 0, names, ids).phases.map((phase) => phase.periods)).toEqual([1, 1]);
  });
});
