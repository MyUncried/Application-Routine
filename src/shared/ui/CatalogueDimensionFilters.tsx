import { Image } from "expo-image";
import { useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AnchoredPanel } from "@/features/activities/AnchoredPanel";
import { FilterChip } from "@/features/activities/FilterSheetPrimitives";
import { CommandCircle, FilterGlyph } from "@/shared/ui/CatalogueCommands";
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
 *   (marge à gauche égale à la largeur du bouton, ou rangée qui commence après lui). »]
 * - `DimensionPill` : inactive = libellé de la dimension ; active = première option + « +N », croix dans une zone tactile de 34 qui
 *   efface cette dimension seule. Hermann, 27/12/2026 : « pastille du filtre ouvert mise en évidence (bleue) tant que son panneau est
 *   ouvert » — style actif tant que son menu est ouvert, même sans choix (sans croix).
 * - `DimensionMenu` : carte ancrée sous la pastille (pas de « OK » ; un appui à l'extérieur ferme et valide), titre, groupes en petites
 *   majuscules, puces « Nom · N », pied « N … correspondants » et « Effacer (N) » avec le symbole Réinitialiser des feuilles. Apparition
 *   et disparition : fondu standard porté par l'hôte du menu (`FadePresence`, voile et panneau ensemble ; Hermann, 27/12/2026 : « la
 *   fenêtre des filtres doit apparaître et disparaître en fondu »). [`FadeView` sur le panneau et `FadePressable` sur le voile —
 *   remplacés le 27/12/2026 : fondus séparés, et sortie du panneau imbriquée dans une vue retirée sans fondu.] Hermann, 27/12/2026 : « voile noir 25-30 % sur l'écran derrière le panneau, rangée de
 *   filtres exceptée ; un appui sur le voile ferme le panneau ; ombre du panneau plus marquée que celle des cartes » (panneau d'un
 *   filtre : `filterRowVeil`). [« ni voile » — remplacé.] « Pointe du panneau (lien vers la pastille du filtre) : même fond que le
 *   panneau, avec le même liseré que son bord (la pointe et le panneau forment un seul contour, sans trait à leur jonction), et la même
 *   ombre. Placée sous le centre de la pastille du filtre ouvert. » [Pointe en image blanche sans liseré ni ombre — remplacé.]
 *   Menu des spécialités d'une carte de séance (Hermann, 27/12/2026 : « Il faut un voile pour le second menu ») : même voile, sur tout
 *   l'hôte (`screenVeil`) ; la pastille de la carte reste visible sous le voile, la pointe blanche au-dessus. [Sans voile — remplacé.]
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

export function DimensionFilterRow({
  pills,
  filterActive,
  roundLabel,
  roundClearLabel,
  openKey,
  onPressRound,
  onPressPill,
  onClearPill,
  onScrollPills,
  testID,
  roundTestID: roundTestIDProp,
}: {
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
  readonly onClearPill: (key: string) => void;
  /** Décalage horizontal de la bande : la pointe du menu ouvert suit la pastille quand la rangée défile. */
  readonly onScrollPills?: (offsetX: number) => void;
  readonly testID: string;
}) {
  const roundTestID = roundTestIDProp ?? `${testID}-round`;
  return (
    <View style={styles.row} pointerEvents="box-none" testID={testID}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={onScrollPills === undefined ? undefined : (event) => onScrollPills(event.nativeEvent.contentOffset.x)}
        style={styles.pillsFrame}
        contentContainerStyle={styles.pills}
        testID={`${testID}-pills`}
      >
        {pills.map((pill) => (
          <DimensionPill
            key={pill.key}
            spec={pill}
            open={openKey === pill.key}
            onPress={(rect) => onPressPill(pill.key, rect)}
            onClear={() => onClearPill(pill.key)}
            testID={`${testID}-pill-${pill.key}`}
          />
        ))}
      </ScrollView>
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
    </View>
  );
}

function DimensionPill({
  spec,
  open,
  onPress,
  onClear,
  testID,
}: {
  readonly spec: DimensionPillSpec;
  readonly open: boolean;
  readonly onPress: (rect: PillRect) => void;
  readonly onClear: () => void;
  readonly testID: string;
}) {
  // Taille de la pastille (zone du libellé et croix) ; l'appui ancre le menu sous toute la pastille.
  const size = useRef<{ width: number; height: number }>({ width: 0, height: PILL_HEIGHT });
  const active = spec.activeLabel !== null;
  // Pastille ouverte : en évidence (style actif), même sans choix.
  const highlighted = active || open;
  return (
    <View
      style={[styles.pill, highlighted ? styles.pillActive : null]}
      onLayout={(event) => {
        size.current = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
      }}
      testID={testID}
    >
      <Pressable
        onPress={(event) => onPress(pressedRect(event, size.current))}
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

/** Groupe en petites majuscules : première lettre à 15, le reste à 12. */
function SmallCaps({ text, testID }: { readonly text: string; readonly testID: string }) {
  if (text.length === 0) return null;
  const upper = text.toLocaleUpperCase("fr-FR");
  return (
    <Text style={styles.groupTitle} accessibilityRole="header" accessibilityLabel={text} testID={testID}>
      <Text style={styles.groupTitleFirst}>{upper.charAt(0)}</Text>
      {upper.slice(1)}
    </Text>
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
  /** Menu hors de la rangée (spécialités d'une carte de séance) : même voile, sur tout l'hôte ; un appui sur le voile ferme. */
  readonly screenVeil?: boolean;
  /** Pastille ouverte (fenêtre) ; le menu est rendu dans un hôte qui couvre l'écran (`hostTop` : haut de l'hôte dans la fenêtre). */
  readonly anchor: PillRect & { readonly hostTop: number };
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
  const rowTop = anchor.y - anchor.hostTop + anchor.height / 2 - COMMAND.touchTarget / 2;
  const veil = filterRowVeil ? (
    <>
      <Pressable onPress={onDismiss} accessible={false} style={[styles.veil, { top: 0, height: Math.max(0, rowTop) }]} testID={`${testID}-outside`} />
      <Pressable onPress={onDismiss} accessible={false} style={[styles.veil, { top: rowTop + COMMAND.touchTarget, bottom: 0 }]} testID={`${testID}-outside-below`} />
    </>
  ) : screenVeil ? (
    <Pressable onPress={onDismiss} accessible={false} style={[styles.veil, { top: 0, bottom: 0 }]} testID={`${testID}-outside`} />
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
                <SmallCaps text={group.label} testID={`${testID}-group-${group.id}-title`} />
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
              <Text style={styles.footerLabel} numberOfLines={1} testID={`${testID}-count`}>
                {footerLabel ?? ""}
              </Text>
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
  // La bande commence après le bouton rond (largeur du bouton et écart entre deux pastilles) et défile jusqu'au bord droit de l'écran.
  pillsFrame: { marginLeft: COMMAND.visual + PILL_GAP, marginRight: -layout.screenGutter, flexGrow: 0 },
  pills: {
    alignItems: "center",
    gap: PILL_GAP,
    paddingRight: layout.screenGutter,
  },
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
  groupTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: colors.textPrimary, marginTop: spacing[4], marginBottom: spacing[4] },
  groupTitleFirst: { fontSize: 15 },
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
  footerLabel: { flexShrink: 1, fontFamily: "Inter_400Regular", fontSize: 13, color: colors.filterMenuCount },
  footerAction: { flexDirection: "row", alignItems: "center", gap: spacing[6] },
  resetIcon: { width: 21, height: 16 },
  footerActionLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.primary },
});
