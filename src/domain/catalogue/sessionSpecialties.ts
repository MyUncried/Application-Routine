import { specialtyRank } from "./dimensionReferentials";

/**
 * Spécialités d'une séance (D-722 / D-723 ; DSF filtres § 6, DSF carte § 1 et § 3 ; demande de Hermann du 27/12/2026, point 5 :
 * « Calculées à la lecture : présentes dans au moins la moitié des mouvements, trois au plus. Principale = la plus représentée. À
 * égalité, l'ordre de la classification. Si elles sont figées, la première. Une modification manuelle les fige et les stocke.
 * « Recalculer », ou une sélection vidée, les rend au calcul. »). Module pur.
 */

/** Nombre maximal de spécialités d'une séance. */
export const SESSION_SPECIALTY_MAX = 3;

/**
 * Spécialités calculées : celles portées par au moins la moitié des mouvements distincts de la séance (un mouvement sans spécialité
 * compte dans le total), rangées de la plus représentée à la moins représentée, à égalité dans l'ordre de la classification ; trois au
 * plus. La première est la principale. Aucun mouvement : aucune spécialité.
 */
export function computeSessionSpecialties(movementSpecialties: readonly (readonly string[])[]): readonly string[] {
  const total = movementSpecialties.length;
  if (total === 0) return [];
  const counts = new Map<string, number>();
  for (const specialties of movementSpecialties) for (const id of new Set(specialties)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count * 2 >= total)
    .sort(([a, countA], [b, countB]) => countB - countA || specialtyRank(a) - specialtyRank(b) || a.localeCompare(b))
    .slice(0, SESSION_SPECIALTY_MAX)
    .map(([id]) => id);
}

/** Spécialités affichées et filtrées : les figées (dans leur ordre, la première principale), sinon les calculées. */
export function effectiveSessionSpecialties(frozen: readonly string[] | null | undefined, computed: readonly string[]): readonly string[] {
  return frozen !== null && frozen !== undefined && frozen.length > 0 ? frozen : computed;
}

/**
 * Valeur à enregistrer après une modification manuelle : la sélection (figée), ou `null` (retour au calcul) si elle est vide — « vider
 * la sélection équivaut à Recalculer (pas d'état figé à vide) ».
 */
export function frozenSpecialtiesAfterEdit(selection: readonly string[]): readonly string[] | null {
  return selection.length === 0 ? null : selection;
}

/** Choix d'une spécialité dans le menu d'une séance : ajout à la fin ou retrait (ordre de sélection conservé). */
export function toggledSessionSpecialty(current: readonly string[], id: string): readonly string[] {
  return current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
}
