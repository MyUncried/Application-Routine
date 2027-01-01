import { describe, expect, it } from "@jest/globals";

import { addDays } from "@/domain/planning/Routine";
import {
  COMPLETION_THRESHOLD_SESSIONS,
  computeCompletions,
  exerciseUnfinished,
  isNoTime,
  netGap,
  OBSERVATION_SESSIONS,
  sessionReason,
  targetRaised,
  type CompletionExercise,
  type CompletionSession,
  type CompletionsInput,
} from "@/features/programs/programCompletions";

/**
 * Écran Complètes (D-729, Hermann, 31/12/2026) : calculs purs — seuils, exclusion « Pas le temps », écart net, priorité, observation.
 */

const START = "2026-11-02";

function exercise(overrides: Partial<CompletionExercise> = {}): CompletionExercise {
  return {
    key: "ex-1",
    movementId: "mv-sprint",
    name: "Accélérations",
    families: [{ key: "cat|sprints", label: "Sprints" }],
    category: "Cardio",
    mode: "REPETITIONS",
    done: 10,
    planned: 10,
    loadKg: null,
    unfinished: false,
    reason: null,
    ...overrides,
  };
}

let counter = 0;
function session(overrides: Partial<CompletionSession> & { readonly day?: number } = {}): CompletionSession {
  counter += 1;
  const day = overrides.day ?? counter;
  const date = addDays(START, day);
  const { day: _day, ...rest } = overrides;
  return {
    executionId: `e-${counter}`,
    routineId: "r-1",
    sessionId: "s-1",
    routineName: "Course",
    sessionName: "Course fractionnée",
    date,
    startedAt: `${date}T08:00:00.000Z`,
    status: "COMPLETED",
    plannedSeconds: 1800,
    realizedSeconds: 1800,
    stopReason: null,
    exercises: [exercise()],
    painBefore: null,
    painAfter: null,
    painMovementIds: [],
    feeling: "GOOD",
    effort: null,
    level: null,
    routineHasLevels: false,
    ...rest,
  };
}

const stopped = (overrides: Partial<CompletionSession> & { readonly day?: number } = {}) =>
  session({ status: "INTERRUPTED", realizedSeconds: 900, exercises: [exercise({ unfinished: true, done: 4 })], ...overrides });

function input(sessions: readonly CompletionSession[], overrides: Partial<CompletionsInput> = {}): CompletionsInput {
  return { sessions, painTracked: true, actions: [], programStart: START, currentWeek: 7, now: new Date("2026-12-31T12:00:00.000Z"), ...overrides };
}

describe("Complètes — définitions", () => {
  it("exercice non terminé sous 80 % de sa cible ; sans cible mesurable, écourté ou passé", () => {
    expect(exerciseUnfinished(7, 10, false)).toBe(true);
    expect(exerciseUnfinished(8, 10, false)).toBe(false);
    expect(exerciseUnfinished(null, 10, false)).toBe(true);
    expect(exerciseUnfinished(null, null, true)).toBe(true);
    expect(exerciseUnfinished(null, null, false)).toBe(false);
  });

  it("raison d'une séance : celle de l'arrêt, sinon celle du premier exercice non terminé ; « Pas le temps » exclu des pistes", () => {
    const partial = session({ status: "PARTIAL", exercises: [exercise({ unfinished: true, reason: "NO_TIME" })] });
    expect(sessionReason(partial)).toBe("NO_TIME");
    expect(isNoTime(partial)).toBe(true);
    expect(sessionReason(session({ status: "INTERRUPTED", stopReason: "PAIN", exercises: [exercise({ unfinished: true, reason: "NO_TIME" })] }))).toBe("PAIN");
  });

  it("cible en hausse : +10 % et au moins une unité", () => {
    expect(targetRaised(10, 11)).toBe(true);
    expect(targetRaised(5, 5.5)).toBe(false);
    expect(targetRaised(10, 10.5)).toBe(false);
    expect(targetRaised(null, 12)).toBe(false);
  });

  it("écart net : taux concerné au moins double du taux de référence", () => {
    expect(netGap({ interrupted: 3, total: 5 }, { interrupted: 4, total: 23 })).toBe(true);
    expect(netGap({ interrupted: 1, total: 5 }, { interrupted: 1, total: 5 })).toBe(false);
    expect(netGap({ interrupted: 1, total: 4 }, { interrupted: 0, total: 10 })).toBe(true);
    expect(netGap({ interrupted: 0, total: 4 }, { interrupted: 0, total: 10 })).toBe(false);
  });
});

describe("Complètes — nature et seuil", () => {
  it("sous le seuil : encart neutre, aucune carte de piste, Nature et liste toujours", () => {
    const sessions = [session(), stopped(), session({ status: "PARTIAL", exercises: [exercise({ unfinished: true, done: 2 })] }), session()];
    const result = computeCompletions(input(sessions));
    expect(result.thresholdReached).toBe(false);
    expect(result.neutral).toEqual({ unfinished: 2, realized: 4 });
    expect(result.shown).toEqual([]);
    expect(result.quiet).toEqual([]);
    expect(result.duration).toBeNull();
    expect(result.strip).toEqual(["COMPLETED", "INTERRUPTED", "PARTIAL", "COMPLETED"]);
    expect(result.partial).toBe(1);
    expect(result.abandoned).toBe(1);
    expect(result.list.map((entry) => entry.status)).toEqual(["PARTIAL", "INTERRUPTED"]);
  });

  it("les arrêts « Pas le temps » comptent dans Nature mais pas dans le seuil", () => {
    const sessions = [
      ...Array.from({ length: COMPLETION_THRESHOLD_SESSIONS - 1 }, () => stopped()),
      stopped({ stopReason: "NO_TIME" }),
      session(),
    ];
    const result = computeCompletions(input(sessions));
    expect(result.unfinished).toBe(COMPLETION_THRESHOLD_SESSIONS);
    expect(result.counted).toBe(COMPLETION_THRESHOLD_SESSIONS - 1);
    expect(result.thresholdReached).toBe(false);
    expect(result.reasons).toEqual([{ reason: "NO_TIME", count: 1 }]);
  });

  it("famille gestuelle · taux d'échec : exercices non terminés ÷ exécutions de la famille", () => {
    const sessions = [session(), session(), stopped(), session({ exercises: [exercise({ movementId: "mv-fente", families: [{ key: "cat|fentes", label: "Fentes" }] })] })];
    const result = computeCompletions(input(sessions));
    expect(result.families).toEqual([{ key: "cat|sprints", label: "Sprints", failed: 1, total: 3, percent: 33 }]);
  });
});

describe("Complètes — Tolérance et douleur", () => {
  it("un exercice interrompu désigné douloureux avec douleur 7 : carte Douleur par l'exception, Priorité, même sous le seuil", () => {
    const sessions = [session({ painAfter: 2 }), stopped({ painAfter: 7, painMovementIds: ["mv-sprint"] }), session({ painAfter: 1 })];
    const result = computeCompletions(input(sessions));
    expect(result.thresholdReached).toBe(false);
    expect(result.pain?.mode).toBe("EXCEPTION");
    expect(result.pain?.exception).toMatchObject({ exerciseName: "Accélérations", pain: 7 });
    expect(result.shown).toEqual(["PAIN"]);
    expect(result.priority).toBe("PAIN");
    expect(result.neutral).not.toBeNull();
  });

  it("seuil atteint : comparaison des deux zones, écart net, hausse de la douleur cerclée", () => {
    const low = [
      ...Array.from({ length: 20 }, () => session({ painAfter: 2 })),
      ...Array.from({ length: 3 }, () => stopped({ painAfter: 4 })),
      stopped({ painAfter: 5, painBefore: 2 }),
    ];
    const high = [session({ painAfter: 6 }), session({ painAfter: 6 }), stopped({ painAfter: 8 }), stopped({ painAfter: 6 })];
    const result = computeCompletions(input([...low, ...high]));
    expect(result.thresholdReached).toBe(true);
    expect(result.pain?.mode).toBe("COMPARISON");
    expect(result.pain?.low).toMatchObject({ interrupted: 4, total: 24, percent: 17 });
    expect(result.pain?.high).toMatchObject({ interrupted: 2, total: 4, percent: 50 });
    expect(result.pain?.alert).toBe(true);
    expect(result.pain?.low.points.filter((point) => point.rise)).toHaveLength(1);
  });

  it("sans douleur suivie : comparaison sur le ressenti Mal / Très mal ", () => {
    const sessions = [
      ...Array.from({ length: 10 }, () => session({ feeling: "GOOD" })),
      stopped({ feeling: "GOOD" }),
      ...Array.from({ length: 4 }, () => stopped({ feeling: "BAD" })),
      session({ feeling: "VERY_BAD" }),
    ];
    const result = computeCompletions(input(sessions, { painTracked: false }));
    expect(result.pain?.axis).toBe("FEELING");
    expect(result.pain?.high).toMatchObject({ interrupted: 4, total: 5 });
    expect(result.pain?.alert).toBe(true);
    // DSF § 11 : seuil dépassé, douleur non suivie → « Suivre la douleur pour comprendre ces arrêts → ».
    expect(result.suggestPainTracking).toBe(true);
    expect(computeCompletions(input(sessions)).suggestPainTracking).toBe(false);
    expect(computeCompletions(input(sessions.slice(0, 12), { painTracked: false })).suggestPainTracking).toBe(false);
  });
});

describe("Complètes — pistes, priorité et observation", () => {
  // Arrêts qui suivent une séance la veille (lundi puis mardi), séances après un jour de repos terminées.
  function rhythmSessions(): CompletionSession[] {
    const list: CompletionSession[] = [];
    for (let week = 0; week < 6; week += 1) {
      list.push(session({ day: week * 7 }));
      list.push(stopped({ day: week * 7 + 1, realizedSeconds: 600 + week * 300, plannedSeconds: 1800 + week * 300 }));
      list.push(session({ day: week * 7 + 4 }));
    }
    return list;
  }

  it("rythme : « Séance la veille » contre « Au moins un jour de repos », alerte et ligne grise des autres pistes", () => {
    const result = computeCompletions(input(rhythmSessions()));
    expect(result.fatigue?.previousDay).toMatchObject({ interrupted: 6, total: 6, percent: 100 });
    expect(result.fatigue?.rested).toMatchObject({ interrupted: 0, total: 12 });
    expect(result.fatigue?.alert).toBe(true);
    // Semaine type L…D (Hermann, 01/01/2027) : lundi et vendredi jours de séance, mardi lendemain de séance en alerte.
    const days = result.fatigue!.days;
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ sessions: 6, interrupted: 0, usual: true, afterSession: false, alert: false });
    expect(days[1]).toMatchObject({ sessions: 6, interrupted: 6, usual: true, afterSession: true, alert: true });
    expect(days[4]).toMatchObject({ sessions: 6, interrupted: 0, usual: true, afterSession: false, alert: false });
    expect(days.filter((day) => day.usual)).toHaveLength(3);
    expect(result.shown).toContain("RHYTHM");
    expect(result.quiet).toContain("PAIN");
  });

  it("semaine type : le lundi est le lendemain du dimanche (Hermann, 01/01/2027)", () => {
    const list: CompletionSession[] = [];
    for (let week = 0; week < 6; week += 1) {
      list.push(session({ day: week * 7 + 6 }));
      list.push(stopped({ day: week * 7 + 7 }));
    }
    const days = computeCompletions(input(list)).fatigue!.days;
    expect(days[6]).toMatchObject({ usual: true, afterSession: false });
    expect(days[0]).toMatchObject({ usual: true, afterSession: true });
  });

  it("semaine type : 7 dernières semaines seulement, hors manque de temps ; aucun jour en alerte sans alerte de la carte", () => {
    const sessions = [
      ...rhythmSessions(),
      // Semaine 1 hors fenêtre quand la semaine en cours est la 9e (fenêtre : semaines 3 à 9).
      stopped({ day: 2 }),
      stopped({ day: 17, stopReason: "NO_TIME" }),
    ];
    const windowed = computeCompletions(input(sessions, { currentWeek: 9 })).fatigue!.days;
    expect(windowed[2]).toMatchObject({ sessions: 0, usual: false });
    expect(windowed[1]).toMatchObject({ sessions: 4, interrupted: 4 });
    // Arrêts aussi fréquents après un jour de repos : pas d'alerte, donc aucune pastille en alerte.
    const even: CompletionSession[] = [];
    for (let week = 0; week < 6; week += 1) even.push(stopped({ day: week * 7 }), stopped({ day: week * 7 + 1 }), stopped({ day: week * 7 + 4 }));
    const calm = computeCompletions(input(even)).fatigue!;
    expect(calm.alert).toBe(false);
    expect(calm.days.some((day) => day.alert)).toBe(false);
  });

  it("une seule action à la fois : douleur avant rythme", () => {
    const sessions = [...rhythmSessions(), stopped({ day: 60, painAfter: 7, painMovementIds: ["mv-sprint"] })];
    const result = computeCompletions(input(sessions));
    expect(result.shown[0]).toBe("PAIN");
    expect(result.priority).toBe("PAIN");
  });

  it("action appliquée : observation des 6 séances suivantes, puis nouvelle analyse", () => {
    const sessions = rhythmSessions();
    const appliedAt = `${addDays(START, 30)}T09:00:00.000Z`;
    const observed = computeCompletions(input(sessions, { actions: [{ track: "RHYTHM", action: "SPACE", subject: "r-1", appliedAt }], now: new Date(`${addDays(START, 36)}T09:00:00.000Z`) }));
    const since = sessions.filter((item) => item.startedAt > appliedAt).length;
    expect(observed.observation).toMatchObject({ track: "RHYTHM", remaining: OBSERVATION_SESSIONS - since });
    expect(observed.priority).toBeNull();
    const later = computeCompletions(input(sessions, { actions: [{ track: "RHYTHM", action: "SPACE", subject: "r-1", appliedAt }], now: new Date(`${addDays(START, 50)}T09:00:00.000Z`) }));
    expect(later.observation).toBeNull();
    expect(later.followUp).toEqual({ track: "RHYTHM", after: "SPACE" });
    expect(later.priority).toBe("RHYTHM");
  });

  it("durée : arrêts alignés à l'horizontale → repère arrondi à 5 minutes", () => {
    const sessions = [
      ...[1200, 1500, 1800].map((planned) => session({ plannedSeconds: planned, realizedSeconds: planned })),
      ...[2100, 2400, 2700, 3000, 2400].map((planned, index) => stopped({ plannedSeconds: planned, realizedSeconds: 1500 + index * 20 })),
    ];
    const result = computeCompletions(input(sessions));
    expect(result.duration?.pattern).toBe("CAP");
    expect(result.duration?.capSeconds).toBe(1500);
    expect(result.duration?.alert).toBe(true);
  });

  it("progression : arrêts après un passage de palier → « Revenir au palier 1 »", () => {
    const level1 = { levelId: "l1", rank: 1 };
    const level2 = { levelId: "l2", rank: 2 };
    const sessions = [
      ...Array.from({ length: 8 }, () => session({ level: level1, routineHasLevels: true })),
      stopped({ level: level1, routineHasLevels: true }),
      ...Array.from({ length: 5 }, () => stopped({ level: level2, routineHasLevels: true })),
      session({ level: level2, routineHasLevels: true }),
    ];
    const result = computeCompletions(input(sessions));
    const level = result.progression?.factors.find((factor) => factor.factor === "LEVEL");
    expect(level).toMatchObject({ base: { percent: 11, rank: 1 }, raised: { percent: 83, rank: 2 } });
    expect(result.progression?.action).toEqual({ kind: "LEVEL", rank: 1, routineId: "r-1" });
  });
});
