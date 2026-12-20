import { describe, expect, it } from "@jest/globals";

import { addCycle, cycleRemovalCarries, deloadDays, deloadPhaseIds, insertCycle, isCycleSetting, removeCycle } from "@/domain/programs/deloadCycles";
import type { MutationContext, MutationResult } from "@/domain/programs/phaseMutations";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting, parseCalendarSetting, serializeCalendarSetting, type CalendarSetting } from "@/domain/programs/ProgramStructure";

/**
 * D-711 (Hermann, 20/12/2026) : « dans ce format, le « + » d'une phase et l'appui long « Ajouter avant / après » ajoutent un cycle
 * entier (Charge N puis Allégée N) ; supprimer une charge supprime aussi son Allégée (règles de fin libre / fin fixe de D-703
 * appliquées à la durée du cycle) ».
 */

const START = "2027-01-04"; // lundi
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const base = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `p${index}`);

function context(setting: CalendarSetting, today = "2027-01-01", endFixed = false): MutationContext {
  return { calendar: computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting }]), today, endFixed, anchorDate: START };
}
function ok(result: MutationResult): CalendarSetting {
  if (result.status === "REFUSED") throw new Error(`Refusé : ${result.reason}`);
  return result.setting;
}
const shape = (setting: CalendarSetting) => setting.phases.map((phase) => `${phase.name}:${phase.periods}:${phase.cycle}`);

describe("D-711 — programme en cycles", () => {
  it("le format pose le rôle des phases, conservé à l'enregistrement ; jours allégés = jours des phases Allégée", () => {
    expect(isCycleSetting(base)).toBe(true);
    expect(isCycleSetting(newProgramSetting(28))).toBe(false);
    expect(parseCalendarSetting(serializeCalendarSetting(base)).phases.map((phase) => phase.cycle)).toEqual(["LOAD", "DELOAD", "LOAD", "DELOAD", "LOAD", "DELOAD"]);
    const calendar = computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: base }]);
    const days = deloadDays(calendar, deloadPhaseIds([{ setting: base }]));
    expect(days).toHaveLength(21);
    expect(days[0]).toBe("2027-01-25");
  });

  it("« + » : un cycle entier à la fin (Charge 4 de la durée de la précédente, Allégée 4) ; fin libre, le programme s'allonge", () => {
    const next = ok(addCycle(base, ["n1", "n2"], names, context(base)));
    expect(shape(next).slice(-2)).toEqual(["Charge 4:3:LOAD", "Allégée 4:1:DELOAD"]);
    expect(next.phases).toHaveLength(8);
  });

  it("« + » en fin fixe : confirmation pour reporter la fin", () => {
    const result = addCycle(base, ["n1", "n2"], names, context(base, "2027-01-01", true));
    expect(result.status).toBe("CONFIRM");
  });

  it("« Ajouter avant » une charge : cycle inséré avant son cycle, numérotation suivie", () => {
    const next = ok(insertCycle(base, ["n1", "n2"], "p2", "BEFORE", names, context(base)));
    expect(shape(next)).toEqual([
      "Charge 1:3:LOAD",
      "Allégée 1:1:DELOAD",
      "Charge 2:3:LOAD",
      "Allégée 2:1:DELOAD",
      "Charge 3:3:LOAD",
      "Allégée 3:1:DELOAD",
      "Charge 4:3:LOAD",
      "Allégée 4:1:DELOAD",
    ]);
    expect(next.phases[2]!.id).toBe("n1");
  });

  it("« Ajouter après » une allégée : après son cycle", () => {
    const next = ok(insertCycle(base, ["n1", "n2"], "p1", "AFTER", names, context(base)));
    expect(next.phases.map((phase) => phase.id).slice(0, 4)).toEqual([base.phases[0]!.id, "p1", "n1", "n2"]);
  });

  it("supprimer une charge supprime aussi son Allégée ; fin libre, le programme raccourcit ; un nom changé est gardé", () => {
    const renamed = { ...base, phases: base.phases.map((phase) => (phase.id === "p4" ? { ...phase, name: "Force" } : phase)) };
    const next = ok(removeCycle(renamed, "p2", names, context(renamed)));
    expect(shape(next)).toEqual(["Charge 1:3:LOAD", "Allégée 1:1:DELOAD", "Force:3:LOAD", "Allégée 2:1:DELOAD"]);
    // Supprimer l'allégée retire aussi son cycle.
    expect(ok(removeCycle(base, "p3", names, context(base))).phases).toHaveLength(4);
  });

  it("fin fixe : reports D-703 proposés pour la durée du cycle", () => {
    expect(cycleRemovalCarries(base, "p2")).toEqual(["PREVIOUS", "NEXT", "END"]);
    expect(cycleRemovalCarries(base, base.phases[0]!.id)).toEqual(["NEXT", "END"]);
    const next = ok(removeCycle(base, "p2", names, context(base, "2027-01-01", true), "PREVIOUS"));
    expect(next.phases.map((phase) => phase.periods + phase.adjustDays / 7).reduce((a, b) => a + b, 0)).toBe(12);
  });

  it("cycle commencé : suppression refusée", () => {
    expect(removeCycle(base, base.phases[0]!.id, names, context(base, "2027-01-06")).status).toBe("REFUSED");
  });
});
