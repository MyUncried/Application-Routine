import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { OccurrenceResult } from "@/domain/execution/results";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { CIRCUIT_HIDE_DURATION_MS } from "@/features/sessions/CircuitHeader";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

import { painExercisesOf, type PainExercise } from "../endSession";
import { EndSessionScreen, type EndSessionInput } from "../EndSessionScreen";

/**
 * D-723 (Hermann, 28/12/2026 : « relier la douleur à l'exercice […] un carrousel des photos des exercices en demandant de sélectionner
 * ceux qui sont concernés par le niveau de douleur. Il n'y aurait qu'un niveau par séance ») — écran de fin de séance : carrousel de 6 à
 * 10, retiré à 5 ou moins (sélection effacée), Enregistrer désactivé sans exercice coché, « À tous les exercices », repère de la douleur
 * d'avant la séance, exercices sautés ou non commencés exclus, mouvements enregistrés. Aucun rendu iPhone n'est prouvé ici.
 */

const EXERCISES: readonly PainExercise[] = [
  { key: "ex-squat", movementId: "mv-squat", name: "Squats assistés", photo: null },
  { key: "ex-pont", movementId: "mv-pont", name: "Pont fessier", photo: null },
  { key: "ex-fente", movementId: "mv-fente", name: "Fente avant", photo: null },
];

function renderEnd(props: Partial<Parameters<typeof EndSessionScreen>[0]> = {}) {
  const onSave = jest.fn(async (_input: EndSessionInput) => undefined);
  const element = (
    <TestSafeAreaProvider>
      <EndSessionScreen
        state="COMPLETED"
        startedAt={new Date(2026, 11, 28, 18, 42)}
        now={new Date(2026, 11, 28, 19, 10)}
        durationMs={990_000}
        done={3}
        total={3}
        values={[]}
        painOption
        cameraAvailable={false}
        onTakePhoto={async () => null}
        onSave={onSave}
        painExercises={EXERCISES}
        {...props}
      />
    </TestSafeAreaProvider>
  );
  return { onSave, element };
}

const saveDisabled = () => screen.getByTestId("end-session-save").props.accessibilityState?.disabled === true;

describe("carrousel « Quand as-tu eu mal ? » (D-723)", () => {
  it("douleur 6 : ligne, lien et carrousel des exercices ; Enregistrer désactivé tant qu'aucun exercice n'est coché, sans message", () => {
    const { element } = renderEnd();
    render(element);
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    fireEvent.press(screen.getByTestId("end-session-pain-5"));
    expect(screen.queryByTestId("end-session-pain-exercises")).toBeNull();
    expect(saveDisabled()).toBe(false);
    fireEvent.press(screen.getByTestId("end-session-pain-6"));
    expect(screen.getByText("Quand as-tu eu mal ?")).toBeTruthy();
    expect(screen.getByText("À tous les exercices")).toBeTruthy();
    for (const exercise of EXERCISES) expect(screen.getByTestId(`end-session-pain-exercise-${exercise.key}`)).toBeTruthy();
    expect(saveDisabled()).toBe(true);
    expect(screen.queryByTestId("end-session-save-error")).toBeNull();
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-pont"));
    expect(screen.getByTestId("end-session-pain-exercise-ex-pont").props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("end-session-pain-exercise-ex-pont-check")).toBeTruthy();
    expect(saveDisabled()).toBe(false);
    // Un nouvel appui décoche.
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-pont"));
    expect(screen.queryByTestId("end-session-pain-exercise-ex-pont-check")).toBeNull();
    expect(saveDisabled()).toBe(true);
  });

  it("« À tous les exercices » coche tous les exercices, puis un nouvel appui les décoche tous", () => {
    const { element } = renderEnd();
    render(element);
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    fireEvent.press(screen.getByTestId("end-session-pain-8"));
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-squat"));
    fireEvent.press(screen.getByTestId("end-session-pain-all"));
    for (const exercise of EXERCISES) expect(screen.getByTestId(`end-session-pain-exercise-${exercise.key}-check`)).toBeTruthy();
    fireEvent.press(screen.getByTestId("end-session-pain-all"));
    for (const exercise of EXERCISES) expect(screen.queryByTestId(`end-session-pain-exercise-${exercise.key}-check`)).toBeNull();
    expect(saveDisabled()).toBe(true);
  });

  it("douleur ramenée à 5 : carrousel retiré et sélection effacée (revenir à 6 ne la retrouve pas)", () => {
    const { element } = renderEnd();
    render(element);
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    fireEvent.press(screen.getByTestId("end-session-pain-7"));
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-fente"));
    jest.useFakeTimers();
    try {
      fireEvent.press(screen.getByTestId("end-session-pain-5"));
      // 29/12/2026 (point 7) : le cadre se rétracte, vignettes en fondu, puis la zone est retirée.
      act(() => jest.advanceTimersByTime(CIRCUIT_HIDE_DURATION_MS + 100));
    } finally {
      jest.useRealTimers();
    }
    expect(screen.queryByTestId("end-session-pain-exercises")).toBeNull();
    expect(saveDisabled()).toBe(false);
    fireEvent.press(screen.getByTestId("end-session-pain-6"));
    expect(screen.queryByTestId("end-session-pain-exercise-ex-fente-check")).toBeNull();
    expect(saveDisabled()).toBe(true);
  });

  it("enregistrement : niveau unique et mouvements (identifiants de définition) des exercices cochés ; rien à 5 ou moins", async () => {
    const { element, onSave } = renderEnd();
    render(element);
    fireEvent.press(screen.getByTestId("end-session-feeling-BAD"));
    fireEvent.press(screen.getByTestId("end-session-pain-9"));
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-squat"));
    fireEvent.press(screen.getByTestId("end-session-pain-exercise-ex-fente"));
    fireEvent.press(screen.getByTestId("end-session-save"));
    await screen.findByTestId("end-session-save");
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ painAfter: 9, painMovementIds: ["mv-squat", "mv-fente"] }));

    const low = renderEnd();
    screen.unmount();
    render(low.element);
    fireEvent.press(screen.getByTestId("end-session-feeling-BAD"));
    fireEvent.press(screen.getByTestId("end-session-pain-3"));
    fireEvent.press(screen.getByTestId("end-session-save"));
    await screen.findByTestId("end-session-save");
    expect(low.onSave).toHaveBeenCalledTimes(1);
    expect(low.onSave.mock.calls[0]![0]).not.toHaveProperty("painMovementIds");
  });

  it("photo du mouvement dans la vignette (média partagé `MediaPreview`)", async () => {
    const withPhoto: readonly PainExercise[] = [{ key: "ex-squat", movementId: "mv-squat", name: "Squats assistés", photo: { uri: "file:///squat.jpg", isVideo: false, view: null } }];
    render(renderEnd({ painExercises: withPhoto }).element);
    fireEvent.press(screen.getByTestId("end-session-pain-7"));
    expect(await screen.findByTestId(/^end-session-pain-exercise-ex-squat-photo/)).toBeTruthy();
  });

  it("douleur non suivie : ni échelle, ni carrousel ; règles d'enregistrement inchangées", () => {
    const { element } = renderEnd({ painOption: false });
    render(element);
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    expect(screen.queryByTestId("end-session-pain-scale")).toBeNull();
    expect(screen.queryByTestId("end-session-pain-exercises")).toBeNull();
    expect(saveDisabled()).toBe(false);
  });
});

describe("repère de la douleur d'avant la séance (D-723)", () => {
  it("triangle sous la case de la valeur notée avant la séance, sans texte ni présélection ; absent sans relevé", () => {
    const { element } = renderEnd({ painBefore: 3 });
    render(element);
    expect(screen.getByTestId("end-session-pain-before-marker-3")).toBeTruthy();
    expect(screen.queryByTestId("end-session-pain-before-marker-4")).toBeNull();
    expect(screen.queryByText(/avant la séance/)).toBeNull();
    for (let value = 0; value <= 10; value += 1)
      expect(screen.getByTestId(`end-session-pain-${value}`).props.accessibilityState).toMatchObject({ selected: false });
    screen.unmount();
    render(renderEnd().element);
    expect(screen.queryByTestId("end-session-pain-before-marker")).toBeNull();
  });

  it("affichage en un temps : échelle et repère présents dès le premier rendu", () => {
    const display = recordDisplay();
    render(display.wrap(renderEnd({ painBefore: 2 }).element));
    expectDisplayedInOneStep(display, {
      final: ["Douleur ressentie", { testID: "end-session-pain-scale" }, { testID: "end-session-pain-before-marker-2" }],
      warm: true,
    });
  });
});

describe("exercices proposés (D-723)", () => {
  const exercise = (id: string, name: string, media: unknown[] = []) => ({ id, exercise: { sourceMovementId: `mv-${id}`, name, media } });
  const snapshot = {
    structure: {
      elements: [
        { kind: "EXERCISE", exercise: exercise("a", "Squats assistés", [{ position: 1, asset: { id: "m2", uri: "media/2.jpg", kind: "PHOTO", view: null } }, { position: 0, asset: { id: "m1", uri: "media/1.mp4", kind: "VIDEO" } }]) },
        { kind: "EXERCISE", exercise: exercise("b", "Pont fessier") },
        { kind: "EXERCISE", exercise: exercise("c", "Gainage") },
        { kind: "EXERCISE", exercise: exercise("d", "Fente avant") },
        { kind: "EXERCISE", exercise: exercise("e", "Montée de genou") },
      ],
    },
  } as unknown as SessionSnapshot;
  const step = (completion: string, activeMs: number) => ({ completion, cumulativeActiveMs: activeMs });
  const occurrence = (exerciseId: string, key: string, steps: ReturnType<typeof step>[]) => ({ exerciseId, occurrenceKey: key, series: steps }) as unknown as OccurrenceResult;

  it("exercices réellement faits, dans l'ordre, une fois chacun ; sautés et non commencés exclus ; mouvement et premier média", () => {
    const occurrences = [
      occurrence("a", "o1", [step("COMPLETED", 30_000)]),
      occurrence("b", "o2", [step("SKIPPED", 0)]),
      occurrence("c", "o3", [step("CLOSED_BY_PARENT", 0)]),
      occurrence("d", "o4", [step("INTERRUPTED", 12_000)]),
      occurrence("a", "o5", [step("COMPLETED", 30_000)]),
    ];
    expect(painExercisesOf(snapshot, occurrences)).toEqual([
      { key: "a", movementId: "mv-a", name: "Squats assistés", photo: { uri: "media/1.mp4", isVideo: true, view: null } },
      { key: "d", movementId: "mv-d", name: "Fente avant", photo: null },
    ]);
  });

  it("sans instantané : aucun exercice", () => {
    expect(painExercisesOf(null, [occurrence("a", "o1", [step("COMPLETED", 1)])])).toEqual([]);
  });
});
