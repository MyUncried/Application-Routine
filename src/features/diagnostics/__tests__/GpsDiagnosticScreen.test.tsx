import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { GpsDiagnosticScreen } from "../GpsDiagnosticScreen";

/**
 * Spike Distance / GPS (Issue #465, R1) — garde de la route `diagnostic-gps` : présente dans tous les bundles (routage par
 * fichiers), elle est inerte hors variante « Routine GPS » (`extra.gpsSpike` absent).
 */
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { extra: { router: {} } } },
}));

describe("Spike GPS — diagnostic hors variante", () => {
  it("affiche « indisponible » et ne monte aucun contrôle GPS", () => {
    render(<GpsDiagnosticScreen />);
    expect(screen.getByTestId("gps-diagnostic-unavailable")).toBeTruthy();
    expect(screen.queryByTestId("gps-diagnostic")).toBeNull();
    expect(screen.queryByTestId("gps-enabled")).toBeNull();
  });
});
