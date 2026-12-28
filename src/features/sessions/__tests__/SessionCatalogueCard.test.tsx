import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { durationParameters, repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { StructureElement } from "@/domain/sessions/structure";
import { SessionCatalogueCard, sessionCatalogueCardAccessibilityLabel } from "@/features/sessions/SessionCatalogueCard";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters } from "@/features/sessions/sessionCatalogueFilters";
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
    // D-723, arbitrage D (27/12/2026) : Tabata #E32626 plein ; Libre : brun-taupe foncé de 28 %, opacité 0,88 (E0).
    // [Teinte `dark` à 70 % (#B03636B3, #7A5C45B3) — remplacée.]
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-0-format-badge").props.style).backgroundColor).toBe("#E32626");
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-1-format-badge").props.style).backgroundColor).toBe("#584232E0");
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
  // D-723 (27/12/2026) : la durée passe dans la capsule de Démarrer (Semi Bold 12). Hermann, 28/12/2026 : « Ligne du bas : retirer
  // les zones corporelles. À gauche, la pastille de spécialité […], puis le matériel en gris 12 […]. À droite, le bouton Démarrer
  // avec durée inchangé. » [« zones • matériel » — remplacé le 28/12/2026.]
  it("matériel seul, sans doublon ni zones ; durée dans la capsule de Démarrer ; Démarrer ne se confond pas avec l'ouverture", () => {
    const onStart = jest.fn();
    const onOpen = jest.fn();
    const projection = flat([exercise("M1", { bodyZoneIds: ["cuisses"] }), exercise("M2", { bodyZoneIds: ["cuisses", "tronc"] })]);
    render(<SessionCatalogueCard projection={projection} onStart={onStart} onOpen={onOpen} />);
    expect(detailsText()).toBe("Tapis, Banc");
    expect(screen.queryByText(/Cuisses|Tronc/)).toBeNull();
    expect(sessionCatalogueCardAccessibilityLabel(projection)).not.toMatch(/Cuisses|Tronc/);
    const capsule = screen.getByTestId("session-card-s-duration-capsule");
    expect(within(capsule).getByTestId("session-card-s-duration")).toHaveStyle({ fontWeight: "600", fontSize: 12 });
    expect(within(capsule).getByTestId("session-card-s-start")).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-card-s-start"));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("aucun matériel : « Sans matériel » ; aucune zone : rien entre les deux", () => {
    const projection = flat([exercise("M3")]);
    render(<SessionCatalogueCard projection={projection} />);
    // D-723 : sans la durée, il ne reste que « Sans matériel ». [Deux parts « durée • matériel » — remplacé.]
    expect(detailsText()).toBe("Sans matériel");
    expect(screen.getByTestId("session-card-s-details-text").props.numberOfLines).toBe(1);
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

// D-722 § 6 / D-723 (Hermann, 27/12/2026) : pastille Spécialité de la carte — calcul à la lecture (moitié des mouvements, trois au plus),
// valeurs figées prioritaires, appui transmis à l'écran pour ouvrir le menu.
/**
 * Hermann, 27/12/2026 : « Catalogue séance : le voile n'est pas bien positionné par rapport à la pastille ». L'appui transmet le cadre
 * de la pastille mesuré dans la fenêtre (`measureInWindow`, simulé ici), seule source du trou du voile et de la pointe.
 */
const PILL_FRAME = { x: 250, y: 300, width: 110, height: 22 };
function measurePills() {
  jest.spyOn(View.prototype as unknown as { measureInWindow: () => void }, "measureInWindow").mockImplementation((...args: unknown[]) => {
    (args[0] as (x: number, y: number, width: number, height: number) => void)(PILL_FRAME.x, PILL_FRAME.y, PILL_FRAME.width, PILL_FRAME.height);
  });
}

describe("pastille Spécialité (D-723)", () => {
  const dimensions = (specialties: Readonly<Record<string, readonly string[]>>) => ({
    byMovement: new Map(Object.entries(specialties).map(([id, values]) => [id, { specialties: values, gesturalFamilies: [], equipment: [] }])),
    familyLabels: new Map<string, string>(),
  });
  const withSpecialties = (byMovement: Readonly<Record<string, readonly string[]>>, frozen?: readonly string[]) =>
    projectSessionForCatalogue(
      {
        id: "s", name: "Séance", color: "#F7D154", labelId: null, status: "ACTIVE", archivedAt: null, updatedAt: "t",
        structure: { elements: [exercise("A"), exercise("B"), exercise("C")].map((value) => ({ kind: "EXERCISE" as const, exercise: value })), stopPoints: [] },
      },
      new Map(),
      { ...references, movementDimensions: dimensions(byMovement), ...(frozen ? { frozenSpecialties: new Map([["s", frozen]]) } : {}) },
    );

  // Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. » Les
  // spécialités saisies entrent dans le calcul de la séance par la même source (`movementDimensionData`), donc dans la pastille et le filtre.
  it("mouvements personnels : spécialités saisies comptées dans le calcul ; pastille et filtre Spécialité des Séances", () => {
    const data = buildMovementDimensionData({
      classifications: new Map(),
      equipmentNames: new Map(),
      movementEquipment: new Map(),
      importedEquipment: new Map(),
      movementSpecialties: new Map([["mov-A", ["yoga"]], ["mov-B", ["yoga", "pilates"]]]),
    });
    const projection = projectSessionForCatalogue(
      {
        id: "s", name: "Séance", color: "#F7D154", labelId: null, status: "ACTIVE", archivedAt: null, updatedAt: "t",
        structure: { elements: [exercise("A"), exercise("B"), exercise("C")].map((value) => ({ kind: "EXERCISE" as const, exercise: value })), stopPoints: [] },
      },
      new Map(),
      { ...references, movementDimensions: data },
    );
    expect(projection.specialtyIds).toEqual(["yoga"]);
    render(<SessionCatalogueCard projection={projection} />);
    expect(screen.getByTestId("session-card-s-specialty-label")).toHaveTextContent("Yoga");
    expect(matchesSessionFilters(projection, { ...EMPTY_SESSION_FILTERS, specialtyIds: new Set(["yoga"]) })).toBe(true);
    expect(matchesSessionFilters(projection, { ...EMPTY_SESSION_FILTERS, specialtyIds: new Set(["pilates"]) })).toBe(false);
  });

  it("calculées : présentes dans au moins la moitié des mouvements ; principale la plus représentée ; « +N » ; appui transmis", () => {
    const projection = withSpecialties({ "mov-A": ["yoga", "pilates"], "mov-B": ["pilates", "yoga"], "mov-C": ["pilates", "musculation"] });
    expect(projection.specialtyIds).toEqual(["pilates", "yoga"]);
    expect(projection.specialtiesFrozen).toBe(false);
    const onEdit = jest.fn();
    measurePills();
    render(<SessionCatalogueCard projection={projection} onEditSpecialties={onEdit} />);
    expect(screen.getByTestId("session-card-s-specialty-label")).toHaveTextContent("Pilates +1");
    // Appui sur le libellé (élément intérieur) : le cadre transmis est celui de la pastille, pas celui du point touché.
    fireEvent.press(screen.getByTestId("session-card-s-specialty"), { nativeEvent: { pageX: 270, locationX: 4, pageY: 313, locationY: 3 } });
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith(PILL_FRAME);
    jest.restoreAllMocks();
  });

  it("figées : affichées telles quelles ; aucune spécialité : pastille « Sans spécialité » qui ouvre le même menu", () => {
    const frozen = withSpecialties({ "mov-A": ["yoga"] }, ["hyrox"]);
    expect(frozen.specialtyIds).toEqual(["hyrox"]);
    expect(frozen.specialtiesFrozen).toBe(true);
    const { unmount } = render(<SessionCatalogueCard projection={frozen} />);
    expect(screen.getByTestId("session-card-s-specialty-label")).toHaveTextContent("Hyrox");
    unmount();
    // Recette du 27/12/2026 (Hermann : « Mettre une pastille "sans spécialité" sur la carte. ») : même place, même gabarit ; l'appui
    // ouvre le menu des spécialités de la séance. [Aucune spécialité : pas de pastille — remplacé.]
    const onEdit = jest.fn();
    measurePills();
    const none = withSpecialties({ "mov-A": ["yoga"] });
    expect(none.specialtyIds).toEqual([]);
    render(<SessionCatalogueCard projection={none} onEditSpecialties={onEdit} />);
    expect(screen.getByTestId("session-card-s-specialty-label")).toHaveTextContent("Sans spécialité");
    expect(screen.getByTestId("session-card-s-specialty").props.accessibilityLabel).toBe("Sans spécialité");
    fireEvent.press(screen.getByTestId("session-card-s-specialty"));
    expect(onEdit).toHaveBeenCalledWith(PILL_FRAME);
    jest.restoreAllMocks();
  });

  // Hermann, 27/12/2026 : « assure toi que la pastille est sur une ligne, jamais sur deux ». D-723 § 1 : largeur du texte ; le nom
  // passe sur deux lignes, à 8 de la pastille. Place manquante : nom de la spécialité tronqué par « … », « +N » toujours visible.
  it.each([
    ["Calisthénie / Street workout", "calisthenie", "+2", ["calisthenie", "yoga", "pilates"]],
    ["Sport Santé / Senior", "sport-sante-senior", "+1", ["sport-sante-senior", "yoga"]],
  ])("pastille sur une ligne : « %s » tronquable, « +N » à part et visible ; nom sur deux lignes", (label, _id, more, frozen) => {
    const projection = withSpecialties({ "mov-A": ["yoga"] }, frozen);
    render(<SessionCatalogueCard projection={projection} />);
    expect(screen.getByTestId("session-card-s-specialty-label")).toHaveTextContent(`${label} ${more}`);
    const main = screen.getByTestId("session-card-s-specialty-label-main");
    expect(main.props.numberOfLines).toBe(1);
    expect(main.props.ellipsizeMode).toBe("tail");
    expect(StyleSheet.flatten(main.props.style).flexShrink).toBe(1);
    const suffix = screen.getByTestId("session-card-s-specialty-label-more");
    expect(suffix.props.children).toBe(` ${more}`);
    expect(suffix.props.numberOfLines).toBe(1);
    expect(StyleSheet.flatten(suffix.props.style).flexShrink).toBeUndefined();
  });
});

// Hermann, 28/12/2026 : « Carte de séance (SessionCard) et carte repliée : changement de présentation uniquement, comportements
// inchangés. » — pastille en bas à gauche puis matériel ; nom sur toute la largeur ; écarts de 8 ; marges 12 / 8 / 16 ; pastille 22,
// texte + 24.
describe("révision du 28/12/2026 (présentation)", () => {
  it("ligne du bas : pastille, puis matériel, puis Démarrer avec durée ; aucune zone", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1", { bodyZoneIds: ["cuisses"] })])} onStart={jest.fn()} />);
    const details = screen.getByTestId("session-card-s-details");
    const order = within(details).getAllByTestId(/^session-card-s-(specialty|details-text|duration-capsule)$/).map((node) => node.props.testID);
    expect(order).toEqual(["session-card-s-specialty", "session-card-s-details-text", "session-card-s-duration-capsule"]);
    expect(within(details).getByTestId("session-card-s-start")).toBeTruthy();
    expect(screen.queryByText(/Cuisses/)).toBeNull();
  });

  it("matériel : gris 12, une ligne, coupé en premier (base 0) ; pastille resserrable ensuite ; Démarrer jamais", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M2")])} onStart={jest.fn()} />);
    const text = StyleSheet.flatten(screen.getByTestId("session-card-s-details-text").props.style);
    expect(text).toMatchObject({ fontSize: 12, color: colors.textSecondary, flex: 1, minWidth: 0 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-duration-capsule").props.style).flexShrink).toBe(0);
  });

  it("pastille : 22 de haut, 12 de chaque côté (texte + 24), une ligne", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-specialty").props.style)).toMatchObject({ height: 22, paddingHorizontal: 12 });
    expect(screen.getByTestId("session-card-s-specialty-label-main").props.numberOfLines).toBe(1);
  });

  it("nom : toute la largeur, deux lignes au plus, sans ligne partagée avec la pastille", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    const name = screen.getByTestId("session-card-s-name");
    expect(name.props.numberOfLines).toBe(2);
    const style = StyleSheet.flatten(name.props.style);
    expect(style.flex).toBeUndefined();
    expect(style.minWidth).toBeUndefined();
    expect(screen.queryByTestId("session-card-s-name-row")).toBeNull();
  });

  it("écart de 8 entre blocs ; marges 12 haut, 8 bas, 16 côtés (liseré déduit) ; trois et plus : noms à 2 de la ligne du bas", () => {
    render(<SessionCatalogueCard projection={flat(many(4))} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s").props.style)).toMatchObject({ gap: 8, paddingTop: 11.5, paddingBottom: 7.5, paddingHorizontal: 15.5 });
    const group = screen.getByTestId("session-card-s-names-and-bottom");
    expect(StyleSheet.flatten(group.props.style)).toMatchObject({ gap: 2 });
    expect(within(group).getByTestId("session-card-s-movements")).toBeTruthy();
    expect(within(group).getByTestId("session-card-s-details")).toBeTruthy();
  });

  it("appui sur la pastille en bas de carte : menu ouvert avec le cadre mesuré ; ne lance ni Démarrer ni l'ouverture", () => {
    const onEdit = jest.fn();
    const onStart = jest.fn();
    const onOpen = jest.fn();
    measurePills();
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} onEditSpecialties={onEdit} onStart={onStart} onOpen={onOpen} />);
    fireEvent.press(screen.getByTestId("session-card-s-specialty"));
    expect(onEdit).toHaveBeenCalledWith(PILL_FRAME);
    expect(onStart).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
