/**
 * Spike Distance / GPS (Issue #465) — journal de diagnostic en mémoire, SANS coordonnées : métriques, événements et instants
 * seulement. Borné ; exportable en texte par le diagnostic. Aucune écriture sur disque, aucun envoi réseau.
 */
export type JournalEntry = {
  readonly atMs: number;
  readonly kind: string;
  readonly detail: Readonly<Record<string, string | number | boolean | null>>;
};

const MAX_ENTRIES = 3000;

export class SpikeJournal {
  private readonly entriesList: JournalEntry[] = [];
  private dropped = 0;
  private readonly listeners = new Set<() => void>();

  add(atMs: number, kind: string, detail: JournalEntry["detail"] = {}): void {
    this.entriesList.push({ atMs, kind, detail });
    if (this.entriesList.length > MAX_ENTRIES) {
      this.entriesList.shift();
      this.dropped += 1;
    }
    for (const listener of [...this.listeners]) listener();
  }

  entries(): readonly JournalEntry[] {
    return this.entriesList;
  }

  droppedCount(): number {
    return this.dropped;
  }

  clear(): void {
    this.entriesList.length = 0;
    this.dropped = 0;
    for (const listener of [...this.listeners]) listener();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Texte exportable : une ligne par entrée, instants en ISO, aucune coordonnée (le journal n'en reçoit jamais). */
  toText(header: readonly string[] = []): string {
    const lines = [...header];
    if (this.dropped > 0) lines.push(`DROPPED count=${this.dropped}`);
    for (const entry of this.entriesList) {
      const detail = Object.entries(entry.detail)
        .map(([key, value]) => `${key}=${value === null ? "-" : String(value)}`)
        .join(" ");
      lines.push(`${new Date(entry.atMs).toISOString()} ${entry.kind}${detail === "" ? "" : ` ${detail}`}`);
    }
    return lines.join("\n");
  }
}
