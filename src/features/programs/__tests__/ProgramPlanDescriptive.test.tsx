import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import type { DescriptivePlan, DescriptiveWeek } from "@/features/programs/planDescription";
import { DescriptiveList, DescriptiveTable } from "@/features/programs/ProgramPlanDescriptive";

/**
 * Hermann, 13/12/2026 : appuyer sur la photo d'un exercice (liste ou tableau, D-692) ouvre la fiche de son Mouvement en modale iOS.
 */

const week: DescriptiveWeek = {
  index: 0,
  first: "2030-09-16",
  last: "2030-09-22",
  phaseId: null,
  current: false,
  restDays: [],
  sessions: 2,
  rows: [
    { key: "m-squat|REPETITIONS", movementId: "m-squat", name: "Squat", photo: null, unit: "REPETITIONS", amount: 30, partial: false, sessions: 2, changed: false },
    { key: "occurrence:x|DURATION", movementId: null, name: "Libre", photo: null, unit: "DURATION", amount: 60, partial: false, sessions: 1, changed: false },
  ],
};
const plan: DescriptivePlan = { weeks: [week], phases: [{ phaseId: null, weeks: [week] }], distanceUnits: new Map(), weekly: true };

describe("photo d'un exercice touchée : fiche du Mouvement (Hermann, 13/12/2026)", () => {
  const cases: [string, typeof DescriptiveList, string][] = [
    ["liste", DescriptiveList, "program-plan-week-0-photo"],
    ["tableau", DescriptiveTable, "program-plan-table-photo-0"],
  ];
  it.each(cases)("%s : la photo d'un exercice issu d'un Mouvement ouvre sa fiche ; occurrence sans Mouvement : pas de bouton", (_name, View, prefix) => {
    const open = jest.fn();
    render(<View plan={plan} width={354} phaseNames={new Map()} anchorIndex={0} onOpenMovement={open} />);
    const photo = screen.getByTestId(`${prefix}-m-squat|REPETITIONS-open`);
    expect(photo.props.accessibilityRole).toBe("button");
    expect(photo.props.accessibilityLabel).toBe("Fiche du mouvement Squat");
    fireEvent.press(photo);
    expect(open).toHaveBeenCalledWith("m-squat");
    expect(screen.queryByTestId(`${prefix}-occurrence:x|DURATION-open`)).toBeNull();
  });
});
