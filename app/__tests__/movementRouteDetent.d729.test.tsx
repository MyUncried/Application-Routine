import { describe, expect, it, jest } from "@jest/globals";
import { render } from "@testing-library/react-native";

/**
 * D-729 (Hermann, 29/12/2026) : création et modification d'une fiche mouvement ouverte depuis le catalogue — feuille montée tout en
 * haut ; les autres ouvertures (consultation, ajout d'un niveau depuis une fiche, Composition, Exercice libre) gardent la feuille plafonnée sous le titre.
 */
let mockParams: Record<string, string> = {};
const mockOptions: { sheetAllowedDetents?: number[] }[] = [];
jest.mock("expo-router", () => ({
  useLocalSearchParams: () => mockParams,
  Stack: {
    Screen: ({ options }: { options: { sheetAllowedDetents?: number[] } }) => {
      mockOptions.push(options);
      return null;
    },
  },
}));
jest.mock("@/features/activities/MovementScreen", () => ({ MOVEMENT_EDIT_MODE_PARAM: "edit", MovementScreen: () => null }));
jest.mock("@/shared/ui/nativeSheet", () => ({ useTitleCappedSheetDetent: () => 0.9 }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const MovementRoute = (require("../movement") as { default: () => null }).default;

function detentFor(params: Record<string, string>) {
  mockParams = params;
  mockOptions.length = 0;
  render(<MovementRoute />);
  return mockOptions[mockOptions.length - 1]?.sheetAllowedDetents;
}

describe("route /movement — hauteur de la feuille (D-729)", () => {
  it("catalogue : création, modification et ajout d'un niveau montent tout en haut", () => {
    expect(detentFor({})).toEqual([1]);
    expect(detentFor({ movementId: "m1", mode: "edit" })).toEqual([1]);
    expect(detentFor({ variantOf: "m1", placement: "AFTER_ORIGIN" })).toEqual([1]);
  });
  it("autres ouvertures : plafonnée sous le titre", () => {
    expect(detentFor({ movementId: "m1" })).toEqual([0.9]);
    expect(detentFor({ variantOf: "m1", placement: "AFTER_ORIGIN", returnDepth: "2" })).toEqual([0.9]);
    expect(detentFor({ context: "session" })).toEqual([0.9]);
    expect(detentFor({ context: "free", name: "x" })).toEqual([0.9]);
  });
});
