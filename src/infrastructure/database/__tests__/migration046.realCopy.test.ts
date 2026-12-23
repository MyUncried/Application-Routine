import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "@jest/globals";

import { normalizeEffective } from "@/domain/activities/ExecutionParameters";
import { formatToLegacy, legacyConversionBlocks, legacyToFormatStructure } from "@/domain/sessions/formatObjectConversion";
import type { Activity } from "@/domain/sessions/Session";
import { mapStructure, type SessionStructure } from "@/domain/sessions/structure";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration046Schema } from "@/infrastructure/database/migrations/migration046";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Lot « Format objet », étape 2 — contrôle facultatif sur une COPIE de base réelle (jamais committée) : lancé seulement si
 * `KODJO_DB_COPY` désigne un fichier en version 45. La copie est recopiée dans un dossier temporaire ; l'original n'est pas ouvert.
 * Chaque séance relue par le dépôt après la migration 046 (chemin du démarrage, sauvegarde comprise) doit être celle que relisait
 * l'ancienne lecture — sauf pertes assumées par D-626, auquel cas elle est celle de la conversion du domaine.
 *
 * PowerShell : `$env:KODJO_DB_COPY = "C:\chemin\kodjo.db"; npx jest migration046.realCopy`
 */
const source = process.env.KODJO_DB_COPY;
const run = source !== undefined && existsSync(source) ? it : it.skip;

const comparable = (structure: SessionStructure<Activity>) => mapStructure(structure, (exercise) => ({ ...exercise, executionParameters: normalizeEffective(exercise.executionParameters) }));

describe("migration 046 sur une copie de base réelle (KODJO_DB_COPY)", () => {
  run("chaque séance relue après la migration est la séance relue avant (hors pertes assumées D-626)", async () => {
    const work = mkdtempSync(join(tmpdir(), "kodjo-046-real-"));
    try {
      const path = join(work, "kodjo.db");
      copyFileSync(source!, path);
      for (const suffix of ["-wal", "-shm"]) if (existsSync(source! + suffix)) copyFileSync(source! + suffix, path + suffix);
      const database = NodeSqliteDatabase.openFile(path);
      try {
        expect(await database.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 45 });
        // Lecture « avant » : schéma 046 seul ajouté sur une seconde copie (aucune donnée transformée), lue par le chemin inchangé.
        const ids = (await database.getAllAsync<{ id: string; status: string }>("SELECT id, status FROM sessions")).map((row) => row.id);
        const referencePath = join(work, "reference.db");
        copyFileSync(path, referencePath);
        const reference = NodeSqliteDatabase.openFile(referencePath);
        await reference.withExclusiveTransactionAsync((transaction) => applyMigration046Schema(transaction));
        const before = new Map<string, SessionStructure<Activity>>();
        for (const id of ids) before.set(id, (await new SqliteSessionRepository(reference).findForConsultation(id))!.structure);
        reference.close();

        await migrateDatabase(database);
        const repository = new SqliteSessionRepository(database);
        for (const id of ids) {
          const after = (await repository.findForConsultation(id))!.structure;
          const legacy = before.get(id)!;
          const lowered = legacyConversionBlocks(legacy).length > 0 ? null : formatToLegacy(legacyToFormatStructure(legacy));
          const expected = lowered === null || lowered.status !== "LOWERED" ? legacy : { ...legacy, elements: lowered.structure.elements };
          expect([id, comparable({ ...after, stopPoints: [] }).elements.map((element) => JSON.stringify(element, ["kind", "id", "exercise", "circuit", "cycle", "members", "exercises", "format", "key", "settings", "repeatCount", "nature", "executionParameters", "series", "target", "value", "count", "rows", "loadKg", "postActivityRecoverySeconds"]))]).toEqual([
            id,
            comparable({ ...expected, stopPoints: [] }).elements.map((element) => JSON.stringify(element, ["kind", "id", "exercise", "circuit", "cycle", "members", "exercises", "format", "key", "settings", "repeatCount", "nature", "executionParameters", "series", "target", "value", "count", "rows", "loadKg", "postActivityRecoverySeconds"])),
          ]);
          // Points d'arrêt : ceux de la conversion (« Réponse B » : déplacé après le Format, ou retiré en fin de séance).
          expect(after.stopPoints).toEqual(lowered !== null && lowered.status === "LOWERED" ? lowered.structure.stopPoints : legacy.stopPoints);
        }
      } finally {
        database.close();
      }
    } finally {
      try {
        rmSync(work, { recursive: true, force: true });
      } catch {
        // Fichier encore ouvert après un échec : dossier temporaire laissé au nettoyage du système.
      }
    }
  });
});
