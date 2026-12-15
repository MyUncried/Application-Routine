import { describe, expect, it } from "@jest/globals";

import { addDays, EVERY_TIME, type OccurrenceOverride, type ProgramRestDays, type Routine } from "@/domain/planning/Routine";
import { deletedOccurrences, routineOccurrences } from "@/domain/planning/occurrences";
import { computeProgramCalendar, programRestDays } from "@/domain/programs/programCalendar";
import { initialCalendarSetting, type RestMode } from "@/domain/programs/ProgramStructure";

/**
 * Lot 1 des programmes — repos dans les occurrences (plan directeur, T2 ; D-674 ; préalables L1-P1 et L1-P2 du rapport R4 ;
 * arbitrage B-1 du 11/12/2026). Exemple de R4 : une séance tous les 2 jours, repos de 2 jours tous les 5 jours.
 */

const J = (n: number) => addDays("2026-09-15", n - 1);

function rests(mode: RestMode, prescribedDays = 10): ProgramRestDays {
  return programRestDays(
    computeProgramCalendar([
      { effectiveFrom: J(1), anchorDate: J(1), setting: { ...initialCalendarSetting(prescribedDays), rests: [{ id: "rest-1", mode, durationDays: 2, cadenceDays: 5 }] } },
    ]),
  );
}

function routine(overrides: Partial<Routine> = {}): Routine {
  return {
    id: "r1",
    name: "",
    startDate: J(1),
    time: "08:00",
    repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: J(16) } },
    entries: [{ id: "e1", sessionId: "s1", frequency: EVERY_TIME }],
    exclusions: [],
    reminderMinutes: 30,
    programId: "p1",
    createdAt: "2026-09-01T00:00:00.000Z",
    updatedAt: "2026-09-01T00:00:00.000Z",
    ...overrides,
  };
}

function override(key: string, partial: Partial<OccurrenceOverride> = {}): OccurrenceOverride {
  return { key, index: 1, date: null, time: null, sessions: null, reminderOverridden: false, reminderMinutes: null, startedAt: null, ...partial };
}

const dates = (r: Routine) => routineOccurrences(r).map((occurrence) => occurrence.date);
const key = (n: number) => `${J(n)}T08:00`;

describe("routine sans repos : sortie strictement identique", () => {
  it("sans contexte ou avec un contexte vide", () => {
    const plain = routine({ repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: J(10) } } });
    expect(routineOccurrences({ ...plain, programRestDays: { integrated: [], inserted: [] } })).toEqual(routineOccurrences(plain));
  });
});

describe("intégré : une séance générée un jour de repos est retirée (D-674 A)", () => {
  it("R4 : créneaux J1, J3, J7 (rangs 1, 2, 4)", () => {
    const r = routine({ repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: J(10) } }, programRestDays: rests("INTEGRATED") });
    expect(routineOccurrences(r).map((o) => [o.date, o.index])).toEqual([
      [J(1), 1],
      [J(3), 2],
      [J(7), 4],
    ]);
  });

  it("filtre, pas suppression : le créneau revient sans le repos", () => {
    const r = routine({ repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: J(10) } } });
    expect(dates(r)).toEqual([J(1), J(3), J(5), J(7), J(9)]);
  });
});

describe("inséré : la répétition se déroule sur les jours actifs (D-674 A ; précision du 11/12/2026)", () => {
  it("R4 : créneaux J1, J3, J7, J11, J13 ; clés et rangs nominaux conservés", () => {
    const r = routine({ programRestDays: rests("INSERTED") });
    const occurrences = routineOccurrences(r).slice(0, 5);
    expect(occurrences.map((o) => o.date)).toEqual([J(1), J(3), J(7), J(11), J(13)]);
    expect(occurrences.map((o) => o.key)).toEqual([key(1), key(3), key(5), key(7), key(9)]);
    expect(occurrences.map((o) => o.index)).toEqual([1, 2, 3, 4, 5]);
  });

  it("aucune séance générée sur un repos ; ordre conservé, aucune perdue tant que la routine le permet", () => {
    const calendarRests = rests("INSERTED");
    const r = routine({ programRestDays: calendarRests });
    const produced = routineOccurrences(r);
    for (const occurrence of produced) expect(calendarRests.inserted).not.toContain(occurrence.date);
    expect([...produced.map((o) => o.date)].sort()).toEqual(produced.map((o) => o.date));
  });

  it("B-1 : la fin de la routine est ferme — une séance décalée au-delà n'est pas produite", () => {
    const r = routine({ repetition: { unit: "DAY", every: 2, weekdays: [], end: { kind: "UNTIL", date: J(10) } }, programRestDays: rests("INSERTED") });
    expect(dates(r)).toEqual([J(1), J(3), J(7)]);
  });

  it("routine qui commence après un repos : seuls les repos suivants la décalent", () => {
    const r = routine({ startDate: J(6), repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: J(16) } }, programRestDays: rests("INSERTED") });
    expect(dates(r).slice(0, 5)).toEqual([J(6), J(7), J(8), J(11), J(12)]);
  });

  it("rotation : le rang nominal porte le motif après décalage", () => {
    const r = routine({
      entries: [
        { id: "e1", sessionId: "s1", frequency: { x: 1, n: 2, positions: [1] } },
        { id: "e2", sessionId: "s2", frequency: { x: 1, n: 2, positions: [2] } },
      ],
      programRestDays: rests("INSERTED"),
    });
    expect(routineOccurrences(r).slice(0, 4).map((o) => [o.date, o.contents[0]!.sessionId])).toEqual([
      [J(1), "s1"],
      [J(3), "s2"],
      [J(7), "s1"],
      [J(11), "s2"],
    ]);
  });

  it("une exception attachée à la clé nominale suit l'occurrence décalée, sans doublon", () => {
    const r = routine({ programRestDays: rests("INSERTED"), overrides: [override(key(5), { index: 3, reminderOverridden: true, reminderMinutes: 15 })] });
    const shifted = routineOccurrences(r).filter((o) => o.key === key(5));
    expect(shifted).toHaveLength(1);
    expect(shifted[0]!.date).toBe(J(7));
    expect(shifted[0]!.reminderMinutes).toBe(15);
  });

  it("un retrait par la clé nominale ne décale pas les suivantes", () => {
    const r = routine({ programRestDays: rests("INSERTED"), exclusions: [key(5)] });
    expect(dates(r).slice(0, 4)).toEqual([J(1), J(3), J(11), J(13)]);
  });
});

describe("placées ou modifiées à la main : elles restent, même un jour de repos (D-674 B2, B3)", () => {
  it("R4 : une séance déplacée à la main sur J4 (repos) y est rendue", () => {
    const r = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(key(3), { index: 2, date: J(4), time: "08:00", manualDateTime: true })] });
    expect(dates(r)).toContain(J(4));
  });

  it("retour aux valeurs prévues : la marque garde la séance sur sa date d'origine, même devenue repos", () => {
    const integrated = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(key(5), { index: 3, manualDateTime: true })] });
    expect(dates(integrated)).toContain(J(5));
    const inserted = routine({ programRestDays: rests("INSERTED"), overrides: [override(key(5), { index: 3, manualDateTime: true })] });
    expect(routineOccurrences(inserted).find((o) => o.key === key(5))!.date).toBe(J(5));
  });

  it("une exception de séances ou de rappel seule ne rend pas l'occurrence admissible sur un repos", () => {
    const r = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(key(5), { index: 3, reminderOverridden: true, reminderMinutes: 15 })] });
    expect(dates(r)).not.toContain(J(5));
  });

  it("occurrence commencée : jamais retirée (D-536)", () => {
    const r = routine({ programRestDays: rests("INTEGRATED") });
    expect(routineOccurrences(r, (_, k) => k === key(5)).map((o) => o.date)).toContain(J(5));
  });

  it("occurrence commencée en inséré : jamais décalée après coup ; figée à sa date de lancement si elle était décalée (D-536)", () => {
    const at = (r: Routine) => routineOccurrences(r, (_, k) => k === key(5)).find((o) => o.key === key(5))?.date;
    // Commencée sans date enregistrée (repos ajouté après le lancement) : son jour d'origine.
    expect(at(routine({ programRestDays: rests("INSERTED") }))).toBe(J(5));
    // Lancée décalée au J7 : date figée au lancement.
    expect(at(routine({ programRestDays: rests("INSERTED"), overrides: [override(key(5), { index: 3, date: J(7), time: "08:00" })] }))).toBe(J(7));
    // Les suivantes restent décalées.
    expect(routineOccurrences(routine({ programRestDays: rests("INSERTED") }), (_, k) => k === key(5)).map((o) => o.date)).toEqual([J(1), J(3), J(5), J(11), J(13)]);
  });

  it("créneau ajouté à la main (D-554) sur un repos : rendu", () => {
    const r = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(`${J(4)}T09:00+A1`, { date: J(4), time: "09:00", added: true })] });
    expect(dates(r)).toContain(J(4));
  });

  it("trace de suppression : suit le sort de son occurrence", () => {
    const deletedSessions = [{ sessionId: "s1", entryId: "e1", origin: "ROUTINE" as const, active: false, deleted: true as const }];
    const generated = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(key(5), { index: 3, sessions: deletedSessions })] });
    expect(deletedOccurrences(generated)).toEqual([]);
    const manual = routine({ programRestDays: rests("INTEGRATED"), overrides: [override(key(5), { index: 3, sessions: deletedSessions, manualDateTime: true })] });
    expect(deletedOccurrences(manual).map((o) => o.date)).toEqual([J(5)]);
  });
});
