import { act, fireEvent, renderRouter, screen, waitFor, within } from "expo-router/testing-library";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactNode } from "react";

import type { Movement } from "@/domain/activities/Movement";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceProvider } from "@/features/activities/ActivityDefinitionServiceProvider";
import { ProfileService } from "@/features/preferences/ProfileService";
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
import { CreationRootStack } from "@/features/sessions/testing/CreationRootStack";

/**
 * PRE-9 A.2b — durées des phases portées par le Mouvement, reprises par défaut dans un NOUVEL
 * Exercice de Séance. Décisions de Hermann : 30/10/2026 (« si elles sont renseignées elles sont
 * reprises par défaut et peuvent être changées dans la séance, si elles n'existent pas elles sont à
 * renseigner dans la séance ») ; 31/10/2026 (modification ultérieure du Mouvement : Exercices
 * existants « Inchangés »). Vrai navigateur (pile racine + groupe `(creation)`), SQLite en mémoire,
 * mêmes harnais que `CompositionMovementFlow.integration.test.tsx` (PRE-9 A.2). En mode Durée, la
 * durée de série (Cible) reste à renseigner selon la règle existante (D-446, D-448) : l'Exercice
 * reste « Paramètres à compléter » même quand toutes ses phases ont reçu une durée.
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
const NOW = "2026-10-29T09:00:00.000Z";

let database: NodeSqliteDatabase;
let sequence = 0;
const ids = (prefix: string) => () => `${prefix}-${++sequence}`;
const movements = () => new SqliteMovementRepository(database, ids("grp"), () => NOW);

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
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


function renderApp() {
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
  const profileService = new ProfileService(new SqliteProfileRepository(database));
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
      "(creation)/exercise": require("../../../../app/(creation)/exercise").default,
      // [PRE-9 A.3 du 04/11/2026 : route « activity-selection » retirée avec les anciennes définitions du Catalogue.]
      "(creation)/movement-selection": require("../../../../app/(creation)/movement-selection").default,
      "formats-window": require("../../../../app/formats-window").default,
    },
    { initialUrl: "/composition", wrapper: Wrapper },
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

/** Noms des cartes d'Exercice de la Composition, dans l'ordre affiché. */
function cardNames(): string[] {
  const prefix = `${composition.occurrenceCard.accessibilityType}, `;
  return screen
    .queryAllByLabelText(new RegExp(`^${prefix}`))
    .map((node) => String(node.props.accessibilityLabel).slice(prefix.length).split(",")[0]!);
}

async function openMenuAction(label: string) {
  fireEvent.press(screen.getByLabelText(strings.shared.floatingCreate.openCreateMenu));
  fireEvent.press(within(screen.getByTestId("composition-add-activity-tree")).getByLabelText(label));
  await settle(300);
  // Complément du 5 novembre 2026 (§1, §3) : « Créer un exercice » ouvre la modale de création ; « Exercice libre » ouvre la
  // fiche de création (mouvement, puis paramètres).
  if (label === addToSession.newActivity) {
    fireEvent.press(screen.getByTestId("formats-window-free-exercise"));
    await settle(300);
  }
}

/** 01/11/2026 : reprendre un Mouvement existant par « Créer un exercice », saisie du nom, toucher de la carte. */
async function useExistingMovement(name: string, id: string) {
  await openMenuAction(addToSession.newActivity);
  fireEvent.changeText(screen.getByTestId("exercise-name-input"), name);
  await settle();
  const result = await screen.findByTestId(`movement-suggestion-result-${id}`);
  await act(async () => {
    fireEvent.press(result);
  });
  await settle(300);
  // Recette du 05/11/2026 au soir (r-creer) : la fiche du mouvement choisi s'affiche ; sa coche le remet à la Composition.
  await act(async () => {
    fireEvent.press(within(await screen.findByTestId("movement-chosen-overlay")).getByTestId("screen-header-validate"));
  });
  await settle(300);
}


/** Durées affichées du tableau des phases de la feuille de paramètres, dans l'ordre des phases. */
function sheetPhaseDurations(): unknown[] {
  const texts = within(screen.getByTestId("execution-sheet-phases-table"))
    .queryAllByText(/./)
    .map((node) => node.props.children);
  // Carte dépliée (audit Figma du 07/12/2026) : en-têtes « Phase », « Libellé », « Durée », puis, par phase : « Phase n », durée.
  // [Deux en-têtes, numéro seul — remplacé.]
  return texts.slice(3).filter((_, index) => index % 2 === 1);
}

describe("PRE-9 A.2b — durées des phases du Mouvement reprises dans un nouvel Exercice de Séance", () => {
  // D-608 (26/11/2026) : la fiche de création s'ouvre par un nom inexistant validé sur le choix du mouvement de l'exercice libre ;
  // enregistrée, elle ouvre la page « Exercice libre », où les durées des phases sont reprises. [Fiche ouverte par la carte Libre ;
  // Exercice posé « à compléter » dans la Composition — remplacé.]
  it("« Créer un nouveau mouvement » : durée saisie sur la fiche → enregistrée sur le Mouvement et reprise dans la page de l'exercice ; phase sans durée à renseigner (✓ indisponible)", async () => {
    renderApp();
    await settle();
    await openMenuAction(addToSession.newActivity);
    fireEvent.changeText(screen.getByTestId("free-exercise-search"), "Squat");
    await act(async () => {
      fireEvent(screen.getByTestId("free-exercise-search"), "submitEditing");
    });
    await settle(300);
    expect(screen.getByTestId("exercise-name-input").props.value).toBe("Squat");
    fireEvent.press(screen.getByTestId("activity-editor-category-button"));
    const [firstCategory] = await screen.findAllByTestId(/^category-picker-tag-(?!row$)/);
    fireEvent.press(firstCategory!);
    await waitFor(() => expect(screen.queryByTestId("category-picker-sheet")).toBeNull(), { timeout: 3000 });
    fireEvent.press(screen.getByTestId("exercise-body-zones-open"));
    fireEvent.press(await screen.findByTestId("body-zone-selector-tag-cuisses"));
    await act(async () => {
      fireEvent.press(screen.getByTestId("body-zone-picker-confirm"));
    });
    await settle(300);
    // Nouvelle fiche (Hermann, 23/12/2026) : « + Ajouter des phases » ouvre le bloc ; « Enregistrer » en bas enregistre. [Ligne d'invite toujours affichée, coche de l'en-tête — remplacées.]
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-phases-add"));
    });
    await settle();
    // Deux phases ; durée de 30 s sur la première seulement.
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("movement-phases-invite"), "Descente");
    });
    await act(async () => {
      fireEvent(screen.getByTestId("movement-phases-label-1"), "focus");
    });
    await act(async () => {
      fireEvent.changeText(screen.getByTestId("movement-phases-invite"), "Montée");
    });
    await settle();
    // Recette iPhone n° 2 du 31/10/2026 : durée saisie au clavier numérique (la roulette est retirée).
    const durationInput = () => screen.getByTestId("movement-phases-duration-1-input", { includeHiddenElements: true });
    await act(async () => {
      fireEvent(durationInput(), "focus");
    });
    await act(async () => {
      fireEvent.changeText(durationInput(), "30");
    });
    await act(async () => {
      fireEvent(durationInput(), "blur");
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId("movement-finish-action"));
    });
    await settle(300);

    const saved = await database.getAllAsync<{ label: string; duration_seconds: number | null }>(
      "SELECT label, duration_seconds FROM movement_phases ORDER BY position",
    );
    expect(saved).toEqual([
      { label: "Descente", duration_seconds: 30 },
      { label: "Montée", duration_seconds: null },
    ]);
    // Recette du 04/12/2026 (remarque b) : le mouvement créé est posé dans la Composition, carte dépliée : durées des phases reprises ;
    // Montée reste à renseigner (carte « Paramètres à compléter »). [Page « Exercice libre », ✓ indisponible, aucune carte — remplacé.]
    expect(screen.getByTestId("execution-sheet-inline", { includeHiddenElements: true })).toBeTruthy();
    if (!screen.queryByTestId("execution-sheet-phases-table")) {
      fireEvent.press(screen.getByTestId("execution-sheet-phases-control-WITH"));
      await settle(300);
    }
    expect(sheetPhaseDurations()).toEqual(["30″", "—"]);
    expect(cardNames()).toEqual(["Squat"]);
  }, 40000);

  // [Test retiré — Complément du 5 novembre 2026 (§3) : « Utiliser des mouvements existants » retiré du menu Créer ; la reprise d'un mouvement existant passe par la fiche de création (suggestions, `useExistingMovement`).]
});
