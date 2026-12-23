import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { LIST_TIMELINE_TOGGLE_GEOMETRY, ListTimelineToggle, type ListTimelineView } from "@/shared/ui/ListTimelineToggle";
import { dimensions } from "@/shared/ui/tokens";

/**
 * D-621, précision du 03/12/2026 (DSF §4 « Taille ») : le contrôle Liste | Déroulé a la hauteur des boutons d'action ronds
 * (`dimensions.backAction.visualCircle`) ; pastille 82 × 32, cercle 28, symbole 16, libellés Inter 14.
 * D-630 (03/12/2026, DSF § 8, Figma `13819:24940`) : deux options — Liste (symbole de bascule condensée / illustrations) et Déroulé
 * (pastille à droite, sans cercle ni symbole). [Une seule zone qui alternait les deux états de la Liste — remplacé le 03/12/2026.]
 */
function Harness({ onChange, onChronology }: { readonly onChange: (view: ListTimelineView) => void; readonly onChronology: (on: boolean) => void }) {
  const [view, setView] = useState<ListTimelineView>("LIST");
  const [chronology, setChronology] = useState(false);
  return (
    <ListTimelineToggle
      value={view}
      onChange={(next) => {
        onChange(next);
        setView(next);
      }}
      chronology={chronology}
      onChangeChronology={(next) => {
        onChronology(next);
        setChronology(next);
      }}
      listLabel="Liste"
      timelineLabel="Déroulé"
      accessibilityLabel="Affichage"
      condensedLabel="liste condensée"
      illustratedLabel="liste avec illustrations"
      testID="toggle"
    />
  );
}

const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
const noop = () => undefined;

describe("ListTimelineToggle — taille des boutons ronds (D-621, 03/12/2026)", () => {
  it("hauteur du contrôle = dimensions.backAction.visualCircle, rayon = moitié, largeur 160, zones tactiles ≥ 44", () => {
    render(<Harness onChange={noop} onChronology={noop} />);
    const height = dimensions.backAction.visualCircle;
    expect(styleOf("toggle")).toMatchObject({ height, width: 160, borderRadius: height / 2 });
    for (const zone of ["toggle-list", "toggle-chronology"]) {
      const slop = screen.getByTestId(zone).props.hitSlop as { top: number; bottom: number };
      expect(height + slop.top + slop.bottom).toBeGreaterThanOrEqual(44);
    }
  });

  it("pastille 82 × (hauteur − 6) à 3 du bord ; cercle 28 à 2 de la pastille ; symbole 16 ; libellés Inter 14", () => {
    render(<Harness onChange={noop} onChronology={noop} />);
    const height = dimensions.backAction.visualCircle;
    expect(styleOf("toggle-selected")).toMatchObject({ left: 3, top: 3, width: 82, height: height - 6, borderRadius: (height - 6) / 2 });
    expect(styleOf("toggle-list")).toMatchObject({ width: 3 + 82, paddingLeft: 3 });
    expect(styleOf("toggle-circle")).toMatchObject({ width: 28, height: 28, borderRadius: 14, marginLeft: 2 });
    expect(styleOf("toggle-symbol-list")).toMatchObject({ width: 16, height: 16 });
    expect(styleOf("toggle-chronology")).toMatchObject({ paddingLeft: 10, paddingRight: 13 });
    expect(styleOf("toggle-timeline-label")).toMatchObject({ fontSize: 14, fontFamily: "Inter_400Regular" });
    expect(styleOf("toggle-list-label")).toMatchObject({ fontSize: 14, fontFamily: "Inter_600SemiBold", marginLeft: 5 });
    expect(LIST_TIMELINE_TOGGLE_GEOMETRY).toMatchObject({ circle: 28, symbol: 16, labelFontSize: 14 });
  });
});

describe("ListTimelineToggle — deux options (D-630, 03/12/2026)", () => {
  it("Liste sélectionnée : toucher Liste alterne liste condensée / illustrations, comme avant", () => {
    const onChange = jest.fn<(view: ListTimelineView) => void>();
    render(<Harness onChange={onChange} onChronology={noop} />);
    const list = () => screen.getByTestId("toggle-list");
    expect(list().props.accessibilityState).toMatchObject({ selected: true });
    expect(list().props.accessibilityValue).toEqual({ text: "liste condensée" });
    fireEvent.press(list());
    expect(onChange).toHaveBeenLastCalledWith("TIMELINE");
    expect(list().props.accessibilityValue).toEqual({ text: "liste avec illustrations" });
    expect(screen.getByTestId("toggle-symbol-timeline")).toBeTruthy();
    fireEvent.press(list());
    expect(onChange).toHaveBeenLastCalledWith("LIST");
    expect(screen.getByTestId("toggle-symbol-list")).toBeTruthy();
  });

  it("Déroulé sélectionné : pastille blanche à droite, sans cercle ni symbole ; Liste revient à la liste dans son dernier état", () => {
    const onChange = jest.fn<(view: ListTimelineView) => void>();
    const onChronology = jest.fn<(on: boolean) => void>();
    render(<Harness onChange={onChange} onChronology={onChronology} />);
    fireEvent.press(screen.getByTestId("toggle-list"));
    fireEvent.press(screen.getByTestId("toggle-chronology"));
    expect(onChronology).toHaveBeenLastCalledWith(true);
    expect(screen.getByTestId("toggle-chronology").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("toggle-list").props.accessibilityState).toMatchObject({ selected: false });
    expect(styleOf("toggle-selected")).toMatchObject({ left: 160 - 3 - 82, width: 82 });
    expect(screen.queryByTestId("toggle-circle")).toBeNull();
    expect(screen.queryByTestId("toggle-symbol-list")).toBeNull();
    expect(screen.queryByTestId("toggle-symbol-timeline")).toBeNull();
    // Toucher Déroulé de nouveau : sans effet.
    fireEvent.press(screen.getByTestId("toggle-chronology"));
    expect(onChronology).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId("toggle-list"));
    expect(onChronology).toHaveBeenLastCalledWith(false);
    // La Liste revient avec ses illustrations (état choisi avant le Déroulé), sans nouvelle bascule.
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("toggle-symbol-timeline")).toBeTruthy();
  });
});
