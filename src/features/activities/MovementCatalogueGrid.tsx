import { Image } from "expo-image";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Reanimated from "react-native-reanimated";

import { MediaPreview, firstMediaPreviewSource, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { strings } from "@/shared/i18n";
import { colors, fixedRadii, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { useCardPress } from "@/shared/ui/useCardPress";

import type { MovementCatalogueEntry } from "./MovementCatalogueService";
import { NEW_BADGES, useShownMovementCatalogue, type KnownMovementCatalogue, type NewState } from "./MovementCatalogueList";
import {
  allMovementsCount,
  applyMovementCounter,
  movementCatalogueSummary,
  pileKeysOf,
  type MovementCatalogueSummary,
  type MovementCounter,
} from "./movementCatalogueCounters";
import type { MovementLabels } from "./movementCatalogueLabels";
import { visibleMovementItems, type MovementCatalogueFilters, type MovementCatalogueItem, type MovementDimensionData } from "./movementCatalogueView";
import { FadeOnKeyChange, FadeView } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";

const t = strings.screens.movement.catalogue;

/**
 * Grille de photos du catalogue des Mouvements à deux colonnes — nouvelle présentation de Hermann du 23/12/2026 (chapitres 07
 * et 13, CE-MVT-03 ; Figma « Mouvement — Catalogue — Grille — 2 colonnes » `12530:27177`, carte `15780:31060`).
 * [Quatre colonnes, 16/11/2026 — remplacées ; piles, liseré, badge et règles de la grille repris sans changement.]
 *
 * - **Même collection que la liste** : `useMovementCatalogue` → `visibleMovementItems` → `applyMovementCounter`, compteurs
 *   remontés par `movementCatalogueSummary` (CE-CAT-CTX-01) ; recherche, filtres et compteurs inchangés.
 * - **Carte** : fond blanc, rayon 12, ombre de la carte liste ; photo de 115 sur toute la largeur (même source que la carte
 *   liste, `firstMediaPreviewSource`), étiquette de la catégorie en bas à gauche de la photo ; nom Semi Bold 15 sur deux lignes
 *   au plus, puis zones corporelles sur une ligne ; ni niveau ni description.
 * - **Rangées** : deux colonnes séparées de 12, rangées séparées de 16 (liste native `FlatList`, `numColumns`) ; les deux
 *   cartes d'une rangée ont la même hauteur (177, ou 195 quand un nom prend deux lignes).
 * - **Pile repliée** : une seule feuille sous la carte de tête, décalée de 4 vers le bas et de 5 de chaque côté. Un appui la
 *   déploie : ses niveaux prennent leur place dans le flux de la grille, les cartes suivantes se décalent ; un liseré bleu
 *   sous la rangée relie les niveaux de la famille. Un appui sur le liseré la referme. [Pile déployée non dessinée en deux
 *   colonnes : liseré repris de l'écran à trois colonnes `12478:26998` (3 de haut, bleu KODJO à 60 %, rayon 2), centré dans
 *   l'écart entre les rangées — choix de mise en page signalé au rapport de mission, sans règle nouvelle.]
 * - **Badge « New »** (D-510) : en bas à droite de la carte, collé au coin, forme de la liste réduite à 62 % ; « New ↓ » sur la
 *   tête d'une pile repliée dont un niveau caché est nouveau.
 * - Les actions de la liste (glissé, ajout d'un niveau, déplacement, création de famille) ne sont pas proposées en grille
 *   (CE-MVT-03 : « ne sont pas redessinées pour la grille »).
 */
export function MovementCatalogueGrid({
  reloadToken,
  query,
  filters,
  counter,
  onSummaryChange,
  onOpenMovement,
  newMovementIds,
  scrollTarget = null,
  onScrollTargetHandled,
  topInset,
  bottomInset = 0,
  fromMemory = false,
  dimensionData,
  known,
}: {
  /**
   * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
   * je pensais que c'était réglé. ») : entrées, catégories et zones déjà lues par l'écran hôte, comme en liste (`known`). Absent :
   * comportement d'avant.
   */
  readonly known?: KnownMovementCatalogue;
  /**
   * D-722 (Hermann, 27/12/2026) : valeurs Spécialité, Famille gestuelle et Matériel des Mouvements, pour les filtres de ces dimensions.
   * Absent : aucune valeur (comportement d'avant).
   */
  readonly dimensionData?: MovementDimensionData;
  /**
   * Décision de Hermann du 27/12/2026 (« Veux-tu que, lorsque le catalogue des Mouvements est déjà en mémoire, la liste s'affiche
   * immédiatement sans écran vide, sans roue de chargement et sans fondu d'arrivée ? » — « Oui ») : même principe en grille —
   * entrées, catégories et zones déjà en mémoire rendues dès le premier rendu, sans roue de chargement.
   */
  readonly fromMemory?: boolean;
  readonly reloadToken: number;
  readonly query: string;
  readonly filters: MovementCatalogueFilters;
  readonly counter?: MovementCounter | null;
  readonly onSummaryChange?: (summary: MovementCatalogueSummary | null) => void;
  readonly onOpenMovement: (movementId: string) => void;
  readonly newMovementIds?: ReadonlySet<string>;
  readonly scrollTarget?: string | null;
  readonly onScrollTargetHandled?: (id: string) => void;
  readonly topInset?: number;
  /** D-595 complément (Hermann, 24/11/2026, choix « Liste sous la barre ») : réserve sous la dernière carte quand la liste défile sous la barre de navigation. */
  readonly bottomInset?: number;
}) {
  // Constat du 27/12/2026 (affichage en un temps) : cartes prêtes avec leur catégorie et leurs zones, jamais sans. [Entrées et repères
  // lus séparément, repères ajoutés après les cartes — remplacé.]
  const { state, reload, labelsOf } = useShownMovementCatalogue(reloadToken, fromMemory, known);
  const cardWidth = movementGridCardWidth(useWindowDimensions().width);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const listRef = useRef<FlatList<GridCell>>(null);
  const scrollRetry = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (scrollRetry.current !== null) clearTimeout(scrollRetry.current);
    },
    [],
  );

  const items = useMemo(
    () => (state.status === "ready" ? applyMovementCounter(visibleMovementItems(state.entries, query, filters, dimensionData), counter ?? null) : []),
    [state, query, filters, counter, dimensionData],
  );

  // Recette iPhone CAT.1 du 30/10/2026 (cat-bascule), comme en liste : le compteur « mouvements » déplie toutes les piles
  // affichées ; à sa désactivation, l'état de dépliage d'avant revient.
  const activeCounter = counter ?? null;
  const [seenCounter, setSeenCounter] = useState<MovementCounter | null>(activeCounter);
  const [expandedBeforeMovements, setExpandedBeforeMovements] = useState<ReadonlySet<string> | null>(null);
  if (seenCounter !== activeCounter) {
    setSeenCounter(activeCounter);
    if (activeCounter === "MOVEMENTS") {
      setExpandedBeforeMovements(expanded);
      setExpanded(new Set([...expanded, ...pileKeysOf(items)]));
    } else if (seenCounter === "MOVEMENTS" && expandedBeforeMovements !== null) {
      setExpanded(expandedBeforeMovements);
      setExpandedBeforeMovements(null);
    }
  }

  const all = useMemo(() => (state.status === "ready" ? allMovementsCount(state.entries, query, filters, dimensionData) : 0), [state, query, filters, dimensionData]);
  const summary = useMemo(() => ({ ...movementCatalogueSummary(items, expanded), all }), [items, expanded, all]);
  const ready = state.status === "ready";
  // Décision du 27/12/2026 (affichage immédiat) : compteurs remontés avant que l'image ne soit affichée. [`useEffect` — remplacé.]
  useLayoutEffect(() => {
    onSummaryChange?.(ready ? summary : null);
  }, [onSummaryChange, ready, summary]);

  const contentTop = spacing[4] + (topInset ?? 0);
  const cells = useMemo(() => gridCells(items, expanded, newMovementIds), [items, expanded, newMovementIds]);

  // D-510, règle 8 : au retour après une création, la grille se positionne sur la rangée de la fiche nouvelle (ou de sa pile
  // repliée), sans la déployer ; la hauteur des rangées dépend des noms, la position vient donc de la liste native. Une fiche absente de la grille (filtres, recherche) abandonne la cible.
  useEffect(() => {
    if (scrollTarget === null || !ready) return;
    const index = cells.findIndex((cell) => cell.ids.includes(scrollTarget));
    if (index >= 0) listRef.current?.scrollToIndex({ index: Math.floor(index / GRID_COLUMNS), viewOffset: contentTop, animated: false });
    onScrollTargetHandled?.(scrollTarget);
  }, [scrollTarget, ready, cells, contentTop, onScrollTargetHandled]);

  const toggle = (key: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const searching = query.trim().length > 0;

  return (
    <View style={styles.container} testID="movement-catalogue-grid">
      {state.status === "loading" ? (
        <FadeView style={styles.centered} testID="movement-catalogue-loading">
          <ActivityIndicator color={colors.primary} />
        </FadeView>
      ) : null}
      {state.status === "error" ? (
        <FadeView style={styles.centered} testID="movement-catalogue-error">
          <Text style={styles.message}>{t.loadError}</Text>
          <Pressable onPress={reload} accessibilityRole="button" accessibilityLabel={t.retry} style={styles.retry} testID="movement-catalogue-retry">
            <Text style={styles.retryLabel}>{t.retry}</Text>
          </Pressable>
        </FadeView>
      ) : null}
      {/* Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change à
          chaque fois. ») : filtres, recherche ou compteur changés — toute la grille est remplacée d'un seul fondu standard
          (`FadeOnKeyChange`, clé `listContentKey`), sans remontage (position de défilement gardée). [Remplacement instantané —
          remplacé.] Recherche (décision de Hermann du 28/12/2026, « La liste se mets à jour sans fondu pendant la frappe, le cartes
          disparaissent;, et les autres remontent ») : NON appliquée à la grille, qui garde le fondu d'ensemble à la frappe (recherche
          passée explicitement à `listContentKey`) — rangées natives de deux colonnes (`FlatList` `numColumns`) : une carte qui
          remonte change de rangée et est remontée par la liste native, elle ne peut pas glisser ; à arbitrer (rapport du 28/12). */}
      {state.status === "ready" ? (
        <FadeOnKeyChange remount={false} contentKey={listContentKey({ filters, query, scope: counter ?? null })} style={styles.container} testID="movement-catalogue-grid-fade">
        <FlatList
          ref={listRef}
          data={cells}
          keyExtractor={(cell) => cell.key}
          numColumns={GRID_COLUMNS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.content,
            { paddingTop: contentTop },
            bottomInset > 0 ? { paddingBottom: spacing[24] - MOVEMENT_GRID.rowGap + bottomInset } : null,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.message} testID="movement-catalogue-empty">
              {state.entries.length === 0 ? t.empty : searching ? t.noResult : t.noMatch}
            </Text>
          }
          // Rangée pas encore rendue : place estimée d'après les rangées mesurées.
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            listRef.current?.scrollToOffset({ offset: index * (averageItemLength || GRID_ROW_ESTIMATE), animated: false });
            // Puis place exacte, une fois les rangées voisines rendues (un seul essai).
            if (scrollRetry.current !== null) return;
            scrollRetry.current = setTimeout(() => {
              listRef.current?.scrollToIndex({ index, viewOffset: contentTop, animated: false });
              scrollRetry.current = null;
            }, SCROLL_RETRY_MS);
          }}
          renderItem={({ item: cell, index }) => (
            <GridCellView
              cell={cell}
              labels={labelsOf(cell.entry.movement)}
              width={cardWidth}
              railRight={cell.kind === "MEMBER" && index % GRID_COLUMNS < GRID_COLUMNS - 1 && cells[index + 1]?.pileKey === cell.pileKey}
              onPress={() => (cell.kind === "PILE" ? toggle(cell.pileKey!) : onOpenMovement(cell.entry.movement.id))}
              onCollapse={cell.pileKey !== null ? () => toggle(cell.pileKey!) : undefined}
            />
          )}
          testID="movement-catalogue-grid-list"
        />
        </FadeOnKeyChange>
      ) : null}
    </View>
  );
}

/** Une case de la grille : carte seule, pile repliée (tête) ou niveau d'une pile déployée. */
type GridCell = {
  readonly key: string;
  readonly kind: "SINGLE" | "PILE" | "MEMBER";
  readonly entry: MovementCatalogueEntry;
  readonly pileKey: string | null;
  /** Nombre de niveaux de la pile repliée (accessibilité). */
  readonly count: number;
  readonly newState: NewState;
  /** Fiches portées par la case (cible de défilement D-510). */
  readonly ids: readonly string[];
};

function gridCells(items: readonly MovementCatalogueItem[], expanded: ReadonlySet<string>, newIds: ReadonlySet<string> | undefined): GridCell[] {
  const isNew = (id: string) => newIds?.has(id) ?? false;
  return items.flatMap((item): GridCell[] => {
    if (item.kind === "SINGLE") {
      const id = item.entry.movement.id;
      return [{ key: id, kind: "SINGLE", entry: item.entry, pileKey: null, count: 1, newState: isNew(id) ? "YES" : "NO", ids: [id] }];
    }
    if (expanded.has(item.key)) {
      return item.members.map((member) => {
        const id = member.movement.id;
        return { key: `${item.key}:${id}`, kind: "MEMBER", entry: member, pileKey: item.key, count: item.members.length, newState: isNew(id) ? "YES" : "NO", ids: [id] };
      });
    }
    const head = item.members[0]!;
    const ids = item.members.map((member) => member.movement.id);
    // D-510 : « New ↓ » quand un niveau caché est nouveau ; sinon « New » si la tête l'est.
    const hidden = ids.slice(1).some(isNew);
    return [{ key: item.key, kind: "PILE", entry: head, pileKey: item.key, count: item.members.length, newState: hidden ? "IN_PILE" : isNew(head.movement.id) ? "YES" : "NO", ids }];
  });
}

function GridCellView({
  cell,
  labels,
  width,
  railRight,
  onPress,
  onCollapse,
}: {
  readonly cell: GridCell;
  readonly labels: MovementLabels;
  readonly width: number;
  /** Le niveau suivant de la même famille est sur la même rangée : le liseré franchit l'écart entre les deux cartes. */
  readonly railRight: boolean;
  readonly onPress: () => void;
  readonly onCollapse?: () => void;
}) {
  const { entry } = cell;
  const id = entry.movement.id;
  const newAccessibility = cell.newState === "YES" ? t.newAccessibility : cell.newState === "IN_PILE" ? t.newInPileAccessibility : null;
  const label =
    cell.kind === "PILE"
      ? [fillTemplate(t.pileAccessibilityLabel, { name: entry.movement.name, count: String(cell.count) }), newAccessibility].filter(Boolean).join(", ")
      : [entry.movement.name, entry.archived ? t.archivedAccessibility : null, newAccessibility].filter(Boolean).join(", ");
  // D-726 (Hermann, 29/12/2026 : « Lorsque j'appuie sur une fiche mouvement du catalogue (mode liste ou carrousel) j'aimerais une animation
  // standard qui marque l'appui sur la carte ») : animation d'appui « Carte » partagée, sur la carte entière.
  const cardPress = useCardPress();
  return (
    <View style={[styles.cell, { width }]} testID={`movement-grid-cell-${cell.key}`}>
      <View style={styles.cardFrame}>
        {cell.kind === "PILE" ? <View style={styles.leaf} pointerEvents="none" testID={`movement-grid-leaf-${id}`} /> : null}
        <Reanimated.View style={[styles.stretch, cardPress.style]} testID={`movement-grid-press-${id}`}>
          <Pressable
            onPress={onPress}
            onPressIn={cardPress.handlers.onPressIn}
            onPressOut={cardPress.handlers.onPressOut}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={cell.kind === "PILE" ? t.pileExpandHint : t.openAccessibilityHint}
            style={styles.stretch}
            testID={`movement-grid-card-${id}`}
          >
            <MovementGridCard entry={entry} labels={labels} newState={cell.newState} />
          </Pressable>
        </Reanimated.View>
      </View>
      {cell.kind === "MEMBER" && onCollapse !== undefined ? (
        <Pressable
          onPress={onCollapse}
          accessibilityRole="button"
          accessibilityLabel={t.pileCollapse}
          hitSlop={RAIL_HIT_SLOP}
          style={[styles.rail, { width: railRight ? width + MOVEMENT_GRID.columnGap : width }]}
          testID={`movement-grid-rail-${id}`}
        />
      ) : null}
    </View>
  );
}

/** Carte de grille : photo et étiquette de catégorie, nom sur deux lignes au plus, zones, badge « New » réduit. */
function MovementGridCard({
  entry,
  labels,
  newState,
}: {
  readonly entry: MovementCatalogueEntry;
  readonly labels: MovementLabels;
  readonly newState: NewState;
}) {
  const resolveUri = useMediaUriResolver();
  const { movement } = entry;
  const preview = firstMediaPreviewSource(movement.media);
  const badge = newState === "NO" ? null : NEW_BADGES[newState];
  return (
    <View style={[styles.card, entry.archived ? styles.cardArchived : null]} testID={`movement-grid-surface-${movement.id}`}>
      <View style={styles.clip}>
        <View style={[styles.photo, entry.archived ? styles.faded : null]} testID={`movement-grid-photo-${movement.id}`}>
          {preview ? (
            <MediaPreview
              uri={resolveUri(preview.uri)}
              isVideo={preview.isVideo}
              imageStyle={styles.photoImage}
              fallbackStyle={[styles.photoImage, styles.photoFallback]}
              imageTestID={`movement-grid-image-${movement.id}`}
              fallbackTestID={`movement-grid-fallback-${movement.id}`}
            />
          ) : (
            <View style={[styles.photoImage, styles.photoFallback]} testID={`movement-grid-empty-${movement.id}`} />
          )}
          {labels.category !== null ? (
            <View style={styles.category} testID={`movement-grid-category-${movement.id}`}>
              <View style={[styles.categoryDot, { backgroundColor: labels.category.color ?? colors.disabled }]} />
              <Text style={styles.categoryText} numberOfLines={1}>
                {labels.category.name}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.name, entry.archived ? styles.faded : null]} numberOfLines={2} testID={`movement-grid-name-${movement.id}`}>
          {movement.name}
        </Text>
        <Text style={[styles.zones, entry.archived ? styles.faded : null]} numberOfLines={1} testID={`movement-grid-zones-${movement.id}`}>
          {labels.zones.join(", ")}
        </Text>
        {badge !== null ? (
          // D-510 : onglet de la liste réduit à 62 %, collé au coin bas droit, découpé par l'arrondi ; pas une cible tactile.
          <View style={[styles.badge, { width: badge.width * BADGE_SCALE }]} pointerEvents="none" testID={`movement-grid-new-${movement.id}`}>
            <Image source={badge.shape} style={[styles.badgeShape, { width: badge.width * BADGE_SCALE }]} accessible={false} />
            <Text style={styles.badgeLabel} testID={`movement-grid-badge-label-${movement.id}`}>
              {badge.label}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Dimensions de la grille (CE-MVT-03, Carte ; Figma `12530:27177`). */
export const MOVEMENT_GRID = {
  columns: 2,
  /** Hauteur avec un nom d'une ligne ; 18 de plus pour toute la rangée quand un nom en prend deux. */
  cardMinHeight: 177,
  columnGap: 12,
  rowGap: 16,
  photoHeight: 115,
  leafDrop: 4,
  leafInset: 5,
  badgeScale: 0.62,
} as const;
const GRID_COLUMNS = MOVEMENT_GRID.columns;
/** Délai laissé à la liste pour rendre les rangées de la place estimée (valeur technique). */
const SCROLL_RETRY_MS = 80;
const GRID_ROW_ESTIMATE = MOVEMENT_GRID.cardMinHeight + MOVEMENT_GRID.rowGap;
/** Largeur d'une carte : la largeur utile partagée en deux (179 sur un écran de 402). */
export const movementGridCardWidth = (windowWidth: number) => (windowWidth - 2 * layout.screenGutter - MOVEMENT_GRID.columnGap) / 2;
const BADGE_SCALE = MOVEMENT_GRID.badgeScale;
/** Badge de la liste : onglet de 32 de haut, libellé à 18,5 du bord gauche et 12 du haut, Inter Medium 12 sur 16. */
const BADGE_HEIGHT = 32 * BADGE_SCALE;
/** Liseré de pile déployée (écran à trois colonnes `12478:26998`) : 3 de haut, centré dans l'écart entre les rangées. */
const RAIL_HEIGHT = 3;
/** Zone de toucher du liseré : tout l’écart entre les rangées (la case porte cet écart, voir `cell`). */
const RAIL_HIT_SLOP = { top: (MOVEMENT_GRID.rowGap - RAIL_HEIGHT) / 2, bottom: (MOVEMENT_GRID.rowGap - RAIL_HEIGHT) / 2, left: 0, right: 0 };

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: layout.screenGutter,
    paddingBottom: spacing[24] - MOVEMENT_GRID.rowGap,
  },
  row: {
    gap: MOVEMENT_GRID.columnGap,
  },
  // La case porte l’écart sous sa carte : la feuille de pile et le liseré restent dans ses limites (toucher iOS). Les cases
  // d'une rangée prennent la hauteur de la plus haute (étirement par défaut).
  cell: {
    paddingBottom: MOVEMENT_GRID.rowGap,
  },
  cardFrame: {
    flexGrow: 1,
  },
  stretch: {
    flexGrow: 1,
  },
  // Feuille unique de la pile repliée : même carte, 5 de retrait de chaque côté, 4 plus bas.
  leaf: {
    position: "absolute",
    top: MOVEMENT_GRID.leafDrop,
    bottom: -MOVEMENT_GRID.leafDrop,
    left: MOVEMENT_GRID.leafInset,
    right: MOVEMENT_GRID.leafInset,
    borderRadius: fixedRadii[12],
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  card: {
    flexGrow: 1,
    minHeight: MOVEMENT_GRID.cardMinHeight,
    borderRadius: fixedRadii[12],
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // Carte archivée : fond et estompage de la carte liste (états archivés non dessinés en grille).
  cardArchived: {
    backgroundColor: colors.surface,
  },
  faded: {
    opacity: 0.6,
  },
  clip: {
    flexGrow: 1,
    paddingBottom: 17,
    borderRadius: fixedRadii[12],
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: MOVEMENT_GRID.photoHeight,
  },
  photoImage: {
    width: "100%",
    height: MOVEMENT_GRID.photoHeight,
  },
  photoFallback: {
    backgroundColor: colors.surface,
  },
  name: {
    ...type.compactCardTitle,
    color: colors.textPrimary,
    marginTop: 8,
    marginHorizontal: 10,
  },
  zones: {
    ...type.supporting,
    color: colors.textSecondary,
    marginTop: 4,
    marginHorizontal: 10,
  },
  // Étiquette de la catégorie, en bas à gauche de la photo (Hermann, 23/12/2026) : 19 de haut, blanc à 94 %.
  category: {
    position: "absolute",
    left: 6,
    bottom: 6,
    maxWidth: "93%",
    height: 19,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 7,
    paddingRight: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    ...type.filterCommandTitle,
    flexShrink: 1,
    color: colors.textPrimary,
  },
  badge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    height: BADGE_HEIGHT,
  },
  badgeShape: {
    position: "absolute",
    top: 0,
    left: 0,
    height: BADGE_HEIGHT,
  },
  badgeLabel: {
    ...type.movementCardLevel,
    position: "absolute",
    left: 18.5 * BADGE_SCALE,
    top: 12 * BADGE_SCALE,
    fontSize: 12 * BADGE_SCALE,
    lineHeight: 16 * BADGE_SCALE,
    color: colors.background,
  },
  rail: {
    position: "absolute",
    bottom: (MOVEMENT_GRID.rowGap - RAIL_HEIGHT) / 2,
    left: 0,
    height: RAIL_HEIGHT,
    borderRadius: 2,
    backgroundColor: colors.movementGridRail,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[12],
  },
  message: {
    ...type.body,
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: spacing[24],
  },
  retry: {
    minHeight: minTouchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing[16],
  },
  retryLabel: {
    ...type.button,
    color: colors.primary,
  },
});
