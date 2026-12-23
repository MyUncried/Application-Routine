import type { ProgramTransaction, ProgramWriteScope } from "@/domain/programs/ProgramTransaction";

import type { Database } from "../Database";
import { SqliteProgramRepository } from "./SqliteProgramRepository";
import { SqliteRoutineLevelRepository } from "./SqliteRoutineLevelRepository";
import { SqliteRoutineRepository } from "./SqliteRoutineRepository";

/**
 * Lot 1 des programmes (T3) : transaction d'édition du programme. `withExclusiveTransactionAsync` ouvre, sur l'appareil, une
 * connexion dédiée avec un `BEGIN` différé (WAL, `ExpoDatabase.ts`) : la première instruction est une écriture sans effet, qui
 * prend le verrou d'écriture avant toute lecture — la relecture de l'empreinte voit donc l'état que la transaction modifiera.
 * [Choix technique : écriture sans effet plutôt que `BEGIN IMMEDIATE`, sans changer la transaction des autres dépôts.]
 */
export const WRITE_LOCK_STATEMENT = "UPDATE programs SET id = id WHERE 0";

export function sqliteProgramTransaction(database: Database): ProgramTransaction {
  return async <T>(work: (scope: ProgramWriteScope) => Promise<T>): Promise<T> => {
    let result: { readonly value: T } | null = null;
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(WRITE_LOCK_STATEMENT);
      result = {
        value: await work({
          programs: new SqliteProgramRepository(transaction),
          routines: new SqliteRoutineRepository(transaction, { inTransaction: true }),
          levels: new SqliteRoutineLevelRepository(transaction),
        }),
      };
    });
    if (result === null) throw new Error("Transaction du programme sans résultat.");
    return (result as { readonly value: T }).value;
  };
}
