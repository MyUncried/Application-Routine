import { describe, expect, it } from "@jest/globals";

import { initialCalendarSetting, type CalendarSetting, type RestSetting } from "@/domain/programs/ProgramStructure";
import { restSummary } from "@/features/programs/restSummary";

/** D-702 (Figma PROG 13h) : synthèse d'un repos sur deux lignes ; D-701 : vocabulaire « semaine » en hebdomadaire. */

const PHASES = [
  { id: "acc", periods: 3, adjustDays: 0, name: "Accumulation" },
  { id: "int", periods: 3, adjustDays: 0, name: "Intensification" },
];
const weekly: CalendarSetting = { ...initialCalendarSetting(42), periodMode: "CALENDAR", phases: PHASES };
const custom: CalendarSetting = { ...initialCalendarSetting(42), periodMode: "ROLLING", periodDays: 10, phases: PHASES };
const periodic: RestSetting = { id: "r", mode: "INTEGRATED", durationDays: 2, cadenceDays: 10, rhythm: "PERIOD_END", everyPeriods: 2 };

describe("D-702 — synthèse d'un repos", () => {
  it("hebdomadaire : « 2 jours toutes les 2 semaines » / « Fin de semaine · Accumulation → Intensification »", () => {
    // Recette du 16/12/2026 : premier repos d'un rythme de période (`periodFirstMilestone`). [`firstMilestone`, sans effet en rythme de
    // période (CP-4), affiché à tort — remplacé.]
    const bounded = { ...periodic, periodFirstMilestone: { kind: "PHASE_START" as const, phaseId: "acc" }, lastMilestone: { kind: "PHASE_END" as const, phaseId: "int" } };
    expect(restSummary(bounded, weekly, "Genou")).toEqual({ title: "2 jours toutes les 2 semaines", detail: "Fin de semaine · Accumulation → Intensification" });
    expect(restSummary({ ...periodic, firstMilestone: { kind: "PHASE_START" as const, phaseId: "acc" } }, weekly, "Genou").detail).toBe("Fin de semaine");
    // À une date : la date réelle du premier repos (premier créneau à partir du choix).
    expect(restSummary({ ...periodic, periodFirstDate: "2026-09-23" }, weekly, "Genou", "2026-09-26").detail).toBe("Fin de semaine · 26 sept. → Fin du programme");
    expect(restSummary({ ...periodic, everyPeriods: 1, rhythm: "PERIOD_START" }, weekly, "Genou")).toEqual({ title: "2 jours chaque semaine", detail: "Début de semaine" });
  });

  it("personnalisée : « période » ; placement inséré écrit ; borne de fin seule : « Début du programme → … »", () => {
    expect(restSummary({ ...periodic, mode: "INSERTED" }, custom, "Genou")).toEqual({ title: "2 jours toutes les 2 périodes", detail: "Fin de période · insérés entre les périodes" });
    expect(restSummary({ ...periodic, lastMilestone: { kind: "PHASE_END", phaseId: "acc" } }, custom, "Genou").detail).toBe("Fin de période · Début du programme → Accumulation");
    expect(restSummary({ ...periodic, rhythm: "CUSTOM", cadenceDays: 14, cadenceUnit: "WEEK" }, custom, "Genou").title).toBe("2 jours toutes les 2 semaines");
  });

  it("repos unique : « 1 semaine le lun. 16 nov. » / « Une fois · inséré entre les semaines »", () => {
    const once: RestSetting = { id: "u", mode: "INSERTED", once: true, durationDays: 7, durationUnit: "WEEK", cadenceDays: 14, firstDate: "2026-11-16" };
    expect(restSummary(once, weekly, "Genou")).toEqual({ title: expect.stringMatching(/^1 semaine le lun\.? 16 nov\.$/) as unknown as string, detail: "Une fois · inséré entre les semaines" });
    expect(restSummary({ ...once, mode: "INTEGRATED" }, custom, "Genou").detail).toBe("Une fois");
  });
});
