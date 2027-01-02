import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import { EQUIPMENT_GROUPS } from "@/domain/catalogue/dimensionReferentials";
import { dimensionBands, dimensionQuestion } from "@/features/catalogue/catalogueDimensionBands";
import { strings } from "@/shared/i18n";
import { DimensionMenu, initialExpandedBand, type DimensionMenuGroup, type MenuAnchor } from "@/shared/ui/CatalogueDimensionFilters";

/**
 * D-734 (Hermann, 02/01/2027) — fenêtres de filtre des catalogues Mouvements et Séances : titre en question, « Effacer » propre au filtre
 * (visible seulement avec un choix), familles Matériel et Spécialité en bandes (une seule dépliée ; à l'ouverture, celle qui contient un
 * choix, sinon la première), bouton « Voir les N … » qui ferme la fenêtre. Comportement seulement ; le rendu se vérifie sur iPhone.
 */

const ANCHOR: MenuAnchor = { top: 200, bottom: 234, centerX: 120, scroll: null, bounds: { top: 160, bottom: 1240 } };
const hidden = { includeHiddenElements: true } as const;
const tDimensions = strings.screens.catalogueContext.dimensions;

const EQUIPMENT: readonly DimensionMenuGroup[] = EQUIPMENT_GROUPS.map((group) => ({
  id: group.id,
  label: group.label,
  options: group.values.map((value) => ({ id: value.id, label: value.label, count: 1 })),
}));

function Harness({ initial, onDismiss }: { readonly initial: ReadonlySet<string>; readonly onDismiss: () => void }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(initial);
  return (
    <DimensionMenu
      anchor={ANCHOR}
      title={dimensionQuestion("equipment", "movements", tDimensions)}
      groups={EQUIPMENT}
      selected={selected}
      onToggle={(id) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelected(next);
      }}
      footerLabel={null}
      footerAction={null}
      clearAction={selected.size === 0 ? null : { label: tDimensions.clearFilter, onPress: () => setSelected(new Set()) }}
      resultButton={{ label: `Voir les ${selected.size + 3} mouvements`, onPress: onDismiss }}
      bands={dimensionBands("equipment")!}
      onDismiss={onDismiss}
      testID="menu"
    />
  );
}

const expanded = () =>
  EQUIPMENT.filter((group) => screen.queryByTestId(`menu-band-${group.id}-options`, hidden) !== null).map((group) => group.id);
const press = (testID: string) =>
  act(() => {
    fireEvent.press(screen.getByTestId(testID, hidden));
  });

describe("Fenêtres de filtre des catalogues (D-734)", () => {
  // Compléments du 02/01/2027 : Famille gestuelle et Format ont leur question ; Zones en bandes (registre D-734).
  it("titres en question, Familles gestuelles et Format compris ; bandes de Matériel, Spécialité et Zones", () => {
    expect(dimensionQuestion("equipment", "sessions", tDimensions)).toBe("Avec quoi t'entraînes-tu ?");
    expect(dimensionQuestion("bodyZones", "movements", tDimensions)).toBe("Que veux-tu travailler ?");
    expect(dimensionQuestion("categories", "sessions", tDimensions)).toBe("Quel type de séance ?");
    expect(dimensionQuestion("categories", "movements", tDimensions)).toBe("Quel type de mouvement ?");
    expect(dimensionQuestion("specialties", "movements", tDimensions)).toBe("Vers quoi veux-tu progresser ?");
    expect(dimensionQuestion("gesturalFamilies", "movements", tDimensions)).toBe("Quels mouvements veux-tu faire ?");
    expect(dimensionQuestion("formats", "sessions", tDimensions)).toBe("Quel format te tente ?");
    expect(Object.keys(dimensionBands("bodyZones")!)).toEqual(["haut", "tronc", "bas"]);
    expect(Object.keys(dimensionBands("specialties")!)).toEqual(["force", "conditionnement", "sante", "endurance", "opposition"]);
    expect(dimensionBands("categories")).toBeUndefined();
  });

  it("sans choix : première bande dépliée, « Effacer » caché ; une seule bande dépliée à la fois", () => {
    render(<Harness initial={new Set()} onDismiss={jest.fn()} />);
    expect(screen.getByTestId("menu-title", hidden)).toHaveTextContent("Avec quoi t'entraînes-tu ?");
    expect(screen.queryByTestId("menu-clear", hidden)).toBeNull();
    expect(expanded()).toEqual(["sans-materiel"]);
    expect(screen.getByTestId("menu-band-poids-libres-summary", hidden)).toHaveTextContent("Haltères · Kettlebell · Barre & Disques · Medecine ball / Sandbag · Traîneau (Sled)");
    press("menu-band-poids-libres-toggle");
    expect(expanded()).toEqual(["poids-libres"]);
    expect(screen.getByTestId("menu-band-poids-libres-toggle", hidden).props.accessibilityState).toMatchObject({ expanded: true });
    press("menu-band-poids-libres-toggle");
    expect(expanded()).toEqual([]);
  });

  it("avec un choix : sa bande dépliée à l'ouverture, valeurs choisies en résumé ; « Effacer » vide ce filtre", () => {
    render(<Harness initial={new Set(["kettlebell"])} onDismiss={jest.fn()} />);
    expect(expanded()).toEqual(["poids-libres"]);
    expect(screen.getByTestId("menu-band-poids-libres-summary", hidden)).toHaveTextContent("Kettlebell");
    press("menu-option-halteres");
    expect(screen.getByTestId("menu-band-poids-libres-summary", hidden)).toHaveTextContent("Haltères · Kettlebell");
    expect(screen.getByTestId("menu-results", hidden)).toHaveTextContent("Voir les 5 mouvements");
    expect(screen.getByTestId("menu-clear", hidden)).toHaveTextContent("Effacer");
    press("menu-clear");
    expect(screen.queryByTestId("menu-clear", hidden)).toBeNull();
    expect(screen.getByTestId("menu-results", hidden)).toHaveTextContent("Voir les 3 mouvements");
    expect(screen.getByTestId("menu-band-poids-libres-summary", hidden)).toHaveTextContent("Haltères · Kettlebell · Barre & Disques · Medecine ball / Sandbag · Traîneau (Sled)");
  });

  it("le bouton « Voir les N … » ferme la fenêtre", () => {
    const onDismiss = jest.fn();
    render(<Harness initial={new Set()} onDismiss={onDismiss} />);
    press("menu-results");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("bande dépliée à l'ouverture : celle qui contient un choix, sinon la première ; familles sans visuel hors bandes", () => {
    const bands = dimensionBands("equipment")!;
    const withOthers = [...EQUIPMENT, { id: "autres", label: "", options: [{ id: "u1", label: "Mon matériel", count: 1 }] }];
    expect(initialExpandedBand(withOthers, new Set(), bands)).toBe("sans-materiel");
    expect(initialExpandedBand(withOthers, new Set(["elastique"]), bands)).toBe("elastiques-suspension");
    expect(initialExpandedBand(withOthers, new Set(["u1"]), bands)).toBe("sans-materiel");
    expect(initialExpandedBand(withOthers, new Set(), {})).toBeNull();
  });
});
