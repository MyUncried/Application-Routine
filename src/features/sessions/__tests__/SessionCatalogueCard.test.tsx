import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { StructureElement } from "@/domain/sessions/structure";
import { SessionCatalogueCard, sessionCatalogueCardAccessibilityLabel } from "@/features/sessions/SessionCatalogueCard";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { colors } from "@/shared/ui/tokens";

/** Carte du catalogue des séances (Hermann, 24/12/2026) : un ou deux mouvements, trois ou plus, sans photo, archivée. */
let sequence = 0;
const exercise = (name: string, overrides: Partial<Activity> = {}, photo = true): Activity => {
  const asset: MediaAsset = { id: `p-${name}`, uri: `kodjo-media/${name}.webp`, createdAt: "t", kind: "PHOTO" };
  return {
    id: `ex-${++sequence}`, type: "EXERCISE", structuralPosition: "BEFORE_TOUR", position: 0, name, sourceMovementId: `mov-${name}`,
    executionParameters: durationParameters(20), postActivityRecoverySeconds: null, instruction: null, bodyZoneIds: [], categoryId: null,
    media: photo ? [{ id: `l-${name}`, activityId: "a", assetId: asset.id, position: 0, asset }] : [], ...overrides,
  };
};
const references = { zoneNames: new Map([["cuisses", "Cuisses"], ["tronc", "Tronc"]]), equipmentNames: new Map([["mov-M1", ["Tapis"]], ["mov-M2", ["Tapis", "Banc"]]]) };
const project = (elements: readonly StructureElement<Activity>[], overrides: Partial<CatalogueSessionRecord> = {}) =>
  projectSessionForCatalogue(
    { id: "s", name: "Séance", color: "#F7D154", labelId: null, status: "ACTIVE", archivedAt: null, updatedAt: "t", structure: { elements, stopPoints: [] }, ...overrides },
    new Map(),
    references,
  );
const flat = (exercises: readonly Activity[], overrides: Partial<CatalogueSessionRecord> = {}) =>
  project(exercises.map((value) => ({ kind: "EXERCISE" as const, exercise: value })), overrides);
const circuit = (key: string | null, repeatCount: number, exercises: readonly Activity[], nature = "TOURS") =>
  ({ kind: "CIRCUIT", circuit: { id: `c-${++sequence}`, repeatCount, nature, exercises, ...(key ? { format: { key, settings: {} } } : {}) } }) as unknown as StructureElement<Activity>;
const many = (count: number) => Array.from({ length: count }, (_, index) => exercise(`M${index + 1}`));
const cells = () => screen.queryAllByTestId(/^session-card-s-photo-cell-\d$/);

describe("un ou deux mouvements", () => {
  it("deux mouvements : photos à gauche, « nom (volume) » à droite, format sur chaque photo", () => {
    render(<SessionCatalogueCard projection={project([circuit("TABATA", 8, [exercise("M1")]), { kind: "EXERCISE", exercise: exercise("M2") }])} />);
    expect(cells()).toHaveLength(2);
    const column = within(screen.getByTestId("session-card-s-movements"));
    expect(column.getByText("M1 (8 × 20″)")).toBeTruthy();
    expect(column.getByText("M2 (1 × 20″)")).toBeTruthy();
    expect(screen.getByTestId("session-card-s-photo-0-format")).toHaveTextContent("Tabata");
    expect(screen.getByTestId("session-card-s-photo-1-format")).toHaveTextContent("Libre");
    // Hermann, 24/12/2026 : étiquette dans la teinte foncée du format, transparente (70 %) ; libre en brun-taupe.
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-0-format-badge").props.style).backgroundColor).toBe("#B03636B3");
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-1-format-badge").props.style).backgroundColor).toBe("#7A5C45B3");
  });

  it("un seul mouvement : nom puis volume sur la ligne suivante", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1", { executionParameters: repetitionParameters(10, 3) })])} />);
    expect(within(screen.getByTestId("session-card-s-movements")).getByText("M1")).toBeTruthy();
    expect(screen.getByTestId("session-card-s-volume")).toHaveTextContent("3 × 10 répétitions");
  });
});

describe("trois mouvements ou plus", () => {
  it("quatre mouvements : quatre photos, chacune avec son format, aucun « +N » ; noms sur deux lignes au plus", () => {
    render(<SessionCatalogueCard projection={flat(many(4))} />);
    expect(cells()).toHaveLength(4);
    expect(screen.getByTestId("session-card-s-photo-3-format")).toBeTruthy();
    expect(screen.queryByTestId("session-card-s-overflow")).toBeNull();
    expect(screen.getByTestId("session-card-s-movements")).toHaveTextContent("M1 • M2 • M3 • M4");
    expect(screen.getByTestId("session-card-s-movements").props.numberOfLines).toBe(2);
  });

  it.each([[5, "+2"], [7, "+4"]])("%i mouvements : trois photos et « %s »", (count, label) => {
    render(<SessionCatalogueCard projection={flat(many(count as number))} />);
    expect(cells()).toHaveLength(4);
    expect(screen.getByTestId("session-card-s-overflow")).toHaveTextContent(label as string);
    expect(screen.queryByTestId("session-card-s-photo-3-format")).toBeNull();
  });

  it("un mouvement répété compte une fois ; un mouvement sans photo reste dans les noms", () => {
    render(<SessionCatalogueCard projection={flat([...many(3), exercise("M1"), exercise("Nu", {}, false)])} />);
    expect(cells()).toHaveLength(3);
    expect(screen.getByTestId("session-card-s-movements")).toHaveTextContent("M1 • M2 • M3 • Nu");
  });
});

describe("photos absentes", () => {
  it("illustration du format, sinon Libre", () => {
    const view = render(<SessionCatalogueCard projection={project([circuit("EMOM", 3, [exercise("Nu", {}, false)])])} />);
    expect(screen.getByTestId("session-card-s-format-EMOM")).toBeTruthy();
    view.rerender(<SessionCatalogueCard projection={flat([exercise("Nu", {}, false)])} />);
    expect(screen.getByTestId("session-card-s-format-FREE")).toBeTruthy();
  });

  it("photo illisible : traitée comme absente", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    act(() => {
      fireEvent(screen.getByTestId("session-card-s-photo-0"), "error", { nativeEvent: { error: "introuvable" } });
    });
    expect(screen.getByTestId("session-card-s-format-FREE")).toBeTruthy();
  });
});

/** Texte brut de la ligne basse, durée (texte imbriqué en gras) comprise. */
function detailsText(): string {
  const flat = (node: unknown): string =>
    typeof node === "string" ? node : Array.isArray(node) ? node.map(flat).join("") : node !== null && typeof node === "object" && "props" in node ? flat((node as { props: { children?: unknown } }).props.children) : "";
  return flat(screen.getByTestId("session-card-s-details-text").props.children);
}

describe("ligne basse et Démarrer", () => {
  it("durée • zones • matériel, sans doublon ; Démarrer ne se confond pas avec l'ouverture", () => {
    const onStart = jest.fn();
    const onOpen = jest.fn();
    render(<SessionCatalogueCard projection={flat([exercise("M1", { bodyZoneIds: ["cuisses"] }), exercise("M2", { bodyZoneIds: ["cuisses", "tronc"] })])} onStart={onStart} onOpen={onOpen} />);
    expect(detailsText()).toMatch(/ {2}• {2}Cuisses, Tronc {2}• {2}Tapis, Banc$/);
    // Hermann, 24/12/2026 : la durée, seule, en gras.
    expect(screen.getByTestId("session-card-s-duration")).toHaveStyle({ fontWeight: "700" });
    fireEvent.press(screen.getByTestId("session-card-s-start"));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("aucun matériel : « Sans matériel » ; aucune zone : rien entre les deux", () => {
    const projection = flat([exercise("M3")]);
    render(<SessionCatalogueCard projection={projection} />);
    expect(detailsText().split("  •  ")).toHaveLength(2);
    expect(sessionCatalogueCardAccessibilityLabel(projection)).toContain("Sans matériel");
  });

  it("archivée : fond gris, sans Démarrer", () => {
    render(<SessionCatalogueCard projection={flat(many(1), { status: "ARCHIVED" })} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s").props.style).backgroundColor).toBe(colors.surface);
    expect(screen.queryByTestId("session-card-s-start")).toBeNull();
  });
});

describe("volumes et formats (projection)", () => {
  const volumes = (elements: readonly StructureElement<Activity>[]) => project(elements).movements!.map(({ name, volume, format }) => [name, volume, format]);
  it("tours d'un Circuit et passages d'un Cycle ; AMRAP : prescription seule ; mouvement repris : volumes réunis", () => {
    expect(volumes([circuit("AMRAP", 1, [exercise("M1")])])).toEqual([["M1", "20″", "AMRAP"]]);
    expect(volumes([circuit(null, 3, [exercise("M1")]), { kind: "EXERCISE", exercise: exercise("M1") }])).toEqual([["M1", "3 × 20″ + 1 × 20″", "FREE"]]);
    const cycle = { kind: "CYCLE", cycle: { id: "cy", repeatCount: 2, members: [circuit(null, 3, [exercise("M2")])] } } as unknown as StructureElement<Activity>;
    expect(volumes([cycle])).toEqual([["M2", "6 × 20″", "FREE"]]);
  });
});
