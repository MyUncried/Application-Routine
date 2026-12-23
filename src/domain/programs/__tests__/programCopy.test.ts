import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { copiedCalendarSetting, copiedPeriod, copyProgram, programCopyDraft, validateProgramCopy } from "@/domain/programs/programCopy";
import type { CalendarSetting, CalendarVersion } from "@/domain/programs/ProgramStructure";

/** D-696 (Hermann, 13/12/2026) — copie d'un programme, module pur. Une suite verte ne remplace pas la recette sur iPhone. */

const program: Program = {
  id: "prog-1",
  name: "Genou",
  objective: "Mobilité",
  startDate: "2027-01-04",
  endDate: "2027-04-04",
  endFixed: false,
  painTracking: true,
  phaseTheme: "NATURE",
  durationUnit: null,
  terminatedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const setting: CalendarSetting = {
  periodMode: "ROLLING",
  periodDays: 7,
  prescribedDays: 91,
  rests: [{ id: "rest-1", mode: "INTEGRATED", durationDays: 2, cadenceDays: 14, firstDate: "2027-01-16", lastDate: "2027-03-27" }],
  phases: [
    { id: "phase-1", periods: 4, adjustDays: 0, name: "Base" },
    { id: "phase-2", periods: 9, adjustDays: -1 },
  ],
};
const versions: CalendarVersion[] = [{ effectiveFrom: "2027-01-04", anchorDate: "2027-01-04", setting }];

const routine = (patch: Partial<Routine> = {}): Routine => ({
  id: "r-1",
  name: "Squat",
  nameGenerated: false,
  startDate: "2027-01-05",
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [2, 5], end: { kind: "UNTIL", date: "2027-03-30" } },
  entries: [{ id: "e-1", sessionId: "s-1", frequency: EVERY_TIME }],
  exclusions: ["2027-01-12T08:00"],
  reminderMinutes: 15,
  overrides: [{ key: "2027-01-08T08:00", index: 1, date: "2027-01-09", time: null, sessions: null, reminderOverridden: false, reminderMinutes: null, startedAt: null, manualDateTime: true }],
  programId: "prog-1",
  programRestDays: { integrated: ["2027-01-16"], inserted: [] },
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  ...patch,
});

let next = 0;
const newId = () => `n-${++next}`;

describe("D-696 — brouillon de la feuille", () => {
  it("nom d'origine suivi de « (2) », début aujourd'hui, thème d'origine", () => {
    expect(programCopyDraft(program, "2026-12-13")).toEqual({ name: "Genou (2)", startDate: "2026-12-13", phaseTheme: "NATURE" });
  });

  it("aujourd'hui au plus tôt, nom obligatoire", () => {
    expect(validateProgramCopy({ name: "Genou (2)", startDate: "2026-12-13", phaseTheme: "DOUX" }, "2026-12-13")).toEqual([]);
    expect(validateProgramCopy({ name: " ", startDate: "2026-12-12", phaseTheme: "DOUX" }, "2026-12-13")).toEqual(["NAME_REQUIRED", "START_BEFORE_TODAY"]);
  });
});

describe("D-696 — calendrier de la copie", () => {
  it("structure et phases conservées, dates des repos décalées, même durée : fin = nouveau début + durée d'origine", () => {
    const copied = copiedCalendarSetting(program, versions, "2027-02-01");
    // D-703 (les phases font la durée) : la dernière phase couvre la durée d'origine (91 jours) — 9 périodes pleines.
    expect(copied).toEqual({ ...setting, phases: [setting.phases[0]!, { id: "phase-2", periods: 9, adjustDays: 0 }], rests: [{ ...setting.rests[0]!, firstDate: "2027-02-13", lastDate: "2027-04-24" }] });
    const period = copiedPeriod(program, versions, "2027-02-01");
    expect(period.endDate).toBe("2027-05-02");
    expect(period.prescribedDays).toBe(91);
    expect(period.versions).toEqual([{ effectiveFrom: "2027-02-01", anchorDate: "2027-02-01", setting: copied }]);
  });

  it("fin fixe : durée gardée, fin recalculée", () => {
    const copy = copyProgram({ program: { ...program, endFixed: true }, versions, routines: [], draft: { name: "Genou (2)", startDate: "2027-01-11", phaseTheme: "NATURE" }, newId, at: "2026-12-13T09:00:00.000Z" });
    expect(copy.program).toMatchObject({ startDate: "2027-01-11", endDate: "2027-04-11", endFixed: true });
  });

  it("programme sans version : réglage initial couvrant la durée d'origine", () => {
    expect(copiedPeriod(program, [], "2027-01-11").endDate).toBe("2027-04-11");
  });
});

describe("D-696 — routines recréées", () => {
  it("nouvelles identités, mêmes séances, rotation, heure, rappel et nom ; dates décalées, « jusqu'au » décalé ; sans retraits ni retouches", () => {
    const original = routine();
    const copy = copyProgram({ program, versions, routines: [original], draft: { name: "Genou (2)", startDate: "2027-01-11", phaseTheme: "DOUX" }, newId, at: "2026-12-13T09:00:00.000Z" });
    expect(copy.program).toMatchObject({ name: "Genou (2)", objective: "Mobilité", painTracking: true, phaseTheme: "DOUX", terminatedAt: null });
    expect(copy.routines).toHaveLength(1);
    const recreated = copy.routines[0]!;
    expect(recreated).toEqual({
      id: expect.not.stringMatching(/^r-1$/),
      name: "Squat",
      nameGenerated: false,
      startDate: "2027-01-12",
      time: "08:00",
      repetition: { unit: "WEEK", every: 1, weekdays: [2, 5], end: { kind: "UNTIL", date: "2027-04-06" } },
      entries: [{ id: expect.not.stringMatching(/^e-1$/), sessionId: "s-1", frequency: EVERY_TIME }],
      exclusions: [],
      reminderMinutes: 15,
      programId: copy.program.id,
      createdAt: "2026-12-13T09:00:00.000Z",
      updatedAt: "2026-12-13T09:00:00.000Z",
    });
    // Routine d'origine intacte.
    expect(original).toEqual(routine());
  });

  it("D-698 : échéances copiées et recalculées sur le calendrier de la copie", () => {
    const copy = copyProgram({
      program,
      versions,
      routines: [routine({ startMilestone: { kind: "PHASE_START", phaseId: "phase-2" }, endMilestone: { kind: "PROGRAM_END" } })],
      draft: { name: "Genou (2)", startDate: "2027-01-11", phaseTheme: "NATURE" },
      newId,
      at: "2026-12-13T09:00:00.000Z",
    });
    const recreated = copy.routines[0]!;
    expect(recreated).toMatchObject({ startMilestone: { kind: "PHASE_START", phaseId: "phase-2" }, endMilestone: { kind: "PROGRAM_END" } });
    // Phase 2 : après 4 périodes de 7 jours depuis le 11 janvier.
    expect(recreated.startDate).toBe("2027-02-08");
    expect(recreated.repetition?.end).toEqual({ kind: "UNTIL", date: copy.program.endDate });
  });

  it("« pendant N » : nombre inchangé ; créneau unique décalé ; routines d'un autre programme ignorées", () => {
    const copy = copyProgram({
      program,
      versions,
      routines: [
        routine({ id: "r-for", repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "FOR", count: 10 } } }),
        routine({ id: "r-once", repetition: null, startDate: "2027-02-01" }),
        routine({ id: "r-other", programId: "prog-2" }),
      ],
      draft: { name: "Genou (2)", startDate: "2027-01-01", phaseTheme: "NATURE" },
      newId,
      at: "2026-12-13T09:00:00.000Z",
    });
    expect(copy.routines.map((item) => [item.startDate, item.repetition])).toEqual([
      ["2027-01-02", { unit: "DAY", every: 2, weekdays: [], end: { kind: "FOR", count: 10 } }],
      ["2027-01-29", null],
    ]);
  });
});
