import type { FeedbackFeeling, StopReason } from "@/domain/feedback/ExecutionFeedbackRepository";
import { addDays, mondayOf, type LocalDate, type LocalTime, type Weekday } from "@/domain/planning/Routine";

import type { DemoExercise, DemoSession } from "./demoPrograms";

/**
 * Jeux de test de l'écran Complètes (outil de développement de Routine BMAD, 31/12/2026). Hermann : « Je ne peux ni visualisé les
 * différents écrans ni tester s'il n'y a pas de scénarios et de données de test ». Demande transmise : « Un programme par état » — sous le
 * seuil, douleur, progression, durée, fatigue, en observation, raisons et familles variées.
 *
 * Module pur : séances, mouvements et historique IMPOSÉ séance par séance (aucun tirage). Chaque programme, de 8 semaines, a commencé le
 * lundi d'il y a 6 semaines : les séances des semaines 1 à 6 sont réalisées (passé récent), la semaine en cours et les suivantes restent à
 * faire. Les noms sont des données de l'utilisateur fictif (comme une saisie), préfixés « Test Complètes — » ; les mouvements, propres aux
 * jeux, portent leurs familles gestuelles (carte Nature).
 */

export type CompletesDemoKey = "THRESHOLD" | "PAIN" | "PROGRESSION" | "DURATION" | "FATIGUE" | "OBSERVATION" | "NATURE" | "MIXED";

export const COMPLETES_DEMO_PREFIX = "Test Complètes — ";
/** Durée des programmes et semaines écoulées : semaines 1 à 6 réalisées, semaine 7 en cours. */
export const COMPLETES_DEMO_WEEKS = 8;
export const COMPLETES_DEMO_ELAPSED_WEEKS = 6;

export type CompletesDemoMovement = {
  readonly key: string;
  readonly name: string;
  readonly categoryId: string;
  readonly bodyZoneIds: readonly string[];
  /** Famille gestuelle saisie du mouvement personnel (`movement_gestural_families`). */
  readonly family: string;
};

/** Catalogue des familles des jeux de test (familles saisies d'un mouvement personnel : catalogue, identifiant, libellé). */
export const COMPLETES_DEMO_FAMILY_CATALOGUE = "test-completes";

export const COMPLETES_DEMO_MOVEMENTS: readonly CompletesDemoMovement[] = [
  { key: "squat", name: "Squat (test)", categoryId: "renforcement", bodyZoneIds: ["cuisses", "fessier"], family: "Flexion de genou" },
  { key: "pushUp", name: "Pompes (test)", categoryId: "renforcement", bodyZoneIds: ["pectoraux", "bras"], family: "Poussée horizontale" },
  { key: "pullUp", name: "Tractions (test)", categoryId: "renforcement", bodyZoneIds: ["dos", "bras"], family: "Tirage vertical" },
  { key: "plank", name: "Gainage (test)", categoryId: "renforcement", bodyZoneIds: ["abdos-core"], family: "Gainage" },
  { key: "lunge", name: "Fentes (test)", categoryId: "renforcement", bodyZoneIds: ["cuisses", "fessier"], family: "Fente" },
  { key: "run", name: "Course (test)", categoryId: "cardio", bodyZoneIds: ["jambes"], family: "Course" },
  // Courses de 20 et 45 min : autres mouvements, pour qu'aucune course ne soit « en hausse de cible » après une plus courte (d) durée).
  { key: "jog", name: "Footing (test)", categoryId: "cardio", bodyZoneIds: ["jambes"], family: "Course" },
  { key: "longRun", name: "Sortie longue (test)", categoryId: "cardio", bodyZoneIds: ["jambes"], family: "Course" },
];

const reps = (movement: string, target: number, loadKg?: number): DemoExercise => ({ movement, mode: "REPETITIONS", series: 3, target, pauseSeconds: 60, ...(loadKg === undefined ? {} : { loadKg }) });
const hold = (movement: string, seconds: number): DemoExercise => ({ movement, mode: "DURATION", series: 3, target: seconds, pauseSeconds: 45 });
const run = (seconds: number, movement = "run"): DemoExercise => ({ movement, mode: "DURATION", series: 1, target: seconds, pauseSeconds: 0 });

/**
 * Séances : « Force » et « Force (hausse) » (mêmes mouvements, cibles + 15 % environ et charge du squat en hausse) ; courses de 20, 30 et
 * 45 min ; circuit varié (cinq familles).
 */
export const COMPLETES_DEMO_SESSIONS: readonly DemoSession[] = [
  { key: "force", name: `${COMPLETES_DEMO_PREFIX}Force`, exercises: [reps("squat", 12, 40), reps("pushUp", 10), reps("pullUp", 6), hold("plank", 45)] },
  { key: "forceUp", name: `${COMPLETES_DEMO_PREFIX}Force (hausse)`, exercises: [reps("squat", 14, 50), reps("pushUp", 12), reps("pullUp", 7), hold("plank", 55)] },
  { key: "run20", name: `${COMPLETES_DEMO_PREFIX}Course 20 min`, exercises: [run(1200, "jog")] },
  { key: "run30", name: `${COMPLETES_DEMO_PREFIX}Course 30 min`, exercises: [run(1800)] },
  { key: "run45", name: `${COMPLETES_DEMO_PREFIX}Course 45 min`, exercises: [run(2700, "longRun")] },
  { key: "circuit", name: `${COMPLETES_DEMO_PREFIX}Circuit varié`, exercises: [reps("lunge", 10), reps("pushUp", 10), reps("pullUp", 5), run(600), hold("plank", 40)] },
];

/** Issue imposée d'une séance réalisée ; sans `stop` : terminée. */
export type CompletesDemoOutcome = {
  /** Arrêt dans la série `series` de l'exercice de rang `exercise` (0 = premier), ou à `atSeconds` du lancement. */
  readonly stop?: { readonly exercise: number; readonly series: number } | { readonly atSeconds: number };
  readonly reason?: StopReason;
  readonly feeling?: FeedbackFeeling;
  readonly painBefore?: number;
  readonly painAfter?: number;
  /** Exercice désigné douloureux (rang), avec une douleur après la séance de 6 à 10. */
  readonly painExercise?: number;
};

export type CompletesDemoRoutine = {
  readonly session: string;
  readonly weekdays: readonly Weekday[];
  readonly time: LocalTime;
  /** Issue de la n-ième séance réalisée de la routine (0 = première) ; absente : terminée, ressenti « Bien ». */
  readonly outcomes: Readonly<Record<number, CompletesDemoOutcome>>;
};

export type CompletesDemoProgram = {
  readonly key: CompletesDemoKey;
  readonly name: string;
  readonly objective: string;
  /** Suivi de la douleur actif (D-551). */
  readonly pain: boolean;
  readonly routines: readonly CompletesDemoRoutine[];
  /** Action prioritaire appliquée avant les `after` dernières séances réalisées (fenêtre d'observation). */
  readonly action?: { readonly track: "PAIN"; readonly action: "TARGET"; readonly subject: string; readonly after: number };
  /** Douleur avant et après des séances sans issue imposée (programmes au suivi de la douleur). */
  readonly painDefault?: { readonly before: number; readonly after: number };
};

const FATIGUE: StopReason = "FATIGUE";

/** b) et f) : un exercice interrompu désigné douloureux (douleur 7, +4 sur la douleur d'avant) et cinq autres arrêts. */
const PAIN_ROUTINES: readonly CompletesDemoRoutine[] = [
  {
    session: "force",
    weekdays: [1, 4],
    time: "18:00",
    outcomes: {
      2: { stop: { exercise: 1, series: 2 }, reason: "PAIN", painBefore: 3, painAfter: 7, painExercise: 1, feeling: "BAD" },
      5: { stop: { exercise: 0, series: 2 }, reason: "PAIN", painBefore: 2, painAfter: 6 },
      8: { stop: { exercise: 2, series: 2 }, reason: "PAIN", painBefore: 3, painAfter: 6 },
      10: { stop: { exercise: 3, series: 2 }, reason: "TOO_HARD", painBefore: 2, painAfter: 4 },
    },
  },
  {
    session: "run30",
    weekdays: [6],
    time: "09:30",
    outcomes: {
      1: { stop: { atSeconds: 700 }, reason: FATIGUE, painBefore: 2, painAfter: 3 },
      3: { stop: { atSeconds: 1100 }, reason: "OTHER", painBefore: 2, painAfter: 4 },
    },
  },
];

export const COMPLETES_DEMO_PROGRAMS: readonly CompletesDemoProgram[] = [
  {
    // 24 séances réalisées, 3 non terminées, aucune douleur suivie : encart neutre « Peu d'interruptions (3 sur 24) ».
    key: "THRESHOLD",
    name: `${COMPLETES_DEMO_PREFIX}a) sous le seuil`,
    objective: "Jeu de test : encart neutre, sous le seuil",
    pain: false,
    routines: [
      { session: "run30", weekdays: [1, 3, 5], time: "07:00", outcomes: { 2: { stop: { atSeconds: 900 }, reason: FATIGUE }, 9: { stop: { atSeconds: 600 }, reason: "OTHER" } } },
      { session: "force", weekdays: [6], time: "10:00", outcomes: { 3: { stop: { exercise: 1, series: 2 }, reason: "TOO_HARD" } } },
    ],
  },
  {
    // Suivi de la douleur : Pompes interrompu, désigné douloureux, douleur 7 → carte Douleur « Priorité » ; 6 arrêts (seuil atteint) :
    // zones ≤ 5 et > 5, nuage de points, point cerclé (+4 sur la douleur d'avant).
    key: "PAIN",
    name: `${COMPLETES_DEMO_PREFIX}b) douleur`,
    objective: "Jeu de test : carte Douleur prioritaire",
    pain: true,
    painDefault: { before: 2, after: 2 },
    routines: PAIN_ROUTINES,
  },
  {
    // Lundi « Force », jeudi « Force (hausse) » : chaque séance du jeudi est en hausse de cible et de charge ; 5 arrêts sur 6 le jeudi,
    // aucun le lundi → carte Progression prioritaire, « Réduire la cible → ».
    key: "PROGRESSION",
    name: `${COMPLETES_DEMO_PREFIX}c) progression`,
    objective: "Jeu de test : carte Progression prioritaire",
    pain: false,
    routines: [
      { session: "force", weekdays: [1], time: "18:30", outcomes: {} },
      {
        session: "forceUp",
        weekdays: [4],
        time: "18:30",
        outcomes: {
          0: { stop: { exercise: 0, series: 2 }, reason: "TOO_HARD" },
          1: { stop: { exercise: 1, series: 3 }, reason: "TOO_HARD" },
          2: { stop: { exercise: 2, series: 2 }, reason: "TOO_HARD", feeling: "NEUTRAL" },
          3: { stop: { exercise: 0, series: 3 }, reason: "TOO_HARD" },
          4: { stop: { exercise: 3, series: 2 }, reason: FATIGUE },
        },
      },
    ],
  },
  {
    // Courses de 20 (mardi), 30 (jeudi) et 45 min (samedi) : 7 arrêts vers 25 min sur les séances de 30 et 45 min, aucune course de 20 min
    // interrompue → repère ≈ 25′, « Raccourcir les séances à 25′ ».
    key: "DURATION",
    name: `${COMPLETES_DEMO_PREFIX}d) durée`,
    objective: "Jeu de test : carte Durée prioritaire",
    pain: false,
    routines: [
      { session: "run20", weekdays: [2], time: "07:00", outcomes: {} },
      { session: "run30", weekdays: [4], time: "07:00", outcomes: { 0: { stop: { atSeconds: 1470 }, reason: FATIGUE }, 2: { stop: { atSeconds: 1500 }, reason: "OTHER" }, 4: { stop: { atSeconds: 1530 }, reason: FATIGUE } } },
      {
        session: "run45",
        weekdays: [6],
        time: "09:00",
        outcomes: { 0: { stop: { atSeconds: 1520 }, reason: FATIGUE }, 1: { stop: { atSeconds: 1490 }, reason: "OTHER" }, 3: { stop: { atSeconds: 1510 }, reason: FATIGUE }, 5: { stop: { atSeconds: 1480 }, reason: FATIGUE } },
      },
    ],
  },
  {
    // Lundi course, mardi « Force » (la veille : une séance), vendredi course : 5 arrêts sur 6 le mardi, aucun les jours reposés →
    // carte Fatigue : grille des semaines, « après une séance la veille » contre « jours reposés ».
    key: "FATIGUE",
    name: `${COMPLETES_DEMO_PREFIX}e) fatigue`,
    objective: "Jeu de test : carte Fatigue prioritaire",
    pain: false,
    routines: [
      { session: "run30", weekdays: [1], time: "07:00", outcomes: {} },
      {
        session: "force",
        weekdays: [2],
        time: "18:30",
        outcomes: {
          0: { stop: { exercise: 0, series: 2 }, reason: FATIGUE, feeling: "NEUTRAL" },
          1: { stop: { exercise: 1, series: 2 }, reason: FATIGUE, feeling: "NEUTRAL" },
          2: { stop: { exercise: 2, series: 3 }, reason: FATIGUE },
          4: { stop: { exercise: 3, series: 2 }, reason: FATIGUE, feeling: "NEUTRAL" },
          5: { stop: { exercise: 1, series: 3 }, reason: "OTHER" },
        },
      },
      { session: "run20", weekdays: [5], time: "07:00", outcomes: {} },
    ],
  },
  {
    // Comme b), « Réduire la cible » de Pompes appliquée avant les 2 dernières séances → « En observation », « Encore 4 séances ».
    key: "OBSERVATION",
    name: `${COMPLETES_DEMO_PREFIX}f) en observation`,
    objective: "Jeu de test : piste Douleur en observation",
    pain: true,
    painDefault: { before: 2, after: 2 },
    routines: PAIN_ROUTINES,
    action: { track: "PAIN", action: "TARGET", subject: "Pompes (test)", after: 2 },
  },
  {
    // Circuit varié (cinq familles) mardi et vendredi, course le dimanche : 6 séances non terminées aux raisons variées, dont 2 « Pas le
    // temps » → carte Nature (anneau des raisons, familles), liste « Voir les 6 séances » ; sous le seuil (4 arrêts comptés).
    key: "NATURE",
    name: `${COMPLETES_DEMO_PREFIX}g) raisons et familles`,
    objective: "Jeu de test : carte Nature et liste des séances non terminées",
    pain: false,
    routines: [
      {
        session: "circuit",
        weekdays: [2, 5],
        time: "12:15",
        outcomes: {
          1: { stop: { exercise: 0, series: 2 }, reason: "NO_TIME" },
          3: { stop: { exercise: 2, series: 2 }, reason: "TOO_HARD" },
          6: { stop: { exercise: 1, series: 3 }, reason: "PAIN" },
          8: { stop: { exercise: 3, series: 1 }, reason: "NO_TIME" },
          10: { stop: { exercise: 4, series: 2 }, reason: FATIGUE },
        },
      },
      { session: "run30", weekdays: [7], time: "10:00", outcomes: { 2: { stop: { atSeconds: 800 }, reason: "OTHER" } } },
    ],
  },
  {
    // Plusieurs problèmes à la fois (Hermann, 01/01/2027 : « Oui pour le programme de test avec plusieurs problèmes »). Lundi et samedi
    // reposés, course de 20 min sans arrêt ; mardi course de 45 min, mercredi « Force », jeudi course de 30 min, chacun au lendemain
    // d'une séance. Arrêts seulement ces jours-là : courses arrêtées vers 25 min (Durée), « Force » arrêtée pour douleur 7 (Douleur),
    // aucun arrêt les jours reposés (Fatigue) → plusieurs cartes en alerte, une seule « Priorité ».
    key: "MIXED",
    name: `${COMPLETES_DEMO_PREFIX}h) plusieurs problèmes`,
    objective: "Jeu de test : plusieurs cartes en alerte",
    pain: true,
    painDefault: { before: 2, after: 2 },
    routines: [
      { session: "run20", weekdays: [1, 6], time: "07:00", outcomes: {} },
      {
        session: "run45",
        weekdays: [2],
        time: "07:00",
        outcomes: { 0: { stop: { atSeconds: 1500 }, reason: FATIGUE }, 2: { stop: { atSeconds: 1480 }, reason: FATIGUE }, 4: { stop: { atSeconds: 1520 }, reason: "OTHER" } },
      },
      {
        session: "force",
        weekdays: [3],
        time: "18:30",
        outcomes: {
          1: { stop: { exercise: 1, series: 2 }, reason: "PAIN", painBefore: 3, painAfter: 7, painExercise: 1 },
          3: { stop: { exercise: 0, series: 2 }, reason: "PAIN", painBefore: 2, painAfter: 7 },
          5: { stop: { exercise: 2, series: 2 }, reason: "PAIN", painBefore: 3, painAfter: 6 },
        },
      },
      {
        session: "run30",
        weekdays: [4],
        time: "07:00",
        outcomes: { 1: { stop: { atSeconds: 1490 }, reason: FATIGUE }, 3: { stop: { atSeconds: 1510 }, reason: "OTHER" }, 5: { stop: { atSeconds: 1500 }, reason: FATIGUE } },
      },
    ],
  },
];

/** Début commun des jeux : le lundi d'il y a 6 semaines (semaine 7 en cours). */
export function completesDemoStart(today: LocalDate): LocalDate {
  return addDays(mondayOf(today), -7 * COMPLETES_DEMO_ELAPSED_WEEKS);
}

/** Créneau réalisé : semaines écoulées seulement (avant le lundi de la semaine en cours). */
export function completesDemoPlayed(date: LocalDate, today: LocalDate): boolean {
  return date < mondayOf(today);
}

/** Issue imposée de la n-ième séance réalisée d'une routine. */
export function completesDemoOutcome(program: CompletesDemoProgram, routine: CompletesDemoRoutine, n: number): CompletesDemoOutcome {
  const outcome = routine.outcomes[n] ?? {};
  const pain = program.painDefault;
  return {
    feeling: "GOOD",
    ...(pain === undefined ? {} : { painBefore: pain.before, painAfter: pain.after }),
    ...outcome,
  };
}
