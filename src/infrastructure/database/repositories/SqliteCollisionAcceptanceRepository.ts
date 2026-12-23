import { collisionPairId, type CollisionAcceptanceRepository, type CollisionPair } from "@/domain/planning/collisions";

import type { Database } from "../Database";

/** Lot 2b des programmes (B16, migration 051) : paires d'occurrences gardées par « Garder les deux ». */
export class SqliteCollisionAcceptanceRepository implements CollisionAcceptanceRepository {
  constructor(private readonly database: Database) {}

  async acceptedIds(): Promise<ReadonlySet<string>> {
    const rows = await this.database.getAllAsync<{ pair_id: string }>("SELECT pair_id FROM routine_collision_acceptances");
    return new Set(rows.map((row) => row.pair_id));
  }

  async accept(pairs: readonly CollisionPair[], acceptedAt: string): Promise<void> {
    for (const pair of pairs) {
      const [first, second] = [pair.own, pair.other].sort((a, b) => (`${a.routineId}@${a.key}` < `${b.routineId}@${b.key}` ? -1 : 1));
      await this.database.runAsync(
        `INSERT OR IGNORE INTO routine_collision_acceptances
           (pair_id, session_id, occurrence_date, first_routine_id, first_occurrence_key, second_routine_id, second_occurrence_key, accepted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [collisionPairId(pair), pair.sessionId, pair.date, first!.routineId, first!.key, second!.routineId, second!.key, acceptedAt],
      );
    }
  }
}
