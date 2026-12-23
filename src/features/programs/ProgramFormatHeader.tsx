import { Image, type ImageProps } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import type { ProgramFormat } from "@/domain/programs/programFormats";
import { strings } from "@/shared/i18n";
import { ModalCancelAction, ModalValidateAction } from "@/shared/ui/ModalHeaderActions";

import { formatName, formatPhoto, useProfileSilhouette } from "./ProgramNewScreen";

const t = strings.programs.newProgram;
const HEIGHT = 150;

/**
 * D-704 : carte de création « coiffée de la photo du format avec son nom en blanc, croix à gauche et coche à droite sur la photo »
 * (Figma PROG 13i `14870:27072`, 13j `14870:27337`) : photo de 150 points, dégradé vers le noir (55 %), titre Inter Bold 22 blanc,
 * [cercles blancs de 34 points — remplacés]. Hermann, 19/12/2026 : la croix revient aux formats.
 * Hermann, 20/12/2026 (« Les boutons annuler et valider des modales de programme ne sont pas standards ») : croix et coche
 * standard (`ModalCancelAction`, `ModalValidateAction`), à la même place sur la photo.
 */
/**
 * `canValidate` : Hermann, 20/12/2026 (« la coche doit être grisée tant qu'on n'a pas donné un nom au programme »).
 * D-702 (Hermann, 22/12/2026, « Présentation de la modale Repos ») : même en-tête pour la modale Repos — photo et titre fournis
 * (`photo`, `title`), noms accessibles et identifiants de test propres ; la carte de création est inchangée.
 */
type HeaderActions = {
  readonly onCancel: () => void;
  readonly onValidate: () => void;
  readonly canValidate: boolean;
  readonly cancelLabel?: string;
  readonly validateLabel?: string;
  readonly testIDPrefix?: string;
};
type HeaderContent = { readonly format: ProgramFormat } | { readonly format?: undefined; readonly title: string; readonly photo: ImageProps["source"] };
export function ProgramFormatHeader(props: HeaderContent & HeaderActions) {
  if (props.format === undefined) return <PhotoHeader {...props} />;
  return <FormatPhotoHeader {...props} format={props.format} />;
}

/** Photo du format selon la silhouette du profil (D-704). */
function FormatPhotoHeader({ format, ...actions }: { readonly format: ProgramFormat } & HeaderActions) {
  const silhouette = useProfileSilhouette();
  return <PhotoHeader {...actions} title={formatName(format)} photo={formatPhoto(format, silhouette)} />;
}

function PhotoHeader({ title, photo, onCancel, onValidate, canValidate, cancelLabel = t.cardCancel, validateLabel = t.cardValidate, testIDPrefix = "program-format-header" }: { readonly title: string; readonly photo: ImageProps["source"] } & HeaderActions) {
  return (
    <View style={styles.header} testID={testIDPrefix}>
      <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} testID={`${testIDPrefix}-photo`} />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="program-format-shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#program-format-shade)" />
      </Svg>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header" testID={`${testIDPrefix}-title`}>
        {title}
      </Text>
      <ModalCancelAction onPress={onCancel} accessibilityLabel={cancelLabel} style={[styles.action, styles.left]} testID={`${testIDPrefix}-cancel`} />
      <ModalValidateAction onPress={onValidate} enabled={canValidate} accessibilityLabel={validateLabel} style={[styles.action, styles.right]} testID={`${testIDPrefix}-validate`} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: HEIGHT, overflow: "hidden" },
  title: { position: "absolute", left: 20, right: 20, bottom: 16, fontFamily: "Inter_700Bold", fontWeight: "700", fontSize: 22, color: "#FFFFFF" },
  action: { position: "absolute", top: 12 },
  left: { left: 12 },
  right: { right: 12 },
});
