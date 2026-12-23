/**
 * D-631 (Hermann, 04/12/2026, « Option complète » : étape 4 du lot « Format objet ») — **Formats posés dans un Circuit**.
 *
 * Règles (registre ch. 07, D-631) :
 * - un format posé dans la Composition est un objet de la séance (type Format : nom du modèle, modification en place) ; un Circuit
 *   peut contenir un ou plusieurs formats (D-626, D-628) ;
 * - **un circuit ne contient jamais un autre circuit**, règle générale pour tous les formats, décidée d'après la nature du format
 *   posé et jamais d'après son nom : un format à **un seul mouvement** est un exercice formaté et entre ; un format à **plusieurs
 *   mouvements** qui est un circuit standard (sans format d'exécution propre) n'entre pas ; un format à identité propre (porteur
 *   d'un format d'exécution) entre comme objet Format.
 *
 * Représentation dans la disposition actuelle (choix technique, classe D) : le Circuit garde dans `exercises` une **ancre** par
 * Format (son premier mouvement, à la place de la carte), et porte dans `formats` la carte complète (`StructureNestedFormat`) : la
 * carte de format de la Composition (Circuit porteur, ou Circuit d'origine format) avec tous ses mouvements. Les rangs du Circuit
 * restent ceux des cartes affichées (un Format compte pour un, comme dans le modèle cible), et la conversion vers le modèle à
 * Formats (`formatObjectConversion.ts`) en fait un membre `FORMAT` du circuit.
 *
 * Fonctions pures.
 */

import type { StructureCircuit, StructureNestedFormat } from "./structure";

/** Identité d'un membre : l'identifiant lui-même (disposition), sinon son `id` (exercices). */
export function memberKeyOf(member: unknown): string {
  return typeof member === "string" ? member : (member as { readonly id: string }).id;
}

/** Carte de format portée par un Circuit, comme Circuit autonome (carte posée au niveau Séance ou Cycle). */
export function nestedFormatAsCircuit<E>(nested: StructureNestedFormat<E>): StructureCircuit<E> {
  return { ...nested };
}

/** Carte de format autonome → Format posé dans un Circuit (sans repos entre les tours : sans effet sur une carte). */
export function circuitAsNestedFormat<E>(circuit: StructureCircuit<E>): StructureNestedFormat<E> {
  const { formats: _formats, recoverySeconds: _recovery, ...nested } = circuit;
  return nested;
}

/** Format dont `member` est l'ancre dans `circuit`, sinon `null`. */
export function nestedFormatAnchoredBy<E>(circuit: Pick<StructureCircuit<E>, "formats">, member: E): StructureNestedFormat<E> | null {
  const key = memberKeyOf(member);
  return circuit.formats?.find((nested) => nested.exercises[0] !== undefined && memberKeyOf(nested.exercises[0]) === key) ?? null;
}

/** Format d'identifiant `id` porté par `circuit`, sinon `null`. */
export function nestedFormatById<E>(circuit: Pick<StructureCircuit<E>, "formats">, id: string): StructureNestedFormat<E> | null {
  return circuit.formats?.find((nested) => nested.id === id) ?? null;
}

/** Membres d'un Circuit dans l'ordre : exercices et Formats (à la place de leur ancre). */
export type CircuitMemberView<E> = { readonly kind: "EXERCISE"; readonly exercise: E } | { readonly kind: "FORMAT"; readonly format: StructureNestedFormat<E> };

export function circuitMemberViews<E>(circuit: StructureCircuit<E>): readonly CircuitMemberView<E>[] {
  return circuit.exercises.map((exercise): CircuitMemberView<E> => {
    const nested = nestedFormatAnchoredBy(circuit, exercise);
    return nested === null ? { kind: "EXERCISE", exercise } : { kind: "FORMAT", format: nested };
  });
}

/** Tous les exercices d'un Circuit, mouvements de ses Formats compris (l'ancre remplacée par les mouvements du Format). */
export function circuitAllExercises<E>(circuit: StructureCircuit<E>): readonly E[] {
  if (circuit.formats === undefined || circuit.formats.length === 0) return circuit.exercises;
  return circuitMemberViews(circuit).flatMap((member) => (member.kind === "EXERCISE" ? [member.exercise] : member.format.exercises));
}

/** Mouvements des Formats d'un Circuit autres que leur ancre (présents seulement dans `formats`). */
export function nestedOnlyExercises<E>(circuit: Pick<StructureCircuit<E>, "formats" | "exercises">): readonly E[] {
  return (circuit.formats ?? []).flatMap((nested) => nested.exercises.slice(1));
}

/** `circuit` avec ses exercices et ceux de ses Formats transformés par `map` (même ordre) ; `null` retire le membre. */
export function mapCircuitMembers<E, F>(circuit: StructureCircuit<E>, map: (exercise: E) => F | null): StructureCircuit<F> {
  const mapAll = (exercises: readonly E[]) => exercises.flatMap((exercise) => {
    const mapped = map(exercise);
    return mapped === null ? [] : [mapped];
  });
  const { formats, ...rest } = circuit;
  const mapped: StructureCircuit<F> = { ...rest, exercises: mapAll(circuit.exercises) };
  if (formats === undefined) return mapped;
  return settleNestedFormats({ ...mapped, formats: formats.map((nested) => ({ ...nested, exercises: mapAll(nested.exercises) })) });
}

/**
 * Formats d'un Circuit rendus cohérents : un Format dont l'ancre n'est plus dans le Circuit, ou sans mouvement, est retiré ; le champ
 * disparaît quand il n'en reste aucun. Même référence si rien ne change.
 */
export function settleNestedFormats<E>(circuit: StructureCircuit<E>): StructureCircuit<E> {
  const formats = circuit.formats;
  if (formats === undefined) return circuit;
  const keys = new Set(circuit.exercises.map(memberKeyOf));
  const kept = formats.filter((nested) => nested.exercises.length > 0 && keys.has(memberKeyOf(nested.exercises[0])));
  if (kept.length === formats.length && kept.length > 0) return circuit;
  if (kept.length === 0) {
    const { formats: _formats, ...rest } = circuit;
    return rest;
  }
  return { ...circuit, formats: kept };
}

/**
 * Circuits de `circuits` suivis des cartes de format posées dans chacun (comme Circuits autonomes) : lecture par identifiant d'une
 * carte où qu'elle soit (réédition en place), et contrôle de chaque carte avec ses propres règles (validité).
 */
export function withNestedFormatCircuits<E>(circuits: readonly StructureCircuit<E>[]): readonly StructureCircuit<E>[] {
  const nested = circuits.flatMap((circuit) => (circuit.formats ?? []).map((format: StructureNestedFormat<E>) => nestedFormatAsCircuit(format)));
  return nested.length === 0 ? circuits : [...circuits, ...nested];
}

/**
 * `circuit` dont la carte de format `id` (posée dans ce Circuit) est remplacée par `replace(carte)` : son ancre suit le premier
 * mouvement de la carte remplacée ; une carte rendue vide (`null` ou sans mouvement) est retirée avec son ancre. Même référence si
 * le Circuit ne porte pas cette carte.
 */
export function replaceNestedFormat<E>(circuit: StructureCircuit<E>, id: string, replace: (card: StructureCircuit<E>) => StructureCircuit<E> | null): StructureCircuit<E> {
  const nested = nestedFormatById(circuit, id);
  if (nested === null) return circuit;
  const next = replace(nestedFormatAsCircuit(nested as StructureNestedFormat<E>));
  const anchorKey = memberKeyOf(nested.exercises[0]);
  const newAnchor = next === null ? undefined : next.exercises[0];
  const exercises = circuit.exercises.flatMap((member) => (memberKeyOf(member) !== anchorKey ? [member] : newAnchor === undefined ? [] : [newAnchor]));
  const formats = (circuit.formats ?? []).flatMap((item: StructureNestedFormat<E>) =>
    item.id !== id ? [item] : next === null || next.exercises.length === 0 ? [] : [circuitAsNestedFormat(next)],
  );
  return settleNestedFormats({ ...circuit, exercises, formats });
}

/**
 * D-631 (Hermann, 04/12/2026, branche docs/planification-grille-creneaux) : « Circuit à séries alternées : exercice libre uniquement, et
 * uniquement des exercices libres (aucun mélange avec un format) ». Décidé d'après la nature de l'objet posé (exercice libre ou format),
 * jamais d'après le nom du format. Vise le Circuit posé par l'utilisateur ; l'alternance interne d'une carte de format (Superset, EMOM
 * « En alternance »…) est un réglage du format, inchangé. Remplace l'admission d'un exercice EMOM formaté dans un circuit alterné
 * (D-626, § 6.1 du document Formats). [Matrice § 6.1 : EMOM admis en séries alternées — remplacé le 04/12/2026 pour le Circuit.]
 */
export function alternatedCircuitRefusesFormats(circuit: Pick<StructureCircuit<unknown>, "originModel" | "format">, nature: StructureCircuit<unknown>["nature"]): boolean {
  return nature === "SERIES" && (circuit.originModel ?? null) === null && (circuit.format ?? null) === null;
}
