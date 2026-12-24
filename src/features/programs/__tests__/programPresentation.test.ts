import { describe, expect, it } from "@jest/globals";

import { EVERY_TIME } from "@/domain/planning/Routine";
import type { Program } from "@/domain/programs/Program";
import { initialDraft, withEndKind } from "@/features/planning/planningDraft";
import { maxEndCount, reframedInWindow, windowStartMinimum, withinWindow } from "@/features/planning/programWindow";
import {
  cardCountsLine,
  cardStatusLine,
  catalogueCardLabel,
  deletionMessage,
  formatDayMonth,
  formatDayMonthYear,
  phaseDurationMark,
  programDurationLabel,
  programDurationShort,
  programCounts,
  routineSlotLine,
  usedByLine,
  visiblePrograms,
} from "@/features/programs/programPresentation";

/** PROG-CAT-01 — présentation des cartes, de la confirmation et de la fenêtre du programme dans la planification. */

const program = (patch: Partial<Program> = {}): Program => ({
  id: "p1",
  name: "Rééducation genou",
  objective: "Retrouver mobilité",
  startDate: "2026-09-15",
  endDate: "2026-12-15",
  endFixed: false,
  painTracking: false,
  phaseTheme: "DOUX",
  durationUnit: null,
  terminatedAt: null,
  createdAt: "t",
  updatedAt: "t",
  ...patch,
});

describe("cartes du catalogue (CE-PROG-01, Figma « PROG — 7 »)", () => {
  it("période · statut ; N planifications · N séances (Hermann, 21/11/2026, point 2)", () => {
    expect(formatDayMonth("2026-11-01")).toBe("1er nov.");
    expect(formatDayMonthYear("2026-09-15")).toBe("15 sept. 2026");
    // PROG-CAT-01, point 2 : 92 jours → 13 semaines ; 1er octobre = 17e jour → semaine 3 (Figma « PROG — 7 »).
    expect(cardStatusLine(program(), "2026-10-01")).toBe("15 sept. – 15 déc.   ·   En cours   ·   semaine 3 sur 13");
    expect(cardStatusLine(program(), "2026-09-15")).toBe("15 sept. – 15 déc.   ·   En cours   ·   semaine 1 sur 13");
    // Derniers jours (14e semaine entamée) : plafonné au total.
    expect(cardStatusLine(program(), "2026-12-15")).toBe("15 sept. – 15 déc.   ·   En cours   ·   semaine 13 sur 13");
    expect(cardStatusLine(program({ startDate: "2026-11-01", endDate: "2027-02-15" }), "2026-10-01")).toBe("1er nov. – 15 févr.   ·   À venir");
    expect(cardStatusLine(program({ terminatedAt: "x" }), "2026-10-01")).toBe("15 sept. – 15 déc.   ·   Terminé");
    expect(cardCountsLine({ routineCount: 3, sessionCount: 4 })).toBe("3 planifications   ·   4 séances");
    expect(cardCountsLine({ routineCount: 1, sessionCount: 1 })).toBe("1 planification   ·   1 séance");
    expect(cardCountsLine({ routineCount: 0, sessionCount: 0 })).toBe("0 planifications   ·   0 séances");
  });

  it("carte « PROG 7f » (24/12/2026) : durée en semaines arrondies, durée des phases « 4S » ou « 10J »", () => {
    expect(programDurationShort(program())).toBe("13 sem.");
    expect(programDurationShort(program({ startDate: "2026-11-01", endDate: "2027-02-15" }))).toBe("15 sem.");
    expect(phaseDurationMark(28)).toBe("4S");
    expect(phaseDurationMark(10)).toBe("10J");
  });

  it("carte « PROG 7f » : VoiceOver dit le suivi de la douleur, le statut, les dates, la durée, le format et les séances faites", () => {
    expect(catalogueCardLabel({ program: program({ painTracking: true }), progress: { done: 9, total: 39 } }, "2026-10-01", "Reprise")).toBe(
      "Rééducation genou, Suivi de la douleur activé, En cours, 15 sept. – 15 déc., 13 semaines, Reprise, séances faites : 9 sur 39",
    );
    expect(catalogueCardLabel({ program: program(), progress: null }, "2026-08-01", null)).toBe("Rééducation genou, À venir, 15 sept. – 15 déc., 13 semaines");
  });

  it("programme arrêté avant la fin : semaine de l'arrêt (Hermann, 24/12/2026) ; mené à son terme : durée seule", () => {
    const stopped = program({ terminatedAt: "2026-11-05T12:00:00.000Z" });
    expect(programDurationLabel(stopped)).toBe("8/13 sem.");
    expect(catalogueCardLabel({ program: stopped, progress: null }, "2026-12-01", "Reprise")).toBe(
      "Rééducation genou, Terminé, 15 sept. – 15 déc., arrêté à la semaine 8 sur 13, Reprise",
    );
    expect(programDurationLabel(program())).toBe("13 sem.");
    expect(programDurationLabel(program({ terminatedAt: "2026-12-20T12:00:00.000Z" }))).toBe("13 sem.");
  });

  it("Actifs par défaut ; recherche sur le nom et l'objectif, sans accents", () => {
    const summaries = [
      { program: program(), routineCount: 0, sessionCount: 0, phases: [], format: null, progress: null },
      { program: program({ id: "p2", name: "Trail", objective: null, endDate: "2026-09-30" }), routineCount: 0, sessionCount: 0, phases: [], format: null, progress: null },
    ];
    expect(programCounts(summaries.map((item) => item.program), "2026-10-01")).toEqual({ ACTIVE: 1, TERMINATED: 1 });
    expect(visiblePrograms(summaries, "ACTIVE", "", "2026-10-01").map((item) => item.program.id)).toEqual(["p1"]);
    expect(visiblePrograms(summaries, "TERMINATED", "", "2026-10-01").map((item) => item.program.id)).toEqual(["p2"]);
    expect(visiblePrograms(summaries, "ACTIVE", "reeducation", "2026-10-01")).toHaveLength(1);
    expect(visiblePrograms(summaries, "ACTIVE", "mobilite", "2026-10-01")).toHaveLength(1);
    expect(visiblePrograms(summaries, "ACTIVE", "trail", "2026-10-01")).toHaveLength(0);
  });

  it("ligne d'une routine : « créneau · N contenus »", () => {
    const entries = [
      { id: "a", sessionId: "s", frequency: EVERY_TIME },
      { id: "b", sessionId: "t", frequency: EVERY_TIME },
    ];
    expect(
      routineSlotLine({ startDate: "2026-11-18", time: "14:00", entries, repetition: { unit: "DAY", every: 1, weekdays: [], end: { kind: "UNTIL", date: "2026-12-01" } } }),
    ).toBe("tous les jours, 14 h  ·  2 contenus");
    expect(routineSlotLine({ startDate: "2026-11-18", time: "08:30", entries: entries.slice(0, 1), repetition: null })).toBe("le 18 nov., 8 h 30  ·  1 contenu");
  });
});

describe("confirmation de suppression (CE-PROG-03)", () => {
  it("message selon l'historique et le nombre de créneaux", () => {
    expect(deletionMessage({ history: true, slotCount: 12, canKeepRoutines: true })).toBe("12 créneaux non commencés seront supprimés. Le programme sera terminé.");
    expect(deletionMessage({ history: true, slotCount: 1, canKeepRoutines: true })).toBe("1 créneau non commencé sera supprimé. Le programme sera terminé.");
    expect(deletionMessage({ history: false, slotCount: 0, canKeepRoutines: false })).toBe("Le programme sera supprimé.");
  });
});

describe("Profil › Confidentialité (D-551)", () => {
  it("« Utilisé par 1 programme · Rééducation genou »", () => {
    expect(usedByLine([{ name: "Rééducation genou" }])).toBe("Utilisé par 1 programme · Rééducation genou");
    expect(usedByLine([{ name: "A" }, { name: "B" }])).toBe("Utilisé par 2 programmes · A, B");
    expect(usedByLine([])).toBe("Utilisé par aucun programme");
  });
});

describe("fenêtre du programme dans la planification (Hermann, 21/11/2026, point 5)", () => {
  const window = { start: "2030-08-10", end: "2030-08-31" };

  it("« Début le » au plus tôt aujourd'hui ou le début du programme", () => {
    expect(windowStartMinimum(window, "2030-08-01")).toBe("2030-08-10");
    expect(windowStartMinimum(window, "2030-08-20")).toBe("2030-08-20");
  });

  it("« pendant N » : valeur maximale dont la fin ne dépasse jamais la fin du programme", () => {
    // Semaines civiles depuis celle du 10 août 2030 (samedi) : la 4e se termine le 1er septembre.
    expect(maxEndCount("WEEK", "2030-08-10", "2030-08-31")).toBe(3);
    expect(maxEndCount("DAY", "2030-08-10", "2030-08-31")).toBe(22);
    expect(maxEndCount("DAY", "2030-08-31", "2030-08-31")).toBe(1);
  });

  it("brouillon ramené dans la fenêtre ; même objet s'il y est déjà", () => {
    const draft = initialDraft("2030-08-01", [], new Date(2030, 7, 1, 9, 0));
    const bounded = withinWindow({ ...draft, repetitionOn: true }, window, "2030-08-01");
    expect(bounded.startDate).toBe("2030-08-10");
    expect(bounded.endDate <= "2030-08-31").toBe(true);
    expect(withinWindow(bounded, window, "2030-08-01")).toBe(bounded);
    // Hermann, 18/12/2026 : durée exacte — le brouillon (19 jours) est en jours ; 40 jours ramenés aux 22 jours de la fenêtre.
    // [10 semaines civiles ramenées à 3 — remplacé.]
    const during = withinWindow({ ...withEndKind(bounded), endCount: 40 }, window, "2030-08-01");
    expect([during.endUnit, during.endCount]).toEqual(["DAY", 22]);
  });

  it("B21, recette du lot 2 (11/12/2026) : « Modifier les dates » — début du programme ou lendemain, fin du programme", () => {
    // Routine postérieure au programme (octobre) : plus ramenée à un seul jour, la fin du programme.
    const later = { ...initialDraft("2030-10-05", [], new Date(2030, 7, 1, 9, 0)), repetitionOn: true };
    const future = reframedInWindow(later, window, "2030-08-01");
    expect([future.startDate, future.endKind, future.endDate]).toEqual(["2030-08-10", "UNTIL", "2030-08-31"]);
    // Programme commencé : le lendemain d'aujourd'hui.
    const started = reframedInWindow(later, window, "2030-08-15");
    expect([started.startDate, started.endDate]).toEqual(["2030-08-16", "2030-08-31"]);
    // Dernier jour du programme : au plus sa fin. « pendant N » devient « jusqu'au ».
    const last = reframedInWindow({ ...withEndKind(later), endCount: 2 }, window, "2030-08-31");
    expect([last.startDate, last.endKind, last.endDate]).toEqual(["2030-08-31", "UNTIL", "2030-08-31"]);
  });
});
