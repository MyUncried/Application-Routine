import { describe, expect, it, jest } from "@jest/globals";
import { render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CircuitHeader } from "@/features/sessions/CircuitHeader";
import { CycleHeader } from "@/features/sessions/CycleHeader";
import { colors, dimensions } from "@/shared/ui/tokens";

/**
 * D-638 à D-640 (ex-D-618 à D-620 de la branche `docs/planification-grille-creneaux`, décisions de Hermann du 02/12/2026 ; DSF
 * En-têtes de Circuit et de Cycle §1 à §3) : en-tête de Circuit sur deux lignes, chiffre Bold 18, même bord gauche pour « N tours »
 * et « N passages », durées des conteneurs en gris ton sur ton. Jest ne prouve pas le rendu sur iPhone.
 */
const hidden = { includeHiddenElements: true } as const;
const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style);

function renderCircuit(count = 2, nature: "TOURS" | "SERIES" = "TOURS") {
  render(
    <CircuitHeader
      nature={nature}
      count={count}
      duration="≥ 8′00″"
      isCounterOpen={false}
      onToggleCounter={jest.fn()}
      onChangeCount={jest.fn()}
      isNatureMenuOpen={false}
      onOpenNatureMenu={jest.fn()}
      onCloseNatureMenu={jest.fn()}
      onSelectNature={jest.fn()}
      natureFocusRequest={0}
      isCollapsed={false}
      onToggleCollapsed={jest.fn()}
      memberNames={["Fente avant", "EMOM"]}
      testID="circuit"
    />,
  );
}

describe("D-638 — en-tête de Circuit sur deux lignes", () => {
  it("ligne 1 : chevron, « Circuit », « 2 tours », durée ; ligne 2 : « Séries groupées », à l'abscisse du nom", () => {
    renderCircuit(2, "TOURS");
    const row = screen.getByTestId("circuit-row", hidden);
    expect(within(row).getByTestId("circuit-title", hidden).props.children).toBe("Circuit");
    expect(within(row).getByTestId("circuit-counter-value", hidden).props.children).toBe(2);
    expect(within(row).getByTestId("circuit-counter-unit", hidden).props.children).toBe("tours");
    expect(within(row).queryByTestId("circuit-counter-adjective", hidden)).toBeNull();
    const line = screen.getByTestId("circuit-counter-nature-line", hidden);
    expect(within(line).getByTestId("circuit-counter-adjective", hidden).props.children).toBe("groupées");
    expect(within(line).getByText(/^Séries/, hidden)).toBeTruthy();
    // Même abscisse que le nom : après le chevron et son écart de 8.
    expect(style("circuit-counter-nature-line")).toMatchObject({ paddingLeft: dimensions.catalogueDisclosure.chevronDisplaySize + 8 });
    // La cible de la nature ne déborde pas sur la ligne du nom (aucune marge haute négative).
    expect(style("circuit-counter-adjective-slot").marginTop).toBeUndefined();
  });

  it("le chiffre de « N tours » est en Inter Bold 18 bleu ; l'unité en 13 ; la valeur reste annoncée avec l'unité", () => {
    renderCircuit(2);
    expect(style("circuit-counter-value")).toMatchObject({ fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold", color: colors.primary });
    expect(style("circuit-counter-unit")).toMatchObject({ fontSize: 13 });
    expect(screen.getByTestId("circuit-counter", hidden).props.accessibilityValue).toMatchObject({ text: "2 tours" });
  });

  it("aucune information de repos dans l'en-tête", () => {
    renderCircuit(3);
    expect(screen.queryByText(/[Rr]epos/, hidden)).toBeNull();
  });
});

describe("D-639 — même bord gauche, sur le chiffre, pour « N passage(s) » et « N tours »", () => {
  it("le chiffre est calé à gauche, sans largeur réservée (le texte s'étend vers la droite à deux chiffres)", () => {
    renderCircuit(10);
    expect(style("circuit-counter-value")).toMatchObject({ textAlign: "left" });
    expect(style("circuit-counter-value").minWidth).toBeUndefined();
    render(<CycleHeader count={10} duration="≥ 30′" isCounterOpen={false} onToggleCounter={jest.fn()} onChangeCount={jest.fn()} testID="cycle" />);
    expect(style("cycle-counter-value")).toMatchObject({ textAlign: "left", fontSize: 18, fontWeight: "700" });
    expect(screen.getByTestId("cycle-counter", hidden).props.accessibilityValue).toMatchObject({ text: "10 passages" });
  });
});

describe("D-640 — durées des conteneurs en gris ton sur ton", () => {
  it("Circuit `rgb(172,175,194)`, Cycle `rgb(150,154,182)`", () => {
    renderCircuit(2);
    expect(style("circuit-duration")).toMatchObject({ color: "#ACAFC2" });
    render(<CycleHeader count={1} duration="≥ 30′" isCounterOpen={false} onToggleCounter={jest.fn()} onChangeCount={jest.fn()} testID="cycle" />);
    expect(style("cycle-duration")).toMatchObject({ color: "#969AB6" });
    expect(colors.circuitDurationMuted).toBe("#ACAFC2");
    expect(colors.cycleDurationMuted).toBe("#969AB6");
  });
});
