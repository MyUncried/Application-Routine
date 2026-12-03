import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { LIST_TIMELINE_TOGGLE_GEOMETRY, ListTimelineToggle, type ListTimelineView } from "@/shared/ui/ListTimelineToggle";
import { dimensions } from "@/shared/ui/tokens";

/**
 * D-621, précision du 03/12/2026 (DSF §4 « Taille ») : le contrôle Liste | Déroulé a la hauteur des boutons d'action ronds
 * (`dimensions.backAction.visualCircle`) ; pastille 82 × 32, cercle 28, symbole 16, libellés Inter 14. La bascule est inchangée.
 */
function Harness({ onChange }: { readonly onChange: (view: ListTimelineView) => void }) {
  const [view, setView] = useState<ListTimelineView>("LIST");
  return (
    <ListTimelineToggle
      value={view}
      onChange={(next) => {
        onChange(next);
        setView(next);
      }}
      listLabel="Liste"
      timelineLabel="Déroulé"
      accessibilityLabel="Affichage"
      testID="toggle"
    />
  );
}

const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe("ListTimelineToggle — taille des boutons ronds (D-621, 03/12/2026)", () => {
  it("hauteur du contrôle = dimensions.backAction.visualCircle, rayon = moitié, largeur 160, zone tactile ≥ 44", () => {
    render(<Harness onChange={() => undefined} />);
    const height = dimensions.backAction.visualCircle;
    expect(styleOf("toggle")).toMatchObject({ height, width: 160, borderRadius: height / 2 });
    const slop = screen.getByTestId("toggle").props.hitSlop as { top: number; bottom: number };
    expect(height + slop.top + slop.bottom).toBeGreaterThanOrEqual(44);
  });

  it("pastille 82 × (hauteur − 6) à 3 du bord ; cercle 28 à 2 de la pastille ; symbole 16 ; libellés Inter 14", () => {
    render(<Harness onChange={() => undefined} />);
    const height = dimensions.backAction.visualCircle;
    expect(styleOf("toggle-selected")).toMatchObject({ left: 3, top: 3, width: 82, height: height - 6, borderRadius: (height - 6) / 2 });
    expect(styleOf("toggle-circle")).toMatchObject({ width: 28, height: 28, borderRadius: 14, marginLeft: 2 });
    expect(styleOf("toggle-symbol-list")).toMatchObject({ width: 16, height: 16 });
    expect(styleOf("toggle-timeline-label")).toMatchObject({ fontSize: 14, fontFamily: "Inter_400Regular", marginLeft: 3 + 82 + 10, marginRight: 13 });
    expect(StyleSheet.flatten(screen.getByText("Liste").props.style)).toMatchObject({ fontSize: 14, fontFamily: "Inter_600SemiBold", marginLeft: 5 });
    expect(LIST_TIMELINE_TOGGLE_GEOMETRY).toMatchObject({ circle: 28, symbol: 16, labelFontSize: 14 });
  });

  it("la bascule fonctionne comme avant : Liste → Déroulé → Liste, état et symbole annoncés", () => {
    const onChange = jest.fn<(view: ListTimelineView) => void>();
    render(<Harness onChange={onChange} />);
    const control = screen.getByTestId("toggle");
    expect(control.props.accessibilityRole).toBe("switch");
    expect(control.props.accessibilityState).toMatchObject({ checked: false });
    expect(control.props.accessibilityValue).toEqual({ text: "Liste" });
    fireEvent.press(control);
    expect(onChange).toHaveBeenLastCalledWith("TIMELINE");
    expect(screen.getByTestId("toggle").props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("toggle").props.accessibilityValue).toEqual({ text: "Déroulé" });
    expect(screen.getByTestId("toggle-symbol-timeline")).toBeTruthy();
    expect(styleOf("toggle-symbol-timeline")).toMatchObject({ width: 16, height: 16 });
    fireEvent.press(screen.getByTestId("toggle"));
    expect(onChange).toHaveBeenLastCalledWith("LIST");
    expect(screen.getByTestId("toggle-symbol-list")).toBeTruthy();
  });
});
