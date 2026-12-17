import { canonicalMilestone, type ProgramMilestone } from "@/domain/programs/programMilestones";
import type { PhaseSetting } from "@/domain/programs/ProgramStructure";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

const t = strings.planning.form;

/**
 * D-698 (Hermann, 14/12/2026) : libellé d'une échéance — « Début du programme », « Fin du programme », « Début de <phase> »,
 * « Fin de <phase> » (noms seuls, sans date) ; phase supprimée : repli sur le début ou la fin du programme.
 * Écart de recette du 17/12/2026 : phase sans nom, « Phase N » comme sur la frise ; début de la première phase et fin de la dernière,
 * « Début du programme » et « Fin du programme » (une seule échéance). [Phase sans nom : nom du programme (D-691) — remplacé.]
 */
export function milestoneLabel(milestone: ProgramMilestone, phases: readonly Pick<PhaseSetting, "id" | "name">[]): string {
  const shown = canonicalMilestone(milestone, phases);
  if (shown.kind === "PROGRAM_START") return t.milestoneProgramStart;
  if (shown.kind === "PROGRAM_END") return t.milestoneProgramEnd;
  const index = phases.findIndex((item) => item.id === shown.phaseId);
  const own = phases[index]?.name?.trim() ?? "";
  const name = own !== "" ? own : fillTemplate(strings.programs.phases.defaultName, { n: String(index + 1) });
  return fillTemplate(shown.kind === "PHASE_START" ? t.milestonePhaseStart : t.milestonePhaseEnd, { name });
}
