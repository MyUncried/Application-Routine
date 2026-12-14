import { parseMilestone, type ProgramMilestone } from "./programMilestones";
import type { LocalDate } from "@/domain/planning/Routine";

/**
 * Réglage temporel d'un programme (lot 1 des programmes, 11/12/2026 ; plan directeur PR #475, T1 ; calendrier
 * `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` ; D-630, D-632, D-633, D-669, D-670, D-673).
 *
 * Le réglage est enregistré par versions datées (`CalendarVersion`) : le calendrier d'un jour se calcule avec la version en
 * vigueur ce jour-là (`programCalendar.ts`). Aucun écran ne l'expose au lot 1 : un programme existant a une version unique, sans
 * repos ni phase (migration du lot 1).
 */

/** Périodes glissantes (N jours depuis le début) ou calendaires (semaines du calendrier de l'appareil) — D-632. */
export type PeriodMode = "ROLLING" | "CALENDAR";
/** Repos intégré (fin inchangée, il consomme la durée) ou inséré (jours d'entraînement préservés, fin reportée) — D-633. */
export type RestMode = "INTEGRATED" | "INSERTED";

/**
 * Repos périodique : `durationDays` jours tous les `cadenceDays` jours (calendrier § 2). D-690 (12/12/2026) : calé sur la date du
 * premier repos F (`firstDate`), non plus sur le début ; le k-ième repos (k ≥ 0) occupe F + k·c à F + k·c + r − 1. Série arrêtée,
 * si `lastDate` est posée, aux repos qui commencent au plus tard ce jour-là. [Avant : comptés depuis le début — remplacé.]
 */
export type RestSetting = {
  readonly durationDays: number;
  readonly cadenceDays: number;
  /**
   * Date du premier repos F (D-690), choisie par l'utilisateur ; par défaut S + c − r (`defaultFirstRest`). Absente : valeur par
   * défaut calculée depuis l'ancrage de la version (réglages antérieurs à la migration 053, tests du lot 1).
   */
  readonly firstDate?: LocalDate;
  /** Date du dernier repos (D-690), facultative et ferme ; absente : « Fin du programme ». */
  readonly lastDate?: LocalDate;
  /**
   * D-698 (Hermann, 14/12/2026 ; modèle validé le 15/12/2026) : premier repos (Personnalisé) ou dernier repos « À une échéance » —
   * référence prioritaire sur la date, résolue pendant la marche du calendrier (en inséré, les repos déplacent les phases). Absente :
   * « À une date » (`firstDate`, `lastDate`). Dernier repos sans date ni échéance : « Fin du programme » (inchangé).
   */
  readonly firstMilestone?: ProgramMilestone;
  readonly lastMilestone?: ProgramMilestone;
  /** Unité d'origine de la durée du repos, « jours | semaines » (D-690, sélecteur de structure). Absente : jours. */
  readonly durationUnit?: "DAY" | "WEEK";
  /**
   * Unité d'origine de la périodicité (plan directeur, migration du lot 1 : « repos (durée, cadence, unité d'origine, …) ») :
   * « tous les X jours » ou « toutes les N semaines » (D-633). Absent : jours. Lot 3.
   */
  readonly cadenceUnit?: "DAY" | "WEEK";
  /**
   * Rythme des repos (D-690 mis à jour le 12/12/2026, RP-1) : fin de période, début de période (r derniers ou premiers jours de chaque
   * N-ième période, calculés depuis les périodes) ou personnalisé (premier repos `firstDate` et récurrence `cadenceDays`). Absent :
   * personnalisé (réglages antérieurs à la migration 055). En rythme de période, `cadenceDays` et `firstDate` sont conservés pour
   * un retour au personnalisé, sans effet sur le calendrier (CP-4).
   */
  readonly rhythm?: RestRhythm;
  /** N périodes entre deux repos (rythme de période), 1 par défaut. */
  readonly everyPeriods?: number;
};

export type RestRhythm = "PERIOD_END" | "PERIOD_START" | "CUSTOM";

/** Rythme effectif d'un repos (absent : personnalisé, RP-7). */
export function restRhythm(rest: RestSetting): RestRhythm {
  return rest.rhythm ?? "CUSTOM";
}

/**
 * Phase : identité stable, nombre entier de périodes (D-632). `adjustDays` : ajustement validé en unités de consommation (jours
 * du calendrier en intégré, jours actifs en inséré), par exemple la fin effective de « Terminer la phase » (M7). [Choix technique :
 * la durée d'une phase n'est pas une stricte multiplication, T1 (R3-01).]
 */
export type PhaseSetting = {
  readonly id: string;
  readonly periods: number;
  readonly adjustDays: number;
  /** Nom de la phase (plan directeur, migration du lot 1 : « phases (identifiant stable, position, nom, …) ») ; lot 3. */
  readonly name?: string;
};

export type CalendarSetting = {
  readonly periodMode: PeriodMode;
  /** Longueur d'une période : N jours en glissant ; 7 en calendaire. */
  readonly periodDays: number;
  /**
   * Unité choisie pour la durée de la période en glissant (recette du 12/12/2026, Hermann : « remettre le choix entre jours et
   * semaines dans la roulette de la durée de période ») : affichage seulement, `periodDays` reste en jours (multiple de 7 en
   * semaines). Absent : jours.
   */
  readonly periodUnit?: "DAY" | "WEEK";
  /** Durée prescrite L : jours du calendrier en intégré ; jours d'entraînement en inséré (calendrier § 1). */
  readonly prescribedDays: number;
  readonly rest: RestSetting | null;
  readonly restMode: RestMode;
  /**
   * Au moins une phase (P-1, Hermann, 12/12/2026 : « Un programme a toujours au moins une phase. »). Une seule : la phase unique,
   * qui couvre tout le programme. [Vide : « Sans phase » ; sinon au moins deux phases (M1, M4) — remplacé.]
   */
  readonly phases: readonly PhaseSetting[];
};

/**
 * Version du réglage (T1). `effectiveFrom` : premier jour où elle s'applique (demain, ou le début tant que le programme n'a pas
 * commencé). `anchorDate` : début S en vigueur à sa création ; les repos d'un jour se comptent depuis l'ancrage de sa version,
 * jamais depuis le début courant (D-633 ; Q3-1).
 */
export type CalendarVersion = { readonly effectiveFrom: LocalDate; readonly anchorDate: LocalDate; readonly setting: CalendarSetting };

/** Identité de la phase créée avec le programme (et par la migration 054) : unique dans le réglage, identique d'une version à l'autre. */
export const FIRST_PHASE_ID = "phase-1";

/** Phase unique d'un programme de durée L : sans nom (P-2), durée nominale ⌊L / période⌋ (sans effet : dernière phase, P3). */
export function solePhase(prescribedDays: number, periodDays: number, id = FIRST_PHASE_ID): PhaseSetting {
  return { id, periods: Math.max(1, Math.floor(prescribedDays / periodDays)), adjustDays: 0 };
}

/** Réglage initial d'un programme : glissant 7 jours, sans repos, une phase sans nom (P-1), L = durée de la période du programme. */
export function initialCalendarSetting(prescribedDays: number): CalendarSetting {
  return { periodMode: "ROLLING", periodDays: 7, prescribedDays, rest: null, restMode: "INTEGRATED", phases: [solePhase(prescribedDays, 7)] };
}

export type CalendarSettingIssue =
  | "PRESCRIBED_INVALID"
  | "PERIOD_INVALID"
  | "REST_INVALID"
  | "REST_INSERTED_CALENDAR_NOT_WEEKS"
  | "REST_INSERTED_WITH_FIXED_END"
  | "REST_LONGER_THAN_PERIOD"
  | "PHASES_EMPTY"
  | "PHASE_PERIODS_INVALID"
  | "PHASE_ID_DUPLICATE";

/**
 * Validation du domaine :
 * - 1 ≤ durée du repos < cadence (D-633, D-669 A02) ;
 * - calendaire et inséré : repos multiple de 7 jours (D-632, A03) ;
 * - fin fixe (D-673) : la fin ne bouge jamais automatiquement ; un repos inséré la reporterait (D-633) — indisponible
 *   [interprétation de D-673 et D-669 A01, plan du lot 1 : « aucune perte, extension ni changement de début silencieux »] ;
 * - au moins une phase (P-1, 12/12/2026), chacune d'au moins une période. [Au moins deux phases si le programme en a — remplacé.]
 */
export function validateCalendarSetting(setting: CalendarSetting, endFixed: boolean): CalendarSettingIssue[] {
  const issues: CalendarSettingIssue[] = [];
  if (!Number.isInteger(setting.prescribedDays) || setting.prescribedDays < 1) issues.push("PRESCRIBED_INVALID");
  if (!Number.isInteger(setting.periodDays) || setting.periodDays < 1 || (setting.periodMode === "CALENDAR" && setting.periodDays !== 7)) issues.push("PERIOD_INVALID");
  const rest = setting.rest;
  if (rest !== null) {
    // Durée < récurrence : en personnalisé seulement (en rythme de période, la récurrence conservée est sans effet, RP-4).
    if (!Number.isInteger(rest.durationDays) || !Number.isInteger(rest.cadenceDays) || rest.durationDays < 1 || (restRhythm(rest) === "CUSTOM" && rest.durationDays >= rest.cadenceDays)) issues.push("REST_INVALID");
    if (setting.restMode === "INSERTED" && setting.periodMode === "CALENDAR" && rest.durationDays % 7 !== 0) issues.push("REST_INSERTED_CALENDAR_NOT_WEEKS");
    if (setting.restMode === "INSERTED" && endFixed) issues.push("REST_INSERTED_WITH_FIXED_END");
    if ((rest.firstDate !== undefined && !LOCAL_DATE.test(rest.firstDate)) || (rest.lastDate !== undefined && !LOCAL_DATE.test(rest.lastDate))) issues.push("REST_INVALID");
    if (rest.durationUnit === "WEEK" && rest.durationDays % 7 !== 0) issues.push("REST_INVALID");
    // RP-1, RP-4 : rythme calé sur les périodes — N entier ≥ 1, repos plus court que la période. [Inséré en début de période refusé —
    // remplacé le 12/12/2026, Hermann : « laisse l'option active dans tous les cas ».]
    const rhythm = restRhythm(rest);
    if (rest.everyPeriods !== undefined && (!Number.isInteger(rest.everyPeriods) || rest.everyPeriods < 1)) issues.push("REST_INVALID");
    if (rhythm !== "CUSTOM" && rest.durationDays >= setting.periodDays) issues.push("REST_LONGER_THAN_PERIOD");
  }
  if (setting.phases.length === 0) issues.push("PHASES_EMPTY");
  if (setting.phases.some((phase) => !Number.isInteger(phase.periods) || phase.periods < 1 || !Number.isInteger(phase.adjustDays))) issues.push("PHASE_PERIODS_INVALID");
  if (new Set(setting.phases.map((phase) => phase.id)).size !== setting.phases.length) issues.push("PHASE_ID_DUPLICATE");
  return issues;
}

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Sérialisation de la colonne `program_calendar_versions.setting_json`. */
export function serializeCalendarSetting(setting: CalendarSetting): string {
  return JSON.stringify(setting);
}

function milestoneField(key: "firstMilestone" | "lastMilestone", raw: unknown): Partial<Pick<RestSetting, "firstMilestone" | "lastMilestone">> {
  const milestone = raw === undefined ? null : parseMilestone(raw);
  return milestone === null ? {} : { [key]: milestone };
}

/** Lecture tolérante : une valeur illisible est une erreur de données, signalée (jamais remplacée en silence). */
export function parseCalendarSetting(value: string): CalendarSetting {
  const raw = JSON.parse(value) as Record<string, unknown>;
  const rest = raw.rest as Record<string, unknown> | null | undefined;
  const phases = Array.isArray(raw.phases) ? raw.phases : [];
  const setting: CalendarSetting = {
    periodMode: raw.periodMode === "CALENDAR" ? "CALENDAR" : "ROLLING",
    periodDays: Number(raw.periodDays),
    ...(raw.periodUnit === "WEEK" ? { periodUnit: "WEEK" as const } : {}),
    prescribedDays: Number(raw.prescribedDays),
    rest:
      rest === null || rest === undefined
        ? null
        : {
            durationDays: Number(rest.durationDays),
            cadenceDays: Number(rest.cadenceDays),
            ...(rest.cadenceUnit === "WEEK" ? { cadenceUnit: "WEEK" as const } : {}),
            ...(rest.durationUnit === "WEEK" ? { durationUnit: "WEEK" as const } : {}),
            ...(typeof rest.firstDate === "string" ? { firstDate: rest.firstDate } : {}),
            ...(typeof rest.lastDate === "string" ? { lastDate: rest.lastDate } : {}),
            ...milestoneField("firstMilestone", rest.firstMilestone),
            ...milestoneField("lastMilestone", rest.lastMilestone),
            ...(rest.rhythm === "PERIOD_END" || rest.rhythm === "PERIOD_START" || rest.rhythm === "CUSTOM" ? { rhythm: rest.rhythm } : {}),
            ...(rest.everyPeriods === undefined ? {} : { everyPeriods: Number(rest.everyPeriods) }),
          },
    restMode: raw.restMode === "INSERTED" ? "INSERTED" : "INTEGRATED",
    phases: phases.map((item: unknown) => {
      const phase = item as Record<string, unknown>;
      return {
        id: String(phase.id),
        periods: Number(phase.periods),
        adjustDays: Number(phase.adjustDays ?? 0),
        ...(typeof phase.name === "string" ? { name: phase.name } : {}),
      };
    }),
  };
  const issues = validateCalendarSetting(setting, false).filter((issue) => issue !== "REST_INSERTED_WITH_FIXED_END");
  if (issues.length > 0) throw new Error(`Réglage du calendrier illisible : ${issues.join(", ")}`);
  return setting;
}
