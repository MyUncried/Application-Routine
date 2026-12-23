import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { PHASE_THEME_COLORS } from "@/domain/programs/phaseThemes";
import { withNewVersion } from "@/domain/programs/programCalendar";
import type { ProgramDraft } from "@/domain/programs/Program";
import { PlanningService } from "@/features/planning/PlanningService";
import { ProgramService } from "@/features/programs/ProgramService";
import { DATABASE_VERSION } from "@/infrastructure/database/constants";
import { migrateDatabase } from "@/infrastructure/database/migrateDatabase";
import { applyMigration057 } from "@/infrastructure/database/migrations/migration057";
import { SqliteProgramRepository } from "@/infrastructure/database/repositories/SqliteProgramRepository";
import { SqliteRoutineRepository } from "@/infrastructure/database/repositories/SqliteRoutineRepository";
import { NodeSqliteDatabase } from "@/infrastructure/database/testing/NodeSqliteDatabase";

/** D-694 (Hermann, 13/12/2026) — thème de couleurs du programme : migration 057, persistance, couleurs des phases de la carte. */

const NOW = new Date(2030, 7, 10, 12, 0);

let database: NodeSqliteDatabase;
let programs: ProgramService;
let ids = 0;

const draft = (patch: Partial<ProgramDraft> = {}): ProgramDraft => ({
  name: "Rééducation",
  objective: "",
  startDate: "2030-08-01",
  endDate: "2030-08-28",
  painTracking: false,
  ...patch,
});

beforeEach(async () => {
  database = NodeSqliteDatabase.openInMemory();
  await migrateDatabase(database);
  ids = 0;
  const planning = new PlanningService({
    repository: new SqliteRoutineRepository(database),
    newId: () => `id-${++ids}`,
    now: () => NOW,
    occurrenceExecutions: async () => [],
    reminders: { refresh: async () => undefined, ensurePermission: async () => true, isPermitted: async () => true },
  });
  programs = new ProgramService({ repository: new SqliteProgramRepository(database), planning, newId: () => `p-${++ids}`, now: () => NOW });
});

afterEach(() => {
  database.close();
});

describe("migration 057 — thème de couleurs des phases", () => {
  it("depuis 56 : programmes existants en Doux ; valeur hors des 9 thèmes refusée ; idempotente ; version 57", async () => {
    const db = NodeSqliteDatabase.openInMemory();
    await migrateDatabase(db, undefined, 56);
    const owner = (await db.getFirstAsync<{ id: string }>("SELECT id FROM users"))!.id;
    await db.runAsync(
      "INSERT INTO programs (id, owner_id, name, objective, start_date, end_date, pain_tracking, terminated_at, created_at, updated_at) VALUES ('a', ?, 'P', NULL, '2030-08-01', '2030-09-30', 0, NULL, 'c', 'u')",
      [owner],
    );
    await migrateDatabase(db);
    expect(DATABASE_VERSION).toBe(74);
    expect(await db.getFirstAsync("PRAGMA user_version")).toEqual({ user_version: 74 });
    expect(await db.getFirstAsync("SELECT phase_theme FROM programs WHERE id = 'a'")).toEqual({ phase_theme: "DOUX" });
    await expect(db.runAsync("UPDATE programs SET phase_theme = 'ROUGE' WHERE id = 'a'")).rejects.toThrow();
    await db.runAsync("UPDATE programs SET phase_theme = 'SAUGE' WHERE id = 'a'");
    await applyMigration057(db);
    expect(await db.getFirstAsync("SELECT phase_theme FROM programs WHERE id = 'a'")).toEqual({ phase_theme: "SAUGE" });
    db.close();
  });
});

describe("D-694 — persistance du thème avec le programme", () => {
  it("nouveau programme : Doux par défaut ; thème choisi enregistré, relu, puis modifié", async () => {
    const created = await programs.createProgram(draft());
    if (created.status !== "SAVED") throw new Error(created.status);
    expect(created.program.phaseTheme).toBe("DOUX");
    const oceanic = await programs.createProgram(draft({ name: "Trail", phaseTheme: "OCEAN" }));
    if (oceanic.status !== "SAVED") throw new Error(oceanic.status);
    expect((await programs.getProgram(oceanic.program.id))!.phaseTheme).toBe("OCEAN");
    const updated = await programs.updateProgram(oceanic.program.id, draft({ name: "Trail", phaseTheme: "ROSE" }));
    expect(updated.status).toBe("SAVED");
    expect((await programs.getProgram(oceanic.program.id))!.phaseTheme).toBe("ROSE");
    // Modification sans thème dans le brouillon : thème enregistré conservé.
    await programs.updateProgram(oceanic.program.id, { ...draft({ name: "Trail" }), phaseTheme: undefined });
    expect((await programs.getProgram(oceanic.program.id))!.phaseTheme).toBe("ROSE");
  });

  it("cartes du catalogue : phases datées dans l'ordre, couleur n du thème du programme, nom du programme pour une phase sans nom", async () => {
    const created = await programs.createProgram(draft({ phaseTheme: "BLEU" }));
    if (created.status !== "SAVED") throw new Error(created.status);
    const repository = new SqliteProgramRepository(database);
    const versions = await repository.calendarVersions(created.program.id);
    const current = versions[versions.length - 1]!;
    const setting = { ...current.setting, phases: [{ id: "phase-1", periods: 2, adjustDays: 0, name: "Base" }, { id: "phase-2", periods: 2, adjustDays: 0 }] };
    await repository.saveWithCalendar(created.program, withNewVersion(versions, setting, current.anchorDate, "2030-08-10"));
    const summary = (await programs.listSummaries()).find((item) => item.program.id === created.program.id)!;
    // Bas des cartes de l'Historique et de l'Agenda (23/12/2026) : mêmes phases datées, programmes demandés seulement.
    const cards = await programs.cardPrograms(new Set([created.program.id]));
    expect([...cards.keys()]).toEqual([created.program.id]);
    expect(cards.get(created.program.id)).toMatchObject({ name: created.program.name, startDate: created.program.startDate, endDate: created.program.endDate });
    expect(cards.get(created.program.id)!.phases.map((phase) => phase.name)).toEqual(summary.phases.map((phase) => phase.name));
    expect((await programs.cardPrograms(new Set())).size).toBe(0);
    expect(summary.phases.map((phase) => [phase.id, phase.name, phase.start, phase.days, phase.color])).toEqual([
      ["phase-1", "Base", "2030-08-01", 14, PHASE_THEME_COLORS.BLEU[0]],
      ["phase-2", "Rééducation", "2030-08-15", 14, PHASE_THEME_COLORS.BLEU[1]],
    ]);
  });
});
