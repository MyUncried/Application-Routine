import { act, fireEvent, renderRouter, screen, within } from "expo-router/testing-library";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import type { Movement } from "@/domain/activities/Movement";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceProvider } from "@/features/activities/ActivityDefinitionServiceProvider";
import { chooseExecutionMode, enterExecutionSheetValue } from "@/features/activities/testing/executionSheetActions";
import { ProfileService } from "@/features/preferences/ProfileService";
import { durationParameters } from "@/domain/activities/testing/executionParametersFixtures";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteLabelRepository } from "@/infrastructure/database/repositories/SqliteLabelRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { strings } from "@/shared/i18n";
import { toVerifyColors } from "@/shared/ui/toVerifyColors";
import { CreationRootStack } from "@/features/sessions/testing/CreationRootStack";

/**
 * PRE-9 — ordre de Hermann du 01/11/2026, point 2 (ch07 « Récupération de l'Exercice et défauts du
 * Profil ») : parcours réel (routeur, `SessionDraftProvider`, SQLite en mémoire).
 * - Un nouvel Exercice reprend « Récupération après un exercice » du Profil ; la carte de la
 *   Composition affiche exactement cette valeur ; la feuille la porte au bloc Récupération.
 * - Défaut du Profil sur fond orange jusqu'au premier ✓ : ✕ laisse l'état en attente ; ✓ applique
 *   valeurs et état validé ; une réouverture après ✓ est normale.
 * - Modifier conserve la valeur ; changer le Profil ensuite ne réinitialise pas l'Exercice.
 * - Le mode Placement (« Ajouter un arrêt ») ne propose aucune récupération.
 */

jest.mock("expo-sqlite", () => ({ useSQLiteContext: () => ({}) }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn<() => Promise<void>>().mockResolvedValue(undefined) }));
jest.mock("expo-crypto", () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  randomUUID: () => (require("node:crypto") as typeof import("node:crypto")).randomUUID(),
}));
jest.mock("@/infrastructure/media/VideoPoster", () => ({ generateVideoPoster: jest.fn(async () => null) }));

const composition = strings.screens.composition;
const addToSession = strings.screens.activities.addToSession;
const NOW = "2026-11-01T09:00:00.000Z";
const ORANGE = toVerifyColors.surface;
const hidden = { includeHiddenElements: true } as const;

let database: NodeSqliteDatabase;
let sequence = 0;
const ids = (prefix: string) => () => `${prefix}-${++sequence}`;
const movements = () => new SqliteMovementRepository(database, ids("grp"), () => NOW);
const profiles = () => new ProfileService(new SqliteProfileRepository(database));

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
});

afterEach(() => {
  database.close();
});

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


function renderApp(initialUrl = "/composition") {
  const service = new ActivityDefinitionService(
    new SqliteCategoryRepository(database),
    new SqliteBodyZoneRepository(database),
    new SqliteLabelRepository(database),
    undefined,
    movements(),
  );
  const sessionService = new SessionService(new SqliteSessionRepository(database), new SqliteCategoryRepository(database));
  const referentialService = new ReferentialService(
    new SqliteCategoryRepository(database),
    new SqliteBodyZoneRepository(database),
    new SqliteLabelRepository(database),
    new SqliteEquipmentRepository(database),
  );
  const profileService = profiles();
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SessionServiceContext.Provider value={sessionService}>
        <ActivityDefinitionServiceProvider service={service}>
          <ReferentialServiceContext.Provider value={referentialService}>
            <ProfileServiceContext.Provider value={profileService}>{children}</ProfileServiceContext.Provider>
          </ReferentialServiceContext.Provider>
        </ActivityDefinitionServiceProvider>
      </SessionServiceContext.Provider>
    );
  }
  /* eslint-disable @typescript-eslint/no-require-imports */
  return renderRouter(
    {
      _layout: CreationRootStack,
      index: () => null,
      movement: require("../../../../app/movement").default,
      "(creation)/_layout": require("../../../../app/(creation)/_layout").default,
      "(creation)/composition": require("../../../../app/(creation)/composition").default,
      "formats-window": require("../../../../app/formats-window").default,
      "(creation)/exercise": require("../../../../app/(creation)/exercise").default,
    },
    { initialUrl, wrapper: Wrapper },
  );
  /* eslint-enable @typescript-eslint/no-require-imports */
}

async function settle(ms = 0) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
    for (let round = 0; round < 5; round += 1) {
      await jest.advanceTimersByTimeAsync(0);
    }
  });
}

/**
 * Reprendre un Mouvement existant par « Créer un exercice » → Libre → choix du mouvement (sa carte, ✓) → page « Exercice libre »
 * (Mode Durée, 45 s, Récupération laissée à sa valeur par défaut) → ✓ (D-608, 26/11/2026). [Saisie du nom dans la fiche de création,
 * toucher de la carte de suggestion, coche de la fiche choisie ; Exercice « à compléter » — remplacé le 26/11/2026.]
 */
async function useExistingMovement(id: string) {
  fireEvent.press(screen.getByLabelText(strings.shared.floatingCreate.openCreateMenu));
  fireEvent.press(within(screen.getByTestId("composition-add-activity-tree")).getByLabelText(addToSession.newActivity));
  await settle(300);
  fireEvent.press(screen.getByTestId("formats-window-free-exercise"));
  await settle(300);
  fireEvent.press(await screen.findByTestId(`free-exercise-card-${id}`));
  await act(async () => {
    fireEvent.press(screen.getByTestId("free-exercise-add"));
  });
  await settle(300);
  // Recette du 04/12/2026 (remarque b) : le mouvement est posé dans la Composition, carte dépliée, et se règle là ; un toucher la
  // replie. [Page « Exercice libre » validée par ✓ — remplacée.]
  expect(screen.getByTestId("execution-sheet-inline", hidden)).toBeTruthy();
  setDuration45();
  await settle(300);
}

const cardLabel = (name: string) =>
  String(screen.getByLabelText(new RegExp(`^${composition.occurrenceCard.accessibilityType}, ${name},`)).props.accessibilityLabel);

async function tapCard(name: string) {
  fireEvent.press(screen.getByLabelText(new RegExp(`^${composition.occurrenceCard.accessibilityType}, ${name},`)));
  await settle(300);
}

/** Séance enregistrée d'exercices libres de 45 s, chacun avec sa Récupération. */
async function savedSession(items: readonly (readonly [movementId: string, recoverySeconds: number])[]): Promise<string> {
  const session = await new SqliteSessionRepository(database).createStructured({
    name: "Séance",
    labelId: null,
    initialCountdownSeconds: 10,
    finalPhaseSeconds: 5,
    structure: {
      elements: items.map(([movementId, postActivityRecoverySeconds]) => ({
        kind: "EXERCISE" as const,
        exercise: {
          id: `ex-${movementId}`,
          type: "EXERCISE" as const,
          executionParameters: durationParameters(45),
          postActivityRecoverySeconds,
          sourceMovementId: movementId,
        },
      })),
      stopPoints: [],
    },
  });
  return session.id;
}

const isUnfolded = () => screen.queryByTestId("execution-sheet-inline", hidden) !== null;

/** Mode Durée, 45 s (Cible à renseigner d'un nouvel Exercice). */
function setDuration45() {
  chooseExecutionMode("Durée");
  // [Roue de la Cible commune (minutes, secondes, ✓) — remplacée le 06/11/2026, décision de Hermann (constat c) : saisie au clavier]
  enterExecutionSheetValue("execution-sheet-target", 45);
}

// [PRE-9 (01/11/2026, point 2) : le nouvel Exercice reprenait « Récupération après un exercice » du Profil, sur fond orange
// jusqu'au premier ✓ — remplacé le 14/11/2026.] Correction de Hermann du 14/11/2026 : plus de Récupération par défaut reprise du Profil (« plus de valeur par défaut pour la récupération ») : le nouvel
// Exercice naît sans Récupération, quelle que soit la valeur enregistrée au Profil ; la ligne Récupération n'est plus un défaut
// du Profil (pas de fond orange).
describe("Récupération de l'Exercice : aucune reprise du Profil (14/11/2026) ; aucune valeur par défaut (04/12/2026) ; valeur enregistrée conservée (23/12/2026)", () => {
  // D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10) : l'exercice créé par la page « Exercice libre » a une Récupération de
  // 30″ par défaut, propre à cette page — jamais la valeur du Profil. [« nouvel Exercice : aucune Récupération ; feuille à 0 » — remplacé
  // le 26/11/2026 pour l'exercice libre ; la règle du 14/11 (aucune reprise du Profil) reste vérifiée.]
  // Recette du 04/12/2026 (remarques b et m) : exercice réglé dans sa carte dépliée, sans Récupération par défaut. Hermann, 23/12/2026
  // (Composition — formats dans le rail, §4 et §5) : « Retire le cadre de la récupération entre deux exercices » — plus de champ
  // Récupération dans le tiroir de l'exercice libre ; la valeur enregistrée est conservée. [30″ de la page « Exercice libre » ; champ
  // Récupération, ✕ et ✓ de la modale commune — remplacés.]
  it("exercice libre créé : aucune Récupération, pas celle du Profil (45″) ; aucun champ Récupération dans la carte dépliée ; repliée : toujours aucune", async () => {
    await profiles().setDefault("postActivityRecoverySecondsDefault", 45);
    await movements().create(movement("abdos", "Abdos"));
    renderApp();
    await settle();
    await useExistingMovement("abdos");

    expect(cardLabel("Abdos")).not.toMatch(/récupération/u);
    expect(screen.queryByTestId("execution-sheet-frame-recovery", hidden)).toBeNull();
    expect(screen.queryByTestId("execution-sheet-recovery", hidden)).toBeNull();
    await tapCard("Abdos");
    expect(isUnfolded()).toBe(false);
    expect(cardLabel("Abdos")).not.toMatch(/récupération/u);
  }, 60000);

  it("Récupération enregistrée (1 min) : conservée quand la carte est réglée, quelle que soit la valeur du Profil", async () => {
    await profiles().setDefault("postActivityRecoverySecondsDefault", 20);
    await movements().create(movement("abdos", "Abdos"));
    const sessionId = await savedSession([["abdos", 60]]);
    renderApp(`/composition?sessionId=${sessionId}`);
    await settle(300);
    expect(cardLabel("Abdos")).toContain("récupération 1 minute"); // Accessibilité : durée lue (08/11/2026 au soir).
    await tapCard("Abdos");
    expect(isUnfolded()).toBe(true);
    enterExecutionSheetValue("execution-sheet-target", 50);
    await settle(300);
    await tapCard("Abdos");
    expect(within(screen.getByTestId("composition-exercise-chips")).getByText("50″")).toBeTruthy();
    expect(cardLabel("Abdos")).toContain("récupération 1 minute");
  }, 60000);

  it("le mode Placement (« Ajouter un arrêt ») ne propose aucune zone de récupération et ne modifie pas celle de l'Exercice", async () => {
    // [Récupération de 30 s reprise du Profil, puis saisie dans la feuille — remplacé : séance enregistrée avec 30 s (plus de champ
    // Récupération dans l'exercice libre, 23/12/2026).]
    await movements().create(movement("abdos", "Abdos"));
    await movements().create(movement("gainage", "Gainage"));
    const sessionId = await savedSession([
      ["abdos", 30],
      ["gainage", 30],
    ]);
    renderApp(`/composition?sessionId=${sessionId}`);
    await settle(300);

    fireEvent.press(screen.getByTestId("composition-floating-create"));
    fireEvent.press(screen.getByTestId("composition-add-activity-tree-stop"));
    await settle();
    expect(screen.getByTestId("composition-placement-bar")).toBeTruthy();
    expect(screen.queryAllByTestId(/^composition-placement-slot-.*-recovery$/, hidden)).toHaveLength(0);
    expect(screen.queryByLabelText(new RegExp(composition.placement.addRecoveryAccessibilityLabel.replace("{exercise}", ".*")))).toBeNull();
    // Le seul ajout possible : un Point d'arrêt entre les deux Exercices.
    fireEvent.press(screen.getByLabelText(composition.placement.addStopPointAccessibilityLabel.replace("{exercise}", "Abdos")));
    fireEvent.press(screen.getByTestId("composition-placement-bar-confirm"));
    await settle(300);
    expect(screen.queryByTestId("composition-placement-bar")).toBeNull();
    expect(cardLabel("Abdos")).toContain("récupération 30 secondes");
    expect(cardLabel("Gainage")).toContain("récupération 30 secondes");
  }, 60000);
});
