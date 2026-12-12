import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";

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
const mockPush = jest.fn();
let mockPurpose = "format-loop";
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, back: mockBack, setParams: jest.fn() }),
    useLocalSearchParams: () => ({ purpose: mockPurpose }),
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
  mockPush.mockReset();
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  await movements().create(movement("fentes", "Fentes avant"));
  await movements().create(movement("gainage", "Gainage"));
  await movements().create(movement("pompes", "Pompes"));
});

afterEach(() => {
  mockPurpose = "format-loop";
  markMovementsPinnedForSelection(null);
  takeMovementsHandedToFormat();
  database.close();
});

function newService() {
  const service = new ActivityDefinitionService(undefined, undefined, undefined, undefined, movements());
  // Cartes `SelectedMovementCard` : référentiel des Zones corporelles vide (aucun dépôt dans ce test).
  jest.spyOn(service, "listBodyZones").mockResolvedValue([]);
  return service;
}

const tree = (service: ActivityDefinitionService) => (
  <TestSafeAreaProvider>
    <ReferentialServiceContext.Provider value={referentials}>
      <ActivityDefinitionServiceContext.Provider value={service}>
        <MovementSelectionScreen />
      </ActivityDefinitionServiceContext.Provider>
    </ReferentialServiceContext.Provider>
  </TestSafeAreaProvider>
);

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function renderSelection(pinned: readonly string[] | null) {
  markMovementsPinnedForSelection(pinned);
  const view = render(tree(newService()));
  await settle();
  return view;
}

const NAMES: Readonly<Record<string, string>> = { fentes: "Fentes avant", gainage: "Gainage", pompes: "Pompes" };
// Recette iPhone du 04/12/2026 (cf2-modifier-mvts, point 2) : cartes de la liste = carte « Mouvement sélectionné ».
// [Avant : `screen.queryAllByTestId(/^movement-card-name-/)` — noms de l'ancienne carte du Catalogue, remplacé le 04/12/2026.]
const listed = () =>
  screen.queryAllByTestId(/^movement-card-selected-[a-z]+$/).map((node) => NAMES[(node.props.testID as string).replace("movement-card-selected-", "")]);
const pinnedIds = () =>
  screen
    .queryAllByTestId(/^movement-selection-pinned-[a-z]+$/)
    .map((node) => (node.props.testID as string).replace("movement-selection-pinned-", ""))
    .filter((id) => id !== "scroll");

describe("cf2-modifier-mvts (recette du 04/12/2026) — modale de sélection ouverte par « + Modifier » d'un format", () => {
  it("les mouvements déjà choisis sont sélectionnés et figés en tête, dans leur ordre ; la liste dessous ne les montre plus", async () => {
    await renderSelection(["gainage", "fentes"]);
    expect(screen.getByTestId("movement-selection-pinned")).toBeTruthy();
    // Lot 51 du 06/12/2026 (KO : cartes figées passées sur le titre et la recherche) : zone figée dans le corps découpé, sous un en-tête
    // et une zone de contexte non comprimables.
    expect(within(screen.getByTestId("movement-selection-body")).getByTestId("movement-selection-pinned")).toBeTruthy();
    expect(screen.getByTestId("movement-selection-body").props.style).toMatchObject({ flex: 1, minHeight: 0, overflow: "hidden" });
    expect(screen.getByTestId("movement-selection-top").props.style).toMatchObject({ flexShrink: 0 });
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

  // Recette du 11/12/2026 (Hermann : « Il n'est plus possible d'ajouter plusieurs exercices en Buy-In sur un For Time ») : sélection
  // multiple aussi pour le buy-in (recette du 08/11/2026). [Choix unique du buy-in — remplacé.]
  it("buy-in : deux mouvements déjà choisis, un troisième ajouté, les trois remis au format", async () => {
    mockPurpose = "format-buy-in";
    await renderSelection(["gainage", "fentes"]);
    await act(async () => {
      fireEvent.press(screen.getByText("Pompes"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-add"));
    });
    expect(takeMovementsHandedToFormat()?.movements.map((item) => item.id).sort()).toEqual(["fentes", "gainage", "pompes"]);
  });

  // Recette du 07/12/2026 (cf2-modifier-mvts v4, Hermann : « Les mouvements sont figés lors d'une modification, mais ne le sont pas à la
  // première sélection, ils doivent l'être aussi lors de la première sélection. ») : à l'ouverture, rien de sélectionné ni de figé ;
  // deux mouvements touchés se figent en tête comme en modification. [Avant : « modale habituelle, sans zone figée ni sélection »,
  // sans toucher — remplacé le 07/12/2026.]
  it("« + Ajouter » (aucun mouvement remis, première sélection) : rien de figé à l'ouverture ; deux mouvements touchés se figent en tête", async () => {
    await renderSelection(null);
    expect(screen.queryByTestId("movement-selection-pinned")).toBeNull();
    expect(listed()).toEqual(["Fentes avant", "Gainage", "Pompes"]);
    await act(async () => {
      fireEvent.press(screen.getByText("Pompes"));
    });
    await act(async () => {
      fireEvent.press(screen.getByText("Gainage"));
    });
    expect(within(screen.getByTestId("movement-selection-body")).getByTestId("movement-selection-pinned")).toBeTruthy();
    expect(pinnedIds()).toEqual(["pompes", "gainage"]);
    expect(listed()).toEqual(["Fentes avant"]);
    // Désélectionner une carte figée la rend à la liste, comme en modification.
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-pinned-pompes"));
    });
    expect(pinnedIds()).toEqual(["gainage"]);
    expect(listed()).toEqual(["Fentes avant", "Pompes"]);
  });
});

/**
 * Recette iPhone du 04/12/2026 (cf2-modifier-mvts, KO), retours de Hermann point par point : 1 « Appuyer sur un autre mouvement : il
 * se positionne en dernière position des mouvements sélectionnés puis disparait » ; 2 « la carte des mouvements du catalogue est à un
 * ancien format (uniquement pour les format) » ; 3 « Désélectionner un mouvement sélectionné ne le fait pas retourner dans le
 * catalogue, il se resélectionne automatiquement » ; 4 « Cliquer sur la photo doit faire apparaître la fiche du mouvement » ; 5 « Il
 * faut retirer le bouton d'action Annuler en bas de l'écran, car il existe déjà la croix en haut de la modale ».
 */
describe("cf2-modifier-mvts — retours de la recette iPhone du 04/12/2026", () => {
  it("1 et 3 : une nouvelle lecture du Catalogue ne réimpose pas la sélection de l'ouverture", async () => {
    const view = await renderSelection(["gainage", "fentes"]);
    await act(async () => {
      fireEvent.press(screen.getByText("Pompes"));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-pinned-gainage"));
    });
    expect(pinnedIds()).toEqual(["fentes", "pompes"]);
    // Nouveau service (nouvelle lecture du Catalogue par l'écran) : la sélection en cours reste.
    view.rerender(tree(newService()));
    await settle();
    expect(pinnedIds()).toEqual(["fentes", "pompes"]);
    expect(listed()).toEqual(["Gainage"]);
    expect(screen.getByTestId("movement-selection-add-label").props.children).toMatch(/2/);
  });

  it("2 : depuis un format, les cartes de la liste sont la carte « Mouvement sélectionné » des figés (plus l'ancienne carte)", async () => {
    await renderSelection(["gainage"]);
    expect(screen.getByTestId("movement-card-selected-pompes")).toBeTruthy();
    expect(screen.getByTestId("movement-selection-pinned-gainage")).toBeTruthy();
    expect(screen.queryAllByTestId(/^movement-card-surface-/)).toHaveLength(0);
    // Toucher la carte (hors photo) la sélectionne toujours.
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-card-pompes"));
    });
    expect(pinnedIds()).toEqual(["gainage", "pompes"]);
  });

  // Recette du 07/12/2026 (cf2-modifier-mvts v4, Hermann : « Les mouvements sont figés lors d'une modification, mais ne le sont pas à la première sélection, ils doivent l'être aussi lors de la première sélection. ») : la carte choisie quitte la liste et se fige en tête, à l'état sélectionné (même carte partagée). [Avant : « une carte
  // choisie reste dans la liste, à l'état sélectionné » (`movement-card-selected-pompes` bordée) — remplacé le 07/12/2026.]
  it("2 (« + Ajouter ») : même carte ; une carte choisie se fige en tête, à l'état sélectionné", async () => {
    await renderSelection(null);
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-card-pompes"));
    });
    expect(screen.queryByTestId("movement-card-selected-pompes")).toBeNull();
    expect(screen.getByTestId("movement-selection-pinned-pompes").props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ borderWidth: 2 })]),
    );
  });

  it("4 : la photo d'une carte figée ou de la liste ouvre la fiche du mouvement, sans changer la sélection", async () => {
    await renderSelection(["gainage", "fentes"]);
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-selection-pinned-gainage-photo-press"));
    });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/movement-sheet", params: { movementId: "gainage" } });
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-card-selected-pompes-photo-press"));
    });
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/movement-sheet", params: { movementId: "pompes" } });
    expect(pinnedIds()).toEqual(["gainage", "fentes"]);
    expect(listed()).toEqual(["Pompes"]);
  });

  it("5 : depuis un format, plus de bouton Annuler en bas ; Ajouter reste", async () => {
    await renderSelection(["gainage"]);
    expect(screen.queryByTestId("movement-selection-cancel")).toBeNull();
    expect(screen.getByTestId("movement-selection-add")).toBeTruthy();
  });
});
