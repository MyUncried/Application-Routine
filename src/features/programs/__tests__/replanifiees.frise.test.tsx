import { render, screen } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { EVERY_TIME, type Routine } from "@/domain/planning/Routine";
import { routineOccurrences, withExpiry } from "@/domain/planning/occurrences";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { normalizeCalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import { ProgramPlan } from "@/features/programs/ProgramPlan";
import { buildDescriptivePlan } from "@/features/programs/planDescription";
import { buildProgramPlan, friseRows } from "@/features/programs/programPlanModel";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { colors } from "@/shared/ui/tokens";

/**
 * Séances replanifiées sur la frise (Hermann, 02/01/2027, classe B) : « Sur la ligne de leur routine d'origine », repère « Point
 * bleu : un point bleu au jour où la séance a été replanifiée, à la place du point gris […] la ligne à part et la capsule
 * disparaissent ». Une suite verte ne remplace pas la vérification sur iPhone.
 */

const START = "2026-11-02";
const END = "2026-12-13";
const NOW = new Date(2026, 10, 20, 9, 0).getTime();
const TODAY = "2026-11-20";

const base: Routine = {
  id: "o1",
  name: "Force",
  startDate: START,
  time: "08:00",
  // Lundi et jeudi.
  repetition: { unit: "WEEK", every: 1, weekdays: [1, 4], end: { kind: "UNTIL", date: END } },
  entries: [{ id: "e1", sessionId: "s-a", frequency: EVERY_TIME }],
  exclusions: [],
  reminderMinutes: null,
  createdAt: "t",
  updatedAt: "t",
};
// Créneau du lundi 9 novembre manqué, replanifié le jeudi 12 (jour d'une occurrence grise) ; second, replanifié le samedi 21.
const replacement = (id: string, date: string): Routine => ({
  ...base,
  id,
  name: "Force",
  startDate: date,
  repetition: null,
  replacesSlot: { routineId: "o1", occurrenceKey: "2026-11-09T08:00", sessionId: "s-a" },
});
const other: Routine = { ...base, id: "x1", name: "Mobilité" };

function plan(routines: readonly Routine[]) {
  const versions: CalendarVersion[] = [
    { effectiveFrom: START, anchorDate: START, setting: normalizeCalendarSetting({ periodMode: "ROLLING", periodDays: 7, prescribedDays: 42, rest: null, restMode: "INTEGRATED", phases: [] }) },
  ];
  return buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today: TODAY,
    routines,
    occurrences: routines.flatMap((item) => withExpiry(routineOccurrences(item, () => false), new Date(NOW))),
    deletedOccurrences: [],
    executions: [],
    projections: new Map([["s-a", { id: "s-a", name: "Séance", status: "ACTIVE", duration: { kind: "exact", seconds: 900 }, bodyZoneIds: [], categories: [], tree: [] } as unknown as SessionCatalogueProjection]]),
    isPlannable: () => true,
    now: NOW,
    displayName: (item) => item.name,
  });
}

describe("frise : séances replanifiées sur la ligne de leur routine d'origine", () => {
  const model = plan([base, other, replacement("rp1", "2026-11-12"), replacement("rp2", "2026-11-21")]);

  it("modèle : routine ponctuelle reliée à sa routine d'origine ; comptes et autres vues inchangés", () => {
    expect(model.routines.map((routine) => [routine.routineId, routine.replacesRoutineId])).toEqual([
      ["o1", undefined],
      ["x1", undefined],
      ["rp1", "o1"],
      ["rp2", "o1"],
    ]);
    const rows = friseRows(model.routines);
    expect(rows.map((routine) => routine.routineId)).toEqual(["o1", "x1"]);
    const replanned = rows[0]!.marks.filter((mark) => mark.replanned === true).map((mark) => mark.day);
    expect(replanned).toEqual(["2026-11-12", "2026-11-21"]);
    expect(rows[1]!.marks.some((mark) => mark.replanned === true)).toBe(false);
  });

  // [« Routine d'origine absente du programme : la routine ponctuelle garde sa ligne » — remplacé le 02/01/2027 (Hermann : « Plus de
  // ligne à part pour une séance replanifiée »).]
  it("routine d'origine absente du programme : plus de ligne à part, ni point, ni décompte", () => {
    const alone = plan([other, replacement("rp1", "2026-11-12")]);
    expect(friseRows(alone.routines).map((routine) => routine.routineId)).toEqual(["x1"]);
    expect(alone.count(START, END).planned).toBe(alone.count(START, END, "x1").planned);
  });

  it("nombre de séances (Hermann, 02/01/2027) : la replanifiée compte à la place de la manquée ; supprimée, la manquée recompte", () => {
    const without = plan([base, other]);
    const single = plan([base, other, replacement("rp1", "2026-11-12")]);
    // Frise : total et ligne de la routine d'origine inchangés (une seule séance pour le créneau du 9).
    expect(single.count(START, END).planned).toBe(without.count(START, END).planned);
    expect(single.count(START, END, "o1").planned).toBe(without.count(START, END, "o1").planned);
    // La séance manquée reste affichée, marquée remplacée ; la replanifiée est comptée à son jour.
    const missed = single.routines[0]!.marks.find((mark) => mark.day === "2026-11-09");
    expect(missed).toMatchObject({ state: "LATE", replaced: true });
    expect(single.count("2026-11-09", "2026-11-09", "o1").planned).toBe(0);
    expect(single.count("2026-11-12", "2026-11-12", "o1").planned).toBe(2);
    // Liste : même décompte par semaine.
    const setting = { periodMode: "ROLLING" as const };
    const sessions = (model: typeof single) => buildDescriptivePlan(model, () => [], setting).weeks.map((week) => week.sessions);
    // Semaine du 9 : la manquée (lundi 9) remplacée par la replanifiée (jeudi 12).
    expect(sessions(single)).toEqual(sessions(without));
    // Séance replanifiée supprimée (routine ponctuelle disparue) : la manquée recompte.
    expect(without.routines[0]!.marks.find((mark) => mark.day === "2026-11-09")?.replaced).toBeUndefined();
  });

  it("écran : pas de ligne à part, point bleu au jour replanifié, point gris du même jour remplacé", () => {
    render(
      <GestureHandlerRootView>
        <ProgramPlan
          model={model}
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
    expect(screen.getByTestId("program-plan-routine-o1")).toBeTruthy();
    expect(screen.queryByTestId("program-plan-routine-rp1")).toBeNull();
    expect(screen.queryByTestId("program-plan-routine-rp2")).toBeNull();
    const blue = StyleSheet.flatten(screen.getByTestId("program-plan-replanned-o1-2026-11-12").props.style);
    const grey = StyleSheet.flatten(screen.getByTestId("program-plan-occurrence-o1-2026-11-05").props.style);
    expect(blue.backgroundColor).toBe(colors.primary);
    expect([blue.width, blue.height]).toEqual([grey.width, grey.height]);
    // Jeudi 12 : occurrence grise remplacée par le point bleu.
    expect(screen.queryByTestId("program-plan-occurrence-o1-2026-11-12")).toBeNull();
    // Samedi 21 : point bleu sans occurrence d'origine ce jour-là.
    expect(screen.getByTestId("program-plan-replanned-o1-2026-11-21")).toBeTruthy();
    expect(screen.queryByTestId("program-plan-replanned-x1-2026-11-12")).toBeNull();
  });
});
