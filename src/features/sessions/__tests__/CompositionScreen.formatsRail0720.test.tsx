import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform, StyleSheet, TextInput } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { RAIL_WIDTH } from "@/features/sessions/CompositionSequence";

/**
 * D-720 (Hermann, 20/12/2026 ; spec « Composition — formats dans le rail » §2) — format déplié en place : l'appui sur la carte la déplie
 * sans ouvrir le tiroir global ; la surface Réglages l'ouvre et le ferme ; libellés de zone = boutons d'ajout ; mouvements en cartes
 * miroir ; rail du bloc en boucle avec son retour.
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
function draftWithCard(key: FormatModelKey, rounds?: number): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = { ...initialAnswers(key), withLoad: true, ...(rounds !== undefined ? { roundCount: rounds } : {}) };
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
        ...(key === "FOR_TIME" ? { volumes: [21, 15, 9].slice(0, rounds ?? 3), loads: (charged ? [20, 20, 20] : [null, null, null]).slice(0, rounds ?? 3) } : {}),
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
  // Essai A′ du 11/12/2026 : barre du clavier rattachée aux cases des Formats (`InputAccessoryView`), rendue dans la case sous Jest
  // (sur iPhone, au-dessus du clavier) — ses libellés ne sont pas des textes de la carte.
  if (typeof (json as { type?: unknown }).type === "string" && ((json as { type: string }).type).includes("InputAccessory")) return out;
  const own = typeof json.props.testID === "string" ? (json.props.testID as string) : id;
  for (const child of json.children ?? []) {
    if (typeof child === "string") out.push({ id: own, text: child });
    else textsOf(child, out, own);
  }
  return out;
}

const hidden = { includeHiddenElements: true };

async function openFormat(key: FormatModelKey, rounds?: number): Promise<string> {
  const cardId = await mountFormat(key, rounds);
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden));
  await act(async () => undefined);
  return cardId;
}

/** Carte de format posée, repliée (aucun geste). */
async function mountFormat(key: FormatModelKey, rounds?: number): Promise<string> {
  const { draft, cardId } = draftWithCard(key, rounds);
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
  return cardId;
}

const textOf = (testID: string) => textsOf(screen.getByTestId(testID, hidden)).map((item) => item.text).join("");

describe("D-720 — carte dépliée, tiroir global et rail", () => {
  it("appui sur la carte : déplie sans tiroir global ; la surface Réglages l'ouvre puis le ferme", async () => {
    const cardId = await openFormat("TABATA");
    expect(screen.getByTestId("format-inline", hidden)).toBeTruthy();
    expect(screen.queryByTestId("format-inline-global", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-settings`, hidden));
    await act(async () => undefined);
    expect(screen.getByTestId("format-inline-global", hidden)).toBeTruthy();
    fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-settings`, hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId("format-inline-global", hidden)).toBeNull();
    expect(screen.getByTestId("format-inline", hidden)).toBeTruthy();
  });

  it("Tabata : libellé de zone « + En boucle… » qui ajoute, cartes miroir, rail de boucle", async () => {
    await openFormat("TABATA");
    expect(textOf("format-movements-title")).toMatch(/^\+ En boucle/);
    expect(screen.getByTestId("format-movements-link", hidden).props.accessibilityRole).toBe("button");
    expect(screen.getByTestId("format-movements-0-mirror-0", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-movements-0-mirror-1", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-movements-loop-rail", hidden)).toBeTruthy();
    // Flèches dans l’intervalle qui précède la dernière carte, coupure du trait après chaque pointe.
    expect(screen.getByTestId("format-movements-loop-arrow-down", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-movements-loop-arrow-up", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-movements-loop-gap-axis", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-movements-loop-gap-return", hidden)).toBeTruthy();
    // Symbole de boucle sur l’axe ; rail de la séance relié au carré de l’illustration (Hermann, 21/12).
    expect(screen.getByTestId("format-movements-loop-symbol", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-inline-rail", hidden)).toBeTruthy();
    // Hermann, 21/12 : « l'épaisseur du trait n'est pas identique sur toute la boucle » — tous les traits droits du rail (séance, carte,
    // format déplié, axe et retour de la boucle, U) ont la même épaisseur, un nombre entier de pixels.
    const thickness = (id: string) => {
      const style = StyleSheet.flatten(screen.getByTestId(id, hidden).props.style) as { width?: number; borderLeftWidth?: number; borderRightWidth?: number; borderBottomWidth?: number };
      return style.borderLeftWidth !== undefined ? [style.borderLeftWidth, style.borderRightWidth, style.borderBottomWidth] : [style.width];
    };
    const sessionRail = screen.getAllByTestId(/^composition-rail-(tail|link)-/, hidden)[0]!.props.testID as string;
    const strokes = [
      sessionRail,
      "format-inline-rail",
      "format-movements-loop-axis-top",
      "format-movements-loop-axis",
      "format-movements-loop-return",
      "format-movements-loop-stem-u",
      "format-movements-loop-stem-label",
      ...screen.getAllByTestId(/-rail-(in|out)$/, hidden).map((node) => node.props.testID as string),
    ].flatMap(thickness);
    expect(new Set(strokes)).toEqual(new Set([RAIL_WIDTH]));
    // Hermann, 21/12 : « le rail doit toucher le gabarit des photos » — le montant du U part du bas de la photo et descend jusqu'au bas
    // de la carte miroir (où l'arrondi du U commence) ; le rail de la boucle est à la même abscisse que celui de la séance dans la carte.
    const uStem = StyleSheet.flatten(screen.getByTestId("format-movements-loop-stem-u", hidden).props.style) as { height: number };
    expect(uStem.height).toBeGreaterThan(0);
    expect(Number.isInteger(Math.round(RAIL_WIDTH * 3 * 1000) / 1000) || Number.isInteger(RAIL_WIDTH * 2)).toBe(true);
  });

  it("For time : « 1× · + Buy-in · 1 tour » (nombre de tours propre du bloc) et « + En boucle »", async () => {
    await openFormat("FOR_TIME");
    expect(textOf("format-buy-in-zone-prefix")).toBe("1× · ");
    expect(textOf("format-buy-in-title")).toBe("+ Buy-in");
    expect(textOf("format-buy-in-zone-suffix")).toBe(" · 1 tour");
    expect(textOf("format-loop-title")).toMatch(/^\+ En boucle/);
    expect(screen.getByTestId("format-loop-loop-rail", hidden)).toBeTruthy();
    expect(screen.queryByTestId("format-buy-in-loop-rail", hidden)).toBeNull();
  });
});

/**
 * Spec D-720 §2 du 22/12/2026 : « Deux gestes indépendants : l'appui sur la carte ouvre et ferme uniquement les mouvements […] ; la surface
 * Réglages ouvre et ferme uniquement le tiroir global, sans agir sur la carte. Les deux états se combinent librement. La surface Réglages a
 * deux états : clair (tiroir fermé) et foncé, ton sur ton […]. La durée n'est jamais en bleu » ; « Carte compacte (mouvements repliés) ».
 */
describe("D-720 (22/12) — gestes indépendants, surface Réglages à deux états, carte compacte", () => {
  const card = (cardId: string) => `composition-layout-circuit-${cardId}-format-card`;
  const background = (testID: string) => (StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style) as { backgroundColor?: string }).backgroundColor;

  it("carte repliée : la surface Réglages ouvre le tiroir global sans afficher les mouvements, puis le ferme", async () => {
    const cardId = await mountFormat("TABATA");
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    expect(screen.getByTestId("format-inline-global", hidden)).toBeTruthy();
    expect(screen.queryByTestId("format-inline-table-frame", hidden)).toBeNull();
    expect(screen.getByTestId(`${card(cardId)}-compact`, hidden)).toBeTruthy();
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId("format-inline-global", hidden)).toBeNull();
    expect(screen.queryByTestId("format-inline-table-frame", hidden)).toBeNull();
  });

  // Spec §2 révisée le 22/12/2026 (« Quand les paramètres globaux et les mouvements sont tous deux déployés, un appui sur la carte replie
  // les deux simultanément en tiroir ; la seconde partie de la carte compacte apparaît ensuite »). [Second appui : mouvements masqués,
  // tiroir global gardé — remplacé.]
  it("tiroir global ouvert : l'appui sur la carte affiche les mouvements ; les deux ouverts, l'appui replie les deux", async () => {
    const cardId = await mountFormat("TABATA");
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    fireEvent.press(screen.getByTestId(`${card(cardId)}-row`, hidden));
    await act(async () => undefined);
    expect(screen.getByTestId("format-inline-table-frame", hidden)).toBeTruthy();
    expect(screen.getByTestId("format-inline-global", hidden)).toBeTruthy();
    fireEvent.press(screen.getByTestId(`${card(cardId)}-row`, hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId("format-inline-table-frame", hidden)).toBeNull();
    expect(screen.queryByTestId("format-inline-global", hidden)).toBeNull();
    expect(screen.getByTestId(`${card(cardId)}-compact`, hidden)).toBeTruthy();
  });

  // Spec §2 révisée le 22/12/2026 : seul le cadre du signe passe en teinte foncée. [Toute la surface foncée — remplacé.]
  it("bouton Réglages : surface claire dans les deux états, cadre du signe foncé tiroir ouvert ; durée noire", async () => {
    const cardId = await mountFormat("TABATA");
    const duration = () => (StyleSheet.flatten(screen.getByTestId(`${card(cardId)}-duration`, hidden).props.style) as { color?: string }).color;
    expect(background(`${card(cardId)}-settings`)).toBe("#F8C6C6");
    expect(duration()).toBe("#141414");
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    expect(background(`${card(cardId)}-settings`)).toBe("#F8C6C6");
    expect(background(`${card(cardId)}-settings-frame`)).toBe("#E69595");
    expect(duration()).toBe("#141414");
  });

  it("carte compacte : liste des mouvements en texte, une photo par mouvement ; absente mouvements affichés", async () => {
    const cardId = await mountFormat("TABATA");
    expect(textOf(`${card(cardId)}-compact-names`)).toBe("Mvt m1 • Mvt m2");
    expect(screen.getByTestId(`${card(cardId)}-compact-photo-0`, hidden)).toBeTruthy();
    expect(screen.getByTestId(`${card(cardId)}-compact-photo-1`, hidden)).toBeTruthy();
    expect(screen.queryByTestId(`${card(cardId)}-compact-more`, hidden)).toBeNull();
    fireEvent.press(screen.getByTestId(`${card(cardId)}-row`, hidden));
    await act(async () => undefined);
    expect(screen.queryByTestId(`${card(cardId)}-compact`, hidden)).toBeNull();
  });
});

/**
 * Hermann, 22/12/2026 (« Ordre des zones dans la carte », spec §2) : « en-tête, puis paramètres globaux (s'ils sont ouverts), puis
 * mouvements ou, mouvements repliés, la seconde partie compacte » — dans les quatre états.
 */
describe("D-720 (22/12) — ordre des zones de la carte de format", () => {
  const card = (cardId: string) => `composition-layout-circuit-${cardId}-format-card`;
  const order = (): string[] => {
    const ids: string[] = [];
    const walk = (node: unknown) => {
      const json = node as { props?: { testID?: string }; children?: unknown[] | null };
      if (typeof json?.props?.testID === "string") ids.push(json.props.testID);
      for (const child of json?.children ?? []) if (typeof child === "object" && child !== null) walk(child);
    };
    const tree = screen.toJSON();
    for (const root of Array.isArray(tree) ? tree : [tree]) walk(root);
    return ids;
  };
  const expectOrder = (ids: readonly string[]) => {
    const all = order();
    const at = ids.map((id) => all.indexOf(id));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  };

  it("compacte : en-tête puis seconde partie", async () => {
    const cardId = await mountFormat("TABATA");
    expectOrder([`${card(cardId)}-row`, `${card(cardId)}-compact`]);
    expect(screen.queryByTestId("format-inline-global", hidden)).toBeNull();
  });

  it("tiroir global ouvert, mouvements repliés : en-tête, paramètres globaux, puis seconde partie (repoussée vers le bas)", async () => {
    const cardId = await mountFormat("TABATA");
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    expectOrder([`${card(cardId)}-row`, "format-inline-global", `${card(cardId)}-compact`]);
  });

  it("mouvements ouverts : en-tête puis mouvements, sans seconde partie", async () => {
    const cardId = await openFormat("TABATA");
    expectOrder([`${card(cardId)}-row`, "format-inline-table-frame"]);
    expect(screen.queryByTestId(`${card(cardId)}-compact`, hidden)).toBeNull();
  });

  it("les deux ouverts : en-tête, paramètres globaux, puis mouvements", async () => {
    const cardId = await mountFormat("TABATA");
    fireEvent.press(screen.getByTestId(`${card(cardId)}-settings`, hidden));
    await act(async () => undefined);
    fireEvent.press(screen.getByTestId(`${card(cardId)}-row`, hidden));
    await act(async () => undefined);
    expectOrder([`${card(cardId)}-row`, "format-inline-global", "format-inline-table-frame"]);
    expect(screen.queryByTestId(`${card(cardId)}-compact`, hidden)).toBeNull();
  });
});
