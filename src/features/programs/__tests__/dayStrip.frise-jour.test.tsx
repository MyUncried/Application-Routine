import { render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { processColor, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { addDays } from "@/domain/planning/Routine";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { normalizeCalendarSetting, type CalendarSetting, type CalendarSettingInput, type CalendarVersion, type LegacyRestInput } from "@/domain/programs/ProgramStructure";
import { DAY_COLUMNS, dayStripLength, dayStripVisibleColumns, monthLabels, phaseFrames, stripBoundaries, visibleCenterTrack, WeekScrollTracker } from "@/features/programs/dayStripLayout";
import { ProgramPlan } from "@/features/programs/ProgramPlan";
import { buildProgramPlan, type ProgramPlanModel } from "@/features/programs/programPlanModel";

/**
 * Frise au jour — conformité Figma PROG 19b `14566:1365` (demande de Hermann du 12/12/2026). Position et largeur des cadres de phase calculées en
 * jours sur l'axe des colonnes, repos compris ; transitions sur les bords des cadres ; mois et limites de début de mois. Une suite
 * verte ne remplace pas la vérification sur iPhone.
 */

const START = "2026-09-15";
const W = 354;
const DW = W / DAY_COLUMNS;
const PHASES = [
  { id: "A", periods: 2, adjustDays: 0 },
  { id: "B", periods: 2, adjustDays: 0 },
  { id: "C", periods: 2, adjustDays: 0 },
];

const setting = (patch: Partial<CalendarSettingInput> = {}): CalendarSetting =>
  normalizeCalendarSetting({
    periodMode: "ROLLING",
    periodDays: 7,
    prescribedDays: 42,
    rest: null,
    restMode: "INTEGRATED",
    phases: PHASES,
    ...patch,
  });

function model(value: CalendarSetting, today = START): ProgramPlanModel {
  const versions: CalendarVersion[] = [{ effectiveFrom: START, anchorDate: START, setting: value }];
  return buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today,
    routines: [],
    occurrences: [],
    deletedOccurrences: [],
    executions: [],
    projections: new Map(),
    isPlannable: () => true,
    now: new Date(2026, 8, 15, 9).getTime(),
    displayName: (routine) => routine.name,
  });
}

const rest = (rhythm: LegacyRestInput["rhythm"]): LegacyRestInput => ({ durationDays: 2, cadenceDays: 10, rhythm, everyPeriods: 1 });
const frames = (m: ProgramPlanModel, first = START) => phaseFrames(m.dayOf, first, DAY_COLUMNS, DW).map((f) => [f.phaseId, f.firstIndex, f.days]);

describe("largeur des phases : en jours, repos compris", () => {
  it("repos intégrés : trois phases de 14 jours, sur l'axe des colonnes", () => {
    const m = model(setting({ rest: rest("PERIOD_END") }));
    const result = phaseFrames(m.dayOf, START, DAY_COLUMNS, DW);
    expect(result.map((f) => [f.phaseId, f.firstIndex, f.days])).toEqual([
      ["A", 0, 14],
      ["B", 14, 14],
      ["C", 28, 14],
    ]);
    expect(result.map((f) => [f.x, f.width])).toEqual([
      [0, 14 * DW],
      [14 * DW, 14 * DW],
      [28 * DW, 14 * DW],
    ]);
  });

  it("repos insérés en fin de période : dans la phase à l'intérieur, écart à la transition ; la dernière est tronquée au bord", () => {
    const m = model(setting({ rest: rest("PERIOD_END"), restMode: "INSERTED" }));
    // A : 7 + 2 repos (intérieur) + 7 = 16 jours ; 2 repos de transition sans phase ; B : 16 ; 2 sans phase ; C coupée par la fenêtre.
    expect(frames(m)).toEqual([
      ["A", 0, 16],
      ["B", 18, 16],
      ["C", 36, 6],
    ]);
    expect([16, 17, 34, 35].map((index) => m.dayOf(addDays(START, index))?.phaseId)).toEqual([null, null, null, null]);
    // Fenêtre suivante : la suite de C commence au bord gauche.
    expect(frames(m, addDays(START, 42))).toEqual([["C", 0, 10]]);
  });

  it("repos insérés en début de période : dans la phase à l'intérieur (et au début du programme), écart à la transition", () => {
    const m = model(setting({ rest: rest("PERIOD_START"), restMode: "INSERTED" }));
    expect(m.dayOf(START)).toMatchObject({ rest: true, phaseId: "A" });
    expect(m.dayOf(addDays(START, 9))).toMatchObject({ rest: true, phaseId: "A" });
    expect(m.dayOf(addDays(START, 18))).toMatchObject({ rest: true, phaseId: null });
    expect(frames(m)).toEqual([
      ["A", 0, 18],
      ["B", 20, 16],
      ["C", 38, 4],
    ]);
  });

  it("largeurs inégales : jamais réparties ni arrondies", () => {
    const m = model(setting({ phases: [{ id: "A", periods: 1, adjustDays: 0 }, { id: "B", periods: 3, adjustDays: 0 }, { id: "C", periods: 2, adjustDays: 0 }] }));
    expect(phaseFrames(m.dayOf, START, DAY_COLUMNS, DW).map((f) => f.width)).toEqual([7 * DW, 21 * DW, 14 * DW]);
  });
});

describe("délimitations", () => {
  it("les transitions de phase tombent sur les bords communs des cadres (repos intégrés)", () => {
    const m = model(setting({ rest: rest("PERIOD_END") }));
    const result = phaseFrames(m.dayOf, START, DAY_COLUMNS, DW);
    const transitions = stripBoundaries(m.dayOf, START, DAY_COLUMNS, DW).filter((b) => b.kind === "PHASE");
    expect(transitions.map((b) => b.x)).toEqual([result[0]!.x + result[0]!.width, result[1]!.x + result[1]!.width]);
    expect(transitions.map((b) => b.x)).toEqual([result[1]!.x, result[2]!.x]);
  });

  // F-1 (Hermann, 12/12/2026) : un seul trait noir, au début de la phase suivante ; le bord gauche de l'écart reste une limite de période.
  it("repos inséré à une transition : transition au début de la phase suivante, période au début de l'écart", () => {
    const m = model(setting({ rest: rest("PERIOD_END"), restMode: "INSERTED" }));
    const [a, b, c] = phaseFrames(m.dayOf, START, DAY_COLUMNS, DW);
    const boundaries = stripBoundaries(m.dayOf, START, DAY_COLUMNS, DW);
    const transitions = boundaries.filter((item) => item.kind === "PHASE");
    expect(transitions.map((item) => item.x)).toEqual([b!.x, c!.x]);
    expect(transitions.map((item) => item.index)).toEqual([18, 36]);
    expect(boundaries.filter((item) => item.index === 16 || item.index === 34).map((item) => [item.x, item.kind])).toEqual([
      [a!.x + a!.width, "MONTH"], // 1er octobre : le pointillé du mois prime sur la période
      [b!.x + b!.width, "PERIOD"],
    ]);
  });

  it("mois : seule la limite du début de mois monte à la ligne des mois ; période et jour en dessous", () => {
    const m = model(setting({ phases: [{ id: "A", periods: 6, adjustDays: 0 }] }));
    const boundaries = stripBoundaries(m.dayOf, START, DAY_COLUMNS, DW);
    // 1er octobre : indice 16.
    expect(boundaries.filter((b) => b.monthStart).map((b) => [b.index, b.kind])).toEqual([[16, "MONTH"]]);
    expect(boundaries.find((b) => b.index === 7)?.kind).toBe("PERIOD");
    expect(boundaries.find((b) => b.index === 3)?.kind).toBe("DAY");
    // Fin du programme : la frise est fermée par une limite de période.
    expect(boundaries[boundaries.length - 1]).toMatchObject({ index: 42, kind: "PERIOD" });
  });

  it("une transition de phase qui tombe un début de mois reste une transition, et le pointillé monte au-dessus", () => {
    const start = "2026-09-24";
    const versions: CalendarVersion[] = [{ effectiveFrom: start, anchorDate: start, setting: setting({ phases: [{ id: "A", periods: 1, adjustDays: 0 }, { id: "B", periods: 5, adjustDays: 0 }] }) }];
    const m = buildProgramPlan({ ...baseInput(), calendar: computeProgramCalendar(versions), versions });
    expect(stripBoundaries(m.dayOf, start, DAY_COLUMNS, DW).find((b) => b.index === 7)).toMatchObject({ kind: "PHASE", monthStart: true });
  });
});

function baseInput() {
  return {
    today: START,
    routines: [],
    occurrences: [],
    deletedOccurrences: [],
    executions: [],
    projections: new Map(),
    isPlannable: () => true,
    now: 0,
    displayName: () => "",
  };
}

describe("ligne des mois", () => {
  const NAMES: Record<string, readonly [string, string]> = { "09": ["septembre", "sept."], "10": ["octobre", "oct."], "11": ["novembre", "nov."] };
  const name = (date: string, form: "long" | "short") => NAMES[date.slice(5, 7)]![form === "long" ? 0 : 1];
  const measure = (text: string) => text.length * 7;

  it("nom entier aligné sur le début du mois quand il a la place", () => {
    const m = model(setting());
    expect(monthLabels(m.dayOf, START, DAY_COLUMNS, DW, name, measure).map((l) => [l.date, l.x, l.text])).toEqual([
      [START, 3.5, "septembre"],
      ["2026-10-01", 16 * DW + 3.5, "octobre"],
    ]);
  });

  it("abrégé quand le nom entier ne tient pas avant le mois suivant", () => {
    const start = "2026-09-26"; // 5 jours de septembre seulement
    const versions: CalendarVersion[] = [{ effectiveFrom: start, anchorDate: start, setting: setting() }];
    const late = buildProgramPlan({ ...baseInput(), calendar: computeProgramCalendar(versions), versions });
    expect(monthLabels(late.dayOf, start, DAY_COLUMNS, DW, name, measure).map((l) => l.text)).toEqual(["sept.", "octobre", "nov."]);
  });
});

describe("rendu : cadres dans le tableau", () => {
  it("chaque cadre est placé et dimensionné en jours (retrait Figma de 2 de part et d'autre)", () => {
    const m = model(setting({ rest: rest("PERIOD_END"), restMode: "INSERTED" }));
    const routines = [
      { routineId: "r1", name: "Routine du soir avec un nom bien trop long", start: START, end: addDays(START, 13), marks: [{ key: "k1", day: START, state: "COMPLETED" }] },
    ] as unknown as ProgramPlanModel["routines"];
    const items = ["A", "B", "C"].map((id) => ({ id, name: `Phase ${id}`, storedName: "", durationText: "2 semaines", time: "FUTURE" as const }));
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines }}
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
          dayPhases={{ items, selectedId: "B", onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
        />
      </GestureHandlerRootView>,
    );
    const style = (id: string) => StyleSheet.flatten(screen.getByTestId(`program-phase-${id}`).props.style);
    expect(style("A")).toMatchObject({ left: 2, width: 16 * DW - 4, top: 58, height: 50, backgroundColor: "#FFFFFF" }); // D-727 : 8 de plus sous les initiales des jours.
    // Phase sélectionnée (Hermann, 15/12/2026) : fond inchangé, liseré bleu de 2. [Fond #E8EAFF — remplacé.]
    expect(style("B")).toMatchObject({ left: 18 * DW + 2, width: 16 * DW - 4, backgroundColor: "#FFFFFF", borderColor: "#0508E5", borderWidth: 2 });
    // Défilement continu (13/12/2026) : le tableau couvre tout le programme ; la phase C entière, coupée par le bord de la vue au défilement.
    // D-703 (PROG 19c) : « + » rond de 24 sur le bord droit de la phase sélectionnée (B), centré sur la jonction avec C ; un seul.
    // [Petit cadre « + » au bout de la ligne, dernière phase raccourcie de 34 — remplacé.]
    expect(style("C")).toMatchObject({ left: 36 * DW + 2, width: 16 * DW - 4 });
    expect(screen.getAllByTestId("program-phases-add")).toHaveLength(1);
    expect(StyleSheet.flatten(screen.getByTestId("program-phases-add-slot").props.style)).toMatchObject({ left: 34 * DW - 12, top: 58 + 13, width: 24, height: 24 });
    expect(StyleSheet.flatten(screen.getByTestId("program-phases-add").props.style)).toMatchObject({ borderRadius: 12, borderWidth: 1.5, borderColor: "#0508E5", backgroundColor: "#FFFFFF" });
    expect(screen.getByTestId("program-phases-add").props.accessibilityLabel).toBe("Ajouter une phase après");
    // Liseré fin (recette du 12/12/2026), dans le cadre en retrait de 2 : il ne touche pas les limites verticales (1 pt, centrées sur le bord).
    expect(style("A")).toMatchObject({ borderWidth: StyleSheet.hairlineWidth, borderColor: "#E0E3E8" });
    expect(style("B").left - 18 * DW).toBeGreaterThan(0.5);
    // PROG 19b : une ligne par routine, barre de 22 à 12 sous les phases ; titre dans la barre, tronqué ; aucune marque de séance.
    // Hermann, 13/12/2026 : 1 de plus en haut et en bas. [top 109, height 22 — remplacés.]
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-routine-r1").props.style)).toMatchObject({ top: 119, height: 26 }); // D-727 (29/12/2026) : barres de 26.
    const name = screen.getByTestId("program-plan-routine-name-r1");
    expect(name.props.numberOfLines).toBe(1);
    expect(name.props.ellipsizeMode).toBe("tail");
    expect(StyleSheet.flatten(name.props.style)).toMatchObject({ left: 6, width: 14 * DW - 12, fontSize: 10.5 });
    expect(screen.queryByTestId("program-plan-mark-k1")).toBeNull();
    // D-703 (17/12/2026) : initiales des jours sous les numéros, une par colonne ; lundi en demi-gras plus foncé.
    const weekdays = screen.getAllByTestId(/^program-plan-weekday-/);
    const monday = weekdays.find((node) => node.props.children === "L")!;
    expect(StyleSheet.flatten(monday.props.style)).toMatchObject({ top: 37, height: 9, fontSize: 7, fontFamily: "Inter_600SemiBold", color: "#404252", width: DW });
    expect(StyleSheet.flatten(weekdays.find((node) => node.props.children === "J")!.props.style)).toMatchObject({ fontFamily: "Inter_400Regular", color: "#8C8F9E" });
    // D-703 (17/12/2026) : un jour sur deux éclairci (blanc à 25 %) depuis la ligne des initiales, sauf repos et aujourd'hui.
    const alternates = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && node.props.testID.startsWith("program-plan-alternate-") && node.props.fill !== undefined);
    expect(alternates.length).toBeGreaterThan(0);
    expect(alternates[0]!.props).toMatchObject({ y: 37, fill: "rgba(255, 255, 255, 0.25)", width: DW });
    expect(alternates.every((node) => Math.round(node.props.x / DW) % 2 === 0)).toBe(true);
    expect(screen.getByTestId("program-plan-month-2026-09-15")).toHaveTextContent("septembre");
    // Numéros des jours : police et couleur du mois, un peu plus petits (recettes du 13/12/2026).
    const month = StyleSheet.flatten(screen.getByTestId("program-plan-month-2026-09-15").props.style);
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-day-label-2026-09-15").props.style)).toMatchObject({ fontFamily: month.fontFamily, fontSize: 10.5, color: month.color }); // D-727 (29/12/2026) : 10,5 au lieu de 8,5, même graisse.
    expect(screen.getByTestId("program-plan-month-2026-10-01")).toHaveTextContent("octobre");
    expect(screen.getByTestId("program-plan-day-label-2026-09-24")).toHaveTextContent("24");
  });

  it("sans phase, la première routine prend la place des cadres de phase (Hermann, 30/12/2026)", () => {
    const m = model(setting({ rest: rest("PERIOD_END"), restMode: "INSERTED" }));
    const routines = [{ routineId: "r1", name: "Routine", start: START, end: addDays(START, 13), marks: [] }] as unknown as ProgramPlanModel["routines"];
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines }}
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
    expect(screen.queryByTestId("program-phases")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("program-plan-routine-r1").props.style)).toMatchObject({ top: 58, height: 26 });
  });

  it("constat o (15/12/2026) : le « + » de la dernière phase est centré sur le bord droit du programme, dans un calque qui déborde de la vue", () => {
    const m = model(setting({ rest: rest("PERIOD_END"), restMode: "INSERTED" }));
    const items = ["A", "B", "C"].map((id) => ({ id, name: `Phase ${id}`, storedName: "", durationText: "2 semaines", time: "FUTURE" as const }));
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines: [] }}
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
          dayPhases={{ items, selectedId: "C", onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
        />
      </GestureHandlerRootView>,
    );
    const right = StyleSheet.flatten(screen.getByTestId("program-phase-C").props.style);
    const edge = right.left + right.width + 2;
    // [Ramené dans le tableau (bord moins 12 et retrait) — remplacé.]
    expect(StyleSheet.flatten(screen.getByTestId("program-phases-add-slot").props.style)).toMatchObject({ left: edge - 12 });
    expect(StyleSheet.flatten(screen.getByTestId("program-phases-add-layer").props.style)).toMatchObject({ width: W + 12, overflow: "hidden" });
    // Autres remarques du 17/12/2026, d : au début du programme (défilement 0), le bord droit de C est hors de la vue ; le « + » le suit
    // (décalage = −défilement), il n’est plus retenu au bord de la vue. [Retenu au bord droit de la vue — remplacé.]
    const transform = StyleSheet.flatten(screen.getByTestId("program-phases-add-slot").props.style).transform as { translateX: number }[];
    expect(edge).toBeGreaterThan(W);
    expect(transform[0]!.translateX).toBeCloseTo(0);
  });

  it("recette du 17/12/2026 (choix A) : le « + » d'une phase du milieu suit le bord droit de sa carte, même hors de la vue", () => {
    const phases = [
      { id: "A", periods: 2, adjustDays: 0 },
      { id: "B", periods: 5, adjustDays: 0 },
      { id: "C", periods: 2, adjustDays: 0 },
    ];
    const m = model(setting({ phases, prescribedDays: 63 }));
    const items = ["A", "B", "C"].map((id) => ({ id, name: `Phase ${id}`, storedName: "", durationText: "2 semaines", time: "FUTURE" as const }));
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines: [] }}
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
          dayPhases={{ items, selectedId: "B", onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
        />
      </GestureHandlerRootView>,
    );
    // Bord droit de B hors de la vue au défilement 0 : décalage = −défilement, pas de retenue au bord de la vue. [Constat o — remplacé.]
    const b = StyleSheet.flatten(screen.getByTestId("program-phase-B").props.style);
    const edge = b.left + b.width + 2;
    const slot = StyleSheet.flatten(screen.getByTestId("program-phases-add-slot").props.style);
    expect(slot.left).toBeCloseTo(edge - 12);
    expect(edge).toBeGreaterThan(W);
    expect((slot.transform as { translateX: number }[])[0]!.translateX).toBeCloseTo(0);
  });
});

describe("défilement : semaines franchies (Hermann, 13/12/2026)", () => {
  it("un signal par semaine franchie, plusieurs d'un coup si le geste est rapide ou ample ; haptique pendant le geste seulement", () => {
    const tracker = new WeekScrollTracker(0, 10);
    const ticks: [number, boolean][] = [];
    tracker.configure(10, 6, (index, touching) => ticks.push([index, touching]));
    tracker.begin();
    tracker.move(4);
    tracker.move(24); // élan : deux semaines franchies entre deux positions
    expect(ticks).toEqual([
      [1, true],
      [2, true],
    ]);
    expect(tracker.settle(31)).toBe(3);
    expect(ticks.at(-1)).toEqual([3, false]);
    tracker.move(200); // borne : dernière semaine
    expect(ticks.at(-1)).toEqual([6, false]);
    tracker.move(0);
    expect(ticks.slice(-6).map(([index]) => index)).toEqual([5, 4, 3, 2, 1, 0]);
  });
});

describe("phase en plusieurs cadres (recette du 13/12/2026)", () => {
  it("début déplacé après coup : jours hors programme au milieu de la phase unique ; deux cadres, sans clé React en double", () => {
    const sole = setting({ prescribedDays: 28, phases: [{ id: "phase-1", periods: 4, adjustDays: 0 }] });
    const versions: CalendarVersion[] = [
      { effectiveFrom: START, anchorDate: START, setting: sole },
      { effectiveFrom: addDays(START, 5), anchorDate: addDays(START, 10), setting: sole },
    ];
    const m = buildProgramPlan({
      calendar: computeProgramCalendar(versions),
      versions,
      today: addDays(START, 12),
      routines: [],
      occurrences: [],
      deletedOccurrences: [],
      executions: [],
      projections: new Map(),
      isPlannable: () => true,
      now: new Date(2026, 8, 27, 9).getTime(),
      displayName: (routine) => routine.name,
    });
    expect(frames(m)).toEqual([
      ["phase-1", 0, 5],
      ["phase-1", 10, 28],
    ]);
    const errors = jest.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={m}
          window={{ view: "DAY", first: START }}
          canPrevious={false}
          canNext={false}
          onShift={() => {}}
          onChangeView={() => {}}
          phaseNames={new Map()}
          selectedRoutineId={null}
          onSelectRoutine={() => {}}
          selectedDay={null}
          onSelectDay={() => {}}
          dayPhases={{ items: [{ id: "phase-1", name: "Tester", storedName: "", durationText: "4 semaines", time: "CURRENT" }], selectedId: "phase-1", onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
        />
      </GestureHandlerRootView>,
    );
    // D-703 : cadres uniformes, la phase unique comprise [cadre « program-phases-sole » — remplacé].
    expect(screen.getAllByTestId("program-phase-phase-1")).toHaveLength(2);
    expect(errors.mock.calls.filter((call) => String(call[0]).includes("same key"))).toEqual([]);
    errors.mockRestore();
  });
});

describe("nom d'une phase coupée par le bord (recette du 13/12/2026)", () => {
  // Interpolation linéaire, comme Animated.interpolate.
  const shiftAt = (track: { inputRange: number[]; outputRange: number[] }, s: number) => {
    const { inputRange: i, outputRange: o } = track;
    if (s <= i[0]!) return o[0]!;
    for (let k = 1; k < i.length; k += 1) if (s <= i[k]!) return o[k - 1]! + ((o[k]! - o[k - 1]!) * (s - i[k - 1]!)) / (i[k]! - i[k - 1]!);
    return o[o.length - 1]!;
  };
  it("centré sur la partie visible tant qu'il y tient ; puis collé au bord intérieur du cadre, sans jamais en sortir", () => {
    // Cadre [300, 400] dans une vue de 354 ; texte de 40, marge 4.
    const track = visibleCenterTrack(300, 100, 354, 40);
    const textLeft = (s: number) => 350 + shiftAt(track, s) - 20;
    expect(shiftAt(track, 100)).toBe(0); // entièrement visible
    expect(textLeft(-4) + 20).toBeCloseTo((300 + 350) / 2); // coupé à droite, partie visible assez large : centré dessus
    for (const s of [-50, -40, -30, -20, -10, 0, 50, 300, 320, 350]) {
      expect(textLeft(s)).toBeGreaterThanOrEqual(304 - 1e-9);
      expect(textLeft(s) + 40).toBeLessThanOrEqual(396 + 1e-9);
    }
    expect(textLeft(-54)).toBeCloseTo(304); // cadre presque sorti à droite : collé à son bord gauche
    expect(textLeft(396)).toBeCloseTo(356); // presque sorti à gauche : collé à son bord droit
    // Texte plus large que le cadre : centré, sans décalage.
    expect(visibleCenterTrack(300, 30, 354, 40).outputRange.every((value) => value === 0)).toBe(true);
  });
});

describe("frise au jour — programme de moins de 6 semaines (Hermann, 14/12/2026)", () => {
  it("le programme seul remplit la largeur ; 6 semaines et plus : fenêtre de 42 jours inchangée", () => {
    expect(dayStripLength("2030-10-07", "2030-10-27")).toBe(21);
    expect(dayStripVisibleColumns(21)).toBe(21);
    expect(dayStripLength("2030-10-07", "2030-11-17")).toBe(42);
    expect(dayStripLength("2030-10-07", "2030-11-20")).toBe(49);
    expect(dayStripVisibleColumns(49)).toBe(42);
  });
});

describe("repères de début et de fin (D-703, Hermann, 15/12/2026, PROG 19c)", () => {
  const renderPlan = (m: ProgramPlanModel) =>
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
  const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

  it("espace de 11 au-dessus des mois ; mâts foncés de 1 jusqu'en haut ; drapeau bleu au début, à damier à la fin, à droite du mât", () => {
    renderPlan(model(setting()));
    // Frise descendue de 11 ; la limite grise de la vue commence sous l'espace des drapeaux.
    expect(flat("program-plan-day-scroll")).toMatchObject({ marginTop: 11 });
    const total = flat("program-plan-day").height;
    // Mât du début au bord gauche du programme ; mât de fin centré sur la limite du dernier jour (42 jours = toute la vue).
    expect(flat("program-plan-day-start-flag")).toMatchObject({ left: 0, top: 0 });
    expect(flat("program-plan-day-end-flag")).toMatchObject({ left: 42 * DW - 0.5, top: 0, opacity: 1 });
    const props = (id: string) => screen.getByTestId(id).props as Record<string, unknown>;
    // Couleurs des tracés SVG : converties par react-native-svg.
    const paint = (color: string) => ({ type: 0, payload: processColor(color) });
    for (const end of ["start", "end"]) expect(props(`program-plan-day-${end}-pole`)).toMatchObject({ x: 0, y: 0, width: 1, height: total, fill: paint("#14141F") });
    expect(props("program-plan-day-start-cloth")).toMatchObject({ fill: paint("#0508E5") });
    expect(props("program-plan-day-end-cloth")).toMatchObject({ fill: paint("#FFFFFF"), stroke: paint("#14141F"), strokeWidth: 0.6 });
    expect(props("program-plan-day-end-checks")).toMatchObject({ fill: paint("#14141F") });
  });

  it("le drapeau d'arrivée n'apparaît que lorsque la dernière barre est dans la vue", () => {
    renderPlan(model(setting({ prescribedDays: 84, phases: [{ id: "A", periods: 6, adjustDays: 0 }, { id: "B", periods: 6, adjustDays: 0 }] })));
    expect(flat("program-plan-day-end-flag")).toMatchObject({ left: 84 * DW - 0.5, opacity: 0 });
  });
});

describe("rendu : programme de 3 semaines (Hermann, 14/12/2026)", () => {
  it("les colonnes des jours s’élargissent : 21 jours sur toute la largeur", () => {
    const short = setting({ prescribedDays: 21, phases: [{ id: "A", periods: 1, adjustDays: 0 }, { id: "B", periods: 1, adjustDays: 0 }, { id: "C", periods: 1, adjustDays: 0 }] });
    const m = model(short);
    const items = ["A", "B", "C"].map((id) => ({ id, name: `Phase ${id}`, storedName: "", durationText: "1 semaine", time: "FUTURE" as const }));
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={m}
          window={{ view: "DAY", first: START }}
          canPrevious={false}
          canNext={false}
          onShift={() => {}}
          onChangeView={() => {}}
          phaseNames={new Map()}
          selectedRoutineId={null}
          onSelectRoutine={() => {}}
          selectedDay={null}
          onSelectDay={() => {}}
          dayPhases={{ items, selectedId: null, onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
        />
      </GestureHandlerRootView>,
    );
    const wide = W / 21;
    expect(StyleSheet.flatten(screen.getByTestId("program-phase-A").props.style)).toMatchObject({ left: 2, width: 7 * wide - 4 });
    // D-703 (PROG 19c) : aucune phase sélectionnée, aucun « + » ; la dernière phase garde toute sa largeur.
    expect(StyleSheet.flatten(screen.getByTestId("program-phase-C").props.style)).toMatchObject({ left: 14 * wide + 2, width: 7 * wide - 4 });
    expect(screen.queryByTestId("program-phases-add")).toBeNull();
    expect(screen.getByTestId("program-plan-day-scroll").props.scrollEnabled).toBe(false);
  });
});

describe("paliers sur la frise (D-703, Hermann, 17/12/2026, PROG 19d)", () => {
  // Phases de 14 jours sans repos : transition de phase au jour 14 (B) et 28 (C).
  const renderLevels = (starts: readonly { rank: number; date: string }[]) => {
    const m = model(setting());
    const routines = [
      { routineId: "r1", name: "Routine 1", start: START, end: addDays(START, 41), marks: [] },
      { routineId: "r2", name: "Routine 2", start: START, end: addDays(START, 41), marks: [] },
    ] as unknown as ProgramPlanModel["routines"];
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines }}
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
          levelStarts={new Map([["r1", starts]])}
        />
      </GestureHandlerRootView>,
    );
  };
  const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

  it("étiquette « P1 » juste après le début de la barre, « P2 » au début du palier, collées sous la barre ; trait à gauche", () => {
    renderLevels([{ rank: 1, date: START }, { rank: 2, date: addDays(START, 10) }]);
    expect(flat("program-plan-levels-r1")).toMatchObject({ top: 58 + 26, height: 11 }); // Sans phase (30/12/2026) : première routine à 58. [119 — remplacé.]
    expect(flat("program-plan-level-trait-r1-1")).toMatchObject({ left: 8, width: 1, height: 11, backgroundColor: "#595E66" });
    expect(flat("program-plan-level-r1-1")).toMatchObject({ left: 9, height: 11, backgroundColor: "#3A3D4A", borderTopRightRadius: 2.5, borderBottomRightRadius: 2.5 });
    expect(screen.getByTestId("program-plan-level-r1-1")).toHaveTextContent("P1");
    expect(StyleSheet.flatten(screen.getByText("P1").props.style)).toMatchObject({ fontSize: 7, fontWeight: "600", color: "#FFFFFF" });
    expect(flat("program-plan-level-trait-r1-2").left).toBeCloseTo(10 * DW - 0.5);
    expect(screen.getByTestId("program-plan-level-r1-2")).toHaveTextContent("P2");
  });

  it("trait sur une transition de phase : couleur du trait de la grille", () => {
    renderLevels([{ rank: 1, date: START }, { rank: 2, date: addDays(START, 14) }]);
    expect(flat("program-plan-level-trait-r1-2")).toMatchObject({ width: 1, backgroundColor: "#141414" });
  });

  it("étiquettes qui se toucheraient : tous les traits restent, seule la première s'affiche, suivie de « + »", () => {
    renderLevels([{ rank: 1, date: START }, { rank: 2, date: addDays(START, 10) }, { rank: 3, date: addDays(START, 11) }]);
    expect(screen.getByTestId("program-plan-level-trait-r1-3")).toBeTruthy();
    expect(screen.getByTestId("program-plan-level-r1-2")).toHaveTextContent("P2+");
    expect(screen.queryByTestId("program-plan-level-r1-3")).toBeNull();
  });

  it("écart de 46 entre deux routines (D-727), avec ou sans palier ; routine sans palier : aucune étiquette, espace réservé", () => {
    renderLevels([{ rank: 1, date: START }]);
    expect(flat("program-plan-routine-r2").top).toBe(58 + 46); // Sans phase (30/12/2026) : première routine à 58. [119 — remplacé.]
    expect(screen.queryByTestId("program-plan-levels-r2")).toBeNull();
    expect(flat("program-plan-day").height).toBe(58 + 46 + 26 + 11 + 2 + 11); // D-727 : grille arrêtée juste sous la dernière routine (2) ; + espace des drapeaux
  });
});

describe("occurrences sous la barre (Hermann, 17/12/2026)", () => {
  it("cercle gris de 3,5 centré sur chaque jour planifié ; aucun un jour de repos ni pour une occurrence supprimée ; l'étiquette passe devant", () => {
    const m = model(setting({ rest: rest("PERIOD_END") }));
    const restDay = Array.from({ length: 14 }, (_, index) => addDays(START, index)).find((date) => m.dayOf(date)?.rest === true)!;
    const marks = [
      { key: "k0", day: START, state: "COMPLETED" },
      { key: "k1", day: addDays(START, 2), state: "UPCOMING" },
      { key: "k2", day: addDays(START, 3), state: "DELETED" },
      { key: "k3", day: restDay, state: "UPCOMING" },
    ];
    const routines = [{ routineId: "r1", name: "Routine 1", start: START, end: addDays(START, 13), marks }] as unknown as ProgramPlanModel["routines"];
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={{ ...m, routines }}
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
          levelStarts={new Map([["r1", [{ rank: 1, date: START }]]])}
        />
      </GestureHandlerRootView>,
    );
    const dot = StyleSheet.flatten(screen.getByTestId(`program-plan-occurrence-r1-${addDays(START, 2)}`).props.style);
    expect(dot).toMatchObject({ width: 3.5, height: 3.5, borderRadius: 1.75, backgroundColor: "#B3B5C2", top: 3.75 });
    expect(dot.left).toBeCloseTo(2 * DW + (DW - 3.5) / 2);
    expect(screen.getByTestId(`program-plan-occurrence-r1-${START}`)).toBeTruthy();
    expect(screen.queryByTestId(`program-plan-occurrence-r1-${addDays(START, 3)}`)).toBeNull();
    expect(screen.queryByTestId(`program-plan-occurrence-r1-${restDay}`)).toBeNull();
    // Bande des cercles rendue avant celle des étiquettes : l'étiquette passe devant.
    const ids = screen.UNSAFE_root.findAll((node) => typeof node.props.testID === "string" && /^program-plan-(occurrences|levels)-r1$/.test(node.props.testID) && typeof node.type === "string").map((node) => node.props.testID);
    expect(ids).toEqual(["program-plan-occurrences-r1", "program-plan-levels-r1"]);
  });
});
