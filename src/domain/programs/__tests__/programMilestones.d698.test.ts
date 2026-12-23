import { describe, expect, it } from "@jest/globals";

import type { Routine } from "@/domain/planning/Routine";
import { resolveRoutineMilestones } from "@/domain/planning/routineMilestones";

import { computeProgramCalendar, type ProgramCalendar } from "../programCalendar";
import { milestoneChoices, milestoneDate, parseMilestone, PROGRAM_END, PROGRAM_START, serializeMilestone, type ProgramMilestone } from "../programMilestones";
import { initialCalendarSetting, parseCalendarSetting, serializeCalendarSetting, type CalendarSetting, type LegacyRestInput as RestSetting, normalizeCalendarSetting, type CalendarSettingInput } from "../ProgramStructure";

/**
 * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) — échéances du programme : référence (début ou fin du programme, début ou
 * fin d'une phase), date calculée ; routines et repos.
 */

const START = "2026-09-15";
const PHASES = [
  { id: "a", periods: 2, adjustDays: 0, name: "Mobilité" },
  { id: "b", periods: 2, adjustDays: 0, name: "Renforcement" },
  { id: "c", periods: 2, adjustDays: 0, name: "Retour à la course" },
];

function setting(partial: Partial<CalendarSettingInput> = {}): CalendarSetting {
  return normalizeCalendarSetting({ ...initialCalendarSetting(42), phases: PHASES, ...partial });
}

function calendar(value: CalendarSetting = setting(), start = START): ProgramCalendar {
  return computeProgramCalendar([{ effectiveFrom: start, anchorDate: start, setting: value }]);
}

const rests = (value: ProgramCalendar) => value.days.filter((day) => day.rest).map((day) => day.date);
const phaseStart = (phaseId: string): ProgramMilestone => ({ kind: "PHASE_START", phaseId });
const phaseEnd = (phaseId: string): ProgramMilestone => ({ kind: "PHASE_END", phaseId });

describe("D-698 — date d'une échéance", () => {
  const value = calendar();
  it("début et fin du programme, début et fin de chaque phase (bande de la phase)", () => {
    expect(milestoneDate(PROGRAM_START, value)).toBe("2026-09-15");
    expect(milestoneDate(PROGRAM_END, value)).toBe("2026-10-26");
    expect(milestoneDate(phaseStart("b"), value)).toBe("2026-09-29");
    expect(milestoneDate(phaseEnd("b"), value)).toBe("2026-10-12");
    expect(milestoneDate(phaseStart("c"), value)).toBe("2026-10-13");
  });

  it("phase supprimée : repli sur le début (échéance de début) ou la fin (échéance de fin) du programme", () => {
    expect(milestoneDate(phaseStart("zz"), value)).toBe("2026-09-15");
    expect(milestoneDate(phaseEnd("zz"), value)).toBe("2026-10-26");
  });

  it("stockage : JSON compact, relu à l'identique ; valeur illisible : aucune échéance", () => {
    for (const milestone of [PROGRAM_START, PROGRAM_END, phaseStart("b"), phaseEnd("c")]) expect(parseMilestone(serializeMilestone(milestone))).toEqual(milestone);
    expect(serializeMilestone(null)).toBeNull();
    expect([parseMilestone("{"), parseMilestone('{"kind":"PHASE_END"}'), parseMilestone(null)]).toEqual([null, null, null]);
  });
});

describe("D-698 — échéances proposées", () => {
  const value = calendar();
  const kinds = (choices: ReturnType<typeof milestoneChoices>) => choices.map((choice) => serializeMilestone(choice.milestone));

  // Écart du 17/12/2026 : le début de la première phase est « Début du programme » (une seule ligne). [La roulette des débuts listait
  // aussi le début de la première phase — remplacé.]
  it("débuts : « Début du programme » puis chaque phase sauf la première ; fins : chaque phase sauf la dernière, puis « Fin du programme »", () => {
    expect(kinds(milestoneChoices(value, "START", "2026-09-01"))).toEqual([serializeMilestone(PROGRAM_START), serializeMilestone(phaseStart("b")), serializeMilestone(phaseStart("c"))]);
    expect(kinds(milestoneChoices(value, "END", "2026-09-01"))).toEqual([serializeMilestone(phaseEnd("a")), serializeMilestone(phaseEnd("b")), serializeMilestone(PROGRAM_END)]);
  });

  it("seulement aujourd'hui ou plus tard ; une fin antérieure au début n'est pas proposée ; le choix en cours reste listé", () => {
    expect(kinds(milestoneChoices(value, "START", "2026-09-29"))).toEqual([serializeMilestone(phaseStart("b")), serializeMilestone(phaseStart("c"))]);
    expect(kinds(milestoneChoices(value, "END", "2026-09-01", { notBefore: "2026-10-01" }))).toEqual([serializeMilestone(phaseEnd("b")), serializeMilestone(PROGRAM_END)]);
    // Début de la première phase gardé sous la forme « Début du programme ».
    expect(kinds(milestoneChoices(value, "START", "2026-10-01", { keep: phaseStart("a") }))[0]).toBe(serializeMilestone(PROGRAM_START));
  });

  it("phase unique : seulement le début et la fin du programme (D-691)", () => {
    const single = calendar(initialCalendarSetting(42));
    expect(kinds(milestoneChoices(single, "START", "2026-09-01"))).toEqual([serializeMilestone(PROGRAM_START)]);
    expect(kinds(milestoneChoices(single, "END", "2026-09-01"))).toEqual([serializeMilestone(PROGRAM_END)]);
  });
});

describe("D-698 — dates d'une routine à une échéance", () => {
  const routine = (patch: Partial<Routine> = {}): Routine => ({
    id: "r",
    name: "Genou",
    startDate: "2026-09-20",
    time: "08:00",
    repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2026-10-01" } },
    entries: [],
    exclusions: [],
    reminderMinutes: null,
    programId: "p",
    createdAt: "",
    updatedAt: "",
    ...patch,
  });
  const today = "2026-09-16";

  it("début et fin calculés depuis l'échéance ; « À une date » inchangée", () => {
    const value = calendar();
    const resolved = resolveRoutineMilestones(routine({ startMilestone: phaseStart("b"), endMilestone: phaseEnd("b") }), value, today);
    expect(resolved.startDate).toBe("2026-09-29");
    expect(resolved.repetition?.end).toEqual({ kind: "UNTIL", date: "2026-10-12" });
    const plain = routine();
    expect(resolveRoutineMilestones(plain, value, today)).toBe(plain);
  });

  it("recalcul quand le programme ou la phase bouge (début reporté, phase allongée)", () => {
    const moved = calendar(setting(), "2026-09-22");
    expect(resolveRoutineMilestones(routine({ endMilestone: PROGRAM_END }), moved, today).repetition?.end).toEqual({ kind: "UNTIL", date: "2026-11-02" });
    const longer = calendar(setting({ prescribedDays: 49, phases: [PHASES[0]!, { ...PHASES[1]!, periods: 3 }, PHASES[2]!] }));
    expect(resolveRoutineMilestones(routine({ endMilestone: phaseEnd("b") }), longer, today).repetition?.end).toEqual({ kind: "UNTIL", date: "2026-10-19" });
  });

  it("phase supprimée : repli réécrit dans la référence ; jamais après la fin du programme ; jamais avant aujourd'hui", () => {
    const without = calendar(setting({ phases: [PHASES[0]!, { ...PHASES[2]!, periods: 4 }] }));
    const resolved = resolveRoutineMilestones(routine({ startMilestone: phaseStart("b"), endMilestone: phaseEnd("b") }), without, today);
    expect(resolved.startMilestone).toEqual(PROGRAM_START);
    expect(resolved.endMilestone).toEqual(PROGRAM_END);
    expect(resolved.repetition?.end).toEqual({ kind: "UNTIL", date: "2026-10-26" });
    // Début du programme passé : la routine ne recule pas avant aujourd'hui.
    expect(resolved.startDate).toBe(today);
  });

  it("routine détachée : échéances retirées, dates gardées ; sans répétition : seulement le début", () => {
    const detached = resolveRoutineMilestones(routine({ programId: null, endMilestone: PROGRAM_END }), calendar(), today);
    expect(detached.endMilestone).toBeUndefined();
    expect(detached.repetition?.end).toEqual({ kind: "UNTIL", date: "2026-10-01" });
    const once = resolveRoutineMilestones(routine({ repetition: null, startMilestone: phaseStart("c"), endMilestone: PROGRAM_END }), calendar(), today);
    expect(once.startDate).toBe("2026-10-13");
    expect(once.repetition).toBeNull();
  });
});

describe("D-698 — repos à une échéance (résolus pendant la marche du calendrier)", () => {
  const REST: RestSetting = { durationDays: 2, cadenceDays: 10 };

  it("premier repos « Début de Renforcement » (Personnalisé) : la série démarre au premier jour de la phase", () => {
    const value = calendar(setting({ rest: { ...REST, firstDate: "2026-09-16", firstMilestone: phaseStart("b") } }));
    expect(rests(value)).toEqual(["2026-09-29", "2026-09-30", "2026-10-09", "2026-10-10", "2026-10-19", "2026-10-20"]);
  });

  it("premier repos « Début du programme » : premier jour du programme", () => {
    expect(rests(calendar(setting({ rest: { ...REST, firstMilestone: PROGRAM_START } })))[0]).toBe("2026-09-15");
  });

  it("dernier repos « Fin de Mobilité » : aucun repos ne commence après la phase (un repos commencé se termine, D-690) ; « Fin du programme » : jusqu'à la fin", () => {
    const base = { ...REST, firstDate: "2026-09-18" };
    expect(rests(calendar(setting({ rest: { ...base, lastMilestone: phaseEnd("a") } })))).toEqual(["2026-09-18", "2026-09-19", "2026-09-28", "2026-09-29"]);
    expect(rests(calendar(setting({ rest: { ...base, lastMilestone: PROGRAM_END } })))).toEqual(rests(calendar(setting({ rest: base }))));
  });

  it("repos inséré : premier repos au début de la phase, qui recule la suite ; phase supprimée : repli sur le début du programme", () => {
    const inserted = calendar(setting({ restMode: "INSERTED", rest: { ...REST, firstMilestone: phaseStart("b") } }));
    expect(rests(inserted).slice(0, 2)).toEqual(["2026-09-29", "2026-09-30"]);
    expect(inserted.end > "2026-10-26").toBe(true);
    const fallback = calendar(setting({ rest: { ...REST, firstMilestone: phaseStart("zz") } }));
    expect(rests(fallback)[0]).toBe("2026-09-15");
  });

  it("réglages : échéances relues à l'identique ; un dernier repos sans date reste « Fin du programme »", () => {
    const value = setting({ rest: { ...REST, firstMilestone: phaseStart("b"), lastMilestone: PROGRAM_END } });
    expect(parseCalendarSetting(serializeCalendarSetting(value)).rests).toEqual(value.rests);
    expect(parseCalendarSetting(serializeCalendarSetting(setting({ rest: REST }))).rests[0]?.lastMilestone).toBeUndefined();
  });
});
