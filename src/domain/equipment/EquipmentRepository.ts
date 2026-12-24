import type { CreateEquipmentInput, Equipment } from "./Equipment";

export type EquipmentMutationResult =
  | { readonly status: "OK"; readonly value: Equipment }
  | { readonly status: "DUPLICATE" }
  | { readonly status: "NOT_FOUND" };

/** Référentiel persistant du Matériel (`migration075`) ; mêmes règles que les Zones corporelles. */
export interface EquipmentRepository {
  /** Actifs et retirés confondus. */
  listAll(): Promise<readonly Equipment[]>;
  /** Crée, ou réactive l'entrée retirée de même clé ; doublon actif refusé. */
  create(input: CreateEquipmentInput): Promise<EquipmentMutationResult>;
  rename(id: string, name: string): Promise<EquipmentMutationResult>;
  /** Retrait logique : les mouvements qui l'utilisent le gardent. */
  retire(id: string): Promise<EquipmentMutationResult>;
  isUsed(id: string): Promise<boolean>;
  /** Matériels de chaque mouvement qui en a (identités, ordre du référentiel). */
  listByMovement(): Promise<ReadonlyMap<string, readonly string[]>>;
}
