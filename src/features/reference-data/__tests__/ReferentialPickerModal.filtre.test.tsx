import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";

import { EQUIPMENT_GROUPS, SPECIALTY_GROUPS } from "@/domain/catalogue/dimensionReferentials";
import { EMPTY_MOVEMENT_FILTERS } from "@/features/activities/movementCatalogueView";
import { movementDimensionMenu } from "@/features/catalogue/catalogueDimensionMenus";
import { BodyZonePickerModal } from "@/features/reference-data/BodyZonePickerModal";
import { EquipmentPickerModal } from "@/features/reference-data/EquipmentPickerModal";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SpecialtyPickerModal } from "@/features/reference-data/SpecialtyPickerModal";

/**
 * Hermann, 27/12/2026 : « Nouvelle fiche de mouvement : Zone corporelles / Matériel / : le contenu et le format de la modale ne
 * correspond pas à celui du filtre zone corporelle. Spécialité / Familles gestuelles : adopter le même format que la fenêtre du filtre,
 * taille des pastilles, supprimer la ligne "N sélectionnées" […] ». Les groupes et les options des feuilles de la fiche sont comparés à
 * ceux de la fenêtre de filtre des Mouvements (`movementDimensionMenu`), sans compteur. Jest ne prouve pas le rendu sur iPhone.
 */
const value = (id: string, name: string, isActive = true) => ({ id, name, canonicalKey: id, isActive, createdAt: "t" });

// Référentiel volontairement dans le désordre : l'ordre affiché doit être celui du filtre.
const ZONES = [
  value("genoux", "Genoux"),
  value("dos", "Dos"),
  value("cou", "Cou"),
  value("epaules", "Épaules"),
  value("fessier", "Fessier"),
  value("mollets-perso", "Mollets perso"),
];
const EQUIPMENT = [
  value("ergometre", "Ergomètre"),
  value("tapis", "Tapis / Sol"),
  value("halteres", "Haltères"),
  value("poids-du-corps", "Poids du corps"),
  value("perso-1", "Gilet lesté"),
];

const service = {
  listBodyZones: jest.fn(async () => ZONES),
  listEquipment: jest.fn(async () => EQUIPMENT),
  isBodyZoneUsed: jest.fn(async () => false),
  isEquipmentUsed: jest.fn(async () => false),
} as unknown as ReferentialService;

const filterMenu = (dimension: "bodyZones" | "equipment") =>
  movementDimensionMenu(
    dimension,
    { categories: [], bodyZones: ZONES, equipment: EQUIPMENT },
    [],
    "",
    EMPTY_MOVEMENT_FILTERS,
    { byMovement: new Map(), familyLabels: new Map(), equipment: EQUIPMENT },
  );

async function show(node: React.ReactElement) {
  render(<ReferentialServiceContext.Provider value={service}>{node}</ReferentialServiceContext.Provider>);
  await act(async () => undefined);
}

/** Groupes affichés : titre (vide pour le groupe de fin), puis libellés des puces dans l'ordre. */
function shownGroups(prefix: string, selector: string, groupIds: readonly string[]) {
  return groupIds.map((id) => {
    const block = within(screen.getByTestId(`${prefix}-group-${id}`));
    const title = block.queryByTestId(`${prefix}-group-${id}-title`);
    const labels = block.getAllByTestId(new RegExp(`^${selector}-tag-.*-label$`)).map((node) => node.props.children as string);
    return { id, label: title === null ? "" : (title.props.children as string), labels };
  });
}

const expectedGroups = (dimension: "bodyZones" | "equipment", ids: ReadonlySet<string>) =>
  filterMenu(dimension)
    .map((group) => ({ id: group.id, label: group.label, labels: group.options.filter((option) => ids.has(option.id)).map((option) => option.label) }))
    .filter((group) => group.labels.length > 0);

describe("Sélecteurs de la fiche de mouvement — contenu et format du filtre (27/12/2026)", () => {
  it("Zones corporelles : mêmes groupes, même ordre, mêmes libellés que le filtre ; zone créée en fin, sans titre", async () => {
    await show(<BodyZonePickerModal filterLayout selectedIds={["dos"]} onConfirm={jest.fn()} onClose={jest.fn()} />);
    const expected = expectedGroups("bodyZones", new Set(ZONES.map((zone) => zone.id)));
    expect(expected.map((group) => group.id)).toEqual(["haut", "tronc", "bas", "autres"]);
    expect(shownGroups("body-zone-picker", "body-zone-selector", expected.map((group) => group.id))).toEqual(expected);
    // Puces du filtre : compactes, sans compteur.
    expect(screen.getByTestId("body-zone-selector-tag-dos-label").props.children).toBe("Dos");
    expect(screen.getByTestId("body-zone-selector-tag-dos").props.accessibilityState).toMatchObject({ checked: true });
  });

  it("Matériel : 4 familles du filtre puis matériel créé, sans titre ; aucune option que le référentiel ne porte pas", async () => {
    await show(<EquipmentPickerModal selectedIds={[]} onConfirm={jest.fn()} onClose={jest.fn()} />);
    const expected = expectedGroups("equipment", new Set(EQUIPMENT.map((item) => item.id)));
    expect(expected.map((group) => group.label)).toEqual([EQUIPMENT_GROUPS[0]!.label, EQUIPMENT_GROUPS[1]!.label, EQUIPMENT_GROUPS[3]!.label, ""]);
    expect(shownGroups("equipment-picker", "equipment-selector", expected.map((group) => group.id))).toEqual(expected);
    expect(screen.queryByTestId("equipment-selector-tag-kettlebell")).toBeNull();
  });

  it("aucune ligne « N sélectionnés » (Matériel, Spécialité) ; choix et validation inchangés", async () => {
    const onConfirm = jest.fn();
    await show(<EquipmentPickerModal selectedIds={["tapis"]} onConfirm={onConfirm} onClose={jest.fn()} />);
    expect(screen.queryByTestId("equipment-picker-selected-count")).toBeNull();
    expect(screen.queryByText(/sélectionné/)).toBeNull();
    fireEvent.press(screen.getByTestId("equipment-selector-tag-halteres"));
    fireEvent.press(screen.getByTestId("equipment-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["tapis", "halteres"]);
  });

  it("Spécialité : groupes et libellés du filtre, titres de groupe du filtre, sans « N sélectionnées »", async () => {
    await show(<SpecialtyPickerModal selectedIds={["yoga", "pilates"]} onConfirm={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId("specialty-picker-selected-count")).toBeNull();
    expect(screen.queryByText(/sélectionnée/)).toBeNull();
    const expected = SPECIALTY_GROUPS.map((group) => ({ id: group.id, label: group.label, labels: group.values.map((entry) => entry.label) }));
    expect(shownGroups("specialty-picker", "specialty-selector", expected.map((group) => group.id))).toEqual(expected);
  });

  it("Zones : appui long conservé (menu Modifier ou supprimer) ; zone retirée affectée gardée, sans appui long", async () => {
    const withRetired = { ...service, listBodyZones: jest.fn(async () => [...ZONES, value("hanches", "Hanches et bassin", false)]) } as unknown as ReferentialService;
    render(
      <ReferentialServiceContext.Provider value={withRetired}>
        <BodyZonePickerModal filterLayout selectedIds={["hanches"]} onConfirm={jest.fn()} onClose={jest.fn()} />
      </ReferentialServiceContext.Provider>,
    );
    await act(async () => undefined);
    expect(screen.getByTestId("body-zone-selector-tag-hanches").props.onLongPress).toBeUndefined();
    await act(async () => {
      fireEvent(screen.getByTestId("body-zone-selector-tag-dos"), "longPress");
    });
    expect(screen.getByTestId("body-zone-picker-long-press-card", { includeHiddenElements: true })).toBeTruthy();
  });

  it("feuille des Zones d'un exercice (sans `filterLayout`) : liste unique inchangée", async () => {
    await show(<BodyZonePickerModal selectedIds={[]} onConfirm={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId("body-zone-picker-group-haut")).toBeNull();
    expect(screen.getByTestId("body-zone-selector-tag-dos")).toBeTruthy();
  });
});
