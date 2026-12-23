import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "@jest/globals";

import { MovementCatalogueService } from "@/features/activities/MovementCatalogueService";
import { PlanningService } from "@/features/planning/PlanningService";
import { SessionService } from "@/features/sessions/SessionService";
import { projectSessionForCatalogue } from "@/features/sessions/sessionCatalogueProjection";
import type { Database } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteCategoryRepository } from "@/infrastructure/database/repositories/SqliteCategoryRepository";
import { SqliteExecutionRepository } from "@/infrastructure/database/repositories/SqliteExecutionRepository";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { SqliteOccurrenceExecutionRepository } from "@/infrastructure/database/repositories/SqliteOccurrenceExecutionRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { SqliteSessionRepository } from "@/infrastructure/database/repositories/SqliteSessionRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/**
 * Mission PERFORMANCE-LATENCES (recette iPhone du 08/12/2026, Hermann : « latences entre le moment où on appuie sur un bouton et le
 * moment où l'action se déroule ») — banc de mesure FACULTATIF sur une COPIE de base réelle (jamais committée) : lancé seulement si
 * `KODJO_DB_COPY` désigne un fichier. La copie est recopiée dans un dossier temporaire, migrée, puis lue par les chemins de
 * chargement des écrans concernés ; l'original n'est pas ouvert. Mesures sur ordinateur (Node), à ne pas confondre avec l'iPhone.
 *
 * PowerShell : `$env:KODJO_DB_COPY = "C:\chemin\kodjo.db"; npx jest latences.realCopy --maxWorkers=1`
 */
const source = process.env.KODJO_DB_COPY;
const run = source !== undefined && existsSync(source) ? it : it.skip;

/** Compte les requêtes passées à la base (lectures et écritures). */
function counting(database: Database): { readonly database: Database; readonly count: () => number; readonly reset: () => void } {
  let calls = 0;
  const wrap = (inner: Database): Database => ({
    execAsync: (sql) => {
      calls += 1;
      return inner.execAsync(sql);
    },
    runAsync: (sql, parameters) => {
      calls += 1;
      return inner.runAsync(sql, parameters);
    },
    getFirstAsync: (sql, parameters) => {
      calls += 1;
      return inner.getFirstAsync(sql, parameters);
    },
    getAllAsync: (sql, parameters) => {
      calls += 1;
      return inner.getAllAsync(sql, parameters);
    },
    withExclusiveTransactionAsync: (task) => inner.withExclusiveTransactionAsync((transaction) => task(wrap(transaction))),
  });
  return { database: wrap(database), count: () => calls, reset: () => (calls = 0) };
}

async function measure(label: string, counter: { count: () => number; reset: () => void }, task: () => Promise<unknown>): Promise<void> {
  await task(); // échauffement
  const times: number[] = [];
  let queries = 0;
  for (let index = 0; index < 5; index += 1) {
    counter.reset();
    const start = performance.now();
    await task();
    times.push(performance.now() - start);
    queries = counter.count();
  }
  times.sort((a, b) => a - b);
  console.log(`${label} : médiane ${times[2]!.toFixed(1)} ms (min ${times[0]!.toFixed(1)}, max ${times[4]!.toFixed(1)}), ${queries} requêtes`);
}

describe("latences des écrans sur une copie de base réelle (KODJO_DB_COPY)", () => {
  run("mesure des chargements du Catalogue, des Routines et de l'Agenda", async () => {
    const work = mkdtempSync(join(tmpdir(), "kodjo-latences-"));
    try {
      const path = join(work, "kodjo.db");
      copyFileSync(source!, path);
      const native = NodeSqliteDatabase.openFile(path);
      try {
        await migrateDatabase(native);
        const counter = counting(native);
        const database = counter.database;
        const sessions = new SessionService(new SqliteSessionRepository(database), new SqliteCategoryRepository(database), () => "x");
        const movements = new MovementCatalogueService(new SqliteMovementRepository(database));
        const occurrenceExecutions = new SqliteOccurrenceExecutionRepository(database);
        const planning = new PlanningService({
          repository: new SqliteRoutineRepository(database),
          occurrenceExecutions: () => occurrenceExecutions.list(),
          executions: () => new SqliteExecutionRepository(database).listForAgenda(),
          executionSnapshots: (ids) => new SqliteExecutionRepository(database).snapshotsFor(ids),
          newId: () => "x",
          now: () => new Date(),
        });
        const counts = await native.getFirstAsync<Record<string, number>>(
          "SELECT (SELECT COUNT(*) FROM sessions) AS sessions, (SELECT COUNT(*) FROM activities) AS activities, (SELECT COUNT(*) FROM movements) AS movements, (SELECT COUNT(*) FROM routines) AS routines, (SELECT COUNT(*) FROM executions) AS executions, (SELECT COUNT(*) FROM occurrence_executions) AS occurrenceExecutions",
        );
        console.log("Base :", JSON.stringify(counts));

        await measure("Catalogue des mouvements — listEntries", counter, () => movements.listEntries());
        await measure("Catalogue des séances — listCatalogueSessions + projection", counter, async () =>
          (await sessions.listCatalogueSessions()).map((record) => projectSessionForCatalogue(record, new Map())),
        );
        await measure("Routines — listRoutines + routineActivity + occurrenceStartedTest", counter, () =>
          Promise.all([planning.listRoutines(), planning.routineActivity(), planning.occurrenceStartedTest()]),
        );
        await measure("Routines — journalData (une lecture)", counter, () => planning.journalData());
        await measure("Agenda — dont listForAgenda (toutes les Exécutions)", counter, () => new SqliteExecutionRepository(database).listForAgenda());
        await measure("Agenda — dont Exécutions liées", counter, () => occurrenceExecutions.list());
        await measure("Agenda — dont routines", counter, () => new SqliteRoutineRepository(database).list());
        const today = new Date();
        const iso = (date: Date) => date.toISOString().slice(0, 10) as never;
        await measure("Agenda — agendaData (8 semaines)", counter, () =>
          planning.agendaData(iso(new Date(today.getTime() - 28 * 86_400_000)), iso(new Date(today.getTime() + 28 * 86_400_000))),
        );
        expect(true).toBe(true);
      } finally {
        native.close();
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
