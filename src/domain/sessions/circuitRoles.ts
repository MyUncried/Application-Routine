/**
 * PRE-9 — Rôle dans le circuit (mise à jour consolidée des écrans Formats du 04/11/2026 §6 bis 2 ; référence
 * Formats §3, §6 ; décisions de Hermann des 3 et 4 novembre 2026, registre ch07 « Formats — décisions du 4
 * novembre 2026 »).
 *
 * - Dans un Circuit porteur AMRAP ou For time, chaque membre porte un Rôle : Buy-in | Tour (AMRAP), Buy-in |
 *   Tour | Buy-out (For time). Le Circuit est découpé en trois zones dans cet ordre — buy-in, tour (la
 *   boucle), buy-out ; plusieurs buy-in et buy-out, exécutés une seule fois dans l'ordre.
 * - Le Rôle fixe la zone : passer en Buy-in place l'Exercice à la fin de la zone buy-in, en Buy-out à la fin
 *   de la zone buy-out ; revenir à Tour le place en tête de la boucle. Le glisser-déposer réordonne à
 *   l'intérieur d'une zone ; changer de zone passe par le Rôle.
 * - Au moins un Exercice reste en Tour : pour le dernier membre de la boucle, Buy-in et Buy-out sont
 *   indisponibles ; il ne peut ni être supprimé ni sortir du Circuit tant qu'un buy-in ou buy-out reste.
 * - For time : au moins un Exercice de l'ensemble du Circuit en Répétitions (buy-in et buy-out compris).
 * - Changer de rôle ne perd rien : Incrément et Récupération conservés, sans effet hors de la boucle ; For time,
 *   un Exercice à l'échec passé en Buy-in ou Buy-out passe À l'objectif, objectif « à renseigner ».
 * - For time (règles de Hermann du 14/11/2026, FT-9, FT-10) : Tour → Buy-in ou Buy-out, séries conservées telles quelles,
 *   propres à l'Exercice ; Buy-in ou Buy-out → Tour, séries ajustées au nombre de tours (`seriesForRounds` : identiques,
 *   valeur répétée ; variables, tronquées ou complétées avec la dernière valeur).
 * - Corrections 1 et 2 du 14/11/2026 (Hermann) : en tour, séries toujours enregistrées tour par tour (`seriesForRounds`) ; vers
 *   un bloc buy-in ou buy-out déjà occupé, séries ajustées au nombre de séries du bloc (`seriesForBlock`) ; vers un bloc vide,
 *   conservées telles quelles (le bloc prend leur nombre). Une perte de valeurs est annoncée avant (`forTimeRoleChangeLoss`).
 *
 * [Passage « Une fois » réservé au premier ou au dernier membre, buy-in unique et non duplicable,
 * réordonnancement par la seule position — remplacés le 04/11/2026.] Fonctions pures.
 */

import { unsetTarget } from "@/domain/activities/ExecutionParameters";

import { exitBreaksMemberMinimum } from "./circuitMemberLimit";
import { seriesForRounds } from "./forTimeSeries";
import { admittedCircuitRoles, circuitRoleOf, withCircuitRole, type CircuitRole } from "./formats";
import { structureCircuits, type SessionStructure, type StructureCircuit, type StructureStopPointLocation } from "./structure";
import type { SessionDraft, SessionDraftExercise } from "./SessionDraft";

type Layout = SessionStructure<string, StructureStopPointLocation>;
type LayoutLike = Pick<Layout, "elements">;

const ZONE_RANK: Readonly<Record<CircuitRole, number>> = { BUY_IN: 0, TOUR: 1, BUY_OUT: 2 };

/** Circuit porteur AMRAP ou For time : ses membres portent un Rôle. */
export function circuitHasRoles(circuit: Pick<StructureCircuit<string>, "format">): boolean {
  const key = circuit.format?.key;
  return key === "AMRAP" || key === "FOR_TIME";
}

function exerciseById(draft: Pick<SessionDraft, "exercises">, id: string): SessionDraftExercise | undefined {
  return draft.exercises.find((exercise) => exercise.id === id);
}

/** Rôles des membres d'un Circuit, dans l'ordre (Tour pour un Circuit sans Rôle). */
export function memberRoles(draft: Pick<SessionDraft, "exercises">, circuit: StructureCircuit<string>): readonly CircuitRole[] {
  if (!circuitHasRoles(circuit)) return circuit.exercises.map(() => "TOUR");
  return circuit.exercises.map((id, index) => circuitRoleOf(exerciseById(draft, id)?.format, index));
}

/** Les Rôles d'une liste suivent l'ordre des zones (buy-in, tour, buy-out). */
export function zonesOrdered(roles: readonly CircuitRole[]): boolean {
  return roles.every((role, index) => index === 0 || ZONE_RANK[roles[index - 1]!] <= ZONE_RANK[role]);
}

function circuitOf(layout: LayoutLike | undefined, exerciseId: string): StructureCircuit<string> | undefined {
  return layout === undefined ? undefined : structureCircuits<string>(layout).find((circuit) => circuit.exercises.includes(exerciseId));
}

/** Dernier membre de la boucle, alors qu'un buy-in ou un buy-out reste : ni sortie, ni suppression, ni autre Rôle. */
export function isLastTourMember(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): boolean {
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || !circuitHasRoles(circuit)) return false;
  const roles = memberRoles(draft, circuit);
  const index = circuit.exercises.indexOf(exerciseId);
  const tours = roles.filter((role) => role === "TOUR").length;
  return roles[index] === "TOUR" && tours === 1 && roles.some((role) => role !== "TOUR");
}

/**
 * For time : dernier Exercice en Répétitions de la boucle (exercices en Tour) — l'option Durée lui est refusée, comme sa
 * suppression ou sa sortie quand d'autres membres restent. Recette du 16/11/2026 (mp-duree-refusee, Hermann : « Les mouvements en buy-in et buy out doivent être exclus de cette vérification. Il faut au moins un exercice en répétition sur les exercices en boucle. »). [Ensemble du Circuit,
 * buy-in et buy-out compris — remplacé le 16/11/2026.]
 */
export function isLastRepetitionsMember(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): boolean {
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || circuit.format?.key !== "FOR_TIME" || circuit.exercises.length < 2) return false;
  const roles = memberRoles(draft, circuit);
  const inRepetitions = circuit.exercises.filter(
    (id, index) => roles[index] === "TOUR" && (exerciseById(draft, id)?.executionParameters.mode ?? "REPETITIONS") === "REPETITIONS",
  );
  return inRepetitions.length === 1 && inRepetitions[0] === exerciseId;
}

/**
 * AMRAP — recette iPhone du 02/12/2026 (Hermann : « Séance AMRAP, un exercice en répétition, un exercice en durée : Il est possible de
 * supprimer l'exercice en répétition et de ne conserver que l'exercice en durée, ce devrait être interdit. On doit avoir au minimum un
 * exercice en répétition dans la boucle. ») ; règle du 05/11/2026 (n-charge-colonne, registre ch07 : « Au moins un exercice de la boucle
 * en Répétitions, comme pour le For time »). Dernier Exercice de la boucle (Tour) en Répétitions, alors que d'autres membres de la boucle
 * restent, tous en Durée : ni suppression, ni sortie du Circuit. Le buy-in n'est pas concerné.
 */
export function isLastAmrapRepetitionsMember(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): boolean {
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || circuit.format?.key !== "AMRAP") return false;
  const roles = memberRoles(draft, circuit);
  const index = circuit.exercises.indexOf(exerciseId);
  const modeOf = (id: string) => exerciseById(draft, id)?.executionParameters.mode ?? "REPETITIONS";
  if (roles[index] !== "TOUR" || modeOf(exerciseId) !== "REPETITIONS") return false;
  const others = circuit.exercises.filter((id, at) => at !== index && roles[at] === "TOUR");
  return others.length > 0 && others.every((id) => modeOf(id) === "DURATION");
}

/**
 * Recette du 17/11/2026 (Hermann, autres remarques, a : « je suis capable de créer un for time avec deux exercices en durée si j'entre les paramètres dans la composition de séance. Par contre le démarrage de la est bloqué ») ; règle du 05/11/2026 (n-charge-colonne : « Pour le seul exercice restant en Répétitions, l'option Durée est désactivée, avec un message court ») et du 16/11/2026 (mp-duree-refusee : « Il faut au moins un exercice en répétition sur les exercices en boucle ») : la Durée est refusée dans la modale de l'Exercice (Composition comme écran du Format) au seul Exercice de la boucle encore en
 * Répétitions, même seul membre du Circuit (`isLastRepetitionsMember` exige deux membres, pour la suppression). Un exercice For time hors
 * Circuit n'est pas concerné : à l'écran du Format, un buy-in seul admet Répétitions et Durée (recette du 15/11/2026), la boucle venant ensuite.
 */
//
// Recette du 17/11/2026 (Hermann, captures de « For time a changer » : « le problème de vérification du mode d'exécution n'est pas réglé. C'est au niveau de la composition de séance que le problème se pose ») : la règle vaut aussi pour une séance déjà enregistrée sans Répétitions dans la boucle — l'Exercice de la boucle en Durée
// est alors concerné (aucun autre membre de la boucle en Répétitions), la modale signale l'erreur et refuse le ✓ tant que Répétitions
// n'est pas choisi. [Seul l'Exercice encore en Répétitions — remplacé.]
export function forTimeDurationRefused(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): boolean {
  const exercise = exerciseById(draft, exerciseId);
  if (exercise === undefined) return false;
  // Recette du 12/12/2026 (r1212-duree-refusee-sans-message KO, Hermann : « Un seul mouvement : La durée n'est pas grisée ») : For time
  // ou AMRAP à un seul mouvement (hors Circuit) — ce mouvement est toute la boucle ; en Répétitions (ou en Distance en For time), la
  // Durée lui est refusée. Un buy-in seul (écran du Format, recette du 15/11/2026) reste libre. [Exercice hors Circuit non concerné —
  // remplacé.]
  const key = exercise.format?.key;
  if ((key === "FOR_TIME" || key === "AMRAP") && circuitOf(layout, exerciseId) === undefined) {
    return circuitRoleOf(exercise.format, 0) === "TOUR" && fixedLoopMode(key, exercise.executionParameters.mode ?? "REPETITIONS");
  }
  // AMRAP — réponse de Hermann du 02/12/2026 (« Oui, dans la modale de la composition aussi ») : la Durée est refusée au dernier
  // Exercice de la boucle encore en Répétitions. Pas de signalement d’un AMRAP déjà enregistré tout en Durée (réponse « Non »), donc
  // seul un Exercice encore en Répétitions est concerné.
  if (exercise.format?.key === "AMRAP") {
    const circuit = circuitOf(layout, exerciseId);
    if (circuit === undefined || circuit.format?.key !== "AMRAP") return false;
    if (exercise.executionParameters.mode !== "REPETITIONS") return false;
    const roles = memberRoles(draft, circuit);
    if (roles[circuit.exercises.indexOf(exerciseId)] !== "TOUR") return false;
    return circuit.exercises.every(
      (id, at) => id === exerciseId || roles[at] !== "TOUR" || (exerciseById(draft, id)?.executionParameters.mode ?? "REPETITIONS") !== "REPETITIONS",
    );
  }
  if (exercise.format?.key !== "FOR_TIME") return false;
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || circuit.format?.key !== "FOR_TIME") return false;
  const roles = memberRoles(draft, circuit);
  const index = circuit.exercises.indexOf(exerciseId);
  if (roles[index] !== "TOUR") return false;
  // Recette du 12/12/2026 (r1212-duree-refusee-sans-message KO, Hermann : « Deux mouvements (un en durée, un en distance) : […] un
  // exercice en distance doit être accepté aussi ») : membre fixe de la boucle For time — Répétitions ou Distance (Hermann, 10/12/2026,
  // comme `lastRepetitionsLocked`). [Répétitions seules — remplacé.]
  return circuit.exercises.every(
    (id, at) => id === exerciseId || roles[at] !== "TOUR" || !fixedLoopMode("FOR_TIME", exerciseById(draft, id)?.executionParameters.mode ?? "REPETITIONS"),
  );
}

/** Membre fixe de la boucle (la longueur du tour ne se calcule pas d'avance) : Répétitions ; en For time, Distance aussi. */
function fixedLoopMode(key: "FOR_TIME" | "AMRAP", mode: string): boolean {
  return mode === "REPETITIONS" || (key === "FOR_TIME" && mode === "DISTANCE");
}

/**
 * D-531 / RM-271 (Hermann, 19/11/2026) : « À l'échec » (Max) est refusé à un membre de la boucle d'un Circuit AMRAP qui compte plusieurs
 * membres en Tour (« le tour n'aurait plus de longueur définie »). Le buy-in reste libre ; le For time refuse déjà À l'échec à tous ses
 * membres (`stopTarget`, FT-6). Aucune donnée n'est modifiée : un membre déjà à l'échec garde sa valeur tant qu'on ne la change pas.
 */
export function amrapMaxRefused(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): boolean {
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || circuit.format?.key !== "AMRAP") return false;
  const roles = memberRoles(draft, circuit);
  const index = circuit.exercises.indexOf(exerciseId);
  return roles[index] === "TOUR" && roles.filter((role) => role === "TOUR").length > 1;
}

/**
 * Garde de suppression ou de sortie d'un membre (voir `isLastTourMember`, `isLastRepetitionsMember`, `isLastAmrapRepetitionsMember`). Réponse de
 * Hermann du 08/11/2026 (« Superset : dans la composition on limite à deux exercices aussi. ») : `MEMBER_MINIMUM` —
 * membre d'un Superset à deux (`exitBreaksMemberMinimum`).
 */
export type MemberRemovalBlock = "LAST_TOUR" | "LAST_REPETITIONS" | "AMRAP_LAST_REPETITIONS" | "MEMBER_MINIMUM";

export function memberRemovalBlock(draft: Pick<SessionDraft, "exercises">, layout: LayoutLike | undefined, exerciseId: string): MemberRemovalBlock | null {
  if (isLastTourMember(draft, layout, exerciseId)) return "LAST_TOUR";
  if (isLastRepetitionsMember(draft, layout, exerciseId)) return "LAST_REPETITIONS";
  if (isLastAmrapRepetitionsMember(draft, layout, exerciseId)) return "AMRAP_LAST_REPETITIONS";
  if (exitBreaksMemberMinimum(layout, exerciseId)) return "MEMBER_MINIMUM";
  return null;
}

/** Rôles proposés à un membre ; Buy-in et Buy-out indisponibles pour le dernier membre de la boucle. */
export function roleChoices(
  draft: Pick<SessionDraft, "exercises">,
  layout: LayoutLike | undefined,
  exerciseId: string,
): { readonly admitted: readonly CircuitRole[]; readonly available: readonly CircuitRole[]; readonly current: CircuitRole } | null {
  const circuit = circuitOf(layout, exerciseId);
  if (circuit === undefined || !circuitHasRoles(circuit) || circuit.format === undefined || circuit.format === null) return null;
  const roles = memberRoles(draft, circuit);
  const current = roles[circuit.exercises.indexOf(exerciseId)] ?? "TOUR";
  const admitted = admittedCircuitRoles(circuit.format.key);
  const lastTour = current === "TOUR" && roles.filter((role) => role === "TOUR").length === 1;
  return { admitted, available: lastTour ? ["TOUR"] : admitted, current };
}

/**
 * Nouveau Rôle d'un membre : réglage du membre remplacé, Exercice replacé dans sa zone (fin de la zone buy-in
 * ou buy-out, tête de la boucle). For time : un Exercice à l'échec passé en Buy-in ou Buy-out passe À l'objectif
 * (cible « à renseigner »). Rien ne change si le Rôle est refusé (dernier membre de la boucle) ou identique.
 */
export function setMemberRole(draft: SessionDraft, exerciseId: string, role: CircuitRole): SessionDraft {
  const layout = draft.structure;
  const choices = roleChoices(draft, layout, exerciseId);
  if (choices === null || choices.current === role || !choices.available.includes(role) || layout === undefined) return draft;
  const circuit = circuitOf(layout, exerciseId)!;
  const exercises = draft.exercises.map((exercise) => {
    if (exercise.id !== exerciseId || exercise.format === undefined || exercise.format === null) return exercise;
    const format = withCircuitRole(exercise.format, role);
    const parameters = exercise.executionParameters;
    const series = parameters.series;
    const toTarget = circuit.format?.key === "FOR_TIME" && role !== "TOUR";
    const retargeted =
      toTarget && series.kind === "UNIFORM" && series.target.kind === "FAILURE"
        ? { ...parameters, series: { ...series, target: unsetTarget() } }
        : toTarget && series.kind === "VARIABLE" && series.rows.some((row) => row.target.kind === "FAILURE")
          ? { ...parameters, series: { ...series, rows: series.rows.map((row) => (row.target.kind === "FAILURE" ? { ...row, target: unsetTarget() } : row)) } }
          : parameters;
    // FT-10 (14/11/2026) : arrivée dans la boucle d'un For time, séries ajustées au nombre de tours.
    // Correction 2, règle 5 : vers un bloc déjà occupé, nombre de séries du bloc ; vers un bloc vide, séries conservées. [Bloc
    // — remplacé le 14/11/2026, recette m2 et m3 : vers le buy-in ou le buy-out, séries toujours conservées (exercices indépendants).]
    // Recette du 14/11/2026 (m5 : « Il ne faut pas reprendre automatiquement la valeur de la dernière série ») : séries ajoutées à
    // renseigner. [Dernière valeur reprise (FT-10) — remplacé.]
    const adjusted = circuit.format?.key === "FOR_TIME" && role === "TOUR" ? seriesForRounds(retargeted, circuit.repeatCount, "unset") : retargeted;
    return { ...exercise, format, executionParameters: adjusted };
  });
  const roles = new Map(circuit.exercises.map((id, index) => [id, id === exerciseId ? role : circuitRoleOf(exerciseById(draft, id)?.format, index)]));
  const others = circuit.exercises.filter((id) => id !== exerciseId);
  const zone = (wanted: CircuitRole) => others.filter((id) => roles.get(id) === wanted);
  const ordered =
    role === "BUY_IN"
      ? [...zone("BUY_IN"), exerciseId, ...zone("TOUR"), ...zone("BUY_OUT")]
      : role === "BUY_OUT"
        ? [...zone("BUY_IN"), ...zone("TOUR"), ...zone("BUY_OUT"), exerciseId]
        : [...zone("BUY_IN"), exerciseId, ...zone("TOUR"), ...zone("BUY_OUT")];
  return { ...draft, exercises, structure: reorderCircuit(layout, circuit.id, ordered) };
}

function reorderCircuit<L extends LayoutLike>(layout: L, circuitId: string, ordered: readonly string[]): L {
  const visit = (circuit: StructureCircuit<string>): StructureCircuit<string> => (circuit.id === circuitId ? { ...circuit, exercises: ordered } : circuit);
  return {
    ...layout,
    elements: layout.elements.map((element) =>
      element.kind === "CIRCUIT"
        ? { ...element, circuit: visit(element.circuit) }
        : element.kind === "CYCLE"
          ? { ...element, cycle: { ...element.cycle, members: element.cycle.members.map((member) => (member.kind === "CIRCUIT" ? { ...member, circuit: visit(member.circuit) } : member)) } }
          : element,
    ),
  };
}
