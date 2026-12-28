import { addDays, mondayOf, type LocalDate, type LocalTime, type Weekday } from "@/domain/planning/Routine";

import type { ProgramFormat } from "./programFormats";

/**
 * Programmes de démonstration (outil de développement, 28/12/2026). Demande de Hermann : « Il m'est difficile d'évaluer les écrans de
 * tableau de bord avec si peu de données attachées à un programme. Est il possible de se créer des données de programme et d'historiques
 * factices ? », puis : « Oui, mais alors crée trois programmes déjà terminés : - Un programme de marathon de 16 semaines - un programme
 * cycle de 12 semaines - un programme reprise de 6 semaines. Et un programme libre pas encore terminé, de 8 semaines, déroulé depuis 5
 * semaines. Tu peux créer tout ce dont tu as besoin, mouvement, séances, routines, paliers, et t'inspirer de véritables programmes ou de
 * programmes réalistes ».
 *
 * Module pur : contenu des quatre programmes (mouvements, séances, planifications) et règles déterministes de l'historique (séances
 * faites, partielles, abandonnées, manquées). Les noms sont des données de l'utilisateur fictif (comme une saisie), en français, langue de
 * la recette ; ce ne sont pas des textes de l'interface. L'écriture passe par les services de l'application (`createDemoPrograms`).
 *
 * Interprétation des formats (D-704) : marathon = « Objectif date » (Base, Développement, Affûtage jusqu'au jour de la course) ; cycle =
 * « Cycles avec allègement » (3 cycles de 3 semaines de charge et 1 semaine allégée, paliers par charge, D-711 / D-719) ; reprise =
 * « Reprise » (Mobilité, Renforcement, Retour au sport) ; libre = « Programme libre ».
 */

export type DemoProgramKey = "MARATHON" | "CYCLE" | "RECOVERY" | "FREE";

export type DemoMovement = {
  readonly key: string;
  readonly name: string;
  readonly categoryId: string;
  readonly bodyZoneIds: readonly string[];
  readonly equipmentIds: readonly string[];
  readonly specialtyIds: readonly string[];
};

export type DemoExercise = {
  readonly movement: string;
  readonly mode: "DURATION" | "REPETITIONS";
  readonly series: number;
  /** Secondes (Durée) ou répétitions. */
  readonly target: number;
  readonly pauseSeconds: number;
  /** Charge en kg ; absente : sans charge. */
  readonly loadKg?: number;
  /** Exercice des deux côtés (droite puis gauche). */
  readonly bothSides?: boolean;
  /** Course : allure en secondes par kilomètre — distance mesurée enregistrée à chaque série. */
  readonly paceSecondsPerKm?: number;
};

export type DemoSession = { readonly key: string; readonly name: string; readonly exercises: readonly DemoExercise[] };

/** Planification d'un programme : séance, jours, heure, semaines du programme (S1 = semaine du début), bornes comprises. */
export type DemoRoutine = {
  readonly session: string;
  readonly weekdays: readonly Weekday[];
  readonly time: LocalTime;
  readonly fromWeek: number;
  readonly toWeek: number;
};

export type DemoProgram = {
  readonly key: DemoProgramKey;
  readonly name: string;
  readonly objective: string;
  readonly format: ProgramFormat;
  readonly weeks: number;
  readonly routines: readonly DemoRoutine[];
  /**
   * Suivi de la douleur actif (D-551) et douleur avant la séance (0–10) du début à la fin du programme — pour que la tuile Douleur du
   * tableau de bord (Hermann, 28/12/2026) ait des relevés. Absent : suivi inactif, aucun relevé.
   */
  readonly pain?: DemoPainProfile;
};

/** Douleur avant la séance : valeur de départ, valeur d'arrivée (baisse progressive, à ±1 près selon la séance). */
export type DemoPainProfile = { readonly from: number; readonly to: number };

const RUN_SPECIALTY = ["course-trail"];

export const DEMO_MOVEMENTS: readonly DemoMovement[] = [
  { key: "run", name: "Course à pied", categoryId: "cardio", bodyZoneIds: ["jambes", "cuisses", "chevilles-pieds"], equipmentIds: [], specialtyIds: RUN_SPECIALTY },
  { key: "walk", name: "Marche active", categoryId: "cardio", bodyZoneIds: ["jambes", "chevilles-pieds"], equipmentIds: [], specialtyIds: ["sport-sante-senior"] },
  { key: "bodySquat", name: "Squat au poids du corps", categoryId: "renforcement", bodyZoneIds: ["cuisses", "fessier", "genoux"], equipmentIds: [], specialtyIds: ["fitness"] },
  { key: "barSquat", name: "Squat à la barre", categoryId: "renforcement", bodyZoneIds: ["cuisses", "fessier"], equipmentIds: ["barre"], specialtyIds: ["musculation"] },
  { key: "rdl", name: "Soulevé de terre roumain", categoryId: "renforcement", bodyZoneIds: ["dos", "fessier", "cuisses"], equipmentIds: ["barre"], specialtyIds: ["musculation"] },
  { key: "lunge", name: "Fentes avant", categoryId: "renforcement", bodyZoneIds: ["cuisses", "fessier"], equipmentIds: ["halteres"], specialtyIds: ["musculation"] },
  { key: "calf", name: "Élévations des mollets", categoryId: "renforcement", bodyZoneIds: ["jambes", "chevilles-pieds"], equipmentIds: [], specialtyIds: RUN_SPECIALTY },
  { key: "pushUp", name: "Pompes", categoryId: "renforcement", bodyZoneIds: ["pectoraux", "bras", "epaules"], equipmentIds: [], specialtyIds: ["calisthenie"] },
  { key: "row", name: "Rowing haltère", categoryId: "renforcement", bodyZoneIds: ["dos", "bras"], equipmentIds: ["halteres", "banc"], specialtyIds: ["musculation"] },
  { key: "press", name: "Développé militaire haltères", categoryId: "renforcement", bodyZoneIds: ["epaules", "bras"], equipmentIds: ["halteres"], specialtyIds: ["musculation"] },
  { key: "pullUp", name: "Tractions", categoryId: "renforcement", bodyZoneIds: ["dos", "bras"], equipmentIds: ["barre-de-traction"], specialtyIds: ["calisthenie"] },
  { key: "plank", name: "Gainage ventral", categoryId: "renforcement", bodyZoneIds: ["abdos-core"], equipmentIds: ["tapis"], specialtyIds: ["prepa-physique"] },
  { key: "sidePlank", name: "Gainage latéral", categoryId: "renforcement", bodyZoneIds: ["abdos-core", "hanches-bassin"], equipmentIds: ["tapis"], specialtyIds: ["prepa-physique"] },
  { key: "bridge", name: "Pont fessier", categoryId: "renforcement", bodyZoneIds: ["fessier", "hanches-bassin"], equipmentIds: ["tapis"], specialtyIds: ["kinesitherapie"] },
  { key: "wallSit", name: "Chaise contre le mur", categoryId: "renforcement", bodyZoneIds: ["cuisses", "genoux"], equipmentIds: [], specialtyIds: ["kinesitherapie"] },
  { key: "catCow", name: "Chat-vache", categoryId: "mobilite", bodyZoneIds: ["dos"], equipmentIds: ["tapis"], specialtyIds: ["yoga"] },
  { key: "thoracic", name: "Rotation thoracique", categoryId: "mobilite", bodyZoneIds: ["dos", "epaules"], equipmentIds: ["tapis"], specialtyIds: ["postural-dos"] },
  { key: "hip", name: "Mobilité de hanche", categoryId: "mobilite", bodyZoneIds: ["hanches-bassin"], equipmentIds: ["tapis"], specialtyIds: ["kinesitherapie"] },
  { key: "hamstring", name: "Étirement des ischio-jambiers", categoryId: "etirements", bodyZoneIds: ["cuisses"], equipmentIds: [], specialtyIds: ["postural-dos"] },
  { key: "breathing", name: "Respiration diaphragmatique", categoryId: "respiration", bodyZoneIds: ["abdos-core"], equipmentIds: [], specialtyIds: ["yoga"] },
];

/** Allures (s/km) inspirées d'un plan marathon en 3 h 50 : footing 5:45, seuil 4:55, fractions 4:50, sortie longue 5:50, course 5:30. */
const EASY = 345;
const WARM_UP = 360;
const run = (seconds: number, pace: number, series = 1, pauseSeconds = 0): DemoExercise => ({ movement: "run", mode: "DURATION", series, target: seconds, pauseSeconds, paceSecondsPerKm: pace });

export const DEMO_SESSIONS: readonly DemoSession[] = [
  { key: "intervals", name: "Fractionné 8 × 2 min", exercises: [run(900, WARM_UP), run(120, 290, 8, 90), run(600, WARM_UP)] },
  { key: "threshold", name: "Seuil 3 × 10 min", exercises: [run(900, WARM_UP), run(600, 295, 3, 120), run(600, WARM_UP)] },
  { key: "easy50", name: "Footing 50 min", exercises: [run(3000, EASY)] },
  { key: "easy45", name: "Footing 45 min", exercises: [run(2700, EASY)] },
  // Un effort en durée dure au plus 59 min (bornes des paramètres) : les sorties longues sont des blocs enchaînés, sans pause.
  { key: "long90", name: "Sortie longue 1 h 30", exercises: [run(2700, 350, 2)] },
  { key: "long120", name: "Sortie longue 2 h", exercises: [run(2400, 350, 3)] },
  { key: "long75", name: "Sortie longue 1 h 15", exercises: [run(1500, 350, 3)] },
  { key: "race", name: "Marathon — jour J", exercises: [run(3450, 327, 4)] },
  {
    key: "runnerStrength",
    name: "Renforcement coureur",
    exercises: [
      { movement: "bodySquat", mode: "REPETITIONS", series: 3, target: 12, pauseSeconds: 60 },
      { movement: "lunge", mode: "REPETITIONS", series: 3, target: 10, pauseSeconds: 60, bothSides: true },
      { movement: "calf", mode: "REPETITIONS", series: 3, target: 15, pauseSeconds: 45 },
      { movement: "plank", mode: "DURATION", series: 3, target: 45, pauseSeconds: 30 },
      { movement: "bridge", mode: "REPETITIONS", series: 3, target: 12, pauseSeconds: 45 },
    ],
  },
  {
    key: "lowerBody",
    name: "Force — bas du corps",
    exercises: [
      { movement: "barSquat", mode: "REPETITIONS", series: 4, target: 8, pauseSeconds: 120, loadKg: 40 },
      { movement: "rdl", mode: "REPETITIONS", series: 3, target: 10, pauseSeconds: 90, loadKg: 30 },
      { movement: "lunge", mode: "REPETITIONS", series: 3, target: 10, pauseSeconds: 60, loadKg: 8, bothSides: true },
      { movement: "plank", mode: "DURATION", series: 3, target: 45, pauseSeconds: 30 },
    ],
  },
  {
    key: "upperBody",
    name: "Force — haut du corps",
    exercises: [
      { movement: "pushUp", mode: "REPETITIONS", series: 4, target: 12, pauseSeconds: 60 },
      { movement: "row", mode: "REPETITIONS", series: 4, target: 10, pauseSeconds: 60, loadKg: 14, bothSides: true },
      { movement: "press", mode: "REPETITIONS", series: 3, target: 10, pauseSeconds: 90, loadKg: 10 },
      { movement: "pullUp", mode: "REPETITIONS", series: 3, target: 6, pauseSeconds: 120 },
    ],
  },
  {
    key: "coreMobility",
    name: "Gainage et mobilité",
    exercises: [
      { movement: "plank", mode: "DURATION", series: 3, target: 45, pauseSeconds: 30 },
      { movement: "sidePlank", mode: "DURATION", series: 2, target: 30, pauseSeconds: 20, bothSides: true },
      { movement: "bridge", mode: "REPETITIONS", series: 3, target: 15, pauseSeconds: 30 },
      { movement: "hip", mode: "DURATION", series: 2, target: 60, pauseSeconds: 15 },
      { movement: "thoracic", mode: "REPETITIONS", series: 2, target: 8, pauseSeconds: 15, bothSides: true },
    ],
  },
  {
    key: "gentleMobility",
    name: "Mobilité douce",
    exercises: [
      { movement: "breathing", mode: "DURATION", series: 1, target: 180, pauseSeconds: 0 },
      { movement: "catCow", mode: "REPETITIONS", series: 2, target: 10, pauseSeconds: 20 },
      { movement: "thoracic", mode: "REPETITIONS", series: 2, target: 8, pauseSeconds: 15, bothSides: true },
      { movement: "hip", mode: "DURATION", series: 2, target: 60, pauseSeconds: 15 },
      { movement: "hamstring", mode: "DURATION", series: 2, target: 45, pauseSeconds: 15, bothSides: true },
    ],
  },
  {
    key: "lightStrength",
    name: "Renforcement léger",
    exercises: [
      { movement: "bridge", mode: "REPETITIONS", series: 3, target: 12, pauseSeconds: 45 },
      { movement: "bodySquat", mode: "REPETITIONS", series: 3, target: 10, pauseSeconds: 60 },
      { movement: "wallSit", mode: "DURATION", series: 3, target: 30, pauseSeconds: 45 },
      { movement: "plank", mode: "DURATION", series: 3, target: 20, pauseSeconds: 30 },
    ],
  },
  { key: "walk30", name: "Marche active 30 min", exercises: [{ movement: "walk", mode: "DURATION", series: 1, target: 1800, pauseSeconds: 0 }] },
  // Retour progressif à la course : 6 × 3 min de course, 2 min de marche entre deux (pause).
  { key: "runWalk", name: "Course et marche 30 min", exercises: [run(180, 380, 6, 120)] },
];

export const DEMO_PROGRAMS: readonly DemoProgram[] = [
  {
    key: "MARATHON",
    name: "Marathon — 16 semaines",
    objective: "Finir le marathon en moins de 3 h 50",
    format: "TARGET_DATE",
    weeks: 16,
    routines: [
      { session: "intervals", weekdays: [2], time: "18:30", fromWeek: 1, toWeek: 15 },
      { session: "runnerStrength", weekdays: [3], time: "19:00", fromWeek: 1, toWeek: 14 },
      { session: "threshold", weekdays: [4], time: "18:30", fromWeek: 1, toWeek: 15 },
      { session: "easy50", weekdays: [6], time: "10:00", fromWeek: 1, toWeek: 16 },
      { session: "long90", weekdays: [7], time: "09:00", fromWeek: 1, toWeek: 8 },
      { session: "long120", weekdays: [7], time: "09:00", fromWeek: 9, toWeek: 14 },
      { session: "long75", weekdays: [7], time: "09:00", fromWeek: 15, toWeek: 15 },
      { session: "race", weekdays: [7], time: "08:30", fromWeek: 16, toWeek: 16 },
    ],
  },
  {
    key: "CYCLE",
    name: "Cycle de renforcement — 12 semaines",
    objective: "Gagner en force avec une semaine allégée toutes les quatre semaines",
    format: "DELOAD",
    weeks: 12,
    routines: [
      { session: "lowerBody", weekdays: [1], time: "18:30", fromWeek: 1, toWeek: 12 },
      { session: "upperBody", weekdays: [3], time: "18:30", fromWeek: 1, toWeek: 12 },
      { session: "coreMobility", weekdays: [5], time: "18:30", fromWeek: 1, toWeek: 12 },
    ],
  },
  {
    key: "RECOVERY",
    name: "Reprise — 6 semaines",
    objective: "Reprendre en douceur après une pause",
    format: "RECOVERY",
    weeks: 6,
    routines: [
      { session: "gentleMobility", weekdays: [1], time: "12:30", fromWeek: 1, toWeek: 6 },
      { session: "lightStrength", weekdays: [3], time: "12:30", fromWeek: 1, toWeek: 6 },
      { session: "walk30", weekdays: [6], time: "10:00", fromWeek: 1, toWeek: 3 },
      { session: "runWalk", weekdays: [6], time: "10:00", fromWeek: 4, toWeek: 6 },
    ],
    pain: { from: 5, to: 1 },
  },
  {
    key: "FREE",
    name: "Programme libre — 8 semaines",
    objective: "Entretenir la forme : course, force et mobilité",
    format: "FREE",
    weeks: 8,
    routines: [
      { session: "easy45", weekdays: [2], time: "18:30", fromWeek: 1, toWeek: 8 },
      { session: "lowerBody", weekdays: [4], time: "18:30", fromWeek: 1, toWeek: 8 },
      { session: "long75", weekdays: [6], time: "09:30", fromWeek: 1, toWeek: 8 },
      { session: "gentleMobility", weekdays: [7], time: "18:00", fromWeek: 1, toWeek: 8 },
    ],
    pain: { from: 4, to: 2 },
  },
];

/** Programme libre : semaines déjà déroulées (« déroulé depuis 5 semaines ») ; la semaine en cours est la suivante. */
export const DEMO_FREE_ELAPSED_WEEKS = 5;

/**
 * Chronologie sans chevauchement, calculée depuis aujourd'hui : le programme libre a commencé le lundi d'il y a 5 semaines ; avant lui,
 * la reprise (1 semaine de pause entre les deux), le cycle (3 semaines de pause, la raison d'une reprise) et le marathon (2 semaines de
 * récupération après la course). Tous les programmes commencent un lundi (D-701).
 */
export function demoProgramStarts(today: LocalDate): Readonly<Record<DemoProgramKey, LocalDate>> {
  const free = addDays(mondayOf(today), -7 * DEMO_FREE_ELAPSED_WEEKS);
  const recovery = addDays(free, -7 * (6 + 1));
  const cycle = addDays(recovery, -7 * (12 + 3));
  const marathon = addDays(cycle, -7 * (16 + 2));
  return { MARATHON: marathon, CYCLE: cycle, RECOVERY: recovery, FREE: free };
}

/** Jour `weekday` de la semaine `week` d'un programme qui commence un lundi. */
export function demoProgramDay(start: LocalDate, week: number, weekday: Weekday): LocalDate {
  return addDays(start, (week - 1) * 7 + (weekday - 1));
}

/** Dernier jour (dimanche) de la semaine `week`. */
export function demoWeekEnd(start: LocalDate, week: number): LocalDate {
  return addDays(start, week * 7 - 1);
}

/** Valeur pseudo-aléatoire stable dans [0, 1) d'une clé (FNV-1a) : le même créneau donne toujours le même historique. */
export function demoRandom(key: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 0x1_0000_0000;
}

/**
 * Douleur avant la séance d'une séance de démonstration (0–10, entier) : interpolée de `from` à `to` selon l'avancement du programme
 * (`progress` : 0 au début, 1 à la fin), à ±1 près (valeur stable d'une clé).
 */
export function demoPainBefore(profile: DemoPainProfile, progress: number, key: string): number {
  const base = profile.from + (profile.to - profile.from) * Math.min(1, Math.max(0, progress));
  const noise = Math.floor(demoRandom(`pain:${key}`) * 3) - 1;
  return Math.min(10, Math.max(0, Math.round(base) + noise));
}

export type DemoOutcome = "DONE" | "PARTIAL" | "ABANDONED" | "MISSED";

/** Historique d'un créneau passé : une majorité de séances faites, quelques partielles, rarement abandonnées, quelques manquées. */
export function demoOutcome(slotKey: string): DemoOutcome {
  const value = demoRandom(`outcome:${slotKey}`);
  if (value < 0.07) return "MISSED";
  if (value < 0.15) return "PARTIAL";
  if (value < 0.18) return "ABANDONED";
  return "DONE";
}
