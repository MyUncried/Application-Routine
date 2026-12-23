import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { ProgramAttachSheet } from "@/features/programs/ProgramAttachSheet";
import { useProgramService } from "@/features/programs/ProgramServiceContext";
import { pendingProgramSheet, releaseProgramSheet } from "@/features/programs/programSheetRelay";
import { useTitleCappedSheetDetent } from "@/shared/ui/nativeSheet";

/**
 * « Rattacher des routines existantes » (D-549 ; recette du 23/11/2026, p4-rattacher) — feuille native posée sur la modale du
 * programme, comme « Filtrer par routine » sur l'Agenda.
 */
export default function ProgramAttachRoute() {
  const router = useRouter();
  const service = useProgramService();
  const detent = useTitleCappedSheetDetent(null);
  const [request] = useState(() => pendingProgramSheet("attach"));
  useEffect(() => {
    if (request === null && router.canGoBack()) router.back();
    return () => releaseProgramSheet();
  }, [request, router]);
  if (request === null) return null;
  return (
    <>
      {/* Recette du 14/12/2026 (capture de Hermann, 02:23) : le détent posé dans les options de route (`titleCappedSheetOptions`) n'était
          pas appliqué — feuille sur toute la hauteur, sous la barre d'état. Retour au détent posé par l'écran, comme toutes les feuilles
          de l'app. [Détent dans les options de route (constats e, f du même jour) — remplacé.] */}
      <Stack.Screen options={{ sheetAllowedDetents: [detent] }} />
      <ProgramAttachSheet
        service={service}
        request={request}
        onClose={() => router.back()}
        // Contre-recette du 23/11/2026 (c) : la date d'une carte ouvre la planification en modification, comme le Journal.
        onEditRoutine={(routineId) => router.push({ pathname: "/planning", params: { routineId } })}
      />
    </>
  );
}
