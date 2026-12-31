import * as Crypto from "expo-crypto";
import * as SQLite from "expo-sqlite";

import { DATABASE_NAME } from "@/infrastructure/database/constants";
import { ExpoDatabase } from "@/infrastructure/database/ExpoDatabase";

import { createAdherenceDemo, type AdherenceDemoReport } from "./createAdherenceDemo";
import { createCompletesDemo, type CompletesDemoReport } from "./createCompletesDemo";
import { createDemoPrograms, type DemoReport } from "./createDemoPrograms";

/**
 * Programmes de démonstration (outil de développement, 28/12/2026) : écriture sur la base de l'application par une connexion dédiée,
 * comme l'export de la base du menu développeur (`devDatabaseExport`) ; la transaction exclusive d'`ExpoDatabase` (pragmas de connexion
 * compris) porte tout le jeu. Toute écriture fait avancer la version des écritures (`writeVersion`) : les listes et le carrousel des
 * programmes sont relus à leur retour au premier plan.
 */
export async function runDemoPrograms(now: Date = new Date()): Promise<DemoReport> {
  const connection = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    return await createDemoPrograms(new ExpoDatabase(connection), { now, newId: () => Crypto.randomUUID() });
  } finally {
    await connection.closeAsync();
  }
}

/** Jeux de test de l'écran Complètes (31/12/2026) : même connexion dédiée, même transaction exclusive. */
export async function runCompletesDemo(now: Date = new Date()): Promise<CompletesDemoReport> {
  const connection = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    return await createCompletesDemo(new ExpoDatabase(connection), { now, newId: () => Crypto.randomUUID() });
  } finally {
    await connection.closeAsync();
  }
}

/** Jeux de test de l'écran Adhérence (29/12/2026) : même connexion dédiée, même transaction exclusive. */
export async function runAdherenceDemo(now: Date = new Date()): Promise<AdherenceDemoReport> {
  const connection = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    return await createAdherenceDemo(new ExpoDatabase(connection), { now, newId: () => Crypto.randomUUID() });
  } finally {
    await connection.closeAsync();
  }
}
