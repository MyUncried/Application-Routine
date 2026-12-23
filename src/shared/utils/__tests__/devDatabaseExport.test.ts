/**
 * Lot « Format objet », étape 2 (02/12/2026) : commande « Exporter la base » du menu développeur.
 * Copie par `VACUUM INTO` sur une connexion dédiée (la base de l'application n'est pas modifiée), puis partage.
 */
import { describe, expect, it, jest } from "@jest/globals";
import { Share } from "react-native";

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
const mockRunAsync = jest.fn<AsyncFn>(async () => ({ changes: 0, lastInsertRowId: 0 }));
const mockCloseAsync = jest.fn<AsyncFn>(async () => undefined);
const mockOpenDatabaseAsync = jest.fn<AsyncFn>(async () => ({ runAsync: mockRunAsync, closeAsync: mockCloseAsync }));
jest.mock("expo-sqlite", () => ({ openDatabaseAsync: (...args: unknown[]) => mockOpenDatabaseAsync(...args) }));
jest.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache" },
  File: function MockFile(this: { uri: string; exists: boolean }, dir: string, name: string) {
    this.uri = `${dir}/${name}`;
    this.exists = false;
  },
}));

import { exportDatabase, exportFileName } from "../devDatabaseExport";

describe("Exporter la base (menu développeur)", () => {
  it("nomme la copie avec la date et l'heure", () => {
    expect(exportFileName(new Date(2026, 11, 2, 9, 5, 7))).toBe("kodjo-export-20261202-090507.db");
  });

  it("copie kodjo.db par VACUUM INTO sur une connexion dédiée, la ferme, puis ouvre le partage", async () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
    const uri = await exportDatabase(new Date(2026, 11, 2, 9, 5, 7));
    expect(mockOpenDatabaseAsync).toHaveBeenCalledWith("kodjo.db", { useNewConnection: true });
    expect(mockRunAsync).toHaveBeenCalledWith("VACUUM INTO ?", ["/cache/kodjo-export-20261202-090507.db"]);
    expect(mockCloseAsync).toHaveBeenCalled();
    expect(share).toHaveBeenCalledWith({ url: "file:///cache/kodjo-export-20261202-090507.db" });
    expect(uri).toBe("file:///cache/kodjo-export-20261202-090507.db");
  });
});
