import { Image } from "expo-image";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from "react-native";
import Reanimated, {
  LinearTransition,
  ReduceMotion,
  scrollTo,
  useAnimatedProps,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnUI } from "react-native-worklets";

import { AnchoredPanel } from "@/features/activities/AnchoredPanel";
import { FilterChip } from "@/features/activities/FilterSheetPrimitives";
import { CommandCircle, FilterGlyph } from "@/shared/ui/CatalogueCommands";
import { FADE_ENTERING, FadeCrossPresence } from "@/shared/ui/Fade";
import { MOTION_FADE_MS, MOTION_MOVE_MS } from "@/shared/ui/motion";
import { switchNudge } from "@/shared/ui/switchNudge";
import { colors, dimensions, layout, spacing, switchOffColors } from "@/shared/ui/tokens";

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
 * - `DimensionMenu` : carte ancrée à la pastille (pas de « OK » ; un appui à l'extérieur ferme et valide), titre, groupes au nom
 *   en texte normal, puces « Nom · N », pied « N … correspondants » (noir, nombre en gras) et « Effacer (N) » [groupes en petites
 *   majuscules — remplacés le 27/12/2026] avec le symbole Réinitialiser des feuilles. « Pointe du panneau (lien vers la pastille du
 *   filtre) : même fond que le panneau, avec le même liseré que son bord (la pointe et le panneau forment un seul contour, sans trait à
 *   leur jonction), et la même ombre. Placée sous le centre de la pastille du filtre ouvert. » [Pointe en image blanche sans liseré ni
 *   ombre — remplacé.] Hermann, 27/12/2026 (recette de 23:20) : « Catalogue séance : le voile n'est pas bien positionné par rapport à
 *   la pastille, la fenêtre doit s'ouvrir vers le haut s'il n'y a pas la place en bas, le glissement doit s'arrêter avec ralenti et
 *   pas brutalement, la fenêtre peut être agrandi si nécessaire. » — la fenêtre s'ouvre sous la pastille si sa hauteur y tient, sinon
 *   au-dessus (pointe en bas) si elle y tient, sinon du côté le plus grand ; sa hauteur va jusqu'à toute la place de ce côté, entre le
 *   bas de la zone de contexte et le haut de la barre d'onglets, moins une marge (`bounds`) ; elle ne défile que si le contenu dépasse
 *   encore, avec l'élan et le rebond standard d'iOS. [Toujours sous la pastille, hauteur plafonnée à l'écran moins 140, défilement
 *   sans rebond (`bounces={false}`) — remplacé.]
 * - `DimensionPanelLayer` : panneau ouvert, conçu d'un bloc (refonte du 27/12/2026, Hermann : « tu es certain de bien optimiser, plus
 *   de patchwork... », puis « oui » à la proposition « Un seul composant pour le panneau de filtre. Voile, fenêtre, pointe, pastilles
 *   hors voile, fondu à l'ouverture, à la fermeture et d'une pastille à l'autre : tout serait conçu d'un bloc. ») : un seul voile, une
 *   seule mesure, un seul orchestrateur des fondus. Décisions conservées : Hermann, 27/12/2026 : « voile noir 25-30 % sur l'écran
 *   derrière le panneau […] ; un appui sur le voile ferme le panneau ; ombre du panneau plus marquée que celle des cartes » ; « voile
 *   gris : il doit tout recouvrir sauf la fenêtre et la pastille sélectionnée », corrigé par « non : il doit recouvrir tout sauf la
 *   fenêtre et les pastilles » ; « Le bouton flottant doit se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il
 *   doit être derrière le voile » ; « la fenêtre des filtres doit apparaître et disparaître en fondu » ; « Il faut que le voile reste et
 *   que les deux fenêtres transitionnent sans couture » ; menu des spécialités d'une carte : « Il faut un voile pour le second menu »,
 *   voile sur tout sauf la pastille de la carte. [Voile en couches : bandes au-dessus et au-dessous de la rangée (`FilterRowVeil`),
 *   voile de la rangée sous les pastilles (`rowVeil`), voile rond du bouton (`maskVeil`), chacun dans son repère et son fondu
 *   (`FadePresence`), pastille ouverte placée par le point touché (`pressedRect`) puis par sa mesure — remplacé le 27/12/2026 ; Hermann :
 *   « Corrige le voile, je vois que tu utilises trois bandes », « Le voile ne marche pas ».]
 */

const COMMAND = dimensions.catalogueCommand;
const PILL_HEIGHT = COMMAND.visual;
const PILL_GAP = spacing[6];
const PILL_RADIUS = 15;
const CLEAR_ZONE = COMMAND.visual;
const CROSS_ICON = require("../../../assets/icons/filtre-pastille-croix.svg");
const RESET_ICON = require("../../../assets/icons/filtre-reinitialiser.svg");
/** D-734 : chevrons des bandes de famille (Figma « Chevron — déplier » / « Chevron — replier »). */
const BAND_CHEVRON_DOWN = require("../../../assets/icons/filtre-bande-chevron-deplier.svg");
const BAND_CHEVRON_UP = require("../../../assets/icons/filtre-bande-chevron-replier.svg");
const ARROW = { width: 16, height: 8 } as const;
/** Nombres seuls pour les fonctions du fil UI (`arrowLeft`) : largeur de la pointe, marge d'écran, retrait minimal depuis un coin. */
const ARROW_WIDTH = ARROW.width;
const GUTTER = layout.screenGutter;
const ARROW_INSET = spacing[12];
/** Pointe : carré tourné de 45°, dont la diagonale vaut la largeur de la pointe. */
const ARROW_SQUARE = ARROW.width / Math.SQRT2;
/** Bord de la fenêtre (liseré de 1 en haut et en bas). */
const MENU_BORDER = 1;
export const FILTER_WINDOW_BORDER = MENU_BORDER;
/** Écart au-dessus du pied (`styles.footer.marginTop`), hors de sa mise en page. */
const FOOTER_MARGIN = spacing[12];
/** D-734 (Figma `16528:31651`) : bouton de résultat à 14 sous la dernière bande. */
const RESULT_MARGIN = spacing[14];
/** Hermann, 27/12/2026 : « voile noir 25-30 % ». */
export const VEIL_COLOR = "rgba(0, 0, 0, 0.27)";
/** Glissement des pastilles quand l'ordre change (règle générale des mouvements). */
const PILL_LAYOUT = LinearTransition.duration(MOTION_MOVE_MS).reduceMotion(ReduceMotion.System);
/** Même glissement, pour les trous du voile qui suivent les pastilles (durée et courbe de `LinearTransition`). */
const HOLE_SLIDE = { duration: MOTION_MOVE_MS, reduceMotion: ReduceMotion.System } as const;
/** Fondu standard du voile (même durée et même courbe que les fondus de `Fade.tsx`). */
const VEIL_FADE = { duration: MOTION_FADE_MS, reduceMotion: ReduceMotion.System } as const;
/** Cache rond derrière le bouton : bouton (34) et marge de 5 de chaque côté, soit la hauteur de la rangée (44). */
const MASK_MARGIN = (COMMAND.touchTarget - COMMAND.visual) / 2;
export const MASK = COMMAND.visual + 2 * MASK_MARGIN;
/**
 * Début de la bande défilante, depuis le bord gauche du bouton : là où le bord du cache rond coupe le haut et le bas des pastilles
 * (rayon 22, demi-hauteur 17 : 17 − √(22² − 17²) ≈ 3,04, arrondi à 4). À gauche de ce point, rien de la bande n'est hors du cache :
 * la disparition suit le cercle, jamais une droite.
 */
export const PILLS_FRAME_START = Math.ceil(COMMAND.visual / 2 - Math.sqrt((MASK / 2) ** 2 - (PILL_HEIGHT / 2) ** 2));
/** Haut de la bande défilante (34) dans la rangée (44), qui la centre. */
const PILLS_FRAME_TOP = (COMMAND.touchTarget - PILL_HEIGHT) / 2;
/** Première pastille au repos : après le bouton et un écart (34 + 6), comme avant. */
export const PILLS_REST_LEFT = COMMAND.visual + PILL_GAP;
/** Marge entre la fenêtre et le bas de la zone de contexte ou le haut de la barre d'onglets. */
export const MENU_BOUNDS_MARGIN = spacing[8];
/**
 * Hermann, 27/12/2026 : « ombre du panneau plus marquée que celle des cartes ». Cartes des catalogues : 0 / 2 / 10, #1A1A26 à 8 % ;
 * aucun jeton d'ombre plus forte dans `tokens.ts` : réglage local. [0 / 8 / 12, rgba(10, 20, 79, 0.16) — remplacé.]
 */
const MENU_SHADOW = "0px 12px 24px rgba(10, 20, 79, 0.28)";
/** Ombre et liseré de la fenêtre de filtre, repris par la fenêtre centrée des sélecteurs de classification (`CenteredDialog`, 28/12/2026). */
export const FILTER_WINDOW_SHADOW = MENU_SHADOW;
/**
 * D-734 (Hermann, 02/01/2027) : bande de famille — fond replié #F4F5F8, fond déplié #EEF0FF, résumé gris #566173. Aucun jeton de
 * `tokens.ts` de ces valeurs : réglage local, comme l'ombre de la fenêtre.
 */
const BAND_SURFACE = "#F4F5F8";
const BAND_OPEN_SURFACE = "#EEF0FF";
const BAND_SUMMARY = "#566173";
/** Figma `16528:31763` : nom de la famille #1D222B. */
const BAND_TITLE = "#1D222B";
/** Figma `16528:31767` : lignes de puces à 40 d'intervalle (puces de 26), soit 14 entre deux lignes ; 8 entre deux puces. */
const BAND_ROW_GAP = 14;
/** Rayon des coins de la pastille d'une carte de séance (16, plafonné à la demi-hauteur). */
const CARD_PILL_RADIUS = 16;

/** Rectangle dans la fenêtre (`measureInWindow`). */
export type PillRect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

export type DimensionPillSpec = {
  readonly key: string;
  /** Libellé de la dimension (pastille inactive). */
  readonly label: string;
  /** Première option choisie et « +N » ; `null` : dimension sans choix. */
  readonly activeLabel: string | null;
  readonly clearLabel: string;
  /**
   * D-725 (Hermann, 29/12/2026 : « Pastille Statut : choix unique […] ; toujours renseignée […] ; la pastille affiche la valeur choisie en
   * style actif, sans croix ») : `false` — pastille active sans croix (valeur toujours renseignée). Absent : croix sur une pastille active,
   * comme avant.
   */
  readonly clearable?: boolean;
};

/** Pastille de la rangée, dans le contenu défilant (mise en page, sans le défilement). */
export type RowPillLayout = { readonly key: string; readonly x: number; readonly y: number; readonly width: number; readonly height: number };

/**
 * Géométrie d'un panneau, d'une seule source : la mesure du cadre dans la fenêtre (`measureInWindow`), prise à l'ouverture.
 * - `row` : rangée des pastilles (haut gauche de la rangée), mise en page des pastilles visibles et décalage de la bande, lu sur le
 *   fil UI (le voile et la pointe suivent le défilement sans passer par React) ;
 * - `card` : cadre de la pastille d'une carte de séance.
 */
export type PanelGeometry =
  | { readonly kind: "row"; readonly origin: { readonly x: number; readonly y: number }; readonly pills: readonly RowPillLayout[]; readonly scroll: SharedValue<number> }
  | { readonly kind: "card"; readonly rect: PillRect };

/** Trou du voile : rectangle aux coins arrondis, dans le repère de la couche. */
export type VeilHole = { readonly key: string; readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly radius: number };
export type VeilCircle = { readonly cx: number; readonly cy: number; readonly r: number };

/**
 * Ancre de la fenêtre, dans le repère de la couche : haut et bas de la pastille, centre de la pastille sans défilement, défilement de
 * la rangée ; `bounds` : place de la fenêtre, du bas de la zone de contexte au haut de la barre d'onglets, marges déduites.
 */
export type MenuAnchor = {
  readonly top: number;
  readonly bottom: number;
  readonly centerX: number;
  readonly scroll: SharedValue<number> | null;
  readonly bounds: { readonly top: number; readonly bottom: number };
};

/** « Renforcement », « Dos +1 » : première option choisie (ordre du référentiel), « +N » pour les autres. */
export function dimensionPillLabel(selectedLabels: readonly string[]): string | null {
  if (selectedLabels.length === 0) return null;
  return selectedLabels.length === 1 ? selectedLabels[0]! : `${selectedLabels[0]} +${selectedLabels.length - 1}`;
}

/** Textes de la pastille Format, option « Uniquement ces formats » active (D-731) : « {label} seul », « {count} formats seuls ». */
export type OnlyFormatsPillTexts = { readonly one: string; readonly many: string };

/**
 * D-731 (Hermann, 31/12/2026 : « Pastille Format, option active : « <format> seul » (un format), « N formats seuls » (plusieurs) ») ;
 * option inactive : `dimensionPillLabel`.
 */
export function formatPillLabel(selectedLabels: readonly string[], only: boolean, texts: OnlyFormatsPillTexts | undefined): string | null {
  if (!only || texts === undefined || selectedLabels.length === 0) return dimensionPillLabel(selectedLabels);
  return selectedLabels.length === 1 ? texts.one.replace("{label}", selectedLabels[0]!) : texts.many.replace("{count}", String(selectedLabels.length));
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

/**
 * Forme unique du voile, en règle « non nulle » : l'écran (`width` × `height`) en sens horaire, chaque trou (pastille) en sens inverse,
 * qui l'annule, puis le cache rond du bouton en sens horaire, qui revoile ce qu'il recouvre (bouton rond et pastilles passées derrière
 * lui). Un seul tracé, peint une seule fois : aucune bande, aucun chevauchement plus sombre.
 */
export function veilPath(width: number, height: number, holes: readonly VeilHole[], circle: VeilCircle | null): string {
  "worklet";
  let d = `M0 0H${width}V${height}H0Z`;
  for (const hole of holes) {
    const r = Math.max(0, Math.min(hole.radius, hole.height / 2, hole.width / 2));
    const { x, y, width: w, height: h } = hole;
    d +=
      `M${x + r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + r} ${y + h}` +
      `H${x + w - r}A${r} ${r} 0 0 0 ${x + w} ${y + h - r}V${y + r}A${r} ${r} 0 0 0 ${x + w - r} ${y}Z`;
  }
  if (circle !== null) {
    const { cx, cy, r } = circle;
    d += `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
  }
  return d;
}

/**
 * Trous à l'instant affiché : décalés du défilement de la rangée et du glissement en cours (`offsets` × `remaining`, comme
 * `LinearTransition`), coupés au bord gauche de la bande défilante (`clipLeft`, sous le cache rond) : une pastille cachée par la bande
 * n'ouvre aucun trou.
 */
export function shiftedHoles(
  holes: readonly VeilHole[],
  scroll: number,
  offsets: Readonly<Record<string, number>>,
  remaining: number,
  clipLeft: number,
): VeilHole[] {
  "worklet";
  const shown: VeilHole[] = [];
  for (const hole of holes) {
    const x = hole.x - scroll + (offsets[hole.key] ?? 0) * remaining;
    const left = Math.max(x, clipLeft);
    const width = x + hole.width - left;
    if (width > 0) shown.push({ ...hole, x: left, width });
  }
  return shown;
}

/** Disposition d'un panneau dans le repère de la couche : trous (sans défilement), cache rond, zones d'appui qui ferment, ancre. */
export type PanelLayout = {
  readonly holes: readonly VeilHole[];
  readonly circle: VeilCircle | null;
  readonly clipLeft: number;
  /** Zones transparentes qui ferment le panneau : tout l'écran sauf la bande des pastilles, bouton rond voilé compris. */
  readonly closeZones: readonly (PillRect & { readonly id: string })[];
  readonly anchor: MenuAnchor | null;
};

/**
 * `bounds` : place de la fenêtre dans la fenêtre de l'appareil (bas de la zone de contexte, haut de la barre d'onglets, marges
 * déduites) ; `width` × `height` : taille de la couche.
 */
export function panelLayout(
  geometry: PanelGeometry,
  anchorKey: string | null,
  hostTop: number,
  width: number,
  height: number,
  bounds: { readonly top: number; readonly bottom: number },
): PanelLayout {
  const placeBounds = { top: bounds.top - hostTop, bottom: bounds.bottom - hostTop };
  if (geometry.kind === "card") {
    // Trou au cadre mesuré de la pastille, dans le repère de la couche.
    const rect = { ...geometry.rect, y: geometry.rect.y - hostTop };
    return {
      holes: [{ key: "card", ...rect, radius: CARD_PILL_RADIUS }],
      circle: null,
      clipLeft: 0,
      // Menu d'une carte : un appui partout, pastille de la carte comprise, ferme le menu.
      closeZones: [{ id: "all", x: 0, y: 0, width, height }],
      anchor: { top: rect.y, bottom: rect.y + rect.height, centerX: rect.x + rect.width / 2, scroll: null, bounds: placeBounds },
    };
  }
  const left = geometry.origin.x;
  const top = geometry.origin.y - hostTop;
  const bandTop = top + PILLS_FRAME_TOP;
  const bandBottom = bandTop + PILL_HEIGHT;
  const circle = { cx: left + COMMAND.visual / 2, cy: top + COMMAND.touchTarget / 2, r: MASK / 2 };
  const holes = geometry.pills.map((pill) => ({
    key: pill.key,
    x: left + PILLS_FRAME_START + pill.x,
    y: bandTop + pill.y,
    width: pill.width,
    height: pill.height,
    radius: PILL_RADIUS,
  }));
  const open = anchorKey === null ? undefined : holes.find((hole) => hole.key === anchorKey);
  return {
    holes,
    circle,
    clipLeft: left + PILLS_FRAME_START,
    closeZones: [
      { id: "above", x: 0, y: 0, width, height: Math.max(0, bandTop) },
      { id: "below", x: 0, y: bandBottom, width, height: Math.max(0, height - bandBottom) },
      // Bouton rond et son cache, voilés : un appui ferme le panneau sans ouvrir la feuille ni effacer les filtres.
      { id: "round", x: 0, y: bandTop, width: circle.cx + circle.r, height: PILL_HEIGHT },
    ],
    anchor:
      open === undefined
        ? null
        : { top: open.y, bottom: open.y + open.height, centerX: open.x + open.width / 2, scroll: geometry.scroll, bounds: placeBounds },
  };
}

/**
 * Côté et hauteur de la fenêtre (Hermann, 27/12/2026 : « la fenêtre doit s'ouvrir vers le haut s'il n'y a pas la place en bas […] la
 * fenêtre peut être agrandi si nécessaire ») : sous la pastille si `natural` (hauteur sans défilement) y tient, sinon au-dessus si elle
 * y tient, sinon du côté le plus grand ; hauteur = `natural` plafonnée à la place de ce côté.
 */
export function menuPlacement(anchor: MenuAnchor, natural: number): { readonly upward: boolean; readonly top: number; readonly height: number; readonly space: number } {
  const below = Math.max(0, anchor.bounds.bottom - (anchor.bottom + ARROW.height));
  const above = Math.max(0, anchor.top - ARROW.height - anchor.bounds.top);
  const upward = natural > below && (natural <= above || above > below);
  const space = upward ? above : below;
  const height = Math.min(natural, space);
  return { upward, top: upward ? anchor.top - ARROW.height - height : anchor.bottom + ARROW.height, height, space };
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
  onGeometry,
  onClearPill,
  testID,
  roundTestID: roundTestIDProp,
}: {
  /** Couleur du fond de la bande : cache rond derrière le bouton. */
  readonly maskColor: string;
  /** Identifiant du bouton rond (celui de l'ancienne commande Filtrer, pour les deux catalogues). */
  readonly roundTestID?: string;
  readonly pills: readonly DimensionPillSpec[];
  /** Au moins un filtre actif (pastilles ou feuille globale) : bouton rond plein. */
  readonly filterActive: boolean;
  readonly roundLabel: string;
  readonly roundClearLabel: string;
  readonly openKey: string | null;
  readonly onPressRound: () => void;
  /** Appui sur une pastille : la même ferme aussitôt ; une autre s'ouvre une fois la rangée mesurée (`onGeometry` d'abord). */
  readonly onPressPill: (key: string) => void;
  /** Géométrie de la rangée pour le panneau : à l'ouverture, puis à chaque changement de mise en page des pastilles. */
  readonly onGeometry: (geometry: PanelGeometry) => void;
  readonly onClearPill: (key: string) => void;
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
  // Défilement lu sur le fil UI : le voile et la pointe le suivent sans rendu React.
  const scrollRef = useAnimatedRef<Reanimated.ScrollView>();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scroll.value = event.contentOffset.x;
    },
  });
  // Une seule mesure dans la fenêtre (haut gauche de la rangée), prise à l'ouverture ; les pastilles par leur mise en page.
  const rowRef = useRef<View>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const layouts = useRef(new Map<string, RowPillLayout>());
  const signature = shownKeys.join("|");
  const report = () => {
    if (origin.current === null) return;
    const known = signature.split("|").flatMap((key) => {
      const pill = layouts.current.get(key);
      return pill === undefined ? [] : [pill];
    });
    onGeometry({ kind: "row", origin: origin.current, pills: known, scroll });
  };
  const pressPill = (key: string) => {
    if (openKey === key) {
      onPressPill(key);
      return;
    }
    rowRef.current?.measureInWindow?.((x, y) => {
      origin.current = { x, y };
      report();
      onPressPill(key);
    });
  };
  // Pastille retirée ou ajoutée (Famille gestuelle) : la géométrie suit.
  const reportedSignature = useRef(signature);
  useEffect(() => {
    if (reportedSignature.current === signature) return;
    reportedSignature.current = signature;
    report();
  });
  // Après un nouvel ordre, la rangée revient au début pour montrer les pastilles actives (sans effet si elle y est déjà).
  const orderSignature = order.join("|");
  const shownOrder = useRef(orderSignature);
  useEffect(() => {
    if (shownOrder.current === orderSignature) return;
    shownOrder.current = orderSignature;
    scheduleOnUI(() => {
      "worklet";
      scrollTo(scrollRef, 0, 0, true);
    });
  }, [orderSignature, scrollRef]);
  return (
    <View ref={rowRef} style={styles.row} pointerEvents="box-none" testID={testID}>
      <Reanimated.ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={styles.pillsFrame}
        contentContainerStyle={styles.pills}
        testID={`${testID}-pills`}
      >
        {shown.map((pill) => (
          <Reanimated.View
            key={pill.key}
            layout={PILL_LAYOUT}
            onLayout={(event) => {
              const { x, y, width, height } = event.nativeEvent.layout;
              layouts.current.set(pill.key, { key: pill.key, x, y, width, height });
              report();
            }}
            testID={`${testID}-pill-${pill.key}-slot`}
          >
            <DimensionPill
              spec={pill}
              open={openKey === pill.key}
              onPress={() => pressPill(pill.key)}
              onClear={() => onClearPill(pill.key)}
              testID={`${testID}-pill-${pill.key}`}
            />
          </Reanimated.View>
        ))}
      </Reanimated.ScrollView>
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
  readonly onPress: () => void;
  readonly onClear: () => void;
  readonly testID: string;
}) {
  const active = spec.activeLabel !== null;
  // D-725 (29/12/2026) : pastille toujours renseignée (Statut des Routines) — style actif, sans croix ni réserve de la croix.
  const clearable = active && spec.clearable !== false;
  // Pastille ouverte : en évidence (style actif), même sans choix.
  const highlighted = active || open;
  return (
    <View style={[styles.pill, highlighted ? styles.pillActive : null]} testID={testID}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={active ? `${spec.label}, ${spec.activeLabel}` : spec.label}
        accessibilityState={{ expanded: open, selected: active }}
        hitSlop={{ top: (COMMAND.touchTarget - PILL_HEIGHT) / 2, bottom: (COMMAND.touchTarget - PILL_HEIGHT) / 2 }}
        style={[styles.pillLabelZone, clearable ? styles.pillLabelZoneActive : null]}
        testID={`${testID}-open`}
      >
        <Text style={[styles.pillLabel, highlighted ? styles.pillLabelActive : null]} numberOfLines={1} testID={`${testID}-label`}>
          {spec.activeLabel ?? spec.label}
        </Text>
      </Pressable>
      {clearable ? (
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
  /**
   * Sélecteurs de la fiche de mouvement (`ReferentialPickerModal`, 27/12/2026) : valeur grisée au-delà de la limite, nom accessible,
   * valeur retirée affectée, valeur modifiable (appui long et action accessible du menu « Modifier ou supprimer », portés par
   * `DimensionOptionGroups`). Absents : puce du filtre inchangée.
   */
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly retired?: boolean;
  readonly editable?: boolean;
};
/** `dot` : pastille ronde de 10 devant le titre du groupe (D-732 : couleur de la famille de spécialités) ; absent : aucune. */
export type DimensionMenuGroup = { readonly id: string; readonly label: string; readonly options: readonly DimensionMenuOption[]; readonly dot?: string };

/**
 * Titre d'un groupe, en texte normal (Hermann, 27/12/2026 : « écrire le nom de la famille en texte normal (pas de petites majuscules) »).
 * [Petites majuscules, première lettre à 15, le reste à 12 — remplacé.]
 */
export function GroupTitle({ text, dot, testID }: { readonly text: string; readonly dot?: string; readonly testID: string }) {
  if (text.length === 0) return null;
  const title = (
    <Text style={[styles.groupTitle, dot !== undefined ? styles.groupTitleWithDot : null]} accessibilityRole="header" testID={testID}>
      {text}
    </Text>
  );
  // D-732 (Hermann, 31/12/2026) : « pastille ronde de 10 pt, couleur de texte de la famille, devant le titre de chaque famille, comme les
  // formats ».
  return dot === undefined ? (
    title
  ) : (
    <View style={styles.groupTitleRow}>
      <View style={[styles.groupDot, { backgroundColor: dot }]} testID={`${testID}-dot`} />
      {title}
    </View>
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

/**
 * Groupes et puces d'une fenêtre de filtre : titre de groupe en texte normal de 15 (`GroupTitle`), puces compactes du filtre
 * (`FilterChip compact`), « Nom · N » quand l'option porte un compteur. Partagés par `DimensionMenu` et par les sélecteurs de la fiche
 * de mouvement (Hermann, 27/12/2026 : « Nouvelle fiche de mouvement : Zone corporelles / Matériel / : le contenu et le format de la
 * modale ne correspond pas à celui du filtre zone corporelle. Spécialité / Familles gestuelles : adopter le même format que la fenêtre
 * du filtre, taille des pastilles […] »), sans compteur. `optionTestID` : identifiant d'une puce (défaut `${testID}-option-${id}`).
 */
export function DimensionOptionGroups({
  groups,
  selected,
  onToggle,
  testID,
  optionTestID,
  onLongPressOption,
  entryMenuAction,
  rowGap,
}: {
  readonly groups: readonly DimensionMenuGroup[];
  readonly selected: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  readonly testID: string;
  readonly optionTestID?: (id: string) => string;
  /** Appui long sur une option modifiable (`editable`). */
  readonly onLongPressOption?: (id: string) => void;
  /** Action accessible d'une option modifiable (`editable`), alternative à l'appui long. */
  readonly entryMenuAction?: { readonly name: string; readonly label: string; readonly run: (id: string) => void };
  /** D-734 : écart entre deux lignes de puces dans une bande dépliée (Figma : 14) ; absent : 8, comme avant. */
  readonly rowGap?: number;
}) {
  return (
    <>
      {groups.map((group) => (
        <View key={group.id} style={styles.group} testID={`${testID}-group-${group.id}`}>
          <GroupTitle text={group.label} {...(group.dot !== undefined ? { dot: group.dot } : {})} testID={`${testID}-group-${group.id}-title`} />
          <View style={[styles.options, rowGap === undefined ? null : { rowGap }]}>
            {group.options.map((option) => {
              const isSelected = selected.has(option.id);
              // Puce à 0 : grisée et non sélectionnable ; déjà choisie, elle reste décochable.
              const unavailable = (option.count === 0 || option.disabled === true) && !isSelected;
              const action = option.editable === true ? entryMenuAction : undefined;
              const longPress = option.editable === true ? onLongPressOption : undefined;
              return (
                <FilterChip
                  key={option.id}
                  compact
                  label={option.count === null ? option.label : `${option.label} · ${option.count}`}
                  selected={isSelected}
                  disabled={unavailable}
                  {...(option.color !== undefined ? { labelColor: option.color } : {})}
                  {...(option.accessibilityLabel !== undefined ? { accessibilityLabel: option.accessibilityLabel } : {})}
                  {...(option.retired === true ? { retired: true } : {})}
                  {...(longPress !== undefined ? { onLongPress: () => longPress(option.id) } : {})}
                  {...(action !== undefined
                    ? {
                        accessibilityActions: [{ name: action.name, label: action.label }],
                        onAccessibilityAction: (event: { readonly nativeEvent: { readonly actionName: string } }) => {
                          if (event.nativeEvent.actionName === action.name) action.run(option.id);
                        },
                      }
                    : {})}
                  onPress={() => onToggle(option.id)}
                  testID={optionTestID?.(option.id) ?? `${testID}-option-${option.id}`}
                />
              );
            })}
          </View>
        </View>
      ))}
    </>
  );
}

/**
 * D-734 : visuel de la bande d'une famille — image 48 × 48 (Matériel, rectangles Figma exportés) ou carré de la couleur de fond de la
 * famille (Spécialité, D-732).
 */
export type DimensionBandVisual = { readonly image: number } | { readonly color: string };

/**
 * Bande dépliée à l'ouverture (D-734 § 3 : « bande contenant un choix dépliée, sinon la première ») : première famille à bande dont une
 * option est choisie, sinon la première famille à bande ; `null` : aucune famille à bande.
 */
export function initialExpandedBand(groups: readonly DimensionMenuGroup[], selected: ReadonlySet<string>, bands: Readonly<Record<string, DimensionBandVisual>>): string | null {
  const banded = groups.filter((group) => bands[group.id] !== undefined);
  return (banded.find((group) => group.options.some((option) => selected.has(option.id))) ?? banded[0])?.id ?? null;
}

/**
 * D-734 (Hermann, 02/01/2027, Figma « Mouvement — Catalogue — Filtre actif — Menu Matériel en bandes illustrées (proposition) ») :
 * « Filtres dont les valeurs sont regroupées (Matériel, Spécialité) : une bande par famille — cadre arrondi 12, fond #F4F5F8, 8 entre
 * les bandes ; image 48 × 48 (coins 10) à gauche ; nom de la famille 15 Semi Bold ; 2e ligne 12 : sans choix, valeurs de la famille en
 * gris #566173 séparées par « · », tronquées ; avec choix, valeurs choisies en bleu (Medium) ; chevron à droite. Toucher la bande la
 * déplie : fond #EEF0FF, chevron vers le haut, pastilles existantes dessous (composant inchangé). Une seule bande dépliée à la fois. »
 * Familles sans visuel (matériels créés par l'utilisateur, sans titre) : puces sans bande, après les bandes, comme avant.
 */
export function DimensionBandGroups({
  groups,
  selected,
  onToggle,
  bands,
  testID,
  expanded: controlledExpanded,
  onExpandedChange,
}: {
  readonly groups: readonly DimensionMenuGroup[];
  readonly selected: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  readonly bands: Readonly<Record<string, DimensionBandVisual>>;
  readonly testID: string;
  /**
   * D-734, compléments § 4 (Hermann, 02/01/2027 : grande fenêtre Filtres, bandes « toutes repliées à l'ouverture, une seule dépliée à la
   * fois dans toute la fenêtre ») : bande dépliée tenue par la fenêtre (`null` : aucune) et son changement. Absents : état propre,
   * bande initiale selon `initialExpandedBand` (fenêtres de pastille, inchangées).
   */
  readonly expanded?: string | null;
  readonly onExpandedChange?: (id: string | null) => void;
}) {
  // Fixée à l'ouverture de la fenêtre ; ensuite, seul l'appui sur une bande la change.
  const [ownExpanded, setOwnExpanded] = useState<string | null>(() => (controlledExpanded !== undefined ? null : initialExpandedBand(groups, selected, bands)));
  const expanded = controlledExpanded !== undefined ? controlledExpanded : ownExpanded;
  const setExpanded = onExpandedChange ?? setOwnExpanded;
  const banded = groups.filter((group) => bands[group.id] !== undefined);
  const others = groups.filter((group) => bands[group.id] === undefined);
  return (
    <>
      <View style={styles.bands}>
        {banded.map((group) => {
          const visual = bands[group.id]!;
          const open = expanded === group.id;
          const chosen = group.options.filter((option) => selected.has(option.id)).map((option) => option.label);
          const summary = (chosen.length > 0 ? chosen : group.options.map((option) => option.label)).join(" · ");
          return (
            <Reanimated.View
              key={group.id}
              layout={PILL_LAYOUT}
              style={[styles.band, open ? styles.bandOpen : null]}
              testID={`${testID}-band-${group.id}`}
            >
              <Pressable
                onPress={() => setExpanded(open ? null : group.id)}
                accessibilityRole="button"
                accessibilityLabel={`${group.label}, ${summary}`}
                accessibilityState={{ expanded: open }}
                style={styles.bandHeader}
                testID={`${testID}-band-${group.id}-toggle`}
              >
                {"image" in visual ? (
                  <Image source={visual.image} style={styles.bandVisual} contentFit="cover" accessible={false} testID={`${testID}-band-${group.id}-image`} />
                ) : (
                  <View style={[styles.bandVisual, { backgroundColor: visual.color }]} testID={`${testID}-band-${group.id}-color`} />
                )}
                <View style={styles.bandText}>
                  <Text style={styles.bandTitle} numberOfLines={1} testID={`${testID}-band-${group.id}-title`}>
                    {group.label}
                  </Text>
                  <Text
                    style={[styles.bandSummary, chosen.length > 0 ? styles.bandSummaryChosen : null]}
                    numberOfLines={1}
                    testID={`${testID}-band-${group.id}-summary`}
                  >
                    {summary}
                  </Text>
                </View>
                <Image source={open ? BAND_CHEVRON_UP : BAND_CHEVRON_DOWN} style={styles.bandChevron} accessible={false} />
              </Pressable>
              {open ? (
                <Reanimated.View entering={FADE_ENTERING} style={styles.bandOptions} testID={`${testID}-band-${group.id}-options`}>
                  <DimensionOptionGroups groups={[{ ...group, label: "" }]} selected={selected} onToggle={onToggle} rowGap={BAND_ROW_GAP} testID={testID} />
                </Reanimated.View>
              ) : null}
            </Reanimated.View>
          );
        })}
      </View>
      {others.length > 0 ? <DimensionOptionGroups groups={others} selected={selected} onToggle={onToggle} testID={testID} /> : null}
    </>
  );
}

/**
 * D-734 § 5 : bouton pleine largeur « Voir les N mouvements / séances » (44, rayon 22, fond bleu, libellé blanc 15 Semi Bold). Partagé
 * par les fenêtres de pastille et, depuis les compléments du 02/01/2027 (§ 4 : « même style que les fenêtres de pastille »), par la
 * grande fenêtre Filtres.
 */
export function FilterResultButton({ label, onPress, testID }: { readonly label: string; readonly onPress: () => void; readonly testID: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.resultButton} testID={testID}>
      <Text style={styles.resultLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** D-731 : option « Uniquement ces formats » d'une fenêtre ou d'une section Format (libellé, aide, valeur). */
export type OnlyFormatsOption = {
  readonly label: string;
  readonly help: string;
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
};

/**
 * D-731 (Hermann, 31/12/2026 : « une ligne « Uniquement ces formats » avec un interrupteur iOS natif (primitive native, pas d'imitation),
 * aide grise 11 « Séances faites seulement des formats cochés » ») : ligne entière touchable, interrupteur natif (`Switch`, couleurs et
 * alignement communs des interrupteurs). Partagée par le menu Format et la section Format de la feuille Filtres.
 */
export function OnlyFormatsSwitchRow({ option, testID }: { readonly option: OnlyFormatsOption; readonly testID: string }) {
  return (
    <Pressable
      onPress={() => option.onChange(!option.value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: option.value }}
      accessibilityLabel={option.label}
      accessibilityHint={option.help}
      style={styles.onlyRow}
      testID={testID}
    >
      <View style={styles.onlyText} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={styles.onlyLabel} numberOfLines={1}>
          {option.label}
        </Text>
        <Text style={styles.onlyHelp}>{option.help}</Text>
      </View>
      <Switch
        {...switchOffColors}
        style={switchNudge}
        value={option.value}
        onValueChange={option.onChange}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID={`${testID}-switch`}
      />
    </Pressable>
  );
}

/** Gauche de la pointe (repère du panneau) pour une pastille centrée en `center` : sous son centre, sans sortir des coins du panneau. */
export function arrowLeft(center: number, windowWidth: number): number {
  "worklet";
  return Math.min(Math.max(center - ARROW_WIDTH / 2 - GUTTER, ARROW_INSET), windowWidth - 2 * GUTTER - ARROW_WIDTH - ARROW_INSET);
}

/**
 * Fenêtre d'un panneau : rendue par `DimensionPanelLayer`, qui porte le voile et les fondus ; ici, la carte, sa pointe et son contenu.
 * Côté et hauteur selon `menuPlacement`, une fois la hauteur du contenu connue : avant, rien n'est affiché (affichage en un temps).
 */
export function DimensionMenu({
  anchor,
  title,
  groups,
  selected,
  onToggle,
  footerLabel,
  footerAction,
  onlyFormats,
  clearAction,
  resultButton,
  bands,
  onDismiss,
  testID,
}: {
  /** Ancre fournie par la couche (`panelLayout`). */
  readonly anchor: MenuAnchor;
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
  /** D-731 : menu Format — sous les puces, un trait puis la ligne « Uniquement ces formats » ; absent : aucune ligne. */
  readonly onlyFormats?: OnlyFormatsOption | null;
  /**
   * D-734 (Hermann, 02/01/2027) : fenêtre de filtre des catalogues — titre en question (17 Semi Bold, à gauche) et « Effacer » aligné à
   * droite sur le titre, « visible seulement si un choix est fait dans ce filtre » (`null` : caché). Absent : titre centré d'avant.
   */
  readonly clearAction?: { readonly label: string; readonly onPress: () => void } | null;
  /** D-734 § 5 : bouton pleine largeur « Voir les N … » à la place du pied ; absent ou `null` : aucun bouton. */
  readonly resultButton?: { readonly label: string; readonly onPress: () => void } | null;
  /** D-734 § 3 : familles présentées en bandes (visuel par identifiant de groupe) ; absent : groupes et puces d'avant. */
  readonly bands?: Readonly<Record<string, DimensionBandVisual>>;
  readonly onDismiss: () => void;
  readonly testID: string;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const question = clearAction !== undefined;
  const hasButton = resultButton !== undefined && resultButton !== null;
  const hasFooter = footerLabel !== null || footerAction !== null || hasButton;
  // Écart au-dessus du pied, hors de sa mise en page : 14 au-dessus du bouton de résultat (D-734, Figma), 12 au-dessus du pied d'avant.
  const footerMargin = hasButton ? RESULT_MARGIN : FOOTER_MARGIN;
  // Hauteur sans défilement : contenu défilant + pied + liseré.
  const [contentHeight, setContentHeight] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState<number | null>(null);
  const natural = contentHeight === null || (hasFooter && footerHeight === null) ? null : contentHeight + (hasFooter ? footerHeight! + footerMargin : 0) + 2 * MENU_BORDER;
  const placement = menuPlacement(anchor, natural ?? 0);
  const upward = natural !== null && placement.upward;
  const top = natural === null ? anchor.bottom + ARROW.height : placement.top;
  // Défilement seulement si le contenu dépasse encore la place du côté choisi.
  const scrollMaxHeight = Math.max(0, placement.space - (hasFooter ? (footerHeight ?? 0) + footerMargin : 0) - 2 * MENU_BORDER);
  // Pointe sous (ou au-dessus) du centre de la pastille ; elle suit le défilement de la rangée sur le fil UI.
  const zero = useSharedValue(0);
  const scroll = anchor.scroll ?? zero;
  const centerX = anchor.centerX;
  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: arrowLeft(centerX - scroll.value, windowWidth) + (ARROW.width - ARROW_SQUARE) / 2 }, { rotate: "45deg" }],
  }));
  const arrowSide = upward ? styles.arrowBelow : styles.arrowAbove;
  return (
    // Zone extérieure : portée par la couche (`DimensionPanelLayer`), aucune ici.
    <AnchoredPanel
      placement={{ top, left: layout.screenGutter, right: layout.screenGutter }}
      onDismiss={onDismiss}
      outside={null}
      style={natural === null ? styles.unmeasured : null}
      testID={testID}
    >
      <View>
        {/* Pointe en un seul contour avec le panneau : un carré tourné porte l'ombre, sous le panneau ; un second, sans ombre, posé
            sur le panneau, porte le liseré de ses deux côtés tournés vers la pastille et recouvre le bord du panneau à la jonction. */}
        <Reanimated.View style={[styles.arrowSquare, arrowSide, styles.arrowShadow, arrowStyle]} pointerEvents="none" testID={`${testID}-arrow-shadow`} />
        <View style={styles.menu}>
          {/* Défilement iOS standard : élan et rebond (Hermann, 27/12/2026 : « le glissement doit s'arrêter avec ralenti et pas
              brutalement »). [`bounces={false}` : arrêt net au bord — remplacé.] */}
          <ScrollView
            style={{ maxHeight: scrollMaxHeight }}
            contentContainerStyle={[styles.menuContent, question ? styles.questionContent : null]}
            onContentSizeChange={(_width, height) => setContentHeight(height)}
            testID={`${testID}-scroll`}
          >
            {question ? (
              <View style={styles.questionRow}>
                <Text style={styles.questionTitle} accessibilityRole="header" testID={`${testID}-title`}>
                  {title}
                </Text>
                {clearAction === null ? null : (
                  <Pressable
                    onPress={clearAction.onPress}
                    accessibilityRole="button"
                    accessibilityLabel={clearAction.label}
                    hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                    testID={`${testID}-clear`}
                  >
                    <Text style={styles.questionClear}>{clearAction.label}</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <Text style={styles.menuTitle} accessibilityRole="header" testID={`${testID}-title`}>
                {title}
              </Text>
            )}
            {bands === undefined ? (
              <DimensionOptionGroups groups={groups} selected={selected} onToggle={onToggle} testID={testID} />
            ) : (
              <DimensionBandGroups groups={groups} selected={selected} onToggle={onToggle} bands={bands} testID={testID} />
            )}
            {onlyFormats === undefined || onlyFormats === null ? null : (
              <View style={styles.onlyDivider}>
                <OnlyFormatsSwitchRow option={onlyFormats} testID={`${testID}-only-formats`} />
              </View>
            )}
          </ScrollView>
          {hasButton ? (
            <View style={styles.resultZone} onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)} testID={`${testID}-footer`}>
              <FilterResultButton label={resultButton.label} onPress={resultButton.onPress} testID={`${testID}-results`} />
            </View>
          ) : hasFooter ? (
            <View style={styles.footer} onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)} testID={`${testID}-footer`}>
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
        <Reanimated.View
          style={[styles.arrowSquare, arrowSide, upward ? styles.arrowCoverBelow : styles.arrowCoverAbove, arrowStyle]}
          pointerEvents="none"
          testID={`${testID}-arrow`}
        />
      </View>
    </AnchoredPanel>
  );
}

const AnimatedPath = Reanimated.createAnimatedComponent(Path);

/** Voile : une seule forme (`veilPath`), recalculée sur le fil UI au défilement de la rangée et au glissement des pastilles. */
function VeilShape({
  width,
  height,
  holes,
  circle,
  clipLeft,
  scroll,
  offsets,
  remaining,
  testID,
}: {
  readonly width: number;
  readonly height: number;
  readonly holes: readonly VeilHole[];
  readonly circle: VeilCircle | null;
  readonly clipLeft: number;
  readonly scroll: SharedValue<number>;
  readonly offsets: SharedValue<Readonly<Record<string, number>>>;
  readonly remaining: SharedValue<number>;
  readonly testID: string;
}) {
  const animatedProps = useAnimatedProps(() => ({
    d: veilPath(width, height, shiftedHoles(holes, scroll.value, offsets.value, remaining.value, clipLeft), circle),
  }));
  return (
    <Svg width={width} height={height} pointerEvents="none">
      <AnimatedPath animatedProps={animatedProps} fill={VEIL_COLOR} fillRule="nonzero" testID={testID} />
    </Svg>
  );
}

/**
 * Couche du panneau ouvert (rendue par l'écran dans la couche des onglets, au-dessus de la barre et du bouton « + ») — un seul
 * orchestrateur, deux transitions :
 * - voile (ouvert / fermé) : fondu standard à l'ouverture et à la fermeture ; d'une pastille à l'autre, il reste monté et inchangé
 *   (même forme, même opacité, aucun nouveau fondu) ;
 * - contenu : fondu enchaîné (`FadeCrossPresence`), l'ancienne fenêtre fond pendant que la nouvelle apparaît.
 * Appuis : le voile ne prend aucun appui. Des zones transparentes, calculées dans le même repère que lui, ferment le panneau en gardant
 * les choix : tout l'écran sauf la bande des pastilles, bouton rond voilé compris. Dans la bande, les pastilles restent touchables (une
 * autre pastille ouvre son panneau, la même le ferme, la croix efface) et la rangée défile. Menu d'une carte : tout l'écran ferme.
 * Affichage en un temps : rien n'est affiché avant la mesure (`geometry`) et la mise en page de la pastille ouverte.
 */
export function DimensionPanelLayer({
  panel,
  geometry,
  hostTop,
  bounds,
  onDismiss,
  testID,
}: {
  /** Panneau ouvert : clé (fondu enchaîné d'une clé à l'autre), pastille d'ancrage de la rangée (`null` : carte), contenu. */
  readonly panel: { readonly key: string; readonly anchorKey: string | null; readonly render: (anchor: MenuAnchor) => ReactNode } | null;
  readonly geometry: PanelGeometry | null;
  /** Haut de la couche dans la fenêtre (`useTabsOverlayTop`). */
  readonly hostTop: number;
  /** Place des fenêtres, dans la fenêtre de l'appareil : bas de la zone de contexte et haut de la barre d'onglets, marges déduites. */
  readonly bounds: { readonly top: number; readonly bottom: number };
  readonly onDismiss: () => void;
  readonly testID: string;
}) {
  const { width, height } = useWindowDimensions();
  const placed = geometry === null ? null : panelLayout(geometry, panel?.anchorKey ?? null, hostTop, width, height, bounds);
  const anchor = placed?.anchor ?? null;
  const open = panel !== null && anchor !== null;
  // Voile : ouvert, en fermeture (fondu de sortie, sans appui), ou retiré.
  const [veilState, setVeilState] = useState<"open" | "closing" | "hidden">(open ? "open" : "hidden");
  if (open && veilState !== "open") setVeilState("open");
  else if (!open && veilState === "open") setVeilState("closing");
  const opacity = useSharedValue(open ? 1 : 0);
  useLayoutEffect(() => {
    if (veilState === "open") {
      opacity.value = withTiming(1, VEIL_FADE);
      return undefined;
    }
    if (veilState === "hidden") {
      opacity.value = 0;
      return undefined;
    }
    opacity.value = withTiming(0, VEIL_FADE);
    const timer = setTimeout(() => setVeilState((value) => (value === "closing" ? "hidden" : value)), MOTION_FADE_MS);
    return () => clearTimeout(timer);
  }, [veilState, opacity]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // Glissement des pastilles (nouvel ordre, libellé qui change de largeur) : les trous suivent avec la durée et la courbe de leur
  // `LinearTransition`. Seule la mise en page compte (une nouvelle mesure de la rangée ne fait rien glisser).
  const zero = useSharedValue(0);
  const scroll = geometry?.kind === "row" ? geometry.scroll : zero;
  const offsets = useSharedValue<Readonly<Record<string, number>>>({});
  const remaining = useSharedValue(0);
  const previousPills = useRef<readonly RowPillLayout[] | null>(null);
  const pills = geometry?.kind === "row" ? geometry.pills : null;
  useLayoutEffect(() => {
    const before = previousPills.current;
    previousPills.current = pills;
    if (before === null || pills === null) return;
    const current = offsets.value;
    const left = remaining.value;
    const next: Record<string, number> = {};
    let moved = false;
    for (const pill of pills) {
      const old = before.find((item) => item.key === pill.key);
      if (old === undefined) continue;
      const delta = old.x + (current[pill.key] ?? 0) * left - pill.x;
      if (Math.abs(delta) > 0.5) {
        next[pill.key] = delta;
        moved = true;
      }
    }
    if (!moved) return;
    offsets.value = next;
    remaining.value = 1;
    remaining.value = withTiming(0, HOLE_SLIDE);
  }, [pills, offsets, remaining]);
  return (
    <>
      {placed !== null && veilState !== "hidden" ? (
        <Reanimated.View style={[StyleSheet.absoluteFill, veilStyle]} pointerEvents="none" testID={`${testID}-veil`}>
          <VeilShape
            width={width}
            height={height}
            holes={placed.holes}
            circle={placed.circle}
            clipLeft={placed.clipLeft}
            scroll={scroll}
            offsets={offsets}
            remaining={remaining}
            testID={`${testID}-veil-shape`}
          />
        </Reanimated.View>
      ) : null}
      {placed !== null && open
        ? placed.closeZones.map((zone) => (
            <Pressable
              key={zone.id}
              onPress={onDismiss}
              accessible={false}
              style={[styles.closeZone, { left: zone.x, top: zone.y, width: zone.width, height: zone.height }]}
              testID={`${testID}-close-${zone.id}`}
            />
          ))
        : null}
      <FadeCrossPresence contentKey={open ? panel.key : null} style={StyleSheet.absoluteFill} testID={`${testID}-content`}>
        {open ? panel.render(anchor) : null}
      </FadeCrossPresence>
    </>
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
    borderRadius: PILL_RADIUS,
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
  closeZone: { position: "absolute" },
  // Fenêtre pas encore mesurée : rien d'affiché (affichage en un temps).
  unmeasured: { opacity: 0 },
  // Carré de la pointe : centré sur la ligne du bord de la fenêtre tourné vers la pastille ; sa position horizontale suit la pastille
  // (`arrowLeft`).
  arrowSquare: {
    position: "absolute",
    left: 0,
    width: ARROW_SQUARE,
    height: ARROW_SQUARE,
    backgroundColor: colors.background,
  },
  arrowAbove: { top: -ARROW_SQUARE / 2 },
  arrowBelow: { bottom: -ARROW_SQUARE / 2 },
  arrowShadow: { boxShadow: MENU_SHADOW },
  // Liseré des côtés haut et gauche du carré : après rotation, les deux côtés de la pointe tournée vers le haut.
  arrowCoverAbove: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.cardsBorder },
  // Fenêtre ouverte au-dessus de la pastille : pointe en bas, liseré des côtés bas et droit.
  arrowCoverBelow: { borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.cardsBorder },
  // Figma `15972:29803` : carte blanche, liseré #CCD1E0, coins 16 ; ombre renforcée le 27/12/2026 (`MENU_SHADOW`).
  menu: {
    borderRadius: 16,
    borderWidth: MENU_BORDER,
    borderColor: colors.cardsBorder,
    backgroundColor: colors.background,
    boxShadow: MENU_SHADOW,
  },
  menuContent: { paddingHorizontal: 11, paddingTop: 15, gap: spacing[8] },
  // Recette du 27/12/2026 (Hermann : « Centrer le titre de la modale famille de filtre »).
  menuTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, marginBottom: spacing[4], textAlign: "center" },
  group: { gap: spacing[6] },
  // D-734 : titre en question à gauche, « Effacer » aligné à droite sur le titre.
  // Figma `16528:31617` (fenêtre 370) : marges 12, titre à 16 du haut, bandes à 14 sous le titre (écart 8 + 6).
  questionContent: { paddingHorizontal: spacing[12], paddingTop: spacing[16] },
  questionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing[12], marginBottom: spacing[6] },
  questionTitle: { flexShrink: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 17, color: colors.textPrimary },
  questionClear: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 14, color: colors.primary },
  // D-734 § 3 : bandes de famille (Figma `16528:31761` / `16528:31767`) — cadre 12, fond #F4F5F8 (dépliée #EEF0FF), 8 entre les bandes,
  // marge intérieure 8, image 48 (coins 10), texte à 10 de l'image, chevron 14 à 12 du bord droit.
  bands: { gap: spacing[8] },
  band: { borderRadius: 12, backgroundColor: BAND_SURFACE, overflow: "hidden" },
  bandOpen: { backgroundColor: BAND_OPEN_SURFACE },
  bandHeader: { flexDirection: "row", alignItems: "center", padding: spacing[8] },
  bandVisual: { width: 48, height: 48, borderRadius: 10, marginRight: spacing[10] },
  bandText: { flex: 1, gap: 3 },
  bandTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: BAND_TITLE },
  bandSummary: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12, color: BAND_SUMMARY },
  bandSummaryChosen: { fontFamily: "Inter_500Medium", fontWeight: "500", color: colors.primary },
  // Résumé de 246 (66 → 312), chevron à 320, à 12 du bord droit.
  bandChevron: { width: 14, height: 14, marginLeft: spacing[8], marginRight: spacing[4] },
  // Puces à 9 sous l'en-tête de 64 (en-tête 8 + 1), 11 sous la dernière ligne (bande dépliée de 150 pour deux lignes).
  bandOptions: { paddingHorizontal: spacing[8], paddingTop: 1, paddingBottom: 11 },
  // D-734 § 5 : « bouton pleine largeur, fond #0508E5, 15 Semi Bold blanc, coins 22, hauteur 44 ».
  // Figma : bouton 346 × 44 à 12 des bords, 14 sous la dernière bande et 14 au-dessus du bas de la fenêtre.
  resultZone: { marginHorizontal: spacing[12], marginTop: RESULT_MARGIN, paddingBottom: spacing[14] },
  resultButton: { height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing[12] },
  resultLabel: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.background },
  // Hermann, 27/12/2026 : « augmenter l'espace avant et après chaque titre de section de 4px » — avant 8 → 12, après 6 → 10.
  // Hermann, 27/12/2026 : « augmenter l'espace avant les noms de 6px, et après de 4px » — avant 12 → 18 (écart 8 + 10 ; sous le titre
  // du panneau 16 → 22), après 10 → 14 (écart 6 + 8). [Marges 4 / 4 — remplacées.]
  // Hermann, 27/12 : « Augmente la taille des titre de famille dans la fenêtre, à la taille du titre de la fenêtre » (15, comme menuTitle).
  groupTitle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary, marginTop: spacing[10], marginBottom: spacing[8] },
  groupTitleRow: { flexDirection: "row", alignItems: "center", gap: spacing[8], marginTop: spacing[10], marginBottom: spacing[8] },
  groupTitleWithDot: { marginTop: 0, marginBottom: 0, flexShrink: 1 },
  groupDot: { width: 10, height: 10, borderRadius: 5 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing[8] },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 11,
    marginTop: FOOTER_MARGIN,
    paddingVertical: spacing[12],
    borderTopWidth: 1,
    borderTopColor: colors.filterMenuDivider,
    gap: spacing[8],
  },
  footerLabel: { flexShrink: 1, fontFamily: "Inter_400Regular", fontSize: 13, color: colors.textPrimary },
  footerCount: { fontFamily: "Inter_700Bold", fontWeight: "700" },
  footerAction: { flexDirection: "row", alignItems: "center", gap: spacing[6] },
  resetIcon: { width: 21, height: 16 },
  // D-731 : trait au-dessus de la ligne « Uniquement ces formats » (le pied porte le trait du dessous).
  onlyDivider: { marginTop: spacing[4], borderTopWidth: 1, borderTopColor: colors.filterMenuDivider },
  // Recette du 31/12/2026 (Hermann : « le bas de l'interrupteur est légèrement tronqué ») : l'interrupteur natif (31 pt) est dessiné 7 pt
  // plus bas que son cadre (`switchNudge`) ; marge du bas pour qu'il tienne dans la ligne. [paddingTop seul, minHeight 44 — remplacé.]
  onlyRow: { flexDirection: "row", alignItems: "center", gap: spacing[12], paddingTop: spacing[12], paddingBottom: spacing[8], minHeight: 44 },
  onlyText: { flex: 1, gap: 2 },
  onlyLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 15, color: colors.textPrimary },
  onlyHelp: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 11, color: colors.textSecondary },
  footerActionLabel: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 13, color: colors.primary },
});
