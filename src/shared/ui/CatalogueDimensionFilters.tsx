import { Image } from "expo-image";
import { useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AnchoredPanel } from "@/features/activities/AnchoredPanel";
import { FilterChip } from "@/features/activities/FilterSheetPrimitives";
import { CommandCircle, FilterGlyph } from "@/shared/ui/CatalogueCommands";
import { FadeView } from "@/shared/ui/Fade";
import { colors, dimensions, layout, spacing } from "@/shared/ui/tokens";

/**
 * D-722 / D-723 (DSF « Filtres des catalogues en pastilles » § 1 à § 3, DSF carte § 2 et § 3 ; demande de Hermann du 27/12/2026 :
 * « Reprends la présentation avec les composants communs, sans variante par écran ») — composants communs aux catalogues des
 * Mouvements et des Séances :
 *
 * - `DimensionFilterRow` : ligne 2 de la zone de contexte. Bouton rond du filtre global (34, toujours à l'écran ; plein dès qu'un
 *   filtre est actif, un appui efface alors tous les filtres ; sinon il ouvre la feuille des filtres globaux), puis les pastilles de
 *   dimension dans une bande à défilement horizontal qui passe derrière lui, sous un masque rond du fond de la zone.
 * - `DimensionPill` : inactive = libellé de la dimension ; active = première option + « +N », croix dans une zone tactile de 34 qui
 *   efface cette dimension seule.
 * - `DimensionMenu` : carte ancrée sous la pastille (pas une modale : ni voile, ni « OK » ; un appui à l'extérieur ferme et valide),
 *   titre, groupes en petites majuscules, puces « Nom · N », pied « N … correspondants » et « Effacer (N) » avec le symbole
 *   Réinitialiser des feuilles. Apparition et disparition : fondu standard (`FadeView`).
 */

const COMMAND = dimensions.catalogueCommand;
const PILL_HEIGHT = COMMAND.visual;
const PILL_GAP = spacing[6];
/** Masque rond autour du bouton : marge égale à l'écart entre deux pastilles. */
const MASK = COMMAND.visual + 2 * PILL_GAP;
const CLEAR_ZONE = COMMAND.visual;
const CROSS_ICON = require("../../../assets/icons/filtre-pastille-croix.svg");
const RESET_ICON = require("../../../assets/icons/filtre-reinitialiser.svg");
const ARROW_ICON = require("../../../assets/icons/filtre-menu-pointe.svg");
const ARROW = { width: 16, height: 8 } as const;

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
  maskColor,
  openKey,
  onPressRound,
  onPressPill,
  onClearPill,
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
  /** Fond de la zone de contexte, sous le bouton rond. */
  readonly maskColor: string;
  readonly openKey: string | null;
  readonly onPressRound: () => void;
  readonly onPressPill: (key: string, rect: PillRect) => void;
  readonly onClearPill: (key: string) => void;
  readonly testID: string;
}) {
  const roundTestID = roundTestIDProp ?? `${testID}-round`;
  return (
    <View style={styles.row} pointerEvents="box-none" testID={testID}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
      {/* Masque rond du fond de la zone : les pastilles passent derrière le bouton. */}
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
  return (
    <View
      style={[styles.pill, active ? styles.pillActive : null]}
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
        <Text style={[styles.pillLabel, active ? styles.pillLabelActive : null]} numberOfLines={1} testID={`${testID}-label`}>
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
  /** Menu Format : texte de la couleur du format. */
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
  testID,
}: {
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
  return (
    <AnchoredPanel placement={{ top, left: layout.screenGutter, right: layout.screenGutter }} onDismiss={onDismiss} testID={testID}>
      <FadeView>
        <Image source={ARROW_ICON} style={[styles.arrow, { left: arrowLeft }]} accessible={false} testID={`${testID}-arrow`} />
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
      </FadeView>
    </AnchoredPanel>
  );
}

const styles = StyleSheet.create({
  row: {
    height: COMMAND.touchTarget,
    justifyContent: "center",
  },
  // Les pastilles défilent jusqu'aux bords de l'écran ; elles commencent après le bouton rond.
  pillsFrame: { marginHorizontal: -layout.screenGutter, flexGrow: 0 },
  pills: {
    alignItems: "center",
    gap: PILL_GAP,
    paddingLeft: layout.screenGutter + COMMAND.visual + PILL_GAP,
    paddingRight: layout.screenGutter,
  },
  mask: {
    position: "absolute",
    left: -PILL_GAP,
    width: MASK,
    height: MASK,
    borderRadius: MASK / 2,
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
  arrow: { position: "absolute", top: -ARROW.height + 1, width: ARROW.width, height: ARROW.height, zIndex: 1 },
  // Figma `15972:29803` : carte blanche, liseré #CCD1E0, coins 16, ombre 0 / 8 / 12.
  menu: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    boxShadow: "0px 8px 12px rgba(10, 20, 79, 0.16)",
  },
  menuContent: { paddingHorizontal: 11, paddingTop: 15, gap: spacing[8] },
  // Recette du 27/12/2026 (Hermann : « Centrer le titre de la modale famille de filtre »).
  menuTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, marginBottom: spacing[4], textAlign: "center" },
  group: { gap: spacing[6] },
  groupTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, color: colors.textPrimary },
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
