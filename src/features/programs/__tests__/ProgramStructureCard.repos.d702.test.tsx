import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { initialCalendarSetting, validateCalendarSetting, type CalendarSetting, type RestSetting } from "@/domain/programs/ProgramStructure";
import { ProgramStructureCard } from "@/features/programs/ProgramStructureCard";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

/**
 * D-702, modale Repos (registre ch. 07 ; Hermann, 22/12/2026) : lignes Placement, Durée du repos, Fréquence, Premier repos, Dernier repos ;
 * repos inséré — fréquence par la seule roulette « Toutes les N périodes » ; « Durée d'un repos » (ceb3c2166) : intégré — jours,
 * inférieure à l'intervalle de la récurrence ; inséré — semaines entières en hebdomadaire, jours libres sinon ; 8 semaines au plus ; au
 * changement de Placement ou de fréquence, durée ramenée à la valeur valide la plus proche.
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

  it("inséré, période personnalisée de 10 jours : 1 à 56 jours, quelle que soit la fréquence", async () => {
    await mount(rolling(10, rest({ mode: "INSERTED", durationDays: 10, cadenceDays: 10, everyPeriods: 1 })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count, unit] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual(Array.from({ length: 56 }, (_, index) => index + 1));
    expect(unit!.values).toEqual([0]);
    await act(async () => count!.onChange(30));
    expect(current.rests[0]).toMatchObject({ durationDays: 30, durationUnit: "DAY" });
  });

  it("intégré : jours, inférieure à l'intervalle — tous les 10 jours : 1 à 9 ; toutes les 4 semaines : 1 à 27 ; fréquence avec ses choix", async () => {
    await mount(rolling(10, rest({ rhythm: "CUSTOM", cadenceDays: 10, firstDate: "2030-09-08" })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count, unit] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(unit!.values).toEqual([0]);
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    expect(screen.queryByTestId("program-structure-rhythm-segmented")).not.toBeNull();
  });

  it("intégré, hebdomadaire, toutes les 4 semaines : 1 à 27 jours (7 jours possibles)", async () => {
    await mount(weekly(rest({ everyPeriods: 4 })));
    fireEvent.press(screen.getByTestId("program-structure-rest_length"));
    await settle();
    const [count] = columns("program-structure-rest-count-wheel");
    expect(count!.values).toEqual(Array.from({ length: 27 }, (_, index) => index + 1));
    await act(async () => count!.onChange(7));
    expect(current.rests[0]).toMatchObject({ durationDays: 7, durationUnit: "DAY" });
  });

  it("changement de fréquence : 9 jours tous les 10 jours, passés à tous les 5 jours → 4 jours", async () => {
    await mount(rolling(10, rest({ rhythm: "CUSTOM", durationDays: 9, cadenceDays: 10, firstDate: "2030-09-08" })));
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    await act(async () => columns("program-structure-cadence-count-wheel")[0]!.onChange(5));
    expect(current.rests[0]).toMatchObject({ durationDays: 4, cadenceDays: 5 });
  });

  it("changement de fréquence en rythme de période : 20 jours toutes les 4 semaines, passés à 2 semaines → 13 jours", async () => {
    await mount(weekly(rest({ durationDays: 20, everyPeriods: 4 })));
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    await act(async () => columns("program-structure-every-periods-wheel")[0]!.onChange(2));
    expect(current.rests[0]).toMatchObject({ durationDays: 13, everyPeriods: 2 });
  });

  it("intégré de 2 jours passé en inséré : 1 semaine ; « Autre » devient l'écart en périodes le plus proche", async () => {
    await mount(weekly(rest({ rhythm: "CUSTOM", cadenceDays: 14, firstDate: "2030-09-08" })));
    await placement("INSERTED");
    expect(current.rests[0]).toMatchObject({ mode: "INSERTED", durationDays: 7, durationUnit: "WEEK", rhythm: "PERIOD_END", everyPeriods: 2 });
  });

  it("période de 10 jours, toutes les 3 périodes : inséré de 20 jours passé en intégré → inchangé ; de 35 jours → 29 ; fréquence inchangée", async () => {
    await mount(rolling(10, rest({ mode: "INSERTED", durationDays: 20, cadenceDays: 10, everyPeriods: 3 })));
    await placement("INTEGRATED");
    expect(current.rests[0]).toMatchObject({ mode: "INTEGRATED", durationDays: 20, rhythm: "PERIOD_END", everyPeriods: 3 });
    await placement("INSERTED");
    expect(current.rests[0]).toMatchObject({ mode: "INSERTED", durationDays: 20, durationUnit: "DAY" });
  });

  it("inséré de 35 jours passé en intégré, toutes les 3 périodes de 10 jours → 29 jours", async () => {
    await mount(rolling(10, rest({ mode: "INSERTED", durationDays: 35, cadenceDays: 10, everyPeriods: 3 })));
    await placement("INTEGRATED");
    expect(current.rests[0]).toMatchObject({ mode: "INTEGRATED", durationDays: 29, durationUnit: "DAY", everyPeriods: 3 });
  });

  it("domaine : inséré sans limite liée à la fréquence ; intégré plus court que l'intervalle de la récurrence", () => {
    expect(validateCalendarSetting(weekly(rest({ mode: "INSERTED", durationDays: 14, durationUnit: "WEEK" })), false)).toEqual([]);
    expect(validateCalendarSetting(weekly(rest({ durationDays: 7 })), false)).toEqual(["REST_LONGER_THAN_PERIOD"]);
    expect(validateCalendarSetting(weekly(rest({ durationDays: 13, everyPeriods: 2 })), false)).toEqual([]);
    expect(validateCalendarSetting(weekly(rest({ durationDays: 14, everyPeriods: 2 })), false)).toEqual(["REST_LONGER_THAN_PERIOD"]);
  });

  it("calendrier : intégré de 9 jours en début de période, toutes les 2 périodes — déborde sur la période suivante, entier", () => {
    const days = (rhythm: "PERIOD_START" | "PERIOD_END") =>
      computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: rolling(7, rest({ rhythm, durationDays: 9, everyPeriods: 2 })) }]).restDays.get("rest-1")!.slice(0, 9);
    expect(days("PERIOD_START")).toEqual(["2030-09-09", "2030-09-10", "2030-09-11", "2030-09-12", "2030-09-13", "2030-09-14", "2030-09-15", "2030-09-16", "2030-09-17"]);
    expect(days("PERIOD_END")[0]).toBe("2030-09-07");
    expect(days("PERIOD_END")[8]).toBe("2030-09-15");
  });
});
