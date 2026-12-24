import * as Crypto from "expo-crypto";

import { canonicalEquipmentKey, type CreateEquipmentInput, type Equipment } from "@/domain/equipment/Equipment";
import type { EquipmentMutationResult, EquipmentRepository } from "@/domain/equipment/EquipmentRepository";
import { equipmentDisplayName } from "@/features/reference-data/referenceNames";
import type { Database } from "@/infrastructure/database/Database";
import type { EquipmentRow } from "@/infrastructure/database/types/DatabaseRows";

const COLUMNS = "id, name, canonical_key, is_active, created_at";

/** Référentiel du Matériel (`migration075`) ; mêmes règles que `SqliteBodyZoneRepository`. */
export class SqliteEquipmentRepository implements EquipmentRepository {
  constructor(
    private readonly database: Database,
    private readonly uuidFactory: () => string = Crypto.randomUUID,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async listAll(): Promise<readonly Equipment[]> {
    // `rowid` : les matériels fournis ont la même date de création ; leur ordre d'écriture est celui de la liste validée.
    const rows = await this.database.getAllAsync<EquipmentRow>(`SELECT ${COLUMNS} FROM equipment ORDER BY created_at ASC, rowid ASC`);
    return rows.map(mapEquipmentRow);
  }

  async create(input: CreateEquipmentInput): Promise<EquipmentMutationResult> {
    const canonicalKey = canonicalEquipmentKey(input.name);
    let result: EquipmentMutationResult = { status: "DUPLICATE" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getFirstAsync<EquipmentRow>(`SELECT ${COLUMNS} FROM equipment WHERE canonical_key = ?`, [canonicalKey]);
      if (existing?.is_active === 1) return;
      if (existing) {
        await transaction.runAsync("UPDATE equipment SET name = ?, is_active = 1 WHERE id = ?", [input.name, existing.id]);
        result = { status: "OK", value: mapEquipmentRow({ ...existing, name: input.name, is_active: 1 }) };
        return;
      }
      const row: EquipmentRow = { id: this.uuidFactory(), name: input.name, canonical_key: canonicalKey, is_active: 1, created_at: this.now() };
      await transaction.runAsync("INSERT INTO equipment (id, name, canonical_key, is_active, created_at) VALUES (?, ?, ?, 1, ?)", [
        row.id,
        row.name,
        row.canonical_key,
        row.created_at,
      ]);
      result = { status: "OK", value: mapEquipmentRow(row) };
    });
    return result;
  }

  async rename(id: string, name: string): Promise<EquipmentMutationResult> {
    const canonicalKey = canonicalEquipmentKey(name);
    let result: EquipmentMutationResult = { status: "NOT_FOUND" };
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const current = await transaction.getFirstAsync<EquipmentRow>(`SELECT ${COLUMNS} FROM equipment WHERE id = ?`, [id]);
      if (!current) return;
      // Clé unique en base : un nom déjà pris, même par un matériel retiré, est un doublon.
      const conflict = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM equipment WHERE canonical_key = ? AND id <> ?", [canonicalKey, id]);
      if (conflict) {
        result = { status: "DUPLICATE" };
        return;
      }
      await transaction.runAsync("UPDATE equipment SET name = ?, canonical_key = ? WHERE id = ?", [name, canonicalKey, id]);
      result = { status: "OK", value: mapEquipmentRow({ ...current, name, canonical_key: canonicalKey }) };
    });
    return result;
  }

  async retire(id: string): Promise<EquipmentMutationResult> {
    const current = await this.database.getFirstAsync<EquipmentRow>(`SELECT ${COLUMNS} FROM equipment WHERE id = ?`, [id]);
    if (!current) return { status: "NOT_FOUND" };
    await this.database.runAsync("UPDATE equipment SET is_active = 0 WHERE id = ?", [id]);
    return { status: "OK", value: mapEquipmentRow({ ...current, is_active: 0 }) };
  }

  async isUsed(id: string): Promise<boolean> {
    const row = await this.database.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM movement_equipment WHERE equipment_id = ?", [id]);
    return (row?.count ?? 0) > 0;
  }

  async listByMovement(): Promise<ReadonlyMap<string, readonly string[]>> {
    const rows = await this.database.getAllAsync<{ movement_id: string; equipment_id: string }>(
      `SELECT movement_equipment.movement_id AS movement_id, movement_equipment.equipment_id AS equipment_id
       FROM movement_equipment JOIN equipment ON equipment.id = movement_equipment.equipment_id
       ORDER BY equipment.created_at ASC, equipment.rowid ASC`,
    );
    const byMovement = new Map<string, string[]>();
    for (const row of rows) byMovement.set(row.movement_id, [...(byMovement.get(row.movement_id) ?? []), row.equipment_id]);
    return byMovement;
  }
}

function mapEquipmentRow(row: EquipmentRow): Equipment {
  return {
    id: row.id,
    name: equipmentDisplayName(row.id, row.name),
    canonicalKey: row.canonical_key,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}
