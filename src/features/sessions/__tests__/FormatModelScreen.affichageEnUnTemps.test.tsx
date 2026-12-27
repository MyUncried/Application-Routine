import { afterEach, describe, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import { Image } from "expo-image";
import { useMemo, useState, type ReactNode } from "react";

import type { Movement } from "@/domain/activities/Movement";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { appendModelToDraft, buildModelElements, initialAnswers, initialMovementValues } from "@/domain/sessions/formatModels";
import { createEmptyDraft, createExerciseDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import { structureCircuits } from "@/domain/sessions/structure";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { MovementCatalogueEntry } from "@/features/activities/MovementCatalogueService";
import { loadPhotoThumbnail, resetPhotoThumbnailsForTests } from "@/features/activities/photoThumbnails";
import { FormatModelDraftProvider } from "@/features/sessions/FormatModelDraftContext";
import { FormatModelScreen } from "@/features/sessions/FormatModelScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») — lot 1, résumé du format
 * (fenêtre du format rouverte depuis la Composition) : les lignes des mouvements s'affichent d'emblée avec leurs photos, jamais des carrés
 * gris puis les images.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `generated-${++counter}`) };
});
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), dismiss: jest.fn() }),
    useNavigation: () => ({ getState: () => ({ index: 0, routes: [{ name: "format-summary", params: mockParams }] }), dispatch: jest.fn() }),
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});

// Miniatures réelles (`photoThumbnails`, remplacé par `jest.setup.js` ailleurs) : `Image.loadAsync` retenu par le test.
jest.unmock("@/features/activities/photoThumbnails");
type ImageWithLoad = { loadAsync?: (source: unknown, options?: unknown) => Promise<unknown> };
afterEach(() => {
  resetPhotoThumbnailsForTests();
  delete (Image as unknown as ImageWithLoad).loadAsync;
});

const photoOf = (id: string) => `file:///photos/${id}.jpg`;
const movement = (id: string): Movement => ({
  id,
  name: `Mvt ${id}`,
  description: null,
  media: [{ asset: { kind: "PHOTO", uri: photoOf(id), mimeType: "image/jpeg" } } as unknown as Movement["media"][number]],
  categoryId: "cardio",
  bodyZoneIds: [],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});
const ENTRIES: readonly MovementCatalogueEntry[] = ["movement-m1", "movement-m2"].map((id) => ({ movement: movement(id), level: null, exerciseCount: 1, archived: false }));

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  const value = useMemo<SessionDraftContextValue>(
    () =>
      ({
        draft,
        updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
        suggestDraftName: jest.fn(),
        resetDraft: jest.fn(),
        hydrateFromSession: jest.fn(),
      }) as unknown as SessionDraftContextValue,
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

/** Séance avec un For time posé (deux mouvements du Catalogue) ; le résumé le rouvre (`circuitId`). */
function draftWithForTime(): { readonly draft: SessionDraft; readonly cardId: string } {
  let n = 0;
  const newId = () => `f${++n}`;
  const answers = initialAnswers("FOR_TIME");
  const movements = ["m1", "m2"].map((id) => {
    const base = { ...createExerciseDraft(id, 0), name: `Mvt movement-${id}`, sourceMovementId: `movement-${id}`, structuralPosition: "BEFORE_TOUR" as const, executionParameters: durationParameters(30, 1) };
    return { exercise: base, values: { ...initialMovementValues("FOR_TIME", answers, base), volumes: [21, 15, 9], loads: [null, null, null] } };
  });
  const draft = appendModelToDraft({ ...createEmptyDraft(), name: "Séance" } as SessionDraft, buildModelElements("FOR_TIME", answers, movements, newId), newId);
  return { draft, cardId: structureCircuits(draft.structure!)[0]!.id };
}

function held<T>(value: T) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    release: () => release(),
    read: async () => {
      await gate;
      return value;
    },
  };
}

const tick = () =>
  act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });

function mount(catalogue: { readonly listEntries: () => Promise<readonly MovementCatalogueEntry[]>; readonly cachedEntries: () => readonly MovementCatalogueEntry[] | undefined }) {
  const { draft, cardId } = draftWithForTime();
  mockParams = { model: "FOR_TIME", circuitId: cardId };
  const service = {
    supportsMovementSearch: true,
    movementCatalogue: catalogue,
    listMovementChoices: async () => [],
    listBodyZones: async () => [],
    listLabels: async () => [],
    listCategories: async () => [],
  } as unknown as ActivityDefinitionService;
  const display = recordDisplay();
  render(
    display.wrap(
      <TestSafeAreaProvider>
        <ActivityDefinitionServiceContext.Provider value={service}>
          <DraftHost initial={draft}>
            <FormatModelDraftProvider>
              <FormatModelScreen stage="summary" />
            </FormatModelDraftProvider>
          </DraftHost>
        </ActivityDefinitionServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return display;
}

/** Lignes des deux mouvements, chacune avec sa photo (`…-photo-image`). */
const FINAL = ["Mvt movement-m1", "Mvt movement-m2", { testID: /-photo-image$/ }] as const;
/** Place réservée grise d'une photo en chargement. */
const FORBIDDEN = [{ testID: /-photo-fallback$/ }] as const;
const CONTENT = { within: "format-content-fade" } as const;

describe("Résumé du format — affichage en un temps (27/12/2026)", () => {
  it("à froid : rien, puis les lignes avec leurs photos d'un coup (mouvements, puis miniatures arrivées après)", async () => {
    const thumbnails = held({ width: 288, height: 236 });
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(thumbnails.read);
    const entries = held(ENTRIES);
    const display = mount({ listEntries: entries.read, cachedEntries: () => undefined });
    for (let i = 0; i < 5; i += 1) await tick();
    entries.release();
    for (let i = 0; i < 5; i += 1) await tick();
    thumbnails.release();
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, ...CONTENT });
  });

  it("à chaud (mouvements et miniatures en mémoire) : lignes et photos dès le premier rendu", async () => {
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(async () => ({ width: 288, height: 236 }));
    await Promise.all(["movement-m1", "movement-m2"].map((id) => loadPhotoThumbnail(photoOf(id))));
    const display = mount({ listEntries: async () => ENTRIES, cachedEntries: () => ENTRIES });
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, warm: true, ...CONTENT });
  });
});
