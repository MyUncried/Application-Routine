import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { DistanceResult } from "@/domain/execution/distanceResult";
import type { OccurrenceResult } from "@/domain/execution/results";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { formatDistanceValue } from "@/shared/i18n/format";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

import { capturedValues, enteredValueRows, seriesDistanceWrites, type CapturedCell, type CapturedValue, type EndState } from "../endSession";
import { EndSessionScreen } from "../EndSessionScreen";

/**
 * Demande de Hermann du 08/12/2026 — « KODJO — Écran de fin de séance : zone « Valeurs saisies » (D-665, CE-UI-08) » ; référence Figma
 * « P-Synthèse de séance — Terminée — Valeurs par série », pour tous les états de fin. Remarque h : « ne pas afficher les ou les séries
 * qui ont été validées "normalement", n'afficher que celles qui ont été renseignées manuellement (ou si gps arrêté) ».
 * Jest ne prouve que l'arbre JS : rendu, clavier et barre sur iPhone à vérifier.
 */

const M = 1_000_000;
const manual = (micrometres: number, unit: DistanceResult["unit"] = "m"): DistanceResult => ({ micrometres, unit, origin: "MANUAL" });
const C1 = { id: "cycle-1", repetition: 1 };
/** Libellé attendu, par le formateur de l'app (espace insécable entre la valeur et l'unité). */
const d = (value: number, unit: DistanceResult["unit"]) => formatDistanceValue(Math.round(value * (unit === "km" ? 1000 : 1) * M), unit);

const reps = (key: string, value: number, extra: Partial<CapturedCell> = {}): CapturedCell => ({
  seriesKey: key,
  mode: "REPETITIONS",
  value,
  stepKey: key,
  partialKey: key,
  ...extra,
});
const dist = (key: string, distance: DistanceResult, extra: Partial<CapturedCell> = {}): CapturedCell => ({
  seriesKey: key,
  mode: "DISTANCE",
  value: distance.micrometres,
  stepKey: key,
  partialKey: null,
  distance,
  distanceStepKey: `${key}/step`,
  ...extra,
});

// Exemple de l'écran Figma, recopié dans la demande.
const FIGMA: readonly CapturedValue[] = [
  { exerciseId: "squat", name: "Squats assistés", cells: [reps("sq#1", 10, { order: 1, series: 1, cycle: C1 }), reps("sq#2", 8, { order: 2, series: 2, cycle: C1 })] },
  { exerciseId: "course", name: "Course", cells: [dist("co#1", manual(400 * M), { order: 3, series: 1, cycle: C1 }), dist("co#2", manual(200 * M), { order: 4, series: 2, cycle: C1 })] },
  // Test de Cooper : exercice en Durée avec distance mesurée en résultat, saisie sans GPS.
  { exerciseId: "cooper", name: "Test de Cooper", cells: [{ ...dist("cp#1", manual(2450 * M, "km"), { order: 5, series: 1 }), mode: "DURATION", value: 720_000 }] },
];

function renderEnd(values: readonly CapturedValue[], state: EndState = "COMPLETED") {
  const onSave = jest.fn(async (_input: unknown) => undefined);
  render(
    <TestSafeAreaProvider>
      <EndSessionScreen
        state={state}
        startedAt={new Date(2026, 11, 8, 18, 0)}
        now={new Date(2026, 11, 8, 18, 30)}
        durationMs={600_000}
        done={3}
        total={3}
        values={values}
        painOption={false}
        cameraAvailable={false}
        onTakePhoto={async () => null}
        onSave={onSave}
      />
    </TestSafeAreaProvider>,
  );
  return { onSave };
}

const text = (id: string) => screen.getByTestId(id).props.children as string;
const table = () =>
  screen.getAllByTestId(/^end-session-row-/).map((row) => {
    const key = (row.props.testID as string).replace("end-session-row-", "");
    const field = screen.queryByTestId(`end-session-reps-${key}-value`) ?? screen.getByTestId(`end-session-distance-${key}-value`);
    return [text(`end-session-name-${key}`), text(`end-session-cycle-${key}`), text(`end-session-step-${key}`), field.props.children as string];
  });

async function save(onSave: ReturnType<typeof renderEnd>["onSave"]) {
  fireEvent.press(screen.getByTestId("end-session-feeling-GOOD"));
  await act(async () => {
    fireEvent.press(screen.getByTestId("end-session-save"));
  });
  return onSave.mock.calls[0]![0] as { repetitions: Record<string, number>; distances: Record<string, { micrometres: number; unit: string }> };
}

describe("« Valeurs saisies » en liste (demande de Hermann du 08/12/2026)", () => {
  it.each(["COMPLETED", "PARTIAL", "STOPPED"] as const)("exemple Figma, séance %s : quatre colonnes, ordre d'exécution, non-répétition, valeur avec son unité", (state) => {
    renderEnd(FIGMA, state);
    expect(table()).toEqual([
      ["Squats assistés", "C1", "S1", "10 rép."],
      ["", "", "S2", "8 rép."],
      ["Course", "", "S1", d(400, "m")],
      ["", "", "S2", d(200, "m")],
      ["Test de Cooper", "—", "S1", d(2.45, "km")],
    ]);
    expect(screen.queryByText("Valeurs saisies")).toBeNull();
    expect(screen.queryByText("S3")).toBeNull();
  });

  it("ordre d'exécution (rang des séries), pas l'ordre des exercices", () => {
    const interleaved: readonly CapturedValue[] = [
      { exerciseId: "a", name: "A", cells: [reps("a#1", 5, { order: 1, series: 1 }), reps("a#2", 6, { order: 3, series: 2 })] },
      { exerciseId: "b", name: "B", cells: [reps("b#1", 7, { order: 2, series: 1 })] },
    ];
    expect(enteredValueRows(interleaved).map((row) => [row.exerciseLabel, row.cycleLabel, row.stepLabel])).toEqual([
      ["A", "—", "S1"],
      ["B", "—", "S1"],
      ["A", "—", "S2"],
    ]);
  });

  // Autres remarques e du 08/12/2026 : « l'information du nombre de tours TN ou de séries SN doit toujours être affichée ». [« T1 » écrit
  // une fois pour les exercices du même tour — remplacé.]
  it("circuit à tours : « T1 » écrit sur chaque ligne du tour, nom écrit à chaque changement d'exercice ; jamais S et T", () => {
    const tour = (number: number) => ({ id: "circuit-1", number });
    const values: readonly CapturedValue[] = [
      { exerciseId: "a", name: "Pompes", cells: [reps("t1a#1", 10, { order: 1, tour: tour(1), cycle: C1 }), reps("t2a#1", 9, { order: 3, tour: tour(2), cycle: C1 })] },
      { exerciseId: "b", name: "Fentes", cells: [reps("t1b#1", 12, { order: 2, tour: tour(1), cycle: C1 }), reps("t2b#1", 11, { order: 4, tour: tour(2), cycle: C1 })] },
    ];
    expect(enteredValueRows(values).map((row) => [row.exerciseLabel, row.cycleLabel, row.stepLabel, row.step])).toEqual([
      ["Pompes", "C1", "T1", "T1"],
      ["Fentes", null, "T1", "T1"],
      ["Pompes", null, "T2", "T2"],
      ["Fentes", null, "T2", "T2"],
    ]);
  });

  it("cycle répété : C1 puis C2 réécrits, avec le nom ; hors cycle « — » sur la première ligne de l'exercice", () => {
    const values: readonly CapturedValue[] = [
      { exerciseId: "a", name: "Squats", cells: [reps("c1#1", 10, { order: 1, series: 1, cycle: C1 }), reps("c2#1", 9, { order: 2, series: 1, cycle: { id: "cycle-1", repetition: 2 } })] },
      { exerciseId: "b", name: "Planche", cells: [reps("p#1", 3, { order: 3, series: 1 }), reps("p#2", 4, { order: 4, series: 2 })] },
    ];
    expect(enteredValueRows(values).map((row) => [row.exerciseLabel, row.cycleLabel, row.stepLabel])).toEqual([
      ["Squats", "C1", "S1"],
      ["Squats", "C2", "S1"],
      ["Planche", "—", "S1"],
      [null, null, "S2"],
    ]);
  });

  it("contenu : ni durées capturées, ni distances GPS complètes, ni séries validées ; case vide d'une mesure GPS incomplète ; sinon pas de zone", () => {
    const validated: CapturedCell = { seriesKey: "v#1", mode: "REPETITIONS", value: 12, stepKey: "v#1", partialKey: null };
    const timed: CapturedCell = { seriesKey: "d#1", mode: "DURATION", value: 45_000, stepKey: "d#1", partialKey: null };
    const gps = dist("g#1", { micrometres: 5000 * M, unit: "km", origin: "GPS" });
    const values: readonly CapturedValue[] = [
      { exerciseId: "v", name: "Pompes", cells: [validated] },
      { exerciseId: "d", name: "Gainage", cells: [timed] },
      { exerciseId: "g", name: "Course GPS", cells: [gps] },
    ];
    renderEnd(values);
    expect(screen.queryByTestId("end-session-values")).toBeNull();
    expect(screen.queryByTestId("end-session-column-cycle")).toBeNull();
    screen.unmount();
    const incomplete = dist("i#1", { micrometres: 238 * M, unit: "m", origin: "GPS", incomplete: true }, { order: 1 });
    renderEnd([...values, { exerciseId: "i", name: "Fractionné", cells: [incomplete] }]);
    expect(table()).toEqual([["Fractionné", "—", "S1", ""]]);
    expect(screen.getByTestId("end-session-distance-i#1").props.accessibilityValue).toEqual({ text: "à saisir" });
  });

  it("modification d'une distance : pavé décimal, bouton d'unité dans la barre du clavier (valeur convertie, autres remarques a du 08/12/2026), origine « correction »", async () => {
    const { onSave } = renderEnd(FIGMA);
    const input = screen.getByTestId("end-session-distance-co#1-input");
    expect(input.props.keyboardType).toBe("decimal-pad");
    fireEvent(input, "focus");
    // Barre partagée rattachée au clavier : bouton d'unité de la case en saisie.
    const unit = screen.getByTestId("keyboard-distance-unit");
    expect(screen.getByTestId("end-session-distance-co#1-input").props.inputAccessoryViewID).toBeTruthy();
    expect(unit.props.accessibilityLabel).toContain("m");
    // Autres remarques a du 08/12/2026 : la valeur en saisie (400 m) est convertie dans l'unité choisie (0,4 km).
    fireEvent.press(unit);
    expect(screen.getByTestId("end-session-distance-co#1-input").props.value).toBe("0,4");
    fireEvent.changeText(screen.getByTestId("end-session-distance-co#1-input"), "2,5");
    fireEvent(screen.getByTestId("end-session-distance-co#1-input"), "blur");
    expect(text("end-session-distance-co#1-value")).toBe(d(2.5, "km"));
    const input2 = await save(onSave);
    expect(input2.distances).toEqual({ "co#1": { micrometres: 2500 * M, unit: "km" }, "co#2": { micrometres: 200 * M, unit: "m" }, "cp#1": { micrometres: 2450 * M, unit: "km" } });
    // Seule la valeur modifiée est écrite, avec l'origine « correction » ; les autres restent telles quelles.
    expect(seriesDistanceWrites(FIGMA, input2.distances as never)).toEqual([{ stepKey: "co#1/step", distance: { micrometres: 2500 * M, unit: "km", origin: "CORRECTION" } }]);
  });

  it("chevrons de la barre : passage à la case suivante ; répétitions au pavé numérique", () => {
    renderEnd(FIGMA);
    const first = screen.getByTestId("end-session-reps-sq#1-input");
    expect(first.props.keyboardType).toBe("number-pad");
    fireEvent(first, "focus");
    expect(screen.getByTestId("execution-sheet-keyboard-previous").props.accessibilityState).toEqual({ disabled: true });
    expect(screen.queryByTestId("keyboard-distance-unit")).toBeNull();
    fireEvent.changeText(first, "7");
    fireEvent(first, "blur");
    expect(text("end-session-reps-sq#1-value")).toBe("7 rép.");
  });

  it("case vide d'une mesure GPS incomplète remplie : saisie de repli, distance partielle gardée en trace (D-664)", () => {
    const incomplete = dist("i#1", { micrometres: 238 * M, unit: "m", origin: "GPS", incomplete: true });
    const values: readonly CapturedValue[] = [{ exerciseId: "i", name: "Fractionné", cells: [incomplete] }];
    expect(seriesDistanceWrites(values, {})).toEqual([]);
    expect(seriesDistanceWrites(values, { "i#1": { micrometres: 400 * M, unit: "m" } })).toEqual([
      { stepKey: "i#1/step", distance: { micrometres: 400 * M, unit: "m", origin: "MANUAL", partialMeasured: 238 * M } },
    ]);
  });

  it("capturedValues : rang d'exécution, cycle, tour et résultat de distance lus dans les résultats de série", () => {
    const step = (key: string, series: number, endedAtMs: number, extra: Record<string, unknown> = {}) => ({ key, series, completion: "COMPLETED", cumulativeActiveMs: 0, endedAtMs, ...extra });
    const context = { cycle: { id: "cy", repetition: 2, count: 3 }, circuit: { id: "ci", tour: 4, count: 5 } };
    const occurrences = [
      { exerciseId: "run", occurrenceKey: "o1", status: "COMPLETED", series: [step("r1", 1, 500, { context, distanceDone: manual(400 * M) })] },
    ] as unknown as OccurrenceResult[];
    const plan = { exercises: { run: { name: "Course" } } } as never;
    const leafOf = () => ({ mode: "DISTANCE" as const, target: { kind: "NUMBER", value: 400 * M } }) as never;
    expect(capturedValues(plan, occurrences, new Map(), leafOf)[0]!.cells[0]).toEqual({
      seriesKey: "o1#1",
      mode: "DISTANCE",
      value: 400 * M,
      stepKey: "r1",
      partialKey: null,
      order: 500,
      series: 1,
      cycle: { id: "cy", repetition: 2 },
      tour: { id: "ci", number: 4 },
      distance: manual(400 * M),
      distanceStepKey: "r1",
    });
  });

  it("enregistrement : distanceDone remplacé dans le résultat de l'étape, autres champs inchangés ; distance invalide refusée", async () => {
    const database = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(database);
    await database.runAsync(
      `INSERT INTO executions (id, origin, session_id, snapshot_json, snapshot_version, plan_version, engine_version, status, business_status, checkpoint_json, checkpoint_revision, started_at, last_saved_at, clock_wall_ms)
       VALUES ('exec-1', 'SESSION', NULL, '{}', 1, 1, 1, 'FINISHED', 'COMPLETED', '{}', 1, 't', 't', 0)`,
    );
    await database.runAsync("INSERT INTO execution_results (execution_id, result_key, kind, payload_json, revision) VALUES ('exec-1', 'run/s1', 'STEP', ?, 1)", [
      JSON.stringify({ key: "run/s1", completion: "COMPLETED", distanceDone: manual(400 * M) }),
    ]);
    const repository = new SqliteExecutionFeedbackRepository(database);
    const corrected: DistanceResult = { micrometres: 380 * M, unit: "m", origin: "CORRECTION" };
    await repository.save({ executionId: "exec-1", feeling: "GOOD", comment: null, painAfter: null, seriesDistances: [{ stepKey: "run/s1", distance: corrected }] }, "t");
    const read = async () => JSON.parse((await database.getFirstAsync<{ payload_json: string }>("SELECT payload_json FROM execution_results WHERE result_key = 'run/s1'"))!.payload_json) as unknown;
    expect(await read()).toEqual({ key: "run/s1", completion: "COMPLETED", distanceDone: corrected });
    await expect(
      repository.save({ executionId: "exec-1", feeling: "BAD", comment: null, painAfter: null, seriesDistances: [{ stepKey: "run/s1", distance: { micrometres: 500, unit: "m", origin: "CORRECTION" } }] }, "u"),
    ).rejects.toThrow();
    expect(await read()).toEqual({ key: "run/s1", completion: "COMPLETED", distanceDone: corrected });
  });
});
