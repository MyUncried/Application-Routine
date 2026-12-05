import { describe, expect, it } from "@jest/globals";

import { DEFAULT_FILTER_SETTINGS, DistanceCounter, sortBatch } from "../distanceAccumulator";
import { fixAt, straightRun } from "../testing/gpsFixtures";

const T = 1_000_000;

function counter(objectiveM: number | null = null) {
  return new DistanceCounter(DEFAULT_FILTER_SETTINGS, objectiveM);
}

/** Bruit pseudo-aléatoire déterministe (générateur congruentiel). */
function noise(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31 - 0.5;
  };
}

describe("Spike GPS — compteur de distance (Issue #465, R1 F3)", () => {
  it("trajet synthétique de 400 m à 3,5 m/s : écart < 1 %", () => {
    const c = counter();
    c.openInterval(T);
    for (const fix of straightRun(T + 500, 0, 3.5, 115)) c.addFix(fix);
    const expected = 3.5 * 115;
    expect(Math.abs(c.meters - expected) / expected).toBeLessThan(0.01);
    expect(c.complete).toBe(true);
  });

  it("immobilité bruitée 10 min (précision 8 m, bruit ±4 m) : dérive ≤ 10 m, aucune atteinte d'un objectif de 50 m", () => {
    const c = counter(50);
    const rand = noise(7);
    c.openInterval(T);
    for (let i = 0; i <= 600; i += 1) {
      c.addFix(fixAt(T + 500 + i * 1000, rand() * 8, { accuracyM: 8, eastM: rand() * 8 }));
      expect(c.reliablyReached(T + 700 + i * 1000)).toBe(false);
    }
    expect(c.meters).toBeLessThanOrEqual(10);
  });

  it("rejette les points imprécis, sans précision, trop vieux, non croissants et aberrants", () => {
    const c = counter();
    c.openInterval(T);
    expect(c.addFix(fixAt(T + 1000, 0))).toBe("ANCHOR");
    expect(c.addFix(fixAt(T + 2000, 4, { accuracyM: 35 }))).toBe("ACCURACY");
    expect(c.addFix(fixAt(T + 3000, 8, { accuracyM: null }))).toBe("ACCURACY");
    expect(c.addFix(fixAt(T + 4000, 12, { delayMs: 8000 }))).toBe("STALE");
    expect(c.addFix(fixAt(T + 4000, 12))).toBe("NON_MONOTONIC");
    expect(c.addFix(fixAt(T + 5000, 200))).toBe("SPEED"); // 200 m en 4 s
    expect(c.addFix(fixAt(T + 6000, 15))).toBe("COUNTED");
    expect(c.meters).toBeCloseTo(15, 0);
    expect(c.snapshot().rejected).toEqual({ ACCURACY: 2, STALE: 1, NON_MONOTONIC: 1, OUT_OF_WINDOW: 0, SPEED: 1 });
  });

  it("pré-acquisition : points acquis avant l'ouverture jamais cumulés ; ancrage = premier point après l'ouverture", () => {
    const c = counter();
    for (const fix of straightRun(T - 5000, 0, 3, 4)) expect(c.addFix(fix)).toBe("OUT_OF_WINDOW");
    c.openInterval(T);
    expect(c.addFix(fixAt(T + 300, 15))).toBe("ANCHOR");
    // Pas de 3,5 m < seuil anti-dérive max(3 m, 0,5 × (5 + 5) m) = 5 m : ancrage conservé, rien n'est ajouté.
    expect(c.addFix(fixAt(T + 1300, 18.5))).toBe("BELOW_STEP");
    expect(c.addFix(fixAt(T + 2300, 21))).toBe("COUNTED");
    expect(c.meters).toBeCloseTo(6, 1);
  });

  it("Pause : lot à cheval sur la borne, point tardif reçu après la reprise, aucune liaison entre segments", () => {
    const c = counter();
    c.openInterval(T);
    for (const fix of straightRun(T + 500, 0, 3, 10)) c.addFix(fix); // 30 m
    const pauseAt = T + 10_800;
    // Lot différé : deux points avant la Pause, deux pendant (marche pendant la Pause).
    c.closeInterval(pauseAt);
    const lateBatch = [fixAt(T + 11_500, 60, { delayMs: 3000 }), fixAt(T + 12_500, 80, { delayMs: 2000 })];
    for (const fix of sortBatch(lateBatch)) expect(c.addFix(fix)).toBe("OUT_OF_WINDOW");
    // Reprise 40 m plus loin : le premier point est un nouvel ancrage.
    c.openInterval(T + 20_000);
    // Point acquis pendant la Pause, livré seulement maintenant : rejeté (hors intervalle ouvert).
    expect(c.addFix(fixAt(T + 19_000, 90, { delayMs: 1500 }))).toBe("OUT_OF_WINDOW");
    expect(c.addFix(fixAt(T + 20_500, 70))).toBe("ANCHOR");
    expect(c.addFix(fixAt(T + 21_500, 76))).toBe("COUNTED");
    expect(c.meters).toBeCloseTo(36, 0);
    expect(c.snapshot().intervals).toBe(2);
    expect(c.complete).toBe(true);
  });

  it("perte de signal > 10 s : compteur incomplet, corde non comptée ; retour du signal = nouvel ancrage", () => {
    const c = counter(100);
    c.openInterval(T);
    for (const fix of straightRun(T + 500, 0, 3, 10)) c.addFix(fix); // 30 m
    expect(c.addFix(fixAt(T + 25_500, 75))).toBe("ANCHOR"); // 15 s sans point
    expect(c.addFix(fixAt(T + 26_500, 81))).toBe("COUNTED");
    expect(c.meters).toBeCloseTo(36, 0);
    expect(c.complete).toBe(false);
    expect(c.snapshot().incomplete).toContain("LOSS");
    for (const fix of straightRun(T + 27_500, 84, 3, 30)) c.addFix(fix);
    expect(c.meters).toBeGreaterThan(100);
    expect(c.reliablyReached(T + 57_600)).toBe(false); // jamais d'atteinte fiable sur un compteur incomplet
  });

  it("pas d'ancrage dans les 10 s : incomplet, même si les points arrivent ensuite", () => {
    const c = counter();
    c.openInterval(T);
    c.addFix(fixAt(T + 12_000, 0));
    expect(c.snapshot().incomplete).toEqual(["NO_ANCHOR"]);
    const d = counter();
    d.openInterval(T);
    d.closeInterval(T + 15_000);
    expect(d.snapshot().incomplete).toEqual(["NO_ANCHOR"]);
  });

  it("franchissement interpolé (acquisition) distinct de la réception ; atteinte fiable seulement avec un point frais", () => {
    const c = counter(99);
    c.openInterval(T);
    for (const fix of straightRun(T, 0, 6, 17)) c.addFix(fix); // 0 → 102 m, pas de 6 m
    const crossing = c.snapshot().crossing!;
    expect(crossing.objectiveM).toBe(99);
    expect(crossing.atMs).toBe(T + 16_500); // 96 m à 16 s, 102 m à 17 s
    expect(crossing.receivedAtMs).toBe(T + 17_000 + 200);
    expect(c.reliablyReached(T + 17_500)).toBe(true);
    expect(c.reliablyReached(T + 21_000)).toBe(false); // dernier point trop ancien (> 3 s)
  });

  it("l'instantané ne contient aucune coordonnée", () => {
    const c = counter();
    c.openInterval(T);
    for (const fix of straightRun(T, 0, 3, 5)) c.addFix(fix);
    const text = JSON.stringify(c.snapshot());
    expect(text).not.toMatch(/latitude|longitude|48\.85|2\.35/);
  });
});
