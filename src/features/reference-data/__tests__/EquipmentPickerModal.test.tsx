import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { EquipmentPickerModal } from "@/features/reference-data/EquipmentPickerModal";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";

/** Feuille Matériel (Hermann, 24/12/2026 : « utiliser le même type de modale que la zone corporelle »), choix facultatif. */
const item = (id: string, name: string) => ({ id, name, canonicalKey: id, isActive: true, createdAt: "t" });

async function renderModal(selectedIds: readonly string[], onConfirm = jest.fn()) {
  const service = { listEquipment: jest.fn(async () => [item("tapis", "Tapis"), item("banc", "Banc")]), isEquipmentUsed: jest.fn(async () => false) } as unknown as ReferentialService;
  render(
    <ReferentialServiceContext.Provider value={service}>
      <EquipmentPickerModal selectedIds={selectedIds} onConfirm={onConfirm} onClose={jest.fn()} />
    </ReferentialServiceContext.Provider>,
  );
  await act(async () => undefined);
  return onConfirm;
}

describe("EquipmentPickerModal", () => {
  it("choix multiple appliqué à la validation", async () => {
    const onConfirm = await renderModal(["tapis"]);
    fireEvent.press(screen.getByTestId("equipment-selector-tag-banc"));
    fireEvent.press(screen.getByTestId("equipment-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["tapis", "banc"]);
  });

  it("aucun matériel : validation permise", async () => {
    const onConfirm = await renderModal(["tapis"]);
    fireEvent.press(screen.getByTestId("equipment-selector-tag-tapis"));
    fireEvent.press(screen.getByTestId("equipment-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith([]);
  });
});
