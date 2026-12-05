import { DEFAULT_FILTER_SETTINGS, type FilterSettings } from "./distanceAccumulator";
import type { DistanceObjective } from "./distanceUnits";

/**
 * Spike Distance / GPS (Issue #465, delta R1 F2) — configuration ISOLÉE de recette : simulation du réglage GPS de la séance
 * (désactivé par défaut) et des rôles explicites par exercice. Aucun exercice non configuré, aucune autre séance n'est touché.
 * Mémoire de l'application seulement (aucune écriture SQLite, aucune règle produit) : perdue à la fermeture forcée.
 */
export type ExerciseRole =
  /** Mode Distance simulé : atteinte fiable → transition existante (`NEXT` ciblé). Séries `MANUAL` hors Format seulement. */
  | { readonly kind: "TARGET"; readonly objective: DistanceObjective }
  /** Mesure complémentaire (Durée, Format) : jamais de commande ; objectif éventuel non bloquant. */
  | { readonly kind: "COMPLEMENTARY"; readonly objective: DistanceObjective | null }
  /** À l'échec : mesure seule, fin par l'arrêt déclaré existant (Suivant). */
  | { readonly kind: "FAILURE_DECLARED" };

export type RecetteConfig = {
  readonly enabled: boolean;
  readonly sessionId: string | null;
  readonly roles: Readonly<Record<string, ExerciseRole>>;
  readonly settings: FilterSettings;
};

export const INITIAL_RECETTE_CONFIG: RecetteConfig = { enabled: false, sessionId: null, roles: {}, settings: DEFAULT_FILTER_SETTINGS };

export class RecetteConfigStore {
  private value: RecetteConfig = INITIAL_RECETTE_CONFIG;
  private readonly listeners = new Set<() => void>();

  readonly get = (): RecetteConfig => this.value;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  set(next: RecetteConfig): void {
    this.value = next;
    for (const listener of [...this.listeners]) listener();
  }

  update(patch: Partial<RecetteConfig>): void {
    this.set({ ...this.value, ...patch });
  }
}

export const recetteConfigStore = new RecetteConfigStore();
