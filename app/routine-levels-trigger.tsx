import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { LevelTriggerSheet, pendingLevelTrigger, releaseLevelTrigger } from "@/features/programs/LevelTriggerSheet";

/** « Paliers déclenchés » (recette du 15/12/2026, constat d) — feuille native posée sur l'écran Paliers ; ✕ ferme sans rien changer. */
export default function RoutineLevelsTriggerRoute() {
  const router = useRouter();
  const [request] = useState(() => pendingLevelTrigger());
  useEffect(() => {
    if (request === null && router.canGoBack()) router.back();
    return () => releaseLevelTrigger();
  }, [request, router]);
  if (request === null) return null;
  return (
    <LevelTriggerSheet
      choices={request.choices}
      selected={request.selected}
      onCancel={() => router.back()}
      onChoose={(nature) => {
        request.onChoose(nature);
        router.back();
      }}
    />
  );
}
