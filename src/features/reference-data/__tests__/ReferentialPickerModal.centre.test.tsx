import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions, Modal, StyleSheet } from "react-native";
import * as Reanimated from "react-native-reanimated";

import { BodyZonePickerModal } from "@/features/reference-data/BodyZonePickerModal";
import { CategoryPickerModal } from "@/features/reference-data/CategoryPickerModal";
import { EquipmentPickerModal } from "@/features/reference-data/EquipmentPickerModal";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SpecialtyPickerModal } from "@/features/reference-data/SpecialtyPickerModal";
import { FILTER_WINDOW_SHADOW, VEIL_COLOR } from "@/shared/ui/CatalogueDimensionFilters";
import { centeredDialogMaxHeight } from "@/shared/ui/CenteredDialog";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { colors, layout } from "@/shared/ui/tokens";

/**
 * Hermann, 28/12/2026 : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de
 * l'écran avec voile grisé ». Fenêtres de la carte Classification de la fiche de mouvement (Catégorie, Zones corporelles, Matériel,
 * Spécialité) : fenêtre centrée, voile, fondu standard ; contrôles inchangés. Jest ne prouve pas le rendu sur iPhone.
 */
const value = (id: string, name: string, isActive = true) => ({ id, name, canonicalKey: id, isActive, createdAt: "t" });
const ZONES = [value("dos", "Dos"), value("cou", "Cou"), value("genoux", "Genoux")];
const EQUIPMENT = [value("tapis", "Tapis / Sol"), value("halteres", "Haltères")];
const CATEGORIES = [{ id: "force", name: "Force", color: "#FF0000", isActive: true, isPredefined: true, createdAt: "t" }];

const service = {
  listBodyZones: jest.fn(async () => ZONES),
  listEquipment: jest.fn(async () => EQUIPMENT),
  listCategories: jest.fn(async () => CATEGORIES),
  isBodyZoneUsed: jest.fn(async () => false),
  isEquipmentUsed: jest.fn(async () => false),
  isCategoryUsed: jest.fn(async () => false),
} as unknown as ReferentialService;

let timing: jest.SpiedFunction<typeof Reanimated.withTiming>;
beforeEach(() => {
  timing = jest.spyOn(Reanimated, "withTiming");
});
afterEach(() => {
  timing.mockRestore();
});

function wrap(node: React.ReactElement) {
  return <ReferentialServiceContext.Provider value={service}>{node}</ReferentialServiceContext.Provider>;
}

type Case = {
  readonly name: string;
  readonly prefix: string;
  readonly ready: string;
  readonly node: (props: { visible: boolean; onClose: () => void; onConfirm: (ids: readonly string[]) => void }) => React.ReactElement;
};

const CASES: readonly Case[] = [
  {
    name: "Catégorie",
    prefix: "category-picker",
    ready: "category-picker-tag-force",
    node: ({ visible, onClose, onConfirm }) => (
      <CategoryPickerModal centered visible={visible} selectedId={null} onSelect={(id) => onConfirm([id])} onClose={onClose} />
    ),
  },
  {
    name: "Zones corporelles",
    prefix: "body-zone-picker",
    ready: "body-zone-selector-tag-dos",
    node: ({ visible, onClose, onConfirm }) => (
      <BodyZonePickerModal filterLayout centered visible={visible} selectedIds={["cou"]} onConfirm={onConfirm} onClose={onClose} />
    ),
  },
  {
    name: "Matériel",
    prefix: "equipment-picker",
    ready: "equipment-selector-tag-tapis",
    node: ({ visible, onClose, onConfirm }) => <EquipmentPickerModal centered visible={visible} selectedIds={[]} onConfirm={onConfirm} onClose={onClose} />,
  },
  {
    name: "Spécialité",
    prefix: "specialty-picker",
    ready: "specialty-selector-tag-yoga",
    node: ({ visible, onClose, onConfirm }) => <SpecialtyPickerModal centered visible={visible} selectedIds={[]} onConfirm={onConfirm} onClose={onClose} />,
  },
];

const fadeCalls = (target: number) => timing.mock.calls.filter(([to, config]) => to === target && (config as { duration?: number } | undefined)?.duration === MOTION_FADE_MS);

describe.each(CASES)("Fiche de mouvement — fenêtre $name centrée en fondu (28/12/2026)", ({ prefix, ready, node }) => {
  it("rendue au centre de l'écran : cadre et voile du filtre, sans feuille montée du bas", async () => {
    render(wrap(node({ visible: true, onClose: jest.fn(), onConfirm: jest.fn() })));
    await screen.findByTestId(ready);
    expect(screen.UNSAFE_getByType(Modal).props).toMatchObject({ visible: true, transparent: true, animationType: "none" });
    // Aucune feuille montée du bas.
    expect(screen.queryByTestId(`${prefix}-backdrop-panel`)).toBeNull();
    const frame = StyleSheet.flatten(screen.getByTestId(`${prefix}-backdrop-window`).props.style);
    expect(frame).toMatchObject({ borderRadius: 16, boxShadow: FILTER_WINDOW_SHADOW });
    expect(frame.transform).toBeUndefined();
    const windowStyle = StyleSheet.flatten(screen.getByTestId(`${prefix}-backdrop`).props.style);
    expect(windowStyle).toMatchObject({
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.cardsBorder,
      backgroundColor: colors.background,
      maxHeight: centeredDialogMaxHeight(Dimensions.get("window").height, 0),
    });
    expect(screen.getByTestId(`${prefix}-backdrop`).props.accessibilityViewIsModal).toBe(true);
    // Centrage vertical et marges latérales standard.
    const center = StyleSheet.flatten(screen.getByTestId(`${prefix}-backdrop-center`).props.style);
    expect(center).toMatchObject({ flex: 1, justifyContent: "center", paddingHorizontal: layout.screenGutter });
    // Voile noir à 27 % des panneaux de filtre, sur tout l'écran.
    expect(StyleSheet.flatten(screen.getByTestId(`${prefix}-backdrop-veil`).props.style)).toMatchObject({ backgroundColor: VEIL_COLOR, position: "absolute", top: 0, bottom: 0 });
    // En-tête inchangé : ✕ et titre (✓ pour les choix multiples).
    expect(screen.getByTestId(`${prefix}-close`)).toBeTruthy();
    expect(screen.getByTestId(`${prefix}-header`)).toBeTruthy();
  });

  it("fondu d'entrée et de sortie à la durée standard, voile et fenêtre ensemble ; fin du fondu → démontée", async () => {
    const onDismissedProbe = jest.fn();
    const view = render(wrap(node({ visible: true, onClose: jest.fn(), onConfirm: jest.fn() })));
    await screen.findByTestId(ready);
    expect(fadeCalls(1).length).toBeGreaterThanOrEqual(1);
    view.rerender(wrap(node({ visible: false, onClose: onDismissedProbe, onConfirm: jest.fn() })));
    await act(async () => undefined);
    expect(fadeCalls(0).length).toBeGreaterThanOrEqual(1);
    // Fin du fondu de sortie : la fenêtre n'est plus présentée.
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(false);
    // Aucune durée de glissement : seules les durées de fondu sont utilisées.
    expect(timing.mock.calls.every(([, config]) => (config as { duration?: number } | undefined)?.duration === MOTION_FADE_MS)).toBe(true);
  });
});

describe("Fiche de mouvement — contrôles inchangés dans la fenêtre centrée (28/12/2026)", () => {
  it.each(CASES.filter((item) => item.name !== "Catégorie"))("$name : ✕ annule sans valider", async ({ prefix, ready, node }) => {
    const onClose = jest.fn();
    const onConfirm = jest.fn();
    render(wrap(node({ visible: true, onClose, onConfirm })));
    fireEvent.press(await screen.findByTestId(ready));
    fireEvent.press(screen.getByTestId(`${prefix}-close`));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Matériel : ✓ valide la sélection", async () => {
    const onConfirm = jest.fn();
    render(wrap(<EquipmentPickerModal centered selectedIds={["tapis"]} onConfirm={onConfirm} onClose={jest.fn()} />));
    fireEvent.press(await screen.findByTestId("equipment-selector-tag-halteres"));
    fireEvent.press(screen.getByTestId("equipment-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["tapis", "halteres"]);
  });

  it("Zones : ✓ valide la sélection ; appui long Modifier / Supprimer conservé dans la fenêtre", async () => {
    const onConfirm = jest.fn();
    render(wrap(<BodyZonePickerModal filterLayout centered selectedIds={["cou"]} onConfirm={onConfirm} onClose={jest.fn()} />));
    const dos = await screen.findByTestId("body-zone-selector-tag-dos");
    await act(async () => {
      fireEvent(dos, "longPress");
    });
    expect(screen.getByTestId("body-zone-picker-long-press-card", { includeHiddenElements: true })).toBeTruthy();
    // Place du menu réservée dans la fenêtre.
    expect(StyleSheet.flatten(screen.getByTestId("body-zone-picker-backdrop").props.style).minHeight).toBeGreaterThan(0);
    fireEvent.press(screen.getByTestId("body-zone-picker-long-press-cancel"));
    fireEvent.press(screen.getByTestId("body-zone-selector-tag-dos"));
    fireEvent.press(screen.getByTestId("body-zone-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["cou", "dos"]);
  });

  it("Spécialité : limite de 3 et ligne grise conservées ; ✓ valide", async () => {
    const onConfirm = jest.fn();
    render(wrap(<SpecialtyPickerModal centered selectedIds={["yoga", "pilates", "kinesitherapie"]} onConfirm={onConfirm} onClose={jest.fn()} />));
    await screen.findByTestId("specialty-selector-tag-yoga");
    expect(screen.getByTestId("specialty-picker-limit-notice")).toBeTruthy();
    fireEvent.press(screen.getByTestId("specialty-selector-tag-musculation"));
    fireEvent.press(screen.getByTestId("specialty-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["yoga", "pilates", "kinesitherapie"]);
  });

  it("Catégorie : le toucher d'une catégorie la choisit et ferme, comme avant", async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();
    render(wrap(<CategoryPickerModal centered selectedId={null} onSelect={onSelect} onClose={onClose} />));
    fireEvent.press(await screen.findByTestId("category-picker-tag-force"));
    expect(onSelect).toHaveBeenCalledWith("force");
  });

  it("Éditeur d'Exercice (sans `centered`) : feuilles Zones et Catégorie toujours montées du bas, inchangées", async () => {
    render(wrap(<BodyZonePickerModal selectedIds={[]} onConfirm={jest.fn()} onClose={jest.fn()} />));
    await screen.findByTestId("body-zone-selector-tag-dos");
    expect(StyleSheet.flatten(screen.getByTestId("body-zone-picker-backdrop-panel").props.style)).toMatchObject({ borderTopLeftRadius: 24, borderTopRightRadius: 24 });
    expect(screen.queryByTestId("body-zone-picker-backdrop-window")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("body-zone-picker-backdrop-veil").props.style).backgroundColor).toBe(colors.overlayScrim);
    screen.unmount();
    render(wrap(<CategoryPickerModal selectedId={null} onSelect={jest.fn()} onClose={jest.fn()} />));
    await screen.findByTestId("category-picker-tag-force");
    expect(screen.getByTestId("category-picker-backdrop-panel")).toBeTruthy();
    expect(screen.queryByTestId("category-picker-backdrop-window")).toBeNull();
  });
});

/**
 * Hermann, 28/12/2026 (question : « Dans les fenêtres de classification centrées, un appui sur le voile ne fait rien. Faut-il qu'il
 * ferme la fenêtre sans enregistrer, comme ✕ ? ») : « non un appui sur le voile valide ».
 */
describe("Fiche de mouvement — un appui sur le voile valide (28/12/2026)", () => {
  type Multi = { readonly name: string; readonly prefix: string; readonly first: string; readonly second: string; readonly node: (props: { onClose: () => void; onConfirm: (ids: readonly string[]) => void }) => React.ReactElement };
  const MULTI: readonly Multi[] = [
    {
      name: "Zones corporelles",
      prefix: "body-zone-picker",
      first: "body-zone-selector-tag-dos",
      second: "body-zone-selector-tag-genoux",
      node: ({ onClose, onConfirm }) => <BodyZonePickerModal filterLayout centered selectedIds={["cou"]} onConfirm={onConfirm} onClose={onClose} />,
    },
    {
      name: "Matériel",
      prefix: "equipment-picker",
      first: "equipment-selector-tag-tapis",
      second: "equipment-selector-tag-halteres",
      node: ({ onClose, onConfirm }) => <EquipmentPickerModal centered selectedIds={[]} onConfirm={onConfirm} onClose={onClose} />,
    },
    {
      name: "Spécialité",
      prefix: "specialty-picker",
      first: "specialty-selector-tag-yoga",
      second: "specialty-selector-tag-pilates",
      node: ({ onClose, onConfirm }) => <SpecialtyPickerModal centered selectedIds={[]} onConfirm={onConfirm} onClose={onClose} />,
    },
  ];

  it.each(MULTI)("$name : l'appui sur le voile transmet la même sélection que ✓, puis ferme", async ({ prefix, first, second, node }) => {
    const byCheck = { onClose: jest.fn(), onConfirm: jest.fn() };
    render(wrap(node(byCheck)));
    fireEvent.press(await screen.findByTestId(first));
    fireEvent.press(screen.getByTestId(second));
    fireEvent.press(screen.getByTestId(`${prefix}-confirm`));
    screen.unmount();

    const byVeil = { onClose: jest.fn(), onConfirm: jest.fn() };
    render(wrap(node(byVeil)));
    fireEvent.press(await screen.findByTestId(first));
    fireEvent.press(screen.getByTestId(second));
    // Le voile coloré reste celui du filtre, sous la surface touchable.
    expect(StyleSheet.flatten(screen.getByTestId(`${prefix}-backdrop-veil`).props.style).backgroundColor).toBe(VEIL_COLOR);
    fireEvent.press(screen.getByTestId(`${prefix}-backdrop-veil-press`));
    expect(byVeil.onConfirm).toHaveBeenCalledTimes(1);
    expect(byVeil.onConfirm.mock.calls[0]).toEqual(byCheck.onConfirm.mock.calls[0]);
    expect(byVeil.onClose).toHaveBeenCalledTimes(1);
    // Ordre de ✓ : la sélection est transmise avant la fermeture.
    expect(byVeil.onConfirm.mock.invocationCallOrder[0]).toBeLessThan(byVeil.onClose.mock.invocationCallOrder[0] ?? 0);
  });

  it("Fermeture en fondu après l'appui sur le voile ; pendant le fondu de sortie, le voile ne répond plus", async () => {
    const onConfirm = jest.fn();
    const view = render(wrap(<EquipmentPickerModal centered visible selectedIds={[]} onConfirm={onConfirm} onClose={jest.fn()} />));
    fireEvent.press(await screen.findByTestId("equipment-selector-tag-tapis"));
    fireEvent.press(screen.getByTestId("equipment-picker-backdrop-veil-press"));
    timing.mockClear();
    view.rerender(wrap(<EquipmentPickerModal centered visible={false} selectedIds={[]} onConfirm={onConfirm} onClose={jest.fn()} />));
    expect(fadeCalls(0).length).toBeGreaterThanOrEqual(1);
    // Un second appui pendant le fondu de sortie n'enregistre pas une seconde fois.
    fireEvent.press(screen.getByTestId("equipment-picker-backdrop-veil-press", { includeHiddenElements: true }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Catégorie (pas de ✓) : l'appui sur le voile ferme, sans changer la Catégorie", async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();
    render(wrap(<CategoryPickerModal centered selectedId="force" onSelect={onSelect} onClose={onClose} />));
    await screen.findByTestId("category-picker-tag-force");
    fireEvent.press(screen.getByTestId("category-picker-backdrop-veil-press"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("Menu d'appui long ouvert (Zones, Catégorie) : le voile ne fait rien ; refermé, il valide de nouveau", async () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    render(wrap(<BodyZonePickerModal filterLayout centered selectedIds={["cou"]} onConfirm={onConfirm} onClose={onClose} />));
    const dos = await screen.findByTestId("body-zone-selector-tag-dos");
    await act(async () => {
      fireEvent(dos, "longPress");
    });
    expect(screen.queryByTestId("body-zone-picker-backdrop-veil-press", { includeHiddenElements: true })).toBeNull();
    fireEvent.press(screen.getByTestId("body-zone-picker-backdrop-veil", { includeHiddenElements: true }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("body-zone-picker-long-press-cancel"));
    fireEvent.press(screen.getByTestId("body-zone-picker-backdrop-veil-press"));
    expect(onConfirm).toHaveBeenCalledWith(["cou"]);
    expect(onClose).toHaveBeenCalledTimes(1);
    screen.unmount();

    const onCategoryClose = jest.fn();
    render(wrap(<CategoryPickerModal centered selectedId={null} onSelect={jest.fn()} onClose={onCategoryClose} />));
    const force = await screen.findByTestId("category-picker-tag-force");
    await act(async () => {
      fireEvent(force, "longPress");
    });
    expect(screen.queryByTestId("category-picker-backdrop-veil-press", { includeHiddenElements: true })).toBeNull();
    expect(onCategoryClose).not.toHaveBeenCalled();
  });

  it("Champ de création ouvert : l'appui sur le voile fait comme ✓ — sélection transmise, nom en cours non créé", async () => {
    const onConfirm = jest.fn();
    const create = jest.fn();
    render(
      <ReferentialServiceContext.Provider value={{ ...service, createEquipment: create } as unknown as ReferentialService}>
        <EquipmentPickerModal centered selectedIds={["tapis"]} onConfirm={onConfirm} onClose={jest.fn()} />
      </ReferentialServiceContext.Provider>,
    );
    await screen.findByTestId("equipment-selector-tag-tapis");
    fireEvent.press(screen.getByTestId("equipment-picker-create-action"));
    fireEvent.changeText(screen.getByTestId("equipment-picker-new-name-input"), "Kettlebell");
    fireEvent.press(screen.getByTestId("equipment-picker-backdrop-veil-press"));
    expect(onConfirm).toHaveBeenCalledWith(["tapis"]);
    expect(create).not.toHaveBeenCalled();
  });

  it("Éditeur d'Exercice (sans `centered`) : voile de la feuille montée du bas sans appui", async () => {
    const onConfirm = jest.fn();
    const onClose = jest.fn();
    render(wrap(<BodyZonePickerModal selectedIds={["cou"]} onConfirm={onConfirm} onClose={onClose} />));
    await screen.findByTestId("body-zone-selector-tag-dos");
    expect(screen.queryByTestId("body-zone-picker-backdrop-veil-press")).toBeNull();
    expect(screen.getByTestId("body-zone-picker-backdrop-veil").props.pointerEvents).toBe("none");
    fireEvent.press(screen.getByTestId("body-zone-picker-backdrop-veil"));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
