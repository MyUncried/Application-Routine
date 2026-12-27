import { describe, expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";

import { repetitionParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { createEmptyDraft, createExerciseDraft, type SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import type { ImportedMovementInfo } from "@/features/catalogue/importedMovements";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { ExerciseSheet } from "@/features/sessions/ExerciseSheet";
import { SessionDraftContext, type SessionDraftContextValue } from "@/features/sessions/SessionDraftContext";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";

/**
 * Fiche ouverte depuis la Composition — Hermann, 27/12/2026 : « Oui, les montrer. La fiche doit afficher la même information quel que
 * soit le chemin d'accès. Une ligne vide alors que des spécialités sont saisies est un défaut. Sans spécialité saisie, la ligne est
 * masquée plutôt qu'affichée vide. » Jest ne prouve pas le rendu sur iPhone.
 */

jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return { ...actual, useRouter: () => ({ push: jest.fn(), back: jest.fn() }) };
});
const mockImportedInfo = jest.fn<(id: string) => Promise<ImportedMovementInfo | null>>(async () => null);
jest.mock("@/features/catalogue/importedMovements", () => {
  const actual = jest.requireActual("@/features/catalogue/importedMovements") as object;
  return { ...actual, importedMovementInfo: (id: string) => mockImportedInfo(id) };
});

const service = {
  supportsMediaImport: false,
  resolveMediaUri: (uri: string) => `file:///${uri}`,
  leaseDraftMedia: jest.fn(),
  importPendingMedia: jest.fn(async () => null),
  listBodyZones: jest.fn(async () => [{ id: "jambes", name: "Jambes" }]),
} as unknown as ActivityDefinitionService;
const profileService = {
  getProfile: jest.fn(async () => ({
    sideChangeRecoverySecondsDefault: 0,
    exerciseCountdownSecondsDefault: 5,
    exerciseEndSecondsDefault: 0,
    postActivityRecoverySecondsDefault: 30,
    silhouette: null,
  })),
} as unknown as ProfileService;

function referentials(specialties: ReadonlyMap<string, readonly string[]> | Promise<ReadonlyMap<string, readonly string[]>>) {
  return {
    listCategories: jest.fn(async () => []),
    listEquipment: jest.fn(async () => []),
    listMovementEquipment: jest.fn(async () => new Map()),
    listMovementSpecialties: jest.fn(() => Promise.resolve(specialties)),
  } as unknown as ReferentialService;
}

const occurrence: SessionDraftExercise = {
  ...createExerciseDraft("ex-1", 0),
  name: "Pompe",
  sourceMovementId: "pompe",
  executionParameters: repetitionParameters(10, 3, 30),
};

function sheet(referentialService: ReferentialService) {
  const value: SessionDraftContextValue = {
    draft: { ...createEmptyDraft(), exercises: [occurrence] },
    updateDraft: jest.fn(),
    resetDraft: jest.fn(),
  };
  return (
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={service}>
        <ReferentialServiceContext.Provider value={referentialService}>
          <ProfileServiceContext.Provider value={profileService}>
            <SessionDraftContext.Provider value={value}>
              <ExerciseSheet exerciseId={occurrence.id} />
            </SessionDraftContext.Provider>
          </ProfileServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>
  );
}

const flush = () => act(async () => new Promise<void>((resolve) => setImmediate(resolve)));

describe("ExerciseSheet — ligne Spécialité (27/12/2026)", () => {
  it("mouvement personnel : ses spécialités saisies, libellés des 18 dans l'ordre de la classification", async () => {
    mockImportedInfo.mockResolvedValue(null);
    render(sheet(referentials(new Map([["pompe", ["yoga", "musculation"]]]))));
    await flush();
    expect(screen.getByTestId("movement-row-specialty")).toBeTruthy();
    expect(screen.getByText("Musculation, Yoga")).toBeTruthy();
  });

  it("mouvement personnel sans spécialité : ligne masquée", async () => {
    mockImportedInfo.mockResolvedValue(null);
    render(sheet(referentials(new Map())));
    await flush();
    expect(screen.getByTestId("movement-classification-card")).toBeTruthy();
    expect(screen.queryByTestId("movement-row-specialty")).toBeNull();
    expect(screen.getByTestId("movement-row-equipment")).toBeTruthy();
  });

  it("mouvement importé : ses spécialités, affichées comme avant (correspondance des 18)", async () => {
    mockImportedInfo.mockResolvedValue({
      safetyNotes: null,
      equipment: null,
      classification: { specialties: [{ label: "HYROX" }, { label: "Inconnue" }], gesturalFamilies: [] },
    } as unknown as ImportedMovementInfo);
    render(sheet(referentials(new Map())));
    await flush();
    expect(screen.getByText("Hyrox, Inconnue")).toBeTruthy();
  });

  it("affichage en un temps : la ligne Spécialité est là dès le premier affichage, jamais ajoutée ensuite", async () => {
    mockImportedInfo.mockResolvedValue(null);
    let release: (value: ReadonlyMap<string, readonly string[]>) => void = () => undefined;
    const held = new Promise<ReadonlyMap<string, readonly string[]>>((resolve) => {
      release = resolve;
    });
    const display = recordDisplay();
    render(display.wrap(sheet(referentials(held))));
    await flush();
    await flush();
    await act(async () => release(new Map([["pompe", ["cyclisme"]]])));
    await flush();
    expect(screen.getByText("Cyclisme")).toBeTruthy();
    expectDisplayedInOneStep(display, {
      within: "movement-editable-layer",
      final: [{ testID: "movement-row-specialty" }, "Cyclisme"],
    });
  });
});
