import { GpsDiagnosticScreen } from "@/features/diagnostics/GpsDiagnosticScreen";

/**
 * Route technique du spike Distance / GPS (Issue #465) : lien `routine-gps://diagnostic-gps` de la variante « Routine GPS ».
 * Présente dans tous les bundles (routage par fichiers) mais inerte hors variante (écran « indisponible »).
 */
export default function GpsDiagnosticRoute() {
  return <GpsDiagnosticScreen />;
}
