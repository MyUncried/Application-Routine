import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { canonicalSpecialtyId, movementSpecialtyIds, SPECIALTY_GROUPS, specialtyIdForImported } from "@/domain/catalogue/dimensionReferentials";
import { specialtyFamilyColors, specialtyFamilyColorsOfGroup } from "@/domain/catalogue/specialtyFamilyColors";
import { MovementFilterSheet } from "@/features/activities/MovementFilterSheet";
import { EMPTY_MOVEMENT_FILTERS, type MovementCatalogueFilters } from "@/features/activities/movementCatalogueView";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { colors } from "@/shared/ui/tokens";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * D-734, compléments (Hermann, 02/01/2027) : spécialités en 5 familles, « Natation / Glisse » rattachée à « Natation » ; grande fenêtre
 * Filtres du catalogue (bouton rond) : « Que cherches-tu ? », « Effacer tout » à la place de la coche, Zones / Spécialité / Matériel en
 * bandes illustrées toutes repliées à l'ouverture et une seule dépliée dans toute la fenêtre, bouton « Voir les N mouvements ».
 */

const referentials = {
  listCategories: async () => [{ id: "renfo", name: "Renforcement", color: "#5B8DEF", isActive: true }],
  listBodyZones: async () => [
    { id: "genoux", name: "Genoux", isActive: true },
    { id: "dos", name: "Dos", isActive: true },
  ],
} as unknown as ReferentialService;

async function renderWindow(filters: MovementCatalogueFilters = EMPTY_MOVEMENT_FILTERS) {
  const onApply = jest.fn<(filters: MovementCatalogueFilters, labels: readonly string[]) => void>();
  const onClose = jest.fn();
  const countOf = (draft: MovementCatalogueFilters) => 7 - draft.bodyZoneIds.size * 3 - (draft.specialtyIds?.size ?? 0) * 3;
  render(
    <TestSafeAreaProvider>
      <ReferentialServiceContext.Provider value={referentials}>
        <MovementFilterSheet native={{}} filters={filters} onApply={onApply} onClose={onClose} catalogue={{ countOf, userEquipment: [], aligned: true }} />
      </ReferentialServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => {
    await Promise.resolve();
  });
  return { onApply, onClose };
}

const expandedBands = () => screen.queryAllByTestId(/^movement-filter-section-[A-Z_]+-band-[a-z-]+-options$/).map((node) => node.props.testID as string);

describe("D-734, compléments — référentiel des spécialités", () => {
  it("5 familles ; « Natation / Glisse » rattachée à « Natation » (identifiant stocké et libellé importé) ; couleurs D-732", () => {
    expect(SPECIALTY_GROUPS.map((group) => group.id)).toEqual(["force", "conditionnement", "sante", "endurance", "opposition"]);
    expect(canonicalSpecialtyId("natation-glisse")).toBe("natation");
    expect(canonicalSpecialtyId("glisse")).toBe("glisse");
    expect(specialtyIdForImported("Natation / Glisse")).toBe("natation");
    expect(movementSpecialtyIds([], ["natation-glisse", "natation", "cyclisme"])).toEqual(["cyclisme", "natation"]);
    expect(specialtyFamilyColors("natation-glisse")).toEqual({ background: "#F6EEDC", text: "#7A5A1E" });
    expect(specialtyFamilyColorsOfGroup("opposition")).toEqual({ background: "#EFE8F6", text: "#5B3C86" });
    expect(specialtyFamilyColors("sports-combat")).toEqual({ background: "#EFE8F6", text: "#5B3C86" });
  });
});

describe("D-734, compléments § 4 — grande fenêtre Filtres du catalogue des Mouvements", () => {
  it("titre « Que cherches-tu ? » ; « Effacer tout » à la place de la coche ; bouton « Voir les N mouvements » à la place du pied", async () => {
    await renderWindow();
    expect(screen.getByTestId("movement-filter-title")).toHaveTextContent("Que cherches-tu ?");
    expect(screen.queryByTestId("movement-filter-apply")).toBeNull();
    expect(screen.getByTestId("movement-filter-close")).toBeTruthy();
    expect(screen.getByTestId("movement-filter-clear-all")).toHaveTextContent("Effacer tout");
    expect(StyleSheet.flatten(screen.getByText("Effacer tout").props.style)).toMatchObject({ fontSize: 14, fontFamily: "Inter_500Medium", color: colors.primary });
    expect(screen.queryByTestId("movement-filter-count-footer")).toBeNull();
    expect(screen.queryByTestId("movement-filter-reset")).toBeNull();
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir les 7 mouvements");
    const sections = screen.queryAllByTestId(/^movement-filter-section-[A-Z_]+$/).map((node) => (node.props.testID as string).replace("movement-filter-section-", ""));
    expect(sections).toEqual(["STATUS", "LEVELS", "USAGE", "CATEGORIES", "BODY_ZONES", "SPECIALTIES", "EQUIPMENT"]);
  });

  it("bandes toutes repliées à l'ouverture ; une seule dépliée dans toute la fenêtre ; choix en bleu sur la 2e ligne ; le bouton suit le brouillon", async () => {
    await renderWindow();
    expect(expandedBands()).toEqual([]);
    fireEvent.press(screen.getByTestId("movement-filter-section-BODY_ZONES-band-bas-toggle"));
    expect(expandedBands()).toEqual(["movement-filter-section-BODY_ZONES-band-bas-options"]);
    fireEvent.press(screen.getByTestId("movement-filter-section-BODY_ZONES-option-genoux"));
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir les 4 mouvements");
    const summary = screen.getByTestId("movement-filter-section-BODY_ZONES-band-bas-summary");
    expect(summary).toHaveTextContent("Genoux");
    expect(StyleSheet.flatten(summary.props.style)).toMatchObject({ color: colors.primary });
    // Une bande d'une autre section se déplie : celle des Zones se replie.
    fireEvent.press(screen.getByTestId("movement-filter-section-SPECIALTIES-band-endurance-toggle"));
    expect(expandedBands()).toEqual(["movement-filter-section-SPECIALTIES-band-endurance-options"]);
    fireEvent.press(screen.getByTestId("movement-filter-section-SPECIALTIES-option-natation"));
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir 1 mouvement");
    fireEvent.press(screen.getByTestId("movement-filter-section-EQUIPMENT-band-poids-libres-toggle"));
    expect(expandedBands()).toEqual(["movement-filter-section-EQUIPMENT-band-poids-libres-options"]);
    fireEvent.press(screen.getByTestId("movement-filter-section-EQUIPMENT-band-poids-libres-toggle"));
    expect(expandedBands()).toEqual([]);
    expect(screen.getByTestId("movement-filter-section-BODY_ZONES-band-tronc-image")).toBeTruthy();
    expect(screen.getByTestId("movement-filter-section-SPECIALTIES-band-opposition-image")).toBeTruthy();
  });

  it("« Effacer tout » vide tous les choix du brouillon ; « Voir les N » applique et ferme ; ✕ ferme sans appliquer", async () => {
    const { onApply, onClose } = await renderWindow({ ...EMPTY_MOVEMENT_FILTERS, bodyZoneIds: new Set(["genoux"]), specialtyIds: new Set(["yoga"]) });
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir 1 mouvement");
    fireEvent.press(screen.getByTestId("movement-filter-clear-all"));
    expect(screen.getByTestId("movement-filter-results")).toHaveTextContent("Voir les 7 mouvements");
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("movement-filter-section-BODY_ZONES-band-tronc-toggle"));
    fireEvent.press(screen.getByTestId("movement-filter-section-BODY_ZONES-option-dos"));
    fireEvent.press(screen.getByTestId("movement-filter-results"));
    expect([...onApply.mock.calls[0]![0].bodyZoneIds]).toEqual(["dos"]);
    expect([...(onApply.mock.calls[0]![0].specialtyIds ?? [])]).toEqual([]);
    fireEvent.press(screen.getByTestId("movement-filter-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledTimes(1);
  });
});
