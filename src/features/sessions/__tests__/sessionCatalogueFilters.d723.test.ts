import { describe, expect, it } from "@jest/globals";

import { catalogueFormatColor, catalogueFormatLabelBackground, darkenedColor } from "@/features/sessions/catalogueFormatColors";
import { sessionOptionCounts, sessionResultCount, withSessionDimension } from "@/features/sessions/sessionCatalogueContext";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";

/**
 * D-723 (DSF carte § 2 et § 3, demande de Hermann du 27/12/2026) — dimensions Spécialité, Format et Matériel ajoutées au filtre
 * existant des Séances (OU dans la dimension, ET entre les dimensions) ; chiffres des options ; couleurs des formats (arbitrage D).
 */
const session = (id: string, values: Partial<SessionCatalogueProjection>): SessionCatalogueProjection =>
  ({
    id,
    name: id,
    status: "ACTIVE",
    categories: [],
    tree: [],
    bodyZoneIds: [],
    labelId: null,
    format: "FREE",
    movements: [],
    ...values,
  }) as unknown as SessionCatalogueProjection;
const movement = (format: string) => ({ key: `m-${format}`, name: format, volume: null, image: null, format });

const SESSIONS = [
  session("yoga", { specialtyIds: ["yoga"], equipmentIds: ["tapis"], movements: [movement("FREE")] as never }),
  session("hyrox", { specialtyIds: ["hyrox", "cross-training"], equipmentIds: ["ergometre"], movements: [movement("EMOM"), movement("TABATA")] as never }),
  session("mixte", { specialtyIds: ["cross-training"], equipmentIds: ["tapis", "kettlebell"], movements: [movement("TABATA")] as never }),
  session("archivee", { status: "ARCHIVED", specialtyIds: ["yoga"] } as never),
];
const filtered = (filters: SessionCatalogueFilters) => SESSIONS.filter((item) => matchesSessionFilters(item, filters)).map((item) => item.id);

describe("dimensions des Séances", () => {
  it("Spécialité (calculées ou figées), Format des mouvements, Matériel : OU dans la dimension, ET entre les dimensions", () => {
    expect(filtered({ ...EMPTY_SESSION_FILTERS, specialtyIds: new Set(["cross-training"]) })).toEqual(["hyrox", "mixte"]);
    expect(filtered({ ...EMPTY_SESSION_FILTERS, specialtyIds: new Set(["yoga", "hyrox"]) })).toEqual(["yoga", "hyrox"]);
    expect(filtered({ ...EMPTY_SESSION_FILTERS, movementFormats: new Set(["TABATA"]) })).toEqual(["hyrox", "mixte"]);
    expect(filtered({ ...EMPTY_SESSION_FILTERS, movementFormats: new Set(["TABATA"]), equipmentIds: new Set(["tapis"]) })).toEqual(["mixte"]);
    expect(filtered({ ...EMPTY_SESSION_FILTERS, statuses: new Set(["ARCHIVED"]), specialtyIds: new Set(["yoga"]) })).toEqual(["archivee"]);
  });

  it("chiffres des options : les autres dimensions appliquées ; total de la liste avec la recherche", () => {
    const filters = withSessionDimension(EMPTY_SESSION_FILTERS, "equipment", new Set(["tapis"]));
    expect([...sessionOptionCounts(SESSIONS, "", filters, "formats", ["TABATA", "EMOM", "FREE", "AMRAP"])]).toEqual([
      ["TABATA", 1],
      ["EMOM", 0],
      ["FREE", 1],
      ["AMRAP", 0],
    ]);
    expect(sessionResultCount(SESSIONS, "", filters)).toBe(2);
    // Comptage par facettes (Hermann, 27/12/2026, à la question « Faut-il que chaque pastille affiche toujours ses propres séances […]
    // dans toutes les familles des trois catalogues ? » : « oui ») : TABATA coché (hyrox, mixte) ; FREE garde sa séance (yoga) → 1 ;
    // AMRAP 0. [Union avec les options cochées (FREE 3, AMRAP 2) — remplacé le 27/12/2026.]
    const tabata = withSessionDimension(EMPTY_SESSION_FILTERS, "formats", new Set(["TABATA"]));
    expect([...sessionOptionCounts(SESSIONS, "", tabata, "formats", ["TABATA", "FREE", "AMRAP"])]).toEqual([["TABATA", 2], ["FREE", 1], ["AMRAP", 0]]);
    expect(sessionResultCount(SESSIONS, "mix", filters)).toBe(1);
    // Options cochées : chacune son propre compteur, même règle que les non cochées. TABATA + FREE cochés (total 3) : TABATA 2, FREE 1 ;
    // AMRAP 0 ; avec Matériel = tapis : TABATA 1 (mixte). [« Contribution propre » de l'option cochée (point 8) — remplacé le 27/12/2026
    // par la même règle pour toutes les options.]
    const both = withSessionDimension(EMPTY_SESSION_FILTERS, "formats", new Set(["TABATA", "FREE"]));
    expect(sessionResultCount(SESSIONS, "", both)).toBe(3);
    expect([...sessionOptionCounts(SESSIONS, "", both, "formats", ["TABATA", "FREE", "AMRAP"])]).toEqual([["TABATA", 2], ["FREE", 1], ["AMRAP", 0]]);
    const bothTapis = withSessionDimension(both, "equipment", new Set(["tapis"]));
    expect(sessionOptionCounts(SESSIONS, "", bothTapis, "formats", ["TABATA"]).get("TABATA")).toBe(1);
  });

  it("Hyrox coché : Musculation 0 grisée, Yoga 10, Cross-training 18, Hyrox 4 ; total réel 4 ; un filtre d'une autre famille fait varier", () => {
    // Données équivalentes à la capture de Hermann (27/12/2026) : 10 séances Yoga, 14 Cross-training seul, 4 Hyrox + Cross-training.
    const many = [
      ...Array.from({ length: 10 }, (_, index) => session(`yoga-${index}`, { specialtyIds: ["yoga"], equipmentIds: index < 3 ? ["tapis"] : [] })),
      ...Array.from({ length: 14 }, (_, index) => session(`cross-${index}`, { specialtyIds: ["cross-training"], equipmentIds: index < 5 ? ["tapis"] : [] })),
      ...Array.from({ length: 4 }, (_, index) => session(`hyrox-${index}`, { specialtyIds: ["hyrox", "cross-training"], equipmentIds: index < 1 ? ["tapis"] : [] })),
    ];
    const ids = ["musculation", "yoga", "cross-training", "hyrox"];
    const hyrox = withSessionDimension(EMPTY_SESSION_FILTERS, "specialties", new Set(["hyrox"]));
    expect(sessionResultCount(many, "", hyrox)).toBe(4);
    expect([...sessionOptionCounts(many, "", hyrox, "specialties", ids)]).toEqual([["musculation", 0], ["yoga", 10], ["cross-training", 18], ["hyrox", 4]]);
    // Matériel = tapis (autre famille) : Yoga 3, Cross-training 5 + 1, Hyrox 1 ; Musculation reste 0.
    const tapis = withSessionDimension(hyrox, "equipment", new Set(["tapis"]));
    expect([...sessionOptionCounts(many, "", tapis, "specialties", ids)]).toEqual([["musculation", 0], ["yoga", 3], ["cross-training", 6], ["hyrox", 1]]);
    expect(sessionResultCount(many, "", tapis)).toBe(1);
  });
});

describe("couleurs des formats (arbitrage D)", () => {
  it("Tabata #E32626 et EMOM #308EDA pleins ; les autres foncés de 28 %, opacité 0,88", () => {
    expect(catalogueFormatColor("TABATA")).toBe("#E32626");
    expect(catalogueFormatLabelBackground("EMOM")).toBe("#308EDA");
    expect(darkenedColor("#7A5C45", 0.28)).toBe("#584232");
    expect(catalogueFormatLabelBackground("FREE")).toBe("#584232E0");
    expect(catalogueFormatLabelBackground("AMRAP")).toMatch(/^#[0-9A-F]{6}E0$/);
  });
});
