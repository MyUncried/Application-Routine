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
  /**
   * D-702 (Hermann, 15/12/2026 : « autoriser de définir plusieurs repos pour un programme ») : identité stable du repos dans la liste
   * du réglage (« rest-1 » pour le repos repris des données existantes, migration 063).
   */
  readonly id: string;
  /** D-702 : placement propre à chaque repos (intégré ou inséré). [Placement unique du réglage (`restMode`, D-633) — remplacé.] */
  readonly mode: RestMode;
  /**
   * D-702 : repos unique (« Une fois ») — `durationDays` jours à partir de `firstDate` (ligne « Date »), sans récurrence ; la cadence,
   * le rythme et les bornes sont conservés pour un retour à la récurrence, sans effet.
   */
  readonly once?: true;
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
  /**
   * Recette du 16/12/2026 (Hermann : « il y a bien un "dernier repos" avec "début / fin de semaine", c'est le même principe. Il suffit
   * d'un contrôle qui vérifie la cohérence. Si je mets un premier repos mercredi prochain avec un début de semaine, il commencerait alors
   * le début de semaine après, la date de premier repos serait alors recalculée à la volée » ; option A : « Toutes les N » compte depuis
   * le premier repos) — premier repos d'un rythme de période, à une date ou à une échéance : la série commence au premier créneau du
   * rythme (début ou fin de période) qui commence ce jour-là ou après, puis toutes les N périodes depuis ce créneau. Absents : début du
   * programme (calcul RP-2 inchangé). Champs distincts de `firstDate` / `firstMilestone` (personnalisé, conservés sans effet en rythme
   * de période, CP-4) [choix technique].
   */
  readonly periodFirstDate?: LocalDate;
  readonly periodFirstMilestone?: ProgramMilestone;
};

export type RestRhythm = "PERIOD_END" | "PERIOD_START" | "CUSTOM";

/** Rythme effectif d'un repos (absent : personnalisé, RP-7). */
export function restRhythm(rest: Partial<LegacyRestInput>): RestRhythm {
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
  /**
   * D-711 (Hermann, 20/12/2026) : rôle de la phase dans un programme « Cycles avec allègement » — charge ou allégée, posé à la création
   * (`deloadSetting`) et gardé quand la phase est renommée. Absent : programme d'un autre format. [Choix technique : marque dans le
   * réglage, aucune colonne.]
   */
  readonly cycle?: PhaseCycleRole;
  /**
   * Recette du 25/12/2026, point F (Hermann : « quand on sélectionne la phase, l'option terminer la phase existe toujours alors qu'on a
   * déjà appuyé sur Terminer la phase. Il faut que l'option soit « Phase terminée manuellement », grisée et inactive ») : posé par
   * `terminatePhase`. [Choix technique : marque dans le réglage, aucune colonne.]
   */
  readonly terminated?: true;
};

/** D-711 : phase de charge ou phase allégée d'un programme en cycles. */
export type PhaseCycleRole = "LOAD" | "DELOAD";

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
  /**
   * D-702 : repos du programme, dans l'ordre de la carte ; vide : sans repos. Jours de repos = union des repos de la liste.
   * [Repos unique `rest` et placement `restMode` du réglage (D-633, D-690) — remplacés le 15/12/2026 ; migration 063.]
   */
  readonly rests: readonly RestSetting[];
  /**
   * Au moins une phase (P-1, Hermann, 12/12/2026 : « Un programme a toujours au moins une phase. »). Une seule : la phase unique,
   * qui couvre tout le programme. [Vide : « Sans phase » ; sinon au moins deux phases (M1, M4) — remplacé.]
   */
  readonly phases: readonly PhaseSetting[];
  /**
   * D-703 (Hermann, 15/12/2026) : « Programme libre, avec ou sans phases » — interrupteur « Phases », désactivé par défaut pour un nouveau programme. Vrai :
   * sans phases, la phase unique reste dans les données (D-691) mais aucun cadre n'est affiché ; la durée se saisit (Pendant, Fin).
   * Absent : phases affichées (programmes existants, inchangés).
   */
  readonly phasesHidden?: true;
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
  return { periodMode: "ROLLING", periodDays: 7, prescribedDays, rests: [], phases: [solePhase(prescribedDays, 7)] };
}

/**
 * D-701 (Hermann, 15/12/2026 : « "hebdomadaire" par défaut ») : réglage d'un nouveau programme créé à l'écran — période hebdomadaire
 * (calendaire, lundi–dimanche). Les données existantes gardent leur période.
 */
export function newProgramSetting(prescribedDays: number): CalendarSetting {
  // D-703 : interrupteur « Phases » désactivé par défaut.
  return { ...initialCalendarSetting(prescribedDays), periodMode: "CALENDAR", phasesHidden: true };
}

/**
 * D-703 (Hermann, 15/12/2026) : « Les phases font la durée » — la durée du programme est la somme des phases dès qu'elles sont affichées ; sans phases (phase
 * unique masquée), la durée se saisit et la phase unique la suit.
 */
export function phasesDriveDuration(setting: Pick<CalendarSetting, "phases" | "phasesHidden">): boolean {
  return setting.phases.length > 1 || setting.phasesHidden !== true;
}

/** D-701 : « Hebdomadaire » = période calendaire de 7 jours ; « Personnalisée » = période glissante de N jours (7 compris). */
export function isWeeklyPeriod(setting: Pick<CalendarSetting, "periodMode">): boolean {
  return setting.periodMode === "CALENDAR";
}

/** D-702 : le réglage a au moins un repos inséré (la fin du programme peut reculer). */
export function hasInsertedRest(setting: Pick<CalendarSetting, "rests">): boolean {
  return setting.rests.some((rest) => rest.mode === "INSERTED");
}

/** Repos d'avant D-702 (forme `rest` + `restMode`) : identité et placement facultatifs. */
export type LegacyRestInput = Omit<RestSetting, "id" | "mode"> & Partial<Pick<RestSetting, "id" | "mode">>;
/** Réglage d'avant D-702 ou actuel : `rest` et `restMode` (ancienne forme), ou `rests`. */
export type CalendarSettingInput = Omit<CalendarSetting, "rests"> & {
  readonly rests?: readonly LegacyRestInput[];
  readonly rest?: LegacyRestInput | null;
  readonly restMode?: RestMode;
};

/**
 * D-702 : réglage normalisé — l'ancien repos unique (`rest`, placement `restMode`) devient le premier de la liste (« Données existantes :
 * le repos actuel devient le premier de la liste »). Même conversion que la migration 063 ; sert aussi la lecture tolérante.
 */
export function normalizeCalendarSetting(input: CalendarSettingInput): CalendarSetting {
  const { rest, restMode, rests, ...kept } = input;
  const mode: RestMode = restMode === "INSERTED" ? "INSERTED" : "INTEGRATED";
  // Ancienne forme prioritaire si elle est donnée ; `restMode` donné : placement de tous les repos (ancienne forme : un seul repos).
  const listed: readonly LegacyRestInput[] = rest !== undefined ? (rest === null ? [] : [rest]) : (rests ?? []);
  return { ...kept, rests: listed.map((item, index) => ({ ...item, id: item.id ?? `rest-${index + 1}`, mode: restMode !== undefined ? mode : (item.mode ?? mode) })) };
}

export type CalendarSettingIssue =
  | "PRESCRIBED_INVALID"
  | "PERIOD_INVALID"
  | "REST_INVALID"
  | "REST_INSERTED_CALENDAR_NOT_WEEKS"
  | "REST_INSERTED_WITH_FIXED_END"
  | "REST_LONGER_THAN_PERIOD"
  /** D-702 ; Hermann, 16/12/2026 (choix A) : deux repos avec un jour de repos en commun. [Plages de deux repos périodiques qui se chevauchent — remplacé.] */
  | "REST_OVERLAP"
  /** Recette du 16/12/2026 : repos calé sur les périodes dont aucun créneau ne tombe entre le premier et le dernier repos. */
  | "REST_NO_OCCURRENCE"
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
  // D-702 : chaque repos de la liste ; identités uniques.
  if (new Set(setting.rests.map((rest) => rest.id)).size !== setting.rests.length) issues.push("REST_INVALID");
  for (const rest of setting.rests) {
    const once = rest.once === true;
    // Durée < récurrence : en personnalisé seulement (en rythme de période, la récurrence conservée est sans effet, RP-4).
    if (!Number.isInteger(rest.durationDays) || !Number.isInteger(rest.cadenceDays) || rest.durationDays < 1 || (!once && restRhythm(rest) === "CUSTOM" && rest.durationDays >= rest.cadenceDays))
      issues.push("REST_INVALID");
    if (rest.mode === "INSERTED" && setting.periodMode === "CALENDAR" && rest.durationDays % 7 !== 0) issues.push("REST_INSERTED_CALENDAR_NOT_WEEKS");
    if (rest.mode === "INSERTED" && endFixed) issues.push("REST_INSERTED_WITH_FIXED_END");
    if ((rest.firstDate !== undefined && !LOCAL_DATE.test(rest.firstDate)) || (rest.lastDate !== undefined && !LOCAL_DATE.test(rest.lastDate))) issues.push("REST_INVALID");
    if (rest.periodFirstDate !== undefined && !LOCAL_DATE.test(rest.periodFirstDate)) issues.push("REST_INVALID");
    // Repos unique : une date (ligne « Date »).
    if (once && rest.firstDate === undefined) issues.push("REST_INVALID");
    if (rest.durationUnit === "WEEK" && rest.durationDays % 7 !== 0) issues.push("REST_INVALID");
    // RP-1, RP-4 : rythme calé sur les périodes — N entier ≥ 1, repos plus court que la période. [Inséré en début de période refusé —
    // remplacé le 12/12/2026, Hermann : « laisse l'option active dans tous les cas ».]
    const rhythm = restRhythm(rest);
    if (rest.everyPeriods !== undefined && (!Number.isInteger(rest.everyPeriods) || rest.everyPeriods < 1)) issues.push("REST_INVALID");
    // D-702, « Durée d'un repos » (Hermann, 22/12/2026) : repos intégré — durée inférieure à l'intervalle de la récurrence (N périodes) ;
    // repos inséré — aucune limite liée à la fréquence. [Durée inférieure à la période, inséré compris (RP-4) — remplacé.]
    if (!once && rhythm !== "CUSTOM" && rest.mode !== "INSERTED" && rest.durationDays >= Math.max(1, rest.everyPeriods ?? 1) * setting.periodDays) issues.push("REST_LONGER_THAN_PERIOD");
  }
  if (setting.phases.length === 0) issues.push("PHASES_EMPTY");
  if (setting.phases.some((phase) => !Number.isInteger(phase.periods) || phase.periods < 1 || !Number.isInteger(phase.adjustDays))) issues.push("PHASE_PERIODS_INVALID");
  if (new Set(setting.phases.map((phase) => phase.id)).size !== setting.phases.length) issues.push("PHASE_ID_DUPLICATE");
  return [...new Set(issues)];
}

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Sérialisation de la colonne `program_calendar_versions.setting_json`. */
export function serializeCalendarSetting(setting: CalendarSetting): string {
  return JSON.stringify(setting);
}

function milestoneField(
  key: "firstMilestone" | "lastMilestone" | "periodFirstMilestone",
  raw: unknown,
): Partial<Pick<RestSetting, "firstMilestone" | "lastMilestone" | "periodFirstMilestone">> {
  const milestone = raw === undefined ? null : parseMilestone(raw);
  return milestone === null ? {} : { [key]: milestone };
}

/** Lecture tolérante : une valeur illisible est une erreur de données, signalée (jamais remplacée en silence). */
export function parseCalendarSetting(value: string): CalendarSetting {
  const raw = JSON.parse(value) as Record<string, unknown>;
  // D-702 : liste `rests` ; ancienne forme (`rest` + `restMode`, avant la migration 063) lue comme le premier repos de la liste.
  const listed: unknown[] = Array.isArray(raw.rests) ? raw.rests : raw.rest === null || raw.rest === undefined ? [] : [raw.rest];
  const legacyMode: RestMode = raw.restMode === "INSERTED" ? "INSERTED" : "INTEGRATED";
  const phases = Array.isArray(raw.phases) ? raw.phases : [];
  const setting: CalendarSetting = {
    periodMode: raw.periodMode === "CALENDAR" ? "CALENDAR" : "ROLLING",
    periodDays: Number(raw.periodDays),
    ...(raw.periodUnit === "WEEK" ? { periodUnit: "WEEK" as const } : {}),
    prescribedDays: Number(raw.prescribedDays),
    rests: listed.map((item, index): RestSetting => {
      const rest = item as Record<string, unknown>;
      return {
        id: typeof rest.id === "string" ? rest.id : `rest-${index + 1}`,
        mode: rest.mode === "INSERTED" || rest.mode === "INTEGRATED" ? rest.mode : legacyMode,
        ...(rest.once === true ? { once: true as const } : {}),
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
        ...(typeof rest.periodFirstDate === "string" ? { periodFirstDate: rest.periodFirstDate } : {}),
        ...milestoneField("periodFirstMilestone", rest.periodFirstMilestone),
      };
    }),
    phases: phases.map((item: unknown) => {
      const phase = item as Record<string, unknown>;
      return {
        id: String(phase.id),
        periods: Number(phase.periods),
        adjustDays: Number(phase.adjustDays ?? 0),
        ...(typeof phase.name === "string" ? { name: phase.name } : {}),
        ...(phase.cycle === "LOAD" || phase.cycle === "DELOAD" ? { cycle: phase.cycle } : {}),
        ...(phase.terminated === true ? { terminated: true as const } : {}),
      };
    }),
    ...(raw.phasesHidden === true ? { phasesHidden: true as const } : {}),
  };
  const issues = validateCalendarSetting(setting, false).filter((issue) => issue !== "REST_INSERTED_WITH_FIXED_END");
  if (issues.length > 0) throw new Error(`Réglage du calendrier illisible : ${issues.join(", ")}`);
  return setting;
}
