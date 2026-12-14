import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, validateRoutineDraft } from "@/domain/planning/Routine";
import { reminderWheelValues } from "@/features/planning/PlanningScreen";
import { draftFromRoutine, initialDraft, toRoutineDraft, withUnit } from "@/features/planning/planningDraft";

/** Recette du 14/12/2026 (Hermann) — brouillon de la planification : KO « Fin », constat d, KO « Rappel ». */
const entries = [{ id: "e", sessionId: "s", frequency: EVERY_TIME }];
const now = new Date(2030, 0, 1);

describe("recette du 14/12/2026 — brouillon", () => {
  it("constat d : aucun jour coché par défaut ; passage aux semaines → aucun jour ; enregistrement refusé (NO_WEEKDAY)", () => {
    const form = ({ ...initialDraft("2030-08-05", entries, now), repetitionOn: true });
    expect(form.weekdays).toEqual([]);
    expect(validateRoutineDraft(toRoutineDraft(form, "x"))).toContain("NO_WEEKDAY");
    const days = withUnit({ ...form, weekdays: [1, 4] }, "DAY");
    expect(days.weekdays).toEqual([1, 4]);
    expect(withUnit(days, "WEEK").weekdays).toEqual([]);
    expect(draftFromRoutine({ entries, startDate: "2030-08-05", time: "08:00", repetition: null }).weekdays).toEqual([]);
  });

  // [KO « Fin » : unité du « pendant » indépendante de la répétition — remplacé par PLANIF-PENDANT-JUSQUAU (14/12/2026),
  // voir `planningPendantJusquau.test.ts`.]

  it("KO « Rappel » : roulette Sans + délais proposés ; un délai enregistré hors liste y est inséré à sa place", () => {
    expect(reminderWheelValues(15)).toEqual([0, 5, 15, 30, 60, 120, 240, 1440]);
    expect(reminderWheelValues(null)).toEqual([0, 5, 15, 30, 60, 120, 240, 1440]);
    expect(reminderWheelValues(45)).toEqual([0, 5, 15, 30, 45, 60, 120, 240, 1440]);
    expect(reminderWheelValues(2880)).toEqual([0, 5, 15, 30, 60, 120, 240, 1440, 2880]);
  });
});
