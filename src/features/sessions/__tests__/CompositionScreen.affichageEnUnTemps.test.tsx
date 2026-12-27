import { afterEach, describe, it, jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import { Image } from "expo-image";
import { useMemo, useState, type ReactNode } from "react";

import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { Category } from "@/domain/categories/Category";
import type { DraftMediaItem } from "@/domain/media/ActivityMedia";
import { createEmptyDraft, createExerciseDraft, type SessionDraft } from "@/domain/sessions/SessionDraft";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { loadPhotoThumbnail, resetPhotoThumbnailsForTests } from "@/features/activities/photoThumbnails";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { CompositionScreen } from "@/features/sessions/CompositionScreen";
import { SessionDraftContext, type SessionDraftContextValue, type SessionDraftUpdate } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») — lot 1, Composition de séance :
 * les cartes s'affichent d'emblée complètes — vignette comprise (miniature de la photo, jamais la place réservée grise puis l'image) —,
 * Zones, Catégorie et rang de niveau connus (D-582 : ils ne sont pas écrits sur la carte ; le rang est lu par VoiceOver).
 */

// Miniatures réelles (`photoThumbnails`, remplacé par `jest.setup.js` ailleurs) : `Image.loadAsync` retenu par le test.
jest.unmock("@/features/activities/photoThumbnails");
const PHOTO = "file:///photos/fentes.jpg";
type ImageWithLoad = { loadAsync?: (source: unknown, options?: unknown) => Promise<unknown> };
afterEach(() => {
  resetPhotoThumbnailsForTests();
  delete (Image as unknown as ImageWithLoad).loadAsync;
});

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("expo-crypto", () => {
  let counter = 0;
  return { randomUUID: jest.fn(() => `generated-${++counter}`) };
});
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactActual = require("react") as typeof import("react");
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }),
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => callback(), []);
    },
  };
});
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: () => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }),
}));

const ZONES: readonly BodyZone[] = [{ id: "cuisses", name: "Cuisses" } as BodyZone];
const CATEGORIES: readonly Category[] = [
  { id: "cardio", name: "Cardio", canonicalKey: "cardio", color: "#3B82F6", isPredefined: true, displayOrder: 1, isActive: true, createdAt: "2026-01-01T00:00:00.000Z" },
];
const POSITIONS: ReadonlyMap<string, MovementLevelPosition> = new Map([["movement-a", { rank: 2, total: 3 }]]);

function DraftHost({ initial, children }: { initial: SessionDraft; children: ReactNode }) {
  const [draft, setDraft] = useState(initial);
  const value = useMemo<SessionDraftContextValue>(
    () => ({
      draft,
      updateDraft: (update: SessionDraftUpdate) => setDraft((current) => ({ ...current, ...(typeof update === "function" ? update(current) : update) })),
      resetDraft: jest.fn(),
    }),
    [draft],
  );
  return <SessionDraftContext.Provider value={value}>{children}</SessionDraftContext.Provider>;
}

const draft = (): SessionDraft => ({
  ...createEmptyDraft(),
  name: "Séance",
  exercises: [
    {
      ...createExerciseDraft("a", 0),
      name: "Fentes",
      sourceMovementId: "movement-a",
      categoryId: "cardio",
      bodyZoneIds: ["cuisses"],
      executionParameters: durationParameters(30, 1),
      media: [{ asset: { kind: "PHOTO", uri: PHOTO, mimeType: "image/jpeg" } } as unknown as DraftMediaItem],
    },
  ],
});

/** Lecture retenue, libérée par le test. */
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

function mount(service: ActivityDefinitionService) {
  const display = recordDisplay();
  render(
    display.wrap(
      <TestSafeAreaProvider>
        <ActivityDefinitionServiceContext.Provider value={service}>
          <ReferentialServiceContext.Provider value={{ listLabels: async () => [] } as unknown as ReferentialService}>
            <DraftHost initial={draft()}>
              <CompositionScreen />
            </DraftHost>
          </ReferentialServiceContext.Provider>
        </ActivityDefinitionServiceContext.Provider>
      </TestSafeAreaProvider>,
    ),
  );
  return display;
}

/** Carte complète : nom et vignette. */
const FINAL = ["Fentes", { testID: "composition-exercise-media-image" }] as const;
/** Place réservée grise de la vignette : état provisoire. */
const FORBIDDEN = [{ testID: "composition-exercise-media-placeholder" }] as const;

describe("Composition de séance — affichage en un temps (27/12/2026)", () => {
  it("à froid : cartes complètes d'emblée, même quand miniature, Zones, Catégories et niveaux arrivent l'un après l'autre", async () => {
    const thumbnail = held({ width: 288, height: 236 });
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(thumbnail.read);
    const zones = held(ZONES);
    const categories = held(CATEGORIES);
    const positions = held(POSITIONS);
    const display = mount({
      listBodyZones: zones.read,
      listCategories: categories.read,
      listLabels: async () => [],
      listMovementLevelPositions: positions.read,
    } as unknown as ActivityDefinitionService);
    for (let i = 0; i < 5; i += 1) await tick();
    categories.release();
    for (let i = 0; i < 5; i += 1) await tick();
    zones.release();
    for (let i = 0; i < 5; i += 1) await tick();
    positions.release();
    for (let i = 0; i < 5; i += 1) await tick();
    thumbnail.release();
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, except: ["screen-header"] });
  });

  it("à chaud (miniature et référentiels en mémoire) : cartes complètes dès le premier rendu", async () => {
    (Image as unknown as ImageWithLoad).loadAsync = jest.fn(async () => ({ width: 288, height: 236 }));
    await loadPhotoThumbnail(PHOTO);
    const display = mount({
      listBodyZones: async () => ZONES,
      listCategories: async () => CATEGORIES,
      listLabels: async () => [],
      listMovementLevelPositions: async () => POSITIONS,
      cachedBodyZones: () => ZONES,
      cachedCategories: () => CATEGORIES,
      cachedMovementLevelPositions: () => POSITIONS,
    } as unknown as ActivityDefinitionService);
    for (let i = 0; i < 10; i += 1) await tick();
    expectDisplayedInOneStep(display, { final: FINAL, forbidden: FORBIDDEN, warm: true });
  });
});
