import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

import { KeyboardAccessoryBar, keyboardBarSlotWidth } from "@/features/activities/KeyboardAccessoryBar";

/**
 * Recette du 11/12/2026 (Hermann, autres remarques, b) — barre de saisie des objectifs (formats et exercice libre) : « 1. L'unité ;
 * 2. "à l'échec" : seulement si c'est permis pour le format ; 3. Les flèches ; 4. Le bouton "Fermer" ». Appui court sur le bouton
 * d'unité : liste des unités sur 4 boutons de même taille (m / km ou yd / mi, Répétitions, Durée) ; flèches, « Fermer » et « à l'échec »
 * masqués ; unité courante sélectionnée ; un choix change l'unité, referme la liste et rétablit la barre. Appui long en Distance : choix
 * du système, inchangé. Aucun contrôle visuel : 4 boutons égaux, lisibilité et zone de toucher vérifiés par Hermann sur iPhone.
 */
const hidden = { includeHiddenElements: true };

function menu(system: "METRIC" | "IMPERIAL", current: string, onPick: (key: string) => void, withSystems?: (system: "METRIC" | "IMPERIAL") => void) {
  const [small, large] = system === "METRIC" ? ["m", "km"] : ["yd", "mi"];
  return {
    label: current === "REPETITIONS" ? "Répétitions" : current === "DURATION" ? "Durée" : current,
    accessibilityLabel: "Unité",
    choices: [
      { key: small!, label: small!, selected: current === small, enabled: true, onPick: () => onPick(small!) },
      { key: large!, label: large!, selected: current === large, enabled: true, onPick: () => onPick(large!) },
      { key: "REPETITIONS", label: "Répétitions", selected: current === "REPETITIONS", enabled: true, onPick: () => onPick("REPETITIONS") },
      { key: "DURATION", label: "Durée", selected: current === "DURATION", enabled: true, onPick: () => onPick("DURATION") },
    ],
    ...(withSystems === undefined
      ? {}
      : {
          systems: (["METRIC", "IMPERIAL"] as const).map((key) => ({
            key,
            label: key === "METRIC" ? "Système métrique" : "Système impérial",
            selected: key === system,
            onSelect: () => withSystems(key),
          })),
        }),
  };
}

function bar(unitMenu: ReturnType<typeof menu> & { readonly open?: boolean }, animated: boolean, failure = true) {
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
      {...(animated
        ? failure
          ? { option: { label: "À l'échec", selected: false, onPress: () => undefined, testID: "execution-sheet-keyboard-failure" } }
          : {}
        : { failure: failure ? { selected: false, onPress: () => undefined } : null })}
      unitMenu={unitMenu}
    />
  );
}

// Boutons visibles : la barre habituelle, masquée (`display: none`) pendant que la liste est ouverte, est exclue.
const ids = () => {
  const content = screen.UNSAFE_queryAllByProps({ testID: "keyboard-bar-content" })[0];
  const contentHidden = content !== undefined && StyleSheet.flatten(content.props.style)?.display === "none";
  const inside = new Set(contentHidden ? content.findAll(() => true) : []);
  return screen
    .UNSAFE_queryAllByProps({})
    .filter((node) => !inside.has(node))
    .map((node) => node.props.testID)
    .filter((id): id is string => typeof id === "string" && /^(keyboard-unit(-choice-\w+)?|execution-sheet-keyboard-(failure|previous|next|close))$/.test(id))
    .filter((id, at, all) => all.indexOf(id) === at);
};

describe("Barre du clavier — liste des unités (recette du 11/12/2026, autres remarques, b)", () => {
  // Hermann, 12/12/2026 : « Il faut que l'emplacement des flèches soit toujours aligné à gauche, puis les autres boutons dans l'ordre
  // actuels ». [Unité, « à l'échec », flèches, Fermer — remplacé.]
  it("barre animée (Formats) : flèches au 1er emplacement (gauche), unité au 2e, « à l'échec » au 3e, Fermer au 4e", () => {
    render(bar(menu("METRIC", "REPETITIONS", () => undefined), true));
    fireEvent(screen.getByTestId("execution-sheet-keyboard-bar", hidden), "layout", { nativeEvent: { layout: { width: 402, height: 52 } } });
    const slot = keyboardBarSlotWidth(402);
    const step = slot + 6;
    const leftOf = (testID: string) => {
      type Node = { props: { style?: unknown }; parent: Node | null };
      let node: Node | null = screen.getByTestId(testID, hidden) as unknown as Node;
      while (node !== null && StyleSheet.flatten(node.props.style as ViewStyle)?.position !== "absolute") node = node.parent;
      if (node === null) throw new Error(`emplacement introuvable pour ${testID}`);
      return StyleSheet.flatten(node.props.style as ViewStyle).left as number;
    };
    expect(leftOf("execution-sheet-keyboard-previous")).toBe(0);
    expect(leftOf("execution-sheet-keyboard-next")).toBeLessThan(step);
    expect(leftOf("keyboard-unit")).toBeCloseTo(step, 6);
    expect(leftOf("execution-sheet-keyboard-failure")).toBeCloseTo(2 * step, 6);
    expect(leftOf("execution-sheet-keyboard-close")).toBeCloseTo(3 * step, 6);
  });

  it.each([false, true])("au repos : flèches, unité, « à l'échec », Fermer (barre animée : %s)", (animated) => {
    render(bar(menu("METRIC", "REPETITIONS", () => undefined), animated));
    expect(ids()).toEqual(["execution-sheet-keyboard-previous", "execution-sheet-keyboard-next", "keyboard-unit", "execution-sheet-keyboard-failure", "execution-sheet-keyboard-close"]);
    expect(screen.queryByTestId("keyboard-unit-list", hidden)).toBeNull();
  });

  it.each<["METRIC" | "IMPERIAL", string[]]>([
    ["METRIC", ["m", "km", "REPETITIONS", "DURATION"]],
    ["IMPERIAL", ["yd", "mi", "REPETITIONS", "DURATION"]],
  ])("système %s : appui court → unités seules (cadre Distance + Répétitions + Durée) ; chaque choix change l'unité et rétablit la barre", (system, keys) => {
    for (const animated of [false, true]) {
      for (const key of keys) {
        const onPick = jest.fn();
        const view = render(bar(menu(system, "REPETITIONS", onPick), animated));
        fireEvent.press(screen.getByTestId("keyboard-unit"));
        expect(ids()).toEqual(keys.map((choice) => `keyboard-unit-choice-${choice}`));
        // Unité courante mise en évidence.
        expect(screen.getByTestId("keyboard-unit-choice-REPETITIONS").props.accessibilityState).toMatchObject({ selected: true });
        expect(screen.getByTestId(`keyboard-unit-choice-${keys[0]}`).props.accessibilityState).toMatchObject({ selected: false });
        // Répétitions et Durée : part égale de la largeur de la barre, zone de toucher d'au moins 44 de large. [Quatre boutons égaux —
        // remplacé le 12/12/2026 (Figma 14479:25882) : les deux unités de distance sont dans le cadre « Distance », large de deux
        // emplacements et de leur écart, en deux cadres égaux — voir KeyboardAccessoryBar.distance1212.test.tsx.]
        for (const choice of keys.slice(2)) expect(StyleSheet.flatten(screen.getByTestId(`keyboard-unit-choice-${choice}`).props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0, minWidth: 44 });
        expect(StyleSheet.flatten(screen.getByTestId("keyboard-unit-cell-distance").props.style)).toMatchObject({ flexGrow: 2, flexBasis: 6 });
        for (const choice of keys.slice(0, 2)) expect(StyleSheet.flatten(screen.getByTestId(`keyboard-unit-choice-${choice}`).props.style)).toMatchObject({ flexGrow: 1, flexBasis: 0 });
        fireEvent.press(screen.getByTestId(`keyboard-unit-choice-${key}`));
        expect(onPick).toHaveBeenCalledTimes(1);
        expect(onPick).toHaveBeenCalledWith(key);
        expect(screen.queryByTestId("keyboard-unit-list", hidden)).toBeNull();
        expect(ids().slice(0, 3)).toEqual(["execution-sheet-keyboard-previous", "execution-sheet-keyboard-next", "keyboard-unit"]);
        expect(ids()).toContain("execution-sheet-keyboard-close");
        view.unmount();
      }
    }
  });

  it("appui court en Distance : la liste, jamais la bascule m ↔ km ; « à l'échec » absent s'il n'est pas permis", () => {
    const onPick = jest.fn();
    render(bar(menu("METRIC", "m", onPick, () => undefined), false, false));
    expect(ids()).toEqual(["execution-sheet-keyboard-previous", "execution-sheet-keyboard-next", "keyboard-unit", "execution-sheet-keyboard-close"]);
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByTestId("keyboard-unit-choice-m").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("appui long en Distance : choix du système (inchangé) ; la liste rouverte suit le nouveau système", () => {
    let system: "METRIC" | "IMPERIAL" = "METRIC";
    const onSystem = jest.fn((next: "METRIC" | "IMPERIAL") => {
      system = next;
    });
    const view = render(bar(menu(system, "m", () => undefined, onSystem), false));
    expect(screen.getByTestId("keyboard-distance-unit-menu-mark")).toBeTruthy();
    act(() => {
      fireEvent(screen.getByTestId("keyboard-unit"), "longPress");
    });
    expect(screen.getByTestId("keyboard-distance-systems")).toBeTruthy();
    fireEvent.press(screen.getByTestId("keyboard-distance-system-IMPERIAL"));
    expect(onSystem).toHaveBeenCalledWith("IMPERIAL");
    view.rerender(bar(menu(system, "yd", () => undefined, onSystem), false));
    fireEvent.press(screen.getByTestId("keyboard-unit"));
    expect(ids()).toEqual(["yd", "mi", "REPETITIONS", "DURATION"].map((key) => `keyboard-unit-choice-${key}`));
  });

  it("ligne sans unité : la liste s'ouvre d'emblée", () => {
    render(bar({ ...menu("METRIC", "", () => undefined), open: true }, true));
    expect(screen.getByTestId("keyboard-unit-list")).toBeTruthy();
  });
});
