import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { MOTION_FADE_MS, MOTION_MOVE_MS } from "@/shared/ui/motion";

import { REVEAL_DELAY_MS, REVEAL_HOLD_MS, REVEAL_MARGIN, RevealProvider, RevealTarget, scrollReveal } from "../RevealHighlight";

/**
 * Réponses de Hermann du 31/12/2026 (écran Complètes) : « défilée jusqu'à l'exercice concerné et mis en évidence brièvement » ; « avec la
 * séance concernée mise en évidence brièvement (défilement jusqu'à elle si besoin) ».
 */
const frame = (y: number, height: number) => ({ measureInWindow: (callback: (x: number, y: number, w: number, h: number) => void) => callback(0, y, 390, height) });

describe("défilement jusqu'à l'élément visé", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("déjà visible : aucun défilement", () => {
    const scrollTo = jest.fn();
    const done = jest.fn();
    scrollReveal(() => frame(100, 600), () => 0, scrollTo)(frame(300, 80) as never, done);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(done).toHaveBeenCalled();
  });

  it("sous la zone visible : juste assez pour le montrer, puis la mise en évidence après le mouvement", () => {
    const scrollTo = jest.fn();
    const done = jest.fn();
    scrollReveal(() => frame(100, 600), () => 50, scrollTo)(frame(900, 80) as never, done);
    expect(scrollTo).toHaveBeenCalledWith(50 + (900 + 80 - (700 - REVEAL_MARGIN)));
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(MOTION_MOVE_MS);
    expect(done).toHaveBeenCalled();
  });

  it("au-dessus, ou sous l'en-tête : remonte sous l'en-tête", () => {
    const scrollTo = jest.fn();
    scrollReveal(() => frame(100, 600), () => 400, scrollTo, 60)(frame(120, 80) as never, jest.fn());
    expect(scrollTo).toHaveBeenCalledWith(400 + (120 - (100 + 60 + REVEAL_MARGIN)));
  });
});

describe("mise en évidence brève", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("seul l'élément visé s'éclaire, après l'apparition de l'écran, puis le voile disparaît", () => {
    render(
      <RevealProvider target="b" reveal={(_node, done) => done()}>
        <RevealTarget revealKey="a" testID="reveal-a">
          <Text>A</Text>
        </RevealTarget>
        <RevealTarget revealKey="b" testID="reveal-b">
          <Text>B</Text>
        </RevealTarget>
      </RevealProvider>,
    );
    expect(screen.queryByTestId("reveal-b")).toBeNull();
    act(() => jest.advanceTimersByTime(REVEAL_DELAY_MS));
    expect(screen.getByTestId("reveal-b")).toBeTruthy();
    expect(screen.queryByTestId("reveal-a")).toBeNull();
    act(() => jest.advanceTimersByTime(MOTION_FADE_MS + REVEAL_HOLD_MS));
    expect(screen.queryByTestId("reveal-b")).toBeNull();
  });

  it("sans cible : rien", () => {
    render(
      <RevealProvider target={null} reveal={(_node, done) => done()}>
        <RevealTarget revealKey="a" testID="reveal-a">
          <Text>A</Text>
        </RevealTarget>
      </RevealProvider>,
    );
    act(() => jest.advanceTimersByTime(REVEAL_DELAY_MS + MOTION_FADE_MS));
    expect(screen.queryByTestId("reveal-a")).toBeNull();
  });
});
