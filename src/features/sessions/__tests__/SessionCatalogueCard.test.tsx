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

/** Texte d'une colonne des objectifs, ligne par ligne (en-têtes exclus). */
const column = (part: "value" | "name") => screen.queryAllByTestId(new RegExp(`^session-card-s-objective-\\d-${part}$`)).map((node) => String(node.props.children));
const headers = () => screen.queryAllByTestId(/^session-card-s-objective-\d-header$/).map((node) => String(node.props.children));
const formatted = (key: string, settings: Record<string, number>, repeatCount: number, exercises: readonly Activity[], nature = "TOURS") =>
  ({ kind: "CIRCUIT", circuit: { id: `c-${++sequence}`, repeatCount, nature, exercises, format: { key, settings } } }) as unknown as StructureElement<Activity>;
const reps = (name: string, value: number, series = 1) => exercise(name, { executionParameters: repetitionParameters(value, series) });
const secs = (name: string, value: number, series = 1) => exercise(name, { executionParameters: durationParameters(value, series) });
const cycleOf = (repeatCount: number, members: readonly unknown[]) => ({ kind: "CYCLE", cycle: { id: `cy-${++sequence}`, repeatCount, members } }) as unknown as StructureElement<Activity>;

// Hermann, 30/12/2026 (Figma `16218:31014`, cartes objectifs à gauche) : présentation seule. Répétition affichée une seule fois : « N × »
// sur le premier mouvement d'un circuit, « + » sur les suivants. Révision du même jour : objectif complet en un seul texte aligné à droite,
// puis le nom ; un seul multiplicateur ; séries variables en plage ; « 2 × échec ». [Un ou deux mouvements : photos à gauche, « nom
// (volume) » à droite ; trois et plus : quatre photos, « +N », noms dessous ; format sur chaque photo ; ligne « N tours de : » ; colonnes
// multiplicateur / cible séparées ; multiplicateurs empilés — remplacés le 30/12/2026.]
describe("objectifs à gauche (30/12/2026)", () => {
  it("mouvements seuls : leurs séries et leur cible en un seul texte (« 2 × 15 rép. ») ; une seule série : la cible", () => {
    render(<SessionCatalogueCard projection={flat([reps("M1", 15, 2), secs("M2", 30)])} />);
    expect(column("value")).toEqual(["2 × 15 rép.", "30″"]);
    expect(column("name")).toEqual(["M1", "M2"]);
    expect(headers()).toEqual([]);
  });

  it("circuit en tours : ligne à part « 3 tours : », puis ses mouvements, « + » à partir du deuxième ; un tour : sans en-tête", () => {
    const view = render(<SessionCatalogueCard projection={project([{ kind: "EXERCISE", exercise: secs("Corde", 60) }, circuit(null, 3, [reps("Squats", 15), reps("Pompes", 10)])])} />);
    expect(headers()).toEqual(["3 tours :"]);
    expect(screen.getByTestId("session-card-s-objective-1-header")).toBeTruthy();
    expect(column("value")).toEqual(["1′00″", "15 rép.", "+ 10 rép."]);
    view.rerender(<SessionCatalogueCard projection={project([circuit(null, 1, [reps("Squats", 15), reps("Pompes", 10)])])} />);
    expect(headers()).toEqual([]);
    expect(column("value")).toEqual(["15 rép.", "+ 10 rép."]);
  });

  it("séries propres d'un mouvement du circuit : avec sa cible (« 2 × 20″ », « + 2 × 30″ »), jamais multipliées par les tours", () => {
    const view = render(<SessionCatalogueCard projection={project([circuit(null, 2, [secs("Balasana", 45), secs("Bhujangasana", 30, 2)])])} />);
    expect(headers()).toEqual(["2 tours :"]);
    expect(column("value")).toEqual(["45″", "+ 2 × 30″"]);
    view.rerender(<SessionCatalogueCard projection={project([circuit(null, 3, [secs("M1", 20, 2), secs("M2", 20)])])} />);
    expect(column("value")).toEqual(["2 × 20″", "+ 20″"]);
  });

  it("Tabata (modèle compté en tours) : « 8 × » puis « + » ; circuit de séries alternées : les séries sont les tours, non répétées", () => {
    const tabata = { kind: "CIRCUIT", circuit: { id: "tb", repeatCount: 8, nature: "TOURS", originModel: "TABATA", exercises: [secs("Gainage", 20), secs("Squats", 20)] } } as unknown as StructureElement<Activity>;
    const view = render(<SessionCatalogueCard projection={project([tabata])} />);
    expect(headers()).toEqual(["8 tours :"]);
    expect(column("value")).toEqual(["20″", "+ 20″"]);
    view.rerender(<SessionCatalogueCard projection={project([circuit(null, 3, [reps("M1", 12, 3), reps("M2", 10, 3)], "SERIES")])} />);
    expect(headers()).toEqual(["3 tours :"]);
    expect(column("value")).toEqual(["12 rép.", "+ 10 rép."]);
  });

  it("format non compté en tours : en-tête « AMRAP 12′00″ : », « EMOM 10′00″ : », « For time ≤ 20′00″ : », puis ses mouvements, « + » à partir du deuxième", () => {
    const view = render(<SessionCatalogueCard projection={project([formatted("AMRAP", { blockSeconds: 720 }, 1, [reps("M1", 10), reps("M2", 8)])])} />);
    // Notation des durées de l'app (« M′SS″ », Hermann, 08/11/2026 : « Partout veut bien dire partout »).
    expect(headers()).toEqual(["AMRAP 12′00″ :"]);
    expect(column("value")).toEqual(["10 rép.", "+ 8 rép."]);
    view.rerender(<SessionCatalogueCard projection={project([formatted("EMOM", { windowSeconds: 600 }, 10, [reps("M1", 12)])])} />);
    expect(headers()).toEqual(["EMOM 10′00″ :"]);
    expect(column("value")).toEqual(["12 rép."]);
    view.rerender(<SessionCatalogueCard projection={project([formatted("FOR_TIME", { timeCapSeconds: 1200 }, 3, [reps("M1", 12)])])} />);
    expect(headers()).toEqual(["For time ≤ 20′00″ :"]);
    // For time sans temps limite : compté en tours.
    view.rerender(<SessionCatalogueCard projection={project([formatted("FOR_TIME", {}, 3, [reps("M1", 12), reps("M2", 9)])])} />);
    expect(headers()).toEqual(["3 tours :"]);
    expect(column("value")).toEqual(["12 rép.", "+ 9 rép."]);
  });

  it("cycle : ligne à part « 2 tours : », puis ses éléments ; cycle d'un seul circuit : nombre total de tours (« 4 tours : »), jamais « 2 × 2 × »", () => {
    const view = render(<SessionCatalogueCard projection={project([cycleOf(2, [{ kind: "EXERCISE", exercise: reps("M1", 10) }, circuit(null, 3, [reps("M2", 8), reps("M3", 6)])])])} />);
    expect(headers()).toEqual(["2 tours :", "+ 3 tours :"]);
    expect(column("value")).toEqual(["10 rép.", "8 rép.", "+ 6 rép."]);
    view.rerender(<SessionCatalogueCard projection={project([cycleOf(2, [circuit(null, 2, [reps("Air squat", 12, 2), reps("Pompes", 10)])])])} />);
    expect(headers()).toEqual(["4 tours :"]);
    expect(column("value")).toEqual(["2 × 12 rép.", "+ 10 rép."]);
    expect([...headers(), ...column("value")].join(" ")).not.toMatch(/× \d+ ×/);
  });

  it("séries variables en plage, au plus court (« 3 × 1′39″–2′01″ », « 3 × 10–15 rép. ») ; à l'échec : « 2 × à l’échec »", () => {
    const variable = (name: string, mode: "DURATION" | "REPETITIONS", values: readonly (number | "FAILURE")[]) =>
      exercise(name, { executionParameters: variableParameters({ mode, rows: values.map((value) => [value, 0] as const) }) });
    render(
      <SessionCatalogueCard
        projection={flat([
          variable("V1", "DURATION", [99, 121, 121]),
          variable("V2", "REPETITIONS", [10, 12, 15]),
          exercise("E1", { executionParameters: allFailureParameters(2) }),
          variable("V3", "REPETITIONS", [12, 12]),
        ])}
      />,
    );
    expect(column("value")).toEqual(["3 × 1′39″–2′01″", "3 × 10–15 rép.", "2 × à l’échec", "2 × 12 rép."]);
  });

  it("quatre mouvements au plus ; en-tête gardé seulement devant un mouvement montré", () => {
    render(<SessionCatalogueCard projection={project([...many(4).map((value) => ({ kind: "EXERCISE" as const, exercise: value })), formatted("AMRAP", { blockSeconds: 600 }, 1, [reps("X", 5)])])} />);
    expect(column("name")).toEqual(["M1", "M2", "M3", "M4"]);
    expect(headers()).toEqual([]);
  });

  it("deux colonnes : objectif (largeur du plus large, 45 % au plus, aligné à droite, tronqué), écart 6, nom gris tronqué", () => {
    render(<SessionCatalogueCard projection={project([formatted("AMRAP", { blockSeconds: 720 }, 1, [reps("M1", 10)]), { kind: "EXERCISE", exercise: reps("M2", 12, 3) }])} />);
    const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
    // Objectifs à la largeur de leur texte, poussés à droite de la colonne (jamais `textAlign: "right"`, mesuré à toute la largeur sur iOS).
    expect(style("session-card-s-objectives-value-column")).toMatchObject({ maxWidth: "45%", alignItems: "flex-end" });
    expect(style("session-card-s-objectives-value-column")).not.toHaveProperty("width");
    expect(style("session-card-s-objectives-value-column")).not.toHaveProperty("minWidth");
    expect(style("session-card-s-objectives-name-column")).toMatchObject({ flex: 1, minWidth: 0, marginLeft: 6 });
    expect(screen.queryByTestId("session-card-s-objectives-multiplier-column")).toBeNull();
    // L'en-tête occupe une ligne entière, au-dessus des colonnes, sur toute la largeur.
    expect(style("session-card-s-objective-0-header")).toMatchObject({ position: "absolute", left: 0, right: 0, top: 0, fontFamily: "Inter_500Medium" });
    for (const index of [1, 2]) {
      const value = screen.getByTestId(`session-card-s-objective-${index}-value`);
      expect(value).toHaveStyle({ maxWidth: "100%", fontSize: 12, lineHeight: 16 });
      expect(StyleSheet.flatten(value.props.style)).not.toHaveProperty("textAlign");
      expect(value.props.numberOfLines).toBe(1);
      const name = screen.getByTestId(`session-card-s-objective-${index}-name`);
      expect(name).toHaveStyle({ fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16, color: colors.textSecondary });
      expect(name.props.numberOfLines).toBe(1);
    }
  });

  it("aucune colonne vide réservée : sans objectif, le nom part du bord gauche", () => {
    render(<SessionCatalogueCard projection={flat([exercise("Nu", { executionParameters: repetitionParameters("UNSET") })])} />);
    expect(screen.queryByTestId("session-card-s-objectives-value-column")).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-objectives-name-column").props.style)).not.toHaveProperty("marginLeft");
  });

  it("noms des mouvements : texte entre parenthèses retiré à l'affichage, donnée intacte", () => {
    const projection = flat([exercise("Squats sautés (haltères)"), exercise("Fentes (alternées) avant")]);
    render(<SessionCatalogueCard projection={projection} />);
    expect(column("name")).toEqual(["Squats sautés", "Fentes avant"]);
    expect(projection.movements!.map((movement) => movement.name)).toEqual(["Squats sautés (haltères)", "Fentes (alternées) avant"]);
    expect(sessionCatalogueCardAccessibilityLabel(projection)).not.toContain("(");
  });
});

// Hermann, 30/12/2026 : « L'étiquette affiche les formats utilisés, s'il y en a trop ils peuvent défiler avec le carrousel. »
// [Une seule étiquette, premier format — remplacé le 30/12/2026.]
describe("étiquettes des formats (ligne 1)", () => {
  const labels = () => screen.queryAllByTestId(/^session-card-s-format-label-\d-text$/).map((node) => String(node.props.children));
  it("un format : une étiquette à droite du nom, aux couleurs du format ; aucune sur les photos", () => {
    render(<SessionCatalogueCard projection={project([circuit("TABATA", 8, [exercise("M1")]), { kind: "EXERCISE", exercise: exercise("M2") }])} />);
    expect(labels()).toEqual(["Tabata"]);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-format-label-0").props.style).backgroundColor).toBe("#E32626");
    expect(within(screen.getByTestId("session-card-s-name-row")).getByTestId("session-card-s-format-label-0")).toBeTruthy();
    expect(screen.queryByTestId("session-card-s-formats")).toBeNull();
    expect(screen.queryByTestId(/photo-\d-format/)).toBeNull();
  });

  it("plusieurs formats : tous, dans l'ordre de la composition, sans doublon, dans une rangée qui défile (largeur du carrousel)", () => {
    render(<SessionCatalogueCard projection={project([circuit("TABATA", 8, [exercise("M1")]), circuit("EMOM", 3, [exercise("M2")]), circuit("TABATA", 8, [exercise("M3")]), { kind: "EXERCISE", exercise: exercise("M4") }])} />);
    expect(labels()).toEqual(["Tabata", "EMOM"]);
    const scroller = screen.getByTestId("session-card-s-formats");
    expect(scroller.props.horizontal).toBe(true);
    expect(StyleSheet.flatten(scroller.props.style)).toMatchObject({ width: 148 });
  });

  it("sans format : « Format libre », couleur de Libre (inchangée)", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    expect(labels()).toEqual(["Format libre"]);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-format-label-0").props.style).backgroundColor).toBe("#584232E0");
  });
});

describe("carrousel des photos", () => {
  it("une photo par mouvement, sans « +N » ; 64 × 64 à 4 d'écart dans une zone de 148 ; défilement au-delà de deux photos", () => {
    const view = render(<SessionCatalogueCard projection={flat(many(7))} />);
    expect(cells()).toHaveLength(7);
    expect(screen.queryByTestId("session-card-s-overflow")).toBeNull();
    const scroller = screen.getByTestId("session-card-s-photos");
    expect(scroller.props.horizontal).toBe(true);
    expect(scroller.props.scrollEnabled).toBe(true);
    expect(StyleSheet.flatten(scroller.props.style)).toMatchObject({ width: 148, height: 64 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-visual-open").props.style)).toMatchObject({ gap: 4 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-photo-cell-0").props.style)).toMatchObject({ width: 64, height: 64 });
    view.rerender(<SessionCatalogueCard projection={flat(many(2))} />);
    expect(screen.getByTestId("session-card-s-photos").props.scrollEnabled).toBe(false);
  });

  it("un mouvement repris compte une fois ; un mouvement sans photo est absent du carrousel, présent dans les objectifs", () => {
    render(<SessionCatalogueCard projection={flat([...many(3), exercise("M1"), exercise("Nu", {}, false)])} />);
    expect(cells()).toHaveLength(3);
    expect(column("name")).toEqual(["M1", "M2", "M3", "M1"]);
  });

  it("images de `distinctMovementsOf` (projection.mosaic) : même ordre, même dédoublonnage que `SessionCard`", () => {
    const projection = flat([exercise("M2"), exercise("M1"), exercise("M2"), exercise("Nu", {}, false)]);
    render(<SessionCatalogueCard projection={projection} />);
    expect(projection.mosaic.map((image) => image.key)).toEqual(["mov-M2", "mov-M1"]);
    // Même rendu que la mosaïque de `SessionCard` : `MediaPreview`, URI, vidéo et cadrage `crop` avec la vue enregistrée.
    const previews = screen.UNSAFE_getAllByType(MediaPreview).map((node) => node.props);
    expect(previews.map((props) => [props.uri, props.isVideo, props.crop])).toEqual(
      projection.mosaic.map((image) => [image.uri, image.isVideo, { box: { width: 64, height: 64 }, view: image.view }]),
    );
  });

  it("appui sur une photo : ouvre la séance", () => {
    const onOpen = jest.fn();
    render(<SessionCatalogueCard projection={flat(many(3))} onOpen={onOpen} />);
    fireEvent.press(screen.getByTestId("session-card-s-visual-open"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("« Équipements : <valeur> » sous le carrousel ; « Équipements : aucun » sinon ; gris 12, une ligne", () => {
    const view = render(<SessionCatalogueCard projection={flat([exercise("M1"), exercise("M2")])} />);
    expect(screen.getByTestId("session-card-s-equipment")).toHaveTextContent("Équipements : Tapis, Banc");
    view.rerender(<SessionCatalogueCard projection={flat([exercise("M3")])} />);
    const equipment = screen.getByTestId("session-card-s-equipment");
    expect(equipment).toHaveTextContent("Équipements : aucun");
    expect(equipment.props.numberOfLines).toBe(1);
    expect(equipment).toHaveStyle({ fontSize: 12, color: colors.textSecondary });
    expect(within(screen.getByTestId("session-card-s-side")).getByTestId("session-card-s-equipment")).toBeTruthy();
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

describe("ligne du bas et Démarrer", () => {
  // Hermann, 30/12/2026 : « La pastille de spécialité à gauche, le bouton Démarrer avec durée à droite. Le matériel n'y figure plus. Les
  // zones corporelles ne figurent plus sur la carte. » [Pastille, matériel, Démarrer (28/12/2026) — remplacé.]
  it("pastille puis Démarrer avec durée, rien entre les deux ; ni matériel ni zones ; Démarrer ne se confond pas avec l'ouverture", () => {
    const onStart = jest.fn();
    const onOpen = jest.fn();
    const projection = flat([exercise("M1", { bodyZoneIds: ["cuisses"] }), exercise("M2", { bodyZoneIds: ["cuisses", "tronc"] })]);
    render(<SessionCatalogueCard projection={projection} onStart={onStart} onOpen={onOpen} />);
    const details = screen.getByTestId("session-card-s-details");
    expect(details.props.children.filter(Boolean)).toHaveLength(2);
    expect(within(details).queryByText(/Tapis|Sans matériel/)).toBeNull();
    expect(screen.queryByText(/Cuisses|Tronc/)).toBeNull();
    expect(sessionCatalogueCardAccessibilityLabel(projection)).not.toMatch(/Cuisses|Tronc/);
    const capsule = screen.getByTestId("session-card-s-duration-capsule");
    expect(within(capsule).getByTestId("session-card-s-duration")).toHaveStyle({ fontWeight: "600", fontSize: 12 });
    fireEvent.press(screen.getByTestId("session-card-s-start"));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(capsule.props.style).flexShrink).toBe(0);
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
describe("révision du 28/12/2026 (présentation), mise à jour le 30/12/2026", () => {
  it("pastille : 22 de haut, 12 de chaque côté (texte + 24), une ligne", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-specialty").props.style)).toMatchObject({ height: 22, paddingHorizontal: 12 });
    expect(screen.getByTestId("session-card-s-specialty-label-main").props.numberOfLines).toBe(1);
  });

  it("nom : deux lignes au plus, à côté de l'étiquette du format (30/12/2026)", () => {
    render(<SessionCatalogueCard projection={flat([exercise("M1")])} />);
    const name = screen.getByTestId("session-card-s-name");
    expect(name.props.numberOfLines).toBe(2);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-name-row").props.style)).toMatchObject({ flexDirection: "row", gap: 12 });
    // Hermann, 30/12/2026 : « Aligne le nom du format à droite de la carte » — le nom occupe le reste de la ligne.
    expect(StyleSheet.flatten(name.props.style)).toMatchObject({ flex: 1, minWidth: 0 });
  });

  it("écart de 8 entre blocs ; marges 12 haut, 8 bas, 16 côtés (liseré déduit) ; corps : objectifs puis photos (148) à 12", () => {
    render(<SessionCatalogueCard projection={flat(many(4))} />);
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s").props.style)).toMatchObject({ gap: 8, paddingTop: 11.5, paddingBottom: 7.5, paddingHorizontal: 15.5 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-body").props.style)).toMatchObject({ flexDirection: "row", gap: 12 });
    expect(StyleSheet.flatten(screen.getByTestId("session-card-s-side").props.style)).toMatchObject({ width: 148 });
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
