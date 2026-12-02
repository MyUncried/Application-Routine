import type { SessionOrigin } from "@/domain/sessions/formats";
import type { StructureInput } from "@/domain/sessions/structuredInput";
import { LOCAL_USER_SINGLETON_KEY } from "@/infrastructure/database/constants";
import type { Database } from "@/infrastructure/database/Database";
import { writeLegacySessionStructure } from "@/infrastructure/database/repositories/SqliteSessionRepository";

/**
 * Lot « Format objet », étape 2 (tests) : Séance écrite dans l'ancienne forme (circuits porteurs, exercices formatés autonomes),
 * telle que l'application l'écrivait avant la migration 046 — base v45 (ou antérieure, à partir de la 017) des tests de migration.
 * Aucune validation : la structure est écrite telle quelle, par le même code que le dépôt (`writeLegacySessionStructure`).
 */
export async function insertLegacySession(
  database: Database,
  session: { readonly id: string; readonly name: string; readonly origin?: SessionOrigin | null; readonly structure: StructureInput },
  timestamp: string,
  uuidFactory: () => string,
): Promise<void> {
  await database.withExclusiveTransactionAsync(async (transaction) => {
    const user = await transaction.getFirstAsync<{ id: string }>("SELECT id FROM users WHERE singleton_key = ?", [LOCAL_USER_SINGLETON_KEY]);
    if (!user) throw new Error("The stable local user is missing.");
    await transaction.runAsync(
      `INSERT INTO sessions (id, owner_id, name, label_id, status, initial_countdown_seconds, final_phase_seconds, created_at, updated_at, origin)
       VALUES (?, ?, ?, NULL, 'ACTIVE', 10, 5, ?, ?, ?)`,
      [session.id, user.id, session.name, timestamp, timestamp, session.origin ?? null],
    );
    await writeLegacySessionStructure(transaction, session.id, session.structure, timestamp, uuidFactory);
  });
}
