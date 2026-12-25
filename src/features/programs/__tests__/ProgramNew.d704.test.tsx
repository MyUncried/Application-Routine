/**
 * D-704 (Hermann, 15/12/2026 ; 19/12/2026 : « on peut développer ce qui existe (libre et décharge), et laisser désactiver le reste ») :
 * page « Nouveau programme », carte de création ouverte depuis un format, « Partir d'un de mes programmes ».
 */
import { colors } from "@/shared/ui/tokens";
import { StyleSheet } from "react-native";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Picker as SwiftUIPicker } from "@expo/ui/swift-ui";
import { NavigationContext } from "expo-router/react-navigation";

import { createDefaultProfile } from "@/domain/preferences/Profile";
import { PlanningService } from "@/features/planning/PlanningService";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ProgramCopySourceScreen } from "@/features/programs/ProgramCopySourceScreen";
import { ProgramNewScreen } from "@/features/programs/ProgramNewScreen";
import { ProgramService } from "@/features/programs/ProgramService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockDismiss = jest.fn();
const mockSetOptions = jest.fn();
const mockDispatch = jest.fn();
jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useFocusEffect: () => undefined,
    useNavigation: () => ({ setOptions: mockSetOptions, dispatch: mockDispatch, getState: () => ({ routes: [{ name: "program-new", key: "pn-1" }] }) }),
    useRouter: () => ({ push: mockPush, back: mockBack, dismiss: mockDismiss, navigate: jest.fn(), canGoBack: () => true }),
  };
});

let database: NodeSqliteDatabase;
let programs: ProgramService;
let ids = 0;
const NOW = new Date(2030, 7, 10, 12, 0);
let silhouette: "homme" | "femme" | null = null;
const profiles = {
  getProfile: jest.fn(async () => ({ ...createDefaultProfile("profile-1", NOW.toISOString()), silhouette })),
} as unknown as ProfileService;

beforeEach(async () => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockDismiss.mockClear();
  mockDispatch.mockClear();
  silhouette = null;
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  const planning = new PlanningService({ repository: new SqliteRoutineRepository(database), newId: () => `r-${++ids}`, now: () => NOW, occurrenceExecutions: async () => [] });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, transaction: sqliteProgramTransaction(database), newId: () => `p-${++ids}`, now: () => NOW });
});
afterEach(() => database.close());

const wrap = (children: React.ReactNode) => (
  <TestSafeAreaProvider>
    <ProfileServiceContext.Provider value={profiles}>
      <ProgramServiceContext.Provider value={programs}>{children}</ProgramServiceContext.Provider>
    </ProfileServiceContext.Provider>
  </TestSafeAreaProvider>
);

async function flush() {
  await act(async () => {
    for (let index = 0; index < 8; index += 1) await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** D-633 : couleur du cadenas de « Date de fin » (corps du `LockGlyph` de l'écran du programme, réutilisé). */
const lockTint = (testID: string): unknown => {
  const body = screen.getByTestId(testID).children[1];
  return typeof body === "string" ? undefined : (StyleSheet.flatten(body?.props.style) as { backgroundColor?: unknown } | undefined)?.backgroundColor;
};

const valueOf = (testID: string) => JSON.stringify(screen.getByTestId(testID).props.accessibilityLabel);
function textOf(node: { props: { children?: unknown } }): string {
  const walk = (value: unknown): string => {
    if (value === null || value === undefined || typeof value === "boolean") return "";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (Array.isArray(value)) return value.map(walk).join("");
    if (typeof value === "object" && "props" in (value as object)) {
      const props = (value as { props: { children?: unknown; label?: unknown } }).props;
      // « Valeur modifiable » de la phrase : son libellé.
      return typeof props.label === "string" ? props.label : walk(props.children);
    }
    return "";
  };
  return walk(node.props.children);
}

describe("D-704 — page « Nouveau programme »", () => {
  // Hermann, 20/12/2026 : « on ne sait pas qu'on a appuyé, il faudrait une animation sur la carte, qu'elle grossisse avec un effet ombre ».
  it("appui sur un format : cadre d'ombre autour de la carte, appui branché (grossit puis revient, ombre gardée jusqu'à la modale)", async () => {
    render(wrap(<ProgramNewScreen />));
    await flush();
    // Le simulacre Reanimated recrée les valeurs animées à chaque rendu : la pulsation et l'ombre sont vérifiées sur iPhone (recette).
    expect(StyleSheet.flatten(screen.getByTestId("program-new-format-FREE-press").props.style)).toMatchObject({ borderRadius: 16, shadowColor: "#000000", shadowRadius: 12, shadowOffset: { width: 0, height: 6 } });
    expect(StyleSheet.flatten(screen.getByTestId("program-new-format-FREE-press").props.style).backgroundColor).toBeUndefined();
    const card = screen.getByTestId("program-new-format-FREE");
    fireEvent(card, "pressIn");
    fireEvent(card, "pressOut");
    fireEvent.press(card);
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/program-sheet", params: { format: "FREE" } });
  });

  it("20/12/2026 : tous les formats actifs, Reprise juste sous Programme libre ; « Utiliser un modèle » grisé et inactif", async () => {
    render(wrap(<ProgramNewScreen />));
    await flush();
    expect(screen.getByText("Nouveau programme")).toBeTruthy();
    const order = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && /^program-new-format-[A-Z_]+$/.test(node.props.testID) && node.props.accessibilityState !== undefined).map((node) => node.props.testID);
    expect([...new Set(order)]).toEqual(["program-new-format-FREE", "program-new-format-RECOVERY", "program-new-format-BLOCKS", "program-new-format-DELOAD", "program-new-format-TARGET_DATE"]);
    expect(screen.getByText("Reprise")).toBeTruthy();
    expect(screen.getByText("Revenir après une blessure, étape par étape")).toBeTruthy();
    expect(screen.getByText("Cycles avec allègement")).toBeTruthy();
    expect(screen.getByTestId("program-new-template").props.accessibilityState).toMatchObject({ disabled: true });
    expect(mockPush).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("program-new-format-DELOAD"));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/program-sheet", params: { format: "DELOAD" } });
    fireEvent.press(screen.getByLabelText("Fermer sans créer de programme"));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("« Partir d'un de mes programmes » ouvre la liste des programmes ; un double toucher n'ouvre qu'une fois", async () => {
    render(wrap(<ProgramNewScreen />));
    await flush();
    fireEvent.press(screen.getByTestId("program-new-copy"));
    fireEvent.press(screen.getByTestId("program-new-format-FREE"));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith("/program-copy-source");
  });

  it("photos : jeu femme avec la silhouette femme, jeu homme sans préférence", async () => {
    silhouette = "femme";
    const view = render(wrap(<ProgramNewScreen />));
    await flush();
    const femme = screen.getByTestId("program-new-format-FREE-photo").props.source;
    view.unmount();
    silhouette = null;
    render(wrap(<ProgramNewScreen />));
    await flush();
    const homme = screen.getByTestId("program-new-format-FREE-photo").props.source;
    expect(JSON.stringify(femme)).toContain("femme-libre");
    expect(JSON.stringify(homme)).toContain("homme-libre");
    expect(JSON.stringify(screen.getByTestId("program-new-format-RECOVERY-photo").props.source)).toContain("homme-reprise");
  });
});

describe("D-704 — carte de création", () => {
  // Hermann, 20/12/2026 (délai avant la carte) : écran transparent ouvert sans fondu ; fondu rétabli une fois la carte affichée.
  it("carte affichée : le fondu de l'écran est rétabli pour les fermetures", async () => {
    mockSetOptions.mockClear();
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    expect(mockSetOptions).not.toHaveBeenCalled();
    fireEvent(screen.getByTestId("program-period-popover"), "show");
    expect(mockSetOptions).toHaveBeenCalledWith({ animation: "fade" });
  });

  // Hermann, 20/12/2026 : « la coche doit être grisée tant qu'on n'a pas donné un nom au programme ».
  it("nom écrit en gras et en noir (Hermann, 20/12/2026)", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    expect(StyleSheet.flatten(screen.getByTestId("program-format-name").props.style)).toMatchObject({ fontFamily: "Inter_700Bold", fontWeight: "700", color: colors.textPrimary });
  });

  it("coche grisée et sans effet tant que le nom est vide (espaces compris) ; bleue dès qu'un nom est saisi", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    const check = () => screen.getByTestId("program-format-header-validate");
    expect(StyleSheet.flatten(check().props.style).backgroundColor).toBe(colors.disabled);
    expect(check().props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(check());
    expect(screen.getByTestId("program-period")).toBeTruthy();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "   ");
    expect(check().props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    expect(StyleSheet.flatten(check().props.style).backgroundColor).toBe(colors.wheelActionValidateBackground);
    expect(check().props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.changeText(screen.getByTestId("program-format-name"), "");
    expect(check().props.accessibilityState).toMatchObject({ disabled: true });
  });

  // Hermann, 20/12/2026 : « Les boutons annuler et valider des modales de programme ne sont pas standards. »
  it("croix et coche standard sur la photo : pictogrammes partagés, coche sur cercle bleu de 38", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    expect(screen.getByTestId("program-format-header-cancel-icon")).toBeTruthy();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    const validate = StyleSheet.flatten(screen.getByTestId("program-format-header-validate").props.style);
    expect(validate).toMatchObject({ width: 38, height: 38, backgroundColor: colors.wheelActionValidateBackground, position: "absolute", top: 12, right: 12 });
    expect(StyleSheet.flatten(screen.getByTestId("program-format-header-cancel").props.style)).toMatchObject({ position: "absolute", top: 12, left: 12 });
    expect(within(screen.getByTestId("program-format-header")).queryByText("✕")).toBeNull();
    expect(within(screen.getByTestId("program-format-header")).queryByText("✓")).toBeNull();
  });

  it("Programme libre : carte des dates ouverte, coiffée de la photo, ligne Nom ; mêmes lignes et règles que la carte actuelle", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    expect(within(screen.getByTestId("program-format-header")).getByText("Programme libre")).toBeTruthy();
    expect(screen.queryByTestId("program-period-header")).toBeNull();
    // Carte actuelle : Début, Phases, Durée, Date de fin (cadenas, D-633 du 20/12/2026), Suivi de la douleur, Thème — réglage par défaut (D-701 : lundi suivant, 4 semaines).
    expect(valueOf("program-period-start")).toContain("lun. 12 août 2030");
    expect(screen.getByTestId("program-phases-label")).toBeTruthy();
    expect(valueOf("program-period-duration")).toContain("4 semaines");
    expect(valueOf("program-period-end")).toContain("8 sept. 2030");
    expect(screen.queryByTestId("program-format-cycles")).toBeNull();
    expect(screen.queryByTestId("program-format-structure")).toBeNull();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    // Coche : la carte se ferme, l'écran du programme reste en création, nommé.
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    expect(screen.queryByTestId("program-period")).toBeNull();
    expect(screen.getByTestId("program-name").props.value).toBe("Genou");
    expect(mockBack).not.toHaveBeenCalled();
  });

  it("recette du 20/12/2026 : carte posée sur la page des formats, écran du programme invisible jusqu'à la coche", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    expect(screen.getByTestId("program-screen-fade")).toHaveStyle({ opacity: 0 });
    // Verre natif du bouton « + » : jamais sous l'opacité animée de l'écran.
    expect(screen.getByTestId("program-floating-create", { includeHiddenElements: true })).toBeTruthy();
    expect(within(screen.getByTestId("program-screen-fade")).queryByTestId("program-floating-create", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId("program-floating-create-face-reveal", { includeHiddenElements: true })).toHaveStyle({ opacity: 0 });
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Force");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await waitFor(() => expect(screen.getByTestId("program-screen-fade")).toHaveStyle({ opacity: 1 }));
    await waitFor(() => expect(screen.getByTestId("program-floating-create-face-reveal")).toHaveStyle({ opacity: 1 }));
  });

  it("recette du 20/12/2026 : carte rouverte depuis l'écran du programme, croix : retour au programme, pas aux formats", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    fireEvent.press(screen.getByTestId("program-start-date"));
    await flush();
    expect(screen.getByTestId("program-period")).toBeTruthy();
    fireEvent.press(screen.getByTestId("program-format-header-cancel"));
    await flush();
    expect(screen.queryByTestId("program-period")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it("croix de la carte : retour à la page des formats", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-format-header-cancel"));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("Cycles avec allègement : 3 cycles de 3 semaines de charge et 1 allégée ; Durée et Fin calculées ; structure créée", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    expect(within(screen.getByTestId("program-format-header")).getByText("Cycles avec allègement")).toBeTruthy();
    expect(valueOf("program-format-cycles")).toContain("3");
    // 22/12/2026 : « Semaines de charge », nombre seul, « Puis 1 semaine allégée. ».
    expect(valueOf("program-format-load")).toContain("Semaines de charge, 3");
    expect(screen.getByText("Puis 1 semaine allégée.")).toBeTruthy();
    expect(valueOf("program-period-duration")).toContain("12 semaines");
    expect(screen.getByTestId("program-period-duration").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId("program-period-end").props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("program-phases-label")).toBeNull();
    const chips = () => within(screen.getByTestId("program-format-structure")).getAllByText(/^(Charge \d|A)$/);
    // Recette du 20/12/2026 : frise sans libellé « Structure créée » ; lignes de la carte d'un format à 40.
    expect(screen.queryByText("Structure créée")).toBeNull();
    expect(screen.getByTestId("program-format-cycles")).toHaveStyle({ height: 40 });
    expect(chips().map((node) => node.props.children)).toEqual(["Charge 1", "A", "Charge 2", "A", "Charge 3", "A"]);
    // Nombre de cycles : 2 → 2 cycles, 8 semaines.
    fireEvent.press(screen.getByTestId("program-format-cycles"));
    await act(async () => {
      within(screen.getByTestId("program-format-cycles-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker)[0]!.props.onSelectionChange(2);
    });
    expect(valueOf("program-period-duration")).toContain("8 semaines");
    expect(chips()).toHaveLength(4);
    // Charge : 4 semaines → 2 × (4 + 1) = 10 semaines.
    fireEvent.press(screen.getByTestId("program-format-load"));
    await act(async () => {
      within(screen.getByTestId("program-format-load-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker)[0]!.props.onSelectionChange(4);
    });
    expect(valueOf("program-period-duration")).toContain("10 semaines");
  });

  it("Cycles avec allègement, rythme Personnalisée de 10 jours : « Suivie d'une période allégée. », durée = 3 × 4 périodes", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-period-period"));
    const pickers = () => within(screen.getByTestId("program-period-period-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker);
    act(() => pickers()[0]!.props.onSelectionChange("ROLLING"));
    act(() => pickers()[1]!.props.onSelectionChange(10));
    expect(screen.getByText("Puis 1 période allégée.")).toBeTruthy();
    expect(valueOf("program-format-load")).toContain("3");
    expect(valueOf("program-period-duration")).toContain("120 jours");
  });

  it("recette du 21/12/2026, points 208 et 209 : croix touchée pendant que la feuille se referme — l'écran ne se ferme qu'à la fin de la transition", async () => {
    const listeners = new Map<string, Set<(event?: unknown) => void>>();
    const navigation = {
      addListener: (event: string, handler: (event?: unknown) => void) => {
        const set = listeners.get(event) ?? new Set();
        set.add(handler);
        listeners.set(event, set);
        return () => set.delete(handler);
      },
      getParent: () => undefined,
    };
    const emit = (event: string, data?: unknown) => listeners.get(event)?.forEach((handler) => handler(data === undefined ? undefined : { data }));
    render(
      wrap(
        <NavigationContext.Provider value={navigation as never}>
          <ProgramSheetScreen params={{ format: "FREE" }} />
        </NavigationContext.Provider>,
      ),
    );
    await flush();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Force");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    // Feuille (Rattacher, Planifier) ouverte puis validée : retour sur l'écran, transition native en cours.
    act(() => emit("blur"));
    act(() => emit("focus"));
    fireEvent.press(screen.getByLabelText("Fermer sans enregistrer"));
    await flush();
    expect(mockDismiss).not.toHaveBeenCalled();
    act(() => emit("transitionEnd", { closing: false }));
    await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith(2));
  });

  it("Cycles avec allègement enregistré : phases Charge N / Allégée N ; retour au catalogue", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Force");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    fireEvent.press(screen.getByLabelText("Enregistrer le programme"));
    await flush();
    await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith(2));
    // Recette du 22/12/2026 (choix A) : la page « Nouveau programme » se ferme en fondu avec l'écran.
    expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ type: "SET_PARAMS", payload: { params: { closeFade: "1" } }, source: "pn-1" }));
    const [summary] = await programs.listSummaries();
    // Hermann, 24/12/2026 : le format choisi est enregistré, pour la carte du catalogue.
    expect(summary!.program.format).toBe("DELOAD");
    const versions = await programs.calendarVersions(summary!.program.id);
    expect(versions[0]!.setting.phases.map((phase) => `${phase.name}:${phase.periods}`)).toEqual([
      "Charge 1:3",
      "Allégée 1:1",
      "Charge 2:3",
      "Allégée 2:1",
      "Charge 3:3",
      "Allégée 3:1",
    ]);
    expect(summary!.program.name).toBe("Force");
  });

  // Recette du 25/12/2026, point J (Hermann : « Programme cycle, semaine allégée en Pause : des séances restent planifiées sur les
  // semaines allégées ») : « + » › Planifier une séance enregistre le programme avec ses phases, pour que les créneaux de la routine
  // planifiée ignorent aussitôt les semaines allégées (D-711). [Programme enregistré sans ses phases jusqu'à la coche — remplacé.]
  it("Cycles avec allègement : « Planifier une séance » enregistre le programme avec ses charges et ses allégées", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Force");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    fireEvent.press(screen.getByTestId("program-floating-create"));
    fireEvent.press(screen.getByTestId("program-plan"));
    await flush();
    const [summary] = await programs.listSummaries();
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/planning", params: { programId: summary!.program.id } });
    const versions = await programs.calendarVersions(summary!.program.id);
    expect(versions[versions.length - 1]!.setting.phases.map((phase) => phase.cycle)).toEqual(["LOAD", "DELOAD", "LOAD", "DELOAD", "LOAD", "DELOAD"]);
  });
});

const picker = (drawer: string) => within(screen.getByTestId(drawer, { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker)[0]!;
const chipNames = () => screen.getAllByTestId(/^program-format-structure-\d+$/).map((node) => within(node).getByText(/./).props.children as string);
/** Libellés d'une roulette native (`SwiftUIText` de chaque valeur). */
const wheelLabels = (wheel: ReturnType<typeof picker>) => (wheel.props.children as { props: { children: string } }[]).map((item) => item.props.children);

describe("D-701 — début un lundi en hebdomadaire", () => {
  it("la roulette du Début ne propose que des lundis, affichés avec le jour ; un lundi choisi devient le début", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    const wheel = picker("program-period-start-drawer");
    const labels = wheelLabels(wheel);
    expect(labels.length).toBeGreaterThan(100);
    expect(labels.every((label) => label.startsWith("lun. "))).toBe(true);
    expect(labels[wheel.props.selection as number]).toBe("lun. 12 août 2030");
    act(() => wheel.props.onSelectionChange((wheel.props.selection as number) + 2));
    expect(valueOf("program-period-start")).toContain("lun. 26 août 2030");
  });

  it("recette du 21/12/2026 (plantage au défilement du Début) : calendrier de Fin replié sans borne basse ; ouvert, borne au Début", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    const endCalendar = () =>
      screen.getByTestId("program-period-end-drawer", { includeHiddenElements: true }).findAll(
        (node) => node.props.testID === "program-date-panel" && typeof node.props.onChange === "function",
      )[0]!;
    fireEvent.press(screen.getByTestId("program-period-start"));
    const selection = picker("program-period-start-drawer").props.selection as number;
    act(() => picker("program-period-start-drawer").props.onSelectionChange(selection + 6));
    expect(valueOf("program-period-start")).toContain("lun. 23 sept. 2030");
    expect(endCalendar().props.minimum).toBeUndefined();
    fireEvent.press(screen.getByTestId("program-period-end"));
    expect(endCalendar().props.minimum).toBe("2030-09-23");
  });

  it("Personnalisé → Hebdomadaire recale le Début sur le lundi suivant (mercredi → lundi), sans message", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    fireEvent.press(screen.getByTestId("program-period-period"));
    const pickers = () => within(screen.getByTestId("program-period-period-drawer", { includeHiddenElements: true })).UNSAFE_getAllByType(SwiftUIPicker);
    act(() => pickers()[0]!.props.onSelectionChange("ROLLING"));
    const calendar = screen.UNSAFE_root.findAll((node) => node.props.testID === "program-date-panel" && typeof node.props.onChange === "function")[0]!;
    act(() => calendar.props.onChange("2030-08-14"));
    expect(valueOf("program-period-start")).toContain("14 août 2030");
    act(() => pickers()[0]!.props.onSelectionChange("CALENDAR"));
    expect(valueOf("program-period-start")).toContain("lun. 19 août 2030");
  });
});

describe("D-704 — Reprise, Blocs, Objectif date (20/12/2026)", () => {
  it("Reprise : Durée 6 semaines par défaut ; Mobilité, Renforcement, Retour au sport ; 7 → 2/2/3 ; Fin calculée", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "RECOVERY" }} />));
    await flush();
    expect(within(screen.getByTestId("program-format-header")).getByText("Reprise")).toBeTruthy();
    expect(valueOf("program-format-span")).toContain("6 semaines");
    expect(valueOf("program-period-end")).toContain("22 sept. 2030");
    expect(screen.getByTestId("program-period-end").props.accessibilityState).toMatchObject({ disabled: true });
    expect(chipNames()).toEqual(["Mobilité", "Renforcement", "Retour au sport"]);
    fireEvent.press(screen.getByTestId("program-format-span"));
    await act(async () => picker("program-format-span-drawer").props.onSelectionChange(7));
    expect(valueOf("program-format-span")).toContain("7 semaines");
    expect(valueOf("program-period-end")).toContain("29 sept. 2030");
  });

  it("Blocs : Durée 9 semaines par défaut (12 au plus) ; Volume, Intensité, Pic de forme ; 4 semaines", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "BLOCKS" }} />));
    await flush();
    expect(valueOf("program-format-span")).toContain("9 semaines");
    expect(chipNames()).toEqual(["Volume", "Intensité", "Pic de forme"]);
    const values = wheelLabels(picker("program-format-span-drawer"));
    expect(values[values.length - 1]).toBe("12 semaines");
    fireEvent.press(screen.getByTestId("program-format-span"));
    await act(async () => picker("program-format-span-drawer").props.onSelectionChange(4));
    expect(valueOf("program-format-span")).toContain("4 semaines");
    expect(valueOf("program-period-end")).toContain("8 sept. 2030");
  });

  it("Objectif date : Durée calculée en gris ; fin fixe activée non désactivable ; échéance un samedi ; moins de 4 périodes : « Préparation »", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "TARGET_DATE" }} />));
    await flush();
    expect(valueOf("program-period-duration")).toContain("16 semaines");
    expect(screen.getByTestId("program-period-duration").props.accessibilityState).toMatchObject({ disabled: true });
    expect(valueOf("program-period-end")).toContain("1er déc. 2030");
    expect(screen.getByText("Jour J : les phases sont calculées à rebours.")).toBeTruthy();
    // D-633, 20/12/2026 : cadenas fermé, grisé, non modifiable.
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin fixe");
    expect(screen.getByTestId("program-end-lock").props.accessibilityState).toMatchObject({ disabled: true });
    expect(lockTint("program-end-lock-closed")).toBe(colors.textSecondary);
    fireEvent.press(screen.getByTestId("program-end-lock"));
    expect(screen.getByTestId("program-end-lock").props.accessibilityLabel).toBe("Date de fin fixe");
    expect(chipNames()).toEqual(["Base", "Développement", "Affûtage"]);
    fireEvent.press(screen.getByTestId("program-period-end"));
    const endCalendar = () => screen.getByTestId("program-period-end-drawer", { includeHiddenElements: true }).findAll((node) => node.props.testID === "program-date-panel" && typeof node.props.onChange === "function")[0]!;
    act(() => endCalendar().props.onChange("2030-11-30"));
    expect(valueOf("program-period-end")).toContain("30 nov. 2030");
    act(() => endCalendar().props.onChange("2030-08-31"));
    expect(chipNames()).toEqual(["Préparation"]);
  });
});

describe("D-704 — « Partir d'un de mes programmes »", () => {
  it("liste au format du catalogue ; une carte ouvre « Dupliquer le programme » ; la copie faite, retour au catalogue", async () => {
    const created = await programs.createProgram({ name: "Rééducation genou", objective: "", startDate: "2030-08-01", endDate: "2030-09-30", painTracking: false });
    if (created.status !== "SAVED") throw new Error(created.status);
    render(wrap(<ProgramCopySourceScreen />));
    await flush();
    expect(screen.getByTestId(`program-card-${created.program.id}`)).toBeTruthy();
    // Hermann, 24/12/2026 : même carte que le catalogue (PROG 7f).
    expect(screen.getByTestId(`program-card-${created.program.id}-photo`)).toBeTruthy();
    fireEvent.press(screen.getByTestId(`program-copy-source-${created.program.id}`));
    await flush();
    expect(screen.getByTestId("program-copy-sheet")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("Dupliquer le programme"));
    await flush();
    await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith(2));
    expect(await programs.listSummaries()).toHaveLength(2);
  });
});

describe("D-633 — carte des dates : suivi de la douleur et date de fin (Hermann, 20/12/2026)", () => {
  it("symbole du suivi de la douleur juste après le libellé (20, à 6, décoratif) ; interrupteur toujours à droite", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    const symbol = screen.getByTestId("program-pain-symbol", { includeHiddenElements: true });
    expect(symbol.props.accessible).toBe(false);
    expect(symbol.props.accessibilityElementsHidden).toBe(true);
    expect(symbol.props.pointerEvents).toBe("none");
    expect(StyleSheet.flatten(screen.getByTestId("program-pain-symbol-icon", { includeHiddenElements: true }).props.style)).toMatchObject({ width: 20, height: 20 });
    const labelRow = screen.getByTestId("program-pain-label");
    expect(StyleSheet.flatten(labelRow.props.style)).toMatchObject({ flexDirection: "row", gap: 6 });
    expect(within(labelRow).getByText("Suivi de la douleur")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("program-pain").props.style)).toMatchObject({ justifyContent: "space-between" });
    expect(within(labelRow).queryByTestId("program-pain-switch")).toBeNull();
  });

  it("carte de création : « Suivi de la douleur » juste avant « Thème de couleurs » ; consentement à la première activation ; enregistré", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "DELOAD" }} />));
    await flush();
    const order = screen.UNSAFE_root
      .findAll((node) => typeof node.props.testID === "string" && ["program-period-end", "program-pain", "program-period-theme"].includes(node.props.testID) && typeof node.type !== "string")
      .map((node) => node.props.testID as string);
    expect([...new Set(order)]).toEqual(["program-period-end", "program-pain", "program-period-theme"]);
    expect(within(screen.getByTestId("program-pain")).getByText("Suivi de la douleur")).toBeTruthy();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(false);
    fireEvent(screen.getByTestId("program-pain-switch"), "valueChange", true);
    await flush();
    expect(screen.getByTestId("pain-consent")).toBeTruthy();
    // Recette du 20/12/2026 : fenêtre présentée par la modale des dates (une seconde `Modal` à la racine n'apparaît pas sur iOS).
    expect(within(screen.getByTestId("program-period-popover")).getByTestId("pain-consent")).toBeTruthy();
    fireEvent.press(screen.getByTestId("pain-consent-allow"));
    await flush();
    expect(screen.getByTestId("program-pain-switch").props.value).toBe(true);
    expect(await programs.painConsentAt()).toBe(NOW.toISOString());
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    // Écran du programme : pas de ligne ; la phrase se termine par « avec suivi de la douleur ».
    expect(screen.queryByTestId("program-pain")).toBeNull();
    expect(textOf(screen.getByTestId("program-setting-phrase"))).toMatch(/, avec suivi de la douleur\.$/);
    fireEvent.press(screen.getByLabelText("Enregistrer le programme"));
    await flush();
    await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith(2));
    const [summary] = await programs.listSummaries();
    expect(summary!.program.painTracking).toBe(true);
  });

  it("carte de création : « Fin du programme » (22/12/2026), cadenas ouvert (fin libre) devant la date ; le toucher le ferme (fin fixe) ; la date reste modifiable ; plus de ligne « Date de fin fixe »", async () => {
    render(wrap(<ProgramSheetScreen params={{ format: "FREE" }} />));
    await flush();
    expect(within(screen.getByTestId("program-period-end")).getByText("Fin du programme")).toBeTruthy();
    expect(screen.queryByText("Date de fin fixe")).toBeNull();
    const lock = () => screen.getByTestId("program-end-lock");
    expect(lock().props.accessibilityLabel).toBe("Date de fin libre");
    expect(lockTint("program-end-lock-open")).toBe(colors.primary);
    // Recette du 20/12/2026 : ouvert, l'anse touche le socle (décalée à droite, non relevée) ; 10 entre le cadenas et la date.
    const shackle = screen.getByTestId("program-end-lock-open").children[0];
    expect(typeof shackle === "string" ? null : StyleSheet.flatten(shackle!.props.style).transform).toEqual([{ translateX: 4.5 }]);
    const gaps = screen.getByTestId("program-period-end").findAll((node) => typeof node.type === "string" && StyleSheet.flatten(node.props.style)?.gap !== undefined);
    expect(gaps.map((node) => StyleSheet.flatten(node.props.style).gap)).toEqual([10]);
    fireEvent.press(lock());
    expect(lock().props.accessibilityLabel).toBe("Date de fin fixe");
    expect(lockTint("program-end-lock-closed")).toBe(colors.primary);
    fireEvent.press(lock());
    expect(lock().props.accessibilityLabel).toBe("Date de fin libre");
    fireEvent.press(screen.getByTestId("program-period-end"));
    expect(screen.getByTestId("program-period-end-drawer").props.accessibilityElementsHidden).toBe(false);
    fireEvent.press(lock());
    fireEvent.changeText(screen.getByTestId("program-format-name"), "Genou");
    fireEvent.press(screen.getByTestId("program-format-header-validate"));
    await flush();
    fireEvent.press(screen.getByLabelText("Enregistrer le programme"));
    await flush();
    await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith(2));
    const [summary] = await programs.listSummaries();
    expect(summary!.program.endFixed).toBe(true);
  });
});
