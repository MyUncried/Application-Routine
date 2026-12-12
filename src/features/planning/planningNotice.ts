import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

/**
 * Message temporaire (snackbar `TransientNotification`) déposé par une feuille qui se ferme, affiché par l'écran qui reprend le
 * focus (même patron que `planningSheetRelay` : rien n'est persisté). Recette du 23/11/2026 (d3 — Hermann : « il faut un message
 * snackbar après confirmation pour informer du nombre de créneaux supprimés ») : la feuille « Planifier » se ferme dès
 * l'enregistrement ; le Journal (et tout écran qui lit ce relais au focus) affiche le message.
 *
 * Un message non lu dans `MAX_AGE_MS` est abandonné : il ne doit pas surgir plus tard sur un autre écran. [Durée : choix
 * technique.]
 */
const MAX_AGE_MS = 5000;

/** Message en attente ; `durationMs` absent : durée par défaut de `TransientNotification`. */
export type PlanningNotice = { readonly message: string; readonly durationMs?: number };

let pending: { readonly notice: PlanningNotice; readonly at: number } | null = null;

/** Lot 2b (B14, Hermann, 12/12/2026 : « Snackbar 2 s ») : `durationMs` facultatif. */
export function postPlanningNotice(message: string, now: number = Date.now(), durationMs?: number): void {
  pending = { notice: durationMs === undefined ? { message } : { message, durationMs }, at: now };
}

/** Message en attente avec sa durée (lu une seule fois), ou `null`. */
export function takePlanningNoticeEntry(now: number = Date.now()): PlanningNotice | null {
  const current = pending;
  pending = null;
  return current !== null && now - current.at <= MAX_AGE_MS ? current.notice : null;
}

/** Message en attente (lu une seule fois), ou `null`. */
export function takePlanningNotice(now: number = Date.now()): string | null {
  return takePlanningNoticeEntry(now)?.message ?? null;
}

/** D-566 « Supprimer » : « 1 créneau supprimé » / « N créneaux supprimés ». */
export function removedSlotsNotice(count: number): string {
  const t = strings.planning.removedSlots;
  return count === 1 ? t.one : fillTemplate(t.many, { count: String(count) });
}
