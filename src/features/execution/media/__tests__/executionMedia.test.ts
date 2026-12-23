import { describe, expect, it } from "@jest/globals";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { exerciseActivity, structuredSession } from "@/domain/execution/testing/simulation";
import type { SessionActivityMediaWithAsset } from "@/domain/media/ActivityMedia";
import type { MediaKind } from "@/domain/media/MediaAsset";
import { createSessionSnapshot } from "@/domain/sessions/sessionSnapshot";

import {
  boundedMemory,
  canStepMedia,
  exerciseMediaOf,
  INITIAL_MEDIA_MEMORY,
  MediaSessionMemory,
  mediaExerciseIdOf,
  stepMediaIndex,
} from "../executionMedia";

/**
 * Média de l'écran d'exécution (D-203, D-611, CONCEPTION-EXECUTION-MEDIA § 4, § 5, § 9, § 11) — partie pure : galerie dans
 * l'ordre de l'instantané, bornes non circulaires, mémoire de séance par exercice, exercice courant.
 */

function media(id: string, kind: MediaKind | null, mimeType: string | null = null, position = 0): SessionActivityMediaWithAsset {
  return { id: `link-${id}`, activityId: "A", assetId: id, position, asset: { id, uri: `kodjo-media/${id}`, createdAt: "2026-12-02T00:00:00.000Z", kind, mimeType } };
}

function snapshotWith(items: readonly SessionActivityMediaWithAsset[]) {
  return createSessionSnapshot(
    structuredSession({
      elements: [
        { kind: "EXERCISE", exercise: exerciseActivity("A", durationParameters(20, 1, 0), { media: items }) },
        { kind: "EXERCISE", exercise: exerciseActivity("B", durationParameters(20, 1, 0)) },
      ],
      stopPoints: [],
    }),
  );
}

describe("exerciseMediaOf — galerie de l'exercice", () => {
  it("ordre exact de la galerie, sans réordonnancement par type ; URI résolues", () => {
    const snapshot = snapshotWith([media("p1", "PHOTO"), media("v1", "VIDEO"), media("p2", "PHOTO")]);
    const list = exerciseMediaOf(snapshot, "A", (uri) => `file:///doc/${uri}`);
    expect(list.map((item) => [item.uri, item.kind])).toEqual([
      ["file:///doc/kodjo-media/p1", "PHOTO"],
      ["file:///doc/kodjo-media/v1", "VIDEO"],
      ["file:///doc/kodjo-media/p2", "PHOTO"],
    ]);
    expect(new Set(list.map((item) => item.key)).size).toBe(3);
  });

  it("type absent : vidéo selon le type MIME, sinon photo", () => {
    const snapshot = snapshotWith([media("a", null, "video/mp4"), media("b", null, "image/jpeg"), media("c", null, null)]);
    expect(exerciseMediaOf(snapshot, "A").map((item) => item.kind)).toEqual(["VIDEO", "PHOTO", "PHOTO"]);
  });

  it("exercice sans média, inconnu, absent ou sans instantané : aucune galerie", () => {
    const snapshot = snapshotWith([media("p1", "PHOTO")]);
    expect(exerciseMediaOf(snapshot, "B")).toEqual([]);
    expect(exerciseMediaOf(snapshot, "Z")).toEqual([]);
    expect(exerciseMediaOf(snapshot, null)).toEqual([]);
    expect(exerciseMediaOf(null, "A")).toEqual([]);
  });
});

describe("mediaExerciseIdOf — exercice dont le média est consultable", () => {
  it("Série, pause entre Séries et pause entre les côtés appartiennent à l'exercice", () => {
    expect(mediaExerciseIdOf({ kind: "ACTIVITY", exerciseId: "A" })).toBe("A");
    expect(mediaExerciseIdOf({ kind: "SERIES_PAUSE", exerciseId: "A" })).toBe("A");
    expect(mediaExerciseIdOf({ kind: "SIDE_RECOVERY", exerciseId: "A" })).toBe("A");
  });

  it("fin de l'exercice : récupération, repos, Point d'arrêt, compte à rebours, fin — aucun exercice", () => {
    for (const kind of ["POST_ACTIVITY_RECOVERY", "STOP_POINT", "INITIAL_COUNTDOWN", "SESSION_END", "WINDOW_REST", "BLOCK_REST", "CLOSURE"] as const) {
      expect(mediaExerciseIdOf({ kind, exerciseId: "A" })).toBeNull();
    }
    expect(mediaExerciseIdOf({ kind: "ACTIVITY" })).toBeNull();
    expect(mediaExerciseIdOf(null)).toBeNull();
  });
});

describe("navigation bornée (D-611 (3))", () => {
  it("un média par appui, non circulaire ; à la borne, l'index ne bouge pas et la flèche est inactive", () => {
    expect(stepMediaIndex(0, 1, 3)).toBe(1);
    expect(stepMediaIndex(2, 1, 3)).toBe(2);
    expect(stepMediaIndex(0, -1, 3)).toBe(0);
    expect(canStepMedia(0, -1, 3)).toBe(false);
    expect(canStepMedia(0, 1, 3)).toBe(true);
    expect(canStepMedia(2, 1, 3)).toBe(false);
    expect(canStepMedia(2, -1, 3)).toBe(true);
    expect(canStepMedia(0, 1, 1)).toBe(false);
    expect(canStepMedia(0, -1, 1)).toBe(false);
  });
});

describe("mémoire de séance (CONCEPTION § 4)", () => {
  // Remarque c) de la recette du 02/12/2026 (Hermann : « lorsqu'on sélectionne le mode photo pour un exercice d'une séance, les
  // exercices suivants doivent se dérouler avec le mode photo aussi. Et inversement avec le mode information. ») : la vue est celle
  // de la séance, l'index reste par exercice. [Vue mémorisée par exercice — remplacé le 03/12/2026.]
  it("vue de la séance (dernière choisie), média courant par exercice ; nouvelle Exécution : vue Informations", () => {
    const store = new MediaSessionMemory();
    expect(store.read("exec-1", "A")).toEqual(INITIAL_MEDIA_MEMORY);
    store.write("exec-1", "A", { view: "MEDIA", index: 2 });
    // Exercice suivant jamais affiché : vue Média de la séance, premier média.
    expect(store.read("exec-1", "B")).toEqual({ view: "MEDIA", index: 0 });
    store.write("exec-1", "B", { view: "INFO", index: 1 });
    expect(store.read("exec-1", "A")).toEqual({ view: "INFO", index: 2 });
    expect(store.read("exec-1", "B")).toEqual({ view: "INFO", index: 1 });
    expect(store.read("exec-2", "A")).toEqual(INITIAL_MEDIA_MEMORY);
    // L'Exécution précédente n'est plus restaurée.
    expect(store.read("exec-1", "A")).toEqual(INITIAL_MEDIA_MEMORY);
  });

  it("index borné au nombre de médias ; sans média, vue Informations", () => {
    expect(boundedMemory({ view: "MEDIA", index: 5 }, 2)).toEqual({ view: "MEDIA", index: 1 });
    expect(boundedMemory({ view: "MEDIA", index: 1 }, 0)).toEqual(INITIAL_MEDIA_MEMORY);
  });
});
