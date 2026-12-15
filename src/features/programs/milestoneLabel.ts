import { withFallback, type ProgramMilestone } from "@/domain/programs/programMilestones";
import type { PhaseSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

const t = strings.planning.form;

/**
 * D-698 (Hermann, 14/12/2026) : libellé d'une échéance — « Début du programme », « Fin du programme », « Début de <phase> »,
 * « Fin de <phase> » (noms seuls, sans date). Phase sans nom : nom du programme (D-691) ; phase supprimée : repli sur le début ou
 * la fin du programme.
 */
export function milestoneLabel(milestone: ProgramMilestone, phases: readonly Pick<PhaseSetting, "id" | "name">[], programName: string): string {
  const shown = withFallback(milestone, phases);
  if (shown.kind === "PROGRAM_START") return t.milestoneProgramStart;
  if (shown.kind === "PROGRAM_END") return t.milestoneProgramEnd;
  const phase = phases.find((item) => item.id === shown.phaseId);
  const name = phase?.name !== undefined && phase.name.trim() !== "" ? phase.name.trim() : programName;
  return fillTemplate(shown.kind === "PHASE_START" ? t.milestonePhaseStart : t.milestonePhaseEnd, { name });
}
