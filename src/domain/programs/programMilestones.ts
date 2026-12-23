import type { LocalDate } from "@/domain/planning/Routine";
import type { ProgramCalendar } from "@/domain/programs/programCalendar";
import type { PhaseSetting } from "@/domain/programs/ProgramStructure";

/**
 * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) — échéance du programme : une référence (début ou fin du programme,
 * début ou fin d'une phase identifiée), jamais une date recopiée. La date réelle se calcule depuis le calendrier du programme et
 * suit l'échéance quand elle bouge (dates, structure D-693, phases, copie D-696).
 */
export type ProgramMilestone =
  | { readonly kind: "PROGRAM_START" }
  | { readonly kind: "PROGRAM_END" }
  | { readonly kind: "PHASE_START"; readonly phaseId: string }
  | { readonly kind: "PHASE_END"; readonly phaseId: string };

export type MilestoneSide = "START" | "END";

export const PROGRAM_START: ProgramMilestone = { kind: "PROGRAM_START" };
export const PROGRAM_END: ProgramMilestone = { kind: "PROGRAM_END" };

export function milestoneSide(milestone: ProgramMilestone): MilestoneSide {
  return milestone.kind === "PROGRAM_START" || milestone.kind === "PHASE_START" ? "START" : "END";
}

export function sameMilestone(a: ProgramMilestone | null | undefined, b: ProgramMilestone | null | undefined): boolean {
  if (a == null || b == null) return a == null && b == null;
  return a.kind === b.kind && ("phaseId" in a ? a.phaseId : null) === ("phaseId" in b ? b.phaseId : null);
}

/**
 * Repli (D-698, 15/12/2026) : une échéance de phase dont la phase n'existe plus se replie sur le début (échéance de début) ou la
 * fin (échéance de fin) du programme. Détection par l'identifiant stable de la phase.
 */
export function withFallback(milestone: ProgramMilestone, phases: readonly Pick<PhaseSetting, "id">[]): ProgramMilestone {
  if (milestone.kind === "PHASE_START" && !phases.some((phase) => phase.id === milestone.phaseId)) return PROGRAM_START;
  if (milestone.kind === "PHASE_END" && !phases.some((phase) => phase.id === milestone.phaseId)) return PROGRAM_END;
  return milestone;
}

/** Date d'une échéance dans le calendrier du programme (bande de la phase) ; repli compris. */
export function milestoneDate(milestone: ProgramMilestone, calendar: Pick<ProgramCalendar, "start" | "end" | "phases">): LocalDate {
  const resolved = withFallback(milestone, calendar.phases);
  if (resolved.kind === "PROGRAM_START") return calendar.start;
  if (resolved.kind === "PROGRAM_END") return calendar.end;
  const span = calendar.phases.find((phase) => phase.id === resolved.phaseId);
  if (resolved.kind === "PHASE_START") return span?.bandStart ?? calendar.start;
  return span?.bandEnd ?? calendar.end;
}

/**
 * Écart de recette du 17/12/2026 (roulette « Début du programme » puis « Début de Test v2 ») : le début de la première phase est le
 * début du programme, la fin de la dernière phase la fin du programme — une seule échéance, « Début du programme » ou « Fin du
 * programme ».
 */
export function canonicalMilestone(milestone: ProgramMilestone, phases: readonly Pick<PhaseSetting, "id">[]): ProgramMilestone {
  const shown = withFallback(milestone, phases);
  if (shown.kind === "PHASE_START" && phases[0]?.id === shown.phaseId) return PROGRAM_START;
  if (shown.kind === "PHASE_END" && phases[phases.length - 1]?.id === shown.phaseId) return PROGRAM_END;
  return shown;
}

export type MilestoneChoice = { readonly milestone: ProgramMilestone; readonly date: LocalDate; readonly phaseIndex: number | null };

/**
 * Échéances proposées (D-698), dans l'ordre chronologique :
 * - débuts : « Début du programme », puis le début de chaque phase sauf la première, confondue avec lui (écart du 17/12/2026) ;
 *   fins : la fin de chaque phase sauf la dernière, puis « Fin du programme » ;
 * - seulement celles qui tombent aujourd'hui ou plus tard ;
 * - une fin antérieure au début (`notBefore`) n'est pas proposée ;
 * - programme à phase unique : seulement le début et la fin du programme (D-691).
 * `keep` : échéance déjà choisie, gardée dans la liste même si elle ne vérifie plus ces conditions (la roulette la montre).
 */
export function milestoneChoices(
  calendar: Pick<ProgramCalendar, "start" | "end" | "phases">,
  side: MilestoneSide,
  today: LocalDate,
  options: { readonly notBefore?: LocalDate; readonly keep?: ProgramMilestone | null } = {},
): MilestoneChoice[] {
  const phases = calendar.phases.length > 1 ? calendar.phases : [];
  const all: MilestoneChoice[] =
    side === "START"
      ? [
          { milestone: PROGRAM_START, date: calendar.start, phaseIndex: null },
          ...phases.flatMap((phase, index) => (phase.bandStart === null ? [] : [{ milestone: { kind: "PHASE_START" as const, phaseId: phase.id }, date: phase.bandStart, phaseIndex: index }])),
        ]
      : [
          ...phases.flatMap((phase, index) => (phase.bandEnd === null ? [] : [{ milestone: { kind: "PHASE_END" as const, phaseId: phase.id }, date: phase.bandEnd, phaseIndex: index }])),
          { milestone: PROGRAM_END, date: calendar.end, phaseIndex: null },
        ];
  // Maquettes D-698 : celle des fins liste la fin de chaque phase sauf la dernière, confondue avec « Fin du programme » (14820:26788).
  // Écart du 17/12/2026 : de même, la roulette des débuts ne liste plus le début de la première phase, confondu avec « Début du
  // programme ». [Début de chaque phase, la première comprise (14821:26824) — remplacé.] Une échéance gardée l'est sous cette forme.
  const lastPhase = phases.length - 1;
  const keep = options.keep == null ? null : canonicalMilestone(options.keep, calendar.phases);
  return all
    .filter((choice) => !(side === "END" && choice.phaseIndex !== null && choice.phaseIndex === lastPhase))
    .filter((choice) => !(side === "START" && choice.phaseIndex === 0))
    .filter((choice) => (keep !== null && sameMilestone(choice.milestone, keep)) || (choice.date >= today && (options.notBefore === undefined || choice.date >= options.notBefore)))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Stockage (colonnes `routines.start_milestone` / `end_milestone`, réglages des repos) : JSON compact. */
export function serializeMilestone(milestone: ProgramMilestone | null | undefined): string | null {
  if (milestone == null) return null;
  return JSON.stringify(milestone.kind === "PHASE_START" || milestone.kind === "PHASE_END" ? { kind: milestone.kind, phaseId: milestone.phaseId } : { kind: milestone.kind });
}

export function parseMilestone(raw: unknown): ProgramMilestone | null {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (value === null || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.kind === "PROGRAM_START") return PROGRAM_START;
  if (record.kind === "PROGRAM_END") return PROGRAM_END;
  if ((record.kind === "PHASE_START" || record.kind === "PHASE_END") && typeof record.phaseId === "string" && record.phaseId !== "") return { kind: record.kind, phaseId: record.phaseId };
  return null;
}
