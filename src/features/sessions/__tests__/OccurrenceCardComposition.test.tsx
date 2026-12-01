import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { TEXT_TERTIARY } from "@/features/sessions/CompositionSequence";
import {
  OCCURRENCE_CARD_BORDER_COLOR,
  OCCURRENCE_CARD_HAIRLINE_WIDTH,
  OCCURRENCE_CARD_HEIGHT,
  OCCURRENCE_CARD_LINES,
  OCCURRENCE_CARD_MEDIA,
  OccurrenceCard,
  occurrenceCardSurface,
  type OccurrenceCardProps,
} from "@/features/sessions/OccurrenceCard";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors } from "@/shared/ui/tokens";

/**
 * Demande de Hermann du 08/11/2026 : carte d'exercice de la Composition au composant « DSF / Cards / Exercice —
 * Composition » (Figma `11810:2159`, variantes `11810:2102` et `11810:2132`, D-511) ; D-582 (Hermann, 29/11/2026) : carte à deux
 * lignes de 56. Tests de rendu Jest : ils ne prouvent pas le rendu sur iPhone.
 */
const hidden = { includeHiddenElements: true } as const;
const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style);

const BASE: OccurrenceCardProps = {
  name: "Étirement du quadriceps",
  summary: "45″",
  hasSideChange: false,
  variant: "OUT_OF_CIRCUIT",
  borderWidth: OCCURRENCE_CARD_HAIRLINE_WIDTH,
};

function renderCard(props: Partial<OccurrenceCardProps> = {}) {
  return render(<OccurrenceCard {...BASE} {...props} />);
}

function iconSource(name: "card-media-exercise" | "card-media-exercise-out-of-circuit") {
  const { getByTestId, unmount } = render(<KodjoIcon name={name} testID="probe" />);
  const source = getByTestId("probe").props.source;
  unmount();
  return source;
}

describe("OccurrenceCard — DSF / Cards / Exercice — Composition, deux lignes (D-582)", () => {
  it("surface: white, 0.5 hairline of the session-card border at 50 %, radius 12; height 56", () => {
    expect(OCCURRENCE_CARD_HEIGHT).toBe(56);
    expect(occurrenceCardSurface).toEqual({
      backgroundColor: colors.background,
      borderWidth: 0.5,
      borderColor: OCCURRENCE_CARD_BORDER_COLOR,
      borderRadius: 12,
    });
    expect(colors.cardsBorder).toBe("#CCD1E0");
    expect(OCCURRENCE_CARD_BORDER_COLOR).toBe("rgba(204, 209, 224, 0.5)");
  });

  it("photo 48 × 48 at 4 from the outer edge, radius 8, pictogram centred; rail anchor at its centre (x 28), top 4, bottom 52", () => {
    renderCard();
    expect(style("composition-exercise-media")).toMatchObject({ position: "absolute", top: 4, left: 4, width: 48, height: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" });
    expect(OCCURRENCE_CARD_MEDIA).toEqual({ top: 4, centerX: 28, bottom: 52 });
  });

  it("content is measured from the OUTER edge whatever the caller's border (0.5 or 1)", () => {
    renderCard({ borderWidth: 0.5 });
    expect(style("composition-activity-main-card")).toMatchObject({ position: "absolute", top: -0.5, left: -0.5, right: -0.5, bottom: -0.5 });
    expect(style("composition-exercise-card-content").height).toBe(56);
    screen.unmount();
    renderCard({ borderWidth: 1 });
    expect(style("composition-activity-main-card")).toMatchObject({ top: -1, left: -1, right: -1, bottom: -1 });
  });

  it("two lines only, at 8 and 32; text from x 60; right values end 12 from the edge", () => {
    renderCard();
    expect(OCCURRENCE_CARD_LINES).toEqual({ nameTop: 8, nameHeight: 20, workTop: 32, workHeight: 16 });
    expect(style("composition-exercise-name-row")).toMatchObject({ top: 8, height: 20, left: 60, right: 12, alignItems: "baseline" });
    expect(style("composition-exercise-work-row")).toMatchObject({ top: 32, height: 16, left: 60, right: 12 });
    expect(screen.queryByTestId("composition-exercise-zones-line", hidden)).toBeNull();
  });

  it("no level, category nor body zones on the card", () => {
    renderCard();
    for (const id of [
      "composition-exercise-level",
      "composition-exercise-category",
      "composition-exercise-category-column",
      "composition-exercise-body-zones",
      "composition-exercise-body-zones-column",
    ]) {
      expect(screen.queryByTestId(id, hidden)).toBeNull();
    }
  });

  it("line 1: name Semi Bold 15 on one line, truncated before the role", () => {
    renderCard({ name: "Gainage sur les genoux, très long nom d'exercice", role: "Buy-in", roleTestID: "role" });
    expect(screen.getByTestId("composition-exercise-name", hidden).props.numberOfLines).toBe(1);
    expect(style("composition-exercise-name")).toMatchObject({ fontFamily: "Inter_600SemiBold", fontSize: 15, flex: 1, minWidth: 0, color: colors.textPrimary });
    // Le rôle ne cède jamais : le nom est tronqué avant lui.
    expect(style("role").flexShrink).toBe(0);
  });

  it("line 1: role « Buy-in » / « Buy-out » on the right, Regular 12 light grey", () => {
    renderCard({ role: "Buy-out", roleTestID: "role" });
    const row = screen.getByTestId("composition-exercise-name-row", hidden);
    const ids = row.children.map((child) => (typeof child === "string" ? child : child.props.testID));
    expect(ids).toEqual(["composition-exercise-name", "role"]);
    expect(screen.getByTestId("role", hidden).props.children).toBe("Buy-out");
    expect(style("role")).toMatchObject({ fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT_TERTIARY });
  });

  it("line 2: prescription Regular 13 dark grey #3F434F, not bold", () => {
    renderCard({ summary: "3 × 12 rép." });
    expect(screen.getByTestId("composition-exercise-summary", hidden).props.children).toBe("3 × 12 rép.");
    expect(style("composition-exercise-summary")).toMatchObject({ fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 13, color: "#3F434F" });
  });

  it("line 2: side change indicator right after the prescription (6 pt), absent with « Sans »", () => {
    renderCard({ hasSideChange: true, sideChangeTestID: "side", summary: "2 × 45″" });
    const group = screen.getByTestId("composition-exercise-prescription-group", hidden);
    const ids = group.children.map((child) => (typeof child === "string" ? child : child.props.testID));
    expect(ids).toEqual(["composition-exercise-summary", "side"]);
    expect(style("composition-exercise-prescription-group").gap).toBe(6);
    screen.unmount();
    renderCard({ hasSideChange: false, sideChangeTestID: "side" });
    expect(screen.queryByTestId("side", hidden)).toBeNull();
  });

  it("line 2: incomplete tone is kept", () => {
    renderCard({ summary: strings.executionParameters.card.incomplete });
    expect(style("composition-exercise-summary").color).toBe(colors.danger);
  });

  // [« bottom on the text baseline » — remplacé le 01/12/2026 (recette iPhone, test KO « d582-recuperation ») : sablier
  // centré verticalement sur la ligne de texte.]
  it("line 2, right: recovery (Regular 12 light grey) then 13 × 13 hourglass, vertically centred on the text line", () => {
    renderCard({ recoverySeconds: 90 });
    const recovery = screen.getByTestId("composition-exercise-recovery", hidden);
    const ids = recovery.children.map((child) => (typeof child === "string" ? child : child.props.testID));
    expect(ids).toEqual(["composition-recovery-line-label", "composition-recovery-line-column"]);
    expect(screen.getByTestId("composition-recovery-line-label", hidden).props.children).toBe("1′30″");
    expect(style("composition-recovery-line-label")).toMatchObject({ fontFamily: "Inter_400Regular", fontSize: 12, color: TEXT_TERTIARY });
    expect(style("composition-recovery-line-column")).toMatchObject({ width: 13, height: 13 });
    // 01/12/2026 — ancienne attente (D-582, bas du sablier sur la ligne de base) :
    // expect(style("composition-exercise-recovery").alignItems).toBe("flex-end");
    // expect(style("composition-recovery-line-column").marginBottom).toBeGreaterThan(0);
    expect(style("composition-exercise-recovery").alignItems).toBe("center");
    expect(style("composition-recovery-line-column").marginBottom ?? 0).toBe(0);
    // Même règle que l'indicateur de côté (« de chaque côté ») de la même ligne : centré.
    expect(style("composition-exercise-prescription-group").alignItems).toBe("center");
    const work = screen.getByTestId("composition-exercise-work-row", hidden);
    expect(work.children.map((child) => (typeof child === "string" ? child : child.props.testID)).at(-1)).toBe("composition-exercise-recovery");
  });

  it("recovery of 30 s: « 30″ »; recovery 0, null or absent: neither hourglass nor value", () => {
    renderCard({ recoverySeconds: 30 });
    expect(screen.getByTestId("composition-recovery-line-label", hidden).props.children).toBe("30″");
    for (const recoverySeconds of [0, null, undefined]) {
      screen.unmount();
      renderCard({ recoverySeconds });
      expect(screen.queryByTestId("composition-recovery-line-icon", hidden)).toBeNull();
      expect(screen.queryByTestId("composition-recovery-line-label", hidden)).toBeNull();
    }
  });

  it("no chevron and no disclosure: the card does not expand", () => {
    renderCard();
    const all = screen.getByTestId("composition-activity-main-card", hidden).findAll(() => true);
    for (const node of all) {
      expect(String(node.props.testID ?? "")).not.toMatch(/chevron|disclosure/);
      expect(node.props.onPress).toBeUndefined();
    }
  });

  it("variants: black pictogram out of a circuit, grey pictogram in a circuit (without photo)", () => {
    const black = iconSource("card-media-exercise-out-of-circuit");
    const grey = iconSource("card-media-exercise");
    expect(black).not.toEqual(grey);
    renderCard({ variant: "OUT_OF_CIRCUIT" });
    expect(screen.getByTestId("composition-exercise-media-icon", hidden).props.source).toEqual(black);
    screen.unmount();
    renderCard({ variant: "IN_CIRCUIT" });
    expect(screen.getByTestId("composition-exercise-media-icon", hidden).props.source).toEqual(grey);
  });

  it("without photo: the frame has its 1 grey border and the placeholder fill", () => {
    renderCard();
    expect(style("composition-exercise-media")).toMatchObject({ borderWidth: 1, borderColor: TEXT_TERTIARY, backgroundColor: "#EEF0F6" });
  });

  it("placement: content greyed and hidden from accessibility; no dashed recovery frame", () => {
    renderCard({ attenuated: true, hideContentFromAccessibility: true, recoverySeconds: 20 });
    expect(style("composition-exercise-card-content").opacity).toBe(0.45);
    const card = screen.getByTestId("composition-activity-main-card", hidden);
    expect(card.props.accessibilityElementsHidden).toBe(true);
    for (const node of card.findAll(() => true)) {
      const s = StyleSheet.flatten(node.props.style) ?? {};
      expect(s.borderStyle).not.toBe("dashed");
    }
  });
});
