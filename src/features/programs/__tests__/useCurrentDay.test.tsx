import { act, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { AppState, Text } from "react-native";

import { useCurrentDay } from "@/features/programs/useCurrentDay";

jest.mock("expo-router", () => ({ useFocusEffect: (effect: () => void) => (jest.requireActual("react") as typeof import("react")).useEffect(effect, [effect]) }));

/**
 * PERF-PROGRAMMES (27/12/2026 ; règle de Hermann du 27/12/2026 : « je ne suis pas d'accord pour que tu changes le comportement sans me
 * dire ») : le jour de la modale du programme ne reste pas figé — relu au retour de l'application au premier plan et à minuit.
 */
describe("useCurrentDay", () => {
  function Day({ today }: { readonly today: () => string }) {
    return <Text testID="day">{useCurrentDay(today)}</Text>;
  }
  const local = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  it("passage de minuit, modale ouverte : le jour change sans autre action", () => {
    jest.useFakeTimers({ now: new Date(2030, 7, 10, 23, 59, 0) });
    try {
      const today = () => local(new Date());
      render(<Day today={today} />);
      expect(screen.getByTestId("day").props.children).toBe("2030-08-10");
      act(() => {
        jest.advanceTimersByTime(2 * 60 * 1000);
      });
      expect(screen.getByTestId("day").props.children).toBe("2030-08-11");
    } finally {
      jest.useRealTimers();
    }
  });

  it("retour de l'application au premier plan un autre jour : le jour est relu", () => {
    let day = "2030-08-10";
    const listeners: ((state: string) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation(((_: string, listener: (state: string) => void) => {
      listeners.push(listener);
      return { remove: () => undefined };
    }) as never);
    const today = () => day;
    render(<Day today={today} />);
    expect(screen.getByTestId("day").props.children).toBe("2030-08-10");
    day = "2030-08-12";
    act(() => {
      for (const listener of listeners) listener("active");
    });
    expect(screen.getByTestId("day").props.children).toBe("2030-08-12");
  });
});
