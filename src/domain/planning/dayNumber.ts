import type { LocalDate } from "./Routine";

/**
 * Jour civil en nombre de jours (UTC, sans heure : aucun effet de fuseau ni de changement d'heure). Partagé par le moteur
 * d'occurrences et le calendrier des programmes (lot 1, 11/12/2026). [Choix technique.]
 */
export function dayNumber(value: LocalDate): number {
  return Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10))) / 86_400_000;
}

export function fromDayNumber(day: number): LocalDate {
  const date = new Date(day * 86_400_000);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** Jour de la semaine ISO (1 = lundi … 7 = dimanche) d'un numéro de jour. */
export function isoWeekdayOf(day: number): number {
  // Le 01/01/1970 (jour 0) est un jeudi (4).
  return ((((day + 3) % 7) + 7) % 7) + 1;
}
