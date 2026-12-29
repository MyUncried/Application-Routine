import { render, screen } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Line, Pattern, Rect } from "react-native-svg";

import { addDays, EVERY_TIME, type DeloadMode, type Routine } from "@/domain/planning/Routine";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { newProgramSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import { DAY_COLUMNS } from "@/features/programs/dayStripLayout";
import { ProgramPlan } from "@/features/programs/ProgramPlan";
import { buildProgramPlan, type ProgramPlanModel } from "@/features/programs/programPlanModel";

/**
 * D-711 — frise d'un programme « Cycles avec allègement » (Figma PROG 18c et 18d) : séries réduites, barre continue, trame de points
 * sur la semaine allégée, badge « −50 % » ; Pause, barre coupée, morceaux reliés par un pointillé à mi-hauteur, nom sur chaque morceau.
 * Une suite verte ne remplace pas la vérification sur iPhone.
 */

const START = "2027-01-04"; // lundi : Charge 1 (3 semaines), Allégée 1 le 25/01
const DW = 354 / DAY_COLUMNS;
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const setting = deloadSetting(newProgramSetting(28), 3, 3, names, (index) => `ph${index}`);
const versions: CalendarVersion[] = [{ effectiveFrom: START, anchorDate: START, setting }];

const routine = (mode: DeloadMode): Routine => ({
  id: "r1",
  name: "Force",
  startDate: START,
  time: "08:00",
  repetition: { unit: "WEEK", every: 1, weekdays: [1], end: { kind: "UNTIL", date: addDays(START, 83) } },
  entries: [{ id: "e1", sessionId: "s1", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  programId: "p1",
  deload: [{ from: START, mode }],
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
});

function model(mode: DeloadMode): ProgramPlanModel {
  return buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today: START,
    routines: [routine(mode)],
    occurrences: [],
    deletedOccurrences: [],
    executions: [],
    projections: new Map(),
    isPlannable: () => true,
    now: new Date(2027, 0, 4, 9).getTime(),
    displayName: (value) => value.name,
  });
}

function renderPlan(m: ProgramPlanModel) {
  render(
    <GestureHandlerRootView>
      <ProgramPlan
        model={m}
        window={{ view: "DAY", first: START }}
        canPrevious={false}
        canNext
        onShift={() => {}}
        onChangeView={() => {}}
        phaseNames={new Map()}
        selectedRoutineId={null}
        onSelectRoutine={() => {}}
        selectedDay={null}
        onSelectDay={() => {}}
      />
    </GestureHandlerRootView>,
  );
}

describe("D-711 — frise des semaines allégées", () => {
  it("le modèle porte le réglage des jours allégés couverts par la barre", () => {
    const plan = model(50).routines[0]!;
    expect(plan.deload?.get("2027-01-25")).toBe(50);
    expect(plan.deload?.has("2027-01-24")).toBe(false);
  });

  it("séries réduites : barre continue, trame de points 1 px tous les 3 px à 40 %, badge « −50 % » au milieu de la semaine allégée", () => {
    renderPlan(model(50));
    const bar = screen.getByTestId("program-plan-bar-r1");
    const pattern = bar.findAll((node) => node.type === Pattern)[0]!;
    expect(pattern.props).toMatchObject({ width: 3, height: 3 });
    expect(pattern.findAll((node) => node.type === Rect)[0]!.props).toMatchObject({ width: 1, height: 1, fillOpacity: 0.4 });
    const light = screen.getByTestId("light-r1-light-21", { includeHiddenElements: true });
    expect(light.props).toMatchObject({ x: 21 * DW, width: 7 * DW });
    // Bords haut et bas en pointillé sur la semaine allégée.
    expect(bar.findAll((node) => node.type === Line && node.props.strokeDasharray === "3 2").length).toBeGreaterThanOrEqual(2);
    const badge = screen.getByTestId("program-plan-deload-r1-21", { includeHiddenElements: true });
    expect(badge).toHaveTextContent("−50 %");
    expect(StyleSheet.flatten(badge.props.style)).toMatchObject({ backgroundColor: "#FFFFFF" });
    // Hermann, 20/12/2026 : pas de nom sur la semaine allégée — repris sur chaque charge, de part et d'autre. [Nom continu — remplacé.]
    const first = StyleSheet.flatten(screen.getByTestId("program-plan-routine-name-r1", { includeHiddenElements: true }).props.style);
    expect(first).toMatchObject({ left: 6, width: 21 * DW - 12 });
    expect(screen.getByTestId("program-plan-routine-name-r1-1", { includeHiddenElements: true })).toHaveTextContent("Force");
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-routine-name-r1-1", { includeHiddenElements: true }).props.style)).toMatchObject({ left: 28 * DW + 6 });
  });

  it("Pause : barre coupée sur la semaine allégée, pointillé à mi-hauteur, nom repris sur chaque morceau, aucun badge", () => {
    renderPlan(model("PAUSE"));
    const bar = screen.getByTestId("program-plan-bar-r1");
    const pieces = bar.findAll((node) => node.type === Rect && node.props.fill === "#FFFFFF" && node.props.stroke !== undefined);
    expect(pieces.length).toBeGreaterThanOrEqual(2);
    expect(pieces[0]!.props.x + pieces[0]!.props.width).toBeLessThanOrEqual(21 * DW);
    const mid = bar.findAll((node) => node.type === Line && node.props.y1 === 13); // D-727 : mi-hauteur de la barre de 26.
    expect(mid[0]!.props).toMatchObject({ x1: 21 * DW, x2: 28 * DW, strokeDasharray: "3 2" });
    expect(screen.getByTestId("program-plan-routine-name-r1", { includeHiddenElements: true })).toHaveTextContent("Force");
    expect(screen.getByTestId("program-plan-routine-name-r1-1", { includeHiddenElements: true })).toHaveTextContent("Force");
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-routine-name-r1-1", { includeHiddenElements: true }).props.style)).toMatchObject({ left: 28 * DW + 6 });
    expect(screen.queryByTestId("program-plan-deload-r1-21", { includeHiddenElements: true })).toBeNull();
  });
});
