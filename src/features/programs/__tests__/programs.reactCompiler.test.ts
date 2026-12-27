import { describe, expect, it } from "@jest/globals";
import { transformSync } from "@babel/core";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 ; audit indépendant, nuance « React Compiler actif ») : la
 * mémoïsation de la modale du programme et du carrousel est celle du React Compiler (`reactCompiler: true`, appliqué par Metro, pas par
 * Jest). Ce test vérifie que le compilateur compile bien chaque composant de ces fichiers : un composant qu'il refuse n'est plus mémoïsé du
 * tout sur l'iPhone. Avant le 27/12/2026, `ProgramSheetScreen` était refusé (appel récursif, écriture d'une référence et dépôt pendant le
 * rendu, chaînage optionnel dans un `try`).
 */
function compile(file: string) {
  const events: { kind: string; fnName?: string | null }[] = [];
  transformSync(readFileSync(file, "utf8"), {
    filename: file,
    babelrc: false,
    configFile: false,
    presets: [[require.resolve("@babel/preset-typescript"), { isTSX: true, allExtensions: true }]],
    plugins: [[require.resolve("babel-plugin-react-compiler"), { panicThreshold: "none", logger: { logEvent: (_: unknown, event: { kind: string; fnName?: string | null }) => events.push(event) } }]],
  });
  return events;
}

describe("React Compiler : écrans des programmes compilés", () => {
  it.each([
    ["ProgramSheetScreen.tsx", "ProgramSheetScreen"],
    ["ProgramActiveCarousel.tsx", "ProgramActiveCarousel"],
    ["ProgramPlan.tsx", null],
  ])("%s : aucun composant refusé", (name, component) => {
    const events = compile(join(__dirname, "..", name));
    expect(events.filter((event) => event.kind === "CompileError" || event.kind === "PipelineError")).toEqual([]);
    if (component !== null) expect(events.some((event) => event.kind === "CompileSuccess" && event.fnName === component)).toBe(true);
  });
});
