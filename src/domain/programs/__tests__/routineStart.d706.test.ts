import { describe, expect, it } from "@jest/globals";

import { firstRealizedDates } from "@/domain/planning/occurrenceExecutions";
import type { Routine } from "@/domain/planning/Routine";
import { programMilestoneCalendar, resolveRoutineMilestones } from "@/domain/planning/routineMilestones";

import { computeProgramCalendar, withNewVersion } from "../programCalendar";
import { canonicalMilestone, milestoneChoices, milestoneDate, PROGRAM_END, PROGRAM_START, serializeMilestone } from "../programMilestones";
import { newProgramSetting, normalizeCalendarSetting } from "../ProgramStructure";

/**
 * D-706 (Hermann, 17/12/2026) — début d'une routine verrouillé dès sa première séance réalisée ; écarts de recette du 17/12/2026 :
 * carte « 16 déc. » d'une routine réglée sur le début d'un programme commençant le 17, première phase en double dans la roulette.
 */

// Hebdomadaire (D-701), phases affichées.
const { phasesHidden: _hidden, ...HEBDO } = newProgramSetting(14);
const WEEKLY = normalizeCalendarSetting({ ...HEBDO, phases: [{ id: "p1", periods: 1, adjustDays: 0 }, { id: "p2", periods: 1, adjustDays: 0 }] });

const routine = (patch: Partial<Routine> = {}): Routine => ({
  id: "r",
  name: "Test",
  startDate: "2026-12-21",
  time: "00:00",
  repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2026-12-27" } },
  entries: [],
  exclusions: [],
  reminderMinutes: null,
  programId: "p",
  createdAt: "",
  updatedAt: "",
  ...patch,
});

describe("D-706 — première séance réalisée", () => {
  it("jour local du départ de la première Exécution enregistrée, complétée, partielle ou interrompue ; en cours : pas commencée", () => {
    const dates = firstRealizedDates([
      { routineId: "r", startedAt: new Date(2026, 11, 18, 9).toISOString(), businessStatus: "COMPLETED" },
      { routineId: "r", startedAt: new Date(2026, 11, 16, 0, 30).toISOString(), businessStatus: "COMPLETED" },
      { routineId: "s", startedAt: new Date(2026, 11, 15, 9).toISOString(), businessStatus: "PARTIAL" },
      { routineId: "t", startedAt: new Date(2026, 11, 13, 9).toISOString(), businessStatus: "INTERRUPTED" },
      { routineId: "u", startedAt: new Date(2026, 11, 12, 9).toISOString(), businessStatus: null },
      { routineId: null, startedAt: new Date(2026, 11, 14, 9).toISOString(), businessStatus: "COMPLETED" },
    ]);
    expect(dates.get("r")).toBe("2026-12-16");
    expect(dates.get("s")).toBe("2026-12-15");
    expect(dates.get("t")).toBe("2026-12-13");
    expect(dates.has("u")).toBe(false);
    expect(dates.size).toBe(3);
  });
});

describe("D-706 — routine commencée accrochée à une échéance", () => {
  const calendar = computeProgramCalendar([{ effectiveFrom: "2026-12-14", anchorDate: "2026-12-14", setting: WEEKLY }]);
  const longer = computeProgramCalendar([
    { effectiveFrom: "2026-12-14", anchorDate: "2026-12-14", setting: normalizeCalendarSetting({ ...WEEKLY, prescribedDays: 21, phases: [{ id: "p1", periods: 2, adjustDays: 0 }, { id: "p2", periods: 1, adjustDays: 0 }] }) },
  ]);
  const hooked = routine({ startMilestone: { kind: "PHASE_START", phaseId: "p2" }, endMilestone: { kind: "PHASE_END", phaseId: "p2" } });

  it("pas commencée : début et fin suivent la phase (D-698, inchangé)", () => {
    const moved = resolveRoutineMilestones(hooked, longer, "2026-12-17");
    expect(moved.startDate).toBe(milestoneDate({ kind: "PHASE_START", phaseId: "p2" }, longer));
    expect(moved.startDate).toBe("2026-12-28");
  });

  it("commencée : la phase bouge après le début — le début garde sa date, sans accroche ; la fin suit encore son échéance", () => {
    const moved = resolveRoutineMilestones(hooked, longer, "2026-12-22", { startedOn: "2026-12-21" });
    expect(moved.startDate).toBe("2026-12-21");
    expect(moved.startMilestone).toBeUndefined();
    expect(moved.endMilestone).toEqual({ kind: "PHASE_END", phaseId: "p2" });
    expect(moved.repetition?.end).toEqual({ kind: "UNTIL", date: milestoneDate({ kind: "PHASE_END", phaseId: "p2" }, longer) });
  });

  it("commencée avant son début enregistré : le début revient à la première séance réalisée", () => {
    expect(resolveRoutineMilestones(hooked, calendar, "2026-12-22", { startedOn: "2026-12-19" }).startDate).toBe("2026-12-19");
  });

  it("commencée « À une date », rien ne change : même routine", () => {
    const plain = routine();
    expect(resolveRoutineMilestones(plain, calendar, "2026-12-22", { startedOn: "2026-12-21" })).toBe(plain);
  });
});

describe("Écart du 17/12/2026 — début du programme reporté du 16 au 17 déc. (semaines calendaires)", () => {
  // Programme commencé le 16, début reporté au 17 : la version suivante ne vaut qu'à partir de demain, le calendrier garde le 16.
  const versions = withNewVersion([{ effectiveFrom: "2026-12-16", anchorDate: "2026-12-16", setting: WEEKLY }], WEEKLY, "2026-12-17", "2026-12-17");
  const raw = computeProgramCalendar(versions);

  it("cause : le calendrier brut commence encore le 16, comme la bande de la première phase", () => {
    expect(raw.start).toBe("2026-12-16");
    expect(raw.phases[0]?.bandStart).toBe("2026-12-16");
  });

  it("« Début du programme » et « Début de la phase 1 » résolus au 17, la routine enregistrée au 17", () => {
    const bounded = programMilestoneCalendar(raw, "2026-12-17");
    expect(milestoneDate(PROGRAM_START, bounded)).toBe("2026-12-17");
    expect(milestoneDate({ kind: "PHASE_START", phaseId: "p1" }, bounded)).toBe("2026-12-17");
    const resolved = resolveRoutineMilestones(routine({ startDate: "2026-12-16", startMilestone: PROGRAM_START }), bounded, "2026-12-17");
    expect(resolved.startDate).toBe("2026-12-17");
    expect(programMilestoneCalendar(bounded, "2026-12-17")).toBe(bounded);
  });
});

describe("Écart du 17/12/2026 — roulette des échéances : une seule ligne pour le début et pour la fin du programme", () => {
  const calendar = computeProgramCalendar([{ effectiveFrom: "2026-12-17", anchorDate: "2026-12-17", setting: WEEKLY }]);
  const kinds = (side: "START" | "END") => milestoneChoices(calendar, side, "2026-12-17").map((choice) => serializeMilestone(choice.milestone));

  it("débuts : « Début du programme » puis la phase 2 ; fins : la phase 1 puis « Fin du programme »", () => {
    expect(kinds("START")).toEqual([serializeMilestone(PROGRAM_START), serializeMilestone({ kind: "PHASE_START", phaseId: "p2" })]);
    expect(kinds("END")).toEqual([serializeMilestone({ kind: "PHASE_END", phaseId: "p1" }), serializeMilestone(PROGRAM_END)]);
  });

  it("début de la première phase = début du programme, fin de la dernière = fin du programme", () => {
    expect(canonicalMilestone({ kind: "PHASE_START", phaseId: "p1" }, calendar.phases)).toEqual(PROGRAM_START);
    expect(canonicalMilestone({ kind: "PHASE_END", phaseId: "p2" }, calendar.phases)).toEqual(PROGRAM_END);
    expect(canonicalMilestone({ kind: "PHASE_START", phaseId: "p2" }, calendar.phases)).toEqual({ kind: "PHASE_START", phaseId: "p2" });
  });
});
