import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues, type FormatModelKey } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import { withLocalMovements } from "@/domain/sessions/testing/draftMovements";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => "generated-id") }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const R = require("react") as typeof import("react");
  return { ...actual, useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }), useNavigation: () => ({ getState: () => ({ routes: [] }), dispatch: jest.fn() }), useLocalSearchParams: () => ({}), useFocusEffect: (cb: () => void) => { R.useEffect(() => cb(), []); } };
});
const mockExitGuard = jest.fn();
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({ useCompositionExitGuard: (a: boolean, b: () => void) => mockExitGuard(a, b) }));
const ads = { listBodyZones: jest.fn(async () => []), listLabels: jest.fn(async () => []), listCategories: jest.fn(async () => []) } as unknown as ActivityDefinitionService;
const rs = { listLabels: jest.fn(async () => []) } as unknown as ReferentialService;
const probe: { draft: SessionDraft | null } = { draft: null };
function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  useLayoutEffect(() => { probe.draft = draft; });
  const value = useMemo<SessionDraftContextValue>(() => ({ draft, updateDraft: (u: SessionDraftUpdate) => setDraft((c) => ({ ...c, ...(typeof u === "function" ? u(c) : u) })), resetDraft: jest.fn() }), [draft]);
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}
function exercise(id: string): SessionDraftExercise {
  return { ...createExerciseDraft(id, 0), name: `Exercice ${id}`, structuralPosition: "BEFORE_TOUR", executionParameters: durationParameters(30, 1) };
}
const hidden = { includeHiddenElements: true } as const;
const lay = (id: string, y: number, h: number) => fireEvent(screen.getByTestId(id, hidden), "layout", { nativeEvent: { layout: { x: 0, y, width: 354, height: h } } });
type Item = { kind: "F"; key: FormatModelKey; n: number } | { kind: "E"; id: string };
function build(items: Item[]) {
  let draft = { ...createEmptyDraft(), name: "Séance" } as SessionDraft;
  let c = 0;
  for (const it of items) {
    const newId = () => `x${++c}`;
    if (it.kind === "E") { draft = appendModelToDraft(draft, [{ kind: "EXERCISE", exercise: exercise(it.id) }], newId); continue; }
    const answers = initialAnswers(it.key);
    const mv = Array.from({ length: it.n }, (_, i) => `${it.key.toLowerCase()}m${i}`).map((id) => ({ exercise: exercise(id), values: { ...initialMovementValues(it.key, answers, exercise(id)), volumes: [10], repetitions: 10 } }));
    draft = appendModelToDraft(draft, buildModelElements(it.key, answers, mv, newId), newId);
  }
  return withLocalMovements(draft);
}
const order = () => probe.draft!.structure!.elements.map((e) => (e.kind === "CIRCUIT" ? `F:${e.circuit.originModel}` : e.kind === "EXERCISE" ? e.exercise : e.kind)).join(" ");
let os: typeof Platform.OS;
beforeAll(() => { os = Platform.OS; Platform.OS = "ios"; });
afterAll(() => { Platform.OS = os; });
beforeEach(() => { mockExitGuard.mockReset(); mockExitGuard.mockReturnValue({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }); });

async function run(items: Item[], dragIndex: number, dys: number[], holdMs: number, hs: number[] = []) {
  const draft = build(items);
  render(<TestSafeAreaProvider><ActivityDefinitionServiceContext.Provider value={ads}><ReferentialServiceContext.Provider value={rs}><DraftHost initial={draft}><CompositionScreen /></DraftHost></ReferentialServiceContext.Provider></ActivityDefinitionServiceContext.Provider></TestSafeAreaProvider>);
  await act(async () => undefined);
  const els = probe.draft!.structure!.elements;
  const tops: number[] = []; let yy = 0; els.forEach((_, i) => { tops.push(yy); yy += (hs[i] ?? 80) + 20; });
  els.forEach((e, i) => {
    const h = hs[i] ?? 80;
    if (e.kind === "EXERCISE") lay(`composition-layout-exercise-${e.exercise}`, tops[i]!, h);
    if (e.kind === "CIRCUIT") { lay(`composition-layout-circuit-${e.circuit.id}`, tops[i]!, h); lay(`composition-layout-circuit-${e.circuit.id}-header-frame`, 0, h); }
  });
  const src = els[dragIndex]!;
  const y0 = tops[dragIndex]! + (hs[dragIndex] ?? 80) / 2;
  let target;
  if (src.kind === "EXERCISE") {
    target = screen.getByTestId(`composition-activity-${src.exercise}`, hidden);
    fireEvent(target, "touchStart", { nativeEvent: { pageX: 100, pageY: y0 } });
    fireEvent(screen.getByTestId(`composition-exercise-row-${src.exercise}`), "longPress");
  } else if (src.kind === "CIRCUIT") {
    target = screen.getByTestId(`composition-layout-circuit-${src.circuit.id}`, hidden);
    fireEvent(target, "touchStart", { nativeEvent: { pageX: 100, pageY: y0 } });
    fireEvent(screen.getByTestId(`composition-layout-circuit-${src.circuit.id}-format-card-row`, hidden), "longPress");
  } else throw new Error();
  for (const dy of dys) {
    fireEvent(target, "responderMove", { nativeEvent: { pageX: 100, pageY: y0 - dy } });
    if (holdMs > 0) await act(async () => { await new Promise((r) => setTimeout(r, holdMs)); });
  }
  const last = dys[dys.length - 1]!;
  fireEvent(target, "touchEnd", { nativeEvent: { pageX: 100, pageY: y0 - last, touches: [] } });
  await act(async () => { await new Promise((r) => setTimeout(r, 400)); });
  return order();
}

const P: Item = { kind: "F", key: "PROGRESSION", n: 1 };
const EM: Item = { kind: "F", key: "EMOM", n: 2 };
const TB: Item = { kind: "F", key: "TABATA", n: 2 };
/*
 * Recette iPhone du 06/12/2026 (Hermann) : « un exercice libre en deuxième position, je ne peux pas le mettre en première position
 * devant Progression, ni aucun autre format » ; « je peux faire passer les formats de la troisième ou de la quatrième position à la
 * première, mais pas le format qui est en deuxième ». Avant la correction, une carte saisie nettement plus haute que la première, en
 * butée haute (bornée au haut de la place la plus haute), visait encore sa propre place (cas src 160 et 200 de A et B en échec).
 */
describe("Recette du 06/12/2026 — carte portée en butée haute : première place", () => {
  const sizes: [number, number][] = [];
  for (const hp of [60, 80, 120]) for (const hs of [80, 120, 160, 200]) sizes.push([hp, hs]);
  it.each(sizes)("exercice libre 2e devant Progression (hauteurs %i / %i)", async (hp, hs) => {
    expect(await run([P, { kind: "E", id: "e1" }, EM], 1, [30, 150, 600], 0, [hp, hs, 100])).toBe("e1 progressionm0 F:EMOM");
  });
  it.each(sizes)("format 2e devant Progression (hauteurs %i / %i)", async (hp, hs) => {
    expect(await run([P, EM, TB], 1, [30, 150, 600], 0, [hp, hs, 100])).toBe("F:EMOM progressionm0 F:TABATA");
  });
  it.each(sizes)("format 3e devant Progression (hauteurs %i / %i)", async (hp, hs) => {
    expect(await run([P, EM, TB], 2, [30, 150, 300, 800], 0, [hp, 100, hs])).toBe("F:TABATA progressionm0 F:EMOM");
  });
  it("exercice libre 2e devant un EMOM", async () => {
    expect(await run([EM, { kind: "E", id: "e1" }, P], 1, [30, 600], 0, [80, 200, 80])).toBe("e1 F:EMOM progressionm0");
  });
  it("porté sans atteindre la butée : reste à sa place", async () => {
    expect(await run([P, { kind: "E", id: "e1" }, EM], 1, [20], 0, [80, 200, 100])).toBe("progressionm0 e1 F:EMOM");
  });
});
