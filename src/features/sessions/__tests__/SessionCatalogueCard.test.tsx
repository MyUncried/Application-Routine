import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { allFailureParameters, durationParameters, repetitionParameters, variableParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord } from "@/domain/sessions/SessionRepository";
import type { StructureElement } from "@/domain/sessions/structure";
import { MediaPreview } from "@/features/activities/MediaPreview";
import { SessionCatalogueCard, sessionCatalogueCardAccessibilityLabel } from "@/features/sessions/SessionCatalogueCard";
import { projectSessionForCatalogue, sessionEquipmentNames } from "@/features/sessions/sessionCatalogueProjection";
import { buildMovementDimensionData } from "@/features/catalogue/movementDimensionData";
import { EMPTY_SESSION_FILTERS, matchesSessionFilters } from "@/features/sessions/sessionCatalogueFilters";
import { colors } from "@/shared/ui/tokens";

/** Carte du catalogue des séances : carrousel structuré (Hermann, 30/12/2026). */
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
const cells = () => screen.queryAllByTestId(/^session-card-s-photo-cell-\d+$/);
const vignettes = (part: "name" | "objective") => screen.queryAllByTestId(new RegExp(`^session-card-s-vignette-\\d+-${part}$`)).map((node) => String(node.props.children));
const formatted = (key: string, settings: Record<string, number>, repeatCount: number, exercises: readonly Activity[], nature = "TOURS") =>
  ({ kind: "CIRCUIT", circuit: { id: `c-${++sequence}`, repeatCount, nature, exercises, format: { key, settings } } }) as unknown as StructureElement<Activity>;
const reps = (name: string, value: number, series = 1) => exercise(name, { executionParameters: repetitionParameters(value, series) });
const secs = (name: string, value: number, series = 1) => exercise(name, { executionParameters: durationParameters(value, series) });
const cycleOf = (repeatCount: number, members: readonly unknown[]) => ({ kind: "CYCLE", cycle: { id: `cy-${++sequence}`, repeatCount, members } }) as unknown as StructureElement<Activity>;
const single = (value: Activity) => ({ kind: "EXERCISE" as const, exercise: value });
/** Blocs de la projection : [étiquette, première vignette, dernière, niveau]. */
const blocksOf = (elements: readonly StructureElement<Activity>[]) => {
  const carousel = project(elements).carousel!;
  return { rows: carousel.rows, blocks: carousel.blocks.map(({ label, first, last, row }) => [label, first, last, row]) };
};

// Hermann, 30/12/2026 — nouvelle présentation (Figma « Catalogue des séances — Carrousel structuré (proposition) »). [Objectifs à gauche,
// étiquettes de format, photos 64 dans une colonne de 148, « Équipements » sous les photos, pastille en bas à gauche, bouton rond —
// remplacés le 30/12/2026.]
describe("ligne 1 et ligne 2 (30/12/2026)", () => {
  it("titre sur deux lignes au plus ; pastille de spécialité à droite, sur la ligne du titre ; plus de pastille de format", () => {
    render(<SessionCatalogueCard projection={project([circuit("TABATA", 8, [exercise("M1")])])} />);
    const name = screen.getByTestId("session-card-s-name");
    expect(name.props.numberOfLines).toBe(2);
    expect(StyleSheet.flatten(name.props.style)).toMatchObject({ flex: 1, minWidth: 0 });
    const row = screen.getByTestId("session-card-s-name-row");
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({ flexDirection: "row", alignItems: "flex-start" });
    expect(within(row).getByTestId("session-card-s-specialty")).toBeTruthy();
    expect(screen.queryByTestId(/format-label/)).toBeNull();
  });

  // Hermann, 31/12/2026 : « Retirer la mention du format ou du format libre » ; « retirer les doublons dans les équipements » ; « Retirer le
  // nombre de mouvements sous le nom ». [« <format> · N mouvements · Équipements : <liste> » (30/12/2026) — remplacé.]
  it("ligne 2 : « Équipements : <liste> » seule, sans format ni nombre de mouvements, sans doublon ; gris 12, à 2 sous le titre", () => {
    render(<SessionCatalogueCard projection={project([formatted("AMRAP", { blockSeconds: 720 }, 1, [exercise("M1"), exercise("M2")])])} />);
    const info = screen.getByTestId("session-card-s-info");
    expect(info).toHaveTextContent(/^Équipements : Tapis, Banc$/);
    expect(info).toHaveStyle({ fontSize: 12 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-header").props.style)).toMatchObject({ gap: 2 });
  });

  // Hermann, 31/12/2026 : spécialité centrée sur la première ligne du titre, bord droit sur le cadre gris, hauteur de carte inchangée.
  it("pastille de spécialité : remontée de 2 rendue en bas, décalée de 8 à droite rendue à gauche", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M3")])} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-specialty-slot").props.style)).toMatchObject({ marginTop: -2, marginBottom: 2, marginLeft: 8, marginRight: -8 });
  });

  it("aucun équipement : « Sans équipement »", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M3")])} />);
    expect(screen.getByTestId("session-card-s-info")).toHaveTextContent(/^Sans équipement$/);
  });

  it("équipements : un par emplacement, noms tels qu'écrits ; « Aucun » retiré dès qu'un autre existe, seul : aucun équipement", () => {
    expect(sessionEquipmentNames(["Tapis", "Barre, disques", "tapis", "Barre", "Aucun", "Haltères"])).toEqual(["Tapis", "Barre, disques", "Haltères"]);
    expect(sessionEquipmentNames(["Aucun", "Poids du corps"])).toEqual([]);
    expect(sessionEquipmentNames(["Gilet lesté", "gilet lesté"])).toEqual(["Gilet lesté"]);
  });
});

describe("carrousel : vignettes (30/12/2026)", () => {
  it("une vignette par mouvement, dans l'ordre de la séance, mouvement repris compris ; photo 96, nom sur deux lignes, objectif gris", () => {
    render(<SessionCatalogueCard projection={flat([reps("M1", 15, 2), secs("M2", 45), reps("M1", 8)])} />);
    expect(cells()).toHaveLength(3);
    expect(vignettes("name")).toEqual(["M1", "M2", "M1"]);
    expect(vignettes("objective")).toEqual(["2 × 15 rép.", "45″", "8 rép."]);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-cell-0").props.style)).toMatchObject({ width: 96, height: 96, borderRadius: 15 });
    const name = screen.getByTestId("session-card-s-vignette-0-name");
    expect(name.props.numberOfLines).toBe(2);
    expect(screen.getByTestId("session-card-s-vignette-0-objective")).toHaveStyle({ fontSize: 11, color: "#566173" });
  });

  it("noms sans le texte entre parenthèses, donnée intacte", () => {
    const projection = flat([exercise("Squats sautés (haltères)"), exercise("Fentes (alternées) avant")]);
    render(<SessionCatalogueCard projection={projection} />);
    expect(vignettes("name")).toEqual(["Squats sautés", "Fentes avant"]);
    expect(projection.movements!.map((movement) => movement.name)).toEqual(["Squats sautés (haltères)", "Fentes (alternées) avant"]);
    expect(sessionCatalogueCardAccessibilityLabel(projection)).not.toContain("(");
  });

  it("objectif propre : séries variables en plage, « 2 × échec », paramètres à compléter : rien", () => {
    const variable = (name: string, mode: "DURATION" | "REPETITIONS", values: readonly (number | "FAILURE")[]) =>
      exercise(name, { executionParameters: variableParameters({ mode, rows: values.map((value) => [value, 0] as const) }) });
    render(
      <SessionCatalogueCard
        projection={flat([
          variable("V1", "DURATION", [99, 121, 121]),
          variable("V2", "REPETITIONS", [10, 12, 15]),
          exercise("E1", { executionParameters: allFailureParameters(2) }),
          exercise("Nu", { executionParameters: repetitionParameters("UNSET") }),
        ])}
      />,
    );
    expect(vignettes("objective")).toEqual(["3 × 1′39″–2′01″", "3 × 10–15 rép.", "2 × échec"]);
    expect(screen.queryByTestId("session-card-s-vignette-3-objective")).toBeNull();
  });

  it("le nombre de tours n'est jamais répété dans l'objectif ; circuit de séries alternées : la cible seule", () => {
    const view = render(<SessionCatalogueCard projection={project([cycleOf(2, [circuit(null, 3, [secs("M1", 20, 2), secs("M2", 30)])])])} />);
    expect(vignettes("objective")).toEqual(["2 × 20″", "30″"]);
    view.rerender(<SessionCatalogueCard projection={project([circuit(null, 3, [reps("M1", 12, 3), reps("M2", 10, 3)], "SERIES")])} />);
    expect(vignettes("objective")).toEqual(["12 rép.", "10 rép."]);
  });

  it("photo : `MediaPreview` avec la vue enregistrée ; sans photo : illustration du format du mouvement, sinon Libre", () => {
    const view = render(<SessionCatalogueCard projection={flat([exercise("M1"), exercise("Nu", {}, false)])} />);
    const previews = screen.UNSAFE_getAllByType(MediaPreview).map((node) => node.props);
    expect(previews.map((props) => [props.uri, props.crop])).toEqual([["kodjo-media/M1.webp", { box: { width: 96, height: 96 }, view: null }]]);
    expect(screen.getByTestId("session-card-s-vignette-1-format-FREE")).toBeTruthy();
    view.rerender(<SessionCatalogueCard projection={project([circuit("EMOM", 3, [exercise("Nu", {}, false)])])} />);
    expect(screen.getByTestId("session-card-s-vignette-0-format-EMOM")).toBeTruthy();
  });

  it("photo illisible : illustration, jamais un cadre vide", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    act(() => {
      fireEvent(screen.getByTestId("session-card-s-photo-0"), "error", { nativeEvent: { error: "introuvable" } });
    });
    expect(screen.getByTestId("session-card-s-vignette-0-format-FREE")).toBeTruthy();
  });

  it("séance sans mouvement : illustration Libre, qui ouvre la séance", () => {
    const onOpen = jest.fn();
    render(<SessionCatalogueCard projection={flat([])} onOpen={onOpen} />);
    expect(screen.getByTestId("session-card-s-format-FREE")).toBeTruthy();
    fireEvent.press(screen.getByTestId("session-card-s-visual-open"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("défile horizontalement au-delà de la largeur, sans rebond ; fondu de 32 vers le fond du cadre au bord droit", () => {
    render(<SessionCatalogueCard projection={flat(many(5))} />);
    const scroller = screen.getByTestId("session-card-s-photos");
    expect(scroller.props.horizontal).toBe(true);
    expect(scroller.props.bounces).toBe(false);
    fireEvent(screen.getByTestId("session-card-s-carousel"), "layout", { nativeEvent: { layout: { width: 338, height: 140, x: 0, y: 0 } } });
    expect(screen.getByTestId("session-card-s-photos").props.scrollEnabled).toBe(true);
    const fade = StyleSheet.flatten(screen.getByTestId("session-card-s-fade").props.style);
    expect(fade).toMatchObject({ position: "absolute", right: 0, width: 32 });
    expect(String(fade.experimental_backgroundImage)).toContain("#ECEEF2");
  });

  it("appui sur une vignette : ouvre la séance", () => {
    const onOpen = jest.fn();
    render(<SessionCatalogueCard projection={flat(many(3))} onOpen={onOpen} />);
    fireEvent.press(screen.getByTestId("session-card-s-visual-open"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe("carrousel : structure (30/12/2026)", () => {
  it("mouvements libres : aucun trait, aucune hauteur réservée", () => {
    expect(blocksOf([single(exercise("M1")), single(exercise("M2"))])).toEqual({ rows: 0, blocks: [] });
    render(<SessionCatalogueCard projection={flat([exercise("M1"), exercise("M2")])} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-visual-open").props.style)).toMatchObject({ paddingTop: 0 });
    expect(screen.queryAllByTestId("session-card-s-block-label")).toHaveLength(0);
  });

  // Hermann, 31/12/2026 (carte « Air squat New ») : un seul mouvement — pas de carrousel ; photo à gauche, à droite étiquette, nom, objectif
  // et bouton, centrés verticalement sur la photo ; plus de bouton sur une ligne à part.
  it("un seul mouvement : photo à gauche ; étiquette « Death by », nom, objectif et bouton à droite, centrés sur la photo", () => {
    const deathBy = exercise("Air squat (au poids du corps)", { format: { key: "DEATH_BY", settings: {} }, executionParameters: repetitionParameters(12, 2) } as Partial<Activity>);
    render(<SessionCatalogueCard projection={flat([deathBy])} onStart={() => undefined} />);
    expect(screen.queryByTestId("session-card-s-carousel")).toBeNull();
    expect(screen.getByTestId("session-card-s-photo-cell-0")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-single").props.style)).toMatchObject({ flexDirection: "row", alignItems: "center" });
    expect(screen.getByTestId("session-card-s-block-label")).toHaveTextContent("Death by");
    expect(screen.getByTestId("session-card-s-vignette-0-name")).toHaveTextContent(/^Air squat$/);
    expect(screen.getByTestId("session-card-s-vignette-0-name")).toHaveStyle({ fontSize: 14, fontWeight: "500" });
    // Bouton dans le bloc de droite, centré sur sa largeur ; aucun bouton sous le cadre.
    expect(screen.getByTestId("session-card-s-single-side")).toContainElement(screen.getByTestId("session-card-s-start"));
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-details").props.style)).toMatchObject({ justifyContent: "center" });
    expect(screen.getAllByTestId("session-card-s-start")).toHaveLength(1);
    // Marge de 12 entre le bouton et le bord droit du cadre, comme l'écart avec la photo (31/12/2026).
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-single-side").props.style)).toMatchObject({ paddingRight: 12 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-single").props.style)).toMatchObject({ gap: 12 });
  });

  it("un seul mouvement dans un AMRAP : étiquette « AMRAP 12′00″ » à droite, sans trait", () => {
    render(<SessionCatalogueCard projection={project([formatted("AMRAP", { blockSeconds: 720 }, 1, [exercise("Burpee")])])} />);
    expect(screen.getByTestId("session-card-s-block-label")).toHaveTextContent("AMRAP 12′00″");
    expect(screen.queryAllByTestId(/^session-card-s-block-block:/)).toHaveLength(0);
    expect(screen.getByTestId("session-card-s-vignette-0-objective")).toHaveTextContent("20″");
  });

  it("circuit : « 2 tours » sur ses vignettes ; un tour sans format : aucun trait", () => {
    expect(blocksOf([single(exercise("A")), circuit(null, 2, [exercise("B"), exercise("C")])])).toEqual({ rows: 1, blocks: [["2 tours", 1, 2, 0]] });
    expect(blocksOf([circuit(null, 1, [exercise("B"), exercise("C")])])).toEqual({ rows: 0, blocks: [] });
  });

  // Étiquette : durées en « M′SS″ » (Hermann, 31/12/2026 : « écrire les durées/intervalles 1'00" plutôt que 1' »).
  it("formats : « AMRAP 12′00″ », « EMOM 10′00″ », « For time ≤ 20′00″ », « Tabata · 8 tours » ; mouvement seul au format AMRAP", () => {
    expect(blocksOf([formatted("AMRAP", { blockSeconds: 720 }, 1, [exercise("A")])]).blocks).toEqual([["AMRAP 12′00″", 0, 0, 0]]);
    expect(blocksOf([formatted("EMOM", { windowSeconds: 600 }, 10, [exercise("A")])]).blocks).toEqual([["EMOM 10′00″ · 10 tours", 0, 0, 0]]);
    expect(blocksOf([formatted("AMRAP", { blockSeconds: 750 }, 1, [exercise("A")])]).blocks).toEqual([["AMRAP 12′30″", 0, 0, 0]]);
    expect(blocksOf([formatted("FOR_TIME", { timeCapSeconds: 1200 }, 3, [exercise("A")])]).blocks).toEqual([["For time ≤ 20′00″ · 3 tours", 0, 0, 0]]);
    const tabata = { kind: "CIRCUIT", circuit: { id: "tb", repeatCount: 8, nature: "SERIES", originModel: "TABATA", exercises: [exercise("A"), exercise("B")] } } as unknown as StructureElement<Activity>;
    expect(blocksOf([tabata]).blocks).toEqual([["Tabata · 8 séries", 0, 1, 0]]);
    expect(blocksOf([single(exercise("A", { format: { key: "AMRAP", settings: { blockSeconds: 300 } } } as Partial<Activity>))]).blocks).toEqual([["AMRAP 5′00″", 0, 0, 0]]);
  });

  // Hermann, 31/12/2026 (séance « HIIT » : EMOM 6 tours de 1′00″, puis HIIT 6 séries 40″ / 20″) : « L'affichage ne correspond pas exactement
  // à la séance » — étiquettes reprises des pastilles de la Composition ; aucun trait par membre d'EMOM ; tours jamais répétés dans l'objectif.
  it("séance HIIT : « EMOM 1′00″ · 6 tours » sans trait par membre, objectifs sans « 6 × » ; « HIIT · 6 séries »", () => {
    const member = (name: string) =>
      exercise(name, { format: { key: "EMOM", settings: { windowSeconds: 60 } }, executionParameters: durationParameters(12, 6) } as Partial<Activity>);
    const emom = formatted("EMOM", { windowSeconds: 60 }, 6, [member("Bhujangasana"), member("Bitilasana")]);
    const hiit = { kind: "CIRCUIT", circuit: { id: "hi", repeatCount: 6, nature: "SERIES", originModel: "HIIT", exercises: [exercise("Deadlift"), exercise("Cobra")] } } as unknown as StructureElement<Activity>;
    const { rows, blocks } = blocksOf([emom, hiit]);
    expect(rows).toBe(1);
    expect(blocks).toEqual([["EMOM 1′00″ · 6 tours", 0, 1, 0], ["HIIT · 6 séries", 2, 3, 0]]);
    expect(project([emom, hiit]).carousel!.vignettes.slice(0, 2).map((v) => v.objective).some((objective) => objective.includes("6 ×"))).toBe(false);
    // Hermann, 31/12/2026 : « écrire le nom du format en noir pour le faire ressortir » ; « écrire le nom du format en gras ».
    render(<SessionCatalogueCard projection={project([emom, hiit])} />);
    const titles = screen.getAllByTestId("session-card-s-block-title");
    expect(titles.map((node) => String(node.props.children))).toEqual(["EMOM", "HIIT"]);
    // Couleur du format lisible sur le cadre, Semi Bold (31/12/2026, D-730) ; la suite de l'étiquette reste grise.
    expect(titles[0]).toHaveStyle({ fontWeight: "600", color: "#256FAA" });
    expect(titles[1]).toHaveStyle({ fontWeight: "600", color: "#5F712E" });
    expect(screen.getAllByTestId("session-card-s-block-label")[0]).toHaveTextContent("EMOM 1′00″ · 6 tours");
  });

  it("cycle + circuit + format (exemple Figma) : « 2 passages » un niveau au-dessus ; circuits sur le niveau du bas", () => {
    const elements = [
      single(exercise("Quadriceps")),
      cycleOf(2, [circuit(null, 2, [exercise("Ischios"), exercise("Mollets")]), single(exercise("Hanches"))]),
      formatted("AMRAP", { blockSeconds: 720 }, 1, [exercise("Fessiers"), exercise("Dos")]),
    ];
    const { rows, blocks } = blocksOf(elements);
    expect(rows).toBe(2);
    expect(blocks).toEqual(expect.arrayContaining([["2 tours", 1, 2, 1], ["2 passages", 1, 3, 0], ["AMRAP 12′00″", 4, 5, 1]]));
    render(<SessionCatalogueCard projection={project(elements)} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-visual-open").props.style)).toMatchObject({ paddingTop: 32 });
    // Trait de la vignette 1 à la vignette 3 : 2 × (96 + 8) + 96 ; niveau du haut.
    const cycle = project(elements).carousel!.blocks.find((block) => block.label === "2 passages")!;
    expect(StyleSheet.flatten(screen.getByTestId(`session-card-s-block-${cycle.key}`).props.style)).toMatchObject({ left: 104, width: 304, top: 0 });
  });

  it("cycle sans circuit : sur le niveau du bas, seul niveau", () => {
    expect(blocksOf([cycleOf(3, [single(exercise("A")), single(exercise("B"))])])).toEqual({ rows: 1, blocks: [["3 passages", 0, 1, 0]] });
  });

  it("nom accessible : étiquettes des blocs avant leur première vignette, puis nom et objectif", () => {
    const projection = project([circuit(null, 2, [reps("M1", 10), reps("M2", 8)])]);
    expect(sessionCatalogueCardAccessibilityLabel(projection)).toContain("2 tours, M1 10 rép., M2 8 rép.");
  });
});

describe("bouton de démarrage (30/12/2026)", () => {
  it("largeur du contenu, centré : triangle sans cercle, « Démarrer la séance », « · », horloge, durée ; même action, sans ouvrir la carte", () => {
    const onStart = jest.fn();
    const onOpen = jest.fn();
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} onStart={onStart} onOpen={onOpen} />);
    const start = screen.getByTestId("session-card-s-start");
    expect(within(start).getByTestId("session-card-s-start-label")).toHaveTextContent("Démarrer la séance");
    expect(within(start).getByText("·")).toBeTruthy();
    expect(within(start).getByTestId("session-card-s-duration")).toHaveTextContent("20″");
    expect(StyleSheet.flatten(within(start).getByTestId("session-card-s-start-icon").props.style)).toMatchObject({ width: 15.2, height: 15.2 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-details").props.style)).toMatchObject({ justifyContent: "center" });
    expect(start.props.accessibilityLabel).toBe("Démarrer la séance");
    fireEvent.press(start);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("sans action : présent et indisponible ; archivée : fond gris, durée seule, sans Démarrer", () => {
    const view = render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    expect(screen.getByTestId("session-card-s-start").props.accessibilityState).toEqual({ disabled: true });
    view.rerender(<SessionCatalogueCard projection={flat(many(1), { status: "ARCHIVED" })} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s").props.style).backgroundColor).toBe(colors.surface);
    expect(screen.queryByTestId("session-card-s-start")).toBeNull();
    expect(screen.getByTestId("session-card-s-duration")).toHaveTextContent("20″");
  });
});

describe("cadre (30/12/2026)", () => {
  it("cadre arrondi 12, fond #ECEEF2, à 8 des bords ; marges 8 en haut, à gauche, en bas, entre carrousel et bouton, aucune à droite", () => {
    render(<SessionCatalogueCard projection={flat(many(2))} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s").props.style)).toMatchObject({ paddingHorizontal: 7.5, paddingTop: 9.5, paddingBottom: 7.5 });
    const frame = StyleSheet.flatten(screen.getByTestId("session-card-s-frame").props.style);
    expect(frame).toMatchObject({ borderRadius: 12, backgroundColor: "#ECEEF2", paddingTop: 8, paddingLeft: 8, paddingBottom: 8, gap: 8 });
    expect(frame).not.toHaveProperty("paddingRight");
    // Titre aligné sur la première photo : retrait de 8 de l'en-tête = marge gauche du cadre.
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-header").props.style)).toMatchObject({ paddingHorizontal: 8 });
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
