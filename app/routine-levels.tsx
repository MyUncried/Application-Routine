import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { useProgramService } from "@/features/programs/ProgramServiceContext";
import { requestLevelTrigger } from "@/features/programs/LevelTriggerSheet";
import { RoutineLevelsSheet } from "@/features/programs/RoutineLevelsSheet";
import { useTitleCappedSheetDetent } from "@/shared/ui/nativeSheet";

/** Paliers d'une routine (lot 5, étape 5C ; Figma PROG 14) — feuille native ouverte depuis la planification et la carte de routine. */
export default function RoutineLevelsRoute() {
  const router = useRouter();
  const service = useProgramService();
  const detent = useTitleCappedSheetDetent(null);
  const { routineId } = useLocalSearchParams<{ routineId?: string }>();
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
        onChooseTrigger={(request) => {
          requestLevelTrigger(request);
          router.push("/routine-levels-trigger");
        }}
      />
    </>
  );
}
