import { describe, expect, it } from "@jest/globals";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import {
  blocksPeriods,
  blocksSetting,
  deloadSetting,
  deloadShape,
  isProgramFormatAvailable,
  mondayOnOrAfter,
  PROGRAM_FORMATS,
  recoveryPeriods,
  recoverySetting,
  targetDateSetting,
} from "@/domain/programs/programFormats";
import { newProgramSetting } from "@/domain/programs/ProgramStructure";

const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const targetNames = { base: "Base", development: "Développement", taper: "Affûtage", single: "Préparation" };
const ids = (index: number) => `p${index}`;

describe("D-704 — formats de programme", () => {
  it("20/12/2026 : tous les formats proposés ; Reprise juste sous Programme libre", () => {
    expect(PROGRAM_FORMATS).toEqual(["FREE", "RECOVERY", "BLOCKS", "DELOAD", "TARGET_DATE"]);
    for (const format of PROGRAM_FORMATS) expect(isProgramFormatAvailable(format)).toBe(true);
  });

  it("D-701 : lundi du jour (lundi) ou lundi suivant (dimanche, mercredi)", () => {
    expect(mondayOnOrAfter("2026-12-21")).toBe("2026-12-21");
    expect(mondayOnOrAfter("2026-12-20")).toBe("2026-12-21");
    expect(mondayOnOrAfter("2026-12-23")).toBe("2026-12-28");
  });

  it("D-701 : début un lundi, 4 cycles de 4 semaines — chaque phase fait N × 7 jours, aucune semaine partielle", () => {
    const setting = deloadSetting(newProgramSetting(28), 4, 4, names, ids);
    const calendar = computeProgramCalendar([{ effectiveFrom: "2026-12-21", anchorDate: "2026-12-21", setting }]);
    const charge1 = calendar.days.filter((day) => day.phaseId === setting.phases[0]!.id);
    expect(charge1).toHaveLength(28);
    expect(charge1[0]!.date).toBe("2026-12-21");
  });

  it("Reprise : 6 → 2/2/2 ; 7 → 2/2/3 (l'écart à la dernière) ; minimum 3 → 1/1/1", () => {
    expect(recoveryPeriods(6)).toEqual([2, 2, 2]);
    expect(recoveryPeriods(7)).toEqual([2, 2, 3]);
    expect(recoveryPeriods(2)).toEqual([1, 1, 1]);
    const setting = recoverySetting(newProgramSetting(28), 6, ["Mobilité", "Renforcement", "Retour au sport"], ids);
    expect(setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([["Mobilité", 2], ["Renforcement", 2], ["Retour au sport", 2]]);
    expect(setting.prescribedDays).toBe(42);
  });

  it("Blocs : 4 → 2/1/1 ; 9 → 4/3/2 ; plafond 12 → 6/4/2 (Volume, Intensité, Pic de forme)", () => {
    expect(blocksPeriods(4)).toEqual([2, 1, 1]);
    expect(blocksPeriods(9)).toEqual([4, 3, 2]);
    expect(blocksPeriods(15)).toEqual([6, 4, 2]);
    const setting = blocksSetting(newProgramSetting(28), 9, ["Volume", "Intensité", "Pic de forme"], ids);
    expect(setting.phases.map((phase) => phase.name)).toEqual(["Volume", "Intensité", "Pic de forme"]);
    expect(setting.prescribedDays).toBe(63);
  });

  it("Objectif date : 16 semaines → Base 8, Développement 6, Affûtage 2 ; Durée = Début → échéance", () => {
    const setting = targetDateSetting(newProgramSetting(28), "2026-12-21", "2027-04-11", targetNames, ids);
    expect(setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([["Base", 8], ["Développement", 6], ["Affûtage", 2]]);
    expect(setting.prescribedDays).toBe(112);
    expect(computeProgramCalendar([{ effectiveFrom: "2026-12-21", anchorDate: "2026-12-21", setting }]).end).toBe("2027-04-11");
  });

  it("Objectif date : échéance un samedi — la dernière semaine s'arrête au jour J", () => {
    const setting = targetDateSetting(newProgramSetting(28), "2026-12-21", "2027-04-10", targetNames, ids);
    expect(setting.prescribedDays).toBe(111);
    expect(computeProgramCalendar([{ effectiveFrom: "2026-12-21", anchorDate: "2026-12-21", setting }]).end).toBe("2027-04-10");
  });

  it("Objectif date : moins de 4 périodes — une seule phase « Préparation »", () => {
    const setting = targetDateSetting(newProgramSetting(28), "2026-12-21", "2027-01-10", targetNames, ids);
    expect(setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([["Préparation", 3]]);
  });

  it("Cycles avec décharge : Charge 1, Allégée 1… ; durée = cycles × (charge + 1) périodes ; phases affichées", () => {
    const setting = deloadSetting(newProgramSetting(42), 3, 3, names, ids);
    expect(setting.phases.map((phase) => [phase.name, phase.periods])).toEqual([
      ["Charge 1", 3],
      ["Allégée 1", 1],
      ["Charge 2", 3],
      ["Allégée 2", 1],
      ["Charge 3", 3],
      ["Allégée 3", 1],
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
