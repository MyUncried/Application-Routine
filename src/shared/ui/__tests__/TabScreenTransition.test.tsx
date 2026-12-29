import { fireEvent, render, screen } from "@testing-library/react-native";
import { act, renderRouter, screen as routerScreen } from "expo-router/testing-library";
import { router, useIsFocused } from "expo-router";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { MOTION_FADE_MS, MOTION_TAB_FADE_MS } from "@/shared/ui/motion";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { colors } from "@/shared/ui/tokens";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { TopTabPanes } from "@/shared/ui/TopTabPanes";

/**
 * Décision de Hermann du 27/12/2026, à propos du fondu de changement de segment du Catalogue : « l'animation est la parfaite, elle
 * est à utiliser pour toutes les transitions d'écrans ». Décisions de Hermann du 27/12/2026 (« Pour les seuls onglets du haut
 * (Calendrier, Catalogues, Profil), on passe le fondu de 600 à 300 ms ? » — « ok » ; onglets gardés en mémoire — « ok »). Jest vérifie
 * le mécanisme ; le rendu du fondu se vérifie sur iPhone.
 *
 * Fondu d'arrivée d'un écran d'onglet : opacité animée sur le fil UI. Sous le simulacre de Reanimated (`jest.setup.js`), le style
 * rendu porte la valeur de départ de l'opacité : 0 pendant l'arrivée, 1 ensuite.
 * [`ScreenTransitionFade` (corps remonté avec `FADE_ENTERING` à chaque nouvelle clé) — remplacé le 27/12/2026 par `TopTabPanes`.]
 */
// Recette du 29/12/2026 : le fondu est rendu par un voile posé par-dessus l'écran (opacité 1 → 0) ; opacité visible du contenu
// = 1 − opacité du voile, 1 sans voile. [Opacité lue sur la vue qui contient l'écran — remplacé.]
function tabOpacity(name: string): unknown {
  const veil = routerScreen.queryByTestId(`tab-screen-transition-${name}-veil`, { includeHiddenElements: true });
  if (veil === null) return 1;
  return 1 - (StyleSheet.flatten(veil.props.style).opacity as number);
}
function fadeOpacity(testID: string): unknown {
  return StyleSheet.flatten(routerScreen.getByTestId(testID, { includeHiddenElements: true }).props.style).opacity;
}

describe("TabbedScreen — changement d'onglet", () => {
  function renderTabbed(value: "a" | "b") {
    return (
      <TestSafeAreaProvider>
        <TabbedScreen
          title="Catalogues"
          tabs={{ options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], value, onChange: jest.fn(), testID: "tabs" }}
          palette={{ context: colors.catalogueSessionsContext }}
        >
          <Text>{`corps ${value}`}</Text>
        </TabbedScreen>
      </TestSafeAreaProvider>
    );
  }

  it("le corps n'est plus remonté par l'en-tête (les onglets sont gardés par l'écran) ; l'en-tête reste en place", () => {
    const { rerender } = render(renderTabbed("a"));
    const header = screen.getByTestId("screen-header");
    const before = screen.getByTestId("tabbed-screen-content");
    rerender(renderTabbed("b"));
    expect(screen.getByTestId("tabbed-screen-content")).toBe(before);
    expect(screen.getByText("corps b")).toBeTruthy();
    expect(screen.getByTestId("screen-header")).toBe(header);
  });
});

describe("Barre d'onglets du bas — fondu d'arrivée des écrans", () => {
  let indexMounts = 0;

  function IndexRoute() {
    // Écran à onglets du haut gardés en mémoire (comme le Calendrier ou les Catalogues).
    const [view, setView] = useState<"x" | "y">("x");
    useEffect(() => {
      indexMounts += 1;
    }, []);
    return (
      <>
        <Text>index-screen</Text>
        <Pressable testID="index-switch" onPress={() => setView((current) => (current === "x" ? "y" : "x"))} />
        <TopTabPanes value={view} fade testID="index-panes" panes={{ x: <Text>vue x</Text>, y: <Text>vue y</Text> }} />
      </>
    );
  }
  function CalendarRoute() {
    // Onglet du haut qui change au moment où l'écran devient l'écran affiché (arrivée D-562) : un seul fondu, celui de l'écran.
    const focused = useIsFocused();
    return (
      <>
        <Text>calendar-screen</Text>
        <TopTabPanes value={focused ? "focused" : "blurred"} fade testID="calendar-panes" panes={{ focused: <Text>vue f</Text>, blurred: <Text>vue b</Text> }} />
      </>
    );
  }
  const Placeholder = (name: string) =>
    function Route() {
      return <Text>{name}</Text>;
    };

  function renderTabs() {
    indexMounts = 0;
    return renderRouter(
      {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        "(tabs)/_layout": require("../../../../app/(tabs)/_layout").default,
        "(tabs)/index": IndexRoute,
        "(tabs)/calendar": CalendarRoute,
        "(tabs)/history": Placeholder("history-screen"),
        "(tabs)/profile": Placeholder("profile-screen"),
        "(tabs)/profile-edit": Placeholder("profile-edit-screen"),
        "(tabs)/profile-privacy": Placeholder("profile-privacy-screen"),
      },
      { initialUrl: "/" },
    );
  }

  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  function advance(ms: number) {
    act(() => {
      jest.advanceTimersByTime(ms);
    });
  }

  it("aucun fondu à l'ouverture de l'application ; fondu de MOTION_FADE_MS à chaque écran affiché par la barre du bas", () => {
    renderTabs();
    expect(routerScreen.getByText("index-screen")).toBeTruthy();
    expect(tabOpacity("index")).toBe(1);

    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    expect(routerScreen.getByText("calendar-screen")).toBeTruthy();
    expect(tabOpacity("calendar")).toBe(0);
    advance(MOTION_TAB_FADE_MS);
    expect(tabOpacity("calendar")).toBe(0);
    advance(MOTION_FADE_MS - MOTION_TAB_FADE_MS);
    expect(tabOpacity("calendar")).toBe(1);

    fireEvent.press(routerScreen.getByTestId("navigation-tab-index"));
    expect(tabOpacity("index")).toBe(0);
    advance(MOTION_FADE_MS);
    expect(tabOpacity("index")).toBe(1);

    // État conservé : l'écran des Catalogues n'a jamais été remonté.
    expect(indexMounts).toBe(1);
  });

  it("onglets du haut du Profil (routes cachées de la barre) : MOTION_TAB_FADE_MS ; arrivée par la barre du bas : MOTION_FADE_MS", () => {
    renderTabs();
    fireEvent.press(routerScreen.getByTestId("navigation-tab-profile"));
    expect(tabOpacity("profile")).toBe(0);
    advance(MOTION_TAB_FADE_MS);
    expect(tabOpacity("profile")).toBe(0);
    advance(MOTION_FADE_MS - MOTION_TAB_FADE_MS);
    expect(tabOpacity("profile")).toBe(1);

    act(() => {
      router.navigate("/profile-edit");
    });
    expect(routerScreen.getByText("profile-edit-screen")).toBeTruthy();
    expect(tabOpacity("profile-edit")).toBe(0);
    advance(MOTION_TAB_FADE_MS);
    expect(tabOpacity("profile-edit")).toBe(1);

    act(() => {
      router.navigate("/profile-privacy");
    });
    expect(tabOpacity("profile-privacy")).toBe(0);
    advance(MOTION_TAB_FADE_MS);
    expect(tabOpacity("profile-privacy")).toBe(1);
  });

  it("onglet du haut qui change pendant l'arrivée de l'écran : un seul fondu, celui de l'écran", () => {
    renderTabs();
    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    advance(MOTION_FADE_MS);
    fireEvent.press(routerScreen.getByTestId("navigation-tab-index"));
    advance(MOTION_FADE_MS);
    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    expect(tabOpacity("calendar")).toBe(0);
    expect(fadeOpacity("calendar-panes-focused-fade")).toBe(1);
  });

  it("onglet du haut changé dans un écran affiché : fondu de MOTION_TAB_FADE_MS, l'écran lui-même ne fond pas", () => {
    renderTabs();
    fireEvent.press(routerScreen.getByTestId("index-switch"));
    expect(routerScreen.getByText("vue y")).toBeTruthy();
    expect(tabOpacity("index")).toBe(1);
    expect(fadeOpacity("index-panes-y-fade")).toBe(0);
    advance(MOTION_TAB_FADE_MS);
    expect(fadeOpacity("index-panes-y-fade")).toBe(1);
  });
});
