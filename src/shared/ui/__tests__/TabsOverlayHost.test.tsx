import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { renderRouter, screen as routerScreen } from "expo-router/testing-library";
import * as Reanimated from "react-native-reanimated";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FadePresence } from "@/shared/ui/Fade";
import { FLOATING_CREATE_LAYER } from "@/shared/ui/FloatingCreateButton";
import { FloatingCreateSlot } from "@/shared/ui/FloatingCreateHost";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { TABS_OVERLAY_LAYER, TabsOverlaySlot } from "@/shared/ui/TabsOverlayHost";

/**
 * Hermann, 27/12/2026 : « la fenêtre des filtres doit apparaître et disparaître en fondu » (`FadePresence`) et « Le bouton flottant
 * doit se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il doit être derrière le voile » (`TabsOverlayHost`).
 * Jest vérifie le mécanisme (montage, ordre d'empilement, fondu demandé) ; le rendu se vérifie sur iPhone.
 */
describe("FadePresence — fondu d'ouverture et de fermeture", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const opacity = () => StyleSheet.flatten(screen.getByTestId("fade", { includeHiddenElements: true }).props.style).opacity;
  const frame = (key: string | null, label: string) => (
    <FadePresence contentKey={key} testID="fade">
      {key === null ? null : <Text testID={`content-${key}`}>{label}</Text>}
    </FadePresence>
  );

  it("ouverture : opacité de 0 vers 1 au fondu standard ; fermeture : vers 0, contenu monté et sans toucher pendant le fondu, puis retiré", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const { rerender } = render(frame(null, ""));
    expect(screen.queryByTestId("fade")).toBeNull();
    rerender(frame("a", "menu a"));
    // Départ du fondu (simulacre : style rendu à la valeur de départ, valeurs partagées non conservées), puis cible 1 en MOTION_FADE_MS.
    expect(opacity()).toBe(0);
    expect(timing).toHaveBeenLastCalledWith(1, expect.objectContaining({ duration: MOTION_FADE_MS }));
    rerender(frame(null, ""));
    expect(timing).toHaveBeenLastCalledWith(0, expect.objectContaining({ duration: MOTION_FADE_MS }));
    expect(screen.getByTestId("content-a", { includeHiddenElements: true })).toHaveTextContent("menu a");
    expect(screen.getByTestId("fade", { includeHiddenElements: true }).props.pointerEvents).toBe("none");
    act(() => {
      jest.advanceTimersByTime(MOTION_FADE_MS - 1);
    });
    expect(screen.getByTestId("content-a", { includeHiddenElements: true })).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByTestId("fade", { includeHiddenElements: true })).toBeNull();
  });

  it("nouvelle clé : l'ancien contenu est retiré aussitôt, le nouveau apparaît en fondu", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const { rerender } = render(frame("a", "menu a"));
    rerender(frame("b", "menu b"));
    expect(screen.queryByTestId("content-a", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId("content-b")).toHaveTextContent("menu b");
    expect(screen.getByTestId("fade").props.pointerEvents).toBe("box-none");
    expect(timing).toHaveBeenLastCalledWith(1, expect.objectContaining({ duration: MOTION_FADE_MS }));
  });
});

describe("TabsOverlayHost — voile au-dessus de la barre et du bouton flottant", () => {
  const onCreate = jest.fn();

  function IndexRoute() {
    const [open, setOpen] = useState(false);
    return (
      <View style={{ flex: 1 }}>
        <Pressable onPress={() => setOpen(true)} testID="open-menu">
          <Text>Ouvrir</Text>
        </Pressable>
        <FloatingCreateSlot config={{ variant: "session", label: "Créer une séance", onPress: onCreate }} />
        <TabsOverlaySlot>
          {open ? <Pressable onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} testID="veil" /> : null}
        </TabsOverlaySlot>
      </View>
    );
  }
  const Placeholder = (name: string) =>
    function Route() {
      return <Text>{name}</Text>;
    };

  it("ordre : écrans et barre, puis bouton flottant, puis couche du voile (au-dessus) ; un appui sur le voile ferme sans rien créer", () => {
    onCreate.mockClear();
    renderRouter(
      {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        "(tabs)/_layout": require("../../../../app/(tabs)/_layout").default,
        "(tabs)/index": IndexRoute,
        "(tabs)/calendar": Placeholder("calendar"),
        "(tabs)/history": Placeholder("history"),
        "(tabs)/profile": Placeholder("profile"),
        "(tabs)/profile-edit": Placeholder("profile-edit"),
        "(tabs)/profile-privacy": Placeholder("profile-privacy"),
      },
      { initialUrl: "/" },
    );
    fireEvent.press(routerScreen.getByTestId("open-menu"));
    const layer = routerScreen.getByTestId("tabs-overlay-layer");
    const fab = routerScreen.getByTestId("floating-create-layer");
    const bar = routerScreen.getByTestId("navigation-tab-calendar");
    // Frères dans la racine des onglets : la couche du voile vient après le bouton flottant, avec un `zIndex` supérieur.
    const root = layer.parent!;
    const siblings = root.children.filter((child): child is typeof layer => typeof child !== "string");
    expect(siblings.indexOf(layer)).toBeGreaterThan(siblings.findIndex((child) => child === fab || child.findAll((node) => node === fab).length > 0));
    expect(siblings.findIndex((child) => child.findAll((node) => node === bar).length > 0)).toBeLessThan(siblings.indexOf(layer));
    expect(StyleSheet.flatten(layer.props.style).zIndex).toBe(TABS_OVERLAY_LAYER);
    expect(TABS_OVERLAY_LAYER).toBeGreaterThan(FLOATING_CREATE_LAYER);
    expect(StyleSheet.flatten(fab.props.style).zIndex).toBe(FLOATING_CREATE_LAYER);
    // Le voile couvre toute la couche : la zone du bouton et de la barre est sous lui ; l'appui ferme sans créer.
    expect(StyleSheet.flatten(routerScreen.getByTestId("veil").props.style)).toMatchObject({ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 });
    fireEvent.press(routerScreen.getByTestId("veil"));
    expect(routerScreen.queryByTestId("veil")).toBeNull();
    expect(onCreate).not.toHaveBeenCalled();
  });
});
