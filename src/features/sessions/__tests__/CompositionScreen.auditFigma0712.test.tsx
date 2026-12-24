import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { durationParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { WorkPhasesTable } from "@/features/activities/WorkPhasesTable";
import { parametersLine } from "@/features/sessions/ForTimeBlocks";
import { TimelineFrame } from "@/features/sessions/FormatTimelineFrame";
import type { Timeline } from "@/domain/sessions/formatTimeline";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { StyleSheet } from "react-native";

/**
 * Audit écran par écran de la Composition contre Figma (prompt du 07/12/2026, rapport `2026-12-07_AUDIT-ECRANS-COMPOSITION.md`) :
 * un bloc par écran corrigé, lignes et libellés attendus de Figma (D-625).
 */
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `generated-${++counter}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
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
const probe: { draft: SessionDraft | null } = { draft: null };

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => {
    probe.draft = draft;
  });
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

function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: `Mvt ${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
}

/** Carte de format posée (D-645) à deux mouvements : le premier avec charge (« Avec », 20 kg), le second sans. */
function draftWithCard(key: FormatModelKey): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = { ...initialAnswers(key), withLoad: true };
  const movements = [0, 1].map((index) => {
    const base = exercise(`m${index + 1}`);
    const charged = index === 0;
    const cells = Array.from({ length: 6 }, () => ({ repetitions: 8, loadKg: charged ? 20 : null }));
    return {
      exercise: base,
      values: {
        ...initialMovementValues(key, answers, base),
        repetitions: 10,
        increment: 1,
        start: 3,
        startIncrement: 1,
        ...(key === "EMOM" || key === "SUPERSET" || key === "PROGRESSION" ? { cells } : {}),
        ...(key === "FOR_TIME" ? { volumes: [21, 15, 9], loads: charged ? [20, 20, 20] : [null, null, null] } : {}),
        ...(charged ? { loadKg: 20, loadOn: true } : { loadKg: null, loadOn: false }),
      },
    };
  });
  const built = buildModelElements(key, answers, movements, newId).map((element) =>
    element.kind === "EXERCISE" ? { kind: "CIRCUIT" as const, circuit: { id: newId(), repeatCount: 1, nature: "TOURS" as const, originModel: key, exercises: [element.exercise] } } : element,
  );
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, built, newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

type Json = { readonly type: string; readonly props: Record<string, unknown>; readonly children: readonly (Json | string)[] | null };
/** Textes affichés, dans l'ordre de l'arbre, chacun avec l'identifiant de test le plus proche. */
function textsOf(node: unknown, out: { id: string; text: string }[] = [], id = ""): { id: string; text: string }[] {
  const json = node as Json;
  const own = typeof json.props.testID === "string" ? (json.props.testID as string) : id;
  for (const child of json.children ?? []) {
    if (typeof child === "string") out.push({ id: own, text: child });
    else textsOf(child, out, own);
  }
  return out;
}

const hidden = { includeHiddenElements: true };

async function openFormat(key: FormatModelKey): Promise<string> {
  const { draft, cardId } = draftWithCard(key);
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
  return cardId;
}


const composition = strings.screens.composition;

describe("Écran 2 — Exercice, format et circuit repliés (13531:24258 / 13635:24341)", () => {
  it("borne de départ « Compte à rebours » ; durée totale de la séance en Inter Bold 18", async () => {
    await openFormat("AMRAP");
    expect(composition.countdown.label).toBe("Compte à rebours");
    expect(screen.getAllByLabelText("Compte à rebours", hidden).length).toBeGreaterThan(0);
    const style = StyleSheet.flatten(screen.getByTestId("composition-session-duration", hidden).props.style) as { fontSize?: number; fontWeight?: string };
    expect(style.fontSize).toBe(18);
    expect(style.fontWeight).toBe("700");
  });

  it("frise d'une carte de format dans la Composition : sans la rangée de repères « 0 … durée » (page du format inchangée)", () => {
    const timeline = { blocks: [{ kind: "WORK", weight: 1, height: 1, label: null, movement: 0 }], end: { kind: "DURATION", seconds: 60 }, legendRecovery: false } as unknown as Timeline;
    const view = render(<TimelineFrame timeline={timeline} endLabel="1′00″" band="#888888" names={["A"]} testID="frise" marks={false} />);
    expect(screen.queryByTestId("frise-end")).toBeNull();
    view.rerender(<TimelineFrame timeline={timeline} endLabel="1′00″" band="#888888" names={["A"]} testID="frise" />);
    expect(screen.getByTestId("frise-end")).toBeTruthy();
  });
});

describe("Tableaux de tous les formats — unité sous le nom du mouvement (AMRAP 13590:24362, EMOM 13531:24564, Tabata 13703:24378…)", () => {
  it("entre parenthèses : « (rép.) », « (durée) », « (rép. · bilatéral) »", () => {
    expect(parametersLine("REPETITIONS", false).text).toBe("(rép.)");
    expect(parametersLine("DURATION", false).text).toBe("(durée)");
    expect(parametersLine("REPETITIONS", true).text).toBe("(rép. · bilatéral)");
  });
});

describe("Écran 14 — Format Superset déplié (13705:25289)", () => {
  it("1re ligne des paramètres : « Nombre de tours », valeur « 3 » (plus « Circuit », « 3 tours »)", async () => {
    await openFormat("SUPERSET");
    const texts = textsOf(screen.getByTestId("format-inline", hidden)).map((item) => item.text);
    expect(texts).toContain("Nombre de tours");
    expect(texts).not.toContain("Circuit");
    expect(texts).not.toContain("3 tours");
    expect(texts[texts.indexOf("Nombre de tours") + 1]).toBe("3");
  });
});

describe("Écran 15 — Format Progression déplié, séries variables / identiques (13844:24930 / 13844:25132)", () => {
  it("carte : « 3 séries · 2 mouvements » ; tableau Variables : « Série » | Répétitions | Charge | Pause, lignes « Série n » sans poignée", async () => {
    const cardId = await openFormat("PROGRESSION");
    // D-720 (20/12/2026) : pastilles sous le nom. [Résumé « 3 séries · 2 mouvements » — remplacé.]
    expect(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-chip-0`, hidden).props.children.props.children).toBe("3 séries");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    expect(screen.getByTestId("execution-sheet-table-header-series", hidden).props.children).toBe("Série");
    expect(screen.queryAllByTestId(/^execution-sheet-table-row-\d-handle$/, hidden)).toEqual([]);
    expect(screen.getAllByText(/^Série [123]$/, hidden).length).toBe(3);
  });
});

describe("Écran 11 — Format For time déplié (13677:24309)", () => {
  it("carte avec buy-in : « Buy-in · 3 tours · 2 mouvements » ; ligne « Temps limite (optionnel) »", async () => {
    let n = 0;
    const newId = () => `t${++n}`;
    const answers = { ...initialAnswers("FOR_TIME"), buyIn: true };
    const movements = ["b1", "l1", "l2"].map((id, at) => ({
      exercise: exercise(id),
      values: { ...initialMovementValues("FOR_TIME", answers, exercise(id)), volumes: [10] },
      ...(at === 0 ? { buyIn: true as const } : {}),
    }));
    const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, buildModelElements("FOR_TIME", answers, movements, newId), newId);
    const cardId = structureCircuits(draft.structure!)[0]!.id;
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
    // D-720 (20/12/2026, Figma For time 15316:28139) : pastille « 3 tours ». [Résumé « Buy-in · 3 tours · 2 mouvements » — remplacé.]
    // Spec §2 révisée le 22/12/2026 : pastilles « Buy-in », « N tours », « Buy-out » (celles qui existent). [« 3 tours » seule — remplacé.]
    expect(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-chip-0`, hidden).props.children.props.children).toBe("Buy-in");
    expect(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-chip-1`, hidden).props.children.props.children).toBe("3 tours");
    // Spec D-720 §2 du 22/12/2026 : la surface Réglages ouvre le seul tiroir global (Temps limite), carte repliée.
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-settings`, hidden));
    await act(async () => undefined);
    // Figma `15316:28139` (Hermann, 23/12/2026 : « Reprends Figma pour les paramètres globaux… du For Time ») : cadre « Temps limite ».
    // [« Temps limite (optionnel) » — remplacé au For time déplié.]
    expect(textsOf(screen.getByTestId("format-inline", hidden)).map((item) => item.text)).toContain("Temps limite");
  });
});

describe("Écrans 4 à 6 — Exercice libre déplié (13531:24738 / 13543:24368 / 13574:24318 ; D-627)", () => {
  // [Recette du 07/12/2026 : Récupération sous le tableau des séries, puis « Paramètres avancés » replié (De chaque côté, Cadence) —
  // remplacé le 23/12/2026 (Figma 15249:27521, prompt « Exercice libre : nouvelle présentation du tiroir du mouvement ») : ordre des
  // cadres Mode, Séries | Durée, Charge | Pause, carte « Exécution des deux côtés ? », Bip de cadence ; Récupération conservée en dernier.]
  it("ordre du tiroir : Mode, Séries | Durée, Charge | Pause, Exécution des deux côtés, Bip de cadence, Récupération", async () => {
    let n = 0;
    const newId = () => `x${++n}`;
    const free = { ...exercise("e1"), postActivityRecoverySeconds: 30 };
    const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, [{ kind: "EXERCISE", exercise: free }], newId);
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
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-e1"));
    });
    const expanded = screen.getByTestId("composition-exercise-expanded-e1", hidden);
    const ids = expanded.findAll((node) => typeof node.props.testID === "string").map((node) => node.props.testID as string);
    const at = (id: string) => ids.indexOf(id);
    const order = [
      "execution-sheet-frame-execution",
      "execution-sheet-free-series-row",
      "execution-sheet-free-load-row",
      "execution-sheet-customize-series",
      "execution-sheet-frame-sides",
      "execution-sheet-row-beep",
    ].map(at);
    // Hermann, 23/12/2026 : plus de cadre de récupération dans le tiroir de l'exercice libre. [Dernier cadre « Récupération » — remplacé.]
    expect(at("execution-sheet-frame-recovery")).toBe(-1);
    expect(order[0]).toBeGreaterThanOrEqual(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(at("execution-sheet-row-advanced")).toBe(-1);
  });
});

describe("Écran 4 — Exercice libre déplié, séries variables (13531:24738)", () => {
  it("tableau : « Série » | Répétitions | Charge | Pause ; lignes « Série n »", async () => {
    let n = 0;
    const newId = () => `v${++n}`;
    const free = { ...exercise("e1"), executionParameters: variableParameters({ mode: "REPETITIONS", rows: [[10, 60], [12, 60], [14, 90]] }) };
    const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, [{ kind: "EXERCISE", exercise: free }], newId);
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
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-e1"));
    });
    const header = textsOf(screen.getByTestId("execution-sheet-table-header", hidden)).map((item) => item.text);
    // Recette iPhone du 07/12/2026 (Hermann : « séries variables : remplacer le titre de colonne par "#" »). [« Série » — remplacé.]
    expect(header).toEqual(["#", "Répétitions", "Charge", "Pause"]);
    expect(screen.getAllByText(/^Série [123]$/, hidden).length).toBe(3);
  });
});

// [Écran 5 (13543:24368) : tableau d'une ligne terminé par une croix inactive — remplacé le 23/12/2026 (Figma 15249:27521) : cadres.]
describe("Exercice libre déplié, séries identiques (Figma 15249:27521)", () => {
  it("cadres Séries | Durée et Charge | Pause, sans tableau", async () => {
    let n = 0;
    const newId = () => `u${++n}`;
    const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, [{ kind: "EXERCISE", exercise: exercise("e1") }], newId);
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
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-e1"));
    });
    const titles = textsOf(screen.getByTestId("execution-sheet-free-series-row", hidden)).map((item) => item.text);
    expect(titles).toEqual(expect.arrayContaining(["Séries", "Durée"]));
    const load = textsOf(screen.getByTestId("execution-sheet-free-load-row", hidden)).map((item) => item.text);
    // Hermann, 23/12/2026 : « Écrire "Pause entre les séries" à la place de Pause ». [« Pause » — remplacé.]
    expect(load).toEqual(expect.arrayContaining(["Charge", "Pause entre les séries"]));
    expect(screen.queryByTestId("execution-sheet-uniform-remove", hidden)).toBeNull();
  });
});

describe("Écran 4 — Exercice libre déplié, séries variables : option et ajout (13531:24738)", () => {
  // [« Identiques | Variables » (choisie à droite, sans nombre) — remplacé le 23/12/2026 (Figma 15271:27562) : liens « + Ajouter une
  // série » et « Regrouper les séries » sous le tableau.]
  it("« + Ajouter une série » ajoute une ligne ; « Regrouper les séries » à côté", async () => {
    let n = 0;
    const newId = () => `w${++n}`;
    const free = { ...exercise("e1"), executionParameters: variableParameters({ mode: "REPETITIONS", rows: [[10, 60], [12, 60], [14, 90]] }) };
    const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, [{ kind: "EXERCISE", exercise: free }], newId);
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
    await act(async () => {
      fireEvent.press(screen.getByTestId("composition-exercise-row-e1"));
    });
    expect(screen.queryByTestId("execution-sheet-series-type-control", hidden)).toBeNull();
    expect(textsOf(screen.getByTestId("execution-sheet-group-series", hidden)).map((item) => item.text)).toEqual(["Regrouper les séries"]);
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-add-series", hidden));
    });
    expect(screen.getAllByText(/^Série [1-4]$/, hidden).length).toBe(4);
  });
});

describe("Écran 6 — Paramètres avancés dépliés, phases (13574:24318)", () => {
  it("tableau des phases de l'exercice libre déplié : en-tête « Phase », lignes « Phase n »", () => {
    const phases = [
      { id: 1, label: "Descente", durationSeconds: 3 },
      { id: 2, label: "Remontée", durationSeconds: 2 },
    ];
    render(
      <WorkPhasesTable
        phases={phases}
        activePhase={null}
        onRemove={() => undefined}
        removalActive={false}
        onMove={() => undefined}
        onDraggingChange={() => undefined}
        cell={() => null}
        bleed={0}
        structureLocked
        labelled
      />,
    );
    expect(screen.getByTestId("execution-sheet-phases-table-header-phase").props.children).toBe("Phase");
    expect(screen.getByText("Phase 1")).toBeTruthy();
    expect(screen.getByText("Phase 2")).toBeTruthy();
  });
});

/**
 * Recette du 12/12/2026 (Hermann : « Tous les formats : la marge en bas de la dernière carte d'un mouvement est trop grande de quelques
 * pixels, vérifie. ») — Figma `13638:24364` (EMOM déplié) : « Lignes du tableau » 314 → 434, dernier mouvement 374 → 434 : le cadre du
 * tableau se ferme au bas de la dernière ligne. Plus de retrait bas (3,5 ou 4) dans le cadre, pour aucun format déplié en place.
 */
describe("Recette du 12/12 — cadre du tableau fermé au bas du dernier mouvement", () => {
  it.each<FormatModelKey>(["TABATA", "INTERVALS_30_30", "HIIT", "EMOM", "AMRAP", "FOR_TIME", "DEATH_BY", "STRENGTH", "SUPERSET", "PROGRESSION", "UNTIL_FAILURE"])("%s : aucun retrait bas dans le cadre du tableau", async (key) => {
    await openFormat(key);
    const frame = screen.getByTestId("format-inline-table-frame", hidden);
    const insets = frame
      .findAll((node) => typeof node.type === "string" && node.props.style !== undefined, { deep: true })
      .map((node) => (StyleSheet.flatten(node.props.style) as { paddingBottom?: unknown } | undefined)?.paddingBottom)
      .filter((value) => value === 3.5 || value === 4);
    expect(insets).toEqual([]);
  });
});
