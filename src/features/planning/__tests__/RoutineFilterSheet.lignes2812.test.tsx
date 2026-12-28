import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { StyleSheet, View } from "react-native";

import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import type { FilterSheetRequest } from "@/features/activities/filterSheetRelay";
import { routineDimensionSelection, withRoutineDimension } from "@/features/catalogue/catalogueDimensionMenus";
import { CALENDAR_PALETTE } from "@/features/planning/CalendarViewTabs";
import { matchesRoutineFilter, routineOptionCounts, RoutineFilterSheet, type RoutineFilterChoice } from "@/features/planning/RoutineFilterSheet";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { EMPTY_SESSION_FILTERS, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { SHEET_ACTIONS_TOP_INSET } from "@/shared/ui/SheetFixedTop";
import { SHEET_GRADIENT_BOTTOM, SHEET_GRADIENT_TOP, SHEET_GRADIENT_TRANSITION, sheetGradientColorAt } from "@/shared/ui/SheetGradient";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { listFadeKey } from "@/test-utils/listFade";
import { dimensions, layout } from "@/shared/ui/tokens";

/**
 * Hermann, 28/12/2026 (« Historique / Agenda, fenêtre "Filtrer par routine" ») : croix abaissée (marge haute = marge latérale), titre
 * centré sur les boutons ; dégradé de fond à la place de la zone de contexte colorée ; deux lignes du catalogue des séances (recherche /
 * tri, bouton rond et pastilles) à la place de la ligne de recherche et de filtre. Une suite verte ne remplace pas la recette sur iPhone.
 */

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush, back: jest.fn() }) }));
let mockRequest: FilterSheetRequest | null = null;
jest.mock("@/features/activities/filterSheetRelay", () => ({
  requestFilterSheet: (request: FilterSheetRequest) => {
    mockRequest = request;
  },
}));
jest.mock("@/features/catalogue/importedMovements", () => ({
  importedMovementEquipment: async () => new Map(),
  importedMovementClassifications: async () => ({
    byMovement: new Map(),
    options: { specialties: [], gesturalFamilies: [], anatomicalTargets: [], clinicalProblems: [] },
  }),
}));

const routine = (id: string, name: string, programId?: string): Routine => ({
  id,
  name,
  startDate: "2030-08-05",
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: "2030-12-28" } },
  entries: [{ id: `e-${id}`, sessionId: `s-${id}`, frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "2030-08-01T10:00:00.000Z",
  updatedAt: "2030-08-01T10:00:00.000Z",
  ...(programId !== undefined ? { programId } : {}),
});

const session = (id: string, over: Partial<SessionCatalogueProjection>): SessionCatalogueProjection =>
  ({ id, name: id, tree: [], status: "ACTIVE", labelId: null, categories: [], bodyZoneIds: [], format: "FREE", movements: [], equipmentNames: [], ...over }) as unknown as SessionCatalogueProjection;
const movement = (key: string, format: "EMOM" | "FOR_TIME" | "FREE") => ({ key, name: key, volume: null, image: null, format });

const choices: RoutineFilterChoice[] = [
  { routine: routine("r1", "Dos et mobilité"), upcoming: 6 },
  { routine: routine("r2", "Genou", "p1"), upcoming: 2 },
];
const sessions = new Map<string, SessionCatalogueProjection>([
  ["s-r1", session("s-r1", { movements: [movement("m1", "EMOM")] as never, equipmentNames: ["Élastique"] })],
  ["s-r2", session("s-r2", { movements: [movement("m2", "FREE")] as never, categories: [{ id: "c1", name: "Force", color: "#000" }] as never })],
]);

async function flush() {
  await act(async () => {
    for (let index = 0; index < 8; index += 1) await Promise.resolve();
  });
}

async function renderSheet(programs?: readonly { readonly id: string; readonly name: string }[]) {
  const referentials = {
    listCategories: jest.fn(async () => [{ id: "c1", name: "Force", color: "#000", isActive: true }]),
    listBodyZones: jest.fn(async () => []),
    listEquipment: jest.fn(async () => [{ id: "e1", name: "Élastique", isActive: true }]),
  } as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <ReferentialServiceContext.Provider value={referentials}>
        <RoutineFilterSheet
          choices={choices}
          loading={false}
          sessions={sessions}
          onClose={jest.fn()}
          onValidate={jest.fn()}
          {...(programs !== undefined ? { programs } : {})}
        />
      </ReferentialServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await flush();
}

const shown = () => screen.queryAllByTestId(/^routine-filter-card-r\d$/).map((node) => node.props.testID as string);

function openPill(key: string) {
  fireEvent(screen.getByTestId(`routine-filter-dimension-filters-pill-${key}-slot`), "layout", { nativeEvent: { layout: { x: 36, y: 0, width: 80, height: 34 } } });
  fireEvent.press(screen.getByTestId(`routine-filter-dimension-filters-pill-${key}-open`));
}

afterEach(() => {
  jest.restoreAllMocks();
  mockPush.mockClear();
  mockRequest = null;
});

describe("Filtrer par routine — demande de Hermann du 28/12/2026", () => {
  it("croix abaissée : marge haute du cercle égale à sa marge gauche ; titre centré dans la hauteur des boutons", async () => {
    await renderSheet();
    const header = StyleSheet.flatten(screen.getByTestId("screen-header").props.style);
    expect(header.paddingTop).toBe(SHEET_ACTIONS_TOP_INSET);
    expect(header.paddingHorizontal).toBe(layout.screenGutter);
    // Haut du cercle de 38 = marge haute + (48 − 38) / 2 = 16, sa marge gauche.
    expect(SHEET_ACTIONS_TOP_INSET + (dimensions.header.contentHeight - dimensions.backAction.visualCircle) / 2).toBe(layout.screenGutter);
    // Titre : couche posée sur la même hauteur que la rangée des boutons (de la marge haute au bas de l'en-tête), centrée.
    const title = StyleSheet.flatten(screen.getByTestId("screen-header-title-layer").props.style);
    expect(title).toMatchObject({ top: SHEET_ACTIONS_TOP_INSET, bottom: 0, justifyContent: "center", alignItems: "center" });
    expect(header).toMatchObject({ alignItems: "center", minHeight: SHEET_ACTIONS_TOP_INSET + dimensions.header.contentHeight });
  });

  it("dégradé de fond depuis le haut de la feuille, sans zone de contexte colorée ; couleurs et positions", async () => {
    await renderSheet();
    expect(screen.queryByTestId("screen-context-band")).toBeNull();
    fireEvent(screen.getByTestId("sheet-gradient-host"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } } });
    expect(screen.getByTestId("sheet-gradient", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("sheet-fixed-top-gradient", { includeHiddenElements: true })).toBeTruthy();
    // Haut : couleur de l'ancienne zone de contexte ; transition à 37,5 % ; #F2F2F7 uni ensuite.
    expect(SHEET_GRADIENT_TOP).toBe(CALENDAR_PALETTE.context);
    expect(SHEET_GRADIENT_BOTTOM).toBe("#F2F2F7");
    expect(SHEET_GRADIENT_TRANSITION).toBeGreaterThanOrEqual(0.35);
    expect(SHEET_GRADIENT_TRANSITION).toBeLessThanOrEqual(0.4);
    expect(sheetGradientColorAt(0, 800)).toBe("#EAEAFF");
    expect(sheetGradientColorAt(150, 800)).toBe("#EEEEFB");
    expect(sheetGradientColorAt(300, 800)).toBe("#F2F2F7");
    expect(sheetGradientColorAt(780, 800)).toBe("#F2F2F7");
    // Le fondu de la zone du bouton arrive sur #F2F2F7, et non sur du blanc.
    expect(String(StyleSheet.flatten(screen.getByTestId("routine-filter-action-zone-gradient").props.style).experimental_backgroundImage)).toContain("#F2F2F7");
  });

  it("deux lignes du catalogue des séances : recherche et Tri (inactif), puis bouton rond et pastilles Format, Spécialité, Catégorie, Zones, Matériel", async () => {
    await renderSheet();
    const line1 = screen.getByTestId("routine-filter-context-line1");
    expect(within(line1).getByTestId("routine-filter-search")).toBeTruthy();
    expect(within(line1).getByTestId("routine-filter-sort").props.accessibilityState).toMatchObject({ disabled: true });
    for (const key of ["formats", "specialties", "categories", "bodyZones", "equipment"]) {
      expect(screen.getByTestId(`routine-filter-dimension-filters-pill-${key}`)).toBeTruthy();
    }
    // Sans programme proposé : pas de pastille Programmes (28/12/2026) ; Familles gestuelles jamais en pastille : feuille globale.
    expect(screen.queryByTestId("routine-filter-dimension-filters-pill-programs")).toBeNull();
    expect(screen.queryByTestId("routine-filter-dimension-filters-pill-gesturalFamilies")).toBeNull();
    // Recherche inchangée.
    fireEvent.changeText(screen.getByTestId("routine-filter-search"), "genou");
    expect(shown()).toEqual(["routine-filter-card-r2"]);
  });

  it("pastille Format : fenêtre avec voile, chiffres en routines, filtre et effacement ; résultats identiques au critère d'avant", async () => {
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(16, 200, 343, 44);
    });
    await renderSheet();
    openPill("formats");
    expect(screen.getByTestId("routine-filter-dimension-panel-veil")).toBeTruthy();
    expect(screen.getByTestId("routine-filter-dimension-menu-option-EMOM")).toHaveTextContent("EMOM · 1");
    const opened = listFadeKey("routine-filter-list-fade");
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-option-EMOM"));
    expect(shown()).toEqual(["routine-filter-card-r1"]);
    // Un filtre refait le fondu de toute la liste (règle des listes) ; la recherche non (28/12/2026).
    expect(listFadeKey("routine-filter-list-fade")).not.toBe(opened);
    expect(screen.getByTestId("routine-filter-dimension-menu-count")).toHaveTextContent("1 routine correspondante");
    // Même résultat que le critère « Format » de la feuille globale (`movementFormats`).
    const before: SessionCatalogueFilters = { ...EMPTY_SESSION_FILTERS, movementFormats: new Set(["EMOM"]) };
    expect(choices.filter((choice) => matchesRoutineFilter([sessions.get(`s-${choice.routine.id}`)!], before, new Map())).map((choice) => choice.routine.id)).toEqual(["r1"]);
    // « Effacer (1) » : liste complète.
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-action"));
    expect(shown()).toEqual(["routine-filter-card-r1", "routine-filter-card-r2"]);
  });

  it("bouton rond : vide, il ouvre la feuille globale (Programmes compris) ; plein, il efface tous les filtres", async () => {
    await renderSheet();
    fireEvent.press(screen.getByTestId("routine-filter-filter"));
    expect(mockPush).toHaveBeenLastCalledWith("/catalogue-filters");
    expect(mockRequest).toMatchObject({ kind: "sessions", routines: true });
    act(() => {
      (mockRequest as Extract<FilterSheetRequest, { kind: "sessions" }>).onApply({ ...EMPTY_SESSION_FILTERS, programIds: new Set(["p1"]) }, ["Programme"]);
    });
    expect(shown()).toEqual(["routine-filter-card-r2"]);
    mockPush.mockClear();
    fireEvent.press(screen.getByTestId("routine-filter-filter"));
    expect(mockPush).not.toHaveBeenCalled();
    expect(shown()).toEqual(["routine-filter-card-r1", "routine-filter-card-r2"]);
  });

  it("pastilles portées par les critères de la feuille : Spécialité → `specialties`, Matériel → `equipment` (par nom) ; chiffres par facettes", () => {
    const filters = withRoutineDimension(withRoutineDimension(EMPTY_SESSION_FILTERS, "specialties", new Set(["kine"])), "equipment", new Set(["Élastique"]));
    expect(filters.specialties).toEqual(new Set(["kine"]));
    expect(filters.equipment).toEqual(new Set(["Élastique"]));
    expect(filters.specialtyIds).toBeUndefined();
    expect(filters.equipmentIds).toBeUndefined();
    expect(routineDimensionSelection(filters, "equipment")).toEqual(new Set(["Élastique"]));
    const candidates = choices.map((choice) => ({ routine: choice.routine, sessions: [sessions.get(`s-${choice.routine.id}`)!] }));
    // EMOM choisi : chaque option du Format compte ses routines, le choix de sa propre dimension ignoré ; Catégorie : EMOM appliqué.
    const chosen = withRoutineDimension(EMPTY_SESSION_FILTERS, "formats", new Set(["EMOM"]));
    expect(routineOptionCounts(candidates, "", chosen, new Map(), "formats", ["EMOM", "FREE"])).toEqual(new Map([["EMOM", 1], ["FREE", 1]]));
    expect(routineOptionCounts(candidates, "", chosen, new Map(), "categories", ["c1"])).toEqual(new Map([["c1", 0]]));
  });
});

/**
 * Hermann, 28/12/2026 (« Les filtres Programmes et Familles gestuelles n'ont pas de pastille dans « Filtrer par routine », ils passent par
 * le bouton rond. On ajoute une pastille Programmes ? » — « oui une pastille Programme ») : pastille Programmes en tête, même critère que
 * la section « Programmes » de la feuille globale.
 */
describe("Filtrer par routine — pastille Programmes (28/12/2026)", () => {
  const programs = [
    { id: "p1", name: "Rééducation genou" },
    { id: "p2", name: "Prépa trail" },
  ];
  const mockWindow = () =>
    jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
      (args[0] as (x: number, y: number, width: number, height: number) => void)(16, 200, 343, 44);
    });

  it("présente en tête de rangée avec des programmes, libellé « Programme » (singulier, comme Format) ; absente sans programme (liste vide)", async () => {
    await renderSheet(programs);
    const pill = screen.getByTestId("routine-filter-dimension-filters-pill-programs");
    expect(pill).toHaveTextContent(/Programme(?!s)/);
    const keys = screen
      .queryAllByTestId(/^routine-filter-dimension-filters-pill-[a-zA-Z]+$/)
      .map((node) => String(node.props.testID).replace("routine-filter-dimension-filters-pill-", ""));
    expect(keys[0]).toBe("programs");
    screen.unmount();
    await renderSheet([]);
    expect(screen.queryByTestId("routine-filter-dimension-filters-pill-programs")).toBeNull();
  });

  it("fenêtre « Programmes » : chiffres en routines, choix = même résultat que la feuille globale, effacement", async () => {
    mockWindow();
    await renderSheet(programs);
    openPill("programs");
    expect(screen.getByTestId("routine-filter-dimension-menu-title")).toHaveTextContent("Programmes");
    expect(screen.getByTestId("routine-filter-dimension-menu-option-p1")).toHaveTextContent("Rééducation genou · 1");
    expect(screen.getByTestId("routine-filter-dimension-menu-option-p2")).toHaveTextContent("Prépa trail · 0");
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-option-p1"));
    expect(shown()).toEqual(["routine-filter-card-r2"]);
    // Même résultat que la section « Programmes » de la feuille globale (`programIds`).
    const global: SessionCatalogueFilters = { ...EMPTY_SESSION_FILTERS, programIds: new Set(["p1"]) };
    expect(
      choices
        .filter((choice) => matchesRoutineFilter([sessions.get(`s-${choice.routine.id}`)!], global, new Map(), choice.routine.programId ?? null))
        .map((choice) => choice.routine.id),
    ).toEqual(["r2"]);
    expect(screen.getByTestId("routine-filter-dimension-menu-count")).toHaveTextContent("1 routine correspondante");
    // Programme à 0 non choisi : sans effet.
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-option-p2"));
    expect(shown()).toEqual(["routine-filter-card-r2"]);
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-action"));
    expect(shown()).toEqual(["routine-filter-card-r1", "routine-filter-card-r2"]);
  });

  it("chiffres par facettes : le choix d'un autre filtre s'applique, celui des programmes non", () => {
    const candidates = choices.map((choice) => ({ routine: choice.routine, sessions: [sessions.get(`s-${choice.routine.id}`)!] }));
    const ownChosen = withRoutineDimension(EMPTY_SESSION_FILTERS, "programs", new Set(["p2"]));
    // Même champ que la section « Programmes » de la feuille globale.
    expect(ownChosen.programIds).toEqual(new Set(["p2"]));
    expect(routineDimensionSelection({ ...EMPTY_SESSION_FILTERS, programIds: new Set(["p1"]) }, "programs")).toEqual(new Set(["p1"]));
    expect(routineOptionCounts(candidates, "", ownChosen, new Map(), "programs", ["p1", "p2"])).toEqual(new Map([["p1", 1], ["p2", 0]]));
    const emom = withRoutineDimension(EMPTY_SESSION_FILTERS, "formats", new Set(["EMOM"]));
    expect(routineOptionCounts(candidates, "", emom, new Map(), "programs", ["p1"])).toEqual(new Map([["p1", 0]]));
    expect(routineOptionCounts(candidates, "genou", EMPTY_SESSION_FILTERS, new Map(), "programs", ["p1"])).toEqual(new Map([["p1", 1]]));
  });

  it("état partagé avec la feuille globale : un seul critère ; le bouton rond efface la pastille, un choix de la feuille la remplit", async () => {
    mockWindow();
    await renderSheet(programs);
    openPill("programs");
    fireEvent.press(screen.getByTestId("routine-filter-dimension-menu-option-p1"));
    fireEvent.press(screen.getByTestId("routine-filter-dimension-filters-pill-programs-open"));
    await flush();
    expect(screen.getByTestId("routine-filter-dimension-filters-pill-programs")).toHaveTextContent("Rééducation genou");
    // Bouton rond plein : il efface tout, pastille comprise ; vide, il ouvre la feuille globale avec les mêmes programmes.
    fireEvent.press(screen.getByTestId("routine-filter-filter"));
    expect(shown()).toEqual(["routine-filter-card-r1", "routine-filter-card-r2"]);
    expect(screen.getByTestId("routine-filter-dimension-filters-pill-programs")).not.toHaveTextContent("Rééducation genou");
    fireEvent.press(screen.getByTestId("routine-filter-filter"));
    expect(mockRequest).toMatchObject({ kind: "sessions", routines: true, programs });
    act(() => {
      (mockRequest as Extract<FilterSheetRequest, { kind: "sessions" }>).onApply({ ...EMPTY_SESSION_FILTERS, programIds: new Set(["p1"]) }, ["Rééducation genou"]);
    });
    expect(screen.getByTestId("routine-filter-dimension-filters-pill-programs")).toHaveTextContent("Rééducation genou");
    expect(shown()).toEqual(["routine-filter-card-r2"]);
    // Effacement de la pastille (croix) : critère retiré.
    fireEvent.press(screen.getByTestId("routine-filter-dimension-filters-pill-programs-clear"));
    expect(shown()).toEqual(["routine-filter-card-r1", "routine-filter-card-r2"]);
  });
});
