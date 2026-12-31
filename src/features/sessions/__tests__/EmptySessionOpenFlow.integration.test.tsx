import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { describe, expect, it, jest } from "@jest/globals";
import type { ReactNode } from "react";

import type { Category } from "@/domain/categories/Category";
import type { CategoryRepository } from "@/domain/categories/CategoryRepository";
import { DEFAULT_SESSION_COLOR } from "@/domain/sessions/Session";
import type { Session, SessionSummary } from "@/domain/sessions/Session";
import type {
  CatalogueSessionRecord,
  SessionRepository,
  SessionStatus,
  StructuredSession,
  UpdateSessionOutcome,
  UpdateStructuredSessionOutcome,
} from "@/domain/sessions/SessionRepository";
import { withStructure } from "@/domain/sessions/testing/structuredSession";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { BodyZoneRepository } from "@/domain/body-zones/BodyZoneRepository";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceProvider } from "@/features/activities/ActivityDefinitionServiceProvider";
import { SessionService } from "@/features/sessions/SessionService";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { strings } from "@/shared/i18n";
import { CreationRootStack } from "@/features/sessions/testing/CreationRootStack";

/**
 * PRE-4 (story 1.2, P39, FR-18-20 sixième conséquence) — parcours réel
 * Catalogue → Composition sur une Séance SANS occurrence (toutes ses Copies
 * écartées par `migration010`). La Séance et son résumé ont la forme exacte
 * que renvoie `SqliteSessionRepository` pour la Séance B de la base migrée
 * (vérifiée sur `node:sqlite` par `migration010.test.ts`, PRE4-1.2/AC6 et
 * AC7). Mêmes doublures que `CatalogueCompositionEditFlow.integration.test.tsx`.
 * Une suite verte ne vaut pas recette (R-1.2-02, NFR-04).
 */

jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));

jest.mock("expo-sqlite", () => ({
  useSQLiteContext: () => ({}),
}));

class EmptyBodyZoneRepository implements BodyZoneRepository {
  listAll(): Promise<readonly BodyZone[]> {
    return Promise.resolve([]);
  }
  create(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  rename(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  retire(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  isUsed(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
}

const composition = strings.screens.composition;

const EMPTY_SESSION_ID = "session-b";

const EMPTY_SESSION: Session = {
  id: EMPTY_SESSION_ID,
  ownerId: "owner-1",
  name: "Séance b",
  color: DEFAULT_SESSION_COLOR,
  labelId: null,
  status: "ACTIVE",
  initialCountdownSeconds: 10,
  finalPhaseSeconds: 5,
  createdAt: "2026-01-04T00:00:00.000Z",
  updatedAt: "2026-01-06T00:00:00.000Z",
  cycle: {
    id: "cycle-b",
    position: 1,
    repeatCount: 1,
    tour: { id: "tour-b", position: 1, repeatCount: 2, exercises: [] },
  },
};

const EMPTY_SUMMARY: SessionSummary = {
  id: EMPTY_SESSION_ID,
  name: "Séance b",
  color: DEFAULT_SESSION_COLOR,
  labelId: null,
  activityCount: 0,
  estimatedDurationSeconds: 0,
  isEstimatedDurationApproximate: false,
  durationKind: "exact",
  tourRepeatCount: 2,
  updatedAt: "2026-01-06T00:00:00.000Z",
  categoryNames: [],
  bodyZoneNames: [],
};

class EmptySessionRepository implements SessionRepository {
  create(): Promise<Session> {
    return Promise.reject(new Error("create() must never be called by an edit flow"));
  }
  findById(sessionId: string): Promise<Session | null> {
    return Promise.resolve(sessionId === EMPTY_SESSION_ID ? EMPTY_SESSION : null);
  }
  findSessionStatus(sessionId: string): Promise<SessionStatus | null> {
    return Promise.resolve(sessionId === EMPTY_SESSION_ID ? "ACTIVE" : null);
  }
  listActive(): Promise<readonly SessionSummary[]> {
    return Promise.resolve([EMPTY_SUMMARY]);
  }
  /** PRE-8 (E.1, E.2) : lecture du Catalogue unifié — Circuit de deux tours, sans Exercice. */
  listCatalogue(): Promise<readonly CatalogueSessionRecord[]> {
    return Promise.resolve([
      {
        id: EMPTY_SESSION_ID,
        name: "Séance b",
        color: DEFAULT_SESSION_COLOR,
        labelId: null,
        status: "ACTIVE",
        archivedAt: null,
        updatedAt: EMPTY_SUMMARY.updatedAt,
        structure: { elements: [{ kind: "CIRCUIT", circuit: { id: "tour-b", repeatCount: 2, nature: "TOURS", exercises: [] } }], stopPoints: [] },
      },
    ]);
  }
  /** PRE-9 (A.1) : port structuré, seul lu et écrit par le service (aucune écriture à l'ouverture). */
  findStructuredById(sessionId: string): Promise<StructuredSession | null> {
    return Promise.resolve(sessionId === EMPTY_SESSION_ID ? withStructure(EMPTY_SESSION) : null);
  }
  createStructured(): Promise<StructuredSession> {
    return Promise.reject(new Error("createStructured() must never be called by an edit flow"));
  }
  updateStructured(): Promise<UpdateStructuredSessionOutcome> {
    return Promise.reject(new Error("updateStructured() must never be called by merely opening a Session"));
  }
  update(): Promise<UpdateSessionOutcome> {
    return Promise.reject(new Error("update() must never be called by merely opening a Session"));
  }
}

class NoopCategoryRepository implements CategoryRepository {
  listAll(): Promise<readonly Category[]> {
    return Promise.resolve([]);
  }
  create(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  rename(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  recolor(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  retire(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
  isUsed(): Promise<never> {
    return Promise.reject(new Error("not used"));
  }
}

// [PRE-9 A.3 du 04/11/2026 : dépôt factice des définitions retiré avec les anciennes définitions du Catalogue.]

function TestWrapper({ children }: { children: ReactNode }) {
  return (
    <SessionServiceContext.Provider
      value={new SessionService(new EmptySessionRepository(), new NoopCategoryRepository())}
    >
      <ActivityDefinitionServiceProvider
        service={
          new ActivityDefinitionService(
            new NoopCategoryRepository(),
            new EmptyBodyZoneRepository(),
          )
        }
      >
        {children}
      </ActivityDefinitionServiceProvider>
    </SessionServiceContext.Provider>
  );
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("PRE4-1.2/AC6 + AC7 — Séance sans occurrence : visible dans la liste, ouvrable sans erreur", () => {
  it(
    "la carte affiche l’illustration Libre et « 0″ », sans mouvement (24/12/2026 ; durée D-443) ; la toucher ouvre la Composition existante, vide, sans état d'erreur",
    async () => {
      const router = renderRouter(
        {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          index: require("../../../../app/(tabs)/index").default,
          // Règle du 06/11/2026 : brouillons au niveau de l'application (`app/_layout.tsx`).
          _layout: CreationRootStack,
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          "(creation)/_layout": require("../../../../app/(creation)/_layout").default,
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          "(creation)/composition": require("../../../../app/(creation)/composition").default,
        },
        { initialUrl: "/", wrapper: TestWrapper },
      );
      await flush();

      // AC6 : la Séance figure dans la liste (Q32) ; D-601 (25/11/2026) : ligne 2 durée · « Libre », ligne 3 vide.
      // [PRE-8 (E.2, Q-E6) : synthèse « 0 exercice » — retirée de la carte.]
      expect(await screen.findByText("Séance b")).toBeTruthy();
      // [24/12/2026 (Hermann) : nouvelle carte — illustration Libre ; durée et matériel sur la ligne basse.]
      expect(screen.getByTestId("session-card-session-b-format-FREE")).toBeTruthy();
      // [D-723 (27/12/2026) : durée dans la capsule de Démarrer ; 28/12/2026 : ligne du bas = pastille, matériel — remplacé « 0″ • … ».]
      // Hermann, 30/12/2026 (carrousel structuré) : ligne 2 « Format libre · 0 mouvement · Sans équipement ». [« Équipements : aucun » sous
      // les photos — remplacé.]
      // Hermann, 31/12/2026 : ni format ni nombre de mouvements sous le nom.
      expect(screen.getByTestId("session-card-session-b-info")).toHaveTextContent(/^Sans équipement$/);
      expect(screen.getByTestId("session-card-session-b-duration")).toHaveTextContent("0″");

      // AC7 : l'écran existant s'ouvre sur la Séance, sans Exercice et sans erreur.
      fireEvent.press(screen.getByTestId("session-card-session-b-visual-open"));
      await flush();
      await flush();

      expect(router.getPathname()).toBe("/composition");
      expect(screen.queryByTestId("composition-edit-state")).toBeNull();
      expect(screen.getByLabelText(composition.name).props.value).toBe("Séance b");
      // Story 7.8 (D-443) : séance vide → « 0 s » dans la zone de contexte ; plus de durée de Circuit.
      expect(screen.getByTestId("composition-session-duration")).toHaveTextContent("0″");
      expect(screen.getByLabelText(strings.shared.floatingCreate.openCreateMenu)).toBeTruthy();

      // [Action finale « Continuer » désactivée sans Exercice — remplacée le 26/11/2026, remarque b de Hermann : en Modifier
      // une séance, « Fermer » tant que rien n'est modifié.] Aucun enregistrement possible : pas d'« Enregistrer ».
      expect(screen.queryByTestId("composition-save-action")).toBeNull();
      const closeAction = screen.getByTestId("composition-close-action");
      expect(closeAction.props.accessibilityLabel).toBe(composition.closeAction);

      // Sortie par « Fermer » (même action que le X, PRE-6 story 2.1) : retour propre à la liste, la Séance y figure toujours.
      fireEvent.press(closeAction);
      await flush();
      await flush();
      expect(router.getPathname()).toBe("/");
      expect(await screen.findByText("Séance b")).toBeTruthy();
      expect(screen.getByTestId("session-card-session-b-format-FREE")).toBeTruthy();
    },
    20000,
  );
});
