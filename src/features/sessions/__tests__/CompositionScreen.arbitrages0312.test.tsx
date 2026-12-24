import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { seriesRowsOf } from "@/domain/activities/ExecutionParameters";
import { enterExecutionSheetValue } from "@/features/activities/testing/executionSheetActions";
import { handFormatToComposition } from "@/features/sessions/movementExercises";
import { createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { OCCURRENCE_CARD_TEXT_LEFT } from "@/features/sessions/OccurrenceCard";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors, dimensions } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

/**
 * Arbitrages de Hermann du 03/12/2026 (mission COMPOSITION-ARBITRAGES-0312) sur les écrans de Composition (DSF Circuit / Cycle / Liste /
 * Déroulé, D-638, D-641, D-642). Jest ne prouve que l'arbre JS : rendu, gestes et clavier sont vérifiés par Hermann sur iPhone.
 */

let mockUuid = 0;
const mockPush = jest.fn();
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: jest.fn(), dismissTo: jest.fn() }),
    // Format déplié en place (D-642) : l'écran du format lit la navigation et les paramètres de route.
    useNavigation: () => ({ getState: () => ({ routes: [] }), dispatch: jest.fn() }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const activityDefinitionService = {
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
} as unknown as ActivityDefinitionService;
const referentialService = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;

let latestDraft: SessionDraft | null = null;
function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  latestDraft = draft;
  const value = useMemo<SessionDraftContextValue>(
    () => ({
      draft,
      updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
      resetDraft: jest.fn(),
    }),
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

const exercise = (id: string, recovery: number | null = null): SessionDraftExercise => ({
  ...createExerciseDraft(id, 0),
  name: `Exercice ${id}`,
  structuralPosition: "BEFORE_TOUR",
  executionParameters: durationParameters(20, 3),
  postActivityRecoverySeconds: recovery,
});

function draftOf(circuits: readonly StructureCircuit<string>[], exercises: readonly SessionDraftExercise[]): SessionDraft {
  const structure: SessionStructure<string, StructureStopPointLocation> = {
    elements: circuits.map((circuit) => ({ kind: "CIRCUIT" as const, circuit })),
    stopPoints: [],
  };
  return withLocalMovements({ name: "Séance", labelId: null, initialCountdownSeconds: 10, finalPhaseSeconds: 5, exercises: [...exercises], structure });
}

async function renderComposition(draft: SessionDraft) {
  render(
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={activityDefinitionService}>
        <ReferentialServiceContext.Provider value={referentialService}>
          <DraftHost initial={draft}>
            <CompositionScreen />
          </DraftHost>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => undefined);
}

const hidden = { includeHiddenElements: true } as const;

let originalPlatformOS: typeof Platform.OS;
beforeAll(() => {
  originalPlatformOS = Platform.OS;
  Platform.OS = "ios";
});
afterAll(() => {
  Platform.OS = originalPlatformOS;
});
beforeEach(() => {
  mockPush.mockReset();
  latestDraft = null;
});

describe("D-638 — ligne « Repos entre les tours » (Hermann, 03/12/2026 : « Valeur propre au Circuit »)", () => {
  it("dernière ligne d'un Circuit de plusieurs tours : sablier encerclé, libellé, trait, durée modifiable ; absente d'un Circuit d'un tour", async () => {
    await renderComposition(
      draftOf(
        [
          { id: "ca", repeatCount: 3, nature: "TOURS", exercises: ["a1", "a2"], recoverySeconds: 45 },
          { id: "cb", repeatCount: 1, nature: "TOURS", exercises: ["b1"] },
        ],
        [exercise("a1"), exercise("a2", 20), exercise("b1", 30)],
      ),
    );
    const line = screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden);
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-label", hidden).props.children).toBe("Repos entre les tours");
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-icon", hidden)).toBeTruthy();
    expect(within(line).getByTestId("composition-layout-circuit-ca-rest-between-rounds-trait", hidden)).toBeTruthy();
    // Valeur propre du Circuit (45 s), et non la Récupération du dernier exercice (20 s).
    expect(line.props.accessibilityValue.text).toMatch(/45/);
    expect(screen.queryByTestId("composition-layout-circuit-cb-rest-between-rounds", hidden)).toBeNull();
  });

  it("recette du 10/12/2026 : libellé à l'abscisse du texte des cartes ; ligne portée par la translation du bas du Circuit", async () => {
    await renderComposition(
      draftOf([{ id: "ca", repeatCount: 3, nature: "TOURS", exercises: ["a1", "a2"], recoverySeconds: 45 }], [exercise("a1"), exercise("a2", 20)]),
    );
    const line = screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden);
    // Espace avant le libellé : bord des cartes → texte des cartes (photo 4 + 48, puis 8).
    const spacer = line.findAll((node) => typeof node.type === "string" && StyleSheet.flatten(node.props.style)?.width === OCCURRENCE_CARD_TEXT_LEFT);
    expect(spacer.length).toBeGreaterThan(0);
    expect(OCCURRENCE_CARD_TEXT_LEFT).toBe(60);
    // [Translation présente au repos — remplacé le 10/12/2026, 13:33 (vidéo de Hermann : la ligne disparaît après un dépôt) : la
    // translation ne porte la ligne que pendant le geste (CompositionScreen.recette2.test.tsx).]
    expect(screen.queryByTestId("composition-layout-circuit-ca-rest-between-rounds-shift", hidden)).toBeNull();
  });

  // [« ligne à 0 » — remplacé le 04/12/2026, remarque l de Hermann : « Repos entre les tours : il faut retirer la valeur par défaut, et
  // mettre un trait sur fond rouge à la place ».]
  it("plusieurs tours sans repos : trait sur fond rouge, sans valeur par défaut, modifiable (remarque l du 04/12/2026)", async () => {
    await renderComposition(draftOf([{ id: "ca", repeatCount: 2, nature: "TOURS", exercises: ["a1"] }], [exercise("a1")]));
    expect(screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden).props.accessibilityValue.text).toBe("—");
    // Recette du 04/12/2026 (Hermann, point 3) : trait sur fond orange. [colors.dangerSurface — remplacé le 04/12/2026.]
    expect(StyleSheet.flatten(screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds-value", hidden).props.style)).toMatchObject({ backgroundColor: valueFieldColors.toVerify });
  });

  it("le toucher ouvre la saisie en place existante (case de durée et clavier) ; la valeur saisie devient celle du Circuit", async () => {
    await renderComposition(
      draftOf([{ id: "ca", repeatCount: 3, nature: "TOURS", exercises: ["a1", "a2"] }], [exercise("a1"), exercise("a2", 20)]),
    );
    fireEvent.press(screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden));
    const line = screen.getByTestId("composition-layout-circuit-ca-rest-between-rounds", hidden);
    const input = within(line).getByTestId("carrier-duration-input", hidden);
    // Saisie « MM:SS » remplie par la droite : 1′30″.
    fireEvent.changeText(input, "130");
    await act(async () => {
      fireEvent(input, "blur");
    });
    const circuit = structureCircuits(latestDraft!.structure!)[0]!;
    expect(circuit.recoverySeconds).toBe(90);
    // La Récupération du dernier exercice n'est pas modifiée.
    expect(latestDraft!.exercises.find((item) => item.id === "a2")!.postActivityRecoverySeconds).toBe(20);
  });
});

describe("D-641 — contrôle Liste | Déroulé à la place de la puce Étiquette (Hermann, 03/12/2026 : « Retire l'accès à l'étiquette pour l'instant »)", () => {
  const tabata = () =>
    draftOf(
      [
        { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
        { id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] },
      ],
      [exercise("t1"), exercise("t2"), exercise("m1")],
    );

  it("plus de puce Étiquette ; contrôle segmenté « Liste » (à gauche, sélectionnée) | « Déroulé »", async () => {
    await renderComposition(tabata());
    expect(screen.queryByTestId("composition-session-color-trigger", hidden)).toBeNull();
    expect(screen.queryByText("Étiquette", hidden)).toBeNull();
    const control = screen.getByTestId("composition-view-control", hidden);
    const labels = within(control).getAllByText(/^(Liste|Déroulé)$/, hidden).map((node) => node.props.children);
    // [Remplacé le 03/12/2026 (Hermann : « aligne le contrôle sur le Figma », 13733:24539) : segmenté standard → contrôle 146 × 30.]
    // [146 × 30, pastille 72 × 24 — remplacés le 03/12/2026 (D-621, précision « taille ») : hauteur des boutons ronds, 160 × 38.]
    expect(StyleSheet.flatten(control.props.style)).toMatchObject({ width: 160, height: dimensions.backAction.visualCircle });
    expect(StyleSheet.flatten(screen.getByTestId("composition-view-control-selected", hidden).props.style)).toMatchObject({ width: 82, height: 32 });
    expect(labels).toEqual(["Liste", "Déroulé"]);
    // [Interrupteur unique (`checked: false`) — remplacé le 03/12/2026 (D-630) : deux options, « Liste » sélectionnée.]
    expect(screen.getByTestId("composition-view-control-list", hidden).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("composition-view-control-chronology", hidden).props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByTestId("composition-view-control-symbol-list", hidden)).toBeTruthy();
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeNull();
  });

  it("« Déroulé » affiche l'illustration du déroulé sur le Circuit issu d'un format, rien sur un Circuit composé à la main ; « Liste » la retire", async () => {
    await renderComposition(tabata());
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    expect(screen.getByTestId("composition-view-control-symbol-timeline", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeTruthy();
    // Audit Figma du 07/12/2026 (13531:24258) : frise sans la rangée de repères « 0 … durée » dans la Composition.
    // [Avant : `expect(screen.getByTestId("composition-layout-circuit-ct-timeline-end", hidden)).toBeTruthy()` — remplacé.]
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline-end", hidden)).toBeNull();
    expect(screen.queryByTestId("composition-layout-circuit-cm-timeline", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    expect(screen.queryByTestId("composition-layout-circuit-ct-timeline", hidden)).toBeNull();
  });
});

describe("D-642 — exercice déplié en place (Hermann, 03/12/2026 : « Oui, dépliage en place » ; Figma 13531:24738)", () => {
  // [Remplacé le 03/12/2026 (recadrage de Hermann : écrans Figma tels que dessinés) — tests de la saisie Séries / Répétitions seule
  // et du lien « Tous les paramètres » : la carte déplie désormais le contenu COMPLET de la feuille.]
  const repetitions = (id: string): SessionDraftExercise => ({ ...exercise(id), executionParameters: repetitionParameters(10, 3) });
  const draft = () => draftOf([{ id: "c", repeatCount: 2, nature: "TOURS", exercises: ["r1", "r2"] }], [repetitions("r1"), repetitions("r2")]);
  const parametersOf = (id: string) => latestDraft!.exercises.find((item) => item.id === id)!.executionParameters;

  it("toucher la carte déplie le contenu complet de la feuille dans la liste (sans Modal, sans ✕ ni ✓) ; second toucher : repli", async () => {
    await renderComposition(draft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r1"));
    });
    const panel = screen.getByTestId("composition-inline-parameters-r1", hidden);
    expect(within(panel).getByTestId("execution-sheet-inline", hidden)).toBeTruthy();
    // [Écart 2 (03/12/2026, Figma 13547:24251) : séries identiques en tableau d'une ligne — remplacé le 23/12/2026 (Figma 15249:27521) :]
    // cadres Séries | Répétitions et Charge | Pause entre les séries (libellé du 23/12/2026). [« Pause » — remplacé.]
    const seriesRow = within(panel).getByTestId("execution-sheet-free-series-row", hidden);
    expect(within(seriesRow).getByTestId("execution-sheet-uniform-count-input", hidden)).toBeTruthy();
    expect(within(seriesRow).getByTestId("execution-sheet-target-input", hidden)).toBeTruthy();
    expect(within(within(panel).getByTestId("execution-sheet-free-load-row", hidden)).getByText("Pause entre les séries", hidden)).toBeTruthy();
    expect(within(panel).queryByTestId("execution-sheet-row-target", hidden)).toBeNull();
    expect(screen.queryByTestId("execution-sheet-modal", hidden)).toBeNull();
    expect(screen.queryByTestId("execution-sheet-validate", hidden)).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r1"));
    });
    expect(screen.queryByTestId("composition-inline-parameters-r1", hidden)).toBeNull();
  });

  it("une valeur saisie au clavier s'applique aussitôt à l'Exercice (règle du ✓ de la feuille) ; l'autre carte n'est pas touchée", async () => {
    await renderComposition(draft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r1"));
    });
    await act(async () => {
      enterExecutionSheetValue("execution-sheet-uniform-count", 5, "integer");
    });
    expect(parametersOf("r1").series).toMatchObject({ count: 5 });
    expect(parametersOf("r2").series).toMatchObject({ count: 3 });
  });

  it("une carte « à compléter » se déplie aussi en place (même contenu que la feuille)", async () => {
    const incomplete: SessionDraftExercise = { ...repetitions("r2"), executionParameters: { ...repetitionParameters(10, 3), mode: null } as never };
    await renderComposition(draftOf([{ id: "c", repeatCount: 2, nature: "TOURS", exercises: ["r1", "r2"] }], [repetitions("r1"), incomplete]));
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r2"));
    });
    expect(screen.getByTestId("composition-inline-parameters-r2", hidden)).toBeTruthy();
    expect(screen.queryByTestId("execution-sheet-modal", hidden)).toBeNull();
  });
});

describe("D-642 — formats dépliés en place (Hermann, 03/12/2026 : « Non fait : le dépliage des formats dans la liste. Fais le ! »)", () => {
  const tabataDraft = () =>
    draftOf(
      [
        { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
        { id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] },
      ],
      [{ ...exercise("t1"), executionParameters: durationParameters(20, 1, 10) }, { ...exercise("t2"), executionParameters: durationParameters(20, 1, 10) }, exercise("m1")],
    );
  const typeCell = async (id: string, steps: readonly string[]) => {
    const cell = screen.getByTestId(`format-${id}`, hidden);
    await act(async () => {
      fireEvent(cell, "focus");
      for (const digits of steps) fireEvent.changeText(cell, digits);
      fireEvent(cell, "blur");
    });
  };

  it("la carte de format (Circuit issu d'un format) se déplie dans la liste (paramètres et tableaux de l'écran du format), sans page ni feuille ; second toucher : repli", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    expect(mockPush).not.toHaveBeenCalled();
    const inline = screen.getByTestId("format-inline", hidden);
    expect(within(inline).getByTestId("format-objective-0", hidden)).toBeTruthy();
    expect(within(inline).getByTestId("format-pause-1", hidden)).toBeTruthy();
    // Ni zone de contexte, ni coche, ni Déroulé de la page du format.
    expect(screen.queryByTestId("format-context-band", hidden)).toBeNull();
    expect(screen.queryByTestId("format-save", hidden)).toBeNull();
    expect(screen.queryByTestId("format-timeline", hidden)).toBeNull();
    // Spec §2 (22/12/2026, transition de pliage) : le repli attend la mesure de la seconde partie compacte (délai de secours sous Jest,
    // sans mesure), puis la zone dépliée est retirée à la fin du mouvement.
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await waitFor(() => expect(screen.queryByTestId("format-inline", hidden)).toBeNull(), { timeout: 10000 });
  });

  it("une valeur saisie dans le tableau est appliquée au Circuit (réédition existante) ; le Circuit composé à la main n'est pas touché", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await typeCell("objective-0", ["3", "30"]);
    const first = latestDraft!.exercises.find((item) => item.id === "t1")!;
    expect(seriesRowsOf(first.executionParameters)[0]!.target).toEqual({ kind: "NUMBER", value: 30 });
    expect(latestDraft!.exercises.find((item) => item.id === "m1")!.executionParameters).toEqual(exercise("m1").executionParameters);
  });

  it("le format est une seule carte (vignette, nom, résumé, durée) : ni ligne de nature, ni cartes de membres ; le Circuit composé à la main garde son en-tête", async () => {
    await renderComposition(tabataDraft());
    const card = screen.getByTestId("composition-layout-circuit-ct-format-card", hidden);
    expect(within(card).getByTestId("composition-layout-circuit-ct-format-card-thumbnail", hidden)).toBeTruthy();
    expect(within(card).getByTestId("composition-layout-circuit-ct-format-card-title", hidden).props.children).toBe("Tabata");
    // D-720 (20/12/2026) : pastilles sous le nom. [Résumé « 8 tours · … · 2 mouvements » — remplacé.]
    expect(within(card).getByTestId("composition-layout-circuit-ct-format-card-chips", hidden)).toBeTruthy();
    expect(screen.queryByTestId("composition-exercise-row-t1", hidden)).toBeNull();
    expect(screen.queryByTestId("composition-layout-circuit-ct-header-counter-nature-line", hidden)).toBeNull();
    expect(screen.getByTestId("composition-layout-circuit-cm-header", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-exercise-row-m1", hidden)).toBeTruthy();
  });

  it("toucher un mouvement du tableau le déploie sous SA ligne, dans la carte (feuille en place, sans voile) ; second toucher : repli", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-line-0-name-open", hidden));
    });
    const block = screen.getByTestId("format-movements", hidden);
    const inline = within(block).getByTestId("execution-sheet-inline", hidden);
    expect(inline).toBeTruthy();
    expect(screen.queryByTestId("execution-sheet-modal", hidden)).toBeNull();
    // Rendu entre la ligne 0 et la ligne 1 : la ligne 1 suit le contenu déployé.
    const ids = block.findAll((node) => typeof node.props.testID === "string").map((node) => node.props.testID as string);
    expect(ids.indexOf("execution-sheet-inline")).toBeGreaterThan(ids.indexOf("format-line-0-name-open"));
    expect(ids.indexOf("format-line-1-name-open")).toBeGreaterThan(ids.indexOf("execution-sheet-inline"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-line-0-name-open", hidden));
    });
    expect(screen.queryByTestId("execution-sheet-inline", hidden)).toBeNull();
  });

  it("« + Modifier » des mouvements du format déplié ouvre la sélection des mouvements", async () => {
    await renderComposition(tabataDraft());
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-movements-link", hidden));
    });
    // D-645 (ex-D-628) : modale de sélection des mouvements existante, finalité Format (aucune page du format).
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/movement-selection", params: { purpose: "format-loop" } });
  });
});

describe("Recette du 10/12/2026 — ouverture et fermeture manuelles des cartes (Hermann : « Lorsqu'on ouvre une carte d'exercice ou de format, si une autre carte était ouverte, elle se ferme. Arrêter ce comportement. »)", () => {
  const repetitions = (id: string): SessionDraftExercise => ({ ...exercise(id), executionParameters: repetitionParameters(10, 3) });
  it("deux cartes d'exercice et une carte de format restent dépliées ensemble ; chacune se replie par son propre toucher", async () => {
    await renderComposition(
      draftOf(
        [
          { id: "ct", repeatCount: 8, nature: "SERIES", exercises: ["t1", "t2"], originModel: "TABATA" },
          { id: "c", repeatCount: 2, nature: "TOURS", exercises: ["r1", "r2"] },
        ],
        [{ ...exercise("t1"), executionParameters: durationParameters(20, 1, 10) }, { ...exercise("t2"), executionParameters: durationParameters(20, 1, 10) }, repetitions("r1"), repetitions("r2")],
      ),
    );
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r1"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r2"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-layout-circuit-ct-format-card-row", hidden));
    });
    expect(screen.getByTestId("composition-inline-parameters-r1", hidden)).toBeTruthy();
    expect(screen.getByTestId("composition-inline-parameters-r2", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-inline", hidden)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-r1"));
    });
    expect(screen.queryByTestId("composition-inline-parameters-r1", hidden)).toBeNull();
    expect(screen.getByTestId("composition-inline-parameters-r2", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-inline", hidden)).toBeTruthy();
  });
});

describe("D-645 (ex-D-628) — poser un format sans quitter la Composition (Hermann, 03/12/2026)", () => {
  it("le format choisi dans la modale de création est posé à la fin de la Composition, en carte dépliée (réglages et tableau, sans page)", async () => {
    handFormatToComposition("EMOM");
    await renderComposition(draftOf([{ id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] }], [exercise("m1")]));
    const circuits = structureCircuits(latestDraft!.structure!);
    const placed = circuits[circuits.length - 1]!;
    expect(placed).toMatchObject({ originModel: "EMOM", exercises: [] });
    const card = screen.getByTestId(`composition-layout-circuit-${placed.id}-format-card`, hidden);
    expect(within(card).getByTestId("format-inline", hidden)).toBeTruthy();
    expect(within(card).getByTestId("format-movements-link", hidden)).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe("D-643 corrigée — contenu de la carte d'exercice (Figma 13531:24258)", () => {
  it("la carte d'exercice porte sa durée estimée à droite du nom", async () => {
    await renderComposition(draftOf([{ id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] }], [exercise("m1")]));
    const row = screen.getByTestId("composition-exercise-row-m1");
    expect(within(row).getByTestId("composition-exercise-duration", hidden).props.children).toMatch(/[≈≥]?\s*\d/);
  });
});

describe("Écart 3 (03/12/2026, Figma 13531:24738) — barre de déroulé d'un exercice seul", () => {
  it("en mode Déroulé, la carte d'exercice montre un bloc par série, tel que prescrit ; rien en mode Liste", async () => {
    const reps: SessionDraftExercise = { ...exercise("m1"), executionParameters: repetitionParameters(10, 3) };
    await renderComposition(draftOf([{ id: "cm", repeatCount: 2, nature: "TOURS", exercises: ["m1"] }], [reps]));
    expect(screen.queryByTestId("composition-exercise-series-strip-m1", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId("composition-view-control-list", hidden));
    const strip = screen.getByTestId("composition-exercise-series-strip-m1", hidden);
    expect(within(strip).getAllByText("10", hidden)).toHaveLength(3);
  });
});

// D-720 (Hermann, 20/12/2026) : la durée s'affiche en noir sur la surface Réglages ; le réglage s'édite en tête du tiroir global.
// [Écart 4 du 03/12/2026 — durée en bleu modifiable sur la carte — remplacé.]
describe("D-720 — durée du format sur la surface Réglages, réglage dans le tiroir global", () => {
  it("AMRAP : la surface déplie la carte et ouvre le tiroir global ; la durée s'y règle par la saisie en place existante", async () => {
    await renderComposition(
      draftOf(
        [{ id: "ca", repeatCount: 1, nature: "TOURS", exercises: ["a1"], originModel: "AMRAP", format: { key: "AMRAP", settings: { blockSeconds: 720 } } }],
        [{ ...exercise("a1"), executionParameters: repetitionParameters(10, 1) }],
      ),
    );
    const surface = screen.getByTestId("composition-layout-circuit-ca-format-card-settings", hidden);
    expect(within(surface).getByTestId("composition-layout-circuit-ca-format-card-duration", hidden).props.children).toMatch(/12/);
    expect(screen.queryByTestId("format-inline", hidden)).toBeNull();
    fireEvent.press(surface);
    await act(async () => undefined);
    expect(screen.getByTestId("format-inline-global", hidden)).toBeTruthy();
    fireEvent.press(screen.getByTestId("composition-format-carrier-setting-ca-value", hidden));
    // Case de saisie en place existante, posée dans la carte à la place de la valeur, sur le réglage « Durée » du porteur (blockSeconds) —
    // même chemin que l'en-tête de Circuit porteur (application couverte par CircuitHeaderCarrier.c4 et CarrierDurationSheet).
    const card = screen.getByTestId("composition-layout-circuit-ca-format-card", hidden);
    const input = within(card).getByTestId("carrier-duration-input", hidden);
    expect(input.props.accessibilityLabel).toBe(strings.screens.composition.carrier.durationLabels.blockSeconds);
  });

  it("For time sans plafond : « sans limite » sur la carte", async () => {
    await renderComposition(
      draftOf(
        [{ id: "cf", repeatCount: 3, nature: "SERIES", exercises: ["f1"], originModel: "FOR_TIME", format: { key: "FOR_TIME", settings: { restBetweenRoundsSeconds: 0 } } }],
        [{ ...exercise("f1"), executionParameters: repetitionParameters(10, 3) }],
      ),
    );
    expect(screen.getByTestId("composition-layout-circuit-cf-format-card-duration", hidden).props.children).toBe("Sans\nlimite"); // [« sans limite » — remplacé le 03/12/2026, Hermann : « écrire "Sans limite" et sur deux lignes ».]
  });
});
