import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, modelDuration, type FormatModelKey, type ModelAnswers } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits, type StructureCircuit } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Décision de Hermann du 07/12/2026 (« À la fin d'un bloc de format, ou d'un exercice libre, il y a une ligne de récupération » ;
 * « C'est une récupération entre les blocs » ; pour tous les formats, « charge à l'utilisateur de l'utiliser ou pas ») : ligne
 * « Récupération » en dernière ligne du cadre des paramètres de la page du format (récapitulatif) et du format déplié en place dans la
 * Composition ; absente : « — » ; valeur portée par le circuit construit (`blockRecoverySeconds`), comptée dans la Durée totale, relue à
 * la réédition, écrite par la modification en place.
 */
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `generated-${++counter}`) };
});
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({
      getState: () => ({
        index: 2,
        routes: [{ name: "(tabs)" }, { name: "(creation)", params: { screen: "composition", params: { sessionId: "ses-1" } } }, { name: "format-summary", params: mockParams }],
      }),
      dispatch: jest.fn(),
    }),
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const MODELS: readonly FormatModelKey[] = ["TABATA", "INTERVALS_30_30", "HIIT", "STRENGTH", "PROGRESSION", "UNTIL_FAILURE", "SUPERSET", "EMOM", "DEATH_BY", "AMRAP", "FOR_TIME"];
const t = strings.screens.formatModel;
const hidden = { includeHiddenElements: true };

const activityDefinitionService = {
  supportsMovementSearch: true,
  listMovementChoices: jest.fn(async () => []),
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
} as unknown as ActivityDefinitionService;
const referentialService = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;
const probe: { draft: SessionDraft | null } = { draft: null };

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => {
    probe.draft = draft;
  });
  const value = useMemo<SessionDraftContextValue>(
    () =>
      ({
        draft,
        updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
        suggestDraftName: jest.fn(),
        resetDraft: jest.fn(),
        hydrateFromSession: jest.fn(),
      }) as unknown as SessionDraftContextValue,
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: `Mvt ${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
}

/** Mouvements renseignés du modèle (deux par défaut). */
function movementsOf(key: FormatModelKey, answers: ModelAnswers, count = 2) {
  return Array.from({ length: count }, (_, index) => {
    const base = exercise(`m${index + 1}`);
    const cells = Array.from({ length: 6 }, () => ({ repetitions: 8, loadKg: null }));
    return {
      exercise: base,
      values: {
        ...initialMovementValues(key, answers, base),
        repetitions: 10,
        increment: 1,
        start: 3,
        startIncrement: 1,
        ...(key === "EMOM" || key === "SUPERSET" || key === "PROGRESSION" ? { cells } : {}),
        ...(key === "FOR_TIME" ? { volumes: [21, 15, 9], loads: [null, null, null] } : {}),
      },
    };
  });
}

function builtCircuit(key: FormatModelKey, answers: ModelAnswers): StructureCircuit<SessionDraftExercise> {
  let n = 0;
  const element = buildModelElements(key, answers, movementsOf(key, answers), () => `c${++n}`)[0]!;
  if (element.kind !== "CIRCUIT") throw new Error("circuit attendu");
  return element.circuit;
}

/** Carte de format posée dans la Composition (D-645), deux mouvements. */
function draftWithCard(key: FormatModelKey, extra: ModelAnswers = {}): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = { ...initialAnswers(key), ...extra };
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, buildModelElements(key, answers, movementsOf(key, answers), newId), newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

/** Identifiants des lignes du cadre des paramètres, dans l'ordre affiché. */
function parameterRowIds(): string[] {
  return within(screen.getByTestId("format-parameters", hidden))
    .queryAllByTestId(/^format-row-/u, hidden)
    .map((node) => node.props.testID as string);
}

function typeValue(id: string, digits: string) {
  fireEvent(screen.getByTestId(`format-${id}`, hidden), "focus");
  fireEvent.changeText(screen.getByTestId(`format-${id}`, hidden), digits);
  fireEvent(screen.getByTestId(`format-${id}`, hidden), "blur");
}

async function openInComposition(draft: SessionDraft, cardId: string) {
  mockParams = {};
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
  // Spec D-720 §2 du 22/12/2026 (gestes indépendants) : l'appui sur la carte affiche les mouvements, la surface Réglages ouvre le tiroir
  // global. [« la surface Réglages déplie la carte et ouvre ses paramètres globaux » (20/12/2026) — remplacé.]
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden));
  await act(async () => undefined);
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-settings`, hidden));
  await act(async () => undefined);
}

describe("Récupération entre les blocs (07/12/2026) — données du format", () => {
  it.each(MODELS)("%s : réponse posée sur le circuit construit ; Durée totale + N ; relue à la réédition ; absente : rien", (key) => {
    const answers = initialAnswers(key);
    const without = builtCircuit(key, answers);
    expect(without).not.toHaveProperty("blockRecoverySeconds");
    expect(modelStateOfCircuit(key, without).answers.blockRecoverySeconds).toBeUndefined();
    const withValue = builtCircuit(key, { ...answers, blockRecoverySeconds: 90 });
    expect(withValue.blockRecoverySeconds).toBe(90);
    expect(modelDuration([{ kind: "CIRCUIT", circuit: withValue }])!.seconds).toBe(modelDuration([{ kind: "CIRCUIT", circuit: without }])!.seconds + 90);
    expect(modelStateOfCircuit(key, withValue).answers.blockRecoverySeconds).toBe(90);
  });

  it("format construit en Exercice seul (AMRAP d'un mouvement) : la ligne règle la Récupération de l'exercice", () => {
    const answers = { ...initialAnswers("AMRAP"), blockRecoverySeconds: 75 };
    const [element] = buildModelElements("AMRAP", answers, movementsOf("AMRAP", answers, 1), () => "x");
    expect(element?.kind).toBe("EXERCISE");
    expect(element?.kind === "EXERCISE" ? element.exercise.postActivityRecoverySeconds : null).toBe(75);
  });
});

describe("Récupération entre les blocs (07/12/2026) — format déplié en place dans la Composition", () => {
  // [For time — remplacé le 23/12/2026, Hermann : « Reprends Figma pour les paramètres globaux et des mouvements du For Time » : tiroir global
  // de Figma `15316:28139` (Nombre de tours, Temps limite, Mouvements exécutés), sans ligne « Récupération ».]
  it.each(MODELS.filter((key) => key !== "FOR_TIME"))("%s : « Récupération » en dernière ligne du cadre des paramètres, « — » sans valeur", async (key) => {
    const { draft, cardId } = draftWithCard(key);
    await openInComposition(draft, cardId);
    const rows = parameterRowIds();
    expect(rows.at(-1)).toBe("format-row-blockRecoverySeconds");
    // [« Récupération » pour tous — remplacé le 10/12/2026 (D-674, Hermann : Figma) : Tabata, 30/30, HIIT dépliés, « Récupération après l’exercice ».]
    const label = key === "TABATA" || key === "INTERVALS_30_30" || key === "HIIT" ? t.rows.recoveryAfterExercise : t.rows.blockRecovery;
    expect(within(screen.getByTestId("format-row-blockRecoverySeconds", hidden)).getByText(label, hidden)).toBeTruthy();
    const cell = screen.getByTestId("format-blockRecoverySeconds", hidden);
    // Pastille sans valeur : « — » affiché comme une valeur (comme « Sans limite »), sans réglage enregistré.
    expect(cell.props.value).toBe(t.dash);
    expect(structureCircuits(probe.draft!.structure!)[0]).not.toHaveProperty("blockRecoverySeconds");
  });

  it("Progression : la saisie est écrite dans le brouillon (circuit), puis retirée en vidant la case", async () => {
    const { draft, cardId } = draftWithCard("PROGRESSION");
    await openInComposition(draft, cardId);
    await act(async () => {
      typeValue("blockRecoverySeconds", "130");
    });
    expect(structureCircuits(probe.draft!.structure!).find((circuit) => circuit.id === cardId)?.blockRecoverySeconds).toBe(90);
    expect(screen.getByTestId("format-blockRecoverySeconds", hidden).props.value).toBe("1′30″");
    await act(async () => {
      typeValue("blockRecoverySeconds", "");
    });
    expect(structureCircuits(probe.draft!.structure!).find((circuit) => circuit.id === cardId)).not.toHaveProperty("blockRecoverySeconds");
  });
});

describe("Récupération entre les blocs (07/12/2026) — page du format (récapitulatif, réédition)", () => {
  it("Tabata rouvert : valeur relue en dernière ligne (après la Durée totale), comptée dans la Durée totale ; modifiée puis enregistrée", async () => {
    const { draft, cardId } = draftWithCard("TABATA", { blockRecoverySeconds: 90 });
    mockParams = { model: "TABATA", circuitId: cardId };
    render(
      <TestSafeAreaProvider>
        <ActivityDefinitionServiceContext.Provider value={activityDefinitionService}>
          <DraftHost initial={draft}>
            <FormatModelDraftProvider>
              <FormatModelScreen stage="summary" />
            </FormatModelDraftProvider>
          </DraftHost>
        </ActivityDefinitionServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    expect(await screen.findByTestId("format-summary", hidden)).toBeTruthy();
    const rows = parameterRowIds();
    expect(rows.slice(-2)).toEqual(["format-row-total", "format-row-blockRecoverySeconds"]);
    expect(screen.getByTestId("format-blockRecoverySeconds", hidden).props.value).toBe("1′30″");
    const circuit = structureCircuits(draft.structure!)[0]!;
    const exercises = circuit.exercises.map((id) => draft.exercises.find((item) => item.id === id)!);
    const expected = modelDuration([{ kind: "CIRCUIT", circuit: { ...circuit, exercises } }])!.seconds;
    const withoutValue = modelDuration([{ kind: "CIRCUIT", circuit: { ...circuit, blockRecoverySeconds: null, exercises } }])!.seconds;
    expect(expected).toBe(withoutValue + 90);
    const minutes = Math.floor(expected / 60);
    const seconds = expected % 60;
    expect(screen.getByTestId("format-total", hidden)).toHaveTextContent(new RegExp(`${minutes}′${String(seconds).padStart(2, "0")}″`, "u"));
    await act(async () => {
      typeValue("blockRecoverySeconds", "200");
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save", hidden));
    });
    expect(structureCircuits(probe.draft!.structure!)[0]!.blockRecoverySeconds).toBe(120);
  });
});
