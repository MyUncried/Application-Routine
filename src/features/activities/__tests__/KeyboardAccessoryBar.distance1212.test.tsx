import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, type ViewStyle } from "react-native";

import { KeyboardAccessoryBar } from "@/features/activities/KeyboardAccessoryBar";

/**
 * Demande de Hermann du 12/12/2026 — Figma 14479:25882 (« Distance : clavier numérique, liste des unités », cadre « Cadre — Distance ») :
 * dans la liste des unités de la barre du clavier numérique (formats et exercice libre), le bouton « Distance » est un cadre unique,
 * même style que « Répétitions » et « Durée », large de deux de ces boutons et de leur écart ; libellé « Distance » (~70 pt) puis les
 * deux unités du système courant (m / km ou yd / mi), cadres égaux, marge de 4 pt ; sélectionnée : fond blanc, texte en gras ; non
 * sélectionnée : fond bleu à 8 %, contour bleu à 35 %, visible sur fond blanc. Appui sur une unité : la choisit ; sur le libellé : rien.
 * Jest ne prouve que l'arbre et les styles : marges, lisibilité et zones de toucher se vérifient sur iPhone.
 */
let mockGlassAvailable = true;
jest.mock("expo-glass-effect", () => ({
  isGlassEffectAPIAvailable: () => mockGlassAvailable,
  isLiquidGlassAvailable: () => mockGlassAvailable,
}));

const SYSTEM_UNITS = { METRIC: ["m", "km"], IMPERIAL: ["yd", "mi"] } as const;

function menu(system: keyof typeof SYSTEM_UNITS, current: string, onPick: (key: string) => void) {
  const [small, large] = SYSTEM_UNITS[system];
  return {
    open: true,
    label: current,
    accessibilityLabel: "Unité",
    choices: [
      { key: small, label: small, selected: current === small, enabled: true, onPick: () => onPick(small) },
      { key: large, label: large, selected: current === large, enabled: true, onPick: () => onPick(large) },
      { key: "REPETITIONS", label: "Répétitions", selected: current === "REPETITIONS", enabled: true, onPick: () => onPick("REPETITIONS") },
      { key: "DURATION", label: "Durée", selected: current === "DURATION", enabled: true, onPick: () => onPick("DURATION") },
    ],
  };
}

function bar(unitMenu: ReturnType<typeof menu>, animated = false) {
  return (
    <KeyboardAccessoryBar
      attached
      reduceMotion
      animated={animated}
      canPrevious
      canNext
      onPrevious={() => undefined}
      onNext={() => undefined}
      onClose={() => undefined}
      unitMenu={unitMenu}
    />
  );
}

const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style as ViewStyle);
const textStyle = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).findByType(Text).props.style as ViewStyle & { fontWeight?: string });

describe("Barre du clavier — cadre « Distance » de la liste des unités (Figma 14479:25882, 12/12/2026)", () => {
  it.each<[keyof typeof SYSTEM_UNITS, readonly string[], readonly string[]]>([
    ["METRIC", ["m", "km"], ["yd", "mi"]],
    ["IMPERIAL", ["yd", "mi"], ["m", "km"]],
  ])("système %s : un seul cadre « Distance », libellé puis les deux unités du système courant, jamais celles de l'autre", (system, units, others) => {
    for (const animated of [false, true]) {
      const view = render(bar(menu(system, "REPETITIONS", () => undefined), animated));
      const frame = screen.getByTestId("keyboard-unit-distance");
      expect(screen.getByTestId("keyboard-unit-distance-label", { includeHiddenElements: true }).props.children).toBe("Distance");
      const inFrame = frame.findAll((node) => typeof node.props.testID === "string" && node.props.testID.startsWith("keyboard-unit-choice-") && typeof node.type === "string");
      expect(inFrame.map((node) => node.props.testID)).toEqual(units.map((unit) => `keyboard-unit-choice-${unit}`));
      for (const other of others) expect(screen.queryByTestId(`keyboard-unit-choice-${other}`)).toBeNull();
      // Répétitions et Durée restent des boutons séparés, hors du cadre.
      expect(frame.findAll((node) => node.props.testID === "keyboard-unit-choice-REPETITIONS")).toHaveLength(0);
      expect(screen.getByTestId("keyboard-unit-choice-REPETITIONS")).toBeTruthy();
      expect(screen.getByTestId("keyboard-unit-choice-DURATION")).toBeTruthy();
      view.unmount();
    }
  });

  it("la liste suit le système : passage métrique → impérial, les unités changent aussitôt", () => {
    const view = render(bar(menu("METRIC", "m", () => undefined)));
    expect(screen.getByTestId("keyboard-unit-choice-m")).toBeTruthy();
    view.rerender(bar(menu("IMPERIAL", "yd", () => undefined)));
    expect(screen.queryByTestId("keyboard-unit-choice-m")).toBeNull();
    expect(screen.queryByTestId("keyboard-unit-choice-km")).toBeNull();
    expect(screen.getByTestId("keyboard-unit-choice-yd").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("keyboard-unit-choice-mi").props.accessibilityState).toMatchObject({ selected: false });
  });

  it.each<[keyof typeof SYSTEM_UNITS]>([["METRIC"], ["IMPERIAL"]])("système %s : sélection de chaque unité — fond blanc et texte en gras ; l'appui la choisit et referme la liste", (system) => {
    for (const unit of SYSTEM_UNITS[system]) {
      const other = SYSTEM_UNITS[system].find((candidate) => candidate !== unit)!;
      const onPick = jest.fn();
      const view = render(bar({ ...menu(system, unit, onPick), open: false }));
      fireEvent.press(screen.getByTestId("keyboard-unit"));
      expect(flat(`keyboard-unit-choice-${unit}`)).toMatchObject({ backgroundColor: "#FFFFFF" });
      expect(textStyle(`keyboard-unit-choice-${unit}`)).toMatchObject({ fontWeight: "600" });
      expect(textStyle(`keyboard-unit-choice-${other}`)).toMatchObject({ fontWeight: "400" });
      expect(screen.getByTestId(`keyboard-unit-choice-${unit}`).props.accessibilityState).toMatchObject({ selected: true });
      fireEvent.press(screen.getByTestId(`keyboard-unit-choice-${other}`));
      expect(onPick).toHaveBeenCalledTimes(1);
      expect(onPick).toHaveBeenCalledWith(other);
      expect(screen.queryByTestId("keyboard-unit-list")).toBeNull();
      view.unmount();
    }
  });

  it("unité non sélectionnée : cadre toujours visible sur fond blanc (fond bleu à 8 %, fin contour bleu à 35 %)", () => {
    render(bar(menu("METRIC", "m", () => undefined)));
    const idle = flat("keyboard-unit-choice-km");
    expect(idle).toMatchObject({ backgroundColor: "rgba(92, 77, 255, 0.08)", borderColor: "rgba(92, 77, 255, 0.35)", borderWidth: 1 });
    // Ni blanc ni transparent : le contour se distingue d'un fond blanc.
    for (const color of [idle.backgroundColor, idle.borderColor]) {
      expect(color).not.toMatch(/^(#fff(fff)?|white|transparent)$/i);
      expect(color).not.toMatch(/rgba\(255, 255, 255/);
    }
  });

  it("largeur : deux boutons de la barre et leur écart ; hauteur d'un bouton ; cadres d'unité égaux, marge de 4 pt, rayon moitié de leur hauteur", () => {
    mockGlassAvailable = true;
    render(bar(menu("METRIC", "m", () => undefined)));
    const list = flat("keyboard-unit-list");
    const frame = flat("keyboard-unit-distance");
    const slot = flat("keyboard-unit-choice-REPETITIONS");
    const cell = flat("keyboard-unit-cell-REPETITIONS");
    const gap = list.gap as number;
    expect(gap).toBeGreaterThan(0);
    const distanceCell = flat("keyboard-unit-cell-distance");
    // 3 emplacements sans rembourrage (la base flexible est donc respectée), 2 écarts ; Répétitions et Durée : base 0, une part ;
    // Distance : base d'un écart, deux parts ; le cadre et les boutons remplissent leur emplacement.
    for (const cellStyle of [cell, flat("keyboard-unit-cell-DURATION"), distanceCell]) {
      expect(cellStyle.padding ?? cellStyle.paddingHorizontal ?? cellStyle.paddingLeft ?? cellStyle.paddingRight).toBeUndefined();
      expect(cellStyle.width).toBeUndefined();
    }
    expect(frame).toMatchObject({ flexGrow: 1, flexBasis: 0 });
    expect(slot).toMatchObject({ flexGrow: 1, flexBasis: 0 });
    for (const width of [354, 370, 390]) {
      const free = width - 2 * gap - (distanceCell.flexBasis as number) - (cell.flexBasis as number) * 2;
      const per = free / ((distanceCell.flexGrow as number) + 2 * (cell.flexGrow as number));
      const slotWidth = (cell.flexBasis as number) + per;
      const frameWidth = (distanceCell.flexBasis as number) + per * (distanceCell.flexGrow as number);
      expect(frameWidth).toBeCloseTo(2 * slotWidth + gap, 6);
      // Mêmes emplacements que les quatre de la barre habituelle.
      expect(slotWidth).toBeCloseTo((width - 3 * gap) / 4, 6);
    }
    expect(frame.minHeight).toBe(slot.minHeight);
    // Même style que Répétitions et Durée (capsule translucide, liseré, ombre) sous iOS 26.
    expect(frame).toMatchObject({ backgroundColor: slot.backgroundColor, borderRadius: slot.borderRadius, shadowOpacity: slot.shadowOpacity });
    expect(frame).toMatchObject({ paddingVertical: 4, paddingRight: 4, gap: 4 });
    expect(flat("keyboard-unit-distance-label")).toHaveProperty("fontSize");
    const height = (slot.minHeight as number) - 2 * 4;
    for (const unit of ["m", "km"]) expect(flat(`keyboard-unit-choice-${unit}`)).toMatchObject({ flexGrow: 1, flexBasis: 0, borderRadius: height / 2 });
  });

  it("vidéo iPhone du 12/12/2026 (03:18) : une mesure fausse de la barre (largeur presque nulle) n'écrase plus la liste — aucune largeur tirée de la mesure", () => {
    render(bar(menu("METRIC", "m", () => undefined)));
    for (const barWidth of [0, 30, 402]) {
      fireEvent(screen.getByTestId("execution-sheet-keyboard-bar", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { width: barWidth, height: 52 } } });
      for (const id of ["keyboard-unit-cell-REPETITIONS", "keyboard-unit-cell-DURATION", "keyboard-unit-cell-distance", "keyboard-unit-distance"]) {
        expect(flat(id).width).toBeUndefined();
      }
      expect(flat("keyboard-unit-cell-distance")).toMatchObject({ flexGrow: 2, flexBasis: flat("keyboard-unit-list").gap });
      expect(flat("keyboard-unit-cell-REPETITIONS")).toMatchObject({ flexGrow: 1, flexBasis: 0 });
    }
  });

  it("appui sur le libellé « Distance » : rien ne se passe (liste ouverte, aucun choix)", () => {
    const onPick = jest.fn();
    render(bar({ ...menu("METRIC", "m", onPick), open: false }));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    fireEvent.press(screen.getByTestId("keyboard-unit-distance-label", { includeHiddenElements: true }));
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByTestId("keyboard-unit-list")).toBeTruthy();
  });
});
