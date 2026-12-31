import { describe, expect, it } from "@jest/globals";

import { formatModelTint } from "@/features/sessions/FormatsWindow";
import { FORMAT_DARKENING, FORMAT_NAME_MIN_CONTRAST, catalogueFormatColor, contrastRatio, darkenedColor, readableFormatColor } from "@/features/sessions/catalogueFormatColors";
import type { CatalogueMovementFormat } from "@/features/sessions/sessionCatalogueProjection";

// Hermann, 31/12/2026 (registre D-730) : nom du format sur les étiquettes de la carte, couleur du format foncée par pas de 0,02 jusqu'à
// un contraste de 4,5:1 sur le cadre #ECEEF2.
const FRAME = "#ECEEF2";
const FORMATS: readonly CatalogueMovementFormat[] = ["TABATA", "EMOM", "HIIT", "AMRAP", "DEATH_BY", "FOR_TIME", "INTERVALS_30_30", "STRENGTH", "PROGRESSION", "UNTIL_FAILURE", "SUPERSET"];

describe("readableFormatColor", () => {
  it("Tabata #D12323, EMOM #256FAA, HIIT #5F712E", () => {
    expect(readableFormatColor("TABATA", FRAME)).toBe("#D12323");
    expect(readableFormatColor("EMOM", FRAME)).toBe("#256FAA");
    expect(readableFormatColor("HIIT", FRAME)).toBe("#5F712E");
  });

  it("autres formats : couleur inchangée (déjà lisible) ; toujours au moins 4,5:1, au premier pas qui l'atteint", () => {
    for (const format of FORMATS) {
      const color = readableFormatColor(format, FRAME);
      expect(contrastRatio(color, FRAME)).toBeGreaterThanOrEqual(FORMAT_NAME_MIN_CONTRAST);
      if (!["TABATA", "EMOM", "HIIT", "AMRAP"].includes(format)) expect(color).toBe(catalogueFormatColor(format));
    }
  });

  it("contraste WCAG : noir sur blanc 21, une couleur sur elle-même 1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ECEEF2", "#ECEEF2")).toBe(1);
    expect(darkenedColor(formatModelTint("HIIT").dark, FORMAT_DARKENING)).toBe(catalogueFormatColor("HIIT"));
  });
});
