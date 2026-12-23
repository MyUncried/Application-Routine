import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet, Text } from "react-native";

import { JournalRoutineCard, JournalRoutineExpansion } from "@/features/planning/JournalRoutineCard";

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
 * D-695 (Hermann, 14/12/2026 ; Figma « Carte routine » `14706:26801`) : carte complète du Journal — hauteur 84 (D-638 : cadre de 84 dans une carte de 90), dates de début et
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
    expect(StyleSheet.flatten(screen.getByTestId("card").props.style).minHeight).toBe(80);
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
    // Autres remarques du 17/12/2026, b : marge portée par la ligne 3 (fréquence et palier).
    expect(StyleSheet.flatten(screen.getByTestId("card-line3").props.style).marginTop).toBe(3);
    // Hermann, 15/12/2026 : fréquence en gras.
    expect(StyleSheet.flatten(screen.getByTestId("card-repetition").props.style)).toMatchObject({ fontFamily: "Inter_600SemiBold", fontWeight: "600" });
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

  // Recette du 14/12/2026 (Routines, tiroir) : pivot animé avec le tiroir (simulacre de Reanimated : valeur d'arrivée). [Pivot
  // immédiat, sans transformation repliée — remplacé.]
  it("chevron « > » replié, pivoté vers le bas déplié", () => {
    const { rerender } = render(<JournalRoutineCard {...full} />);
    expect(StyleSheet.flatten(screen.getByTestId("card-chevron").props.style).transform).toEqual([{ rotate: "0deg" }]);
    rerender(<JournalRoutineCard {...full} expanded />);
    expect(StyleSheet.flatten(screen.getByTestId("card-chevron-open").props.style).transform).toEqual([{ rotate: "90deg" }]);
  });

  // Recette du 14/12/2026 (Hermann, Routines : « les bandes verticales colorées à gauche et à droite doivent apparaître aussi pour
  // couvrir la hauteur du texte déplié » ; « le fond de la zone de texte dépliée doit aussi être coloré de la couleur de la carte »).
  it("zone dépliée : repères gauche et droit et fond de la bande de la carte sur toute sa hauteur", () => {
    const { rerender } = render(
      <JournalRoutineExpansion planned testID="zone">
        <Text testID="zone-text">Alpha</Text>
      </JournalRoutineExpansion>,
    );
    const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
    expect(style("zone-band")).toMatchObject({ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(227, 236, 255, 0.18)" });
    expect(style("zone-bar-left")).toMatchObject({ position: "absolute", top: 0, bottom: 0, left: 0, width: 6, backgroundColor: "#8EAAE8" });
    expect(style("zone-bar-right")).toMatchObject({ position: "absolute", top: 0, bottom: 0, right: 0, width: 6, backgroundColor: "#8EAAE8" });
    expect(screen.getByTestId("zone")).toContainElement(screen.getByTestId("zone-text"));
    rerender(
      <JournalRoutineExpansion planned={false} testID="zone">
        <Text testID="zone-text">Alpha</Text>
      </JournalRoutineExpansion>,
    );
    // Routine non planifiée : teinte grise de la carte.
    expect(style("zone-band").backgroundColor).toBe("rgba(240, 240, 245, 0.18)");
    expect(style("zone-bar-left").backgroundColor).toBe("#B8BAC9");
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

describe("autres remarques du 17/12/2026, b — palier sur la ligne 3 de la carte", () => {
  const full = { date: "1 déc.", name: "Genou", planned: true, expanded: false, onOpen: () => undefined, onToggleExpanded: () => undefined, repetition: "Tous les jours", testID: "card" };
  it.each([
    [1, 3, "er", "1er palier sur 3"],
    [2, 3, "e", "2e palier sur 3"],
    [3, 3, "e", "3e palier sur 3"],
    [2, 2, "nd", "2nd palier sur 2"],
  ])("palier %i sur %i : suffixe « %s » en exposant", (rank, count, suffix, label) => {
    render(<JournalRoutineCard {...full} level={{ rank, count }} />);
    expect(screen.getByTestId("card-level").props.accessibilityLabel).toBe(label);
    const sup = screen.getByTestId("card-level-suffix");
    expect(sup.props.children).toBe(suffix);
    expect(StyleSheet.flatten(sup.props.style).fontSize).toBeLessThan(StyleSheet.flatten(screen.getByTestId("card-repetition").props.style).fontSize as number);
  });
  it("sans palier : rien", () => {
    render(<JournalRoutineCard {...full} level={null} />);
    expect(screen.queryByTestId("card-level")).toBeNull();
    expect(screen.getByTestId("card-repetition")).toBeTruthy();
  });
});
