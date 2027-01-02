import { canonicalSpecialtyIds } from "@/domain/catalogue/dimensionReferentials";
import * as Crypto from "expo-crypto";
import { guidanceColumn, guidanceFromColumn } from "@/domain/sessions/sessionGuidance";

import {
  ACTIVITY_STORAGE_BOUNDS,
  EXECUTION_PARAMETERS_VERSION,
  numberTarget,
  projectScalars,
  readCatalogExecutionParameters,
  serializeCatalogExecutionParameters,
  unsetTarget,
  type ExecutionParameters,
} from "@/domain/activities/ExecutionParameters";
import { resolveCatalogParameters, splitResolvedParameters } from "@/domain/activities/Movement";
import { MovementNotFoundError } from "@/domain/activities/MovementRepository";
import { phasesToVerifyField } from "@/domain/activities/parametersToVerify";
import { DEFAULT_CIRCUIT_NATURE, isCircuitNature, type CircuitNature } from "@/domain/sessions/circuit";
import { SessionValidationError } from "@/domain/sessions/errors";
import { isFormatModelKey, type FormatModelKey } from "@/domain/sessions/formatModels";
import { FORMAT_OPTIONS, formatOptionsOf, type ComposedCircuit, type ComposedCircuitMember, type ComposedCycleMember, type ComposedElement, type ComposedStructure, type FormatOption, type StructureFormat, type StructureModelFormat } from "@/domain/sessions/formatObject";
import { formatToLegacy, legacyConversionBlocks, legacyToFormatStructure, ownCircuitRecovery } from "@/domain/sessions/formatObjectConversion";
import {
  decodeFormatSettings,
  encodeFormatSettings,
  isElementFormatKey,
  isLegacyPreconfigurationFormatKey,
  isSessionOrigin,
  type ElementFormat,
  type SessionOrigin,
} from "@/domain/sessions/formats";
import {
  DEFAULT_SESSION_COLOR,
  type Activity,
  type ActivityType,
  type CreateSessionActivityInput,
  type CreateSessionInput,
  type CreateStopPointInput,
  type Session,
  type SessionColor,
  type SessionMovementInput,
  type SessionSummary,
  type StructuralPosition,
  type UpdateSessionActivityInput,
  type UpdateSessionInput,
} from "@/domain/sessions/Session";
import type { StopPoint } from "@/domain/sessions/StopPoint";
import type {
  CatalogueSessionHead,
  CatalogueSessionRecord,
  SessionCatalogueRepository,
  SessionLifecycleOutcome,
  SessionRepository,
  StructuredSession,
  StructuredSessionRepository,
  UpdateSessionOutcome,
  UpdateStructuredSessionOutcome,
} from "@/domain/sessions/SessionRepository";
import { SIDE_MODES, type SideMode } from "@/domain/sessions/sideMode";
import {
  CIRCUIT_REPEAT_COUNT_MAX,
  CIRCUIT_REPEAT_COUNT_MIN,
  CYCLE_REPEAT_COUNT_MIN,
  computeStructureDuration,
  countStructureExercises,
  legacyFromStructure,
  NO_CIRCUIT_ID,
  structureCircuits,
  structureExercises,
  structureFromLegacy,
  type SessionStructure,
  type StructureCircuit,
  type StructureCycleMember,
  type StructureElement,
  type StructureStopPoint,
} from "@/domain/sessions/structure";
import {
  validateStructuredSessionInput,
  type StructureExerciseInput,
  type StructureInput,
  type StructuredSessionInput,
} from "@/domain/sessions/structuredInput";
import {
  validateCreateSessionInput,
  validateUpdateSessionInput,
} from "@/domain/sessions/validation";
import { BODY_ZONES } from "@/features/reference-data/bodyZones";
import { bodyZoneDisplayName } from "@/features/reference-data/referenceNames";
import { LOCAL_USER_SINGLETON_KEY } from "@/infrastructure/database/constants";
import type { Database } from "@/infrastructure/database/Database";
import type {
  ActivityRow,
  CircuitRow,
  CycleRow,
  FormatRow,
  SessionHeaderRow,
  StopPointRow,
} from "@/infrastructure/database/types/DatabaseRows";

import {
  insertMovement,
  joinMovementGroup,
  readMovementRecords,
  updateMovementContent,
  type MovementRecord,
} from "./SqliteMovementRepository";

type LocalUserRow = { id: string };
type UuidFactory = () => string;

/**
 * Garde « valeur retirée » côté stockage (T16, D-210, requirement
 * référentiels Étiquette/Catégorie/Zone), côté Étiquette de Séance : une
 * nouvelle affectation (différente de celle déjà persistée) vers une
 * Étiquette RETIRÉE est refusée ; l'affectation déjà en place reste permise
 * même si l'Étiquette a été retirée entre-temps. Même patron que
 * `RetiredCategoryError` (`SqliteActivityDefinitionRepository.ts`).
 */
export class RetiredLabelError extends Error {
  constructor() {
    super("The referenced label has been retired and cannot be newly assigned.");
    this.name = "RetiredLabelError";
  }
}

/**
 * PRE-3 : même garde (T16, D-210) pour la Catégorie transportée par une
 * copie — la Catégorie déjà affectée reste permise même retirée ; une
 * NOUVELLE affectation vers une Catégorie retirée est refusée. PRE-7 (R-3,
 * C05) : la Catégorie appartient au Mouvement ; la garde s'applique aux
 * Mouvements nouveaux ou corrigés depuis la Séance.
 */
export class RetiredOccurrenceCategoryError extends Error {
  constructor() {
    super("The referenced category has been retired and cannot be newly assigned to an occurrence.");
    this.name = "RetiredOccurrenceCategoryError";
  }
}

/**
 * PRE-4, décision Q53 (8) de Hermann (2026-10-18) : même règle que les Zones — une
 * occurrence NOUVELLE (`inheritable`) garde une Catégorie retirée déjà affectée à au moins
 * une Définition ou une occurrence (affectation héritée de sa source) ; une Catégorie
 * retirée affectée nulle part reste refusée (D-210). Occurrence conservée : seule sa propre
 * affectation compte.
 */
async function assertOccurrenceCategoryAssignable(
  transaction: Database,
  categoryId: string | null | undefined,
  currentCategoryId: string | null,
  inheritable = false,
): Promise<void> {
  if (categoryId === undefined || categoryId === null || categoryId === currentCategoryId) {
    return;
  }
  const row = await transaction.getFirstAsync<ReferentialIdRow>(
    "SELECT id, is_active FROM categories WHERE id = ?",
    [categoryId],
  );
  if (!row) {
    throw new Error("Referenced category does not exist.");
  }
  if (row.is_active === 0) {
    if (inheritable && (await isCategoryAssignedAnywhere(transaction, row.id))) {
      return;
    }
    throw new RetiredOccurrenceCategoryError();
  }
}

/** Même garde (T16, D-210), côté Zones corporelles d'une Activité — une Zone déjà affectée reste permise même retirée ; une NOUVELLE affectation à une Zone retirée est refusée. */
export class RetiredBodyZoneError extends Error {
  constructor() {
    super("A referenced body zone has been retired and cannot be newly assigned.");
    this.name = "RetiredBodyZoneError";
  }
}

type ReferentialIdRow = { id: string; is_active: 0 | 1 };

/**
 * Refuse une NOUVELLE affectation d'Étiquette vers une entrée RETIRÉE —
 * `currentLabelId` est l'affectation déjà persistée avant la modification
 * (`null` à la création, où aucune affectation existante ne peut donc
 * jamais être "conservée").
 */
async function assertLabelAssignable(
  transaction: Database,
  labelId: string | null,
  currentLabelId: string | null,
  /**
   * Q53 (8) : vrai pour une Séance NOUVELLE (création, duplication) — une Étiquette retirée
   * déjà affectée à une autre Séance est héritée de sa source et acceptée ; affectée nulle
   * part, elle reste refusée (D-210). Modification : seule l'affectation déjà en place compte.
   */
  inheritable = false,
): Promise<void> {
  if (labelId === null || labelId === currentLabelId) {
    return;
  }
  const row = await transaction.getFirstAsync<ReferentialIdRow>(
    "SELECT id, is_active FROM labels WHERE id = ?",
    [labelId],
  );
  if (!row) {
    throw new Error("Referenced label does not exist.");
  }
  if (row.is_active === 0) {
    if (inheritable) {
      const used = await transaction.getFirstAsync<{ id: string }>(
        "SELECT id FROM sessions WHERE label_id = ? LIMIT 1",
        [row.id],
      );
      if (used) return;
    }
    throw new RetiredLabelError();
  }
}

/**
 * Refuse une NOUVELLE affectation de Zone corporelle vers une entrée
 * RETIRÉE — `currentBodyZoneIds` porte les Zones déjà affectées à CETTE
 * Activité avant la modification (ensemble vide pour une Activité
 * nouvellement créée).
 *
 * PRE-4, décision Q53 de Hermann (2026-10-18, remplace Q49 b pour les
 * Zones) : une Zone retirée ne bloque pas l'utilisation d'un Exercice auquel
 * elle est déjà affectée — la Copie d'une Définition (ou la duplication d'une
 * occurrence) conserve l'affectation. Une occurrence nouvellement créée n'a
 * aucun lien persistant vers sa source : `inheritedBodyZoneIds` porte donc les
 * Zones déjà affectées, AVANT l'écriture, à au moins une Définition ou une
 * occurrence existante. Une Zone retirée y figurant est acceptée pour une
 * occurrence NOUVELLE (affectation héritée de sa source) ; une Zone retirée
 * affectée nulle part reste refusée (D-210). L'interface ne propose jamais une
 * Zone retirée pour une nouvelle affectation (`BodyZonePickerModal` : seules
 * les Zones retirées déjà affectées à CET Exercice y figurent), ce qui ferme
 * le cas résiduel d'une Zone retirée affectée ailleurs. Pour une occurrence
 * CONSERVÉE, seule sa propre affectation compte (`inheritedBodyZoneIds` vide).
 */
async function assertBodyZonesAssignable(
  transaction: Database,
  bodyZoneIds: readonly string[],
  currentBodyZoneIds: ReadonlySet<string>,
  inheritedBodyZoneIds: ReadonlySet<string> = new Set(),
): Promise<void> {
  const newIds = bodyZoneIds.filter((id) => !currentBodyZoneIds.has(id));
  if (newIds.length === 0) {
    return;
  }
  const placeholders = newIds.map(() => "?").join(", ");
  const rows = await transaction.getAllAsync<ReferentialIdRow>(
    `SELECT id, is_active FROM body_zones WHERE id IN (${placeholders})`,
    newIds,
  );
  const foundIds = new Set(rows.map((row) => row.id));
  for (const id of newIds) {
    if (!foundIds.has(id)) {
      throw new Error("Referenced body zone does not exist.");
    }
  }
  if (rows.some((row) => row.is_active === 0 && !inheritedBodyZoneIds.has(row.id))) {
    throw new RetiredBodyZoneError();
  }
}

/** Q53 (8) : la Catégorie est-elle affectée à au moins un Mouvement (R-3 : seul porteur de la Catégorie) ? */
async function isCategoryAssignedAnywhere(transaction: Database, categoryId: string): Promise<boolean> {
  const row = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM movements WHERE category_id = ? LIMIT 1", [
    categoryId,
  ]);
  return row !== null && row !== undefined;
}

/**
 * Q53 : Zones affectées à au moins un Mouvement (R-3, C05 : seul porteur des
 * Zones), lues AVANT toute écriture de la transaction (voir
 * `assertBodyZonesAssignable`).
 */
async function getInheritableBodyZoneIds(transaction: Database): Promise<ReadonlySet<string>> {
  const rows = await transaction.getAllAsync<{ body_zone_id: string }>("SELECT DISTINCT body_zone_id FROM movement_body_zones");
  return new Set(rows.map((row) => row.body_zone_id));
}

/** Message unique des contrôles de contrat de lecture et d'écriture. */
const AGGREGATE_CONTRACT_ERROR = "Persisted session does not satisfy the aggregate contract.";

function contractError(): Error {
  return new Error(AGGREGATE_CONTRACT_ERROR);
}

/**
 * PRE-8 (A.4) : la Séance persistée a une structure plus riche que l'ancien modèle à Circuit
 * unique (plusieurs Circuits, aucun Circuit ou des Cycles) ; l'interface actuelle ne peut ni
 * l'afficher ni la modifier sans perte. Lue par `findStructuredById`.
 */
export class SessionStructureNotRepresentableError extends Error {
  constructor(readonly sessionId: string) {
    super(`Session ${sessionId} has a structure that the single-circuit model cannot represent.`);
    this.name = "SessionStructureNotRepresentableError";
  }
}

export class SqliteSessionRepository implements SessionRepository, StructuredSessionRepository, SessionCatalogueRepository {
  constructor(
    private readonly database: Database,
    private readonly uuidFactory: UuidFactory = Crypto.randomUUID,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  /**
   * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e (Hermann : « Ouverture de la feuille
   * (Recommandé) ») : la feuille des paramètres de l'occurrence a été ouverte — sa marque « à
   * vérifier » est retirée, sans autre écriture. Sans effet pour une occurrence non enregistrée.
   */
  async acknowledgeParametersToVerify(activityId: string): Promise<void> {
    await this.database.runAsync("UPDATE activities SET phases_to_verify = NULL WHERE id = ? AND phases_to_verify IS NOT NULL", [
      activityId,
    ]);
  }

  /**
   * Persiste, dans une UNIQUE transaction SQLite (D-107) : la Séance, son Circuit et TOUS les
   * Exercices ordonnés du brouillon. Toute erreur au sein de cette transaction annule
   * l'intégralité de l'écriture — aucune donnée partielle n'est jamais laissée.
   *
   * PRE-8 (A.4) : l'entrée de l'ancien modèle (zones avant, dans et après le Circuit) est écrite
   * comme la structure `[avant…, Circuit, après…]` (`structureFromLegacy`) ; validation
   * inchangée (`validateCreateSessionInput`).
   */
  async create(input: CreateSessionInput): Promise<Session> {
    const validated = validateCreateSessionInput(input);
    if (!validated.ok) {
      throw new SessionValidationError(validated.violations);
    }
    const normalized = validated.value;
    const sessionId = this.uuidFactory();
    const circuitId = this.uuidFactory();
    const structure = structureInputFromLegacy(normalized.exercises, normalized.stopPoints ?? [], {
      id: circuitId,
      repeatCount: normalized.tourRepeatCount,
      nature: normalized.circuitNature ?? DEFAULT_CIRCUIT_NATURE,
    }, this.uuidFactory);
    const stored = await this.insertSession(sessionId, { ...normalized, structure });
    return toLegacySession(stored);
  }

  /** PRE-8 (A.4) : création d'une Séance à structure générale (`validateStructuredSessionInput`). */
  async createStructured(input: StructuredSessionInput): Promise<StructuredSession> {
    const validated = validateStructuredSessionInput(input);
    if (!validated.ok) {
      throw new SessionValidationError(validated.violations);
    }
    return toStructuredSession(await this.insertSession(this.uuidFactory(), validated.value));
  }

  private async insertSession(sessionId: string, input: StructuredSessionInput): Promise<AssembledSession> {
    let created: AssembledSession | null = null;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const timestamp = this.now();
      const user = await getLocalUser(transaction);
      await assertLabelAssignable(transaction, input.labelId ?? null, null, true);
      await transaction.runAsync(
        `INSERT INTO sessions (
          id, owner_id, name, label_id, status,
          initial_countdown_seconds, final_phase_seconds,
          created_at, updated_at, origin,
          guidance_settings
        ) VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          user.id,
          input.name,
          input.labelId ?? null,
          input.initialCountdownSeconds,
          input.finalPhaseSeconds,
          timestamp,
          timestamp,
          // PRE-9 (C.1, FMT-02) : origine écrite à la création seulement, jamais modifiée.
          input.origin ?? null,
          // Guidage sonore validé pour la Séance (`migration029`, `NULL` = comme le Profil).
          guidanceColumn(input.guidance),
        ],
      );
      await writeSessionMovements(transaction, input.movements ?? [], timestamp, this.uuidFactory);
      await writeStructure(transaction, sessionId, input.structure, null, timestamp, this.uuidFactory);
      created = await readAssembledSession(transaction, sessionId, user.id);
    });
    if (!created) {
      throw new Error("The created session could not be read back.");
    }
    return created;
  }

  /**
   * Modification bout en bout d'une Séance persistée (T01-S10, plan §5.2 ; Q3-A). Même
   * transaction exclusive et mêmes issues métier `UPDATED` / `NOT_FOUND` / `ARCHIVED` /
   * `ACTIVITY_NOT_FOUND`. Les Exercices sont fusionnés par identité (identifiant, `created_at`
   * et référence au Mouvement conservés) ; le Circuit garde son identité ; une nature absente
   * de l'entrée conserve la nature persistée (PRE-6). Une Séance dont la structure n'est pas
   * représentable dans l'ancien modèle n'est jamais réécrite par ce chemin (A.4).
   */
  async update(sessionId: string, input: UpdateSessionInput): Promise<UpdateSessionOutcome> {
    const validated = validateUpdateSessionInput(input);
    if (!validated.ok) {
      throw new SessionValidationError(validated.violations);
    }
    const normalized = validated.value;
    const outcome = await this.replaceSession(sessionId, normalized.persistedActivityIds, (existing) => {
      const legacy = legacyFromStructure(existing.structure);
      // PRE-9 (C.1) : l'ancien modèle ne porte aucun Format ; il ne réécrit jamais une Séance qui
      // en contient (aucun Format effacé silencieusement).
      if (legacy === null || structureCarriesFormat(existing.structure)) {
        throw new SessionStructureNotRepresentableError(sessionId);
      }
      const tour = legacy.composition.tour;
      return {
        ...normalized,
        structure: structureInputFromLegacy(normalized.activities, normalized.stopPoints ?? [], {
          // PRE-9 (B.2) : Séance sans Circuit — le Circuit écrit par l'ancien port reçoit une identité.
          id: tour.id !== NO_CIRCUIT_ID ? tour.id : this.uuidFactory(),
          repeatCount: normalized.tourRepeatCount,
          nature: normalized.circuitNature ?? tour.nature,
        }, this.uuidFactory),
      };
    });
    return outcome.status === "UPDATED" ? { status: "UPDATED", session: toLegacySession(outcome.session) } : outcome;
  }

  /** PRE-8 (A.4) : modification d'une Séance à structure générale, fusion par identité. */
  async updateStructured(
    sessionId: string,
    input: StructuredSessionInput & { readonly persistedActivityIds?: readonly string[] },
  ): Promise<UpdateStructuredSessionOutcome> {
    const validated = validateStructuredSessionInput(input);
    if (!validated.ok) {
      throw new SessionValidationError(validated.violations);
    }
    const outcome = await this.replaceSession(sessionId, input.persistedActivityIds, () => validated.value);
    return outcome.status === "UPDATED" ? { status: "UPDATED", session: toStructuredSession(outcome.session) } : outcome;
  }

  private async replaceSession(
    sessionId: string,
    persistedActivityIds: readonly string[] | undefined,
    build: (existing: AssembledSession) => StructuredSessionInput,
  ): Promise<
    | { readonly status: "UPDATED"; readonly session: AssembledSession }
    | { readonly status: "NOT_FOUND" | "ARCHIVED" | "ACTIVITY_NOT_FOUND" }
  > {
    let outcome:
      | { readonly status: "UPDATED"; readonly session: AssembledSession }
      | { readonly status: "NOT_FOUND" | "ARCHIVED" | "ACTIVITY_NOT_FOUND" } = { status: "NOT_FOUND" };

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const timestamp = this.now();
      const user = await getLocalUser(transaction);
      const header = await transaction.getFirstAsync<SessionHeaderRow>(`${HEADER_SELECT} WHERE sessions.id = ? AND sessions.owner_id = ?`, [
        sessionId,
        user.id,
      ]);
      if (!header) {
        return;
      }
      if (header.status !== "ACTIVE") {
        outcome = { status: "ARCHIVED" };
        return;
      }
      const existing = (await readAssembledSessions(transaction, [header]))[0]!;
      // PRE-4 story 4.1 (AC13, FR-01-10) : un Exercice chargé à l'ouverture et supprimé depuis
      // n'est jamais recréé. Vérifié AVANT toute écriture.
      const existingActivityIds = new Set(existing.stored.activities.map((row) => row.id));
      const persisted = new Set(persistedActivityIds ?? []);
      const input = build(existing);
      if (structureExercises(input.structure).some((exercise) => persisted.has(exercise.id) && !existingActivityIds.has(exercise.id))) {
        outcome = { status: "ACTIVITY_NOT_FOUND" };
        return;
      }

      await assertLabelAssignable(transaction, input.labelId ?? null, header.label_id);
      const sessionUpdate = await transaction.runAsync(
        `UPDATE sessions SET name = ?, label_id = ?, initial_countdown_seconds = ?,
           final_phase_seconds = ?, guidance_settings = ?, updated_at = ?
         WHERE id = ? AND owner_id = ?`,
        [
          input.name,
          input.labelId ?? null,
          input.initialCountdownSeconds,
          input.finalPhaseSeconds,
          guidanceColumn(input.guidance),
          timestamp,
          sessionId,
          user.id,
        ],
      );
      if (sessionUpdate.changes !== 1) {
        throw new Error("Expected exactly one session row to be updated.");
      }
      await writeSessionMovements(transaction, input.movements ?? [], timestamp, this.uuidFactory);
      await writeStructure(
        transaction,
        sessionId,
        input.structure,
        {
          cycles: new Set(existing.stored.cycles.map((row) => row.id)),
          circuits: new Set(existing.stored.circuits.map((row) => row.id)),
          formats: new Set((existing.stored.formats ?? []).map((row) => row.id)),
          activities: existingActivityIds,
          formatOfActivity: new Map(existing.stored.activities.flatMap((row) => ((row.format_id ?? null) !== null ? [[row.id, row.format_id!] as const] : []))),
        },
        timestamp,
        this.uuidFactory,
      );
      const session = await readAssembledSession(transaction, sessionId, user.id);
      if (!session) {
        throw new Error("The updated session could not be read back coherently.");
      }
      outcome = { status: "UPDATED", session };
    });
    return outcome;
  }

  /**
   * Projection de la Séance dans l'ancien modèle à Circuit unique, lue par l'interface actuelle.
   * PRE-8 (A.4) : une Séance plus riche lève `SessionStructureNotRepresentableError` (lecture
   * par `findStructuredById`) plutôt que d'être tronquée.
   */
  async findById(sessionId: string): Promise<Session | null> {
    const user = await getLocalUser(this.database);
    const assembled = await readAssembledSession(this.database, sessionId, user.id);
    return assembled ? toLegacySession(assembled) : null;
  }

  async findStructuredById(sessionId: string): Promise<StructuredSession | null> {
    const user = await getLocalUser(this.database);
    const assembled = await readAssembledSession(this.database, sessionId, user.id);
    return assembled ? toStructuredSession(assembled) : null;
  }

  async findSessionStatus(sessionId: string): Promise<"ACTIVE" | "ARCHIVED" | null> {
    const user = await getLocalUser(this.database);
    const row = await this.database.getFirstAsync<{ status: "ACTIVE" | "ARCHIVED" }>(
      "SELECT status FROM sessions WHERE id = ? AND owner_id = ?",
      [sessionId, user.id],
    );
    return row?.status ?? null;
  }

  /**
   * Résumés des Séances actives, les plus récentes d'abord. PRE-8 (A.4, D-449 §6) : le nombre
   * d'Exercices est celui de la composition (chaque Exercice une fois, sans multiplier par
   * séries, tours ni répétitions de Cycle) ; la durée est celle de la structure, par l'autorité
   * unique du Domaine (`computeStructureDuration`), identique à l'ancien calcul sur une Séance à
   * Circuit unique. Lecture groupée par table, sans N+1.
   */
  async listActive(): Promise<readonly SessionSummary[]> {
    const user = await getLocalUser(this.database);
    const headers = await this.database.getAllAsync<SessionHeaderRow>(
      `${HEADER_SELECT} WHERE sessions.owner_id = ? AND sessions.status = 'ACTIVE' ORDER BY sessions.updated_at DESC`,
      [user.id],
    );
    const assembled = await readAssembledSessions(this.database, headers);
    const bodyZoneNamesBySession = await getBodyZoneNamesBySession(
      this.database,
      headers.map((header) => header.session_id),
    );
    return assembled.map((session) => toSummary(session, bodyZoneNamesBySession.get(session.stored.header.session_id) ?? []));
  }

  /**
   * PRE-8 (epic E, story E.1) : Séances actives et archivées du Catalogue unifié, avec leur
   * structure générale, les plus récemment modifiées d'abord (même ordre que `listActive`). Lecture
   * groupée par table, sans N+1 ; contrat de structure contrôlé comme à l'édition, statut archivé
   * admis (consultation seule).
   */
  async listCatalogue(): Promise<readonly CatalogueSessionRecord[]> {
    const user = await getLocalUser(this.database);
    const headers = await this.database.getAllAsync<SessionHeaderRow>(
      `${HEADER_SELECT} WHERE sessions.owner_id = ? ORDER BY sessions.updated_at DESC`,
      [user.id],
    );
    const assembled = await readAssembledSessions(this.database, headers, { allowArchived: true });
    return assembled.map(toCatalogueRecord);
  }

  /**
   * Performance des listes (règle permanente, décision de Hermann du 27/12/2026) : noms et statuts des Séances du Catalogue, en une
   * requête sur les seules colonnes utiles — mêmes Séances que `listCatalogue` (propriétaire local, actives et archivées).
   */
  async listCatalogueHeads(): Promise<readonly CatalogueSessionHead[]> {
    const user = await getLocalUser(this.database);
    const rows = await this.database.getAllAsync<{ id: string; name: string; status: string }>(
      "SELECT id, name, status FROM sessions WHERE owner_id = ? AND status IN ('ACTIVE', 'ARCHIVED') ORDER BY updated_at DESC",
      [user.id],
    );
    return rows.map((row) => ({ id: row.id, name: row.name, status: row.status === "ARCHIVED" ? "ARCHIVED" : "ACTIVE" }));
  }

  /**
   * Recette E du 28/10/2026 (Hermann, e5-12, r2-02) : une Séance, active ou archivée, ouverte en
   * lecture seule quand elle est archivée. PRE-9 (A.1) : lue dans sa structure générale, Cycles et
   * plusieurs Circuits compris (plus aucune projection dans l'ancien modèle).
   */
  async findForConsultation(sessionId: string): Promise<StructuredSession | null> {
    const user = await getLocalUser(this.database);
    const header = await this.database.getFirstAsync<SessionHeaderRow>(
      `${HEADER_SELECT} WHERE sessions.id = ? AND sessions.owner_id = ?`,
      [sessionId, user.id],
    );
    if (!header) return null;
    const [assembled] = await readAssembledSessions(this.database, [header], { allowArchived: true });
    return assembled ? toStructuredSession(assembled) : null;
  }

  /** Constat de Hermann du 27/12/2026 : Séances lues comme `findForConsultation`, en une lecture groupée (`SessionRepository`). */
  async findManyForConsultation(sessionIds: readonly string[]): Promise<ReadonlyMap<string, StructuredSession>> {
    const ids = [...new Set(sessionIds)];
    if (ids.length === 0) return new Map();
    const user = await getLocalUser(this.database);
    // Identifiants relus depuis SQLite (routines, paliers), jamais une saisie utilisateur : liste de paramètres sûre.
    const headers = await this.database.getAllAsync<SessionHeaderRow>(
      `${HEADER_SELECT} WHERE sessions.id IN (${ids.map(() => "?").join(", ")}) AND sessions.owner_id = ?`,
      [...ids, user.id],
    );
    const assembled = await readAssembledSessions(this.database, headers, { allowArchived: true });
    return new Map(assembled.map(toStructuredSession).map((session) => [session.id, session] as const));
  }

  /**
   * PRE-8 (epic E, story E.5) : archivage, sans migration (colonnes `status` et `archived_at` de
   * `migration001`, CHECK de cohérence). Une seule transaction ; `updated_at` n'est pas modifié (le
   * contenu ne change pas) : la Séance restaurée retrouve sa place.
   */
  async archive(sessionId: string): Promise<SessionLifecycleOutcome> {
    return this.transition(sessionId, "ACTIVE", (transaction) =>
      transaction.runAsync("UPDATE sessions SET status = 'ARCHIVED', archived_at = ? WHERE id = ?", [this.now(), sessionId]),
    );
  }

  /** PRE-8 (E.5) : restauration à l'identique. */
  async restore(sessionId: string): Promise<SessionLifecycleOutcome> {
    return this.transition(sessionId, "ARCHIVED", (transaction) =>
      transaction.runAsync("UPDATE sessions SET status = 'ACTIVE', archived_at = NULL WHERE id = ?", [sessionId]),
    );
  }

  /**
   * PRE-8 (E.5) : suppression définitive depuis les archives. Les clés étrangères `ON DELETE CASCADE`
   * retirent Cycles, Circuits, Exercices et Points d'arrêt (seules tables qui référencent la Séance ;
   * médias et catégories d'occurrence sont lus dans le Mouvement depuis PRE-7) ; les Mouvements,
   * référencés en `RESTRICT` par les Exercices, ne sont jamais touchés.
   */
  /** D-722 / D-723 (27/12/2026) : spécialités figées (`sessions.specialty_ids_json`, `migration078`) ; une valeur illisible est ignorée. */
  async listFrozenSpecialties(): Promise<ReadonlyMap<string, readonly string[]>> {
    const user = await getLocalUser(this.database);
    const rows = await this.database.getAllAsync<{ id: string; specialty_ids_json: string }>(
      "SELECT id, specialty_ids_json FROM sessions WHERE owner_id = ? AND specialty_ids_json IS NOT NULL",
      [user.id],
    );
    const result = new Map<string, readonly string[]>();
    for (const row of rows) {
      try {
        const value: unknown = JSON.parse(row.specialty_ids_json);
        if (Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string")) result.set(row.id, canonicalSpecialtyIds(value as string[]));
      } catch {
        // Valeur illisible : spécialités calculées.
      }
    }
    return result;
  }

  /** D-722 / D-723 : fige (liste non vide) ou rend au calcul (`null`, liste vide) les spécialités d'une Séance. */
  async setFrozenSpecialties(sessionId: string, specialtyIds: readonly string[] | null): Promise<void> {
    const user = await getLocalUser(this.database);
    const value = specialtyIds === null || specialtyIds.length === 0 ? null : JSON.stringify(specialtyIds);
    await this.database.runAsync("UPDATE sessions SET specialty_ids_json = ? WHERE id = ? AND owner_id = ?", [value, sessionId, user.id]);
  }

  async deleteArchived(sessionId: string): Promise<SessionLifecycleOutcome> {
    return this.transition(sessionId, "ARCHIVED", (transaction) =>
      transaction.runAsync("DELETE FROM sessions WHERE id = ?", [sessionId]),
    );
  }

  /** Transition contrôlée : statut de départ relu dans la transaction, sinon rien n'est écrit. */
  private async transition(
    sessionId: string,
    from: "ACTIVE" | "ARCHIVED",
    write: (transaction: Database) => Promise<unknown>,
  ): Promise<SessionLifecycleOutcome> {
    let outcome: SessionLifecycleOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const user = await getLocalUser(transaction);
      const row = await transaction.getFirstAsync<{ status: "ACTIVE" | "ARCHIVED" }>(
        "SELECT status FROM sessions WHERE id = ? AND owner_id = ?",
        [sessionId, user.id],
      );
      if (!row) {
        outcome = { status: "NOT_FOUND" };
        return;
      }
      if (row.status !== from) {
        outcome = { status: "INVALID_STATE" };
        return;
      }
      await write(transaction);
      outcome = { status: "DONE" };
    });
    return outcome;
  }
}

async function getLocalUser(database: Database): Promise<LocalUserRow> {
  const user = await database.getFirstAsync<LocalUserRow>(
    "SELECT id FROM users WHERE singleton_key = ?",
    [LOCAL_USER_SINGLETON_KEY],
  );

  if (!user) {
    throw new Error("The stable local user is missing.");
  }

  return user;
}

/**
 * PRE-7 (R-3, D-445 C05, arbitrage de Hermann du 26/10/2026) : écrit les
 * Mouvements NOUVEAUX (création locale en Séance, identifiant pré-alloué par
 * le brouillon) et CORRIGÉS du brouillon, dans la transaction de la Séance et
 * AVANT les occurrences qui les référencent. Un échec annule la Séance entière :
 * une création annulée ne laisse aucun Mouvement. Un nom déjà pris lève
 * `DuplicateMovementNameError` (C01).
 *
 * Garde des référentiels retirés (T16, D-210, Q53) : un Mouvement nouveau peut
 * garder une Catégorie ou une Zone retirée déjà affectée à un Mouvement ; un
 * Mouvement corrigé garde ses propres affectations. Les liens de médias d'un
 * Mouvement nouveau dérivent leur identité du Mouvement (aucun identifiant
 * supplémentaire consommé) ; un Mouvement corrigé garde son groupe de niveaux.
 */
async function writeSessionMovements(
  transaction: Database,
  movements: readonly SessionMovementInput[],
  timestamp: string,
  uuidFactory: UuidFactory,
): Promise<void> {
  if (movements.length === 0) {
    return;
  }
  const inheritedBodyZoneIds = await getInheritableBodyZoneIds(transaction);
  const edited = await readMovementRecords(
    transaction,
    movements.filter((movement) => movement.change === "EDITED").map((movement) => movement.id),
  );
  // PRE-7 (R-5, C01) : corrections (`EDITED`) avant créations (`NEW`) — un renommage A → B libère A
  // avant qu'une création nommée A ne l'occupe, quel que soit l'ordre des occurrences.
  const ordered = [
    ...movements.filter((movement) => movement.change === "EDITED"),
    ...movements.filter((movement) => movement.change !== "EDITED"),
  ];
  for (const movement of ordered) {
    const mediaId = (position: number) => `${movement.id}:${position}:${timestamp}`;
    const content = {
      id: movement.id,
      name: movement.name,
      description: movement.description,
      media: movement.media,
      categoryId: movement.categoryId,
      bodyZoneIds: movement.bodyZoneIds,
      phases: movement.phases,
      nextPhaseId: movement.nextPhaseId,
      aliases: movement.aliases,
    };
    if (movement.change === "NEW") {
      await assertOccurrenceCategoryAssignable(transaction, movement.categoryId, null, true);
      await assertBodyZonesAssignable(transaction, movement.bodyZoneIds, new Set(), inheritedBodyZoneIds);
      await insertMovement(transaction, { ...content, levelGroup: null }, timestamp, mediaId);
      if (movement.levelOrigin !== undefined) {
        // PRE-7 (R-5, D-445 C02, MFN-07 l.371) : variante choisie en Séance — insérée avant (Plus
        // facile) ou après (Plus difficile) son origine, groupe créé au besoin. Un refus (origine
        // supprimée entre-temps) annule toute la Séance.
        const joined = await joinMovementGroup(
          transaction,
          movement.id,
          movement.levelOrigin.movementId,
          movement.levelOrigin.placement,
          uuidFactory,
          timestamp,
        );
        if (joined.status !== "OK") {
          throw new Error(`The variant could not join the origin level group (${joined.status}).`);
        }
      }
      continue;
    }
    const current = edited.get(movement.id);
    if (!current) {
      throw new MovementNotFoundError(movement.id);
    }
    await assertOccurrenceCategoryAssignable(transaction, movement.categoryId, current.movement.categoryId);
    await assertBodyZonesAssignable(transaction, movement.bodyZoneIds, new Set(current.movement.bodyZoneIds));
    await updateMovementContent(transaction, { ...content, levelGroup: current.movement.levelGroup }, timestamp, mediaId);
  }
}

/**
 * PRE-7 (R-3, C05) : le Mouvement référencé par une occurrence d'Exercice doit
 * exister (clé étrangère RESTRICT) ; un identifiant inconnu lève
 * `MovementNotFoundError`, la Séance entière est annulée.
 */
async function assertOccurrenceMovement(transaction: Database, type: ActivityType, movementId: string | undefined): Promise<string> {
  const id = movementId ?? "";
  const row = id.length > 0 ? await transaction.getFirstAsync<{ id: string }>("SELECT id FROM movements WHERE id = ?", [id]) : null;
  if (!row) {
    if (type === "RECOVERY") {
      throw new Error("A standalone recovery has no movement and cannot be written (D-041).");
    }
    throw new MovementNotFoundError(id);
  }
  return row.id;
}

// ---------------------------------------------------------------------------
// Ancien modèle → structure écrite
// ---------------------------------------------------------------------------

/**
 * PRE-8 (A.4) : entrée de l'ancien modèle (zones, dans l'ordre reçu de chaque zone) → structure
 * `[avant…, Circuit, après…]`. L'identifiant d'un Exercice est conservé lorsqu'il est fourni,
 * généré sinon (dans l'ordre de l'entrée, comme auparavant).
 */
function structureInputFromLegacy(
  activities: readonly (CreateSessionActivityInput | UpdateSessionActivityInput)[],
  stopPoints: readonly CreateStopPointInput[],
  circuit: { readonly id: string; readonly repeatCount: number; readonly nature: CircuitNature },
  uuidFactory: UuidFactory,
): StructureInput {
  const zones: Record<StructuralPosition, StructureExerciseInput[]> = { BEFORE_TOUR: [], IN_TOUR: [], AFTER_TOUR: [] };
  for (const activity of activities) {
    const { structuralPosition, ...rest } = activity;
    const { position: _position, ...exercise } = rest as typeof rest & { position?: number };
    zones[structuralPosition].push({ ...exercise, id: activity.id ?? uuidFactory() });
  }
  return structureFromLegacy(
    { beforeTour: zones.BEFORE_TOUR, tour: { ...circuit, exercises: zones.IN_TOUR }, afterTour: zones.AFTER_TOUR },
    stopPoints,
  );
}

// ---------------------------------------------------------------------------
// Écriture de la structure
// ---------------------------------------------------------------------------

type ExistingStructureIds = {
  readonly cycles: ReadonlySet<string>;
  readonly circuits: ReadonlySet<string>;
  /** Lot « Format objet » (migration 046) : Formats persistés de la Séance. */
  readonly formats?: ReadonlySet<string>;
  readonly activities: ReadonlySet<string>;
  /** Format persisté de chaque Exercice membre (identifiant stable du Format, D-626 (6)). */
  readonly formatOfActivity?: ReadonlyMap<string, string>;
};

/** Début de la plage des rangs de transit, hors de toute position réelle. */
const STAGING_POSITION = 1_000_000;

// ---------------------------------------------------------------------------
// Lot « Format objet », étape 2 — forme écrite (migration 046)
// ---------------------------------------------------------------------------

/** Format écrit (table `formats`) et ses exercices (`activities.format_id`). */
type StorageFormat = {
  readonly id: string;
  readonly key: ElementFormat["key"];
  readonly option: FormatOption | null;
  readonly settings: ElementFormat["settings"];
  readonly originModel: FormatModelKey | null;
  readonly name: string | null;
  /** Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : `formats.block_recovery_seconds` (migration 048). */
  readonly blockRecoverySeconds: number | null;
  readonly exercises: readonly StructureExerciseInput[];
};

type StorageMember =
  | { readonly kind: "EXERCISE"; readonly exercise: StructureExerciseInput }
  | { readonly kind: "FORMAT"; readonly format: StorageFormat }
  /** D-631 (migration 047) : format d'un modèle posé dans un circuit groupé, écrit comme sa carte (`tours.parent_tour_id`). */
  | { readonly kind: "MODEL"; readonly circuit: StorageCircuit };

/** Circuit écrit : `format` seulement pour l'ancienne forme (séance non migrable) ; `recoverySeconds` (Q8) seulement pour la nouvelle. */
type StorageCircuit = {
  readonly id: string;
  readonly repeatCount: number;
  readonly nature: CircuitNature;
  readonly format: ElementFormat | null;
  readonly originModel: FormatModelKey | null;
  readonly name: string | null;
  readonly recoverySeconds: number | null;
  /** Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : `tours.block_recovery_seconds` (migration 048), ancienne et nouvelle forme. */
  readonly blockRecoverySeconds: number | null;
  readonly members: readonly StorageMember[];
};

type StorageElement =
  | StorageMember
  | { readonly kind: "CIRCUIT"; readonly circuit: StorageCircuit }
  | { readonly kind: "CYCLE"; readonly cycle: { readonly id: string; readonly repeatCount: number; readonly members: readonly StorageElement[] } };

type StorageTree = { readonly elements: readonly StorageElement[]; readonly stopPoints: StructureInput["stopPoints"] };

/** Ancienne forme écrite telle quelle (séance non migrable, D-626 (4)) : circuits porteurs et exercices formatés autonomes. */
function legacyStorageTree(structure: StructureInput): StorageTree {
  const circuit = (item: StructureCircuitInput): StorageCircuit => ({
    id: item.id,
    repeatCount: item.repeatCount,
    nature: item.nature,
    format: item.format ?? null,
    originModel: item.originModel ?? null,
    name: item.name ?? null,
    recoverySeconds: null,
    blockRecoverySeconds: item.blockRecoverySeconds ?? null,
    members: item.exercises.map((exercise) => ({ kind: "EXERCISE", exercise })),
  });
  return {
    elements: structure.elements.map((element): StorageElement => {
      switch (element.kind) {
        case "EXERCISE":
          return element;
        case "CIRCUIT":
          return { kind: "CIRCUIT", circuit: circuit(element.circuit) };
        case "CYCLE":
          return {
            kind: "CYCLE",
            cycle: {
              id: element.cycle.id,
              repeatCount: element.cycle.repeatCount,
              members: element.cycle.members.map((member): StorageElement => (member.kind === "CIRCUIT" ? { kind: "CIRCUIT", circuit: circuit(member.circuit) } : member)),
            },
          };
        default: {
          const unreachable: never = element;
          return unreachable;
        }
      }
    }),
    stopPoints: structure.stopPoints,
  };
}

/**
 * Nouvelle forme (migration 046) : structure convertie par le domaine (`legacyToFormatStructure`, D-618 à D-626). Identifiant d'un
 * Format (D-626 (6)) : celui déjà persisté pour son premier exercice ; sinon celui du circuit d'origine (circuit porteur nouvellement
 * créé) ; sinon un nouvel identifiant — jamais un identifiant dérivé de l'exercice.
 */
function composedStorageTree(structure: ComposedStructure<StructureExerciseInput, StructureInput["stopPoints"][number]>, existing: ExistingStructureIds | null, uuidFactory: UuidFactory): StorageTree {
  const used = new Set<string>();
  const idOf = (format: StructureFormat<StructureExerciseInput>): string => {
    const persisted = format.members[0] === undefined ? undefined : existing?.formatOfActivity?.get(format.members[0].id);
    let id = persisted !== undefined && !used.has(persisted) ? persisted : !format.id.endsWith("#format") && !used.has(format.id) ? format.id : uuidFactory();
    while (used.has(id)) id = uuidFactory();
    used.add(id);
    return id;
  };
  const formatOf = (format: StructureFormat<StructureExerciseInput>): StorageFormat => ({
    id: idOf(format),
    key: format.format.key,
    option: format.option,
    settings: format.format.settings,
    originModel: format.originModel ?? null,
    name: format.name ?? null,
    blockRecoverySeconds: format.blockRecoverySeconds ?? null,
    exercises: format.members,
  });
  const memberOf = (member: ComposedCircuitMember<StructureExerciseInput>): StorageMember => {
    if (member.kind === "FORMAT") return { kind: "FORMAT", format: formatOf(member.format) };
    if (member.kind === "EXERCISE") return member;
    const { model } = member;
    return {
      kind: "MODEL",
      circuit: {
        id: model.id,
        repeatCount: model.repeatCount,
        nature: model.nature,
        format: null,
        originModel: model.originModel,
        name: model.name ?? null,
        recoverySeconds: null,
        blockRecoverySeconds: model.blockRecoverySeconds ?? null,
        members: model.members.map((exercise) => ({ kind: "EXERCISE", exercise })),
      },
    };
  };
  const circuitOf = (circuit: ComposedCircuit<StructureExerciseInput>): StorageCircuit => ({
    id: circuit.id,
    repeatCount: circuit.repeatCount,
    nature: circuit.nature,
    format: null,
    originModel: circuit.originModel ?? null,
    name: circuit.name ?? null,
    recoverySeconds: circuit.recoverySeconds ?? null,
    blockRecoverySeconds: circuit.blockRecoverySeconds ?? null,
    members: circuit.members.map(memberOf),
  });
  const elementOf = (element: ComposedElement<StructureExerciseInput> | ComposedCycleMember<StructureExerciseInput>): StorageElement => {
    switch (element.kind) {
      case "EXERCISE":
        return element;
      case "FORMAT":
        return { kind: "FORMAT", format: formatOf(element.format) };
      case "CIRCUIT":
        return { kind: "CIRCUIT", circuit: circuitOf(element.circuit) };
      case "CYCLE":
        return { kind: "CYCLE", cycle: { id: element.cycle.id, repeatCount: element.cycle.repeatCount, members: element.cycle.members.map(elementOf) } };
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  };
  return { elements: structure.elements.map(elementOf), stopPoints: structure.stopPoints };
}

/**
 * Forme écrite d'une structure de l'ancien modèle (entrée de l'interface actuelle) : nouvelle forme (Formats) si la conversion est
 * admise ; sinon ancienne forme, comme une séance non migrée (`legacyConversionBlocks`, D-626 (4)).
 */
function storageTreeOf(structure: StructureInput, existing: ExistingStructureIds | null, uuidFactory: UuidFactory): StorageTree {
  return legacyConversionBlocks(structure).length > 0
    ? legacyStorageTree(structure)
    : composedStorageTree(legacyToFormatStructure(structure), existing, uuidFactory);
}

/**
 * Lot « Format objet » : écriture de la structure dans l'ancienne forme (circuits porteurs, exercices formatés autonomes), sans
 * aucune colonne de la migration 046 à la création — séances non migrables, et construction des bases v45 des tests de la
 * migration 046 (`existing = null` : création).
 */
export async function writeLegacySessionStructure(
  transaction: Database,
  sessionId: string,
  structure: StructureInput,
  timestamp: string,
  uuidFactory: UuidFactory,
): Promise<void> {
  await writeStorageTree(transaction, sessionId, legacyStorageTree(structure), null, timestamp, uuidFactory);
}

/**
 * PRE-8 (A.4) : écrit la structure validée d'une Séance, à la création (`existing = null`) ou
 * par fusion PAR IDENTITÉ à la modification :
 *
 * 1. les Exercices, Formats et Circuits conservés passent d'abord au niveau principal, à des rangs de
 *    transit, pour ne jamais violer l'unicité d'un rang dans un conteneur pendant une
 *    réorganisation ;
 * 2. les Exercices, Points d'arrêt, Formats, Circuits puis Cycles retirés sont supprimés (aucun
 *    Exercice conservé n'est plus rattaché à un conteneur supprimé : aucune cascade implicite) ;
 * 3. Cycles, Circuits, Formats puis Exercices sont écrits à leur rang final, dans l'ordre de la
 *    structure : un élément conservé est mis à jour en place (identité, `created_at` et
 *    référence au Mouvement inchangés), un nouvel élément est inséré ;
 * 4. les Points d'arrêt reçus sont insérés.
 *
 * Rang au niveau principal : index de l'élément ; dans un Cycle : index du membre (Exercice direct
 * ou Circuit, PRE-9 A.1) ; dans un Circuit : index de l'Exercice. PRE-7 (R-3, C05) : aucune donnée de contenu n'est écrite dans
 * l'Exercice.
 *
 * Lot « Format objet », étape 2 (migration 046) : l'entrée (ancien modèle) est écrite dans la nouvelle forme — Formats (table
 * `formats`, rang dans leur conteneur, exercices rattachés par `format_id`), récupération du circuit (`recovery_seconds`) — sauf
 * séance non convertible (ancienne forme, D-626 (4)) ; voir `storageTreeOf`.
 */
async function writeStructure(
  transaction: Database,
  sessionId: string,
  structure: StructureInput,
  existing: ExistingStructureIds | null,
  timestamp: string,
  uuidFactory: UuidFactory,
): Promise<void> {
  await writeStorageTree(transaction, sessionId, storageTreeOf(structure, existing, uuidFactory), existing, timestamp, uuidFactory);
}

async function writeStorageTree(
  transaction: Database,
  sessionId: string,
  tree: StorageTree,
  existing: ExistingStructureIds | null,
  timestamp: string,
  uuidFactory: UuidFactory,
): Promise<void> {
  const incomingCycles = new Set<string>();
  const incomingCircuits = new Set<string>();
  const incomingFormats = new Set<string>();
  const incomingActivities = new Set<string>();
  const collect = (element: StorageElement) => {
    switch (element.kind) {
      case "EXERCISE":
        incomingActivities.add(element.exercise.id);
        break;
      case "FORMAT":
        incomingFormats.add(element.format.id);
        element.format.exercises.forEach((exercise) => incomingActivities.add(exercise.id));
        break;
      case "CIRCUIT":
      case "MODEL":
        incomingCircuits.add(element.circuit.id);
        element.circuit.members.forEach(collect);
        break;
      case "CYCLE":
        incomingCycles.add(element.cycle.id);
        element.cycle.members.forEach(collect);
        break;
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  };
  tree.elements.forEach(collect);

  if (existing !== null) {
    let staging = STAGING_POSITION;
    for (const id of existing.activities) {
      if (incomingActivities.has(id)) {
        await transaction.runAsync("UPDATE activities SET tour_id = NULL, cycle_id = NULL, format_id = NULL, position = ? WHERE id = ? AND session_id = ?", [
          staging++,
          id,
          sessionId,
        ]);
      } else {
        await transaction.runAsync("DELETE FROM activities WHERE id = ? AND session_id = ?", [id, sessionId]);
      }
    }
    // Les Points d'arrêt n'exposent aucune identité à l'appelant : remplacés intégralement par
    // ceux du brouillon (V2-PRE-1, PRE-6 story 1.2).
    await transaction.runAsync("DELETE FROM session_stop_points WHERE session_id = ?", [sessionId]);
    for (const id of existing.formats ?? []) {
      if (incomingFormats.has(id)) {
        await transaction.runAsync("UPDATE formats SET tour_id = NULL, cycle_id = NULL, position = ? WHERE id = ? AND session_id = ?", [staging++, id, sessionId]);
      } else {
        await transaction.runAsync("DELETE FROM formats WHERE id = ? AND session_id = ?", [id, sessionId]);
      }
    }
    // D-631 (migration 047) : tous les circuits conservés passent d'abord au niveau principal (hors de tout circuit) avant toute
    // suppression — un format de modèle conservé n'est jamais supprimé avec le circuit retiré qui l'entourait.
    for (const id of existing.circuits) {
      if (incomingCircuits.has(id)) {
        await transaction.runAsync("UPDATE tours SET cycle_id = NULL, parent_tour_id = NULL, position = ? WHERE id = ? AND session_id = ?", [
          staging++,
          id,
          sessionId,
        ]);
      }
    }
    for (const id of existing.circuits) {
      if (!incomingCircuits.has(id)) {
        await transaction.runAsync("DELETE FROM tours WHERE id = ? AND session_id = ?", [id, sessionId]);
      }
    }
    for (const id of existing.cycles) {
      if (!incomingCycles.has(id)) {
        await transaction.runAsync("DELETE FROM cycles WHERE id = ? AND session_id = ?", [id, sessionId]);
      }
    }
  }

  const writeFormat = async (format: StorageFormat, parent: ActivityParent, position: number) => {
    const values = [parent.tourId, parent.cycleId, position, format.key, format.option, encodeFormatSettings(format.settings), format.originModel, format.name];
    if (existing?.formats?.has(format.id)) {
      await transaction.runAsync(
        "UPDATE formats SET tour_id = ?, cycle_id = ?, position = ?, format_key = ?, format_option = ?, format_settings = ?, origin_model = ?, name = ? WHERE id = ? AND session_id = ?",
        [...values, format.id, sessionId],
      );
    } else {
      await transaction.runAsync(
        "INSERT INTO formats (id, session_id, tour_id, cycle_id, position, format_key, format_option, format_settings, origin_model, name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [format.id, sessionId, ...values],
      );
    }
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : colonne de la migration 048, écrite à part — toujours
    // à la modification (retrait compris), seulement si renseignée à la création (bases antérieures des tests de migration).
    if (existing?.formats?.has(format.id) || format.blockRecoverySeconds !== null) {
      await transaction.runAsync("UPDATE formats SET block_recovery_seconds = ? WHERE id = ? AND session_id = ?", [format.blockRecoverySeconds, format.id, sessionId]);
    }
    for (const [index, exercise] of format.exercises.entries()) {
      await writeActivity(transaction, sessionId, exercise, { tourId: null, cycleId: null, formatId: format.id }, index, existing, timestamp);
    }
  };

  const writeMember = async (member: StorageElement, parent: ActivityParent, position: number) => {
    if (member.kind === "EXERCISE") await writeActivity(transaction, sessionId, member.exercise, parent, position, existing, timestamp);
    else if (member.kind === "FORMAT") await writeFormat(member.format, parent, position);
    else if (member.kind === "CIRCUIT") await writeCircuit(member.circuit, parent.cycleId, position);
    else if (member.kind === "MODEL" && parent.tourId !== null) await writeCircuit(member.circuit, null, position, parent.tourId);
    else throw contractError();
  };

  const writeCircuit = async (circuit: StorageCircuit, cycleId: string | null, position: number, parentTourId: string | null = null) => {
    // Nouvelle forme : `recovery_seconds` (Q8) ; ancienne forme : colonne laissée telle quelle à la création (absente d'une base v45).
    const recovery = circuit.format === null ? [circuit.recoverySeconds] : [null];
    if (existing?.circuits.has(circuit.id)) {
      await transaction.runAsync(
        // PRE-9 (réalignement C.1 du 02/11/2026) : Format d'origine d'un Circuit porteur (`tours.format_*`, migration 017).
        // Recette iPhone n° 3 du 03/11/2026 : modèle d'origine du Circuit (`tours.origin_model`, migration 020).
        // Reprise Formats du 04/11/2026 : nom du Circuit (`tours.name`, migration 022).
        "UPDATE tours SET cycle_id = ?, position = ?, repeat_count = ?, nature = ?, format_key = ?, format_settings = ?, origin_model = ?, name = ?, recovery_seconds = ? WHERE id = ? AND session_id = ?",
        [cycleId, position, circuit.repeatCount, circuit.nature, ...formatSqlValues(circuit.format), circuit.originModel, circuit.name, ...recovery, circuit.id, sessionId],
      );
    } else if (circuit.format === null && circuit.recoverySeconds !== null) {
      await transaction.runAsync(
        `INSERT INTO tours (id, session_id, cycle_id, position, repeat_count, side_mode, nature, format_key, format_settings, origin_model, name, recovery_seconds)
         VALUES (?, ?, ?, ?, ?, 'UNILATERAL', ?, ?, ?, ?, ?, ?)`,
        [circuit.id, sessionId, cycleId, position, circuit.repeatCount, circuit.nature, ...formatSqlValues(circuit.format), circuit.originModel, circuit.name, circuit.recoverySeconds],
      );
    } else {
      // V2-PRE-1 : le Circuit n'a plus de direction propre — toujours `'UNILATERAL'` en base.
      await transaction.runAsync(
        `INSERT INTO tours (id, session_id, cycle_id, position, repeat_count, side_mode, nature, format_key, format_settings, origin_model, name)
         VALUES (?, ?, ?, ?, ?, 'UNILATERAL', ?, ?, ?, ?, ?)`,
        [circuit.id, sessionId, cycleId, position, circuit.repeatCount, circuit.nature, ...formatSqlValues(circuit.format), circuit.originModel, circuit.name],
      );
    }
    // D-631 (migration 047) : format de modèle posé dans un circuit groupé.
    if (parentTourId !== null) await transaction.runAsync("UPDATE tours SET parent_tour_id = ? WHERE id = ? AND session_id = ?", [parentTourId, circuit.id, sessionId]);
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : colonne de la migration 048, écrite à part — toujours
    // à la modification (retrait compris), seulement si renseignée à la création (bases v45 des tests de la migration 046).
    if (existing?.circuits.has(circuit.id) || circuit.blockRecoverySeconds !== null) {
      await transaction.runAsync("UPDATE tours SET block_recovery_seconds = ? WHERE id = ? AND session_id = ?", [circuit.blockRecoverySeconds, circuit.id, sessionId]);
    }
    for (const [index, member] of circuit.members.entries()) {
      await writeMember(member, { tourId: circuit.id, cycleId: null, formatId: null }, index);
    }
  };

  const main: ActivityParent = { tourId: null, cycleId: null, formatId: null };
  for (const [position, element] of tree.elements.entries()) {
    if (element.kind !== "CYCLE") {
      await writeMember(element, main, position);
      continue;
    }
    if (existing?.cycles.has(element.cycle.id)) {
      await transaction.runAsync("UPDATE cycles SET position = ?, repeat_count = ? WHERE id = ? AND session_id = ?", [
        position,
        element.cycle.repeatCount,
        element.cycle.id,
        sessionId,
      ]);
    } else {
      await transaction.runAsync("INSERT INTO cycles (id, session_id, position, repeat_count) VALUES (?, ?, ?, ?)", [
        element.cycle.id,
        sessionId,
        position,
        element.cycle.repeatCount,
      ]);
    }
    // PRE-9 (A.1, D-451) : Exercices directs, Circuits et Formats du Cycle, rang partagé.
    for (const [index, member] of element.cycle.members.entries()) {
      await writeMember(member, { tourId: null, cycleId: element.cycle.id, formatId: null }, index);
    }
  }

  // PRE-6 (story 1.2, AD-36) : emplacement reçu, déjà validé, enregistré tel quel.
  for (const point of tree.stopPoints) {
    await transaction.runAsync(
      "INSERT INTO session_stop_points (id, session_id, tour_id, cycle_id, position) VALUES (?, ?, ?, ?, ?)",
      [uuidFactory(), sessionId, point.circuitId, point.circuitId === null ? (point.cycleId ?? null) : null, point.position],
    );
  }
}

type StructureCircuitInput = StructureCircuit<StructureExerciseInput>;

/** PRE-9 (C.1, `migration017`) : colonnes `activities.format_key`, `format_settings` d'un Exercice (libre : deux `NULL`). */
function formatSqlValues(format: ElementFormat | null | undefined): [string | null, string | null] {
  return format === undefined || format === null ? [null, null] : [format.key, encodeFormatSettings(format.settings)];
}

/**
 * PRE-9 (C.1) : Format relu d'une ligne d'Exercice ou de Circuit ; clé inconnue, réglages sans clé ou JSON
 * illisible → contrat rompu. Réalignement du 02/11/2026 : les clés Tabata et 30/30 écrites avant cette date
 * se relisent comme des Exercices standards (préconfigurations, FMT-10, FMT-19) ; leurs valeurs sont déjà
 * dans les paramètres d'exécution.
 */
function rowFormat(row: { readonly format_key?: string | null; readonly format_settings?: string | null }): ElementFormat | null {
  const key = row.format_key ?? null;
  const json = row.format_settings ?? null;
  if (key === null && json === null) {
    return null;
  }
  if (isLegacyPreconfigurationFormatKey(key)) {
    return null;
  }
  const settings = json === null ? null : decodeFormatSettings(json);
  if (key === null || !isElementFormatKey(key) || settings === null) {
    throw contractError();
  }
  return { key, settings };
}

function formatField(row: { readonly format_key?: string | null; readonly format_settings?: string | null }): { readonly format?: ElementFormat } {
  const format = rowFormat(row);
  return format === null ? {} : { format };
}

/**
 * Recette iPhone n° 3 du 03/11/2026 (`migration020`) : modèle d'origine relu d'une ligne de Circuit ;
 * `NULL` → absent (« Circuit ») ; clé inconnue → contrat rompu (reflet du CHECK).
 */
function originModelField(row: { readonly origin_model?: string | null }): { readonly originModel?: FormatModelKey } {
  const value = row.origin_model ?? null;
  if (value === null) return {};
  if (!isFormatModelKey(value)) throw contractError();
  return { originModel: value };
}

/**
 * Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : Récupération entre les blocs relue d'une ligne
 * `tours` ou `formats` (migration 048) ; `NULL` ou colonne absente → rien (aucune valeur par défaut) ; hors `0..5999` → contrat rompu
 * (reflet du CHECK).
 */
function blockRecoveryField(row: { readonly block_recovery_seconds?: number | null }): { readonly blockRecoverySeconds?: number } {
  const value = row.block_recovery_seconds ?? null;
  if (value === null) return {};
  if (!Number.isInteger(value) || value < 0 || value > 5999) throw contractError();
  return { blockRecoverySeconds: value };
}

function structureCarriesFormat(structure: SessionStructure<Activity>): boolean {
  return (
    structureExercises(structure).some((activity) => (activity.format ?? null) !== null) ||
    structureCircuits(structure).some((circuit) => (circuit.format ?? null) !== null)
  );
}

/**
 * Parent d'un Exercice : Circuit, Cycle (membre direct, PRE-9 A.1), Format (migration 046) ou niveau principal (tous `null`) ; au
 * plus un.
 */
type ActivityParent = { readonly tourId: string | null; readonly cycleId: string | null; readonly formatId: string | null };

/** Un Exercice à son rang final : mise à jour en place s'il existe, insertion sinon. */
async function writeActivity(
  transaction: Database,
  sessionId: string,
  exercise: StructureExerciseInput,
  { tourId, cycleId, formatId }: ActivityParent,
  position: number,
  existing: ExistingStructureIds | null,
  timestamp: string,
): Promise<void> {
  const values = toActivitySqlValues(exercise);
  if (existing?.activities.has(exercise.id)) {
    // PRE-4 : un Exercice existant reçoit ses paramètres (forme Catalogue v5, R-3) et la
    // projection scalaire unique (AD-3) ; sa référence au Mouvement est conservée.
    await transaction.runAsync(
      `UPDATE activities SET
         type = ?, tour_id = ?, cycle_id = ?, format_id = ?, position = ?,
         execution_mode = ?, duration_seconds = ?, repetition_count = ?,
         series_count = ?, pause_seconds = ?, post_activity_recovery_seconds = ?,
         post_activity_recovery_present = ?, updated_at = ?, side_mode = ?,
         execution_parameters = ?, copy_number = ?, format_key = ?, format_settings = ?
       WHERE id = ? AND session_id = ?`,
      [
        exercise.type,
        tourId,
        cycleId,
        formatId,
        position,
        values.executionMode,
        values.durationSeconds,
        values.repetitionCount,
        values.seriesCount,
        values.pauseSeconds,
        values.postActivityRecoverySeconds,
        values.postActivityRecoveryPresent,
        timestamp,
        values.sideMode,
        values.executionParameters,
        exercise.copyNumber ?? null,
        ...formatSqlValues(exercise.format),
        exercise.id,
        sessionId,
      ],
    );
    return;
  }
  const movementId = await assertOccurrenceMovement(transaction, exercise.type, exercise.sourceMovementId);
  // Membre d'un Format : `format_id` en plus ; sinon colonnes antérieures à la 046 seulement (base v45 des tests de migration).
  const columns = formatId === null ? ACTIVITY_ROW_COLUMNS : `${ACTIVITY_ROW_COLUMNS}, format_id`;
  const placeholders = formatId === null ? ACTIVITY_ROW_PLACEHOLDERS : `${ACTIVITY_ROW_PLACEHOLDERS}, ?`;
  await transaction.runAsync(
    `INSERT INTO activities (${columns})
     VALUES (${placeholders})`,
    [
      exercise.id,
      sessionId,
      tourId,
      exercise.type,
      position,
      values.executionMode,
      values.durationSeconds,
      values.repetitionCount,
      values.seriesCount,
      values.pauseSeconds,
      values.postActivityRecoverySeconds,
      values.postActivityRecoveryPresent,
      timestamp,
      timestamp,
      values.sideMode,
      values.executionParameters,
      movementId,
      exercise.copyNumber ?? null,
      cycleId,
      ...formatSqlValues(exercise.format),
      ...(formatId === null ? [] : [formatId]),
    ],
  );
}

const ACTIVITY_ROW_COLUMNS = `
  id, session_id, tour_id, type,
  position, execution_mode, duration_seconds,
  repetition_count, series_count, pause_seconds, post_activity_recovery_seconds,
  post_activity_recovery_present,
  created_at, updated_at, side_mode, execution_parameters,
  source_movement_id, copy_number, cycle_id,
  format_key, format_settings
`;

/**
 * Liste de paramètres liés DÉRIVÉE de `ACTIVITY_ROW_COLUMNS` — jamais une
 * suite de `?` recopiée à la main.
 */
const ACTIVITY_ROW_PLACEHOLDERS = ACTIVITY_ROW_COLUMNS.split(",")
  .map(() => "?")
  .join(", ");

/** Valeurs SQL d'une Activité (colonnes du CHECK composite d'`activities` et JSON). */
type ActivitySqlValues = {
  readonly executionMode: ActivityRow["execution_mode"];
  readonly durationSeconds: number | null;
  readonly repetitionCount: number | null;
  readonly seriesCount: number | null;
  readonly pauseSeconds: number;
  /** PRE-6 (AD-35) : `value ?? 0` — 0 quand la récupération est absente. */
  readonly postActivityRecoverySeconds: number;
  /** PRE-6 (AD-35) : `value === null ? 0 : 1`. */
  readonly postActivityRecoveryPresent: 0 | 1;
  readonly sideMode: SideMode;
  readonly executionParameters: string | null;
};

/**
 * Ancienne Récupération autonome (D-041, convertie par `migration004`, plus
 * jamais produite) : lue défensivement comme une seule Série chronométrée de
 * sa durée, sans Pause — sa colonne `duration_seconds` est sa seule donnée.
 */
function recoveryExecutionParameters(durationSeconds: number | null): ExecutionParameters {
  return {
    version: EXECUTION_PARAMETERS_VERSION,
    mode: "DURATION",
    series: {
      kind: "UNIFORM",
      count: 1,
      target: durationSeconds !== null && durationSeconds >= 1 ? numberTarget(durationSeconds) : unsetTarget(),
      pauseSeconds: 0,
      // PRE-5 (AD-19, AD-20) : sans charge, aucune phase.
      loadKg: 0,
      workPhases: [],
    },
    sideMode: "UNILATERAL",
    sideOrder: "BY_SIDE",
    sideRecoverySeconds: 0,
    cadenceBeepIntervalSeconds: 0,
    countdownSeconds: 0,
    endSeconds: 0,
    loadEnabled: false,
  };
}

/**
 * Valeurs SQL d'une Activité, à la création comme à la modification
 * (T01-S10 ; T02-S01 : partagée avec `insertActivities`).
 *
 * PRE-4 (story 1.1, AD-3) : les paramètres ont déjà été validés au niveau
 * structurel par `validateCreateSessionInput`/`validateUpdateSessionInput` ;
 * les colonnes historiques reçoivent la projection scalaire UNIQUE
 * (`projectScalars`) et `execution_parameters` la forme Catalogue v5 (PRE-7, R-3 :
 * durées de phase par `phaseId`, sans libellé ; la structure est celle du Mouvement). Les colonnes du
 * CHECK composite sont contrôlées AVANT l'écriture (`assertActivityColumns`,
 * miroir du CHECK de `migration010`) : une Copie dont la projection violerait
 * le CHECK est refusée sans écriture (AC5).
 *
 * Une ancienne Récupération autonome (défense en profondeur, jamais produite
 * par le Domaine — D-041) garde `execution_mode = 'DURATION'`, sans Séries,
 * pause, Récupération attachée, ni JSON, et n'est jamais côtée.
 */
function toActivitySqlValues(activity: {
  readonly type: ActivityType;
  readonly executionParameters: CreateSessionActivityInput["executionParameters"];
  readonly postActivityRecoverySeconds: number | null;
}): ActivitySqlValues {
  const parameters = activity.executionParameters as ExecutionParameters;
  let values: ActivitySqlValues;
  if (activity.type === "RECOVERY") {
    const first = parameters.series.kind === "UNIFORM" ? parameters.series.target : parameters.series.rows[0]!.target;
    values = {
      executionMode: "DURATION",
      durationSeconds: first.kind === "NUMBER" ? first.value : null,
      repetitionCount: null,
      seriesCount: null,
      pauseSeconds: 0,
      postActivityRecoverySeconds: 0,
      postActivityRecoveryPresent: 0,
      sideMode: "UNILATERAL",
      executionParameters: null,
    };
  } else {
    const projection = projectScalars(parameters);
    values = {
      executionMode: projection.executionMode,
      durationSeconds: projection.durationSeconds,
      repetitionCount: projection.repetitionCount,
      seriesCount: projection.seriesCount,
      pauseSeconds: projection.pauseSeconds,
      // PRE-6 (story 1.1, AD-35) : absente → secondes 0, présence 0.
      postActivityRecoverySeconds: activity.postActivityRecoverySeconds ?? 0,
      postActivityRecoveryPresent: activity.postActivityRecoverySeconds === null ? 0 : 1,
      sideMode: projection.sideMode,
      executionParameters: serializeCatalogExecutionParameters(splitResolvedParameters(parameters).parameters),
    };
  }
  assertActivityColumns({
    activity_type: activity.type,
    execution_mode: values.executionMode,
    duration_seconds: values.durationSeconds,
    repetition_count: values.repetitionCount,
    series_count: values.seriesCount,
    pause_seconds: values.pauseSeconds,
    post_activity_recovery_seconds: values.postActivityRecoverySeconds,
  });
  return values;
}

// ---------------------------------------------------------------------------
// Lecture de la structure
// ---------------------------------------------------------------------------

/**
 * En-tête de Séance. V2-PRE-1 (plan §3.3) : la couleur est DÉRIVÉE de l'Étiquette jointe
 * (`label_color`, `NULL` sans Étiquette).
 */
const HEADER_SELECT = `
SELECT
  sessions.id AS session_id,
  sessions.owner_id,
  sessions.name AS session_name,
  sessions.label_id AS label_id,
  labels.color AS label_color,
  sessions.status,
  sessions.archived_at,
  sessions.initial_countdown_seconds,
  sessions.final_phase_seconds,
  sessions.created_at AS session_created_at,
  sessions.updated_at AS session_updated_at,
  sessions.origin,
  sessions.guidance_settings
FROM sessions
LEFT JOIN labels ON labels.id = sessions.label_id`;

/**
 * PRE-8 (E.1) : `allowArchived` — lecture du Catalogue unifié, où une Séance archivée reste
 * consultable. Les lectures d'édition gardent la garde « Séance active » (défense en profondeur).
 */
export type AssembleOptions = { readonly allowArchived?: boolean };

/** Lignes persistées d'une Séance, une requête par table pour toutes les Séances lues. */
export type StoredSession = {
  readonly header: SessionHeaderRow;
  readonly cycles: readonly CycleRow[];
  readonly circuits: readonly CircuitRow[];
  readonly activities: readonly ActivityRow[];
  readonly stopPoints: readonly StopPointRow[];
  /** Lot « Format objet » (migration 046) : Formats de la Séance ; absent ou vide : ancienne forme. */
  readonly formats?: readonly FormatRow[];
};

type AssembledSession = {
  readonly stored: StoredSession;
  readonly structure: SessionStructure<Activity>;
};

/** PRE-8 (epic E) : en-tête et structure assemblés → enregistrement du Catalogue unifié. */
function toCatalogueRecord({ stored, structure }: AssembledSession): CatalogueSessionRecord {
  return {
    id: stored.header.session_id,
    name: stored.header.session_name,
    color: (stored.header.label_color as SessionColor | null) ?? DEFAULT_SESSION_COLOR,
    labelId: stored.header.label_id,
    status: stored.header.status,
    archivedAt: stored.header.archived_at ?? null,
    updatedAt: stored.header.session_updated_at,
    structure,
  };
}

async function readAssembledSession(database: Database, sessionId: string, ownerId: string): Promise<AssembledSession | null> {
  const header = await database.getFirstAsync<SessionHeaderRow>(`${HEADER_SELECT} WHERE sessions.id = ? AND sessions.owner_id = ?`, [
    sessionId,
    ownerId,
  ]);
  return header ? (await readAssembledSessions(database, [header]))[0]! : null;
}

/**
 * Relit et assemble les Séances des en-têtes donnés, dans leur ordre. PRE-7 (R-3, C05) : le
 * contenu courant des Mouvements référencés est lu en une requête par table
 * (`readMovementRecords`).
 */
async function readAssembledSessions(
  database: Database,
  headers: readonly SessionHeaderRow[],
  options: AssembleOptions = {},
): Promise<AssembledSession[]> {
  if (headers.length === 0) {
    return [];
  }
  // Identifiants relus depuis SQLite, jamais une saisie utilisateur : liste de paramètres sûre.
  const ids = headers.map((header) => header.session_id);
  const placeholders = ids.map(() => "?").join(", ");
  const cycles = await database.getAllAsync<CycleRow>(
    `SELECT id, session_id, position, repeat_count FROM cycles WHERE session_id IN (${placeholders})`,
    ids,
  );
  const circuits = await database.getAllAsync<CircuitRow>(
    // PRE-9 (réalignement C.1 du 02/11/2026) : Format d'origine des Circuits porteurs.
    // Lot « Format objet » (migration 046, Q8) : récupération du circuit.
    // D-631 (migration 047) : circuit qui entoure un format de modèle. Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : migration 048.
    `SELECT id, session_id, cycle_id, position, repeat_count, side_mode, nature, format_key, format_settings, origin_model, name, recovery_seconds, parent_tour_id, block_recovery_seconds FROM tours WHERE session_id IN (${placeholders})`,
    ids,
  );
  // PRE-9 (recette iPhone n° 2, constat e, `migration019`) : marque « à vérifier », lue seulement. Migration 046 : Format de l'Exercice.
  const activities = await database.getAllAsync<ActivityRow>(
    `SELECT ${ACTIVITY_ROW_COLUMNS}, phases_to_verify, format_id FROM activities WHERE session_id IN (${placeholders})`,
    ids,
  );
  const formats = await database.getAllAsync<FormatRow>(
    `SELECT id, session_id, tour_id, cycle_id, position, format_key, format_option, format_settings, origin_model, name, block_recovery_seconds FROM formats WHERE session_id IN (${placeholders})`,
    ids,
  );
  const stopPoints = await database.getAllAsync<StopPointRow>(
    `SELECT id, session_id, tour_id, cycle_id, position FROM session_stop_points WHERE session_id IN (${placeholders})`,
    ids,
  );
  const movements = await readMovementRecords(
    database,
    activities.map((row) => row.source_movement_id),
  );
  const bySession = <T extends { readonly session_id: string }>(rows: readonly T[]) => {
    const grouped = new Map<string, T[]>();
    for (const row of rows) {
      grouped.set(row.session_id, [...(grouped.get(row.session_id) ?? []), row]);
    }
    return grouped;
  };
  const cyclesBySession = bySession(cycles);
  const circuitsBySession = bySession(circuits);
  const activitiesBySession = bySession(activities);
  const stopPointsBySession = bySession(stopPoints);
  const formatsBySession = bySession(formats);
  return headers.map((header) => {
    const stored: StoredSession = {
      header,
      cycles: cyclesBySession.get(header.session_id) ?? [],
      circuits: circuitsBySession.get(header.session_id) ?? [],
      activities: activitiesBySession.get(header.session_id) ?? [],
      stopPoints: stopPointsBySession.get(header.session_id) ?? [],
      formats: formatsBySession.get(header.session_id) ?? [],
    };
    return { stored, structure: assembleStructure(stored, movements, options) };
  });
}

/**
 * Rangs d'un conteneur, dans l'ordre. Un rang en double viole le contrat ; un trou (lignes
 * retirées hors repository, cas P39 de PRE-4) est toléré comme auparavant : l'ordre relatif est
 * conservé et les rangs relus sont ceux de cet ordre.
 */
function inRankOrder<T extends { readonly position: number }>(rows: readonly T[]): T[] {
  const ordered = [...rows].sort((a, b) => a.position - b.position);
  ordered.forEach((row, index) => {
    if (index > 0 && ordered[index - 1]!.position === row.position) {
      throw contractError();
    }
  });
  return ordered;
}

/**
 * PRE-8 (A.4) : assemble la structure persistée d'une Séance et contrôle son contrat (défense
 * en profondeur, reflet des CHECK de `migration014` et `migration016`) : Séance active ; Circuit
 * de compte 1..99, direction et nature connues ; Cycle d'au moins un membre (Exercice direct ou
 * Circuit, PRE-9 A.1) ; rangs uniques dans chaque conteneur, y compris le niveau principal
 * partagé par Exercices, Circuits et Cycles et le Cycle partagé par ses Exercices directs et ses
 * Circuits ; au plus un parent par Exercice et par Point ; colonnes de chaque Exercice conformes
 * au CHECK composite ; Points d'arrêt dans un conteneur connu.
 *
 * Champs hérités de l'Exercice : `structuralPosition` et `position` sont ceux de l'ancien
 * modèle lorsque la structure y est représentable (avant, dans, après le Circuit ; rang dans la
 * zone) ; sinon `BEFORE_TOUR` au niveau principal et dans un Cycle, `IN_TOUR` dans un Circuit,
 * avec le rang dans le conteneur.
 */
export function assembleStructure(
  stored: StoredSession,
  movements: ReadonlyMap<string, MovementRecord>,
  options: AssembleOptions = {},
): SessionStructure<Activity> {
  // Lot « Format objet », étape 2 : une Séance sans Format persisté (non migrée, ou sans format) se relit comme avant ; une Séance en
  // Formats est assemblée dans le modèle cible puis abaissée (`formatToLegacy`) pour l'interface et le moteur actuels (étapes 3 et 4).
  if ((stored.formats ?? []).length === 0 && !stored.activities.some((row) => (row.format_id ?? null) !== null) && !stored.circuits.some((row) => (row.parent_tour_id ?? null) !== null)) {
    return assembleLegacyStructure(stored, movements, options);
  }
  return assembleFormatStructure(stored, movements, options);
}

/** Lecture de l'ancienne forme (avant la migration 046, ou séance non migrée), inchangée. */
function assembleLegacyStructure(
  stored: StoredSession,
  movements: ReadonlyMap<string, MovementRecord>,
  options: AssembleOptions = {},
): SessionStructure<Activity> {
  if (stored.header.status !== "ACTIVE" && !(options.allowArchived === true && stored.header.status === "ARCHIVED")) {
    throw contractError();
  }
  for (const circuit of stored.circuits) {
    if (
      !Number.isInteger(circuit.repeat_count) ||
      circuit.repeat_count < CIRCUIT_REPEAT_COUNT_MIN ||
      circuit.repeat_count > CIRCUIT_REPEAT_COUNT_MAX ||
      // V2-BILAT-01 : reflète le `CHECK` de `migration005` sur `tours.side_mode`.
      !SIDE_MODES.includes(circuit.side_mode) ||
      // PRE-6 (AD-34) : une nature inconnue n'est jamais lue comme `TOURS`.
      !isCircuitNature(circuit.nature)
    ) {
      throw contractError();
    }
  }
  for (const cycle of stored.cycles) {
    if (!Number.isInteger(cycle.repeat_count) || cycle.repeat_count < CYCLE_REPEAT_COUNT_MIN) {
      throw contractError();
    }
  }

  const activitiesByContainer = new Map<string | null, ActivityRow[]>();
  const activitiesByCycle = new Map<string, ActivityRow[]>();
  for (const row of stored.activities) {
    assertActivityRow(row);
    const cycleId = row.cycle_id ?? null;
    if (row.tour_id !== null && cycleId !== null) {
      throw contractError();
    }
    if (cycleId !== null) {
      activitiesByCycle.set(cycleId, [...(activitiesByCycle.get(cycleId) ?? []), row]);
    } else {
      activitiesByContainer.set(row.tour_id, [...(activitiesByContainer.get(row.tour_id) ?? []), row]);
    }
  }
  const circuitsByCycle = new Map<string | null, CircuitRow[]>();
  for (const row of stored.circuits) {
    circuitsByCycle.set(row.cycle_id, [...(circuitsByCycle.get(row.cycle_id) ?? []), row]);
  }
  const knownCircuits = new Set(stored.circuits.map((row) => row.id));
  const knownCycles = new Set(stored.cycles.map((row) => row.id));
  if (
    stored.activities.some((row) => row.tour_id !== null && !knownCircuits.has(row.tour_id)) ||
    [...activitiesByCycle.keys()].some((cycleId) => !knownCycles.has(cycleId)) ||
    stored.circuits.some((row) => row.cycle_id !== null && !knownCycles.has(row.cycle_id))
  ) {
    throw contractError();
  }

  const baseCircuitOf = (row: CircuitRow): StructureCircuit<Activity> => ({
    id: row.id,
    repeatCount: row.repeat_count,
    nature: row.nature,
    ...formatField(row),
    ...originModelField(row),
    ...(row.name !== undefined && row.name !== null ? { name: row.name } : {}),
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : migration 048.
    ...blockRecoveryField(row),
    // D-638 (réponse de Hermann du 03/12/2026, « Valeur propre au Circuit ») : repos entre les tours du Circuit standard (migration 046),
    // relu dans le brouillon d'édition et l'instantané. Absent (ancienne forme, `NULL`) : rien n'est porté, la règle Q8 s'applique.
    exercises: inRankOrder(activitiesByContainer.get(row.id) ?? []).map((activity, rank) =>
      toActivity(activity, movements, "IN_TOUR", rank),
    ),
  });
  const circuitOf = (row: CircuitRow): StructureCircuit<Activity> => {
    const circuit = baseCircuitOf(row);
    return circuit.format === undefined ? { ...circuit, ...ownCircuitRecovery(row.recovery_seconds, circuit.exercises) } : circuit;
  };

  type Ranked = { readonly position: number; readonly element: StructureElement<Activity> };
  const main: Ranked[] = [
    ...(activitiesByContainer.get(null) ?? []).map((row) => ({
      position: row.position,
      element: { kind: "EXERCISE" as const, exercise: toActivity(row, movements, "BEFORE_TOUR", row.position) },
    })),
    ...(circuitsByCycle.get(null) ?? []).map((row) => ({
      position: row.position,
      element: { kind: "CIRCUIT" as const, circuit: circuitOf(row) },
    })),
    ...stored.cycles.map((row) => {
      // PRE-9 (A.1, D-451) : Exercices directs et Circuits du Cycle, rang partagé.
      type RankedMember = { readonly position: number; readonly member: StructureCycleMember<Activity> };
      const members = inRankOrder<RankedMember>([
        ...(circuitsByCycle.get(row.id) ?? []).map((circuit) => ({
          position: circuit.position,
          member: { kind: "CIRCUIT" as const, circuit: circuitOf(circuit) },
        })),
        ...(activitiesByCycle.get(row.id) ?? []).map((activity) => ({
          position: activity.position,
          member: { kind: "EXERCISE" as const, exercise: toActivity(activity, movements, "BEFORE_TOUR", activity.position) },
        })),
      ]).map(({ member }, index): StructureCycleMember<Activity> =>
        member.kind === "EXERCISE" ? { kind: "EXERCISE", exercise: { ...member.exercise, position: index } } : member,
      );
      if (members.length === 0) {
        throw contractError();
      }
      return { position: row.position, element: { kind: "CYCLE" as const, cycle: { id: row.id, repeatCount: row.repeat_count, members } } };
    }),
  ];
  // Rang relu d'un Exercice du niveau principal : son index (voir `inRankOrder`).
  const elements = inRankOrder(main).map((ranked, index): StructureElement<Activity> =>
    ranked.element.kind === "EXERCISE" ? { kind: "EXERCISE", exercise: { ...ranked.element.exercise, position: index } } : ranked.element,
  );

  for (const point of stored.stopPoints) {
    const cycleId = point.cycle_id ?? null;
    if (
      (point.tour_id !== null && !knownCircuits.has(point.tour_id)) ||
      (cycleId !== null && (point.tour_id !== null || !knownCycles.has(cycleId)))
    ) {
      throw contractError();
    }
  }
  // Ordre des conteneurs : niveau principal, puis chaque Cycle et Circuit dans l'ordre d'affichage.
  const containerOrder = new Map<string, number>();
  for (const element of elements) {
    if (element.kind === "CYCLE") {
      containerOrder.set(element.cycle.id, containerOrder.size);
    }
    for (const circuit of structureCircuits({ elements: [element] })) {
      containerOrder.set(circuit.id, containerOrder.size);
    }
  }
  const containerRank = (point: StopPointRow) => {
    const container = point.tour_id ?? point.cycle_id ?? null;
    return container === null ? -1 : containerOrder.get(container)!;
  };
  const stopPoints: StructureStopPoint[] = [...stored.stopPoints]
    .sort((a, b) => containerRank(a) - containerRank(b) || a.position - b.position)
    .map((point) => ({
      id: point.id,
      circuitId: point.tour_id,
      ...((point.cycle_id ?? null) !== null ? { cycleId: point.cycle_id } : {}),
      position: point.position,
    }));

  return withLegacyZones({ elements, stopPoints });
}

/**
 * Structure représentable dans l'ancien modèle : les Exercices après le Circuit reprennent la
 * zone `AFTER_TOUR` et leur rang dans cette zone (champs hérités lus par l'interface actuelle).
 */
function withLegacyZones(structure: SessionStructure<Activity>): SessionStructure<Activity> {
  const circuitIndex = structure.elements.findIndex((element) => element.kind === "CIRCUIT");
  // PRE-9 (B.2) : sans Circuit, tous les Exercices restent avant le Circuit (`BEFORE_TOUR`).
  if (circuitIndex < 0 || legacyFromStructure({ elements: structure.elements, stopPoints: [] }) === null) {
    return structure;
  }
  return {
    ...structure,
    elements: structure.elements.map((element, index) =>
      element.kind === "EXERCISE" && index > circuitIndex
        ? { kind: "EXERCISE", exercise: { ...element.exercise, structuralPosition: "AFTER_TOUR", position: index - circuitIndex - 1 } }
        : element,
    ),
  };
}

/** Option relue d'un Format (`formats.format_option`) : admise par sa clé (`null` pour l'AMRAP et le For time), sinon contrat rompu. */
function formatOptionOf(row: FormatRow): FormatOption | null {
  if (!isElementFormatKey(row.format_key)) throw contractError();
  const admitted = formatOptionsOf(row.format_key);
  const option = row.format_option ?? null;
  if (option === null ? admitted.length > 0 : !(FORMAT_OPTIONS as readonly string[]).includes(option) || !admitted.includes(option as FormatOption)) {
    throw contractError();
  }
  return option as FormatOption | null;
}

/** Champs hérités de l'ancien modèle recalculés après abaissement (mêmes règles que `assembleLegacyStructure`). */
function withStructuralPositions(structure: SessionStructure<Activity>): SessionStructure<Activity> {
  const inCircuit = (circuit: StructureCircuit<Activity>): StructureCircuit<Activity> => ({
    ...circuit,
    exercises: circuit.exercises.map((exercise, rank) => ({ ...exercise, structuralPosition: "IN_TOUR", position: rank })),
  });
  return {
    ...structure,
    elements: structure.elements.map((element, index): StructureElement<Activity> => {
      switch (element.kind) {
        case "EXERCISE":
          return { kind: "EXERCISE", exercise: { ...element.exercise, structuralPosition: "BEFORE_TOUR", position: index } };
        case "CIRCUIT":
          return { kind: "CIRCUIT", circuit: inCircuit(element.circuit) };
        case "CYCLE":
          return {
            kind: "CYCLE",
            cycle: {
              ...element.cycle,
              members: element.cycle.members.map((member, rank): StructureCycleMember<Activity> =>
                member.kind === "EXERCISE"
                  ? { kind: "EXERCISE", exercise: { ...member.exercise, structuralPosition: "BEFORE_TOUR", position: rank } }
                  : { kind: "CIRCUIT", circuit: inCircuit(member.circuit) },
              ),
            },
          };
        default: {
          const unreachable: never = element;
          return unreachable;
        }
      }
    }),
  };
}

/**
 * Lot « Format objet », étape 2 (migration 046) : assemble une Séance écrite en Formats dans le modèle cible (`ComposedStructure`),
 * avec les mêmes contrôles de contrat que l'ancienne lecture et ceux du Format (clé, option, réglages, emplacement unique, au moins
 * un exercice, aucun circuit porteur), puis l'abaisse dans l'ancien modèle (`formatToLegacy`) — forme que lisent l'interface et le
 * moteur jusqu'aux étapes 3 et 4. Un Format sans équivalent dans l'ancien modèle (jamais écrit par la migration ni par le dépôt
 * avant l'étape moteur) rompt le contrat.
 */
function assembleFormatStructure(stored: StoredSession, movements: ReadonlyMap<string, MovementRecord>, options: AssembleOptions): SessionStructure<Activity> {
  if (stored.header.status !== "ACTIVE" && !(options.allowArchived === true && stored.header.status === "ARCHIVED")) {
    throw contractError();
  }
  for (const circuit of stored.circuits) {
    if (
      !Number.isInteger(circuit.repeat_count) ||
      circuit.repeat_count < CIRCUIT_REPEAT_COUNT_MIN ||
      circuit.repeat_count > CIRCUIT_REPEAT_COUNT_MAX ||
      !SIDE_MODES.includes(circuit.side_mode) ||
      !isCircuitNature(circuit.nature) ||
      // Une Séance en Formats ne garde aucun circuit porteur (migration 046, D-624 (2)).
      rowFormat(circuit) !== null
    ) {
      throw contractError();
    }
  }
  for (const cycle of stored.cycles) {
    if (!Number.isInteger(cycle.repeat_count) || cycle.repeat_count < CYCLE_REPEAT_COUNT_MIN) {
      throw contractError();
    }
  }
  const knownCircuits = new Set(stored.circuits.map((row) => row.id));
  const knownCycles = new Set(stored.cycles.map((row) => row.id));
  const formatRows = stored.formats ?? [];
  const knownFormats = new Set(formatRows.map((row) => row.id));
  const parentKey = (tourId: string | null, cycleId: string | null) => (tourId !== null ? `t:${tourId}` : cycleId !== null ? `y:${cycleId}` : "main");
  const group = <T,>(entries: readonly (readonly [string, T])[]) => {
    const grouped = new Map<string, T[]>();
    for (const [key, value] of entries) grouped.set(key, [...(grouped.get(key) ?? []), value]);
    return grouped;
  };

  for (const row of formatRows) {
    if ((row.tour_id !== null && (row.cycle_id !== null || !knownCircuits.has(row.tour_id))) || (row.cycle_id !== null && !knownCycles.has(row.cycle_id))) {
      throw contractError();
    }
  }
  const activitiesByFormat = new Map<string, ActivityRow[]>();
  const looseActivities: (readonly [string, ActivityRow])[] = [];
  for (const row of stored.activities) {
    assertActivityRow(row);
    const formatId = row.format_id ?? null;
    const cycleId = row.cycle_id ?? null;
    if (formatId !== null) {
      if (row.tour_id !== null || cycleId !== null || !knownFormats.has(formatId)) throw contractError();
      activitiesByFormat.set(formatId, [...(activitiesByFormat.get(formatId) ?? []), row]);
      continue;
    }
    if (row.tour_id !== null && (cycleId !== null || !knownCircuits.has(row.tour_id))) throw contractError();
    if (cycleId !== null && !knownCycles.has(cycleId)) throw contractError();
    looseActivities.push([parentKey(row.tour_id, cycleId), row]);
  }
  if (stored.circuits.some((row) => row.cycle_id !== null && !knownCycles.has(row.cycle_id))) throw contractError();

  const formatOf = (row: FormatRow): StructureFormat<Activity> => {
    const option = formatOptionOf(row);
    const settings = decodeFormatSettings(row.format_settings);
    const members = inRankOrder(activitiesByFormat.get(row.id) ?? []).map((activity, rank) => toActivity(activity, movements, "IN_TOUR", rank));
    // D-622 (3) : un Format sans exercice n'existe pas.
    if (settings === null || members.length === 0) throw contractError();
    return {
      id: row.id,
      format: { key: row.format_key as ElementFormat["key"], settings },
      option,
      members,
      ...originModelField(row),
      ...(row.name !== null ? { name: row.name } : {}),
      // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : migration 048.
      ...blockRecoveryField(row),
    };
  };

  type Ranked<T> = { readonly position: number; readonly item: T };
  const activitiesByParent = group(looseActivities);
  const formatsByParent = group(formatRows.map((row) => [parentKey(row.tour_id, row.cycle_id), row] as const));
  // D-631 (migration 047) : un format de modèle posé dans un circuit (`parent_tour_id`) est un membre de ce circuit, jamais un circuit
  // de la séance ou d'un cycle ; il ne contient que des exercices.
  const nestedRows = stored.circuits.filter((row) => (row.parent_tour_id ?? null) !== null);
  for (const row of nestedRows) {
    const parent = stored.circuits.find((candidate) => candidate.id === row.parent_tour_id);
    if (row.cycle_id !== null || parent === undefined || (parent.parent_tour_id ?? null) !== null || (row.origin_model ?? null) === null || (row.format_key ?? null) !== null) throw contractError();
  }
  const circuitsByCycle = group(stored.circuits.filter((row) => (row.parent_tour_id ?? null) === null).map((row) => [row.cycle_id ?? "main", row] as const));
  const modelsByParent = group(nestedRows.map((row) => [row.parent_tour_id!, row] as const));
  const modelOf = (row: CircuitRow): StructureModelFormat<Activity> => {
    const members = inRankOrder(activitiesByParent.get(`t:${row.id}`) ?? []).map((activity, rank) => toActivity(activity, movements, "IN_TOUR", rank));
    if (members.length === 0 || (formatsByParent.get(`t:${row.id}`) ?? []).length > 0) throw contractError();
    return {
      id: row.id,
      originModel: originModelField(row).originModel!,
      ...(row.name !== undefined && row.name !== null ? { name: row.name } : {}),
      nature: row.nature,
      repeatCount: row.repeat_count,
      members,
      // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : migration 048.
      ...blockRecoveryField(row),
    };
  };

  const circuitOf = (row: CircuitRow): ComposedCircuit<Activity> => ({
    id: row.id,
    repeatCount: row.repeat_count,
    nature: row.nature,
    ...originModelField(row),
    ...(row.name !== undefined && row.name !== null ? { name: row.name } : {}),
    recoverySeconds: row.recovery_seconds ?? null,
    // Décision de Hermann du 07/12/2026 (« C'est une récupération entre les blocs ») : migration 048.
    ...blockRecoveryField(row),
    members: inRankOrder<Ranked<ComposedCircuitMember<Activity>>>([
      ...(activitiesByParent.get(`t:${row.id}`) ?? []).map((activity) => ({ position: activity.position, item: { kind: "EXERCISE" as const, exercise: toActivity(activity, movements, "IN_TOUR", activity.position) } })),
      ...(formatsByParent.get(`t:${row.id}`) ?? []).map((format) => ({ position: format.position, item: { kind: "FORMAT" as const, format: formatOf(format) } })),
      ...(modelsByParent.get(row.id) ?? []).map((model) => ({ position: model.position, item: { kind: "MODEL" as const, model: modelOf(model) } })),
    ]).map((ranked) => ranked.item),
  });
  const cycleMembers = (cycleId: string): ComposedCycleMember<Activity>[] =>
    inRankOrder<Ranked<ComposedCycleMember<Activity>>>([
      ...(activitiesByParent.get(`y:${cycleId}`) ?? []).map((activity) => ({ position: activity.position, item: { kind: "EXERCISE" as const, exercise: toActivity(activity, movements, "BEFORE_TOUR", activity.position) } })),
      ...(circuitsByCycle.get(cycleId) ?? []).map((circuit) => ({ position: circuit.position, item: { kind: "CIRCUIT" as const, circuit: circuitOf(circuit) } })),
      ...(formatsByParent.get(`y:${cycleId}`) ?? []).map((format) => ({ position: format.position, item: { kind: "FORMAT" as const, format: formatOf(format) } })),
    ]).map((ranked) => ranked.item);
  const elements = inRankOrder<Ranked<ComposedElement<Activity>>>([
    ...(activitiesByParent.get("main") ?? []).map((activity) => ({ position: activity.position, item: { kind: "EXERCISE" as const, exercise: toActivity(activity, movements, "BEFORE_TOUR", activity.position) } })),
    ...(circuitsByCycle.get("main") ?? []).map((circuit) => ({ position: circuit.position, item: { kind: "CIRCUIT" as const, circuit: circuitOf(circuit) } })),
    ...(formatsByParent.get("main") ?? []).map((format) => ({ position: format.position, item: { kind: "FORMAT" as const, format: formatOf(format) } })),
    ...stored.cycles.map((cycle) => {
      const members = cycleMembers(cycle.id);
      if (members.length === 0) throw contractError();
      return { position: cycle.position, item: { kind: "CYCLE" as const, cycle: { id: cycle.id, repeatCount: cycle.repeat_count, members } } };
    }),
  ]).map((ranked) => ranked.item);

  for (const point of stored.stopPoints) {
    const cycleId = point.cycle_id ?? null;
    if ((point.tour_id !== null && !knownCircuits.has(point.tour_id)) || (cycleId !== null && (point.tour_id !== null || !knownCycles.has(cycleId)))) {
      throw contractError();
    }
  }
  const lowered = formatToLegacy<Activity, StructureStopPoint>({ elements, stopPoints: [] });
  if (lowered.status !== "LOWERED") throw contractError();
  const legacyElements = withStructuralPositions({ elements: lowered.structure.elements, stopPoints: [] }).elements;
  return withLegacyZones({ elements: legacyElements, stopPoints: orderedStopPoints(legacyElements, stored.stopPoints) });
}

/** Points d'arrêt dans l'ordre d'affichage : niveau principal, puis chaque Cycle et Circuit dans l'ordre, puis position. */
function orderedStopPoints(elements: readonly StructureElement<Activity>[], rows: readonly StopPointRow[]): StructureStopPoint[] {
  const containerOrder = new Map<string, number>();
  for (const element of elements) {
    if (element.kind === "CYCLE") {
      containerOrder.set(element.cycle.id, containerOrder.size);
    }
    for (const circuit of structureCircuits({ elements: [element] })) {
      containerOrder.set(circuit.id, containerOrder.size);
    }
  }
  const containerRank = (point: StopPointRow) => {
    const container = point.tour_id ?? point.cycle_id ?? null;
    return container === null ? -1 : (containerOrder.get(container) ?? Number.MAX_SAFE_INTEGER);
  };
  return [...rows]
    .sort((a, b) => containerRank(a) - containerRank(b) || a.position - b.position)
    .map((point) => ({
      id: point.id,
      circuitId: point.tour_id,
      ...((point.cycle_id ?? null) !== null ? { cycleId: point.cycle_id } : {}),
      position: point.position,
    }));
}

const STRUCTURAL_ORDER: readonly StructuralPosition[] = ["BEFORE_TOUR", "IN_TOUR", "AFTER_TOUR"];

/** Champs de Séance communs aux deux lectures. */
function sessionBase(header: SessionHeaderRow) {
  return {
    id: header.session_id,
    ownerId: header.owner_id,
    name: header.session_name,
    // V2-PRE-1 (plan §3.3) : couleur DÉRIVÉE de l'Étiquette jointe — présentation neutre sans Étiquette.
    color: (header.label_color as SessionColor | null) ?? DEFAULT_SESSION_COLOR,
    labelId: header.label_id,
    status: "ACTIVE" as const,
    initialCountdownSeconds: header.initial_countdown_seconds,
    finalPhaseSeconds: header.final_phase_seconds,
    createdAt: header.session_created_at,
    updatedAt: header.session_updated_at,
    // PRE-9 (C.1, FMT-02) : origine de création, absente si inconnue ; valeur hors liste → contrat rompu.
    ...originField(header.origin ?? null),
    // Fin de PRE-10 : guidage propre à la Séance, absent quand elle suit le Profil.
    ...guidanceFieldOf(header),
  };
}

function originField(origin: string | null): { readonly origin?: SessionOrigin } {
  if (origin === null) {
    return {};
  }
  if (!isSessionOrigin(origin)) {
    throw contractError();
  }
  return { origin };
}

function toStructuredSession(assembled: AssembledSession): StructuredSession {
  return { ...sessionBase(assembled.stored.header), structure: assembled.structure };
}

/**
 * Projection dans l'ancien modèle (interface actuelle) : zones avant, dans et après le Circuit,
 * Points d'arrêt par portée (ordre D-061 puis position). Le Cycle technique n'est plus persisté
 * (`migration014`) : son identifiant est celui de la Séance. Une structure plus riche lève
 * `SessionStructureNotRepresentableError`.
 */
export function toLegacySession(assembled: AssembledSession): Session {
  const header = assembled.stored.header;
  const legacy = legacyFromStructure(assembled.structure);
  if (legacy === null) {
    throw new SessionStructureNotRepresentableError(header.session_id);
  }
  const { beforeTour, tour, afterTour } = legacy.composition;
  const stopPoints: StopPoint[] = [...legacy.stopPoints]
    .sort((a, b) => STRUCTURAL_ORDER.indexOf(a.scope) - STRUCTURAL_ORDER.indexOf(b.scope) || a.position - b.position)
    .map((point) => ({ id: point.id, scope: point.scope, position: point.position }));
  return {
    ...sessionBase(header),
    // V2-PRE-1 : absent plutôt que `[]` quand la Séance ne porte aucun Point d'arrêt.
    ...(stopPoints.length > 0 ? { stopPoints } : {}),
    structure: assembled.structure,
    cycle: {
      id: header.session_id,
      position: 1,
      repeatCount: 1,
      // Champs optionnels (T01-S10) : absents quand la zone est vide.
      ...(beforeTour.length > 0 ? { beforeTour } : {}),
      ...(afterTour.length > 0 ? { afterTour } : {}),
      tour: {
        id: tour.id,
        position: 1,
        repeatCount: tour.repeatCount,
        nature: tour.nature,
        exercises: tour.exercises,
      },
    },
  };
}

function toSummary(assembled: AssembledSession, bodyZoneNames: readonly string[]): SessionSummary {
  const header = assembled.stored.header;
  const duration = computeStructureDuration(assembled.structure);
  const legacy = legacyFromStructure({ elements: assembled.structure.elements, stopPoints: [] });
  return {
    id: header.session_id,
    name: header.session_name,
    color: (header.label_color as SessionColor | null) ?? DEFAULT_SESSION_COLOR,
    labelId: header.label_id,
    // T02-S01, D-449 §6 : Exercices RÉELLEMENT COMPOSÉS, chacun une seule fois.
    activityCount: countStructureExercises(assembled.structure),
    estimatedDurationSeconds: duration.seconds,
    // `isEstimatedDurationApproximate` reste le drapeau historique « ≥ » ;
    // `durationKind` porte la nature complète (exact / ≈ / ≥).
    isEstimatedDurationApproximate: duration.kind === "lowerBound",
    durationKind: duration.kind,
    // Compte du Circuit unique de l'ancien modèle ; 1 pour une structure plus riche, dont la
    // présentation relève du Catalogue unique (Epic E).
    tourRepeatCount: legacy?.composition.tour.repeatCount ?? 1,
    updatedAt: header.session_updated_at,
    categoryNames: [],
    bodyZoneNames,
  };
}

/**
 * Noms des Zones corporelles couvertes par chacune des Séances données
 * (T01-S09, correction VISUAL tentative 2, point B) — union SANS PERTE de
 * `bodyZoneIds` de TOUTES les Activités persistées de chaque Séance (jamais
 * une seule Activité), dédupliquée puis ordonnée selon le référentiel
 * (`BODY_ZONES`, `order` croissant) — jamais l'ordre d'insertion en base.
 * PRE-7 (R-3, C05) : Zones lues dans le Mouvement de chaque occurrence.
 */
async function getBodyZoneNamesBySession(
  database: Database,
  sessionIds: readonly string[],
): Promise<ReadonlyMap<string, readonly string[]>> {
  if (sessionIds.length === 0) {
    return new Map();
  }
  // `sessionIds` provient toujours de lignes déjà relues depuis SQLite
  // (jamais une saisie utilisateur directe) : la construction de la liste
  // de paramètres liés ci-dessous reste sûre.
  const placeholders = sessionIds.map(() => "?").join(", ");
  const rows = await database.getAllAsync<{ session_id: string; body_zone_id: string }>(
    `SELECT DISTINCT activities.session_id AS session_id, movement_body_zones.body_zone_id AS body_zone_id
     FROM activities
     JOIN movement_body_zones ON movement_body_zones.movement_id = activities.source_movement_id
     WHERE activities.session_id IN (${placeholders})`,
    sessionIds,
  );

  const idsBySession = new Map<string, Set<string>>();
  for (const row of rows) {
    const ids = idsBySession.get(row.session_id) ?? new Set<string>();
    ids.add(row.body_zone_id);
    idsBySession.set(row.session_id, ids);
  }

  const namesBySession = new Map<string, readonly string[]>();
  for (const [sessionId, ids] of idsBySession) {
    const names = BODY_ZONES.filter((zone) => ids.has(zone.id))
      .sort((a, b) => a.order - b.order)
      .map((zone) => bodyZoneDisplayName(zone.id, zone.name));
    namesBySession.set(sessionId, names);
  }
  return namesBySession;
}

/**
 * PRE-4 (story 1.1, AD-3) : paramètres d'une ligne d'occurrence. PRE-7 (R-3,
 * D-445 C05) : forme Catalogue v5 (`readCatalogExecutionParameters`, strict :
 * NULL, JSON corrompu ou autre version → `ExecutionParametersDataError`),
 * résolue avec la structure COURANTE des phases du Mouvement
 * (`resolveCatalogParameters` : une phase sans durée reste manquante, jamais
 * inventée). Une ancienne Récupération autonome est lue défensivement depuis sa
 * durée.
 */
function rowExecutionParameters(
  type: ActivityType,
  json: string | null,
  durationSeconds: number | null,
  movement: MovementRecord | undefined,
): ExecutionParameters {
  if (type === "RECOVERY") {
    return recoveryExecutionParameters(durationSeconds);
  }
  if (!movement) {
    throw contractError();
  }
  return resolveCatalogParameters(movement.movement.phases, readCatalogExecutionParameters(json)).parameters;
}

function toActivity(
  row: ActivityRow,
  movements: ReadonlyMap<string, MovementRecord>,
  structuralPosition: StructuralPosition,
  position: number,
): Activity {
  const isRecovery = row.type === "RECOVERY";
  const record = movements.get(row.source_movement_id);
  const executionParameters = rowExecutionParameters(row.type, row.execution_parameters, row.duration_seconds, record);
  const movement = record?.movement;
  return {
    executionParameters,
    // PRE-7 (R-3, C05) : contenu courant lu dans le Mouvement, jamais dans l'occurrence.
    categoryId: movement?.categoryId ?? null,
    media: isRecovery
      ? []
      : (record?.mediaLinks ?? []).map((link) => ({
          id: link.id,
          activityId: row.id,
          assetId: link.assetId,
          position: link.position,
          asset: link.asset,
        })),
    sourceMovementId: row.source_movement_id,
    copyNumber: row.copy_number,
    // PRE-9 (C.1) : Format porté par l'Exercice ; absent pour un Exercice libre.
    ...formatField(row),
    // PRE-9 (recette iPhone n° 2, constat e, `migration019`) : phases « à vérifier » ; absent sans
    // marque. Jamais écrite par l'enregistrement de la Séance (UPDATE et INSERT l'ignorent : conservée
    // en place, absente d'une nouvelle ligne) ; posée par l'enregistrement d'un Mouvement, retirée à
    // l'ouverture de la feuille (`acknowledgeParametersToVerify`).
    ...phasesToVerifyField(row.phases_to_verify),
    id: row.id,
    type: row.type,
    structuralPosition,
    position,
    name: movement?.name ?? "",
    // PRE-6 (story 1.1, AD-35) : `null` quand elle est absente
    // (`post_activity_recovery_present = 0`, `migration011`) ; une ancienne
    // ligne `RECOVERY` n'en porte jamais (`CHECK` SQL).
    postActivityRecoverySeconds:
      !isRecovery && row.post_activity_recovery_present === 1 ? row.post_activity_recovery_seconds : null,
    instruction: movement?.description ?? null,
    bodyZoneIds: isRecovery ? [] : [...(movement?.bodyZoneIds ?? [])],
    // V2-BILAT-01 : direction relue des paramètres (AD-3) ; une Récupération
    // n'est jamais elle-même côtée (D-041).
    sideMode: executionParameters.sideMode,
  };
}

/** Colonnes du CHECK composite d'`activities` (type, Mode et scalaires projetés). */
export type ActivityCheckColumns = {
  readonly activity_type: string;
  readonly execution_mode: string;
  readonly duration_seconds: number | null;
  readonly repetition_count: number | null;
  readonly series_count: number | null;
  readonly pause_seconds: number;
  readonly post_activity_recovery_seconds: number;
};

function between(value: number | null, min: number, max: number): boolean {
  return value !== null && value >= min && value <= max;
}

/**
 * Miroir exact du CHECK composite d'`activities` posé par `migration010`
 * (PRE-4, story 1.1, AD-4) et repris à l'identique par `migration013` et `migration014` :
 * bornes de `migration004` (Durée 1..5999, Répétitions ≥ 1, Pauses et Récupération 0..5999,
 * N ≥ 1), deux Modes seulement, cible scalaire NULL admise en Durée et en Répétitions, jamais
 * les deux cibles non nulles ; branche `RECOVERY` inchangée. Sa parité avec le CHECK réel est
 * vérifiée par un test (`node:sqlite`).
 */
export function satisfiesActivityCheck(row: ActivityCheckColumns): boolean {
  const pause = ACTIVITY_STORAGE_BOUNDS.pauseSeconds;
  const recovery = ACTIVITY_STORAGE_BOUNDS.postActivityRecoverySeconds;
  const duration = ACTIVITY_STORAGE_BOUNDS.durationTarget;
  if (row.activity_type === "EXERCISE") {
    if (row.series_count === null || row.series_count < ACTIVITY_STORAGE_BOUNDS.seriesCountMin) {
      return false;
    }
    if (!between(row.pause_seconds, pause.min, pause.max) || !between(row.post_activity_recovery_seconds, recovery.min, recovery.max)) {
      return false;
    }
    if (row.execution_mode === "DURATION") {
      return row.repetition_count === null && (row.duration_seconds === null || between(row.duration_seconds, duration.min, duration.max));
    }
    if (row.execution_mode === "REPETITIONS") {
      return (
        row.duration_seconds === null &&
        (row.repetition_count === null || row.repetition_count >= ACTIVITY_STORAGE_BOUNDS.repetitionTargetMin)
      );
    }
    // Recette du 08/12/2026 (« 3 séries de 400 m, je ne peux pas enregistrer la séance ») : miroir de la branche `DISTANCE`
    // du CHECK composite (`migration049`), absente jusque-là — toute Séance en Distance était refusée avant écriture.
    if (row.execution_mode === "DISTANCE") {
      return row.duration_seconds === null && row.repetition_count === null;
    }
    return false;
  }
  if (row.activity_type === "RECOVERY") {
    return (
      row.execution_mode === "DURATION" &&
      between(row.duration_seconds, duration.min, duration.max) &&
      row.repetition_count === null &&
      row.series_count === null &&
      row.pause_seconds === 0 &&
      row.post_activity_recovery_seconds === 0
    );
  }
  return false;
}

/** Contrôle avant écriture : une Activité dont les colonnes violeraient le CHECK est refusée (AC5, P44). */
function assertActivityColumns(row: ActivityCheckColumns): void {
  if (!satisfiesActivityCheck(row)) {
    throw contractError();
  }
}

/**
 * Défense en profondeur au ré-assemblage : direction connue (`migration005`), présence de la
 * récupération cohérente (`migration011`, AD-35 : absente ⇒ 0 seconde), colonnes conformes au
 * CHECK composite (`satisfiesActivityCheck`).
 */
export function assertActivityRow(row: ActivityRow): void {
  const present = row.post_activity_recovery_present;
  if (
    !SIDE_MODES.includes(row.side_mode) ||
    (present !== 0 && present !== 1) ||
    (present === 0 && row.post_activity_recovery_seconds !== 0)
  ) {
    throw contractError();
  }
  assertActivityColumns({ ...row, activity_type: row.type });
}

/** Guidage sonore validé pour la Séance (`migration029`), absent quand la colonne est `NULL`. */
function guidanceFieldOf(header: SessionHeaderRow) {
  const guidance = guidanceFromColumn(header.guidance_settings);
  return guidance === undefined ? {} : { guidance };
}
