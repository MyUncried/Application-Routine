import { describe, expect, it } from "@jest/globals";

import { PROGRAM_END } from "@/domain/programs/programMilestones";

import { draftFromRoutine, initialDraft, toRoutineDraft } from "../planningDraft";

/** D-698 : échéances du brouillon de planification — défauts, relecture d'une routine, sans répétition aucune fin. */
describe("D-698 — brouillon de planification", () => {
  const repetition = { unit: "DAY" as const, every: 1, weekdays: [], end: { kind: "UNTIL" as const, date: "2030-08-31" } };

  it("nouveau brouillon : « À une date » (le défaut de la fin rattachée est posé par l'écran)", () => {
    const draft = initialDraft("2030-08-10", [], new Date(2030, 0, 1));
    expect([draft.startMilestone, draft.endMilestone]).toEqual([null, null]);
  });

  it("routine relue : échéances reprises ; enregistrées ; sans répétition, aucune fin à une échéance", () => {
    const form = draftFromRoutine({ entries: [], startDate: "2030-08-10", time: "08:00", repetition, startMilestone: { kind: "PHASE_START", phaseId: "b" }, endMilestone: PROGRAM_END });
    expect(form.startMilestone).toEqual({ kind: "PHASE_START", phaseId: "b" });
    expect(toRoutineDraft(form, "R")).toMatchObject({ startMilestone: { kind: "PHASE_START", phaseId: "b" }, endMilestone: PROGRAM_END });
    expect(toRoutineDraft({ ...form, repetitionOn: false }, "R").endMilestone).toBeNull();
    expect(draftFromRoutine({ entries: [], startDate: "2030-08-10", time: "08:00", repetition: null, endMilestone: PROGRAM_END }).endMilestone).toBeNull();
  });
});
