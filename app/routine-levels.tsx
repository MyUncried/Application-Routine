import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { useProgramService } from "@/features/programs/ProgramServiceContext";
import { RoutineLevelsSheet } from "@/features/programs/RoutineLevelsSheet";
import { useTitleCappedSheetDetent } from "@/shared/ui/nativeSheet";

/** Paliers d'une routine (lot 5, étape 5C ; Figma PROG 14) — feuille native ouverte depuis la planification et la carte de routine. */
export default function RoutineLevelsRoute() {
  const router = useRouter();
  const service = useProgramService();
  const detent = useTitleCappedSheetDetent(null);
  // D-727 (29/12/2026) : `create=1` — « Ajouter des paliers » de la carte de la routine ouvre « Choisir les paramètres ».
  const { routineId, consultation, create } = useLocalSearchParams<{ routineId?: string; consultation?: string; create?: string }>();
  const levels = service.routineLevels;
  if (levels === null || typeof routineId !== "string") return null;
  return (
    <>
      <Stack.Screen options={{ sheetAllowedDetents: [detent] }} />
      <RoutineLevelsSheet
        service={levels}
        routineId={routineId}
        today={service.today()}
        now={() => service.currentStamp()}
        newId={() => service.nextId()}
        onClose={() => router.back()}
        consultation={consultation === "1"}
        create={create === "1"}
      />
    </>
  );
}
