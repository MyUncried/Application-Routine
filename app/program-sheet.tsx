import { useLocalSearchParams } from "expo-router";

import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";

/**
 * Créer ou configurer un programme (CE-PROG-02-C, D-633) — écran plein écran au-dessus du catalogue des programmes (lot 3 des
 * programmes). [Feuille native iOS, même mécanisme que la planification (CE-PROG-02, D-548) — remplacée.] Paramètres : `programId` (configuration), `duplicateOf` (copie, décision de Hermann du
 * 21/11/2026) ; aucun : création.
 */
export default function ProgramSheetRoute() {
  const params = useLocalSearchParams<{ programId?: string; duplicateOf?: string }>();
  const pick = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : undefined);
  const programId = pick(params.programId);
  const duplicateOf = pick(params.duplicateOf);
  return <ProgramSheetScreen params={{ ...(programId !== undefined ? { programId } : {}), ...(duplicateOf !== undefined ? { duplicateOf } : {}) }} />;
}
