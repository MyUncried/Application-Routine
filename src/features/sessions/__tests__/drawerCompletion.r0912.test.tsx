import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { scheduleOnRN } from "react-native-worklets";

import { useCircuitCardsReveal } from "@/features/sessions/CircuitHeader";

jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => false }));

// Reproduit une fin UI déjà envoyée, mais pas encore exécutée par RN au moment du clic suivant.
jest.mock("react-native-worklets", () => ({
  ...require("react-native-worklets/src/mock"),
  scheduleOnRN: jest.fn(),
}));

function Drawer({ collapsed }: { collapsed: boolean }) {
  const reveal = useCircuitCardsReveal(collapsed, 0, 0, true, undefined, true);
  return <Text testID="drawer-state">{`${reveal.animating}|${reveal.waiting}|${reveal.mounted}`}</Text>;
}

const state = () => screen.getByTestId("drawer-state").props.children;
function queuedFinish(index: number) {
  const [callback, ...args] = jest.mocked(scheduleOnRN).mock.calls[index]!;
  return () => (callback as (...values: unknown[]) => void)(...args);
}

describe("r0912 — fins de tiroir en attente sur le fil RN", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(scheduleOnRN).mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("une ancienne fermeture ne libère ni le mouvement ni la mesure d'une réouverture", () => {
    const view = render(<Drawer collapsed={false} />);
    view.rerender(<Drawer collapsed />);
    expect(scheduleOnRN).toHaveBeenCalledTimes(1);
    const oldClose = queuedFinish(0);
    view.rerender(<Drawer collapsed={false} />);
    expect(state()).toBe("true|true|true");
    act(oldClose);
    expect(state()).toBe("true|true|true");
  });

  it("fermer → ouvrir → fermer : seule la fin de la dernière fermeture peut démonter", () => {
    const view = render(<Drawer collapsed={false} />);
    view.rerender(<Drawer collapsed />);
    const oldClose = queuedFinish(0);
    view.rerender(<Drawer collapsed={false} />);
    view.rerender(<Drawer collapsed />);
    expect(scheduleOnRN).toHaveBeenCalledTimes(2);
    const currentClose = queuedFinish(1);
    expect(state()).toBe("true|false|true");
    act(oldClose);
    expect(state()).toBe("true|false|true");
    act(currentClose);
    expect(state()).toBe("false|false|false");
  });
});
