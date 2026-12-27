/**
 * Version des écritures en base (règle permanente « Performance des listes et des chargements », décision de Hermann du
 * 27/12/2026, règle 4 : « Un retour au premier plan ne relit que si une écriture a eu lieu depuis la dernière lecture (numéro de
 * version ou événement de changement du service). »).
 *
 * Toute écriture passée par `ExpoDatabase` (base principale et registre des catalogues) incrémente la version, une fois
 * l'écriture terminée (après le `COMMIT` pour une transaction). Une lecture notée à la version V reste valable tant que la
 * version vaut V.
 *
 * `null` tant qu'aucune base suivie n'est ouverte (tests d'écran avec des doubles, tests SQLite qui n'activent pas le suivi) :
 * aucune lecture n'est alors gardée, chaque appelant relit comme avant. Classe D (choix technique, sans effet visible).
 */

let version = 0;
let tracked = false;

/** Active le suivi (ouverture d'une base suivie, ou test qui mesure le cache). */
export function trackDatabaseWrites(): void {
  tracked = true;
}

/** Une écriture vient de se terminer. */
export function noteDatabaseWrite(): void {
  version += 1;
}

/** Version courante, `null` sans suivi. */
export function databaseWriteVersion(): number | null {
  return tracked ? version : null;
}

/** Tests : revient à l'état sans suivi. */
export function resetDatabaseWriteTrackingForTests(): void {
  tracked = false;
  version = 0;
}

/**
 * Lecture gardée jusqu'à la prochaine écriture : même résultat (même référence) tant que la version n'a pas changé, lecture
 * partagée si elle est déjà en cours. Une lecture en échec n'est pas gardée. Sans suivi, `read` est appelé à chaque fois.
 */
export class ReadUntilWrite<T> {
  private entry: { readonly version: number; readonly value: Promise<T> } | null = null;

  get(read: () => Promise<T>): Promise<T> {
    const current = databaseWriteVersion();
    if (current === null) return read();
    if (this.entry !== null && this.entry.version === current) return this.entry.value;
    const value = read();
    const entry = { version: current, value };
    this.entry = entry;
    value.catch(() => {
      if (this.entry === entry) this.entry = null;
    });
    return value;
  }
}
