import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { ProgramAttachSheet } from "@/features/programs/ProgramAttachSheet";
import { useProgramService } from "@/features/programs/ProgramServiceContext";
import { pendingProgramSheet, releaseProgramSheet } from "@/features/programs/programSheetRelay";

/**
 * « Rattacher des routines existantes » (D-549 ; recette du 23/11/2026, p4-rattacher) — feuille native posée sur la modale du
 * programme, comme « Filtrer par routine » sur l'Agenda.
 */
export default function ProgramAttachRoute() {
  const router = useRouter();
  const service = useProgramService();
  const [request] = useState(() => pendingProgramSheet("attach"));
  useEffect(() => {
    if (request === null && router.canGoBack()) router.back();
    return () => releaseProgramSheet();
  }, [request, router]);
  if (request === null) return null;
  return (
    <>
      {/* Recette du 14/12/2026 (constats e, f) : détent posé par les options de route (`titleCappedSheetOptions`, app/_layout.tsx). */}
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
