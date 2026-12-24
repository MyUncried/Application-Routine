import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "@jest/globals";

/**
 * PRE-4 (story 1.1, AC25, NFR-11, NFR-13, AD-11) — rien hors périmètre :
 * garde-fous zéro `ScrollView` iOS présents, jetons inchangés depuis le code
 * de départ (`d07a3817`), identifiants historiques non renommés. Les trois
 * contrôles (`npm test`, `npx tsc --noEmit`, `npm run lint`) restent la
 * preuve d'ensemble.
 */

const ROOT = join(__dirname, "..", "..", "..", "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8").replace(/\r/g, "");

/**
 * Empreinte LF de `src/shared/ui/tokens.ts` au commit `d07a3817` (code de départ) :
 * `b4ae92b6b2c06965e818e6fe89f973ffb5cdff7787cb3b241ac184f11ecf93be`. Mise à jour par la recette PRE-8
 * A/B (arbitrage de Hermann du 27/10/2026 : marge standard centralisée `layout.screenGutter` et jetons
 * du Catalogue des Mouvements, documentés au chapitre 12) — modification autorisée, la garde reste
 * active contre toute modification ultérieure non autorisée. Empreinte après B.9 : `2ed5cdbc…9e42` ;
 * mise à jour par B.10 (recette du 27/10, r9-a02 : `type.screenHeaderTitle`, Medium 17, chapitre 12) :
 * `5d8a7e03…ec54` ; puis par la correction UX « clavier » du 27/10 (`movementEditableSurface`) :
 * `6358eb15…d86c` ; puis par le bouton de lecture vidéo (`mediaPlaySurface`, `mediaPlayBorder`) :
 * `8e16c394…7c2c` ; puis par la surface éditable à 90 % (recette du 27/10) : `1af9bf37…bdd1` ; puis par les jetons des
 * catalogues, du bandeau commun et du badge « New » (D-501, D-509, D-510, 06/11/2026, chapitre 12) : `8f0da6c8…75d2` ; puis par
 * D-501 révisée et `switchTrackOff` (recette du 07/11 au soir, décisions de Hermann du 08/11/2026, chapitre 12) : `53bf02bf…ff16` ;
 * puis par `borderWidths.exerciseCard` (0,5) et `borderWidths.exerciseCardSessionLevel` (0,75) — Hermann, 08/11/2026 au soir :
 * « Centralise la valeur dans une constante de thème » (liseré de la carte d'exercice directement dans la Séance ; ch07, ch12) ;
 * puis par la grille du catalogue des Mouvements à quatre colonnes (décisions de Hermann du 16/11/2026, CE-MVT-03, chapitre 12) :
 * `colors.movementGridCardName`, `colors.movementGridRail`, `type.movementGridCardName` ;
 * puis, ajouts seuls, par l'Agenda (D-599, 24/11/2026 : `agenda*Frame`, `agenda*Bar`, `agendaIcon*`), la mosaïque des Séances (D-600,
 * 25/11/2026 : `sessionMosaicCounter*`), les modales de paramètres (recette du 28/11/2026 : `type.parametersText`,
 * `dimensions.parametersSheet`), les en-têtes de Circuit et de Cycle (D-638, D-640, 02/12/2026 : `type.containerCount`,
 * `circuitDurationMuted`, `cycleDurationMuted`) et les cartes de l'Historique et de l'Agenda (23/12/2026 : `agendaCardDetail`,
 * `agendaParcoursRail`, `historyDaySelected`) : `814fde0b…edc9` → `ffea67f9…1142`.
 */
const TOKENS_BASELINE_SHA256 = "ffea67f96929a03553f8fc5eca2b0ca555ab139d2d21a12b267fc4dfd0651142";

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? sources(path) : /\.(ts|tsx)$/.test(entry) ? [path] : [];
  });
}

describe("PRE4-1.1/AC25 — trois contrôles verts, rien hors périmètre", () => {
  it("les garde-fous zéro ScrollView iOS existent toujours", () => {
    for (const file of [
      "src/features/sessions/__tests__/DurationWheelPicker.test.tsx",
      "src/features/sessions/__tests__/NumberWheelPicker.test.tsx",
    ]) {
      expect({ file, guarded: read(file).includes("expect(UNSAFE_root.findAllByType(ScrollView)).toHaveLength(0);") }).toEqual({
        file,
        guarded: true,
      });
    }
  });

  it("aucun jeton de src/shared/ui/tokens.ts n'est modifié (empreinte du code de départ)", () => {
    expect(createHash("sha256").update(read("src/shared/ui/tokens.ts")).digest("hex")).toBe(TOKENS_BASELINE_SHA256);
  });

  it("aucun identifiant historique n'est renommé (ActivityDefinition, *ACTIVITY*, IN_TOUR, tour_id, tour*)", () => {
    const code = sources(join(ROOT, "src")).map((path) => readFileSync(path, "utf8")).join("\n");
    for (const identifier of [
      /\bActivityDefinition\b/,
      /\bDEFAULT_ACTIVITY_TYPE\b/,
      /\bACTIVITY_ROW_COLUMNS\b/,
      /\bIN_TOUR\b/,
      /\btour_id\b/,
      /\btourRepeatCount\b/,
    ]) {
      expect({ identifier: String(identifier), present: identifier.test(code) }).toEqual({
        identifier: String(identifier),
        present: true,
      });
    }
  });
});
