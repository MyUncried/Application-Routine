import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";

import { addPhase, currentPeriods, insertPhase, removalChoices, removePhase, resizePhase, terminatePhase, type MutationContext, type MutationResult } from "../phaseMutations";
import { settingAsPhaseSum } from "../phaseSumMigration";
import { balancedSetting, computeProgramCalendar, phasesTotal, programRestDays, settingForDuration, withNewVersion } from "../programCalendar";
import { milestoneDate } from "../programMilestones";
import { newProgramSetting, phasesDriveDuration, type CalendarSetting } from "../ProgramStructure";

/**
 * D-703 (Hermann, 15/12/2026) — dynamique des phases : « Les phases font la durée », fin libre / fin fixe, interrupteur « Phases »,
 * insertion, semaine partielle, échéances et repos, migration 064. Une suite verte ne remplace pas la recette sur iPhone.
 */

const TUESDAY = "2026-12-15";
const MONDAY = "2026-12-14";

function weekly(periods: readonly number[], anchor = TUESDAY): CalendarSetting {
  const base: CalendarSetting = { ...newProgramSetting(7), phases: periods.map((value, index) => ({ id: `P${index + 1}`, periods: value, adjustDays: 0 })) };
  const { phasesHidden: _hidden, ...shown } = base;
  return balancedSetting(shown, anchor);
}

function contextOf(setting: CalendarSetting, today: string, endFixed = false, anchor = TUESDAY): MutationContext {
  return { calendar: computeProgramCalendar([{ effectiveFrom: anchor, anchorDate: anchor, setting }]), today, endFixed, anchorDate: anchor };
}

function applied(result: MutationResult): CalendarSetting {
  if (result.status === "REFUSED") throw new Error(`Refusé : ${result.reason}`);
  if (result.status === "CHOOSE") throw new Error("Choix attendu de l'utilisateur");
  return result.setting;
}

function calendarOf(setting: CalendarSetting, anchor = TUESDAY) {
  return computeProgramCalendar([{ effectiveFrom: anchor, anchorDate: anchor, setting }]);
}

const BEFORE_START = "2026-12-14";

describe("Recette iPhone du 15/12/2026 — fin libre, hebdomadaire, début un mardi", () => {
  it("cinq phases d'une semaine dans un programme de cinq semaines [« + » qui coupait la précédente (P5) — cause]", () => {
    let setting = weekly([1]);
    for (const id of ["P2", "P3", "P4", "P5"]) setting = applied(addPhase(setting, id, contextOf(setting, BEFORE_START)));
    expect(setting.phases.map((phase) => phase.periods)).toEqual([1, 1, 1, 1, 1]);
    const calendar = calendarOf(setting);
    expect(calendar.phases.map((phase) => [phase.bandStart, phase.bandEnd])).toEqual([
      ["2026-12-15", "2026-12-20"],
      ["2026-12-21", "2026-12-27"],
      ["2026-12-28", "2027-01-03"],
      ["2027-01-04", "2027-01-10"],
      ["2027-01-11", "2027-01-17"],
    ]);
    expect(calendar.end).toBe("2027-01-17"); // un dimanche
  });

  it("« + » disponible quand la dernière phase dure deux semaines ; la nouvelle dure deux semaines", () => {
    const setting = weekly([1, 2]);
    const added = applied(addPhase(setting, "P3", contextOf(setting, BEFORE_START)));
    expect(added.phases[2]!.periods).toBe(2);
  });

  it("durée d'une phase modifiable et affichée dans la même unité que son cadre [« 20 jours » pour 2 semaines — cause : semaine partielle ajoutée (P4)]", () => {
    const setting = weekly([1, 1]);
    const resized = applied(resizePhase(setting, "P1", 2, contextOf(setting, BEFORE_START)));
    expect(currentPeriods(resized, null, "P1")).toBe(2);
    const band = calendarOf(resized).phases[0]!;
    expect([band.bandStart, band.bandEnd]).toEqual(["2026-12-15", "2026-12-27"]); // semaine partielle + 1 semaine = 2 semaines du calendrier
  });

  it("plus de « Les phases dépassent la fin du programme de 6 jours »", () => {
    expect(calendarOf(weekly([2, 2, 1])).overflow).toBe(0);
  });
});

describe("Règle 1 — la durée est la somme des phases", () => {
  it("après chaque mutation, durée = somme ; aucun dépassement, rien à répartir", () => {
    let setting = weekly([2, 1]);
    const steps: ((value: CalendarSetting) => MutationResult)[] = [
      (value) => addPhase(value, "P3", contextOf(value, BEFORE_START)),
      (value) => resizePhase(value, "P2", 3, contextOf(value, BEFORE_START)),
      (value) => insertPhase(value, "PX", "P2", "BEFORE", contextOf(value, BEFORE_START)),
      (value) => removePhase(value, "P3", contextOf(value, BEFORE_START)),
    ];
    for (const step of steps) {
      setting = applied(step(setting));
      expect(setting.prescribedDays).toBe(phasesTotal(setting, TUESDAY));
      expect(calendarOf(setting).overflow).toBe(0);
    }
  });
});

describe("Règle 2 — fin libre", () => {
  const setting = weekly([2, 2, 2]);

  it("une durée modifiée décale les phases suivantes et la fin, sans question", () => {
    const before = calendarOf(setting);
    const after = calendarOf(applied(resizePhase(setting, "P2", 3, contextOf(setting, BEFORE_START))));
    expect(after.phases[2]!.bandStart).toBe(addDays(before.phases[2]!.bandStart!, 7));
    expect(after.end).toBe(addDays(before.end, 7));
  });

  it("« Terminer la phase » avance la fin", () => {
    const today = "2026-12-22"; // mardi de la 2e semaine ; phase 1 de 3 semaines en cours
    const longer = weekly([3, 2]);
    const next = applied(terminatePhase(longer, "P1", contextOf(longer, today)));
    const calendar = computeProgramCalendar(withNewVersion([{ effectiveFrom: TUESDAY, anchorDate: TUESDAY, setting: longer }], next, TUESDAY, today));
    expect(calendar.phases[0]!.bandEnd).toBe("2026-12-27");
    expect(calendar.end).toBe(addDays(calendarOf(longer).end, -7));
  });

  it("« Pendant » règle la phase unique affichée en semaines entières ; la fin tombe un dimanche", () => {
    const sole = weekly([1]);
    const next = settingForDuration(sole, TUESDAY, 4 * 7 - 1);
    expect(next.phases[0]).toMatchObject({ periods: 4, adjustDays: 0 });
    expect(calendarOf(next).end).toBe("2027-01-10");
  });
});

describe("Règle 3 — fin fixe : la fin ne bouge pas (D-703, Hermann, 22/12/2026) [confirmations de report ou d'avancement de la fin — remplacées]", () => {
  const FUTURE = "2026-12-01"; // le programme commence le lundi 14/12
  const setting = weekly([2, 2, 2], MONDAY);
  const fixed = (value: CalendarSetting, today: string, movable: boolean): MutationContext => ({ ...contextOf(value, today, true, MONDAY), startMovable: movable });
  const end = calendarOf(setting, MONDAY).end;
  const choices = (result: MutationResult) => (result.status === "CHOOSE" ? result.options.map((option) => option.choice) : result.status);
  const option = (result: MutationResult, choice: string) => {
    if (result.status !== "CHOOSE") throw new Error(`Pas de choix : ${result.status}`);
    const found = result.options.find((item) => item.choice === choice);
    if (found === undefined) throw new Error(`Choix absent : ${choice}`);
    return found;
  };
  const endOf = (picked: { readonly setting: CalendarSetting; readonly start: string }) => calendarOf(picked.setting, picked.start).end;

  it("programme futur, allonger une phase du milieu : « Raccourcir <suivante> » ou « Avancer le début » ; la fin ne bouge pas", () => {
    const result = resizePhase(setting, "P2", 3, fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["SHORTEN_NEXT", "ADVANCE_START"]);
    const shortened = option(result, "SHORTEN_NEXT");
    expect(shortened).toMatchObject({ start: MONDAY, phaseId: "P3" });
    expect(shortened.setting.phases.map((phase) => phase.periods)).toEqual([2, 3, 1]);
    expect(endOf(shortened)).toBe(end);
    const advanced = option(result, "ADVANCE_START");
    expect(advanced.start).toBe("2026-12-07"); // une semaine plus tôt, toujours un lundi
    expect(advanced.setting.phases.map((phase) => phase.periods)).toEqual([2, 3, 2]);
    expect(endOf(advanced)).toBe(end);
  });

  it("programme futur, allonger la dernière phase : un seul choix, « Avancer le début »", () => {
    const result = resizePhase(setting, "P3", 3, fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["ADVANCE_START"]);
    expect(option(result, "ADVANCE_START").start).toBe("2026-12-07");
    expect(endOf(option(result, "ADVANCE_START"))).toBe(end);
  });

  it("début avancé jamais dans le passé", () => {
    expect(choices(resizePhase(setting, "P3", 3, fixed(setting, "2026-12-10", true)))).toBe("REFUSED");
    expect(choices(resizePhase(setting, "P2", 3, fixed(setting, "2026-12-10", true)))).toEqual(["SHORTEN_NEXT"]);
  });

  it("programme commencé, phase suivante de plus d'une période : un seul choix, « Raccourcir <suivante> »", () => {
    const result = resizePhase(setting, "P1", 3, fixed(setting, "2026-12-15", false));
    expect(choices(result)).toEqual(["SHORTEN_NEXT"]);
    expect(option(result, "SHORTEN_NEXT").setting.phases.map((phase) => phase.periods)).toEqual([3, 1, 2]);
  });

  it("programme commencé, phase suivante d'une seule période, ou dernière phase : aucun choix (alerte de la fin fixe)", () => {
    const thin = weekly([2, 1, 2], MONDAY);
    expect(resizePhase(thin, "P1", 3, fixed(thin, "2026-12-15", false))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
    expect(resizePhase(setting, "P3", 3, fixed(setting, "2026-12-15", false))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
    expect(thin.phases.map((phase) => phase.periods)).toEqual([2, 1, 2]); // rien ne change
  });

  it("programme futur, raccourcir une phase : « Allonger <suivante> » ou « Retarder le début »", () => {
    const result = resizePhase(setting, "P2", 1, fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["EXTEND_NEXT", "DELAY_START"]);
    expect(option(result, "EXTEND_NEXT").setting.phases.map((phase) => phase.periods)).toEqual([2, 1, 3]);
    const delayed = option(result, "DELAY_START");
    expect(delayed.start).toBe("2026-12-21");
    expect(endOf(delayed)).toBe(end);
  });

  it("raccourcir la dernière phase : « Allonger <précédente> » ; dernière phase déjà commencée : sans objet", () => {
    const result = resizePhase(setting, "P3", 1, fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["EXTEND_PREVIOUS", "DELAY_START"]);
    expect(option(result, "EXTEND_PREVIOUS")).toMatchObject({ phaseId: "P2" });
    expect(option(result, "EXTEND_PREVIOUS").setting.phases.map((phase) => phase.periods)).toEqual([2, 3, 1]);
    expect(resizePhase(setting, "P3", 1, fixed(setting, "2027-01-12", false))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
  });

  it("supprimer une phase : « Allonger <précédente> », « Allonger <suivante> », « Retarder le début » ; plus d'« Avancer la fin »", () => {
    const result = removalChoices(setting, ["P2"], fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["EXTEND_PREVIOUS", "EXTEND_NEXT", "DELAY_START"]);
    expect(option(result, "DELAY_START").start).toBe("2026-12-28");
    for (const choice of ["EXTEND_PREVIOUS", "EXTEND_NEXT", "DELAY_START"]) expect(endOf(option(result, choice))).toBe(end);
    expect(choices(removalChoices(setting, ["P3"], fixed(setting, "2026-12-15", false)))).toEqual(["EXTEND_PREVIOUS"]);
  });

  it("ajouter une phase (une période) : à la fin, seul « Avancer le début » ; programme commencé : aucun choix", () => {
    const result = addPhase(setting, "P4", fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["ADVANCE_START"]);
    expect(option(result, "ADVANCE_START").setting.phases.map((phase) => [phase.id, phase.periods])).toEqual([["P1", 2], ["P2", 2], ["P3", 2], ["P4", 1]]);
    expect(addPhase(setting, "P4", fixed(setting, "2026-12-15", false))).toEqual({ status: "REFUSED", reason: "FIXED_END" });
  });

  it("insérer une phase : « Raccourcir <phase qui la suit> » ou « Avancer le début »", () => {
    const result = insertPhase(setting, "N", "P1", "AFTER", fixed(setting, FUTURE, true));
    expect(choices(result)).toEqual(["SHORTEN_NEXT", "ADVANCE_START"]);
    expect(option(result, "SHORTEN_NEXT").setting.phases.map((phase) => [phase.id, phase.periods])).toEqual([["P1", 2], ["N", 1], ["P2", 1], ["P3", 2]]);
    expect(endOf(option(result, "ADVANCE_START"))).toBe(end);
  });

  it("« Terminer la phase » allonge la suivante, sans choix ; dernière phase : non proposé (À CLARIFIER)", () => {
    const today = "2026-12-15";
    const next = applied(terminatePhase(setting, "P1", fixed(setting, today, false)));
    const calendar = computeProgramCalendar(withNewVersion([{ effectiveFrom: MONDAY, anchorDate: MONDAY, setting }], next, MONDAY, today));
    expect(calendar.phases[1]!.bandStart).toBe("2026-12-21");
    expect(calendar.end).toBe(end);
    expect(terminatePhase(setting, "P3", fixed(setting, "2027-01-12", false))).toEqual({ status: "REFUSED", reason: "NO_NEXT_PHASE" });
  });

  it("fin libre : allonger une phase allonge le programme, sans choix", () => {
    const result = resizePhase(setting, "P2", 3, contextOf(setting, FUTURE, false, MONDAY));
    expect(result.status).toBe("OK");
    expect(calendarOf(applied(result), MONDAY).end).toBe("2027-01-31");
  });
});

describe("Règle 4 — interrupteur « Phases » (D-691)", () => {
  it("nouveau programme : phase unique masquée, présente dans les données ; la durée saisie est exacte", () => {
    const created = newProgramSetting(10);
    expect(created.phasesHidden).toBe(true);
    expect(created.phases).toHaveLength(1);
    expect(phasesDriveDuration(created)).toBe(false);
    const fitted = settingForDuration(created, TUESDAY, 10);
    expect(fitted.prescribedDays).toBe(10);
    expect(phasesTotal(fitted, TUESDAY)).toBe(10);
    expect(calendarOf(fitted).end).toBe("2026-12-24");
  });

  it("une phase ajoutée rend les phases visibles", () => {
    const created = settingForDuration(newProgramSetting(14), MONDAY, 14);
    const added = applied(addPhase(created, "P2", contextOf(created, "2026-12-13", false, MONDAY)));
    expect(added.phasesHidden).toBeUndefined();
    expect(added.phases).toHaveLength(2);
  });
});

describe("Règle 5 — insérer, supprimer", () => {
  const setting = weekly([2, 3]);

  it("fin libre : la phase insérée prend la durée de sa voisine ; les couleurs suivent l'ordre", () => {
    const before = applied(insertPhase(setting, "N", "P2", "BEFORE", contextOf(setting, BEFORE_START)));
    expect(before.phases.map((phase) => [phase.id, phase.periods])).toEqual([
      ["P1", 2],
      ["N", 3],
      ["P2", 3],
    ]);
    const after = applied(insertPhase(setting, "N", "P1", "AFTER", contextOf(setting, BEFORE_START)));
    expect(after.phases.map((phase) => phase.id)).toEqual(["P1", "N", "P2"]);
    expect(calendarOf(after).phases.map((phase) => phase.id)).toEqual(["P1", "N", "P2"]);
  });

  it("pas d'insertion à une place passée ou en cours", () => {
    expect(insertPhase(setting, "N", "P1", "BEFORE", contextOf(setting, "2026-12-16"))).toEqual({ status: "REFUSED", reason: "PHASE_PAST_OR_CURRENT" });
    expect(insertPhase(setting, "N", "P1", "AFTER", contextOf(setting, "2026-12-16")).status).toBe("OK");
  });

  it("paliers « Au début de chaque phase » : le début de la phase insérée est une transition du calendrier", () => {
    const inserted = applied(insertPhase(setting, "N", "P2", "BEFORE", contextOf(setting, BEFORE_START)));
    const days = calendarOf(inserted).days;
    const transitions = days.filter((day, index) => index > 0 && day.phaseId !== days[index - 1]!.phaseId).map((day) => day.phaseId);
    expect(transitions).toEqual(["N", "P2"]);
  });
});

describe("Règle 6 — semaine partielle", () => {
  it("semaine partielle du début : une semaine, qui peut être une phase à elle seule ; la fin d'un programme hebdomadaire est un dimanche", () => {
    const setting = weekly([1, 2]);
    const calendar = calendarOf(setting);
    expect([calendar.phases[0]!.bandStart, calendar.phases[0]!.bandEnd]).toEqual(["2026-12-15", "2026-12-20"]);
    expect(currentPeriods(setting, null, "P1")).toBe(1);
    expect(calendar.end).toBe("2027-01-03");
  });

  it("un début le lundi : pas de semaine partielle", () => {
    const setting = weekly([1, 1], MONDAY);
    expect(calendarOf(setting, MONDAY).phases[0]!.bandEnd).toBe("2026-12-20");
  });
});

describe("Règle 7 — échéances (D-698) et repos bornés par une phase (D-702) suivent les phases", () => {
  const setting = weekly([2, 2, 2]);

  it("échéance « Début de la phase 3 » suit l'allongement de la phase 1", () => {
    const resized = applied(resizePhase(setting, "P1", 3, contextOf(setting, BEFORE_START)));
    const milestone = { kind: "PHASE_START", phaseId: "P3" } as const;
    expect(milestoneDate(milestone, calendarOf(resized))).toBe(addDays(milestoneDate(milestone, calendarOf(setting)), 7));
  });

  it("échéance sur une phase insérée devant : elle suit ; phase supprimée : repli sur le programme", () => {
    const inserted = applied(insertPhase(setting, "N", "P2", "BEFORE", contextOf(setting, BEFORE_START)));
    const milestone = { kind: "PHASE_START", phaseId: "P2" } as const;
    expect(milestoneDate(milestone, calendarOf(inserted))).toBe(addDays(milestoneDate(milestone, calendarOf(setting)), 14));
    const removed = applied(removePhase(setting, "P3", contextOf(setting, BEFORE_START)));
    expect(milestoneDate({ kind: "PHASE_END", phaseId: "P3" }, calendarOf(removed))).toBe(calendarOf(removed).end);
  });

  it("repos qui commence au début d'une phase : il suit le redimensionnement", () => {
    const withRest: CalendarSetting = {
      ...setting,
      rests: [{ id: "rest-1", mode: "INTEGRATED", durationDays: 1, cadenceDays: 7, firstMilestone: { kind: "PHASE_START", phaseId: "P2" } }],
    };
    const resized = applied(resizePhase(withRest, "P1", 3, contextOf(withRest, BEFORE_START)));
    const first = (value: CalendarSetting) => programRestDays(calendarOf(value)).integrated[0]!;
    expect(first(resized)).toBe(addDays(first(withRest), 7));
  });
});

describe("Migration 064 — la durée devient la somme des phases", () => {
  it("début un mardi : la semaine partielle entre dans la première phase, les bandes ne changent pas", () => {
    // Ancien réglage (P4) : 1 semaine + 6 jours de fraction pour P1, puis 2 semaines ; 34 jours = fin des phases.
    const legacy: CalendarSetting = { ...weekly([1, 2]), prescribedDays: 27, phases: [{ id: "P1", periods: 1, adjustDays: 0 }, { id: "P2", periods: 2, adjustDays: 0 }] };
    const converted = settingAsPhaseSum({ ...legacy, prescribedDays: 27 }, TUESDAY);
    expect(converted.phases.map((phase) => phase.periods)).toEqual([2, 2]);
    expect(converted.prescribedDays).toBe(phasesTotal(converted, TUESDAY));
  });

  it("programme incohérent, phases plus courtes : la dernière phase garde ses jours, la fin ne bouge pas", () => {
    const legacy: CalendarSetting = { ...weekly([2, 2], MONDAY), prescribedDays: 35 };
    const converted = settingAsPhaseSum(legacy, MONDAY);
    expect(converted.prescribedDays).toBe(35);
    expect(converted.phases[1]).toMatchObject({ periods: 3, adjustDays: 0 });
    expect(calendarOf(converted, MONDAY).end).toBe(calendarOf(legacy, MONDAY).end);
  });

  it("programme incohérent, phases qui dépassaient : la fin recule au bout de la dernière phase, aucune phase raccourcie", () => {
    const legacy: CalendarSetting = { ...weekly([2, 2], MONDAY), prescribedDays: 20 };
    const converted = settingAsPhaseSum(legacy, MONDAY);
    expect(converted.phases).toEqual(legacy.phases);
    expect(converted.prescribedDays).toBe(28);
    expect(calendarOf(converted, MONDAY).overflow).toBe(0);
  });

  it("phase unique sans nom : programme sans phases (masquée), durée et fin inchangées ; nommée : reste affichée", () => {
    const legacy: CalendarSetting = { ...weekly([1]), prescribedDays: 20, phases: [{ id: "phase-1", periods: 1, adjustDays: 0 }] };
    const hidden = settingAsPhaseSum(legacy, TUESDAY);
    expect(hidden.phasesHidden).toBe(true);
    expect(hidden.prescribedDays).toBe(20);
    expect(phasesTotal(hidden, TUESDAY)).toBe(20);
    const named = settingAsPhaseSum({ ...legacy, phases: [{ id: "phase-1", name: "Base", periods: 1, adjustDays: 0 }] }, TUESDAY);
    expect(named.phasesHidden).toBeUndefined();
  });

  it("programme cohérent : inchangé", () => {
    const coherent = weekly([2, 2], MONDAY);
    expect(settingAsPhaseSum(coherent, MONDAY)).toEqual(coherent);
  });
});
