import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { initialCalendarSetting, validateCalendarSetting, type CalendarSetting, type RestSetting } from "@/domain/programs/ProgramStructure";
import { ProgramStructureCard } from "@/features/programs/ProgramStructureCard";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

/**
 * D-702, modale Repos (registre ch. 07 ; Hermann, 22/12/2026) : lignes Placement, Durée du repos, Fréquence, Premier repos, Dernier repos ;
 * repos inséré — durée en multiples de la période, fréquence par la seule roulette « Toutes les N périodes » ; repos intégré — durée en
 * jours, inférieure à la période ; au changement de Placement, durée et fréquence ramenées à la valeur valide la plus proche.
 */
const START = "2030-09-02"; // lundi
const weekly = (rest: RestSetting): CalendarSetting => ({ ...initialCalendarSetting(84), periodMode: "CALENDAR", periodDays: 7, rests: [rest] });
const rolling = (days: number, rest: RestSetting): CalendarSetting => ({ ...initialCalendarSetting(days * 12), periodMode: "ROLLING", periodDays: days, rests: [rest] });
const rest = (patch: Partial<RestSetting>): RestSetting =>
  ({ id: "rest-1", mode: "INTEGRATED", durationDays: 2, durationUnit: "DAY", cadenceDays: 7, cadenceUnit: "DAY", rhythm: "PERIOD_END", everyPeriods: 1, ...patch }) as RestSetting;

let current: CalendarSetting;
function Harness({ initial }: { readonly initial: CalendarSetting }) {
  const [setting, setSetting] = useState(initial);
  return (
    <TestSafeAreaProvider>
      <ProgramStructureCard
        open
        onDismiss={() => undefined}
        setting={setting}
        start={START}
        end="2031-12-31"
        endFixed={false}
        onChange={(next) => {
          current = next;
          setSetting(next);
          return true;
        }}
      />
    </TestSafeAreaProvider>
  );
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
async function mount(setting: CalendarSetting) {
  current = setting;
  render(<Harness initial={setting} />);
  fireEvent.press(screen.getByTestId("program-structure-rest-rest-1-swipe-card"));
  await settle();
}
type Column = { values: number[]; selected: number; onChange: (value: number) => void; format?: (value: number) => string };
const columns = (testID: string) =>
  screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && (node.props.columns as { testID?: string }[])[0]?.testID === testID)[0]!.props.columns as Column[];
async function placement(mode: "INSERTED" | "INTEGRATED") {
  fireEvent.press(screen.getByTestId("program-structure-placement"));
  await settle();
  const control = screen.UNSAFE_root.findAll((node) => node.props.testID === "program-structure-placement-segmented" && typeof node.props.onChange === "function")[0]!;
  await act(async () => control.props.onChange(mode));
  await settle();
}

describe("D-702 — modale Repos : ordre et durée d'un repos inséré", () => {
  it("lignes dans l'ordre Placement, Durée, Fréquence, Premier repos, Dernier repos", async () => {
    await mount(weekly(rest({})));
    const tree = JSON.stringify(screen.toJSON());
    const at = (row: string) => tree.indexOf(`"program-structure-${row}"`);
    const order = ["placement", "rest_length", "cadence", "first", "last"].map(at);
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("inséré, hebdomadaire : durée en semaines seulement ; fréquence sans début / fin de semaine", async () => {
    await mount(weekly(rest({ mode: "INSERTED", durationDays: 7, durationUnit: "WEEK" })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count, unit] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(unit!.values).toEqual([1]);
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    expect(screen.queryByTestId("program-structure-rhythm-segmented")).toBeNull();
    const [every] = columns("program-structure-every-periods-wheel");
    expect(every!.format!(2)).toContain("2");
    await act(async () => every!.onChange(3));
    expect(current.rests[0]!.everyPeriods).toBe(3);
  });

  it("inséré, période personnalisée de 10 jours : 10, 20… jours", async () => {
    await mount(rolling(10, rest({ mode: "INSERTED", durationDays: 10, cadenceDays: 10 })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count, unit] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual([10, 20, 30, 40, 50]);
    expect(unit!.values).toEqual([0]);
  });

  it("intégré : durée en jours, inférieure à la période ; fréquence avec ses choix actuels", async () => {
    await mount(rolling(10, rest({ cadenceDays: 10 })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count, unit] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(unit!.values).toEqual([0]);
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    expect(screen.queryByTestId("program-structure-rhythm-segmented")).not.toBeNull();
  });

  it("intégré de 2 jours passé en inséré : 1 semaine ; « Autre » devient l'écart en périodes le plus proche", async () => {
    await mount(weekly(rest({ rhythm: "CUSTOM", cadenceDays: 14, firstDate: "2030-09-08" })));
    await placement("INSERTED");
    expect(current.rests[0]).toMatchObject({ mode: "INSERTED", durationDays: 7, durationUnit: "WEEK", rhythm: "PERIOD_END", everyPeriods: 2 });
  });

  it("période de 10 jours : inséré de 20 jours passé en intégré → 9 jours ; fréquence inchangée", async () => {
    await mount(rolling(10, rest({ mode: "INSERTED", durationDays: 20, cadenceDays: 10, everyPeriods: 3 })));
    await placement("INTEGRATED");
    expect(current.rests[0]).toMatchObject({ mode: "INTEGRATED", durationDays: 9, durationUnit: "DAY", rhythm: "PERIOD_END", everyPeriods: 3 });
  });

  it("domaine : repos inséré d'une période ou plus accepté ; intégré toujours plus court que la période", () => {
    expect(validateCalendarSetting(weekly(rest({ mode: "INSERTED", durationDays: 14, durationUnit: "WEEK" })), false)).toEqual([]);
    expect(validateCalendarSetting(weekly(rest({ durationDays: 7 })), false)).toEqual(["REST_LONGER_THAN_PERIOD"]);
  });
});
