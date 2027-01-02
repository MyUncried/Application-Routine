import { act, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { View } from "react-native";

import { MarkedDateCalendarWith } from "@/features/planning/MarkedDateCalendar";

/**
 * D-721, demande de Hermann du 01/01/2027 : « « Replanifier » : Planifier s'ouvre avec la date d'aujourd'hui sélectionnée ; le calendrier
 * de la ligne Début s'ouvre sur le mois de la date prévue du créneau manqué, cette date marquée en rouge. » — calendrier natif
 * `UICalendarView` (module local `kodjo-calendar`) : sélection = aujourd'hui, mois d'ouverture et marque rouge = date du créneau manqué ;
 * module absent : calendrier de la ligne Début. Jest ne rend pas la vue native : recette sur iPhone nécessaire.
 */

function KodjoCalendarStub(props: object) {
  return <View {...props} />;
}

describe("MarkedDateCalendar (D-721, 01/01/2027)", () => {
  it("module natif présent : aujourd'hui sélectionné, ouverture sur le mois du créneau manqué, marqué en rouge ; date antérieure refusée", () => {
    const onChange = jest.fn();
    render(<MarkedDateCalendarWith native={KodjoCalendarStub} value="2027-01-01" minimum="2027-01-01" visibleDate="2026-12-28" markedDate="2026-12-28" width={300} height={280} onChange={onChange} testID="cal" />);
    const view = screen.getByTestId("cal");
    expect(view.props).toMatchObject({ selectedDate: "2027-01-01", visibleDate: "2026-12-28", markedDate: "2026-12-28", markedColor: "#D92D20", minimumDate: "2027-01-01" });
    act(() => view.props.onPressDate({ nativeEvent: { date: "2026-12-30" } }));
    expect(onChange).not.toHaveBeenCalled();
    act(() => screen.getByTestId("cal").props.onPressDate({ nativeEvent: { date: "2027-01-07" } }));
    expect(onChange).toHaveBeenCalledWith("2027-01-07");
  });

  it("test 964 : calendrier plus haut que son cadre → réduit d'un bloc jusqu'à la hauteur du cadre", () => {
    render(<MarkedDateCalendarWith native={KodjoCalendarStub} value="2027-01-02" minimum="2027-01-02" visibleDate="2026-11-20" markedDate="2026-11-20" width={300} height={324} onChange={() => undefined} testID="cal" />);
    expect(screen.getByTestId("cal").props.naturalWidth).toBe(360);
    act(() => screen.getByTestId("cal").props.onMeasure({ nativeEvent: { height: 405 } }));
    expect(screen.getByTestId("cal").props.naturalWidth).toBe(450);
    act(() => screen.getByTestId("cal").props.onMeasure({ nativeEvent: { height: 324 } }));
    expect(screen.getByTestId("cal").props.naturalWidth).toBe(450);
  });

  it("module natif absent : calendrier de la ligne Début (DatePicker), sans marque", () => {
    render(<MarkedDateCalendarWith native={null} value="2027-01-01" minimum="2027-01-01" visibleDate="2026-12-28" markedDate="2026-12-28" width={300} height={280} onChange={() => undefined} testID="cal" />);
    const view = screen.getByTestId("cal");
    expect(view.props.markedDate).toBeUndefined();
    expect(view.findAll((node) => typeof node.props.onDateChange === "function").length).toBeGreaterThan(0);
  });
});
