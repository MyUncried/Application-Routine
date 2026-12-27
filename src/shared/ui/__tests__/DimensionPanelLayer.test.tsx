import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import {
  DimensionMenu,
  DimensionPanelLayer,
  menuPlacement,
  panelLayout,
  shiftedHoles,
  veilPath,
  type MenuAnchor,
  type PanelGeometry,
} from "@/shared/ui/CatalogueDimensionFilters";

/**
 * Refonte du 27/12/2026 (Hermann : « oui » à « Un seul composant pour le panneau de filtre. Voile, fenêtre, pointe, pastilles hors
 * voile, fondu à l'ouverture, à la fermeture et d'une pastille à l'autre : tout serait conçu d'un bloc. ») et recette de 23:20 :
 * « Catalogue séance : le voile n'est pas bien positionné par rapport à la pastille, la fenêtre doit s'ouvrir vers le haut s'il n'y a
 * pas la place en bas, le glissement doit s'arrêter avec ralenti et pas brutalement, la fenêtre peut être agrandi si nécessaire. »
 * Géométrie à mesures simulées ; le rendu se vérifie sur iPhone.
 */

const WIDTH = 750;
const HEIGHT = 1334;
/** Place des fenêtres : bas de la zone de contexte + 8, haut de la barre d'onglets − 8. */
const BOUNDS = { top: 160, bottom: 1240 };
const CARD = { x: 250, y: 1100, width: 110, height: 22 };

const anchorAt = (top: number, bottom: number): MenuAnchor => ({ top, bottom, centerX: 300, scroll: null, bounds: BOUNDS });

describe("Voile — une seule forme, trous aux cadres mesurés", () => {
  it("menu d'une carte : un seul trou, exactement au cadre mesuré de la pastille (repère de la couche), aucun cache rond", () => {
    const placed = panelLayout({ kind: "card", rect: CARD }, null, 20, WIDTH, HEIGHT, BOUNDS);
    expect(placed.holes).toEqual([{ key: "card", x: 250, y: 1080, width: 110, height: 22, radius: 16 }]);
    expect(placed.circle).toBeNull();
    expect(placed.closeZones).toEqual([{ id: "all", x: 0, y: 0, width: WIDTH, height: HEIGHT }]);
    expect(placed.anchor).toMatchObject({ top: 1080, bottom: 1102, centerX: 305, bounds: { top: 140, bottom: 1220 } });
  });

  it("rangée : trous aux pastilles (rangée mesurée + mise en page), cache rond du bouton, défilement et glissement suivis", () => {
    const scroll = { value: 0 } as unknown as Extract<PanelGeometry, { kind: "row" }>["scroll"];
    const placed = panelLayout(
      { kind: "row", origin: { x: 16, y: 200 }, pills: [{ key: "a", x: 36, y: 0, width: 80, height: 34 }, { key: "b", x: 122, y: 0, width: 60, height: 34 }], scroll },
      "b",
      0,
      WIDTH,
      HEIGHT,
      BOUNDS,
    );
    expect(placed.holes).toEqual([
      { key: "a", x: 56, y: 205, width: 80, height: 34, radius: 15 },
      { key: "b", x: 142, y: 205, width: 60, height: 34, radius: 15 },
    ]);
    expect(placed.circle).toEqual({ cx: 33, cy: 222, r: 22 });
    expect(placed.anchor).toMatchObject({ top: 205, bottom: 239, centerX: 172 });
    // Défilement de 30 : trous décalés ; une pastille passée sous le cache est coupée au bord de la bande (20), cachée : aucun trou.
    expect(shiftedHoles(placed.holes, 30, {}, 0, placed.clipLeft).map((hole) => [hole.key, hole.x, hole.width])).toEqual([
      ["a", 26, 80],
      ["b", 112, 60],
    ]);
    expect(shiftedHoles(placed.holes, 60, {}, 0, placed.clipLeft).map((hole) => [hole.key, hole.x, hole.width])).toEqual([
      ["a", 20, 56],
      ["b", 82, 60],
    ]);
    expect(shiftedHoles(placed.holes, 150, {}, 0, placed.clipLeft).map((hole) => [hole.key, hole.x, hole.width])).toEqual([["b", 20, 32]]);
    // Glissement en cours (ancienne place à +20, moitié du trajet) : trou à mi-chemin, comme la pastille.
    expect(shiftedHoles(placed.holes, 0, { b: 20 }, 0.5, placed.clipLeft)[1]!.x).toBe(152);
  });

  it("tracé : écran en sens horaire, trous en sens inverse (arcs 0), cache rond en sens horaire (arcs 1) — règle non nulle", () => {
    const d = veilPath(100, 200, [{ key: "a", x: 10, y: 20, width: 40, height: 30, radius: 15 }], { cx: 5, cy: 35, r: 22 });
    expect(d).toBe(
      "M0 0H100V200H0Z" +
        "M25 20A15 15 0 0 0 10 35V35A15 15 0 0 0 25 50H35A15 15 0 0 0 50 35V35A15 15 0 0 0 35 20Z" +
        "M-17 35A22 22 0 1 1 27 35A22 22 0 1 1 -17 35Z",
    );
  });
});

describe("Fenêtre — côté et hauteur (Hermann, 27/12/2026, 23:20)", () => {
  it("sous la pastille si elle y tient ; sinon au-dessus, pointe en bas ; sinon du côté le plus grand, à toute sa hauteur", () => {
    // Pastille à 300..322 : 910 sous elle (1240 − 330), 132 au-dessus (292 − 160).
    expect(menuPlacement(anchorAt(300, 322), 500)).toEqual({ upward: false, top: 330, height: 500, space: 910 });
    // Pastille basse (1100..1122) : 110 sous elle, 932 au-dessus.
    expect(menuPlacement(anchorAt(1100, 1122), 500)).toEqual({ upward: true, top: 592, height: 500, space: 932 });
    // Aucun côté suffisant : le plus grand, hauteur plafonnée à sa place.
    expect(menuPlacement(anchorAt(1100, 1122), 2000)).toEqual({ upward: true, top: 160, height: 932, space: 932 });
    expect(menuPlacement(anchorAt(300, 322), 2000)).toEqual({ upward: false, top: 330, height: 910, space: 910 });
  });

  const renderCardMenu = (rect: typeof CARD, contentHeight: number) => {
    render(
      <DimensionPanelLayer
        panel={{
          key: "sessionSpecialties:s",
          anchorKey: null,
          render: (anchor) => (
            <DimensionMenu anchor={anchor} title="Spécialités" groups={[]} selected={new Set()} onToggle={jest.fn()} footerLabel={null} footerAction={null} onDismiss={jest.fn()} testID="menu" />
          ),
        }}
        geometry={{ kind: "card", rect }}
        hostTop={0}
        bounds={BOUNDS}
        onDismiss={jest.fn()}
        testID="layer"
      />,
    );
    // Avant la mesure du contenu : rien d'affiché (affichage en un temps).
    expect(StyleSheet.flatten(screen.getByTestId("menu", { includeHiddenElements: true }).props.style).opacity).toBe(0);
    act(() => {
      fireEvent(screen.getByTestId("menu-scroll", { includeHiddenElements: true }), "contentSizeChange", 600, contentHeight);
    });
    return {
      panel: StyleSheet.flatten(screen.getByTestId("menu", { includeHiddenElements: true }).props.style),
      scroll: StyleSheet.flatten(screen.getByTestId("menu-scroll", { includeHiddenElements: true }).props.style),
      arrow: StyleSheet.flatten(screen.getByTestId("menu-arrow", { includeHiddenElements: true }).props.style),
    };
  };

  it("carte basse : la fenêtre s'ouvre au-dessus de la pastille, pointe en bas (liseré bas et droit)", () => {
    const { panel, scroll, arrow } = renderCardMenu(CARD, 400);
    // Hauteur 400 + liseré 2 ; bas de la fenêtre à 8 au-dessus de la pastille (1100).
    expect(panel.opacity).toBeUndefined();
    expect(panel.top).toBe(1100 - 8 - 402);
    expect(arrow).toMatchObject({ borderBottomWidth: 1, borderRightWidth: 1 });
    expect(arrow.borderTopWidth).toBeUndefined();
    // Place au-dessus : 1100 − 8 − 160 = 932 ; défilement au-delà de 930 seulement.
    expect(scroll.maxHeight).toBe(930);
  });

  it("hauteur maximale : toute la place du côté choisi, entre la zone de contexte et la barre d'onglets ; défilement au-delà", () => {
    const { panel, scroll } = renderCardMenu({ ...CARD, y: 300 }, 3000);
    expect(panel.top).toBe(330);
    // 1240 − 330 = 910 : fenêtre de 910 au plus, contenu défilant de 908 (liseré déduit).
    expect(scroll.maxHeight).toBe(908);
  });

  it("le voile perce le cadre mesuré de la pastille de la carte", () => {
    renderCardMenu(CARD, 400);
    const shape = screen.UNSAFE_root.find(
      (node) => (node.props as { testID?: string }).testID === "layer-veil-shape" && (node.props as { animatedProps?: unknown }).animatedProps !== undefined,
    );
    expect((shape.props as { animatedProps: { d: string } }).animatedProps.d).toBe(
      veilPath(WIDTH, HEIGHT, [{ key: "card", x: 250, y: 1100, width: 110, height: 22, radius: 16 }], null),
    );
  });
});
