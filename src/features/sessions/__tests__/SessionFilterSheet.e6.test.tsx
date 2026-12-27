import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import { StyleSheet } from "react-native";

import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import type { Label } from "@/domain/labels/Label";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CATALOGUE_FORMATS } from "@/features/catalogue/catalogueDimensionMenus";
import { catalogueFormatColor } from "@/features/sessions/catalogueFormatColors";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { SessionFilterSheet } from "@/features/sessions/SessionFilterSheet";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

/**
 * PRE-8 (epic E, story E.6) — panneau de filtres des Séances (spécification du 27/10 §6, Figma
 * `4168:11149`) : sections et ordre, ouverture dynamique, ✓ / ✕, Réinitialiser en pied, Format (Q-E5).
 */

const categories = [
  { id: "mobilite", name: "Mobilité", color: "#2E9B62", isActive: true },
  { id: "ancienne", name: "Ancienne", color: "#8E8E93", isActive: false },
] as unknown as Category[];
const zones = [{ id: "genoux", name: "Genoux", isActive: true, createdAt: "2026-01-01T00:00:00.000Z" }] as BodyZone[];
const labels = [{ id: "hyrox", name: "Hyrox", color: "#3B82F6", isActive: true }] as unknown as Label[];

function renderSheet(filters: SessionCatalogueFilters = EMPTY_SESSION_FILTERS) {
  const onApply = jest.fn();
  const onClose = jest.fn();
  const referentials = {
    listCategories: jest.fn(async () => categories),
    listBodyZones: jest.fn(async () => zones),
    listLabels: jest.fn(async () => labels),
  } as unknown as ReferentialService;
  render(
    <TestSafeAreaProvider>
      <ReferentialServiceContext.Provider value={referentials}>
        {/* Demande de Hermann du 04/11/2026 : la feuille des Catalogues est le contenu d'une feuille native iOS. */}
        <SessionFilterSheet native={{}} filters={filters} onApply={onApply} onClose={onClose} />
      </ReferentialServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  return { onApply, onClose };
}

async function flush() {
  await act(async () => {
    for (let index = 0; index < 4; index += 1) await Promise.resolve();
  });
}

const open = (section: string) => screen.getByTestId(`session-filter-section-${section}-toggle`).props.accessibilityState.expanded as boolean;

describe("PRE-8 E.6 — panneau de filtres des Séances", () => {
  it("cadre standard, sections dans l'ordre ; sans filtre, Statut seul visible, autres repliées", async () => {
    renderSheet();
    await flush();
    // [04/11/2026 — demande de Hermann (« Afficher en mode modale iOS […] Catalogue des séances : Filtres ») : feuille
    // native iOS, sans poignée dessinée. Poignée — remplacée.]
    expect(screen.queryByTestId("session-filter-handle")).toBeNull();
    expect(screen.getByTestId("session-filter-close")).toBeTruthy();
    expect(screen.getByTestId("session-filter-apply")).toBeTruthy();
    expect(screen.getByTestId("session-filter-header-divider")).toBeTruthy();
    const order = screen.getAllByTestId(/^session-filter-section-[A-Z_]+$/).map((node) => node.props.testID);
    expect(order).toEqual([
      "session-filter-section-STATUS",
      "session-filter-section-CATEGORIES",
      "session-filter-section-BODY_ZONES",
      "session-filter-section-LABELS",
      "session-filter-section-FORMAT",
    ]);
    expect(screen.getByTestId("session-filter-status-active")).toBeTruthy();
    expect(["CATEGORIES", "BODY_ZONES", "LABELS", "FORMAT"].map(open)).toEqual([false, false, false, false]);
    expect(screen.queryByTestId("session-filter-category-mobilite")).toBeNull();
  });

  it("à l'ouverture, les sections portant un filtre actif sont ouvertes ; le titre ouvre et ferme sa section", async () => {
    renderSheet({ ...EMPTY_SESSION_FILTERS, labelIds: new Set(["hyrox"]) });
    await flush();
    expect(open("LABELS")).toBe(true);
    expect(open("CATEGORIES")).toBe(false);
    fireEvent.press(screen.getByTestId("session-filter-section-CATEGORIES-toggle"));
    expect(open("CATEGORIES")).toBe(true);
    expect(screen.getByTestId("session-filter-category-mobilite")).toBeTruthy();
    // Catégories actives seulement.
    expect(screen.queryByTestId("session-filter-category-ancienne")).toBeNull();
  });

  it("✓ applique le brouillon avec les libellés ; ✕ ferme sans appliquer", async () => {
    const { onApply, onClose } = renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-status-archived"));
    fireEvent.press(screen.getByTestId("session-filter-section-BODY_ZONES-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-zone-genoux"));
    fireEvent.press(screen.getByTestId("session-filter-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [applied, appliedLabels] = onApply.mock.calls[0] as [SessionCatalogueFilters, readonly string[]];
    expect([...applied.statuses]).toEqual(["ARCHIVED"]);
    expect([...applied.bodyZoneIds]).toEqual(["genoux"]);
    expect(appliedLabels).toEqual(["Archivées", "Genoux"]);
  });

  it("Réinitialiser, fixé en pied hors défilement, vide le brouillon", async () => {
    const { onApply } = renderSheet({ ...EMPTY_SESSION_FILTERS, statuses: new Set(["ARCHIVED"]) });
    await flush();
    const footer = screen.getByTestId("session-filter-footer");
    expect(footer).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-filter-reset"));
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [applied] = onApply.mock.calls[0] as [SessionCatalogueFilters];
    expect(applied.statuses.size).toBe(0);
  });

  // Hermann, 27/12/2026 (« A » : « comme dans la feuille des Séances. Les 11 formats et Libre, HIIT compris, deviennent des pastilles au
  // titre coloré, et le filtre fonctionne réellement : une séance est retenue si un de ses mouvements est joué dans ce format. ») :
  // feuille du Journal et de la sélection de la Planification (ni `catalogue` ni `routines`). [Q-E5 : douze vignettes, Libre seul
  // sélectionnable — remplacé le 27/12/2026.]
  it("Format (Journal, Planification) : les 11 formats et Libre, HIIT compris, en puces au titre coloré, sans vignette ni Gainage · Mobilité", async () => {
    renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    const chips = screen.getAllByTestId(/^session-filter-format-[A-Z_0-9]+$/).map((node) => node.props.testID as string);
    expect(chips).toEqual(CATALOGUE_FORMATS.map((key) => `session-filter-format-${key}`));
    expect(chips).toContain("session-filter-format-HIIT");
    expect(screen.queryByTestId("session-filter-format-CORE_MOBILITY")).toBeNull();
    const images = (testID: string) => screen.getByTestId(testID).findAll((node) => typeof node.type === "string" && (node.props as { source?: unknown }).source !== undefined).length;
    expect(images("session-filter-section-FORMAT")).toBe(images("session-filter-section-FORMAT-toggle"));
    for (const key of CATALOGUE_FORMATS) {
      expect(screen.getByTestId(`session-filter-format-${key}`).props.accessibilityState).toEqual({ checked: false, disabled: false });
      // Hermann, 27/12/2026 : « mettre les textes des pastilles en noir, et ajouter un cercle plein de couleur à gauche de chaque texte ».
      expect(JSON.stringify(screen.getByTestId(`session-filter-format-${key}-label`).props.style)).not.toContain(catalogueFormatColor(key));
      expect(StyleSheet.flatten(screen.getByTestId(`session-filter-format-${key}-label`).props.style).color).toBe(colors.textPrimary);
      expect(StyleSheet.flatten(screen.getByTestId(`session-filter-format-${key}-dot`).props.style)).toMatchObject({ width: 12, height: 12, borderRadius: 6, backgroundColor: catalogueFormatColor(key) });
    }
  });

  it("Format (Journal, Planification) : HIIT et EMOM choisis → formats des mouvements transmis, libellés au résumé dans l'ordre des puces", async () => {
    const { onApply } = renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-format-HIIT"));
    fireEvent.press(screen.getByTestId("session-filter-format-EMOM"));
    expect(screen.getByTestId("session-filter-format-HIIT").props.accessibilityState).toEqual({ checked: true, disabled: false });
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [applied, appliedLabels] = onApply.mock.calls[0] as [SessionCatalogueFilters, readonly string[]];
    expect(new Set(applied.movementFormats)).toEqual(new Set(["HIIT", "EMOM"]));
    expect(applied.formats.size).toBe(0);
    const order = CATALOGUE_FORMATS.filter((key) => key === "HIIT" || key === "EMOM");
    expect(appliedLabels).toEqual(order);
  });

  it("Étiquettes : pastilles de couleur, valeurs actives", async () => {
    renderSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-LABELS-toggle"));
    expect(screen.getByTestId("session-filter-label-hyrox")).toBeTruthy();
  });
});

// Hermann, 27/12/2026 : « dans la feuille de filtre il ne faut pas de vignette pour les formats, uniquement leur titre dans la pastille
// avec leur couleur ». [Arbitrage D : « grille des vignettes conservée » — remplacé le 27/12/2026.]
describe("Hermann, 27/12/2026 — Format de la feuille globale des Séances : puces au titre de la couleur du format, sans vignette", () => {
  function renderCatalogueSheet(countOf: (filters: SessionCatalogueFilters) => number = () => 0) {
    const onApply = jest.fn();
    const referentials = {
      listCategories: jest.fn(async () => categories),
      listBodyZones: jest.fn(async () => zones),
      listLabels: jest.fn(async () => labels),
    } as unknown as ReferentialService;
    const view = render(
      <TestSafeAreaProvider>
        <ReferentialServiceContext.Provider value={referentials}>
          <SessionFilterSheet native={{}} catalogue={{ countOf }} filters={EMPTY_SESSION_FILTERS} onApply={onApply} onClose={jest.fn()} />
        </ReferentialServiceContext.Provider>
      </TestSafeAreaProvider>,
    );
    return { onApply, view };
  }

  it("les 11 formats et Libre, HIIT compris, en puces portant leur titre ; aucune vignette ; texte à la couleur du format", async () => {
    const { view } = renderCatalogueSheet();
    await flush();
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    const chips = screen.getAllByTestId(/^session-filter-format-[A-Z_0-9]+$/).map((node) => node.props.testID as string);
    expect(chips).toEqual(CATALOGUE_FORMATS.map((key) => `session-filter-format-${key}`));
    expect(chips).toHaveLength(12);
    expect(chips).toContain("session-filter-format-HIIT");
    // Une seule puce HIIT : plus de puce à part.
    expect(screen.getAllByTestId("session-filter-format-HIIT")).toHaveLength(1);
    expect(screen.queryByTestId("session-filter-format-CORE_MOBILITY")).toBeNull();
    // Aucune image dans la section Format, hors chevron du titre (même nombre que la section Matériel, faite de puces seules).
    const images = (testID: string) => screen.getByTestId(testID).findAll((node) => typeof node.type === "string" && (node.props as { source?: unknown }).source !== undefined).length;
    fireEvent.press(screen.getByTestId("session-filter-section-EQUIPMENT-toggle"));
    expect(images("session-filter-section-FORMAT")).toBe(images("session-filter-section-EQUIPMENT"));
    expect(images("session-filter-section-FORMAT")).toBe(images("session-filter-section-FORMAT-toggle"));
    expect(images("session-filter-section-FORMAT-toggle")).toBeGreaterThan(0);
    expect(screen.getByText("HIIT")).toBeTruthy();
    expect(screen.getByText("Libre")).toBeTruthy();
    for (const key of CATALOGUE_FORMATS) {
      expect(StyleSheet.flatten(screen.getByTestId(`session-filter-format-${key}-label`).props.style).color).toBe(colors.textPrimary);
      expect(StyleSheet.flatten(screen.getByTestId(`session-filter-format-${key}-dot`).props.style).backgroundColor).toBe(catalogueFormatColor(key));
    }
    expect(view).toBeTruthy();
  });

  it("le filtre fonctionne : HIIT choisi → transmis en format des mouvements, compteur du pied à jour", async () => {
    const sessions = [
      { id: "h", status: "ACTIVE", labelId: null, categories: [], bodyZoneIds: [], format: "FREE", movements: [{ key: "m", name: "m", volume: null, image: null, format: "HIIT" }] },
      { id: "l", status: "ACTIVE", labelId: null, categories: [], bodyZoneIds: [], format: "FREE", movements: [{ key: "n", name: "n", volume: null, image: null, format: "FREE" }] },
    ] as unknown as SessionCatalogueProjection[];
    const countOf = (filters: SessionCatalogueFilters) => sessions.filter((session) => matchesSessionFilters(session, filters)).length;
    const { onApply } = renderCatalogueSheet(countOf);
    await flush();
    expect(screen.getByTestId("session-filter-count-footer-count").props.children).toBe("2 séances correspondantes");
    fireEvent.press(screen.getByTestId("session-filter-section-FORMAT-toggle"));
    fireEvent.press(screen.getByTestId("session-filter-format-HIIT"));
    expect(screen.getByTestId("session-filter-format-HIIT").props.accessibilityState).toEqual({ checked: true, disabled: false });
    expect(screen.getByTestId("session-filter-count-footer-count").props.children).toBe("1 séance correspondante");
    fireEvent.press(screen.getByTestId("session-filter-apply"));
    const [applied] = onApply.mock.calls[0] as [SessionCatalogueFilters];
    expect([...(applied.movementFormats ?? [])]).toEqual(["HIIT"]);
  });
});
