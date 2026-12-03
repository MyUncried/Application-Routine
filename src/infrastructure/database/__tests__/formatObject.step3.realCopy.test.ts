import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "@jest/globals";

import { compileExecutablePlan, launchabilityOf } from "@/domain/execution/plan";
import { deroule } from "@/domain/execution/testing/deroule";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createExecutionSnapshot, createSessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration046Schema } from "@/infrastructure/database/migrations/migration046";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot « Format objet », étape 3 (moteur) — contrôle facultatif sur une COPIE de base réelle (jamais committée), lancé seulement si
 * `KODJO_DB_COPY` désigne un fichier en version 45 ; l'original n'est jamais ouvert (copie dans un dossier temporaire).
 *
 * Pour chaque séance : déroulé joué avant la mise à jour (ancienne lecture, instantané v1, ancien chemin du moteur) comparé au
 * déroulé joué après (lecture du dépôt après la migration 046, instantané d'exécution v2, structure à Formats). Écarts admis, et
 * seulement ceux-là : décisions D-626 (1) (buy-in au seul premier passage, buy-out au seul dernier, dans un cycle) — listés.
 *
 * PowerShell : `$env:KODJO_DB_COPY = "C:\chemin\kodjo.db"; npx jest formatObject.step3.realCopy --maxWorkers=2`
 */
const source = process.env.KODJO_DB_COPY;
const run = source !== undefined && existsSync(source) ? it : it.skip;

type Outcome = { readonly id: string; readonly name: string; readonly status: string; readonly differences: readonly string[] };

function playable(session: StructuredSession, write: (session: StructuredSession) => Parameters<typeof compileExecutablePlan>[0]): { readonly rows: readonly string[] | null; readonly version: number | null; readonly reason: string | null } {
  try {
    const snapshot = write(session);
    const launch = launchabilityOf(snapshot);
    if (launch.status !== "launchable") return { rows: null, version: snapshot.snapshotVersion, reason: launch.status };
    return { rows: deroule(compileExecutablePlan(snapshot)), version: snapshot.snapshotVersion, reason: null };
  } catch (error) {
    return { rows: null, version: null, reason: error instanceof Error ? error.message : String(error) };
  }
}

describe("étape 3 sur une copie de base réelle (KODJO_DB_COPY) : déroulés avant / après", () => {
  run("chaque séance lançable joue le même déroulé après la mise à jour (hors D-626 (1))", async () => {
    const work = mkdtempSync(join(tmpdir(), "kodjo-e3-real-"));
    const outcomes: Outcome[] = [];
    try {
      const path = join(work, "kodjo.db");
      copyFileSync(source!, path);
      for (const suffix of ["-wal", "-shm"]) if (existsSync(source! + suffix)) copyFileSync(source! + suffix, path + suffix);
      const database = NodeSqliteDatabase.openFile(path);
      try {
        expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 45 });
        const rows = await database.getAllAsync<{ id: string; name: string }>("SELECT id, name FROM sessions");
        const referencePath = join(work, "reference.db");
        copyFileSync(path, referencePath);
        const reference = NodeSqliteDatabase.openFile(referencePath);
        await reference.withExclusiveTransactionAsync((transaction) => applyMigration046Schema(transaction));
        const before = new Map<string, StructuredSession>();
        for (const row of rows) before.set(row.id, (await new SqliteSessionRepository(reference).findForConsultation(row.id)) as StructuredSession);
        reference.close();

        await migrateDatabase(database);
        const repository = new SqliteSessionRepository(database);
        for (const row of rows) {
          const after = (await repository.findForConsultation(row.id)) as StructuredSession;
          const old = playable(before.get(row.id)!, createSessionSnapshot);
          const now = playable(after, createExecutionSnapshot);
          if (old.rows === null || now.rows === null) {
            outcomes.push({ id: row.id, name: row.name, status: `non lançable — avant : ${old.reason ?? "lançable"} ; après : ${now.reason ?? "lançable"}`, differences: [] });
            expect([row.name, now.rows === null]).toEqual([row.name, old.rows === null]);
            continue;
          }
          const removed = old.rows.filter((line, index) => now.rows![index] !== line);
          const equal = JSON.stringify(old.rows) === JSON.stringify(now.rows);
          outcomes.push({ id: row.id, name: row.name, status: `${equal ? "identique" : "ÉCART"} (instantané v${now.version})`, differences: equal ? [] : removed.slice(0, 6) });
        }
      } finally {
        database.close();
      }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
    // Relevé pour le rapport de mission (nom de séance, résultat), sans données personnelles au-delà du nom de séance.
    console.log(outcomes.map((outcome) => `${outcome.status} — ${outcome.name}${outcome.differences.length > 0 ? `\n    ${outcome.differences.join("\n    ")}` : ""}`).join("\n"));
    expect(outcomes.filter((outcome) => outcome.status.startsWith("ÉCART")).map((outcome) => outcome.name)).toEqual([]);
  });
});
