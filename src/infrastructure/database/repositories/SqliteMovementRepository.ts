import * as Crypto from "expo-crypto";

import {
  isStoredSpecialtyExcess,
  normalizeMovementName,
  validateMovement,
  type Movement,
  type MovementGesturalFamily,
  type MovementPhase,
} from "@/domain/activities/Movement";
import {
  DuplicateMovementNameError,
  type ArchiveMovementOutcome,
  type CreateVariantOutcome,
  type DeleteArchivedMovementOutcome,
  type DeleteMovementOutcome,
  type RestoreMovementOutcome,
  type MovementFamilyOutcome,
  type MovementGroupOutcome,
  type MovementPriorMemberships,
  type MovementRepository,
} from "@/domain/activities/MovementRepository";
import {
  readCatalogExecutionParameters,
  serializeCatalogExecutionParameters,
  type CatalogExecutionParameters,
} from "@/domain/activities/ExecutionParameters";
import {
  addedPhaseDefaults,
  decodePhasesToVerify,
  encodePhasesToVerify,
  fillEmptyPhaseDurations,
  mergePhasesToVerify,
} from "@/domain/activities/parametersToVerify";
import { canonicalSpecialtyIds, specialtyRank } from "@/domain/catalogue/dimensionReferentials";
import type { DraftMediaItem, MediaLinkInput } from "@/domain/media/ActivityMedia";
import type { MediaAsset } from "@/domain/media/MediaAsset";
import type { Database } from "@/infrastructure/database/Database";
import type {
  MovementAliasRow,
  MovementBodyZoneRow,
  MovementEquipmentRow,
  MovementMediaRow,
  MovementSpecialtyRow,
  MovementPhaseRow,
  MovementRow,
} from "@/infrastructure/database/types/DatabaseRows";

import { ensureMediaAssets, JOINED_ASSET_COLUMNS, mapJoinedAsset } from "./SqliteMediaRepository";

type UuidFactory = () => string;

/**
 * PRE-7 (A1.2, D-437, D-439, MFN-01 à MFN-05, MFN-08) — persistance SQLite du
 * Mouvement (`migration012` : `movements`, `movement_phases`,
 * `movement_body_zones`, `movement_media`). Les fonctions transactionnelles
 * exportées (`insertMovement`, `updateMovementContent`, `readMovementRecords`,
 * `countMovementOccurrences`) sont réutilisées par le repository des Séances, dans
 * SA transaction : création et correction depuis une Séance. [PRE-9 A.3 du
 * 04/11/2026 : le repository des anciennes définitions du Catalogue est retiré.]
 *
 * PRE-7 (R-3, `migration013`, D-445 C01, C03, C05) : nom principal unique sur la
 * clé canonique — contrôlé avant l'écriture et garanti par l'index UNIQUE en
 * écriture concurrente, les deux traduits en `DuplicateMovementNameError` ; alias
 * (`movement_aliases`) ; plus d'indicateur « déjà utilisé » ; les occurrences de
 * Séance référencent le Mouvement par clé étrangère RESTRICT et lisent son contenu.
 *
 * Aucun ramassage automatique (MFN-04) ; suppression refusée si une occurrence de
 * Séance référence le Mouvement (MFN-03, R-3 ; [PRE-9 A.3 du 04/11/2026 : les
 * anciennes définitions, supprimées par la migration 021, ne comptent plus]) ; les filiations des copies ne sont jamais
 * lues ni modifiées. Groupe de niveaux (MFN-05, D-439) : identifiant et clé de
 * tri toujours ensemble, au plus un groupe ; les clés sont renumérotées
 * 0..n-1 dans l'ordre du groupe à chaque opération (aucun rang persisté : le
 * rang reste dérivé de l'ordre des clés).
 */

/**
 * Contenu d'un Mouvement à écrire : `media` est une liste de liens (asset
 * complet pour un fichier fraîchement préparé, créé dans la même transaction ;
 * simple identifiant pour un asset déjà persisté, jamais réécrit).
 */
export type MovementContent = Omit<Movement, "media"> & { readonly media: readonly MediaLinkInput[] };

/** Lien de média relu, avec son identité propre et sa position. */
export type MovementMediaLink = {
  readonly id: string;
  readonly assetId: string;
  readonly position: number;
  readonly asset: MediaAsset;
};

/** Mouvement relu, avec ses liens de médias et ses dates. */
export type MovementRecord = {
  readonly movement: Movement;
  readonly mediaLinks: readonly MovementMediaLink[];
  readonly createdAt: string;
  readonly updatedAt: string;
};

/**
 * PRE-7 (R-3, C01) : refuse un nom dont la clé canonique est déjà celle d'un AUTRE
 * Mouvement (`DuplicateMovementNameError`). L'index UNIQUE reste la garantie finale.
 */
async function assertNameAvailable(transaction: Database, movementId: string, name: string): Promise<void> {
  const key = normalizeMovementName(name);
  const taken = await transaction.getFirstAsync<{ id: string }>(
    "SELECT id FROM movements WHERE normalized_name = ? AND id <> ? LIMIT 1",
    [key, movementId],
  );
  if (taken) {
    throw new DuplicateMovementNameError(key);
  }
}

/** Violation de l'index UNIQUE du nom (écriture concurrente) → `DuplicateMovementNameError`. */
async function withNameUniqueness<T>(name: string, write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message) && /normalized_name/i.test(error.message)) {
      throw new DuplicateMovementNameError(normalizeMovementName(name));
    }
    throw error;
  }
}

async function replaceAliases(transaction: Database, movementId: string, aliases: readonly string[]): Promise<void> {
  await transaction.runAsync("DELETE FROM movement_aliases WHERE movement_id = ?", [movementId]);
  for (const [position, alias] of aliases.entries()) {
    await transaction.runAsync(
      "INSERT INTO movement_aliases (movement_id, position, alias, normalized_alias) VALUES (?, ?, ?, ?)",
      [movementId, position, alias, normalizeMovementName(alias)],
    );
  }
}

/** Contrôle de l'entrée (lève) : `validateMovement`, médias contrôlés à part (liens). */
function validatedContent(content: MovementContent): MovementContent {
  const result = validateMovement({ ...content, media: [] });
  if (!result.ok) {
    throw new Error(
      `Invalid movement: ${result.violations.map((violation) => `${violation.field} ${violation.code}`).join(", ")}.`,
    );
  }
  if (content.media.some((item) => item.assetId.trim().length === 0)) {
    throw new Error("Invalid movement: movement.media REQUIRED.");
  }
  return { ...result.value, media: content.media };
}

/**
 * PRE-9 A.2b (`migration018`) : la durée par défaut d'une phase est écrite si elle est renseignée ;
 * `null` ou absente → `NULL`. `kept` (mise à jour) : durées enregistrées par identité de phase,
 * reprises pour une phase reçue SANS durée renseignée (`undefined`) — structure reconstruite depuis
 * les paramètres d'un Exercice (Séance, Catalogue) : l'Exercice ne réécrit jamais le Mouvement.
 */
async function insertPhases(
  transaction: Database,
  movementId: string,
  phases: readonly MovementPhase[],
  kept: ReadonlyMap<number, number | null> = new Map(),
): Promise<void> {
  for (const [position, phase] of phases.entries()) {
    const durationSeconds = phase.durationSeconds !== undefined ? phase.durationSeconds : (kept.get(phase.id) ?? null);
    await transaction.runAsync(
      "INSERT INTO movement_phases (movement_id, phase_id, position, label, duration_seconds) VALUES (?, ?, ?, ?, ?)",
      [movementId, phase.id, position, phase.label, durationSeconds],
    );
  }
}

async function insertBodyZones(transaction: Database, movementId: string, bodyZoneIds: readonly string[]): Promise<void> {
  for (const bodyZoneId of bodyZoneIds) {
    await transaction.runAsync("INSERT INTO movement_body_zones (movement_id, body_zone_id) VALUES (?, ?)", [
      movementId,
      bodyZoneId,
    ]);
  }
}

async function insertEquipment(transaction: Database, movementId: string, equipmentIds: readonly string[]): Promise<void> {
  for (const equipmentId of equipmentIds) {
    await transaction.runAsync("INSERT INTO movement_equipment (movement_id, equipment_id) VALUES (?, ?)", [movementId, equipmentId]);
  }
}

/** Spécialités d'un mouvement personnel (`migration080`, 27/12/2026), même patron que le matériel. */
async function insertSpecialties(transaction: Database, movementId: string, specialtyIds: readonly string[]): Promise<void> {
  for (const specialtyId of specialtyIds) {
    await transaction.runAsync("INSERT INTO movement_specialties (movement_id, specialty_id) VALUES (?, ?)", [movementId, specialtyId]);
  }
}

/** Familles gestuelles d'un mouvement personnel (`migration084`, 31/12/2026), dans l'ordre de saisie, même patron que les spécialités. */
async function insertGesturalFamilies(transaction: Database, movementId: string, families: readonly MovementGesturalFamily[]): Promise<void> {
  for (const [position, family] of families.entries()) {
    await transaction.runAsync(
      "INSERT INTO movement_gestural_families (movement_id, catalogue_id, family_id, label, position) VALUES (?, ?, ?, ?, ?)",
      [movementId, family.catalogueId, family.id, family.label, position],
    );
  }
}

/**
 * Remplace les liens de médias du Mouvement (position = rang du tableau). Les
 * assets ne sont jamais supprimés ; un asset invalide ou absent annule la
 * transaction. `mediaId` fournit l'identité de chaque lien.
 */
export async function replaceMovementMediaLinks(
  transaction: Database,
  movementId: string,
  media: readonly MediaLinkInput[],
  mediaId: (position: number) => string,
): Promise<void> {
  await ensureMediaAssets(transaction, media);
  await transaction.runAsync("DELETE FROM movement_media WHERE movement_id = ?", [movementId]);
  for (const [position, item] of media.entries()) {
    await transaction.runAsync(
      "INSERT INTO movement_media (id, movement_id, asset_id, position) VALUES (?, ?, ?, ?)",
      [mediaId(position), movementId, item.assetId, position],
    );
  }
}

/**
 * Insère un Mouvement complet dans la transaction courante (ligne, phases,
 * Zones, médias). `mediaId` fournit l'identité des liens de médias : une
 * fabrique d'identifiants (Catalogue) ou une identité dérivée (Mouvement local
 * d'une Séance, qui ne consomme aucun identifiant supplémentaire).
 */
export async function insertMovement(
  transaction: Database,
  content: MovementContent,
  timestamp: string,
  mediaId: (position: number) => string,
): Promise<void> {
  const movement = validatedContent(content);
  await assertNameAvailable(transaction, movement.id, movement.name);
  await withNameUniqueness(movement.name, () =>
    transaction.runAsync(
      `INSERT INTO movements (
        id, name, normalized_name, description, category_id, next_phase_id,
        level_group_id, level_sort_key, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        movement.id,
        movement.name,
        normalizeMovementName(movement.name),
        movement.description,
        movement.categoryId,
        movement.nextPhaseId,
        movement.levelGroup?.groupId ?? null,
        movement.levelGroup?.sortKey ?? null,
        timestamp,
        timestamp,
      ],
    ),
  );
  await replaceAliases(transaction, movement.id, movement.aliases);
  await insertPhases(transaction, movement.id, movement.phases);
  await insertBodyZones(transaction, movement.id, movement.bodyZoneIds);
  await insertEquipment(transaction, movement.id, movement.equipmentIds ?? []);
  await insertSpecialties(transaction, movement.id, movement.specialtyIds ?? []);
  await insertGesturalFamilies(transaction, movement.id, movement.gesturalFamilies ?? []);
  await replaceMovementMediaLinks(transaction, movement.id, movement.media, mediaId);
}

/**
 * Réécrit le contenu partagé d'un Mouvement existant (nom, alias, description,
 * Catégorie, Zones, structure et compteur de phase), dans la transaction
 * courante. `media` `undefined` conserve les liens. Le groupe de niveaux n'est
 * jamais modifié ici (MFN-05 : opérations de groupe dédiées). Le compteur ne
 * recule jamais. Un nom déjà pris par un autre Mouvement lève
 * `DuplicateMovementNameError` (C01).
 */
export async function updateMovementContent(
  transaction: Database,
  content: Omit<MovementContent, "media"> & { readonly media?: readonly MediaLinkInput[] },
  timestamp: string,
  mediaId: (position: number) => string,
): Promise<void> {
  const movement = validatedContent({ ...content, media: content.media ?? [] });
  await assertNameAvailable(transaction, movement.id, movement.name);
  const result = await withNameUniqueness(movement.name, () =>
    transaction.runAsync(
      `UPDATE movements SET name = ?, normalized_name = ?, description = ?, category_id = ?,
         next_phase_id = MAX(next_phase_id, ?), updated_at = ?
       WHERE id = ?`,
      [
        movement.name,
        normalizeMovementName(movement.name),
        movement.description,
        movement.categoryId,
        movement.nextPhaseId,
        timestamp,
        movement.id,
      ],
    ),
  );
  if (result.changes !== 1) {
    throw new Error("Expected exactly one movement row to be updated.");
  }
  await replaceAliases(transaction, movement.id, movement.aliases);
  const storedDurations = await transaction.getAllAsync<{ phase_id: number; duration_seconds: number | null }>(
    "SELECT phase_id, duration_seconds FROM movement_phases WHERE movement_id = ?",
    [movement.id],
  );
  await transaction.runAsync("DELETE FROM movement_phases WHERE movement_id = ?", [movement.id]);
  const stored = new Map(storedDurations.map((row) => [row.phase_id, row.duration_seconds] as const));
  await insertPhases(transaction, movement.id, movement.phases, stored);
  // Recette iPhone n° 2 du 31/10/2026 (constat e) : valeurs par défaut ajoutées → durées vides des
  // Exercices liés, marquées « à vérifier », dans la même transaction.
  await propagateAddedPhaseDefaults(
    transaction,
    movement.id,
    addedPhaseDefaults(stored, movement.phases),
    movement.phases.map((phase) => phase.id),
  );
  await transaction.runAsync("DELETE FROM movement_body_zones WHERE movement_id = ?", [movement.id]);
  await insertBodyZones(transaction, movement.id, movement.bodyZoneIds);
  // Matériel (24/12/2026) : absent du contenu, celui du Mouvement est conservé.
  if (movement.equipmentIds !== undefined) {
    await transaction.runAsync("DELETE FROM movement_equipment WHERE movement_id = ?", [movement.id]);
    await insertEquipment(transaction, movement.id, movement.equipmentIds);
  }
  // Spécialités (27/12/2026) : même règle que le matériel ; absentes du contenu, celles du Mouvement sont conservées.
  if (movement.specialtyIds !== undefined) {
    await transaction.runAsync("DELETE FROM movement_specialties WHERE movement_id = ?", [movement.id]);
    await insertSpecialties(transaction, movement.id, movement.specialtyIds);
  }
  // Familles gestuelles (31/12/2026) : même règle ; absentes du contenu, celles du Mouvement sont conservées.
  if (movement.gesturalFamilies !== undefined) {
    await transaction.runAsync("DELETE FROM movement_gestural_families WHERE movement_id = ?", [movement.id]);
    await insertGesturalFamilies(transaction, movement.id, movement.gesturalFamilies);
  }
  if (content.media !== undefined) {
    await replaceMovementMediaLinks(transaction, movement.id, content.media, mediaId);
  }
}

/**
 * PRE-9 — recette iPhone n° 2 du 31/10/2026, constat e (Hermann : « Ajouter une valeur par défaut
 * doit mettre à jour les exercices qui utilisent cet exercice, mais que les champs […] soient
 * identifiés en orange, avec le texte « Paramètre à vérifier » » ; « Champs vides seulement »,
 * « Séances et Catalogue ») — dans la transaction de l'enregistrement du Mouvement : chaque
 * Exercice lié (occurrences de Séance `activities.source_movement_id` ; [PRE-9 A.3 du 04/11/2026 :
 * les anciennes définitions du Catalogue, supprimées, ne sont plus visées]) reçoit les valeurs par défaut ajoutées dans ses SEULES durées
 * de phase vides (même identité de phase, `fillEmptyPhaseDurations`) ; ces phases s'ajoutent à sa
 * marque `phases_to_verify` (`migration019`). Une durée déjà renseignée n'est jamais remplacée ; un
 * Exercice dont les paramètres sont illisibles, ou dont le motif sortirait des bornes, reste tel
 * quel. Les colonnes scalaires projetées ne dépendent pas des durées de phase (D-446) : inchangées.
 */
async function propagateAddedPhaseDefaults(
  transaction: Database,
  movementId: string,
  defaults: ReadonlyMap<number, number>,
  phaseIds: readonly number[],
): Promise<void> {
  if (defaults.size === 0) return;
  const rows = await transaction.getAllAsync<{ id: string; execution_parameters: string | null; phases_to_verify: string | null }>(
    `SELECT id, execution_parameters, phases_to_verify FROM activities
     WHERE source_movement_id = ? AND type = 'EXERCISE' AND execution_parameters IS NOT NULL`,
    [movementId],
  );
  for (const row of rows) {
    let parameters: CatalogExecutionParameters;
    let marked: number[];
    try {
      parameters = readCatalogExecutionParameters(row.execution_parameters);
      marked = decodePhasesToVerify(row.phases_to_verify);
    } catch {
      continue;
    }
    const result = fillEmptyPhaseDurations(parameters, defaults, phaseIds);
    if (result === null) continue;
    // `updated_at` inchangé : la reprise n'est pas une modification de l'utilisateur.
    await transaction.runAsync("UPDATE activities SET execution_parameters = ?, phases_to_verify = ? WHERE id = ?", [
      serializeCatalogExecutionParameters(result.parameters),
      encodePhasesToVerify(mergePhasesToVerify(marked, result.filled)),
      row.id,
    ]);
  }
}

function placeholders(values: readonly unknown[]): string {
  return values.map(() => "?").join(", ");
}

/**
 * Relit des Mouvements par identifiant, en une requête par table (aucun N+1).
 * Une donnée corrompue (structure invalide, compteur ≤ max(`id`), groupe
 * incomplet) lève : jamais une lecture approchée.
 */
export async function readMovementRecords(
  database: Database,
  ids: readonly string[],
): Promise<ReadonlyMap<string, MovementRecord>> {
  const unique = [...new Set(ids)];
  const records = new Map<string, MovementRecord>();
  if (unique.length === 0) {
    return records;
  }
  const rows = await database.getAllAsync<MovementRow>(
    `SELECT ${MOVEMENT_COLUMNS} FROM movements WHERE id IN (${placeholders(unique)})`,
    unique,
  );
  return assembleRecords(database, rows);
}

async function assembleRecords(
  database: Database,
  rows: readonly MovementRow[],
): Promise<ReadonlyMap<string, MovementRecord>> {
  const records = new Map<string, MovementRecord>();
  if (rows.length === 0) {
    return records;
  }
  const ids = rows.map((row) => row.id);
  const phaseRows = await database.getAllAsync<MovementPhaseRow>(
    `SELECT movement_id, phase_id, position, label, duration_seconds FROM movement_phases
     WHERE movement_id IN (${placeholders(ids)}) ORDER BY movement_id ASC, position ASC`,
    ids,
  );
  const zoneRows = await database.getAllAsync<MovementBodyZoneRow>(
    `SELECT movement_id, body_zone_id FROM movement_body_zones WHERE movement_id IN (${placeholders(ids)})`,
    ids,
  );
  // Matériel, spécialités (27/12/2026) et familles gestuelles (31/12/2026) lus par la même requête : le budget de lecture de la liste
  // reste inchangé (règle « Performance des listes », Hermann, 27/12/2026).
  const linkRows = await database.getAllAsync<{
    movement_id: string;
    kind: "EQUIPMENT" | "SPECIALTY" | "FAMILY";
    value: string;
    catalogue_id: string | null;
    label: string | null;
    position: number | null;
  }>(
    `SELECT movement_id, 'EQUIPMENT' AS kind, equipment_id AS value, NULL AS catalogue_id, NULL AS label, NULL AS position
       FROM movement_equipment WHERE movement_id IN (${placeholders(ids)})
     UNION ALL
     SELECT movement_id, 'SPECIALTY' AS kind, specialty_id AS value, NULL AS catalogue_id, NULL AS label, NULL AS position
       FROM movement_specialties WHERE movement_id IN (${placeholders(ids)})
     UNION ALL
     SELECT movement_id, 'FAMILY' AS kind, family_id AS value, catalogue_id, label, position
       FROM movement_gestural_families WHERE movement_id IN (${placeholders(ids)})`,
    [...ids, ...ids, ...ids],
  );
  const familiesById = new Map<string, { position: number; family: MovementGesturalFamily }[]>();
  for (const row of linkRows) {
    if (row.kind !== "FAMILY") continue;
    const list = familiesById.get(row.movement_id) ?? [];
    list.push({ position: row.position ?? 0, family: { catalogueId: row.catalogue_id ?? "", id: row.value, label: row.label ?? row.value } });
    familiesById.set(row.movement_id, list);
  }
  const equipmentRows: MovementEquipmentRow[] = linkRows.flatMap((row) => (row.kind === "EQUIPMENT" ? [{ movement_id: row.movement_id, equipment_id: row.value }] : []));
  const specialtyRows: MovementSpecialtyRow[] = linkRows.flatMap((row) => (row.kind === "SPECIALTY" ? [{ movement_id: row.movement_id, specialty_id: row.value }] : []));
  const mediaRows = await database.getAllAsync<MovementMediaRow>(
    `SELECT
       movement_media.id AS id,
       movement_media.movement_id AS movement_id,
       movement_media.asset_id AS asset_id,
       movement_media.position AS position,
       ${JOINED_ASSET_COLUMNS}
     FROM movement_media
     JOIN media_assets ON media_assets.id = movement_media.asset_id
     WHERE movement_media.movement_id IN (${placeholders(ids)})
     ORDER BY movement_media.movement_id ASC, movement_media.position ASC`,
    ids,
  );
  const aliasRows = await database.getAllAsync<MovementAliasRow>(
    `SELECT movement_id, position, alias FROM movement_aliases
     WHERE movement_id IN (${placeholders(ids)}) ORDER BY movement_id ASC, position ASC`,
    ids,
  );
  const aliasesById = groupBy(aliasRows, (row) => row.movement_id);
  const phasesById = groupBy(phaseRows, (row) => row.movement_id);
  const zonesById = groupBy(zoneRows, (row) => row.movement_id);
  const equipmentById = groupBy(equipmentRows, (row) => row.movement_id);
  const specialtiesById = groupBy(specialtyRows, (row) => row.movement_id);
  const mediaById = groupBy(mediaRows, (row) => row.movement_id);
  for (const row of rows) {
    const mediaLinks = (mediaById.get(row.id) ?? []).map((media) => ({
      id: media.id,
      assetId: media.asset_id,
      position: media.position,
      asset: mapJoinedAsset(media.asset_id, media),
    }));
    const media: DraftMediaItem[] = mediaLinks.map((link) => ({ assetId: link.assetId, asset: link.asset }));
    const movement: Movement = {
      id: row.id,
      name: row.name,
      description: row.description,
      media,
      categoryId: row.category_id,
      bodyZoneIds: (zonesById.get(row.id) ?? []).map((zone) => zone.body_zone_id),
      ...(equipmentById.has(row.id) ? { equipmentIds: equipmentById.get(row.id)!.map((item) => item.equipment_id) } : {}),
      ...(specialtiesById.has(row.id) ? { specialtyIds: [...canonicalSpecialtyIds(specialtiesById.get(row.id)!.map((item) => item.specialty_id))].sort((a, b) => specialtyRank(a) - specialtyRank(b)) } : {}),
      ...(familiesById.has(row.id) ? { gesturalFamilies: [...familiesById.get(row.id)!].sort((a, b) => a.position - b.position).map((item) => item.family) } : {}),
      // PRE-9 A.2b : durée par défaut portée seulement si elle est renseignée (absente sinon).
      phases: (phasesById.get(row.id) ?? []).map((phase) =>
        phase.duration_seconds === null
          ? { id: phase.phase_id, label: phase.label }
          : { id: phase.phase_id, label: phase.label, durationSeconds: phase.duration_seconds },
      ),
      nextPhaseId: row.next_phase_id,
      aliases: (aliasesById.get(row.id) ?? []).map((alias) => alias.alias),
      levelGroup:
        row.level_group_id !== null && row.level_sort_key !== null
          ? { groupId: row.level_group_id, sortKey: row.level_sort_key }
          : null,
    };
    const checked = validateMovement(movement);
    // Spécialités enregistrées au-delà de trois avant la limite du 27/12/2026 : lues telles quelles, rien n'est tronqué.
    if (!checked.ok && !checked.violations.every(isStoredSpecialtyExcess)) {
      // Recette iPhone du 20/11/2026 : le Mouvement et la règle en cause sont nommés, pour un diagnostic sans accès à la base.
      const fields = checked.violations.map((violation) => `${violation.field}:${violation.code}`).join(", ");
      throw new Error(`Persisted movement does not satisfy the movement contract. ${row.id} « ${row.name} » — ${fields}`);
    }
    records.set(row.id, { movement, mediaLinks, createdAt: row.created_at, updatedAt: row.updated_at });
  }
  return records;
}

function groupBy<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const byKey = new Map<string, T[]>();
  for (const row of rows) {
    const list = byKey.get(key(row)) ?? [];
    list.push(row);
    byKey.set(key(row), list);
  }
  return byKey;
}

/** PRE-7 (R-3, C03, C05) : nombre d'occurrences de Séance persistées qui référencent le Mouvement. */
export async function countMovementOccurrences(database: Database, id: string): Promise<number> {
  const row = await database.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM activities WHERE source_movement_id = ?",
    [id],
  );
  return row?.count ?? 0;
}

/**
 * PRE-9 (recette du 03/11/2026, décision de Hermann) : occurrences du Mouvement dans les seules
 * Séances actives. Garde de l'archivage : une Séance archivée ne bloque plus l'archivage.
 */
export async function countMovementActiveOccurrences(database: Database, id: string): Promise<number> {
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM activities
     JOIN sessions ON sessions.id = activities.session_id
     WHERE activities.source_movement_id = ? AND sessions.status = 'ACTIVE'`,
    [id],
  );
  return row?.count ?? 0;
}


const MOVEMENT_COLUMNS = `id, name, normalized_name, description, category_id, next_phase_id,
  level_group_id, level_sort_key, created_at, updated_at`;

export class SqliteMovementRepository implements MovementRepository {
  constructor(
    private readonly database: Database,
    private readonly uuidFactory: UuidFactory = Crypto.randomUUID,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async create(movement: Movement): Promise<Movement> {
    const timestamp = this.now();
    let created: Movement | null = null;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      await insertMovement(transaction, movement, timestamp, () => this.uuidFactory());
      // Relecture sur la connexion de l'écriture, avant validation (même motif que la création de
      // Séance). Avec expo-sqlite, la transaction exclusive utilise une connexion distincte : relue
      // après coup sur la connexion principale (WAL), la ligne validée n'était pas toujours visible
      // (recette iPhone du 9/11 : « could not be read back » à l'import des 60 Mouvements).
      created = (await readMovementRecords(transaction, [movement.id])).get(movement.id)?.movement ?? null;
      if (!created) {
        throw new Error("The created movement could not be read back.");
      }
    });
    if (!created) {
      throw new Error("The created movement could not be read back.");
    }
    return created;
  }

  /**
   * Lecture dans une transaction, sur la connexion de la transaction (catalogue autonome, CA-3/CA-4) :
   * juste après une écriture, la connexion principale peut relire un instantané antérieur (même
   * incident que `create`). Lecture seule ; aucune écriture n'est faite par `read`.
   */
  async readFresh<T>(read: (repository: MovementRepository) => Promise<T>): Promise<T> {
    let result: { value: T } | null = null;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      result = { value: await read(new SqliteMovementRepository(transaction, this.uuidFactory, this.now)) };
    });
    if (result === null) throw new Error("Movement fresh read did not complete.");
    return (result as { value: T }).value;
  }

  /**
   * Spécialités de chaque mouvement personnel qui en a (Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des
   * mouvements personnels dans la fiche mouvement. ») : identifiants des 18, dans l'ordre de la classification. Une seule requête, pour
   * les pastilles, les filtres et les spécialités des séances (`movementDimensionData`).
   */
  async listSpecialtiesByMovement(): Promise<ReadonlyMap<string, readonly string[]>> {
    const rows = await this.database.getAllAsync<MovementSpecialtyRow>("SELECT movement_id, specialty_id FROM movement_specialties");
    const byMovement = new Map<string, string[]>();
    for (const row of rows) byMovement.set(row.movement_id, [...(byMovement.get(row.movement_id) ?? []), row.specialty_id]);
    for (const [id, values] of byMovement) byMovement.set(id, [...canonicalSpecialtyIds(values)]);
    for (const values of byMovement.values()) values.sort((a, b) => specialtyRank(a) - specialtyRank(b));
    return byMovement;
  }

  /**
   * Familles gestuelles de chaque mouvement personnel qui en a (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour
   * une fiche créée aussi »), dans l'ordre de saisie. Une seule requête, pour les pastilles et les filtres (`movementDimensionData`).
   */
  async listGesturalFamiliesByMovement(): Promise<ReadonlyMap<string, readonly MovementGesturalFamily[]>> {
    const rows = await this.database.getAllAsync<{ movement_id: string; catalogue_id: string; family_id: string; label: string }>(
      "SELECT movement_id, catalogue_id, family_id, label FROM movement_gestural_families ORDER BY movement_id ASC, position ASC",
    );
    const byMovement = new Map<string, MovementGesturalFamily[]>();
    for (const row of rows) {
      byMovement.set(row.movement_id, [...(byMovement.get(row.movement_id) ?? []), { catalogueId: row.catalogue_id, id: row.family_id, label: row.label }]);
    }
    return byMovement;
  }

  /** Zones corporelles de chaque mouvement (une requête) : familles gestuelles proposées sous les zones de la fiche (31/12/2026). */
  async listBodyZonesByMovement(): Promise<ReadonlyMap<string, readonly string[]>> {
    const rows = await this.database.getAllAsync<MovementBodyZoneRow>("SELECT movement_id, body_zone_id FROM movement_body_zones");
    const byMovement = new Map<string, string[]>();
    for (const row of rows) byMovement.set(row.movement_id, [...(byMovement.get(row.movement_id) ?? []), row.body_zone_id]);
    return byMovement;
  }

  async findById(id: string): Promise<Movement | null> {
    const records = await readMovementRecords(this.database, [id]);
    return records.get(id)?.movement ?? null;
  }

  async search(query: string): Promise<readonly Movement[]> {
    const key = normalizeMovementName(query);
    // `instr` évite l'échappement des jokers de `LIKE` dans la saisie.
    const rows = await this.database.getAllAsync<MovementRow>(
      `SELECT ${MOVEMENT_COLUMNS} FROM movements
       WHERE ? = '' OR instr(normalized_name, ?) > 0
       ORDER BY normalized_name ASC, id ASC`,
      [key, key],
    );
    const records = await assembleRecords(this.database, rows);
    return rows.map((row) => records.get(row.id)!.movement);
  }

  async countAllOccurrences(): Promise<ReadonlyMap<string, number>> {
    const rows = await this.database.getAllAsync<{ movement_id: string; count: number }>(
      `SELECT source_movement_id AS movement_id, COUNT(*) AS count FROM activities
       WHERE source_movement_id IS NOT NULL GROUP BY source_movement_id`,
    );
    return new Map(rows.map((row) => [row.movement_id, row.count]));
  }

  async countOccurrences(id: string, excludingSessionId?: string): Promise<number> {
    if (excludingSessionId === undefined) {
      return countMovementOccurrences(this.database, id);
    }
    // PRE-7 (R-4, C04) : occurrences des AUTRES Séances seulement.
    const row = await this.database.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) AS count FROM activities WHERE source_movement_id = ? AND session_id <> ?",
      [id, excludingSessionId],
    );
    return row?.count ?? 0;
  }

  async delete(id: string): Promise<DeleteMovementOutcome> {
    let outcome: DeleteMovementOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getFirstAsync<{ id: string; level_group_id: string | null }>(
        "SELECT id, level_group_id FROM movements WHERE id = ?",
        [id],
      );
      if (!existing) {
        return;
      }
      // PRE-7 (R-3, D-445) : une occurrence de Séance est une référence active, intègre.
      // [PRE-9 A.3 du 04/11/2026 : les anciennes définitions du Catalogue, supprimées par la
      // migration 021, ne sont plus comptées.]
      const occurrenceCount = await countMovementOccurrences(transaction, id);
      if (occurrenceCount > 0) {
        outcome = { status: "REFERENCED", occurrenceCount };
        return;
      }
      // Phases, Zones, alias et liens de médias partent en cascade ; les assets ne sont jamais touchés.
      await transaction.runAsync("DELETE FROM movements WHERE id = ?", [id]);
      // Les autres membres du groupe gardent des clés 0..n-1 contiguës.
      if (existing.level_group_id !== null) {
        const remaining = await groupMemberIds(transaction, existing.level_group_id);
        await writeGroupOrder(transaction, existing.level_group_id, remaining, this.now());
      }
      outcome = { status: "DELETED" };
    });
    return outcome;
  }

  async archive(id: string): Promise<ArchiveMovementOutcome> {
    let outcome: ArchiveMovementOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getFirstAsync<{ archived_at: string | null }>(
        "SELECT archived_at FROM movements WHERE id = ?",
        [id],
      );
      if (!existing) return;
      if (existing.archived_at !== null) {
        outcome = { status: "ALREADY_ARCHIVED" };
        return;
      }
      // PRE-9 (décisions de Hermann du 03/11/2026) : seuls les Exercices des Séances actives bloquent ;
      // ni les Séances archivées ni les définitions de l'ancien Catalogue des Exercices (non affiché,
      // conversion A.4) — elles gardent leur lien vers le Mouvement archivé, rien n'est supprimé. [PRE-9 A.3 du
      // 04/11/2026 : A.4 abandonnée, ces définitions sont supprimées par la migration 021.]
      const exerciseCount = await countMovementActiveOccurrences(transaction, id);
      if (exerciseCount > 0) {
        outcome = { status: "REFERENCED", exerciseCount };
        return;
      }
      // Famille et position (`level_group_id`, `level_sort_key`) intactes ; les rangs affichés des actifs
      // sont recalculés à la lecture (b8-3), aucune clé n'est réécrite.
      const timestamp = this.now();
      await transaction.runAsync("UPDATE movements SET archived_at = ?, updated_at = ? WHERE id = ?", [timestamp, timestamp, id]);
      outcome = { status: "ARCHIVED" };
    });
    return outcome;
  }

  async restore(id: string): Promise<RestoreMovementOutcome> {
    let outcome: RestoreMovementOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getFirstAsync<{ archived_at: string | null }>(
        "SELECT archived_at FROM movements WHERE id = ?",
        [id],
      );
      if (!existing) return;
      if (existing.archived_at === null) {
        outcome = { status: "NOT_ARCHIVED" };
        return;
      }
      await transaction.runAsync("UPDATE movements SET archived_at = NULL, updated_at = ? WHERE id = ?", [this.now(), id]);
      outcome = { status: "RESTORED" };
    });
    return outcome;
  }

  async deleteArchived(id: string): Promise<DeleteArchivedMovementOutcome> {
    // Mêmes gardes que `delete` (références intègres, aucune cascade), dans UNE transaction : un
    // Mouvement restauré entre-temps est relu actif et n'est pas supprimé.
    let outcome: DeleteArchivedMovementOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getFirstAsync<{ archived_at: string | null; level_group_id: string | null }>(
        "SELECT archived_at, level_group_id FROM movements WHERE id = ?",
        [id],
      );
      if (!existing) return;
      if (existing.archived_at === null) {
        outcome = { status: "NOT_ARCHIVED" };
        return;
      }
      // [PRE-9 A.3 du 04/11/2026 : seules les occurrences de Séance comptent ; les anciennes
      // définitions du Catalogue sont supprimées par la migration 021.]
      const exerciseCount = await countMovementOccurrences(transaction, id);
      if (exerciseCount > 0) {
        outcome = { status: "REFERENCED", exerciseCount };
        return;
      }
      await transaction.runAsync("DELETE FROM movements WHERE id = ?", [id]);
      if (existing.level_group_id !== null) {
        const remaining = await groupMemberIds(transaction, existing.level_group_id);
        await writeGroupOrder(transaction, existing.level_group_id, remaining, this.now());
      }
      outcome = { status: "DELETED" };
    });
    return outcome;
  }

  async listArchivedIds(): Promise<ReadonlySet<string>> {
    const rows = await this.database.getAllAsync<{ id: string }>("SELECT id FROM movements WHERE archived_at IS NOT NULL");
    return new Set(rows.map((row) => row.id));
  }

  attachToGroup(movementId: string, originId: string): Promise<MovementGroupOutcome> {
    return this.join(movementId, originId, "END");
  }

  insertAfter(movementId: string, originId: string): Promise<MovementGroupOutcome> {
    return this.join(movementId, originId, "AFTER_ORIGIN");
  }

  async reorder(groupId: string, orderedIds: readonly string[]): Promise<MovementGroupOutcome> {
    let outcome: MovementGroupOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const members = await groupMemberIds(transaction, groupId);
      if (members.length === 0) {
        return;
      }
      const expected = new Set(members);
      if (orderedIds.length !== members.length || new Set(orderedIds).size !== members.length || orderedIds.some((id) => !expected.has(id))) {
        outcome = { status: "INVALID_ORDER" };
        return;
      }
      await writeGroupOrder(transaction, groupId, orderedIds, this.now());
      outcome = { status: "OK", members: await this.readGroup(transaction, groupId) };
    });
    return outcome;
  }

  async setFamilyOrder(groupId: string, orderedIds: readonly string[]): Promise<MovementGroupOutcome> {
    let outcome: MovementGroupOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      if (orderedIds.length === 0 || new Set(orderedIds).size !== orderedIds.length) {
        outcome = { status: "INVALID_ORDER" };
        return;
      }
      for (const id of orderedIds) {
        const row = await transaction.getFirstAsync<{ level_group_id: string | null }>(
          "SELECT level_group_id FROM movements WHERE id = ?",
          [id],
        );
        if (!row) return;
        if (row.level_group_id !== null && row.level_group_id !== groupId) {
          outcome = { status: "ALREADY_IN_GROUP" };
          return;
        }
      }
      const listed = new Set(orderedIds);
      if ((await groupMemberIds(transaction, groupId)).some((id) => !listed.has(id))) {
        outcome = { status: "INVALID_ORDER" };
        return;
      }
      await writeGroupOrder(transaction, groupId, orderedIds, this.now());
      outcome = { status: "OK", members: await this.readGroup(transaction, groupId) };
    });
    return outcome;
  }

  async detachFromGroup(movementId: string): Promise<MovementGroupOutcome> {
    let outcome: MovementGroupOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const row = await transaction.getFirstAsync<{ level_group_id: string | null }>(
        "SELECT level_group_id FROM movements WHERE id = ?",
        [movementId],
      );
      if (!row) {
        return;
      }
      const timestamp = this.now();
      if (row.level_group_id === null) {
        outcome = { status: "OK", members: [] };
        return;
      }
      const groupId = row.level_group_id;
      await transaction.runAsync(
        "UPDATE movements SET level_group_id = NULL, level_sort_key = NULL, updated_at = ? WHERE id = ?",
        [timestamp, movementId],
      );
      // Les autres membres gardent contenu et identité ; le groupe, même
      // réduit à un membre, garde son identifiant (MFN-05).
      const remaining = await groupMemberIds(transaction, groupId);
      await writeGroupOrder(transaction, groupId, remaining, timestamp);
      outcome = { status: "OK", members: await this.readGroup(transaction, groupId) };
    });
    return outcome;
  }

  async listGroup(groupId: string): Promise<readonly Movement[]> {
    return this.readGroup(this.database, groupId);
  }

  async placeInFamily(movementId: string, anchorId: string, side: "ABOVE" | "BELOW"): Promise<MovementFamilyOutcome> {
    if (movementId === anchorId) return { status: "INVALID_ORDER" };
    let outcome: MovementFamilyOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const moving = await readMembership(transaction, movementId);
      const anchor = await readMembership(transaction, anchorId);
      if (!moving || !anchor) return;
      const timestamp = this.now();
      // Un Mouvement seul dans son groupe (singleton) se présente sans famille : il est libre (C1, C2).
      // Décision de Hermann du 03/11/2026 : seul ACTIF de son groupe (les autres membres archivés, D4), il
      // est libre aussi — posé ailleurs, il quitte ce groupe (`leftBehind`), qui reste aux archivés.
      const movingAlone = moving.groupId === null || (await activeGroupMemberIds(transaction, moving.groupId)).length === 1;
      const leftBehind = async (destination: string | null): Promise<MovementPriorMemberships> => {
        if (moving.groupId === null || moving.groupId === destination) return [];
        const archived = (await groupMemberIds(transaction, moving.groupId)).filter((id) => id !== movementId);
        if (archived.length !== 1) return [];
        // Un seul archivé restant : plus de famille (pas de groupe d'un membre sans autre membre).
        const lone = await readMembership(transaction, archived[0]!);
        await writeMembership(transaction, archived[0]!, null, null, timestamp);
        return lone === null ? [] : [lone];
      };
      const anchorAlone = anchor.groupId === null || (anchor.groupId !== moving.groupId && (await groupMemberIds(transaction, anchor.groupId)).length === 1);
      if (anchorAlone) {
        // C1 : création d'une famille à deux membres — la seule écriture de deux lignes.
        if (!movingAlone) {
          outcome = { status: "ALREADY_IN_GROUP" };
          return;
        }
        const groupId = this.uuidFactory();
        const previous = [moving, anchor, ...(await leftBehind(groupId))];
        const above = side === "ABOVE";
        await writeMembership(transaction, anchorId, groupId, above ? 0 : 1, timestamp);
        await writeMembership(transaction, movementId, groupId, above ? 1 : 0, timestamp);
        outcome = { status: "OK", operation: "CREATED", groupId, previous };
        return;
      }
      const groupId = anchor.groupId;
      const sameFamily = moving.groupId === groupId;
      if (!sameFamily && !movingAlone) {
        // C6 : un membre d'une autre famille ne change pas de famille par ce geste.
        outcome = { status: "ALREADY_IN_GROUP" };
        return;
      }
      const ordered = (await groupKeys(transaction, groupId)).filter((member) => member.movementId !== movementId);
      const anchorIndex = ordered.findIndex((member) => member.movementId === anchorId);
      if (anchorIndex < 0) return;
      const insertAt = side === "ABOVE" ? anchorIndex + 1 : anchorIndex;
      const lower = ordered[insertAt - 1] ?? null;
      const upper = ordered[insertAt] ?? null;
      const key = keyBetween(lower?.sortKey ?? null, upper?.sortKey ?? null);
      const operation = sameFamily ? "REORDERED" : "JOINED";
      const released = await leftBehind(groupId);
      if (key === null) {
        // Précision épuisée entre deux clés voisines : seule exception, la famille est renumérotée.
        const previous = [moving, ...(await Promise.all(ordered.map((member) => readMembership(transaction, member.movementId))))].filter(
          (entry): entry is MovementPriorMemberships[number] => entry !== null,
        );
        const ids = ordered.map((member) => member.movementId);
        await writeGroupOrder(transaction, groupId, [...ids.slice(0, insertAt), movementId, ...ids.slice(insertAt)], timestamp);
        outcome = { status: "OK", operation, groupId, previous: [...previous, ...released] };
        return;
      }
      await writeMembership(transaction, movementId, groupId, key, timestamp);
      outcome = { status: "OK", operation, groupId, previous: [moving, ...released] };
    });
    return outcome;
  }

  async leaveFamily(movementId: string): Promise<MovementFamilyOutcome> {
    let outcome: MovementFamilyOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const moving = await readMembership(transaction, movementId);
      if (!moving) return;
      if (moving.groupId === null) {
        outcome = { status: "INVALID_ORDER" };
        return;
      }
      const timestamp = this.now();
      const members = await groupMemberIds(transaction, moving.groupId);
      // D2 : sortie du dernier couple — les deux appartenances sont effacées. Au-delà, seule la
      // ligne sortie est écrite (B3) ; les rangs des autres se dérivent de leurs clés inchangées.
      const cleared = members.length <= 2 ? members : [movementId];
      const previous = (await Promise.all(cleared.map((id) => readMembership(transaction, id)))).filter(
        (entry): entry is MovementPriorMemberships[number] => entry !== null,
      );
      for (const id of cleared) await writeMembership(transaction, id, null, null, timestamp);
      outcome = { status: "OK", operation: members.length <= 2 ? "DISSOLVED" : "LEFT", groupId: moving.groupId, previous };
    });
    return outcome;
  }

  async restoreFamilyMemberships(previous: MovementPriorMemberships): Promise<boolean> {
    let restored = false;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const timestamp = this.now();
      for (const entry of previous) {
        if (!(await readMembership(transaction, entry.movementId))) return;
      }
      for (const entry of previous) await writeMembership(transaction, entry.movementId, entry.groupId, entry.sortKey, timestamp);
      restored = true;
    });
    return restored;
  }

  /** PRE-8 (B.1) : contenu partagé réécrit, identité et groupe conservés (`updateMovementContent`). */
  async update(movement: Movement): Promise<Movement | null> {
    let found = false;
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const current = await readMovementRecords(transaction, [movement.id]);
      const existing = current.get(movement.id)?.movement;
      if (!existing) {
        return;
      }
      found = true;
      await updateMovementContent(transaction, { ...movement, levelGroup: existing.levelGroup }, this.now(), () => this.uuidFactory());
    });
    return found ? this.findById(movement.id) : null;
  }

  /**
   * PRE-8 (B.1, C02) : Mouvement nouveau et rattachement dans la MÊME transaction ; un refus du
   * rattachement annule aussi la création (aucun Mouvement ni groupe provisoire).
   */
  async createVariant(movement: Movement, originId: string, placement: "BEFORE_ORIGIN" | "AFTER_ORIGIN"): Promise<CreateVariantOutcome> {
    let members: readonly Movement[] = [];
    try {
      await this.database.withExclusiveTransactionAsync(async (transaction) => {
        const timestamp = this.now();
        await insertMovement(transaction, { ...movement, levelGroup: null }, timestamp, () => this.uuidFactory());
        const joined = await joinMovementGroup(transaction, movement.id, originId, placement, this.uuidFactory, timestamp);
        if (joined.status !== "OK") {
          throw new VariantOriginRefusedError();
        }
        members = await this.readGroup(transaction, joined.groupId);
      });
    } catch (error) {
      if (error instanceof VariantOriginRefusedError) {
        return { status: "ORIGIN_NOT_FOUND" };
      }
      throw error;
    }
    const created = members.find((member) => member.id === movement.id)!;
    return { status: "CREATED", movement: created, members };
  }

  private async readGroup(database: Database, groupId: string): Promise<readonly Movement[]> {
    const rows = await database.getAllAsync<MovementRow>(
      `SELECT ${MOVEMENT_COLUMNS} FROM movements WHERE level_group_id = ? ORDER BY level_sort_key ASC, id ASC`,
      [groupId],
    );
    const records = await assembleRecords(database, rows);
    return rows.map((row) => records.get(row.id)!.movement);
  }

  /**
   * Rattachement explicite (MFN-05) : jamais de fusion d'identités. Le groupe
   * est créé (identifiant neuf, origine en premier) si l'origine n'en a pas ;
   * un Mouvement déjà membre d'un AUTRE groupe est refusé (au plus un groupe).
   * Un membre du même groupe est simplement replacé.
   */
  private async join(movementId: string, originId: string, placement: "END" | "AFTER_ORIGIN"): Promise<MovementGroupOutcome> {
    let outcome: MovementGroupOutcome = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const joined = await joinMovementGroup(transaction, movementId, originId, placement, this.uuidFactory, this.now());
      outcome = joined.status === "OK" ? { status: "OK", members: await this.readGroup(transaction, joined.groupId) } : joined;
    });
    return outcome;
  }
}

/** Refus interne du rattachement d'une variante : annule la transaction de création. */
class VariantOriginRefusedError extends Error {}

/**
 * Place d'un Mouvement qui rejoint le groupe de son origine : en dernier (`attachToGroup`), juste
 * après l'origine (« Ajouter un niveau », Plus difficile) ou, PRE-7 (R-5, C02, MFN-07 l.371),
 * juste avant elle (Plus facile).
 */
export type MovementGroupPlacement = "END" | "AFTER_ORIGIN" | "BEFORE_ORIGIN";

/** Issue de `joinMovementGroup` : identifiant du groupe rejoint, ou cas attendu de refus. */
export type JoinMovementGroupOutcome =
  | { readonly status: "OK"; readonly groupId: string }
  | { readonly status: "NOT_FOUND" }
  | { readonly status: "ALREADY_IN_GROUP" }
  | { readonly status: "INVALID_ORDER" };

/**
 * Rattachement dans la transaction COURANTE (MFN-05, MFN-07) — réutilisé par
 * `SqliteMovementRepository` et par la création d'une variante rattachée
 * (`SqliteActivityDefinitionRepository`, même transaction que la création).
 * L'identifiant d'un groupe nouveau n'est consommé qu'après les refus.
 */
export async function joinMovementGroup(
  transaction: Database,
  movementId: string,
  originId: string,
  placement: MovementGroupPlacement,
  uuidFactory: UuidFactory,
  timestamp: string,
): Promise<JoinMovementGroupOutcome> {
  if (movementId === originId) {
    return { status: "INVALID_ORDER" };
  }
  const movement = await transaction.getFirstAsync<{ level_group_id: string | null }>(
    "SELECT level_group_id FROM movements WHERE id = ?",
    [movementId],
  );
  const origin = await transaction.getFirstAsync<{ level_group_id: string | null }>(
    "SELECT level_group_id FROM movements WHERE id = ?",
    [originId],
  );
  if (!movement || !origin) {
    return { status: "NOT_FOUND" };
  }
  if (movement.level_group_id !== null && movement.level_group_id !== origin.level_group_id) {
    return { status: "ALREADY_IN_GROUP" };
  }
  const groupId = origin.level_group_id ?? uuidFactory();
  const members = origin.level_group_id === null ? [originId] : await groupMemberIds(transaction, groupId);
  const others = members.filter((id) => id !== movementId);
  const originIndex = others.indexOf(originId);
  // Origine absente de son propre groupe (donnée incohérente) : aucune place à déduire.
  if (placement !== "END" && originIndex < 0) {
    return { status: "INVALID_ORDER" };
  }
  const insertAt = placement === "END" ? others.length : placement === "BEFORE_ORIGIN" ? originIndex : originIndex + 1;
  const ordered = [...others.slice(0, insertAt), movementId, ...others.slice(insertAt)];
  await writeGroupOrder(transaction, groupId, ordered, timestamp);
  return { status: "OK", groupId };
}

async function groupMemberIds(transaction: Database, groupId: string): Promise<string[]> {
  const rows = await transaction.getAllAsync<{ id: string }>(
    "SELECT id FROM movements WHERE level_group_id = ? ORDER BY level_sort_key ASC, id ASC",
    [groupId],
  );
  return rows.map((row) => row.id);
}

/** Membres non archivés d'un groupe (décision de Hermann du 03/11/2026 : seul actif = libre). */
async function activeGroupMemberIds(transaction: Database, groupId: string): Promise<string[]> {
  const rows = await transaction.getAllAsync<{ id: string }>(
    "SELECT id FROM movements WHERE level_group_id = ? AND archived_at IS NULL ORDER BY level_sort_key ASC, id ASC",
    [groupId],
  );
  return rows.map((row) => row.id);
}

/** PRE-8, familles : appartenance actuelle d'un Mouvement, `null` s'il est introuvable. */
async function readMembership(transaction: Database, movementId: string): Promise<MovementPriorMemberships[number] | null> {
  const row = await transaction.getFirstAsync<{ level_group_id: string | null; level_sort_key: number | null }>(
    "SELECT level_group_id, level_sort_key FROM movements WHERE id = ?",
    [movementId],
  );
  return row ? { movementId, groupId: row.level_group_id, sortKey: row.level_sort_key } : null;
}

async function groupKeys(transaction: Database, groupId: string): Promise<{ movementId: string; sortKey: number }[]> {
  const rows = await transaction.getAllAsync<{ id: string; level_sort_key: number }>(
    "SELECT id, level_sort_key FROM movements WHERE level_group_id = ? ORDER BY level_sort_key ASC, id ASC",
    [groupId],
  );
  return rows.map((row) => ({ movementId: row.id, sortKey: row.level_sort_key }));
}

/** Groupe et clé écrits ensemble (contrainte CHECK : tous deux présents ou tous deux absents). */
async function writeMembership(transaction: Database, movementId: string, groupId: string | null, sortKey: number | null, timestamp: string): Promise<void> {
  await transaction.runAsync("UPDATE movements SET level_group_id = ?, level_sort_key = ?, updated_at = ? WHERE id = ?", [
    groupId,
    sortKey,
    timestamp,
    movementId,
  ]);
}

/**
 * PRE-8, familles (« Effets sur les données ») : clé fractionnaire strictement entre deux voisines
 * (une extrémité ouverte : ± 1) ; `null` quand la précision ne permet plus de les séparer.
 */
export function keyBetween(lower: number | null, upper: number | null): number | null {
  if (lower === null && upper === null) return 0;
  if (lower === null) return upper! - 1;
  if (upper === null) return lower + 1;
  const middle = lower + (upper - lower) / 2;
  return middle > lower && middle < upper ? middle : null;
}

/** Écrit l'appartenance et des clés de tri 0..n-1 dans l'ordre donné. */
async function writeGroupOrder(transaction: Database, groupId: string, orderedIds: readonly string[], timestamp: string): Promise<void> {
  for (const [sortKey, id] of orderedIds.entries()) {
    await transaction.runAsync(
      "UPDATE movements SET level_group_id = ?, level_sort_key = ?, updated_at = ? WHERE id = ?",
      [groupId, sortKey, timestamp, id],
    );
  }
}
