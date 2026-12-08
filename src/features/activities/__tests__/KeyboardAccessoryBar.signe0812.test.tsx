import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { KeyboardAccessoryBar } from "@/features/activities/KeyboardAccessoryBar";

/**
 * Recette iPhone du 08/12/2026 (Hermann, g) : « le bouton +/- a changé : les deux signes doivent être l'un juste au dessus de l'autre,
 * sans cet espace important qu'il y a entre les deux. » — « − » remonté sous le « + » : centres à 9 (ligne de 17, remontée de 8).
 * Aucun contrôle visuel : le rendu est vérifié par Hermann sur iPhone.
 */
describe("Bouton ± de la barre du clavier — signes resserrés (recette du 08/12/2026, g)", () => {
  it("« + » sur sa ligne, « − » remonté de 8 juste en dessous", () => {
    render(
      <KeyboardAccessoryBar
        keyboardFrame={{ screenY: 500, duration: 0 }}
        containerBottom={800}
        reduceMotion
        animated
        onHeight={() => undefined}
        canPrevious
        canNext
        onPrevious={() => undefined}
        onNext={() => undefined}
        onClose={() => undefined}
        sign={{ negative: false, onPress: () => undefined }}
      />,
    );
    const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
    expect(style("keyboard-sign-plus").lineHeight).toBe(17);
    expect(style("keyboard-sign-plus").marginTop ?? 0).toBe(0);
    expect(style("keyboard-sign-minus").lineHeight).toBe(17);
    expect(style("keyboard-sign-minus").marginTop).toBe(-8);
  });
});
