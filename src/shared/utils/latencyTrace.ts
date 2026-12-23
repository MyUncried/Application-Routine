/**
 * Mission PERFORMANCE-LATENCES (recette iPhone du 08/12/2026, Hermann : « latences entre le moment où on appuie sur un bouton et
 * le moment où l'action se déroule ») — traces horodatées dans la console de Metro, pour mesurer sur l'iPhone ce que Jest ne
 * mesure pas (montage natif, mise en page, version de développement) : appui, début et fin de lecture, premier rendu avec les
 * données, début du défilement.
 *
 * DÉSACTIVÉES par défaut : aucune trace, aucun effet. Pour les activer, démarrer Metro avec
 * `EXPO_PUBLIC_KODJO_TRACE_LATENCES=1` (variable lue à la construction du paquet JavaScript), puis lire les lignes `[latence]`
 * de la console de Metro. Chaque ligne donne l'instant (ms depuis le lancement du moteur JavaScript) et l'écart depuis le
 * dernier appui tracé.
 */
export const LATENCY_TRACE_ENABLED = process.env.EXPO_PUBLIC_KODJO_TRACE_LATENCES === "1";

let lastPress: number | null = null;

/** Trace un événement ; `press` : instant de référence des événements suivants (appui de l'utilisateur). */
export function traceLatency(event: string, options: { readonly press?: boolean } = {}): void {
  if (!LATENCY_TRACE_ENABLED) return;
  const now = performance.now();
  if (options.press === true) lastPress = now;
  const since = lastPress === null ? "" : ` (+${Math.round(now - lastPress)} ms depuis l'appui)`;
  console.log(`[latence] ${Math.round(now)} ms ${event}${since}`);
}
