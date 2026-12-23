import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, View } from "react-native";

import { FormatCard } from "@/features/sessions/FormatCard";
import { occurrenceCardSurface } from "@/features/sessions/OccurrenceCard";

/**
 * Lot 51 du 06/12/2026 (remarque g de Hermann : « Composition de séance, glisser gauche : il manque l'arrondi en haut à droite du cadre
 * de la carte déplacée à gauche ») : la ligne de synthèse glissée (`wrapRow`) garde l'arrondi intérieur de la carte à sa droite.
 */
const radius = occurrenceCardSurface.borderRadius - occurrenceCardSurface.borderWidth;
const rowStyle = () => StyleSheet.flatten(screen.getByTestId("card-row").props.style) as Record<string, unknown>;
const base = { model: "TABATA" as const, title: "Tabata", summary: "8 séries", duration: "4′00″", expanded: false, onPress: () => undefined, timeline: null, testID: "card" };

describe("FormatCard — ligne glissée arrondie à droite (lot 51, remarque g)", () => {
  it("carte repliée sans déroulé : coins droits haut et bas arrondis", () => {
    render(<FormatCard {...base} wrapRow={(row) => <View>{row}</View>} />);
    expect(rowStyle()).toMatchObject({ borderTopRightRadius: radius, borderBottomRightRadius: radius });
  });

  it("avec un déroulé sous la ligne : coin haut droit seulement", () => {
    render(<FormatCard {...base} timeline={<Text>déroulé</Text>} wrapRow={(row) => <View>{row}</View>} />);
    expect(rowStyle().borderTopRightRadius).toBe(radius);
    expect(rowStyle().borderBottomRightRadius).toBeUndefined();
  });

  it("sans glisser (pas d'enveloppe) : ligne inchangée", () => {
    render(<FormatCard {...base} />);
    expect(rowStyle().borderTopRightRadius).toBeUndefined();
  });
});
