import { addDays, weekdayOf, type LocalDate, type LocalTime } from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import type { AgendaCard } from "@/features/planning/agendaCards";
import { formatAgendaTime } from "@/features/planning/agendaFormat";
import { shortDate } from "@/features/planning/journal";
import type { CardProgram } from "@/features/programs/ProgramService";
import { strings } from "@/shared/i18n";

/**
 * Bas des cartes de l'Historique et de l'Agenda (Hermann, 23/12/2026 ; Figma, planche des cas `15744:28825`) — une seule ligne :
 * - séance d'un programme : nom du programme, puis sa phase s'il n'y a rien d'autre à dire ;
 * - séance d'un programme faite en avance : programme et date (« Prépa Hyrox · Prévue le jeu. 24 déc. à 8h00 ») ;
 * - hors programme : date seule, « Hors planification », ou rien si la séance a été faite comme prévu.
 * Créneau expiré : aucune mention, l'icône le dit. [« Créneau non réalisé » — retiré (Hermann, 23/12/2026).]
 * `shortMention` remplace `mention` quand la ligne ne tient pas (« Prévue 24 déc. »).
 * [Mentions en tête de la ligne 2 (« prévue le 29 déc. », D-714) — remplacé.]
 */
export type AgendaFooter = { readonly program: string | null; readonly mention: string | null; readonly shortMention: string | null };

const t = strings.planning;

/** Nom du programme et de sa phase au jour du créneau ; `null` hors de la période du programme (D-564). */
export function cardProgramLabels(program: CardProgram | undefined, day: LocalDate): { readonly name: string; readonly phase: string | null } | null {
  if (program === undefined || day < program.startDate || day > program.endDate) return null;
  const phase = program.phases.find((candidate) => day >= candidate.start && day < addDays(candidate.start, candidate.days))?.name;
  // Phase sans nom propre : elle porte celui du programme (P-2), à ne pas répéter.
  if (phase === undefined || phase === program.name) return { name: program.name, phase: null };
  return { name: program.name, phase: /\bphase\b/iu.test(phase) ? phase : fillTemplate(t.calendar.footer.phase, { name: phase }) };
}

/** « jeu. 24 déc. ». */
function weekdayDate(day: LocalDate, today: LocalDate): string {
  const weekday = t.weekdayShort[weekdayOf(day) - 1]!;
  return `${strings.planning.weekdayNamesInSentence[weekdayOf(day) - 1]!.charAt(0)}${weekday.slice(1)} ${shortDate(day, today)}`;
}

/** Bas d'une carte de séance (`cards` : une) ou de parcours (`cards` : toutes) ; `null` : aucun. */
export function agendaFooter({
  cards,
  parcours,
  program,
  today,
}: {
  readonly cards: readonly AgendaCard[];
  readonly parcours: boolean;
  readonly program: { readonly name: string; readonly phase: string | null } | null;
  readonly today: LocalDate;
}): AgendaFooter | null {
  const texts = t.calendar.footer;
  const dated = (day: LocalDate, time: LocalTime, long: string, short: string) => ({
    mention: fillTemplate(long, { date: weekdayDate(day, today), time: formatAgendaTime(time) }),
    shortMention: fillTemplate(short, { date: shortDate(day, today) }),
  });
  const plain = (mention: string) => ({ mention, shortMention: mention });
  const note = (() => {
    if (cards.some((card) => !card.planned)) return plain(t.calendar.unplanned);
    const early = cards.find((card) => card.plannedOn !== undefined);
    if (early?.plannedOn !== undefined && early.occurrence !== undefined)
      return dated(early.plannedOn, early.occurrence.time, parcours ? texts.plannedParcours : texts.planned, parcours ? texts.plannedParcoursShort : texts.plannedShort);
    // Parcours fait en avance : date de son lancement ; « Commencé » tant qu'une de ses séances reste à faire.
    const done = cards
      .flatMap((card) => (card.doneOn === undefined || card.doneTime === undefined ? [] : [{ day: card.doneOn, time: card.doneTime }]))
      .sort((a, b) => (`${a.day}${a.time}` < `${b.day}${b.time}` ? -1 : 1))[0];
    if (done !== undefined) {
      if (!parcours) return dated(done.day, done.time, texts.done, texts.doneShort);
      const complete = cards.every((card) => card.executed || card.deleted === true);
      return complete ? dated(done.day, done.time, texts.doneParcours, texts.doneParcoursShort) : dated(done.day, done.time, texts.startedParcours, texts.startedParcoursShort);
    }
    return null;
  })();
  if (note !== null) return { program: program?.name ?? null, ...note };
  if (program === null) return null;
  return { program: program.phase === null ? program.name : `${program.name} · ${program.phase}`, mention: null, shortMention: null };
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
