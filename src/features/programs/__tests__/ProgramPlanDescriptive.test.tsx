import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { DescriptivePlan, DescriptiveWeek } from "@/features/programs/planDescription";
import { DescriptiveList, DescriptiveTable } from "@/features/programs/ProgramPlanDescriptive";

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

/**
 * Hermann, 13/12/2026 : appuyer sur la photo d'un exercice (liste ou tableau, D-692) ouvre la fiche de son Mouvement en modale iOS.
 */

const week: DescriptiveWeek = {
  index: 0,
  first: "2030-09-16",
  last: "2030-09-22",
  phaseId: null,
  current: false,
  next: false,
  restDays: [],
  phaseChanges: [],
  sessions: 2,
  rows: [
    { key: "m-squat|REPETITIONS", movementId: "m-squat", name: "Squat", photo: null, unit: "REPETITIONS", amount: 30, partial: false, sessions: 2, changed: false },
    { key: "occurrence:x|DURATION", movementId: null, name: "Libre", photo: null, unit: "DURATION", amount: 60, partial: false, sessions: 1, changed: false },
  ],
};
const plan: DescriptivePlan = { weeks: [week], phases: [{ phaseId: null, weeks: [week] }], distanceUnits: new Map(), weekly: true, calendarWeeks: false };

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

describe("tableau : nom de la phase et durée dans la première cellule d'en-tête (Hermann, 13/12/2026)", () => {
  it("le nom de la phase, puis le nombre de semaines, sont dans l'en-tête du tableau ; pas d'intertitre au-dessus", () => {
    const phased: DescriptivePlan = { ...plan, phases: [{ phaseId: "p1", weeks: [week] }] };
    render(<DescriptiveTable plan={phased} width={354} phaseNames={new Map([["p1", "Mobilité"]])} anchorIndex={0} onOpenMovement={jest.fn()} />);
    const table = screen.getByTestId("program-plan-table-0");
    const header = screen.getByTestId("program-plan-phase-heading-0");
    // L'en-tête est dans le tableau (carte), pas au-dessus.
    let parent = header.parent;
    while (parent !== null && parent !== table) parent = parent.parent;
    expect(parent).toBe(table);
    expect(header.props.children).toBeTruthy();
    expect(screen.getByLabelText("Mobilité")).toBeTruthy();
    expect(screen.getByText("1 semaine")).toBeTruthy();
    // Hermann, 13/12/2026 : nom un peu plus grand (15). [13 — remplacé.]
    expect(StyleSheet.flatten(screen.getByLabelText("Mobilité").props.style)).toMatchObject({ fontSize: 15 });
  });
});

describe("tableau : 4 semaines au plus, triangle, glisser colonne par colonne (Hermann, 13/12/2026)", () => {
  const weeks: DescriptiveWeek[] = Array.from({ length: 6 }, (_, index) => ({ ...week, index, first: `2030-09-${String(16 + index).padStart(2, "0")}` }));
  const long: DescriptivePlan = { ...plan, weeks, phases: [{ phaseId: null, weeks }] };

  it("6 semaines : 4 colonnes visibles, triangle tant qu'il reste des semaines à droite ; retour haptique à chaque colonne franchie", () => {
    render(<DescriptiveTable plan={long} width={354} phaseNames={new Map()} anchorIndex={0} onOpenMovement={jest.fn()} />);
    const scroll = screen.getByTestId("program-plan-table-scroll-0");
    expect(StyleSheet.flatten(scroll.props.style)).toMatchObject({ width: 4 * 38 });
    expect(scroll.props.snapToInterval).toBe(38);
    expect(screen.getByTestId("program-plan-table-more-0")).toBeTruthy();
    const haptics = jest.requireMock<{ selectionAsync: jest.Mock }>("expo-haptics").selectionAsync;
    haptics.mockClear();
    fireEvent(scroll, "scrollBeginDrag", { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    for (const x of [20, 38, 60, 76]) fireEvent(scroll, "scroll", { nativeEvent: { contentOffset: { x, y: 0 } } });
    expect(haptics).toHaveBeenCalledTimes(2);
    // Dernière colonne atteinte : plus de triangle.
    fireEvent(scroll, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: 76, y: 0 } } });
    expect(screen.queryByTestId("program-plan-table-more-0")).toBeNull();
  });

  it("4 semaines ou moins : pas de défilement ni de triangle", () => {
    render(<DescriptiveTable plan={plan} width={354} phaseNames={new Map()} anchorIndex={0} onOpenMovement={jest.fn()} />);
    expect(screen.queryByTestId("program-plan-table-scroll-0")).toBeNull();
    expect(screen.queryByTestId("program-plan-table-more-0")).toBeNull();
  });
});
