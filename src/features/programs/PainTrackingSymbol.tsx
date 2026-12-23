import { View } from "react-native";

import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";

/**
 * Suivi de la douleur (Hermann, 20/12/2026 ; DSF-PROGRAMMES, complément du 20/12/2026 ; composant DSF `icon/suivi-douleur`
 * `15429:3470`) : pansement à traits fins dans un cercle gris translucide sans contour, non touchable, 20 pt (lignes, en-têtes) ou
 * 22 pt (titres), juste après le libellé ou le nom qu'il qualifie. `announced` : « Suivi de la douleur activé » pour VoiceOver
 * (cartes, en-têtes) ; sinon décoratif (à côté du libellé « Suivi de la douleur »).
 */
export function PainTrackingSymbol({ size, announced = false, testID }: { readonly size: 20 | 22; readonly announced?: boolean; readonly testID: string }) {
  return (
    <View
      pointerEvents="none"
      accessible={announced}
      importantForAccessibility={announced ? "yes" : "no-hide-descendants"}
      accessibilityElementsHidden={!announced}
      {...(announced ? { accessibilityRole: "image" as const, accessibilityLabel: strings.programs.painSymbol.active } : {})}
      testID={testID}
    >
      <KodjoIcon name="pain-tracking" size={size} testID={`${testID}-icon`} />
    </View>
  );
}
