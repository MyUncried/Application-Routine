import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Button as SwiftUIButton, Image as SwiftUIImage, Menu } from "@expo/ui/swift-ui";
import { ActionSheetIOS, Alert, StyleSheet, TextInput, View } from "react-native";

import type { EligibleParameter } from "@/domain/planning/levelApplication";
import type { RoutineLevel } from "@/domain/planning/routineLevels";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { NativeSheetTop, SHEET_ACTIONS_TOP_INSET } from "@/shared/ui/SheetFixedTop";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

import { addLevel, deleteLevel, draftOf, setLevelValue, setTracked, type LevelMatrixDraft } from "../levelMatrixDraft";
import type { LevelMatrixInput, RoutineLevelEditor, RoutineLevelService } from "../RoutineLevelService";
import { releaseProgramDraftStructure, releaseRoutineLevelsDraft, routineLevelsDraft, shareProgramDraftStructure, shareRoutineLevelsDraft, type ProgramDraftStructure } from "@/features/programs/programSheetRelay";
import { activeLevelOffset, RoutineLevelsSheet } from "../RoutineLevelsSheet";
import { tableCellStyle, tableCellValueStyle } from "@/features/activities/sheetTable";
import { fieldFocusTokens } from "@/shared/ui/fieldFocus";
import { VALUE_FIELD_HEIGHT, VALUE_FIELD_RADIUS } from "@/shared/ui/valueField";

/**
 * Lot 5, étape 5C — matrice des paliers (Figma PROG 14) et paramètres suivis (PROG 14b) : opérations (ajout, insertion,
 * suppression), lecture seule (référence, paliers passés, actif et passés non supprimables), ▲ ▼, enregistrement à la coche.
 * Jest n'exerce ni la feuille native, ni la roue SwiftUI, ni la feuille d'actions : iPhone.
 */
const ROUTINE = "r-soir";
const level = (id: string, position: number, passValue: number | null): RoutineLevel => ({ id, routineId: ROUTINE, position, name: null, passValue, passUnit: passValue === null ? null : "SESSION" });
const target = (value: number) => ({ kind: "NUMBER", value });
const eligible = (parameterKey: EligibleParameter["parameterKey"], reference: unknown): EligibleParameter => ({
  elementId: "squat",
  elementKind: "EXERCISE",
  elementName: "Squats sautés",
  parameterKey,
  reference,
  mode: "REPETITIONS",
});

function editor(): RoutineLevelEditor {
  // D-708 : chaque palier porte ce qui le déclenche (P1 dès le début, P2 et P3 après 8 séances dans le palier précédent).
  const levels = [level("L1", 1, 0), level("L2", 2, 8), level("L3", 3, 8)];
  return {
    routineId: ROUTINE,
    routineName: "Routine du soir",
    programName: "Rééducation genou",
    hasPhases: false,
    // D-713 : planification de la routine (Réf.) — chaque semaine, lundi, mercredi, vendredi.
    planningReference: { unit: "WEEK", every: 1, weekdays: [1, 3, 5], end: { kind: "UNTIL", date: "2031-03-01" } },
    planningFallback: 1,
    phaseNames: [],
    phaseIds: [],
    levelPhaseIndex: new Map(),
    todayPhaseIndex: null,
    routinePhases: [],
    activeSince: "2030-10-06",
    sessions: [{ sessionId: "s-1", name: "Renforcement du genou", parameters: [eligible("SERIES_COUNT", 3), eligible("TARGET", target(10)), eligible("LOAD", 0), eligible("PAUSE", 60)] }],
    view: {
      state: {
        levels,
        natures: [{ effectiveFrom: "2030-10-01", nature: "SESSIONS" }],
        parameters: [{ id: "p1", routineId: ROUTINE, sessionId: "s-1", elementId: "squat", parameterKey: "TARGET", addedOn: "2030-10-01", lastReference: target(10), position: 1 }],
        values: new Map([
          ["L1", new Map<string, unknown>([["p1", target(10)]])],
          ["L2", new Map<string, unknown>([["p1", target(12)]])],
          ["L3", new Map<string, unknown>([["p1", target(14)]])],
        ]),
        passages: [
          { levelId: "L1", effectiveOn: "2030-10-01", origin: "START", notedAt: "2030-10-01T08:00:00.000Z", reference: null },
          { levelId: "L2", effectiveOn: "2030-10-06", origin: "RULE", notedAt: "2030-10-06T08:00:00.000Z", reference: null },
        ],
      },
      derivation: { passages: [], activeLevelId: "L2" } as unknown as RoutineLevelEditor["view"]["derivation"],
      activeLevel: levels[1]!,
      nature: "SESSIONS",
      pastIds: new Set(["L1"]),
    },
  };
}

/** Hermann, 21/12/2026 (point 4) : Répétition et Jours suivis (« + Paramètre »). */
function planned(tracked = { repetition: true, weekdays: true }): RoutineLevelEditor {
  const base = editor();
  return { ...base, view: { ...base.view, state: { ...base.view.state, planningTracked: tracked } } };
}

let ids = 0;
const newId = () => `new-${(ids += 1)}`;

async function renderSheet(load: () => RoutineLevelEditor = editor, consultation = false, create = false) {
  ids = 0;
  const saveMatrix = jest.fn(async (_routineId: string, _input: LevelMatrixInput, _now: string) => undefined);
  const onClose = jest.fn();
  const service = { editor: jest.fn(async () => load()), saveMatrix } as unknown as RoutineLevelService;
  render(
    <TestSafeAreaProvider>
      <RoutineLevelsSheet service={service} routineId={ROUTINE} today="2030-10-10" now={() => "2030-10-10T09:00:00.000Z"} newId={newId} onClose={onClose} consultation={consultation} create={create} />
    </TestSafeAreaProvider>,
  );
  await act(async () => {
    await Promise.resolve();
  });
  return { saveMatrix, onClose };
}

/** Choisit l'option nommée dans la feuille d'actions (iOS) ou l'alerte (ailleurs). */
function answerActions(label: string | null) {
  jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((options, callback) => {
    callback(label === null ? options.options.length - 1 : options.options.indexOf(label));
  });
  jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    buttons?.find((button) => button.text === label)?.onPress?.();
  });
}

const text = (testID: string) => {
  const node = screen.getByTestId(testID);
  const collect = (value: unknown): string =>
    typeof value === "string" ? value : Array.isArray(value) ? value.map(collect).join("") : value !== null && typeof value === "object" && "props" in value ? collect((value as { props: { children?: unknown } }).props.children) : "";
  return collect(node.props.children);
};

afterEach(() => {
  jest.restoreAllMocks();
});

/** Frappes au clavier dans le champ clavier de KODJO (entrée native `<testID>-input`), une touche à la fois. */
const typeKeys = (testID: string, keys: string) => {
  for (const key of keys) {
    const input = screen.getByTestId(`${testID}-input`);
    fireEvent.changeText(input, `${String(input.props.value ?? "")}${key}`);
  }
};
/** Ouverture : la cellule touchée devient le champ, focalisé (Jest n'émet pas l'événement de `focus()` : il est envoyé ici). */
const open = (cellTestID: string, fieldTestID: string) => {
  fireEvent.press(screen.getByTestId(cellTestID));
  fireEvent(screen.getByTestId(`${fieldTestID}-input`), "focus");
};
const leave = (testID: string) => fireEvent(screen.getByTestId(`${testID}-input`), "blur");

describe("brouillon de la matrice", () => {
  const draft = (): LevelMatrixDraft => draftOf(editor(), "2030-10-10");
  const reference = new Map<string, unknown>([["p1", target(10)]]);

  it("premier palier = référence ; nouveau palier = copie du précédent ; insertion renumérotée", () => {
    const empty: LevelMatrixDraft = { ...draft(), levels: [], values: new Map(), protectedIds: new Set(), pastIds: new Set(), activeId: null };
    const first = addLevel(empty, "N1", null, reference);
    expect(first.values.get("N1")?.get("p1")).toEqual(target(10));
    const inserted = addLevel(draft(), "N2", "L1", reference);
    expect(inserted.levels.map((l) => [l.id, l.position])).toEqual([["L1", 1], ["N2", 2], ["L2", 3], ["L3", 4]]);
    expect(inserted.values.get("N2")?.get("p1")).toEqual(target(10));
  });

  it("actif et passés non supprimables ; valeurs d'un palier passé en lecture seule", () => {
    expect(() => deleteLevel(draft(), "L2")).toThrow();
    expect(() => deleteLevel(draft(), "L1")).toThrow();
    expect(deleteLevel(draft(), "L3").levels.map((l) => l.id)).toEqual(["L1", "L2"]);
    expect(setLevelValue(draft(), "L1", "p1", target(99)).values.get("L1")?.get("p1")).toEqual(target(10));
    expect(setLevelValue(draft(), "L2", "p1", target(13)).values.get("L2")?.get("p1")).toEqual(target(13));
  });

  it("recette du 14/12 : changer une valeur change toutes les valeurs à sa droite, jamais à sa gauche", () => {
    const next = setLevelValue(draft(), "L2", "p1", target(15));
    expect(next.values.get("L1")?.get("p1")).toEqual(target(10));
    expect(next.values.get("L2")?.get("p1")).toEqual(target(15));
    expect(next.values.get("L3")?.get("p1")).toEqual(target(15));
    expect(setLevelValue(next, "L3", "p1", target(16)).values.get("L2")?.get("p1")).toEqual(target(15));
  });

  it("paramètre ajouté : « — » aux paliers passés, référence à l'actif et aux suivants (Q5-5) ; paramètre retiré : quitte tous les paliers", () => {
    const next = setTracked(
      draft(),
      [
        { sessionId: "s-1", elementId: "squat", parameterKey: "TARGET" },
        { sessionId: "s-1", elementId: "squat", parameterKey: "LOAD" },
      ],
      { newId: () => "p2", today: "2030-10-10", reference: () => 0 },
    );
    expect(next.values.get("L1")?.has("p2")).toBe(false);
    expect(next.values.get("L2")?.get("p2")).toBe(0);
    expect(next.values.get("L3")?.get("p2")).toBe(0);
    const removed = setTracked(next, [{ sessionId: "s-1", elementId: "squat", parameterKey: "LOAD" }], { newId, today: "2030-10-10", reference: () => 0 });
    expect(removed.parameters.map((p) => p.id)).toEqual(["p2"]);
    expect(removed.values.get("L3")?.has("p1")).toBe(false);
  });
});

describe("feuille des paliers (PROG 14)", () => {
  it("contexte, colonnes Réf. / P1 / P2 actif / P3, valeurs et ▲ ; passé grisé non modifiable ; référence non modifiable", async () => {
    await renderSheet();
    // Recette du 27/12/2026 (Hermann) : « Retirer la zone de contexte, le nom de la routine et le texte de synthèse. […] Appliquer le
    // même dégradé de couleur que l'écran "Planifier un parcours". » ; croix et coche abaissées (marge haute 16 = 11 + (48 − 38) / 2).
    // [Nom « Routine du soir » et synthèse « Rééducation genou · palier 2 actif depuis le 6 oct. » dans la zone de contexte — remplacé.]
    expect(screen.queryByTestId("routine-levels-name")).toBeNull();
    expect(screen.queryByTestId("routine-levels-subtitle")).toBeNull();
    expect(screen.queryByText("Routine du soir")).toBeNull();
    expect(screen.queryByTestId("screen-context-band")).toBeNull();
    expect(screen.getByTestId("sheet-gradient-host")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("screen-header").props.style).paddingTop).toBe(11);
    expect(screen.getByText("Réf.")).toBeTruthy();
    // Palier actif : astérisque à côté de son titre, légende (Hermann, 14/12/2026).
    expect(text("levels-header-2")).toBe("P2 *");
    expect(text("levels-header-3")).toBe("P3");
    expect(screen.getByText(/^\* Palier actif/)).toBeTruthy();
    expect(screen.queryByText("actif")).toBeNull();
    expect(screen.getByText("Squats sautés")).toBeTruthy();
    expect(screen.getByText("Objectif (rép.)")).toBeTruthy();
    expect(text("levels-cell-p1-ref")).toBe("10");
    expect(text("levels-cell-p1-1")).toBe("10");
    expect(text("levels-cell-p1-2")).toBe("12 ▲");
    expect(text("levels-cell-p1-3")).toBe("14 ▲");
    expect(screen.getByTestId("levels-cell-p1-ref").props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByTestId("levels-cell-p1-1").props.accessibilityState?.disabled).toBe(true);
    // Recette du 19/12/2026 : cellule modifiable = champ clavier toujours monté, valeur affichée au repos par-dessus.
    expect(screen.getByTestId("levels-cell-p1-2").props.accessibilityState?.disabled).not.toBe(true);
    expect(screen.getByTestId("levels-input-p1-2")).toBeTruthy();
    // Déclenchement (D-708) : Réf. « — », P1 « 0 séance », le dernier palier porte aussi le sien. [« Jusqu’à la fin » — remplacé.]
    expect([text("levels-pass-ref"), text("levels-pass-1"), text("levels-pass-2"), text("levels-pass-3")]).toEqual(["—", "0\nséance", "8\nséances", "8\nséances"]);
    // Puce dessinée sous le menu natif, masquée à l'accessibilité (le menu porte le nom accessible).
    expect(screen.getByText("Après N séances", { includeHiddenElements: true })).toBeTruthy();
  });

  it("« + Ajouter un palier » copie le précédent ; suppression d'un palier futur ; l'actif ne propose pas la suppression", async () => {
    await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(text("levels-cell-p1-4")).toBe("14");
    answerActions("Supprimer le palier");
    fireEvent.press(screen.getByTestId("levels-header-4"));
    expect(screen.queryByTestId("levels-column-4")).toBeNull();
    const shown = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(() => undefined);
    const alerted = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    fireEvent.press(screen.getByTestId("levels-header-2"));
    const labels = shown.mock.calls.at(-1)?.[0].options ?? (alerted.mock.calls.at(-1)?.[2] ?? []).map((button) => button.text);
    expect(labels).toContain("Insérer un palier après");
    expect(labels).not.toContain("Supprimer le palier");
  });

  it("« + Paramètre » : paramètres suivis groupés par élément, coche ; la charge ajoutée est « — » au palier passé", async () => {
    await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    expect(screen.getByText("Paramètres suivis")).toBeTruthy();
    expect(screen.getByText("Renforcement du genou")).toBeTruthy();
    fireEvent.press(screen.getByTestId("tracked-element-s-1|squat"));
    expect(screen.getByTestId("tracked-parameter-s-1|squat|TARGET").props.accessibilityState?.checked).toBe(true);
    fireEvent.press(screen.getByTestId("tracked-parameter-s-1|squat|LOAD"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(screen.getByText("Charge")).toBeTruthy();
    expect(text("levels-cell-new-1-ref")).toBe("Sans");
    expect(text("levels-cell-new-1-1")).toBe("—");
    expect(text("levels-cell-new-1-2")).toBe("Sans");
  });

  it("la coche enregistre la matrice (point d'écriture) puis ferme", async () => {
    const { saveMatrix, onClose } = await renderSheet();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    expect(saveMatrix).toHaveBeenCalledTimes(1);
    const input = saveMatrix.mock.calls[0]![1];
    expect(input.levels.map((l) => l.id)).toEqual(["L1", "L2", "L3"]);
    expect(input.nature).toBe("SESSIONS");
    expect(onClose).toHaveBeenCalled();
  });
});

/**
 * Recette du 15/12/2026 (Hermann : « Les colonnes du tableau des critères de palier ne sont plus synchronisées avec les paliers eux
 * mêmes. Il faut les synchroniser de nouveau (nombre, déplacement de colonnes, valeur des critères) ») : la bande « Passage après »
 * suit le défilement des paliers, à travers les rendus (palier ajouté, valeur saisie) et quand des paliers sont retirés.
 */
describe("feuille des paliers — passage synchronisé avec les colonnes (recette du 15/12)", () => {
  const followX = () => {
    const band = screen.getByTestId("routine-levels-pass-follow").findAll((node) => typeof node.type === "string" && StyleSheet.flatten(node.props.style)?.transform !== undefined)[0]!;
    const transform = StyleSheet.flatten(band.props.style).transform as { translateX?: number }[];
    return transform[0]!.translateX;
  };
  const scrollTo = (x: number) => fireEvent.scroll(screen.getByTestId("routine-levels-columns"), { nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: 600, height: 100 }, layoutMeasurement: { width: 180, height: 100 } } });

  it("décalage gardé après un palier ajouté et une valeur saisie ; ramené dans les bornes quand des paliers sont retirés", async () => {
    await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    act(() => scrollTo(120));
    expect(followX()).toBe(-120);
    // Nouveau rendu (palier ajouté, passage saisi) : la bande reste alignée sur le tableau.
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(followX()).toBe(-120);
    open("levels-pass-4", "levels-pass-input-4");
    typeKeys("levels-pass-input-4", "5");
    leave("levels-pass-input-4");
    expect(followX()).toBe(-120);
    // Paliers retirés : il n'en reste que 4 (une colonne de 60 au-delà des 3 visibles) — décalage ramené à 60, tableau compris.
    answerActions("Supprimer le palier");
    fireEvent.press(screen.getByTestId("levels-header-6"));
    fireEvent.press(screen.getByTestId("levels-header-5"));
    fireEvent(screen.getByTestId("routine-levels-columns"), "contentSizeChange", 240, 100);
    expect(followX()).toBe(-60);
  });

  it("Hermann, 19/12/2026 : triangle vers la droite tant qu'un palier est caché, inversé avant la première colonne visible à la fin", async () => {
    await renderSheet();
    const hidden = { includeHiddenElements: true };
    expect(screen.queryByTestId("routine-levels-more", hidden)).toBeNull();
    expect(screen.queryByTestId("routine-levels-more-before", hidden)).toBeNull();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(screen.getByTestId("routine-levels-more", hidden)).toBeTruthy();
    expect(screen.queryByTestId("routine-levels-more-before", hidden)).toBeNull();
    // 4 paliers de 60, 3 visibles : au bout du défilement (60), le triangle passe à gauche, inversé.
    act(() => scrollTo(60));
    expect(screen.queryByTestId("routine-levels-more", hidden)).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("routine-levels-more-before", hidden).props.style).borderRightWidth).toBe(8);
    act(() => scrollTo(0));
    expect(screen.getByTestId("routine-levels-more", hidden)).toBeTruthy();
  });
});

describe("feuille des paliers — recette du 14/12", () => {
  it("référence figée hors du défilement, paliers dans le défilement ; cadre du passage distinct, sous le tableau ; « actif » hors de la cellule", async () => {
    await renderSheet();
    const columns = screen.getByTestId("routine-levels-columns");
    expect(screen.getByTestId("levels-column-ref")).toBeTruthy();
    expect(() => within(columns).getByTestId("levels-column-ref")).toThrow();
    expect(within(columns).getByTestId("levels-column-1")).toBeTruthy();
    expect(within(columns).getByTestId("levels-column-3")).toBeTruthy();
    const matrix = screen.getByTestId("routine-levels-matrix");
    const passCard = screen.getByTestId("routine-levels-pass-card");
    expect(() => within(matrix).getByTestId("routine-levels-nature")).toThrow();
    expect(within(passCard).getByTestId("routine-levels-nature")).toBeTruthy();
    expect(within(passCard).getByTestId("levels-pass-2")).toBeTruthy();
    // Le tableau d'abord, le cadre du passage ensuite.
    expect(screen.getAllByTestId(/^routine-levels-(matrix|pass-card)$/).map((node) => node.props.testID)).toEqual(["routine-levels-matrix", "routine-levels-pass-card"]);
    // [« actif » au-dessus du tableau — remplacé le 14/12/2026 par l'astérisque du titre.]
    expect(screen.queryByTestId("routine-levels-active-strip")).toBeNull();
    expect(within(screen.getByTestId("levels-header-2")).getByTestId("levels-active-mark")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByText(/Paliers déclenchés/).props.style).fontSize).toBe(13);
  });

  it("photo de l'exercice dans le gabarit ; gabarit vide sans média", async () => {
    await renderSheet();
    expect(screen.getByTestId("levels-photo-s-1|squat-empty")).toBeTruthy();
    screen.unmount();
    const withPhoto = (): RoutineLevelEditor => {
      const base = editor();
      const photo = { uri: "media/squat.jpg", isVideo: false, view: null };
      return { ...base, sessions: base.sessions.map((session) => ({ ...session, parameters: session.parameters.map((parameter) => ({ ...parameter, photo })) })) };
    };
    await renderSheet(withPhoto);
    expect(screen.queryByTestId("levels-photo-s-1|squat-empty")).toBeNull();
  });
});

describe("feuille des paliers — saisie au clavier (Hermann, 14/12/2026)", () => {
  it("toucher une valeur ouvre le clavier dans la cellule ; la valeur saisie s'applique en quittant, reportée à droite ; une saisie invalide ne change rien", async () => {
    await renderSheet();
    open("levels-cell-p1-2", "levels-input-p1-2");
    const input = screen.getByTestId("levels-input-p1-2-input");
    expect(input.props.keyboardType).toBe("number-pad");
    expect(input.props.value).toBe("12");
    expect(screen.queryByTestId("routine-levels-wheel-popover")).toBeNull();
    typeKeys("levels-input-p1-2", "16");
    leave("levels-input-p1-2");
    expect(screen.getByTestId("levels-input-p1-2").props.accessibilityState?.selected).toBe(false);
    expect(text("levels-cell-p1-2")).toBe("16 ▲");
    expect(text("levels-cell-p1-3")).toBe("16");
    open("levels-cell-p1-3", "levels-input-p1-3");
    typeKeys("levels-input-p1-3", "x");
    leave("levels-input-p1-3");
    expect(text("levels-cell-p1-3")).toBe("16");
  });

  it("la coche, clavier ouvert, enregistre la valeur en cours de saisie", async () => {
    const { saveMatrix } = await renderSheet();
    open("levels-cell-p1-3", "levels-input-p1-3");
    typeKeys("levels-input-p1-3", "20");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    const input = saveMatrix.mock.calls.at(-1)?.[1];
    const values = input?.values as unknown;
    expect(JSON.stringify(values, (_key, value: unknown) => (value instanceof Map ? Object.fromEntries(value) : value))).toContain('"L3":{"p1":{"kind":"NUMBER","value":20}}');
  });
});

describe("feuille des paliers — niveau du mouvement (C46 ; Hermann, 14/12/2026)", () => {
  const family = [
    { id: "m-1", name: "Squat assisté", rank: 1 },
    { id: "m-2", name: "Squat", rank: 2 },
    { id: "m-3", name: "Squat sauté", rank: 3 },
  ];
  const withLevel = (): RoutineLevelEditor => {
    const base = editor();
    const movement: EligibleParameter = { ...eligible("SERIES_COUNT", 3), parameterKey: "MOVEMENT", reference: "m-1", movementLevels: family };
    const tracked = { id: "pm", routineId: ROUTINE, sessionId: "s-1", elementId: "squat", parameterKey: "MOVEMENT" as const, addedOn: "2030-10-01", lastReference: "m-1", position: 2 };
    const values = new Map(base.view.state.values);
    values.set("L1", new Map(values.get("L1")).set("pm", "m-1"));
    values.set("L2", new Map(values.get("L2")).set("pm", "m-1"));
    values.set("L3", new Map(values.get("L3")).set("pm", "m-2"));
    return {
      ...base,
      sessions: base.sessions.map((session) => ({ ...session, parameters: [movement, ...session.parameters] })),
      view: { ...base.view, state: { ...base.view.state, parameters: [...base.view.state.parameters, tracked], values } },
    };
  };

  it("ligne « Niveau » : rang dans la famille, ▲ vers un niveau plus difficile ; la feuille d'actions propose les niveaux, reportés à droite", async () => {
    await renderSheet(withLevel);
    expect(screen.getByText("Niveau")).toBeTruthy();
    expect(text("levels-cell-pm-ref")).toBe("Niv. 1");
    expect(text("levels-cell-pm-2")).toBe("Niv. 1");
    expect(text("levels-cell-pm-3")).toBe("Niv. 2 ▲");
    const shown = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation((options, callback) => callback(options.options.indexOf("Niveau 3 · Squat sauté")));
    jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => buttons?.find((button) => button.text === "Niveau 3 · Squat sauté")?.onPress?.());
    fireEvent.press(screen.getByTestId("levels-cell-pm-2"));
    if (shown.mock.calls.length > 0) expect(shown.mock.calls.at(-1)?.[0].options).toEqual(["Niveau 1 · Squat assisté", "Niveau 2 · Squat", "Niveau 3 · Squat sauté", "Annuler"]);
    expect(screen.queryByTestId("levels-input-pm-2")).toBeNull();
    expect(text("levels-cell-pm-2")).toBe("Niv. 3 ▲");
    expect(text("levels-cell-pm-3")).toBe("Niv. 3");
  });
});

describe("feuille des paliers — ligne du passage (Hermann, 14/12/2026)", () => {
  const withNature = (nature: "MANUAL" | "DURATION" | "PHASE_TRANSITION", patch: Partial<RoutineLevelEditor> = {}) => (): RoutineLevelEditor => {
    const base = editor();
    const levels = base.view.state.levels.map((item) => (nature === "DURATION" && item.passValue !== null ? { ...item, passUnit: "DAY" as const } : item));
    return { ...base, ...patch, view: { ...base.view, nature, state: { ...base.view.state, levels, natures: [{ effectiveFrom: "2030-10-01", nature }] } } };
  };

  it("D-708 (18/12/2026) : « Déclenchement » dans tous les modes ; manuel « Manuel » non modifiable ; palier actif déjà déclenché, non modifiable", async () => {
    await renderSheet();
    expect(within(screen.getByTestId("routine-levels-pass-row")).getByText("Déclenchement")).toBeTruthy();
    expect(screen.queryByText("Durée du palier")).toBeNull();
    fireEvent.press(screen.getByTestId("levels-pass-2"));
    expect(screen.queryByTestId("levels-pass-input-2")).toBeNull();
    screen.unmount();
    await renderSheet(withNature("DURATION"));
    expect([text("levels-pass-1"), text("levels-pass-2"), text("levels-pass-3")]).toEqual(["0\njour", "8\njours", "8\njours"]);
    screen.unmount();
    await renderSheet(withNature("MANUAL"));
    expect(within(screen.getByTestId("routine-levels-pass-row")).getByText("Déclenchement")).toBeTruthy();
    expect([text("levels-pass-ref"), text("levels-pass-1"), text("levels-pass-2"), text("levels-pass-3")]).toEqual(["—", "Manuel", "Manuel", "Manuel"]);
    fireEvent.press(screen.getByTestId("levels-pass-3"));
    expect(screen.queryByTestId("levels-pass-input-3")).toBeNull();
  });

  it("D-708 : référence en cours — P1 réglable dès 0, les suivants dès 1 ; dernier palier modifiable ; P1 créé à 0", async () => {
    const reference = (): RoutineLevelEditor => {
      const base = editor();
      return { ...base, activeSince: null, view: { ...base.view, state: { ...base.view.state, passages: [] }, derivation: { passages: [], activeLevelId: null } as unknown as RoutineLevelEditor["view"]["derivation"], activeLevel: null, pastIds: new Set() } };
    };
    const { saveMatrix } = await renderSheet(reference);
    open("levels-pass-1", "levels-pass-input-1");
    typeKeys("levels-pass-input-1", "8");
    leave("levels-pass-input-1");
    expect(text("levels-pass-1")).toBe("8\nséances");
    open("levels-pass-1", "levels-pass-input-1");
    typeKeys("levels-pass-input-1", "0");
    leave("levels-pass-input-1");
    expect(text("levels-pass-1")).toBe("0\nséance");
    open("levels-pass-3", "levels-pass-input-3");
    typeKeys("levels-pass-input-3", "0");
    leave("levels-pass-input-3");
    expect(text("levels-pass-3")).toBe("8\nséances");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix.mock.calls.at(-1)?.[1].levels.map((item) => item.passValue)).toEqual([0, 8, 8]);
    screen.unmount();
    const empty = (): RoutineLevelEditor => {
      const base = reference();
      return { ...base, view: { ...base.view, state: { ...base.view.state, levels: [], values: new Map() } } };
    };
    await renderSheet(empty);
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(text("levels-pass-1")).toBe("0\nséance");
  });

  it("16/12/2026 : « Paliers déclenchés » en menu déroulant natif sous la puce (sans Annuler, fermé en touchant ailleurs) ; coche sur le choix actuel", async () => {
    const actions = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(() => undefined);
    await renderSheet(withNature("MANUAL"));
    const menu = screen.UNSAFE_getByType(Menu);
    expect(within(screen.getByTestId("routine-levels-nature-row")).UNSAFE_getByType(Menu)).toBe(menu);
    const buttons = menu.findAll((node) => node.type === SwiftUIButton);
    expect(buttons.map((button) => button.props.testID)).toEqual(["routine-levels-nature-MANUAL", "routine-levels-nature-DURATION", "routine-levels-nature-SESSIONS"]);
    expect(buttons[0]!.findAll((node) => node.type === SwiftUIImage)).toHaveLength(1);
    expect(buttons[2]!.findAll((node) => node.type === SwiftUIImage)).toHaveLength(0);
    act(() => buttons[2]!.props.onPress());
    expect(actions).not.toHaveBeenCalled();
    expect(screen.getByTestId("routine-levels-nature-row")).toHaveTextContent(/Après N séances/);
    expect(screen.getByText("Déclenchement")).toBeTruthy();
  });

  it("valeur de passage au clavier, sans roue ; enregistrée par la coche", async () => {
    const { saveMatrix } = await renderSheet();
    open("levels-pass-3", "levels-pass-input-3");
    expect(screen.queryByTestId("routine-levels-wheel-popover")).toBeNull();
    const input = screen.getByTestId("levels-pass-input-3-input");
    expect(input.props.keyboardType).toBe("number-pad");
    expect(input.props.value).toBe("8");
    typeKeys("levels-pass-input-3", "12");
    leave("levels-pass-input-3");
    expect(text("levels-pass-3")).toBe("12\nséances");
    open("levels-pass-3", "levels-pass-input-3");
    typeKeys("levels-pass-input-3", "0");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    // Saisie invalide (0 hors P1, D-708) : valeur inchangée.
    expect(saveMatrix.mock.calls.at(-1)?.[1].levels.find((item) => item.id === "L3")?.passValue).toBe(12);
  });

  it("16/12/2026 : champ clavier de KODJO — aucune sélection native (curseur masqué, sans menu), la première frappe remplace ; barre du clavier « Fermer »", async () => {
    await renderSheet();
    fireEvent.press(screen.getByTestId("levels-cell-p1-2"));
    const input = screen.getByTestId("levels-input-p1-2-input");
    expect(input.props.caretHidden).toBe(true);
    expect(input.props.contextMenuHidden).toBe(true);
    expect(input.props.selectTextOnFocus).toBe(false);
    expect(input.props.selection).toBeUndefined();
    fireEvent(input, "focus");
    expect(screen.getByTestId("levels-input-p1-2-value")).toHaveTextContent("12");
    typeKeys("levels-input-p1-2", "9");
    expect(screen.getByTestId("levels-input-p1-2-value")).toHaveTextContent("9");
    // « Fermer » applique la saisie et ferme le champ.
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-close"));
    // Champ toujours monté (19/12/2026) : la cellule revient au repos (valeur affichée par-dessus, identifiant de la cellule).
    expect(text("levels-cell-p1-2")).toBe("9 ▼");
  });

  it("16/12/2026 : focus standard de KODJO (modale « Paramètres d'exécution ») — gabarit et texte des cellules, liseré fin, agrandissement", async () => {
    await renderSheet();
    open("levels-cell-p1-2", "levels-input-p1-2");
    const field = screen.getByTestId("levels-input-p1-2");
    const style = StyleSheet.flatten(field.props.style);
    // Recette du 19/12/2026 (Hermann : « la taille du focus n'est pas conforme ») : gabarit de la cellule des tableaux des Formats
    // (hauteur 24, rayon 10, largeur ajustée, retrait de 12), valeur sur une ligne. [Gabarit des tableaux de la modale — remplacé.]
    expect(style).toMatchObject({ minHeight: VALUE_FIELD_HEIGHT, borderRadius: VALUE_FIELD_RADIUS, width: "auto", paddingHorizontal: 12, flexShrink: 0, backgroundColor: fieldFocusTokens.surface });
    expect(style.transform).toBeDefined();
    expect(StyleSheet.flatten(screen.getByTestId("levels-input-p1-2-value").props.style)).toMatchObject(StyleSheet.flatten(tableCellValueStyle));
    expect(StyleSheet.flatten(screen.getByTestId("levels-input-p1-2-focus-frame").props.style)).toMatchObject({ borderWidth: fieldFocusTokens.frameWidth, borderColor: fieldFocusTokens.frameColor });
  });

  it("constat b (18 et 19/12/2026) : Précédent / Suivant dans la colonne d'un palier, puis la colonne suivante ; champ suivant préparé et focalisé dans le toucher même (clavier ouvert) ; la saisie s'applique en passant", async () => {
    await renderSheet();
    // Traces iPhone du 19/12/2026 : la bande horizontale des paliers ne doit pas capter les touchers de la barre du clavier.
    expect(screen.getByTestId("routine-levels-columns").props.keyboardShouldPersistTaps).toBe("handled");
    open("levels-cell-p1-2", "levels-input-p1-2");
    typeKeys("levels-input-p1-2", "15");
    // P2 (actif) : sa seule ligne modifiable est le paramètre ; le champ suivant (première ligne de P3) est déjà monté, invisible.
    const prepared = screen.getByTestId("levels-input-p1-3-input");
    const instance = screen.UNSAFE_getAllByType(TextInput).find((node) => node.props.testID === "levels-input-p1-3-input")!.instance as { focus: () => void };
    const focus = jest.spyOn(instance, "focus");
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-next"));
    // Focus donné dans le toucher même, au même champ (pas de remontage) ; le champ quitté reste monté (préparé pour Précédent).
    expect(focus).toHaveBeenCalled();
    expect(screen.getByTestId("levels-input-p1-3-input")).toBe(prepared);
    expect(screen.getByTestId("levels-input-p1-2")).toBeTruthy();
    fireEvent(screen.getByTestId("levels-input-p1-3-input"), "focus");
    fireEvent(screen.getByTestId("levels-input-p1-2-input"), "blur");
    expect(text("levels-cell-p1-2")).toBe("15 ▲");
    // Dernière ligne de P3 : le déclenchement.
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-next"));
    expect(screen.getByTestId("levels-pass-input-3")).toBeTruthy();
    fireEvent(screen.getByTestId("levels-pass-input-3-input"), "focus");
    fireEvent(screen.getByTestId("levels-input-p1-3-input"), "blur");
    fireEvent.press(screen.getByTestId("execution-sheet-keyboard-previous"));
    expect(screen.getByTestId("levels-input-p1-3")).toBeTruthy();
  });

  it("16/12/2026 : passage en durée — roue nombre puis « jours | sem. », comme avant le 14/12 ; appliquée à la fermeture", async () => {
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
    });
    const { saveMatrix } = await renderSheet(withNature("DURATION"));
    fireEvent.press(screen.getByTestId("levels-pass-3"));
    expect(screen.queryByTestId("levels-pass-input-3")).toBeNull();
    const columns = () =>
      screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && node.props.columns.length > 0)[0]!.props.columns as {
        testID: string;
        format?: (value: number) => string;
        onChange: (value: number) => void;
      }[];
    expect(columns().map((column) => column.testID)).toEqual(["levels-pass-wheel", "levels-pass-unit-wheel"]);
    // D-708 : de 1 à 52 hors P1.
    expect([(columns()[0] as unknown as { values: number[] }).values[0], (columns()[0] as unknown as { values: number[] }).values.at(-1)]).toEqual([1, 52]);
    expect([0, 1].map((value) => columns()[1]!.format!(value))).toEqual(["jours", "sem."]);
    act(() => columns()[0]!.onChange(3));
    act(() => columns()[1]!.onChange(1));
    // Fermeture du popover (toucher en dehors).
    act(() => screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && node.props.columns.length > 0)[0]!.props.onDismiss());
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix.mock.calls.at(-1)?.[1].levels.find((item) => item.id === "L3")).toMatchObject({ passValue: 3, passUnit: "WEEK" });
  });

  it("D-705 Par phase (18/12/2026) : paliers à venir sans phase, coche grisée ; roulette jusqu'à la dernière phase ; suivants vidés ; ajout grisé faute de phase", async () => {
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
    });
    // La routine traverse Mobilité, Marche, Course, Retour ; P1 (passé) en Mobilité, P2 (actif) en Marche, P3 sans phase enregistrée.
    const phased = withNature("PHASE_TRANSITION", { hasPhases: true, phaseNames: ["Mobilité", "Marche", "Course", "Retour"], phaseIds: ["m", "k", "c", "r"], levelPhaseIndex: new Map([["L1", 0], ["L2", 1]]), todayPhaseIndex: 1, routinePhases: [0, 1, 2, 3] });
    const { saveMatrix } = await renderSheet(phased);
    // D-708 : intitulé « Déclenchement » aussi en Par phase. [« Phase » — remplacé.]
    expect(within(screen.getByTestId("routine-levels-pass-row")).getByText("Déclenchement")).toBeTruthy();
    // Paliers commencés : la phase où ils ont commencé ; palier à venir : aucune phase pré-renseignée, coche grisée.
    expect([text("levels-pass-1"), text("levels-pass-2"), text("levels-pass-3"), text("levels-pass-ref")]).toEqual(["Mobilité", "Marche", "—", "—"]);
    expect(StyleSheet.flatten(screen.getByText("Marche").props.style).fontSize).toBe(10);
    const validate = () => screen.getByTestId("screen-header-validate").props.accessibilityState;
    expect(validate()).toMatchObject({ disabled: true });
    // Palier actif : déjà commencé, sans roulette.
    fireEvent.press(screen.getByTestId("levels-pass-2"));
    expect(screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && node.props.columns.length > 0)).toHaveLength(0);
    // P3 : phases après Marche (Course, Retour).
    fireEvent.press(screen.getByTestId("levels-pass-3"));
    const wheel = () => screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && node.props.columns.length > 0)[0]!.props;
    const column = () => (wheel().columns as { testID: string; values: number[]; format: (value: number) => string; onChange: (value: number) => void }[])[0]!;
    expect(column().testID).toBe("levels-phase-wheel");
    expect(column().values.map((value) => column().format(value))).toEqual(["Course", "Retour"]);
    act(() => column().onChange(3));
    act(() => wheel().onDismiss());
    expect(text("levels-pass-3")).toBe("Retour");
    expect(validate()).toMatchObject({ disabled: false });
    // Plus de phase après Retour : « + Ajouter un palier » grisé et message.
    expect(screen.getByTestId("routine-levels-add-level").props.accessibilityState).toMatchObject({ disabled: true });
    expect(text("routine-levels-no-phase")).toBe("Plus de phase disponible avant la fin de la routine");
    expect(screen.queryByTestId("routine-levels-unreached")).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix.mock.calls.at(-1)?.[1].levels.map((item) => [item.id, item.startPhaseId])).toEqual([["L1", "m"], ["L2", "k"], ["L3", "r"]]);
    // P3 sur Course : ajout possible ; P4 ajouté sans phase (coche grisée), roulette : Retour.
    fireEvent.press(screen.getByTestId("levels-pass-3"));
    act(() => column().onChange(2));
    act(() => wheel().onDismiss());
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(text("levels-pass-4")).toBe("—");
    expect(validate()).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId("levels-pass-4"));
    expect(column().values.map((value) => column().format(value))).toEqual(["Retour"]);
    act(() => wheel().onDismiss());
    expect(text("levels-pass-4")).toBe("Retour");
    // P3 repassé sur Retour (au-delà de P4) : P4 perd sa phase.
    fireEvent.press(screen.getByTestId("levels-pass-3"));
    expect(column().values.map((value) => column().format(value))).toEqual(["Course", "Retour"]);
    act(() => column().onChange(3));
    act(() => wheel().onDismiss());
    // Constat i (18/12/2026) : P4 n'a plus de phase attribuable — « Non atteint », grisé, message de D-705, coche active.
    // [« — », coche grisée — remplacé.]
    expect([text("levels-pass-3"), text("levels-pass-4")]).toEqual(["Retour", "Non atteint"]);
    expect(text("routine-levels-unreached")).toBe("La routine se termine avant P4 : supprime un palier ou prolonge la routine.");
  });

  it("constat i (18/12/2026) : palier sans phase attribuable — « Non atteint », grisé, message, coche active", async () => {
    // La routine traverse Mobilité et Marche seulement ; P2 (actif) en Marche ; P3 sans phase et sans phase restante.
    const phased = withNature("PHASE_TRANSITION", { hasPhases: true, phaseNames: ["Mobilité", "Marche", "Course"], phaseIds: ["m", "k", "c"], levelPhaseIndex: new Map([["L1", 0], ["L2", 1]]), todayPhaseIndex: 1, routinePhases: [0, 1] });
    await renderSheet(phased);
    expect(text("levels-pass-3")).toBe("Non atteint");
    expect(text("routine-levels-unreached")).toBe("La routine se termine avant P3 : supprime un palier ou prolonge la routine.");
    expect(screen.getByTestId("screen-header-validate").props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("Hermann, 18/12/2026 : ouverte depuis le programme en cours de modification, la roulette prend les noms des phases du brouillon", async () => {
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(100, 300, 40, 32);
    });
    shareProgramDraftStructure({
      programId: "prog",
      period: { start: "2030-08-01", end: "2030-09-30" },
      calendar: { start: "2030-08-01", end: "2030-09-30", phases: [] } as unknown as ProgramDraftStructure["calendar"],
      phases: [
        { id: "m", name: "Mobilité", periods: 1, adjustDays: 0 },
        { id: "k", name: "Marche rapide", periods: 1, adjustDays: 0 },
        { id: "c", name: "Course", periods: 1, adjustDays: 0 },
        { id: "r", name: "Retour", periods: 1, adjustDays: 0 },
      ],
    });
    const phased = withNature("PHASE_TRANSITION", { programId: "prog", hasPhases: true, phaseNames: ["Mobilité", "Marche", "Course", "Retour"], phaseIds: ["m", "k", "c", "r"], levelPhaseIndex: new Map([["L1", 0], ["L2", 1]]), todayPhaseIndex: 1, routinePhases: [0, 1, 2, 3] });
    await renderSheet(phased);
    expect(text("levels-pass-2")).toBe("Marche rapide");
    releaseProgramDraftStructure("prog");
  });

  // [D-705 : phase supprimée ensuite, colonne « Non atteint » et aucun ajout — remplacé le 19/12/2026 (Hermann : « ok pour A »).]
  it("Hermann, 19/12/2026 (« ok pour A ») : phase supprimée du programme, palier sans phase (« — », à choisir) ; ajout possible", async () => {
    const base = withNature("PHASE_TRANSITION", { hasPhases: true, phaseNames: ["Mobilité", "Marche", "Course", "Phase 4"], phaseIds: ["m", "k", "c", "nouvelle"], levelPhaseIndex: new Map([["L1", 0], ["L2", 1]]), todayPhaseIndex: 1, routinePhases: [0, 1, 2, 3] })();
    const levels = base.view.state.levels.map((item, index) => ({ ...item, startPhaseId: ["m", "k", "supprimée"][index]! }));
    await renderSheet(() => ({ ...base, view: { ...base.view, state: { ...base.view.state, levels } } }));
    expect(text("levels-pass-3")).toBe("—");
    expect(screen.queryByTestId("routine-levels-unreached")).toBeNull();
    expect(screen.getByTestId("routine-levels-add-level").props.accessibilityState).toMatchObject({ disabled: false });
    // Palier à venir sans phase : la coche reste grisée tant que sa phase n'est pas choisie (règle du 18/12/2026).
    expect(screen.getByTestId("screen-header-validate").props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe("constat e (18/12/2026) — tableau défilé vers le palier actif à l'ouverture", () => {
  // Colonnes de 80, trois visibles (240) ; six paliers : décalage maximal 240.
  const ids = ["L1", "L2", "L3", "L4", "L5", "L6"];
  it("aucun palier après : dernière colonne ; un après : avant-dernière ; deux ou plus : première à droite de Réf", () => {
    expect(activeLevelOffset(ids, "L6", 80, 240, 240)).toBe(240);
    expect(activeLevelOffset(ids, "L5", 80, 240, 240)).toBe(240);
    expect(activeLevelOffset(ids, "L3", 80, 240, 240)).toBe(160);
    expect(activeLevelOffset(ids, "L1", 80, 240, 240)).toBe(0);
    expect(activeLevelOffset(["L1", "L2", "L3", "L4"], "L3", 80, 240, 80)).toBe(80);
    expect(activeLevelOffset(ids, null, 80, 240, 240)).toBe(0);
  });
});

describe("test 756 suite (26/12/2026) — routine terminée : Paliers en consultation seule", () => {
  it("ni « + Paramètre », ni « + Ajouter un palier », ni coche ; en-têtes des paliers inactifs ; la croix ferme", async () => {
    const { saveMatrix, onClose } = await renderSheet(editor, true);
    expect(screen.queryByTestId("routine-levels-add-parameter")).toBeNull();
    expect(screen.queryByTestId("routine-levels-add-level")).toBeNull();
    expect(screen.queryByTestId("screen-header-validate")).toBeNull();
    expect(screen.getByTestId("levels-header-1").props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(screen.getByLabelText("Annuler"));
    expect(onClose).toHaveBeenCalled();
    expect(saveMatrix).not.toHaveBeenCalled();
  });
});

describe("constats g et h (18/12/2026) — écran Paliers ouvert depuis la planification", () => {
  const routine = { id: ROUTINE, name: "Genou", startDate: "2030-10-20", time: "08:00", repetition: null, entries: [], exclusions: [], reminderMinutes: null, programId: "prog", createdAt: "", updatedAt: "" };
  afterEach(() => releaseRoutineLevelsDraft());

  it("g : la routine réglée dans la planification, même non validée, est transmise au service", async () => {
    shareRoutineLevelsDraft(routine, false);
    const editorSpy = jest.fn(async () => editor());
    const service = { editor: editorSpy, saveMatrix: jest.fn() } as unknown as RoutineLevelService;
    render(
      <TestSafeAreaProvider>
        <RoutineLevelsSheet service={service} routineId={ROUTINE} today="2030-10-10" now={() => "2030-10-10T09:00:00.000Z"} newId={newId} onClose={jest.fn()} />
      </TestSafeAreaProvider>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect((editorSpy.mock.calls[0] as unknown[])[3]).toEqual(routine);
  });

  it("h : nouvelle routine — la coche garde les paliers en attente, sans écriture", async () => {
    shareRoutineLevelsDraft(routine, true);
    const { saveMatrix, onClose } = await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(routineLevelsDraft(ROUTINE)?.pending?.levels).toHaveLength(4);
  });

  // D-716 (Hermann, 26/12/2026) : « La coche d'une fenêtre imbriquée n'écrit rien : elle valide dans la fenêtre qui l'a ouverte ».
  it("D-716 : routine enregistrée — la coche garde les paliers en attente de la planification, sans écriture", async () => {
    shareRoutineLevelsDraft(routine, false);
    const { saveMatrix, onClose } = await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(routineLevelsDraft(ROUTINE)?.pending?.levels).toHaveLength(4);
  });

  it("D-716 : ouverte hors de la planification (carte de routine) — la coche enregistre, comme avant", async () => {
    const { saveMatrix } = await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    expect(saveMatrix).toHaveBeenCalledTimes(1);
  });
});

describe("D-709 / constat f (18/12/2026) — déclenchement figé des paliers passés et actif", () => {
  const changed = (levels?: RoutineLevel[]) => (): RoutineLevelEditor => {
    const base = editor();
    const shown = levels ?? base.view.state.levels.map((item) => (item.id === "L3" ? { ...item, passValue: 2, passUnit: "WEEK" as const } : item));
    return {
      ...base,
      levelTriggerNature: new Map([["L1", "SESSIONS"], ["L2", "SESSIONS"]]),
      view: { ...base.view, nature: "DURATION", state: { ...base.view.state, levels: shown, natures: [{ effectiveFrom: "2030-10-01", nature: "SESSIONS" }, { effectiveFrom: "2030-10-08", nature: "DURATION" }] } },
    };
  };

  it("paliers passé et actif affichés dans le mode qui les a déclenchés, grisés ; palier à venir dans le mode choisi", async () => {
    await renderSheet(changed());
    expect([text("levels-pass-1"), text("levels-pass-2"), text("levels-pass-3")]).toEqual(["0\nséance", "8\nséances", "2\nsemaines"]);
    const color = (testID: string) => StyleSheet.flatten(within(screen.getByTestId(testID)).getByText(text(testID)).props.style).color;
    expect(color("levels-pass-2")).toBe(color("levels-pass-1"));
    expect(color("levels-pass-3")).not.toBe(color("levels-pass-2"));
    expect(screen.queryByTestId("routine-levels-nature-disabled")).toBeNull();
  });

  it("aucun palier à venir : le choix du mode est grisé", async () => {
    const base = editor();
    await renderSheet(changed(base.view.state.levels.slice(0, 2)));
    expect(screen.getByTestId("routine-levels-nature-disabled").props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe("Hermann, 19/12/2026 (autres constats, a) — paliers sans paramètre suivi", () => {
  it("au moins un palier, aucun paramètre : coche grisée et phrase sous le tableau ; sans palier : enregistrement possible", async () => {
    const base = editor();
    const values = new Map([...base.view.state.values].map(([levelId]) => [levelId, new Map<string, unknown>()]));
    await renderSheet(() => ({ ...base, view: { ...base.view, state: { ...base.view.state, parameters: [], values } } }));
    expect(text("routine-levels-no-parameter")).toBe("Ajoute un paramètre pour enregistrer les paliers.");
    expect(screen.getByTestId("screen-header-validate").props.accessibilityState).toMatchObject({ disabled: true });
    await renderSheet(() => ({ ...base, view: { ...base.view, state: { ...base.view.state, levels: [], parameters: [], values: new Map() } } }));
    expect(screen.queryByTestId("routine-levels-no-parameter")).toBeNull();
    expect(screen.getByTestId("screen-header-validate").props.accessibilityState).toMatchObject({ disabled: false });
  });
});

/**
 * D-713 (Hermann, 21/12/2026 ; Figma PROG 14) : section « Planification » en tête du tableau — Répétition et Jours par palier ; Réf. =
 * planification de la routine ; palier sans valeur propre : Réf. ; palier passé figé et grisé ; pastilles sous le tableau.
 */
describe("D-713 — répétition et jours par palier", () => {
  const withLevels = (patch: (level: RoutineLevel) => RoutineLevel) => () => {
    const base = editor();
    const levels = base.view.state.levels.map(patch);
    return { ...base, view: { ...base.view, state: { ...base.view.state, levels }, activeLevel: levels[1]! } };
  };

  it("section avant les éléments ; Réf. = planification de la routine ; paliers sans valeur propre : Réf. ; palier passé non modifiable", async () => {
    await renderSheet(planned);
    expect(screen.getByTestId("levels-planning-section")).toBeTruthy();
    expect(text("levels-repetition-ref")).toBe("1 sem.");
    expect(text("levels-days-ref")).toBe("LMeV");
    for (const rank of [1, 2, 3]) {
      expect(text(`levels-repetition-${rank}`)).toBe("1 sem.");
      expect(text(`levels-days-${rank}`)).toBe("LMeV");
    }
    expect(screen.getByTestId("levels-days-1").props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    expect(screen.getByTestId("levels-repetition-1").props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    fireEvent.press(screen.getByTestId("levels-days-1"));
    expect(screen.queryByTestId("levels-days-frame-1")).toBeNull();
  });

  it("case Jours touchée : encadrée, pastilles du palier ; jour ajouté reporté à droite (▲) ; autre case : autre palier ; même case : refermée ; enregistré", async () => {
    const { saveMatrix } = await renderSheet(planned);
    fireEvent.press(screen.getByTestId("levels-days-2"));
    expect(screen.getByTestId("levels-days-frame-2")).toBeTruthy();
    expect(screen.getByTestId("routine-levels-days-drawer").props.accessibilityElementsHidden).toBe(false);
    fireEvent.press(screen.getByTestId("routine-levels-weekday-2"));
    expect(text("levels-days-2")).toBe("L-MeV ▲");
    expect(text("levels-days-3")).toBe("L-MeV");
    expect(text("levels-days-1")).toBe("LMeV");
    fireEvent.press(screen.getByTestId("levels-days-3"));
    expect(screen.queryByTestId("levels-days-frame-2")).toBeNull();
    expect(screen.getByTestId("levels-days-frame-3")).toBeTruthy();
    fireEvent.press(screen.getByTestId("levels-days-3"));
    expect(screen.queryByTestId("levels-days-frame-3")).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    const input = saveMatrix.mock.calls[0]![1];
    expect(input.levels.map((l) => l.weekdays ?? null)).toEqual([null, [1, 2, 3, 5], [1, 2, 3, 5]]);
  });

  it("recette du 21/12/2026 : ligne du choix des jours dans le tableau, juste sous la ligne Jours", async () => {
    await renderSheet(planned);
    fireEvent.press(screen.getByTestId("levels-days-2"));
    const drawer = within(screen.getByTestId("routine-levels-matrix")).getByTestId("routine-levels-days-drawer");
    // Titre Planification, Répétition et Jours (3 × 34). Recette du 27/12/2026 : titres des colonnes dans l'en-tête collant, hors du
    // corps du tableau. [En-tête (32) + 3 × 34 — remplacé.]
    expect(StyleSheet.flatten(drawer.props.style).top).toBe(3 * 34);
    expect(drawer.props.accessibilityElementsHidden).toBe(false);
  });

  it("répétition au clavier numérique, reportée à droite ; période plus longue : ▼", async () => {
    await renderSheet(planned);
    open("levels-repetition-2", "levels-repetition-input-2");
    const field = screen.getByTestId("levels-repetition-input-2-input");
    expect(field.props.keyboardType).toBe("number-pad");
    typeKeys("levels-repetition-input-2", "2");
    leave("levels-repetition-input-2");
    expect(text("levels-repetition-2")).toBe("2 sem. ▼");
    expect(text("levels-repetition-3")).toBe("2 sem.");
  });

  it("écriture des jours : sept jours « Tous » ; répétition en jours : « — », case inactive", async () => {
    await renderSheet(
      withLevels((level) =>
        level.position === 2 ? { ...level, weekdays: [1, 2, 3, 4, 5, 6, 7] } : level.position === 3 ? { ...level, repetition: { unit: "DAY", every: 10 }, weekdays: [1] } : level,
      ),
    );
    expect(text("levels-days-2")).toBe("Tous ▲");
    expect(text("levels-repetition-3")).toBe("10 j ▼");
    expect(text("levels-days-3")).toBe("—");
    expect(screen.getByTestId("levels-days-3").props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
  });

  it("routine sans répétition : « — », non modifiable", async () => {
    await renderSheet(() => ({ ...planned(), planningReference: null }));
    expect(text("levels-repetition-ref")).toBe("—");
    expect(text("levels-repetition-2")).toBe("—");
    expect(text("levels-days-2")).toBe("—");
  });
});

/**
 * Recette du 21/12/2026 (Figma PROG 14, 14b, 14c) : titre « Planification » à la taille du nom d'un élément ; ligne de titre sans fond
 * Réf. ; circuit et cycle sans photo ; paramètres de Planification dans « + Paramètre », section affichée seulement s'ils sont suivis
 * (Hermann, 21/12/2026, point 4).
 */
describe("recette du 21/12/2026 — feuille Paliers", () => {
  it("rien de suivi : aucune section « Planification », ni Répétition, ni Jours", async () => {
    await renderSheet();
    expect(screen.queryByTestId("levels-planning-section")).toBeNull();
    expect(screen.queryByTestId("levels-repetition-ref")).toBeNull();
    expect(screen.queryByTestId("levels-days-2")).toBeNull();
  });

  // Recette du 26/12/2026 (r2512-repetition-jours) : Répétition cochée → Grille des séances cochée, non décochable. [« Répétition cochée :
  // seule sa ligne apparaît » (Grille décochée) — remplacé.]
  it("« + Paramètre » : carte Planification (Répétition, Grille des séances) ; Répétition cochée : Grille cochée et verrouillée ; enregistrée", async () => {
    const { saveMatrix } = await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    expect(within(screen.getByTestId("tracked-planning")).getByText("Planification")).toBeTruthy();
    expect(screen.getByText("Grille des séances")).toBeTruthy();
    expect(screen.getByTestId("tracked-planning-repetition").props.accessibilityState?.checked).toBe(false);
    fireEvent.press(screen.getByTestId("tracked-planning-repetition"));
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState).toMatchObject({ checked: true, disabled: true });
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState?.checked).toBe(true);
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(screen.getByTestId("levels-planning-section")).toBeTruthy();
    expect(screen.getByTestId("levels-planning-repetition-label")).toBeTruthy();
    expect(text("levels-repetition-2")).toBe("1 sem.");
    expect(screen.getByTestId("levels-planning-weekdays-label")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    expect(saveMatrix.mock.calls[0]![1].planningTracked).toEqual({ repetition: true, weekdays: true });
  });

  // Recette du 25/12/2026, I (Hermann : « sélection du paramètre Répétition : la ligne jour devrait être sélectionnée par défaut en même temps »).
  it("Répétition cochée : Grille des séances cochée en même temps — lignes Répétition et Jours ; Répétition décochée : Jours inchangé", async () => {
    const { saveMatrix } = await renderSheet();
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    fireEvent.press(screen.getByTestId("tracked-planning-repetition"));
    expect(screen.getByTestId("tracked-planning-repetition").props.accessibilityState?.checked).toBe(true);
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState?.checked).toBe(true);
    fireEvent.press(screen.getByTestId("tracked-planning-repetition"));
    expect(screen.getByTestId("tracked-planning-repetition").props.accessibilityState?.checked).toBe(false);
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState).toMatchObject({ checked: true, disabled: false });
    // Recette du 26/12/2026 : Grille des séances seule, sans Répétition — décochable puis recochable.
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState?.checked).toBe(false);
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState?.checked).toBe(true);
    fireEvent.press(screen.getByTestId("tracked-planning-repetition"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(screen.getByTestId("levels-planning-repetition-label")).toBeTruthy();
    expect(screen.getByTestId("levels-planning-weekdays-label")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    expect(saveMatrix.mock.calls[0]![1].planningTracked).toEqual({ repetition: true, weekdays: true });
  });

  it("Jours seuls suivis : ligne Jours sans Répétition ; décochés : valeurs propres des paliers non passés retirées, palier passé inchangé", async () => {
    const own = (): RoutineLevelEditor => {
      const base = planned({ repetition: false, weekdays: true });
      const levels = base.view.state.levels.map((level) => ({ ...level, weekdays: [2, 4] as const }));
      return { ...base, view: { ...base.view, state: { ...base.view.state, levels }, activeLevel: levels[1]! } };
    };
    const { saveMatrix } = await renderSheet(own);
    expect(screen.getByTestId("levels-planning-weekdays-label")).toBeTruthy();
    expect(screen.queryByTestId("levels-planning-repetition-label")).toBeNull();
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    expect(screen.getByTestId("tracked-planning-weekdays").props.accessibilityState?.checked).toBe(true);
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    fireEvent.press(screen.getByTestId("screen-header-validate"));
    expect(screen.queryByTestId("levels-planning-section")).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    const input = saveMatrix.mock.calls[0]![1];
    expect(input.planningTracked).toEqual({ repetition: false, weekdays: false });
    expect(input.levels.map((l) => l.weekdays ?? null)).toEqual([[2, 4], null, null]);
  });

  it("valeur propre d'un palier à venir saisie avant ce choix : la ligne reste affichée", async () => {
    const legacy = (): RoutineLevelEditor => {
      const base = editor();
      const levels = base.view.state.levels.map((level) => (level.position === 3 ? { ...level, repetition: { unit: "WEEK" as const, every: 2 } } : level));
      return { ...base, view: { ...base.view, state: { ...base.view.state, levels }, activeLevel: levels[1]! } };
    };
    await renderSheet(legacy);
    expect(screen.getByTestId("levels-planning-repetition-label")).toBeTruthy();
    // Recette du 26/12/2026 : Répétition suivie → Grille des séances suivie. [Ligne Jours absente — remplacé.]
    expect(screen.getByTestId("levels-planning-weekdays-label")).toBeTruthy();
  });

  it("seule la Planification suivie : enregistrement possible", async () => {
    const onlyPlanning = (): RoutineLevelEditor => {
      const base = planned({ repetition: true, weekdays: false });
      return { ...base, view: { ...base.view, state: { ...base.view.state, parameters: [], values: new Map() } } };
    };
    await renderSheet(onlyPlanning);
    expect(screen.queryByTestId("routine-levels-no-parameter")).toBeNull();
    expect(screen.getByTestId("screen-header-validate").props.accessibilityState).toMatchObject({ disabled: false });
  });

  it("titre « Planification » à la taille du nom d'un élément ; ligne de titre sans fond Réf., fond conservé sur les autres lignes", async () => {
    await renderSheet(planned);
    const title = StyleSheet.flatten(within(screen.getByTestId("levels-planning-section")).getByText("Planification").props.style);
    const group = StyleSheet.flatten(screen.getByText("Squats sautés").props.style);
    expect({ fontSize: title.fontSize, fontWeight: title.fontWeight, color: title.color }).toEqual({ fontSize: group.fontSize, fontWeight: group.fontWeight, color: group.color });
    expect(StyleSheet.flatten(screen.getByTestId("levels-planning-spacer-ref").props.style).backgroundColor).toBe("white");
    expect(StyleSheet.flatten(screen.getByTestId("levels-column-ref").props.style).backgroundColor).toBe("#EEF0F4");
  });

  it("circuit et cycle : pas de photo devant le nom, au tableau comme dans « + Paramètre » ; l'exercice garde la sienne", async () => {
    const withCircuit = (): RoutineLevelEditor => {
      const base = editor();
      const rounds: EligibleParameter = { elementId: "circ", elementKind: "CIRCUIT", elementName: "Gainage", parameterKey: "ROUNDS", reference: 3 } as EligibleParameter;
      const parameters = [...base.view.state.parameters, { id: "p2", routineId: ROUTINE, sessionId: "s-1", elementId: "circ", parameterKey: "ROUNDS", addedOn: "2030-10-01", lastReference: 3, position: 2 }];
      return {
        ...base,
        sessions: base.sessions.map((session) => ({ ...session, parameters: [...session.parameters, rounds] })),
        view: { ...base.view, state: { ...base.view.state, parameters } },
      };
    };
    await renderSheet(withCircuit);
    expect(screen.getByTestId("levels-group-s-1|circ")).toBeTruthy();
    expect(screen.queryByTestId("levels-photo-s-1|circ-empty")).toBeNull();
    expect(screen.getByTestId("levels-photo-s-1|squat-empty")).toBeTruthy();
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    expect(screen.queryByTestId("tracked-photo-s-1|circ-empty")).toBeNull();
    expect(screen.getByTestId("tracked-photo-s-1|squat-empty")).toBeTruthy();
  });
});

/**
 * D-719 (registre ch. 07, 26/12/2026 ; Figma PROG 14c `15491:28371`) : programme en cycles — une colonne par palier et par cycle, ligne
 * « Cycle » au-dessus des en-têtes, paliers renumérotés dans chaque cycle ; un palier ajouté l'est dans chaque cycle. D-719 corrigé
 * (Hermann, 26/12/2026) : Déclenchement du premier palier de chaque cycle dans le critère choisi, « 0 séance » ou « 0 semaine » par
 * défaut, modifiable. [« Début charge » — remplacé.]
 */
describe("D-719 — fenêtre Paliers d'un programme en cycles", () => {
  function cycles(nature: "SESSIONS" | "DURATION" = "SESSIONS"): RoutineLevelEditor {
    const base = editor();
    const cycleLevel = (id: string, position: number, phase: string, passValue: number | null): RoutineLevel => ({ ...level(id, position, passValue), startPhaseId: phase });
    const levels = [cycleLevel("A1", 1, "c1", 0), cycleLevel("A2", 2, "c1", 4), cycleLevel("B1", 3, "c2", null), cycleLevel("B2", 4, "c2", 4)];
    return {
      ...base,
      hasPhases: true,
      deloadMode: 50,
      cycleSchema: true,
      cycleLoadIds: ["c1", "c2"],
      phaseIds: ["c1", "d1", "c2", "d2"],
      phaseNames: ["Charge 1", "Allégée 1", "Charge 2", "Allégée 2"],
      routinePhases: [0, 2],
      view: {
        ...base.view,
        state: {
          ...base.view.state,
          levels,
          values: new Map(levels.map((item) => [item.id, new Map<string, unknown>([["p1", target(10)]])] as const)),
          passages: [{ levelId: "A1", effectiveOn: "2030-10-01", origin: "START", notedAt: "2030-10-01T08:00:00.000Z", reference: null }],
        },
        activeLevel: levels[0]!,
        nature,
        pastIds: new Set(),
      },
    };
  }

  it("ligne Cycle, paliers renumérotés, premier palier à 0 séance puis critère ; filet entre les cycles", async () => {
    await renderSheet(cycles);
    expect(text("levels-cycle-1")).toBe("Cycle 1");
    expect(text("levels-cycle-3")).toBe("Cycle 2");
    expect(["levels-header-1", "levels-header-2", "levels-header-3", "levels-header-4"].map((id) => text(id).replace(" *", ""))).toEqual(["P1", "P2", "P1", "P2"]);
    expect(text("levels-pass-1")).toBe("0\nséance");
    expect(text("levels-pass-3")).toBe("0\nséance");
    expect(text("levels-pass-4")).toBe("4\nséances");
    expect(screen.getByTestId("levels-cycle-rule-3")).toBeTruthy();
    expect(screen.queryByTestId("levels-cycle-rule-1")).toBeNull();
  });

  it("D-719 corrigé : premier palier du Cycle 2 modifiable au clavier ; Après une durée définie : 0 semaine", async () => {
    const { saveMatrix } = await renderSheet(cycles);
    open("levels-pass-3", "levels-pass-input-3");
    typeKeys("levels-pass-input-3", "2");
    leave("levels-pass-input-3");
    expect(text("levels-pass-3")).toBe("2\nséances");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    expect(saveMatrix.mock.calls[0]?.[1]?.levels.find((item) => item.id === "B1")?.passValue).toBe(2);
    screen.unmount();
    await renderSheet(() => cycles("DURATION"));
    expect(text("levels-pass-3")).toBe("0\nsemaine");
  });

  it("D-719 (26/12/2026) : aucun palier par défaut ; le premier palier ajouté crée le schéma, un P1 dans chaque cycle", async () => {
    const empty = (): RoutineLevelEditor => {
      const base = cycles();
      const { cycleSchema: _schema, ...rest } = base;
      return { ...rest, view: { ...base.view, state: { ...base.view.state, levels: [], values: new Map(), passages: [] }, activeLevel: null } };
    };
    const { saveMatrix } = await renderSheet(empty);
    expect(screen.queryByTestId("levels-header-1")).toBeNull();
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(text("levels-cycle-1")).toBe("Cycle 1");
    expect(text("levels-cycle-2")).toBe("Cycle 2");
    expect(text("levels-pass-1")).toBe("0\nséance");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    const saved = saveMatrix.mock.calls[0]?.[1];
    expect(saved?.levels.map((item) => [item.startPhaseId, item.passValue])).toEqual([
      ["c1", 0],
      ["c2", 0],
    ]);
  });

  it("+ Ajouter un palier : un palier ajouté dans chaque cycle, critère copié", async () => {
    const { saveMatrix } = await renderSheet(cycles);
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(text("levels-cycle-1")).toBe("Cycle 1");
    expect(text("levels-header-3").replace(" *", "")).toBe("P3");
    expect(text("levels-header-6")).toBe("P3");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
    });
    const saved = saveMatrix.mock.calls[0]?.[1];
    expect(saved?.levels.map((item) => [item.startPhaseId, item.passValue])).toEqual([
      ["c1", 0],
      ["c1", 4],
      ["c1", 4],
      ["c2", null],
      ["c2", 4],
      ["c2", 4],
    ]);
  });
});

/**
 * Recette du 27/12/2026 (Hermann) : j) « La première ligne avec les titres de colonnes doit toujours être visible pendant le
 * défilement » ; k) « + Palier » à la place de « + Paramètre », « + Ajouter un paramètre » en dernière ligne ; l) Répétition et Jours
 * absents des paramètres disponibles sans répétition dans la planification. Jest n'exerce pas le défilement natif : iPhone.
 */
describe("recette du 27/12/2026 — tableau des paliers", () => {
  it("j) titres des colonnes dans l'en-tête collant (premier enfant du défilement), hors du corps ; titres des paliers alignés sur leur défilement", async () => {
    await renderSheet();
    const scroll = screen.getByTestId("routine-levels-scroll");
    expect(scroll.props.stickyHeaderIndices).toEqual([0]);
    const head = screen.getByTestId("routine-levels-sticky-header");
    expect(within(head).getByTestId("levels-header-ref")).toBeTruthy();
    expect(within(head).getByTestId("levels-header-2")).toBeTruthy();
    expect(within(head).getByTestId("routine-levels-add-level")).toBeTruthy();
    expect(() => within(screen.getByTestId("routine-levels-matrix")).getByTestId("levels-header-1")).toThrow();
    // Les titres des paliers suivent le décalage horizontal des colonnes (même suivi que le cadre du passage).
    const follow = within(head).getByTestId("routine-levels-header-follow");
    expect(StyleSheet.flatten(follow.props.style).overflow).toBe("hidden");
    fireEvent.scroll(screen.getByTestId("routine-levels-columns"), { nativeEvent: { contentOffset: { x: 30, y: 0 }, contentSize: { width: 600, height: 100 }, layoutMeasurement: { width: 180, height: 100 } } });
    const moved = (node: { props: { style?: unknown } }) => (StyleSheet.flatten(node.props.style as object) as { transform?: unknown } | undefined)?.transform;
    const shift = (root: ReturnType<typeof screen.getByTestId>) => root.findAll((node) => moved(node) !== undefined)[0];
    expect(shift(follow)).toBeTruthy();
  });

  it("k) « + Palier » dans l'en-tête ajoute un palier ; « + Ajouter un paramètre », dernière ligne du tableau, ouvre les paramètres suivis", async () => {
    await renderSheet();
    expect(text("routine-levels-add-level")).toBe("+ Palier");
    fireEvent.press(screen.getByTestId("routine-levels-add-level"));
    expect(screen.getByTestId("levels-header-4")).toBeTruthy();
    const matrix = screen.getByTestId("routine-levels-matrix");
    const last = within(matrix).getByTestId("routine-levels-add-parameter");
    expect(text("routine-levels-add-parameter")).toBe("+ Ajouter un paramètre");
    // Dernière ligne dans le flux du corps (les lignes des éléments, posées par-dessus, ne comptent pas).
    const inFlow = matrix.children.filter((node) => typeof node !== "string" && (StyleSheet.flatten((node as { props: { style?: object } }).props.style) as { position?: string } | undefined)?.position !== "absolute");
    expect((inFlow.at(-1) as { props: { testID?: string } }).props.testID).toBe("routine-levels-add-parameter");
    fireEvent.press(last);
    expect(screen.getByText("Paramètres suivis")).toBeTruthy();
  });

  it("l) sans répétition dans la planification : ni Répétition ni Grille des séances dans les paramètres disponibles", async () => {
    await renderSheet(() => ({ ...editor(), planningReference: null }));
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    expect(screen.getByText("Paramètres suivis")).toBeTruthy();
    expect(screen.queryByTestId("tracked-planning")).toBeNull();
    expect(screen.queryByTestId("tracked-planning-repetition")).toBeNull();
    expect(screen.queryByTestId("tracked-planning-weekdays")).toBeNull();
    expect(screen.getByText("Renforcement du genou")).toBeTruthy();
  });

  it("l) planification ouverte (brouillon) sans répétition : la routine du brouillon est transmise au service", async () => {
    const base = editor();
    shareRoutineLevelsDraft({ id: ROUTINE, repetition: null } as never, false);
    try {
      ids = 0;
      const service = { editor: jest.fn(async () => ({ ...base, planningReference: null })), saveMatrix: jest.fn() } as unknown as RoutineLevelService;
      render(
        <TestSafeAreaProvider>
          <RoutineLevelsSheet service={service} routineId={ROUTINE} today="2030-10-10" now={() => "2030-10-10T09:00:00.000Z"} newId={newId} onClose={() => undefined} />
        </TestSafeAreaProvider>,
      );
      await act(async () => {
        await Promise.resolve();
      });
      expect((service.editor as jest.Mock).mock.calls[0]?.[3]).toMatchObject({ repetition: null });
      fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
      expect(screen.queryByTestId("tracked-planning")).toBeNull();
    } finally {
      releaseRoutineLevelsDraft();
    }
  });
});

/**
 * D-727 (Hermann, 29/12/2026 ; Figma PROG 14d) : « Choisir les paramètres » — création des paliers depuis « Ajouter des paliers » de la
 * carte de la routine : titre seul, croix sans coche, liste dépliée, une ligne « Nombre de tours » / « Nombre de passages » en tête de la
 * séance, « Valider » fixe en bas, inactif sans paramètre coché, puis la matrice dans la même feuille.
 */
function withoutLevels(): RoutineLevelEditor {
  const base = editor();
  const circuit: EligibleParameter = { elementId: "c-1", elementKind: "CIRCUIT", elementName: null, parameterKey: "ROUNDS", reference: 3 };
  const cycle: EligibleParameter = { elementId: "y-1", elementKind: "CYCLE", elementName: null, parameterKey: "ROUNDS", reference: 2 };
  return {
    ...base,
    sessions: [{ ...base.sessions[0]!, parameters: [...base.sessions[0]!.parameters, circuit, cycle] }],
    activeSince: null,
    view: {
      ...base.view,
      state: { ...base.view.state, levels: [], parameters: [], values: new Map(), passages: [] },
      derivation: { passages: [], activeLevelId: null } as unknown as RoutineLevelEditor["view"]["derivation"],
      activeLevel: null,
      pastIds: new Set(),
    },
  };
}

describe("D-727 — Choisir les paramètres (création des paliers)", () => {
  it("titre seul, croix sans coche ; liste dépliée sans chevron ni résumé ; une ligne nommée par circuit et par cycle", async () => {
    await renderSheet(withoutLevels, false, true);
    expect(screen.getByTestId("routine-levels-choose")).toBeTruthy();
    expect(screen.getByText("Choisir les paramètres")).toBeTruthy();
    expect(screen.queryByText("Routine du soir")).toBeNull();
    expect(screen.queryByText("Réglages qui évoluent d’un palier à l’autre")).toBeNull();
    expect(screen.queryByTestId("screen-header-validate")).toBeNull();
    // Dépliée d'emblée : les paramètres de l'exercice sont visibles, sans toucher l'élément.
    expect(screen.getByTestId("tracked-parameter-s-1|squat|LOAD")).toBeTruthy();
    expect(screen.queryByText("Aucun réglage suivi")).toBeNull();
    // Hermann, 29/12/2026 : une ligne par circuit / cycle, nommée. [Carte unique en tête de la séance — remplacé.]
    expect(screen.queryByTestId("tracked-rounds-s-1")).toBeNull();
    expect(within(screen.getByTestId("tracked-lever-s-1|c-1")).getByText("Nombre de tours · Circuit 1")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|y-1")).getByText("Nombre de passages · Cycle 1")).toBeTruthy();
  });

  it("« Valider » inactif tant qu'aucun paramètre n'est coché ; puis la matrice remplace le contenu, sans fermer la feuille", async () => {
    const { onClose, saveMatrix } = await renderSheet(withoutLevels, false, true);
    // Planification (Répétition / Grille) non cochée par défaut ici.
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    fireEvent.press(screen.getByTestId("tracked-planning-weekdays"));
    expect(screen.getByTestId("routine-levels-choose-validate").props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId("tracked-parameter-s-1|squat|LOAD"));
    expect(screen.getByTestId("routine-levels-choose-validate").props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(screen.getByTestId("routine-levels-choose-validate"));
    expect(screen.queryByTestId("routine-levels-choose")).toBeNull();
    expect(screen.getByTestId("routine-levels-sheet")).toBeTruthy();
    expect(screen.getByText("Charge")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    expect(saveMatrix).not.toHaveBeenCalled();
  });

  it("la croix abandonne la création : rien n'est enregistré", async () => {
    const { onClose, saveMatrix } = await renderSheet(withoutLevels, false, true);
    fireEvent.press(screen.getByTestId("tracked-parameter-s-1|squat|LOAD"));
    fireEvent.press(screen.getByLabelText("Abandonner la création des paliers"));
    expect(onClose).toHaveBeenCalled();
    expect(saveMatrix).not.toHaveBeenCalled();
  });
});

/**
 * Hermann, 29/12/2026 (« Choisir les paramètres ») : une ligne par circuit (« Nombre de tours · <titre> », « Circuit N » sans titre) ou
 * cycle (« Nombre de passages · <titre> »), sans retrait, juste avant ses mouvements ; seul le levier du format : AMRAP et EMOM
 * « Durée · <circuit> », Death by aucune ligne ; temps limite du For time et durées d'intervalle retirés de cet écran.
 */
function withCircuits(): RoutineLevelEditor {
  const base = withoutLevels();
  const circuit = (elementId: string, elementName: string | null, formatKey: EligibleParameter["formatKey"], parameterKey: EligibleParameter["parameterKey"], reference: unknown): EligibleParameter => ({
    elementId,
    elementKind: "CIRCUIT",
    elementName,
    formatKey,
    parameterKey,
    reference,
  });
  const exercise = (elementId: string, elementName: string, parameterKey: EligibleParameter["parameterKey"], reference: unknown): EligibleParameter => ({
    elementId,
    elementKind: "EXERCISE",
    elementName,
    parameterKey,
    reference,
    mode: "REPETITIONS",
  });
  const parameters: EligibleParameter[] = [
    circuit("c-warm", "Échauffement", null, "ROUNDS", 2),
    exercise("jack", "Jumping jacks", "SERIES_COUNT", 2),
    circuit("c-ft", null, "FOR_TIME", "ROUNDS", 3),
    circuit("c-ft", null, "FOR_TIME", "FORMAT:timeCapSeconds", 600),
    exercise("burpee", "Burpees", "SERIES_COUNT", 3),
    circuit("c-amrap", null, "AMRAP", "ROUNDS", 1),
    circuit("c-amrap", null, "AMRAP", "FORMAT:blockSeconds", 720),
    exercise("row", "Rameur", "FORMAT:incrementPerRound", 1),
    circuit("c-emom", null, "EMOM", "ROUNDS", 10),
    circuit("c-emom", null, "EMOM", "FORMAT:windowSeconds", 60),
    exercise("swing", "Swing", "FORMAT:intervalSeconds", 60),
    exercise("swing", "Swing", "SERIES_COUNT", 10),
    circuit("c-death", null, "DEATH_BY", "ROUNDS", 1),
    circuit("c-death", null, "DEATH_BY", "FORMAT:windowSeconds", 60),
    exercise("thruster", "Thrusters", "FORMAT:incrementPerRound", 1),
    exercise("plank", "Gainage", "FORMAT:durationSeconds", 600),
    exercise("plank", "Gainage", "FORMAT:timeCapSeconds", 300),
  ];
  return { ...base, sessions: [{ sessionId: "s-1", name: "Renforcement du genou", parameters }] };
}

describe("Choisir les paramètres — une ligne de progression par circuit / cycle (Hermann, 29/12/2026)", () => {
  /** Textes de la page dans l'ordre d'affichage. */
  const texts = () => screen.getAllByText(/./).map((node) => String(node.props.children));

  it("deux circuits : deux lignes nommées (titre, sinon « Circuit N »), sans retrait, chacune juste avant ses mouvements", async () => {
    await renderSheet(withCircuits, false, true);
    const order = texts();
    expect(screen.getByTestId("tracked-parameter-s-1|c-warm|ROUNDS")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|c-warm")).getByText("Nombre de tours · Échauffement")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|c-ft")).getByText("Nombre de tours · Circuit 2")).toBeTruthy();
    const warm = order.indexOf("Nombre de tours · Échauffement");
    const ft = order.indexOf("Nombre de tours · Circuit 2");
    expect(warm).toBeLessThan(order.indexOf("Jumping jacks"));
    expect(order.indexOf("Jumping jacks")).toBeLessThan(ft);
    expect(ft).toBeLessThan(order.indexOf("Burpees"));
    // Ligne non indentée (style des lignes de planification), pas de ligne sous un en-tête « Circuit ».
    expect(StyleSheet.flatten(screen.getByTestId("tracked-parameter-s-1|c-warm|ROUNDS").props.style).marginLeft).toBeUndefined();
    expect(screen.queryByTestId("tracked-element-s-1|c-warm")).toBeNull();
  });

  it("AMRAP : « Durée · … » sur la durée du bloc ; EMOM : « Durée · … » sur les tours ; Death by : aucune ligne", async () => {
    await renderSheet(withCircuits, false, true);
    expect(within(screen.getByTestId("tracked-lever-s-1|c-amrap")).getByText("Durée · Circuit 3")).toBeTruthy();
    expect(screen.getByTestId("tracked-parameter-s-1|c-amrap|FORMAT:blockSeconds")).toBeTruthy();
    expect(screen.queryByTestId("tracked-parameter-s-1|c-amrap|ROUNDS")).toBeNull();
    expect(within(screen.getByTestId("tracked-lever-s-1|c-emom")).getByText("Durée · Circuit 4")).toBeTruthy();
    expect(screen.getByTestId("tracked-parameter-s-1|c-emom|ROUNDS")).toBeTruthy();
    expect(screen.queryByTestId("tracked-lever-s-1|c-death")).toBeNull();
    expect(screen.queryByTestId("tracked-parameter-s-1|c-death|ROUNDS")).toBeNull();
    // Les mouvements du Death by restent proposés (incrément par tour).
    expect(screen.getByTestId("tracked-parameter-s-1|thruster|FORMAT:incrementPerRound")).toBeTruthy();
  });

  it("temps limite et durées d'intervalle absents (circuits et exercices) ; levier d'un exercice au format conservé", async () => {
    await renderSheet(withCircuits, false, true);
    for (const key of ["c-ft|FORMAT:timeCapSeconds", "c-emom|FORMAT:windowSeconds", "c-death|FORMAT:windowSeconds", "swing|FORMAT:intervalSeconds", "plank|FORMAT:timeCapSeconds"]) {
      expect(screen.queryByTestId(`tracked-parameter-s-1|${key}`)).toBeNull();
    }
    expect(screen.queryByText("Temps limite")).toBeNull();
    expect(screen.queryByText("Intervalle")).toBeNull();
    expect(screen.queryByText("Fenêtre")).toBeNull();
    expect(screen.getByTestId("tracked-parameter-s-1|plank|FORMAT:durationSeconds")).toBeTruthy();
    expect(screen.getByTestId("tracked-parameter-s-1|swing|SERIES_COUNT")).toBeTruthy();
  });

  it("la ligne cochée devient un paramètre de la matrice", async () => {
    await renderSheet(withCircuits, false, true);
    fireEvent.press(screen.getByTestId("tracked-parameter-s-1|c-amrap|FORMAT:blockSeconds"));
    expect(screen.getByTestId("tracked-parameter-s-1|c-amrap|FORMAT:blockSeconds").props.accessibilityState).toMatchObject({ checked: true });
    fireEvent.press(screen.getByTestId("routine-levels-choose-validate"));
    expect(screen.getByTestId("routine-levels-sheet")).toBeTruthy();
    // Hermann, 29/12/2026 : AMRAP d'un seul bloc « Durée ». [« Durée du bloc » — remplacé.]
    expect(screen.getByText("Durée")).toBeTruthy();
    expect(screen.queryByText("Durée du bloc")).toBeNull();
  });

  it("« + Ajouter un paramètre » de la matrice (page Paramètres suivis) inchangé : réglages de format toujours proposés", async () => {
    await renderSheet(() => ({ ...editor(), sessions: withCircuits().sessions }));
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    fireEvent.press(screen.getByTestId("tracked-element-s-1|c-ft"));
    expect(screen.getByTestId("tracked-parameter-s-1|c-ft|FORMAT:timeCapSeconds")).toBeTruthy();
    expect(screen.queryByTestId("tracked-lever-s-1|c-ft")).toBeNull();
  });
});

/**
 * Hermann, 29/12/2026 : « EMOM : oui, même libellé et même unité partout. La matrice affiche une durée (« 12 min »), calculée comme
 * nombre de tours × intervalle ; la valeur enregistrée reste le nombre de tours. Saisie en minutes, par pas d'un intervalle […]. Ne
 * jamais afficher « Tours » pour un EMOM » ; « AMRAP en plusieurs blocs : […] « Durée par bloc · <circuit> » (« Durée · <circuit> »
 * pour un AMRAP d'un seul bloc), dans « Choisir les paramètres » comme dans la matrice ».
 */
function withEmomAmrap(): RoutineLevelEditor {
  const base = editor();
  const circuit = (elementId: string, elementName: string, formatKey: "EMOM" | "AMRAP", repeatCount: number, parameterKey: EligibleParameter["parameterKey"], reference: unknown, interval?: number): EligibleParameter => ({
    elementId,
    elementKind: "CIRCUIT",
    elementName,
    formatKey,
    circuitRepeatCount: repeatCount,
    ...(interval === undefined ? {} : { emomIntervalSeconds: interval }),
    parameterKey,
    reference,
  });
  const parameters: EligibleParameter[] = [
    circuit("e1", "EMOM 1 min", "EMOM", 12, "ROUNDS", 12, 60),
    circuit("e1", "EMOM 1 min", "EMOM", 12, "FORMAT:windowSeconds", 60, 60),
    circuit("e2", "EMOM 2 min", "EMOM", 6, "ROUNDS", 6, 120),
    circuit("e2", "EMOM 2 min", "EMOM", 6, "FORMAT:windowSeconds", 120, 120),
    circuit("a1", "AMRAP court", "AMRAP", 1, "ROUNDS", 1),
    circuit("a1", "AMRAP court", "AMRAP", 1, "FORMAT:blockSeconds", 720),
    circuit("a3", "AMRAP long", "AMRAP", 3, "ROUNDS", 3),
    circuit("a3", "AMRAP long", "AMRAP", 3, "FORMAT:blockSeconds", 300),
  ];
  const tracked = (id: string, elementId: string, parameterKey: EligibleParameter["parameterKey"], reference: number, position: number) => ({
    id,
    routineId: ROUTINE,
    sessionId: "s-1",
    elementId,
    parameterKey,
    addedOn: "2030-10-01",
    lastReference: reference,
    position,
  });
  const values = (e1: number, e2: number) =>
    new Map<string, unknown>([
      ["pe1", e1],
      ["pe2", e2],
      ["pa1", 720],
      ["pa3", 300],
    ]);
  return {
    ...base,
    sessions: [{ sessionId: "s-1", name: "Renforcement du genou", parameters }],
    view: {
      ...base.view,
      state: {
        ...base.view.state,
        parameters: [tracked("pe1", "e1", "ROUNDS", 12, 1), tracked("pe2", "e2", "ROUNDS", 6, 2), tracked("pa1", "a1", "FORMAT:blockSeconds", 720, 3), tracked("pa3", "a3", "FORMAT:blockSeconds", 300, 4)],
        values: new Map([
          ["L1", values(12, 6)],
          ["L2", values(12, 6)],
          ["L3", values(14, 7)],
        ]),
      },
    },
  };
}

describe("EMOM en durée, AMRAP « Durée par bloc » (Hermann, 29/12/2026)", () => {
  it("matrice EMOM : « 12 min » pour 12 tours × 1 min et pour 6 tours × 2 min ; ligne « Durée » ; aucun « Tours »", async () => {
    await renderSheet(withEmomAmrap);
    expect(text("levels-cell-pe1-ref")).toBe("12 min");
    expect(text("levels-cell-pe2-ref")).toBe("12 min");
    expect(text("levels-cell-pe1-2")).toBe("12 min");
    expect(text("levels-cell-pe1-3")).toBe("14 min ▲");
    expect(text("levels-cell-pe2-3")).toBe("14 min ▲");
    expect(screen.queryByText("Tours")).toBeNull();
    expect(screen.queryByText(/Tours|tours/)).toBeNull();
    expect(screen.getAllByText("Durée").length).toBeGreaterThanOrEqual(3);
  });

  it("saisie EMOM en minutes, par pas d'un intervalle : la valeur enregistrée reste le nombre de tours", async () => {
    const { saveMatrix } = await renderSheet(withEmomAmrap);
    open("levels-cell-pe2-2", "levels-input-pe2-2");
    const input = screen.getByTestId("levels-input-pe2-2-input");
    expect(input.props.keyboardType).toBe("number-pad");
    expect(input.props.value).toBe("12");
    // 2 min par intervalle : 16 min → 8 tours.
    typeKeys("levels-input-pe2-2", "16");
    leave("levels-input-pe2-2");
    expect(text("levels-cell-pe2-2")).toBe("16 min ▲");
    // 15 min n'est pas un multiple de 2 min : arrondi au pas le plus proche (16 min).
    open("levels-cell-pe2-3", "levels-input-pe2-3");
    typeKeys("levels-input-pe2-3", "15");
    leave("levels-input-pe2-3");
    expect(text("levels-cell-pe2-3")).toBe("16 min");
    // 1 min par intervalle : 13 min → 13 tours.
    open("levels-cell-pe1-3", "levels-input-pe1-3");
    typeKeys("levels-input-pe1-3", "13");
    leave("levels-input-pe1-3");
    expect(text("levels-cell-pe1-3")).toBe("13 min ▲");
    await act(async () => {
      fireEvent.press(screen.getByTestId("screen-header-validate"));
      await Promise.resolve();
    });
    const saved = JSON.stringify(saveMatrix.mock.calls.at(-1)?.[1]?.values, (_key, value: unknown) => (value instanceof Map ? Object.fromEntries(value) : value));
    expect(saved).toContain('"L2":{"pe1":12,"pe2":8');
    expect(saved).toContain('"L3":{"pe1":13,"pe2":8');
  });

  it("matrice AMRAP : « Durée » pour un bloc, « Durée par bloc » pour trois blocs", async () => {
    await renderSheet(withEmomAmrap);
    expect(screen.getByText("Durée par bloc")).toBeTruthy();
    expect(screen.queryByText("Durée du bloc")).toBeNull();
    // EMOM (2 lignes) + AMRAP d'un bloc.
    expect(screen.getAllByText("Durée")).toHaveLength(3);
  });

  it("« Choisir les paramètres » : AMRAP « Durée · » (1 bloc) / « Durée par bloc · » (3 blocs) ; EMOM « Durée · » ; aucun « Tours »", async () => {
    await renderSheet(() => ({ ...withoutLevels(), sessions: withEmomAmrap().sessions }), false, true);
    expect(within(screen.getByTestId("tracked-lever-s-1|a1")).getByText("Durée · AMRAP court")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|a3")).getByText("Durée par bloc · AMRAP long")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|e1")).getByText("Durée · EMOM 1 min")).toBeTruthy();
    expect(within(screen.getByTestId("tracked-lever-s-1|e2")).getByText("Durée · EMOM 2 min")).toBeTruthy();
    expect(screen.queryByText(/Tours|tours/)).toBeNull();
  });

  it("« + Ajouter un paramètre » : la ligne des tours d'un EMOM s'appelle « Durée », jamais « Nombre de tours »", async () => {
    await renderSheet(withEmomAmrap);
    fireEvent.press(screen.getByTestId("routine-levels-add-parameter"));
    fireEvent.press(screen.getByTestId("tracked-element-s-1|e1"));
    expect(within(screen.getByTestId("tracked-parameter-s-1|e1|ROUNDS")).getByText("Durée")).toBeTruthy();
    expect(screen.queryByText(/Tours|tours/)).toBeNull();
  });
});

/**
 * Hermann, 30/12/2026 (vidéo de l'ouverture des Paliers : « Quelle est cette animation ? il faut nettoyer et optimiser l'affichage du
 * tableau des paliers lorsqu'on ouvre la fenêtre de la modale ») : règle « Affichage en un temps » — cadre permanent (en-tête) présent
 * pendant la lecture, sans indicateur ; tableau posé en une fois ; haut fixe à sa hauteur attendue dès le premier rendu (pas de saut).
 */
describe("feuille des paliers — affichage en un temps (30/12/2026)", () => {
  it("en-tête présent pendant la lecture, sans indicateur ; tableau en une fois", async () => {
    let release: (value: RoutineLevelEditor) => void = () => undefined;
    const held = new Promise<RoutineLevelEditor>((resolve) => {
      release = resolve;
    });
    const service = { editor: jest.fn(() => held), saveMatrix: jest.fn() } as unknown as RoutineLevelService;
    const display = recordDisplay();
    render(
      display.wrap(
        <TestSafeAreaProvider>
          <RoutineLevelsSheet service={service} routineId={ROUTINE} today="2030-10-10" now={() => "2030-10-10T09:00:00.000Z"} newId={newId} onClose={jest.fn()} />
        </TestSafeAreaProvider>,
      ),
    );
    expect(screen.getByText("Paliers")).toBeTruthy();
    expect(screen.UNSAFE_queryAllByType(require("react-native").ActivityIndicator)).toHaveLength(0);
    const headerBefore = screen.getByTestId("sheet-fixed-top");
    await act(async () => {
      release(editor());
      await held;
      await new Promise((resolve) => setImmediate(resolve));
    });
    // Même en-tête (non remonté) : la croix ne réapparaît pas.
    expect(screen.getByTestId("sheet-fixed-top")).toBe(headerBefore);
    expectDisplayedInOneStep(display, { within: "routine-levels-scroll", final: [{ testID: "routine-levels-matrix-head" }, "Squats sautés"] });
  });

  it("ouverte depuis la modale du programme : données déjà lues dans le brouillon, tableau dès le premier rendu, sans lecture (« Oui accélère »)", async () => {
    const routine = { id: ROUTINE, name: "Genou", startDate: "2030-10-20", time: "08:00", repetition: null, entries: [], exclusions: [], reminderMinutes: null, programId: "prog", createdAt: "", updatedAt: "" };
    shareRoutineLevelsDraft(routine as unknown as Parameters<typeof shareRoutineLevelsDraft>[0], false);
    const read = jest.fn(async () => null);
    shareProgramDraftStructure({
      programId: "prog",
      period: { start: "2030-08-01", end: "2030-12-30" },
      calendar: { start: "2030-08-01", end: "2030-12-30", phases: [] } as unknown as ProgramDraftStructure["calendar"],
      phases: [],
      read: read as unknown as ProgramDraftStructure["read"],
      levelEditor: (routineId) => (routineId === ROUTINE ? { ...editor(), programId: "prog" } : undefined),
    });
    const editorSpy = jest.fn(async () => editor());
    const service = { editor: editorSpy, saveMatrix: jest.fn() } as unknown as RoutineLevelService;
    const display = recordDisplay();
    render(
      display.wrap(
        <TestSafeAreaProvider>
          <RoutineLevelsSheet service={service} routineId={ROUTINE} today="2030-10-10" now={() => "2030-10-10T09:00:00.000Z"} newId={newId} onClose={jest.fn()} />
        </TestSafeAreaProvider>,
      ),
    );
    await act(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });
    expect(read).not.toHaveBeenCalled();
    expect(editorSpy).not.toHaveBeenCalled();
    expectDisplayedInOneStep(display, { warm: true, final: [{ testID: "routine-levels-matrix-head" }, "Squats sautés"] });
    releaseProgramDraftStructure("prog");
    releaseRoutineLevelsDraft();
  });

  it("haut fixe sans zone de contexte : hauteur attendue dès le premier rendu (en-tête + fondu)", () => {
    const heights: number[] = [];
    render(
      <TestSafeAreaProvider>
        <NativeSheetTop title="Paliers" onClose={() => undefined} closeAccessibilityLabel="Fermer" headerBackground="#FFFFFF" topInset={SHEET_ACTIONS_TOP_INSET} gradient renderScroll={(top) => {
          heights.push(top);
          return null;
        }} />
      </TestSafeAreaProvider>,
    );
    expect(heights[0]).toBe(SHEET_ACTIONS_TOP_INSET + 48 + 12);
  });
});
