import { GlassView } from "expo-glass-effect";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

import { FadeOnKeyChange, useTabScreenArriving } from "@/shared/ui/Fade";
import { MOTION_ZONE_MS } from "@/shared/ui/motion";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { liquidGlassAvailable } from "@/shared/ui/liquidGlass";
import { colors, dimensions, minTouchTarget } from "@/shared/ui/tokens";

/**
 * Bouton rond d'en-tête en verre natif d'iOS 26 — Hermann, 28/12/2026 (vidéo d'un iPhone sous iOS 26) : « Reproduit cette animation
 * pour le bouton de la croix, du retour et de la coche en haut des différents écrans, des modales et des fenêtres ».
 *
 * Primitive native : `GlassView` d'`expo-glass-effect` (déjà dans la build) avec `isInteractive` — c'est l'effet d'appui du verre
 * d'iOS 26 lui-même (le rond grossit légèrement et un reflet traverse le verre pendant l'appui, puis il revient à sa taille), joué
 * par le système, sans imitation Reanimated. Le verre est teinté de la couleur du rond (`glassTint`) et posé dans le rond, qui
 * garde son fond, son liseré et son ombre : au repos, taille, couleur et icône sont inchangées. L'appui ne retarde pas l'action
 * (`onPress` du `Pressable`, l'animation native n'attend rien). Désactivé : verre non interactif.
 *
 * Changement d'icône d'un même bouton (croix ↔ retour) : fondu standard (`FadeOnKeyChange`, `MOTION_FADE_MS`), aucun fondu au
 * premier affichage ; le flou de l'icône des boutons système n'est pas offert par la primitive pour une icône dessinée (SVG).
 *
 * Sans verre natif (iOS antérieur à 26, Android) : le bouton d'origine, sans effet.
 */
export type HeaderGlassButtonProps = Omit<PressableProps, "style" | "children"> & {
  readonly style?: StyleProp<ViewStyle>;
  /** Couleur du rond, reprise par la teinte du verre. */
  readonly glassTint: string;
  /** Rayon du verre : celui du rond, moins son liseré éventuel. */
  readonly glassRadius: number;
  /** Clé de l'icône affichée : un changement la remplace en fondu. */
  readonly contentKey: string;
  readonly testID: string;
  readonly children: ReactNode;
};

export function HeaderGlassButton({ glassTint, glassRadius, contentKey, children, disabled, testID, ...pressable }: HeaderGlassButtonProps) {
  const [glass] = useState(liquidGlassAvailable);
  // Recette du 28/12/2026 (Hermann : pas de grossissement sur le retour du tableau de bord ni sur la feuille Filtres, même doigt posé ;
  // il marche sur la fiche Mouvement et la composition) : [interprétation] le verre créé pendant une arrivée en fondu (onglets) ou une
  // montée de feuille ne réagit plus à l'appui ; il est recréé une fois l'écran posé — à la fin de l'arrivée de l'onglet, et après la
  // plus longue montée (`MOTION_ZONE_MS`). Invisible au repos (verre clair teinté de la couleur du rond).
  const arriving = useTabScreenArriving();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!glass) return undefined;
    const timer = setTimeout(() => setSettled(true), MOTION_ZONE_MS);
    return () => clearTimeout(timer);
  }, [glass]);
  // Recette du 28/12/2026 (Hermann : « La croix est décentrée ») : l'icône est centrée explicitement dans tout le rond, avec ou
  // sans verre (le cadre du fondu ne doit pas dépendre de la mise en page interne du verre natif).
  // Recette du 28/12/2026 (Hermann : « il n'y en a plus (pas de grossissement quand on appuie dessus) ») : l'icône, posée par-dessus
  // le verre, laisse passer le toucher (`pointerEvents="none"` sur tout son cadre) pour que l'appui atteigne le verre interactif.
  // [Verre en `pointerEvents="none"` et cadre du fondu touchable — remplacé : l'appui n'atteignait plus le verre, plus d'effet.]
  const content = (
    <View style={glassStyles.fill} pointerEvents="none" testID={`${testID}-content`}>
      <FadeOnKeyChange contentKey={contentKey} style={glassStyles.fill}>
        {/* Recette du 28/12/2026 (« toujours décentrées ») : le cadre remonté du fondu s'étire sur toute la hauteur et plaquait
            l'icône en haut ; le centrage est porté par une vue dans ce cadre. [Centrage sur le cadre du fondu — remplacé.] */}
        <View style={glassStyles.centered}>{children}</View>
      </FadeOnKeyChange>
    </View>
  );
  return (
    <Pressable {...pressable} {...(disabled !== undefined ? { disabled } : {})} testID={testID}>
      {/* Verre en fond, icône par-dessus et centrée dans le rond : le contenu placé dans le verre natif remontait (recette du
          28/12/2026, croix et coche décentrées). [Icône enfant du `GlassView` — remplacé.] */}
      {glass ? (
        <GlassView
          key={`${arriving ? "arriving" : "shown"}-${settled ? "settled" : "mounting"}`}
          glassEffectStyle="clear"
          colorScheme="light"
          tintColor={glassTint}
          isInteractive={disabled !== true}
          style={[glassStyles.glass, { borderRadius: glassRadius }]}
          testID={`${testID}-glass`}
        >
          {/* Recette du 28/12/2026 (vidéos : retour du tableau de bord sans effet) : un verre natif sans enfant ne reçoit pas le
              toucher lui-même (la vue React qui l'enveloppe le prend) ; une surface vide, à l'intérieur du verre, sur tout le rond,
              porte l'appui jusqu'au verre interactif. L'icône reste par-dessus, centrée, sans toucher. */}
          <View style={glassStyles.fill} testID={`${testID}-glass-touch`} />
        </GlassView>
      ) : null}
      {content}
    </Pressable>
  );
}

const glassStyles = StyleSheet.create({
  glass: {
    ...StyleSheet.absoluteFill,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

/**
 * Cercle Retour / Fermer de l'application, unique (D-593, Hermann, 24/11/2026 : « On doit assurer l'homogénéité de
 * présentation des écrans, on ne peut pas avoir un même bouton de différentes couleurs en fonction des écrans » ; puis, pour
 * les croix grises des fenêtres « Fermer et valider » et des feuilles : « Ces boutons doivent utiliser le même composant que
 * les autres »). Rond blanc de 38 (Figma, valeurs sans jeton), liseré blanc de 1, ombre légère, icône 24 `#14141A` ;
 * cible tactile 48 obtenue par `hitSlop` (D-142).
 *
 * Partagé par l'en-tête d'écran (`FixedHeader`), l'en-tête de modale (`ModalHeader` / `ModalCancelAction`), les feuilles
 * de filtres et de choix et les fenêtres sans en-tête d'écran (`CloseCircleAction`).
 */
export const HEADER_CIRCLE = { surface: "#FCFCFE", shadow: "#1A1A26" } as const;
/** Trait du ✕ et du chevron (instance Figma `#14141A`). */
export const HEADER_ICON_TINT = "#14141A";
export const HEADER_CIRCLE_HIT_SLOP = (minTouchTarget - dimensions.backAction.visualCircle) / 2;

/**
 * Bouton posé sur une photo — Hermann, 23/12/2026 : « il faut une ombre autour des boutons pour qu'ils ressortent de la photo ».
 * Ombre plus marquée que celle du cercle standard, sur tout le tour du bouton ; en-tête posé sur la photo seulement.
 */
export const PHOTO_ACTION_SHADOW = {
  shadowColor: "#000000",
  shadowOpacity: 0.35,
  shadowOffset: { width: 0, height: 1 },
  shadowRadius: 6,
  elevation: 6,
} as const satisfies ViewStyle;

export const headerCircleStyles = StyleSheet.create({
  circle: {
    width: dimensions.backAction.visualCircle,
    height: dimensions.backAction.visualCircle,
    borderRadius: dimensions.backAction.visualCircle / 2,
    backgroundColor: HEADER_CIRCLE.surface,
    borderWidth: 1,
    borderColor: colors.background,
    shadowColor: HEADER_CIRCLE.shadow,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
    elevation: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});

/**
 * Action circulaire « Fermer » standard : le même rond que le ✕ de `FixedHeader`. `icon="back"` (D-608, Figma « Exercice libre —
 * Modale de type format » `13269:26160`) : même rond, chevron Retour.
 */
export function CloseCircleAction({
  onPress,
  accessibilityLabel,
  style,
  testID,
  icon = "close",
}: {
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  testID: string;
  icon?: "close" | "back";
}) {
  const iconName = icon === "back" ? "control-back" : "control-close";
  // Verre natif à l'appui (Hermann, 28/12/2026, `HeaderGlassButton`) : rond, cible et action inchangés.
  return (
    <HeaderGlassButton
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={HEADER_CIRCLE_HIT_SLOP}
      style={[headerCircleStyles.circle, style]}
      glassTint={HEADER_CIRCLE.surface}
      glassRadius={HEADER_CIRCLE_GLASS_RADIUS}
      contentKey={iconName}
      testID={testID}
    >
      <KodjoIcon name={iconName} size={dimensions.backAction.icon} tintColor={HEADER_ICON_TINT} testID={`${testID}-icon`} />
    </HeaderGlassButton>
  );
}

/** Rayon du verre du cercle blanc standard : dans son liseré de 1. */
export const HEADER_CIRCLE_GLASS_RADIUS = dimensions.backAction.visualCircle / 2 - 1;
