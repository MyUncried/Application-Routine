import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SpecialtyPickerModal } from "@/features/reference-data/SpecialtyPickerModal";

/**
 * Hermann, 27/12/2026 : « Oui, limiter à trois. […] Quand trois sont cochées, les autres sont grisées, avec une ligne grise
 * « 3 spécialités au plus » ; décocher en libère une. » Jest ne prouve pas le rendu sur iPhone (gris, emplacement de la ligne).
 */
async function renderSheet(selectedIds: readonly string[], onConfirm = jest.fn()) {
  render(
    <ReferentialServiceContext.Provider value={{} as unknown as ReferentialService}>
      <SpecialtyPickerModal selectedIds={selectedIds} onConfirm={onConfirm} onClose={jest.fn()} />
    </ReferentialServiceContext.Provider>,
  );
  await act(async () => undefined);
  return onConfirm;
}

const tag = (id: string) => screen.getByTestId(`specialty-selector-tag-${id}`);
const isDisabled = (id: string) => tag(id).props.accessibilityState?.disabled === true;
const isChecked = (id: string) => tag(id).props.accessibilityState?.checked === true;

describe("Feuille Spécialité — trois au plus (27/12/2026)", () => {
  it("à trois cochées : les autres sont grisées et ne se cochent plus ; ligne grise « 3 spécialités au plus »", async () => {
    const onConfirm = await renderSheet(["yoga", "pilates"]);
    expect(screen.queryByTestId("specialty-picker-limit-notice")).toBeNull();
    expect(isDisabled("hyrox")).toBe(false);
    fireEvent.press(tag("hyrox"));
    expect(screen.getByTestId("specialty-picker-limit-notice")).toBeTruthy();
    expect(screen.getByText("3 spécialités au plus")).toBeTruthy();
    expect(isDisabled("fitness")).toBe(true);
    expect(isDisabled("musculation")).toBe(true);
    // Les cochées restent décochables.
    expect(isDisabled("yoga")).toBe(false);
    fireEvent.press(tag("fitness"));
    expect(isChecked("fitness")).toBe(false);
    fireEvent.press(screen.getByTestId("specialty-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["yoga", "pilates", "hyrox"]);
  });

  it("décocher en libère une : plus de grisé ni de ligne", async () => {
    await renderSheet(["yoga", "pilates", "hyrox"]);
    expect(isDisabled("fitness")).toBe(true);
    fireEvent.press(tag("pilates"));
    expect(screen.queryByTestId("specialty-picker-limit-notice")).toBeNull();
    expect(isDisabled("fitness")).toBe(false);
    fireEvent.press(tag("fitness"));
    expect(isChecked("fitness")).toBe(true);
  });

  it("fiche enregistrée au-delà de trois : rien n'est tronqué ; grisé tant qu'il en reste trois ou plus", async () => {
    const onConfirm = await renderSheet(["yoga", "pilates", "hyrox", "fitness", "cyclisme"]);
    for (const id of ["yoga", "pilates", "hyrox", "fitness", "cyclisme"]) expect(isChecked(id)).toBe(true);
    expect(screen.getByTestId("specialty-picker-limit-notice")).toBeTruthy();
    expect(isDisabled("musculation")).toBe(true);
    fireEvent.press(tag("cyclisme"));
    fireEvent.press(tag("fitness"));
    // Trois : toujours grisé.
    expect(isDisabled("musculation")).toBe(true);
    fireEvent.press(tag("hyrox"));
    expect(isDisabled("musculation")).toBe(false);
    expect(screen.queryByTestId("specialty-picker-limit-notice")).toBeNull();
    fireEvent.press(screen.getByTestId("specialty-picker-confirm"));
    expect(onConfirm).toHaveBeenCalledWith(["yoga", "pilates"]);
  });
});
