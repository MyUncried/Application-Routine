import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { OccurrenceResult } from "@/domain/execution/results";
import type { StepResult } from "@/domain/execution/kernel";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { shortenedExercisesOf } from "../endSession";
import { EndSessionScreen, type EndSessionInput } from "../EndSessionScreen";

/**
 * D-733 (Hermann, 31/12/2026) — écran de synthèse : « pour chaque exercice écourté ou passé, question facultative « Pourquoi as-tu écourté
 * <exercice> ? », mêmes choix en puces » [01/01/2027 : une seule question pour la séance — remplacé] ; option du programme « Effort de la séance » (désactivée par défaut) : roulette 0–10 à côté du
 * ressenti. Aucun rendu iPhone n'est prouvé ici.
 */

function renderEnd(props: Partial<Parameters<typeof EndSessionScreen>[0]> = {}) {
  const onSave = jest.fn(async (_input: EndSessionInput) => undefined);
  render(
    <TestSafeAreaProvider>
      <EndSessionScreen
        state="STOPPED"
        startedAt={new Date(2026, 11, 31, 18, 0)}
        now={new Date(2026, 11, 31, 18, 40)}
        durationMs={1_500_000}
        done={1}
        total={3}
        values={[]}
        painOption={false}
        cameraAvailable={false}
        onTakePhoto={async () => null}
        onSave={onSave}
        {...props}
      />
    </TestSafeAreaProvider>,
  );
  return onSave;
}

// Hermann, 01/01/2027 : « les options de cause d'arrêt doivent être présentées dans l'écran de synthèse d'abandon… il suffit y remettre les
// quatre blocs et leur logo à la place » ; « Cinq causes ».
describe("cause de l'arrêt sur la synthèse d'abandon", () => {
  it("séance arrêtée : cinq blocs à symbole, à la place des questions par exercice ; le choix est enregistré", async () => {
    const onSave = renderEnd({ shortenedExercises: [{ key: "ex-sprint", name: "Accélérations" }] });
    expect(screen.getByText("Pourquoi as-tu arrêté la séance ?")).toBeTruthy();
    const reasons = ["NO_TIME", "PAIN", "FATIGUE", "TOO_HARD", "OTHER"];
    for (const reason of reasons) expect(screen.getByTestId(`end-session-stop-reason-tiles-${reason}`)).toBeTruthy();
    expect(screen.getByLabelText("Pas le temps")).toBeTruthy();
    expect(screen.queryByText(/Pourquoi as-tu écourté/)).toBeNull();
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-PAIN"));
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-FATIGUE"));
    expect(screen.getByTestId("end-session-stop-reason-tiles-FATIGUE").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("end-session-stop-reason-tiles-PAIN").props.accessibilityState).toMatchObject({ selected: false });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave.mock.calls[0]![0].stopReason).toBe("FATIGUE");
    expect(onSave.mock.calls[0]![0].feeling).toBeNull();
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("exerciseReasons");
  });

  // Hermann, 01/01/2027 : « La cause est obligatoire. »
  // Hermann, 01/01/2027 (ordre et allègement) : « Enregistrer : visible et actif dès qu'une raison est choisie (et la douleur si elle est
  // suivie), pas affiché sinon. »
  it("cause obligatoire : Enregistrer absent sans cause, affiché et actif dès le choix ; un nouvel appui garde le choix ; séance terminée : aucune pastille", async () => {
    const onSave = renderEnd();
    expect(screen.queryByTestId("end-session-save")).toBeNull();
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-OTHER"));
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-OTHER"));
    expect(screen.getByTestId("end-session-stop-reason-tiles-OTHER").props.accessibilityState).toMatchObject({ selected: true });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave.mock.calls[0]![0].stopReason).toBe("OTHER");
    screen.unmount();
    renderEnd({ state: "COMPLETED" });
    expect(screen.queryByTestId("end-session-stop-reason")).toBeNull();
  });
});

// D-733 (Hermann, 01/01/2027) : « une seule question : « Pourquoi as-tu écourté la séance ? », sans liste des exercices, quel que soit leur
// nombre. Mêmes pastilles […], choix unique, facultatif. La raison choisie est enregistrée sur chacun des exercices écourtés ou passés. »
// Puis : « remplace les pastille par des blocs rectangulaires, le logo et le texte associé » (présentation, non testée ici).
describe("raison unique d'une séance écourtée (D-733)", () => {
  const three = [
    { key: "ex-sprint", name: "Accélérations" },
    { key: "ex-pont", name: "Pont" },
    { key: "ex-gainage", name: "Gainage" },
  ];

  it("une seule question quel que soit le nombre d'exercices écourtés, sans liste des exercices ; cinq choix", () => {
    renderEnd({ state: "PARTIAL", shortenedExercises: three });
    expect(screen.getAllByText("Pourquoi as-tu écourté la séance ?")).toHaveLength(1);
    expect(screen.queryByText(/Accélérations|Pont|Gainage/)).toBeNull();
    for (const reason of ["NO_TIME", "PAIN", "FATIGUE", "TOO_HARD", "OTHER"]) expect(screen.getByTestId(`end-session-reason-tiles-${reason}`)).toBeTruthy();
    expect(screen.getAllByTestId(/^end-session-reason-tiles-[A-Z_]+$/)).toHaveLength(5);
    screen.unmount();
    renderEnd({ state: "PARTIAL", shortenedExercises: three.slice(0, 1) });
    expect(screen.getAllByText("Pourquoi as-tu écourté la séance ?")).toHaveLength(1);
  });

  it("choix unique ; la raison choisie est enregistrée sur chacun des exercices écourtés ou passés", async () => {
    const onSave = renderEnd({ state: "PARTIAL", shortenedExercises: three });
    fireEvent.press(screen.getByTestId("end-session-feeling-BAD"));
    fireEvent.press(screen.getByTestId("end-session-reason-tiles-FATIGUE"));
    expect(screen.getByTestId("end-session-reason-tiles-FATIGUE").props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(screen.getByTestId("end-session-reason-tiles-PAIN"));
    expect(screen.getByTestId("end-session-reason-tiles-FATIGUE").props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByTestId("end-session-reason-tiles-PAIN").props.accessibilityState).toMatchObject({ selected: true });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave.mock.calls[0]![0].exerciseReasons).toEqual([
      { exerciseKey: "ex-sprint", reason: "PAIN" },
      { exerciseKey: "ex-pont", reason: "PAIN" },
      { exerciseKey: "ex-gainage", reason: "PAIN" },
    ]);
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("effort");
  });

  it("facultative : Enregistrer possible sans raison, un nouvel appui retire le choix, rien n'est enregistré ; sans exercice écourté : aucune question", async () => {
    const onSave = renderEnd({ state: "COMPLETED", shortenedExercises: three });
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    expect(screen.getByTestId("end-session-save").props.accessibilityState?.disabled).not.toBe(true);
    fireEvent.press(screen.getByTestId("end-session-reason-tiles-OTHER"));
    fireEvent.press(screen.getByTestId("end-session-reason-tiles-OTHER"));
    expect(screen.getByTestId("end-session-reason-tiles-OTHER").props.accessibilityState).toMatchObject({ selected: false });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("exerciseReasons");
    screen.unmount();
    renderEnd({ state: "PARTIAL" });
    expect(screen.queryByText(/Pourquoi as-tu écourté/)).toBeNull();
  });

  it("exercices écourtés : série interrompue (en cours à l'abandon), partielle ou passée ; terminés et non commencés exclus", () => {
    const step = (exerciseId: string, completion: StepResult["completion"]) => ({ exerciseId, completion, cumulativeActiveMs: 1000, endedAtMs: 1 }) as unknown as StepResult;
    const occurrence = (exerciseId: string, status: OccurrenceResult["status"], completion: StepResult["completion"]) =>
      ({ occurrenceKey: exerciseId, exerciseId, status, series: [step(exerciseId, completion)] }) as unknown as OccurrenceResult;
    const exercise = (id: string, name: string) => ({ kind: "EXERCISE", exercise: { id, exercise: { name, sourceMovementId: `mv-${id}` }, executionParameters: {} } });
    const snapshot = { structure: { elements: [exercise("a", "Fente"), exercise("b", "Pont"), exercise("c", "Gainage"), exercise("d", "Squat")] } } as unknown as SessionSnapshot;
    const result = shortenedExercisesOf(snapshot, [occurrence("a", "COMPLETED", "COMPLETED"), occurrence("b", "PARTIAL", "INTERRUPTED"), occurrence("c", "COMPLETED", "SKIPPED")]);
    expect(result.map((item) => item.name)).toEqual(["Pont", "Gainage"]);
  });
});

describe("Effort de la séance (D-733)", () => {
  it("option désactivée : aucune ligne ; activée : ligne « Effort de la séance », « — » puis roulette 0–10, valeur enregistrée", async () => {
    renderEnd();
    expect(screen.queryByTestId("end-session-effort")).toBeNull();
    screen.unmount();
    const onSave = renderEnd({ effortOption: true });
    expect(screen.getByText("Effort de la séance")).toBeTruthy();
    expect(screen.getByTestId("end-session-effort-field")).toHaveTextContent("—");
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-FATIGUE"));
    // Effort facultatif : non renseigné, enregistré comme tel.
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave.mock.calls[0]![0].effort).toBeNull();
  });
});

// Hermann, 01/01/2027 : « Écran de fin d'une séance arrêtée : ordre et allègement ».
describe("écran de fin d'une séance arrêtée : ordre et allègement", () => {
  it("séance arrêtée : la cause en premier, pas de ressenti, commentaire replié derrière « Ajouter un commentaire »", () => {
    renderEnd({ painOption: true });
    expect(screen.queryByTestId("end-session-feelings")).toBeNull();
    expect(screen.queryByText("Comment s’est passée la séance ?")).toBeNull();
    const texts = screen.UNSAFE_root.findAll((node) => typeof node.props.children === "string" && (node.type as unknown) === "Text").map((node) => node.props.children as string);
    expect(texts.indexOf("Pourquoi as-tu arrêté la séance ?")).toBeGreaterThanOrEqual(0);
    expect(texts.indexOf("Pourquoi as-tu arrêté la séance ?")).toBeLessThan(texts.indexOf("Douleur ressentie"));
    expect(screen.queryByTestId("end-session-comment")).toBeNull();
    fireEvent.press(screen.getByTestId("end-session-comment-link"));
    expect(screen.getByTestId("end-session-comment").props.autoFocus).toBe(true);
    expect(screen.getByTestId("end-session-camera")).toBeTruthy();
  });

  it("séance terminée et partielle : ressenti, commentaire ouvert et Enregistrer grisé inchangés", () => {
    for (const state of ["COMPLETED", "PARTIAL"] as const) {
      renderEnd({ state });
      expect(screen.getByTestId("end-session-feelings")).toBeTruthy();
      expect(screen.getByTestId("end-session-comment")).toBeTruthy();
      expect(screen.queryByTestId("end-session-comment-link")).toBeNull();
      expect(screen.getByTestId("end-session-save").props.accessibilityState).toMatchObject({ disabled: true });
      screen.unmount();
    }
  });
});
