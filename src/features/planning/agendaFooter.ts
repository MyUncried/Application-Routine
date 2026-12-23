import { addDays, type LocalDate } from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import type { AgendaCard } from "@/features/planning/agendaCards";
import { shortDate } from "@/features/planning/journal";
import type { CardProgram } from "@/features/programs/ProgramService";
import { strings } from "@/shared/i18n";

/**
 * Bas des cartes de l'Historique et de l'Agenda (Hermann, 23/12/2026) — une seule ligne : « Prépa Hyrox › Intensité · Palier 1/2 »,
 * ou « Hors planification » ; aucun bas de carte s'il n'y a rien à dire, créneau expiré compris (l'icône le dit).
 * - Phase sans le mot « Phase », séparée du programme par « › ». [« Prépa Hyrox · Phase Intensité » — remplacé.]
 * - Palier : rang et nombre de paliers de la routine, jamais tronqué. [« Palier 2 », à la suite de la durée — remplacé.]
 * Séance faite un autre jour que prévu : date sur la deuxième ligne (`dateLabel`), chaque séance d'un parcours portant la sienne.
 * [« Prévue le jeu. 24 déc. à 8h00 », « Faite le … à 10h42 », « Commencé le … » en bas de carte — remplacés.]
 */
export type AgendaFooter = { readonly program: string | null; readonly mention: string | null };

const t = strings.planning;
/** Entre le programme et sa phase : la phase est dans le programme. */
const PHASE_SEPARATOR = " › ";

/** Nom du programme et de sa phase au jour du créneau ; `null` hors de la période du programme (D-564). */
export function cardProgramLabels(program: CardProgram | undefined, day: LocalDate): { readonly name: string; readonly phase: string | null } | null {
  if (program === undefined || day < program.startDate || day > program.endDate) return null;
  const phase = program.phases.find((candidate) => day >= candidate.start && day < addDays(candidate.start, candidate.days))?.name;
  // Phase sans nom propre : elle porte celui du programme (P-2), à ne pas répéter.
  return { name: program.name, phase: phase === undefined || phase === program.name ? null : phase };
}

/** Après la durée : « Faite le 23 déc. » (Agenda), « Prévue le 24 déc. » (Historique) ; vide si la séance a été faite à son jour. */
export function dateLabel(card: AgendaCard, today: LocalDate): string {
  const texts = t.calendar.footer;
  if (card.doneOn !== undefined) return fillTemplate(texts.done, { date: shortDate(card.doneOn, today) });
  return card.plannedOn === undefined ? "" : fillTemplate(texts.planned, { date: shortDate(card.plannedOn, today) });
}

/** Bas d'une carte de séance (`cards` : une) ou de parcours (`cards` : toutes) ; `null` : aucun. */
export function agendaFooter({
  cards,
  program,
  level = "",
}: {
  readonly cards: readonly AgendaCard[];
  readonly program: { readonly name: string; readonly phase: string | null } | null;
  /** « Palier 1/2 » ; vide : aucun. */
  readonly level?: string;
}): AgendaFooter | null {
  const mention = [level, cards.some((card) => !card.planned) ? t.calendar.unplanned : ""].filter((part) => part !== "").join(" · ");
  if (program === null && mention === "") return null;
  return {
    program: program === null ? null : program.phase === null ? program.name : `${program.name}${PHASE_SEPARATOR}${program.phase}`,
    mention: mention === "" ? null : mention,
  };
}

/** Bas de carte lu par le lecteur d'écran, sans signe de séparation. */
export function footerAccessibility(footer: AgendaFooter): string {
  return [footer.program?.replace(PHASE_SEPARATOR, ", "), footer.mention].filter((part) => part != null).join(", ");
}

/** En-tête de jour : « Hier · Mardi 22 décembre », « À rattraper · … » pour un jour passé qui attend encore une séance. */
export function dayPrefix(day: LocalDate, today: LocalDate, late: boolean): string {
  const texts = t.calendar.dayPrefix;
  if (day === today) return texts.today;
  if (day < today && late) return texts.late;
  if (day === addDays(today, -1)) return texts.yesterday;
  return day === addDays(today, 1) ? texts.tomorrow : "";
}

/** Jour placé en tête pour `day` : le premier rempli à partir de lui ; à défaut (Historique : rien après aujourd'hui), le dernier avant. */
export function dayToPlace(days: readonly LocalDate[], day: LocalDate, filled: (candidate: LocalDate) => boolean, history: boolean): LocalDate | undefined {
  const next = days.find((candidate) => candidate >= day && filled(candidate));
  return next ?? (history ? [...days].reverse().find((candidate) => candidate < day && filled(candidate)) : undefined);
}
