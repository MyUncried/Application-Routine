import type { RoutineDraft } from "@/domain/planning/Routine";
import type { PlanningService, SaveRoutineResult } from "@/features/planning/PlanningService";

/**
 * Préparation de tests : routine créée le jour de son début, à 0 h, puis horloge du service rétablie. Depuis le 23/12/2026 (Hermann :
 * « Oui, ne plus créer de séance expirée »), créer une routine après son début n'écrit plus ses créneaux déjà expirés ; un test qui
 * a besoin de créneaux passés doit donc la créer avant eux, comme dans l'application.
 */
export async function createRoutineBeforeStart(planning: PlanningService, draft: RoutineDraft): Promise<SaveRoutineResult> {
  const deps = (planning as unknown as { readonly deps: { now: () => Date } }).deps;
  const clock = deps.now;
  deps.now = () => new Date(`${draft.startDate}T00:00:00`);
  try {
    return await planning.createRoutine(draft);
  } finally {
    deps.now = clock;
  }
}
