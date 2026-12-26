import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { cadenceFollowsCycle, cycleCadenceCounts, snapCycleCadence } from "@/domain/programs/deloadCycles";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { deloadSetting } from "@/domain/programs/programFormats";
import { initialCalendarSetting, type CalendarSetting, type RestSetting } from "@/domain/programs/ProgramStructure";
import { ProgramStructureCard } from "@/features/programs/ProgramStructureCard";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("@/shared/ui/useReduceMotion", () => ({ useReduceMotion: () => true }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));

/**
 * D-711, repos cycliques (registre ch. 07, point « Repos » ; Hermann, 20/12/2026) : en Cycles avec allègement, la récurrence « Autre »
 * d'un repos est limitée aux multiples du rythme des phases ; le repos ponctuel reste libre ; les autres formats ne changent pas ; une
 * récurrence devenue hors rythme est signalée, jamais modifiée d'office.
 */
const START = "2030-09-02"; // lundi
const names = { load: (n: number) => `Charge ${n}`, deload: (n: number) => `Allégée ${n}` };
const weeklyBase = (): CalendarSetting => ({ ...initialCalendarSetting(84), periodMode: "CALENDAR", periodDays: 7 });
const rollingBase = (days: number): CalendarSetting => ({ ...initialCalendarSetting(days * 12), periodMode: "ROLLING", periodDays: days });
const cycles = (base: CalendarSetting) => deloadSetting(base, 3, 3, names, (index) => `ph${index}`);
const custom = (cadenceDays: number, patch: Partial<RestSetting> = {}): RestSetting =>
  ({ id: "rest-1", mode: "INTEGRATED", durationDays: 1, durationUnit: "DAY", cadenceDays, cadenceUnit: "DAY", rhythm: "CUSTOM", everyPeriods: 1, firstDate: "2030-09-08", ...patch }) as RestSetting;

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

function mount(setting: CalendarSetting) {
  current = setting;
  render(<Harness initial={setting} />);
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
const cadenceWheel = () =>
  screen.UNSAFE_root.findAll((node) => Array.isArray(node.props.columns) && (node.props.columns as { testID?: string }[])[0]?.testID === "program-structure-cadence-count-wheel")[0]!.props.columns as {
    values: number[];
    selected: number;
    onChange: (value: number) => void;
  }[];
async function openCadence() {
  fireEvent.press(screen.getByTestId("program-structure-rest-rest-1-swipe-card"));
  await settle();
  fireEvent.press(screen.getByTestId("program-structure-cadence"));
  await settle();
}
const multiples = (step: number, max: number) => Array.from({ length: Math.floor(max / step) }, (_, index) => (index + 1) * step).filter((value) => value >= 2);

describe("D-711 — repos cycliques : règles pures", () => {
  it("multiple du rythme ; valeurs autorisées par unité ; valeur ramenée au-dessus", () => {
    expect(cadenceFollowsCycle(28, 7)).toBe(true);
    expect(cadenceFollowsCycle(10, 7)).toBe(false);
    expect(cycleCadenceCounts("DAY", 10, [2, 5, 10, 15, 20])).toEqual([10, 20]);
    expect(cycleCadenceCounts("WEEK", 10, [1, 5, 10, 20])).toEqual([10, 20]);
    expect(snapCycleCadence(12, "DAY", 10, [2, 10, 20, 30])).toBe(20);
    expect(snapCycleCadence(35, "WEEK", 10, [1, 10, 20])).toBe(70);
  });
});

describe("D-711 — repos cycliques dans la modale des repos", () => {
  it("cycles en hebdomadaire : « Autre » en semaines seulement (recette du 22/12, point 227) ; un repos du dimanche tombe au même endroit dans chaque cycle", async () => {
    const setting = { ...cycles(weeklyBase()), rests: [custom(7)] };
    mount(setting);
    await openCadence();
    // Plus d’unité « jours » : semaines seules, de 1 à 52.
    expect(cadenceWheel()[1]!.values).toEqual([1]);
    expect(cadenceWheel()[0]!.values).toEqual(Array.from({ length: 52 }, (_, index) => index + 1));
    // Cycle de 28 jours (3 semaines de charge + 1 allégée) : le repos du dimanche occupe le même rang dans chaque cycle.
    const calendar = computeProgramCalendar([{ effectiveFrom: START, anchorDate: START, setting: current }]);
    const days = calendar.restDays.get("rest-1") ?? [];
    expect(days.length).toBeGreaterThanOrEqual(12);
    for (const day of days) expect(new Date(`${day}T12:00:00`).getDay()).toBe(0);
    const offset = (day: string) => Math.round((Date.parse(`${day}T12:00:00`) - Date.parse(`${START}T12:00:00`)) / 86_400_000) % 28;
    expect(new Set(days.slice(0, 12).filter((_, index) => index % 4 === 0).map(offset)).size).toBe(1);
    expect(screen.queryByTestId("program-structure-rest-rest-1-off-cycle")).toBeNull();
  });

  // Recette du 25/12/2026 (cycles-repos-perso-v2 — Hermann : « L'unité Semaine affiche aussi un multiple de 10 jours ») : jours seulement.
  // [Passage aux semaines ramené à un multiple (10, 20… semaines) — remplacé.]
  it("cycles en personnalisé de 10 jours : tous les 10 jours ou tous les k × 10 jours, sans unité « semaines »", async () => {
    const setting = { ...cycles(rollingBase(10)), rests: [custom(20)] };
    mount(setting);
    await openCadence();
    expect(cadenceWheel()[0]!.values).toEqual(multiples(10, 365));
    expect(cadenceWheel()[1]!.values).toEqual([0]);
    act(() => cadenceWheel()[0]!.onChange(10));
    expect(current.rests[0]).toMatchObject({ cadenceDays: 10 });
  });

  it("cycles en personnalisé de 10 jours : un repos « Autre » enregistré en semaines s'affiche et se règle en jours", async () => {
    const setting = { ...cycles(rollingBase(10)), rests: [custom(70, { cadenceUnit: "WEEK" })] };
    mount(setting);
    await openCadence();
    expect(cadenceWheel()[1]!.values).toEqual([0]);
    expect(cadenceWheel()[0]!.selected).toBe(70);
    expect(cadenceWheel()[0]!.values).toEqual(multiples(10, 365));
  });

  it("passage à « Autre » en cycles : récurrence hors rythme ramenée au multiple suivant", async () => {
    const setting = { ...cycles(rollingBase(10)), rests: [custom(7, { rhythm: "PERIOD_START" })] };
    mount(setting);
    await openCadence();
    fireEvent.press(screen.getByTestId("program-structure-rhythm-segmented-custom", { includeHiddenElements: true }));
    await settle();
    expect(current.rests[0]).toMatchObject({ rhythm: "CUSTOM", cadenceDays: 10, cadenceUnit: "DAY" });
  });

  it("repos ponctuel : libre (« Une fois » + date), jamais signalé", async () => {
    const setting = { ...cycles(rollingBase(10)), rests: [custom(7, { once: true, firstDate: "2030-09-05" })] };
    mount(setting);
    expect(screen.queryByTestId("program-structure-rest-rest-1-off-cycle")).toBeNull();
    fireEvent.press(screen.getByTestId("program-structure-rest-rest-1-swipe-card"));
    await settle();
    expect(screen.getByTestId("program-structure-date-drawer", { includeHiddenElements: true })).toBeTruthy();
    expect(current.rests[0]).toMatchObject({ once: true, firstDate: "2030-09-05", cadenceDays: 7 });
  });

  it("autres formats : roulette « Autre » inchangée (2 à 365 jours), aucune mention", async () => {
    const setting = { ...rollingBase(10), rests: [custom(7)] };
    mount(setting);
    expect(screen.queryByTestId("program-structure-rest-rest-1-off-cycle")).toBeNull();
    await openCadence();
    expect(cadenceWheel()[0]!.values).toEqual(Array.from({ length: 364 }, (_, index) => index + 2));
  });

  it("rythme changé après coup : « Ne suit plus les cycles » sur la ligne, récurrence conservée ; seules les valeurs autorisées sont proposées", async () => {
    // Repos tous les 20 jours, puis rythme des phases passé à 7 jours (hebdomadaire).
    const setting = { ...cycles(weeklyBase()), rests: [custom(20)] };
    mount(setting);
    const mention = screen.getByTestId("program-structure-rest-rest-1-off-cycle");
    expect(mention).toHaveTextContent("Ne suit plus les cycles");
    expect(screen.getByTestId("program-structure-rest-rest-1-swipe-card").props.accessibilityLabel).toContain("Ne suit plus les cycles");
    await openCadence();
    expect(current.rests[0]).toMatchObject({ cadenceDays: 20, cadenceUnit: "DAY" });
    expect(cadenceWheel()[0]!.values).toEqual(multiples(7, 365));
    expect(cadenceWheel()[0]!.values).not.toContain(20);
    act(() => cadenceWheel()[0]!.onChange(21));
    expect(current.rests[0]).toMatchObject({ cadenceDays: 21 });
    expect(screen.queryByTestId("program-structure-rest-rest-1-off-cycle")).toBeNull();
  });
});

// Recette du 26/12/2026 (cycles-repos-perso-v3 — « la roulette propose les deux unités et toutes les valeurs possible ») : parcours exact
// de la ligne — « Ajouter un repos », Placement « Intégrés », Fréquence « Autre ».
describe("D-711 — repos ajouté en cycles de 10 jours", () => {
  it("« Ajouter un repos » puis « Autre » : jours seulement, tous les 10, 20, 30… jours", async () => {
    mount({ ...cycles(rollingBase(10)), rests: [] });
    fireEvent.press(screen.getByTestId("program-structure-add-rest"));
    await settle();
    fireEvent.press(screen.getByTestId("program-structure-cadence"));
    await settle();
    fireEvent.press(screen.getByTestId("program-structure-rhythm-segmented-custom"));
    await settle();
    expect(current.rests[0]).toMatchObject({ mode: "INTEGRATED", rhythm: "CUSTOM", cadenceDays: 10 });
    expect(cadenceWheel()[1]!.values).toEqual([0]);
    expect(cadenceWheel()[0]!.values).toEqual(multiples(10, 365));
  });
});
