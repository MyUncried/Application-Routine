import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { PhaseName, smallCapsParts } from "@/features/programs/PhaseName";

/** Hermann, 13/12/2026 : nom des phases en petites capitales, grande capitale pour la première lettre, sur les quatre vues. */
describe("nom de phase en petites capitales", () => {
  it("grande capitale initiale, reste en capitales réduites à 80 % ; nom lu tel quel par VoiceOver", () => {
    expect(smallCapsParts("éveil musculaire")).toEqual({ initial: "É", rest: "VEIL MUSCULAIRE" });
    expect(smallCapsParts("")).toEqual({ initial: "", rest: "" });
    render(<PhaseName name="Renforcement" size={16} testID="name" />);
    expect(screen.getByTestId("name").props.accessibilityLabel).toBe("Renforcement");
    expect(screen.getByText("ENFORCEMENT").props.style).toEqual({ fontSize: 12.8 });
  });
});
