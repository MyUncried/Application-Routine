import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { Movement } from "@/domain/activities/Movement";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MovementSelectionScreen } from "@/features/activities/MovementSelectionScreen";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { markMovementsPinnedForSelection, movementsPinnedForSelection } from "@/features/sessions/formatCatalogueSelection";
import { takeMovementsHandedToFormat } from "@/features/sessions/movementExercises";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";

/**
 * Recette du 04/12/2026, ligne cf2-modifier-mvts (KO, Hermann : « à la modification de la liste des mouvements déjà sélectionnés dans un
 * format, la modale du catalogue doit s'afficher avec les mouvements déjà sélectionnés en première position, figés, la liste leur passe
 * dessous. Si on désélectionne un mouvement, il sort de la liste figée ; sélectionner un ou plusieurs mouvements le/les place en position
 * figée ») — modale de sélection ouverte par « + Modifier » d'un format déplié (comportement du catalogue du format, D-572).
 */

const mockBack = jest.fn();
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: jest.fn(), back: mockBack, setParams: jest.fn() }),
    useLocalSearchParams: () => ({ purpose: "format-loop" }),
  };
});

const NOW = "2026-12-04T09:00:00.000Z";
let database: NodeSqliteDatabase;
let sequence = 0;
const movements = () => new SqliteMovementRepository(database, () => `grp-${++sequence}`, () => NOW);

const movement = (id: string, name: string): Movement => ({
  id,
  name,
  description: null,
  media: [],
  categoryId: "cardio",
  bodyZoneIds: ["cuisses"],
  phases: [],
  nextPhaseId: 1,
  aliases: [],
  levelGroup: null,
});

const referentials = {
  listCategories: jest.fn(async () => []),
  listBodyZones: jest.fn(async () => []),
  listLabels: jest.fn(async () => []),
} as unknown as ReferentialService;

beforeEach(async () => {
  mockBack.mockReset();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await movements().create(movement("fentes", "Fentes avant"));
  await movements().create(movement("gainage", "Gainage"));
  await movements().create(movement("pompes", "Pompes"));
});

afterEach(() => {
  markMovementsPinnedForSelection(null);
  takeMovementsHandedToFormat();
  database.close();
});

async function renderSelection(pinned: readonly string[] | null) {
  markMovementsPinnedForSelection(pinned);
  const service = new ActivityDefinitionService(undefined, undefined, undefined, undefined, movements());
  // Cartes figées (`SelectedMovementCard`) : référentiel des Zones corporelles vide (aucun dépôt dans ce test).
  jest.spyOn(service, "listBodyZones").mockResolvedValue([]);
  render(
    <TestSafeAreaProvider>
      <ReferentialServiceContext.Provider value={referentials}>
        <ActivityDefinitionServiceContext.Provider value={service}>
          <MovementSelectionScreen />
        </ActivityDefinitionServiceContext.Provider>
      </ReferentialServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

const listed = () => screen.queryAllByTestId(/^movement-card-name-/).map((node) => node.props.children as string);
const pinnedIds = () =>
  screen
    .queryAllByTestId(/^movement-selection-pinned-[a-z]+$/)
    .map((node) => (node.props.testID as string).replace("movement-selection-pinned-", ""))
    .filter((id) => id !== "scroll");

describe("cf2-modifier-mvts (recette du 04/12/2026) — modale de sélection ouverte par « + Modifier » d'un format", () => {
  it("les mouvements déjà choisis sont sélectionnés et figés en tête, dans leur ordre ; la liste dessous ne les montre plus", async () => {
    await renderSelection(["gainage", "fentes"]);
    expect(screen.getByTestId("movement-selection-pinned")).toBeTruthy();
    expect(pinnedIds()).toEqual(["gainage", "fentes"]);
    expect(listed()).toEqual(["Pompes"]);
    expect(screen.getByTestId("movement-selection-add-label").props.children).toMatch(/2/);
    // Relais lu une seule fois : la prochaine ouverture repart d'une sélection habituelle.
    expect(movementsPinnedForSelection()).toBeNull();
  });

  it("désélectionner une carte figée la rend à la liste ; sélectionner une carte de la liste la fige", async () => {
    await renderSelection(["gainage", "fentes"]);
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-pinned-gainage"));
    });
    expect(pinnedIds()).toEqual(["fentes"]);
    expect(listed()).toEqual(["Gainage", "Pompes"]);
    await act(async () => {
      fireEvent.press(screen.getByText("Pompes"));
    });
    expect(pinnedIds()).toEqual(["fentes", "pompes"]);
    expect(listed()).toEqual(["Gainage"]);
  });

  it("Ajouter remet toute la sélection au format (ordre du Catalogue) et ferme la modale", async () => {
    await renderSelection(["gainage", "fentes"]);
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-pinned-gainage"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-add"));
    });
    expect(mockBack).toHaveBeenCalled();
    expect(takeMovementsHandedToFormat()).toEqual({ movements: [expect.objectContaining({ id: "fentes" })], role: "LOOP" });
  });

  it("« + Ajouter » (aucun mouvement remis) : modale habituelle, sans zone figée ni sélection", async () => {
    await renderSelection(null);
    expect(screen.queryByTestId("movement-selection-pinned")).toBeNull();
    expect(listed()).toEqual(["Fentes avant", "Gainage", "Pompes"]);
  });
});
