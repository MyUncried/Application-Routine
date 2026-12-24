import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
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

/**
 * Mouvements des formats dans la Composition, repliés (carte) et dépliés (bloc) — prompt du 06/12/2026 (D-610, D-632, D-633) :
 * lignes affichées par format, charge sous la valeur seulement « Avec », Charge avant « De chaque côté », Progression (D-632).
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
  // Spec D-720 §2 du 22/12/2026 (gestes indépendants) : l'appui sur la carte affiche les mouvements, la surface Réglages ouvre le tiroir
  // global. [« la surface Réglages déplie la carte et ouvre ses paramètres globaux » (20/12/2026) — remplacé.]
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-row`, hidden));
  await act(async () => undefined);
  fireEvent.press(screen.getByTestId(`composition-layout-circuit-${cardId}-format-card-settings`, hidden));
  await act(async () => undefined);
  return cardId;
}

/** Déploie le premier mouvement ; lignes du bloc déplié, dans l'ordre. */
async function openedLines(): Promise<string[]> {
  fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
  await act(async () => undefined);
  return textsOf(screen.getByTestId("format-inline", hidden))
    .filter((item) => /^execution-sheet-.*row.*-(line|label)$/.test(item.id))
    .map((item) => item.text);
}

beforeAll(() => {
  Platform.OS = "ios";
});
afterAll(() => undefined);

describe("Mouvements des formats — bloc déplié : lignes affichées, Charge avant « De chaque côté » (D-633)", () => {
  // [Lignes « De chaque côté » (et « Cadence ») affichées sous « Charge » — remplacé le 10/12/2026 (Hermann : « Tu peux déjà aligner tous
  // les formats avec les changements suivants : Lignes, Paramètres avancés, Tiroirs, Clavier ») : elles sont dans « Paramètres avancés »,
  // replié par défaut, comme dans l'exercice libre déplié.]
  it.each<[FormatModelKey, readonly string[], readonly string[]]>([
    // Hermann, 17/12/2026 (AMRAP en boucle) : ni Rôle, ni Objectif, ni Incrément par tour (au tableau) ; Cadence en deuxième ligne des
    // « Autres paramètres ». [Mode, Rôle, Nombre de répétitions, Incrément par tour, Charge ; De chaque côté seul — remplacé.]
    // [AMRAP : Mode, Charge, Autres paramètres ; De chaque côté, Cadence — remplacé par le tiroir du socle (Formats — Lot 1 (Hermann, 23/12/2026), ci-dessous).]
    // Hermann, 10/12/2026 (For time) : « Retire la ligne Rôle » ; « Ajoute une ligne "Pause entre les séries" sous Autres paramètres ».
    // D-681 (Hermann, 11/12/2026 ; Figma `13685:1528`) : « └ De chaque côté », « └ Pause entre les séries » (Sans / Avec), « └ Cadence ».
    // [« Pause entre les séries » en première ligne, durée unique (D-680 (2)) — remplacé.]
    // Hermann, 11/12/2026 (For time, en boucle : tours). [« Séries » — remplacé.]
    // [FOR_TIME : Mode, Tours, Charge, Autres paramètres ; De chaque côté, Pause entre les tours, Cadence — remplacé par le tiroir du
    // socle (Formats — Lot 1 (Hermann, 23/12/2026), ci-dessous).]
    ["EMOM", ["Mode", "Charge", "Autres paramètres"], ["De chaque côté"]],
    ["DEATH_BY", ["Mode", "Nombre de répétitions", "Incrément par intervalle", "Intervalle", "Charge", "Autres paramètres"], ["De chaque côté"]],
    // D-676 (Hermann, 10/12/2026) : « Résultat mesuré » remplace « Objectif de répétitions » (Tabata, 30/30, HIIT).
    ["TABATA", ["Autre résultat mesuré", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
    ["INTERVALS_30_30", ["Autre résultat mesuré", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
    ["HIIT", ["Autre résultat mesuré", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
    ["STRENGTH", ["Mode", "Nombre de répétitions", "Nombre de séries", "Pause après chaque série", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
    ["UNTIL_FAILURE", ["Mode", "Nombre de séries", "Pause après chaque série", "Charge", "Autres paramètres"], ["De chaque côté"]],
    ["SUPERSET", ["Mode", "Séries", "Nombre de répétitions", "Pause après chaque série", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
    ["PROGRESSION", ["Mode", "Séries", "Charge", "Autres paramètres"], ["De chaque côté", "Cadence"]],
  ])("%s", async (key, expected, advanced) => {
    await openFormat(key);
    const lines = await openedLines();
    expect(lines).toEqual(expected);
    expect(lines.indexOf("Charge")).toBeLessThan(lines.indexOf("Autres paramètres"));
    // Recette iPhone du 10/12/2026 (Hermann : « Mettre la ligne de séparation sous la ligne charge ») : Tabata, 30/30, HIIT.
    const divider = screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-frame-advanced-divider" }).length > 0;
    // Étendu le même jour à tous les formats (Hermann : « s'il manque une barre de séparation horizontale après Charge […], la rajouter »).
    expect(divider).toBe(true);
    // Paramètres avancés dépliés : leurs lignes, en retrait, sous la ligne « Paramètres avancés ».
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID: "execution-sheet-advanced-disclosure" })[0]!);
    await act(async () => undefined);
    const unfolded = textsOf(screen.getByTestId("format-inline", hidden))
      .filter((item) => /^execution-sheet-.*row.*-(line|label)$/.test(item.id))
      .map((item) => item.text);
    expect(unfolded).toEqual([...expected, ...advanced]);
  });
});

/** Identifiants des lignes du tiroir (`execution-sheet-row-*`, `-frame-sides`), dans l'ordre de l'arbre, sans doublon. */
function drawerRows(): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    const json = node as Json;
    if (typeof json !== "object" || json === null) return;
    const id = json.props?.testID;
    if (typeof id === "string" && /^execution-sheet-(row-[a-z-]+|frame-sides)$/.test(id) && !/-(line|label|content|selection|value|indent-mark|absorb)$/.test(id) && !out.includes(id)) out.push(id);
    for (const child of json.children ?? []) walk(child);
  };
  walk(screen.getByTestId("execution-sheet-format-drawer", hidden));
  return out.map((id) => id.replace("execution-sheet-", ""));
}

describe("Formats — Lot 1 (Hermann, 23/12/2026) — mouvement d'un For time ou d'un AMRAP : tiroir du socle, seuls les paramètres autorisés", () => {
  it.each<[FormatModelKey, readonly string[]]>([
    // Mêmes paramètres qu'avant le lot (Mode, Charge ; De chaque côté, Cadence), sans « Autres paramètres » repliable.
    ["AMRAP", ["row-mode", "row-load", "frame-sides", "row-side", "row-beep"]],
    // Mêmes paramètres qu'avant le lot (Mode, Tours, Charge ; De chaque côté, Pause entre les tours, Cadence) ; Charge | Pause côte à côte.
    // Figma `15170:27366` (23/12/2026) : plus de Type de série ; Charge et Pause en steppers. [remplacé le 23/12/2026 — Hermann : « Reprends Figma pour les paramètres globaux et des mouvements du For Time » (Figma `15316:28139`, `15170:27366`) : « row-series-type ».]
    ["FOR_TIME", ["row-mode", "row-load", "row-series-pause", "frame-sides", "row-side", "row-beep"]],
  ])("%s", async (key, rows) => {
    await openFormat(key);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    expect(drawerRows()).toEqual(rows);
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-advanced-disclosure" })).toHaveLength(0);
  });
});

describe("Mouvements des formats — carte repliée : charge sous la valeur seulement « Avec » (D-610, D-633)", () => {
  it.each<FormatModelKey>(["AMRAP", "FOR_TIME", "EMOM", "DEATH_BY", "TABATA", "INTERVALS_30_30", "HIIT", "STRENGTH", "UNTIL_FAILURE", "SUPERSET", "PROGRESSION"])(
    "%s : « (20 kg) » sous la valeur du mouvement avec charge, aucune ligne de charge pour le mouvement sans charge",
    async (key) => {
      await openFormat(key);
      // Identifiants : format-amrap-load-<m>, format-line-<m>-load, format-<format>-<m>-<colonne>-load (suivis de « -focus-scale »).
      const movementOf = (id: string) => /^format-(?:amrap-load-(\d+)|line-(\d+)-load|[a-z-]+?-(\d+)-\d+-load)-focus-scale$/.exec(id)?.slice(1).find((part) => part !== undefined);
      const loads = textsOf(screen.getByTestId("format-inline", hidden)).filter((item) => movementOf(item.id) !== undefined);
      const first = loads.filter((item) => movementOf(item.id) === "0");
      const second = loads.filter((item) => movementOf(item.id) === "1");
      expect(first.length).toBeGreaterThan(0);
      expect(first.every((item) => item.text === "(20 kg)")).toBe(true);
      expect(second).toEqual([]);
      expect(loads.some((item) => item.text.includes("— kg"))).toBe(false);
    },
  );
});

// Figma `15170:27366` (23/12/2026) : bouton − / + d'un stepper (appui maintenu : `pressIn`, puis `pressOut`).
const stepPress = async (testID: string) => {
  const node = screen.UNSAFE_getAllByProps({ testID })[0]!;
  fireEvent(node, "pressIn");
  fireEvent(node, "pressOut");
  await act(async () => undefined);
  await act(async () => undefined);
};
// Retour au trait « — » (Sans) par le bouton − du cadre.
const stepToNone = async (stepper: "pause" | "load") => {
  for (let at = 0; at < 400 && screen.UNSAFE_queryAllByProps({ testID: `execution-sheet-${stepper}-none` }).length === 0; at += 1) await stepPress(`execution-sheet-${stepper}-stepper-decrement`);
};

describe("Hermann, 10/12/2026 (formats alignés sur l'exercice libre : Lignes)", () => {
  // [remplacé le 23/12/2026 — Hermann : « Reprends Figma pour les paramètres globaux et des mouvements du For Time » (Figma `15316:28139`, `15170:27366`) : For time — cadres du tiroir global, plus de lignes.]
  it.each<FormatModelKey>(["TABATA", "EMOM", "AMRAP", "STRENGTH"])("%s déplié : lignes des paramètres du format de 31 + 2 + 2", async (key) => {
    await openFormat(key);
    const panel = screen.getByTestId("format-parameters", hidden);
    const heights = panel
      .findAll((node) => typeof node.type === "string" && StyleSheet.flatten(node.props.style)?.borderBottomWidth === 1 && StyleSheet.flatten(node.props.style)?.flexDirection === "row")
      .map((node) => StyleSheet.flatten(node.props.style)?.height);
    expect(heights.length).toBeGreaterThan(0);
    expect(heights.every((height) => height === 35)).toBe(true);
  });
});

describe("Hermann, 10/12/2026 (D-674) : Tabata, 30/30, HIIT dépliés — paramètres globaux selon Figma", () => {
  it.each<FormatModelKey>(["TABATA", "INTERVALS_30_30", "HIIT"])("%s", async (key) => {
    await openFormat(key);
    const panel = screen.getByTestId("format-parameters", hidden);
    const labels = textsOf(panel).map((item) => item.text);
    // Lignes de Figma (13703:24378, 13706:24547, 13705:24401), dans l'ordre ; ni « Durée totale », ni « Récupération » seule.
    const titles = ["Nombre de séries", "Exécution", "Pause entre les mouvements", "Récupération après l’exercice"];
    expect(labels.filter((text) => titles.includes(text) || text === "Durée totale" || text === "Récupération" || text === "Récupération entre les mouvements")).toEqual(titles);
  });
});

describe("Progression (D-632)", () => {
  it("carte repliée : répétitions S1…S3, charge dessous, aucune pause ; aucune pause globale", async () => {
    await openFormat("PROGRESSION");
    const texts = textsOf(screen.getByTestId("format-inline", hidden));
    expect(texts.filter((item) => /^format-movements-head-/.test(item.id)).map((item) => item.text)).toEqual(["S1", "S2", "S3"]);
    expect(texts.filter((item) => item.id === "format-progression-0-1-load-focus-scale").map((item) => item.text)).toEqual(["(20 kg)"]);
    expect(texts.some((item) => /pause/i.test(item.id) || /Pause/.test(item.text))).toBe(false);
    expect(texts.filter((item) => /^format-row-[a-zA-Z]+$/.test(item.id)).map((item) => item.text)).toEqual(["Nombre de séries", "Exécution", "Récupération entre les mouvements", "Durée totale", "Récupération après l’exercice"]); // Décision de Hermann du 07/12/2026 (« récupération entre les mouvements ») : ligne « Récupération entre les mouvements » après Exécution en « À la suite ». // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs »). [Avant : sans « Récupération ».]
  });

  it("Variables : option choisie à droite ; colonnes Répétitions, Charge, Pause ; ni croix, ni déplacement de série", async () => {
    await openFormat("PROGRESSION");
    await openedLines();
    const texts = textsOf(screen.getByTestId("format-inline", hidden));
    expect(texts.filter((item) => item.id === "execution-sheet-series-type-control").map((item) => item.text)).toEqual(["Identiques", "Variables"]);
    // Audit Figma du 07/12/2026 (13844:24930) : en-tête « Série », lignes « Série n », sans poignée. [Avant : en-têtes sans « Série », lignes « 1 », « 2 », « 3 » — remplacé.]
    expect(texts.filter((item) => /^execution-sheet-table-header/.test(item.id)).map((item) => item.text)).toEqual(["Série", "Répétitions", "Charge", "Pause"]);
    expect(texts.filter((item) => /^execution-sheet-table-row-\d$/.test(item.id)).map((item) => item.text)).toEqual(["Série 1", "Série 2", "Série 3"]);
    expect(screen.queryAllByTestId(/^execution-sheet-table-row-\d-handle$/, hidden)).toEqual([]);
    expect(screen.queryAllByTestId(/^execution-sheet-table-row-\d-remove$/, hidden)).toEqual([]);
    // Poignées des lignes : aucune action Monter / Descendre (ligne non déplaçable).
    for (const handle of screen.getAllByLabelText(/série \d/i, hidden)) expect(handle.props.accessibilityActions ?? []).toEqual([]);
    expect(screen.queryByText("Ajouter une série", hidden)).toBeNull();
  });

  it("Identiques : une ligne « Chaque série » (Répétitions, Charge, Pause), régime enregistré, option choisie à droite", async () => {
    const cardId = await openFormat("PROGRESSION");
    await openedLines();
    fireEvent.press(screen.getByTestId("execution-sheet-series-type-control-UNIFORM", hidden));
    await act(async () => undefined);
    const texts = textsOf(screen.getByTestId("format-inline", hidden));
    expect(texts.filter((item) => item.id === "execution-sheet-series-type-control").map((item) => item.text)).toEqual(["Variables", "Identiques"]);
    expect(screen.getByTestId("execution-sheet-uniform-each-series", hidden).props.children).toBe("Chaque série");
    expect(screen.queryAllByTestId(/^execution-sheet-table-row-\d$/, hidden)).toEqual([]);
    const circuit = structureCircuits(probe.draft!.structure!).find((item) => item.id === cardId)!;
    const first = probe.draft!.exercises.find((item) => item.id === circuit.exercises[0])!;
    expect(first.executionParameters.series.kind).toBe("UNIFORM");
  });
});

describe("Recette iPhone du 10/12/2026 — charge saisie sur la carte du mouvement (tous les formats)", () => {
  // Hermann : « Lorsque la carte mouvement est déployée, le focus chargé se fait actuellement sur la ligne sous la carte, au lieu de sur
  // la carte » — « Avec » : la ligne Charge ne porte plus de champ ; la case de charge de la carte apparaît et prend le focus.
  // Déployé sur tous les formats le même jour (Hermann : « Ces testé avec succès, tu peux déployer sur tous les formats »).
  it.each<FormatModelKey>(["TABATA", "INTERVALS_30_30", "HIIT", "STRENGTH", "UNTIL_FAILURE", "AMRAP", "DEATH_BY", "EMOM", "SUPERSET", "PROGRESSION", "FOR_TIME"])("%s", async (key) => {
    await openFormat(key);
    await openedLines();
    const focus = jest.spyOn(TextInput.prototype, "focus").mockImplementation(() => undefined);
    // For time (Figma `15170:27366`, 23/12/2026) : toucher le trait du cadre Charge. [« Avec » — remplacé pour le For time.]
    fireEvent.press(
      key === "FOR_TIME"
        ? (screen.queryByTestId("execution-sheet-load-none", hidden) ?? screen.getByTestId("execution-sheet-load-value", hidden))
        : screen.getByTestId("execution-sheet-load-control-WITH", hidden),
    );
    await act(async () => undefined);
    await act(async () => undefined);
    expect(screen.queryByTestId("execution-sheet-load-input", hidden)).toBeNull();
    expect(focus).toHaveBeenCalled();
    focus.mockRestore();
  });
});

describe("For time déplié — ligne Séries sans tableau (Hermann, 10/12/2026)", () => {
  // [« séries variables / identiques : mettre le tableau au format d'exercice libre » — remplacé le même jour : « Supprime le tableau en
  // ligne pour les séries fixes et variables » (valeurs saisies sur la carte, tour par tour).]
  it("Variables comme Identiques : ligne « Séries » (options de l'exercice libre), ni tableau ni « + Ajouter une série »", async () => {
    await openFormat("FOR_TIME");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    const inline = screen.getByTestId("format-inline", hidden);
    const none = () => {
      expect(within(inline).queryByTestId("execution-sheet-table", hidden)).toBeNull();
      expect(within(inline).queryByTestId("execution-sheet-uniform-table", hidden)).toBeNull();
      expect(within(inline).queryByTestId("execution-sheet-add-series", hidden)).toBeNull();
    };
    // [remplacé le 23/12/2026 — Hermann : « Reprends Figma pour les paramètres globaux et des mouvements du For Time » (Figma `15170:27366`) : plus de Type de série (« Tour fixe / variable ») dans le tiroir du mouvement d'un For time]
    expect(within(inline).queryByTestId("execution-sheet-row-series-type", hidden)).toBeNull();
    none();
  });
});

describe("For time déplié — Mode Durée | Distance | Répétitions (Hermann, 10/12/2026 : « Ajoute la distance au Mode »)", () => {
  it("trois options, sans « Résultat mesuré » en Durée ; Distance : objectifs des tours saisis en distance sur la carte (« 400 m »)", async () => {
    await openFormat("FOR_TIME");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    const inline = screen.getByTestId("format-inline", hidden);
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-mode-control-DISTANCE" }).length).toBeGreaterThan(0);
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID: "execution-sheet-mode-control-DURATION" })[0]!);
    await act(async () => undefined);
    expect(within(inline).queryByTestId("execution-sheet-row-result-measure-line", hidden)).toBeNull();
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID: "execution-sheet-mode-control-DISTANCE" })[0]!);
    await act(async () => undefined);
    await act(async () => undefined);
    const cell = screen.getByTestId("format-for-time-0-0", hidden);
    expect(cell.props.keyboardType).toBe("decimal-pad");
    await act(async () => {
      fireEvent(cell, "focus");
      fireEvent.changeText(cell, "400");
      fireEvent(cell, "blur");
    });
    expect(screen.getByTestId("format-for-time-0-0", hidden).props.value).toMatch(/^400\s+m$/u);
  });
});

describe("For time — pause entre les séries par tour (D-681, Hermann, 11/12/2026)", () => {
  const press = async (testID: string) => {
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID })[0]!);
    await act(async () => undefined);
    await act(async () => undefined);
  };
  // Hermann, 24/12/2026 : « conserver le cadre de la pause entre les séries même quand il n'y a qu'une série, mettre un trait au niveau de
  // la valeur, et désactiver la saisie ». [Ni cadre Pause — remplacé ; pas de pause au tableau, inchangé.]
  it("un seul tour : cadre « Pause (séries) » à trait, saisie désactivée ; ni pause au tableau (Hermann, 11/12/2026)", async () => {
    await openFormat("FOR_TIME", 1);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-row-series-pause" }).length).toBeGreaterThan(0);
    expect(screen.getByTestId("execution-sheet-pause-disabled", hidden).props.children).toBe("—");
    expect(screen.getByTestId("execution-sheet-pause-stepper-decrement", hidden).props.accessibilityState.disabled).toBe(true);
    expect(screen.getByTestId("execution-sheet-pause-stepper-increment", hidden).props.accessibilityState.disabled).toBe(true);
    expect(screen.queryByTestId("format-for-time-0-pause-title", hidden)).toBeNull();
    expect(screen.queryByTestId("format-for-time-pause-rule", hidden)).toBeNull();
  });
  it("Sans par défaut : ni titre « Pause » ni pause ; Avec : titre une fois, une pause par tour (dernière comprise, un autre mouvement suit), « — » à saisir", async () => {
    await openFormat("FOR_TIME");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-row-series-pause" }).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("format-for-time-0-pause-title", hidden)).toBeNull();
    expect(screen.queryByTestId("format-for-time-0-0-pause", hidden)).toBeNull();
    await press("execution-sheet-pause-none");
    expect(screen.getAllByTestId("format-for-time-0-pause-title", hidden)).toHaveLength(1);
    expect(screen.getByTestId("format-for-time-0-0-pause", hidden).props.value).toBe("");
    expect(screen.getByTestId("format-for-time-0-1-pause", hidden)).toBeTruthy();
    // Recette du 11/12/2026 (Hermann, autres remarques, a : « celle du dernier tour des autres mouvements doit être active ») : « m1 »,
    // suivi de « m2 » dans la boucle, a une pause au dernier tour. [Aucune pause dans la dernière colonne — remplacé.]
    expect(screen.getByTestId("format-for-time-0-2-pause", hidden)).toBeTruthy();
    // Valeurs propres à chaque tour (Variables).
    await act(async () => {
      fireEvent(screen.getByTestId("format-for-time-0-0-pause", hidden), "focus");
      fireEvent.changeText(screen.getByTestId("format-for-time-0-0-pause", hidden), "100");
      fireEvent(screen.getByTestId("format-for-time-0-0-pause", hidden), "blur");
    });
    await act(async () => {
      fireEvent(screen.getByTestId("format-for-time-0-1-pause", hidden), "focus");
      fireEvent.changeText(screen.getByTestId("format-for-time-0-1-pause", hidden), "130");
      fireEvent(screen.getByTestId("format-for-time-0-1-pause", hidden), "blur");
    });
    expect(screen.getByTestId("format-for-time-0-0-pause", hidden).props.value).toBe("1′00″");
    expect(screen.getByTestId("format-for-time-0-1-pause", hidden).props.value).toBe("1′30″");
    // Recette du 16/12/2026 (« La ligne de l'option Pause a disparue ») : après la saisie au tableau, « Autres paramètres » reste
    // ouvert, la ligne « Pause entre les séries » est toujours là. Retour à Sans : la ligne disparaît.
    // Figma `15170:27366` (23/12/2026) : cases vidées, puis − du cadre Pause : trait « — » (Sans). [« Sans » du segmenté — remplacé.]
    for (const at of [0, 1]) {
      await act(async () => {
        fireEvent(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), "focus");
        fireEvent.changeText(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), "");
        fireEvent(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), "blur");
      });
    }
    await stepToNone("pause");
    expect(screen.queryByTestId("format-for-time-0-0-pause", hidden)).toBeNull();
  });

  it("centrage : la ligne croît d'une ligne avec charge et pause, le groupe reste centré ; sans charge ni pause, valeur seule centrée", async () => {
    await openFormat("FOR_TIME");
    const heightOf = (index: number) => StyleSheet.flatten(screen.getByTestId(`format-for-time-${index}-values`, hidden).props.style).height as number;
    const topOf = (index: number) => StyleSheet.flatten(screen.getByTestId(`format-for-time-${index}-0-slot`, hidden).props.children[0].props.style).top as number;
    // Mouvement 0 : chargé ; mouvement 1 : sans charge.
    expect(heightOf(0)).toBe(48);
    expect(topOf(0)).toBe(6);
    expect(heightOf(1)).toBe(48);
    expect(topOf(1)).toBe(12);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    await press("execution-sheet-pause-none");
    // Filet au-dessus de la ligne Pause (Hermann, 11/12/2026 ; Figma `14442:1365`) : la pause descend de 2.
    // Recette du 16/12/2026 : la Pause ne déplace pas la valeur (6, comme avant). [Groupe recentré, valeur à 5 — remplacé.]
    expect(heightOf(0)).toBe(62);
    expect(topOf(0)).toBe(6);
    expect(screen.getAllByTestId("format-for-time-pause-rule", hidden).length).toBeGreaterThan(0);
  });

  it("Pause sans charge : la valeur ne bouge pas ; la Pause à la même hauteur qu'avec charge (recette du 16/12/2026)", async () => {
    await openFormat("FOR_TIME");
    const slot = (index: number) => screen.getByTestId(`format-for-time-${index}-0-slot`, hidden).props.children as { props: { style: object } }[];
    const topOf = (index: number) => (StyleSheet.flatten(slot(index)[0]!.props.style) as { top: number }).top;
    const pauseTopOf = (index: number) => StyleSheet.flatten(screen.getByTestId(`format-for-time-${index}-0-pause`, hidden).parent!.parent!.props.style).top as number;
    expect(topOf(1)).toBe(12);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[1]!);
    await act(async () => undefined);
    await press("execution-sheet-pause-none");
    expect(topOf(1)).toBe(12);
    const withoutCharge = pauseTopOf(1);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    await press("execution-sheet-pause-none");
    expect(topOf(0)).toBe(6);
    expect(pauseTopOf(0)).toBe(withoutCharge);
  });

  it("Charge « Avec » sans valeur : la ligne charge apparaît sous les objectifs, « — » à saisir (recette du 16/12/2026)", async () => {
    await openFormat("FOR_TIME");
    expect(screen.queryByTestId("format-for-time-1-0-load", hidden)).toBeNull();
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[1]!);
    await act(async () => undefined);
    await press("execution-sheet-load-none");
    // Le tiroir remonte la valeur au bloc avec un léger différé : attendre l'état affiché avant de continuer.
    await waitFor(() => expect(screen.getByTestId("format-for-time-1-0-load", hidden)).toBeTruthy());
    await waitFor(() => expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-load-empty" }).length).toBeGreaterThan(0));
    await stepToNone("load");
    await waitFor(() => expect(screen.queryByTestId("format-for-time-1-0-load", hidden)).toBeNull());
  });

  // [Formats — Lot 1 (Hermann, 23/12/2026)] : plus de « Autres paramètres » repliable — Avec / Sans laisse le tiroir et ses cadres en place.
  it("Avec / Sans laisse en place les cadres des deux côtés et du bip (Hermann, 11/12/2026 ; tiroir du socle, 23/12/2026)", async () => {
    await openFormat("FOR_TIME");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    const shown = () => drawerRows().includes("frame-sides") && drawerRows().includes("row-beep");
    expect(shown()).toBe(true);
    await press("execution-sheet-pause-none");
    expect(shown()).toBe(true);
    await stepToNone("pause");
    expect(shown()).toBe(true);
  });

  // [remplacé le 23/12/2026 — Hermann : « Reprends Figma pour les paramètres globaux et des mouvements du For Time » (Figma `15170:27366`) : plus de Type de série (« Tour fixe / variable ») dans le tiroir du mouvement d'un For time] : test « séries Identiques » retiré (Identiques ne se choisit plus dans le tiroir ; données existantes inchangées).
});

describe("For time — tiroirs selon Figma (Hermann, 23/12/2026 : « Reprends Figma pour les paramètres globaux et des mouvements du For Time »)", () => {
  const press = async (testID: string) => {
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID })[0]!);
    await act(async () => undefined);
    await act(async () => undefined);
  };
  it("tiroir global (Figma `15316:28139`) : cadres Nombre de tours et Temps limite, carte Mouvements exécutés ; − / + et choix de l'option", async () => {
    await openFormat("FOR_TIME");
    const global = screen.getByTestId("format-parameters", hidden);
    expect(within(global).getByTestId("format-frame-roundCount", hidden)).toBeTruthy();
    expect(within(global).getByTestId("format-frame-timeCapSeconds", hidden)).toBeTruthy();
    expect(within(global).queryByTestId("format-row-roundCount", hidden)).toBeNull();
    expect(within(global).queryByTestId("format-row-blockRecoverySeconds", hidden)).toBeNull();
    const rounds = () => screen.getByTestId("format-roundCount", hidden).props.value;
    const before = rounds();
    await stepPress("format-roundCount-stepper-increment");
    expect(rounds()).toBe(String(Number(before) + 1));
    // Temps limite : « Sans limite », + : la borne basse (1′00″), − : de nouveau « Sans limite ».
    expect(screen.getByTestId("format-timeCapSeconds", hidden).props.value).toBe("");
    await stepPress("format-timeCapSeconds-stepper-increment");
    expect(screen.getByTestId("format-timeCapSeconds", hidden).props.value).toBe("1′00″");
    await stepPress("format-timeCapSeconds-stepper-decrement");
    expect(screen.getByTestId("format-timeCapSeconds", hidden).props.value).toBe("");
    const selected = (option: string) => screen.getByTestId(`format-execution-${option}`, hidden).props.accessibilityState?.selected;
    // Hermann, 24/12/2026 (correction du For time, paramètres globaux) : En alternance à gauche, À la suite à droite ; en alternance, deux
    // cadres de même largeur ; À la suite : tuile de 44, récupération sur la moitié droite.
    const options = screen.UNSAFE_queryAllByProps({ accessibilityRole: "button" }).map((node) => node.props.testID).filter((id) => /^format-execution-(SEQUENCE|ALTERNATED)$/.test(id));
    expect([...new Set(options)]).toEqual(["format-execution-ALTERNATED", "format-execution-SEQUENCE"]);
    await act(async () => {
      fireEvent(screen.getByTestId("format-execution-body", hidden), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 330, height: 90 } } });
    });
    const slotWidth = (option: string) => StyleSheet.flatten(screen.getByTestId(`format-execution-slot-${option}`, hidden).props.style).width;
    expect(slotWidth("ALTERNATED")).toBe(162);
    expect(slotWidth("SEQUENCE")).toBe(162);
    // Recette du 24/12/2026 : dans un emplacement à largeur calculée, chaque option garde ses 64 de haut (un `flex` la ramenait à 0).
    for (const option of ["ALTERNATED", "SEQUENCE"]) {
      const style = StyleSheet.flatten(screen.getByTestId(`format-execution-${option}`, hidden).props.style) as { height?: number; flex?: number };
      expect(style.height).toBe(64);
      expect(style.flex).toBeUndefined();
    }
    await press("format-execution-SEQUENCE");
    expect(slotWidth("ALTERNATED")).toBe(44);
    expect(slotWidth("SEQUENCE")).toBe(112);
    await press("format-execution-ALTERNATED");
    expect(slotWidth("ALTERNATED")).toBe(162);
    expect(slotWidth("SEQUENCE")).toBe(162);
    await press("format-execution-SEQUENCE");
    expect(selected("SEQUENCE")).toBe(true);
    expect(selected("ALTERNATED")).toBe(false);
    await press("format-execution-ALTERNATED");
    expect(selected("ALTERNATED")).toBe(true);
    // Hermann, 24/12/2026 : « La récupération entre les mouvements doit continuer d'exister » — seulement avec « À la suite » (Figma
    // `15533:28309`) ; ni récupération après l'exercice, ni ligne « Récupération ».
    expect(screen.queryByTestId("format-row-recoveryBetweenSeconds", hidden)).toBeNull();
    await press("format-execution-SEQUENCE");
    expect(screen.getByTestId("format-row-recoveryBetweenSeconds", hidden)).toBeTruthy();
    await act(async () => {
      fireEvent(screen.getByTestId("format-recoveryBetweenSeconds", hidden), "focus");
      fireEvent.changeText(screen.getByTestId("format-recoveryBetweenSeconds", hidden), "30");
      fireEvent(screen.getByTestId("format-recoveryBetweenSeconds", hidden), "blur");
    });
    expect(screen.getByTestId("format-recoveryBetweenSeconds", hidden).props.value).toBe("30″");
  });
  it("mouvement (Figma `15170:27366`) : « Égaliser » quand les pauses des tours diffèrent ; au toucher, toutes reprennent la première", async () => {
    await openFormat("FOR_TIME");
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    expect(screen.queryByTestId("execution-sheet-row-series-type", hidden)).toBeNull();
    await press("execution-sheet-pause-none");
    const enter = async (at: number, text: string) =>
      act(async () => {
        fireEvent(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), "focus");
        fireEvent.changeText(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), text);
        fireEvent(screen.getByTestId(`format-for-time-0-${at}-pause`, hidden), "blur");
      });
    await enter(0, "45");
    await enter(1, "100");
    // Le tiroir relit les pauses du bloc avec un léger différé.
    await waitFor(() => expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-pause-equalize" }).length).toBeGreaterThan(0));
    await press("execution-sheet-pause-equalize");
    await waitFor(() => expect(screen.getByTestId("format-for-time-0-1-pause", hidden).props.value).toBe("45″"));
    await waitFor(() => expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-pause-equalize" })).toHaveLength(0));
    // Hermann, 24/12/2026 : « remplacer "Pause entre les séries" par "Pause (séries)" ».
    expect(textsOf(screen.UNSAFE_getAllByProps({ testID: "execution-sheet-row-series-pause" })[0]!).map((item) => item.text)).toContain("Pause (séries)");
    // + : tous les tours avancent ensemble (grille des pauses).
    await stepPress("execution-sheet-pause-stepper-increment");
    expect(screen.getByTestId("format-for-time-0-0-pause", hidden).props.value).toBe("50″");
    expect(screen.getByTestId("format-for-time-0-1-pause", hidden).props.value).toBe("50″");
  });
});

describe("For time — pause entre les côtés (Hermann, 24/12/2026 : « Reprendre ce qui est fait pour l'exercice libre »)", () => {
  const press = async (testID: string) => {
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID })[0]!);
    await act(async () => undefined);
    await act(async () => undefined);
  };
  it.each<[string, number | undefined]>([
    ["un tour", 1],
    ["plusieurs tours", undefined],
  ])("%s : Oui fait apparaître la pause entre les côtés, Non la retire", async (_label, rounds) => {
    await openFormat("FOR_TIME", rounds);
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[0]!);
    await act(async () => undefined);
    await press("execution-sheet-side-control-WITHOUT");
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-side-recovery-stepper" })).toHaveLength(0);
    await press("execution-sheet-side-control-WITH");
    if (rounds === undefined) await press("execution-sheet-side-order-BY_SIDE");
    expect(screen.UNSAFE_queryAllByProps({ testID: "execution-sheet-side-recovery-stepper" }).length).toBeGreaterThan(0);
  });
});

describe("AMRAP déplié (Hermann, 17/12/2026)", () => {
  const press = async (testID: string) => {
    fireEvent.press(screen.UNSAFE_getAllByProps({ testID })[0]!);
    await act(async () => undefined);
    await act(async () => undefined);
  };
  it("paramètres globaux : ni Durée, ni Nombre d'AMRAP", async () => {
    await openFormat("AMRAP");
    const labels = textsOf(screen.getByTestId("format-parameters", hidden)).map((item) => item.text);
    expect(labels).not.toContain("Durée");
    expect(labels).not.toContain("Durée de chaque bloc");
    expect(labels).not.toContain("Nombre d’AMRAP");
    // D-707 (5) : ni « Repos entre deux AMRAP » ; « Repos entre les tours ».
    expect(labels).not.toContain("Repos entre deux AMRAP");
    expect(labels).toContain("Repos entre les tours");
  });
  it("Charge « Avec » : le champ Charge apparaît sous l'objectif, et disparaît avec « Sans »", async () => {
    await openFormat("AMRAP");
    expect(screen.queryByTestId("format-amrap-load-1", hidden)).toBeNull();
    fireEvent.press(screen.queryAllByTestId(/-name-open$/, hidden)[1]!);
    await act(async () => undefined);
    await press("execution-sheet-load-control-WITH");
    expect(screen.getByTestId("format-amrap-load-1", hidden)).toBeTruthy();
    await press("execution-sheet-load-control-WITHOUT");
    expect(screen.queryByTestId("format-amrap-load-1", hidden)).toBeNull();
  });
});
