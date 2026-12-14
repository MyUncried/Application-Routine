import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";

import { pendingPlanningSheet, releasePlanningSheet } from "@/features/planning/planningSheetRelay";
import { PlanningSelection } from "@/features/planning/PlanningSelection";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { useTitleCappedSheetDetent } from "@/shared/ui/nativeSheet";

/**
 * « Catalogue des séances » ouvert par « Changer » (CE-UI-04) — feuille native iOS posée sur « Planifier » (recette du
 * 17/11/2026, Hermann : « Ouvrir l'écran de catalogue des séances par une modale iOS », option « Feuilles iOS »).
 */
export default function PlanningSelectionRoute() {
  const router = useRouter();
  const detent = useTitleCappedSheetDetent(null);
  const [request] = useState(() => pendingPlanningSheet("selection"));
  const { state: catalogue, reload } = useSessionCatalogue();
  useEffect(() => {
    if (request === null && router.canGoBack()) router.back();
    return () => releasePlanningSheet();
  }, [request, router]);
  // Recette du 14/12/2026 (constat f) : séances transmises par le formulaire — affichées dès la première image, sans lecture pendant
  // l'ouverture de la feuille (la liste ne se construit plus sous les yeux). Sans elles : lecture du catalogue, comme avant.
  const preloaded = request?.sessions;
  useEffect(() => {
    if (preloaded === undefined) reload();
  }, [reload, preloaded]);
  const sessions = useMemo(
    () => preloaded ?? (catalogue.status === "ready" ? catalogue.sessions.filter((projection) => projection.status === "ACTIVE") : []),
    [catalogue, preloaded],
  );
  if (request === null) return null;
  return (
    <>
      {/* Recette du 14/12/2026 (capture de Hermann, 02:23) : le détent posé dans les options de route (`titleCappedSheetOptions`) n'était
          pas appliqué — feuille sur toute la hauteur, sous la barre d'état. Retour au détent posé par l'écran, comme toutes les feuilles
          de l'app. [Détent dans les options de route (constats e, f du même jour) — remplacé.] */}
      <Stack.Screen options={{ sheetAllowedDetents: [detent] }} />
      <PlanningSelection
        sessions={sessions}
        loading={preloaded === undefined && catalogue.status === "loading"}
        failed={preloaded === undefined && catalogue.status === "error"}
        initial={request.initial}
        onCancel={() => router.back()}
        onValidate={(selected) => {
          request.onValidate(selected);
          router.back();
        }}
      />
    </>
  );
}
