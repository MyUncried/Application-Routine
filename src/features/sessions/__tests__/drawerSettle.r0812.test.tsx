import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { View } from "react-native";

import { DRAWER_SETTLE_MAX_MS, DRAWER_SETTLE_MS, useCircuitCardsReveal } from "@/features/sessions/CircuitHeader";

/**
 * Recette iPhone du 08/12/2026 (vidéo de Hermann : « deux ouvertures de carte d'exercice libre, pour que tu constates les sauts à
 * l'ouverture. Le mouvement est plus fluide à la fermeture. ») — le contenu du tiroir se mesurait par à-coups (options natives) ; le
 * tiroir partait avec la première hauteur puis repartait. Il ne part désormais qu'avec une hauteur stable.
 */
describe("r0812 — tiroir de la carte dépliée : départ sur une hauteur stable", () => {
  function Drawer({ collapsed, onStart }: { collapsed: boolean; onStart: (height: number) => void }) {
    const reveal = useCircuitCardsReveal(collapsed, 0, 0, true, onStart, true);
    return reveal.mounted ? (
      <View style={reveal.style as never}>
        <View onLayout={reveal.onContentLayout} testID="drawer-content" />
      </View>
    ) : null;
  }
  const measure = (height: number) =>
    act(() => {
      fireEvent(screen.getByTestId("drawer-content"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 300, height } } });
    });
  const wait = (ms: number) =>
    act(() => {
      jest.advanceTimersByTime(ms);
    });

  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("mesures successives : aucun départ tant que la hauteur change, puis un seul départ avec la hauteur finale", () => {
    const onStart = jest.fn();
    const view = render(<Drawer collapsed onStart={onStart} />);
    view.rerender(<Drawer collapsed={false} onStart={onStart} />);
    measure(40);
    wait(DRAWER_SETTLE_MS - 30);
    measure(150);
    wait(DRAWER_SETTLE_MS - 30);
    measure(212);
    expect(onStart).not.toHaveBeenCalled();
    wait(DRAWER_SETTLE_MS);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledWith(212);
    // Mesure suivante (contenu remis dans le flux) : aucun nouveau départ.
    measure(212);
    wait(DRAWER_SETTLE_MS);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("nouvelle ouverture : l'ancienne hauteur n'est pas réutilisée, le contenu remonté est remesuré", () => {
    const onStart = jest.fn();
    const view = render(<Drawer collapsed onStart={onStart} />);
    view.rerender(<Drawer collapsed={false} onStart={onStart} />);
    measure(212);
    wait(DRAWER_SETTLE_MS);
    view.rerender(<Drawer collapsed onStart={onStart} />);
    wait(2000);
    view.rerender(<Drawer collapsed={false} onStart={onStart} />);
    expect(onStart).toHaveBeenCalledTimes(1);
    measure(60);
    measure(180);
    wait(DRAWER_SETTLE_MS);
    expect(onStart).toHaveBeenCalledTimes(2);
    expect(onStart).toHaveBeenLastCalledWith(180);
  });

  it("mesures sans fin : départ au plus tard après le délai maximal, avec la dernière hauteur", () => {
    const onStart = jest.fn();
    const view = render(<Drawer collapsed onStart={onStart} />);
    view.rerender(<Drawer collapsed={false} onStart={onStart} />);
    for (let elapsed = 0, height = 50; elapsed < DRAWER_SETTLE_MAX_MS; elapsed += DRAWER_SETTLE_MS / 2, height += 10) {
      measure(height);
      wait(DRAWER_SETTLE_MS / 2);
    }
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});
