import { fireEvent, render, screen } from "@testing-library/react-native";
import { act, renderRouter, screen as routerScreen } from "expo-router/testing-library";
import { router, useIsFocused } from "expo-router";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { FADE_ENTERING, ScreenTransitionFade } from "@/shared/ui/Fade";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { colors } from "@/shared/ui/tokens";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Décision de Hermann du 27/12/2026, à propos du fondu de changement de segment du Catalogue : « l'animation est la parfaite, elle
 * est à utiliser pour toutes les transitions d'écrans ». Jest vérifie le mécanisme (montage, clé, fondu demandé) ; le rendu du
 * fondu se vérifie sur iPhone.
 *
 * Fondu d'arrivée d'un écran d'onglet : opacité animée sur le fil UI. Sous le simulacre de Reanimated (`jest.setup.js`), le style
 * rendu porte la valeur de départ de l'opacité : 0 pendant l'arrivée (`MOTION_FADE_MS`), 1 ensuite.
 */
function tabOpacity(name: string): unknown {
  return StyleSheet.flatten(routerScreen.getByTestId(`tab-screen-transition-${name}`, { includeHiddenElements: true }).props.style).opacity;
}

describe("ScreenTransitionFade — composant commun", () => {
  it("nouvelle clé : nouveau contenu monté avec FADE_ENTERING ; même clé : rien ne remonte", () => {
    const { rerender } = render(
      <ScreenTransitionFade transitionKey="a" testID="content">
        <Text>a</Text>
      </ScreenTransitionFade>,
    );
    const first = screen.getByTestId("content");
    expect(first.props.entering).toBe(FADE_ENTERING);
    rerender(
      <ScreenTransitionFade transitionKey="a" testID="content">
        <Text>a bis</Text>
      </ScreenTransitionFade>,
    );
    expect(screen.getByTestId("content")).toBe(first);
    rerender(
      <ScreenTransitionFade transitionKey="b" testID="content">
        <Text>b</Text>
      </ScreenTransitionFade>,
    );
    const second = screen.getByTestId("content");
    expect(second).not.toBe(first);
    expect(second.props.entering).toBe(FADE_ENTERING);
  });
});

describe("TabbedScreen — changement d'onglet", () => {
  function renderTabbed(value: "a" | "b") {
    return (
      <TestSafeAreaProvider>
        <TabbedScreen
          title="Calendrier"
          tabs={{ options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], value, onChange: jest.fn(), testID: "tabs" }}
          palette={{ context: colors.catalogueSessionsContext }}
        >
          <Text>{`corps ${value}`}</Text>
        </TabbedScreen>
      </TestSafeAreaProvider>
    );
  }

  it("le corps de l'écran entre en fondu standard ; l'en-tête reste en place", () => {
    const { rerender } = render(renderTabbed("a"));
    const header = screen.getByTestId("screen-header");
    const before = screen.getByTestId("tabbed-screen-content");
    rerender(renderTabbed("b"));
    const after = screen.getByTestId("tabbed-screen-content");
    expect(after).not.toBe(before);
    expect(after.props.entering).toBe(FADE_ENTERING);
    expect(screen.getByText("corps b")).toBeTruthy();
    expect(screen.getByTestId("screen-header")).toBe(header);
  });
});

describe("Barre d'onglets du bas — fondu d'arrivée des écrans", () => {
  let indexMounts = 0;

  function IndexRoute() {
    // Vue rendue par deux composants distincts (comme le Calendrier) : la clé précédente est gardée par l'écran d'onglet.
    const [view, setView] = useState<"x" | "y">("x");
    const [count, setCount] = useState(0);
    useEffect(() => {
      indexMounts += 1;
    }, []);
    return (
      <>
        <Text>index-screen</Text>
        <Pressable testID="index-switch" onPress={() => setView((current) => (current === "x" ? "y" : "x"))} />
        <Pressable testID="index-remount" onPress={() => setCount((current) => current + 1)} />
        {view === "x" ? <ViewX key={count} /> : <ViewY key={count} />}
      </>
    );
  }
  function ViewX() {
    return (
      <ScreenTransitionFade transitionKey="x" testID="index-content">
        <Text>vue x</Text>
      </ScreenTransitionFade>
    );
  }
  function ViewY() {
    return (
      <ScreenTransitionFade transitionKey="y" testID="index-content">
        <Text>vue y</Text>
      </ScreenTransitionFade>
    );
  }
  function CalendarRoute() {
    // Contenu qui change de clé au moment où l'écran devient l'écran affiché (arrivée D-562) : un seul fondu, celui de l'écran.
    const focused = useIsFocused();
    return (
      <ScreenTransitionFade transitionKey={focused ? "focused" : "blurred"} testID="calendar-content">
        <Text>calendar-screen</Text>
      </ScreenTransitionFade>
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

  /** Fin du fondu d'arrivée. */
  function endArrival() {
    act(() => {
      jest.advanceTimersByTime(MOTION_FADE_MS);
    });
  }

  it("aucun fondu à l'ouverture de l'application ; fondu standard à chaque écran affiché ensuite, routes cachées comprises", () => {
    renderTabs();
    expect(routerScreen.getByText("index-screen")).toBeTruthy();
    expect(tabOpacity("index")).toBe(1);

    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    expect(routerScreen.getByText("calendar-screen")).toBeTruthy();
    expect(tabOpacity("calendar")).toBe(0);
    endArrival();
    expect(tabOpacity("calendar")).toBe(1);

    fireEvent.press(routerScreen.getByTestId("navigation-tab-index"));
    expect(tabOpacity("index")).toBe(0);
    endArrival();
    expect(tabOpacity("index")).toBe(1);

    // Onglets du Profil (routes cachées de la barre) : même fondu.
    fireEvent.press(routerScreen.getByTestId("navigation-tab-profile"));
    expect(tabOpacity("profile")).toBe(0);
    endArrival();
    act(() => {
      router.navigate("/profile-edit");
    });
    expect(routerScreen.getByText("profile-edit-screen")).toBeTruthy();
    expect(tabOpacity("profile-edit")).toBe(0);
    endArrival();
    expect(tabOpacity("profile-edit")).toBe(1);

    // État conservé : l'écran des Catalogues n'a jamais été remonté.
    fireEvent.press(routerScreen.getByTestId("navigation-tab-index"));
    expect(indexMounts).toBe(1);
  });

  it("vue rendue par un autre composant : fondu à la nouvelle vue, aucun fondu au remontage de la même vue", () => {
    renderTabs();
    expect(routerScreen.getByTestId("index-content").props.entering).toBeUndefined();
    fireEvent.press(routerScreen.getByTestId("index-switch"));
    expect(routerScreen.getByText("vue y")).toBeTruthy();
    expect(routerScreen.getByTestId("index-content").props.entering).toBe(FADE_ENTERING);
    fireEvent.press(routerScreen.getByTestId("index-remount"));
    expect(routerScreen.getByTestId("index-content").props.entering).toBeUndefined();
  });

  it("contenu qui change pendant l'arrivée de l'écran : un seul fondu, celui de l'écran", () => {
    renderTabs();
    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    endArrival();
    fireEvent.press(routerScreen.getByTestId("navigation-tab-index"));
    endArrival();
    fireEvent.press(routerScreen.getByTestId("navigation-tab-calendar"));
    expect(tabOpacity("calendar")).toBe(0);
    expect(routerScreen.getByTestId("calendar-content", { includeHiddenElements: true }).props.entering).toBeUndefined();
  });
});
