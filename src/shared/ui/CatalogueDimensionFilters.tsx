import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Reanimated, { LinearTransition, ReduceMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { AnchoredPanel } from "@/features/activities/AnchoredPanel";
import { FilterChip } from "@/features/activities/FilterSheetPrimitives";
import { CommandCircle, FilterGlyph } from "@/shared/ui/CatalogueCommands";
import { FadePresence } from "@/shared/ui/Fade";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";
import { colors, dimensions, layout, spacing } from "@/shared/ui/tokens";

/**
 * D-722 / D-723 (DSF « Filtres des catalogues en pastilles » § 1 à § 3, DSF carte § 2 et § 3 ; demande de Hermann du 27/12/2026 :
 * « Reprends la présentation avec les composants communs, sans variante par écran ») — composants communs aux catalogues des
 * Mouvements et des Séances :
 *
 * - `DimensionFilterRow` : ligne 2 de la zone de contexte. Bouton rond du filtre global (34, toujours à l'écran ; plein dès qu'un
 *   filtre est actif, un appui efface alors tous les filtres ; sinon il ouvre la feuille des filtres globaux), puis les pastilles de
 *   dimension dans une bande à défilement horizontal qui commence après lui. [Bande qui passait derrière le bouton, sous un masque rond
 *   du fond de la zone — remplacé le 27/12/2026, Hermann : « Rangée de pastilles : elle ne passe plus sous le bouton rond des filtres
 *   (marge à gauche égale à la largeur du bouton, ou rangée qui commence après lui). »] Hermann, 27/12/2026 : « à modifier : lorsqu'on
 *   glisse les pastilles vers la gauche, elles disparaissent derrière le bouton filtre global, mais la forme de la disparition doit être
 *   un cercle, pas une droite » — la bande commence sous le bouton (`PILLS_FRAME_START`), un cache rond de la couleur de la bande
 *   (`maskColor`, Ø `MASK`, marge de 5 autour du bouton) masque les pastilles qui passent derrière ; au repos la première pastille reste
 *   après le bouton. [Bande coupée par une droite au bord gauche, après le bouton — remplacé.] Hermann, 27/12/2026 : « à modifier : les
 *   pastilles qui ont un filtre doivent glisser et s'aligner vers la gauche, les pastilles non sélectionnée restant à droite » —
 *   pastilles avec filtre en tête, puis les autres, chacune dans l'ordre d'origine (`orderedPillKeys`) ; glissement `LinearTransition`
 *   (`MOTION_MOVE_MS`). Ordre figé tant qu'un panneau est ouvert (la pastille ouverte ne bouge pas sous sa pointe), appliqué à la
 *   fermeture ou à l'effacement par la croix ; la rangée revient alors au début si elle avait défilé.
 * - `DimensionPill` : inactive = libellé de la dimension ; active = première option + « +N », croix dans une zone tactile de 34 qui
 *   efface cette dimension seule. Hermann, 27/12/2026 : « pastille du filtre ouvert mise en évidence (bleue) tant que son panneau est
 *   ouvert » — style actif tant que son menu est ouvert, même sans choix (sans croix).
 * - `DimensionMenu` : carte ancrée sous la pastille (pas de « OK » ; un appui à l'extérieur ferme et valide), titre, groupes au nom
 *   en texte normal, puces « Nom · N », pied « N … correspondants » (noir, nombre en gras) et « Effacer (N) » [groupes en petites
 *   majuscules — remplacés le 27/12/2026] avec le symbole Réinitialiser des feuilles. Apparition
 *   et disparition : fondu standard porté par l'hôte du menu (`FadePresence`, voile et panneau ensemble ; Hermann, 27/12/2026 : « la
 *   fenêtre des filtres doit apparaître et disparaître en fondu »). [`FadeView` sur le panneau et `FadePressable` sur le voile —
 *   remplacés le 27/12/2026 : fondus séparés, et sortie du panneau imbriquée dans une vue retirée sans fondu.] Hermann, 27/12/2026 : « voile noir 25-30 % sur l'écran derrière le panneau, rangée de
 *   filtres exceptée ; un appui sur le voile ferme le panneau ; ombre du panneau plus marquée que celle des cartes » (panneau d'un
 *   filtre : `filterRowVeil`). [« ni voile » — remplacé.] « Pointe du panneau (lien vers la pastille du filtre) : même fond que le
 *   panneau, avec le même liseré que son bord (la pointe et le panneau forment un seul contour, sans trait à leur jonction), et la même
 *   ombre. Placée sous le centre de la pastille du filtre ouvert. » [Pointe en image blanche sans liseré ni ombre — remplacé.]
 *   Menu des spécialités d'une carte de séance (Hermann, 27/12/2026 : « Il faut un voile pour le second menu ») : même voile, sur tout
 *   l'hôte (`screenVeil`) sauf la pastille de la carte, la pointe blanche au-dessus. [Sans voile — remplacé ; pastille de la carte sous
 *   le voile — remplacé le 27/12/2026.] Panneau d'un filtre : Hermann, 27/12/2026 : « voile gris : il doit tout recouvrir sauf la fenêtre
 *   et la pastille sélectionnée », corrigé par « non : il doit recouvrir tout sauf la fenêtre et les pastilles » — bandes du voile
 *   au-dessus et au-dessous de la rangée (`filterRowVeil`), et voile propre à la rangée (`onPressVeil`) sous les pastilles et sur le
 *   bouton rond. [Rangée entière hors du voile, bouton rond compris — remplacé.]
 */

const COMMAND = dimensions.catalogueCommand;
const PILL_HEIGHT = COMMAND.visual;
const PILL_GAP = spacing[6];
const CLEAR_ZONE = COMMAND.visual;
const CROSS_ICON = require("../../../assets/icons/filtre-pastille-croix.svg");
const RESET_ICON = require("../../../assets/icons/filtre-reinitialiser.svg");
const ARROW = { width: 16, height: 8 } as const;
/** Pointe : carré tourné de 45°, dont la diagonale vaut la largeur de la pointe. */
const ARROW_SQUARE = ARROW.width / Math.SQRT2;
/** Hermann, 27/12/2026 : « voile noir 25-30 % ». */
const VEIL_COLOR = "rgba(0, 0, 0, 0.27)";
/** Glissement des pastilles quand l'ordre change (règle générale des mouvements). */
const PILL_LAYOUT = LinearTransition.duration(MOTION_MOVE_MS).reduceMotion(ReduceMotion.System);
/** Cache rond derrière le bouton : bouton (34) et marge de 5 de chaque côté, soit la hauteur de la rangée (44). */
const MASK_MARGIN = (COMMAND.touchTarget - COMMAND.visual) / 2;
export const MASK = COMMAND.visual + 2 * MASK_MARGIN;
/**
 * Début de la bande défilante, depuis le bord gauche du bouton : là où le bord du cache rond coupe le haut et le bas des pastilles
 * (rayon 22, demi-hauteur 17 : 17 − √(22² − 17²) ≈ 3,04, arrondi à 4). À gauche de ce point, rien de la bande n'est hors du cache :
 * la disparition suit le cercle, jamais une droite.
 */
export const PILLS_FRAME_START = Math.ceil(COMMAND.visual / 2 - Math.sqrt((MASK / 2) ** 2 - (PILL_HEIGHT / 2) ** 2));
/** Première pastille au repos : après le bouton et un écart (34 + 6), comme avant. */
export const PILLS_REST_LEFT = COMMAND.visual + PILL_GAP;
/**
 * Hermann, 27/12/2026 : « ombre du panneau plus marquée que celle des cartes ». Cartes des catalogues : 0 / 2 / 10, #1A1A26 à 8 % ;
 * aucun jeton d'ombre plus forte dans `tokens.ts` : réglage local. [0 / 8 / 12, rgba(10, 20, 79, 0.16) — remplacé.]
 */
const MENU_SHADOW = "0px 12px 24px rgba(10, 20, 79, 0.28)";

/** Rectangle d'une pastille dans la fenêtre, pour ancrer son menu. */
export type PillRect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

export type DimensionPillSpec = {
  readonly key: string;
  /** Libellé de la dimension (pastille inactive). */
  readonly label: string;
  /** Première option choisie et « +N » ; `null` : dimension sans choix. */
  readonly activeLabel: string | null;
  readonly clearLabel: string;
};

/**
 * Rectangle de la zone touchée, dans la fenêtre, tiré de l'appui (`pageX - locationX`, `pageY - locationY`) et de sa taille mesurée à
 * la mise en page : synchrone, sans mesure asynchrone. Sans coordonnées (appui simulé) : origine.
 */
export function pressedRect(
  event: { readonly nativeEvent?: { readonly pageX?: number; readonly pageY?: number; readonly locationX?: number; readonly locationY?: number } } | undefined,
  size: { readonly width: number; readonly height: number },
): PillRect {
  const native = event?.nativeEvent;
  const x = native?.pageX !== undefined && native.locationX !== undefined ? native.pageX - native.locationX : 0;
  const y = native?.pageY !== undefined && native.locationY !== undefined ? native.pageY - native.locationY : 0;
  return { x, y, width: size.width, height: size.height };
}

/** « Renforcement », « Dos +1 » : première option choisie (ordre du référentiel), « +N » pour les autres. */
export function dimensionPillLabel(selectedLabels: readonly string[]): string | null {
  if (selectedLabels.length === 0) return null;
  return selectedLabels.length === 1 ? selectedLabels[0]! : `${selectedLabels[0]} +${selectedLabels.length - 1}`;
}

/**
 * Hermann, 27/12/2026 : « les pastilles qui ont un filtre doivent glisser et s'aligner vers la gauche, les pastilles non sélectionnée
 * restant à droite ». Pastilles avec au moins un choix en tête, puis les autres, chacune dans l'ordre d'origine.
 */
export function orderedPillKeys(pills: readonly DimensionPillSpec[]): string[] {
  return [...pills.filter((pill) => pill.activeLabel !== null), ...pills.filter((pill) => pill.activeLabel === null)].map((pill) => pill.key);
}

function sameKeys(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

export function DimensionFilterRow({
  pills,
  filterActive,
  roundLabel,
  roundClearLabel,
  maskColor,
  openKey,
  onPressRound,
  onPressPill,
  onMeasurePill,
  onClearPill,
  onScrollPills,
  onPressVeil,
  testID,
  roundTestID: roundTestIDProp,
}: {
  /** Couleur du fond de la bande : cache rond derrière le bouton. */
  readonly maskColor: string;
  /**
   * Hermann, 27/12/2026 : « voile gris : il doit tout recouvrir sauf la fenêtre et la pastille sélectionnée », puis « non : il doit
   * recouvrir tout sauf la fenêtre et les pastilles ». Panneau ouvert : la rangée porte son propre voile, sous les pastilles et
   * au-dessus du bouton rond et du fond de la bande ; un appui sur ce voile ferme le panneau (choix gardés). Absent : pas de voile.
   */
  readonly onPressVeil?: () => void;
  /** Identifiant du bouton rond (celui de l'ancienne commande Filtrer, pour les deux catalogues). */
  readonly roundTestID?: string;
  readonly pills: readonly DimensionPillSpec[];
  /** Au moins un filtre actif (pastilles ou feuille globale) : bouton rond plein. */
  readonly filterActive: boolean;
  readonly roundLabel: string;
  readonly roundClearLabel: string;
  readonly openKey: string | null;
  readonly onPressRound: () => void;
  readonly onPressPill: (key: string, rect: PillRect) => void;
  /**
   * Rectangle exact de la pastille dans la fenêtre, mesuré juste après l'appui. `pressedRect` part du point touché, relatif à
   * l'élément touché (le libellé, plus bas que le haut de la pastille) : voile et pointe décalés d'environ 8 points. Hermann,
   * 27/12/2026 : « Corrige le voile, je vois que tu utilises trois bandes », puis « Le voile ne marche pas ».
   */
  readonly onMeasurePill?: (key: string, rect: PillRect) => void;
  readonly onClearPill: (key: string) => void;
  /** Décalage horizontal de la bande : la pointe du menu ouvert suit la pastille quand la rangée défile. */
  readonly onScrollPills?: (offsetX: number) => void;
  readonly testID: string;
}) {
  const roundTestID = roundTestIDProp ?? `${testID}-round`;
  // Ordre affiché : figé tant qu'un panneau est ouvert, recalculé dès qu'aucun ne l'est (fermeture, croix panneau fermé).
  const natural = orderedPillKeys(pills);
  const [order, setOrder] = useState(natural);
  if (openKey === null && !sameKeys(order, natural)) setOrder(natural);
  const byKey = new Map(pills.map((pill) => [pill.key, pill] as const));
  // Pastille apparue panneau ouvert (Famille gestuelle proposée par une Zone) : à sa place d'origine, après sa voisine de gauche.
  const shownKeys = order.filter((key) => byKey.has(key));
  pills.forEach((pill, index) => {
    if (shownKeys.includes(pill.key)) return;
    const before = pills.slice(0, index).reverse().find((other) => shownKeys.includes(other.key));
    shownKeys.splice(before === undefined ? 0 : shownKeys.indexOf(before.key) + 1, 0, pill.key);
  });
  const shown = shownKeys.map((key) => byKey.get(key)!);
  // Après un nouvel ordre, la rangée revient au début si elle avait défilé, pour montrer les pastilles actives.
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(0);
  const orderSignature = order.join("|");
  const shownSignature = useRef(orderSignature);
  useEffect(() => {
    if (shownSignature.current === orderSignature) return;
    shownSignature.current = orderSignature;
    if (scrollX.current > 0) scrollRef.current?.scrollTo({ x: 0, animated: true });
  }, [orderSignature]);
  // Hermann, 27/12/2026 : « Il faut que le voile reste et que les deux fenêtres transitionnent sans couture » : le voile de la rangée
  // ne dépend que de l'ouverture d'un panneau, pas de la pastille ouverte. [Clé = pastille ouverte (nouveau fondu à chaque passage
  // d'une pastille à une autre) — remplacé.]
  const veilKey = onPressVeil === undefined || openKey === null ? null : "open";
  return (
    <View style={styles.row} pointerEvents="box-none" testID={testID}>
      {/* Voile de la rangée, sous les pastilles : fond de la bande (écarts, fin de bande, marges). */}
      <FadePresence contentKey={veilKey} style={styles.rowVeil} testID={`${testID}-veil-fade`}>
        <Pressable onPress={onPressVeil} accessible={false} style={styles.rowVeilFill} testID={`${testID}-veil`} />
      </FadePresence>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollX.current = event.nativeEvent.contentOffset.x;
          onScrollPills?.(event.nativeEvent.contentOffset.x);
        }}
        style={styles.pillsFrame}
        contentContainerStyle={styles.pills}
        testID={`${testID}-pills`}
      >
        {shown.map((pill) => (
          <Reanimated.View key={pill.key} layout={PILL_LAYOUT}>
            <DimensionPill
              spec={pill}
              open={openKey === pill.key}
              onPress={(rect) => onPressPill(pill.key, rect)}
              onMeasured={(rect) => onMeasurePill?.(pill.key, rect)}
              onClear={() => onClearPill(pill.key)}
              testID={`${testID}-pill-${pill.key}`}
            />
          </Reanimated.View>
        ))}
      </ScrollView>
      {/* Cache rond de la couleur de la bande : les pastilles qui défilent vers la gauche disparaissent derrière le bouton selon un cercle. */}
      <View style={[styles.mask, { backgroundColor: maskColor }]} pointerEvents="none" testID={`${testID}-mask`} />
      <View style={styles.round}>
        {filterActive ? (
          <Pressable
            onPress={onPressRound}
            accessibilityRole="button"
            accessibilityLabel={roundClearLabel}
            accessibilityState={{ selected: true }}
            hitSlop={(COMMAND.touchTarget - COMMAND.visual) / 2}
            style={styles.roundActive}
            testID={roundTestID}
          >
            <FilterGlyph color={colors.background} testID={`${roundTestID}-icon`} />
          </Pressable>
        ) : (
          <CommandCircle label={roundLabel} icon="filter" onPress={onPressRound} testID={roundTestID} />
        )}
      </View>
      {/* Voile du bouton rond et de son cache, au-dessus d'eux : pas de tache claire dans le voile ; un appui ferme le panneau. */}
      <FadePresence contentKey={veilKey} style={styles.maskVeil} testID={`${testID}-mask-veil-fade`}>
        <Pressable onPress={onPressVeil} accessible={false} style={styles.maskVeilFill} testID={`${testID}-mask-veil`} />
      </FadePresence>
    </View>
  );
}

function DimensionPill({
  spec,
  open,
  onPress,
  onMeasured,
  onClear,
  testID,
}: {
  readonly spec: DimensionPillSpec;
  readonly open: boolean;
  readonly onPress: (rect: PillRect) => void;
  readonly onMeasured?: (rect: PillRect) => void;
  readonly onClear: () => void;
  readonly testID: string;
}) {
  // Taille de la pastille (zone du libellé et croix) ; l'appui ancre le menu sous toute la pastille.
  const size = useRef<{ width: number; height: number }>({ width: 0, height: PILL_HEIGHT });
  const frame = useRef<View>(null);
  const active = spec.activeLabel !== null;
  // Pastille ouverte : en évidence (style actif), même sans choix.
  const highlighted = active || open;
  return (
    <View
      ref={frame}
      style={[styles.pill, highlighted ? styles.pillActive : null]}
      onLayout={(event) => {
        size.current = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
      }}
      testID={testID}
    >
      <Pressable
        onPress={(event) => {
          onPress(pressedRect(event, size.current));
          frame.current?.measureInWindow?.((x, y, width, height) => {
            if (width > 0 && height > 0) onMeasured?.({ x, y, width, height });
          });
        }}
        accessibilityRole="button"
        accessibilityLabel={active ? `${spec.label}, ${spec.activeLabel}` : spec.label}
        accessibilityState={{ expanded: open, selected: active }}
        hitSlop={{ top: (COMMAND.touchTarget - PILL_HEIGHT) / 2, bottom: (COMMAND.touchTarget - PILL_HEIGHT) / 2 }}
        style={[styles.pillLabelZone, active ? styles.pillLabelZoneActive : null]}
        testID={`${testID}-open`}
      >
        <Text style={[styles.pillLabel, highlighted ? styles.pillLabelActive : null]} numberOfLines={1} testID={`${testID}-label`}>
          {spec.activeLabel ?? spec.label}
        </Text>
      </Pressable>
      {active ? (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel={spec.clearLabel}
          hitSlop={{ top: (COMMAND.touchTarget - PILL_HEIGHT) / 2, bottom: (COMMAND.touchTarget - PILL_HEIGHT) / 2 }}
          style={styles.clearZone}
          testID={`${testID}-clear`}
        >
          <View style={styles.clearSeparator} />
          <Image source={CROSS_ICON} style={styles.cross} accessible={false} />
        </Pressable>
      ) : null}
    </View>
  );
}

export type DimensionMenuOption = {
  readonly id: string;
  readonly label: string;
  /** Résultat si l'option est ajoutée ; `null` : menu sans chiffres (spécialités d'une séance). */
  readonly count: number | null;
  /** Menu Format : couleur du format (cercle plein à gauche du texte, 27/12/2026). */
  readonly color?: string;
};
export type DimensionMenuGroup = { readonly id: string; readonly label: string; readonly options: readonly DimensionMenuOption[] };

/**
 * Titre d'un groupe, en texte normal (Hermann, 27/12/2026 : « écrire le nom de la famille en texte normal (pas de petites majuscules) »).
 * [Petites majuscules, première lettre à 15, le reste à 12 — remplacé.]
 */
function GroupTitle({ text, testID }: { readonly text: string; readonly testID: string }) {
  if (text.length === 0) return null;
  return (
    <Text style={styles.groupTitle} accessibilityRole="header" testID={testID}>
      {text}
    </Text>
  );
}

/**
 * Hermann, 27/12/2026 : « écrire la dernière ligne en noir, en gras pour le nombre ». « 12 séances correspondantes » : le nombre de tête
 * en gras, le reste en graisse normale. [Texte gris `filterMenuCount`, sans gras — remplacé.]
 */
function FooterCount({ label, testID }: { readonly label: string; readonly testID: string }) {
  const match = /^(\d+)(.*)$/su.exec(label);
  return (
    <Text style={styles.footerLabel} numberOfLines={1} accessibilityLabel={label} testID={testID}>
      {match === null ? (
        label
      ) : (
        <>
          <Text style={styles.footerCount} testID={`${testID}-number`}>
            {match[1]}
          </Text>
          {match[2]}
        </>
      )}
    </Text>
  );
}

/** Rayon des coins de la pastille d'une carte de séance (16, plafonné à la demi-hauteur). */
const CARD_PILL_RADIUS = 16;

/**
 * Voile plein de l'hôte (`width` × `height`) avec un trou à la forme de la pastille (rectangle aux coins arrondis), en règle pair-impair.
 * Hermann, 27/12/2026 : « il doit tout recouvrir sauf la fenêtre et la pastille sélectionnée ».
 */
/**
 * Voile d'un panneau de filtre de la rangée : tout l'hôte sauf la bande de la rangée (qui porte son propre voile, sous les pastilles) ;
 * un appui ferme et valide. Rendu par l'appelant hors du panneau, dans un fondu qui ne dépend que de l'ouverture : il reste en place
 * pendant le fondu enchaîné d'un panneau à un autre (Hermann, 27/12/2026). Repère : celui de l'hôte du panneau (`anchor.hostTop`).
 */
export function FilterRowVeil({ anchor, onDismiss, testID }: { readonly anchor: PillRect & { readonly hostTop: number }; readonly onDismiss: () => void; readonly testID: string }) {
  const rowTop = anchor.y - anchor.hostTop + anchor.height / 2 - COMMAND.touchTarget / 2;
  return (
    <>
      <Pressable onPress={onDismiss} accessible={false} style={[styles.veil, { top: 0, height: Math.max(0, rowTop) }]} testID={`${testID}-outside`} />
      <Pressable onPress={onDismiss} accessible={false} style={[styles.veil, { top: rowTop + COMMAND.touchTarget, bottom: 0 }]} testID={`${testID}-outside-below`} />
    </>
  );
}

export function veilWithHole(width: number, height: number, hole: PillRect): string {
  const r = Math.max(0, Math.min(CARD_PILL_RADIUS, hole.height / 2, hole.width / 2));
  const { x, y, width: w, height: h } = hole;
  return (
    `M0 0H${width}V${height}H0Z` +
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

export function DimensionMenu({
  anchor,
  title,
  groups,
  selected,
  onToggle,
  footerLabel,
  footerAction,
  onDismiss,
  filterRowVeil = false,
  screenVeil = false,
  testID,
}: {
  /**
   * Panneau d'un filtre de la rangée : voile noir derrière le panneau, sur tout l'hôte sauf la bande de la rangée (hauteur de la zone
   * tactile, centrée sur la pastille), qui reste visible et touchable ; un appui sur le voile ferme et valide.
   */
  readonly filterRowVeil?: boolean;
  /**
   * Menu hors de la rangée (spécialités d'une carte de séance) : même voile, sur tout l'hôte sauf la pastille de la carte (Hermann,
   * 27/12/2026 : « il doit tout recouvrir sauf la fenêtre et la pastille sélectionnée ») ; un appui sur le voile, pastille comprise,
   * ferme. [Voile sur tout l'hôte, pastille comprise — remplacé.]
   */
  readonly screenVeil?: boolean;
  /** Pastille ouverte (fenêtre) ; le menu est rendu dans un hôte qui couvre l'écran (`hostTop` : haut de l'hôte dans la fenêtre). */
  readonly anchor: PillRect & { readonly hostTop: number };
  /**
   * Titre du panneau (« Spécialités »…), centré. Hermann, 27/12/2026 : « Fenêtres de filtre : Retirer le titre », puis « ne pas retirer
   * le titre des fenêtre de filtre » : il reste affiché.
   */
  readonly title: string;
  readonly groups: readonly DimensionMenuGroup[];
  readonly selected: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  /** « N mouvements correspondants » ; `null` : aucun compteur. */
  readonly footerLabel: string | null;
  /** « Effacer (N) » (option choisie) ou « Recalculer » (spécialités figées) ; `null` : aucune action. */
  readonly footerAction: { readonly label: string; readonly onPress: () => void } | null;
  readonly onDismiss: () => void;
  readonly testID: string;
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const top = anchor.y - anchor.hostTop + anchor.height + ARROW.height;
  const arrowCenter = anchor.x + anchor.width / 2;
  const arrowLeft = Math.min(Math.max(arrowCenter - ARROW.width / 2 - layout.screenGutter, spacing[12]), windowWidth - 2 * layout.screenGutter - ARROW.width - spacing[12]);
  // Carré de la pointe : centré sur la ligne du bord haut du panneau, sous le centre de la pastille.
  const arrowSquare = { left: arrowLeft + (ARROW.width - ARROW_SQUARE) / 2, top: -ARROW_SQUARE / 2 };
  // Voile d'un panneau de la rangée : rendu hors du panneau par l'appelant (`FilterRowVeil`), pour rester en place quand on passe d'une
  // pastille à une autre (Hermann, 27/12/2026 : « Il faut que le voile reste »). [Voile dans le panneau — remplacé.]
  const veil = filterRowVeil ? null : screenVeil ? (
    <Pressable onPress={onDismiss} accessible={false} style={StyleSheet.absoluteFill} testID={`${testID}-outside`}>
      <Svg width={windowWidth} height={windowHeight} pointerEvents="none">
        <Path d={veilWithHole(windowWidth, windowHeight, { x: anchor.x, y: anchor.y - anchor.hostTop, width: anchor.width, height: anchor.height })} fill={VEIL_COLOR} fillRule="evenodd" testID={`${testID}-outside-shape`} />
      </Svg>
    </Pressable>
  ) : undefined;
  return (
    <AnchoredPanel placement={{ top, left: layout.screenGutter, right: layout.screenGutter }} onDismiss={onDismiss} outside={veil} testID={testID}>
      <View>
        {/* Pointe en un seul contour avec le panneau : un carré tourné porte l'ombre, sous le panneau ; un second, sans ombre, posé
            sur le panneau, porte le liseré de ses deux côtés hauts et recouvre le bord du panneau à la jonction. */}
        <View style={[styles.arrowSquare, styles.arrowShadow, arrowSquare]} pointerEvents="none" testID={`${testID}-arrow-shadow`} />
        <View style={styles.menu}>
          <ScrollView style={{ maxHeight: Math.max(160, windowHeight - top - anchor.hostTop - 140) }} contentContainerStyle={styles.menuContent} bounces={false}>
            <Text style={styles.menuTitle} accessibilityRole="header" testID={`${testID}-title`}>
              {title}
            </Text>
            {groups.map((group) => (
              <View key={group.id} style={styles.group} testID={`${testID}-group-${group.id}`}>
                <GroupTitle text={group.label} testID={`${testID}-group-${group.id}-title`} />
                <View style={styles.options}>
                  {group.options.map((option) => {
                    const isSelected = selected.has(option.id);
                    // Puce à 0 : grisée et non sélectionnable ; déjà choisie, elle reste décochable.
                    const unavailable = option.count === 0 && !isSelected;
                    return (
                      <FilterChip
                        key={option.id}
                        compact
                        label={option.count === null ? option.label : `${option.label} · ${option.count}`}
                        selected={isSelected}
                        disabled={unavailable}
                        {...(option.color !== undefined ? { labelColor: option.color } : {})}
                        onPress={() => onToggle(option.id)}
                        testID={`${testID}-option-${option.id}`}
                      />
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
          {footerLabel !== null || footerAction !== null ? (
            <View style={styles.footer} testID={`${testID}-footer`}>
              <FooterCount label={footerLabel ?? ""} testID={`${testID}-count`} />
              {footerAction !== null ? (
                <Pressable
                  onPress={footerAction.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={footerAction.label}
                  hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                  style={styles.footerAction}
                  testID={`${testID}-action`}
                >
                  <Image source={RESET_ICON} style={styles.resetIcon} contentFit="contain" accessible={false} />
                  <Text style={styles.footerActionLabel}>{footerAction.label}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
        <View style={[styles.arrowSquare, styles.arrowCover, arrowSquare]} pointerEvents="none" testID={`${testID}-arrow`} />
      </View>
    </AnchoredPanel>
  );
}

const styles = StyleSheet.create({
  row: {
    height: COMMAND.touchTarget,
    justifyContent: "center",
  },
  // La bande commence sous le bouton rond (`PILLS_FRAME_START`), la première pastille après lui (34 + 6), et défile jusqu'au bord droit
  // de l'écran. [Bande à `marginLeft` 34 + 6, coupée par une droite — remplacé le 27/12/2026.]
  pillsFrame: { marginLeft: PILLS_FRAME_START, marginRight: -layout.screenGutter, flexGrow: 0 },
  pills: {
    alignItems: "center",
    gap: PILL_GAP,
    paddingLeft: PILLS_REST_LEFT - PILLS_FRAME_START,
    paddingRight: layout.screenGutter,
  },
  mask: {
    position: "absolute",
    left: COMMAND.visual / 2 - MASK / 2,
    top: (COMMAND.touchTarget - MASK) / 2,
    width: MASK,
    height: MASK,
    borderRadius: MASK / 2,
  },
  maskVeil: {
    position: "absolute",
    left: COMMAND.visual / 2 - MASK / 2,
    top: (COMMAND.touchTarget - MASK) / 2,
    width: MASK,
    height: MASK,
  },
  maskVeilFill: { ...StyleSheet.absoluteFill, borderRadius: MASK / 2, backgroundColor: VEIL_COLOR },
  // Toute la rangée, d'un bord de l'écran à l'autre (la zone de contexte a la marge `screenGutter`).
  rowVeil: { position: "absolute", top: 0, bottom: 0, left: -layout.screenGutter, right: -layout.screenGutter },
  rowVeilFill: { ...StyleSheet.absoluteFill, backgroundColor: VEIL_COLOR },
  round: { position: "absolute", left: 0 },
  roundActive: {
    width: COMMAND.visual,
    height: COMMAND.visual,
    borderRadius: COMMAND.radius,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  // Figma `15972:29673` / `15972:29685` : 34 de haut, rayon 15, Inter Medium 13.
  pill: {
    height: PILL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.filterPillActiveSurface },
  pillLabelZone: { height: "100%", justifyContent: "center", paddingHorizontal: spacing[10] },
  pillLabelZoneActive: { paddingRight: spacing[4] },
  pillLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.textPrimary },
  pillLabelActive: { color: colors.primary },
  clearZone: { width: CLEAR_ZONE, height: "100%", alignItems: "center", justifyContent: "center" },
  clearSeparator: { position: "absolute", left: 0, top: 8, width: 1, height: 18, backgroundColor: colors.filterPillSeparator },
  cross: { width: 10, height: 10 },
  veil: { position: "absolute", left: 0, right: 0, backgroundColor: VEIL_COLOR },
  arrowSquare: {
    position: "absolute",
    width: ARROW_SQUARE,
    height: ARROW_SQUARE,
    backgroundColor: colors.background,
    transform: [{ rotate: "45deg" }],
  },
  arrowShadow: { boxShadow: MENU_SHADOW },
  // Liseré des côtés haut et gauche du carré : après rotation, les deux côtés de la pointe.
  arrowCover: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.cardsBorder },
  // Figma `15972:29803` : carte blanche, liseré #CCD1E0, coins 16 ; ombre renforcée le 27/12/2026 (`MENU_SHADOW`).
  menu: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    boxShadow: MENU_SHADOW,
  },
  menuContent: { paddingHorizontal: 11, paddingTop: 15, gap: spacing[8] },
  // Recette du 27/12/2026 (Hermann : « Centrer le titre de la modale famille de filtre »).
  menuTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, marginBottom: spacing[4], textAlign: "center" },
  group: { gap: spacing[6] },
  // Hermann, 27/12/2026 : « augmenter l'espace avant et après chaque titre de section de 4px » — avant 8 → 12, après 6 → 10.
  // Hermann, 27/12/2026 : « augmenter l'espace avant les noms de 6px, et après de 4px » — avant 12 → 18 (écart 8 + 10 ; sous le titre
  // du panneau 16 → 22), après 10 → 14 (écart 6 + 8). [Marges 4 / 4 — remplacées.]
  // Hermann, 27/12 : « Augmente la taille des titre de famille dans la fenêtre, à la taille du titre de la fenêtre » (15, comme menuTitle).
  groupTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, marginTop: spacing[10], marginBottom: spacing[8] },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing[8] },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 11,
    marginTop: spacing[12],
    paddingVertical: spacing[12],
    borderTopWidth: 1,
    borderTopColor: colors.filterMenuDivider,
    gap: spacing[8],
  },
  footerLabel: { flexShrink: 1, fontFamily: "Inter_400Regular", fontSize: 13, color: colors.textPrimary },
  footerCount: { fontFamily: "Inter_700Bold", fontWeight: "700" },
  footerAction: { flexDirection: "row", alignItems: "center", gap: spacing[6] },
  resetIcon: { width: 21, height: 16 },
  footerActionLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.primary },
});
