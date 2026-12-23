import { Fragment, createContext, useContext, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Path } from "react-native-svg";

import { isBilateral, type ExecutionMode } from "@/domain/activities/ExecutionParameters";
import type { Movement } from "@/domain/activities/Movement";
import { forTimeBlockSeries, movementRole, type ModelAnswers, type ModelMovement, type MovementValues } from "@/domain/sessions/formatModels";
import { MediaPreview, firstMediaPreviewSource, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { SwipeActionsRow } from "@/features/activities/SwipeActionsRow";
import { CardRailXContext, RAIL_COLOR, RAIL_LEFT_IN_CARD, RAIL_WIDTH, snapToPixel } from "@/features/sessions/CompositionSequence";
import { ChargeValue, INLINE_TABLE_FRAME, INLINE_TABLE_INSET, InlineTableContext, TABLE_LAYOUT, TableCell, cellKey, formatSeconds, useTableHeader, valueText, type CellBinding } from "@/features/sessions/FormatTables";
import { strings } from "@/shared/i18n";
import { colors, type } from "@/shared/ui/tokens";
import { valueFieldColors } from "@/shared/ui/valueField";
import { FadeView } from "@/shared/ui/Fade";

/**
 * For time — tableau unique, sans questionnaire (décision de Hermann du 15/11/2026, registre ch07, « For time — tableau unique, sans
 * questionnaire (15/11/2026) » ; CE-FMT-02 §8 ; Figma `12377:26300`, `12413:26346`, `12341:27002`, `12428:26360`).
 *
 * Trois blocs Buy-in, En boucle, Buy-out, pleine largeur, séparés de 10 ; chaque en-tête porte « + Ajouter ». Un bloc vide n'affiche
 * ni colonne ni ± ; dès un mouvement : colonnes S1… (Buy-in, Buy-out) ou Tour 1… (boucle ; S1… en « À la suite »), calées à droite,
 * « − » à gauche des titres (retire la dernière colonne, sans confirmation), « + » fixe à droite (ajoute une colonne). Buy-in et
 * Buy-out : aucun plafond ; boucle : borne du Nombre de tours, même valeur que la ligne dédiée. Trois colonnes visibles, défilement
 * au-delà, signalé par un petit triangle. Ligne de mouvement de 48 (photo 40) : nom, puis « (rép., ± kg) » — l'unité ouvre le
 * popover d'unité natif, « ± kg » ajoute ou retire la charge du mouvement ; à l'ajout, « Unité » en rouge et cases désactivées
 * (« – » grisé) tant qu'elle n'est pas choisie. [Questionnaire, interrupteurs Buy-in / Buy-out / Avec charge, lignes « Nombre de
 * séries du Buy-in / Buy-out » et cartes des mouvements — remplacés pour le For time.]
 *
 * Formats à tableau — écran unique (décision de Hermann du 15/11/2026, registre ch07, « Formats à tableau — écran unique, sans
 * redondance (15/11/2026) » ; CE-FMT-02 §8) : les mêmes blocs servent aux autres Formats — `SeriesBlock` (colonnes de séries ou de
 * tours) et `DimensionBlock` (colonnes à dimensions fixes), avec la même ligne de mouvement (`NameRow`).
 *
 * Formats — saisie par la modale des paramètres d'exécution (décision de Hermann du 16/11/2026, registre ch07, « Formats — saisie par
 * la modale des paramètres d'exécution (16/11/2026) » ; CE-FMT-02 §8 ; mission FORMATS-MODALE-PARAMS-20261116) : sous le nom, un seul
 * texte — « Paramètres à compléter » en rouge tant que l'unité n'est pas choisie, sinon l'unité (« rép. » ou « durée »), suivie de
 * « · bilatéral » si l'option est activée, en bleu ; rien sur la charge. Le nom et ce texte ouvrent la modale des paramètres
 * d'exécution du mouvement ; la photo, la Fiche du mouvement ; les cases restent éditables directement. Plus de « − » ni de « + »
 * dans l'en-tête (nombre de séries ou de tours réglé dans la modale) ; le triangle de défilement prend la place du « + », agrandi à
 * 8 × 13. [Popover d'unité et « (+ kg) » / « (− kg) » sous le nom, « − » / « + » de l'en-tête — remplacés le 16/11/2026.]
 */

const tf = () => strings.screens.formatModel.forTimeTable;
const tt = () => strings.screens.formatModel.table;

/** Colonnes visibles d'un bloc (proposition de Hermann du 15/11/2026 : « au maximum 3 colonnes » visibles, défilement au-delà). */
const VISIBLE_COLUMNS = 3;
/** Cotes de la référence 402 × 874 (Figma `12341:27002`). */
const BLOCK = {
  headerHeight: 28,
  rowHeight: 48,
  photo: 40,
  photoLeft: 12,
  nameLeft: 60,
  addLeft: 83,
  /** Zone du triangle, à droite des colonnes. */
  gutter: 28,
  bottomInset: 4,
  gap: 10,
  cellTop: 12,
  cellTopCharged: 2,
  chargeTop: 25,
  /** Colonnes à dimensions : retrait droit de la dernière colonne (Figma `12455:26716`). */
  sideInset: 16,
} as const;
/**
 * D-681 (Hermann, 11/12/2026, règle 4 ; Figma `13685:1528`) : tableau du For time — lignes affichées d'une colonne (valeur, puis charge
 * si Avec, puis pause si Avec), centrées verticalement dans la ligne du mouvement ; la ligne croît d'une ligne par information au-delà
 * de deux. Lignes secondaires de 13, au pas de 14, à 23 sous le haut de la valeur (case de 24). Autres formats : géométrie inchangée.
 */
type RowGeometry = { readonly height: number; readonly valueTop: number; readonly lineTops: readonly number[]; readonly ruleTop?: number };
/**
 * Hermann, 11/12/2026 (« il faut une ligne de séparation avant la ligne Pause dans le tableau en colonne (voir figma) » ; Figma
 * `14442:1365`, « Filet — au-dessus de la ligne Pause ») : filet de 1 sur toute la largeur des colonnes, la ligne Pause 2 plus bas.
 */
const PAUSE_RULE_GAP = 2;
/**
 * Recette du 16/12/2026 (Hermann : « Activer Pause (sans charge) change l'alignement vertical des valeurs du tableau en colonne, et ne
 * devrait pas ») : la Pause ne déplace jamais la valeur ni la charge — elles gardent leur place dans la ligne de 48 (valeur seule
 * centrée, ou valeur et charge centrées) ; la ligne croît de 14 et la Pause s'ajoute dessous, à la même hauteur avec ou sans charge.
 * [Groupe valeur, charge et pause centré ensemble dans la ligne — remplacé.]
 */
function forTimeRowGeometry(charged: boolean, pauseLine: boolean): RowGeometry {
  const valueTop = (BLOCK.rowHeight - (charged ? 23 + 13 : TABLE_LAYOUT.cellHeight)) / 2;
  const chargeTop = (BLOCK.rowHeight - (23 + 13)) / 2 + 23;
  if (!pauseLine) return { height: BLOCK.rowHeight, valueTop, lineTops: charged ? [chargeTop] : [] };
  const pauseTop = chargeTop + 14 + PAUSE_RULE_GAP;
  return { height: BLOCK.rowHeight + 14, valueTop, lineTops: [chargeTop, pauseTop], ruleTop: pauseTop - PAUSE_RULE_GAP };
}
function rowGeometryOf(item: ModelMovement, kit: RowKit, access: SeriesAccess): RowGeometry | null {
  if (access.pause === undefined) return null;
  const shown = kit.mode(item) !== undefined;
  const pauseLine = shown && access.pause.shown(item.values);
  // Hermann, 11/12/2026 (« la hauteur de la ligne d'objectifs doit rester la même, la pause est placée à la même hauteur avec ou sans
  // ligne de charge ») : la pause garde la place de la charge, même sans charge. [Pause juste sous la valeur sans charge — remplacé.]
  return forTimeRowGeometry(shown && item.values.loadOn === true, pauseLine);
}

/** Triangle de défilement (ton des anciens glyphes « − » / « + »). */
const TRIANGLE = "#AEB4C6";
const PANEL = "#F9FAFC";
const LABEL = "#141414";
const HEAD = "#595E66";
const ROW_SEPARATOR = "#DEE3E5";
/** Fond de la ligne portée par l'appui long, sur toute sa largeur. */
const LIFTED = "#ECEEF4";
/** D-720 (Figma `15399:28306`) : carte miroir d'un mouvement du format déplié en place. */
const MIRROR_CARD_COLOR = "#F7F8FA";
const MIRROR_CARD_GRADIENT = "linear-gradient(157.7deg, rgb(243, 244, 247) 0%, rgb(251, 251, 252) 37.5%, rgb(247, 248, 250) 50%, rgb(241, 243, 246) 83.333%)";
const MIRROR_CARD_INSET = 6;
const MIRROR_CARD_GAP = 4;
/** Hermann, 21/12 : « Éloigne de 4px les deux cartes de la boucle » — espace ajouté entre deux lignes du bloc en boucle déplié en place. */
const LOOP_CARD_SPACING = 4;
/** D-720 (Figma `15399:28305`…) : rail du bloc en boucle — marge gauche, axe, montant du retour (sous la dernière carte). */
// Figma `15399:28303` ; Hermann, 21/12 : « Le rail de la boucle n'est pas aligné avec celui qui part du compte à rebours, ce sont les
// mêmes, même alignement, même couleur, même épaisseur » — axe sur l'axe du rail de la séance (centre de l'illustration du format, 28 du
// bord de la carte ; le bloc déplié en place commence au bord intérieur de la carte), trait du rail de la séance. Cartes à 4 de l'axe.
const LOOP_RAIL_INSET = 26;
const LOOP_RAIL_WIDTH = RAIL_WIDTH;
const LOOP_RAIL_COLOR = RAIL_COLOR;
const LOOP_AXIS_X = RAIL_LEFT_IN_CARD;
/**
 * Bloc déplié en place : son bord gauche est 1 avant le bord intérieur de la carte (cadre extérieur à 6 + liseré 1, contenu ramené de 7).
 * Axe de la boucle = bord gauche du rail de la séance (`CardRailXContext`) ramené dans le repère du bloc ; écart à l'axe par défaut.
 */
const BLOCK_ORIGIN_IN_CARD = -1;
function useLoopAxisShift(): number {
  const railX = useContext(CardRailXContext);
  return railX - BLOCK_ORIGIN_IN_CARD - LOOP_AXIS_X;
}
/** Retour : au centre des photos des cartes (photo de 40 à 12 du nom, marge du rail comprise) — Hermann, 21/12 : « Le rail doit
 *  remonter jusqu'à la photo et repartir de la photo ». */
const LOOP_STEM_X = snapToPixel(LOOP_RAIL_INSET + 12 + 20 - RAIL_WIDTH / 2);
/** Symbole de boucle (Figma « Symbole — boucle » `15399:28379`, 14 × 14) posé sur l'axe, centré sur le libellé « + En boucle ». */
const LOOP_SYMBOL = 14;
const LOOP_SYMBOL_GAP = 2;
const LOOP_SYMBOL_COLOR = "#6B6B72";
const LOOP_RETURN_HEIGHT = 14;
/** Bas du retour (U) au-dessus du bas du bloc : 4 sous la dernière carte (Figma : 3,5). */
const LOOP_U_BOTTOM = 11;
const LOOP_U_HEIGHT = 12;
/** Arrondi du U : son montant droit reste droit jusqu'au bas des cartes miroir (2 au-dessus de la fin de la ligne, U 3 en dessous). */
const LOOP_U_RADIUS = 5;
/** Hauteur du bord extérieur du U, dans l'axe du rail, au-dessus du bas du U (arrondi de rayon `LOOP_U_RADIUS`). */
const LOOP_U_CORNER_RISE = LOOP_U_RADIUS - Math.sqrt(LOOP_U_RADIUS ** 2 - (LOOP_U_RADIUS - RAIL_WIDTH / 2) ** 2);
/**
 * Espace de la jointure sous le U = espace visible entre la pointe de la flèche et la suite de l'axe (coupure de 3 après le sommet du
 * tracé, dont la pointe vive dépasse d'environ la moitié de son onglet). Recette du 21/12 (capture 18h13) : 10 px sous la flèche, 23 px
 * à la jointure (le relèvement de l'arrondi avait été retranché au lieu d'être ajouté).
 */
const LOOP_JUNCTION_GAP = 3 + RAIL_WIDTH / 2 / Math.sin(Math.atan(4 / 5)) / 2;
/**
 * Flèches (Figma « Flèche — rail de gauche (bas) » / « (haut) » : chevron de 8 × 5). Hermann, 21/12 : « le bout de la flèche qui descend
 * n'est pas pointu » — chevron dessiné en tracé, angle vif (raccord en onglet) ; le trait qu'il prolonge s'arrête dans la pointe.
 */
const LOOP_ARROW_HALF = 4;
const LOOP_ARROW_DEPTH = 5;
/** Dépassement de la pointe vive au-delà du sommet du tracé : (épaisseur / 2) / sin(demi-angle). */
const LOOP_ARROW_MITER = RAIL_WIDTH / 2 / Math.sin(Math.atan(LOOP_ARROW_HALF / LOOP_ARROW_DEPTH));
function LoopChevron({ centerX, tip, up, testID }: { readonly centerX: number; readonly tip: number; readonly up: boolean; readonly testID: string }) {
  const width = 2 * LOOP_ARROW_HALF + 2;
  const height = LOOP_ARROW_DEPTH + 4;
  // Sommet du tracé à (largeur / 2, 2) vers le haut, (largeur / 2, hauteur - 2) vers le bas.
  const apex = up ? 2 : height - 2;
  const base = up ? apex + LOOP_ARROW_DEPTH : apex - LOOP_ARROW_DEPTH;
  const mid = width / 2;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: centerX - mid, top: tip - apex, width, height }} testID={testID}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
        <Path d={`M${mid - LOOP_ARROW_HALF} ${base} L${mid} ${apex} L${mid + LOOP_ARROW_HALF} ${base}`} stroke={LOOP_RAIL_COLOR} strokeWidth={RAIL_WIDTH} strokeLinejoin="miter" strokeMiterlimit={10} strokeLinecap="butt" />
      </Svg>
    </View>
  );
}
/** Coupure du trait juste après la pointe de chaque flèche (Figma « Masque — rail de retour (flèche) », axe repris 2 après la flèche). */
const LOOP_ARROW_GAP = 3;

export type ForTimeRole = "BUY_IN" | "TOUR" | "BUY_OUT";

/** Rang d'un mouvement dans la liste complète du Format, avec son mouvement. */
export type BlockRow = { readonly item: ModelMovement; readonly index: number };

/**
 * Comportement commun des lignes de mouvement d'un bloc (photo, nom et ligne des paramètres, glissement « Supprimer », Monter /
 * Descendre). `mode` : unité affichée (`undefined` : « Paramètres à compléter » en rouge, cases désactivées).
 */
export type RowKit = {
  readonly movementOf: (item: ModelMovement) => Movement | null;
  readonly mode: (item: ModelMovement) => ExecutionMode | undefined;
  /** Le nom et la ligne des paramètres ouvrent la modale des paramètres d'exécution (16/11/2026, tous les Formats à tableau). */
  readonly onOpenParameters: (index: number) => void;
  /**
   * Recette du 16/11/2026 (Autres constats c, Hermann : « Death by - Il faut le même principe d'affichage du texte "Paramètres à
   * compléter" de la modale des paramètres d'exécution. ») : paramètres encore à renseigner alors que l'unité est connue (Death by :
   * Départ ou Incrément vide) → « Paramètres à compléter ».
   */
  readonly parametersMissing?: (item: ModelMovement) => boolean;
  readonly onOpenSheet: (movement: Movement) => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, direction: -1 | 1) => void;
  /**
   * Recette iPhone du 16/11/2026 (Hermann, fmt-entree : « on devrait pouvoir réordonner les mouvements du tableau avec un appui
   * long ») : déplacement d'une ligne dans son bloc, de `from` à `to` (rangs dans la liste complète du Format).
   */
  readonly onReorder?: (from: number, to: number) => void;
  readonly revealedId: string | null;
  readonly onReveal: (id: string | null) => void;
  /** Préfixe des identifiants de test d'une ligne. */
  readonly rowTestID: (index: number) => string;
  /**
   * D-645 (Hermann, 03/12/2026 ; Figma `13650:24348`, `13608:24324`, `13705:24401`) : format déplié dans la Composition — réglages du
   * mouvement déployés sous SA ligne, pleine largeur du bloc (`null` : ligne non déployée). Absent : rendu du bloc inchangé.
   */
  readonly expanded?: (index: number) => React.ReactNode | null;
  /**
   * Hermann, 23/12/2026 (Formats — Lot 1, Figma `15170:27366`) : « Déjà au minimum reproduit l'emplacement des cartes sur l'écran par rapport aux rails » — réglages déployés DANS la carte miroir du mouvement (même retrait que les cartes : rail de la boucle à gauche, 6 du bord
   * droit), qui s'allonge sous la ligne ; sans filet. Absent : réglages pleine largeur sous la ligne (rendu inchangé, autres formats).
   */
  readonly expandedInCard?: boolean;
};

/**
 * D-645 (03/12/2026) : lignes d'un bloc découpées après chaque ligne déployée ; chaque segment garde la mise en page du bloc (noms,
 * colonnes), le contenu déployé est posé entre deux segments, pleine largeur. Sans ligne déployée : un seul segment (rendu inchangé).
 */
function rowSegments(rows: readonly BlockRow[], kit: RowKit): { readonly from: number; readonly rows: readonly BlockRow[]; readonly after: React.ReactNode | null }[] {
  const segments: { from: number; rows: BlockRow[]; after: React.ReactNode | null }[] = [{ from: 0, rows: [], after: null }];
  rows.forEach((row, local) => {
    const current = segments[segments.length - 1]!;
    current.rows.push(row);
    const after = kit.expanded?.(row.index) ?? null;
    if (after !== null && local < rows.length) {
      current.after = after;
      segments.push({ from: local + 1, rows: [], after: null });
    }
  });
  return segments.filter((segment, at) => at === 0 || segment.rows.length > 0 || segment.after !== null);
}

/** Appui long avant le déplacement d'une ligne (même délai que l'appui long des anciennes cartes, constat du 06/11/2026). */
const ROW_LONG_PRESS_MS = 500;

/**
 * Déplacement d'une ligne d'un bloc par appui long (geste natif de react-native-gesture-handler, `Pan` activé après l'appui long,
 * comme les anciennes cartes de mouvement) : la ligne portée suit le doigt, les lignes franchies se décalent d'une hauteur de ligne ;
 * au relâchement, la ligne prend sa nouvelle place dans son bloc (sans en sortir).
 */
function useRowDrag(rows: readonly BlockRow[], kit: RowKit, testID: string, spacing = 0) {
  const rowStep = BLOCK.rowHeight + spacing;
  const [drag, setDrag] = useState<{ readonly from: number; readonly dy: number } | null>(null);
  // Valeur courante du geste, lue par les rappels du geste natif (jamais pendant le rendu).
  const dragRef = useRef<{ readonly from: number; readonly dy: number } | null>(null);
  const update = (next: { readonly from: number; readonly dy: number } | null) => {
    dragRef.current = next;
    setDrag(next);
  };
  const targetOf = (current: { readonly from: number; readonly dy: number }) =>
    Math.max(0, Math.min(rows.length - 1, current.from + Math.round(current.dy / rowStep)));
  const enabled = kit.onReorder !== undefined && rows.length > 1;
  const gesture = (local: number) =>
    Gesture.Pan()
      .enabled(enabled)
      .activateAfterLongPress(ROW_LONG_PRESS_MS)
      .runOnJS(true)
      .onStart(() => {
        kit.onReveal(null);
        update({ from: local, dy: 0 });
      })
      .onUpdate((event) => {
        const current = dragRef.current;
        if (current !== null) update({ ...current, dy: event.translationY });
      })
      .onEnd((_event, success) => {
        const current = dragRef.current;
        update(null);
        if (!success || current === null) return;
        const to = targetOf(current);
        const from = rows[current.from];
        const target = rows[to];
        if (to !== current.from && from !== undefined && target !== undefined) kit.onReorder?.(from.index, target.index);
      })
      .onFinalize(() => {
        if (dragRef.current !== null) update(null);
      })
      .withTestId(`${testID}-drag-${local}`);
  /** Décalage vertical d'une ligne pendant le geste. */
  const offset = (local: number) => {
    if (drag === null) return 0;
    if (local === drag.from) return drag.dy;
    const to = targetOf(drag);
    if (local > drag.from && local <= to) return -rowStep;
    if (local < drag.from && local >= to) return rowStep;
    return 0;
  };
  /**
   * Recette iPhone du 16/11/2026 (r16-appui-long, Hermann : « La ligne se déplace, mais visuellement elle est séparée en deux
   * verticalement (entre le nom et le tableau) ») : la ligne portée a le même fond sur toute sa largeur (nom, valeurs, marge droite),
   * sans ombre propre à chaque partie. [Ombre portée par chaque partie — remplacé le 16/11/2026.]
   */
  const moved = (local: number, extra: object | null = null) => {
    const dy = offset(local);
    const lifted = drag !== null && drag.from === local;
    return dy === 0 && !lifted ? null : [{ transform: [{ translateY: dy }] }, lifted ? styles.lifted : null, lifted ? extra : null];
  };
  const lifted = (local: number) => drag !== null && drag.from === local;
  /** Recette du 16/11/2026 (r16-appui-long, Hermann : « Il faut désactiver le glisser gauche pendant le déplacement »). */
  const dragging = drag !== null;
  return { gesture, moved, lifted, dragging };
}

/** Accès aux valeurs d'une colonne de série (For time : volumes / loads ; EMOM, Superset, Progression : cells). */
export type SeriesAccess = {
  readonly objective: (values: MovementValues, at: number) => number | null;
  readonly load: (values: MovementValues, at: number) => number | null;
  readonly write: (
    values: MovementValues,
    at: number,
    patch: { readonly objective?: number | null; readonly load?: number | null; readonly pause?: number | null },
  ) => MovementValues;
  /**
   * D-681 (Hermann, 11/12/2026 ; Figma `13685:1528`) : For time — pause de chaque tour sous la valeur (et la charge), affichée si
   * « Pause entre les séries » est Avec ; jamais dans la dernière colonne. Absent : aucune ligne de pause (autres formats).
   */
  readonly pause?: { readonly shown: (values: MovementValues) => boolean; readonly value: (values: MovementValues, at: number) => number | null };
  /**
   * Hermann, 11/12/2026 (For time) : « lorsqu'on appui sur séries identiques, seule la première colonne "Tour 1" du tableau est active,
   * les autres sont grisées, et héritent de la valeur renseignée dans Tours 1 pour l'objectif, la charge et la pause ». Absent : toutes
   * les colonnes actives (autres formats).
   */
  readonly inherited?: (values: MovementValues, at: number) => boolean;
  /** Préfixes des identifiants de test d'une case et de sa charge. */
  readonly cellTestID: (index: number, at: number) => string;
  readonly loadTestID: (index: number, at: number) => string;
  /** Case en cause (contrôle EMOM des durées). */
  readonly flagged?: (index: number, at: number) => boolean;
};

/** Séries Identiques (For time) : colonnes après « Tour 1 », grisées, qui en reprennent les valeurs. */
const forTimeInherited = (values: MovementValues, at: number) => values.seriesKind === "UNIFORM" && at > 0;
const FOR_TIME_ACCESS: SeriesAccess = {
  objective: (values, at) => values.volumes?.[forTimeInherited(values, at) ? 0 : at] ?? null,
  load: (values, at) => values.loads?.[forTimeInherited(values, at) ? 0 : at] ?? null,
  write: (values, at, patch) => {
    // Hermann, 11/12/2026 : séries Identiques — seule la colonne « Tour 1 » se renseigne ; les suivantes, grisées, prennent sa valeur.
    // [D-681 règle 5 : suivantes reprenant la valeur si vides ou égales à l'ancienne, et modifiables (colonne modifiée seule : À
    // CLARIFIER) — remplacé le 11/12/2026.]
    const set = (list: readonly (number | null)[] | undefined, value: number | null | undefined, width: number) => {
      const next = [...(list ?? [])];
      while (next.length <= at) next.push(null);
      if (value === undefined) return next;
      next[at] = value;
      if (values.seriesKind === "UNIFORM" && at === 0) for (let column = 1; column < width; column += 1) next[column] = value;
      return next;
    };
    const width = values.volumes?.length ?? 0;
    const volumes = set(values.volumes, patch.objective, width);
    const loads = set(values.loads, patch.load, width);
    // Dernière colonne sans pause : la reprise s'arrête à l'avant-dernière.
    const pauses = set(values.pauses, patch.pause, width - 1);
    return { ...values, volumes, loads, ...(patch.pause !== undefined || values.pauses !== undefined ? { pauses } : {}) };
  },
  pause: {
    // Hermann, 11/12/2026 : « Pause entre les séries ne doit pas s'afficher s'il n'y a qu'un tour » — une seule colonne : ni titre, ni filet, ni pause.
    shown: (values) => values.pauseOn === true && (values.volumes?.length ?? 0) > 1,
    value: (values, at) => values.pauses?.[forTimeInherited(values, at) ? 0 : at] ?? null,
  },
  inherited: forTimeInherited,
  cellTestID: (index, at) => `format-for-time-${index}-${at}`,
  loadTestID: (index, at) => `format-for-time-${index}-${at}-load`,
};

export function ForTimeBlocks({
  movements,
  answers,
  sequence: _sequence,
  movementOf,
  onAdd,
  addTextOf,
  onChange,
  onOpenParameters,
  onOpenSheet,
  onRemove,
  onMove,
  onReorder,
  revealedId,
  onReveal,
  cell,
  expanded,
  expandedInCard,
}: {
  readonly movements: readonly ModelMovement[];
  readonly answers: ModelAnswers;
  /** Exécution « À la suite » : colonnes de la boucle S1… au lieu de Tour 1… */
  readonly sequence: boolean;
  readonly movementOf: (item: ModelMovement) => Movement | null;
  readonly onAdd: (role: "LOOP" | "BUY_IN" | "BUY_OUT") => void;
  /** Libellé du lien d’un bloc (D-572 : « + Ajouter », puis « + Modifier » dès un mouvement choisi). Par défaut « + Ajouter ». */
  readonly addTextOf?: (role: "LOOP" | "BUY_IN" | "BUY_OUT") => string;
  readonly onChange: (index: number, values: MovementValues) => void;
  readonly onOpenParameters: (index: number) => void;
  readonly onOpenSheet: (movement: Movement) => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, direction: -1 | 1) => void;
  readonly onReorder?: (from: number, to: number) => void;
  readonly revealedId: string | null;
  readonly onReveal: (id: string | null) => void;
  readonly cell: CellBinding;
  /** D-645 (03/12/2026) : mouvement déployé sous sa ligne (format déplié dans la Composition). */
  readonly expanded?: (index: number) => React.ReactNode | null;
  /** Réglages déployés dans la carte miroir du mouvement (voir `RowKit.expandedInCard`). */
  readonly expandedInCard?: boolean;
}) {
  const inlineTable = useContext(InlineTableContext);
  const kit: RowKit = {
    movementOf,
    mode: (item) => item.values.mode,
    ...(expanded !== undefined ? { expanded } : {}),
    ...(expandedInCard === true ? { expandedInCard } : {}),
    onOpenParameters,
    onOpenSheet,
    onRemove,
    onMove,
    ...(onReorder !== undefined ? { onReorder } : {}),
    revealedId,
    onReveal,
    rowTestID: (index) => `format-for-time-${index}`,
  };
  const indexed = movements.map((item, index) => ({ item, index }));
  const block = (role: ForTimeRole, title: string, addRole: "LOOP" | "BUY_IN" | "BUY_OUT", testID: string) => {
    const rows = indexed.filter(({ item }) => movementRole(item) === role);
    const count = role === "TOUR" ? (answers.roundCount ?? 1) : forTimeBlockSeries(answers, role);
    // Hermann, 11/12/2026 (For time, « modifier les intitulés (nombre de séries) et les titres de colonnes : Buy In / Buy Out : un mouvement : séries ; plusieurs mouvements : tour (les mouvements sont exécutés par tour et pas par serie) ; en boucle : tours »).
    // [Boucle « À la suite » en séries ; buy-in et buy-out toujours en séries — remplacés.]
    const rounds = role === "TOUR" || rows.length > 1;
    const heading = (at: number) => (rounds ? tt().round : tt().series).replace("{n}", String(at + 1));
    return (
      <SeriesBlock
        key={role}
        title={title}
        rows={rows}
        count={count}
        heading={heading}
        onAdd={() => onAdd(addRole)}
        {...(addTextOf !== undefined ? { addText: addTextOf(addRole) } : {})}
        kit={kit}
        access={FOR_TIME_ACCESS}
        onChange={onChange}
        cell={cell}
        testID={testID}
      />
    );
  };
  return (
    <View style={[styles.blocks, inlineTable ? styles.blocksInline : null]} testID="format-for-time-blocks">
      {block("BUY_IN", tf().buyIn, "BUY_IN", "format-buy-in")}
      {block("TOUR", tf().loop, "LOOP", "format-loop")}
      {block("BUY_OUT", tf().buyOut, "BUY_OUT", "format-buy-out")}
    </View>
  );
}

/**
 * D-720 (Hermann, 20/12/2026 ; spec « Composition — formats dans le rail » §2 ; Figma `15399:28322`, `14969:27214`, `15316:28139`) :
 * libellé de zone du format déplié en place = bouton d'ajout (« 1× · + Buy-in · 3 tours », « + En boucle · À la suite »,
 * « + En boucle · Jusqu'à la fin des 12′00″ »). Fourni par l'écran du format pour chaque bloc (clé : identifiant de test du bloc) ;
 * seul le texte « + <titre> » (et le mode d'exécution) est le lien, le reste est gris. Aucune autre ligne d'ajout.
 */
export type ZoneLabel = {
  readonly prefix?: string;
  readonly title: string;
  readonly suffix?: string;
  readonly suffixLink?: boolean;
  /** D-720 §2 (« boucle avec son propre rail et son retour ») : bloc des mouvements en boucle — rail et retour dessinés à gauche. */
  readonly loop?: boolean;
};
export const ZoneLabelContext = createContext<((blockTestID: string) => ZoneLabel | null) | null>(null);

/** Libellé de zone du bloc `testID` dans le format déplié en place (`null` hors place ou sans libellé). */
function useZoneLabel(testID: string): ZoneLabel | null {
  const inlineTable = useContext(InlineTableContext);
  const zoneOf = useContext(ZoneLabelContext);
  return inlineTable !== null ? (zoneOf?.(testID) ?? null) : null;
}

/**
 * D-720 (spec §2 « boucle avec son propre rail et son retour » ; Figma « Rail — boucle (axe…) », « Flèche — rail de gauche (bas) »,
 * « Rail — retour de boucle », « Flèche — rail de retour (haut) », `15399:28305`…`15399:28387`) : rail du bloc en boucle, dans la marge
 * gauche du cadre — axe du libellé jusqu'au bas des cartes, flèche vers le bas, puis retour qui remonte sous la dernière carte (flèche
 * vers le haut). Trait du rail de la Composition (1,5, #7A7A80). Dessin seul, sans toucher.
 */
function LoopRail({ testID, top }: { readonly testID: string; readonly top: number }) {
  // Libellé de zone : ligne de 15 à 8 (+ delta) du haut de l'en-tête (`zoneLine`) ; le symbole est centré sur elle.
  const symbolTop = 8 + (top - BLOCK.headerHeight) / 2 + (15 - LOOP_SYMBOL) / 2;
  const dx = useLoopAxisShift();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={`${testID}-loop-rail`}>
      {/* Axe : du haut du cadre au symbole, symbole, puis du symbole au U. */}
      <View style={[styles.loopAxis, { left: LOOP_AXIS_X + dx, top: 0, bottom: undefined, height: symbolTop - LOOP_SYMBOL_GAP }]} testID={`${testID}-loop-axis-top`} />
      <View style={[styles.loopSymbol, { top: symbolTop, transform: [{ translateX: dx }] }]} testID={`${testID}-loop-symbol`}>
        <Svg width={LOOP_SYMBOL} height={LOOP_SYMBOL} viewBox="0 0 14 14" fill="none">
          <Path d="M9.99833 3.42417C10.8391 4.12918 11.4045 5.10788 11.5953 6.18838C11.7862 7.26888 11.5902 8.38206 11.0418 9.33241C10.4934 10.2828 9.62768 11.0095 8.5967 11.3849C7.56572 11.7604 6.43542 11.7606 5.40432 11.3855C4.37322 11.0103 3.50727 10.2839 2.95857 9.33371C2.40987 8.38354 2.21352 7.27042 2.40399 6.18986C2.59447 5.1093 3.1596 4.13041 4.00012 3.42513C4.84063 2.71985 5.90278 2.33329 7 2.33333" stroke={LOOP_SYMBOL_COLOR} strokeWidth={1.05} strokeLinecap="round" />
          <Path d="M5.08667 0.9975L7 2.33333L5.08667 3.66917" stroke={LOOP_SYMBOL_COLOR} strokeWidth={1.05} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={[styles.loopAxis, { left: LOOP_AXIS_X + dx, top: symbolTop + LOOP_SYMBOL + LOOP_SYMBOL_GAP }]} testID={`${testID}-loop-axis`} />
      <View style={[styles.loopReturn, { left: LOOP_AXIS_X + dx, width: LOOP_STEM_X - LOOP_AXIS_X - dx + LOOP_RAIL_WIDTH }]} testID={`${testID}-loop-return`} />
      {/* Hermann, 21/12 : « Le rail en dehors de la boucle doit remonter sur l'autre rail, en respectant l'espace de séparation à la
          jointure » — rail de la séance repris sous le U jusqu'au bas du cadre. Hermann, 21/12 : « qu'il soit égal à celui entre le bout de
          la flèche et la suite du rail » — 3 sous le trait du U mesuré dans l'axe (l'arrondi le remonte là). [À 3 du bas du U — remplacé.] */}
      <View style={[styles.loopAxis, { left: LOOP_AXIS_X + dx, top: undefined, bottom: 0, height: snapToPixel(LOOP_U_BOTTOM + LOOP_U_CORNER_RISE - LOOP_JUNCTION_GAP) }]} testID={`${testID}-loop-rail-out`} />
    </View>
  );
}

/**
 * D-720 (Figma « Flèche — rail de gauche (bas) » `15399:28382`, « Flèche — rail de retour (haut) » `15399:28385`, « Masque — rail de
 * retour (flèche) » `15399:28384` ; recette de Hermann du 21/12 : « Le rail doit remonter jusqu'à la photo et repartir de la photo. La
 * flèche qui remonte doit être centrée entre les deux photos ») : retour au centre des photos, qui relie le bas du U à la photo de la
 * dernière carte, puis chaque photo à la précédente, et la première au libellé — comme le rail de la séance relie les photos. Flèche
 * vers le haut centrée entre les deux dernières photos (entre le libellé et la photo s'il n'y a qu'un mouvement), flèche vers le bas
 * sur l'axe au haut de la dernière carte ; coupure du trait juste après chaque pointe. Au-dessus des cartes, sans toucher.
 */
function LoopArrows({
  color,
  header,
  heights,
  last,
  openedAfter,
  spacing,
  testID,
}: {
  readonly color: string;
  /** Espace entre deux lignes. */
  readonly spacing: number;
  /** Hauteur de l'en-tête (première tranche du bloc) ; `null` pour une tranche suivante. */
  readonly header: number | null;
  readonly heights: readonly number[];
  /** Tranche qui contient la dernière ligne du bloc. */
  readonly last: boolean;
  /** Réglages déployés sous la dernière ligne de la tranche. */
  readonly openedAfter: boolean;
  readonly testID: string;
}) {
  const dx = useLoopAxisShift();
  const tops: number[] = [];
  heights.reduce((y, height) => (tops.push(y), y + height + spacing), header ?? 0);
  const n = heights.length;
  // Hermann, 21/12 : « le rail doit toucher le gabarit des photos » — bords des photos sur la grille des pixels, comme la mise en page.
  const photoTop = (at: number) => snapToPixel(tops[at]! + 4);
  const photoBottom = (at: number) => snapToPixel(tops[at]! + 4 + BLOCK.photo);
  const stemCenter = LOOP_STEM_X + RAIL_WIDTH / 2;
  const axisCenter = LOOP_AXIS_X + dx + RAIL_WIDTH / 2;
  const pieces: React.ReactNode[] = [];
  const line = (key: string, from: number, to: number) => {
    if (to - from > 0.5) pieces.push(<View key={key} style={[styles.loopStem, { top: from, height: to - from }]} testID={`${testID}-loop-stem-${key}`} />);
  };
  // Flèche vers le haut au centre de [from, to], trait repris sous la pointe, coupure au-dessus.
  const arrowUp = (from: number, to: number) => {
    // Chevron centré sur [from, to] ; le trait du dessous s'arrête au sommet du tracé, dans la pointe.
    const tip = snapToPixel((from + to) / 2 - LOOP_ARROW_DEPTH / 2);
    line("arrow-below", tip, to);
    pieces.push(<LoopChevron key="arrow-up" centerX={stemCenter} tip={tip} up testID={`${testID}-loop-arrow-up`} />);
    const gapTop = tip - LOOP_ARROW_MITER - LOOP_ARROW_GAP;
    pieces.push(<View key="gap-return" style={[styles.loopGap, { top: gapTop, height: LOOP_ARROW_GAP }]} testID={`${testID}-loop-gap-return`} />);
    line("arrow-above", from, gapTop);
  };
  const labelBottom = header === null ? null : header - 4;
  if (labelBottom !== null && n > 0) {
    if (last && n === 1) arrowUp(labelBottom, photoTop(0));
    else line("label", labelBottom, photoTop(0));
  }
  for (let at = 0; at < n - 1; at++) {
    if (last && at === n - 2) arrowUp(photoBottom(at), photoTop(at + 1));
    else line(`between-${at}`, photoBottom(at), photoTop(at + 1));
  }
  if (last && n > 0) {
    // Du U (bas du bloc) à la photo de la dernière carte.
    // Montant droit du U, au-dessus de la carte miroir : de la photo au bas de la carte, où l'arrondi du U commence.
    const rowsBottom = tops[n - 1]! + heights[n - 1]!;
    if (!openedAfter) {
      const uTop = photoBottom(n - 1);
      const uBottom = snapToPixel(rowsBottom - MIRROR_CARD_GAP / 2);
      pieces.push(<View key="u" style={[styles.loopStem, { top: uTop, height: Math.max(0, uBottom - uTop) }]} testID={`${testID}-loop-stem-u`} />);
    }
    // Flèche vers le bas sur l'axe, au haut de la dernière carte ; l'axe est coupé dès le sommet du tracé (pointe vive), puis sur 3.
    const tip = snapToPixel(tops[n - 1]! + 1);
    pieces.push(<View key="gap-axis" style={[styles.loopMask, { left: LOOP_AXIS_X + dx - 1, top: tip, height: LOOP_ARROW_MITER + LOOP_ARROW_GAP, backgroundColor: color }]} testID={`${testID}-loop-gap-axis`} />);
    pieces.push(<LoopChevron key="arrow-down" centerX={axisCenter} tip={tip} up={false} testID={`${testID}-loop-arrow-down`} />);
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={`${testID}-loop-arrows-${last ? "last" : "part"}`}>
      {pieces}
    </View>
  );
}

/**
 * D-720 (spec §2 « Rail : mouvements en cartes miroir » ; Figma « Fond argenté — … » `15399:28306`) : format déplié en place — chaque
 * mouvement sur une carte arrondie (12) au fond argenté, à 6 des bords du cadre et séparée de la suivante ; les traits de séparation
 * du tableau disparaissent. Fond posé sous la ligne (noms et colonnes), sans changer la place du contenu ni les cases modifiables.
 * Ligne ouverte (réglages déployés dessous) : fond blanc existant (`OpenedRowFill`). Hors format déplié en place : rien.
 */
function MirrorCardFills({
  inlineTable,
  top,
  heights,
  skipLast,
  hidden,
  left = 0,
  spacing = 0,
  testID,
}: {
  readonly inlineTable: string | null;
  /** Espace entre deux lignes (bloc en boucle). */
  readonly spacing?: number;
  /** Retrait gauche supplémentaire (bloc en boucle : marge du rail). */
  readonly left?: number;
  readonly top: number;
  readonly heights: readonly number[];
  readonly skipLast: boolean;
  readonly hidden: boolean;
  readonly testID: string;
}) {
  if (inlineTable === null || hidden) return null;
  let y = top;
  return (
    <>
      {heights.map((height, at) => {
        const rowTop = y;
        y += height + spacing;
        if (skipLast && at === heights.length - 1) return null;
        return <View key={at} pointerEvents="none" style={[styles.mirrorCard, { left: MIRROR_CARD_INSET + left, top: rowTop + MIRROR_CARD_GAP / 2, height: height - MIRROR_CARD_GAP }]} testID={`${testID}-mirror-${at}`} />;
      })}
    </>
  );
}

/**
 * Hermann, 03/12/2026 : « Dans les paramètres chaque type de mouvement doit avoir son cadre autour de son tableau : Buy-In, +En boucle,
 * +Buy-out (actuellement il y a un cadre pour les deux ou les trois) » — format déplié en place : un cadre à liseré par bloc (retrait de 6,
 * fond du tableau), contenu ramené à sa place. Hors place : aucun cadre (rendu inchangé).
 */
function InlineBlockFrame({ color, children }: { readonly color: string | null; readonly children: React.ReactNode }) {
  if (color === null) return <>{children}</>;
  return (
    // D-720 (Figma « Cadre — mouvements en boucle » `15399:28305`) : cadre arrondi teinté, sans liseré (les cartes miroir le structurent).
    <View style={[INLINE_TABLE_FRAME, { marginHorizontal: INLINE_TABLE_INSET, backgroundColor: color, borderWidth: 0 }]}>
      <View style={{ marginHorizontal: -(INLINE_TABLE_INSET + 1) }}>{children}</View>
    </View>
  );
}

/**
 * D-646 (ex-D-629, « Mouvement en cours de modification », Hermann, 03/12/2026) : format déplié en place — le mouvement ouvert (dernière
 * ligne d'un segment suivi de ses réglages) et son bloc de paramètres forment un seul bloc blanc ; les autres lignes gardent la couleur
 * claire du format. `OpenedRowFill` : fond blanc de la ligne ouverte, sur toute la largeur du bloc, sous son contenu ; `OpenedAfter` :
 * fond blanc des réglages déployés, sous le filet du tableau (précision de Hermann du 03/12/2026). Hors format déplié en place : rien.
 */
function OpenedRowFill({
  inlineTable,
  opened,
  top,
  height = BLOCK.rowHeight,
  card = null,
}: {
  readonly inlineTable: string | null;
  readonly opened: boolean;
  readonly top: number;
  readonly height?: number;
  /** Réglages dans la carte : haut de la carte miroir (retrait gauche supplémentaire du bloc), prolongée par `OpenedAfter`. */
  readonly card?: { readonly left: number } | null;
}) {
  if (inlineTable === null || !opened) return null;
  if (card !== null) {
    return (
      <View
        pointerEvents="none"
        style={[styles.openedCardTop, { left: MIRROR_CARD_INSET + card.left, top: top + MIRROR_CARD_GAP / 2, height: height - MIRROR_CARD_GAP / 2 }]}
        testID="format-opened-row-fill"
      />
    );
  }
  return <View pointerEvents="none" style={[styles.openedFill, { top, height }]} testID="format-opened-row-fill" />;
}

function OpenedAfter({
  inlineTable,
  card = null,
  children,
}: {
  readonly inlineTable: string | null;
  /** Hermann, 23/12/2026 (Formats — Lot 1, Figma `15170:27366`) : « Déjà au minimum reproduit l'emplacement des cartes sur l'écran par rapport aux rails » : bas de la carte miroir du mouvement, sous sa ligne, sans filet. [Fond blanc pleine largeur et filet — remplacés.] */
  readonly card?: { readonly left: number } | null;
  readonly children: React.ReactNode;
}) {
  if (children === null) return null;
  if (inlineTable === null) return <>{children}</>;
  if (card !== null) {
    return (
      <View style={[styles.openedCardBottom, { marginLeft: MIRROR_CARD_INSET + card.left }]} testID="format-opened-parameters">
        {children}
      </View>
    );
  }
  return (
    <View style={styles.openedAfter} testID="format-opened-parameters">
      {children}
      {/* Hermann, 03/12/2026 (précise D-646 point 3) : « Ajoute un trait de séparation entre la ligne du mouvement et la première
          ligne de ses paramètres » — filet existant du tableau, posé en haut des réglages. [Sans filet — remplacé.] */}
      <View style={styles.separator} pointerEvents="none" testID="format-opened-parameters-separator" />
    </View>
  );
}

/** Pile de blocs pleine largeur, séparés de 10 (même cadre que les blocs du For time). */
export function FormatBlocks({ children, testID }: { readonly children: React.ReactNode; readonly testID: string }) {
  // Hermann, 03/12/2026 : « Le bord haut du tableau doit s'arrêter à la limite du fond coloré » (format déplié en place).
  const inlineTable = useContext(InlineTableContext);
  return (
    <View style={[styles.blocks, inlineTable ? styles.blocksInline : null]} testID={testID}>
      {children}
    </View>
  );
}

/** En-tête d'un bloc : titre, « + Ajouter » (désactivé : Superset à deux mouvements), puis éléments propres au bloc. */
function BlockHeader({
  title,
  onAdd,
  addDisabled = false,
  addLeft = BLOCK.addLeft,
  addText = tf().add,
  testID,
  children,
}: {
  readonly title: string;
  readonly onAdd: () => void;
  readonly addDisabled?: boolean;
  readonly addLeft?: number;
  /** Libellé du lien (« + Ajouter » ; dès un mouvement choisi : « + Modifier », D-572). */
  readonly addText?: string;
  readonly testID: string;
  readonly children?: React.ReactNode;
}) {
  // Hermann, 03/12/2026 : bande d'en-tête à la hauteur Figma dans le format déplié en place (`TableHeaderHeightContext`).
  const tableHead = useTableHeader();
  const inlineTable = useContext(InlineTableContext);
  // Hermann, 03/12/2026 : « remplace dans les tableaux "Mouvements   + Modifier" par "+ Mouvements" qui lance l'action, même chose
  // pour le buy in et le buy out » — format déplié en place (tous formats) : un seul lien « + <titre> », à la place du titre.
  const zone = useZoneLabel(testID);
  if (zone !== null) {
    return (
      <View style={[styles.header, { height: BLOCK.headerHeight + 2 * tableHead.delta }]}>
        <View style={[styles.zoneLine, { top: 8 + tableHead.delta }]}>
          {zone.prefix !== undefined ? (
            <Text style={styles.zoneMuted} testID={`${testID}-zone-prefix`}>{`${zone.prefix} · `}</Text>
          ) : null}
          <Pressable
            onPress={addDisabled ? undefined : onAdd}
            disabled={addDisabled}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`+ ${zone.title}`}
            accessibilityState={{ disabled: addDisabled }}
            testID={`${testID}-link`}
          >
            <Text style={[styles.zoneLink, addDisabled ? styles.addDisabled : null]} testID={`${testID}-title`}>
              {`+ ${zone.title}`}
              {/* Hermann, 21/12 : « Écrit le texte "A la suite" de la boucle de la couleur des titres de colonne » — reste dans le lien. */}
              {zone.suffix !== undefined && zone.suffixLink === true ? <Text style={styles.zoneHeadColor}>{` · ${zone.suffix}`}</Text> : null}
            </Text>
          </Pressable>
          {zone.suffix !== undefined && zone.suffixLink !== true ? (
            <Text style={styles.zoneMuted} numberOfLines={1} testID={`${testID}-zone-suffix`}>{` · ${zone.suffix}`}</Text>
          ) : null}
        </View>
        {children}
      </View>
    );
  }
  if (inlineTable !== null) {
    return (
      <View style={[styles.header, { height: BLOCK.headerHeight + 2 * tableHead.delta }]}>
        <Pressable
          onPress={addDisabled ? undefined : onAdd}
          disabled={addDisabled}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`+ ${title}`}
          accessibilityState={{ disabled: addDisabled }}
          style={[styles.add, { left: 12, top: 8 + tableHead.delta }]}
          testID={`${testID}-link`}
        >
          <Text style={[styles.addText, addDisabled ? styles.addDisabled : null]} testID={`${testID}-title`}>{`+ ${title}`}</Text>
        </Pressable>
        {children}
      </View>
    );
  }
  return (
    <View style={[styles.header, { height: BLOCK.headerHeight + 2 * tableHead.delta }]}>
      <Text style={[styles.title, { top: 8 + tableHead.delta }]} accessibilityRole="header" testID={`${testID}-title`}>
        {title}
      </Text>
      <Pressable
        onPress={addDisabled ? undefined : onAdd}
        disabled={addDisabled}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${addText}`}
        accessibilityState={{ disabled: addDisabled }}
        style={[styles.add, { left: addLeft, top: 8 + tableHead.delta }]}
        testID={`${testID}-link`}
      >
        <Text style={[styles.addText, addDisabled ? styles.addDisabled : null]}>{addText}</Text>
      </Pressable>
      {children}
    </View>
  );
}

/**
 * Bloc à colonnes de séries ou de tours (For time ; EMOM et Progression S1…Sn ; Superset Tour 1…n) : trois colonnes visibles, triangle
 * au-delà, à droite de l'en-tête. [« − » à gauche des titres, « + » fixe à droite — retirés le 16/11/2026 : le nombre de séries ou de
 * tours se règle dans la modale des paramètres d'exécution.]
 */
export function SeriesBlock({
  title,
  rows,
  count,
  heading,
  onAdd,
  addDisabled,
  addLeft,
  addText,
  kit,
  access,
  onChange,
  cell,
  testID,
}: {
  readonly title: string;
  readonly rows: readonly BlockRow[];
  readonly count: number;
  readonly heading: (at: number) => string;
  readonly onAdd: () => void;
  readonly addDisabled?: boolean;
  readonly addLeft?: number;
  readonly addText?: string;
  readonly kit: RowKit;
  readonly access: SeriesAccess;
  readonly onChange: (index: number, values: MovementValues) => void;
  readonly cell: CellBinding;
  readonly testID: string;
}) {
  const tableHead = useTableHeader();
  const inlineTable = useContext(InlineTableContext);
  const empty = rows.length === 0;
  // D-720 : bloc en boucle du format déplié en place — marge gauche du rail, rail et retour.
  const loopInset = useZoneLabel(testID)?.loop === true ? LOOP_RAIL_INSET : 0;
  const cardSpacing = loopInset > 0 && inlineTable !== null ? LOOP_CARD_SPACING : 0;
  const spaced = (at: number) => (at > 0 && cardSpacing > 0 ? { marginTop: cardSpacing } : null);
  const { gesture, moved, lifted, dragging } = useRowDrag(rows, kit, testID, cardSpacing);
  const columns = Array.from({ length: count }, (_, at) => at);
  const width = TABLE_LAYOUT.columnWidth;
  const step = width + TABLE_LAYOUT.columnGap;
  const visible = Math.max(1, Math.min(count, VISIBLE_COLUMNS));
  const visibleWidth = visible * width + (visible - 1) * TABLE_LAYOUT.columnGap;
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(0);
  // Recette du 16/11/2026 (mp-triangle, Hermann : « Le triangle doit être centré verticalement par rapport au texte, il doit s’inverser et changer de côté (avant la première colonne) quand on arrive à la dernière colonne. ») : à la dernière colonne,
  // le triangle pointe vers la gauche, avant la première colonne visible.
  const [atEnd, setAtEnd] = useState(false);
  const contentWidth = count * width + (count - 1) * TABLE_LAYOUT.columnGap;
  const updateEnd = (x: number) => {
    const next = count > VISIBLE_COLUMNS && x + visibleWidth >= contentWidth - 1;
    setAtEnd((current) => (current === next ? current : next));
  };
  const shownCount = useRef(count);
  // Hermann, 11/12/2026 : « en série identiques, positionne le tableau des colonnes de manière à ce qu'on voit la colonne à renseigner,
  // elle ne doit pas être cachée si il y a plus de 3 colonnes » — un mouvement en séries Identiques : « Tour 1 » reste visible.
  const uniform = access.inherited !== undefined && rows.some(({ item }) => access.inherited!(item.values, 1));
  // Colonne ajoutée (modale, ligne « Nombre de séries ») : rendue visible (même procédé que le tableau des séries), sauf en Identiques.
  useEffect(() => {
    if (count > shownCount.current && !uniform) scrollRef.current?.scrollToEnd({ animated: false });
    shownCount.current = count;
  }, [count, uniform]);
  useEffect(() => {
    if (uniform && scrollX.current > 0) scrollRef.current?.scrollTo({ x: 0, animated: true });
  }, [uniform]);
  // Case prenant le focus hors de la fenêtre visible : les colonnes se décalent pour la montrer.
  const revealColumn = (at: number) => {
    const left = at * step;
    const right = left + width;
    if (left < scrollX.current) scrollRef.current?.scrollTo({ x: left, animated: true });
    else if (right > scrollX.current + visibleWidth) scrollRef.current?.scrollTo({ x: right - visibleWidth, animated: true });
  };
  const bind = (key: string, at: number) => {
    const binding = cell(key);
    return {
      ...binding,
      onFocus: () => {
        revealColumn(at);
        binding.onFocus();
      },
    };
  };
  const segments = rowSegments(rows, kit);
  // D-681 : For time — hauteur propre à chaque ligne (charge et pause affichées) ; autres formats : 48.
  const geometryOf = (item: ModelMovement) => rowGeometryOf(item, kit, access);
  const heightOf = (item: ModelMovement) => geometryOf(item)?.height ?? BLOCK.rowHeight;
  return (
    <InlineBlockFrame color={inlineTable}>
    <View style={[styles.block, inlineTable ? styles.blockInline : null, loopInset > 0 ? styles.blockLoop : null]} testID={testID}>
      {loopInset > 0 ? <LoopRail testID={testID} top={BLOCK.headerHeight + 2 * tableHead.delta} /> : null}
      {segments.map((segment, s) => (
      <Fragment key={s}>
      <View style={styles.blockRow}>
        <OpenedRowFill
          inlineTable={inlineTable}
          opened={segment.after !== null && segment.rows.length > 0}
          card={kit.expandedInCard === true ? { left: loopInset } : null}
          top={(s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : 0) + segment.rows.slice(0, -1).reduce((sum, { item }) => sum + heightOf(item) + cardSpacing, 0)}
          height={segment.rows.length > 0 ? heightOf(segment.rows[segment.rows.length - 1]!.item) : BLOCK.rowHeight}
        />
        <MirrorCardFills
          inlineTable={inlineTable}
          top={s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : 0}
          heights={segment.rows.map(({ item }) => heightOf(item))}
          skipLast={segment.after !== null}
          hidden={dragging}
          left={loopInset}
          spacing={cardSpacing}
          testID={`${testID}-${s}`}
        />
        {/* Noms : en-tête (titre, « + Ajouter ») puis photo, nom et ligne des paramètres de chaque ligne. */}
        <View style={[styles.names, loopInset > 0 ? { paddingLeft: loopInset } : null]}>
          {s === 0 ? <BlockHeader title={title} onAdd={onAdd} addDisabled={addDisabled} addLeft={addLeft} {...(addText !== undefined ? { addText } : {})} testID={testID} /> : null}
          {segment.rows.map(({ item, index }, at) => { const local = segment.from + at; return (
            <GestureDetector key={item.exercise.id} gesture={gesture(local)}>
              <View style={[spaced(at), moved(local)]}>
                <NameRow item={item} index={index} first={local === 0} last={local === rows.length - 1} kit={kit} lifted={lifted(local)} swipeEnabled={!dragging} opened={segment.after !== null && at === segment.rows.length - 1} geometry={geometryOf(item)} pauseShown={access.pause?.shown(item.values) === true && kit.mode(item) !== undefined} />
              </View>
            </GestureDetector>
          ); })}
        </View>
        {empty ? null : (
          <>
            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={[styles.values, { width: visibleWidth }]}
              onScroll={(event) => {
                scrollX.current = event.nativeEvent.contentOffset.x;
                updateEnd(scrollX.current);
              }}
              onContentSizeChange={() => updateEnd(scrollX.current)}
              scrollEventThrottle={16}
              testID={`${testID}-columns`}
            >
              <View>
                {s === 0 ? (
                <View style={[styles.headLine, { height: BLOCK.headerHeight + 2 * tableHead.delta }]} testID={`${testID}-head`}>
                  {columns.map((at) => (
                    <View key={at} style={styles.column}>
                      <Text style={[styles.headText, { marginTop: 8 + tableHead.delta }]} numberOfLines={1} testID={`${testID}-head-${at}`}>
                        {heading(at)}
                      </Text>
                    </View>
                  ))}
                </View>
                ) : null}
                {segment.rows.map(({ item, index }, at) => { const local = segment.from + at; return (
                  <View key={item.exercise.id} style={[styles.valueLine, { height: heightOf(item) }, spaced(at), moved(local)]} testID={`${kit.rowTestID(index)}-values`}>
                    {inlineTable === null ? <View style={styles.separator} pointerEvents="none" /> : null}
                    <PauseRule geometry={geometryOf(item)} />
                    {columns.map((at) => (
                      <ValueColumn key={at} item={item} index={index} at={at} last={at === count - 1 && local === rows.length - 1} geometry={geometryOf(item)} mode={kit.mode(item)} heading={heading(at)} access={access} onChange={onChange} bind={bind} />
                    ))}
                  </View>
                ); })}
              </View>
            </ScrollView>
            {count > VISIBLE_COLUMNS && atEnd ? (
              <FadeView style={styles.triangleBefore} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no" testID={`${testID}-more-before`} />
            ) : null}
            <View style={styles.gutter}>
              {s === 0 ? (
              <View style={[styles.header, { height: BLOCK.headerHeight + 2 * tableHead.delta }]}>
                {count > VISIBLE_COLUMNS && !atEnd ? (
                  <FadeView style={styles.triangle} accessibilityElementsHidden importantForAccessibility="no" testID={`${testID}-more`} />
                ) : null}
              </View>
              ) : null}
              {segment.rows.map(({ item }, at) => (
                <View key={item.exercise.id} style={[styles.gutterLine, { height: heightOf(item) }, spaced(at), moved(segment.from + at)]}>
                  {inlineTable === null ? <View style={styles.separator} pointerEvents="none" /> : null}
                  <PauseRule geometry={geometryOf(item)} />
                </View>
              ))}
            </View>
          </>
        )}
        {loopInset > 0 && inlineTable !== null && segment.rows.length > 0 && !dragging ? (
          <LoopArrows color={inlineTable} header={s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : null} heights={segment.rows.map(({ item }) => heightOf(item))} last={s === segments.length - 1} openedAfter={segment.after !== null} spacing={cardSpacing} testID={testID} />
        ) : null}
      </View>
      <OpenedAfter inlineTable={inlineTable} card={kit.expandedInCard === true ? { left: loopInset } : null}>{segment.after}</OpenedAfter>
      </Fragment>
      ))}
    </View>
    </InlineBlockFrame>
  );
}

/**
 * Bloc à colonnes à dimensions fixes (inchangées, décision de Hermann du 15/11/2026 : « les colonnes des tableaux de type
 * (dimensions en colonne) ne change pas ») : Tabata, 30/30, Renforcement, À l'échec (Objectif, Pause, Charge) ; Death by (Départ,
 * Incrément, Charge) ; AMRAP (Objectif, Par tour, Max). Titres centrés sur leurs colonnes de 44, calées à droite (retrait de 16).
 */
export function DimensionBlock({
  title,
  rows,
  heads,
  onAdd,
  addDisabled,
  addLeft,
  addText,
  kit,
  columns,
  lastAlignRight = false,
  testID,
}: {
  /**
   * Recette iPhone du 26/11/2026 (après-midi, Hermann : « La dernière colonne du tableau est alignée à droite ») : titre de la dernière
   * colonne calé à droite de sa colonne (Tabata, 30/30, HIIT, Renforcement, Death by) ; les cases le sont par `TableCell.alignRight`.
   */
  readonly lastAlignRight?: boolean;
  readonly title: string;
  readonly rows: readonly BlockRow[];
  readonly heads: readonly string[];
  readonly onAdd: () => void;
  readonly addDisabled?: boolean;
  readonly addLeft?: number;
  readonly addText?: string;
  readonly kit: RowKit;
  /** Colonnes d'une ligne, dans l'ordre des titres ; chaque élément occupe une colonne de 44. */
  readonly columns: (row: BlockRow) => readonly React.ReactNode[];
  readonly testID: string;
}) {
  const tableHead = useTableHeader();
  const inlineTable = useContext(InlineTableContext);
  const empty = rows.length === 0;
  // D-720 : bloc en boucle du format déplié en place — marge gauche du rail, rail et retour.
  const loopInset = useZoneLabel(testID)?.loop === true ? LOOP_RAIL_INSET : 0;
  const cardSpacing = loopInset > 0 && inlineTable !== null ? LOOP_CARD_SPACING : 0;
  const spaced = (at: number) => (at > 0 && cardSpacing > 0 ? { marginTop: cardSpacing } : null);
  const { gesture, moved, lifted, dragging } = useRowDrag(rows, kit, testID, cardSpacing);
  const segments = rowSegments(rows, kit);
  return (
    <InlineBlockFrame color={inlineTable}>
    <View style={[styles.block, inlineTable ? styles.blockInline : null, loopInset > 0 ? styles.blockLoop : null]} testID={testID}>
      {loopInset > 0 ? <LoopRail testID={testID} top={BLOCK.headerHeight + 2 * tableHead.delta} /> : null}
      {segments.map((segment, s) => (
      <Fragment key={s}>
      <View style={styles.blockRow}>
        <OpenedRowFill
          inlineTable={inlineTable}
          opened={segment.after !== null && segment.rows.length > 0}
          card={kit.expandedInCard === true ? { left: loopInset } : null}
          top={(s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : 0) + (segment.rows.length - 1) * (BLOCK.rowHeight + cardSpacing)}
        />
        <MirrorCardFills
          inlineTable={inlineTable}
          top={s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : 0}
          heights={segment.rows.map(() => BLOCK.rowHeight)}
          skipLast={segment.after !== null}
          hidden={dragging}
          left={loopInset}
          spacing={cardSpacing}
          testID={`${testID}-${s}`}
        />
        <View style={[styles.names, loopInset > 0 ? { paddingLeft: loopInset } : null]}>
          {s === 0 ? <BlockHeader title={title} onAdd={onAdd} addDisabled={addDisabled} addLeft={addLeft} {...(addText !== undefined ? { addText } : {})} testID={testID} /> : null}
          {segment.rows.map(({ item, index }, at) => { const local = segment.from + at; return (
            <GestureDetector key={item.exercise.id} gesture={gesture(local)}>
              <View style={[spaced(at), moved(local)]}>
                <NameRow item={item} index={index} first={local === 0} last={local === rows.length - 1} kit={kit} lifted={lifted(local)} swipeEnabled={!dragging} opened={segment.after !== null && at === segment.rows.length - 1} />
              </View>
            </GestureDetector>
          ); })}
        </View>
        {empty ? null : (
          <View style={styles.dimensions}>
            {s === 0 ? (
            <View style={[styles.headLine, { height: BLOCK.headerHeight + 2 * tableHead.delta }]} testID={`${testID}-head`}>
              {heads.map((head, at) => (
                <View key={at} style={styles.column}>
                  <Text style={[styles.headText, { marginTop: 8 + tableHead.delta }, lastAlignRight && at === heads.length - 1 ? styles.headTextRight : null]} numberOfLines={1} testID={`${testID}-head-${at}`}>
                    {head}
                  </Text>
                </View>
              ))}
            </View>
            ) : null}
            {segment.rows.map((row, at) => { const local = segment.from + at; return (
              <View key={row.item.exercise.id} style={[styles.valueLine, spaced(at), moved(local, styles.liftedWide)]} testID={`${kit.rowTestID(row.index)}-values`}>
                {inlineTable === null ? <View style={[styles.separator, styles.separatorWide]} pointerEvents="none" /> : null}
                {columns(row).map((node, at) => (
                  <View key={at} style={styles.column} pointerEvents="box-none">
                    {node}
                  </View>
                ))}
              </View>
            ); })}
          </View>
        )}
        {loopInset > 0 && inlineTable !== null && segment.rows.length > 0 && !dragging ? (
          <LoopArrows color={inlineTable} header={s === 0 ? BLOCK.headerHeight + 2 * tableHead.delta : null} heights={segment.rows.map(() => BLOCK.rowHeight)} last={s === segments.length - 1} openedAfter={segment.after !== null} spacing={cardSpacing} testID={testID} />
        ) : null}
      </View>
      <OpenedAfter inlineTable={inlineTable} card={kit.expandedInCard === true ? { left: loopInset } : null}>{segment.after}</OpenedAfter>
      </Fragment>
      ))}
    </View>
    </InlineBlockFrame>
  );
}

/** Position d'une case dans sa colonne de 48 : centrée sans charge, remontée avec la charge dessous. */
export function DimensionCell({ charged = false, cell, charge = null }: { readonly charged?: boolean; readonly cell: React.ReactNode; readonly charge?: React.ReactNode }) {
  return (
    <>
      <View style={[styles.cellAt, { top: charged ? BLOCK.cellTopCharged : BLOCK.cellTop }]} pointerEvents="box-none">
        {cell}
      </View>
      {charge !== null ? (
        <FadeView style={styles.chargeAt} pointerEvents="box-none">
          {charge}
        </FadeView>
      ) : null}
    </>
  );
}

/** Texte d'une colonne à dimensions : « — » grisé (charge absente, Par tour du buy-in), « à l'échec ». */
export function DimensionText({
  text,
  strong = false,
  lines = 1,
  small = false,
  testID,
}: {
  readonly text: string;
  readonly strong?: boolean;
  /**
   * Recette iPhone du 29/11/2026 (lot 24, constat b, Hermann : « Ecrire "A l'échec" en plus petit pour tenir sur une ligne ») : texte
   * plus petit (`type.cardDuration`, Semi Bold 12), sur une ligne, centré dans la case (`DimensionCell`, charge possible dessous).
   */
  readonly small?: boolean;
  /** Recette du 16/11/2026 (fmt-unite-tabata, Hermann : « mettre "à l'échec" sur deux lignes ») : texte sur deux lignes, centré. */
  readonly lines?: 1 | 2;
  readonly testID?: string;
}) {
  return (
    <Text
      style={[styles.disabledValue, styles.dimensionText, strong ? styles.strongValue : null, lines === 2 ? styles.twoLines : null, small ? styles.smallValue : null]}
      numberOfLines={lines}
      testID={testID}
    >
      {text}
    </Text>
  );
}

/**
 * Partie gauche d'une ligne : photo (Fiche du mouvement) ; nom et ligne des paramètres, qui ouvrent ensemble la modale des paramètres
 * d'exécution (décision de Hermann du 16/11/2026) : « Paramètres à compléter » en rouge sans unité, sinon l'unité et « · bilatéral »
 * si l'option est activée, en bleu.
 */
function NameRow({
  item,
  index,
  first,
  last,
  kit,
  lifted = false,
  swipeEnabled = true,
  opened = false,
  geometry = null,
  pauseShown = false,
}: {
  readonly item: ModelMovement;
  readonly index: number;
  readonly first: boolean;
  readonly last: boolean;
  readonly kit: RowKit;
  /** D-681 : For time — hauteur de la ligne et place de la ligne « Pause » ; `null` : 48 (autres formats). */
  readonly geometry?: RowGeometry | null;
  /** D-681 : titre « Pause » une seule fois, à gauche, aligné sur le nom, à la hauteur des pauses. */
  readonly pauseShown?: boolean;
  /** Ligne portée par l'appui long : fond de la ligne portée. */
  readonly lifted?: boolean;
  /** Faux pendant un déplacement par appui long : pas de glissement « Supprimer ». */
  readonly swipeEnabled?: boolean;
  /** D-646 : mouvement ouvert (réglages déployés dessous) — fond blanc dans le format déplié en place. */
  readonly opened?: boolean;
}) {
  // Hermann, 03/12/2026 : « Le fond des lignes de mouvement est toujours gris » — format déplié en place : fond du tableau.
  const inlineTable = useContext(InlineTableContext);
  const resolveUri = useMediaUriResolver();
  const movement = kit.movementOf(item);
  const preview = movement === null ? null : firstMediaPreviewSource(movement.media);
  const name = item.exercise.name;
  const mode = kit.mode(item);
  const revealed = kit.revealedId === item.exercise.id;
  const testID = kit.rowTestID(index);
  const parameters = parametersLine(kit.parametersMissing?.(item) === true ? undefined : mode, isBilateral(item.exercise.executionParameters.sideMode));
  return (
    <View style={[styles.nameLine, geometry !== null ? { height: geometry.height } : null]}>
      {/* Retrait d'un mouvement : glissement de la ligne, comme les cartes qu'elle remplace ; Monter / Descendre à VoiceOver. */}
      <SwipeActionsRow
        actions={[{ key: "delete", label: strings.screens.formatModel.delete, backgroundColor: "#E5484D", onPress: () => kit.onRemove(index) }]}
        revealed={revealed}
        enabled={swipeEnabled}
        onReveal={() => kit.onReveal(item.exercise.id)}
        onHide={() => kit.onReveal(null)}
        onPress={() => (revealed ? kit.onReveal(null) : kit.onOpenParameters(index))}
        accessibilityLabel={name}
        extraAccessibilityActions={[
          ...(first ? [] : [{ name: "moveUp", label: strings.screens.formatModel.moveUp, onAction: () => kit.onMove(index, -1) }]),
          ...(last ? [] : [{ name: "moveDown", label: strings.screens.formatModel.moveDown, onAction: () => kit.onMove(index, 1) }]),
        ]}
        // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
        nativeGesture
        testID={`format-movement-${index}`}
      >
        {/* D-720 : format déplié en place — fond du nom transparent, la carte miroir (`MirrorCardFills`) passe dessous ; un fond argenté
            propre, à la même place que la carte, masque les actions du glissement. [Fond du tableau (`inlineTable`) — remplacé.] */}
        <View style={[styles.nameContent, geometry !== null ? { height: geometry.height } : null, inlineTable !== null ? styles.nameContentInline : null, inlineTable !== null && opened && kit.expandedInCard !== true ? styles.nameOpened : null, lifted ? styles.nameLifted : null]} testID={`${testID}-name-content`}>
          {inlineTable !== null && !opened && !lifted ? <View pointerEvents="none" style={styles.mirrorCardName} /> : null}
          <Pressable
            onPress={movement === null ? undefined : () => kit.onOpenSheet(movement)}
            accessibilityRole="button"
            accessibilityLabel={fillName(tf().photo, name)}
            style={styles.photo}
            testID={`${testID}-photo`}
          >
            {preview !== null ? (
              <MediaPreview
                uri={resolveUri(preview.uri)}
                isVideo={preview.isVideo}
                imageStyle={styles.photoFill}
                fallbackStyle={styles.photoFill}
                imageTestID={`${testID}-photo-image`}
                fallbackTestID={`${testID}-photo-fallback`}
              />
            ) : (
              <View style={[styles.photoFill, styles.photoEmpty]} />
            )}
          </Pressable>
          {/* Toute la zone à droite de la photo (nom et ligne dessous) ouvre la modale des paramètres d'exécution. */}
          <Pressable
            onPress={() => (revealed ? kit.onReveal(null) : kit.onOpenParameters(index))}
            accessibilityRole="button"
            accessibilityLabel={`${tt().openParameters.replace("{name}", name)}, ${parameters.text}`}
            style={styles.nameText}
            testID={`${testID}-name-open`}
          >
            <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail" testID={`${testID}-name-title`}>
              {name}
            </Text>
            <Text style={[styles.parameters, parameters.missing ? styles.parametersMissing : styles.parametersSet]} numberOfLines={1} testID={`${testID}-parameters`}>
              {parameters.text}
            </Text>
          </Pressable>
          {pauseShown && geometry !== null ? (
            <Text
              style={[styles.pauseTitle, { top: geometry.lineTops[geometry.lineTops.length - 1] }]}
              numberOfLines={1}
              importantForAccessibility="no"
              accessibilityElementsHidden
              testID={`${testID}-pause-title`}
            >
              {tt().pause}
            </Text>
          ) : null}
        </View>
      </SwipeActionsRow>
      {/* Recette iPhone du 16/11/2026 (Hermann, fmt-entree : « les lignes horizontales de séparation doivent faire toute la largeur ») :
          le trait est posé au-dessus du contenu de la ligne (fond opaque, qui le masquait côté nom). */}
      {inlineTable === null ? <View style={styles.separator} pointerEvents="none" testID={`${testID}-separator`} /> : null}
      {/* [Popover d'unité et « (+ kg) » / « (− kg) » posés au-dessus de la ligne (recettes des 15 et 16/11/2026) — remplacés le 16/11/2026 :
          l'unité, le côté et la charge se règlent dans la modale des paramètres d'exécution.] */}
    </View>
  );
}

/**
 * Ligne sous le nom (décision de Hermann du 16/11/2026 : « je ne vois que 3 informations utiles à afficher qui sont l'unité
 * (obligatoire), la bilatéral (si activé : "bilatéral", sinon rien) » ; « rép. » retenu ; mission du 16/11/2026 : « Rien sur la
 * charge ») : « rép. » ou « durée », puis « · bilatéral » ; sans unité, « Paramètres à compléter ».
 */
export function parametersLine(mode: ExecutionMode | undefined, bilateral: boolean): { readonly text: string; readonly missing: boolean } {
  if (mode === undefined) return { text: tt().parametersToComplete, missing: true };
  // Recette du 11/12/2026 (r1112-mode-distance) : « (distance) » en Mode Distance. [« (rép.) » en Distance — anomalie corrigée.]
  const unit = mode === "DURATION" ? tt().durationUnitShort : mode === "DISTANCE" ? tt().distanceUnitShort : tt().repetitionsUnitShort;
  // Audit Figma du 07/12/2026 (AMRAP 13590:24362, EMOM 13531:24564, Tabata 13703:24378…) : entre parenthèses, « (rép.) », « (durée) »,
  // « (rép. · bilatéral) ». [Avant : sans parenthèses — remplacé.]
  return { text: `(${bilateral ? `${unit}${tt().bilateralSuffix}` : unit})`, missing: false };
}

/** Valeur d'une colonne : case au clavier, charge « (10 kg) » dessous ; « – » grisé tant que l'unité n'est pas choisie. */
function ValueColumn({
  item,
  index,
  at,
  last = false,
  geometry = null,
  mode,
  heading,
  access,
  onChange,
  bind,
}: {
  readonly item: ModelMovement;
  readonly index: number;
  readonly at: number;
  /** D-681 : dernière colonne — sans pause. */
  readonly last?: boolean;
  /** D-681 : For time — lignes centrées dans la ligne du mouvement ; `null` : géométrie des autres formats. */
  readonly geometry?: RowGeometry | null;
  readonly mode: ExecutionMode | undefined;
  readonly heading: string;
  readonly access: SeriesAccess;
  readonly onChange: (index: number, values: MovementValues) => void;
  readonly bind: (key: string, at: number) => ReturnType<CellBinding>;
}) {
  const values = item.values;
  const testID = access.cellTestID(index, at);
  if (mode === undefined) {
    return (
      <View style={styles.column} testID={`${testID}-slot`}>
        <Text style={styles.disabledValue} accessibilityLabel={fillName(tf().unitFirst, item.exercise.name)} testID={testID}>
          {tf().disabledValue}
        </Text>
      </View>
    );
  }
  const charged = values.loadOn === true;
  const objective = access.objective(values, at);
  // Hermann, 11/12/2026 : séries Identiques — colonnes après « Tour 1 » grisées (valeur, charge, pause héritées), hors du clavier.
  const inherited = access.inherited?.(values, at) === true;
  const label = tt().cellLabel.replace("{movement}", item.exercise.name).replace("{column}", heading);
  // D-681 : pause du tour sous la valeur (et la charge), si Avec ; jamais dans la dernière colonne.
  const pauseLine = access.pause !== undefined && access.pause.shown(values);
  const valueTop = geometry !== null ? geometry.valueTop : charged ? BLOCK.cellTopCharged : BLOCK.cellTop;
  const chargeTop = geometry !== null ? geometry.lineTops[0] : undefined;
  const pauseTop = geometry !== null ? geometry.lineTops[geometry.lineTops.length - 1] : undefined;
  return (
    <View style={styles.column} pointerEvents="box-none" testID={`${testID}-slot`}>
      <View style={[styles.cellAt, { top: valueTop }]} pointerEvents="box-none">
        <TableCell
          kind={mode === "DURATION" ? "duration" : mode === "DISTANCE" ? "decimal" : "integer"}
          value={objective}
          format={(value) => valueText(value, mode, values.distance?.unit)}
          // Hermann, 10/12/2026 (For time, « Ajoute la distance au Mode ») : objectif de distance du tour, dans l'unité du mouvement.
          {...(mode === "DISTANCE" ? { distanceUnit: values.distance?.unit ?? "m", entrySuffix: ` ${values.distance?.unit ?? "m"}` } : {})}
          missing={!inherited && (objective === null || access.flagged?.(index, at) === true)}
          disabled={inherited}
          width={TABLE_LAYOUT.columnWidth}
          onChange={(value) => onChange(index, access.write(values, at, { objective: value }))}
          {...bind(cellKey("obj", index, at), at)}
          label={label.replace("{kind}", tt().objectiveKind)}
          testID={testID}
        />
      </View>
      {charged ? (
        <FadeView style={[styles.chargeAt, chargeTop !== undefined ? { top: chargeTop } : null]} pointerEvents="box-none">
          <ChargeValue
            value={access.load(values, at)}
            onChange={(value) => onChange(index, access.write(values, at, { load: value }))}
            binding={bind(cellKey("load", index, at), at)}
            disabled={inherited}
            label={label.replace("{kind}", tt().loadKind)}
            testID={access.loadTestID(index, at)}
          />
        </FadeView>
      ) : null}
      {pauseLine && !last ? (
        <FadeView style={[styles.chargeAt, { top: pauseTop }]} pointerEvents="box-none">
          {/* D-681 (Hermann, 11/12/2026) : durée M′SS″, « — » tant qu'elle n'est pas saisie (facultative, sans défaut, D-634) ; police
              normale, comme la charge ; atteinte par Précédent / Suivant, comme la charge. */}
          <TableCell
            kind="duration"
            value={access.pause!.value(values, at)}
            format={(seconds) => formatSeconds(seconds)}
            fit
            load
            barOnly
            disabled={inherited}
            onChange={(value) => onChange(index, access.write(values, at, { pause: value }))}
            {...bind(cellKey("pause", index, at), at)}
            label={label.replace("{kind}", tt().pause.toLowerCase())}
            testID={`${testID}-pause`}
          />
        </FadeView>
      ) : null}
    </View>
  );
}

/** Filet au-dessus de la ligne Pause (Figma `14442:1365`), sur toute la largeur des colonnes ; en fondu, comme la ligne Pause. */
function PauseRule({ geometry }: { readonly geometry: RowGeometry | null }) {
  if (geometry?.ruleTop === undefined) return null;
  return <FadeView style={[styles.pauseRule, { top: geometry.ruleTop }]} pointerEvents="none" testID="format-for-time-pause-rule" />;
}

function fillName(template: string, name: string): string {
  return template.replace("{name}", name);
}

const styles = StyleSheet.create({
  blocks: { marginTop: BLOCK.gap, gap: BLOCK.gap },
  blocksInline: { marginTop: 0 },
  // Format déplié en place : le fond est celui du cadre du tableau (couleur du déroulé), Hermann, 03/12/2026.
  // Recette du 12/12/2026 : format déplié en place, cadre fermé au bas de la dernière ligne (Figma `13638:24364`). [Retrait bas de 4 — remplacé.]
  blockInline: { backgroundColor: "transparent", paddingBottom: 0 },
  // Bloc pleine largeur, sans marge latérale (CE-FMT-02 §8).
  block: { backgroundColor: PANEL, paddingBottom: BLOCK.bottomInset },
  blockRow: { flexDirection: "row" },
  names: { flex: 1, minWidth: 0 },
  header: { height: BLOCK.headerHeight },
  title: { position: "absolute", top: 8, left: 12, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: LABEL },
  add: { position: "absolute", top: 8, left: BLOCK.addLeft },
  addText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 12, lineHeight: 15, color: valueFieldColors.editable },
  // Complément du 5 novembre 2026 (Hermann) (Figma « Superset — Récapitulatif ») : « + Ajouter » grisé.
  addDisabled: { opacity: 0.4 },
  // Mission du 16/11/2026 (Hermann : « met le triangle à la place du + et un peu plus gros ») : triangle de 8 × 13, centré là où était
  // le « + » (carré de 14 à x = −1, y = 7). [6 × 10 à x = 18, y = 11 — remplacé.] Recette du 16/11/2026 (mp-triangle, Hermann : « Le triangle doit être centré verticalement par rapport au texte, il doit s’inverser et changer de côté (avant la première colonne) quand on arrive à la dernière colonne. ») : centré
  // sur le texte des titres (milieu à 8 + 15 / 2 = 15,5). [y = 7,5 — remplacé.]
  triangle: {
    position: "absolute",
    top: 9,
    left: 2,
    width: 0,
    height: 0,
    borderTopWidth: 6.5,
    borderBottomWidth: 6.5,
    borderLeftWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: TRIANGLE,
  },
  // Même triangle, inversé, avant la première colonne visible (bord gauche des colonnes, dans la marge du nom).
  triangleBefore: {
    position: "absolute",
    top: 9,
    right: BLOCK.gutter + 3 * TABLE_LAYOUT.columnWidth + 2 * TABLE_LAYOUT.columnGap + 6,
    width: 0,
    height: 0,
    borderTopWidth: 6.5,
    borderBottomWidth: 6.5,
    borderRightWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: TRIANGLE,
  },
  values: { flexGrow: 0, flexShrink: 0 },
  // Colonnes à dimensions, calées à droite, la dernière à 16 du bord.
  dimensions: { paddingRight: BLOCK.sideInset },
  headLine: { flexDirection: "row", height: BLOCK.headerHeight, gap: TABLE_LAYOUT.columnGap },
  headText: { marginTop: 8, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: HEAD, textAlign: "center", width: 100, alignSelf: "center" },
  // Titre de la dernière colonne calé à droite (recette du 26/11/2026 après-midi) : bord droit du texte au bord droit de la colonne.
  headTextRight: { textAlign: "right", alignSelf: "flex-end" },
  column: { width: TABLE_LAYOUT.columnWidth, alignSelf: "stretch", alignItems: "center", overflow: "visible" },
  valueLine: { flexDirection: "row", height: BLOCK.rowHeight, gap: TABLE_LAYOUT.columnGap },
  cellAt: { position: "absolute", left: 0, width: TABLE_LAYOUT.columnWidth, height: TABLE_LAYOUT.cellHeight },
  chargeAt: { position: "absolute", top: BLOCK.chargeTop, left: (TABLE_LAYOUT.columnWidth - 120) / 2, width: 120, height: 13, alignItems: "center" },
  disabledValue: { marginTop: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 13, lineHeight: 16, color: valueFieldColors.disabled, textAlign: "center" },
  dimensionText: { width: 100, alignSelf: "center" },
  strongValue: { color: valueFieldColors.readOnly },
  twoLines: { marginTop: 8 },
  smallValue: { ...type.cardDuration, marginTop: 0, height: TABLE_LAYOUT.cellHeight, lineHeight: TABLE_LAYOUT.cellHeight },
  // Ligne portée pendant le déplacement : au-dessus des autres, légèrement soulevée.
  lifted: { zIndex: 2, backgroundColor: LIFTED },
  // Ligne à dimensions portée : le fond va jusqu'au bord droit du bloc (retrait compris).
  liftedWide: { marginRight: -BLOCK.sideInset, paddingRight: BLOCK.sideInset },
  nameLifted: { backgroundColor: LIFTED },
  gutter: { width: BLOCK.gutter },
  gutterLine: { height: BLOCK.rowHeight },
  // D-646 : mouvement ouvert et ses réglages, un seul bloc blanc.
  openedFill: { position: "absolute", left: 0, right: 0, height: BLOCK.rowHeight, backgroundColor: colors.background },
  openedAfter: { backgroundColor: colors.background },
  // Hermann, 23/12/2026 (Formats — Lot 1, Figma `15170:27366`) : « Déjà au minimum reproduit l'emplacement des cartes sur l'écran par rapport aux rails » : carte miroir du mouvement ouvert, en deux parties (ligne, réglages), fond uni de la carte miroir.
  openedCardTop: {
    position: "absolute",
    right: MIRROR_CARD_INSET,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: MIRROR_CARD_COLOR,
  },
  openedCardBottom: {
    marginRight: MIRROR_CARD_INSET,
    marginBottom: MIRROR_CARD_GAP / 2,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: MIRROR_CARD_COLOR,
  },
  nameOpened: { backgroundColor: colors.background },
  separator: { position: "absolute", top: 0, left: 0, right: 0, height: 1, backgroundColor: ROW_SEPARATOR },
  // Figma `14442:1365` : filet #E3E6EE.
  pauseRule: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "#E3E6EE" },
  // Séparateur d'une ligne à dimensions : jusqu'au bord droit du bloc (retrait compris).
  separatorWide: { right: -BLOCK.sideInset },
  nameLine: { height: BLOCK.rowHeight },
  // D-681 (Figma `13685:1528`) : titre « Pause », 10 Regular bleu, aligné sur le nom, à la hauteur des pauses (ligne de 13).
  pauseTitle: { position: "absolute", left: BLOCK.nameLeft, fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 13, color: valueFieldColors.editable },
  nameContent: { height: BLOCK.rowHeight, flexDirection: "row", backgroundColor: PANEL },
  nameContentInline: { backgroundColor: "transparent" },
  // D-720 : bloc en boucle — place du retour sous la dernière carte.
  blockLoop: { paddingBottom: LOOP_RETURN_HEIGHT },
  loopAxis: { position: "absolute", left: LOOP_AXIS_X, bottom: LOOP_U_BOTTOM + LOOP_U_HEIGHT - 1, width: LOOP_RAIL_WIDTH, backgroundColor: LOOP_RAIL_COLOR },
  loopStem: { position: "absolute", left: LOOP_STEM_X, width: LOOP_RAIL_WIDTH, backgroundColor: LOOP_RAIL_COLOR },
  loopGap: { position: "absolute", left: LOOP_STEM_X, width: LOOP_RAIL_WIDTH },
  loopReturn: {
    position: "absolute",
    left: LOOP_AXIS_X,
    width: LOOP_STEM_X - LOOP_AXIS_X + LOOP_RAIL_WIDTH,
    bottom: LOOP_U_BOTTOM,
    height: LOOP_U_HEIGHT,
    borderLeftWidth: LOOP_RAIL_WIDTH,
    borderBottomWidth: LOOP_RAIL_WIDTH,
    borderRightWidth: LOOP_RAIL_WIDTH,
    borderColor: LOOP_RAIL_COLOR,
    borderBottomLeftRadius: LOOP_U_RADIUS,
    borderBottomRightRadius: LOOP_U_RADIUS,
    borderTopWidth: 0,
  },
  loopMask: { position: "absolute", width: LOOP_RAIL_WIDTH + 2 },
  loopSymbol: { position: "absolute", left: LOOP_AXIS_X + LOOP_RAIL_WIDTH / 2 - LOOP_SYMBOL / 2, width: LOOP_SYMBOL, height: LOOP_SYMBOL },
  // D-720 (Figma `15399:28306`) : carte miroir — rayon 12, dégradé argenté (fond uni de repli), à 6 des bords du cadre.
  mirrorCard: {
    position: "absolute",
    left: MIRROR_CARD_INSET,
    right: MIRROR_CARD_INSET,
    borderRadius: 12,
    backgroundColor: MIRROR_CARD_COLOR,
    experimental_backgroundImage: MIRROR_CARD_GRADIENT,
  },
  mirrorCardName: {
    position: "absolute",
    top: MIRROR_CARD_GAP / 2,
    bottom: MIRROR_CARD_GAP / 2,
    left: MIRROR_CARD_INSET,
    right: 0,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: MIRROR_CARD_COLOR,
  },
  // D-720 (Figma `15399:28322`) : libellé de zone, Inter Medium 11 ; lien bleu, reste gris.
  zoneLine: { position: "absolute", left: 12, right: 12, flexDirection: "row", alignItems: "center" },
  // Hermann, 21/12 : « Homogénéise la taille du texte de la première ligne de la boucle ou du buy In / out (égale à celle du titre des
  // colonnes) » — 12, comme `headText`. [11 — remplacé le 21/12/2026.]
  zoneLink: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: valueFieldColors.editable },
  zoneMuted: { flexShrink: 1, fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: HEAD },
  zoneHeadColor: { color: HEAD },
  photo: { position: "absolute", top: 4, left: BLOCK.photoLeft, width: BLOCK.photo, height: BLOCK.photo, borderRadius: 8, overflow: "hidden" },
  photoFill: { width: BLOCK.photo, height: BLOCK.photo, borderRadius: 8 },
  photoEmpty: { backgroundColor: "#E6E8EE" },
  // Zone touchable : toute la hauteur de la ligne, de la photo au bord droit de la colonne des noms.
  nameText: { position: "absolute", top: 0, bottom: 0, left: BLOCK.nameLeft, right: 0, paddingTop: 7, paddingRight: 8 },
  name: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: LABEL },
  // Ligne des paramètres sous le nom (y = 7 + 16 + 1), même corps que l'ancienne étiquette « (rép., + kg) » : bleu semi-gras,
  // rouge sans unité.
  parameters: { marginTop: 1, fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 11, lineHeight: 13 },
  parametersSet: { color: valueFieldColors.editable },
  parametersMissing: { color: colors.danger },
});
