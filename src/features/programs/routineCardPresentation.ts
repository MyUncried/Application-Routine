import { daysBetween, type LocalDate, type RoutineRepetition } from "@/domain/planning/Routine";
import type { LevelNature } from "@/domain/planning/routineLevels";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";

import type { LevelOutlook } from "./RoutineLevelService";

/**
 * D-727 (Hermann, 29/12/2026 ; registre ch. 07 ; Figma PROG 18e `16158:30627`) — textes de la carte de la routine sélectionnée sous la
 * frise. Fonctions pures. Règle : ne jamais écrire ce que la frise montre (période, phase allégée, emplacement des paliers). [Synthèse
 * « durée · rythme · total sur la phase · semaines allégées » (13/12/2026, D-711) — remplacée.]
 */
const t = strings.programs.plan.routineCard;
const tl = strings.programs.levels;

/** Noms des séances affichés avant « +N » (« Séance A · Séance B · +1 ») [interprétation : deux noms, puis le reste en nombre]. */
const SHOWN_SESSION_NAMES = 2;

/**
 * Ligne grise sous le nom : « le nom de la séance si elle est unique et que son nom diffère de celui de la routine, ou les noms des
 * séances s'il y en a plusieurs (« Séance A · Séance B · +1 ») » ; `null` : rien à écrire.
 */
export function routineSessionsLine(routineName: string, sessionNames: readonly string[]): string | null {
  if (sessionNames.length === 0) return null;
  if (sessionNames.length === 1) return sessionNames[0] === routineName ? null : sessionNames[0]!;
  const shown = sessionNames.slice(0, SHOWN_SESSION_NAMES);
  const rest = sessionNames.length - shown.length;
  return [...shown, ...(rest > 0 ? [fillTemplate(t.sessionsMore, { count: String(rest) })] : [])].join(t.separator);
}

/** « 2 jours toutes les 2 semaines », « 3 jours par semaine », « Tous les jours », sans le nom des jours. */
export function routineRhythmText(repetition: RoutineRepetition | null): string {
  if (repetition === null) return t.noRepetition;
  if (repetition.unit === "DAY") return repetition.every === 1 ? t.everyDay : fillTemplate(t.everyNDays, { n: String(repetition.every) });
  const count = String(repetition.weekdays.length);
  const one = repetition.weekdays.length === 1;
  if (repetition.every === 1) return fillTemplate(one ? t.daysPerWeekOne : t.daysPerWeek, { count });
  return fillTemplate(one ? t.daysEveryWeeksOne : t.daysEveryWeeks, { count, n: String(repetition.every) });
}

/** « Séance de 12′35″ à 8 h » ; durée inconnue : « Séance à 8 h ». */
export function routineSessionText(duration: string, time: string): string {
  return duration === "" ? fillTemplate(t.sessionAtTime, { time }) : fillTemplate(t.sessionAt, { duration, time });
}

export type RoutineLevelsLine =
  | { readonly kind: "ADD" }
  | { readonly kind: "LEVELS"; readonly primary: string; readonly secondary: string | null };

/**
 * Ligne Paliers : sans palier, « Ajouter des paliers » ; avec paliers, « Palier N en cours » puis ce qui reste avant le passage suivant
 * — « Palier 3 dans 4 séances » (passage après N séances : créneaux non commencés d'ici le début du palier, projection de la frise),
 * sinon le temps jusqu'à ce début, en semaines quand il tombe juste, en jours sinon — ; rien après le dernier palier ni en passage
 * manuel (date inconnue). Avant le premier palier : leur nombre (« 3 paliers »), comme la synthèse existante.
 */
export function routineLevelsLine(outlook: LevelOutlook | null, nature: LevelNature | null, count: number, today: LocalDate): RoutineLevelsLine {
  if (outlook === null || count === 0) return { kind: "ADD" };
  const primary =
    outlook.active !== null ? fillTemplate(t.levelCurrent, { rank: String(outlook.active) }) : count === 1 ? tl.summaryOne : fillTemplate(tl.summaryWaiting, { count: String(count) });
  const next = outlook.next;
  if (next === null) return { kind: "LEVELS", primary, secondary: null };
  const rank = String(next.rank);
  if (nature === "SESSIONS") {
    return { kind: "LEVELS", primary, secondary: next.sessions === 1 ? fillTemplate(t.levelNextSessionOne, { rank }) : fillTemplate(t.levelNextSessions, { rank, count: String(next.sessions) }) };
  }
  const days = daysBetween(today, next.date);
  if (days % 7 === 0) {
    const weeks = days / 7;
    return { kind: "LEVELS", primary, secondary: weeks === 1 ? fillTemplate(t.levelNextWeekOne, { rank }) : fillTemplate(t.levelNextWeeks, { rank, count: String(weeks) }) };
  }
  return { kind: "LEVELS", primary, secondary: days === 1 ? fillTemplate(t.levelNextDayOne, { rank }) : fillTemplate(t.levelNextDays, { rank, count: String(days) }) };
}
