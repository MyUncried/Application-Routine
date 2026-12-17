import type { BusinessStatus } from "@/domain/execution/results";
import { formatLocalDate, type LocalDate } from "@/domain/planning/Routine";

/**
 * Lien entre une occurrence de routine et les Exécutions de ses séances (recette du 19/11/2026 au soir — Hermann, réponse
 * à « Quand doit être fait ce lien ? » et règles s19-passees, s19-arret, constats D, E et G). [Lien absent du modèle
 * jusqu'ici (D-525, q19-teintes) — remplacé.]
 *
 * Une Exécution lancée depuis une carte de routine (Agenda) porte la routine, la date/heure d'origine de l'occurrence et
 * le rang de la séance dans l'occurrence. Les Exécutions lancées hors routine (Catalogue) n'ont pas de lien.
 */
export type OccurrenceLink = {
  readonly routineId: string;
  /** Date/heure d'origine `AAAA-MM-JJTHH:MM` (identité de l'occurrence dans sa routine). */
  readonly occurrenceKey: string;
  /** Rang de la séance dans l'occurrence, à partir de 1. */
  readonly rank: number;
  /**
   * Lot 1 des programmes (T3, L1-P6) : date de l'occurrence présentée au lancement (non enregistrée). Présente : la création de
   * l'Exécution vérifie, sous verrou, que l'occurrence est toujours prévue à cette date. Absente : présence de l'occurrence seule.
   */
  readonly expectedDate?: string;
};

/**
 * Lot 1 des programmes (T3, R2-03) : l'occurrence d'un lancement n'est plus prévue telle que présentée (retirée par un repos, une
 * exclusion ou une modification, ou déplacée) — l'Exécution n'est ni créée ni liée.
 */
export class OccurrenceUnavailableError extends Error {
  constructor(readonly routineId: string, readonly occurrenceKey: string) {
    super(`L'occurrence ${occurrenceKey} de la routine ${routineId} n'est plus prévue.`);
    this.name = "OccurrenceUnavailableError";
  }
}

export type OccurrenceExecution = OccurrenceLink & {
  readonly executionId: string;
  /**
   * D-553 (21/11/2026) : Séance exécutée — rattache l'Exécution à sa carte de Séance dans l'Agenda, même si une Séance du
   * créneau a été supprimée depuis (le rang seul se décalerait). Absent : données de test antérieures.
   */
  readonly sessionId?: string | null;
  readonly startedAt: string;
  /** `null` : Exécution non terminée. */
  readonly businessStatus: BusinessStatus | null;
};

/**
 * Statut d'exécution d'une occurrence (s19-passees : « Complétée », « Arrêtée » ou « Partielle » selon le statut
 * d'exécution de la ou des séances) :
 * - `NONE` : aucune séance terminée ;
 * - `COMPLETED` (« Complétée ») : chaque séance de l'occurrence a été menée à son terme ;
 * - `STOPPED` (« Arrêtée », abandonnée) : les séances terminées ont toutes été arrêtées volontairement, sans qu'aucune
 *   n'aboutisse ;
 * - `PARTIAL` (« Partielle ») : tous les autres cas — au moins une séance aboutie (complète ou partielle) sans que toutes
 *   le soient (s19-arret : arrêter une séance d'un parcours rend l'occurrence partielle).
 *
 * Pour chaque rang, la dernière Exécution terminée fait foi (une séance rejouée remplace la précédente).
 * [Hypothèse technique, 19/11/2026 : frontière entre « Arrêtée » et « Partielle » — à confirmer par Hermann.]
 */
export type OccurrenceExecutionStatus = "NONE" | "COMPLETED" | "PARTIAL" | "STOPPED";

export function occurrenceExecutionStatus(sessionCount: number, executions: readonly OccurrenceExecution[]): OccurrenceExecutionStatus {
  const latest = new Map<number, OccurrenceExecution>();
  for (const execution of executions) {
    if (execution.businessStatus === null) continue;
    const current = latest.get(execution.rank);
    if (current === undefined || current.startedAt < execution.startedAt) latest.set(execution.rank, execution);
  }
  const statuses = [...latest.values()].map((execution) => execution.businessStatus);
  if (statuses.length === 0) return "NONE";
  if (statuses.every((status) => status === "INTERRUPTED")) return "STOPPED";
  const complete = Array.from({ length: Math.max(1, sessionCount) }, (_, index) => latest.get(index + 1)?.businessStatus === "COMPLETED").every(Boolean);
  return complete ? "COMPLETED" : "PARTIAL";
}

/**
 * D-553 (21/11/2026) : Exécution lue par l'Agenda, rattachée à un créneau ou non (« Hors planification »). L'Agenda lit toutes
 * les Exécutions (spécification du 21/11/2026, § 4 : la migration 033 ne couvre pas les Exécutions libres). Nom de la Séance :
 * celui de l'instantané (historique), indépendant d'un renommage, d'un archivage ou d'une suppression ultérieurs.
 */
export type AgendaExecution = {
  readonly executionId: string;
  readonly sessionId: string | null;
  readonly sessionName: string;
  readonly startedAt: string;
  /** `null` : Exécution non terminée. */
  readonly endedAt: string | null;
  readonly businessStatus: BusinessStatus | null;
  /** `null` : Exécution hors planification. */
  readonly link: OccurrenceLink | null;
};

/** Clé d'une occurrence dans une routine, pour regrouper ses Exécutions. */
export function occurrenceExecutionKey(routineId: string, occurrenceKey: string): string {
  return `${routineId}|${occurrenceKey}`;
}

export function groupOccurrenceExecutions(executions: readonly OccurrenceExecution[]): ReadonlyMap<string, readonly OccurrenceExecution[]> {
  const map = new Map<string, OccurrenceExecution[]>();
  for (const execution of executions) {
    const key = occurrenceExecutionKey(execution.routineId, execution.occurrenceKey);
    const list = map.get(key) ?? [];
    list.push(execution);
    map.set(key, list);
  }
  return map;
}

/**
 * D-706 (Hermann, 17/12/2026 : « on ne peut pas déplacer le début d'une routine qui a déjà commencé ») : date de la première séance
 * réalisée (complétée, comme le compte « réalisées » de D-672) de chaque routine — jour local de son départ, celui où la frise et
 * l'Agenda la montrent (D-553). Une routine absente de la carte n'a pas commencé.
 */
export function firstRealizedDates(
  executions: readonly { readonly routineId: string | null; readonly startedAt: string; readonly businessStatus: BusinessStatus | null }[],
): ReadonlyMap<string, LocalDate> {
  const dates = new Map<string, LocalDate>();
  for (const execution of executions) {
    // Correction D-706 (Hermann, 17/12/2026 : « une "séance réalisée" est toute séance exécutée et enregistrée, complète, partielle ou
    // interrompue. Sa date est celle où elle a été lancée ») : seule une Exécution en cours (sans statut) ne compte pas. [Complétée
    // seulement — remplacé.] Une Exécution supprimée depuis la synthèse n'est plus liée à l'occurrence : elle ne compte plus.
    if (execution.routineId === null || execution.businessStatus === null) continue;
    const day = formatLocalDate(new Date(execution.startedAt));
    const current = dates.get(execution.routineId);
    if (current === undefined || day < current) dates.set(execution.routineId, day);
  }
  return dates;
}
