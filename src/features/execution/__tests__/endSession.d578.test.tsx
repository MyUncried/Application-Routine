import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { OccurrenceResult } from "@/domain/execution/results";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

import {
  capturedValues,
  endStateOf,
  END_STATE_STYLE,
  exerciseTally,
  formatRealDuration,
  isEditableCell,
  plannedExerciseCount,
  SESSION_FEELINGS,
  seriesRepetitionWrites,
  type EndState,
} from "../endSession";
import { EndSessionScreen } from "../EndSessionScreen";

/**
 * D-578 à D-581 / D-427 (27/11/2026) — écran de fin de séance : trois états (symbole, titre, chiffres, couleurs), durée « m’ss’’ »,
 * répétitions modifiables et durées non modifiables, ressenti à cinq niveaux (ordre, choix unique), bouton désactivé sans ressenti,
 * douleur seulement avec l'option (sans valeur par défaut), absence d'effort perçu 1–10, appareil photo natif appelé depuis le
 * champ, accessibilité. Aucun rendu iPhone n'est prouvé ici.
 */

describe("logique (D-578 à D-581)", () => {
  it("durée réelle au format minutes’secondes’’", () => {
    expect(formatRealDuration(16 * 60_000 + 30_000)).toBe("16’30’’");
    expect(formatRealDuration(8 * 60_000 + 12_400)).toBe("08’12’’");
    expect(formatRealDuration(75 * 60_000)).toBe("75’00’’");
  });

  it("états et couleurs : terminée vert, partielle orange, arrêtée rouge (voile 35 %)", () => {
    expect([endStateOf("COMPLETED"), endStateOf("PARTIAL"), endStateOf("INTERRUPTED"), endStateOf(null)]).toEqual(["COMPLETED", "PARTIAL", "STOPPED", "STOPPED"]);
    expect(END_STATE_STYLE.COMPLETED).toEqual({ veil: "rgba(31, 158, 122, 0.35)", card: "#148061", icon: "COMPLETED" });
    expect(END_STATE_STYLE.PARTIAL).toEqual({ veil: "rgba(245, 140, 26, 0.35)", card: "#BD620B", icon: "PARTIAL" });
    expect(END_STATE_STYLE.STOPPED).toEqual({ veil: "rgba(204, 56, 56, 0.35)", card: "#8E1F1F", icon: "STOPPED" });
  });

  it("ressenti : cinq valeurs, du plus négatif au plus positif ; aucune échelle 1–10", () => {
    expect(SESSION_FEELINGS).toEqual(["VERY_BAD", "BAD", "NEUTRAL", "GOOD", "VERY_GOOD"]);
  });

  it("exercices terminés : partiels exclus ; total d'après la composition, jamais inférieur aux exécutés", () => {
    const snapshot = {
      structure: {
        elements: [
          { kind: "EXERCISE", exercise: {} },
          { kind: "CIRCUIT", circuit: { exercises: [{}, {}], repeatCount: 3 } },
          { kind: "CYCLE", cycle: { repeatCount: 2, members: [{ kind: "EXERCISE" }, { kind: "CIRCUIT", circuit: { exercises: [{}], repeatCount: 2 } }] } },
        ],
      },
    } as unknown as SessionSnapshot;
    expect(plannedExerciseCount(snapshot)).toBe(1 + 6 + 2 * 3);
    const occurrence = (status: "COMPLETED" | "PARTIAL") => ({ status }) as OccurrenceResult;
    expect(exerciseTally([occurrence("COMPLETED"), occurrence("PARTIAL"), occurrence("COMPLETED")], 12)).toEqual({ done: 2, total: 12 });
    expect(exerciseTally([occurrence("COMPLETED"), occurrence("COMPLETED")], null)).toEqual({ done: 2, total: 2 });
  });

  it("valeurs saisies : une ligne par exercice, une colonne par série (Figma « Valeurs par série »), corrections par série", () => {
    const step = (key: string, series: number, completion: "COMPLETED" | "INTERRUPTED", activeMs = 0) => ({ key, series, completion, cumulativeActiveMs: activeMs });
    const occurrences = [
      { exerciseId: "squat", occurrenceKey: "o1", status: "COMPLETED", series: [step("s1", 1, "COMPLETED"), step("s2", 2, "COMPLETED")] },
      { exerciseId: "gainage", occurrenceKey: "o2", status: "PARTIAL", series: [step("g1", 1, "INTERRUPTED", 45_000)] },
      { exerciseId: "pont", occurrenceKey: "o3", status: "PARTIAL", series: [step("p1", 1, "INTERRUPTED")] },
    ] as unknown as OccurrenceResult[];
    const leaves: Record<string, { mode: "REPETITIONS" | "DURATION"; target: { kind: string; value: number } }> = {
      s1: { mode: "REPETITIONS", target: { kind: "NUMBER", value: 12 } },
      s2: { mode: "REPETITIONS", target: { kind: "NUMBER", value: 12 } },
      g1: { mode: "DURATION", target: { kind: "NUMBER", value: 60 } },
      p1: { mode: "REPETITIONS", target: { kind: "NUMBER", value: 20 } },
    };
    const plan = { exercises: { squat: { name: "Squats assistés" }, gainage: { name: "Gainage" }, pont: { name: "Pont fessier" } } } as never;
    const leafOf = (key: string) => leaves[key] as never;
    // Demande de Hermann du 08/12/2026 : chaque case porte aussi rang d'exécution, cycle, tour et distance (`toMatchObject`).
    expect(capturedValues(plan, occurrences, new Map([["p1", 18]]), leafOf)).toMatchObject([
      {
        exerciseId: "squat",
        name: "Squats assistés",
        cells: [
          { seriesKey: "o1#1", mode: "REPETITIONS", value: 12, stepKey: "s1", partialKey: null },
          { seriesKey: "o1#2", mode: "REPETITIONS", value: 12, stepKey: "s2", partialKey: null },
        ],
      },
      { exerciseId: "gainage", name: "Gainage", cells: [{ seriesKey: "o2#1", mode: "DURATION", value: 45_000, stepKey: "g1", partialKey: null }] },
      { exerciseId: "pont", name: "Pont fessier", cells: [{ seriesKey: "o3#1", mode: "REPETITIONS", value: 18, stepKey: "p1", partialKey: "p1" }] },
    ]);
    // Arbitrage de Hermann du 28/11/2026 : les répétitions faites enregistrées dans le résultat de la série priment.
    const saved = occurrences.map((occurrence, index) => (index === 0 ? { ...occurrence, series: [{ ...occurrence.series[0]!, repetitionsDone: 10 }, occurrence.series[1]!] } : occurrence));
    expect(capturedValues(plan, saved, new Map([["p1", 18]]), leafOf)[0]!.cells.map((cell) => cell.value)).toEqual([10, 12]);
    // Série interrompue sans saisie : case vide (valeur nulle), non modifiable.
    expect(capturedValues(plan, occurrences, new Map(), leafOf)[2]!.cells).toMatchObject([{ seriesKey: "o3#1", mode: "REPETITIONS", value: null, stepKey: "p1", partialKey: null }]);
    // Écritures à Enregistrer : toutes les séries de répétitions affichées (cible par défaut, valeur corrigée) ; ni durée ni case vide.
    const values = capturedValues(plan, occurrences, new Map([["p1", 18]]), leafOf);
    // Recette du 01/12/2026 (constat h) : seule la série saisie à la main (p1) prend la valeur corrigée ; une série validée (s2) garde
    // sa valeur affichée. [01/12/2026 — ancienne attente : { "o1#2": 10 } → s2 écrit à 10.]
    expect(seriesRepetitionWrites(values, { "o1#2": 10, "o3#1": 15 })).toEqual([
      { stepKey: "s1", partialKey: null, repetitions: 12 },
      { stepKey: "s2", partialKey: null, repetitions: 12 },
      { stepKey: "p1", partialKey: "p1", repetitions: 15 },
    ]);
    expect(values.flatMap((value) => value.cells.map(isEditableCell))).toEqual([false, false, false, true]);
    expect(seriesRepetitionWrites(capturedValues(plan, occurrences, new Map(), leafOf), {})).toEqual([
      { stepKey: "s1", partialKey: null, repetitions: 12 },
      { stepKey: "s2", partialKey: null, repetitions: 12 },
    ]);
  });
});

const VALUES = [
  {
    exerciseId: "squat",
    name: "Squats assistés",
    cells: [
      { seriesKey: "o1#1", mode: "REPETITIONS" as const, value: 10, stepKey: "o1/s1", partialKey: null },
      { seriesKey: "o1#2", mode: "REPETITIONS" as const, value: 8, stepKey: "o1/s2", partialKey: null },
      { seriesKey: "o1#3", mode: "REPETITIONS" as const, value: 8, stepKey: "o1/s3", partialKey: null },
      // Recette du 01/12/2026 (constat h) : S4 saisie à la main (modale d'arrêt), seule modifiable. [01/12/2026 — avant : partialKey: null.]
      { seriesKey: "o1#4", mode: "REPETITIONS" as const, value: 8, stepKey: "o1/s4", partialKey: "o1/s4" },
    ],
  },
  { exerciseId: "gainage", name: "Gainage", cells: [{ seriesKey: "o2#1", mode: "DURATION" as const, value: 45_000, stepKey: "o2/s1", partialKey: null }] },
  { exerciseId: "pont", name: "Pont fessier unijambiste", cells: [{ seriesKey: "o3#1", mode: "REPETITIONS" as const, value: null, stepKey: "o3/s1", partialKey: null }] },
];

/** Saisie dans un champ clavier partagé (`KeyboardField`) : focus puis frappe sur son entrée native. */
function typeIn(testID: string, text: string) {
  const input = screen.getByTestId(`${testID}-input`);
  fireEvent(input, "focus");
  fireEvent.changeText(input, text);
}

function renderEnd(props: Partial<Parameters<typeof EndSessionScreen>[0]> = {}) {
  const onSave = jest.fn(async (_input: unknown) => undefined);
  const onTakePhoto = jest.fn(async () => "file:///photo.jpg");
  render(
    <TestSafeAreaProvider>
      <EndSessionScreen
        state="COMPLETED"
        startedAt={new Date(2026, 10, 27, 18, 42)}
        now={new Date(2026, 10, 27, 19, 10)}
        durationMs={990_000}
        done={12}
        total={12}
        values={VALUES}
        painOption={false}
        cameraAvailable={false}
        onTakePhoto={onTakePhoto}
        onSave={onSave}
        {...props}
      />
    </TestSafeAreaProvider>,
  );
  return { onSave, onTakePhoto };
}

describe("EndSessionScreen (D-578 à D-581)", () => {
  const STATES: readonly (readonly [EndState, string, string, string, string])[] = [
    ["COMPLETED", "Séance terminée", "#148061", "rgba(31, 158, 122, 0.35)", "12 / 12"],
    // [« Séance partielle » — remplacé le 01/12/2026 (Hermann).]
    ["PARTIAL", "Séance partiellement\u00a0terminée", "#BD620B", "rgba(245, 140, 26, 0.35)", "9 / 12"],
    ["STOPPED", "Séance arrêtée", "#8E1F1F", "rgba(204, 56, 56, 0.35)", "5 / 12"],
  ];
  for (const [state, title, card, veil, tally] of STATES)
  it(`état ${state} : symbole, titre, chiffres, couleurs`, () => {
    const [done] = tally.split(" / ").map(Number) as [number];
    renderEnd({ state, done });
    expect(screen.getByTestId(`end-session-${state}`)).toBeTruthy();
    expect(screen.getByTestId(`end-session-icon-${END_STATE_STYLE[state].icon}`)).toBeTruthy();
    expect(screen.getByTestId("end-session-title").props.children).toBe(title);
    expect(screen.getByTestId("end-session-exercises").props.children).toBe(tally);
    expect(screen.getByTestId("end-session-duration").props.children).toBe("16’30’’");
    expect(screen.getByTestId("end-session-when").props.children).toBe("Aujourd’hui · 18 h 42");
    expect(StyleSheet.flatten(screen.getByTestId("end-session-card").props.style).backgroundColor).toBe(card);
    expect(StyleSheet.flatten(screen.getByTestId("end-session-veil").props.style).backgroundColor).toBe(veil);
    expect(StyleSheet.flatten(screen.getByTestId("end-session-white-veil").props.style).backgroundColor).toBe("rgba(255, 255, 255, 0.5)");
    // Recette iPhone du 01/12/2026 (constat c) : fond blanc opaque sous les voiles, aucun écran visible derrière.
    expect(StyleSheet.flatten(screen.getByTestId("end-session-opaque-base").props.style).backgroundColor).toBe("#FFFFFF");
    // Ni bouton Retour, ni nom de séance, ni effort perçu 1–10, ni localisation de la douleur (D-578, D-581).
    expect(screen.queryByTestId("execution-back")).toBeNull();
    expect(screen.queryByText(/effort/i)).toBeNull();
    expect(screen.queryByText(/genou/i)).toBeNull();
  });

  // D-665 (Hermann, 07/12/2026) : durées capturées non affichées, exercice sans valeur saisie sans ligne. [Titre « … répétitions validées
  // et durées non modifiables (pointillés) … » — remplacé le 07/12/2026.]
  // Demande de Hermann du 08/12/2026 (D-665, CE-UI-08) : une ligne par valeur saisie. [« une colonne par série : … champ natif 68 × 34 …
  // série sans valeur vide » — remplacé le 08/12/2026.]
  it("une ligne par valeur saisie : séries validées absentes, case « 8 rép. » modifiable (68 × 24, texte 14) ; durées non affichées (D-665)", () => {
    renderEnd();
    // D-650 / remarque h de Hermann (08/12/2026 : « n'afficher que celles qui ont été renseignées manuellement ») : S1 à S3 validées — aucune ligne.
    expect(screen.queryByTestId("end-session-row-o1#1")).toBeNull();
    expect(screen.queryByTestId("end-session-reps-o1#1")).toBeNull();
    // S4 saisie à la main : champ clavier partagé, valeur avec son unité.
    const reps = screen.getByTestId("end-session-reps-o1#4");
    expect(screen.getByTestId("end-session-reps-o1#4-value").props.children).toBe("8 rép.");
    expect(screen.getByTestId("end-session-reps-o1#4-input").props.keyboardType).toBe("number-pad");
    expect(StyleSheet.flatten(reps.props.style)).toEqual(expect.objectContaining({ width: 68, height: 24 }));
    expect(StyleSheet.flatten(screen.getByTestId("end-session-reps-o1#4-value").props.style)).toEqual(expect.objectContaining({ fontSize: 14 }));
    expect(reps.props.accessibilityLabel).toBe("Répétitions de Squats assistés, S4");
    expect(screen.getByTestId("end-session-name-o1#4").props.children).toBe("Squats assistés");
    expect(screen.getByTestId("end-session-cycle-o1#4").props.children).toBe("—");
    expect(screen.getByTestId("end-session-step-o1#4").props.children).toBe("S4");
    typeIn("end-session-reps-o1#4", "9");
    fireEvent(screen.getByTestId("end-session-reps-o1#4-input"), "blur");
    expect(screen.getByTestId("end-session-reps-o1#4-value").props.children).toBe("9 rép.");
    // D-650 (réponse de Hermann du 07/12/2026 : « les retirer de la zone. ») : exercice sans valeur saisie (série sans valeur) — pas de ligne.
    expect(screen.queryByTestId("end-session-row-o3#1")).toBeNull();
    expect(screen.queryByText("Pont fessier unijambiste")).toBeNull();
    expect(screen.queryByTestId("end-session-reps-o3#1")).toBeNull();
    // D-665 (Hermann, 07/12/2026 : « Ne sont plus affichées : les durées capturées par le chronomètre (cases en pointillés, ex. « Gainage
    // 00’45’’ ») ») : ni case ni ligne pour Gainage. [Avant : `end-session-duration-o2#1` en pointillés, texte « 00’45’’ » — remplacé le
    // 07/12/2026.]
    expect(screen.queryByTestId("end-session-duration-o2#1")).toBeNull();
    expect(screen.queryByText("00’45’’")).toBeNull();
    expect(screen.queryByText("Gainage")).toBeNull();
    expect(screen.queryByTestId("end-session-reps-o2#1")).toBeNull();
  });

  // Demande de Hermann du 08/12/2026 : « Plus de titre « Valeurs saisies » et plus de colonnes S1 / S2 / S3. » [« au-delà de trois
  // séries : colonnes S1, S2… dans un seul défilement horizontal natif » — remplacé le 08/12/2026.]
  it("titres de colonnes : Exercice sans titre, « Cycle », « Série / Tour », « Valeur saisie » centrés ; ni titre de zone, ni défilement horizontal", () => {
    renderEnd();
    expect(screen.queryByText("Valeurs saisies")).toBeNull();
    expect(screen.queryByTestId("end-session-values-scroll")).toBeNull();
    const titles = ["end-session-column-cycle", "end-session-column-step", "end-session-column-value"].map((id) => screen.getByTestId(id));
    expect(titles.map((node) => node.props.children)).toEqual(["Cycle", "Série / Tour", "Valeur saisie"]);
    for (const node of titles) expect(StyleSheet.flatten(node.props.style).textAlign).toBe("center");
    // Colonnes alignées entre titres et lignes (mêmes largeurs).
    expect(StyleSheet.flatten(titles[0]!.props.style).width).toBe(StyleSheet.flatten(screen.getByTestId("end-session-cycle-o1#4").props.style).width);
    expect(StyleSheet.flatten(titles[1]!.props.style).width).toBe(StyleSheet.flatten(screen.getByTestId("end-session-step-o1#4").props.style).width);
  });

  it("ressenti : cinq visages dans l'ordre, un seul sélectionné ; Enregistrer désactivé sans ressenti, actif après", async () => {
    const { onSave } = renderEnd();
    const group = screen.getByTestId("end-session-feelings");
    expect(group.props.accessibilityRole).toBe("radiogroup");
    const ids = ["VERY_BAD", "BAD", "NEUTRAL", "GOOD", "VERY_GOOD"];
    expect(ids.map((id) => screen.getByTestId(`end-session-feeling-${id}`).props.accessibilityLabel)).toEqual(["Très mal", "Mal", "Neutre", "Bien", "Très bien"]);
    const save = screen.getByTestId("end-session-save");
    expect(save.props.accessibilityState).toEqual({ disabled: true });
    expect(save.props.accessibilityLabel).toBe("Enregistrer. Choisissez d’abord comment s’est passée la séance");
    expect(StyleSheet.flatten(save.props.style).backgroundColor).toBe(colors.disabled);
    fireEvent.press(screen.getByTestId("end-session-feeling-BAD"));
    fireEvent.press(screen.getByTestId("end-session-feeling-VERY_GOOD"));
    expect(ids.filter((id) => screen.getByTestId(`end-session-feeling-${id}`).props.accessibilityState.selected)).toEqual(["VERY_GOOD"]);
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toEqual({ disabled: false });
    fireEvent.changeText(screen.getByTestId("end-session-comment"), "Genou un peu raide");
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith({ feeling: "VERY_GOOD", comment: "Genou un peu raide", painAfter: null, photoUri: null, repetitions: {}, distances: {} });
  });

  it("douleur : absente sans l'option ; avec l'option, obligatoire et sans valeur par défaut ; contour blanc sur l'écran arrêté", async () => {
    renderEnd();
    expect(screen.queryByTestId("end-session-pain-scale")).toBeNull();
    screen.unmount();
    const { onSave } = renderEnd({ painOption: true, state: "STOPPED" });
    for (let value = 0; value <= 10; value += 1) expect(screen.getByTestId(`end-session-pain-${value}`).props.accessibilityState).toEqual(expect.objectContaining({ selected: false }));
    expect(StyleSheet.flatten(screen.getByTestId("end-session-pain-4").props.style)).toEqual(expect.objectContaining({ borderWidth: 0.75, borderColor: "#FFFFFF" }));
    fireEvent.press(screen.getByTestId("end-session-feeling-NEUTRAL"));
    expect(screen.getByTestId("end-session-save").props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(screen.getByTestId("end-session-pain-0"));
    // Cause obligatoire sur la synthèse d'abandon (Hermann, 01/01/2027 : « La cause est obligatoire. »).
    fireEvent.press(screen.getByTestId("end-session-stop-reason-tiles-PAIN"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith({ feeling: "NEUTRAL", comment: null, painAfter: 0, photoUri: null, repetitions: {}, distances: {}, stopReason: "PAIN" });
  });

  // Recette iPhone du 09/12/2026 (cahier, d578-commentaire, Hermann : « Au delà de 200 caratères il faut bloquer la saisie. ») : la saisie s'arrête à 200 caractères
  // (limite native du champ). [Saisie de 201 caractères signalée, Enregistrer désactivé — remplacé.]
  it("commentaire : saisie bloquée à 200 caractères", () => {
    renderEnd();
    expect(screen.getByTestId("end-session-comment").props.maxLength).toBe(200);
  });

  it("correction par série : seule la série modifiée est transmise à Enregistrer", async () => {
    const { onSave } = renderEnd();
    // Recette du 01/12/2026 (constat h) : seule une série saisie à la main se corrige (S4). [01/12/2026 — ancienne attente : S2
    // (validée) corrigée à 6, `repetitions: { "o1#2": 6 }`.]
    typeIn("end-session-reps-o1#4", "6");
    // Le nombre d’exercices terminés ne change pas (décision de Hermann du 27/11/2026).
    expect(screen.getByTestId("end-session-exercises").props.children).toBe("12 / 12");
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ repetitions: { "o1#4": 6 } }));
  });

  it("photo : une seule, aperçu, « Reprendre » remplace (ancien fichier effacé), « Supprimer » retire ; ligne de partage seulement avec des destinataires", async () => {
    const onDiscardPhoto = jest.fn();
    let shot = 0;
    const onTakePhoto = jest.fn(async () => `file:///photo-${++shot}.jpg`);
    const { onSave } = renderEnd({ cameraAvailable: true, onTakePhoto, onDiscardPhoto });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-camera"));
    });
    expect(screen.getByTestId("end-session-photo-preview").props.source).toEqual([expect.objectContaining({ uri: "file:///photo-1.jpg" })]);
    expect(screen.queryByTestId("end-session-photo-recipients")).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-photo-retake"));
    });
    expect(onDiscardPhoto).toHaveBeenCalledWith("file:///photo-1.jpg");
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ photoUri: "file:///photo-2.jpg" }));
    screen.unmount();
    const second = renderEnd({ cameraAvailable: true, onTakePhoto, onDiscardPhoto, recipients: ["Coach Lina"] });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-camera"));
    });
    expect(screen.getByTestId("end-session-photo-recipients").props.children).toBe("Sera partagée avec Coach Lina");
    fireEvent.press(screen.getByTestId("end-session-photo-delete"));
    expect(screen.queryByTestId("end-session-photo")).toBeNull();
    fireEvent.press(screen.getByTestId("end-session-feeling-BAD"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(second.onSave).toHaveBeenCalledWith(expect.objectContaining({ photoUri: null }));
    screen.unmount();
  });

  it("appareil photo natif appelé depuis le champ quand le build le permet ; sinon bouton indisponible et annoncé", async () => {
    const first = renderEnd({ cameraAvailable: true });
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-camera"));
    });
    expect(first.onTakePhoto).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("end-session-photo-preview")).toBeTruthy();
    screen.unmount();
    const second = renderEnd({ cameraAvailable: false });
    const camera = screen.getByTestId("end-session-camera");
    expect(camera.props.accessibilityState).toEqual({ disabled: true });
    expect(camera.props.accessibilityHint).toBe("Appareil photo indisponible dans cette version");
    fireEvent.press(camera);
    expect(second.onTakePhoto).not.toHaveBeenCalled();
  });

  it("échec de l'enregistrement : l'écran, le choix et le commentaire restent", async () => {
    const onSave = jest.fn(async () => {
      throw new Error("disque plein");
    });
    renderEnd({ onSave });
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    fireEvent.changeText(screen.getByTestId("end-session-comment"), "ok");
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(screen.getByTestId("end-session-save-error")).toBeTruthy();
    expect(screen.getByTestId("end-session-feeling-GOOD").props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId("end-session-comment").props.value).toBe("ok");
  });
});

describe("D-710 (18/12/2026) — « Passer au palier N » dans la synthèse", () => {
  it("sans offre : aucune ligne ; avec offre : dernière ligne, interrupteur éteint par défaut, ce qui change dessous, choix transmis à l'enregistrement", async () => {
    renderEnd();
    expect(screen.queryByTestId("end-session-level-pass")).toBeNull();
    screen.unmount();
    const { onSave } = renderEnd({ levelPass: { rank: 3, detail: "Pont fessier : 18 → 20 rép." } });
    expect(screen.getByText("Passer au palier 3")).toBeTruthy();
    expect(screen.getByText("Pont fessier : 18 → 20 rép.")).toBeTruthy();
    expect(screen.getByTestId("end-session-level-pass-switch").props.value).toBe(false);
    fireEvent(screen.getByTestId("end-session-level-pass-switch"), "valueChange", true);
    fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("end-session-save"));
    });
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ passLevel: true }));
  });
});
