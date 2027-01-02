import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { Dimensions, Animated, Keyboard, ScrollView, StyleSheet, TextInput } from "react-native";

import { disabled as swiftUIDisabled } from "@expo/ui/swift-ui/modifiers";
import { validateMovement, type Movement } from "@/domain/activities/Movement";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import type { Category } from "@/domain/categories/Category";
import { createDefaultProfile } from "@/domain/preferences/Profile";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceContext } from "@/features/activities/ActivityDefinitionServiceContext";
import { MOVEMENT_EDIT_MODE_PARAM, MovementScreen } from "@/features/activities/MovementScreen";
import {
  CELL_BACKSPACE,
  hideExecutionSheetKeyboard,
  showExecutionSheetKeyboard,
  typeInExecutionSheetCell,
} from "@/features/activities/testing/executionSheetActions";
import type { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { takeFormatsWindowCloseRequest, takeMovementHandedToFreeExercise, takeMovementsHandedToComposition } from "@/features/sessions/movementExercises";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { strings } from "@/shared/i18n";
import { encodeInstructionSteps } from "@/domain/activities/instructionSteps";
import { SPECIALTY_GROUPS } from "@/domain/catalogue/dimensionReferentials";
import { expectDisplayedInOneStep, recordDisplay } from "@/test-utils/displayInOneStep";
import { TestSafeAreaProvider } from "@/shared/ui/TestSafeAreaProvider";
import { colors } from "@/shared/ui/tokens";

/**
 * PRE-8 story B.2 (CE-MVT-01, recette MVT-01, 04, 06, 09, 10, 11) — fiche Mouvement sur les VRAIS
 * services et une base SQLite réelle (`node:sqlite`). Ces tests ne valent pas recette sur iPhone :
 * gabarit photo, clavier, défilement et rendu restent à contrôler par Hermann.
 */

jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));
let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn(() => `uuid-${++mockUuid}`) }));

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockDismiss = jest.fn();
let mockSearchParams: Record<string, string> = {};
jest.mock("expo-router", () => {
  const actual = jest.requireActual("expo-router") as object;
  return {
    ...actual,
    useRouter: () => ({ back: mockBack, push: mockPush, replace: mockReplace, dismiss: mockDismiss }),
    useLocalSearchParams: () => mockSearchParams,
  };
});
const mockExitGuard = jest.fn((_shouldBlock: boolean) => ({ isPendingExit: false, cancelExit: jest.fn(), confirmExit: jest.fn() }));
jest.mock("@/features/sessions/useCompositionExitGuard", () => ({
  useCompositionExitGuard: (shouldBlock: boolean) => mockExitGuard(shouldBlock),
}));
const mockCovered = jest.fn();
const lastShouldBlock = () => mockExitGuard.mock.calls.at(-1)![0];

const NOW = "2026-10-27T09:00:00.000Z";
const CARDIO: Category = {
  id: "cardio",
  name: "Cardio",
  canonicalKey: "cardio",
  color: "#3B82F6",
  isPredefined: true,
  displayOrder: 1,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};
const anyNode = { includeHiddenElements: true } as const;
const t = strings.screens.movement;

let database: NodeSqliteDatabase;
let sequence = 0;
const ids = (prefix: string) => () => `${prefix}-${++sequence}`;
const movements = () => new SqliteMovementRepository(database, ids("grp"), () => NOW);
const service = () =>
  new ActivityDefinitionService(
    undefined,
    new SqliteBodyZoneRepository(database),
    undefined,
    undefined,
    movements(),
  );

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  mockBack.mockReset();
  mockReplace.mockReset();
  mockPush.mockReset();
  mockExitGuard.mockClear();
  mockSearchParams = {};
});

afterEach(() => {
  database.close();
});

const movement = (id: string, name: string, overrides: Partial<Movement> = {}): Movement => ({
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
  ...overrides,
});

function fakeReferential(): ReferentialService {
  return {
    listBodyZones: jest.fn(async () => new SqliteBodyZoneRepository(database).listAll()),
    listCategories: jest.fn(async () => [CARDIO]),
    listEquipment: jest.fn(async () => new SqliteEquipmentRepository(database).listAll()),
    isBodyZoneUsed: jest.fn(async () => false),
    listMovementBodyZones: jest.fn(async () => movements().listBodyZonesByMovement()),
  } as unknown as ReferentialService;
}

function fakeProfile(): ProfileService {
  return { getProfile: jest.fn(async () => createDefaultProfile("profile-1", NOW)) } as unknown as ProfileService;
}

async function settle(ms = 0) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function renderSheet(params: Record<string, string> = {}) {
  mockSearchParams = params;
  render(
    <TestSafeAreaProvider>
      <ActivityDefinitionServiceContext.Provider value={service()}>
        <ReferentialServiceContext.Provider value={fakeReferential()}>
          <ProfileServiceContext.Provider value={fakeProfile()}>
            <MovementScreen onCoveredChange={mockCovered} />
          </ProfileServiceContext.Provider>
        </ReferentialServiceContext.Provider>
      </ActivityDefinitionServiceContext.Provider>
    </TestSafeAreaProvider>,
  );
  await settle();
  await settle(20);
}

function cleanupRender() {
  cleanup();
}

async function press(testID: string) {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID, anyNode));
  });
  await settle(20);
}

/** Nouvelle fiche (23/12/2026) : un bloc vide s'active par « + Ajouter » avant sa saisie. */
async function openBlock(block: "phases" | "description") {
  if (screen.queryByTestId(`movement-${block}-add`, anyNode) !== null) await press(`movement-${block}-add`);
}

async function type(testID: string, text: string) {
  if (testID.startsWith("movement-phases-invite")) await openBlock("phases");
  await act(async () => {
    fireEvent.changeText(screen.getByTestId(testID, anyNode), text);
  });
  await settle();
}

async function count(table: string): Promise<number> {
  return (await database.getFirstAsync<{ count: number }>(`SELECT COUNT(*) AS count FROM ${table}`))!.count;
}

/**
 * Demande de Hermann du 05/11/2026 (soir) : « fiche modifier un mouvement : retirer le bouton d'action en bas, mettre un bouton
 * d'action standard Valider en haut à droite » — en modification, la coche de l'en-tête ; recette du 05/11 au soir (m-valider :
 * « En création, retirer le bouton terminer, mettre la Coche valider en haut ») — en création aussi.
 */
function finishID(): string {
  return screen.queryByTestId("screen-header-validate", { includeHiddenElements: true }) !== null ? "screen-header-validate" : "movement-finish-action";
}

/**
 * Enregistrement indisponible. Hermann, 24/12/2026 : « Retirer le bouton "Créer le mouvement" tant que toutes les informations
 * obligatoires ne sont pas renseignées » — création : aucun bouton [bouton désactivé — remplacé] ; modification : coche désactivée.
 */
function expectNoSave() {
  const check = screen.queryByTestId("screen-header-validate", { includeHiddenElements: true });
  if (check !== null) expect(check.props.accessibilityState).toMatchObject({ disabled: true });
  expect(screen.queryByTestId("movement-finish-action", { includeHiddenElements: true })).toBeNull();
}

describe("PRE-8 B.2 — fiche Mouvement", () => {
  it("MVT-11 : gabarit photo, description et phases ; aucune carte Paramètres ni accordéon Médias ; « + Ajouter » tant que Description et Phases sont vides", async () => {
    await renderSheet();
    expect(screen.getByText(t.sheet.createTitle)).toBeTruthy();
    expect(screen.getByTestId("movement-photo-template", anyNode)).toBeTruthy();
    // Galerie du gabarit (l'ajout suit la capacité d'import du service, absente de cette doublure).
    expect(screen.getByTestId("media-gallery", anyNode)).toBeTruthy();
    // Hermann, 23/12/2026 : « juste la zone de création quand il n'y a rien » ; « Même + Ajouter pour la description ».
    expect(screen.queryByTestId("movement-phases", anyNode)).toBeNull();
    expect(screen.queryByTestId("exercise-instruction-input", anyNode)).toBeNull();
    await openBlock("description");
    expect(screen.getByTestId("exercise-instruction-input", anyNode).props.editable).toBe(true);
    expect(screen.queryByTestId("movement-description-add", anyNode)).toBeNull();
    await openBlock("phases");
    expect(screen.getByTestId("movement-phases", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-phases-invite", anyNode).props.placeholder).toBe(t.phases.firstPlaceholder);
    expect(screen.queryByTestId("exercise-section-parameters", anyNode)).toBeNull();
    expect(screen.queryByTestId("activity-editor-section-media", anyNode)).toBeNull();
    // Création indépendante : aucun niveau, donc ni pastille ni ligne (la pastille « Niveau » vide — remplacée le 23/12/2026).
    expect(screen.queryByTestId("activity-editor-level", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-row-level", anyNode)).toBeNull();
  });

  it("MVT-01 et MVT-09 : saisie des phases (libellés, identités successives ; durée facultative depuis A.2b) ; Terminer indisponible sans Catégorie", async () => {
    await renderSheet();
    await type("exercise-name-input", "Burpees");
    // Catégorie et Zones sont exigées par les règles existantes : posées directement sur le brouillon
    // par les feuilles réelles serait long ; on vérifie ici le contrat de Terminer.
    expectNoSave();
    await type("movement-phases-invite", "Descente");
    // Le focus passe sur la phase créée ; l'invite suivante n'apparaît qu'en saisie dans le bloc.
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "focus");
    });
    await type("movement-phases-invite", "Saut");
    expect(screen.getByTestId("movement-phases-label-2", anyNode).props.value).toBe("Saut");
    expect(lastShouldBlock()).toBe(true);
  });

  it("MVT-04 : consultation en lecture seule, crayon → édition ; aucun doublon", async () => {
    await movements().create(movement("m1", "Pompes", { phases: [{ id: 1, label: "Descente" }], nextPhaseId: 2 }));
    await renderSheet({ movementId: "m1" });
    expect(screen.getByText(t.titles.consult)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(false);
    expect(screen.getByTestId("movement-phases-label-1", anyNode).props.children).toBe("Descente");
    // Aucune commande d'enregistrement en consultation (23/12/2026).
    expect(screen.queryByTestId("movement-finish-action", anyNode)).toBeNull();
    expect(screen.queryByTestId("screen-header-validate", anyNode)).toBeNull();
    await press("activity-editor-edit-movement");
    expect(screen.getByText(t.titles.edit)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(true);
    expect(await count("movements")).toBe(1);
  });

  it("B.8 (Q6) : un Mouvement archivé n'est plus proposé à la saisie du nom", async () => {
    await movements().create(movement("gainage", "Gainage"));
    await movements().create(movement("gainage-lateral", "Gainage latéral"));
    await movements().archive("gainage-lateral");
    await renderSheet();
    await type("exercise-name-input", "Gainage");
    expect(screen.getByTestId("movement-suggestion-result-gainage", anyNode)).toBeTruthy();
    expect(screen.queryByTestId("movement-suggestion-result-gainage-lateral", anyNode)).toBeNull();
  });

  it("B.8 : la fiche d'un Mouvement archivé s'ouvre en consultation, sans crayon", async () => {
    await movements().create(movement("gainage-lateral", "Gainage latéral"));
    await movements().archive("gainage-lateral");
    await renderSheet({ movementId: "gainage-lateral" });
    expect(screen.getByText(t.titles.consult)).toBeTruthy();
    expect(screen.queryByTestId("activity-editor-edit-movement", anyNode)).toBeNull();
  });

  it("MVT-06 : sans changement, Terminer revient sans écrire ; contenu modifié sans usage : mise à jour silencieuse", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    await press("activity-editor-edit-movement");
    await press(finishID());
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("movement-save-dialog", anyNode)).toBeNull();

    await type("movement-phases-invite", "Montée");
    await press(finishID());
    expect(screen.queryByTestId("movement-save-dialog", anyNode)).toBeNull();
    expect((await movements().findById("m1"))!.phases).toEqual([{ id: 1, label: "Montée" }]);
  });

  it("MVT-06 : contenu modifié avec un Exercice lié → confirmation ; nom modifié → choix sans présélection, détail « Uniquement pour cet exercice » absent", async () => {
    await movements().create(movement("m1", "Pompes"));
    await new SqliteSessionRepository(database, ids("ses"), () => NOW).create({
      name: "Séance",
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      tourRepeatCount: 1,
      exercises: [{ type: "EXERCISE", structuralPosition: "IN_TOUR", executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "m1" }],
    });
    await renderSheet({ movementId: "m1" });
    await press("activity-editor-edit-movement");
    await type("movement-phases-invite", "Descente");
    await press(finishID());
    expect(screen.getByTestId("movement-save-dialog", anyNode)).toBeTruthy();
    expect(screen.queryByTestId("movement-save-choice-UPDATE", anyNode)).toBeNull();
    // Annuler : brouillon intact, aucune écriture.
    await press("movement-save-cancel");
    expect((await movements().findById("m1"))!.phases).toEqual([]);

    await type("exercise-name-input", "Pompes larges");
    await press(finishID());
    expect(screen.getByTestId("movement-save-choice-NEW_MOVEMENT", anyNode)).toBeTruthy();
    expect(screen.queryByText(strings.screens.activities.editor.movementSave.newMovementDetail, anyNode)).toBeNull();
    expect(screen.getByTestId("movement-save-confirm", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
    await press("movement-save-choice-NEW_MOVEMENT");
    await press("movement-save-confirm");
    // Créer un nouveau mouvement : l'original et son Exercice restent inchangés.
    expect((await movements().findById("m1"))!.name).toBe("Pompes");
    expect(await count("movements")).toBe(2);
    expect(await database.getFirstAsync("SELECT source_movement_id FROM activities")).toEqual({ source_movement_id: "m1" });
    expect(mockBack).toHaveBeenCalled();
  });

  it("MVT-05 : « Ajouter un niveau » — formulaire vierge sauf Catégorie, Zones et nom commencé ; invite non persistée", async () => {
    await movements().create(movement("squat", "Squats", { description: "Buste droit", phases: [{ id: 1, label: "Descente" }], nextPhaseId: 2 }));
    await renderSheet({ variantOf: "squat", placement: "AFTER_ORIGIN" });
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squats");
    expect(screen.getByTestId("exercise-name-hint", anyNode)).toBeTruthy();
    expect(screen.queryByTestId("movement-phases-label-1", anyNode)).toBeNull();
    await type("exercise-name-input", "Squats sautés");
    expect(screen.queryByTestId("exercise-name-hint", anyNode)).toBeNull();
    await press(finishID());
    const families = await service().movementCatalogue!.listFamilies();
    expect(families[0]!.members.map((entry) => [entry.movement.name, entry.level])).toEqual([
      ["Squats", { rank: 1, total: 2 }],
      ["Squats sautés", { rank: 2, total: 2 }],
    ]);
    const created = families[0]!.members[1]!.movement;
    expect(created).toMatchObject({ description: null, phases: [], categoryId: "cardio", bodyZoneIds: ["cuisses"] });
  });

  it("m-carte (05/11 au soir) : niveau ajouté depuis le menu Niveau d'une fiche — enregistré, retour au Catalogue (deux fiches retirées)", async () => {
    await movements().create(movement("squat", "Squats"));
    mockDismiss.mockReset();
    await renderSheet({ variantOf: "squat", placement: "AFTER_ORIGIN", returnDepth: "2" });
    await type("exercise-name-input", "Squats sautés");
    await press(finishID());
    expect(mockDismiss).toHaveBeenCalledWith(2);
    expect(mockBack).not.toHaveBeenCalled();
  });

  it("MVT-10 : erreur d'enregistrement — saisie conservée, message affiché, nouvel essai possible", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    await press("activity-editor-edit-movement");
    await type("movement-phases-invite", "Descente");
    database.close();
    await press(finishID());
    expect(screen.getByTestId("movement-save-error", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-phases-label-1", anyNode).props.value).toBe("Descente");
    expect(mockBack).not.toHaveBeenCalled();
    database = NodeSqliteDatabase.openInMemory();
  });
});

describe("PRE-8 — recette A/B : fiche et formulaire Mouvement", () => {
  it("F07 : `mode=edit` (Catalogue) ouvre la fiche directement en édition, sans crayon ; menu Niveau conservé", async () => {
    await movements().create(movement("m1", "Pompes", { phases: [{ id: 1, label: "Descente" }], nextPhaseId: 2 }));
    await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
    expect(screen.getByText(t.titles.edit)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(true);
    expect(screen.getByTestId("movement-phases-label-1", anyNode).props.value).toBe("Descente");
    expect(screen.queryByTestId("activity-editor-edit-movement", anyNode)).toBeNull();
    // Demande de Hermann du 05/11/2026 (soir) : en modification, coche Valider à droite de l'en-tête, plus de bouton en bas.
    expect(screen.queryByTestId("movement-finish-action", anyNode)).toBeNull();
    expect(screen.getByTestId("screen-header-validate", anyNode).props.accessibilityLabel).toBe("Valider");
    // Aucun changement : pas de garde d'abandon ; Valider revient sans écrire.
    expect(lastShouldBlock()).toBe(false);
    await press("screen-header-validate");
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("F07 : sans `mode`, la fiche reste en consultation ; un Mouvement archivé reste en consultation même avec `mode=edit`", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    expect(screen.getByText(t.titles.consult)).toBeTruthy();
    cleanupRender();
    await movements().create(movement("old", "Gainage latéral"));
    await movements().archive("old");
    await renderSheet({ movementId: "old", mode: MOVEMENT_EDIT_MODE_PARAM });
    expect(screen.getByText(t.titles.consult)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(false);
  });

  it("C01 et C02 : « Ajouter un niveau » ouvre le formulaire en édition, nom commencé sans rang ajouté, invite non persistée ; abandon sans création", async () => {
    await movements().create(movement("squat", "Squats"));
    await renderSheet({ variantOf: "squat", placement: "BEFORE_ORIGIN" });
    expect(screen.getByText(t.sheet.createTitle)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squats");
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(true);
    expect(screen.queryByTestId("activity-editor-edit-movement", anyNode)).toBeNull();
    expect(screen.getByTestId("exercise-name-hint", anyNode)).toBeTruthy();
    // Recette A/B B.10 (remarque 7) : nom repris = nom existant — le reste de la fiche attend un nom
    // disponible ; une fois le nom complété, la fiche est modifiable.
    expect(screen.getByTestId("movement-phases-add", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
    await type("exercise-name-input", "Squats sautés");
    expect(screen.getByTestId("movement-phases-add", anyNode).props.accessibilityState).toMatchObject({ disabled: false });
    expect(await count("movements")).toBe(1);
  });

  it("F03 à F06 : « Description du mouvement » ; phases en liste d'étapes (sans tableau ; durée facultative depuis A.2b, 31/10) ; libellé limité à 20 points de code", async () => {
    await renderSheet();
    expect(screen.getByTestId("activity-editor-description-title", anyNode).props.children).toBe(t.descriptionTitle);
    expect(screen.getByTestId("movement-phases-title", anyNode).props.children).toBe(t.sheet.phasesTitle);
    // Création : lignes simples, Regular 14 (Figma `15763:29427`) [titres de 11 — remplacés le 23/12/2026].
    for (const id of ["movement-phases-title", "activity-editor-description-title"]) {
      expect(StyleSheet.flatten(screen.getByTestId(id, anyNode).props.style)).toMatchObject({ fontSize: 14, color: colors.textPrimary });
    }
    // Aucune poignée ni croix de ligne de tableau.
    await type("movement-phases-invite", "Descente");
    expect(screen.queryByTestId("movement-phases-row-1-handle", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-phases-remove-1", anyNode)).toBeNull();
    // 20 points de code admis (emoji compté pour un), 21 refusés : le libellé reste inchangé.
    const twenty = "Descente contrôlée 😀";
    expect([...twenty].length).toBe(20);
    await type("movement-phases-label-1", twenty);
    expect(screen.getByTestId("movement-phases-label-1", anyNode).props.value).toBe(twenty);
    await type("movement-phases-label-1", `${twenty}!`);
    expect(screen.getByTestId("movement-phases-label-1", anyNode).props.value).toBe(twenty);
    // Retour arrière sur une phase vide : retrait (règle de la Description).
    await type("movement-phases-label-1", "");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "keyPress", { nativeEvent: { key: "Backspace" } });
    });
    expect(screen.queryByTestId("movement-phases-label-1", anyNode)).toBeNull();
  });

  it("F01, F02 (nouvelle fiche, 23/12/2026) : photo pleine largeur dans le défilement, panneau arrondi qui la recouvre de 20, en-tête posé dessus sans titre visible", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    const template = within(screen.getByTestId("exercise-body", anyNode)).getByTestId("movement-photo-template", anyNode);
    expect(StyleSheet.flatten(template.props.style).minHeight).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByTestId("movement-panel", anyNode).props.style)).toMatchObject({
      marginTop: -20,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    });
    expect(screen.queryByTestId("exercise-context-band", anyNode)).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("movement-header", anyNode).props.style)).toMatchObject({ position: "absolute", zIndex: 3 });
    const titleColor = () => StyleSheet.flatten(screen.getByRole("header", { name: t.titles.consult }).props.style).color;
    expect(titleColor()).toBe("transparent");
    // Contenu monté : ni titre, ni barre pleine, ni filet (Hermann, 24/12/2026 : « l'ancien titre ne réapparaît plus mais une zone blanche
    // apparaît toujours lorsqu'on déplace le contenu vers le haut ») [barre pleine et filet — remplacés].
    const scroll = (y: number) =>
      act(() => {
        fireEvent.scroll(screen.getByTestId("exercise-body", anyNode), { nativeEvent: { contentOffset: { x: 0, y } } });
      });
    scroll(400);
    expect(titleColor()).toBe("transparent");
    expect(screen.queryByTestId("screen-header-separator", anyNode)).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId("movement-header", anyNode).props.style).backgroundColor).toBeUndefined();
    scroll(0);
    expect(titleColor()).toBe("transparent");
    expect(screen.queryByTestId("screen-header-separator", anyNode)).toBeNull();
  });

  it("création (Hermann, 24/12/2026) : même photo et même place que la fiche en modification, aucun titre visible ; fond prolongé au-dessus pour le rebond", async () => {
    const read = () => {
      const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, anyNode).props.style);
      return {
        photo: styleOf("movement-photo-template").minHeight,
        panel: styleOf("movement-panel").marginTop,
        header: styleOf("movement-header").position,
        above: styleOf("movement-photo-above").height,
      };
    };
    await renderSheet();
    const created = read();
    // Hauteur du média chargé (402 × 329 en référence), sans média non plus. [212 — remplacé.]
    expect(created.photo).toBeCloseTo((Dimensions.get("window").width * 329) / 402, 0);
    expect(created).toMatchObject({ panel: -20, header: "absolute", above: 1000 });
    expect(StyleSheet.flatten(screen.getByText(t.sheet.createTitle).props.style).color).toBe("transparent");
    cleanupRender();
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
    expect(read()).toEqual(created);
  });

  it("phases (Hermann, 24/12/2026 : « il manque le numéro de la phase avant le libellé ») : pastille numérotée en consultation et en modification, invite au rang suivant", async () => {
    await movements().create(movement("m1", "Pompes", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }));
    const expectNumbers = () => {
      for (const rank of ["1", "2"]) {
        const number = screen.getByTestId(`movement-phases-number-${rank}`, anyNode);
        expect(number.props.children).toBe(rank);
        expect(StyleSheet.flatten(number.props.style)).toMatchObject({ width: 24, borderRadius: 12, backgroundColor: colors.primary });
        expect(screen.getByTestId(`movement-phases-row-${rank}`, anyNode).children[0]).toHaveProperty("props.testID", `movement-phases-number-${rank}`);
      }
    };
    await renderSheet({ movementId: "m1" });
    expectNumbers();
    await press("activity-editor-edit-movement");
    expectNumbers();
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-2", anyNode), "focus");
    });
    expect(screen.getByTestId("movement-phases-invite-number", anyNode).props.children).toBe("3");
  });

  it("création (Hermann, 24/12/2026) : le nom prend la taille, la graisse et la couleur du titre dès qu'il est saisi, sans changer de champ", async () => {
    await renderSheet();
    const name = () => screen.getByTestId("exercise-name-input", anyNode);
    const styleOf = () => StyleSheet.flatten(name().props.style);
    const field = name();
    expect(styleOf().fontSize).toBe(14);
    await type("exercise-name-input", "Burpees");
    expect(styleOf()).toMatchObject({ fontFamily: "Inter_600SemiBold", fontSize: 26, lineHeight: 32, color: colors.textPrimary });
    expect(name()).toBe(field);
    await type("exercise-name-input", "");
    expect(styleOf().fontSize).toBe(14);
  });

  it("création (Hermann, 24/12/2026) : « Enregistrer » apparaît une fois le nom, la catégorie et une zone renseignés", async () => {
    await renderSheet();
    await type("exercise-name-input", "Burpees");
    expectNoSave();
    await press("activity-editor-category-button");
    const [firstCategory] = await screen.findAllByTestId(/^category-picker-tag-(?!row$)/);
    await act(async () => {
      fireEvent.press(firstCategory!);
    });
    await waitFor(() => expect(screen.queryByTestId("category-picker-sheet")).toBeNull(), { timeout: 3000 });
    expectNoSave();
    await press("exercise-body-zones-open");
    const [firstZone] = await screen.findAllByTestId(/^body-zone-selector-tag-/);
    await act(async () => {
      fireEvent.press(firstZone!);
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("body-zone-picker-confirm"));
    });
    expect(screen.getByTestId("movement-finish-action", anyNode).props.accessibilityState).toMatchObject({ disabled: false });
    expect(within(screen.getByTestId("movement-finish-action", anyNode)).getByText("Enregistrer", anyNode)).toBeTruthy();
    await type("exercise-name-input", "");
    await waitFor(() => expectNoSave());
  });

  it("classification (Hermann, 28/12/2026 : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de l'écran avec voile grisé ») : Catégorie, Zones, Matériel et Spécialité en fenêtre centrée", async () => {
    await renderSheet();
    await type("exercise-name-input", "Burpees");
    for (const [row, prefix] of [
      ["activity-editor-category-button", "category-picker"],
      ["exercise-body-zones-open", "body-zone-picker"],
      ["movement-row-equipment", "equipment-picker"],
      ["movement-row-specialty", "specialty-picker"],
    ] as const) {
      await press(row);
      await screen.findByTestId(`${prefix}-close`);
      expect(screen.getByTestId(`${prefix}-backdrop-window`)).toBeTruthy();
      expect(screen.queryByTestId(`${prefix}-backdrop-panel`)).toBeNull();
      await act(async () => {
        fireEvent.press(screen.getByTestId(`${prefix}-close`));
      });
      await waitFor(() => expect(screen.queryByTestId(`${prefix}-sheet`)).toBeNull(), { timeout: 3000 });
    }
  });

  it("A02 : titre de la fiche en Inter Medium 17", async () => {
    await renderSheet();
    const title = screen.getByText(t.sheet.createTitle);
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontFamily: "Inter_500Medium", fontSize: 17 });
  });
});

describe("Recette A/B B.10 — fiche Mouvement", () => {
  it("remarque 5 : curseur dans le Nom à l'ouverture d'une création, pas en consultation", async () => {
    await renderSheet();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.autoFocus).toBe(true);
    cleanupRender();
    await movements().create(movement("squat", "Squats"));
    await renderSheet({ movementId: "squat" });
    expect(screen.getByTestId("exercise-name-input", anyNode).props.autoFocus).toBe(false);
  });

  it("b2-5 : nom déjà utilisé — message, Entrée garde le Nom, reste de la fiche non modifiable ; panneau sous la zone de contexte, au-dessus d'elle", async () => {
    await movements().create(movement("squat", "Squats"));
    await renderSheet();
    await type("exercise-name-input", "squats");
    expect(screen.getByTestId("movement-suggestion-message", anyNode).props.children).toBe(
      strings.screens.activities.editor.movementSuggestion.nameTaken,
    );
    expect(screen.getByTestId("exercise-name-input", anyNode).props.submitBehavior).toBe("submit");
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(true);
    // Reste de la fiche verrouillé : « + Ajouter » indisponible, aucun champ ouvert.
    expect(screen.queryByTestId("exercise-instruction-input", anyNode)).toBeNull();
    expect(screen.getByTestId("movement-description-add", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId("movement-phases-invite", anyNode)).toBeNull();
    expect(screen.getByTestId("activity-editor-category-button", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
    expect(StyleSheet.flatten(screen.getByTestId("exercise-name-assist-host", anyNode).props.style)).toMatchObject({ zIndex: 2 });
    expectNoSave();
    // Nom disponible : la fiche redevient modifiable, Entrée termine de nouveau la saisie.
    await type("exercise-name-input", "Squats lents");
    expect(screen.getByTestId("exercise-name-input", anyNode).props.submitBehavior).toBe("blurAndSubmit");
    // 24/12/2026 : même champ que la fiche (plusieurs lignes), Entrée quitte la saisie sans saut de ligne. [Champ d'une ligne — remplacé.]
    await openBlock("description");
    expect(screen.getByTestId("exercise-instruction-input", anyNode).props.editable).toBe(true);
    expect(screen.getByTestId("movement-phases-add", anyNode).props.accessibilityState).toMatchObject({ disabled: false });
  });

  // PRE-9 CAT.2 (CE-MVT-RESULT-01) et décision de Hermann du 30/10/2026 : « À partir du catalogue des
  // mouvements, cette option n'est pas utile, seul la création d'un niveau est une action
  // pertinente » [remplace « Ouvrir ce mouvement » de la remarque 6].
  // [CAT.2 : « le toucher de la carte n'ouvre rien » (décision du 30/10/2026) — remplacé par la demande de Hermann du 05/11/2026 (soir) :
  // « catalogue des mouvements : saisie du nom : appui sur une carte. Rien ne se passe, on devrait pourtant charger le mouvement ».]
  it("CAT.2 : carte Résultat — « Ajouter un niveau » ; aucune action « Utiliser ce mouvement » ; le toucher de la carte pose la fiche du mouvement par-dessus, la croix ramène à la création (m-carte)", async () => {
    await movements().create(movement("squat", "Squats"));
    await renderSheet();
    await type("exercise-name-input", "Squats");
    const card = screen.getByTestId("movement-suggestion-result-squat", anyNode);
    expect(screen.getByTestId("movement-suggestion-result-squat-variant", anyNode).props.accessibilityLabel).toBe("Ajouter un niveau, Squats");
    expect(within(card).getByText("Ajouter\nun niveau", anyNode)).toBeTruthy();
    expect(within(card).queryByText(t.suggestion.useMovement, anyNode)).toBeNull();
    expect(within(card).queryByText("Utiliser ce mouvement", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-suggestion-result-squat-use", anyNode)).toBeNull();
    // Nom déjà utilisé : message affiché, Terminer indisponible.
    expect(screen.getByTestId("movement-suggestion-message", anyNode)).toBeTruthy();
    expectNoSave();
    await press("movement-suggestion-result-squat-summary");
    // m-carte (recette du 05/11 au soir) : « Le mouvement sélectionner doit apparaître en fondu par dessus la fiche ouverte. Appuyer
    // sur annuler ramène à la fiche pour la création telle qu’elle était au changement de fiche. »
    expect(mockReplace).not.toHaveBeenCalled();
    const overlay = await screen.findByTestId("movement-chosen-overlay", anyNode);
    expect((await within(overlay).findAllByText("Mouvement", anyNode)).length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.press(within(overlay).getByTestId("screen-header-back", anyNode));
    });
    expect(screen.queryByTestId("movement-chosen-overlay", anyNode)).toBeNull();
    expect(mockCovered).toHaveBeenLastCalledWith(false);
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squats");
    expect(mockBack).not.toHaveBeenCalled();
  });

  // Recette iPhone du 06/11/2026 (t-cat-choix, Hermann : « … le contenu soit celui de la fiche sélectionnée et en lecture seule
  // (catégorie, zone corporelle, niveau, média, description et phase), avec le bouton d'édition. Appuyer sur le bouton retour, ramène à
  // la fiche de création de mouvement telle qu’elle était avant d’avoir sélectionné le mouvement du résultat de la recherche, appuyer
  // sur valider la ferme et on arrive au catalogue de mouvements. » ; m-carte : « en lecture seule avec l'option d'édition, puis de
  // création de niveau si besoin »).
  it("Catalogue : fiche choisie complète, Retour, crayon et menu Niveau ; Retour restaure la saisie ; Valider ferme vers le Catalogue (t-cat-choix)", async () => {
    await movements().create(movement("squat", "Squats", { description: "Dos droit" }));
    await movements().createVariant(movement("squat-assist", "Squats assistés"), "squat", "BEFORE_ORIGIN");
    await renderSheet();
    await type("exercise-name-input", "Squa");
    await press("movement-suggestion-result-squat-summary");
    const overlay = await screen.findByTestId("movement-chosen-overlay", anyNode);
    // Résultats retirés ; la croix devient Retour ; coche Valider et crayon d'édition présents.
    // Hermann, 24/12/2026 (fiche tirée vers le bas) : geste retiré tant que cette fiche recouvre la création, qu'il fermerait aussi.
    expect(mockCovered).toHaveBeenLastCalledWith(true);
    const back = within(overlay).getByTestId("screen-header-back", anyNode);
    expect(back.props.accessibilityLabel).toBe(t.back);
    expect(within(overlay).getByTestId("activity-editor-edit-movement", anyNode)).toBeTruthy();
    expect(within(overlay).getByTestId("screen-header-validate", anyNode).props.accessibilityState).toMatchObject({ disabled: false });
    // Fiche complète du mouvement choisi, en lecture seule ; menu Niveau (création d'un niveau).
    expect(within(overlay).getByTestId("exercise-name-input", anyNode).props.value).toBe("Squats");
    expect(within(overlay).getByTestId("exercise-name-input", anyNode).props.editable).toBe(false);
    expect(within(overlay).getByTestId("activity-editor-category-button", anyNode).props.accessibilityLabel).toMatch(/Cardio/);
    expect(within(overlay).getByTestId("exercise-body-zones-label", anyNode).props.children).toMatch(/Cuisses/i);
    expect(within(overlay).getByTestId("activity-editor-level-add-harder", anyNode)).toBeTruthy();
    expect(within(overlay).getByDisplayValue("Dos droit", anyNode)).toBeTruthy();
    expect((StyleSheet.flatten(overlay.props.style) as { zIndex?: number }).zIndex ?? 0).toBeGreaterThan(10);
    // Retour : fiche de création telle qu'avant le choix.
    await act(async () => {
      fireEvent.press(back);
    });
    expect(screen.queryByTestId("movement-chosen-overlay", anyNode)).toBeNull();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squa");
    expect(screen.getByTestId("movement-suggestion-result-squat", anyNode)).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    // Nouveau choix, puis Valider : la fiche de création se ferme (retour au Catalogue), sans rien créer ni remettre à une Séance.
    await press("movement-suggestion-result-squat-summary");
    await act(async () => {
      fireEvent.press(within(await screen.findByTestId("movement-chosen-overlay", anyNode)).getByTestId("screen-header-validate", anyNode));
    });
    await settle(20);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(lastShouldBlock()).toBe(false);
    expect(takeMovementsHandedToComposition()).toBeNull();
    expect(takeFormatsWindowCloseRequest()).toBe(false);
    expect(await count("movements")).toBe(2);
  });

  it("CAT.2 : « Ajouter un niveau » déplie la carte (Plus facile | Plus difficile), puis le choix ouvre le nouveau Niveau sans rien créer", async () => {
    await movements().create(movement("squat", "Squats"));
    await renderSheet();
    await type("exercise-name-input", "Squats");
    await press("movement-suggestion-result-squat-variant");
    expect(screen.getByTestId("movement-suggestion-back", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-suggestion-result-squat-options", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-suggestion-result-squat-options-separator", anyNode)).toBeTruthy();
    expect(screen.queryByText("Utiliser ce mouvement", anyNode)).toBeNull();
    await press("movement-suggestion-result-squat-easier");
    expect(screen.getByText(strings.screens.activities.editor.movementSuggestion.completeNameHint, anyNode)).toBeTruthy();
    expect(await count("movements")).toBe(1);
  });

  it("remarque 7 : nouveau niveau — recherche de mouvement similaire et blocage du nom déjà utilisé", async () => {
    await movements().create(movement("squat", "Squats"));
    await movements().create(movement("pompes", "Pompes"));
    await renderSheet({ variantOf: "squat", placement: "AFTER_ORIGIN" });
    // Nom repris : invite « (compléter le nom) », aucun panneau.
    await type("exercise-name-input", "Pompes");
    expect(screen.getByTestId("movement-suggestion-message", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-suggestion-result-pompes", anyNode)).toBeTruthy();
    // Reste de la fiche verrouillé : « + Ajouter » indisponible, aucun champ ouvert.
    expect(screen.queryByTestId("exercise-instruction-input", anyNode)).toBeNull();
    expect(screen.getByTestId("movement-description-add", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
    expectNoSave();
  });

  it("KBD (nouvelle fiche, 23/12/2026) : clavier — plus de remontée devant le média, le défilement seul pose la ligne en saisie au-dessus du clavier", async () => {
    // Évènements clavier capturés (iOS : `Will`), durée native 250.
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const spy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
      set.add(listener);
      listeners.set(name, set);
      return { remove: () => set.delete(listener) };
    }) as unknown as typeof Keyboard.addListener);
    const emit = (name: string) =>
      act(() => listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 250, easing: "keyboard" })));
    try {
      await movements().create(movement("m1", "Pompes", { description: "Étape un", phases: [{ id: 1, label: "Descente" }], nextPhaseId: 2 }));
      await renderSheet({ movementId: "m1", mode: "edit" });
      const layout = (testID: string, y: number, height: number) =>
        act(() => {
          fireEvent(screen.getByTestId(testID, anyNode), "layout", { nativeEvent: { layout: { x: 0, y, width: 390, height } } });
        });
      const layer = screen.getByTestId("movement-editable-layer", anyNode);
      expect(within(layer).getByTestId("movement-photo-template", anyNode)).toBeTruthy();
      expect(within(layer).getByTestId("exercise-section-description", anyNode)).toBeTruthy();
      expect(within(layer).getByTestId("movement-section-phases", anyNode)).toBeTruthy();
      // Panneau, carte et bloc : leurs ordonnées s'additionnent.
      layout("movement-panel", 300, 900);
      layout("movement-phases-card", 200, 160);
      layout("movement-section-phases", 50, 80);
      const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo").mockImplementation(() => undefined);
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "focus");
      });
      emit("keyboardWillShow");
      await settle(300);
      expect(screen.queryByTestId("movement-editable-layer-lifted", anyNode)).toBeNull();
      emit("keyboardWillHide");
      await settle(300);
      expect(screen.getByTestId("movement-phases-label-1", anyNode).props.value).toBe("Descente");
      scrollTo.mockRestore();
    } finally {
      spy.mockRestore();
    }
  });

  // [Recette du 27/10 (remarque 2) — « Entrée sur une phase ouvre la suivante juste après elle » :
  // remplacée le 31/10/2026 par la recette iPhone n° 2 (Entrée → durée de la même ligne), voir
  // « Recette iPhone n° 2 du 31/10/2026 » plus bas.]

  it("r11-entree-phases : l'invite garde son champ pendant la saisie ; retirer une phase vidée la retire", async () => {
    await renderSheet();
    await type("movement-phases-invite", "Descente");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "focus");
    });
    // La saisie dans l'invite crée la phase 2 sans démonter le champ de l'invite (recette n° 2 du
    // 31/10 : l'invite n'est plus insérée au milieu par Entrée).
    const invite = screen.getByTestId("movement-phases-invite", anyNode);
    await type("movement-phases-invite", "Maintien");
    expect(screen.getByTestId("movement-phases-invite", anyNode)).toBe(invite);
    await type("movement-phases-invite", "Remontée");
    // Retour arrière sur une phase vidée : elle est retirée (le focus passe d'abord à la précédente ;
    // l'absence de fermeture du clavier se vérifie sur l'iPhone).
    await type("movement-phases-label-2", "");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-2", anyNode), "keyPress", { nativeEvent: { key: "Backspace" } });
    });
    expect([1, 2].map((rank) => screen.getByTestId(`movement-phases-label-${rank}`, anyNode).props.value)).toEqual(["Descente", "Remontée"]);
  });

  it("r11-remontee : clavier ouvert, Photo, Nom et Classification ne font que fermer le clavier (nouvelle fiche, 23/12/2026)", async () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const spy = jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, listener: (event: unknown) => void) => {
      const set = listeners.get(name) ?? new Set<(event: unknown) => void>();
      set.add(listener);
      listeners.set(name, set);
      return { remove: () => set.delete(listener) };
    }) as unknown as typeof Keyboard.addListener);
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    const emit = (name: string) =>
      act(() => listeners.get(name)?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: 500, width: 390, height: 344 }, duration: 250, easing: "keyboard" })));
    try {
      await renderSheet();
      const shield = () => screen.queryByTestId("movement-context-keyboard-shield", anyNode);
      expect(shield()).toBeNull();
      await openBlock("description");
      await act(async () => {
        fireEvent(screen.getByTestId("exercise-instruction-input", anyNode), "focus");
      });
      emit("keyboardWillShow");
      await settle(300);
      // Nom, Catégorie, Zones et Niveau recouverts : un toucher ferme seulement le clavier.
      expect(shield()).not.toBeNull();
      expect(
        within(screen.getByTestId("movement-classification-card", anyNode)).getByTestId("movement-classification-keyboard-shield", anyNode),
      ).toBeTruthy();
      dismiss.mockClear();
      await act(async () => {
        fireEvent.press(shield()!);
      });
      expect(dismiss).toHaveBeenCalled();
      emit("keyboardWillHide");
      await settle(300);
      expect(shield()).toBeNull();
      // r12-limite : la réserve basse mesurée atteint bien la vue (bas de couche non mesuré sous Jest :
      // haut du clavier fictif à -300 pour une réserve de 300).
      act(() => listeners.get("keyboardWillShow")?.forEach((listener) => listener({ endCoordinates: { screenX: 0, screenY: -300, width: 390, height: 344 }, duration: 250, easing: "keyboard" })));
      expect(StyleSheet.flatten(screen.getByTestId("editor-keyboard-reserve", anyNode).props.style).paddingBottom).toBe(300);
      // r13-limite : clavier ouvert, le défilement s'arrête à 12 sous la dernière ligne (aucune réserve de zone d'action).
      expect(StyleSheet.flatten(screen.getByTestId("exercise-body", anyNode).props.contentContainerStyle).paddingBottom).toBe(12);
      emit("keyboardWillHide");
      expect(StyleSheet.flatten(screen.getByTestId("exercise-body", anyNode).props.contentContainerStyle).paddingBottom).toBeGreaterThan(12);
    } finally {
      spy.mockRestore();
      dismiss.mockRestore();
    }
  });

  it("b2-4 : ↑ des Phases pendant leur saisie, qui ferme seulement le clavier", async () => {
    await renderSheet();
    expect(screen.queryByTestId("movement-phases-submit", anyNode)).toBeNull();
    await openBlock("phases");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-invite", anyNode), "focus");
    });
    const submit = screen.getByTestId("movement-phases-submit", anyNode);
    expect(submit.props.accessibilityLabel).toBe(t.phasesSubmitAccessibilityLabel);
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-invite", anyNode), "blur");
    });
    await settle(5);
    expect(screen.queryByTestId("movement-phases-submit", anyNode)).toBeNull();
    // Bloc laissé vide : il reprend sa forme compacte.
    expect(screen.queryByTestId("movement-phases-invite", anyNode)).toBeNull();
    expect(screen.getByTestId("movement-phases-add", anyNode)).toBeTruthy();
  });

  it("b8-3 : la fiche affiche les rangs des actifs recalculés après archivage, comme le Catalogue", async () => {
    await movements().create(movement("squat", "Squats"));
    await movements().createVariant(movement("assist", "Squats assistés"), "squat", "BEFORE_ORIGIN");
    await movements().createVariant(movement("jump", "Squats sautés"), "squat", "AFTER_ORIGIN");
    await movements().archive("squat");
    await renderSheet({ movementId: "jump", mode: MOVEMENT_EDIT_MODE_PARAM });
    // Pastille : 2e des deux actifs (et non 3e de la famille complète).
    expect(screen.getByText("Niveau 2", anyNode)).toBeTruthy();
    expect(screen.queryByText("Niveau 3", anyNode)).toBeNull();
    // Menu : actifs numérotés parmi les actifs ; l'archivé garde son rang dans la famille complète.
    // (menu natif : libellés portés par les boutons SwiftUI, clés = position dans la famille complète).
    expect(screen.getAllByTestId(/-level-\d+$/, anyNode).map((item) => item.props.label)).toEqual([
      "Niveau 1 sur 2 · Squats assistés",
      "Niveau 2 sur 3 · Squats (archivé)",
      "Niveau 2 sur 2 · Squats sautés",
    ]);
    // Identité et appartenance inchangées.
    expect((await movements().listGroup((await movements().findById("jump"))!.levelGroup!.groupId)).map((member) => member.id)).toEqual([
      "assist",
      "squat",
      "jump",
    ]);
  });

  it("q6-2 : Mouvement archivé — « (archivé) » après le nom, en consultation", async () => {
    await movements().create(movement("squat", "Squats"));
    await movements().archive("squat");
    await renderSheet({ movementId: "squat", mode: MOVEMENT_EDIT_MODE_PARAM });
    expect(screen.getByTestId("exercise-name-hint", anyNode)).toBeTruthy();
    expect(screen.getByText(` ${t.archivedNameSuffix}`, anyNode)).toBeTruthy();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(false);
  });
});

describe("Recette iPhone du 29/10/2026 — fiche « Créer un mouvement »", () => {
  it("texte par défaut du Nom « Nom du mouvement », en gris clair (le nom saisi reste noir) ; l'Éditeur d'Exercice garde « Nom de l’exercice »", async () => {
    await renderSheet();
    const input = screen.getByTestId("exercise-name-input", anyNode);
    expect(input.props.placeholder).toBe("Nom du mouvement");
    expect(input.props.placeholderTextColor).toBe("#AEB3BA");
    expect(input.props.accessibilityLabel).toBe("Nom du mouvement");
    expect(StyleSheet.flatten(input.props.style).color).not.toBe("#AEB3BA");
    expect(strings.screens.activities.editor.name).toBe("Nom de l’exercice");
  });

  it("nom pris par un Mouvement archivé : « Un mouvement archivé porte déjà ce nom. », « archivé » en gras ; nom pris par un actif : message inchangé", async () => {
    await movements().create(movement("squat", "Squats"));
    await movements().archive("squat");
    await renderSheet();
    await type("exercise-name-input", "Squats");
    const message = screen.getByTestId("movement-suggestion-message", anyNode);
    expect(message).toHaveTextContent("Un mouvement archivé porte déjà ce nom.");
    const bold = screen.getByTestId("movement-suggestion-message-bold", anyNode);
    expect(bold).toHaveTextContent("archivé");
    expect(StyleSheet.flatten(bold.props.style)).toMatchObject({ fontWeight: "700" });
    // Aucune carte : un Mouvement archivé n'est jamais proposé (B.8, Q6) ; Terminer indisponible.
    expect(screen.queryByTestId("movement-suggestion-result-squat", anyNode)).toBeNull();
    expectNoSave();
    cleanupRender();

    await movements().create(movement("fente", "Fentes"));
    await renderSheet();
    await type("exercise-name-input", "Fentes");
    expect(screen.getByTestId("movement-suggestion-message", anyNode).props.children).toBe(
      strings.screens.activities.editor.movementSuggestion.nameTaken,
    );
    expect(screen.queryByTestId("movement-suggestion-message-bold", anyNode)).toBeNull();
  });
});

describe("Recette iPhone du 29/10/2026 — recherche automatique de la création depuis une Séance (`context=session`)", () => {
  const squatCases: [string, Record<string, string>, string[]][] = [
    ["Séance", { context: "session" }, ["Squat"]],
    ["Séance", { context: "session" }, ["S", "Sq", "Squ", "Squa", "Squat"]],
    ["Catalogue", {}, ["Squat"]],
    ["Catalogue", {}, ["S", "Sq", "Squ", "Squa", "Squat"]],
  ];
  it.each(squatCases)("%s — « Squat » saisi par %j trouve les cartes de Squats", async (_origin, params, steps) => {
    await movements().create(movement("squats", "Squats"));
    await movements().create(movement("squats-sautes", "Squats sautés"));
    await renderSheet({ ...params });
    for (const step of steps) await type("exercise-name-input", step);
    const shown = ["squats", "squats-sautes"].filter((id) => screen.queryByTestId(`movement-suggestion-result-${id}`, anyNode) !== null);
    expect(shown).toEqual(["squats", "squats-sautes"]);
  });

  it("nom d'un Mouvement archivé, depuis une Séance : message « archivé » et cartes des Mouvements actifs voisins", async () => {
    await movements().create(movement("squat-old", "Squat"));
    await movements().archive("squat-old");
    await movements().create(movement("squats", "Squats"));
    await renderSheet({ context: "session" });
    await type("exercise-name-input", "Squat");
    expect(screen.getByTestId("movement-suggestion-message", anyNode)).toHaveTextContent("Un mouvement archivé porte déjà ce nom.");
    expect(screen.getByTestId("movement-suggestion-result-squats", anyNode)).toBeTruthy();
    expect(screen.queryByTestId("movement-suggestion-result-squat-old", anyNode)).toBeNull();
  });
});

/**
 * PRE-9 CAT.2 (CE-MVT-RESULT-01) et décision de Hermann du 30/10/2026 (« CAT.2 - Utiliser ce mouvement
 * n'est plus utile sur la carte de résultat de recherche dans la composition de séance, l'utilisateur
 * doit simplement appuyer sur la carte pour l'utiliser. Et À partir du catalogue des mouvements, cette
 * option n'est pas utile, seul la création d'un niveau est une action pertinente. »).
 */
describe("PRE-9 CAT.2 — cartes Résultat (Catalogue) et Composition (Séance)", () => {
  it("Séance (`context=session`) : cartes Composition sans bouton ; le toucher de la carte affiche sa fiche (r-creer), la coche utilise le Mouvement existant, sans doublon", async () => {
    await movements().create(movement("squats", "Squats"));
    await renderSheet({ context: "session" });
    await type("exercise-name-input", "Squats");
    const card = screen.getByTestId("movement-suggestion-result-squats", anyNode);
    expect(card.props.accessibilityRole).toBe("button");
    expect(card.props.accessibilityHint).toBe(strings.screens.activities.editor.movementSuggestion.useMovement);
    expect(screen.queryByTestId("movement-suggestion-result-squats-variant", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-suggestion-result-squats-use", anyNode)).toBeNull();
    expect(screen.queryByText("Utiliser ce mouvement", anyNode)).toBeNull();
    await press("movement-suggestion-result-squats");
    // r-creer (recette du 05/11 au soir) : « Il faut que la fiche sélectionnée remplace le contenu vierge (apparition en fondu). Croix à
    // gauche pour annuler > composition de séance vierge, coche à droite > composition de séance avec l’exercice. »
    expect(mockBack).not.toHaveBeenCalled();
    const overlay = await screen.findByTestId("movement-chosen-overlay", anyNode);
    await act(async () => {
      fireEvent.press(within(overlay).getByTestId("screen-header-validate", anyNode));
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(takeMovementsHandedToComposition()?.map((item) => item.id)).toEqual(["squats"]);
    expect(takeFormatsWindowCloseRequest()).toBe(true);
    expect(await count("movements")).toBe(1);
  });

  // Recette iPhone du 06/11/2026 (t-fiche-choix, Hermann : « que la Croix se transforme en bouton retour […] Appuyer sur le bouton
  // retour, ramène à la fiche de mouvement telle qu’elle était avant d’avoir sélectionné le mouvement du résultat de la recherche »).
  // [Arbitrage de Hermann du 06/11/2026 (« A. Revenir à la modale avec tous les formats. ») appliqué à la croix de la fiche choisie :
  // « la croix revient à la modale « Créer un exercice », sans mouvement remis » — remplacé pour la fiche choisie ; la croix de la
  // fiche de création garde l'arbitrage A (test suivant).] [r-creer : « Croix à gauche pour annuler > composition de séance vierge »
  // — remplacé.]
  it("Séance : fiche choisie, Retour (chevron) revient à la fiche de création telle qu'avant le choix, sans mouvement remis (t-fiche-choix)", async () => {
    await movements().create(movement("squats", "Squats"));
    await renderSheet({ context: "session" });
    await type("exercise-name-input", "Squats");
    await press("movement-suggestion-result-squats");
    const overlay = await screen.findByTestId("movement-chosen-overlay", anyNode);
    const back = within(overlay).getByTestId("screen-header-back", anyNode);
    expect(back.props.accessibilityLabel).toBe(t.back);
    await act(async () => {
      fireEvent.press(back);
    });
    expect(screen.queryByTestId("movement-chosen-overlay", anyNode)).toBeNull();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squats");
    expect(screen.getByTestId("movement-suggestion-result-squats", anyNode)).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    expect(takeMovementsHandedToComposition()).toBeNull();
    expect(takeFormatsWindowCloseRequest()).toBe(false);
  });

  it("Séance : création annulée par la croix — retour à la modale « Créer un exercice » (arbitrage du 06/11, A)", async () => {
    await renderSheet({ context: "session" });
    await press("screen-header-back");
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(takeFormatsWindowCloseRequest()).toBe(false);
  });

  it("Séance : titre « Choisir ou créer un mouvement », bouton du bas seul, sans coche (Hermann, 23/12/2026 ; coche m-valider remplacée)", async () => {
    await renderSheet({ context: "session" });
    expect((await screen.findAllByText("Choisir ou créer un mouvement", anyNode)).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("screen-header-validate", anyNode)).toBeNull();
    // 24/12/2026 : bouton absent tant que la fiche est incomplète.
    expectNoSave();
  });

  it("Catalogue : une pile par famille (ordre des Niveaux), au rang de son premier membre ; un seul filet", async () => {
    await movements().create(movement("squat", "Squats"));
    await movements().createVariant(movement("assist", "Squats assistés"), "squat", "BEFORE_ORIGIN");
    await movements().create(movement("bulgare", "Squats bulgares"));
    await renderSheet();
    await type("exercise-name-input", "Squats");
    const order = screen
      .getAllByTestId(/^movement-suggestion-result-.+-slot$/, anyNode)
      .map((node) => String(node.props.testID).replace(/^movement-suggestion-result-(.+)-slot$/, "$1"));
    // Clarification de Hermann du 30/10 : la famille forme une pile au rang de son premier membre
    // classé (« Squats », nom identique), ses membres dans l'ordre des Niveaux ; un seul filet.
    expect(order).toEqual(["assist", "squat", "bulgare"]);
    expect(screen.getAllByTestId(/^movement-suggestion-family-rail-/, anyNode).map((node) => node.props.testID)).toEqual([
      "movement-suggestion-family-rail-assist",
    ]);
    expect(screen.getByTestId("movement-suggestion-result-squat-level", anyNode).props.children).toBe("Niveau 2");
    expect(screen.getByTestId("movement-suggestion-result-assist-level", anyNode).props.children).toBe("Niveau 1");
  });

  it("Catalogue, étape « Niveau » : la fin de saisie la conserve, « Retour » revient à la liste ; une vraie modification du nom revient à la liste ; rien n'est créé", async () => {
    await movements().create(movement("squat", "Squats"));
    await renderSheet();
    await type("exercise-name-input", "Squ");
    await press("movement-suggestion-result-squat-variant");
    fireEvent(screen.getByTestId("exercise-name-input", anyNode), "endEditing", { nativeEvent: { text: "Squ" } });
    await settle(10);
    expect(screen.getByTestId("movement-suggestion-result-squat-options", anyNode)).toBeTruthy();
    await press("movement-suggestion-back");
    expect(screen.queryByTestId("movement-suggestion-result-squat-options", anyNode)).toBeNull();
    await type("exercise-name-input", "Squa");
    await press("movement-suggestion-result-squat-variant");
    expect(screen.getByTestId("movement-suggestion-back", anyNode)).toBeTruthy();
    await type("exercise-name-input", "Squat");
    expect(screen.queryByTestId("movement-suggestion-back", anyNode)).toBeNull();
    expect(screen.getByTestId("movement-suggestion-result-squat", anyNode)).toBeTruthy();
    await press("movement-suggestion-result-squat-variant");
    await press("movement-suggestion-result-squat-harder");
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squat");
    expect(screen.getByText(strings.screens.activities.editor.movementSuggestion.completeNameHint, anyNode)).toBeTruthy();
    expect(await count("movements")).toBe(1);
    expect(mockBack).not.toHaveBeenCalled();
  });
});

/**
 * PRE-9 A.2b — durée facultative d'une phase sur la fiche Mouvement. Décision de Hermann du 30/10/2026 :
 * « les durées de la phase peuvent faire partie du mouvement, si elles sont renseignées elles sont
 * reprises par défaut et peuvent être changées dans la séance » ; 31/10 : une modification ultérieure
 * laisse les Exercices existants « Inchangés ». Rendu choisi (aucun Figma) : valeur à droite du libellé,
 * roulette de durée partagée sous la ligne.
 */
/** Recette iPhone n° 2 du 31/10/2026 : saisie d'une durée de phase au clavier numérique (focus, frappes, sortie). */
async function enterPhaseDuration(rank: number, keys: string) {
  const cell = `movement-phases-duration-${rank}`;
  await act(async () => {
    fireEvent(screen.getByTestId(`${cell}-input`, anyNode), "focus");
  });
  typeInExecutionSheetCell(cell, keys);
  await act(async () => {
    fireEvent(screen.getByTestId(`${cell}-input`, anyNode), "blur");
  });
  await settle();
}
const shownPhaseDuration = (rank: number) => String(screen.getByTestId(`movement-phases-duration-${rank}-value`, anyNode).props.children);

describe("PRE-9 A.2b — durées des phases sur la fiche Mouvement", () => {
  it("création : phase sans durée par défaut (« Durée » en invite) ; saisie « 30 » au clavier numérique → 30″, affichée à droite du libellé ; aucune roulette", async () => {
    await renderSheet();
    await type("exercise-name-input", "Squat");
    await type("movement-phases-invite", "Descente");
    expect(shownPhaseDuration(1)).toBe(t.phases.durationPrompt);
    const cell = screen.getByTestId("movement-phases-duration-1", anyNode);
    expect(cell.props.accessibilityLabel).toBe("Durée de la phase 1");
    expect(cell.props.accessibilityValue).toEqual({ text: t.phases.durationNone });
    expect(screen.getByTestId("movement-phases-duration-1-input", anyNode).props.keyboardType).toBe("number-pad");
    await enterPhaseDuration(1, "30");
    expect(screen.queryByTestId("duration-wheel-seconds", anyNode)).toBeNull();
    expect(shownPhaseDuration(1)).toBe("30″");
  });

  it("édition (Catalogue) : durées seules modifiées → enregistrées sans dialogue C03, même avec un Exercice lié ; l'Exercice existant ne reçoit la valeur que dans une durée vide, « à vérifier » (recette n° 2, constat e)", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    await new SqliteSessionRepository(database, ids("ses"), () => NOW).create({
      name: "Séance",
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      tourRepeatCount: 1,
      exercises: [{ type: "EXERCISE", structuralPosition: "IN_TOUR", executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "m1" }],
    });
    const exerciseBefore = await database.getAllAsync("SELECT * FROM activities");
    await renderSheet({ movementId: "m1" });
    await press("activity-editor-edit-movement");
    await enterPhaseDuration(2, "45");
    await press(finishID());
    expect(screen.queryByTestId("movement-save-dialog", anyNode)).toBeNull();
    expect((await movements().findById("m1"))!.phases).toStrictEqual([
      { id: 1, label: "Descente" },
      { id: 2, label: "Montée", durationSeconds: 45 },
    ]);
    // Hermann, 31/10 : « Inchangés » — l'Exercice existant garde ses paramètres locaux. [Remplacé en
    // partie le 31/10/2026, recette iPhone n° 2, constat e : ses durées VIDES reçoivent la valeur ajoutée,
    // marquées « à vérifier » (phase 2 ici) ; le reste de la ligne est inchangé, phase 1 toujours vide.]
    const [after] = await database.getAllAsync<Record<string, unknown>>("SELECT * FROM activities");
    const [before] = exerciseBefore as Record<string, unknown>[];
    expect({ ...after, execution_parameters: null, phases_to_verify: null }).toEqual({ ...before, execution_parameters: null, phases_to_verify: null });
    expect(JSON.parse(String(after!.execution_parameters)).series.phaseDurations).toEqual([{ phaseId: 2, durationSeconds: 45 }]);
    expect(after!.phases_to_verify).toBe("[2]");
    expect(mockBack).toHaveBeenCalled();
  });

  it("durée vidée : aucune durée ; renommer et déplacer gardent la durée de la phase ; une phase retirée perd la sienne", async () => {
    await movements().create(
      movement("m1", "Squat", {
        phases: [
          { id: 1, label: "Descente", durationSeconds: 3 },
          { id: 2, label: "Pause", durationSeconds: 1 },
          { id: 3, label: "Montée", durationSeconds: 2 },
          { id: 4, label: "Repos", durationSeconds: 5 },
        ],
        nextPhaseId: 5,
      }),
    );
    await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
    expect(within(screen.getByTestId("movement-phases-duration-1", anyNode)).getByText("3″")).toBeTruthy();
    // Phase 2 : durée vidée au clavier (recette n° 2 du 31/10 : remplace « Sans durée » de la roulette).
    await enterPhaseDuration(2, CELL_BACKSPACE.repeat(4));
    expect(shownPhaseDuration(2)).toBe(t.phases.durationPrompt);
    // Phase 4 retirée (avec sa durée) ; phase 1 renommée ; phase 3 montée au premier rang.
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-4", anyNode), "accessibilityAction", { nativeEvent: { actionName: "remove" } });
    });
    await type("movement-phases-label-1", "Flexion");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-3", anyNode), "accessibilityAction", { nativeEvent: { actionName: "moveUp" } });
    });
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-2", anyNode), "accessibilityAction", { nativeEvent: { actionName: "moveUp" } });
    });
    await press(finishID());
    expect((await movements().findById("m1"))!.phases).toStrictEqual([
      { id: 3, label: "Montée", durationSeconds: 2 },
      { id: 1, label: "Flexion", durationSeconds: 3 },
      { id: 2, label: "Pause" },
    ]);
  });

  it("consultation : durées renseignées affichées en lecture seule, rien pour une phase sans durée ; aucune roulette", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente", durationSeconds: 75 }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    await renderSheet({ movementId: "m1" });
    expect(screen.getByTestId("movement-phases-duration-1", anyNode).props.children).toBe("1′15″");
    expect(screen.queryByTestId("movement-phases-duration-2", anyNode)).toBeNull();
    expect(screen.getByTestId("movement-phases-duration-1", anyNode).props.accessibilityRole).toBeUndefined();
  });
});

describe("Recette iPhone n° 2 du 31/10/2026 — fiche Mouvement", () => {
  /** Focus donnés par le code : identifiants des `TextInput` sur lesquels `focus` est appelé. */
  function spyFocus() {
    const focus = jest.spyOn(TextInput.prototype as unknown as { focus: () => void }, "focus");
    return {
      focused: () => focus.mock.contexts.map((context) => String((context as { props: { testID?: string } }).props.testID)),
      clear: () => focus.mockClear(),
      restore: () => focus.mockRestore(),
    };
  }

  it("a2b-creer / cr2-phases : libellé (clavier texte, Entrée au libellé par défaut, jamais « Next ») → durée de la même ligne (pavé numérique, sans touche Entrée) ; aucun passage automatique à la ligne suivante ; le clavier n'est jamais fermé", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    const focus = spyFocus();
    try {
      await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
      const label1 = screen.getByTestId("movement-phases-label-1", anyNode);
      expect(label1.props.keyboardType ?? "default").toBe("default");
      expect(label1.props.returnKeyType).toBe("default");
      expect(label1.props.submitBehavior).toBe("submit");
      focus.clear();
      // Entrée sur le libellé 1 → durée de la ligne 1.
      await act(async () => {
        fireEvent(label1, "focus");
        fireEvent(label1, "submitEditing");
      });
      expect(focus.focused()).toEqual(["movement-phases-duration-1-input"]);
      // Durée : pavé numérique, sans touche Entrée ni « Next » (cr2-phases).
      const duration1 = screen.getByTestId("movement-phases-duration-1-input", anyNode);
      expect(duration1.props.keyboardType).toBe("number-pad");
      expect(duration1.props.returnKeyType).toBeUndefined();
      expect(duration1.props.onSubmitEditing).toBeUndefined();
      await act(async () => {
        fireEvent(label1, "blur");
        fireEvent(duration1, "focus");
      });
      typeInExecutionSheetCell("movement-phases-duration-1", "5");
      expect(shownPhaseDuration(1)).toBe("00:05");
      // L'utilisateur touche lui-même le libellé de la ligne 2.
      focus.clear();
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-duration-1-input", anyNode), "blur");
        fireEvent(screen.getByTestId("movement-phases-label-2", anyNode), "focus");
      });
      expect(focus.focused()).toEqual([]);
      expect(shownPhaseDuration(1)).toBe("5″");
      expect(dismiss).not.toHaveBeenCalled();
    } finally {
      focus.restore();
      dismiss.mockRestore();
    }
  });

  // [Remplacé le 26/11/2026 — recette iPhone (après-midi), Hermann : « Nous avions défini une barre d'option au-dessus du clavier,
  // elle n'est plus affichée » : test « cr2-phases : aucune barre du clavier » du 31/10 remplacé par la barre rétablie.]
  it("recette du 26/11 : barre du clavier rétablie pendant la saisie d'une durée — « Suivant → » ligne suivante, « ← Précédent » libellé de la ligne, « Fermer » ferme le clavier ; barre aussi sur un libellé (réponse de Hermann)", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    const focus = spyFocus();
    try {
      await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "focus");
      });
      showExecutionSheetKeyboard();
      await settle();
      // [Complété le 26/11/2026, réponse de Hermann : barre aussi sur un libellé (« aucune barre sur un libellé » remplacé).]
      expect(screen.getByTestId("execution-sheet-keyboard-bar", anyNode)).toBeTruthy();
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-label-1", anyNode), "blur");
        fireEvent(screen.getByTestId("movement-phases-duration-1-input", anyNode), "focus");
      });
      await settle();
      // Recette du 26/11/2026 (soir) : barre RATTACHÉE au clavier natif — `InputAccessoryView` du champ en saisie (même identifiant
      // que son `inputAccessoryViewID`). [Hôte plein cadre `movement-keyboard-bar-host` (barre remontée en JS) — remplacé.]
      const accessoryId = screen.getByTestId("movement-phases-duration-1-input", anyNode).props.inputAccessoryViewID as string;
      expect(accessoryId).toEqual(expect.any(String));
      let barHost = screen.getByTestId("execution-sheet-keyboard-bar", anyNode).parent;
      while (barHost !== null && barHost.props.nativeID !== accessoryId) barHost = barHost.parent;
      expect(barHost).not.toBeNull();
      // Aucun « À l'échec » : emplacement réservé vide.
      expect(screen.queryByTestId("execution-sheet-keyboard-failure", anyNode)).toBeNull();
      focus.clear();
      await act(async () => {
        fireEvent.press(screen.getByTestId("execution-sheet-keyboard-next", anyNode));
      });
      expect(focus.focused()).toEqual(["movement-phases-label-2"]);
      focus.clear();
      await act(async () => {
        fireEvent.press(screen.getByTestId("execution-sheet-keyboard-previous", anyNode));
      });
      expect(focus.focused()).toEqual(["movement-phases-label-1"]);
      expect(dismiss).not.toHaveBeenCalled();
      await act(async () => {
        fireEvent.press(screen.getByTestId("execution-sheet-keyboard-close", anyNode));
      });
      expect(dismiss).toHaveBeenCalled();
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-duration-1-input", anyNode), "blur");
      });
      await settle(5);
      expect(screen.queryByTestId("execution-sheet-keyboard-bar", anyNode)).toBeNull();
      hideExecutionSheetKeyboard();
    } finally {
      focus.restore();
      dismiss.mockRestore();
    }
  });

  // Recette iPhone du 26/11/2026 (après-midi), réponse de Hermann : « précédent, suivant, fermer. Précédent et Suivant permettent
  // bien de passer d'un champ à l'autre (phase n > durée n > phase n+1 > durée n+1) ».
  it("recette du 26/11 (réponse de Hermann) : barre sur tous les champs ; Précédent / Suivant parcourent libellé 1 → durée 1 → libellé 2 → durée 2 → invite ; Précédent indisponible sur le premier champ, Suivant sur le dernier (l'invite)", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    const focus = spyFocus();
    const disabled = (id: string) => screen.getByTestId(id, anyNode).props.accessibilityState?.disabled === true;
    const order = [
      "movement-phases-label-1",
      "movement-phases-duration-1-input",
      "movement-phases-label-2",
      "movement-phases-duration-2-input",
      "movement-phases-invite",
    ];
    try {
      await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
      await act(async () => {
        fireEvent(screen.getByTestId(order[0], anyNode), "focus");
      });
      showExecutionSheetKeyboard();
      await settle();
      for (let index = 0; index < order.length; index += 1) {
        if (index > 0) {
          await act(async () => {
            fireEvent(screen.getByTestId(order[index - 1], anyNode), "blur");
            fireEvent(screen.getByTestId(order[index], anyNode), "focus");
          });
          await settle();
        }
        // Passer d'un champ à l'autre garde la barre.
        expect(screen.getByTestId("execution-sheet-keyboard-bar", anyNode)).toBeTruthy();
        expect(disabled("execution-sheet-keyboard-previous")).toBe(index === 0);
        expect(disabled("execution-sheet-keyboard-next")).toBe(index === order.length - 1);
        if (index < order.length - 1) {
          focus.clear();
          await act(async () => {
            fireEvent.press(screen.getByTestId("execution-sheet-keyboard-next", anyNode));
          });
          expect(focus.focused()).toEqual([order[index + 1]]);
        }
        if (index > 0) {
          focus.clear();
          await act(async () => {
            fireEvent.press(screen.getByTestId("execution-sheet-keyboard-previous", anyNode));
          });
          expect(focus.focused()).toEqual([order[index - 1]]);
        }
      }
      hideExecutionSheetKeyboard();
    } finally {
      focus.restore();
    }
  });

  it("a2b-creer : règles des cellules de durée (D-434) — « MM:SS » en saisie, secondes > 59 reportées, au-delà de 58:55 ramenée à 3 8′55″, 0 ramené à 1″", async () => {
    await renderSheet();
    await type("movement-phases-invite", "Descente");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-duration-1-input", anyNode), "focus");
    });
    typeInExecutionSheetCell("movement-phases-duration-1", "175");
    expect(shownPhaseDuration(1)).toBe("01:75");
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-duration-1-input", anyNode), "blur");
    });
    await settle();
    expect(shownPhaseDuration(1)).toBe("2′15″");
    await enterPhaseDuration(1, "9999");
    expect(shownPhaseDuration(1)).toBe("58′55″");
    await enterPhaseDuration(1, "0");
    expect(shownPhaseDuration(1)).toBe("1″");
  });

  it("a2b-editer : Catalogue — aucune poignée de déplacement dans les phases ; dialogue à l'enregistrement seulement quand la structure change et qu'un Exercice est lié", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    await new SqliteSessionRepository(database, ids("ses"), () => NOW).create({
      name: "Séance",
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      tourRepeatCount: 1,
      exercises: [{ type: "EXERCISE", structuralPosition: "IN_TOUR", executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "m1" }],
    });
    await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
    // Ni poignée ni geste de déplacement : l'ordre ne change que par les actions VoiceOver.
    expect(screen.queryAllByTestId(/movement-phases-.*handle/u, anyNode)).toHaveLength(0);
    // Durées seules : aucun dialogue (SILENT).
    await enterPhaseDuration(1, "5");
    await press(finishID());
    expect(screen.queryByTestId("movement-save-dialog", anyNode)).toBeNull();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("constat b : 2 phases sans durée, deux durées puis une 3e phase avec sa durée → avertissement, Confirmer enregistre tout (aucune erreur) ; un échec d'écriture garde le brouillon et l'écran", async () => {
    await movements().create(
      movement("m1", "Squat", { phases: [{ id: 1, label: "Descente" }, { id: 2, label: "Montée" }], nextPhaseId: 3 }),
    );
    await new SqliteSessionRepository(database, ids("ses"), () => NOW).create({
      name: "Séance",
      initialCountdownSeconds: 10,
      finalPhaseSeconds: 5,
      tourRepeatCount: 1,
      exercises: [{ type: "EXERCISE", structuralPosition: "IN_TOUR", executionParameters: durationParameters(30), postActivityRecoverySeconds: 0, sourceMovementId: "m1" }],
    });
    const errors = jest.spyOn(console, "error");
    try {
      await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
      await enterPhaseDuration(1, "10");
      await enterPhaseDuration(2, "20");
      await act(async () => {
        fireEvent(screen.getByTestId("movement-phases-label-2", anyNode), "focus");
      });
      await type("movement-phases-invite", "Pause");
      await enterPhaseDuration(3, "5");
      // Échec d'écriture simulé : message, brouillon conservé, l'écran reste ouvert.
      const failing = jest
        .spyOn(SqliteMovementRepository.prototype, "update")
        .mockRejectedValueOnce(new Error("CHECK constraint failed"));
      await press(finishID());
      expect(screen.getByTestId("movement-save-dialog", anyNode)).toBeTruthy();
      await press("movement-save-confirm");
      await settle(20);
      expect(screen.getByTestId("movement-save-error", anyNode)).toBeTruthy();
      expect(mockBack).not.toHaveBeenCalled();
      expect(shownPhaseDuration(3)).toBe("5″");
      failing.mockRestore();
      errors.mockClear();
      // Nouvel essai : enregistré, sans erreur.
      await press(finishID());
      await press("movement-save-confirm");
      await settle(20);
      expect(errors).not.toHaveBeenCalled();
      expect((await movements().findById("m1"))!.phases).toStrictEqual([
        { id: 1, label: "Descente", durationSeconds: 10 },
        { id: 2, label: "Montée", durationSeconds: 20 },
        { id: 3, label: "Pause", durationSeconds: 5 },
      ]);
      expect(mockBack).toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
  });
});

describe("A-2 (11/11/2026, Figma 12119:25304) — Mouvement importé d'une Bibliothèque", () => {
  it("s'ouvre en consultation même avec `mode=edit` : symbole à la place du crayon, informations d'un appui, nom non modifiable", async () => {
    const imported = jest.requireMock("@/features/catalogue/importedMovements") as { importedMovementInfo: (id: string) => Promise<unknown> };
    const previous = imported.importedMovementInfo;
    imported.importedMovementInfo = async (id) => (id === "m1" ? {
      libraries: ["Fitness"], catalogueId: "kodjo.pilote-60", sheetId: "s1", revision: "2",
      installedAt: "2026-11-11T10:00:00.000Z", updatedAt: "2026-11-11T10:00:00.000Z", origin: "EXTERNAL_IMPORTED",
      upstream: null, owner: "pc-admin", author: "hermann", rightsHolder: null,
      license: { name: "CC BY 4.0", url: null, text: null },
      equipment: "Kettlebell", safetyNotes: "Sans douleur.",
      classification: {
        specialties: [
          { catalogueId: "kodjo.pilote-60", id: "crossfit", label: "CrossFit" },
          { catalogueId: "kodjo.pilote-60", id: "hyrox", label: "HYROX" },
          { catalogueId: "kodjo.pilote-60", id: "stretching", label: "Stretching" },
          { catalogueId: "kodjo.pilote-60", id: "inconnue", label: "Mobilité douce" },
        ],
        gesturalFamilies: [], anatomicalTargets: [{ catalogueId: "kodjo.pilote-60", id: "base", label: "Exercices de base" }], clinicalProblems: [],
      },
    } : null);
    try {
      await movements().create(movement("m1", "Squats sautés"));
      await renderSheet({ movementId: "m1", mode: MOVEMENT_EDIT_MODE_PARAM });
      expect(screen.getByText(t.titles.consult)).toBeTruthy();
      // Recette du 11/11 (a1-lecture-seule) : le symbole seul ; un appui ouvre les informations, un nouvel appui les ferme.
      expect(screen.queryByTestId("movement-imported-info", anyNode)).toBeNull();
      fireEvent.press(screen.getByTestId("movement-imported-badge", anyNode));
      expect(screen.getByTestId("movement-imported-info", anyNode)).toBeTruthy();
      expect(screen.getByText("Fitness")).toBeTruthy();
      expect(screen.getByText("hermann")).toBeTruthy();
      const info = within(screen.getByTestId("movement-imported-info", anyNode));
      // Format 3.0.0 (18/11/2026) : informations utilisateur accessibles ; ayant droit = propriétaire ; pas d'« Éditeur ».
      // Hermann, 23/12/2026 : matériel, consignes de sécurité, spécialité et famille gestuelle, lisibles sur la fiche, retirés
      // du cadre. [Présents dans le cadre — remplacé.]
      expect(info.queryByText("Kettlebell")).toBeNull();
      expect(info.queryByText("Consignes de sécurité")).toBeNull();
      expect(info.queryByText("Sans douleur.")).toBeNull();
      expect(info.queryByText("CrossFit")).toBeNull();
      expect(info.getByText("Exercices de base")).toBeTruthy();
      expect(screen.getByText("CC BY 4.0")).toBeTruthy();
      expect(screen.getAllByText("pc-admin")).toHaveLength(2);
      expect(screen.queryByText("Éditeur")).toBeNull();
      fireEvent.press(screen.getByTestId("movement-imported-badge", anyNode));
      expect(screen.queryByTestId("movement-imported-info", anyNode)).toBeNull();
      expect(screen.queryByTestId("activity-editor-edit-movement", anyNode)).toBeNull();
      expect(screen.queryByTestId("screen-header-validate", anyNode)).toBeNull();
      expect(screen.getByTestId("exercise-name-input", anyNode).props.editable).toBe(false);
      // Nouvelle fiche (23/12/2026) : consigne sans son titre, étiquette du matériel, lignes grisées avec la valeur connue.
      expect(within(screen.getByTestId("movement-safety-note", anyNode)).getByText("Sans douleur.")).toBeTruthy();
      expect(within(screen.getByTestId("movement-tag-equipment", anyNode)).getByText("Kettlebell")).toBeTruthy();
      expect(within(screen.getByTestId("movement-row-equipment", anyNode)).getByText("Kettlebell")).toBeTruthy();
      // Hermann, 27/12/2026 (« Faut-il afficher les 18 spécialités dans la ligne Spécialité de la fiche Mouvement […] ? » — « Oui ») :
      // libellés des 18 par la correspondance des catalogues (CrossFit → Cross-training, HYROX → Hyrox, Stretching → Postural & Dos) ;
      // une valeur sans correspondance reste affichée telle quelle. [« CrossFit » brut — remplacé le 27/12/2026.]
      const specialtyRow = within(screen.getByTestId("movement-row-specialty", anyNode));
      expect(specialtyRow.getByText("Cross-training, Hyrox, Postural & Dos, Mobilité douce")).toBeTruthy();
      expect(specialtyRow.queryByText(/CrossFit|HYROX|Stretching/)).toBeNull();
      // Hermann, 27/12/2026 : la saisie manuelle vaut pour les mouvements personnels ; un mouvement importé garde les spécialités de sa
      // fiche, en lecture seule, sans feuille.
      expect(screen.getByTestId("movement-row-specialty", anyNode).props.onClick).toBeUndefined();
      expect(screen.getByTestId("movement-row-specialty", anyNode).props.accessibilityState).toMatchObject({ disabled: true });
      expect(within(screen.getByTestId("movement-row-gestural-families", anyNode)).getByText(t.sheet.unset)).toBeTruthy();
    } finally {
      imported.importedMovementInfo = previous;
    }
  });

  it("recette fn6 (12/11) : la famille reste consultable — « Ouvrir un autre niveau » actif, « Ajouter un niveau » et « Réordonner les niveaux » grisés", async () => {
    const imported = jest.requireMock("@/features/catalogue/importedMovements") as { importedMovementInfo: (id: string) => Promise<unknown> };
    const previous = imported.importedMovementInfo;
    imported.importedMovementInfo = async (id) => (id === "p1" || id === "p2" ? {
      libraries: ["Pompes"], catalogueId: "kodjo.pilote-60", sheetId: id, revision: "1",
      installedAt: "2026-11-11T10:00:00.000Z", updatedAt: "2026-11-11T10:00:00.000Z", origin: "EXTERNAL_IMPORTED",
      upstream: null, owner: null, author: null, rightsHolder: null, license: null, equipment: null, safetyNotes: null,
      classification: { specialties: [], gesturalFamilies: [], anatomicalTargets: [], clinicalProblems: [] },
    } : null);
    try {
      await movements().create(movement("p1", "Pompes au mur", { levelGroup: { groupId: "catalogue:kodjo.pilote-60#pompes", sortKey: 0 } }));
      await movements().create(movement("p2", "Pompes sur les genoux", { levelGroup: { groupId: "catalogue:kodjo.pilote-60#pompes", sortKey: 1 } }));
      await renderSheet({ movementId: "p2" });
      const disabledOf = (testID: string) => JSON.stringify(screen.getByTestId(testID, anyNode).props.modifiers ?? []).includes(JSON.stringify(swiftUIDisabled(true)));
      expect(screen.getByTestId("activity-editor-level-change", anyNode).props.label).toBe(strings.screens.activities.editor.levelMenu.openOtherLevel);
      expect(disabledOf("activity-editor-level-change")).toBe(false);
      expect(disabledOf("activity-editor-level-add")).toBe(true);
      expect(disabledOf("activity-editor-level-reorder")).toBe(true);
    } finally {
      imported.importedMovementInfo = previous;
    }
  });
});

/**
 * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10) : « Pas de bouton « + Créer un mouvement » : un nom inexistant validé crée le
 * mouvement » — fiche de création ouverte par l'écran « Exercice libre — Choix du mouvement » (`context=free`, nom saisi repris). Le
 * mouvement revient à cet écran (qui ouvre la page de l'exercice libre) ; la modale « Créer un exercice » reste en place.
 */
describe("Nouvelle fiche Mouvement (Hermann, 23/12/2026)", () => {
  // [« Spécialité et Famille gestuelle affichées grisées, sans action » — Spécialité remplacée le 27/12/2026 (Hermann : « Tu peux lancer la
  // saisie manuelle des spécialités des mouvements personnels dans la fiche mouvement. ») : en création, la ligne ouvre sa feuille.]
  // [« Famille gestuelle affichée grisée, sans action » — remplacé le 31/12/2026 (Hermann : « la famille gestuelle doit être renseignée
  // pour une fiche créée aussi »).]
  it("création : Familles gestuelles (31/12/2026), Spécialité (27/12/2026), Matériel (24/12/2026), Catégorie et Zones ouvrent les choix existants", async () => {
    await renderSheet();
    const families = screen.getByTestId("movement-row-gestural-families", anyNode);
    expect(within(screen.getByTestId("movement-row-equipment", anyNode)).getByText(t.sheet.none)).toBeTruthy();
    // Hermann, 27/12/2026 : « retirer Optionnel et remplacer par Définir » (Spécialité, Familles gestuelles).
    expect(within(screen.getByTestId("movement-row-specialty", anyNode)).getByText(t.sheet.define)).toBeTruthy();
    expect(within(families).getByText(t.sheet.define)).toBeTruthy();
    expect(screen.queryByText("Optionnel", anyNode)).toBeNull();
    await press("movement-row-specialty");
    expect(screen.getByTestId("specialty-picker-sheet", anyNode)).toBeTruthy();
    await press("specialty-picker-close");
    await press("movement-row-gestural-families");
    expect(screen.getByTestId("gestural-family-picker-sheet", anyNode)).toBeTruthy();
    await press("gestural-family-picker-close");
    expect(screen.getByTestId("activity-editor-category-button", anyNode).props.accessibilityState).toMatchObject({ disabled: false });
    await press("exercise-body-zones-open");
    expect(screen.getByTestId("exercise-body-zones-open", anyNode).props.accessibilityState).toMatchObject({ expanded: true });
  });

  it("Matériel (24/12/2026) : choisi dans sa feuille, enregistré avec le mouvement, affiché à la réouverture", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1", mode: "edit" });
    await press("movement-row-equipment");
    await press("equipment-selector-tag-tapis");
    await press("equipment-picker-confirm");
    expect(within(screen.getByTestId("movement-row-equipment", anyNode)).getByText("Tapis / Sol")).toBeTruthy(); // D-724 (Hermann, 27/12) : « Tapis » devient « Tapis / Sol » (migration 079).
    await press("screen-header-validate");
    await settle();
    expect((await movements().findById("m1"))?.equipmentIds).toEqual(["tapis"]);
  });

  // Hermann, 27/12/2026 : « Mouvements personnels […] ce sera renseigné manuellement », puis « Tu peux lancer la saisie manuelle des
  // spécialités des mouvements personnels dans la fiche mouvement. » DSF filtres § 5 : « La fiche de mouvement garde sa ligne
  // « Spécialité » (choix multiple, facultatif) avec le même regroupement ».
  // D-734, compléments (02/01/2027) : 19 spécialités en 5 familles. [18 en 4 familles — remplacé.]
  it("Spécialité (27/12/2026) : feuille du Matériel, 19 spécialités sous les titres des 5 familles, sans création ; enregistrées avec le mouvement", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1", mode: "edit" });
    expect(within(screen.getByTestId("movement-row-specialty", anyNode)).getByText(t.sheet.define)).toBeTruthy();
    await press("movement-row-specialty");
    expect(screen.getByTestId("movement-row-specialty", anyNode).props.accessibilityState).toMatchObject({ expanded: true });
    const sheet = within(screen.getByTestId("specialty-picker-sheet", anyNode));
    expect(sheet.getByText(strings.referenceData.specialty.title)).toBeTruthy();
    for (const group of SPECIALTY_GROUPS) {
      const block = within(screen.getByTestId(`specialty-picker-group-${group.id}`, anyNode));
      expect(block.getByText(group.label)).toBeTruthy();
      for (const value of group.values) expect(block.getByTestId(`specialty-selector-tag-${value.id}`, anyNode)).toBeTruthy();
    }
    // Puces du filtre (27/12/2026) : chaque puce porte aussi l'identifiant de son libellé (`-label`).
    expect(screen.getAllByTestId(/^specialty-selector-tag-(?!.*-label$)/, anyNode)).toHaveLength(19);
    // Référentiel fixe : ni « Créer », ni appui long.
    expect(screen.queryByTestId("specialty-picker-create-action", anyNode)).toBeNull();
    expect(screen.getByTestId("specialty-selector-tag-yoga", anyNode).props.onLongPress).toBeUndefined();
    await press("specialty-selector-tag-yoga");
    await press("specialty-selector-tag-musculation");
    // Hermann, 27/12/2026 : « supprimer la ligne "N sélectionnées" ».
    expect(screen.queryByTestId("specialty-picker-selected-count", anyNode)).toBeNull();
    expect(screen.queryByText(/sélectionnée/, anyNode)).toBeNull();
    await press("specialty-picker-confirm");
    // Ordre de la classification (Musculation avant Yoga).
    expect(within(screen.getByTestId("movement-row-specialty", anyNode)).getByText("Musculation, Yoga")).toBeTruthy();
    await press("screen-header-validate");
    await settle();
    expect((await movements().findById("m1"))?.specialtyIds).toEqual(["musculation", "yoga"]);
  });

  // Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une fiche créée aussi » ; « Choix multiple limité à 3, avec au
  // moins une famille obligatoire pour un mouvement du catalogue publié. »
  it("Familles gestuelles (31/12/2026) : familles des catalogues sous les zones de la fiche, trois au plus, enregistrées avec le mouvement", async () => {
    const imported = jest.requireMock("@/features/catalogue/importedMovements") as { importedMovementClassifications: () => Promise<unknown> };
    const previous = imported.importedMovementClassifications;
    const family = (id: string, label: string) => ({ catalogueId: "kodjo.pilote-60", id, label });
    imported.importedMovementClassifications = async () => ({
      byMovement: new Map([["imp", { specialties: [], gesturalFamilies: [family("squat", "Squat"), family("fente", "Fente")], anatomicalTargets: [], clinicalProblems: [] }]]),
      options: { specialties: [], gesturalFamilies: [family("squat", "Squat"), family("fente", "Fente"), family("tirage", "Tirage"), family("rotation", "Rotation")], anatomicalTargets: [], clinicalProblems: [] },
    });
    try {
      await movements().create(movement("imp", "Squat sauté", { bodyZoneIds: ["cuisses"] }));
      await movements().create(movement("m1", "Pompes", { bodyZoneIds: ["cuisses"] }));
      await renderSheet({ movementId: "m1", mode: "edit" });
      expect(within(screen.getByTestId("movement-row-gestural-families", anyNode)).getByText(t.sheet.define)).toBeTruthy();
      await press("movement-row-gestural-families");
      expect(screen.getByTestId("movement-row-gestural-families", anyNode).props.accessibilityState).toMatchObject({ expanded: true });
      const sheet = within(screen.getByTestId("gestural-family-picker-sheet", anyNode));
      expect(sheet.getByText(strings.referenceData.gesturalFamily.title)).toBeTruthy();
      // Sous la zone de la fiche (Cuisses), les familles des mouvements qui la portent ; les autres familles ensuite, sans titre.
      const zone = within(screen.getByTestId("gestural-family-picker-group-cuisses", anyNode));
      expect(zone.getByTestId("gestural-family-selector-tag-kodjo.pilote-60\u0000fente", anyNode)).toBeTruthy();
      expect(zone.getByTestId("gestural-family-selector-tag-kodjo.pilote-60\u0000squat", anyNode)).toBeTruthy();
      expect(zone.queryByTestId("gestural-family-selector-tag-kodjo.pilote-60\u0000tirage", anyNode)).toBeNull();
      expect(screen.getByTestId("gestural-family-picker-group-autres", anyNode)).toBeTruthy();
      expect(screen.queryByTestId("gestural-family-picker-create-action", anyNode)).toBeNull();
      await press("gestural-family-selector-tag-kodjo.pilote-60\u0000squat");
      await press("gestural-family-selector-tag-kodjo.pilote-60\u0000tirage");
      expect(screen.queryByText(strings.referenceData.gesturalFamily.limitNotice, anyNode)).toBeNull();
      await press("gestural-family-selector-tag-kodjo.pilote-60\u0000fente");
      // Trois cochées : ligne grise et quatrième grisée, sans effet.
      expect(screen.getByText(strings.referenceData.gesturalFamily.limitNotice, anyNode)).toBeTruthy();
      await press("gestural-family-selector-tag-kodjo.pilote-60\u0000rotation");
      await press("gestural-family-picker-confirm");
      // Ordre des catalogues (Squat, Fente, Tirage).
      expect(within(screen.getByTestId("movement-row-gestural-families", anyNode)).getByText("Squat, Fente, Tirage")).toBeTruthy();
      await press("screen-header-validate");
      await settle();
      expect((await movements().findById("m1"))?.gesturalFamilies).toEqual([family("squat", "Squat"), family("fente", "Fente"), family("tirage", "Tirage")]);
      expect((await movements().listGesturalFamiliesByMovement()).get("m1")?.map((item) => item.label)).toEqual(["Squat", "Fente", "Tirage"]);
    } finally {
      imported.importedMovementClassifications = previous;
    }
  });

  // Hermann, 31/12/2026 (« Quel ordre unique pour les deux fiches ? » — « Spécialité, catégorie, zone, famille gestuelle, matériel. »).
  const classificationRows = /^(movement-row-specialty|activity-editor-category-button|exercise-body-zones-open|movement-row-gestural-families|movement-row-equipment)$/;
  const classificationOrder = () => screen.getAllByTestId(classificationRows, anyNode).map((node) => node.props.testID as string);
  const ALL_ROWS = ["movement-row-specialty", "activity-editor-category-button", "exercise-body-zones-open", "movement-row-gestural-families", "movement-row-equipment"];

  it("Classification (31/12/2026), modification : Spécialité, Catégorie, Zones, Familles gestuelles, Matériel", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1", mode: "edit" });
    expect(classificationOrder()).toEqual(ALL_ROWS);
  });

  it("Classification (31/12/2026), consultation : même ordre", async () => {
    await movements().create(movement("m1", "Tractions", { specialtyIds: ["musculation"] }));
    await renderSheet({ movementId: "m1" });
    expect(classificationOrder()).toEqual(ALL_ROWS);
  });

  it("Classification (31/12/2026), consultation sans spécialité : ligne Spécialité masquée (27/12/2026), le reste dans le même ordre", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    expect(classificationOrder()).toEqual(ALL_ROWS.slice(1));
  });

  it("Familles gestuelles (31/12/2026) : plus de trois refusées à l'enregistrement ; tout décocher les retire", async () => {
    const family = (id: string) => ({ catalogueId: "c", id, label: id });
    expect(validateMovement(movement("m1", "Pompes", { gesturalFamilies: [family("a"), family("b"), family("c"), family("d")] })).ok).toBe(false);
    await movements().create(movement("m1", "Pompes", { gesturalFamilies: [family("a")] }));
    await renderSheet({ movementId: "m1", mode: "edit" });
    expect(within(screen.getByTestId("movement-row-gestural-families", anyNode)).getByText("a")).toBeTruthy();
    await press("movement-row-gestural-families");
    await press("gestural-family-selector-tag-c\u0000a");
    await press("gestural-family-picker-confirm");
    expect(within(screen.getByTestId("movement-row-gestural-families", anyNode)).getByText(t.sheet.define)).toBeTruthy();
    await press("screen-header-validate");
    await settle();
    expect((await movements().findById("m1"))?.gesturalFamilies).toBeUndefined();
  });

  it("Spécialité (27/12/2026) : choix facultatif — tout décocher puis ✓ retire les spécialités ; ✕ ne change rien", async () => {
    await movements().create(movement("m1", "Pompes", { specialtyIds: ["hyrox"] }));
    await renderSheet({ movementId: "m1", mode: "edit" });
    await press("movement-row-specialty");
    await press("specialty-selector-tag-pilates");
    await press("specialty-picker-close");
    await settle(20);
    expect(within(screen.getByTestId("movement-row-specialty", anyNode)).getByText("Hyrox")).toBeTruthy();
    await press("movement-row-specialty");
    await press("specialty-selector-tag-hyrox");
    await press("specialty-picker-confirm");
    expect(within(screen.getByTestId("movement-row-specialty", anyNode)).getByText(t.sheet.define)).toBeTruthy();
    await press("screen-header-validate");
    await settle();
    expect((await movements().findById("m1"))?.specialtyIds).toBeUndefined();
  });

  it("Spécialité (27/12/2026), consultation : libellés des spécialités saisies, ligne sans accès ; affichée en un temps", async () => {
    await movements().create(movement("m1", "Pompes", { specialtyIds: ["pilates", "kinesitherapie"] }));
    mockSearchParams = { movementId: "m1" };
    const display = recordDisplay();
    render(
      display.wrap(
        <TestSafeAreaProvider>
          <ActivityDefinitionServiceContext.Provider value={service()}>
            <ReferentialServiceContext.Provider value={fakeReferential()}>
              <ProfileServiceContext.Provider value={fakeProfile()}>
                <MovementScreen onCoveredChange={mockCovered} />
              </ProfileServiceContext.Provider>
            </ReferentialServiceContext.Provider>
          </ActivityDefinitionServiceContext.Provider>
        </TestSafeAreaProvider>,
      ),
    );
    await settle();
    await settle(20);
    const row = screen.getByTestId("movement-row-specialty", anyNode);
    expect(within(row).getByText("Pilates, Kinésithérapie")).toBeTruthy();
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    await press("movement-row-specialty");
    expect(screen.queryByTestId("specialty-picker-sheet", anyNode)).toBeNull();
    // Règle « Affichage en un temps » : la valeur enregistrée est là dès le premier rendu de la ligne, jamais « Non renseigné » d'abord.
    expectDisplayedInOneStep(display, { within: "movement-row-specialty", final: ["Pilates, Kinésithérapie"], forbidden: [t.sheet.unset, t.sheet.define] });
  });

  it("consultation : ni consigne ni cartes Description et Phases quand rien n'est renseigné ; modification : « + Ajouter »", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1" });
    expect(screen.queryByTestId("movement-safety-note", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-description-card", anyNode)).toBeNull();
    expect(screen.queryByTestId("movement-phases-card", anyNode)).toBeNull();
    await press("activity-editor-edit-movement");
    expect(screen.getByTestId("movement-description-add", anyNode)).toBeTruthy();
    expect(screen.getByTestId("movement-phases-add", anyNode)).toBeTruthy();
    expect(screen.getByTestId("screen-header-validate", anyNode)).toBeTruthy();
  });

  it("corrections du 23/12/2026 : listes au format de la fiche importée en modification ; boutons toujours ombrés, contenu monté compris (24/12/2026)", async () => {
    await movements().create(movement("m1", "Pompes", { description: encodeInstructionSteps(["Mains au sol", "Descendre"]) }));
    await renderSheet({ movementId: "m1", mode: "edit" });
    const number = screen.getByTestId("exercise-instruction-step-number-1", anyNode);
    expect(number.props.children).toBe("1");
    expect(StyleSheet.flatten(number.props.style)).toMatchObject({ backgroundColor: colors.primary, color: colors.background, borderRadius: 12 });
    await press("movement-phases-add");
    expect(within(screen.getByTestId("movement-phases-invite-row", anyNode)).queryByText("1.")).toBeNull();

    const shadow = (id: string) => StyleSheet.flatten(screen.getByTestId(id, anyNode).props.style).shadowOpacity;
    expect(shadow("screen-header-back")).toBe(0.35);
    expect(shadow("screen-header-validate")).toBe(0.35);
    await act(async () => {
      fireEvent.scroll(screen.getByTestId("exercise-body", anyNode), { nativeEvent: { contentOffset: { x: 0, y: 400 } } });
    });
    // Plus de barre pleine : les boutons restent posés sur le contenu. [Ombre habituelle sur la barre — remplacé.]
    expect(shadow("screen-header-back")).toBe(0.35);
    expect(shadow("screen-header-validate")).toBe(0.35);
  });

  it("photo fixe (23/12/2026) : déplacée d'autant que la page défile, jusqu'à être recouverte par le panneau", async () => {
    // Le pilote natif n'existe pas sous Jest : seuls le branchement et la correspondance défilement → décalage sont contrôlés.
    const event = jest.spyOn(Animated, "event");
    const interpolate = jest.spyOn(Animated.Value.prototype, "interpolate");
    try {
      await movements().create(movement("m1", "Pompes"));
      await renderSheet({ movementId: "m1", mode: "edit" });
      const photo = StyleSheet.flatten(screen.getByTestId("movement-photo-template", anyNode).props.style);
      const height = photo.minHeight as number;
      expect(height).toBeGreaterThan(0);
      expect(photo.transform).toEqual([{ translateY: 0 }]);
      const shift = interpolate.mock.calls.findIndex(([config]) => config.extrapolate === "clamp" && config.inputRange[1] === height);
      expect(interpolate.mock.calls[shift]![0]).toEqual({ inputRange: [0, height], outputRange: [0, height], extrapolate: "clamp" });
      const scrollY = interpolate.mock.contexts[shift];
      const branched = event.mock.calls.filter(
        ([mapping]) => (mapping[0] as { nativeEvent?: { contentOffset?: { y?: unknown } } } | null)?.nativeEvent?.contentOffset?.y === scrollY,
      );
      expect(branched[0]![1]).toMatchObject({ useNativeDriver: true, listener: expect.any(Function) });
    } finally {
      event.mockRestore();
      interpolate.mockRestore();
    }
  });

  it("nom sur plusieurs lignes : un collage avec sauts de ligne n'en garde aucun", async () => {
    await movements().create(movement("m1", "Pompes"));
    await renderSheet({ movementId: "m1", mode: "edit" });
    await type("exercise-name-input", "Pompes\nsur les genoux");
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Pompes sur les genoux");
  });
});

describe("D-608 — fiche de création ouverte par le choix du mouvement de l'exercice libre", () => {
  // [Mouvement existant choisi depuis la recherche de la fiche — remplacé le 12/12/2026 (Hermann, autres remarques, c : « le titre doit
  // être "Créer un mouvement" ; l'accès au catalogue des mouvements doit être désactivé sur cet écran »).]
  it("recette du 12/12/2026 : titre « Créer un mouvement », nom repris, aucune recherche des mouvements existants pendant la saisie", async () => {
    await movements().create(movement("squats", "Squats"));
    await renderSheet({ context: "free", name: "Squat" });
    expect((await screen.findAllByText(t.titles.create, anyNode)).length).toBeGreaterThan(0);
    expect(screen.queryByText("Choisir ou créer un mouvement", anyNode)).toBeNull();
    expect(screen.getByTestId("exercise-name-input", anyNode).props.value).toBe("Squat");
    await type("exercise-name-input", "Squats");
    expect(screen.queryByTestId("movement-suggestion-result-squats", anyNode)).toBeNull();
    // Seul le contrôle d’unicité du nom reste affiché.
    expect(screen.getByTestId("movement-suggestion-message", anyNode)).toHaveTextContent("Ce nom est déjà utilisé. Choisissez un autre nom.");
    expect(takeMovementsHandedToComposition()).toBeNull();
    expect(takeFormatsWindowCloseRequest()).toBe(false);
  });
});
