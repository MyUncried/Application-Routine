import type { LocalDate } from "@/domain/planning/Routine";
import { strings } from "@/shared/i18n";

import { findEligible } from "./levelMatrixDraft";
import { formatLevelValue } from "./levelMatrixPresentation";
import type { RoutineLevelService } from "./RoutineLevelService";

/**
 * D-710 (Hermann, 18/12/2026 ; recette, constat a) : passage manuel au palier suivant depuis la synthèse de séance. Offert seulement si la
 * routine de la séance est en mode « Manuellement » et qu'un palier suit le palier actif : rang du palier suivant et ce qui change (un ou
 * deux paramètres, par exemple « Pont fessier : 18 → 20 rép. »). Lecture sans écriture ; le passage est appliqué à l'enregistrement.
 */
export type ManualLevelPassOffer = { readonly routineId: string; readonly rank: number; readonly detail: string };

export async function manualLevelPassOffer(service: RoutineLevelService, executionId: string, today: LocalDate): Promise<ManualLevelPassOffer | null> {
  const routineId = await service.routineOfExecution(executionId);
  if (routineId === null) return null;
  const editor = await service.editor(routineId, today);
  if (editor === null || editor.view.nature !== "MANUAL") return null;
  const active = editor.view.activeLevel;
  if (active === null) return null;
  const next = [...editor.view.state.levels].sort((a, b) => a.position - b.position).find((level) => level.position > active.position);
  if (next === undefined) return null;
  const changes = editor.view.state.parameters.flatMap((parameter) => {
    const eligible = findEligible(editor, parameter);
    if (eligible === undefined) return [];
    const from = editor.view.state.values.get(active.id)?.get(parameter.id) ?? eligible.reference;
    const to = editor.view.state.values.get(next.id)?.get(parameter.id);
    if (to === undefined || JSON.stringify(from) === JSON.stringify(to)) return [];
    const repetitions = eligible.parameterKey === "TARGET" && eligible.mode === "REPETITIONS";
    const shownTo = formatLevelValue(eligible, to);
    const values = `${formatLevelValue(eligible, from)} → ${repetitions ? strings.execution.endSession.repetitionsValue(Number(shownTo)) : shownTo}`;
    return [eligible.elementName === null ? values : `${eligible.elementName} : ${values}`];
  });
  return { routineId, rank: next.position, detail: changes.slice(0, 2).join(" · ") };
}
