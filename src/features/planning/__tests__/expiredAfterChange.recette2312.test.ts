import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME, type Routine, type RoutineDraft } from "@/domain/planning/Routine";
import type { RoutineRepository } from "@/domain/planning/RoutineRepository";
import { PlanningService } from "@/features/planning/PlanningService";

/**
 * Recette du 23/12/2026 (Hermann : « Je vois de très nombreuses séances expirées dans l'historique, et de mémoire il n'y en n'a jamais
 * eu autant ») : modifier la répétition d'une routine ne crée aucun créneau passé qui n'avait jamais été prévu.
 */
function serviceAt(now: { value: Date }) {
  const stored = new Map<string, Routine>();
  const repository = {
    list: async () => [...stored.values()],
    get: async (id: string) => stored.get(id) ?? null,
    save: async (routine: Routine) => void stored.set(routine.id, routine),
  } as unknown as RoutineRepository;
  return new PlanningService({ repository, occurrenceExecutions: async () => [], executions: async () => [], newId: () => "r", now: () => now.value });
}

const draft = (weekdays: readonly number[]): RoutineDraft =>
  ({
    name: "Matin",
    startDate: "2030-08-05",
    time: "08:00",
    repetition: { unit: "WEEK", every: 1, weekdays, end: { kind: "UNTIL", date: "2030-09-30" } },
    entries: [{ id: "e", sessionId: "s", frequency: EVERY_TIME }],
    reminderMinutes: null,
  }) as unknown as RoutineDraft;

describe("Historique — créneaux expirés après une modification de la routine", () => {
  it("lundi seul, puis tous les jours : le passé expiré garde ses seuls lundis, la suite est quotidienne", async () => {
    const now = { value: new Date(2030, 7, 5, 7, 0) };
    const planning = serviceAt(now);
    await planning.createRoutine(draft([1]));
    now.value = new Date(2030, 7, 21, 12, 0);
    const before = (await planning.agendaData("2030-08-05", "2030-08-20")).occurrences.map((item) => item.date);
    expect(before).toEqual(["2030-08-05", "2030-08-12", "2030-08-19"]);
    await planning.updateRoutine("r", draft([1, 2, 3, 4, 5, 6, 7]));
    const data = await planning.agendaData("2030-08-05", "2030-08-24");
    expect(data.occurrences.map((item) => item.date)).toEqual([...before, "2030-08-21", "2030-08-22", "2030-08-23", "2030-08-24"]);
  });

  // Hermann, 23/12/2026 : « IL ne doit pas être possible de créer une routine avec une planification dans le passé. »
  it("création : début avant aujourd'hui, ou seul créneau déjà passé aujourd'hui → refusée, rien n'est enregistré", async () => {
    const planning = serviceAt({ value: new Date(2030, 7, 6, 12, 0) });
    expect(await planning.createRoutine(draft([1]))).toEqual({ status: "INVALID", issues: ["IN_PAST"] });
    const single = { ...draft([1]), startDate: "2030-08-06", repetition: null };
    expect(await planning.createRoutine(single)).toEqual({ status: "INVALID", issues: ["IN_PAST"] });
    expect(await planning.listRoutines()).toEqual([]);
    expect((await planning.createRoutine({ ...single, time: "12:00" })).status).toBe("SAVED");
  });

  it("création répétée aujourd'hui à une heure passée : elle commence au créneau suivant", async () => {
    const planning = serviceAt({ value: new Date(2030, 7, 6, 12, 0) });
    expect((await planning.createRoutine({ ...draft([2, 4]), startDate: "2030-08-06" })).status).toBe("SAVED");
    expect((await planning.agendaData("2030-08-01", "2030-08-14")).occurrences.map((item) => item.date)).toEqual(["2030-08-08", "2030-08-13"]);
  });

  // Hermann, 23/12/2026 : « la date de début doit être rapportée à aujourd'hui par défaut » — « quelle qu'elle soit ».
  it("duplication : début aujourd'hui et même durée, que la routine soit passée ou à venir", async () => {
    const now = { value: new Date(2030, 7, 5, 7, 0) };
    const planning = serviceAt(now);
    await planning.createRoutine(draft([1]));
    now.value = new Date(2030, 10, 30, 12, 0);
    expect(await planning.prepareDuplicate("r")).toMatchObject({ startDate: "2030-11-30", repetition: { end: { kind: "UNTIL", date: "2031-01-25" } } });
    now.value = new Date(2030, 7, 1, 12, 0);
    expect(await planning.prepareDuplicate("r")).toMatchObject({ startDate: "2030-08-01", repetition: { end: { kind: "UNTIL", date: "2030-09-26" } } });
  });
});
