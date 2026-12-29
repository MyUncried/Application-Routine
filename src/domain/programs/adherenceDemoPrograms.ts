import { addDays, mondayOf, type LocalDate, type Weekday } from "@/domain/planning/Routine";

import { DEMO_FREE_ELAPSED_WEEKS, demoProgramStarts, type DemoProgram, type DemoRoutine } from "./demoPrograms";

/**
 * Jeux de test de l'écran Adhérence (outil de développement, 29/12/2026). Hermann, après « La logique de recommandations n'est pas
 * développée ? » (elle l'est : les données de démonstration n'atteignent aucun seuil) : « Génère des jeux de test pour pouvoir tester ces
 * cas ».
 *
 * Module pur : trois programmes dont l'historique est IMPOSÉ créneau par créneau (aucun tirage `demoOutcome`), pour déclencher — ou non —
 * les conseils de l'écran Adhérence (D-728 : routine < 80 % et ≥ 2 manquées ; jour < 80 % et ≥ 2 manquées ce jour-là ; les 2 dernières
 * semaines complètes < 80 %). Les noms sont des données de l'utilisateur fictif (comme une saisie), en français.
 *
 * Règle de l'historique : un créneau d'une semaine passée (antérieure à la semaine en cours) est réalisé (séance terminée), sauf s'il figure
 * dans `missed` (non fait, délai de rattrapage écoulé : manqué) ou dans `pending` (non fait, encore rattrapable). Les créneaux de la
 * semaine en cours ne sont pas faits : routines d'un seul jour par semaine, ils restent rattrapables jusqu'au créneau suivant (D-540), quel
 * que soit le jour d'aujourd'hui.
 */

export type AdherenceDemoKey = "ADHERENCE_ADVICE" | "ADHERENCE_LIMITS" | "ADHERENCE_AGENDA";

/** Créneau imposé : semaine du programme (S1 = semaine du début) et jour de la semaine. */
export type AdherenceDemoSlot = { readonly week: number; readonly weekday: Weekday };

export type AdherenceDemoRoutine = DemoRoutine & {
  /** Créneaux non faits, délai de rattrapage écoulé. */
  readonly missed: readonly AdherenceDemoSlot[];
  /** Créneaux non faits d'une semaine passée, encore rattrapables (dernier créneau de la routine, D-540 : 10 jours). */
  readonly pending?: readonly AdherenceDemoSlot[];
};

export type AdherenceDemoProgram = Omit<DemoProgram, "key" | "routines"> & { readonly key: AdherenceDemoKey; readonly routines: readonly AdherenceDemoRoutine[] };

const slot = (week: number, weekday: Weekday): AdherenceDemoSlot => ({ week, weekday });

/** Séances des jeux (clés de `DEMO_SESSIONS`) : séances courtes, noms distincts dans chaque programme. */
export const ADHERENCE_DEMO_SESSION_KEYS: readonly string[] = ["easy45", "gentleMobility", "walk30", "runWalk"];

export const ADHERENCE_DEMO_PROGRAMS: readonly AdherenceDemoProgram[] = [
  {
    // Terminé, 6 semaines. Les trois conseils à la fois :
    // - routine « Footing 45 min » (lundi) : 4 / 6 = 67 %, 2 manquées → conseil routine ;
    // - mercredi : « Marche active 30 min » seule ce jour-là, 4 / 6 = 67 %, 2 manquées → lien vers sa planification (la routine, mercredi et
    //   samedi, reste à 10 / 12 = 83 %) ; lundi 10 / 12 = 83 % ;
    // - S5 et S6 (dernières semaines complètes) : 3 / 4 = 75 % chacune → conseil de baisse.
    key: "ADHERENCE_ADVICE",
    name: "Adhérence 1 — conseils affichés",
    objective: "Jeu de test : les trois conseils de l'écran Adhérence",
    format: "FREE",
    weeks: 6,
    routines: [
      { session: "gentleMobility", weekdays: [1], time: "07:30", fromWeek: 1, toWeek: 6, missed: [] },
      { session: "easy45", weekdays: [1], time: "18:30", fromWeek: 1, toWeek: 6, missed: [slot(2, 1), slot(5, 1)] },
      { session: "walk30", weekdays: [3, 6], time: "12:30", fromWeek: 1, toWeek: 6, missed: [slot(3, 3), slot(6, 3)] },
    ],
  },
  {
    // En cours, 8 semaines, commencé il y a 5 semaines (semaine en cours : S6). Cas limites, AUCUN conseil :
    // - lundi : « Footing 45 min » et « Mobilité douce », 8 / 10 = 80 % exactement, 2 manquées (chaque routine 4 / 5 = 80 %) ;
    // - mercredi : « Marche active 30 min » (de S2), 3 / 4 = 75 %, une seule manquée — la routine aussi : 75 %, une seule manquée ;
    // - S5 (dernière semaine complète) : 3 / 3 séances échues réalisées = 100 %, et « Course et marche 30 min » du dimanche de S5 encore
    //   rattrapable (grise) ; S4 : 3 / 4 = 75 % → pas de conseil de baisse ;
    // - séances manquées (carte et « Ignorer ») : 3 ; séances de la semaine en cours : rattrapables.
    key: "ADHERENCE_LIMITS",
    name: "Adhérence 2 — seuils non atteints",
    objective: "Jeu de test : cas limites sans conseil",
    format: "FREE",
    weeks: 8,
    routines: [
      { session: "easy45", weekdays: [1], time: "07:00", fromWeek: 1, toWeek: 8, missed: [slot(2, 1)] },
      { session: "gentleMobility", weekdays: [1], time: "18:30", fromWeek: 1, toWeek: 8, missed: [slot(4, 1)] },
      { session: "walk30", weekdays: [3], time: "12:30", fromWeek: 2, toWeek: 8, missed: [slot(3, 3)] },
      { session: "runWalk", weekdays: [7], time: "10:00", fromWeek: 1, toWeek: 5, missed: [], pending: [slot(5, 7)] },
    ],
  },
  {
    // Terminé, 6 semaines. Mardi : « Footing 45 min » (mardi et vendredi) et « Marche active 30 min » (mardi), 9 / 12 = 75 %, 3 manquées
    // réparties sur les 2 routines → le lien ouvre l'Agenda ; routine nommée : « Footing 45 min » (2 manquées contre 1). Aucun autre
    // conseil : Footing 10 / 12 = 83 %, Marche 5 / 6 = 83 % ; S6 = 100 %.
    key: "ADHERENCE_AGENDA",
    name: "Adhérence 3 — plusieurs routines le même jour",
    objective: "Jeu de test : jour manqué sur deux routines",
    format: "FREE",
    weeks: 6,
    routines: [
      { session: "easy45", weekdays: [2, 5], time: "18:30", fromWeek: 1, toWeek: 6, missed: [slot(1, 2), slot(5, 2)] },
      { session: "walk30", weekdays: [2], time: "07:30", fromWeek: 1, toWeek: 6, missed: [slot(3, 2)] },
    ],
  },
];

/**
 * Chronologie, calculée depuis aujourd'hui : « Adhérence 2 » (en cours) commence le même lundi que le programme libre de démonstration
 * (il y a 5 semaines) — un programme en cours chevauche forcément celui-ci, en cours lui aussi (le domaine l'autorise) ; « Adhérence 3 » se
 * termine 2 semaines avant le début du marathon de démonstration, « Adhérence 1 » 2 semaines avant « Adhérence 3 » : aucun chevauchement
 * avec les programmes terminés. Tous commencent un lundi (D-701).
 */
export function adherenceDemoStarts(today: LocalDate): Readonly<Record<AdherenceDemoKey, LocalDate>> {
  const limits = addDays(mondayOf(today), -7 * DEMO_FREE_ELAPSED_WEEKS);
  const agenda = addDays(demoProgramStarts(today).MARATHON, -7 * (6 + 2));
  const advice = addDays(agenda, -7 * (6 + 2));
  return { ADHERENCE_ADVICE: advice, ADHERENCE_LIMITS: limits, ADHERENCE_AGENDA: agenda };
}

export type AdherenceDemoOutcome = "DONE" | "MISSED" | "PENDING";

/**
 * Issue imposée d'un créneau de la semaine `week` au jour `weekday` ; `currentWeek` : semaine du programme qui contient aujourd'hui
 * (semaines suivantes et semaine en cours : non faits).
 */
export function adherenceDemoOutcome(routine: AdherenceDemoRoutine, week: number, weekday: Weekday, currentWeek: number): AdherenceDemoOutcome {
  const matches = (slots: readonly AdherenceDemoSlot[] | undefined) => (slots ?? []).some((candidate) => candidate.week === week && candidate.weekday === weekday);
  if (week >= currentWeek || matches(routine.pending)) return "PENDING";
  return matches(routine.missed) ? "MISSED" : "DONE";
}
