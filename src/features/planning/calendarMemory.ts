/**
 * Décision de Hermann du 27/12/2026 (classe B). Question : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet,
 * sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite […] Je lance cette correction pour les
 * Routines, l'Historique, l'Agenda et le Plan ? » ; réponse : « oui ».
 *
 * Affichage complet déjà calculé par un onglet du Calendrier (Routines, Historique, Agenda, Plan), gardé pour une clé : version des
 * écritures à laquelle les données ont été lues, jour, puis paramètres de l'onglet (semaine, fenêtre de dates). Un onglet remonté
 * avec la même clé démarre sur cet affichage dès le premier rendu, puis relit comme avant (même relecture au focus). Une écriture
 * change la version, le changement de jour change le jour : la clé ne correspond plus, l'onglet charge comme avant.
 *
 * Portée : un service de planification (`owner`, `WeakMap`) ; capacité bornée par mémoire (les entrées les plus anciennement utilisées
 * sont retirées). Sans version des écritures (`null` : tests avec des doubles) : rien n'est gardé. Règle permanente « Performance des
 * listes et des chargements », règle 4 (« Chaque cache a une portée et une capacité définies »).
 */
export class DisplayMemory<T> {
  private readonly entries = new Map<string, T>();

  constructor(private readonly capacity: number) {}

  get(key: string | null): T | undefined {
    if (key === null) return undefined;
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  set(key: string | null, value: T): void {
    if (key === null) return;
    this.entries.delete(key);
    this.entries.set(key, value);
    while (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next();
      if (oldest.done === true) break;
      this.entries.delete(oldest.value);
    }
  }
}

const owners = new WeakMap<object, Map<string, DisplayMemory<unknown>>>();

/** Mémoire `name` de `owner` (créée à la première demande). */
export function displayMemory<T>(owner: object, name: string, capacity: number): DisplayMemory<T> {
  let byName = owners.get(owner);
  if (byName === undefined) {
    byName = new Map();
    owners.set(owner, byName);
  }
  let memory = byName.get(name);
  if (memory === undefined) {
    memory = new DisplayMemory<T>(capacity) as DisplayMemory<unknown>;
    byName.set(name, memory);
  }
  return memory as DisplayMemory<T>;
}

/** Clé d'un affichage : `null` sans version des écritures (rien n'est gardé). */
export function displayKey(version: string | null | undefined, ...parts: readonly string[]): string | null {
  return version === null || version === undefined ? null : [version, ...parts].join("|");
}

/** Version courante des écritures du service de planification (`null` : sans version, ou double de test qui ne la fournit pas). */
export function writeVersionOf(planning: { readonly writeVersionKey?: () => string | null }): string | null {
  return typeof planning.writeVersionKey === "function" ? planning.writeVersionKey() : null;
}
