import * as Haptics from "expo-haptics";
import { Fade } from "@/shared/ui/Fade";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { Animated, Easing, InputAccessoryView, Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

import type { TimedOrCountedMode } from "@/domain/activities/ExecutionParameters";
import type { KeyboardFrame } from "@/features/activities/useSheetKeyboard";
import { strings } from "@/shared/i18n";
import { KodjoIcon } from "@/shared/ui/KodjoIcon";
import { colors } from "@/shared/ui/tokens";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";

/**
 * PRE-5 story 2.2 (FR-25, §9-8, AD-26) — barre du clavier de la Feuille : « ← Précédent »
 * et « Suivant → », « Fermer » à droite. Extrémités indisponibles, sans boucle (état
 * d'accessibilité `disabled`).
 *
 * D-434 (décision de Hermann du 19/10) : de gauche à droite « À l'échec » | « ← Précédent »
 * | « Suivant → » | « Fermer », sur une seule ligne. « À l'échec » n'est rendu que pour une
 * cellule Cible d'une série (`failure`), avec son état annoncé (sélectionné quand la cellule
 * est à l'échec) ; jamais pour une Pause ou une Charge. Si la largeur ne suffit pas aux
 * libellés complets (mesurés hors écran, texte agrandi compris), Précédent et Suivant sont
 * réduits à leurs flèches, avec leurs libellés d'accessibilité inchangés ; les zones
 * tactiles (44 de haut) sont préservées.
 *
 * Recette du 19/10 (RC-1) : `InputAccessoryView` ne s'affiche pas dans la `Modal` de la
 * Feuille. La barre est rendue par la Feuille elle-même, en position absolue au bas de la
 * zone de la `Modal`, et remontée juste au-dessus du clavier : son décalage est l'écart
 * entre le bas mesuré de cette zone (`containerBottom`, coordonnées de la fenêtre) et le
 * haut du clavier (`keyboardFrame`, événements `Keyboard` standards). Elle monte avec le
 * clavier (translation sur le fil natif, durée de l'animation du clavier) ; « Réduire les
 * animations » : placée directement. Un toucher de la barre ne retire pas le focus du
 * champ (aucun `ScrollView` ni `TextInput` ne la contient) : Précédent / Suivant passent
 * au champ voisin sans fermer ni rouvrir le clavier.
 *
 * Relevé Figma `9292:18077` (lecture seule), constantes locales nommées (`tokens.ts`
 * inchangé, NFR-3) : hauteur 44, fond `#E6E9ED`, texte `#5C4DFF` 14 regular.
 *
 * PRE-7 story B.3 (B9, D-447, arbitrage A4) : une seule ligne de QUATRE EMPLACEMENTS STABLES, de
 * largeur et de hauteur égales — « À l'échec » (ou un emplacement réservé vide, non accessible,
 * quand il ne s'applique pas : Pause, Charge), Précédent, Suivant, Fermer ; Précédent et Suivant
 * restent donc au même endroit quel que soit le champ. Boutons arrondis (rayon local 8) sur le
 * blanc des touches iOS claires (`colors.background`), texte inchangé ; Fermer bleu KODJO
 * (`colors.primary`), texte blanc. Fond de barre conservé. Flèches seules quand le plus large des
 * libellés complets de Précédent et de Suivant (mesurés hors écran) ne tient pas dans un
 * emplacement. Mécanisme RC-1 (position, montée, focus) inchangé.
 */

/**
 * Recette iPhone du 29/10/2026 (Hermann : « agrandir un peu la marge en haut et en bas de la barre
 * grise optionnelle, et lui donner la couleur de fond du clavier principal ») : marges verticales de
 * 4 → 8 (boutons de 36 inchangés, barre de 44 → 52) ; fond `#E1E4E8`, fond du clavier iOS 26 clair
 * relevé sur la référence Figma `9295:43707` (« Clavier numérique — Référence iOS 26 », dans
 * `9292:18077`), à la place de `#E6E9ED`. À confirmer sur iPhone (le clavier natif est translucide).
 */
const BAR_HEIGHT = 52;
const BAR_BACKGROUND = "#E1E4E8";
const BAR_TEXT_COLOR = "#5C4DFF";
const BAR_FONT_SIZE = 14;
/** Recette iPhone du 12/12/2026 (iOS 26) : capsules des boutons — fond, contour, fond appuyé (valeurs d'intégration). */
// Recette du 12/12/2026 (second retour) : liseré blanc du verre.
const BAR_GLASS_RIM = "rgba(255, 255, 255, 0.85)";
// Captures iPhone du 12/12/2026 (02:28) : verre parfois non dessiné (« m », « km » sans capsule) — voile translucide sous le verre,
// pour que la capsule reste visible quand iOS ne dessine pas le verre. « Fermer » : voile bleu KODJO (texte blanc toujours lisible).
// [0,45 sous le verre — porté à 0,6 le 12/12/2026 (vidéo 02:33), verre retiré : le voile fait seul la capsule translucide.]
// Hermann, 12/12/2026 : « Fond d'un bouton 75% ; l'ombre à 30% », puis « A. Avec fond du bouton à […] 80% ». [0,6 puis 0,75 — remplacés.]
const BAR_GLASS_VEIL = "rgba(255, 255, 255, 0.8)";
const BAR_GLASS_VEIL_PRESSED = "rgba(205, 210, 220, 0.85)";
const BAR_GLASS_VEIL_TINT_ALPHA = "E6";
const BAR_GLASS_VEIL_TINT_PRESSED_ALPHA = "A6";
/**
 * PRE-7 B.3 (B9) : marges latérales de la barre et écart entre deux emplacements — valeurs
 * d'intégration (non tirées de Figma), choisies pour que « ← Précédent » (85,4 en Regular 14)
 * s'affiche complet à 402 et 440 (emplacements de 92 et 101,5) et réduit à sa flèche à 360
 * (81,5), et que « À l'échec » (62,9 en Semi Bold 14) tienne sur une ligne à 360.
 */
const BAR_SIDE_INSET = 8;
const BAR_SLOT_GAP = 6;
// Figma 14479:25882 (« Cadre — Distance ») : zone du libellé ~70 pt, marge de 4 pt autour et entre les cadres d'unité.
const DISTANCE_LABEL_WIDTH = 70;
const DISTANCE_UNIT_MARGIN = 4;
const DISTANCE_UNIT_IDLE_FILL = "rgba(92, 77, 255, 0.08)";
const DISTANCE_UNIT_IDLE_BORDER = "rgba(92, 77, 255, 0.35)";
// Cadre d'unité plus bas qu'un bouton (36 − 2 × 4 = 28 pt) : zone de toucher étendue jusqu'au bord de la barre.
const DISTANCE_UNIT_HIT_SLOP = { top: 12, bottom: 12, left: 2, right: 2 } as const;
// Recette du 25/12/2026, H : marge intérieure d'un cadre d'unité de la liste sans cadre (largeur « ajustée au minimum » autour du libellé).
const BARE_UNIT_PADDING = 14;
/** PRE-7 B.3 (B9) : nombre d'emplacements de la barre (D-434 : À l'échec, Précédent, Suivant, Fermer). */
const BAR_SLOT_COUNT = 4;
/** PRE-7 B.3 (B9) : marge verticale de la barre ; recette du 29/10/2026 : 8, boutons de 36 dans la ligne de 52. */
const BAR_VERTICAL_INSET = 8;
const BAR_BUTTON_HEIGHT = BAR_HEIGHT - 2 * BAR_VERTICAL_INSET;
/**
 * Recette du 08/12/2026 (Hermann, g) : « − » juste sous le « + » du bouton ± (centres à 9). Même jour (autres remarques, g : « AMRAP :
 * le symbole +/- n'est pas centré verticalement dans son cadre ») : signes dessinés (traits), non plus des caractères — la position
 * d'un caractère dans sa ligne dépend de la police ; des traits se centrent exactement. Bras de 11, trait de 2 (« + » Inter Semi Bold 22).
 * [« + » et « − » en texte, « − » remonté de 8 — remplacé.]
 */
const SIGN_ARM = 11;
const SIGN_STROKE = 2;
const SIGN_CENTER_GAP = 9;
/**
 * PRE-7 B.3 (B9, arbitrage A4) : rayon local des boutons et marge horizontale du libellé dans son
 * bouton (valeur d'intégration, même justification que les marges de la barre).
 */
const BAR_BUTTON_RADIUS = 8;
const BAR_BUTTON_INSET = 2;
/** D-434 : largeur minimale d'un bouton (flèche seule comprise), zone tactile préservée. */
const BAR_BUTTON_MIN_WIDTH = 44;
/** D-434 : largeur offerte à la mesure des libellés complets (hors écran, jamais affichée). */
/** Écart entre les deux chevrons d'un emplacement (décision de Hermann du 07/12/2026). */
const BAR_CHEVRON_GAP = 4;
/** Bouton indisponible (extrémité) : atténué. */
const BAR_DISABLED_OPACITY = 0.35;
/**
 * Barre d'unité des tableaux de Formats — Hermann, 04/11/2026 : « Toutes les apparitions, disparitions de boutons doivent se
 * faire en fondu progressif lent, idem pour le déplacement des boutons » ; « Le bouton sélectionné en position à gauche
 * pendant la frappe, y reste lorsqu'on appuie dessus pour afficher l'autre option, qui elle apparaît à sa droite. Si
 * celle-ci est sélectionnée, elle se déplace lentement vers la gauche et éclipse l'option non sélectionnée. »
 */
const UNIT_ANIMATION_MS = MOTION_MOVE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 450 — remplacé.]
/** Durée de la première montée quand l'événement du clavier n'en donne aucune. */
const BAR_FALLBACK_DURATION_MS = 250;
/** Courbe proche de celle du clavier iOS. */
const BAR_EASING = Easing.out(Easing.cubic);
/** D-434 : zone tactile de 44 de haut préservée (bouton de 36 + marges), écart partagé de chaque côté. */
const BAR_BUTTON_HIT_SLOP = {
  top: BAR_VERTICAL_INSET,
  bottom: BAR_VERTICAL_INSET,
  left: BAR_SLOT_GAP / 2,
  right: BAR_SLOT_GAP / 2,
};

const labels = strings.executionParameters.sheet.keyboardBar;

/**
 * Recette iPhone du 26/11/2026 (soir), Hermann : « La barre d'options du clavier n'est pas synchronisée » (modales des paramètres
 * d'exécution) ; « Exercice libre, cadence : le clavier n'est pas synchronisé » ; « la barre d'option du clavier n'apparaît pas »
 * (phases de la fiche Mouvement) ; « exercice libre : le clavier doit présenter la barre d'option précédent - suivant - Fermer ».
 *
 * Barre RATTACHÉE au clavier natif (iOS) : primitive `InputAccessoryView`, que le système monte et descend AVEC le clavier (même
 * vue, même animation) — une barre posée en JS au-dessus du clavier (mécanisme RC-1) le suit toujours avec retard.
 *
 * Cause de l'échec du 19/10 (RC-1, « `InputAccessoryView` ne s'affiche pas dans la `Modal` »), établie par lecture du code natif de
 * React Native 0.86 (nouvelle architecture, `RCTInputAccessoryComponentView.mm`) : la vue se rattache UNE SEULE FOIS, à son entrée
 * dans la fenêtre (`didMoveToWindow`), au PREMIER `TextInput` de la fenêtre portant son `nativeID`, et ne se rattache plus jamais
 * ensuite. L'essai du 19/10 partageait une seule barre entre tous les champs (même identifiant) et la montait avant le champ Charge
 * (révélé par « Avec ») : aucun champ, ou un seul, n'était rattaché. Ici, chaque champ porte SA barre, d'identifiant unique
 * (`useId`), montée et démontée avec lui, juste après son `TextInput` : le rattachement a lieu avant tout focus.
 *
 * Contenu : fourni par l'écran hôte (`KeyboardAccessoryContext`, élément `KeyboardAccessoryBar` en mode `attached`), le même pour
 * tous les champs ; il porte l'état du champ actif. Toujours rendu (jamais vide) : la hauteur de la barre est connue d'iOS dès le
 * focus et ne change pas ensuite (pas de saut du clavier). Les copies des champs inactifs sont masquées à l'accessibilité et sans
 * identifiants de test (`KeyboardBarCopyContext`) : seule la barre du champ actif est désignée.
 * `withText` : la barre accompagne aussi les champs texte (libellés des phases de la fiche Mouvement).
 */
export type KeyboardAccessorySource = { readonly bar: ReactNode; readonly withText: boolean };
export const KeyboardAccessoryContext = createContext<KeyboardAccessorySource | null>(null);
/** Copie de la barre portée par un champ inactif (non affichée tant que ce champ n'a pas le focus). */
const KeyboardBarCopyContext = createContext(false);

/**
 * Essai A′ du 11/12/2026 (Hermann : « une barre qui se fond totalement dans le clavier » ; « faisons un test avec A' ») — sous iOS 26,
 * le clavier est un panneau de verre arrondi, décollé des bords : la bande grise opaque de toute la largeur laissait deux vides à ses
 * coins et n'en avait pas le rendu. Barre RATTACHÉE (`InputAccessoryView`) seulement : fond transparent, chaque bouton posé sur le verre
 * natif d'iOS (`GlassView` d'`expo-glass-effect`, déjà dans la build), en capsule ; « Fermer » en verre teinté bleu KODJO. Mécanisme,
 * emplacements, appuis courts et longs, animations et accessibilité inchangés. Sans Liquid Glass (iOS < 26, module absent) : barre
 * grise inchangée. À juger sur iPhone (iOS peut garder un fond plein derrière une barre transparente).
 *
 * Recette iPhone du 12/12/2026 (Hermann : « quand on appui sur un bouton quelqu'un soit, tous les autres boutons flashent, or seul le
 * bouton appuyé devrait flasher » ; « "km" n'a pas de cadre » ; « sur fond clair on ne voit que difficilement les boutons, est-il possible
 * de marquer un peu plus les contours des boutons, ou le fond ? » ; « il manque la petite coche sur le bouton de l'unité de distance ») :
 * le verre natif est retiré des boutons. Cause établie par lecture des sources natives : React Native recharge la barre rattachée
 * (`reloadInputViews`) à chaque mise à jour du champ en saisie (`RCTTextInputComponentView`, `setDefaultInputAccessoryView`), et
 * `GlassView` réinitialise son effet à chaque retour dans la fenêtre (`expo-glass-effect`, `didMoveToWindow` / `layoutSubviews`) : tous
 * les boutons se redessinaient, certains sans leur verre. Boutons en capsule claire, contour marqué et ombre légère ; seul le bouton
 * appuyé s'assombrit ; « Fermer » bleu KODJO ; triangle de l'appui long ramené dans la capsule (il était rogné par son arrondi). Barre
 * toujours transparente, rattachée. [Verre natif `GlassView` par bouton (essai A′ du 11/12/2026) — remplacé.]
 *
 * [Capsules claires opaques remplacées le 12/12/2026 (second retour de Hermann : « Ca manque un peu d'élégance car il n'y a à la fois
 * plus aucun effet glass / aucune transparence, et des bords trop marqués. Reviens sur le format initial, avec liseré blanc je crois,
 * mais avec une légère ombre ») : retour au verre natif `GlassView` par bouton (« Fermer » teinté bleu KODJO), bordé d'un liseré blanc
 * fin et d'une ombre légère ; le liseré garde un cadre visible à chaque bouton même pendant un redessin du verre. Le triangle de
 * l'appui long reste dans la capsule. Le redessin du verre au rechargement de la barre (cause ci-dessus) n'est pas supprimé.]
 * Captures iPhone du 12/12/2026 (02:28, liste des unités) : « m » et « km » sans capsule, leur verre non dessiné (seule l'ombre
 * visible, liseré blanc invisible sur fond clair) — voile translucide sous le verre (blanc ; bleu KODJO pour « Fermer ») et ombre un
 * peu plus nette : la capsule reste visible, que le verre soit dessiné ou non.
 */
function keyboardGlassAvailable(): boolean {
  if (Platform.OS !== "ios") return false;
  try {
    return isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

/**
 * Bouton de la barre quand `glass` (iOS 26) : capsule translucide (voile blanc semi-transparent), liseré blanc fin, ombre légère ; sinon
 * inchangé. `tint` : capsule de cette couleur, légèrement translucide (« Fermer »). Seul le bouton appuyé change d'aspect.
 *
 * Vidéo iPhone de Hermann du 12/12/2026, 02:33 (« Cette vidéo montrer un défaut, c'est flash dans tous les sens... ») : à chaque
 * changement de la barre (liste des unités, choix, appui long, retour), tous les boutons en verre natif passent au gris foncé puis se
 * redessinent. Deux causes : React Native recharge la barre rattachée à chaque mise à jour du champ (`reloadInputViews`) et `GlassView`
 * réinitialise alors son effet ; les fondus de la barre (règle des fondus, 06/12/2026) posent une opacité intermédiaire sur les parents
 * du verre, qu'Apple déconseille (UIVisualEffectView). Le verre natif est retiré des boutons : capsule translucide dessinée par React
 * Native, stable pendant rechargements et fondus. [Verre natif `GlassView` par bouton, liseré blanc et ombre (12/12/2026) — remplacé.]
 *
 * Question de Hermann du 12/12/2026 (« Pourquoi les boutons m et km disparaissent complètement ? Mais pourtant Répétition et Durée se
 * voient bien ») : bouton désactivé — la capsule reste entière, seul son contenu est atténué.
 */
function BarPressable({ glass, tint, style, children, ...rest }: PressableProps & { readonly glass: boolean; readonly tint?: string; readonly children?: ReactNode }) {
  if (!glass) return <Pressable {...rest} style={style}>{children}</Pressable>;
  const { opacity, ...capsuleStyle } = StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};
  const dimmed = typeof opacity === "number" && opacity > 0 && opacity < 1;
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [
        dimmed ? capsuleStyle : (style as object),
        styles.buttonGlass,
        tint !== undefined ? { backgroundColor: `${tint}${pressed ? BAR_GLASS_VEIL_TINT_PRESSED_ALPHA : BAR_GLASS_VEIL_TINT_ALPHA}` } : pressed ? styles.buttonGlassPressed : null,
      ]}
    >
      <View pointerEvents="none" style={styles.glassRim} />
      {dimmed ? (
        <View pointerEvents="none" style={[styles.glassContent, { opacity }]}>
          {children}
        </View>
      ) : (
        children
      )}
    </Pressable>
  );
}

/**
 * Identifiant `inputAccessoryViewID` à poser sur le `TextInput` du champ et barre native à rendre JUSTE APRÈS lui (même parent).
 * Hors iOS, hors hôte (`KeyboardAccessoryContext` absent) ou champ texte sans `withText` : rien (`undefined`, `null`).
 */
export function useAttachedKeyboardBar(active: boolean, text = false): { readonly id: string | undefined; readonly accessory: ReactNode } {
  const source = useContext(KeyboardAccessoryContext);
  const id = `keyboard-bar-${useId()}`;
  if (source === null || Platform.OS !== "ios" || (text && !source.withText)) return { id: undefined, accessory: null };
  return {
    id,
    accessory: (
      <InputAccessoryView key={id} nativeID={id} backgroundColor={keyboardGlassAvailable() ? "transparent" : BAR_BACKGROUND}>
        <View accessibilityElementsHidden={!active} importantForAccessibility={active ? "auto" : "no-hide-descendants"}>
          <KeyboardBarCopyContext.Provider value={!active}>{source.bar}</KeyboardBarCopyContext.Provider>
        </View>
      </InputAccessoryView>
    ),
  };
}

/** Décalage de la barre au-dessus du bas de sa zone : hauteur du clavier qui recouvre cette zone. */
export function keyboardBarLift(frame: KeyboardFrame, containerBottom: number): number {
  return Math.max(0, containerBottom - frame.screenY);
}

/** PRE-7 B.3 (B9) : largeur d'un des quatre emplacements égaux, marges et écarts déduits. */
export function keyboardBarSlotWidth(barWidth: number): number {
  return Math.max(0, (barWidth - 2 * BAR_SIDE_INSET - (BAR_SLOT_COUNT - 1) * BAR_SLOT_GAP) / BAR_SLOT_COUNT);
}

/**
 * D-434 ; PRE-7 B.3 (B9, arbitrage A4) : Précédent / Suivant réduits à leurs flèches quand le plus
 * large de leurs libellés complets (`widestLabel`), avec sa marge dans le bouton, ne tient pas dans
 * un emplacement de la barre de largeur `barWidth` ; rien n'est réduit tant que l'une des deux
 * mesures manque.
 */
export function keyboardBarCompact(barWidth: number, widestLabel: number): boolean {
  return barWidth > 0 && widestLabel > 0 && widestLabel + 2 * BAR_BUTTON_INSET > keyboardBarSlotWidth(barWidth);
}

export function KeyboardAccessoryBar({
  keyboardFrame,
  containerBottom,
  reduceMotion,
  onHeight,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
  onClose,
  failure = null,
  units = null,
  sign = null,
  option = null,
  shortcuts = null,
  distanceUnit = null,
  unitMenu = null,
  animated = false,
  attached = false,
}: {
  /**
   * Recette du 26/11/2026 (soir) : barre rendue dans l'`InputAccessoryView` du champ (`useAttachedKeyboardBar`) — iOS la place et
   * l'anime avec le clavier ; ni position, ni translation, ni mesure de hauteur ici (`keyboardFrame`, `containerBottom` ignorés).
   */
  attached?: boolean;
  /**
   * Barre animée : option placée à gauche de « Précédent » (premier emplacement), par exemple « Sans limite » du temps limite d'un
   * Circuit For time (recette iPhone du 06/11/2026, w-circuit-duree, Hermann : « Il faut ajouter l'option "Sans limite" sur la barre
   * d'option du clavier à gauche de "Précédent" »). Ignorée si des unités ou le signe occupent cet emplacement.
   */
  option?: { readonly label: string; readonly selected: boolean; readonly onPress: () => void; readonly testID: string } | null;
  /**
   * Spec Composition des formats §4 (Hermann, 22/12/2026 : « on peut mettre les raccourcis sur le clavier ») — ajout additif, absent par
   * défaut : rangée de raccourcis de valeurs courantes au-dessus de la barre (par exemple « Sans », 15″, 30″, 45″, 1′ pour une pause).
   * Absente ou vide : barre inchangée.
   */
  shortcuts?: readonly { readonly label: string; readonly spoken: string; readonly onPress: () => void; readonly testID: string }[] | null;
  /**
   * Lot 1 Distance / GPS (conception § 3, Figma « Distance : clavier numérique ») : bouton d'unité à gauche de « Précédent » — unité de
   * la distance en cours de saisie ; chaque appui passe à l'unité suivante (`unitCycle`). Barre des tableaux : premier emplacement.
   */
  distanceUnit?: {
    readonly label: string;
    readonly accessibilityLabel: string;
    readonly onPress: () => void;
    /**
     * Recette iPhone du 08/12/2026 (Hermann : « un appui long doit ouvrir une fenêtre avec pour choix Système métrique ou Système impérial
     * […] » ; « à l'ouverture de la fenêtre, le clavier ne doit pas disparaître pour réapparaître lorsque la sélection est faite ») :
     * choix du système, avec retour haptique ; petit triangle dans le coin inférieur droit du bouton. [Menu de toutes les unités (m, km,
     * ft, yd, mi) — remplacé.]
     */
    readonly systems?: readonly { readonly key: string; readonly label: string; readonly selected: boolean; readonly onSelect: () => void }[];
  } | null;
  /**
   * Recette du 11/12/2026 (Hermann, autres remarques, b) — barre de saisie des objectifs (formats et exercice libre) : « 1. L'unité ;
   * 2. "à l'échec" : seulement si c'est permis pour le format ; 3. Les flèches ; 4. Le bouton "Fermer" ». Un appui court sur le bouton
   * d'unité affiche la liste des unités sur 4 boutons de même taille (m / km, ou yd / mi, puis Répétitions et Durée) ; flèches, « Fermer »
   * et « à l'échec » masqués ; l'unité courante sélectionnée ; un appui change l'unité, referme la liste et rétablit la barre. Appui long
   * (Distance sélectionnée) : choix du système, inchangé (`systems`). [Toucher : bascule m ↔ km ; barre Répétitions | Durée — remplacés.]
   */
  unitMenu?: {
    /** Liste ouverte d'emblée (ligne sans unité). */
    readonly open?: boolean;
    /**
     * Recette du 25/12/2026, H (Hermann, écran Paliers, Répétition : « il faut retirer le cadre englobant et le texte distance, conserver
     * les deux options chacune dans un cadre de même largeur mais ajustée au minimum, et centrés horizontalement sur l'écran ») : liste
     * sans cadre « Distance » ni libellé ; chaque unité dans son cadre, tous de la largeur du plus long libellé, centrés. Absent : inchangé.
     */
    readonly bare?: boolean;
    readonly label: string;
    readonly accessibilityLabel: string;
    readonly choices: readonly { readonly key: string; readonly label: string; readonly selected: boolean; readonly enabled: boolean; readonly onPick: () => void }[];
    readonly systems?: readonly { readonly key: string; readonly label: string; readonly selected: boolean; readonly onSelect: () => void }[];
  } | null;
  /** Barre des tableaux de Formats : quatre emplacements fixes, apparitions, disparitions et déplacements en fondu lent. */
  animated?: boolean;
  /** Hermann, 04/11/2026 : « l'incrément de charge peut être négatif » ; bouton ± dans la barre du clavier ; « Arrêter à 0 — Les séries concernées passent sans charge (0), une simple mention en gris sous la ligne, sans alerte ni blocage : "sans charge à partir de la série X" » : « ± » inverse le signe de la case (incrément de charge EMOM). */
  sign?: { readonly negative: boolean; readonly onPress: () => void } | null;
  keyboardFrame?: KeyboardFrame;
  /** Bas de la zone de la `Modal` qui contient la barre (coordonnées de la fenêtre). */
  containerBottom?: number;
  reduceMotion: boolean;
  /** Hauteur mesurée (texte agrandi : jamais rognée), pour la révélation de la ligne active. */
  onHeight?: (height: number) => void;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
  /** D-434 : « À l'échec » (cellule Cible d'une série), ou `null` (Pause, Charge). */
  failure?: { readonly selected: boolean; readonly onPress: () => void } | null;
  /**
   * Mise à jour consolidée des écrans Formats du 04/11/2026 (§4.5, §6 quater) — unité de l'objectif d'une ligne de
   * tableau. `picking` : la barre propose Répétitions | Durée | Fermer (unités non admises indisponibles) ; sinon
   * l'unité choisie, sélectionnée, puis Précédent, Suivant et Fermer — la toucher repropose les deux unités.
   */
  units?: {
    readonly current: TimedOrCountedMode;
    readonly picking: boolean;
    readonly allowed: readonly TimedOrCountedMode[];
    readonly onPick: (mode: TimedOrCountedMode) => void;
    readonly onReopen: () => void;
  } | null;
}) {
  // Copie d'un champ inactif (barre rattachée) : aucun identifiant de test.
  const copy = useContext(KeyboardBarCopyContext);
  const tid = (id: string) => (copy ? undefined : id);
  // Essai A′ (11/12/2026), recette du 12/12/2026 : barre rattachée sous iOS 26 — transparente, boutons en capsule.
  const [glass] = useState(() => attached && keyboardGlassAvailable());
  const frameDuration = keyboardFrame?.duration ?? 0;
  const lift = attached || keyboardFrame === undefined ? 0 : keyboardBarLift(keyboardFrame, containerBottom ?? 0);
  // Première montée : la barre part de sous le bas de sa zone, comme une barre native.
  const [translateY] = useState(() => new Animated.Value(reduceMotion || attached ? -lift : BAR_HEIGHT));
  const firstRef = useRef(true);
  useEffect(() => {
    const first = firstRef.current;
    firstRef.current = false;
    const duration = reduceMotion || attached ? 0 : frameDuration > 0 ? frameDuration : first ? BAR_FALLBACK_DURATION_MS : 0;
    if (duration === 0) {
      translateY.stopAnimation();
      translateY.setValue(-lift);
      return;
    }
    const animation = Animated.timing(translateY, { toValue: -lift, duration, easing: BAR_EASING, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [translateY, lift, frameDuration, reduceMotion, attached]);
  // D-434 ; B9 : largeur de la barre et largeurs naturelles des libellés complets de Précédent et Suivant.
  const [barWidth, setBarWidth] = useState(0);
  // Recette du 08/12/2026 : choix du système de distance ouvert par un appui long sur le bouton d'unité.
  const [systemPicking, setSystemPicking] = useState(false);
  const systemSource = unitMenu?.systems ?? distanceUnit?.systems;
  if (systemPicking && systemSource === undefined) setSystemPicking(false);
  // Recette du 11/12/2026 (autres remarques, b) : liste des unités ouverte par un appui court sur le bouton d'unité.
  const [unitListOpen, setUnitListOpen] = useState(false);
  if (unitListOpen && unitMenu === null) setUnitListOpen(false);
  // Recette du 25/12/2026, H : largeur naturelle de chaque cadre d'unité de la liste sans cadre (`bare`) ; tous prennent la plus grande.
  const [bareWidths, setBareWidths] = useState<Readonly<Record<string, number>>>({});
  const bareWidth = Object.values(bareWidths).reduce((max, width) => Math.max(max, width), 0);

  // Barre des tableaux de Formats (`animated`) — Hermann, 04/11/2026 : « Appuyer sur Suivant / Précédent fait apparaître ou
  // disparaître l'unité choisie, active / désactive le bouton Précédent / Suivant. Toutes ces apparitions / disparitions,
  // tous ces changements de format doivent se faire avec fondu progressif lent (même vitesse). » Tous les boutons restent
  // montés : seules leurs opacités et positions changent.
  const [anim] = useState(() => ({
    REPETITIONS: { x: new Animated.Value(0), opacity: new Animated.Value(1) },
    DURATION: { x: new Animated.Value(1), opacity: new Animated.Value(1) },
    units: new Animated.Value(units === null ? 0 : 1),
    sign: new Animated.Value(sign === null ? 0 : 1),
    previous: new Animated.Value(1),
    next: new Animated.Value(1),
  }));
  const otherShown = useRef<boolean | null>(null);
  const hasUnits = units !== null;
  const hasSign = sign !== null;
  const unitsPicking = units?.picking ?? false;
  // Dernière unité affichée, gardée pendant l'effacement de la barre d'unité (case de charge).
  const [shownCurrent, setShownCurrent] = useState<TimedOrCountedMode>(units?.current ?? "REPETITIONS");
  if (units !== null && units.current !== shownCurrent) setShownCurrent(units.current);
  const [shownNegative, setShownNegative] = useState(sign?.negative ?? false);
  if (sign !== null && sign.negative !== shownNegative) setShownNegative(sign.negative);
  useEffect(() => {
    const current = anim[shownCurrent];
    const other = anim[shownCurrent === "DURATION" ? "REPETITIONS" : "DURATION"];
    const first = otherShown.current === null;
    const picking = hasUnits && unitsPicking;
    // L'autre unité réapparaît toujours à droite de l'unité courante.
    if (picking && otherShown.current !== true) other.x.setValue(1);
    otherShown.current = picking;
    const navOpacity = (enabled: boolean) => (picking ? 0 : enabled ? 1 : BAR_DISABLED_OPACITY);
    const targets: [Animated.Value, number][] = [
      [current.x, 0],
      [current.opacity, 1],
      [other.opacity, picking ? 1 : 0],
      [anim.units, hasUnits ? 1 : 0],
      [anim.sign, hasSign ? 1 : 0],
      [anim.previous, navOpacity(canPrevious)],
      [anim.next, navOpacity(canNext)],
    ];
    if (first || reduceMotion) {
      for (const [value, to] of targets) value.setValue(to);
      return;
    }
    const animation = Animated.parallel(
      targets.map(([value, to]) => Animated.timing(value, { toValue: to, duration: UNIT_ANIMATION_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })),
    );
    animation.start();
    return () => animation.stop();
  }, [anim, canNext, canPrevious, hasSign, hasUnits, reduceMotion, shownCurrent, unitsPicking]);
  const slotWidth = keyboardBarSlotWidth(barWidth);
  const step = slotWidth + BAR_SLOT_GAP;
  // Barre animée : raccourcis posés dans la barre, sur les emplacements 2 et 3 (sans unités, signe ni liste d'unités).
  const inlineShortcuts = animated && shortcuts !== null && shortcuts.length > 0 && !hasUnits && !hasSign && unitMenu === null;

  const button = (
    label: string,
    spoken: string,
    enabled: boolean,
    onPress: () => void,
    testID: string,
    options: { readonly selected?: boolean; readonly primary?: boolean } = {},
  ) => (
    <BarPressable
        glass={glass}
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={options.selected === undefined ? { disabled: !enabled } : { disabled: !enabled, selected: options.selected }}
      hitSlop={BAR_BUTTON_HIT_SLOP}
      tint={glass && options.primary ? colors.primary : undefined}
      style={[styles.slot, styles.button, options.primary ? styles.buttonPrimary : null, enabled ? null : styles.disabled]}
      testID={tid(testID)}
    >
      <Text style={[styles.label, options.selected ? styles.labelSelected : null, options.primary ? styles.labelPrimary : null]}>
        {label}
      </Text>
    </BarPressable>
  );
  /*
   * Décision de Hermann du 07/12/2026 (lot 1 Distance / GPS) : « remplacer « ← Précédent » et « Suivant → » par les deux chevrons d'iOS,
   * ⌃ et ⌄, comme dans la barre standard des formulaires iOS (Safari, Réglages). La place gagnée accueille les deux boutons à gauche » —
   * les deux chevrons partagent un emplacement (3e) ; le 2e reçoit le bouton d'unité de la distance, à droite d'« À l'échec ».
   * [« ← Précédent » et « Suivant → » (libellés, flèches seules en largeur réduite, B9) — remplacés.]
   */
  const chevronWidth = Math.max(0, (slotWidth - BAR_CHEVRON_GAP) / 2);
  const chevron = (direction: "up" | "down", enabled: boolean, onPress: () => void, testID: string, spoken: string, animatedLayout: boolean) => (
    <BarPressable
        glass={glass}
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: !enabled }}
      hitSlop={BAR_BUTTON_HIT_SLOP}
      style={[animatedLayout ? styles.unitButton : { width: chevronWidth, height: BAR_BUTTON_HEIGHT }, styles.button, animatedLayout || enabled ? null : styles.disabled]}
      testID={tid(testID)}
    >
      <KodjoIcon name={direction === "up" ? "control-chevron-up" : "control-chevron-down"} tintColor={BAR_TEXT_COLOR} />
    </BarPressable>
  );
  /*
   * Bouton d'unité de la distance (changement validé par Hermann le 08/12/2026) : toucher → bascule entre les deux unités du Profil ;
   * appui long → liste native d'iOS de toutes les unités, avec retour haptique ; triangle indicateur dans le coin inférieur droit.
   * [Menu contextuel `ContextMenu` d'`@expo/ui` dans la barre du clavier — retiré le 08/12/2026 : l'app s'arrêtait à l'ouverture du clavier
   * (vue SwiftUI dans l'`InputAccessoryView`) ; repli sur la feuille d'actions native (`ActionSheetIOS`), comme AD-17 pour les Médias.]
   */
  // Choix du système : panneau posé sur la barre (dans l'`InputAccessoryView`, sans nouvelle fenêtre : le clavier reste affiché).
  const systemChoices = systemSource;
  const systemPanel =
    systemPicking && systemChoices !== undefined ? (
      <Fade style={[styles.systemPanel, glass ? styles.barGlass : null]} testID={tid("keyboard-distance-systems")}>
        {systemChoices.map((choice) =>
          button(choice.label, choice.label, true, () => {
            setSystemPicking(false);
            choice.onSelect();
          }, `keyboard-distance-system-${choice.key}`, { selected: choice.selected }),
        )}
      </Fade>
    ) : null;
  const distanceUnitControl = (fill: boolean) => {
    if (distanceUnit === null) return null;
    const menu = distanceUnit.systems;
    const openMenu =
      menu !== undefined
        ? () => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setSystemPicking(true);
          }
        : undefined;
    return (
      <BarPressable
        glass={glass}
        onPress={distanceUnit.onPress}
        onLongPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={distanceUnit.accessibilityLabel}
        accessibilityState={{ selected: true }}
        hitSlop={BAR_BUTTON_HIT_SLOP}
        style={[fill ? styles.unitButton : styles.slot, styles.button]}
        testID={tid("keyboard-distance-unit")}
      >
        <Text style={[styles.label, styles.labelSelected]}>{distanceUnit.label}</Text>
        {menu !== undefined ? <View pointerEvents="none" style={[styles.menuTriangle, glass ? styles.menuTriangleCapsule : null]} testID={tid("keyboard-distance-unit-menu-mark")} /> : null}
      </BarPressable>
    );
  };
  const unitMenuControl = (fill: boolean) => {
    if (unitMenu === null) return null;
    const menu = unitMenu.systems;
    return (
      <BarPressable
        glass={glass}
        onPress={() => setUnitListOpen(true)}
        onLongPress={
          menu !== undefined
            ? () => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setSystemPicking(true);
              }
            : undefined
        }
        accessibilityRole="button"
        accessibilityLabel={unitMenu.accessibilityLabel}
        accessibilityState={{ selected: true }}
        hitSlop={BAR_BUTTON_HIT_SLOP}
        style={[fill ? styles.unitButton : styles.slot, styles.button]}
        testID={tid("keyboard-unit")}
      >
        <Text style={[styles.label, styles.labelSelected]} numberOfLines={1} adjustsFontSizeToFit>
          {unitMenu.label}
        </Text>
        {menu !== undefined ? <View pointerEvents="none" style={[styles.menuTriangle, glass ? styles.menuTriangleCapsule : null]} testID={tid("keyboard-distance-unit-menu-mark")} /> : null}
      </BarPressable>
    );
  };
  /*
   * Figma 14479:25882 (« Distance : clavier numérique, liste des unités », cadre « Cadre — Distance ») — demande de Hermann du 12/12/2026 :
   * « Le bouton « Distance » est un cadre unique en glass flottant (même style que « Répétitions » et « Durée »), de la largeur de deux de
   * ces boutons, y compris l'écart entre eux, et de leur hauteur » ; libellé « Distance » (~70 pt) puis les deux unités du système
   * courant, cadres arrondis de même taille, marge de 4 pt en haut, en bas, à droite et entre eux ; sélectionnée : fond blanc, texte en
   * gras ; non sélectionnée : fond bleu à 8 %, fin contour bleu à 35 %, toujours visible. Appui sur une unité : la choisit ; appui sur le
   * libellé : rien. Les unités proposées sont celles fournies par l'écran (système courant), inchangées. [Deux boutons « m » et « km »
   * de la largeur des autres — remplacés.]
   */
  const distanceChoices = unitMenu?.choices.filter((choice) => choice.key !== "REPETITIONS" && choice.key !== "DURATION") ?? [];
  const pickUnit = (choice: { readonly onPick: () => void }) => () => {
    setUnitListOpen(false);
    choice.onPick();
  };
  /*
   * Hermann, 12/12/2026 : « En terme de proportion, Répétition et Durée doivent prendre la place d'un bouton chacun, Distance doit prendre
   * la place de deux boutons. Tu as mal proportionné les boutons » — trois emplacements sans rembourrage (base flexible respectée) :
   * Répétitions et Durée, base 0 et une part chacun ; Distance, base d'un écart et deux parts, soit exactement deux emplacements et
   * leur écart, sans mesure. [Largeurs tirées de la largeur mesurée de la barre (12/12/2026) — remplacées : vidéo iPhone de 03:18, liste
   * écrasée à gauche, la mesure de la barre rattachée au clavier étant fausse ; base flexible posée sur des boutons à rembourrage — remplacée.]
   */
  const unitList =
    (unitListOpen || unitMenu?.open === true) && unitMenu !== null ? (
      <Fade style={[styles.unitList, unitMenu.bare === true ? styles.unitListBare : null]} testID={tid("keyboard-unit-list")}>
        {unitMenu.bare === true
          ? unitMenu.choices.map((choice) => (
              <Pressable
                key={choice.key}
                onPress={pickUnit(choice)}
                disabled={!choice.enabled}
                accessibilityRole="button"
                accessibilityLabel={choice.label}
                accessibilityState={{ disabled: !choice.enabled, selected: choice.selected }}
                hitSlop={DISTANCE_UNIT_HIT_SLOP}
                onLayout={(event) => {
                  // Largeur naturelle mesurée sans largeur minimale imposée : la plus grande est ensuite donnée à tous les cadres.
                  const width = Math.ceil(event.nativeEvent.layout.width);
                  setBareWidths((current) => (current[choice.key] === undefined && width > 0 ? { ...current, [choice.key]: width } : current));
                }}
                style={[styles.distanceUnit, styles.bareUnit, bareWidth > 0 ? { width: bareWidth } : null, choice.selected ? styles.distanceUnitSelected : styles.distanceUnitIdle]}
                testID={tid(`keyboard-unit-choice-${choice.key}`)}
              >
                <Text style={[styles.label, choice.selected ? styles.labelSelected : null, choice.enabled ? null : styles.disabled]} numberOfLines={1}>
                  {choice.label}
                </Text>
              </Pressable>
            ))
          : null}
        {unitMenu.bare !== true && distanceChoices.length > 0 ? (
          <View style={styles.distanceCell} testID={tid("keyboard-unit-cell-distance")}>
          <View style={[styles.button, glass ? styles.buttonGlass : null, styles.distanceFrame]} testID={tid("keyboard-unit-distance")}>
            {glass ? <View pointerEvents="none" style={styles.glassRim} /> : null}
            <View style={styles.distanceLabelZone} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit testID={tid("keyboard-unit-distance-label")}>
                {labels.distance}
              </Text>
            </View>
            {distanceChoices.map((choice) => (
              <Pressable
                key={choice.key}
                onPress={pickUnit(choice)}
                disabled={!choice.enabled}
                accessibilityRole="button"
                accessibilityLabel={`${labels.distance}, ${choice.label}`}
                accessibilityState={{ disabled: !choice.enabled, selected: choice.selected }}
                hitSlop={DISTANCE_UNIT_HIT_SLOP}
                style={[styles.distanceUnit, choice.selected ? styles.distanceUnitSelected : styles.distanceUnitIdle]}
                testID={tid(`keyboard-unit-choice-${choice.key}`)}
              >
                <Text style={[styles.label, choice.selected ? styles.labelSelected : null, choice.enabled ? null : styles.disabled]} numberOfLines={1}>
                  {choice.label}
                </Text>
              </Pressable>
            ))}
          </View>
          </View>
        ) : null}
        {unitMenu.choices
          .filter((choice) => unitMenu.bare !== true && (choice.key === "REPETITIONS" || choice.key === "DURATION"))
          .map((choice) => (
            <View key={choice.key} style={styles.unitListCell} testID={tid(`keyboard-unit-cell-${choice.key}`)}>
              {button(choice.label, choice.label, choice.enabled, pickUnit(choice), `keyboard-unit-choice-${choice.key}`, { selected: choice.selected })}
            </View>
          ))}
      </Fade>
    ) : null;
  const emptySlot = (testID: string) => (
    <View style={styles.slot} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={tid(testID)} />
  );
  return (
    <Animated.View
      // Barre rattachée (`attached`) : dans le flux de l'`InputAccessoryView`, sans position ni translation.
      style={attached ? null : [styles.host, { transform: [{ translateY }] }]}
      onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}
      testID={tid("execution-sheet-keyboard-bar-host")}
    >
      {/* Hermann, 23/12/2026 (clavier de l'exercice libre) : « pas de deuxième ligne d'option ajoutée » — barre animée : raccourcis dans la barre (ci-dessous). */}
      {shortcuts !== null && shortcuts.length > 0 && !animated ? (
        <View style={[styles.shortcuts, glass ? styles.barGlass : null]} testID={tid("execution-sheet-keyboard-shortcuts")}>
          {shortcuts.map((shortcut) => (
            <BarPressable
              key={shortcut.testID}
              glass={glass}
              onPress={shortcut.onPress}
              accessibilityRole="button"
              accessibilityLabel={shortcut.spoken}
              hitSlop={BAR_BUTTON_HIT_SLOP}
              style={[styles.slot, styles.button]}
              testID={tid(shortcut.testID)}
            >
              <Text style={styles.label}>{shortcut.label}</Text>
            </BarPressable>
          ))}
        </View>
      ) : null}
      <View
        style={[styles.bar, glass ? styles.barGlass : null]}
        onLayout={(event) => {
          const { width } = event.nativeEvent.layout;
          setBarWidth((current) => (current === width ? current : width));
        }}
        testID={tid("execution-sheet-keyboard-bar")}
      >
        {unitList}
        {/* Liste ouverte : la barre habituelle reste montée (animations natives), masquée. */}
        <View
          style={[styles.barContent, unitList !== null || (glass && systemPanel !== null) ? styles.barContentHidden : null]}
          accessibilityElementsHidden={unitList !== null}
          importantForAccessibility={unitList !== null ? "no-hide-descendants" : "auto"}
          testID={tid("keyboard-bar-content")}
        >
        {/*
          Hermann, 12/12/2026 : « Il faut que l'emplacement des flèches soit toujours aligné à gauche, puis les autres boutons dans
          l'ordre actuels » — flèches dans le 1er emplacement, puis unité, « À l'échec » (ou emplacements réservés) et « Fermer », dans
          l'ordre précédent. [Flèches au 3e emplacement (D-684 (1), 07/12/2026) — remplacé.]
        */}
        {animated ? null : (
          <View style={[styles.slot, styles.chevronPair]}>
            {chevron("up", canPrevious, onPrevious, "execution-sheet-keyboard-previous", labels.previousSpoken, false)}
            {chevron("down", canNext, onNext, "execution-sheet-keyboard-next", labels.nextSpoken, false)}
          </View>
        )}
        {animated ? (
          // Quatre emplacements fixes ; unités, ± et flèches apparaissent, disparaissent et se déplacent en fondu lent.
          <View style={styles.unitsRow} testID={tid("keyboard-units")}>
            {/* Flèches en tête, aussi dans l'ordre de lecture (VoiceOver) : 1er emplacement. */}
            <Animated.View pointerEvents={canPrevious && !(hasUnits && unitsPicking) ? "auto" : "none"} style={[styles.unitSlot, { width: chevronWidth, left: 0, opacity: anim.previous }]}>
              {chevron("up", canPrevious, onPrevious, "execution-sheet-keyboard-previous", labels.previousSpoken, true)}
            </Animated.View>
            <Animated.View pointerEvents={canNext && !(hasUnits && unitsPicking) ? "auto" : "none"} style={[styles.unitSlot, { width: chevronWidth, left: chevronWidth + BAR_CHEVRON_GAP, opacity: anim.next }]}>
              {chevron("down", canNext, onNext, "execution-sheet-keyboard-next", labels.nextSpoken, true)}
            </Animated.View>
            <Animated.View pointerEvents={hasUnits ? "box-none" : "none"} style={[styles.layer, { left: step, opacity: anim.units }]} accessibilityElementsHidden={!hasUnits} importantForAccessibility={hasUnits ? "auto" : "no-hide-descendants"}>
              {(["REPETITIONS", "DURATION"] as const).map((mode) => {
                const isCurrent = shownCurrent === mode;
                const picking = units?.picking ?? false;
                const allowed = units?.allowed.includes(mode) ?? false;
                const enabled = units !== null && allowed && (isCurrent || picking);
                const label = mode === "DURATION" ? labels.duration : labels.repetitions;
                return (
                  <Animated.View
                    key={mode}
                    pointerEvents={units !== null && (isCurrent || picking) ? "auto" : "none"}
                    style={[
                      styles.unitSlot,
                      { width: slotWidth, zIndex: isCurrent ? 2 : 1, opacity: anim[mode].opacity, transform: [{ translateX: Animated.multiply(anim[mode].x, step) }] },
                    ]}
                  >
                    <BarPressable
        glass={glass}
                      onPress={() => {
                        if (units === null) return;
                        if (isCurrent && !units.picking) units.onReopen();
                        else units.onPick(mode);
                      }}
                      disabled={!enabled}
                      accessibilityRole="button"
                      accessibilityLabel={isCurrent && !picking ? labels.unitSpoken.replace("{unit}", label) : label}
                      accessibilityState={{ disabled: !enabled, selected: isCurrent }}
                      hitSlop={BAR_BUTTON_HIT_SLOP}
                      style={[styles.unitButton, styles.button, allowed || units === null ? null : styles.disabled]}
                      testID={tid(mode === "DURATION" ? "keyboard-unit-duration" : "keyboard-unit-repetitions")}
                    >
                      <Text style={[styles.label, isCurrent ? styles.labelSelected : null]}>{label}</Text>
                    </BarPressable>
                  </Animated.View>
                );
              })}
            </Animated.View>
            <Animated.View pointerEvents={hasSign ? "auto" : "none"} style={[styles.unitSlot, { width: slotWidth, left: step, opacity: anim.sign }]} accessibilityElementsHidden={!hasSign} importantForAccessibility={hasSign ? "auto" : "no-hide-descendants"}>
              <BarPressable
        glass={glass}
                onPress={() => sign?.onPress()}
                disabled={!hasSign}
                accessibilityRole="button"
                accessibilityLabel={labels.signSpoken}
                accessibilityState={{ disabled: !hasSign, selected: shownNegative }}
                hitSlop={BAR_BUTTON_HIT_SLOP}
                style={[styles.unitButton, styles.button]}
                testID={tid("keyboard-sign")}
              >
                {/* Recette iPhone du 26/11/2026 (soir, Hermann : « bouton clavier +/- : quand + est activé, le - est bleu clair, et
                    inversement quand - est activé le + est clair ») : « + » au-dessus du « − », le signe inactif en bleu clair (atténué).
                    [Glyphe « ± » unique, signe actif non montré — remplacé.] */}
                <View style={styles.signStack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[styles.signPlus, shownNegative ? styles.signPartOff : null]} testID="keyboard-sign-plus">
                    <View style={styles.signPlusBar} />
                    <View style={styles.signPlusStem} />
                  </View>
                  <View style={[styles.signMinus, shownNegative ? null : styles.signPartOff]} testID="keyboard-sign-minus" />
                </View>
              </BarPressable>
            </Animated.View>
            {unitMenu !== null ? <View style={[styles.unitSlot, { width: slotWidth, left: step }]}>{unitMenuControl(true)}</View> : null}
            {/* Hermann, 23/12/2026 (clavier de l'exercice libre) : raccourcis dans la barre, juste à droite des flèches (« focus charge : mettre le bouton Sans à côté de la
                flèche »), sur les 2e et 3e emplacements, boutons de largeur égale. [Rangée au-dessus de la barre — remplacée.] */}
            {inlineShortcuts ? (
              <View style={[styles.unitSlot, styles.inlineShortcuts, { width: 2 * slotWidth + BAR_SLOT_GAP, left: step }]} testID={tid("execution-sheet-keyboard-shortcuts")}>
                {(shortcuts ?? []).map((shortcut) => (
                  <View key={shortcut.testID} style={styles.inlineShortcutCell}>
                    {button(shortcut.label, shortcut.spoken, true, shortcut.onPress, shortcut.testID)}
                  </View>
                ))}
                {shortcuts?.length === 1 ? <View style={styles.inlineShortcutCell} /> : null}
              </View>
            ) : null}
            {option !== null && !hasUnits && !hasSign && !inlineShortcuts ? (
              <View style={[styles.unitSlot, { width: slotWidth, left: unitMenu !== null ? 2 * step : step }]}>
                {button(option.label, option.label, true, option.onPress, option.testID, { selected: option.selected })}
              </View>
            ) : null}
            {distanceUnit !== null && !hasUnits && unitMenu === null && !inlineShortcuts ? (
              <View style={[styles.unitSlot, { width: slotWidth, left: 2 * step }]}>
                {distanceUnitControl(true)}
              </View>
            ) : null}
            <View style={[styles.unitSlot, { width: slotWidth, left: 3 * step }]}>
              {button(labels.close, labels.close, true, onClose, "execution-sheet-keyboard-close", { primary: true })}
            </View>
          </View>
        ) : unitMenu !== null ? (
          unitMenuControl(false)
        ) : failure === null ? (
          // B9 (arbitrage A4) : emplacement réservé, vide et non accessible.
          <View
            style={styles.slot}
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID={tid("execution-sheet-keyboard-failure-slot")}
          />
        ) : (
          button(labels.failure, labels.failure, true, failure.onPress, "execution-sheet-keyboard-failure", {
            selected: failure.selected,
          })
        )}
        {animated
          ? null
          : unitMenu !== null
            ? failure === null
              ? emptySlot("execution-sheet-keyboard-failure-slot")
              : button(labels.failure, labels.failure, true, failure.onPress, "execution-sheet-keyboard-failure", { selected: failure.selected })
            : distanceUnit !== null
              ? distanceUnitControl(false)
              : emptySlot("execution-sheet-keyboard-unit-slot")}
        {animated ? null : button(labels.close, labels.close, true, onClose, "execution-sheet-keyboard-close", { primary: true })}
        </View>
        {systemPanel}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Au bas de la zone de la `Modal`, sur toute la largeur, au-dessus de la Feuille.
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  // Hauteur minimale (texte agrandi jamais rogné, story 3.8 AC7) ; B9 : quatre emplacements égaux.
  bar: {
    minHeight: BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "stretch",
    gap: BAR_SLOT_GAP,
    paddingHorizontal: BAR_SIDE_INSET,
    paddingVertical: BAR_VERTICAL_INSET,
    backgroundColor: BAR_BACKGROUND,
  },
  // B9 : emplacement de largeur égale (base nulle, même part de la ligne), bouton ou réserve.
  // Raccourcis de valeurs (spec §4, 22/12/2026) : même fond, mêmes marges et mêmes boutons que la barre.
  inlineShortcuts: { flexDirection: "row", gap: BAR_SLOT_GAP },
  inlineShortcutCell: { flex: 1 },
  shortcuts: {
    flexDirection: "row",
    gap: BAR_SLOT_GAP,
    paddingHorizontal: BAR_SIDE_INSET,
    paddingTop: BAR_VERTICAL_INSET,
    backgroundColor: BAR_BACKGROUND,
  },
  slot: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: BAR_BUTTON_MIN_WIDTH,
    minHeight: BAR_BUTTON_HEIGHT,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: BAR_BUTTON_INSET,
    borderRadius: BAR_BUTTON_RADIUS,
    backgroundColor: colors.background,
  },
  // Essai A′ : barre et panneau transparents (iOS 26).
  barGlass: {
    backgroundColor: "transparent",
  },
  // Vidéo du 12/12/2026 (02:33) : capsule translucide sans verre natif, liseré blanc, ombre légère (pas d'overflow : ombre non rognée).
  buttonGlass: {
    backgroundColor: BAR_GLASS_VEIL,
    borderRadius: BAR_BUTTON_HEIGHT / 2,
    shadowColor: "#000000",
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  buttonGlassPressed: {
    backgroundColor: BAR_GLASS_VEIL_PRESSED,
  },
  // Contenu d'un bouton atténué (désactivé), sur toute la capsule : seul le contenu porte l'atténuation, pas le verre.
  glassContent: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  // Liseré blanc fin, au-dessus du verre.
  glassRim: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: BAR_BUTTON_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: BAR_GLASS_RIM,
  },
  // Triangle de l'appui long dans une capsule : ramené à l'intérieur de son arrondi.
  menuTriangleCapsule: {
    right: BAR_BUTTON_HEIGHT / 4,
    bottom: 5,
  },
  // B9 : Fermer bleu KODJO, texte blanc.
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  disabled: {
    opacity: BAR_DISABLED_OPACITY,
  },
  // Barre d'unité : rangée de la hauteur d'un bouton, emplacements posés en absolu (marges de la barre conservées).
  unitsRow: {
    flex: 1,
    minHeight: BAR_BUTTON_HEIGHT,
  },
  unitSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
  },
  unitButton: {
    flex: 1,
  },
  // Choix du système de distance : couvre la barre, deux boutons sur toute la largeur.
  systemPanel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: BAR_SLOT_GAP,
    paddingHorizontal: BAR_SIDE_INSET,
    paddingVertical: BAR_VERTICAL_INSET,
    backgroundColor: BAR_BACKGROUND,
  },
  // Contenu habituel de la barre (mêmes règles que la barre elle-même).
  barContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    gap: BAR_SLOT_GAP,
  },
  barContentHidden: {
    display: "none",
  },
  // Recette du 11/12/2026 (autres remarques, b) : liste des unités, 4 boutons de même taille sur toute la largeur de la barre.
  unitList: {
    flex: 1,
    flexDirection: "row",
    gap: BAR_SLOT_GAP,
  },
  // Recette du 25/12/2026, H : liste sans cadre, cadres d'unité centrés horizontalement (la barre occupe toute la largeur de l'écran).
  unitListBare: {
    justifyContent: "center",
    alignItems: "center",
  },
  // Cadre d'unité de la liste sans cadre : hauteur du cadre d'unité de « Distance » (36 − 2 × 4), largeur ajustée à son libellé.
  bareUnit: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    height: BAR_BUTTON_HEIGHT - 2 * DISTANCE_UNIT_MARGIN,
    paddingHorizontal: BARE_UNIT_PADDING,
  },
  // Figma 14479:25882 : cadre « Distance » de la largeur de deux emplacements et de l'écart entre eux (base = un écart, croissance 2).
  // Emplacement du cadre « Distance » : base d'un écart, deux parts (deux emplacements et leur écart) ; aucun rembourrage.
  distanceCell: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: BAR_SLOT_GAP,
    flexDirection: "row",
  },
  distanceFrame: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: BAR_BUTTON_HEIGHT,
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "flex-start",
    paddingHorizontal: 0,
    paddingVertical: DISTANCE_UNIT_MARGIN,
    paddingRight: DISTANCE_UNIT_MARGIN,
    gap: DISTANCE_UNIT_MARGIN,
  },
  // Emplacement de Répétitions / Durée dans la liste : un emplacement de la barre (le bouton le remplit).
  unitListCell: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    flexDirection: "row",
  },
  distanceLabelZone: {
    width: DISTANCE_LABEL_WIDTH,
    flexShrink: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  distanceUnit: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: (BAR_BUTTON_HEIGHT - 2 * DISTANCE_UNIT_MARGIN) / 2,
    borderWidth: 1,
  },
  // Sélectionnée : fond blanc (texte en gras par `labelSelected`).
  distanceUnitSelected: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  // Non sélectionnée : fond bleu à 8 %, contour bleu à 35 % — visible sur tout fond, blanc compris.
  distanceUnitIdle: {
    backgroundColor: DISTANCE_UNIT_IDLE_FILL,
    borderColor: DISTANCE_UNIT_IDLE_BORDER,
  },
  // Triangle indicateur du menu (coin inférieur droit du bouton d'unité), 5 × 5.
  menuTriangle: {
    position: "absolute",
    right: 3,
    bottom: 3,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderLeftColor: "transparent",
    borderBottomWidth: 5,
    borderBottomColor: BAR_TEXT_COLOR,
  },
  layer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  // Hermann, 04/11/2026 : « Faire le signe +/− beaucoup plus gros dans son cadre ». [Glyphe « ± » en 26 — remplacé le 26/11/2026 (soir) :]
  // « + » et « − » empilés (comme « ± »), chacun dans sa ligne ; le bouton garde 36 de haut.
  signStack: {
    alignItems: "center",
    justifyContent: "center",
  },
  // Recette iPhone du 08/12/2026 (Hermann, g, puis autres remarques g) : « + » (deux traits) puis « − » dont le centre est à 9 sous
  // celui du « + » ; le groupe, sans marge interne, est centré exactement dans le bouton.
  signPlus: {
    width: SIGN_ARM,
    height: SIGN_ARM,
  },
  signPlusBar: {
    position: "absolute",
    left: 0,
    top: (SIGN_ARM - SIGN_STROKE) / 2,
    width: SIGN_ARM,
    height: SIGN_STROKE,
    borderRadius: SIGN_STROKE / 2,
    backgroundColor: BAR_TEXT_COLOR,
  },
  signPlusStem: {
    position: "absolute",
    top: 0,
    left: (SIGN_ARM - SIGN_STROKE) / 2,
    width: SIGN_STROKE,
    height: SIGN_ARM,
    borderRadius: SIGN_STROKE / 2,
    backgroundColor: BAR_TEXT_COLOR,
  },
  signMinus: {
    marginTop: SIGN_CENTER_GAP - SIGN_ARM / 2 - SIGN_STROKE / 2,
    width: SIGN_ARM,
    height: SIGN_STROKE,
    borderRadius: SIGN_STROKE / 2,
    backgroundColor: BAR_TEXT_COLOR,
  },
  // Signe inactif : bleu clair (texte de la barre atténué).
  signPartOff: {
    opacity: BAR_DISABLED_OPACITY,
  },
  label: {
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: BAR_FONT_SIZE,
    color: BAR_TEXT_COLOR,
    textAlign: "center",
  },
  // D-434 : « À l'échec » sélectionné (cellule à l'échec) : même texte, en Semi Bold.
  labelSelected: {
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  labelPrimary: {
    color: colors.background,
  },
  // Décision de Hermann du 07/12/2026 : chevrons ⌃ ⌄ côte à côte dans un emplacement.
  chevronPair: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
