import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { enteredValues, seriesRepetitionWrites, type CapturedValue, type EndState } from "../endSession";
import { EndSessionScreen } from "../EndSessionScreen";

/**
 * D-665 (décision de Hermann du 07/12/2026, remplace en partie D-613 ; RM-291, CE-UI-08) : « La zone « Valeurs saisies » de l'écran de
 * fin de séance n'affiche que les valeurs saisies à la main par l'utilisateur, pour qu'il puisse les corriger : répétitions déclarées
 * (préremplies avec la cible, modifiables) […]. Ne sont plus affichées : les durées capturées par le chronomètre (cases en pointillés,
 * ex. « Gainage 00’45’’ ») […]. Un exercice sans valeur saisie n'a pas de ligne. Une séance sans aucune valeur saisie n'affiche pas la
 * zone « Valeurs saisies » (titre et séparateur compris). » Cas de recette 1 à 4 et 6 ; le cas 5 est couvert pour la partie écrite par
 * l'écran (valeur corrigée transmise, durées toujours dans la source de l'enregistrement). Jest ne prouve que l'arbre JS : rendu réel
 * sur iPhone.
 */

const t = strings.execution.endSession;
const SEPARATOR = "rgba(255, 255, 255, 0.22)";

const reps = (key: string, value: number | null, manual = false) =>
  ({ seriesKey: key, mode: "REPETITIONS" as const, value, stepKey: key, partialKey: manual ? key : null });
const duration = (key: string, value: number | null) => ({ seriesKey: key, mode: "DURATION" as const, value, stepKey: key, partialKey: null });

const SQUATS: CapturedValue = { exerciseId: "squat", name: "Squats", cells: [reps("o1#1", 10), reps("o1#2", 10), reps("o1#3", 8, true)] };
const GAINAGE: CapturedValue = { exerciseId: "gainage", name: "Gainage", cells: [duration("o2#1", 45_000), duration("o2#2", 45_000)] };
const PLANCHE: CapturedValue = { exerciseId: "planche", name: "Planche", cells: [duration("o3#1", 30_000)] };

function renderEnd(values: readonly CapturedValue[], state: EndState = "COMPLETED", painOption = false) {
  const onSave = jest.fn(async (_input: unknown) => undefined);
  render(
    <TestSafeAreaProvider>
      <EndSessionScreen
        state={state}
        startedAt={new Date(2026, 11, 7, 18, 0)}
        now={new Date(2026, 11, 7, 18, 30)}
        durationMs={600_000}
        done={2}
        total={2}
        values={values}
        painOption={painOption}
        cameraAvailable
        onTakePhoto={async () => "file:///photo.jpg"}
        onSave={onSave}
      />
    </TestSafeAreaProvider>,
  );
  return { onSave };
}

const separators = () =>
  screen.UNSAFE_root.findAll((node) => {
    if (typeof node.type !== "string") return false;
    const style = StyleSheet.flatten(node.props.style);
    return style?.height === 1 && style.backgroundColor === SEPARATOR;
  });
const durationCells = () => screen.queryAllByTestId(/^end-session-duration-o/);

describe("D-665 — « Valeurs saisies » limitées aux valeurs saisies à la main", () => {
  it("règle pure : séries de répétitions gardées, exercice en durée retiré, séance sans valeur saisie → aucune ligne", () => {
    // D-650 (réponse de Hermann du 07/12/2026 : « les retirer de la zone. ») : séries validées sans saisie vidées (la colonne reste). [Avant : `toEqual([SQUATS])` — remplacé le 07/12/2026.]
    expect(enteredValues([SQUATS, GAINAGE])).toEqual([{ ...SQUATS, cells: [reps("o1#1", null), reps("o1#2", null), reps("o1#3", 8, true)] }]);
    expect(enteredValues([GAINAGE, PLANCHE])).toEqual([]);
    // Durées toujours présentes dans la source de l'enregistrement ; seules les répétitions s'écrivent (inchangé).
    expect(seriesRepetitionWrites([SQUATS, GAINAGE], { "o1#3": 9 })).toEqual([
      { stepKey: "o1#1", partialKey: null, repetitions: 10 },
      { stepKey: "o1#2", partialKey: null, repetitions: 10 },
      { stepKey: "o1#3", partialKey: "o1#3", repetitions: 9 },
    ]);
  });

  it("D-650 — série validée sans saisie (Suivant, + Tour, Succès) : pas de case en pointillés ; exercice sans saisie : pas de ligne ; aucune : pas de zone", () => {
    const validated: CapturedValue = { exerciseId: "pompes", name: "Pompes", cells: [reps("p#1", 12), reps("p#2", 12)] };
    expect(enteredValues([validated])).toEqual([]);
    renderEnd([validated, SQUATS]);
    expect(screen.queryByText("Pompes")).toBeNull();
    expect(screen.queryAllByTestId(/^end-session-fixed-/)).toHaveLength(0);
    // Demande de Hermann du 08/12/2026 : valeur affichée avec son unité. [Avant : `props.value` « 8 » — remplacé le 08/12/2026.]
    expect(screen.getByTestId("end-session-reps-o1#3-value").props.children).toBe("8 rép.");
    screen.unmount();
    renderEnd([validated]);
    expect(screen.queryByTestId("end-session-values")).toBeNull();
    expect(screen.queryByText(t.values)).toBeNull();
    expect(separators()).toHaveLength(1);
    // Enregistrement inchangé : les séries validées restent écrites avec leur valeur.
    expect(seriesRepetitionWrites([validated], {})).toEqual([
      { stepKey: "p#1", partialKey: null, repetitions: 12 },
      { stepKey: "p#2", partialKey: null, repetitions: 12 },
    ]);
  });

  it("cas 1 — séance mixte terminée : seule la ligne de l'exercice en répétitions ; la durée n'apparaît pas", () => {
    renderEnd([SQUATS, GAINAGE]);
    expect(screen.getByTestId("end-session-values")).toBeTruthy();
    // Demande de Hermann du 08/12/2026 : plus de titre « Valeurs saisies » ni de colonnes S1 / S2 / S3 ; une ligne par valeur saisie.
    // [Avant : titre affiché, colonnes S1 à S3 — remplacé le 08/12/2026.]
    expect(screen.queryByText(t.values)).toBeNull();
    expect(screen.getByText("Squats")).toBeTruthy();
    expect(screen.queryByText("Gainage")).toBeNull();
    expect(durationCells()).toHaveLength(0);
    expect(screen.queryByText("00’45’’")).toBeNull();
    expect(screen.getAllByTestId(/^end-session-row-/).map((node) => node.props.testID)).toEqual(["end-session-row-o1#3"]);
    // Statut et feedback : deux séparateurs (après le statut, après les valeurs).
    expect(separators()).toHaveLength(2);
  });

  it("cas 2 — séance uniquement en durée : zone « Valeurs saisies » absente (titre et séparateur) ; Ressenti, Douleur et Commentaire en place", () => {
    renderEnd([GAINAGE, PLANCHE], "COMPLETED", true);
    expect(screen.queryByTestId("end-session-values")).toBeNull();
    expect(screen.queryByText(t.values)).toBeNull();
    expect(durationCells()).toHaveLength(0);
    // Un seul séparateur : celui sous le statut.
    expect(separators()).toHaveLength(1);
    expect(screen.getByTestId("end-session-feelings")).toBeTruthy();
    expect(screen.getByTestId("end-session-pain-scale")).toBeTruthy();
    expect(screen.getByTestId("end-session-comment")).toBeTruthy();
  });

  it.each(["PARTIAL", "STOPPED"] as const)("cas 3 — séance %s : même règle, seuls les exercices exécutés en répétitions apparaissent", (state) => {
    const partialSquats: CapturedValue = { ...SQUATS, cells: [reps("o1#1", 10), reps("o1#2", 6, true)] };
    renderEnd([GAINAGE, partialSquats], state);
    expect(screen.getByTestId(`end-session-${state}`)).toBeTruthy();
    expect(screen.getByText("Squats")).toBeTruthy();
    expect(screen.queryByText("Gainage")).toBeNull();
    expect(durationCells()).toHaveLength(0);
    expect(screen.getByTestId("end-session-reps-o1#2-value").props.children).toBe("6 rép.");
    screen.unmount();
    renderEnd([GAINAGE], state);
    expect(screen.queryByTestId("end-session-values")).toBeNull();
    expect(screen.queryByText(t.values)).toBeNull();
  });

  it("cas 4 — AMRAP : répétitions déclarées par tour affichées et modifiables ; aucun membre en durée", async () => {
    const amrapReps: CapturedValue = {
      exerciseId: "burpees",
      name: "Burpees",
      cells: [reps("amrap/r1/ex:B#1", null), reps("amrap/r2/ex:B#1", null), reps("amrap/r3/ex:B#1", 6, true)],
    };
    const amrapHold: CapturedValue = { exerciseId: "chaise", name: "Chaise", cells: [duration("amrap/r1/ex:C#1", 30_000), duration("amrap/r2/ex:C#1", 30_000)] };
    const { onSave } = renderEnd([amrapReps, amrapHold]);
    expect(screen.getByText("Burpees")).toBeTruthy();
    expect(screen.queryByText("Chaise")).toBeNull();
    expect(durationCells()).toHaveLength(0);
    expect(screen.getByTestId("end-session-reps-amrap/r3/ex:B#1-value").props.children).toBe("6 rép.");
    const input = screen.getByTestId("end-session-reps-amrap/r3/ex:B#1-input");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "7");
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    // Cas 5 (partie écran) : la valeur modifiée est celle transmise à l'enregistrement.
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ repetitions: { "amrap/r3/ex:B#1": 7 } }));
  });

  it("cas 6 — non-régression : statuts, ressenti, douleur, commentaire, photo et Enregistrer inchangés", async () => {
    const states: readonly EndState[] = ["COMPLETED", "PARTIAL", "STOPPED"];
    for (const state of states) {
      renderEnd([SQUATS, GAINAGE], state);
      expect(screen.getByTestId(`end-session-${state}`)).toBeTruthy();
      expect(screen.getByTestId("end-session-title").props.children).toBe(t.title[state]);
      screen.unmount();
    }
    const { onSave } = renderEnd([GAINAGE], "COMPLETED", true);
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("end-session-pain-3"));
    fireEvent.changeText(screen.getByTestId("end-session-comment"), "ok");
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-camera"));
    });
    expect(screen.getByTestId("end-session-photo-preview")).toBeTruthy();
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toEqual({ disabled: false });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ feeling: "GOOD", painAfter: 3, comment: "ok", photoUri: "file:///photo.jpg", repetitions: {}, distances: {} }),
    );
  });
});
