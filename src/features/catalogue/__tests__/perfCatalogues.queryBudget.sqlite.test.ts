import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { ActivityDefinitionService } from "@/features/activities/ActivityDefinitionService";
import { MovementCatalogueService } from "@/features/activities/MovementCatalogueService";
import { EMPTY_MOVEMENT_FILTERS, visibleMovementItems } from "@/features/activities/movementCatalogueView";
import { SqliteCatalogueRegistry } from "@/infrastructure/catalogue/SqliteCatalogueRegistry";
import type { Database, SqlParameters, SqlRunResult } from "@/infrastructure/database/Database";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { SqliteMovementRepository } from "@/infrastructure/database/repositories/SqliteMovementRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";
import { seedMovement } from "@/infrastructure/database/testing/seedMovement";
import {
  noteDatabaseWrite,
  resetDatabaseWriteTrackingForTests,
  trackDatabaseWrites,
} from "@/shared/utils/writeVersion";

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026, règles 1, 4, 7 et 8 ; mission PERF-CATALOGUES) — budgets de requêtes
 * sur une base SQLite réelle (`node:sqlite`), indépendants du nombre de Mouvements et de familles :
 * - Catalogue des Mouvements : une lecture complète à l'ouverture, aucune au retour sans écriture ;
 * - Ma bibliothèque : 8 caractères saisis, aucune lecture ;
 * - Composition : positions de niveau et choix de mouvements sans lecture par famille, aucune relecture au retour ;
 * - Bibliothèques installées : fiches lues hors transaction exclusive une fois l'instantané frais ; Mouvements importés en une
 *   lecture.
 * Le suivi des écritures (`trackDatabaseWrites`, `noteDatabaseWrite`) joue le rôle d'`ExpoDatabase` dans l'application.
 */

type Counts = { queries: number; rows: number; transactions: number };

/** Base comptée : requêtes de lecture, lignes lues, transactions exclusives ; signale les écritures comme `ExpoDatabase`. */
class CountingDatabase implements Database {
  readonly counts: Counts = { queries: 0, rows: 0, transactions: 0 };
  constructor(private readonly inner: Database, private readonly root: CountingDatabase | null = null) {}
  private get total(): Counts {
    return (this.root ?? this).counts;
  }
  reset(): void {
    this.counts.queries = 0;
    this.counts.rows = 0;
    this.counts.transactions = 0;
  }
  async execAsync(source: string): Promise<void> {
    try {
      await this.inner.execAsync(source);
    } finally {
      noteDatabaseWrite();
    }
  }
  async runAsync(source: string, parameters?: SqlParameters): Promise<SqlRunResult> {
    try {
      return await this.inner.runAsync(source, parameters);
    } finally {
      noteDatabaseWrite();
    }
  }
  async getFirstAsync<T>(source: string, parameters?: SqlParameters): Promise<T | null> {
    this.total.queries += 1;
    const row = await this.inner.getFirstAsync<T>(source, parameters);
    if (row !== null) this.total.rows += 1;
    return row;
  }
  async getAllAsync<T>(source: string, parameters?: SqlParameters): Promise<T[]> {
    this.total.queries += 1;
    const rows = await this.inner.getAllAsync<T>(source, parameters);
    this.total.rows += rows.length;
    return rows;
  }
  async withExclusiveTransactionAsync(task: (transaction: Database) => Promise<void>): Promise<void> {
    this.total.transactions += 1;
    await this.inner.withExclusiveTransactionAsync((transaction) => task(new CountingDatabase(transaction, this.root ?? this)));
  }
}

const NOW = "2026-12-27T10:00:00.000Z";
let raw: NodeSqliteDatabase;
let db: CountingDatabase;
let sequence = 0;

/** `movementCount` Mouvements, par familles de `familySize` (les derniers seuls si le compte ne tombe pas juste). */
async function seedCatalogue(movementCount: number, familySize: number): Promise<void> {
  for (let index = 0; index < movementCount; index += 1) {
    const id = `m-${String(index).padStart(3, "0")}`;
    await seedMovement(raw, { movementId: id, name: `Mouvement ${String(index).padStart(3, "0")}` });
    const family = Math.floor(index / familySize);
    await raw.runAsync("UPDATE movements SET level_group_id = ?, level_sort_key = ? WHERE id = ?", [
      `famille-${family}`,
      index % familySize,
      id,
    ]);
  }
}

const repository = () => new SqliteMovementRepository(db, () => `gen-${++sequence}`, () => NOW);

async function measure<T>(run: () => Promise<T>): Promise<Counts & { ms: number; value: T }> {
  db.reset();
  const started = performance.now();
  const value = await run();
  return { ...db.counts, ms: performance.now() - started, value };
}

beforeEach(async () => {
  raw = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(raw);
  db = new CountingDatabase(raw);
  sequence = 0;
  resetDatabaseWriteTrackingForTests();
  trackDatabaseWrites();
});

afterEach(() => {
  resetDatabaseWriteTrackingForTests();
  raw.close();
});

describe("Catalogue des Mouvements — lecture complète et retour sur l'écran", () => {
  it.each([20, 80])("%i Mouvements : budget fixe à l'ouverture, aucune requête au retour sans écriture", async (count) => {
    await seedCatalogue(count, 4);
    // Comme `ActivityDefinitionService.movementCatalogue` : un service neuf à chaque accès, sur le même dépôt.
    const movements = repository();
    const catalogue = new MovementCatalogueService(movements);
    const first = await measure(() => catalogue.listEntries());
    expect(first.value).toHaveLength(count);
    // search("") (Mouvements + médias + phases + zones + variantes) + archivés + occurrences : constant.
    expect(first.queries).toBeLessThanOrEqual(8);
    expect(first.transactions).toBe(0);
    // Retour sur l'écran (focus), service recréé : même lecture.
    const again = await measure(() => new MovementCatalogueService(movements).listEntries());
    expect(again.queries).toBe(0);
    expect(again.value).toBe(first.value);
    // Après une écriture, relecture.
    await db.runAsync("UPDATE movements SET description = 'x' WHERE id = 'm-000'");
    const afterWrite = await measure(() => catalogue.listEntries());
    expect(afterWrite.queries).toBe(first.queries);
    console.log(`PERF catalogue ${count} : ouverture ${first.queries} requêtes / ${first.rows} lignes / ${first.ms.toFixed(1)} ms ; retour ${again.queries}`);
  });
});

describe("Ma bibliothèque — 8 caractères saisis", () => {
  it("filtre les entrées en mémoire : aucune requête pendant la frappe", async () => {
    await seedCatalogue(80, 4);
    const catalogue = new MovementCatalogueService(repository());
    const entries = await catalogue.listEntries();
    db.reset();
    const typed = "Mouvemen";
    for (let length = 1; length <= typed.length; length += 1) {
      // Patron de `useVisibleMovementIds` (27/12/2026) : entrées lues au retour sur l'écran, filtrées à chaque caractère.
      visibleMovementItems(entries, typed.slice(0, length), EMPTY_MOVEMENT_FILTERS);
      // Même en relisant (ancien patron : une lecture par caractère), la lecture gardée ne touche pas la base.
      await catalogue.listEntries();
    }
    expect(db.counts.queries).toBe(0);
  });
});

describe("Composition — positions de niveau et choix de mouvements", () => {
  it.each([10, 40])("%i familles : pas de lecture par famille, aucune relecture au retour", async (families) => {
    await seedCatalogue(families * 3, 3);
    const service = new ActivityDefinitionService(undefined, undefined, undefined, undefined, repository());
    const positions = await measure(() => service.listMovementLevelPositions());
    expect(positions.value.size).toBe(families * 3);
    expect(positions.queries).toBeLessThanOrEqual(6);
    const choices = await measure(() => service.listMovementChoices());
    expect(choices.value).toHaveLength(families * 3);
    expect(choices.queries).toBeLessThanOrEqual(7);
    const focus = await measure(async () => {
      await service.listMovementLevelPositions();
      await service.listMovementChoices();
    });
    expect(focus.queries).toBe(0);
    console.log(
      `PERF composition ${families} familles : positions ${positions.queries} req / ${positions.rows} lignes / ${positions.ms.toFixed(1)} ms ; ` +
        `choix ${choices.queries} req / ${choices.rows} lignes / ${choices.ms.toFixed(1)} ms ; retour ${focus.queries}`,
    );
  });
});

describe("Bibliothèques installées — lectures du registre", () => {
  it("fiches installées : transaction pour la première lecture après une écriture, connexion partagée ensuite", async () => {
    const registryRaw = NodeSqliteDatabase.openInMemory();
    try {
      const registryDb = new CountingDatabase(registryRaw);
      const registry = await SqliteCatalogueRegistry.open(registryDb, () => NOW);
      for (let index = 0; index < 30; index += 1) {
        await registryDb.runAsync(
          "INSERT INTO installed_sheets (catalogue_id, sheet_id, movement_id, revision, fingerprint, sheet_json, installed_at, updated_at) VALUES (?, ?, ?, '1', 'f', '{}', ?, ?)",
          ["cat", `s-${index}`, `m-${index}`, NOW, NOW],
        );
      }
      registryDb.reset();
      expect(await registry.allInstalledSheets()).toHaveLength(30);
      const first = { ...registryDb.counts };
      registryDb.reset();
      await registry.allInstalledSheets();
      await registry.allInstalledSheets();
      const next = { ...registryDb.counts };
      expect(first).toMatchObject({ queries: 1, transactions: 1 });
      expect(next).toMatchObject({ queries: 2, transactions: 0 });

      registryDb.reset();
      const imported = await registry.installedMovementIds();
      expect(imported.size).toBe(30);
      expect(registryDb.counts.queries).toBe(1);
        console.log(`PERF registre : 1re lecture ${first.transactions} transaction, suivantes ${next.transactions} ; Mouvements importés 1 requête pour 30`);
    } finally {
      registryRaw.close();
    }
  });
});
