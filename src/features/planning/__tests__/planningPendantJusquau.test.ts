import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME } from "@/domain/planning/Routine";
import {
  draftFromRoutine,
  duringValueLabel,
  END_COUNT_UNIT_MAX,
  initialDraft,
  toRoutineDraft,
  withEndCount,
  withEndDate,
  withEndUnit,
  withUnit,
  type FormDraft,
} from "@/features/planning/planningDraft";
import { formatPlanningSynthesis } from "@/features/planning/planningSummary";

/**
 * PLANIF-PENDANT-JUSQUAU (14/12/2026, classe A : D-520, RM-047a, RM-257) — lignes « Pendant » et « Jusqu'au » liées : conversion
 * dans les deux sens, en semaines et en jours. Exemple Figma : début le 29 sept. 2026 (mardi), « 2 semaines » = « 11 oct. 2026 ».
 */
const entries = [{ id: "e", sessionId: "s", frequency: EVERY_TIME }];
const now = new Date(2026, 0, 1);
const weekly = (): FormDraft => ({ ...initialDraft("2026-09-29", entries, now), repetitionOn: true, unit: "WEEK", weekdays: [2] });
// Recette du 14/12/2026, 15 h 45 : unité propre du « pendant » (jours, semaines, mois). [`withUnit(weekly(), "DAY")` — remplacé.]
const daily = (): FormDraft => withEndUnit(weekly(), "DAY");

describe("PLANIF-PENDANT-JUSQUAU — semaines", () => {
  // Hermann, 18/12/2026 : semaines de 7 jours depuis « Début le », plus de semaines civiles. [Dimanche de la N-ième semaine civile — remplacé.]
  it("Pendant → Jusqu'au : N × 7 jours depuis le début compris", () => {
    const form = withEndCount(weekly(), 2);
    expect([form.endKind, form.endCount, form.endDate]).toEqual(["FOR", 2, "2026-10-12"]);
    expect(duringValueLabel(form)).toBe("2 semaines");
    expect(withEndCount(weekly(), 1).endDate).toBe("2026-10-05");
    expect(duringValueLabel(withEndCount(weekly(), 1))).toBe("1 semaine");
  });

  it("Jusqu'au → Pendant : durée exacte — N semaines pour N × 7 jours, sinon les jours jusqu'à 31, au-delà N semaines et J jours ; la date est gardée", () => {
    const thursday = withEndDate(withEndCount(weekly(), 5), "2026-10-08");
    expect([thursday.endKind, thursday.endUnit, thursday.endCount, thursday.endDate]).toEqual(["UNTIL", "DAY", 10, "2026-10-08"]);
    expect(duringValueLabel(thursday)).toBe("10 jours");
    expect(duringValueLabel(withEndDate(weekly(), "2026-10-12"))).toBe("2 semaines");
    expect(duringValueLabel(withEndDate(weekly(), "2026-09-29"))).toBe("1 jour");
    // Au-delà de 31 jours : roulette en semaines sur N.
    const far = withEndDate(weekly(), "2026-11-15");
    expect([far.endUnit, far.endCount]).toEqual(["WEEK", 6]);
    expect(duringValueLabel(far)).toBe("6 semaines et 6 jours");
    expect(withEndCount(far, 6).endDate).toBe("2026-11-09");
  });

  it("borne enregistrée : celle de la dernière ligne modifiée", () => {
    expect(toRoutineDraft(withEndCount(weekly(), 2), "x").repetition?.end).toEqual({ kind: "FOR", count: 2 });
    expect(toRoutineDraft(withEndDate(weekly(), "2026-10-08"), "x").repetition?.end).toEqual({ kind: "UNTIL", date: "2026-10-08" });
  });
});

describe("PLANIF-PENDANT-JUSQUAU — jours (début compris)", () => {
  it("Pendant → Jusqu'au : date = début + N − 1", () => {
    const form = withEndCount(daily(), 10);
    expect([form.endUnit, form.endCount, form.endDate]).toEqual(["DAY", 10, "2026-10-08"]);
    expect(duringValueLabel(form)).toBe("10 jours");
    expect(withEndCount(daily(), 1).endDate).toBe("2026-09-29");
  });

  it("Jusqu'au → Pendant : nombre de jours, début compris", () => {
    expect(withEndDate(daily(), "2026-10-03").endCount).toBe(5);
    expect(withEndDate(daily(), "2026-09-29").endCount).toBe(1);
  });
});

/**
 * Recette du 14/12/2026, 15 h 45 (Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale
 * dépendent de l'unité : jours : 31, semaine : 52, mois : 18 ») — unité propre du « pendant ». [PLANIF-PENDANT-JUSQUAU, RM-257 :
 * unité de la répétition, recomptée à son changement — remplacé.]
 */
describe("« pendant » : unité propre, jours, semaines ou mois (recette du 14/12/2026, 15 h 45)", () => {
  it("maximum de la roulette selon l'unité : 31 jours, 52 semaines, 18 mois", () => {
    expect(END_COUNT_UNIT_MAX).toEqual({ DAY: 31, WEEK: 52, MONTH: 18 });
  });

  it("changer l'unité de la répétition ne change pas la borne", () => {
    const form = withEndCount(weekly(), 2);
    const inDays = withUnit(form, "DAY");
    expect([inDays.endKind, inDays.endUnit, inDays.endCount, inDays.endDate]).toEqual(["FOR", "WEEK", 2, "2026-10-12"]);
  });

  it("unité du « pendant » changée : « jusqu'au » garde sa date, le nombre est recompté", () => {
    const until = withEndDate(weekly(), "2026-10-08");
    const inDays = withEndUnit(until, "DAY");
    expect([inDays.endKind, inDays.endUnit, inDays.endDate, inDays.endCount]).toEqual(["UNTIL", "DAY", "2026-10-08", 10]);
    const inMonths = withEndUnit(until, "MONTH");
    expect([inMonths.endUnit, inMonths.endDate, inMonths.endCount]).toEqual(["MONTH", "2026-10-08", 1]);
  });

  it("« pendant » recompté dans la nouvelle unité ; sa date suit le nouveau nombre ; enregistré avec son unité", () => {
    const inDays = withEndUnit(withEndCount(weekly(), 2), "DAY");
    expect([inDays.endKind, inDays.endUnit, inDays.endCount, inDays.endDate]).toEqual(["FOR", "DAY", 14, "2026-10-12"]);
    expect(toRoutineDraft(inDays, "x").repetition?.end).toEqual({ kind: "FOR", count: 14, unit: "DAY" });
  });

  it("nombre recompté au-delà du maximum de l'unité : ramené au maximum, les deux lignes suivent", () => {
    const far = withEndDate(weekly(), "2027-03-01");
    const inDays = withEndUnit(far, "DAY");
    expect([inDays.endUnit, inDays.endCount, inDays.endDate]).toEqual(["DAY", 31, "2026-10-29"]);
  });

  // Hermann, 19/12/2026 : « un mois se compte à partir de la date de début (19/12 + 1 mois → 18/01), jamais jusqu'à la fin du mois
  // calendaire ». [Mois civils depuis celui du début : 1 mois = fin du mois du début — remplacé.]
  it("mois comptés depuis le début : même quantième moins un jour ; 18 mois au plus", () => {
    // Une semaine depuis le mardi 29 sept. finit le lundi 5 oct. : un mois la couvre.
    expect(withEndUnit(withEndCount(weekly(), 1), "MONTH").endCount).toBe(1);
    const months = withEndCount(withEndUnit(weekly(), "MONTH"), 1);
    expect([months.endUnit, months.endCount, months.endDate]).toEqual(["MONTH", 1, "2026-10-28"]);
    const three = withEndCount(months, 3);
    expect([three.endCount, three.endDate]).toEqual([3, "2026-12-28"]);
    expect(duringValueLabel(three)).toBe("3 mois");
    expect(withEndCount(months, 18).endDate).toBe("2028-03-28");
    expect(withEndDate(months, "2027-01-15").endCount).toBe(4);
    expect(withEndCount({ ...months, startDate: "2026-12-19" }, 1).endDate).toBe("2027-01-18");
    // Quantième absent du mois d'arrivée : dernier jour de ce mois.
    expect(withEndCount({ ...months, startDate: "2027-01-31" }, 1).endDate).toBe("2027-02-28");
  });

  it("relu : un « pendant » enregistré dans une autre unité garde cette unité", () => {
    const reread = draftFromRoutine({
      entries,
      startDate: "2026-09-29",
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [2], end: { kind: "FOR", count: 4, unit: "MONTH" } },
    });
    expect([reread.endKind, reread.endUnit, reread.endCount, reread.endDate]).toEqual(["FOR", "MONTH", 4, "2027-01-28"]);
  });
});

describe("PLANIF-PENDANT-JUSQUAU — phrase de synthèse", () => {
  it("affiche la date de fin à jour, aussi pour une borne « pendant »", () => {
    const draft = toRoutineDraft(withEndCount(weekly(), 2), "x");
    expect(formatPlanningSynthesis(draft, "")).toContain("jusqu’au 12 octobre 2026");
    const days = toRoutineDraft(withEndCount(daily(), 10), "x");
    expect(formatPlanningSynthesis(days, "")).toContain("jusqu’au 8 octobre 2026");
  });
});
