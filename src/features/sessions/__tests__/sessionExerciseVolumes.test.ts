import { describe, expect, it } from "@jest/globals";

import type { Activity } from "@/domain/sessions/Session";
import type { StructureElement } from "@/domain/sessions/structure";
import { sessionExerciseVolumes } from "@/features/sessions/sessionExerciseVolumes";

/**
 * D-692 (13/12/2026, essai) — volume prévu de chaque exercice d'une séance (spec `_bmad-output/programmes-vues-descriptives/`, choix 5).
 */

type Target = number | "FAILURE";

function exercise(movement: string, mode: "REPETITIONS" | "DURATION" | "DISTANCE", targets: readonly Target[], patch: Partial<Activity> = {}): Activity {
  return {
    id: `${movement}-${mode}-${targets.join("-")}`,
    type: "EXERCISE",
    name: movement,
    sourceMovementId: movement,
    executionParameters: {
      mode,
      series: { kind: "VARIABLE", rows: targets.map((target) => ({ target: target === "FAILURE" ? { kind: "FAILURE" } : { kind: "NUMBER", value: target }, pauseSeconds: 0, loadKg: 0 })), workPhases: [] },
      ...(mode === "DISTANCE" ? { distance: { unit: "km", measurement: "MANUAL" } } : {}),
    },
    ...patch,
  } as unknown as Activity;
}

const single = (value: Activity): StructureElement<Activity> => ({ kind: "EXERCISE", exercise: value });
const circuit = (nature: "TOURS" | "SERIES", repeatCount: number, exercises: readonly Activity[]): StructureElement<Activity> => ({
  kind: "CIRCUIT",
  circuit: { id: `c-${nature}`, repeatCount, nature, exercises },
});

describe("volumes d'une séance (D-692)", () => {
  it("somme des séries ; même Mouvement (copie) additionné ; ordre de la composition", () => {
    const volumes = sessionExerciseVolumes({
      elements: [single(exercise("squat", "REPETITIONS", [15, 15, 15])), single(exercise("fente", "REPETITIONS", [10])), single(exercise("squat", "REPETITIONS", [5], { id: "copie" }))],
    });
    expect(volumes.map((volume) => [volume.key, volume.amount, volume.partial])).toEqual([
      ["squat|REPETITIONS", 50, false],
      ["fente|REPETITIONS", 10, false],
    ]);
    // Mouvement gardé pour ouvrir sa fiche (Hermann, 13/12/2026) ; occurrence sans Mouvement : aucune fiche.
    expect(volumes[0]?.movementId).toBe("squat");
    expect(sessionExerciseVolumes({ elements: [single(exercise("libre", "REPETITIONS", [5], { sourceMovementId: undefined } as Partial<Activity>))] })[0]?.movementId).toBeNull();
  });

  it("Circuit en Tours : × compte ; Circuit de Séries : série i au passage i ; Cycle : × compte", () => {
    const tours = sessionExerciseVolumes({ elements: [circuit("TOURS", 3, [exercise("squat", "REPETITIONS", [10, 10])])] });
    expect(tours[0]?.amount).toBe(60);
    const series = sessionExerciseVolumes({ elements: [circuit("SERIES", 3, [exercise("squat", "REPETITIONS", [10, 12, 14])])] });
    expect(series[0]?.amount).toBe(36);
    const cycle = sessionExerciseVolumes({
      elements: [{ kind: "CYCLE", cycle: { id: "y", repeatCount: 2, members: [{ kind: "EXERCISE", exercise: exercise("squat", "REPETITIONS", [5, 5]) }, { kind: "CIRCUIT", circuit: { id: "c", repeatCount: 3, nature: "TOURS", exercises: [exercise("fente", "REPETITIONS", [4])] } }] } }],
    });
    expect(cycle.map((volume) => volume.amount)).toEqual([20, 24]);
  });

  it("unités différentes : un exercice par unité ; durée en secondes, distance en micromètres", () => {
    const volumes = sessionExerciseVolumes({
      elements: [single(exercise("gainage", "DURATION", [60, 60])), single(exercise("gainage", "REPETITIONS", [10])), single(exercise("course", "DISTANCE", [2_500_000_000]))],
    });
    expect(volumes.map((volume) => [volume.key, volume.unit, volume.amount])).toEqual([
      ["gainage|DURATION", "DURATION", 120],
      ["gainage|REPETITIONS", "REPETITIONS", 10],
      ["course|DISTANCE", "DISTANCE", 2_500_000_000],
    ]);
    expect(volumes[2]?.distanceUnit).toBe("km");
  });

  it("série à l'échec : volume minimal ; Récupération ignorée", () => {
    const volumes = sessionExerciseVolumes({
      elements: [single(exercise("pompe", "REPETITIONS", [10, "FAILURE"])), single({ ...exercise("pause", "DURATION", [30]), type: "RECOVERY" } as Activity)],
    });
    expect(volumes).toHaveLength(1);
    expect(volumes[0]).toMatchObject({ amount: 10, partial: true });
  });
});
