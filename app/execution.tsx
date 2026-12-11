import { useLocalSearchParams } from "expo-router";

import { ExecutionScreen } from "@/features/execution/ExecutionScreen";
import { parsePain } from "@/features/execution/beforeSession";
import { parseChain, parseOrigin } from "@/features/execution/executionChain";

/**
 * PRE-10.3 — écran d'Exécution d'une Séance (CE-EXEC-SESSION-01), ouvert par « Démarrer » d'une carte du
 * Catalogue des séances (`sessionId`) ou par la reprise d'une Exécution interrompue (sans paramètre : l'écran
 * affiche l'Exécution active du service). Plein écran, sans navigation principale ni geste de retour.
 *
 * D-534 (19/11/2026) : « Démarrer » d'une routine à plusieurs séances ajoute la chaîne (`chain` : séances dans l'ordre,
 * `rank` : rang courant) ; la fin d'une séance remplace l'écran par la suivante. La clé remonte l'écran à chaque séance.
 */
export default function ExecutionRoute() {
  const { sessionId, chain, rank, routineId, occurrence, occurrenceRank, occurrenceDate, pain } = useLocalSearchParams<{
    sessionId?: string;
    chain?: string;
    rank?: string;
    routineId?: string;
    occurrence?: string;
    occurrenceRank?: string;
    occurrenceDate?: string;
    pain?: string;
  }>();
  const id = typeof sessionId === "string" && sessionId.length > 0 ? sessionId : null;
  const parsed = parseChain(id, chain, rank);
  // Recette du 19/11/2026 au soir : la séance lancée depuis une occurrence de routine y est rattachée (statut de l'occurrence).
  const origin = id === null ? null : parseOrigin(routineId, occurrence, occurrenceRank, occurrenceDate);
  // D-577 point 4 : douleur de la première séance, transmise aux séances suivantes du parcours.
  return <ExecutionScreen key={`${id ?? ""}|${parsed?.rank ?? 0}`} sessionId={id} chain={parsed} origin={origin} chainPain={parsed === null ? null : parsePain(pain)} />;
}
