import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { act } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import type { ModelMovement, MovementValues } from "@/domain/sessions/formatModels";
import { AmrapTable, ObjectivePauseTable, SeriesTable, TableCell, tableCellOrder, withSheetFields, type CellBinding } from "@/features/sessions/FormatTables";

/**
 * Recette iPhone du 06/11/2026 (Hermann) — tableaux des Formats :
 * - t-coche-direct : « retirer (+kg), mettre les cadres oranges avec un trait sur les champs charge qui ne sont pas renseignés » ;
 *   « il faut que le bouton Suivant mette aussi le focus sur charge (Objectif > Pause > Charge > Ligne suivante) » ;
 * - r-suivant (réponse C) : Tabata, 30/30, Renforcement, Death by « et s'il y a un autre format que j'ai oublié » ;
 * - t-coche-q : « supprimer la dernière barre verticale d'un cadre si elle existe » ;
 * - n-cadres, r-colonnes, constat d : dernière colonne calée à droite avec les autres textes ;
 * - t-emom-duree, t-coche-direct : pastilles assez larges pour leur texte, en saisie comme au repos.
 * [Remarque générale e du 06/11/2026 (homogénéité des tableaux, convention des champs de valeur) : colonnes de même largeur, calées à
 * droite, valeur centrée, aucun liseré — remplace « dernière colonne calée à droite » et le liseré orange.]
 */
const cell: CellBinding = () => ({ inputRef: () => undefined, onFocus: () => undefined, onBlur: () => undefined, active: false });
const movement = (id: string, values: MovementValues): ModelMovement => ({ exercise: { id, name: id }, values }) as unknown as ModelMovement;

describe("charges des tableaux à une ligne par mouvement (c-tabata-recap, 08/11/2026)", () => {
  // [t-coche-direct (06/11/2026) : « retirer (+kg), mettre les cadres oranges avec un trait sur les champs charge qui ne sont pas
  // renseignés » ; charge toujours parcourue — remplacé le 08/11/2026 (recette de l'après-midi, c-tabata-recap, Hermann : « Il manque
  // +kg ou -kg pour choisir ou pas de mettre une charge au mouvement par ligne. ») : « +kg » / « −kg » par mouvement, comme l'AMRAP.]
  it("Tabata à deux mouvements, « Avec charge » : « +kg » sous le nom, charge sous l'Objectif sans cadre après « +kg » ; « −kg » la retire", () => {
    const onChange = jest.fn();
    const onAddLoad = jest.fn();
    render(
      <ObjectivePauseTable
        model="TABATA"
        movements={[movement("a", { mode: "DURATION", repetitions: 20 }), movement("b", { mode: "DURATION", repetitions: 20, loadOn: true, loadKg: 12 })]}
        objectiveFallback={20}
        pauseFallback={() => 10}
        withLoad
        onChange={onChange}
        onAddLoad={onAddLoad}
        cell={cell}
      />,
    );
    expect(screen.queryByTestId("format-objective-load-0")).toBeNull();
    expect(screen.getByTestId("format-objective-0-unit")).toHaveTextContent("(durée, +kg)");
    fireEvent.press(screen.getByTestId("format-objective-0-charge"));
    expect(onAddLoad).toHaveBeenCalledWith(0);
    const load = screen.getByTestId("format-objective-load-1");
    expect(load.props.value).toBe("(12 kg)");
    expect(StyleSheet.flatten(load.props.style)).toMatchObject({ backgroundColor: "transparent", fontSize: 11, fontFamily: "Inter_400Regular" });
    expect(screen.getByTestId("format-objective-1-unit")).toHaveTextContent("(durée, −kg)");
    fireEvent.press(screen.getByTestId("format-objective-1-charge"));
    expect(onChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ loadOn: false, loadKg: 12 }));
  });

  // [« Objectif → Pause → Charge → ligne suivante » — remplacé le 10/12/2026 (Hermann : « Tu peux déjà aligner tous les formats avec les
  // changements suivants : […] Clavier ») : colonne par colonne, comme l'exercice libre (D-633 (2)).]
  // [Colonne par colonne (D-673) — remplacé le 10/12/2026 (recette iPhone, Hermann : « il faut objectif > charge > pause > pause entre les
  // côtés > cadence » ; puis « tu peux déployer sur tous les formats ») : mouvement par mouvement, charge juste après l'objectif.]
  it("Suivant : mouvement par mouvement — objectif, charge (affichée sur la carte, « Avec »), puis pause ; tous les formats", () => {
    const two = [movement("a", { mode: "DURATION", repetitions: 20, loadOn: true }), movement("b", { mode: "DURATION", repetitions: 20, loadOn: true })];
    expect(tableCellOrder("TABATA", two, {})).toEqual(["obj-0", "load-0", "pause-0", "obj-1", "load-1", "pause-1"].map((key) => `${key}-0`));
    expect(tableCellOrder("STRENGTH", two, {})).toEqual(["ser-0", "obj-0", "load-0", "pause-0", "ser-1", "obj-1", "load-1", "pause-1"].map((key) => `${key}-0`));
    expect(tableCellOrder("DEATH_BY", two, {})).toEqual(["start-0", "load-0", "sinc-0", "start-1", "load-1", "sinc-1"].map((key) => `${key}-0`));
    expect(tableCellOrder("AMRAP", two, { increasingVolume: true })).toEqual(["obj-0", "load-0", "inc-0", "obj-1", "load-1", "inc-1"].map((key) => `${key}-0`));
    // Seule une charge affichée (« Avec ») est parcourue.
    const unloaded = [movement("a", { mode: "DURATION", repetitions: 20 }), movement("b", { mode: "DURATION", repetitions: 20, loadOn: true })];
    expect(tableCellOrder("TABATA", unloaded, {})).toEqual(["obj-0", "pause-0", "obj-1", "load-1", "pause-1"].map((key) => `${key}-0`));
    expect(tableCellOrder("DEATH_BY", unloaded, {})).toEqual(["start-0", "sinc-0", "start-1", "load-1", "sinc-1"].map((key) => `${key}-0`));
  });

  it("recette iPhone du 10/12/2026 : Pause entre les côtés et Cadence de la feuille du mouvement déployé, après les cases de sa ligne", () => {
    const cells = ["obj-0-0", "load-0-0", "pause-0-0", "obj-1-0", "load-1-0", "pause-1-0"];
    expect(withSheetFields(cells, 0, ["sheet:side", "sheet:beep"])).toEqual(["obj-0-0", "load-0-0", "pause-0-0", "sheet:side", "sheet:beep", "obj-1-0", "load-1-0", "pause-1-0"]);
    expect(withSheetFields(cells, 1, ["sheet:beep"])).toEqual([...cells, "sheet:beep"]);
    // Tableau des séries : après la dernière série du mouvement.
    expect(withSheetFields(["obj-0-0", "obj-0-1", "obj-1-0", "obj-1-1"], 0, ["sheet:beep"])).toEqual(["obj-0-0", "obj-0-1", "sheet:beep", "obj-1-0", "obj-1-1"]);
  });

  it("tableau des séries : mouvement par mouvement, chaque série avec sa charge ; blocs parcourus l'un après l'autre", () => {
    const two = [movement("a", { mode: "REPETITIONS", repetitions: 10, loadOn: true }), movement("b", { mode: "REPETITIONS", repetitions: 10, loadOn: true })];
    expect(tableCellOrder("EMOM", two, { seriesCount: 2 })).toEqual([
      "obj-0-0", "load-0-0", "obj-0-1", "load-0-1",
      "obj-1-0", "load-1-0", "obj-1-1", "load-1-1",
    ]);
    // AMRAP : le bloc Buy-in (affiché en premier) est parcouru avant la boucle, quelle que soit la place du mouvement dans la liste.
    const loopFirst: ModelMovement[] = [movement("loop", { mode: "REPETITIONS", repetitions: 10 }), { ...movement("in", { mode: "REPETITIONS", repetitions: 5 }), buyIn: true as const }];
    expect(tableCellOrder("AMRAP", loopFirst, {})).toEqual(["obj-1-0", "obj-0-0"]);
  });

  // Recette du 12/12/2026 (r1112-fortime-pause-dernier-tour KO, « le focus ne s'y arrête pas ») : D-681 (19).
  it("For time, Pause entre les séries Avec : la pause du dernier tour d'un mouvement suivi dans son bloc est parcourue ; pas celle du dernier mouvement", () => {
    const loop = [movement("a", { mode: "REPETITIONS", repetitions: 10, pauseOn: true }), movement("b", { mode: "REPETITIONS", repetitions: 10, pauseOn: true })];
    expect(tableCellOrder("FOR_TIME", loop, { roundCount: 2 })).toEqual([
      "obj-0-0", "pause-0-0", "obj-0-1", "pause-0-1",
      "obj-1-0", "pause-1-0", "obj-1-1",
    ]);
  });
});

describe("présentation des tableaux (t-coche-q ; remarque e du 06/11 ; spécification du 08/11)", () => {
  // [Trait sous chaque ligne sauf la dernière ; colonnes mesurées (56 au moins) ; Max de 26 calé à droite — remplacés le 08/11/2026 :
  // séparateur en haut de chaque ligne, colonnes de 44, radio centré (spécification de Hermann, B §4.1 à §4.4).]
  it("AMRAP : cellules de 44 sans fond ; Max de 44, radio centré ; tableau sans fond propre", () => {
    render(
      <AmrapTable
        movements={[movement("a", { mode: "REPETITIONS", repetitions: 10, max: false }), movement("b", { mode: "REPETITIONS", repetitions: 8, max: false })]}
        increasing={false}
        withLoad={false}
        onChange={() => undefined}
        cell={cell}
      />,
    );
    const objective = StyleSheet.flatten(screen.getByTestId("format-amrap-reps-1").props.style);
    expect(objective).toMatchObject({ width: 44, textAlign: "center", height: 24, borderRadius: 10, borderWidth: 0, paddingHorizontal: 0, backgroundColor: "transparent" });
    expect(StyleSheet.flatten(screen.getByTestId("format-amrap-max-1").props.style)).toMatchObject({ width: 44 });
    expect(StyleSheet.flatten(screen.getByTestId("format-amrap-radio-1").props.style)).toMatchObject({ width: 20, top: 12, left: 12 });
    expect(StyleSheet.flatten(screen.getByTestId("format-amrap-table").props.style).backgroundColor).toBeUndefined();
  });

  it("tableau des séries : toutes les séries au même cadre de 44, centré, sans fond (Progression)", () => {
    render(
      <SeriesTable
        model="PROGRESSION"
        movements={[movement("a", { mode: "REPETITIONS", cells: [{ repetitions: 10, loadKg: null }, { repetitions: 12, loadKg: null }, { repetitions: 14, loadKg: null }] })]}
        count={3}
        withLoad={false}
        onChange={() => undefined}
        cell={cell}
      />,
    );
    const last = StyleSheet.flatten(screen.getByTestId("format-progression-0-2-reps").props.style);
    const first = StyleSheet.flatten(screen.getByTestId("format-progression-0-0-reps").props.style);
    expect(last).toMatchObject({ textAlign: "center", backgroundColor: "transparent", width: 44 });
    expect(first.width).toBe(last.width);
    expect(StyleSheet.flatten(screen.getByTestId("format-progression-table").props.style).backgroundColor).toBeUndefined();
  });
});

describe("pastilles à la largeur de leur texte (t-emom-duree, t-coche-direct)", () => {
  it("une pastille est dimensionnée par un texte invisible identique, en saisie comme au repos", () => {
    render(<TableCell kind="duration" value={750} badge format={() => "12 min 30"} onChange={() => undefined} label="intervalle" testID="interval" />);
    const sizer = () => screen.UNSAFE_getAllByType(Text).find((node) => StyleSheet.flatten(node.props.style).opacity === 0);
    expect(sizer()?.props.children).toBe("12 min 30");
    expect(StyleSheet.flatten(screen.getByTestId("interval").props.style)).toMatchObject({ position: "absolute", left: 0, right: 0 });
    fireEvent(screen.getByTestId("interval"), "focus");
    expect(sizer()?.props.children).toBe("12:30");
  });
});

describe("tableau des séries : la colonne suivante apparaît au focus (t-coche-q), lentement (remarque B du 06/11)", () => {
  it("focus sur la dernière colonne visible : décalage animé d'une colonne ; sur la dernière série : aucun décalage de plus", () => {
    jest.useFakeTimers();
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo").mockImplementation(() => undefined);
    const cells = Array.from({ length: 6 }, (_, at) => ({ repetitions: 10 + at, loadKg: null }));
    render(<SeriesTable model="PROGRESSION" movements={[movement("a", { mode: "REPETITIONS", cells })]} count={6} withLoad={false} onChange={() => undefined} cell={cell} />);
    // Spécification de Hermann du 08/11/2026 (A §4.1) : colonnes de 44 séparées de 12 (pas de 56), trois visibles (44 × 3 + 12 × 2 = 156) ;
    // zone défilante = écart de 12 avec le nom + 156 + marge droite de 16. [Largeur mesurée, écart de 8 — remplacés le 08/11/2026.]
    expect(StyleSheet.flatten(screen.getByTestId("format-progression-series").props.style).width).toBe(12 + 156 + 16);
    fireEvent(screen.getByTestId("format-progression-0-2-reps"), "focus");
    // Pas de saut : après 100 ms, le tableau n'a fait qu'une partie du chemin.
    act(() => {
      jest.advanceTimersByTime(100);
    });
    const midway = (scrollTo.mock.calls.at(-1)?.[0] as { x: number }).x;
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(56);
    act(() => {
      jest.advanceTimersByTime(600);
    });
    // Colonnes 0 à 3 visibles : décalage d'une colonne (44 + 12).
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 56, animated: false });
    fireEvent(screen.getByTestId("format-progression-0-5-reps"), "focus");
    act(() => {
      jest.advanceTimersByTime(600);
    });
    // Dernière série : elle est seulement rendue visible (6 × 56 − 12 − 156).
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 6 * 56 - 12 - 156, animated: false });
    scrollTo.mockRestore();
    jest.useRealTimers();
  });

  // [« largeur par colonne (y-format-cadres, 07/11/2026) : chaque colonne prend son plus large champ » et « a-amrap-table (08/11/2026) :
  // titre mesuré, colonne Charge à la largeur de son titre ou de sa valeur » — remplacés le 08/11/2026 par la spécification de Hermann
  // (A §4.1, B §4.1 : largeur fixe de 44 ; « La largeur ne varie jamais »).]
  it("spécification du 08/11 : largeur fixe de 44 quelle que soit la valeur (durée longue comprise), plus aucune mesure", () => {
    render(
      <AmrapTable
        movements={[movement("a", { mode: "DURATION", repetitions: 1359, max: false }), movement("b", { mode: "REPETITIONS", repetitions: 8, max: false })]}
        increasing
        withLoad
        onChange={() => undefined}
        cell={cell}
      />,
    );
    expect(screen.getByTestId("format-amrap-reps-0").props.value).toBe("22′39″");
    for (const id of ["format-amrap-reps-0", "format-amrap-reps-1", "format-amrap-increment-0"]) {
      expect(StyleSheet.flatten(screen.getByTestId(id).props.style).width).toBe(44);
    }
    expect(screen.queryByTestId("format-amrap-reps-0-measure", { includeHiddenElements: true })).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("format-amrap-max-0").props.style).width).toBe(44);
  });
});
