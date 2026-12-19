import { useLocalSearchParams } from "expo-router";

import { isProgramFormat } from "@/domain/programs/programFormats";
import { ProgramSheetScreen } from "@/features/programs/ProgramSheetScreen";

/**
 * Créer ou configurer un programme (CE-PROG-02-C, D-633) — écran plein écran au-dessus du catalogue des programmes (lot 3 des
 * programmes). [Feuille native iOS, même mécanisme que la planification (CE-PROG-02, D-548) — remplacée.] Paramètre : `programId`
 * (configuration) ; aucun : création. [`duplicateOf` (copie, décision de Hermann du 21/11/2026) — remplacé par D-696 (13/12/2026) :
 * feuille « Dupliquer le programme » du catalogue.] D-704 : `format` (FREE, DELOAD) — création ouverte depuis la page « Nouveau programme ».
 */
export default function ProgramSheetRoute() {
  const params = useLocalSearchParams<{ programId?: string; format?: string }>();
  const pick = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : undefined);
  const programId = pick(params.programId);
  const format = isProgramFormat(params.format) ? params.format : undefined;
  return <ProgramSheetScreen params={programId !== undefined ? { programId } : format !== undefined ? { format } : {}} />;
}
