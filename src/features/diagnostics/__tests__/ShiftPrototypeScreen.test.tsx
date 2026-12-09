import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { ShiftPrototypeScreen } from "@/features/diagnostics/ShiftPrototypeScreen";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("expo-router", () => ({ useRouter: () => ({ back: jest.fn() }) }));

/** Prototype e4 (09/12/2026) : l'écran technique s'affiche dans ses trois modes. Le lâcher se juge sur iPhone. */
describe("Prototype de déplacement des cartes (e4)", () => {
  it("affiche les six cartes dans chacun des modes A, B1 et B2", () => {
    render(
      <TestSafeAreaProvider>
        <ShiftPrototypeScreen />
      </TestSafeAreaProvider>,
    );
    for (const mode of ["A", "B1", "B2"]) {
      fireEvent.press(screen.getByTestId(`shift-prototype-mode-${mode}`));
      expect(screen.getAllByText(/^Carte \d$/)).toHaveLength(6);
    }
  });
});
