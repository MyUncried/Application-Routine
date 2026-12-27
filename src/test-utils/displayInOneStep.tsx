import { expect, jest } from "@jest/globals";
import { Profiler, type ReactElement } from "react";
import TestRenderer, { type ReactTestRenderer, type ReactTestRendererJSON } from "react-test-renderer";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`), demande de Hermann du 27/12/2026 : « Là
 * aussi des problème d'affichage de la page. Ne peux tu pas appliquer des principes d'affichage et des tests automatiques sur ce
 * sujet ? » ; décision du même jour sur le Calendrier : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet,
 * sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite ».
 *
 * Outil de test commun : enregistre **chaque rendu validé** (commit React) d'un écran, à travers ses lectures asynchrones, puis vérifie
 * qu'il s'est affiché en un seul temps.
 *
 * Usage :
 *   const display = recordDisplay();
 *   render(display.wrap(<Écran />));          // render de @testing-library/react-native, inchangé
 *   … lectures, `act`, `flush` du test …
 *   expectDisplayedInOneStep(display, { final: [{ testID: "x" }, "Texte"], forbidden: [{ testID: "provisoire" }], warm: true });
 *
 * Chaque rendu validé de l'écran (`Profiler`) relève l'arbre affiché à cet instant (`toJSON` du moteur de test, pris dans la même
 * validation : aucun état intermédiaire n'échappe au relevé). Les réponses arrivées dans des tâches différentes donnent des rendus
 * distincts : un test qui veut exhiber un état intermédiaire retient une lecture (promesse libérée plus tard) et vide la file entre deux
 * étapes, par tâche (`setImmediate`), comme l'application.
 *
 * Un rendu est « vide » quand il n'affiche aucun texte (coquille, fond seul). Les fondus standards ne sont pas concernés : la règle
 * porte sur le contenu, l'outil ne lit ni opacité ni position.
 */

/** Marqueur d'un état : texte (contenu exact d'un `Text`, ou partie), expression régulière sur ce contenu, ou `testID`. */
export type DisplayMarker = string | RegExp | { readonly testID: string | RegExp };

/** Rendu validé : textes affichés (contenu de chaque `Text`) et `testID` présents. */
export type DisplayFrame = {
  readonly texts: readonly string[];
  readonly testIDs: ReadonlySet<string>;
  readonly empty: boolean;
};

export type DisplayRecorder = {
  /** Élément à rendre (le `Profiler` qui relève chaque rendu). */
  readonly wrap: (element: ReactElement) => ReactElement;
  /** Rendus validés relevés, dans l'ordre (écran entier). */
  readonly frames: readonly DisplayFrame[];
  /** Rendus relevés, limités à la région de contenu `testID` (absente : rendu vide), sans les sous-arbres `except`. */
  readonly framesWithin: (testID: string | undefined, except?: readonly string[]) => readonly DisplayFrame[];
};

type Node = ReactTestRendererJSON | string;

function textOf(node: Node): string {
  if (typeof node === "string") return node;
  return (node.children ?? []).map(textOf).join("");
}

type Json = ReactTestRendererJSON | ReactTestRendererJSON[] | null;

function regionOf(json: Json, testID: string): ReactTestRendererJSON | null {
  const find = (node: Node): ReactTestRendererJSON | null => {
    if (typeof node === "string") return null;
    if (node.props.testID === testID) return node;
    for (const child of node.children ?? []) {
      const found = find(child);
      if (found !== null) return found;
    }
    return null;
  };
  for (const node of json === null ? [] : Array.isArray(json) ? json : [json]) {
    const found = find(node);
    if (found !== null) return found;
  }
  return null;
}

function frameOf(json: Json, except: ReadonlySet<string> = new Set()): DisplayFrame {
  const texts: string[] = [];
  const testIDs = new Set<string>();
  const visit = (node: Node) => {
    if (typeof node === "string") return;
    const testID = node.props.testID as unknown;
    if (typeof testID === "string" && except.has(testID)) return;
    if (typeof testID === "string") testIDs.add(testID);
    if (node.type === "Text") {
      const text = textOf(node);
      if (text.trim() !== "") texts.push(text);
      return;
    }
    for (const child of node.children ?? []) visit(child);
  };
  for (const node of json === null ? [] : Array.isArray(json) ? json : [json]) visit(node);
  return { texts, testIDs, empty: texts.length === 0 };
}

/** Le rendu montre-t-il ce marqueur ? */
export function frameShows(frame: DisplayFrame, marker: DisplayMarker): boolean {
  if (typeof marker === "string") return frame.texts.some((text) => text === marker || text.includes(marker));
  if (marker instanceof RegExp) return frame.texts.some((text) => marker.test(text));
  const id = marker.testID;
  return typeof id === "string" ? frame.testIDs.has(id) : [...frame.testIDs].some((candidate) => id.test(candidate));
}

const describeMarker = (marker: DisplayMarker) =>
  typeof marker === "string" ? `« ${marker} »` : marker instanceof RegExp ? String(marker) : `testID ${String(marker.testID)}`;

const describeFrame = (frame: DisplayFrame, index: number) =>
  `rendu ${index + 1} : ${frame.empty ? "(vide)" : frame.texts.slice(0, 12).map((text) => `« ${text} »`).join(", ")}${frame.texts.length > 12 ? ", …" : ""}`;

/**
 * Commence l'enregistrement : à appeler juste avant le `render` de l'écran. Le moteur de test créé par ce `render` est retenu (un seul)
 * pour relever l'arbre à chaque rendu validé.
 */
export function recordDisplay(): DisplayRecorder {
  const frames: DisplayFrame[] = [];
  const trees: Json[] = [];
  const push = (json: Json) => {
    trees.push(json);
    frames.push(frameOf(json));
  };
  let renderer: ReactTestRenderer | null = null;
  let missedFirst = false;
  const original = TestRenderer.create;
  const spy = jest.spyOn(TestRenderer, "create").mockImplementation(((...args: Parameters<typeof TestRenderer.create>) => {
    spy.mockRestore();
    const created = original(...args);
    renderer = created;
    // Racine synchrone (sans rendu concurrent) : le premier rendu a été validé avant le retour de `create`.
    if (missedFirst) push(created.toJSON());
    return created;
  }) as typeof TestRenderer.create);
  const capture = () => {
    if (renderer === null) {
      missedFirst = true;
      return;
    }
    push(renderer.toJSON());
  };
  return {
    wrap: (element) => (
      <Profiler id="display-in-one-step" onRender={capture}>
        {element}
      </Profiler>
    ),
    frames,
    framesWithin: (testID, except = []) => trees.map((json) => frameOf(testID === undefined ? json : regionOf(json, testID), new Set(except))),
  };
}

export type OneStepExpectation = {
  /** Marqueurs de l'état final : tous présents dès le premier rendu non vide, puis dans chaque rendu suivant. */
  readonly final: readonly DisplayMarker[];
  /** Marqueurs interdits (état provisoire, structure de substitution) : jamais affichés. */
  readonly forbidden?: readonly DisplayMarker[];
  /** Cache chaud : le tout premier rendu est déjà l'état final (aucun rendu vide avant). */
  readonly warm?: boolean;
  /**
   * Région de contenu (`testID`) : seuls les rendus de cette région sont examinés — le cadre permanent de l'écran (onglets, en-tête,
   * navigation de dates), affiché avant les données, n'en fait pas partie. Absente d'un rendu : ce rendu est vide.
   */
  readonly within?: string;
  /** Sous-arbres (`testID`) exclus de l'examen : cadre permanent placé dans la région (en-tête des jours d'un tableau, par exemple). */
  readonly except?: readonly string[];
};

/**
 * Vérifie qu'un écran s'est affiché en un seul temps : le premier rendu non vide contient déjà tous les marqueurs de l'état final, et
 * les rendus suivants les gardent ; aucun marqueur interdit n'apparaît jamais ; en cache chaud, le premier rendu est déjà l'état final.
 */
export function expectDisplayedInOneStep(recorder: DisplayRecorder, expectation: OneStepExpectation): void {
  const frames =
    expectation.within === undefined && expectation.except === undefined ? recorder.frames : recorder.framesWithin(expectation.within, expectation.except);
  const failures: string[] = [];
  const firstShown = frames.findIndex((frame) => !frame.empty);
  if (frames.length === 0) failures.push("aucun rendu relevé (l'élément rendu est-il `display.wrap(…)` ?)");
  else if (firstShown < 0) failures.push("l'écran n'a jamais rien affiché");
  else {
    if (expectation.warm === true && firstShown !== 0) failures.push(`cache chaud : ${firstShown} rendu(s) vide(s) avant le contenu`);
    frames.slice(firstShown).forEach((frame, offset) => {
      const missing = expectation.final.filter((marker) => !frameShows(frame, marker));
      if (missing.length > 0)
        failures.push(
          `${offset === 0 ? "premier rendu non vide" : "rendu suivant"} incomplet (${describeFrame(frame, firstShown + offset)}) — absents : ${missing.map(describeMarker).join(", ")}`,
        );
    });
  }
  frames.forEach((frame, index) => {
    const shown = (expectation.forbidden ?? []).filter((marker) => frameShows(frame, marker));
    if (shown.length > 0) failures.push(`marqueur interdit affiché (${describeFrame(frame, index)}) : ${shown.map(describeMarker).join(", ")}`);
  });
  // Message lisible : chaque écart, puis la suite des rendus relevés.
  expect({ failures, frames: frames.map(describeFrame) }).toEqual({ failures: [], frames: expect.any(Array) });
}
