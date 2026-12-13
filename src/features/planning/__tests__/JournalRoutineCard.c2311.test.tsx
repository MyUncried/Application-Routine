import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";

import { JournalRoutineCard } from "@/features/planning/JournalRoutineCard";

/**
 * Contre-recette du 23/11/2026 (c, modale de rattachement d'un programme) : la date de la carte ouvre la planification ; le cadre
 * est gris quand l'appelant le demande. Sans ces options, la carte du filtre de l'Agenda est inchangée.
 */
const base = { date: "12 nov.", year: "2030", name: "Genou", detail: "", slots: "3 créneaux", planned: true, expanded: false, onOpen: () => undefined, onToggleExpanded: () => undefined, testID: "card" };

describe("JournalRoutineCard — carte de sélection (contre-recette du 23/11/2026, c)", () => {
  it("sans option : toucher la date coche, cadre lilas", () => {
    const onToggle = jest.fn();
    render(<JournalRoutineCard {...base} selection={{ checked: false, onToggle }} />);
    fireEvent.press(screen.getByTestId("card-frame"));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(StyleSheet.flatten(screen.getByTestId("card-frame").props.style).backgroundColor).toBe("#EAEAFF");
    expect(screen.queryByTestId("card-dimmed")).toBeNull();
  });

  it("onOpen : toucher la date ouvre la planification sans cocher ; dimmed : cadre gris", () => {
    const onToggle = jest.fn();
    const onOpen = jest.fn();
    render(<JournalRoutineCard {...base} selection={{ checked: false, onToggle, onOpen, dimmed: true }} />);
    fireEvent.press(screen.getByTestId("card-frame"));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Modifier la planification, Genou")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("card-frame").props.style).backgroundColor).toBe("#F0F0F5");
    expect(screen.getByTestId("card-dimmed")).toBeTruthy();
    fireEvent.press(screen.getByTestId("card"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

/**
 * D-695 (Hermann, 14/12/2026 ; Figma « Carte routine » `14706:26801`) : carte complète du Journal — hauteur 84, dates de début et
 * de fin, jauge d'avancement dans la colonne gauche, exercices (ligne 2), fréquence (ligne 3). [13/12/2026 : pastille du programme,
 * répétition en ligne 2, barre d'avancement sur la largeur — remplacé.] Jest n'exerce pas la mise en page : vérification sur iPhone
 * nécessaire.
 */
describe("JournalRoutineCard — carte complète (D-695)", () => {
  const full = {
    date: "2 nov.",
    endPrefix: "au",
    end: "28 déc.",
    name: "Genou",
    repetition: "3 fois par semaine",
    exercises: ["Squat", "Burpee"],
    planned: true,
    expanded: false,
    onOpen: () => undefined,
    onToggleExpanded: () => undefined,
    testID: "card",
  };

  it("colonne gauche : date de début (14) et « au » + date de fin ; ni date de création, ni zones, ni créneaux", () => {
    render(<JournalRoutineCard {...full} />);
    expect(screen.getByTestId("card-date").props.children).toBe("2 nov.");
    expect(StyleSheet.flatten(screen.getByTestId("card-date").props.style).fontSize).toBe(14);
    // « au » en 10 dans la ligne de la date de fin (12).
    expect(screen.getByTestId("card-end")).toHaveTextContent("au 28 déc.");
    expect(StyleSheet.flatten(screen.getByTestId("card-end").props.style).fontSize).toBe(12);
    expect(StyleSheet.flatten(screen.getByTestId("card-end-prefix").props.style).fontSize).toBe(10);
    expect(screen.queryByTestId("card-year")).toBeNull();
    expect(screen.queryByTestId("card-detail")).toBeNull();
    expect(screen.queryByTestId("card-slots")).toBeNull();
    expect(screen.queryByTestId("card-slots-badge")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("card").props.style).minHeight).toBe(84);
  });

  it("« sans fin » : sans « au »", () => {
    render(<JournalRoutineCard {...full} endPrefix="" end="sans fin" />);
    expect(screen.getByTestId("card-end")).toHaveTextContent("sans fin");
    expect(screen.queryByTestId("card-end-prefix")).toBeNull();
  });

  it("nom en 14 ; ligne 2 : exercices séparés par « · » ; ligne 3 : fréquence ; plus de pastille de programme", () => {
    render(<JournalRoutineCard {...full} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-name").props.style).fontSize).toBe(14);
    const label = screen.getByTestId("card-exercises-label").props.children as unknown[];
    expect(label.join("")).toBe("Squat · Burpee");
    expect(StyleSheet.flatten(screen.getByTestId("card-exercises").props.style).marginTop).toBe(9);
    expect(screen.getByTestId("card-repetition").props.children).toBe("3 fois par semaine");
    expect(StyleSheet.flatten(screen.getByTestId("card-repetition").props.style).marginTop).toBe(3);
    expect(screen.queryByTestId("card-program")).toBeNull();
    expect(screen.queryByTestId("card-program-label")).toBeNull();
  });

  it("jauge d'avancement dans la colonne gauche (54 × 6, rayon 3 — recette du 14/12/2026) : vide sans créneau complété, remplie à la part des complétés", () => {
    const { rerender } = render(<JournalRoutineCard {...full} />);
    // Dans le cadre de la colonne gauche, 11 sous la date de fin ; plus de barre sur la largeur de la carte.
    expect(screen.getByTestId("card-frame")).toContainElement(screen.getByTestId("card-progress"));
    expect(StyleSheet.flatten(screen.getByTestId("card-progress").props.style)).toMatchObject({ width: 54, height: 6, borderRadius: 3, marginTop: 11, backgroundColor: "#D2D3F2" });
    expect(StyleSheet.flatten(screen.getByTestId("card-progress").props.style).position).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByTestId("card-progress-fill").props.style)).toMatchObject({ width: "0%", backgroundColor: "#6F73E6" });
    rerender(<JournalRoutineCard {...full} progress={0.25} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-progress-fill").props.style).width).toBe("25%");
  });

  it("chevron « > » replié, pivoté vers le bas déplié", () => {
    const { rerender } = render(<JournalRoutineCard {...full} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-chevron").props.style).transform).toBeUndefined();
    rerender(<JournalRoutineCard {...full} expanded />);
    expect(StyleSheet.flatten(screen.getByTestId("card-chevron-open").props.style).transform).toEqual([{ rotate: "90deg" }]);
  });

  it("ligne 3 tronquée par « + » : les noms entiers qui tiennent, puis « + »", () => {
    render(<JournalRoutineCard {...full} exercises={["Squat", "Burpee", "Pompes"]} />);
    const layout = (testID: string, width: number) =>
      act(() => {
        fireEvent(screen.getByTestId(testID, { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height: 15 } } });
      });
    layout("card-exercises", 100);
    layout("card-exercises-measure-name-0", 40);
    layout("card-exercises-measure-name-1", 45);
    layout("card-exercises-measure-name-2", 50);
    layout("card-exercises-measure-separator", 10);
    layout("card-exercises-measure-more", 10);
    // 40 + 10 + 45 + « + » (10) = 105 > 100 → un seul nom ; 40 + « + » = 50.
    expect((screen.getByTestId("card-exercises-label").props.children as unknown[]).join("")).toBe("Squat +");
    layout("card-exercises", 200);
    expect((screen.getByTestId("card-exercises-label").props.children as unknown[]).join("")).toBe("Squat · Burpee · Pompes");
  });
});
