import * as Crypto from "expo-crypto";
import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from "expo-sqlite";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { distanceSystemFromMeasurementSystem } from "@/domain/activities/distance";
import { DATABASE_NAME } from "@/infrastructure/database/constants";
import { deviceMeasurementSystem } from "@/shared/i18n/locale";
import { ExpoDatabase } from "@/infrastructure/database/ExpoDatabase";
import { initializeDatabase } from "@/infrastructure/database/initializeDatabase";
import { SqliteBodyZoneRepository } from "@/infrastructure/database/repositories/SqliteBodyZoneRepository";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteLabelRepository } from "@/infrastructure/database/repositories/SqliteLabelRepository";
import { SqliteMediaRepository } from "@/infrastructure/database/repositories/SqliteMediaRepository";
import { SqliteMigrationNoticeRepository } from "@/infrastructure/database/repositories/SqliteMigrationNoticeRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteProfileRepository } from "@/infrastructure/database/repositories/SqliteProfileRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteEquipmentRepository } from "@/infrastructure/database/repositories/SqliteEquipmentRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteCollisionAcceptanceRepository } from "@/infrastructure/database/repositories/SqliteCollisionAcceptanceRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { PlanningService } from "@/features/planning/PlanningService";
import { PlanningServiceContext } from "@/features/planning/PlanningServiceContext";
import { ProgramService } from "@/features/programs/ProgramService";
import { RoutineLevelService } from "@/features/programs/RoutineLevelService";
import { ProgramServiceContext } from "@/features/programs/ProgramServiceContext";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { sqliteProgramTransaction } from "@/infrastructure/database/repositories/sqliteProgramTransaction";
import { SqliteRoutineLevelRepository, sqliteLevelTransaction } from "@/infrastructure/database/repositories/SqliteRoutineLevelRepository";
import { SqliteExecutionFeedbackRepository } from "@/infrastructure/database/repositories/SqliteExecutionFeedbackRepository";
import { ReminderScheduler } from "@/features/planning/ReminderScheduler";
import { expoLocalNotifications } from "@/infrastructure/notifications/ExpoLocalNotifications";
import { deviceScreenAwake } from "@/infrastructure/device/ScreenAwake";
import { ExecutionSignalAdapter } from "@/infrastructure/haptics/ExecutionSignalAdapter";
import { systemClock, systemScheduler } from "@/infrastructure/time/systemClock";
import { ExecutionService } from "@/features/execution/ExecutionService";
import { ExecutionServiceContext, type ExecutionContextValue } from "@/features/execution/ExecutionServiceContext";
import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { ActivityDefinitionServiceProvider } from "@/features/activities/ActivityDefinitionServiceProvider";
import { ProfileService } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import { AccountServiceContext } from "@/features/account/AccountServiceContext";
import { createAccountService } from "@/features/account/createAccountService";
import type { AccountService } from "@/domain/account/AccountService";
import { ReferentialService } from "@/features/reference-data/ReferentialService";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { MigrationNoticeRepositoryContext } from "@/features/sessions/MigrationNoticeRepositoryContext";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import { SessionService } from "@/features/sessions/SessionService";
import { sessionCategoryIds } from "@/features/sessions/sessionCatalogueProjection";
import { ActivityMediaImportService } from "@/domain/media/ActivityMediaImportService";
import type { MigrationNoticeRepository } from "@/domain/migration/MigrationNotice";
import { getLocalMediaStore } from "@/infrastructure/media/LocalMediaStore";
import { PhotoLibraryPicker } from "@/infrastructure/media/PhotoLibraryPicker";
import { databaseWriteVersion } from "@/shared/utils/writeVersion";

/**
 * Câblage réel `expo-sqlite → ExpoDatabase → SqliteSessionRepository →
 * SessionService`. Seul fichier de la feature à importer `expo-sqlite` —
 * voir `SessionServiceContext.tsx` pour le contrat React pur.
 *
 * **Architecture corrigée (T01-S05, suite à contre-vérification)** :
 * `SQLiteProvider` (expo-sqlite) est mémoïsé (`React.memo`) avec un
 * comparateur qui ignore délibérément `children`
 * (`node_modules/expo-sqlite/src/hooks.tsx`). Tout `children` qui varie
 * d'un rendu à l'autre — typiquement le `<Stack>` applicatif de
 * `app/_layout.tsx`, conditionné par `fontsSettled` — serait donc
 * silencieusement absorbé s'il transitait par lui : une fois le premier
 * rendu passé (où `children` valait encore `null`), plus aucune mise à jour
 * de ce `children` n'atteindrait l'arbre réel, laissant l'application vide
 * indéfiniment après la disparition du splash.
 *
 * `SQLiteProvider` ne reçoit donc ici qu'un unique enfant interne
 * strictement stable, `SessionServiceInitializer`, dont les props ne
 * varient jamais au fil des rendus de `SessionServiceProvider` — son
 * bail-out mémoïsé reste ainsi sans conséquence. Le `children` applicatif
 * réel ne traverse jamais `SQLiteProvider` : il est enveloppé directement
 * par `SessionServiceContext.Provider` (notre propre composant, non
 * mémoïsé), rendu en dehors de `SQLiteProvider`, donc toujours à jour.
 *
 * **V2-PRE-2 (plan §6.3)** : `ProfileService` et `ReferentialService` sont
 * construits ici, sur la MÊME connexion SQLite que `SessionService` —
 * aucune seconde connexion, aucun second cycle de migration (rationale
 * d'injection SQLite déjà établie par `ActivityDefinitionService`).
 */

/**
 * Référence de niveau module, donc stable entre rendus — condition exigée
 * par `SQLiteProvider` (`onInit`/`onError` doivent rester des références
 * stables pour ne pas rouvrir la base à chaque rendu). Pose les pragmas
 * canoniques puis exécute la migration (idempotente) avant que
 * `SQLiteProvider` ne rende le moindre enfant.
 */
async function onDatabaseInit(nativeDatabase: SQLiteDatabase): Promise<void> {
  await initializeDatabase(new ExpoDatabase(nativeDatabase));
}

export type SessionServiceProviderProps = {
  children: ReactNode;
  /**
   * Appelé une fois la base ouverte, migrée et le service construit.
   * Idempotent par nature : plusieurs appels successifs (par exemple lors
   * d'un remontage en développement) n'ont aucun effet observable au-delà
   * du premier signal de disponibilité.
   */
  onReady?: () => void;
};

type SessionServiceInitializerProps = {
  /** Remonte l'instance construite ; ne reçoit jamais de forme différente. */
  onServiceReady: (service: SessionService) => void;
  /**
   * V2-CAT-01 : remonte `ActivityDefinitionService`, construit à partir de
   * la MÊME connexion SQLite que `SessionService` (rationale d'injection
   * SQLite du plan) — aucune seconde connexion, aucun second cycle de
   * migration.
   */
  onActivityDefinitionServiceReady: (service: ActivityDefinitionService) => void;
  /** V2-PRE-2 : remonte `ProfileService`, même connexion SQLite. */
  onProfileServiceReady: (service: ProfileService) => void;
  /** V2-PRE-2 : remonte `ReferentialService`, même connexion SQLite. */
  onReferentialServiceReady: (service: ReferentialService) => void;
  /** PRE-4 (story 1.1, AD-12) : remonte le repository des avis de migration, même connexion SQLite. */
  onMigrationNoticeRepositoryReady: (repository: MigrationNoticeRepository) => void;
  /** T1 Compte : service de compte sur la même connexion. */
  onAccountServiceReady: (service: AccountService) => void;
  /** PRE-10 : remonte le service d'Exécution et son adaptateur de signaux, même connexion SQLite. */
  onExecutionReady: (value: ExecutionContextValue) => void;
  /** Planification : remonte `PlanningService` (Routines, occurrences), même connexion SQLite. */
  onPlanningServiceReady: (service: PlanningService) => void;
  /** Programmes (PROG-CAT-01) : remonte `ProgramService`, même connexion SQLite. */
  onProgramServiceReady: (service: ProgramService) => void;
};

/**
 * Unique enfant de `SQLiteProvider`. Ses props (`onServiceReady`) sont
 * garanties référentiellement stables par `SessionServiceProvider`
 * ci-dessous : `SQLiteProvider` ne reçoit donc jamais de `children`
 * différent d'un rendu à l'autre, et son bail-out mémoïsé (comparateur qui
 * ignore `children`) n'a alors aucune conséquence observable. Ne rend rien
 * visuellement — son seul rôle est de construire les services (mémoïsés sur
 * la connexion native stable) et de signaler leur disponibilité.
 */
function SessionServiceInitializer({
  onServiceReady,
  onActivityDefinitionServiceReady,
  onProfileServiceReady,
  onReferentialServiceReady,
  onMigrationNoticeRepositoryReady,
  onAccountServiceReady,
  onExecutionReady,
  onPlanningServiceReady,
  onProgramServiceReady,
}: SessionServiceInitializerProps) {
  const nativeDatabase = useSQLiteContext();

  const sessionService = useMemo(() => {
    const database = new ExpoDatabase(nativeDatabase);
    return new SessionService(new SqliteSessionRepository(database), new SqliteCategoryRepository(database), () => Crypto.randomUUID());
  }, [nativeDatabase]);

  // Planification : Routines sur la même connexion ; rappels locaux en fenêtre glissante (chapitre 12), noms des
  // Séances actives lus par `SessionService`.
  const planningService = useMemo(() => {
    const routines = new SqliteRoutineRepository(new ExpoDatabase(nativeDatabase));
    const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(new ExpoDatabase(nativeDatabase));
    const scheduler = new ReminderScheduler({
      notifications: expoLocalNotifications,
      listRoutines: () => routines.list(),
      activeSessionNames: async () =>
        new Map((await sessionService.listCatalogueSessions()).filter((record) => record.status === "ACTIVE").map((record) => [record.id, record.name])),
      // Rappels (recette du 19/11/2026, t6) : catégories des exercices, pour l'accroche CAT-* d'une séance mono-catégorie.
      sessionCategoryIds: async () =>
        new Map((await sessionService.listCatalogueSessions()).filter((record) => record.status === "ACTIVE").map((record) => [record.id, sessionCategoryIds(record)])),
      // Règle de performance (Hermann, 27/12/2026) : noms et catégories des Séances actives d'une seule lecture du catalogue.
      activeSessions: async () => {
        const active = (await sessionService.listCatalogueSessions()).filter((record) => record.status === "ACTIVE");
        return { names: new Map(active.map((record) => [record.id, record.name])), categoryIds: new Map(active.map((record) => [record.id, sessionCategoryIds(record)])) };
      },
      // Familles « première séance » et « reprise après absence » (q19-rappels, 20/11/2026).
      occurrenceExecutions: () => occurrenceExecutions.list(),
      now: () => new Date(),
    });
    return new PlanningService({
      repository: routines,
      // Lot 2b des programmes (B16, migration 051) : « Garder les deux » mémorisé.
      collisionAcceptances: new SqliteCollisionAcceptanceRepository(new ExpoDatabase(nativeDatabase)),
      occurrenceExecutions: () => occurrenceExecutions.list(),
      // D-553 : l'Agenda lit toutes les Exécutions (cartes « Hors planification »).
      executions: () => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).listForAgenda(),
      // Recette du 22/11/2026 (constat b) : la Séance telle qu'exécutée.
      executionSnapshots: (ids) => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).snapshotsFor(ids),
      // D-714 précisé (26/12/2026) : valeurs exécutées du détail déplié de l'Historique.
      executionResults: (id) => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).listResults(id),
      // Règle de performance (Hermann, 27/12/2026) : Agenda et Plan relus seulement après une écriture.
      writeVersion: databaseWriteVersion,
      reminders: {
        refresh: () => scheduler.refresh(), ensurePermission: () => scheduler.ensurePermission(),
        permissionStatus: () => scheduler.permissionStatus(),
        isPermitted: () => scheduler.isPermitted(),
      },
      newId: () => Crypto.randomUUID(),
      now: () => new Date(),
    });
  }, [nativeDatabase, sessionService]);

  useEffect(() => {
    onPlanningServiceReady(planningService);
    const programRepository = new SqliteProgramRepository(new ExpoDatabase(nativeDatabase));
    const routineRepository = new SqliteRoutineRepository(new ExpoDatabase(nativeDatabase));
    const occurrenceExecutionRepository = new SqliteOccurrenceExecutionRepository(new ExpoDatabase(nativeDatabase));
    const movementRepository = new SqliteMovementRepository(new ExpoDatabase(nativeDatabase));
    onProgramServiceReady(
      new ProgramService({
        repository: programRepository,
        // Lot 5 des programmes : paliers des routines (lecture du palier actif, consolidation des passages).
        levels: new RoutineLevelService({
          levels: new SqliteRoutineLevelRepository(new ExpoDatabase(nativeDatabase)),
          transaction: sqliteLevelTransaction(new ExpoDatabase(nativeDatabase)),
          routine: (routineId) => routineRepository.get(routineId),
          calendarVersions: (programId) => programRepository.calendarVersions(programId),
          // Règle de performance (27/12/2026) : calendriers de plusieurs programmes en une lecture (paliers de l'Agenda et du Journal).
          calendarVersionsMany: (programIds) => programRepository.calendarVersionsMany(programIds),
          occurrenceExecutions: () => occurrenceExecutionRepository.list(),
          // Référence d'époque (§ 2.4) : valeurs de la séance de référence, lue comme pour le lancement.
          loadSession: (sessionId) => sessionService.getSessionForConsultation(sessionId),
          programName: async (programId) => (await programRepository.get(programId))?.name ?? null,
          // Niveau du mouvement (C46) : famille de niveaux et contenu du Mouvement choisi, lus comme l'écran Exercice.
          movement: (movementId) => movementRepository.findById(movementId),
          movementFamily: (groupId) => movementRepository.listGroup(groupId),
        }),
        // D-578 à D-581 : finalisation de l'Exécution (ressenti, commentaire, douleur après), même connexion.
        feedback: new SqliteExecutionFeedbackRepository(new ExpoDatabase(nativeDatabase)),
        planning: planningService,
        // D-721 : nom de la prochaine séance (carrousel des programmes actifs), séances lues comme le catalogue.
        // Performance des listes (décision de Hermann du 27/12/2026) : nom et statut seulement, sans la composition des séances.
        // [`listCatalogueSessions()` complet — remplacé.]
        sessionNames: async () => new Map((await sessionService.listCatalogueSessionHeads()).map((record) => [record.id, record.name])),
        // D-718 (27/12/2026) : séances archivées, hors du « N » du tableau de bord (D-717).
        archivedSessionIds: async () => new Set((await sessionService.listCatalogueSessionHeads()).filter((record) => record.status === "ARCHIVED").map((record) => record.id)),
        // D-722 (28/12/2026) : tableau de bord du programme — durées réalisées (début et fin, comme l'Agenda) et distances mesurées.
        executionTimes: () => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).listForAgenda(),
        executionDistances: () => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).distancesByExecution(),
        // D-729 (31/12/2026) : écran Complètes — données d'exécution des séances du programme, en une lecture groupée.
        completionData: (executionIds) => new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)).completionDataFor(executionIds),
        // Lot 1 des programmes (T3) : édition du programme en une seule transaction.
        transaction: sqliteProgramTransaction(new ExpoDatabase(nativeDatabase)),
        newId: () => Crypto.randomUUID(),
        now: () => new Date(),
      }),
    );
    // Réapprovisionnement de la fenêtre des rappels à l'ouverture de l'application.
    void planningService.refreshReminders();
  }, [planningService, onPlanningServiceReady, onProgramServiceReady, nativeDatabase, sessionService]);

  // Correction (device check Hermann, commentaire 5948936550 ; revue
  // indépendante 5950755410) : CategoryRepository, BodyZoneRepository et
  // LabelRepository étaient omis ici, laissant `listCategories()`/
  // `listBodyZones()`/`listLabels()` lever systématiquement — le sélecteur
  // de Catégorie restait vide, chaque écran consommant les Zones (Catalogue,
  // Composition, Sélection, éditeur d'Activité) dégradait silencieusement
  // vers un référentiel VIDE, et la couleur d'une Séance Étiquetée restait
  // la présentation neutre, en production. Même connexion `database` que les
  // autres Repository, aucune seconde connexion ni second cycle de
  // migration.
  const activityDefinitionService = useMemo(() => {
    const database = new ExpoDatabase(nativeDatabase);
    // [PRE-9 A.3 du 04/11/2026 : plus de repository des anciennes définitions du Catalogue.]
    return new ActivityDefinitionService(
      new SqliteCategoryRepository(database),
      new SqliteBodyZoneRepository(database),
      new SqliteLabelRepository(database),
      // PRE-3 (D-333/D-334) : adaptateurs médias — photothèque seule, copie
      // interne stable, lecture des références sur la MÊME connexion.
      {
        importService: new ActivityMediaImportService(new PhotoLibraryPicker(), getLocalMediaStore(), () => Crypto.randomUUID()),
        repository: new SqliteMediaRepository(database),
      },
      // PRE-7 (A1.3) : lecture du Mouvement (usage, niveaux, recherche).
      new SqliteMovementRepository(database),
    );
  }, [nativeDatabase]);

  const profileService = useMemo(() => {
    const database = new ExpoDatabase(nativeDatabase);
    // Lot 1 Distance / GPS : « Unités de distance » initialisées depuis le système de mesure d'iOS (réponse 7).
    return new ProfileService(new SqliteProfileRepository(database), () => distanceSystemFromMeasurementSystem(deviceMeasurementSystem()));
  }, [nativeDatabase]);

  const referentialService = useMemo(() => {
    const database = new ExpoDatabase(nativeDatabase);
    return new ReferentialService(
      new SqliteCategoryRepository(database),
      new SqliteBodyZoneRepository(database),
      new SqliteLabelRepository(database),
      new SqliteEquipmentRepository(database),
      // Spécialités des mouvements personnels (27/12/2026), lues pour les pastilles et les filtres.
      new SqliteMovementRepository(database),
    );
  }, [nativeDatabase]);

  // PRE-4 (story 1.1, AD-12) : repository des avis de `migration010`, sur la
  // MÊME connexion. Lu par le seul `MigrationNoticeGate` (story 1.2).
  const migrationNoticeRepository = useMemo(
    () => new SqliteMigrationNoticeRepository(new ExpoDatabase(nativeDatabase)),
    [nativeDatabase],
  );

  // PRE-10 (ch12 §12.9) : `ExecutionService` sur la même connexion ; la Séance est relue une seule fois au
  // lancement pour être figée (instantané D.2), jamais pendant l'Exécution.
  const execution = useMemo((): ExecutionContextValue => {
    const signals = new ExecutionSignalAdapter();
    const service = new ExecutionService({
      repository: new SqliteExecutionRepository(new ExpoDatabase(nativeDatabase)),
      clock: systemClock,
      scheduler: systemScheduler,
      newId: () => Crypto.randomUUID(),
      loadSession: (sessionId) => sessionService.getSessionForConsultation(sessionId),
      loadDistanceUnitSystem: async () => (await profileService.getProfile()).distanceUnitSystem,
      onSignal: (signal) => signals.play(signal),
      // Sons programmés à l'avance (spec `spec-guidage-reglages` §8, étape 3).
      onScheduleSignal: (signal, delayMs) => signals.schedule(signal, delayMs),
      onCancelScheduled: () => signals.cancelScheduled(),
    });
    return { service, signals, screenAwake: deviceScreenAwake() };
  }, [nativeDatabase, sessionService, profileService]);

  useEffect(() => {
    onExecutionReady(execution);
  }, [execution, onExecutionReady]);

  useEffect(() => {
    onServiceReady(sessionService);
  }, [sessionService, onServiceReady]);

  useEffect(() => {
    onMigrationNoticeRepositoryReady(migrationNoticeRepository);
  }, [migrationNoticeRepository, onMigrationNoticeRepositoryReady]);

  // T1 Compte (plan `_bmad-output/compte/plan-lot-compte.md`) : lien de compte et porte d'entrée, même connexion.
  const accountService = useMemo(() => createAccountService(new ExpoDatabase(nativeDatabase)), [nativeDatabase]);

  useEffect(() => {
    onAccountServiceReady(accountService);
  }, [accountService, onAccountServiceReady]);

  useEffect(() => {
    onActivityDefinitionServiceReady(activityDefinitionService);
  }, [activityDefinitionService, onActivityDefinitionServiceReady]);

  useEffect(() => {
    onProfileServiceReady(profileService);
  }, [profileService, onProfileServiceReady]);

  useEffect(() => {
    onReferentialServiceReady(referentialService);
  }, [referentialService, onReferentialServiceReady]);

  return null;
}

/**
 * Expose `SessionService` via `SessionServiceContext` dès qu'il est
 * construit, et relaie le `children` applicatif — qui peut varier
 * librement d'un rendu à l'autre (par ex. `null` puis `<Stack>` selon
 * `fontsSettled`) — sans jamais le faire transiter par `SQLiteProvider`.
 * L'état du service reste local à ce composant : `RootLayout` n'a besoin
 * que du signal booléen `onReady`, jamais de l'instance elle-même.
 */
export function SessionServiceProvider({ children, onReady }: SessionServiceProviderProps) {
  const [sessionService, setSessionService] = useState<SessionService | null>(null);
  const [activityDefinitionService, setActivityDefinitionService] =
    useState<ActivityDefinitionService | null>(null);
  const [profileService, setProfileService] = useState<ProfileService | null>(null);
  const [referentialService, setReferentialService] = useState<ReferentialService | null>(null);
  const [migrationNoticeRepository, setMigrationNoticeRepository] = useState<MigrationNoticeRepository | null>(null);
  // V2-PRE-2 (plan §6.3) : `onReady` attend aussi le CHARGEMENT du Profil
  // (pas seulement la construction de `ProfileService`) — un échec de
  // lecture suit le traitement d'erreur déjà établi ailleurs dans le projet
  // pour cette même lecture (`console.error`, jamais un blocage indéfini de
  // l'ouverture de l'application).
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);
  const [execution, setExecution] = useState<ExecutionContextValue | null>(null);
  const [planningService, setPlanningService] = useState<PlanningService | null>(null);
  const [programService, setProgramService] = useState<ProgramService | null>(null);
  const [accountService, setAccountService] = useState<AccountService | null>(null);

  const handleServiceReady = useCallback((service: SessionService) => {
    setSessionService(service);
  }, []);

  const handleActivityDefinitionServiceReady = useCallback(
    (service: ActivityDefinitionService) => {
      setActivityDefinitionService(service);
    },
    [],
  );

  const handleProfileServiceReady = useCallback((service: ProfileService) => {
    setProfileService(service);
    service.getProfile().then(
      () => setIsProfileLoaded(true),
      (error: unknown) => {
        console.error("Le Profil n'a pas pu être chargé.", error);
        setIsProfileLoaded(true);
      },
    );
  }, []);

  const handleReferentialServiceReady = useCallback((service: ReferentialService) => {
    setReferentialService(service);
  }, []);

  const handleMigrationNoticeRepositoryReady = useCallback((repository: MigrationNoticeRepository) => {
    setMigrationNoticeRepository(repository);
  }, []);

  // V2-PRE-2 (plan §6.3) : un seul signal `onReady`, une fois `SessionService`,
  // `ProfileService`, `ReferentialService` ET le Profil chargé — jamais dès
  // que `SessionService` seul est construit. Aucun écran n'est donc jamais
  // rendu avec un contexte Profil ou référentiel nul.
  useEffect(() => {
    if (sessionService && profileService && referentialService && isProfileLoaded && accountService) {
      onReady?.();
    }
  }, [sessionService, profileService, referentialService, isProfileLoaded, accountService, onReady]);

  return (
    <>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={onDatabaseInit}>
        <SessionServiceInitializer
          onServiceReady={handleServiceReady}
          onActivityDefinitionServiceReady={handleActivityDefinitionServiceReady}
          onProfileServiceReady={handleProfileServiceReady}
          onReferentialServiceReady={handleReferentialServiceReady}
          onMigrationNoticeRepositoryReady={handleMigrationNoticeRepositoryReady}
          onAccountServiceReady={setAccountService}
          onExecutionReady={setExecution}
          onPlanningServiceReady={setPlanningService}
          onProgramServiceReady={setProgramService}
        />
      </SQLiteProvider>
      <SessionServiceContext.Provider value={sessionService}>
        <ActivityDefinitionServiceProvider service={activityDefinitionService}>
          <ProfileServiceContext.Provider value={profileService}>
            <ReferentialServiceContext.Provider value={referentialService}>
              <MigrationNoticeRepositoryContext.Provider value={migrationNoticeRepository}>
                <ExecutionServiceContext.Provider value={execution}>
                  <PlanningServiceContext.Provider value={planningService}>
                    <ProgramServiceContext.Provider value={programService}>
                      <AccountServiceContext.Provider value={accountService}>{children}</AccountServiceContext.Provider>
                    </ProgramServiceContext.Provider>
                  </PlanningServiceContext.Provider>
                </ExecutionServiceContext.Provider>
              </MigrationNoticeRepositoryContext.Provider>
            </ReferentialServiceContext.Provider>
          </ProfileServiceContext.Provider>
        </ActivityDefinitionServiceProvider>
      </SessionServiceContext.Provider>
    </>
  );
}
