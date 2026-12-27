import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput } from "react-native";

import { MOTION_FADE_MS, MOTION_TAB_FADE_MS } from "@/shared/ui/motion";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { colors } from "@/shared/ui/tokens";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { TopTabPanes, useVisibleFocusEffect } from "@/shared/ui/TopTabPanes";

/**
 * Décisions de Hermann du 27/12/2026 : « Pour les seuls onglets du haut (Calendrier, Catalogues, Profil), on passe le fondu de 600 à 300 ms ? »
 * — « ok » ; « Les onglets déjà ouverts restent en mémoire (retour presque immédiat, mais chacun garde sa recherche, ses filtres, sa position
 * et ses cartes dépliées) ? » — « ok ». Jest vérifie le mécanisme (montage, masquage, fondu demandé) ; le rendu se vérifie sur iPhone.
 * Sous le simulacre de Reanimated (`jest.setup.js`), le style rendu porte l'opacité de départ : 0 pendant le fondu, 1 ensuite.
 */

// Écran au premier plan : l'effet de focus joue au montage et à chaque changement de l'effet, comme `useFocusEffect` d'un écran affiché.
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  const { useEffect: useReactEffect } = jest.requireActual("react") as typeof import("react");
  return { ...actual, useFocusEffect: (effect: () => (() => void) | void) => useReactEffect(effect, [effect]) };
});

type Tab = "a" | "b" | "c";
const mounts: Record<Tab, number> = { a: 0, b: 0, c: 0 };
const focusRuns: Tab[] = [];
const focusStops: Tab[] = [];

function Pane({ tab }: { readonly tab: Tab }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    mounts[tab] += 1;
  }, [tab]);
  useVisibleFocusEffect(
    useCallback(() => {
      focusRuns.push(tab);
      return () => {
        focusStops.push(tab);
      };
    }, [tab]),
  );
  return (
    <>
      <TextInput testID={`search-${tab}`} value={query} onChangeText={setQuery} />
      <Pressable testID={`card-${tab}`} accessibilityRole="button" onPress={() => setExpanded((value) => !value)}>
        <Text>{expanded ? `carte ${tab} dépliée` : `carte ${tab}`}</Text>
      </Pressable>
    </>
  );
}

function Screen({ value, resetC = 0 }: { readonly value: Tab; readonly resetC?: number }) {
  return (
    <TestSafeAreaProvider>
      <TopTabPanes
        value={value}
        fade
        testID="panes"
        panes={{ a: <Pane tab="a" />, b: <Pane tab="b" />, c: <Pane key={`c|${resetC}`} tab="c" /> }}
      />
    </TestSafeAreaProvider>
  );
}

function paneOpacity(tab: Tab): unknown {
  return StyleSheet.flatten(screen.getByTestId(`panes-${tab}-fade`, { includeHiddenElements: true }).props.style).opacity;
}

beforeEach(() => {
  jest.useFakeTimers();
  mounts.a = 0;
  mounts.b = 0;
  mounts.c = 0;
  focusRuns.length = 0;
  focusStops.length = 0;
});
afterEach(() => {
  jest.useRealTimers();
});

describe("TopTabPanes — onglets du haut gardés en mémoire", () => {
  it("montage paresseux : seul l'onglet ouvert est monté", () => {
    render(<Screen value="a" />);
    expect(screen.getByTestId("search-a")).toBeTruthy();
    expect(screen.queryByTestId("search-b", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId("search-c", { includeHiddenElements: true })).toBeNull();
    expect(mounts).toEqual({ a: 1, b: 0, c: 0 });
  });

  it("onglet revisité : pas remonté, recherche et carte dépliée conservées", () => {
    const { rerender } = render(<Screen value="a" />);
    fireEvent.changeText(screen.getByTestId("search-a"), "squat");
    fireEvent.press(screen.getByTestId("card-a"));
    rerender(<Screen value="b" />);
    rerender(<Screen value="a" />);
    expect(mounts).toEqual({ a: 1, b: 1, c: 0 });
    expect(screen.getByTestId("search-a").props.value).toBe("squat");
    expect(screen.getByText("carte a dépliée")).toBeTruthy();
  });

  it("onglet masqué : ni appui, ni VoiceOver ; hors de l'écran", () => {
    const { rerender } = render(<Screen value="a" />);
    rerender(<Screen value="b" />);
    // Masqué pour l'accessibilité : introuvable par les requêtes ordinaires (éléments visibles seulement).
    expect(screen.queryByTestId("search-a")).toBeNull();
    const hidden = screen.getByTestId("panes-a", { includeHiddenElements: true });
    expect(hidden.props.accessibilityElementsHidden).toBe(true);
    expect(hidden.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(hidden.props.pointerEvents).toBe("none");
    const shown = screen.getByTestId("panes-b");
    expect(shown.props.accessibilityElementsHidden).toBe(false);
    expect(shown.props.pointerEvents).toBe("box-none");
  });

  it("fondu de MOTION_TAB_FADE_MS (300) à l'onglet affiché ; aucun fondu à l'ouverture", () => {
    expect(MOTION_TAB_FADE_MS).toBe(300);
    expect(MOTION_FADE_MS).toBe(600);
    const { rerender } = render(<Screen value="a" />);
    expect(paneOpacity("a")).toBe(1);
    rerender(<Screen value="b" />);
    expect(paneOpacity("b")).toBe(0);
    act(() => {
      jest.advanceTimersByTime(MOTION_TAB_FADE_MS - 1);
    });
    expect(paneOpacity("b")).toBe(0);
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(paneOpacity("b")).toBe(1);
    // Retour sur un onglet déjà monté : même fondu, sans remontage.
    rerender(<Screen value="a" />);
    expect(paneOpacity("a")).toBe(0);
    act(() => {
      jest.advanceTimersByTime(MOTION_TAB_FADE_MS);
    });
    expect(paneOpacity("a")).toBe(1);
    expect(mounts.a).toBe(1);
  });

  it("effets de premier plan : joués à l'affichage, arrêtés au masquage, jamais dans un onglet masqué", () => {
    const { rerender } = render(<Screen value="a" />);
    expect(focusRuns).toEqual(["a"]);
    rerender(<Screen value="b" />);
    expect(focusStops).toEqual(["a"]);
    expect(focusRuns).toEqual(["a", "b"]);
    rerender(<Screen value="a" />);
    expect(focusStops).toEqual(["a", "b"]);
    expect(focusRuns).toEqual(["a", "b", "a"]);
  });

  it("clé du contenu changée : onglet affiché remonté sur place sans fondu ; onglet masqué retiré, monté à neuf à sa prochaine ouverture", () => {
    const { rerender } = render(<Screen value="c" />);
    fireEvent.changeText(screen.getByTestId("search-c"), "x");
    rerender(<Screen value="c" resetC={1} />);
    expect(mounts.c).toBe(2);
    expect(screen.getByTestId("search-c").props.value).toBe("");
    expect(paneOpacity("c")).toBe(1);
    fireEvent.changeText(screen.getByTestId("search-c"), "y");
    rerender(<Screen value="a" resetC={1} />);
    rerender(<Screen value="a" resetC={2} />);
    expect(screen.queryByTestId("search-c", { includeHiddenElements: true })).toBeNull();
    rerender(<Screen value="c" resetC={2} />);
    expect(mounts.c).toBe(3);
    expect(screen.getByTestId("search-c").props.value).toBe("");
  });
});

describe("TabbedScreen — corps d'une vue gardée en mémoire (Calendrier)", () => {
  function View({ tab }: { readonly tab: Tab }) {
    return (
      <TabbedScreen
        title="Calendrier"
        tabs={{ options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], value: tab, onChange: () => undefined, testID: `tabs-${tab}` }}
        palette={{ context: colors.catalogueSessionsContext }}
      >
        <Pane tab={tab} />
      </TabbedScreen>
    );
  }
  function Calendar({ value }: { readonly value: "a" | "b" }) {
    return (
      <TestSafeAreaProvider>
        <TopTabPanes value={value} fade={false} panes={{ a: <View tab="a" />, b: <View tab="b" /> }} />
      </TestSafeAreaProvider>
    );
  }
  const bodyOpacity = () => StyleSheet.flatten(screen.getByTestId("tabbed-screen-content").props.style).opacity;

  it("en-tête affiché d'emblée, corps en fondu de MOTION_TAB_FADE_MS ; vue revisitée non remontée", () => {
    const { rerender } = render(<Calendar value="a" />);
    expect(bodyOpacity()).toBe(1);
    rerender(<Calendar value="b" />);
    expect(screen.getByTestId("screen-header")).toBeTruthy();
    expect(bodyOpacity()).toBe(0);
    act(() => {
      jest.advanceTimersByTime(MOTION_TAB_FADE_MS);
    });
    expect(bodyOpacity()).toBe(1);
    rerender(<Calendar value="a" />);
    expect(bodyOpacity()).toBe(0);
    act(() => {
      jest.advanceTimersByTime(MOTION_TAB_FADE_MS);
    });
    expect(bodyOpacity()).toBe(1);
    expect(mounts).toMatchObject({ a: 1, b: 1 });
  });
});
