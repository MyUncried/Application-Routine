import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { MOVEMENT_EDIT_MODE_PARAM, MovementScreen } from "@/features/activities/MovementScreen";
import { useTitleCappedSheetDetent } from "@/shared/ui/nativeSheet";

/** Route « Mouvement » (PRE-8, CE-MVT-01) : fiche, création et modification d'un Mouvement, écran de pile racine. */
export default function MovementRoute() {
  // Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des mouvements : Créer un mouvement ») ;
  // Hermann, 04/11/2026 : « catalogue des mouvements, appuyer sur la photo ouvre la fiche des mouvements en modification, elle doit être ouverte sous forme de modale iOS » : feuille native (`app/_layout.tsx`) à pleine hauteur de feuille, plafonnée sous le titre de l'écran, dans tous
  // les cas (création, modification, consultation, ajout d'un niveau).
  const capped = useTitleCappedSheetDetent(null);
  // D-729 (Hermann, 29/12/2026) : création et modification d'une fiche ouverte depuis le catalogue des mouvements — feuille montée
  // tout en haut (fine bande du catalogue visible), fermeture par glissement conservée. Création : ni fiche, ni variante, ni contexte
  // (Composition, Exercice libre) ; modification : `mode=edit` ; ajout d'un niveau depuis une carte du catalogue (Hermann, 29/12/2026 :
  // « Oui ») — `variantOf` sans `returnDepth`, que porte l'ajout ouvert depuis une fiche. Les autres ouvertures gardent la feuille
  // plafonnée sous le titre.
  // [Plafonnée sous le titre de l'écran dans tous les cas — remplacé pour ces deux ouvertures.]
  const params = useLocalSearchParams<{ movementId?: string; variantOf?: string; mode?: string; context?: string; returnDepth?: string }>();
  const fromCatalogue =
    params.mode === MOVEMENT_EDIT_MODE_PARAM ||
    (!params.movementId && !params.context && (!params.variantOf || !params.returnDepth));
  const detent = fromCatalogue ? 1 : capped;
  // Fiche d'un mouvement choisi, posée sur la création : le geste fermerait les deux ; seul son bouton Retour la retire.
  const [isCovered, setIsCovered] = useState(false);
  return (
    <>
      <Stack.Screen options={{ sheetAllowedDetents: [detent], gestureEnabled: !isCovered }} />
      <MovementScreen inSheet onCoveredChange={setIsCovered} />
    </>
  );
}
