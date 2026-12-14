import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { useEffect, useState } from "react";
import { Alert, Keyboard, Platform, StyleSheet } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";

import type { Movement } from "@/domain/activities/Movement";
import { UNIT_CHOICE_AT_ADD, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue } from "@/features/sessions/SessionDraftContext";
import { strings } from "@/shared/i18n";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { enterExecutionSheetValue } from "@/features/activities/testing/executionSheetActions";
import { colors } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";

/**
 * Mission FORMATS-TABLEAU-UNIQUE-20261115 — décision de Hermann du 15/11/2026 (registre ch07, « Formats à tableau — écran unique,
 * sans redondance (15/11/2026) » ; CE-FMT-02 §4 et §8) : Tabata, 30/30, Renforcement, À l'échec, Progression, EMOM, Superset, Death by et
 * AMRAP s'ouvrent sur un écran unique — cadre des paramètres pleine largeur, puis tableau pleine largeur des mouvements ; ni
 * questionnaire, ni cartes. Aucun contrôle visuel : la vérification visuelle et tactile est faite par Hermann sur iPhone.
 */

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockModel = "TABATA";
let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `uuid-${++mockUuid}` }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: mockBack, dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({
      getState: () => ({
        index: 2,
        routes: [{ name: "(tabs)" }, { name: "(creation)", params: { screen: "composition", params: { sessionId: "ses-1" } } }, { name: "format-summary", params: { model: mockModel } }],
      }),
    }),
    useLocalSearchParams: () => ({ model: mockModel }),
    useFocusEffect: () => undefined,
  };
});

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["jambes"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});
const SQUATS = movement("mv-squats", "Squats sautés");
const FENTES = movement("mv-fentes", "Fentes avant");
const service = {
  supportsMovementSearch: true,
  listMovementChoices: async () => [
    { movement: SQUATS, level: { rank: 3, total: 3 } },
    { movement: FENTES, level: null },
  ],
} as never;
const t = strings.screens.formatModel;

/**
 * D-603 / D-604 (Hermann, 25/11/2026 ; Formats §§ 9.6 et 9.7) : à la première ouverture, le choix des mouvements s'affiche en premier.
 * Les scénarios qui commencent par les paramètres le quittent d'abord, comme l'utilisateur (« Fermer sans sélectionner »).
 */
async function openedFormat() {
  const title = await screen.findByTestId("format-title");
  const leave = screen.queryByTestId("format-catalogue-add");
  if (leave !== null) {
    await act(async () => {
      fireEvent.press(leave);
    });
  }
  return title;
}

function Harness({ draftRef }: { draftRef: { current: SessionDraft } }) {
  const [draft, setDraft] = useState<SessionDraft>(createEmptyDraft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft, draftRef]);
  const update = (patch: Partial<SessionDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const value = { draft, updateDraft: update, suggestDraftName: (name: string) => update({ name }), resetDraft: jest.fn(), hydrateFromSession: jest.fn() } as unknown as SessionDraftContextValue;
  return (
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={service}>
        <SessionDraftContext.Provider value={value}>
          <FormatModelDraftProvider>
            {/* Même route pour tous les Formats : l'étape passée est ignorée, l'écran est unique. */}
            <FormatModelScreen stage="questionnaire" />
          </FormatModelDraftProvider>
        </SessionDraftContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

async function open(model: FormatModelKey, draftRef = { current: createEmptyDraft() }) {
  mockModel = model;
  render(<Harness draftRef={draftRef} />);
  await openedFormat();
  return draftRef;
}

async function pick(query: string, id: string, section = "format-movements") {
  fireEvent.press(screen.getByTestId(`${section}-link`));
  fireEvent.changeText(screen.getByTestId("format-catalogue-search"), query);
  fireEvent.press(await screen.findByTestId(`format-catalogue-card-${id}`));
  await act(async () => {
    fireEvent.press(screen.getByTestId("format-catalogue-add"));
  });
}

function typeValue(id: string, digits: string) {
  fireEvent(screen.getByTestId(`format-${id}`), "focus");
  fireEvent.changeText(screen.getByTestId(`format-${id}`), digits);
  fireEvent(screen.getByTestId(`format-${id}`), "blur");
}

function shown(id: string): string {
  return screen.getByTestId(`format-${id}`).props.value as string;
}

const heads = (block: string) => screen.getAllByTestId(new RegExp(`^${block}-head-\\d+$`)).map((head) => String(head.props.children));
/** Ligne sous le nom (décision de Hermann du 16/11/2026) : « Paramètres à compléter », ou l'unité et « · bilatéral ». */
const parametersLine = (index: number) => screen.getByTestId(`format-line-${index}-parameters`);
const color = (node: ReturnType<typeof screen.getByTestId>) => StyleSheet.flatten(node.props.style as object) as { color?: string };

/**
 * Mission FORMATS-MODALE-PARAMS-20261116 : la zone du nom ouvre la modale des paramètres d'exécution du mouvement ; `steps` y agit,
 * puis ✓ la ferme (descente animée achevée).
 */
async function inSheet(index: number, steps: () => void) {
  fireEvent.press(screen.getByTestId(`format-line-${index}-name-open`));
  await screen.findByTestId("execution-sheet");
  steps();
  await validateSheet();
}

/** ✓ de la modale : un premier appui range d'abord un champ resté ouvert (comportement de la modale), le suivant valide. */
async function validateSheet() {
  for (let press = 0; press < 2 && screen.queryByTestId("execution-sheet") !== null; press += 1)
    await act(async () => {
      fireEvent.press(screen.getByTestId("execution-sheet-validate"));
    });
  await waitFor(() => expect(screen.queryByTestId("execution-sheet")).toBeNull(), { timeout: 4000 });
}

/**
 * Objectifs de la modale renseignés (`value` pour chaque série) : la modale ne se valide qu'avec des objectifs complets, comme dans la
 * Composition.
 */
function fillTargets(value: number) {
  const hidden = { includeHiddenElements: true };
  if (screen.queryByTestId("execution-sheet-target", hidden) !== null) enterExecutionSheetValue("execution-sheet-target", value, "integer");
  for (let n = 1; screen.queryByTestId(`execution-sheet-table-row-${n}-target`, hidden) !== null; n += 1)
    enterExecutionSheetValue(`execution-sheet-table-row-${n}-target`, value, "integer");
  // Recette du 16/11/2026 (mp-charge) : Incrément sans valeur par défaut (« — ») — renseigné aussi.
  const increment = screen.queryByTestId("execution-sheet-format-increment", hidden);
  // Recette du 26/11/2026 (D-607) : un Incrément grisé (buy-in, Max) non renseigné affiche aussi « — », sans champ : rien à saisir.
  const editable = screen.queryByTestId("execution-sheet-format-increment-input", hidden) !== null;
  if (increment !== null && editable && within(increment).queryByText("—") !== null) enterExecutionSheetValue("execution-sheet-format-increment", 1, "integer");
}

/** Unité choisie dans la modale (Répétitions ou Durée), objectifs renseignés. */
const chooseUnit = (index: number, mode: "REPETITIONS" | "DURATION", value = 10) =>
  inSheet(index, () => {
    fireEvent.press(screen.getByTestId(`execution-sheet-mode-control-${mode}`));
    fillTargets(value);
  });

const ALL: readonly FormatModelKey[] = ["TABATA", "INTERVALS_30_30", "STRENGTH", "UNTIL_FAILURE", "PROGRESSION", "EMOM", "SUPERSET", "DEATH_BY", "AMRAP"];

describe("Formats à tableau — écran unique, sans questionnaire (décision de Hermann du 15/11/2026)", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
  });

  it.each(ALL)("%s : écran unique — ni questionnaire, ni « Valider les paramètres », ni interrupteur ; cadre des paramètres pleine largeur ; Retour quitte le Format", async (model) => {
    const draftRef = await open(model);
    expect(screen.getByTestId("format-summary")).toBeTruthy();
    expect(screen.queryByTestId("format-questionnaire")).toBeNull();
    expect(screen.queryByTestId("format-validate")).toBeNull();
    for (const id of ["format-withLoad", "format-buyIn", "format-increasingVolume"]) expect(screen.queryByTestId(id)).toBeNull();
    // Décision de Hermann du 16/11/2026 (« AMRAP — réglages conservés ») : Nombre d'AMRAP dans le cadre de l'AMRAP seulement.
    if (model !== "AMRAP") expect(screen.queryByTestId("format-row-blockCount")).toBeNull();
    // Cadre « Paramètres d'exécution » : pleine largeur, lignes de 31 (CE-FMT-02 §8).
    // Recette iPhone du 29/11/2026 (lot 24, constat b) : À l'échec sans mouvement n'a plus de ligne de paramètres (ni cadre).
    if (model === "UNTIL_FAILURE") expect(screen.queryByTestId("format-parameters")).toBeNull();
    else {
      expect(StyleSheet.flatten(screen.getByTestId("format-parameters").props.style)).toMatchObject({ marginHorizontal: 0, borderRadius: 0, paddingHorizontal: 12 });
      const firstRow = screen.getAllByTestId(/^format-row-/)[0]!;
      expect(StyleSheet.flatten(firstRow.props.style)).toMatchObject({ height: 31 });
    }
    // Tableau des mouvements pleine largeur, « + Ajouter » dans son en-tête ; AMRAP : blocs Buy-in et En boucle.
    if (model === "AMRAP") {
      expect(screen.getByTestId("format-buy-in-title")).toHaveTextContent(t.forTimeTable.buyIn);
      expect(screen.getByTestId("format-loop-title")).toHaveTextContent(t.forTimeTable.loop);
      expect(screen.getByTestId("format-buy-in-link")).toHaveTextContent(t.forTimeTable.add);
      expect(screen.getByTestId("format-loop-link")).toHaveTextContent(t.forTimeTable.add);
    } else {
      expect(screen.getByTestId("format-movements-title")).toHaveTextContent(t.movements);
      expect(screen.getByTestId("format-movements-link")).toHaveTextContent(t.forTimeTable.add);
    }
    // Bloc vide : aucune colonne.
    expect(screen.queryByTestId(model === "AMRAP" ? "format-loop-head" : "format-movements-head")).toBeNull();
    // Recette du 16/11/2026 (constat b) : croix « Fermer » pour tous les Formats. [Flèche « Retour » — remplacée.]
    expect(screen.getByTestId("screen-header-back").props.accessibilityLabel).toBe(t.closeAccessibilityLabel);
    fireEvent.press(screen.getByTestId("screen-header-back"));
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(draftRef.current.exercises).toHaveLength(0);
  });

  it.each([
    // Recette iPhone du 26/11/2026 (après-midi, Hermann) : Tabata, 30/30, HIIT — Intervalle | Pause ; Renforcement — Séries |
    // Objectif | Pause ; Death by — Départ | Incrément ; plus de colonne Charge. À l'échec inchangé.
    ["TABATA", "format-movements", [t.table.interval, t.table.pause]],
    ["INTERVALS_30_30", "format-movements", [t.table.interval, t.table.pause]],
    ["HIIT", "format-movements", [t.table.interval, t.table.pause]],
    ["STRENGTH", "format-movements", [t.table.seriesHead, t.table.objective, t.table.pause]],
    // Recette iPhone du 29/11/2026 (lot 24, constat b) : À l'échec — Séries | Objectif | Pause. [Objectif | Pause | Charge — remplacé.]
    ["UNTIL_FAILURE", "format-movements", [t.table.seriesHead, t.table.objective, t.table.pause]],
    // Recette iPhone du 26/11/2026 (soir, Hermann : « remplacer le titre de colonne "incrément" par "+/- /tour" ») : « ± / tour ».
    ["DEATH_BY", "format-movements", [t.table.start, t.table.incrementHead]],
    ["AMRAP", "format-loop", [t.table.objective, t.table.perRoundHead, t.table.max]],
    ["EMOM", "format-movements", ["S1", "S2", "S3", "S4", "S5", "S6"]],
    ["PROGRESSION", "format-movements", ["S1", "S2", "S3"]],
    ["SUPERSET", "format-movements", ["Tour 1", "Tour 2", "Tour 3"]],
  ] as [FormatModelKey, string, readonly string[]][])("%s : colonnes du tableau (dimensions inchangées, ou séries / tours), plus de colonne Unité ; ligne sans carte ni Niveau", async (model, block, expected) => {
    await open(model);
    await pick("Squ", "mv-squats", block === "format-loop" ? "format-loop" : "format-movements");
    expect(heads(block)).toEqual([...expected]);
    expect(heads(block)).not.toContain(t.forTimeTable.unitMissing);
    // Ligne de 48 : photo, nom tronqué sur une ligne ; ni carte, ni Niveau, ni zones corporelles.
    expect(screen.getByTestId("format-line-0-name-title").props.numberOfLines).toBe(1);
    expect(screen.getByTestId("format-line-0-photo")).toBeTruthy();
    expect(screen.queryByTestId("format-movement-card-0")).toBeNull();
    expect(screen.queryByTestId("format-movement-card-0-level")).toBeNull();
  });

  // Recette iPhone du 26/11/2026 (après-midi, Hermann : « Plus de colonne Charge. La charge s'écrit sous la valeur de l'intervalle, en
  // plus petit et entre parenthèses (ex. « (12 kg) »). Sans charge, rien n'est affiché. » ; Death by : sous « Départ » ; « La dernière
  // colonne du tableau est alignée à droite »). [Colonne Charge — tiret grisé sans charge, valeur active avec charge (16/11/2026) — remplacé.]
  it.each(["TABATA", "DEATH_BY"] as const)("%s : charge « (8 kg) » sous la première colonne, rien sans charge ; dernière colonne à droite ; activation et retrait dans la modale (26/11/2026)", async (model) => {
    await open(model);
    await pick("Squ", "mv-squats");
    expect(screen.queryByTestId("format-line-0-load-off")).toBeNull();
    expect(screen.queryByTestId("format-line-0-load")).toBeNull();
    // Autres remarques g du 08/12/2026 : Death by, valeur de l'incrément centrée dans sa case (en-tête de colonne toujours à droite).
    // [Valeur de l'incrément calée à droite — remplacé.]
    if (model === "TABATA") expect(StyleSheet.flatten(screen.getByTestId("format-pause-0").props.style)).toMatchObject({ textAlign: "right" });
    else expect(StyleSheet.flatten(screen.getByTestId("format-death-by-increment-0").props.style).textAlign).not.toBe("right");
    expect(StyleSheet.flatten(screen.getByTestId("format-movements-head-1").props.style)).toMatchObject({ textAlign: "right" });
    // Mission du 16/11/2026, règle 5 : plus de « (+ kg) » / « (− kg) » sous le nom ; rien sur la charge dans la ligne des paramètres.
    expect(screen.queryByTestId("format-line-0-charge")).toBeNull();
    expect(parametersLine(0)).not.toHaveTextContent(/kg/);
    // Death by : la modale ne se valide qu'avec un Départ (même règle que dans la Composition) ; il est saisi dans le tableau.
    // D-689 : unité à choisir d'abord (Départ 3, Incrément 1 saisis dans la modale).
    if (model === "DEATH_BY") await chooseUnit(0, "REPETITIONS", 3);
    // Décision de Hermann du 16/11/2026 : « Avec » dans la modale — champ « — » sur fond rouge, ✓ indisponible jusqu'à la saisie
    // (plus de 0,25 kg posé).
    await inSheet(0, () => {
      fireEvent.press(screen.getByTestId("execution-sheet-load-control-WITH"));
      expect(screen.getByTestId("execution-sheet-load-input-value", { includeHiddenElements: true })).toHaveTextContent("—");
      expect(screen.getByTestId("execution-sheet-load-control-WITH-invalid-surface", { includeHiddenElements: true })).toBeTruthy();
      expect(screen.getByTestId("execution-sheet-validate").props.accessibilityState).toMatchObject({ disabled: true });
      enterExecutionSheetValue("execution-sheet-load-input", 8, "integer");
    });
    expect(parametersLine(0)).not.toHaveTextContent(/kg/);
    // Charge sous la première colonne, entre parenthèses, en plus petit ; atteinte par Précédent / Suivant.
    expect(shown("line-0-load")).toBe("(8 kg)");
    expect(StyleSheet.flatten(screen.getByTestId("format-line-0-load").props.style)).toMatchObject({ fontSize: 11 });
    await inSheet(0, () => fireEvent.press(screen.getByTestId("execution-sheet-load-control-WITHOUT")));
    expect(screen.queryByTestId("format-line-0-load")).toBeNull();
    expect(screen.queryByTestId("format-line-0-load-off")).toBeNull();
  });

  it.each([
    ["EMOM", "seriesCount", "S"],
    ["PROGRESSION", "seriesCount", "S"],
    ["SUPERSET", "roundCount", "Tour "],
  ] as [FormatModelKey, "seriesCount" | "roundCount", string][])("%s : plus de « − » ni de « + » ; nombre (%s) par sa ligne ou dans la modale ; triangle 8 × 13 à la place du « + » (16/11/2026)", async (model, row, prefix) => {
    await open(model);
    await pick("Squ", "mv-squats");
    expect(screen.queryByTestId("format-movements-add-column")).toBeNull();
    expect(screen.queryByTestId("format-movements-remove-column")).toBeNull();
    typeValue(row, "4");
    expect(screen.getByTestId("format-movements-head-3")).toHaveTextContent(`${prefix}4`);
    const triangle = screen.getByTestId("format-movements-more", { includeHiddenElements: true });
    // Recette du 16/11/2026 (mp-triangle) : centré sur le texte des titres (top 9) ; à la dernière colonne, inversé, avant la première.
    expect(StyleSheet.flatten(triangle.props.style)).toMatchObject({ top: 9, left: 2, borderLeftWidth: 8, borderTopWidth: 6.5, borderBottomWidth: 6.5 });
    expect(screen.queryByTestId("format-movements-more-before", { includeHiddenElements: true })).toBeNull();
    fireEvent.scroll(screen.getByTestId("format-movements-columns"), { nativeEvent: { contentOffset: { x: 1000, y: 0 } } });
    expect(screen.queryByTestId("format-movements-more", { includeHiddenElements: true })).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("format-movements-more-before", { includeHiddenElements: true }).props.style)).toMatchObject({
      top: 9,
      borderRightWidth: 8,
      borderTopWidth: 6.5,
      borderBottomWidth: 6.5,
    });
    fireEvent.scroll(screen.getByTestId("format-movements-columns"), { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    expect(screen.getByTestId("format-movements-more", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId("format-movements-more-before", { includeHiddenElements: true })).toBeNull();
    // Modale : l'unité. D-604 (Hermann, 25/11/2026 ; Formats § 9.7) : plus de ligne Séries dans la modale d'un exercice de format — le
    // nombre de séries (ou de tours) se règle par sa ligne. [Nombre de séries saisi dans la modale ; Superset : « tours identiques »
    // (16/11/2026) — remplacé.]
    await inSheet(0, () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
      // D-607 (D-572 point 5, 25/11/2026) : Superset — tableau standard par tour (identiques ou variables) de nouveau dans la modale.
      // [« Progression : pas de ligne Séries » — remplacé le 06/12/2026 par D-632 (Hermann, 04/12/2026) : ligne Séries (Identiques |
      // Variables) et son tableau dans le mouvement de la Progression ; nombre de séries commun, réglé par sa ligne.]
      if (model === "SUPERSET" || model === "PROGRESSION") expect(screen.getByTestId("execution-sheet-row-series-type", { includeHiddenElements: true })).toBeTruthy();
      else expect(screen.queryByTestId("execution-sheet-row-series-type", { includeHiddenElements: true })).toBeNull();
      fillTargets(8);
    });
    typeValue(row, "2");
    expect(shown(row)).toMatch(/^2( tours)?$/);
    expect(screen.queryByTestId("format-movements-head-2")).toBeNull();
    expect(screen.queryByTestId("format-movements-more", { includeHiddenElements: true })).toBeNull();
  });

  // D-689 (Hermann, 14/12/2026 : « aucun mode ne doit être sélectionné par défaut à la création d'un exercice ») : aussi Death by,
  // Renforcement et À l'échec. [Progression, EMOM, Superset et AMRAP seulement — remplacé.]
  it("unité à choisir (validée à la recette du 16/11/2026 ; D-689) : la constante couvre tous les formats sauf Tabata, 30/30, HIIT (For time à part)", () => {
    expect([...UNIT_CHOICE_AT_ADD].sort()).toEqual(["AMRAP", "DEATH_BY", "EMOM", "PROGRESSION", "STRENGTH", "SUPERSET", "UNTIL_FAILURE"]);
  });

  it.each(["PROGRESSION", "EMOM", "SUPERSET"] as const)("%s : « Paramètres à compléter » en rouge à l'ajout, cases désactivées, coche grise ; la zone du nom ouvre la modale, l'unité y est choisie (« rép. » en bleu) ; « · bilatéral » si activé (16/11/2026)", async (model) => {
    const prefix = model === "EMOM" ? "format-emom" : model === "SUPERSET" ? "format-superset" : "format-progression";
    await open(model);
    await pick("Squ", "mv-squats");
    expect(parametersLine(0)).toHaveTextContent(t.table.parametersToComplete);
    expect(color(parametersLine(0)).color).toBe(colors.danger);
    expect(screen.getByTestId(`${prefix}-0-0-reps`)).toHaveTextContent(t.forTimeTable.disabledValue);
    expect(screen.getByTestId("format-save").props.accessibilityState).toMatchObject({ disabled: true });
    // Plus de popover d'unité sous le nom.
    expect(screen.queryByTestId("format-line-0-unit-menu-REPETITIONS")).toBeNull();
    // La modale s'ouvre sur l'unité à renseigner.
    fireEvent.press(screen.getByTestId("format-line-0-name-open"));
    await screen.findByTestId("execution-sheet");
    expect(screen.getByTestId("execution-sheet-mode-control-REPETITIONS").props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByTestId("execution-sheet-mode-control-DURATION").props.accessibilityState).toMatchObject({ selected: false });
    fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
    fillTargets(10);
    await validateSheet();
    expect(parametersLine(0)).toHaveTextContent(new RegExp(`^\\(${t.table.repetitionsUnitShort.replace(".", "\\.")}\\)$`)); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : sans parenthèses — remplacé.]
    expect(color(parametersLine(0)).color).toBe(valueFieldColors.editable);
    expect(screen.getByTestId(`${prefix}-0-0-reps`).props.editable).not.toBe(false);
    await inSheet(0, () => fireEvent.press(screen.getByTestId("execution-sheet-side-control-WITH")));
    expect(parametersLine(0)).toHaveTextContent(`(${t.table.repetitionsUnitShort} · bilatéral)`); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : sans parenthèses — remplacé.]
  });

  it("Tabata : pas de « Paramètres à compléter » (Durée imposée) ; « durée » en bleu, sans popover (recettes du 16/11/2026)", async () => {
    await open("TABATA");
    await pick("Squ", "mv-squats");
    // Mission du 16/11/2026, règle 2 : paramètres renseignés — l'unité, en bleu ; ni popover ni charge sous le nom.
    expect(parametersLine(0)).toHaveTextContent(new RegExp(`^\\(${t.table.durationUnitShort}\\)$`)); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : sans parenthèses — remplacé.]
    expect(color(parametersLine(0)).color).toBe(valueFieldColors.editable);
    expect(screen.queryByTestId("format-line-0-unit-menu")).toBeNull();
    expect(screen.queryByTestId("format-line-0-charge")).toBeNull();
    // Tableau dès un mouvement : objectif et pause du mouvement ; plus de lignes communes Travail / Pause / Charge.
    expect(shown("objective-0")).toBe("20″");
    expect(shown("pause-0")).toBe("10″");
    expect(screen.queryByTestId("format-row-workSeconds")).toBeNull();
    expect(screen.queryByTestId("format-row-pauseSeconds")).toBeNull();
    expect(screen.queryByTestId("format-row-charge")).toBeNull();
    expect(screen.getByTestId("format-save").props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("Death by à un mouvement : Départ et Incrément dans le tableau (réponses communes), plus de lignes ; enregistrement", async () => {
    const draftRef = await open("DEATH_BY");
    await pick("Squ", "mv-squats");
    expect(screen.queryByTestId("format-row-startRepetitions")).toBeNull();
    expect(screen.queryByTestId("format-row-increment")).toBeNull();
    // Recette du 16/11/2026 (r16-deathby-depart) : aucune valeur par défaut — trait et fond rouge, coche grise.
    expect(shown("death-by-start-0")).toBe("");
    expect(shown("death-by-increment-0")).toBe("");
    expect(screen.getByTestId("format-save").props.accessibilityState).toMatchObject({ disabled: true });
    // Recette du 16/11/2026 (Autres constats c) : « Paramètres à compléter » en rouge tant que Départ ou Incrément manque.
    expect(parametersLine(0)).toHaveTextContent(t.table.parametersToComplete);
    expect(color(parametersLine(0)).color).toBe(colors.danger);
    // D-689 : unité choisie dans la modale, avec le Départ (3).
    await inSheet(0, () => {
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
      enterExecutionSheetValue("execution-sheet-target", 3, "integer");
      const increment = screen.getByTestId("execution-sheet-format-increment", { includeHiddenElements: true });
      expect(within(increment).getByText("—")).toBeTruthy();
      expect(StyleSheet.flatten(increment.props.style).backgroundColor).toBe("#FFD6D3");
      expect(screen.getByTestId("execution-sheet-validate").props.accessibilityState).toMatchObject({ disabled: true });
      enterExecutionSheetValue("execution-sheet-format-increment", 1, "integer");
    });
    expect(shown("death-by-increment-0")).toBe("+ 1");
    expect(parametersLine(0)).toHaveTextContent("(rép.)"); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : « rép. » — remplacé.]
    expect(color(parametersLine(0)).color).toBe(valueFieldColors.editable);
    expect(shown("death-by-start-0")).toBe("3");
    expect(shown("death-by-increment-0")).toBe("+ 1");
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save"));
    });
    expect(draftRef.current.exercises).toHaveLength(1);
  });

  it("AMRAP : blocs Buy-in (Objectif) et En boucle (Objectif, Par tour, Max) ; Déroulé sans texte « buy-in » (volume seul) ; Circuit enregistré", async () => {
    const draftRef = await open("AMRAP");
    await pick("Squ", "mv-squats", "format-buy-in");
    await pick("Fen", "mv-fentes", "format-loop");
    expect(heads("format-buy-in")).toEqual([t.table.objective]);
    expect(heads("format-loop")).toEqual([t.table.objective, t.table.perRoundHead, t.table.max]);
    expect(t.table.perRoundHead).toBe("± / tour");
    expect(t.table.incrementHead).toBe("± / tour");
    expect(parametersLine(0)).toHaveTextContent(t.table.parametersToComplete);
    // Objectifs saisis dans la modale avec l'unité (buy-in 50, boucle 10).
    await chooseUnit(0, "REPETITIONS", 50);
    await chooseUnit(1, "REPETITIONS", 10);
    typeValue("amrap-increment-1", "2");
    // Décision de Hermann du 15/11/2026 : « Retirer le texte « buy in » et « buy out » du cadre d'illustration ».
    expect(screen.getByTestId("format-timeline")).toHaveTextContent(/50/);
    expect(screen.getByTestId("format-timeline")).not.toHaveTextContent(/buy-in|buy-out/i);
    expect(screen.getByTestId("format-save").props.accessibilityState).toMatchObject({ disabled: false });
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save"));
    });
    expect(draftRef.current.exercises).toHaveLength(2);
  });

  // [Recette du 16/11/2026 (fmt-superset) : « Modifier » dès deux mouvements ; constat g : message au-delà de deux — remplacés le
  // 25/11/2026 par D-572 (« + Modifier » dès un mouvement, cinq mouvements au plus, catalogue en modification avec zone figée ;
  // FormatModelScreen.d572catalogue.test.tsx).]
  it("Superset (D-572) : « + Modifier » dès un mouvement ; le catalogue s'ouvre en modification, mouvements choisis figés ; la sélection les remplace", async () => {
    await open("SUPERSET");
    expect(screen.getByTestId("format-movements-link")).toHaveTextContent(t.forTimeTable.add);
    await pick("Squ", "mv-squats");
    expect(screen.getByTestId("format-movements-link")).toHaveTextContent(t.editMovements);
    await pick("Fen", "mv-fentes");
    const link = screen.getByTestId("format-movements-link");
    expect(link).toHaveTextContent(t.editMovements);
    expect(link.props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(link);
    expect(screen.getByTestId("format-catalogue-add")).toHaveTextContent(t.applyPicked);
    // Fentes retirées de la sélection (carte figée libérée) : seul Squats reste.
    fireEvent.press(await screen.findByTestId("format-catalogue-pinned-mv-fentes"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-catalogue-add"));
    });
    await waitFor(() => expect(screen.queryByTestId("format-line-1-name-title")).toBeNull());
    expect(screen.getByTestId("format-line-0-name-title")).toHaveTextContent(SQUATS.name);
    expect(screen.getByTestId("format-movements-link")).toHaveTextContent(t.editMovements);
  });

  it("Superset (D-572) : au-delà de deux mouvements, aucun message (cinq au plus)", async () => {
    await open("SUPERSET");
    await pick("Squ", "mv-squats");
    const alert = jest.spyOn(Alert, "alert");
    fireEvent.press(screen.getByTestId("format-movements-link"));
    fireEvent.changeText(screen.getByTestId("format-catalogue-search"), "Fen");
    fireEvent.press(await screen.findByTestId("format-catalogue-card-mv-fentes"));
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
    expect(screen.getByTestId("format-catalogue-pinned-mv-fentes")).toBeTruthy();
  });

  it("AMRAP : Nombre d'AMRAP (1), Repos entre deux AMRAP au-delà d'un AMRAP, Repos après chaque tour de boucle (0″) dans le cadre des paramètres (décision du 16/11/2026)", async () => {
    const draftRef = await open("AMRAP");
    expect(screen.getByTestId("format-row-durationSeconds")).toBeTruthy();
    expect(screen.getByTestId("format-row-blockCount")).toHaveTextContent(new RegExp(`^${t.rows.blockCount}`));
    expect(shown("blockCount")).toBe("1");
    expect(screen.queryByTestId("format-row-restBetweenBlocksSeconds")).toBeNull();
    expect(screen.getByTestId("format-row-loopRestSeconds")).toHaveTextContent(new RegExp(`^${t.rows.loopRestSeconds}`));
    // D-675 (Hermann, 10/12/2026) : pas de valeur par défaut pour les repos. [« 0″ » — remplacé.]
    expect(shown("loopRestSeconds")).toBe("—");
    expect(screen.getByTestId("format-timeline-title")).toHaveTextContent(new RegExp(`^${t.timeline}$`));
    typeValue("blockCount", "3");
    expect(screen.getByTestId("format-row-restBetweenBlocksSeconds")).toHaveTextContent(new RegExp(`^${t.rows.restBetweenBlocksSeconds}`));
    expect(shown("restBetweenBlocksSeconds")).toBe("—");
    // Constat h du 16/11/2026 : « Déroulé (3 fois) ».
    expect(screen.getByTestId("format-timeline-title")).toHaveTextContent(`${t.timeline} (3 fois)`);
    // Un seul mouvement, trois AMRAP : un Circuit de trois tours (Formats d'entraînement §3).
    await pick("Fen", "mv-fentes", "format-loop");
    await chooseUnit(0, "REPETITIONS");
    typeValue("amrap-reps-0", "10");
    typeValue("amrap-increment-0", "0");
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save"));
    });
    const structure = draftRef.current.structure;
    expect(structure?.elements.some((element) => element.kind === "CIRCUIT" && element.circuit.repeatCount === 3)).toBe(true);
  });

  // [« à l'échec » sur deux lignes (recette du 16/11/2026) — remplacé le 29/11/2026 (lot 24, constat b : « Ecrire "A l'échec" en plus
  // petit pour tenir sur une ligne »).]
  it("À l'échec : unité Répétitions ou Durée ; « À l'échec » sur une ligne, plus petit (recette du 29/11/2026)", async () => {
    await open("UNTIL_FAILURE");
    await pick("Squ", "mv-squats");
    // D-689 : aucune unité à l'ajout ; Répétitions choisie dans la modale.
    expect(parametersLine(0)).toHaveTextContent(t.table.parametersToComplete);
    await chooseUnit(0, "REPETITIONS");
    expect(parametersLine(0)).toHaveTextContent(`(${t.table.repetitionsUnitShort})`); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : sans parenthèses — remplacé.]
    expect(screen.getByTestId("format-objective-0").props.numberOfLines).toBe(1);
    await chooseUnit(0, "DURATION");
    expect(parametersLine(0)).toHaveTextContent(`(${t.table.durationUnitShort})`); // Audit Figma du 07/12/2026 : unité entre parenthèses. [Avant : sans parenthèses — remplacé.]
    expect(screen.getByTestId("format-objective-0").props.children).toBe(t.atFailureOneLine);
    expect(t.atFailureOneLine).toBe("À l’échec");
    // Plus petit que les valeurs (13) : Semi Bold 12 (`type.cardDuration`).
    expect(StyleSheet.flatten(screen.getByTestId("format-objective-0").props.style)).toMatchObject({ fontSize: 12 });
  });

  // Recette iPhone du 01/12/2026 (r30-echec-charge, Hermann : « toucher 12 kg ne permet pas de le modifier » ; v2 : « Pas de focus quand
  // on appuie sur le champ kg ») : la charge « (12 kg) » sous « À l'échec » reçoit le toucher (plus de `pointerEvents="none"`) ; la
  // saisie reste après la fermeture du clavier et à l'enregistrement. Renforcement inchangé (atteinte par Précédent / Suivant).
  // Jest ne joue pas le test de toucher natif iOS : vérification à refaire sur iPhone.
  it("À l'échec : toucher « (12 kg) » sous « À l'échec » donne le focus à la charge ; la nouvelle valeur reste (r30-echec-charge)", async () => {
    const draftRef = await open("UNTIL_FAILURE");
    await pick("Squ", "mv-squats");
    await inSheet(0, () => {
      // D-689 : unité choisie (aucune par défaut).
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
      fillTargets(10);
      fireEvent.press(screen.getByTestId("execution-sheet-load-control-WITH"));
      enterExecutionSheetValue("execution-sheet-load-input", 12, "integer");
    });
    const charge = screen.getByTestId("format-line-0-load");
    expect(charge.props.value).toBe("(12 kg)");
    expect(charge.props.pointerEvents).not.toBe("none");
    expect(charge.props.editable).not.toBe(false);
    expect(charge.props.keyboardType).toBe("decimal-pad");
    // Frappe native : « 15 » saisi au curseur, devant l'unité (« 12 kg » → « 1215 kg ») ; la première frappe remplace la valeur.
    fireEvent(charge, "focus");
    expect(shown("line-0-load")).toBe("12 kg");
    fireEvent.changeText(screen.getByTestId("format-line-0-load"), "1215 kg");
    fireEvent(screen.getByTestId("format-line-0-load"), "blur");
    expect(shown("line-0-load")).toBe("(15 kg)");
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save"));
    });
    const series = draftRef.current.exercises[0]!.executionParameters.series;
    expect(series.kind === "UNIFORM" ? series.loadKg : null).toBe(15);
  });

  it("Renforcement : la charge sous l'Objectif reste atteinte par Précédent / Suivant seulement (inchangé, r30-echec-charge)", async () => {
    await open("STRENGTH");
    await pick("Squ", "mv-squats");
    await inSheet(0, () => {
      // D-689 : unité choisie (aucune par défaut).
      fireEvent.press(screen.getByTestId("execution-sheet-mode-control-REPETITIONS"));
      fillTargets(10);
      fireEvent.press(screen.getByTestId("execution-sheet-load-control-WITH"));
      enterExecutionSheetValue("execution-sheet-load-input", 12, "integer");
    });
    expect(screen.getByTestId("format-line-0-load").props.pointerEvents).toBe("none");
  });

  it("Séparateurs : le trait de chaque ligne est posé au-dessus de la ligne du nom, sur toute sa largeur (recette du 16/11/2026)", async () => {
    await open("TABATA");
    await pick("Squ", "mv-squats");
    const separator = screen.getByTestId("format-line-0-separator");
    // Posé hors de la ligne glissable (dont le fond opaque le masquait), au-dessus d'elle dans la ligne du nom.
    expect(screen.getByTestId("format-movement-0").findAll((node) => node === separator)).toHaveLength(0);
    expect(StyleSheet.flatten(separator.props.style)).toMatchObject({ left: 0, right: 0, height: 1 });
  });

  it.each(["TABATA", "EMOM"] as const)("%s : appui long puis glisser — la ligne prend la place atteinte (recette du 16/11/2026)", async (model) => {
    const block = "format-movements";
    await open(model);
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    expect(screen.getByTestId("format-line-0-name-title")).toHaveTextContent(SQUATS.name);
    act(() => {
      fireGestureHandler(getByGestureTestId(`${block}-drag-0`), [
        { state: State.BEGAN },
        { state: State.ACTIVE, translationY: 0 },
        { translationY: 30 },
        { state: State.END, translationY: 50 },
      ]);
    });
    expect(screen.getByTestId("format-line-0-name-title")).toHaveTextContent(FENTES.name);
    expect(screen.getByTestId("format-line-1-name-title")).toHaveTextContent(SQUATS.name);
    // Geste annulé : ordre inchangé.
    act(() => {
      fireGestureHandler(getByGestureTestId(`${block}-drag-0`), [
        { state: State.BEGAN },
        { state: State.ACTIVE, translationY: 0 },
        { translationY: 60 },
        { state: State.CANCELLED, translationY: 60 },
      ]);
    });
    expect(screen.getByTestId("format-line-0-name-title")).toHaveTextContent(FENTES.name);
  });

  it("Death by : un mouvement retiré sur deux — le mouvement restant garde son Départ et son Incrément", async () => {
    await open("DEATH_BY");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    typeValue("death-by-start-1", "4");
    typeValue("death-by-increment-1", "2");
    act(() => {
      fireEvent(screen.getByTestId("format-movement-0-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    });
    expect(screen.getByTestId("format-line-0-name-title")).toHaveTextContent(FENTES.name);
    expect(shown("death-by-start-0")).toBe("4");
    expect(shown("death-by-increment-0")).toBe("+ 2");
  });

  // Recette iPhone du 09/12/2026 (Hermann, autres remarques b, arbitrage A) : incrément du Death by signé, « ± » de la barre du clavier,
  // à un comme à plusieurs mouvements. [Incrément positif seulement (complément du 5 novembre, §13) — remplacé.]
  it("Death by : « ± » sur l'incrément — à plusieurs mouvements (case du mouvement) et à un mouvement (réponse commune)", async () => {
    // Barre du clavier : montrée une fois le clavier annoncé (écouteurs capturés).
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const keyboardSpy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
      set.add(listener);
      listeners.set(name, set);
      return { remove: () => set.delete(listener) };
    }) as unknown as typeof Keyboard.addListener);
    const showKeyboard = () =>
      act(() => {
        for (const name of ["keyboardWillShow", "keyboardDidShow"]) {
          listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 0, easing: "keyboard" }));
        }
      });
    const platform = Platform.OS;
    Platform.OS = "ios";
    await open("DEATH_BY");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    // D-689 : unités choisies d'abord.
    await chooseUnit(0, "REPETITIONS", 3);
    await chooseUnit(1, "REPETITIONS", 3);
    typeValue("death-by-increment-1", "2");
    fireEvent(screen.getByTestId("format-death-by-increment-1"), "focus");
    showKeyboard();
    expect(screen.getByTestId("keyboard-sign")).toBeTruthy();
    act(() => {
      fireEvent.press(screen.getByTestId("keyboard-sign"));
    });
    expect(shown("death-by-increment-1")).toBe("−2");
    fireEvent(screen.getByTestId("format-death-by-increment-1"), "blur");
    expect(shown("death-by-increment-1")).toBe("− 2");
    // Départ : aucun « ± ».
    fireEvent(screen.getByTestId("format-death-by-start-1"), "focus");
    expect(screen.queryByTestId("keyboard-sign")).toBeNull();
    fireEvent(screen.getByTestId("format-death-by-start-1"), "blur");
    act(() => {
      fireEvent(screen.getByTestId("format-movement-0-card"), "accessibilityAction", { nativeEvent: { actionName: "delete" } });
    });
    expect(shown("death-by-increment-0")).toBe("− 2");
    fireEvent(screen.getByTestId("format-death-by-increment-0"), "focus");
    act(() => {
      fireEvent.press(screen.getByTestId("keyboard-sign"));
    });
    fireEvent(screen.getByTestId("format-death-by-increment-0"), "blur");
    expect(shown("death-by-increment-0")).toBe("+ 2");
    Platform.OS = platform;
    keyboardSpy.mockRestore();
  });

  it("Exécution : En alternance / À la suite changent la ligne Exécution et la récupération, le tableau reste le même", async () => {
    await open("TABATA");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    const before = heads("format-movements");
    expect(screen.getByTestId("format-row-execution")).toBeTruthy();
    expect(screen.getByTestId("format-row-recoveryBetweenSeconds")).toBeTruthy();
    fireEvent.press(screen.getByTestId("format-execution-ALTERNATED"));
    expect(screen.queryByTestId("format-row-recoveryBetweenSeconds")).toBeNull();
    expect(heads("format-movements")).toEqual(before);
  });

  // Recette iPhone du 26/11/2026 (après-midi, Hermann) : la Durée totale est la dernière ligne des paramètres.
  const rowOrder = () => screen.getAllByTestId(/^format-row-/).map((row) => String(row.props.testID));
  it("Tabata à la suite : … Exécution, Récupération entre les mouvements, Durée totale ; en alternance : … Exécution, Durée totale", async () => {
    await open("TABATA");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : « Récupération » (entre les blocs) en dernière ligne, après la Durée totale ; distincte de la Récupération entre les
    // mouvements. [Avant : la Durée totale en dernière ligne.]
    expect(rowOrder().slice(-4)).toEqual(["format-row-execution", "format-row-recoveryBetweenSeconds", "format-row-total", "format-row-blockRecoverySeconds"]);
    fireEvent.press(screen.getByTestId("format-execution-ALTERNATED"));
    expect(rowOrder().slice(-3)).toEqual(["format-row-execution", "format-row-total", "format-row-blockRecoverySeconds"]);
  });

  it.each(["INTERVALS_30_30", "HIIT", "PROGRESSION"] as const)("%s : Durée totale après Exécution", async (model) => {
    await open(model);
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs »). [Avant : `slice(-2)` sans "format-row-blockRecoverySeconds".]
    // Décision de Hermann du 07/12/2026 (« récupération entre les mouvements ») : ligne « Récupération entre les mouvements » après Exécution en « À la suite ». [Avant : sans "format-row-recoveryBetweenSeconds".]
    expect(rowOrder().slice(-4)).toEqual(["format-row-execution", "format-row-recoveryBetweenSeconds", "format-row-total", "format-row-blockRecoverySeconds"]);
  });

  it("Renforcement : plus de ligne « Nombre de séries » ; colonne Séries propre à chaque mouvement, durée totale recalculée ; Durée totale après Exécution", async () => {
    const draftRef = await open("STRENGTH");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    // D-689 : unités choisies d'abord.
    await chooseUnit(0, "REPETITIONS");
    await chooseUnit(1, "REPETITIONS");
    expect(screen.queryByTestId("format-row-seriesCount")).toBeNull();
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs »). [Avant : `slice(-2)` sans "format-row-blockRecoverySeconds".]
    // Décision de Hermann du 07/12/2026 (« récupération entre les mouvements ») : ligne « Récupération entre les mouvements » après Exécution en « À la suite ». [Avant : sans "format-row-recoveryBetweenSeconds".]
    expect(rowOrder().slice(-4)).toEqual(["format-row-execution", "format-row-recoveryBetweenSeconds", "format-row-total", "format-row-blockRecoverySeconds"]);
    expect(shown("series-0")).toBe("3");
    expect(shown("series-1")).toBe("3");
    // Pause connue : la durée totale (minimum estimé en Répétitions) dépend du nombre de pauses, donc du nombre de séries.
    typeValue("pause-0", "30");
    const before = screen.getByTestId("format-total").props.children as string;
    typeValue("series-0", "5");
    expect(shown("series-0")).toBe("5");
    expect(shown("series-1")).toBe("3");
    expect(screen.getByTestId("format-total").props.children).not.toBe(before);
    await act(async () => {
      fireEvent.press(screen.getByTestId("format-save"));
    });
    const counts = draftRef.current.exercises.map((exercise) => {
      const series = exercise.executionParameters.series;
      return series.kind === "UNIFORM" ? series.count : series.rows.length;
    });
    expect(counts).toEqual([5, 3]);
  });

  it("Superset : l'accroche suit le nombre de mouvements (deux, trois…)", async () => {
    await open("SUPERSET");
    await pick("Squ", "mv-squats");
    await pick("Fen", "mv-fentes");
    expect(screen.getByTestId("format-tagline")).toHaveTextContent(/^Deux exercices/);
  });
});
