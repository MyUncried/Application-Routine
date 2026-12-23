import { render, screen } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import { DatePicker } from "@expo/ui/swift-ui";

import { DateCalendar } from "@/features/planning/PlanningControls";

/**
 * Recette du 14/12/2026 (Hermann : « la solution vient juste de planter » en choisissant un programme pour une planification) : le
 * calendrier natif ne reçoit jamais une borne haute antérieure à sa borne basse (intervalle invalide pour SwiftUI).
 */
describe("DateCalendar — intervalle des bornes", () => {
  const rangeOf = () => screen.UNSAFE_getByType(DatePicker).props.range as { start: Date; end: Date };

  it("borne haute antérieure à la borne basse : ramenée sur la borne basse", () => {
    render(<DateCalendar value="2030-12-20" minimum="2030-12-20" maximum="2030-11-30" onChange={() => undefined} />);
    const range = rangeOf();
    expect(range.start.getTime()).toBeLessThanOrEqual(range.end.getTime());
    expect([range.end.getFullYear(), range.end.getMonth(), range.end.getDate()]).toEqual([2030, 11, 20]);
  });

  it("bornes ordonnées : inchangées", () => {
    render(<DateCalendar value="2030-11-10" minimum="2030-11-01" maximum="2030-11-30" onChange={() => undefined} />);
    const range = rangeOf();
    expect([range.start.getMonth(), range.start.getDate()]).toEqual([10, 1]);
    expect([range.end.getMonth(), range.end.getDate()]).toEqual([10, 30]);
  });
});
