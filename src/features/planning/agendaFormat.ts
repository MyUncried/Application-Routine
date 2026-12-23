import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import { addDays, parseLocalDate, type LocalDate, type LocalTime } from "@/domain/planning/Routine";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { formatCatalogueSessionDuration, type SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { strings } from "@/shared/i18n";
import { appLocaleTag } from "@/shared/i18n/locale";
import { clockTime } from "@/shared/i18n/format";

/**
 * Formats de l'Agenda (D-533, DSF Agenda — Planning du 19/11/2026, CE-UI-15).
 */
const t = strings.planning;

/** DSF § 5 : heure « 8h00 », « 14h00 », sans zéro initial. */
export function formatAgendaTime(time: LocalTime): string {
  const [hours, minutes] = time.split(":");
  return clockTime(Number(hours), minutes ?? "00", t.time.compact(Number(hours), minutes ?? "00"));
}

/** DSF § 2, ligne 1 : « Novembre 2026 ». */
export function formatAgendaMonth(day: LocalDate): string {
  const date = parseLocalDate(day);
  const month = t.months[date.getMonth()]!;
  return fillTemplate(t.dates.monthYear, { month: `${month.charAt(0).toLocaleUpperCase(appLocaleTag)}${month.slice(1)}`, year: String(date.getFullYear()) });
}

/**
 * DSF § 2, ligne 2 : « du 16 au 22 » ; à cheval sur deux mois, seul le mois de fin : « du 26 au 1er novembre » (recette du
 * 19/11/2026 au soir, s19-mois : « Si changement de mois, n'écrire que le mois de fin, pas les deux »).
 * [Chaque borne portait son mois, « du 27 octobre au 2 novembre » (hypothèse technique du 19/11) — remplacé.]
 */
export function formatAgendaWeek(monday: LocalDate): string {
  const start = parseLocalDate(monday);
  const end = parseLocalDate(addDays(monday, 6));
  const day = (date: Date) => (date.getDate() === 1 ? t.firstOfMonth : String(date.getDate()));
  if (start.getMonth() === end.getMonth()) return fillTemplate(t.calendar.weekDays, { start: day(start), end: day(end) });
  return fillTemplate(t.calendar.weekDaysMonth, { start: day(start), end: day(end), month: t.months[end.getMonth()]! });
}

/**
 * Changement de mois (doubles flèches) : premier jour du mois précédent ou suivant celui du jour sélectionné.
 * [Proposition du DSF § « À clarifier » (« première semaine du mois »), appliquée en attendant l'arbitrage de Hermann.]
 */
export function firstDayOfShiftedMonth(day: LocalDate, shift: -1 | 1): LocalDate {
  const date = parseLocalDate(day);
  const target = new Date(date.getFullYear(), date.getMonth() + shift, 1);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-01`;
}

/**
 * Durée d'une occurrence : ses séances bout à bout. Une séance : libellé de sa carte ; plusieurs : somme, précédée de
 * « ≥ » si une durée n'est pas exacte ; vide si une durée est inconnue.
 */
export function sessionsDurationLabel(projections: readonly SessionCatalogueProjection[]): string {
  if (projections.length === 0) return "";
  if (projections.length === 1) return formatCatalogueSessionDuration(projections[0]!.duration, projections[0]!.forTimeBound);
  if (projections.some((projection) => projection.forTimeBound === null)) return "";
  const seconds = projections.reduce((total, projection) => total + (projection.forTimeBound ?? Math.max(0, projection.duration.seconds)), 0);
  const exact = projections.every((projection) => projection.forTimeBound === undefined && projection.duration.kind === "exact");
  return exact ? formatPhraseDuration(seconds) : `${strings.shared.durationNature.lowerBoundPrefix}${formatPhraseDuration(seconds)}`;
}

/**
 * Zones corporelles d'une carte : toutes celles qui tiennent sur la ligne, puis « + » s'il en reste (Hermann, 23/12/2026 : « si il y a de
 * la place pour d'autres zones corporelles, il faut l'afficher »). [Deux au plus — remplacé.] La « spécialité » n'existe pas dans
 * le modèle de données (D-533, classe C) : elle n'est pas affichée tant qu'elle n'est pas définie.
 */
export function zonesLine(zoneNames: readonly string[], shown: number = zoneNames.length): string {
  const line = zoneNames.slice(0, shown).join(", ");
  return shown < zoneNames.length ? `${line} +` : line;
}

/** Texte mesuré : la ligne ne se coupe qu'entre deux zones. */
export function zonesMeasureText(zoneNames: readonly string[]): string {
  return zoneNames.map((name) => name.replace(/ /gu, "\u00A0")).join(", ");
}

/**
 * Nombre de zones qui tiennent, d'après les lignes du texte mesuré (largeur utile moins la place du « + »). Toutes, si la dernière
 * ne débordait que sur la place du « + ». Jamais moins d'une.
 */
export function fittingZones(zoneNames: readonly string[], lines: readonly { readonly text: string; readonly width: number }[], available: number): number {
  const first = lines[0];
  if (first === undefined || lines.length === 1) return zoneNames.length;
  if (lines.length === 2 && first.width + lines[1]!.width + ZONE_SPACE <= available) return zoneNames.length;
  const fitted = first.text.trimEnd().length;
  let end = 0;
  let count = 0;
  for (const name of zoneNames) {
    end += name.length + (count === 0 ? 0 : 2);
    if (end > fitted) break;
    count += 1;
  }
  return Math.max(1, count);
}
/** Espace de fin de ligne, que la mesure ne compte pas. */
const ZONE_SPACE = 4;

/**
 * Durée d'une carte de l'Historique ou de l'Agenda (Hermann, 23/12/2026 : « Écrire simplement 10h42 · 5 min ») : « 5 min »,
 * « 2 min 09 », « 45 s », « 1h15 » ; « ≥ », « ≈ » et « Sans limite » conservés. Les autres écrans gardent « M′SS″ ».
 */
export function cardDurationLabel(duration: string): string {
  return duration
    .replace(/(\d+)h\u00A0(\d{2})′/gu, "$1h$2")
    .replace(/(\d+)′(\d{2})″/gu, (_, minutes: string, seconds: string) => (seconds === "00" ? `${minutes} min` : `${minutes} min ${seconds}`))
    .replace(/(\d+)″/gu, "$1 s");
}

/** « Semaine du 21 au 27 déc. » ; à cheval sur deux mois, seul le mois de fin (règle de `formatAgendaWeek`) ; année si différente. */
export function formatWeekLabel(monday: LocalDate, today: LocalDate): string {
  const start = parseLocalDate(monday);
  const end = parseLocalDate(addDays(monday, 6));
  const day = (date: Date) => (date.getDate() === 1 ? t.firstOfMonth : String(date.getDate()));
  const label = fillTemplate(t.calendar.weekOf, { start: day(start), end: day(end), month: t.monthsShort[end.getMonth()]! });
  return end.getFullYear() === Number(today.slice(0, 4)) ? label : `${label} ${end.getFullYear()}`;
}
