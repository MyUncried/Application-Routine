#!/usr/bin/env node
/**
 * Lot « Format objet », étape 2 — simulation de la migration 046 hors appareil (02/12/2026).
 *
 * Usage : node scripts/format-objet-dry-run.mjs <copie-de-kodjo.db> [--out <rapport.md>]
 *
 * - Le fichier fourni n'est JAMAIS ouvert en écriture : il est copié (avec `-wal` / `-shm` s'ils existent) dans un dossier
 *   temporaire, et tout se passe sur cette copie.
 * - Sur la copie : sauvegarde automatique (`backupDatabase`, comme l'application) puis contrôle de sa restauration ; migration 046
 *   (`applyMigration046`, le code exact livré, chargé tel quel par Node) ; contrôles (clés étrangères, exécutions intactes,
 *   idempotence) ; diagnostic EMOM (listes d'intervalles par tour ou par série, ignorées aujourd'hui à l'exécution).
 * - Rapport Markdown sur la sortie standard, ou dans le fichier `--out`.
 *
 * Prérequis : Node 22.18 ou plus récent (`node:sqlite`, chargement des fichiers `.ts` sans compilation). Aucune dépendance.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.removeAllListeners("warning");
const { DatabaseSync } = await import("node:sqlite");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { applyMigration046, MIGRATION_046_BLOCK_LABELS } = await import(pathToFileURL(join(root, "src/infrastructure/database/migrations/migration046.ts")).href);
const { backupDatabase } = await import(pathToFileURL(join(root, "src/infrastructure/database/backupDatabase.ts")).href);

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const outPath = outIndex >= 0 ? args[outIndex + 1] : null;
const source = args.find((arg, index) => !arg.startsWith("--") && index !== outIndex + 1);
if (!source || !existsSync(source)) {
  console.error("Usage : node scripts/format-objet-dry-run.mjs <copie-de-kodjo.db> [--out <rapport.md>]");
  process.exit(2);
}

// ---------------------------------------------------------------------------
// Copie temporaire (l'original n'est jamais ouvert)
// ---------------------------------------------------------------------------
const work = mkdtempSync(join(tmpdir(), "kodjo-format-objet-"));
const copy = join(work, "kodjo.db");
copyFileSync(source, copy);
for (const suffix of ["-wal", "-shm"]) if (existsSync(source + suffix)) copyFileSync(source + suffix, copy + suffix);
const native = new DatabaseSync(copy);
native.exec("PRAGMA foreign_keys = ON");

/** Même interface que `Database` (application), sur `node:sqlite`. */
const database = {
  async execAsync(sql) {
    native.exec(sql);
  },
  async runAsync(sql, parameters = []) {
    const result = native.prepare(sql).run(...parameters);
    return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
  },
  async getFirstAsync(sql, parameters = []) {
    return native.prepare(sql).get(...parameters) ?? null;
  },
  async getAllAsync(sql, parameters = []) {
    return native.prepare(sql).all(...parameters);
  },
  async withExclusiveTransactionAsync(task) {
    native.exec("BEGIN IMMEDIATE");
    try {
      await task(database);
      native.exec("COMMIT");
    } catch (error) {
      native.exec("ROLLBACK");
      throw error;
    }
  },
};

const all = (sql, ...parameters) => native.prepare(sql).all(...parameters);
const one = (sql, ...parameters) => native.prepare(sql).get(...parameters);
const columns = (table) => all(`PRAGMA table_info(${table})`).map((row) => row.name);
const tableExists = (table) => one("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = ?", table).n > 0;
const digest = (sql) => createHash("sha256").update(JSON.stringify(all(sql), (_key, value) => (typeof value === "bigint" ? Number(value) : value))).digest("hex").slice(0, 16);
const out = [];
const line = (text = "") => out.push(text);

// ---------------------------------------------------------------------------
// Lecture lisible d'une séance (ancienne et nouvelle forme)
// ---------------------------------------------------------------------------
const KEY = { AMRAP: "AMRAP", FOR_TIME: "For time", EMOM: "EMOM", DEATH_BY: "Death by", TABATA: "Tabata (ancienne clé)", INTERVALS_30_30: "30/30 (ancienne clé)" };
const OPTION = { IN_SEQUENCE: "« À la suite »", SHARED_INTERVAL: "« Dans chaque intervalle »" };
const NATURE = { TOURS: "groupé", SERIES: "alterné" };
const settingsOf = (json) => {
  if (json === null || json === undefined) return {};
  try {
    return JSON.parse(json).values ?? {};
  } catch {
    return { illisible: json };
  }
};
const showSettings = (settings) => {
  const entries = Object.entries(settings);
  return entries.length === 0 ? "" : ` {${entries.map(([key, value]) => `${key}: ${Array.isArray(value) ? `[${value.join(", ")}]` : value}`).join(", ")}}`;
};
const seriesRows = (activity) => {
  try {
    const series = JSON.parse(activity.execution_parameters).series;
    if (series.kind === "UNIFORM") return Array.from({ length: series.count }, () => series);
    return series.rows;
  } catch {
    return [];
  }
};
const targetText = (target) => (target?.kind === "NUMBER" ? String(target.value) : target?.kind === "FAILURE" ? "échec" : "—");

function readSession(sessionId, movements) {
  const hasFormats = tableExists("formats");
  const activityColumns = columns("activities");
  const tourColumns = columns("tours");
  const activities = all(`SELECT * FROM activities WHERE session_id = ?`, sessionId);
  const tours = all(`SELECT * FROM tours WHERE session_id = ?`, sessionId);
  const cycles = all(`SELECT * FROM cycles WHERE session_id = ?`, sessionId);
  const formats = hasFormats ? all(`SELECT * FROM formats WHERE session_id = ?`, sessionId) : [];
  const stopPoints = all(`SELECT * FROM session_stop_points WHERE session_id = ?`, sessionId);
  const hasFormatId = activityColumns.includes("format_id");
  const hasRecovery = tourColumns.includes("recovery_seconds");
  const byPos = (a, b) => a.position - b.position;
  const exerciseText = (activity) => {
    const rows = seriesRows(activity);
    const unit = activity.execution_mode === "DURATION" ? " s" : " rép.";
    const loads = rows.some((row) => row.loadKg > 0) ? ` (charges ${rows.map((row) => row.loadKg).join("-")} kg)` : "";
    const format = activity.format_key ? ` · ${KEY[activity.format_key] ?? activity.format_key}${showSettings(settingsOf(activity.format_settings))}` : "";
    const recovery = activity.post_activity_recovery_present === 1 && activity.post_activity_recovery_seconds > 0 ? ` · récup. ${activity.post_activity_recovery_seconds} s` : "";
    return `${movements.get(activity.source_movement_id) ?? activity.source_movement_id} — ${rows.map((row) => targetText(row.target)).join("-")}${unit}${loads}${format}${recovery}`;
  };
  const lines = [];
  const children = (filter) => [
    ...activities.filter((row) => (hasFormatId ? row.format_id === null : true) && filter(row)).map((row) => ({ position: row.position, kind: "EXERCISE", row })),
    ...tours.filter(filter).map((row) => ({ position: row.position, kind: "CIRCUIT", row })),
    ...formats.filter(filter).map((row) => ({ position: row.position, kind: "FORMAT", row })),
  ];
  const render = (item, indent) => {
    const pad = "  ".repeat(indent);
    if (item.kind === "EXERCISE") lines.push(`${pad}- ${exerciseText(item.row)}`);
    else if (item.kind === "FORMAT") {
      const row = item.row;
      lines.push(`${pad}- **Format ${KEY[row.format_key]}**${row.format_option ? ` ${OPTION[row.format_option]}` : ""}${showSettings(settingsOf(row.format_settings))}${row.name ? ` « ${row.name} »` : ""}`);
      for (const member of activities.filter((activity) => activity.format_id === row.id).sort(byPos)) lines.push(`${pad}  - ${exerciseText(member)}`);
    } else if (item.kind === "CIRCUIT") {
      const row = item.row;
      const carrier = row.format_key ? ` · porteur ${KEY[row.format_key] ?? row.format_key}${showSettings(settingsOf(row.format_settings))}` : "";
      const recovery = hasRecovery && row.recovery_seconds !== null ? ` · récup. du circuit ${row.recovery_seconds} s` : "";
      lines.push(`${pad}- **Circuit ${NATURE[row.nature] ?? row.nature} × ${row.repeat_count}**${row.name ? ` « ${row.name} »` : ""}${row.origin_model ? ` (modèle ${row.origin_model})` : ""}${carrier}${recovery}`);
      for (const child of children((other) => other.tour_id === row.id && other !== row).sort(byPos)) render(child, indent + 1);
    } else {
      const row = item.row;
      lines.push(`${pad}- **Cycle × ${row.repeat_count}**`);
      for (const child of children((other) => (other.cycle_id ?? null) === row.id && (other.tour_id ?? null) === null).sort(byPos)) render(child, indent + 1);
    }
  };
  const main = [
    ...children((row) => (row.tour_id ?? null) === null && (row.cycle_id ?? null) === null),
    ...cycles.map((row) => ({ position: row.position, kind: "CYCLE", row })),
  ].sort(byPos);
  for (const item of main) render(item, 0);
  if (stopPoints.length > 0) lines.push(`- Points d'arrêt : ${stopPoints.length}`);
  return lines;
}

// ---------------------------------------------------------------------------
// Diagnostic EMOM (avant migration, ancienne forme)
// ---------------------------------------------------------------------------
/** Copie figée de `emomIntervalsOf` (domaine) : liste utilisable si son premier terme égale l'intervalle unique. */
function intervalsOf(settings, scalarId, listId, count) {
  const scalar = settings[scalarId];
  const single = typeof scalar === "number" && scalar > 0 ? scalar : 60;
  const list = settings[listId];
  const present = Array.isArray(list) && list.length > 0;
  const usable = present && list[0] === single && list.every((value) => typeof value === "number" && value > 0);
  return { single, list: present ? list : null, usable, values: Array.from({ length: Math.max(1, count) }, (_, rank) => (usable ? (list[rank] ?? single) : single)) };
}

function emomDiagnostic(session, movements) {
  const tours = all("SELECT * FROM tours WHERE session_id = ?", session.id);
  const cycles = new Map(all("SELECT * FROM cycles WHERE session_id = ?", session.id).map((row) => [row.id, row]));
  const activities = all("SELECT * FROM activities WHERE session_id = ?", session.id);
  const tourById = new Map(tours.map((row) => [row.id, row]));
  const findings = [];
  const passesOf = (cycleId, tour) => {
    const cycle = cycleId ? cycles.get(cycleId) : null;
    return (cycle?.repeat_count ?? 1) * (tour && tour.nature === "TOURS" && !tour.format_key ? tour.repeat_count : 1);
  };
  for (const tour of tours) {
    if (tour.format_key !== "EMOM") continue;
    const result = intervalsOf(settingsOf(tour.format_settings), "windowSeconds", "windowsSeconds", tour.repeat_count);
    if (result.list === null) continue;
    const members = activities.filter((row) => row.tour_id === tour.id).map((row) => movements.get(row.source_movement_id) ?? "?").join(", ");
    findings.push({ element: `EMOM « dans chaque intervalle » [${members}]`, count: tour.repeat_count, ...result, passes: passesOf(tour.cycle_id, null) });
  }
  for (const activity of activities) {
    if (activity.format_key !== "EMOM") continue;
    const tour = activity.tour_id ? tourById.get(activity.tour_id) : null;
    if (tour?.format_key === "EMOM") continue;
    const seriesCount = Math.max(1, seriesRows(activity).length || activity.series_count || 1);
    const count = tour && tour.nature === "SERIES" ? Math.min(seriesCount, tour.repeat_count) : seriesCount;
    const result = intervalsOf(settingsOf(activity.format_settings), "intervalSeconds", "intervalsSeconds", count);
    if (result.list === null) continue;
    const where = tour ? ` (circuit ${NATURE[tour.nature]} × ${tour.repeat_count})` : "";
    findings.push({ element: `EMOM ${movements.get(activity.source_movement_id) ?? "?"}${where}`, count, ...result, passes: passesOf(tour ? tour.cycle_id : activity.cycle_id, tour) });
  }
  return findings.map((finding) => {
    const today = finding.count * finding.single;
    const future = finding.values.reduce((sum, value) => sum + value, 0);
    return { ...finding, today, future, todayTotal: today * finding.passes, futureTotal: future * finding.passes };
  });
}

const mmss = (seconds) => `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")} s`;

// ---------------------------------------------------------------------------
// Déroulé
// ---------------------------------------------------------------------------
const version = one("PRAGMA user_version").user_version;
line(`# Simulation de la migration 046 (Format objet) — ${new Date().toISOString().slice(0, 10)}`);
line();
line(`Base : \`${basename(source)}\` (copie de travail temporaire ; le fichier fourni n'est pas modifié). Version lue : ${version}.`);
line();
if (version !== 45) {
  line(version === 46 ? "Base déjà en version 46 : rien à simuler." : `Base en version ${version} : ouvrez-la d'abord avec l'application en version 45 (les migrations antérieures ne sont pas rejouées ici).`);
  finish(version === 46 ? 0 : 1);
}

const movements = new Map(all("SELECT id, name FROM movements").map((row) => [row.id, row.name]));
const sessions = all("SELECT id, name, status FROM sessions ORDER BY created_at, id");
const TREE_TABLES = ["sessions", "cycles", "tours", "activities", "session_stop_points"];
const counts = () => Object.fromEntries(TREE_TABLES.map((table) => [table, one(`SELECT COUNT(*) AS n FROM ${table}`).n]));
const countsBefore = counts();
const treeDigestBefore = Object.fromEntries(TREE_TABLES.map((table) => [table, digest(`SELECT * FROM ${table} ORDER BY rowid`)]));
const executionsDigest = () => digest("SELECT * FROM executions ORDER BY rowid");
const executionsBefore = executionsDigest();
const fkKey = (row) => `${row.table}|${row.rowid}|${row.parent}|${row.fkid}`;
const fkBefore = new Set(all("PRAGMA foreign_key_check").map(fkKey));
const fkByTable = (rows) => Object.entries(rows.reduce((acc, row) => ({ ...acc, [`${row.table} → ${row.parent}`]: (acc[`${row.table} → ${row.parent}`] ?? 0) + 1 }), {})).map(([key, n]) => `${key} : ${n}`).join(", ");
const before = new Map(sessions.map((session) => [session.id, readSession(session.id, movements)]));
const emom = sessions.flatMap((session) => emomDiagnostic(session, movements).map((finding) => ({ session, ...finding })));

// Sauvegarde, comme l'application au démarrage, puis contrôle de restauration (ouverture de la copie seule).
const backup = await backupDatabase(database, 45);
const restored = new DatabaseSync(backup.path, { readOnly: true });
const restoredVersion = restored.prepare("PRAGMA user_version").get().user_version;
const restoredDigest = Object.fromEntries(TREE_TABLES.map((table) => [table, createHash("sha256").update(JSON.stringify(restored.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all())).digest("hex").slice(0, 16)]));
restored.close();
const restoreOk = restoredVersion === 45 && TREE_TABLES.every((table) => restoredDigest[table] === treeDigestBefore[table]);

// Migration (code livré), version portée à 46, comme `migrateDatabase`.
let report;
await database.withExclusiveTransactionAsync(async (transaction) => {
  report = await applyMigration046(transaction, { now: () => new Date().toISOString() });
  native.exec("PRAGMA user_version = 46");
});
const dumpAfter = TREE_TABLES.concat(["formats", "format_migration_issues"]).map((table) => digest(`SELECT * FROM ${table} ORDER BY rowid`)).join(".");
// Idempotence : seconde application sans effet.
await database.withExclusiveTransactionAsync(async (transaction) => {
  await applyMigration046(transaction, { now: () => "1970-01-01T00:00:00.000Z" });
});
const idempotent = TREE_TABLES.concat(["formats", "format_migration_issues"]).map((table) => digest(`SELECT * FROM ${table} ORDER BY rowid`)).join(".") === dumpAfter;
const foreignKeysAll = all("PRAGMA foreign_key_check");
const foreignKeys = foreignKeysAll.filter((row) => !fkBefore.has(fkKey(row)));
const countsAfter = counts();

const migrated = report.sessions.filter((session) => session.status === "MIGRATED");
const unchanged = report.sessions.filter((session) => session.status === "UNCHANGED");
const blocked = report.sessions.filter((session) => session.status === "NOT_MIGRATED");

line("## Bilan");
line();
line(`| | Nombre |`);
line(`|---|---|`);
line(`| Séances | ${sessions.length} |`);
line(`| Migrées (au moins un Format créé) | ${migrated.length} |`);
line(`| Sans format (seule la récupération des circuits est reprise) | ${unchanged.length} |`);
line(`| **Non migrées, à arbitrer** | **${blocked.length}** |`);
line(`| Formats créés | ${report.sessions.reduce((sum, session) => sum + session.formatIds.length, 0)} |`);
line();
line("## Contrôles");
line();
line(`- Sauvegarde automatique : ${backup ? `copie \`${basename(backup.path)}\` créée et contrôlée` : "aucune"}.`);
line(`- Restauration : la copie se rouvre en version ${restoredVersion}, tables de séances identiques à la base d'origine : **${restoreOk ? "OK" : "ÉCHEC"}**.`);
line(`- Exercices : ${countsBefore.activities} avant, ${countsAfter.activities} après ; séances ${countsBefore.sessions} → ${countsAfter.sessions} ; cycles ${countsBefore.cycles} → ${countsAfter.cycles} ; circuits ${countsBefore.tours} → ${countsAfter.tours} (circuits porteurs remplacés par des Formats).`);
line(`- Clés étrangères : ${foreignKeys.length === 0 ? "aucune violation nouvelle" : `**${foreignKeys.length} violation(s) nouvelle(s)** (${fkByTable(foreignKeys)})`} ; ${fkBefore.size} violation(s) préexistante(s), hors des tables de la migration, laissées telles quelles${fkBefore.size > 0 ? ` (${fkByTable(foreignKeysAll.filter((row) => fkBefore.has(fkKey(row))))})` : ""}.`);
line(`- Exécutions (instantanés et points de reprise) : ${executionsDigest() === executionsBefore ? "inchangées" : "**MODIFIÉES**"}.`);
line(`- Idempotence (seconde application) : ${idempotent ? "aucun changement" : "**changement détecté**"}.`);
line();

line("## Séances non migrées (à arbitrer)");
line();
if (blocked.length === 0) line("Aucune.");
for (const session of blocked) {
  line(`### ${session.name}`);
  line();
  for (const block of session.blocks) line(`- ${MIGRATION_046_BLOCK_LABELS[block.reason] ?? block.reason} (élément \`${block.elementId}\`)`);
  line();
  line("Forme actuelle (inchangée) :");
  line();
  for (const text of before.get(session.sessionId) ?? []) line(text);
  line();
}

line("## Diagnostic EMOM (listes d'intervalles)");
line();
line("Aujourd'hui, le moteur ne joue que l'intervalle de base ; à l'étape 3, il jouera la liste par tour ou par série. Seuls les EMOM qui portent une liste sont listés.");
line();
if (emom.length === 0) line("Aucun EMOM ne porte de liste d'intervalles : aucune durée ne changera.");
else {
  line("| Séance | EMOM | Intervalle de base | Liste | Tours / séries | Joué aujourd'hui | Sera joué | Passages | Total aujourd'hui → après |");
  line("|---|---|---|---|---|---|---|---|---|");
  for (const finding of emom) {
    const list = finding.list === null ? "—" : `${finding.list.join(", ")}${finding.usable ? "" : " (inutilisable : 1re valeur ≠ base, ignorée)"}`;
    line(
      `| ${finding.session.name} | ${finding.element} | ${finding.single} s | ${list} | ${finding.count} | ${mmss(finding.today)} | ${mmss(finding.future)}${finding.future !== finding.today ? " **(change)**" : ""} | ${finding.passes} | ${mmss(finding.todayTotal)} → ${mmss(finding.futureTotal)} |`,
    );
  }
}
line();

line("## Séances migrées (avant → après)");
line();
if (migrated.length === 0) line("Aucune.");
const afterMovements = new Map(all("SELECT id, name FROM movements").map((row) => [row.id, row.name]));
for (const session of migrated) {
  line(`### ${session.name}`);
  line();
  for (const change of session.changes) line(`- ${change}`);
  line();
  line("Avant :");
  line();
  for (const text of before.get(session.sessionId) ?? []) line(text);
  line();
  line("Après :");
  line();
  for (const text of readSession(session.sessionId, afterMovements)) line(text);
  line();
}

line("## Séances sans format");
line();
line(unchanged.length === 0 ? "Aucune." : unchanged.map((session) => session.name).join(" ; "));
line();
finish(restoreOk && foreignKeys.length === 0 && idempotent ? 0 : 1);

function finish(code) {
  native.close();
  const text = out.join("\n") + "\n";
  if (outPath) writeFileSync(outPath, text, "utf8");
  else process.stdout.write(text);
  rmSync(work, { recursive: true, force: true });
  if (outPath) console.error(`Rapport écrit : ${outPath}`);
  process.exit(code);
}
