import { render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";

import { InlineFormatTintContext, SegmentedControl } from "@/shared/ui/SegmentedControl";
import { colors } from "@/shared/ui/tokens";

/**
 * D-646 (ex-D-629, Hermann, 03/12/2026) — variante de couleur du segmenté `inline` portée par la teinte du format (format déplié et
 * exercice libre déplié de la Composition) : option inactive sur `light`, option sélectionnée sur `tint` avec texte bleu KODJO
 * semi-gras, chevron de l'option sélectionnée en `dark`, aucun liseré. Hors fournisseur : rendu inchangé.
 */
const DEATH_BY = { light: "#FDF7FB", tint: "#F2CFE4", dark: "#B13D84" };
const options = [
  { value: "WITH" as const, label: "Avec" },
  { value: "WITHOUT" as const, label: "Sans", chevron: "down" as const },
];

function renderInline(tinted: boolean, variant: "inline" | "standard" = "inline") {
  const control = <SegmentedControl options={options} value="WITHOUT" onChange={jest.fn()} variant={variant} testID="seg" />;
  return render(tinted ? <InlineFormatTintContext.Provider value={DEATH_BY}>{control}</InlineFormatTintContext.Provider> : control);
}

const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, unknown>;

describe("SegmentedControl — variante de teinte du format (D-646)", () => {
  it("option inactive sur la couleur claire du format", () => {
    renderInline(true);
    expect(flat(screen.getByTestId("seg-tile-WITH").props.style).backgroundColor).toBe(DEATH_BY.light);
  });

  it("option sélectionnée sur la teinte du format, texte bleu KODJO semi-gras", () => {
    renderInline(true);
    expect(flat(screen.getByTestId("seg-indicator").props.style).backgroundColor).toBe(DEATH_BY.tint);
    const label = flat(screen.getByText("Sans", { includeHiddenElements: true }).props.style);
    expect(label.color).toBe(colors.primary);
    expect(label.fontWeight).toBe("600");
  });

  it("chevron de l'option sélectionnée en teinte foncée du format", () => {
    renderInline(true);
    expect(flat(screen.getByTestId("seg-WITHOUT-chevron-icon", { includeHiddenElements: true }).props.style).tintColor).toBe(DEATH_BY.dark);
  });

  it("aucun liseré sur le contrôle, les options et la sélection", () => {
    renderInline(true);
    for (const id of ["seg", "seg-tile-WITH", "seg-tile-WITHOUT", "seg-indicator"]) {
      expect(flat(screen.getByTestId(id).props.style).borderWidth ?? 0).toBe(0);
    }
  });

  it("hors bloc de format (sans fournisseur), le segmenté `inline` garde son rendu : violet, texte blanc, chevron blanc", () => {
    renderInline(false);
    expect(flat(screen.getByTestId("seg-indicator").props.style).backgroundColor).toBe(colors.selection);
    expect(flat(screen.getByTestId("seg-tile-WITH").props.style).backgroundColor).toBe(colors.surface);
    expect(flat(screen.getByText("Sans", { includeHiddenElements: true }).props.style).color).toBe(colors.background);
    expect(flat(screen.getByTestId("seg-WITHOUT-chevron-icon", { includeHiddenElements: true }).props.style).tintColor).toBe(colors.background);
  });

  it("la variante standard ignore la teinte du format", () => {
    renderInline(true, "standard");
    expect(flat(screen.getByText("Sans", { includeHiddenElements: true }).props.style).color).toBe(colors.background);
  });
});
