import { render, screen, within } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import type { LocalDate } from "@/domain/planning/Routine";
import { computeProgramCalendar } from "@/domain/programs/programCalendar";
import { normalizeCalendarSetting, type CalendarSetting, type CalendarVersion } from "@/domain/programs/ProgramStructure";
import { ProgramPlan } from "@/features/programs/ProgramPlan";
import {
  buildProgramPlan,
  monthDotsFit,
  monthNameRow,
  monthPhaseNameDays,
  phaseNameWidth,
  splitPhaseName,
  type PlanMark,
  type ProgramPlanModel,
} from "@/features/programs/programPlanModel";

/**
 * Calendrier — conformité Figma PROG 21 `14259:25942` (demande de Hermann du 13/12/2026 ; D-633 « Calendrier », précisions des 12 et
 * 13/12/2026). Programme du 15 sept. au 26 oct. 2026, trois phases de deux périodes de 7 jours : A jusqu'au 28/9, B du 29/9 au 12/10,
 * C à partir du 13/10 (comme la maquette : Mobilité, Renforcement, Course). Une suite verte ne remplace pas la vérification sur iPhone.
 */

const START = "2026-09-15";
const W = 354;
const CELL = W / 7;

const setting = (phases: CalendarSetting["phases"], periodDays = 7): CalendarSetting =>
  normalizeCalendarSetting({
    periodMode: "ROLLING",
    periodDays,
    prescribedDays: 42,
    rest: null,
    restMode: "INTEGRATED",
    phases,
  });

const THREE = [
  { id: "A", periods: 2, adjustDays: 0 },
  { id: "B", periods: 2, adjustDays: 0 },
  { id: "C", periods: 2, adjustDays: 0 },
];

function model(phases = THREE, options: { readonly today?: LocalDate; readonly rests?: readonly LocalDate[]; readonly marks?: Readonly<Record<LocalDate, number>>; readonly periodDays?: number } = {}): ProgramPlanModel {
  const versions: CalendarVersion[] = [{ effectiveFrom: START, anchorDate: START, setting: setting(phases, options.periodDays) }];
  const base = buildProgramPlan({
    calendar: computeProgramCalendar(versions),
    versions,
    today: options.today ?? "2026-10-06",
    routines: [],
    occurrences: [],
    deletedOccurrences: [],
    executions: [],
    projections: new Map(),
    isPlannable: () => true,
    now: new Date(2026, 9, 6, 9).getTime(),
    displayName: (routine) => routine.name,
  });
  const rests = new Set(options.rests ?? []);
  const withRest = <T extends { readonly date: LocalDate; readonly rest: boolean }>(day: T): T => (rests.has(day.date) ? { ...day, rest: true } : day);
  const marks = options.marks ?? {};
  return {
    ...base,
    days: base.days.map(withRest),
    dayOf: (date) => {
      const day = base.dayOf(date);
      return day === undefined ? undefined : withRest(day);
    },
    marksOn: (date) =>
      Array.from({ length: marks[date] ?? 0 }, (_, index): PlanMark => ({ key: `${date}-${index}`, day: date, state: "COMPLETED", title: `Séance ${index}`, plannedSeconds: 600, realSeconds: null, nature: "EXACT" }) as PlanMark),
  };
}

const PHASE_NAMES = new Map([
  ["A", "Mobilité"],
  ["B", "Renforcement"],
  ["C", "Course"],
]);

function renderMonth(m: ProgramPlanModel, options: { readonly selectedDay?: LocalDate | null; readonly selectedPhase?: string | null; readonly month?: LocalDate } = {}) {
  const items = ["A", "B", "C"].map((id) => ({ id, name: PHASE_NAMES.get(id)!, storedName: "", durationText: "2 semaines", time: "FUTURE" as const }));
  render(
    <GestureHandlerRootView>
      <ProgramPlan
        model={m}
        window={{ view: "MONTH", first: options.month ?? "2026-10-01" }}
        canPrevious
        canNext
        onShift={() => {}}
        onChangeView={() => {}}
        phaseNames={PHASE_NAMES}
        selectedRoutineId={null}
        onSelectRoutine={() => {}}
        selectedDay={options.selectedDay ?? null}
        onSelectDay={() => {}}
        dayPhases={{ items, selectedId: options.selectedPhase ?? null, onSelect: () => {}, onAddAfter: () => {}, addAfterAvailable: true }}
      />
    </GestureHandlerRootView>,
  );
}

const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
const numberStyle = (date: LocalDate) => StyleSheet.flatten(within(screen.getByTestId(`program-plan-day-${date}`)).getByText(String(Number(date.slice(8)))).props.style);

describe("nom de la phase : une seule fois par mois affiché", () => {
  it("au début de la phase, même sur un jour du mois voisin ; une phase qui ne fait que finir dans la grille n'a pas de nom", () => {
    // Octobre 2026 : grille du lundi 28/9 au dimanche 1/11. A ne paraît que le 28/9 (mois voisin, pas son début) : aucun nom.
    expect([...monthPhaseNameDays(model(), "2026-10-01")]).toEqual([
      ["2026-09-29", "B"],
      ["2026-10-13", "C"],
    ]);
  });

  it("phase commencée le mois précédent, hors de la grille : à sa première apparition dans le mois", () => {
    // A : 15/9 → 21/9 ; B : 22/9 → 12/10 (3 périodes) : la grille d'octobre commence le 28/9, en cours de B.
    const m = model([
      { id: "A", periods: 1, adjustDays: 0 },
      { id: "B", periods: 3, adjustDays: 0 },
      { id: "C", periods: 2, adjustDays: 0 },
    ]);
    expect([...monthPhaseNameDays(m, "2026-10-01")]).toEqual([
      ["2026-10-01", "B"],
      ["2026-10-13", "C"],
    ]);
    renderMonth(m);
    expect(screen.getAllByLabelText("Renforcement", { includeHiddenElements: true })).toHaveLength(1);
    expect(screen.getByTestId("program-plan-band-name-2026-10-01", { includeHiddenElements: true })).toBeTruthy();
  });

  it("rendu : un seul nom par phase, dans la bande, en petites capitales grasses de 10", () => {
    renderMonth(model());
    expect(screen.queryByTestId("program-plan-band-name-2026-09-28", { includeHiddenElements: true })).toBeNull();
    expect(screen.getAllByLabelText("Renforcement", { includeHiddenElements: true })).toHaveLength(1);
    expect(screen.getAllByLabelText("Course", { includeHiddenElements: true })).toHaveLength(1);
    expect(screen.queryByLabelText("Mobilité", { includeHiddenElements: true })).toBeNull();
    const box = style("program-plan-band-name-2026-09-29");
    // Bande à 16 du haut de la semaine, bloc de 14 à 3 dans la bande ; 6 du bord de la case (PROG 21 : 80,57 − 74,57).
    expect(box).toMatchObject({ position: "absolute", top: 19, height: 14, left: CELL + 6 });
    expect(box.backgroundColor).toBeUndefined();
    const text = StyleSheet.flatten(within(screen.getByTestId("program-plan-band-name-2026-09-29", { includeHiddenElements: true })).getByLabelText("Renforcement", { includeHiddenElements: true }).props.style);
    // Hermann, 13/12/2026 : « Augmenter la taille du nom des phases, le mettre en gras ».
    expect(text).toMatchObject({ fontFamily: "Inter_700Bold", fontSize: 10, color: "#595E66" });
  });

  it("début sur des jours de repos : écrit par-dessus les hachures, sur un petit fond de la couleur de la bande", () => {
    renderMonth(model(THREE, { rests: ["2026-10-13", "2026-10-14"] }));
    const box = style("program-plan-band-name-2026-10-13");
    // PROG 21 : fond à 3 du bord de la case (77,57 − 74,57), texte à 4 dans le fond, arrondi 3.
    expect(box).toMatchObject({ left: CELL + 3, paddingHorizontal: 4, borderRadius: 3, backgroundColor: "#F2F4F7" });
    // Phase sélectionnée (Hermann, 15/12/2026) : fond de la bande conservé, nom en bleu KODJO. [Fond #E8EAFF — remplacé.]
    screen.unmount();
    renderMonth(model(THREE, { rests: ["2026-10-13", "2026-10-14"] }), { selectedPhase: "C" });
    expect(style("program-plan-band-name-2026-10-13").backgroundColor).toBe("#F2F4F7");
    const selectedName = screen.getByTestId("program-plan-band-name-2026-10-13").findAll((node) => node.props.style !== undefined && StyleSheet.flatten(node.props.style)?.fontFamily === "Inter_700Bold");
    expect(StyleSheet.flatten(selectedName[0]!.props.style).color).toBe("#0508E5");
  });

  it("pastilles le premier jour : le nom s'écrit par-dessus, au-dessus des pastilles dans l'ordre d'affichage", () => {
    renderMonth(model(THREE, { marks: { "2026-09-29": 2, "2026-09-30": 2 } }));
    const week = screen.getByTestId("program-plan-week-2026-09-28");
    const children = week.children as unknown as { props: { testID?: string } }[];
    const order = (id: string) => children.findIndex((child) => child.props.testID === id);
    expect(order("program-plan-band-name-2026-09-29")).toBeGreaterThan(order("program-plan-day-2026-09-29"));
    expect(order("program-plan-band-name-2026-09-29")).toBeGreaterThan(order("program-plan-day-2026-09-30"));
    // Il n'est plus raccourci par les pastilles : jusqu'à la fin de la bande dans la semaine (ouverte le dimanche).
    const box = style("program-plan-band-name-2026-09-29");
    expect(box.left + box.maxWidth).toBeCloseTo(7 * CELL - 2);
  });

  it("phase qui commence un dimanche : le nom continue le lundi suivant, au début de la ligne du dessous", () => {
    // Périodes de 5 jours : A du mardi 15/9 au samedi 19/9, B à partir du dimanche 20/9.
    const m = model(
      [
        { id: "A", periods: 1, adjustDays: 0 },
        { id: "B", periods: 4, adjustDays: 0 },
        { id: "C", periods: 3, adjustDays: 0 },
      ],
      { periodDays: 5 },
    );
    renderMonth(m, { month: "2026-09-01" });
    const first = screen.getByTestId("program-plan-band-name-2026-09-20", { includeHiddenElements: true });
    const next = screen.getByTestId("program-plan-band-name-2026-09-21", { includeHiddenElements: true });
    const flat = (child: unknown): string =>
      typeof child === "string" ? child : Array.isArray(child) ? child.map(flat).join("") : typeof child === "object" && child !== null && "props" in child ? flat((child as { props: { children?: unknown } }).props.children) : "";
    const textOf = (node: typeof first) => flat(within(node).getAllByText(/./, { includeHiddenElements: true })[0]!.props.children);
    const head = flat(within(first).getByLabelText("Renforcement", { includeHiddenElements: true }).props.children);
    const tail = textOf(next);
    expect(head.endsWith("-")).toBe(true);
    expect((head.slice(0, -1) + tail).toLocaleUpperCase("fr")).toBe("RENFORCEMENT");
    // Suite au lundi, à 6 du bord ; petites capitales seulement ; VoiceOver lit le nom une fois, en entier.
    expect(style("program-plan-band-name-2026-09-21").left).toBe(6);
    expect(screen.getAllByLabelText("Renforcement", { includeHiddenElements: true })).toHaveLength(1);
    expect(style("program-plan-band-name-2026-09-20").left + style("program-plan-band-name-2026-09-20").maxWidth).toBeCloseTo(7 * CELL - 2);
  });

  it("coupure : au dernier espace qui tient, sinon dans le mot avec un trait d'union ; sans suite possible, le nom entier tronqué", () => {
    expect(splitPhaseName("Course fractionnée", (part) => part.length <= 8)).toEqual({ shown: "Course", rest: "fractionnée" });
    expect(splitPhaseName("Renforcement", (part) => part.length <= 6)).toEqual({ shown: "Renfo-", rest: "rcement" });
    expect(splitPhaseName("Renforcement", () => false)).toEqual({ shown: "", rest: "Renforcement" });
    expect(splitPhaseName("Course", () => true)).toEqual({ shown: "Course", rest: null });
    // Phase qui finit dans la semaine (bande fermée) : pas de suite, le nom entier jusqu'à la fin de la bande (retrait de 2,5).
    const rests = [false, false, false, false, false, false, false];
    const closed = monthNameRow({ cell: CELL, column: 1, phases: ["A", "B", "C", "C", "C", "C", "C"], rests, continuesAfter: true, text: "Renforcement", initial: true });
    expect(closed).toEqual({ segment: { column: 1, left: CELL + 6, maxWidth: 2 * CELL - 2.5 - 2 - (CELL + 6), pill: false, text: "Renforcement", initial: true }, rest: null });
    expect(phaseNameWidth("Renforcement", 10, true)).toBeGreaterThan(phaseNameWidth("Renforcement", 8, true));
  });
});

describe("pastilles : dans la bande, centrées dans leur case, toujours dans leur jour", () => {
  it("centrées horizontalement dans la case (anneau blanc de 1,5), centrées dans la bande de 20", () => {
    renderMonth(model(THREE, { marks: { "2026-10-07": 2 } }));
    // Hermann, 13/12/2026 : « Les cercles doivent être centrés horizontalement dans leur cadre ».
    expect(style("program-plan-dots-2026-10-07")).toMatchObject({ position: "absolute", left: 0, right: 0, justifyContent: "center", top: 20, flexDirection: "row" });
    const dots = within(screen.getByTestId("program-plan-dots-2026-10-07")).getAllByRole("image");
    expect(dots).toHaveLength(2);
    // Pastille de 9 cerclée de blanc : 12 au total, pas de 12 (PROG 21 : 48,57 et 60,57).
    expect(StyleSheet.flatten(dots[0]!.props.style)).toMatchObject({ width: 12, height: 12 });
  });

  it("plus de séances que de place : seules celles qui tiennent dans la case sont affichées (rendu du surplus à arbitrer)", () => {
    expect(monthDotsFit(CELL)).toBe(3);
    expect(monthDotsFit(327 / 7)).toBe(3);
    expect(monthDotsFit(30)).toBe(2);
    for (const cell of [30, 327 / 7, CELL, 60]) expect(monthDotsFit(cell) * 12).toBeLessThanOrEqual(cell - 4);
    renderMonth(model(THREE, { marks: { "2026-10-07": 5 } }));
    expect(within(screen.getByTestId("program-plan-dots-2026-10-07")).getAllByRole("image")).toHaveLength(3);
  });

  it("carte du jour : le nom de la séance peut tenir sur deux lignes", () => {
    renderMonth(model(THREE, { marks: { "2026-10-07": 1 } }), { selectedDay: "2026-10-07" });
    expect(within(screen.getByTestId("program-plan-day-card")).getByText("Séance 0").props.numberOfLines).toBe(2);
  });

  it("carte du jour : hors du plan figé, elle défile et passe sous le calendrier figé (Hermann, 13/12/2026)", () => {
    renderMonth(model(THREE, { marks: { "2026-10-07": 1 } }), { selectedDay: "2026-10-07" });
    expect(screen.getByTestId("program-plan-day-card")).toBeTruthy();
    expect(within(screen.getByTestId("program-plan-board")).queryByTestId("program-plan-day-card")).toBeNull();
  });
});
describe("semaines, bandes, repos, jours hors programme", () => {
  it("semaines : bandes blanches de 40, espacées de 8, sans filet ; séparations des jours dans la semaine", () => {
    renderMonth(model());
    const first = style("program-plan-week-2026-09-28");
    const second = style("program-plan-week-2026-10-05");
    expect(first).toMatchObject({ height: 40, backgroundColor: "#FFFFFF", borderRadius: 6 });
    expect(first.marginTop).toBeUndefined();
    expect(second.marginTop).toBe(8);
    expect(first.borderTopWidth).toBeUndefined();
  });

  it("séparations des jours : 1,5, aussi dans la bande de phase, sans couper son liseré ; deux phases espacées de 5", () => {
    renderMonth(model());
    // Mardi 6/10 | mercredi 7/10 : même phase, la séparation traverse la bande entre ses deux liserés de 0,4.
    expect(style("program-plan-separator-2026-10-07")).toMatchObject({ width: 1.5, left: 2 * CELL - 0.75, top: 0, height: 16 });
    expect(style("program-plan-separator-band-2026-10-07")).toMatchObject({ top: 16.4, height: 19.2 });
    // Transition B → C (12/10 | 13/10) : pas de bande continue, séparation sur toute la hauteur.
    expect(style("program-plan-separator-2026-10-13")).toMatchObject({ top: 0, height: 40 });
    expect(screen.queryByTestId("program-plan-separator-band-2026-10-13")).toBeNull();
    // Hermann : « Espacer un peu plus deux phases entre elles » : retrait de 2,5 de chaque côté. [1 — remplacé.]
    expect(style("program-plan-band-2026-10-12")).toMatchObject({ right: 2.5 });
    expect(style("program-plan-band-2026-10-13")).toMatchObject({ left: 2.5 });
    expect(style("program-plan-band-2026-10-07")).toMatchObject({ left: 0, right: 0 });
  });
  it("bandes gris clair ; la phase sélectionnée garde son fond, liseré bleu de 2 ; hauteur 20 à 16 du haut", () => {
    renderMonth(model(), { selectedPhase: "B" });
    expect(style("program-plan-band-2026-10-20")).toMatchObject({ top: 16, height: 20, backgroundColor: "#F2F4F7", borderWidth: 0.4 });
    // Hermann, 15/12/2026 : fond inchangé, liseré bleu plus épais. [Fond #E8EAFF — remplacé.]
    expect(style("program-plan-band-2026-10-07")).toMatchObject({ backgroundColor: "#F2F4F7", borderColor: "#0508E5", borderWidth: 2 });
    // Séparation des jours dans la bande : sans couper le liseré épais.
    expect(style("program-plan-separator-band-2026-10-07")).toMatchObject({ top: 18, height: 16 });
  });

  it("repos : hachures sur la bande seulement, ton sur ton ; numéro inchangé", () => {
    renderMonth(model(THREE, { rests: ["2026-10-03", "2026-10-23"] }), { selectedPhase: "B" });
    const onSelected = screen.getByTestId("program-plan-rest-2026-10-03", { includeHiddenElements: true });
    expect(StyleSheet.flatten(onSelected.props.style)).toMatchObject({ position: "absolute", top: 16 });
    expect(onSelected.props.height).toBe(20);
    const strokes = (id: string) => new Set(screen.getByTestId(id, { includeHiddenElements: true }).findAll((node) => typeof node.props.stroke === "string").map((node) => node.props.stroke as string));
    // Phase sélectionnée : mêmes hachures (15/12/2026). [#6157B8 — remplacé.]
    expect([...strokes("program-plan-rest-2026-10-03")]).toEqual(["#6B707D"]);
    expect([...strokes("program-plan-rest-2026-10-23")]).toEqual(["#6B707D"]);
    expect(numberStyle("2026-10-03")).toMatchObject({ color: "#141414", fontSize: 9 });
    expect(style("program-plan-day-2026-10-03").backgroundColor).toBeUndefined();
  });

  it("jours hors du programme : atténués comme les jours des mois voisins, sans bande", () => {
    renderMonth(model());
    for (const date of ["2026-10-27", "2026-10-31"]) {
      expect(screen.queryByTestId(`program-plan-band-${date}`)).toBeNull();
      expect(numberStyle(date).color).toBe("#ADB0BA");
    }
    expect(numberStyle("2026-11-01").color).toBe("#ADB0BA");
    expect(numberStyle("2026-10-26")).toMatchObject({ color: "#141414", fontSize: 9 });
    expect(screen.getByTestId("program-plan-band-2026-10-26")).toBeTruthy();
    // Septembre avant le début (15/9) : sans bande.
    screen.unmount();
    renderMonth(model(), { month: "2026-09-01" });
    expect(screen.queryByTestId("program-plan-band-2026-09-14")).toBeNull();
    expect(numberStyle("2026-09-14").color).toBe("#ADB0BA");
    expect(screen.getByTestId("program-plan-band-2026-09-15")).toBeTruthy();
  });
});

describe("aujourd'hui et jour sélectionné : haut de la case", () => {
  it("jours différents : aujourd'hui bleu clair, chiffre bleu ; sélectionné bleu plein, chiffre blanc", () => {
    renderMonth(model(THREE, { today: "2026-10-06" }), { selectedDay: "2026-10-05" });
    expect(style("program-plan-today-2026-10-06")).toMatchObject({ position: "absolute", top: 1, left: 1, right: 1, height: 13, borderRadius: 4, backgroundColor: "#DBDEFF" });
    expect(numberStyle("2026-10-06")).toMatchObject({ color: "#0508E5", fontFamily: "Inter_600SemiBold" });
    expect(style("program-plan-selected-2026-10-05")).toMatchObject({ backgroundColor: "#0508E5", height: 13 });
    expect(numberStyle("2026-10-05")).toMatchObject({ color: "#FFFFFF", fontFamily: "Inter_600SemiBold" });
    expect(screen.getByTestId("program-plan-day-2026-10-05").props.accessibilityState).toEqual({ selected: true });
    expect(numberStyle("2026-10-07")).toMatchObject({ color: "#141414", fontFamily: "Inter_400Regular" });
    // Carte du jour : celle du jour sélectionné.
    expect(within(screen.getByTestId("program-plan-day-card")).getByText("Lundi 5 octobre")).toBeTruthy();
  });

  it("même jour : le jour sélectionné l'emporte (bleu plein, chiffre blanc)", () => {
    renderMonth(model(THREE, { today: "2026-10-06" }), { selectedDay: "2026-10-06" });
    expect(screen.queryByTestId("program-plan-today-2026-10-06")).toBeNull();
    expect(style("program-plan-selected-2026-10-06").backgroundColor).toBe("#0508E5");
    expect(numberStyle("2026-10-06").color).toBe("#FFFFFF");
    expect(within(screen.getByTestId("program-plan-day-card")).getByText("Mardi 6 octobre")).toBeTruthy();
  });
});
