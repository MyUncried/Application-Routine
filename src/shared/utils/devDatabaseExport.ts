import { File, Paths } from "expo-file-system";
import * as SQLite from "expo-sqlite";
import { Alert, Share } from "react-native";

import { DATABASE_NAME } from "@/infrastructure/database/constants";

/**
 * Lot « Format objet », étape 2 (Hermann, 02/12/2026 : « Pour l'étape 2, ok ») : export de la base de l'iPhone
 * depuis le menu développeur, pour valider la migration 046 sur une copie des données avant de toucher au moteur.
 *
 * Copie cohérente par `VACUUM INTO` (journal WAL compris) sur une connexion dédiée, dans le cache, puis feuille de
 * partage iOS (AirDrop, Fichiers, Mail…). La base de l'application n'est jamais modifiée.
 */
export function exportFileName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `kodjo-export-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.db`;
}

export async function exportDatabase(now: Date = new Date()): Promise<string> {
  const target = new File(Paths.cache, exportFileName(now));
  if (target.exists) target.delete();
  const connection = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    await connection.runAsync("VACUUM INTO ?", [decodeURIComponent(target.uri.replace(/^file:\/\//, ""))]);
  } finally {
    await connection.closeAsync();
  }
  await Share.share({ url: target.uri });
  return target.uri;
}

export function runDatabaseExport(): void {
  exportDatabase().catch((error: unknown) => {
    Alert.alert("Export de la base", `Échec : ${error instanceof Error ? error.message : String(error)}`);
  });
}
