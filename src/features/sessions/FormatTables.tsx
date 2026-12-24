import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import { distanceInputText, formatDistance, parseDistanceInput, type DistanceUnit } from "@/domain/activities/distance";
import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";
import {
  forTimeSeriesCount,
  movementRole,
  UNIT_CHOICE_AT_ADD,
  withSeriesValue,
  type FormatModelKey,
  type ModelAnswers,
  type ModelMovement,
  type MovementValues,
} from "@/domain/sessions/formatModels";
import { useAttachedKeyboardBar } from "@/features/activities/KeyboardAccessoryBar";
import { cellDurationSeconds, composeCellEntry, formatMmss, mmssDigitsOf, type CellEntryKind, type CellEntryState } from "@/features/activities/cellEntry";
import { strings } from "@/shared/i18n";
import { formatDecimal } from "@/shared/i18n/format";
import { FieldFocusFrame, fieldFocusTransform, useFieldFocusScale } from "@/shared/ui/fieldFocus";
import { InlineFormatTintContext } from "@/shared/ui/SegmentedControl";
import { colors } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { valueFieldColors, valueFieldStyles } from "@/shared/ui/valueField";
import { MOTION_MOVE_MS } from "@/shared/ui/motion";
import { FadeView } from "@/shared/ui/Fade";

/**
 * PRE-9 — tableaux des récapitulatifs des modèles de la fenêtre Formats (mise à jour consolidée des écrans Formats
 * du 04/11/2026 §4.2 à §4.5, §6 quater, §6 quater bis ; référence Formats §7.4, §7.6, §9.3, §10, §11, §12).
 *
 * Chaque ligne est un Exercice ; ses cases écrivent ses champs standards (§4.4). Saisie au **clavier numérique**,
 * sans roulette : l'objectif se règle par son unité (Répétitions | Durée, dans la barre du clavier) puis sa valeur ;
 * une durée se remplit par la droite (3, 0 → 30 s) ; la charge prend la virgule. Valeur à renseigner : fond rouge
 * léger ; une charge vide (« — ») est une série sans charge et ne bloque pas.
 *
 * - AMRAP : Mouvement | Objectif | Par tour | Max — Max grise l'Objectif et Par tour, pas la charge ; buy-in : Par tour « — ».
 *   [Colonne (Charge) — remplacée le 08/11/2026 par la spécification de Hermann : charge sous l'Objectif.]
 * - Géométrie commune des deux formes (« séries en colonnes », « paramètres en colonnes ») : spécification de Hermann du 08/11/2026,
 *   voir `TABLE_LAYOUT`.
 * - EMOM : Mouvement | Objectif | (Charge | + / série). [Colonne Mode et son popover — supprimés.]
 * - Death by à plusieurs mouvements : Mouvement | Départ | Incrément (≥ + 1).
 * - For time et Progression : Mouvement | Unité | Tour 1…n (ou S1…Sn), quatre colonnes visibles au plus, nom et
 *   unité fixes, colonnes suivantes défilantes ; ligne de charge sous l'objectif si « Avec charge ».
 */

const LABEL = "#141414";
const SECTION = "#595E66";
/** Complément du 5 novembre 2026 (Hermann) (Figma) : case de charge vide « (—) ». */
const LOAD_EMPTY = "#999EA8";
/**
 * Spécification de Hermann du 08/11/2026 (recette du 08/11/2026 — spécifications des tableaux, texte complet au registre ch07) :
 * « Récapitulatif de format — tableau « séries en colonnes » » (A, référence EMOM, Figma `8624:30392`) et « tableau « paramètres en
 * colonnes » » (B, référence AMRAP, Figma `8624:30521`). « Appliquer ces valeurs exactement. N'ajouter aucune règle de format ou
 * d'espacement qui n'est pas écrite ici. » ; « Tout ce qui est commun doit rester identique. »
 *
 * - Colonnes de valeurs : largeur fixe 44 (celle de « 99′99″ » en Inter Semi Bold 13), 12 entre deux colonnes (pas de 56), placées
 *   depuis la droite, la dernière à 16 du bord droit du cadre ; colonne Mouvement de x = 16 jusqu'à 12 avant la première colonne.
 * - Verticale : pas de marge haute ; en-tête de 28 (texte de 15 à y = 6,5) ; lignes de 44 avec un séparateur de 1 #DEE3E5 en haut
 *   de chaque ligne ; marge basse 3,5. Hauteur = 28 + 44 × mouvements + 3,5.
 * - Ligne (y relatif au haut de la ligne) : nom 6,5 ; étiquette 24,5 ; cadre des cellules 10 sans charge, 2,5 avec charge (texte
 *   14 / 6,5) ; charge 24,5 ; radio Max 12. La hauteur de ligne reste 44 dans les deux états ; nom et étiquette ne bougent pas.
 *
 * [Remplacé le 08/11/2026 par la spécification de Hermann — valeurs antérieures conservées pour mémoire : retrait latéral 16 et
 * écart de 8 entre colonnes (`TABLE_SIDE_INSET`, `COLUMN_GAP`, remarque e du 06/11/2026) ; écart de 4 entre colonnes des tableaux à
 * une ligne par mouvement (`UNIT_COLUMN_GAP = 4`, a-amrap-table du 07/11/2026) ; largeur de colonne mesurée sur le plus large champ
 * ou titre, au moins 56 (`MIN_COLUMN_WIDTH`, tableau des séries) ou 32 (`MIN_UNIT_COLUMN_WIDTH`) ; colonne Max de 26
 * (`MAX_COLUMN_WIDTH`) ; lignes de 36 (`ROW_HEIGHT`) ; tableau des séries à deux lignes par mouvement de hauteur variable
 * (`SERIES_ROW_PADDING = 6`, `SERIES_LINE_GAP = 4`, `SERIES_SUBTITLE_HEIGHT = 16`, charge dans un cadre de 24) ; colonne Unité
 * (tableau des séries) et colonne Charge (tableaux à une ligne par mouvement).]
 */
/**
 * Hermann, 03/12/2026 (affichage) : « La hauteur de la première ligne doit respecter les dimensions de Figma » — format déplié en place
 * dans la Composition : bande d'en-tête de 32 (Figma `13638:24367`), libellés recentrés. Ailleurs : 28 (inchangé).
 */
export const TableHeaderHeightContext = createContext<number>(28);

/** Tableau rendu dans le cadre à liseré du format déplié en place (Hermann, 03/12/2026) : pas de marge haute avant le premier bloc. */
// Valeur : couleur de fond du tableau (variante claire du format), `null` hors format déplié en place.
export const InlineTableContext = createContext<string | null>(null);

/**
 * Cadre à liseré du tableau des mouvements du format déplié en place (Hermann, 03/12/2026 ; Figma `13638:24367`, `13638:24368`) :
 * retrait de 6 depuis le bord intérieur de la carte, liseré 1, rayon 12, bande d'en-tête de 32. Partagé avec les tableaux des séries
 * de l'exercice déplié de la Composition (Hermann, 03/12/2026 : « Il n'y a pas de raison pour que l'exercice libre utilise des
 * composants vraiment différents. »).
 */
// Hermann, 03/12/2026 : bords du tableau « à mi-distance entre le bord du cadre et le texte / la photo du contenu » (contenu à 12
// du bord de la carte) [10 auparavant].
export const INLINE_TABLE_INSET = 6;
/** Bande d'en-tête du tableau dans le format déplié en place (Figma `13638:24367`, 32). */
export const INLINE_TABLE_HEADER_HEIGHT = 32;
export const INLINE_TABLE_FRAME = { borderWidth: 1, borderColor: "#E0E3E8", borderRadius: 12, overflow: "hidden", backgroundColor: "#FFFFFF" } as const;

/** Hauteur de la bande d'en-tête courante et position haute de ses libellés (centrés comme à 28). */
export function useTableHeader(): { readonly height: number; readonly textTop: number; readonly delta: number } {
  const height = useContext(TableHeaderHeightContext);
  const delta = (height - TABLE_LAYOUT.headerHeight) / 2;
  return { height, textTop: TABLE_LAYOUT.headerTextTop + delta, delta };
}

export const TABLE_LAYOUT = {
  columnWidth: 44,
  columnGap: 12,
  sideInset: 16,
  nameGap: 12,
  headerHeight: 28,
  headerTextTop: 6.5,
  rowHeight: 44,
  bottomInset: 3.5,
  nameTop: 6.5,
  tagTop: 24.5,
  cellTop: 10,
  cellTopCharged: 2.5,
  cellHeight: 24,
  chargeTop: 24.5,
  radioTop: 12,
} as const;
/** Séparateur en haut de chaque ligne de mouvement (A §4.2, B §4.2). */
const ROW_SEPARATOR = "#DEE3E5";
export const TABLE_ROW_SEPARATOR = ROW_SEPARATOR;
/** Ligne cochée en Max : Objectif et Par tour en #BFC2CC (B §4.4). */
const TABLE_DISABLED = "#BFC2CC";
/**
 * Zone (sans fond) qui centre la charge « (12 kg) » sous sa cellule ; le champ prend la largeur de son texte (recette du 08/11/2026
 * soir), la zone ne fait que le centrer sans le contraindre. [Zone et champ de 80, puis champ de 44 — remplacés le 08/11/2026.]
 */
const CHARGE_BOX_WIDTH = 120;
/**
 * Tableau des séries : trois séries visibles (décision du 05/11/2026, n-charge-switch : « Afficher par défaut trois séries »),
 * dans la limite de quatre colonnes de la remarque e.
 */
const SERIES_VISIBLE_COLUMNS = 3;
/**
 * Remarque B du 06/11/2026 (Hermann : « déplacement dynamique du tableau : déplacer le tableau lentement ») : décalage
 * automatique des colonnes animé, 450 ms (instantané si « Réduire les animations »).
 */
const COLUMN_SHIFT_MS = MOTION_MOVE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 450 — remplacé.]

const t = () => strings.screens.formatModel;

/** Branchement d'une cellule sur la navigation au clavier (Précédent / Suivant, barre d'unité). */
export type CellBinding = (key: string) => {
  readonly inputRef: (input: TextInput | null) => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  /** Cellule active (surlignée). */
  readonly active: boolean;
  /** Signe imposé par la barre (± de l'incrément de charge EMOM) ; absent : signe de la valeur. */
  readonly sign?: 1 | -1;
};

/**
 * Clé de cellule : `genre-ligne-colonne` (obj : objectif, inc : par tour, load : charge, start, sinc, pause ; ser : nombre de séries du
 * mouvement, Renforcement, recette du 26/11/2026 après-midi).
 */
export type CellKind = "obj" | "inc" | "load" | "linc" | "start" | "sinc" | "pause" | "ser";

export function cellKey(kind: CellKind, row: number, column = 0): string {
  return `${kind}-${row}-${column}`;
}

export function parseCellKey(key: string): { readonly kind: CellKind; readonly row: number; readonly column: number } | null {
  const match = /^(obj|inc|load|linc|start|sinc|pause|ser)-(\d+)-(\d+)$/u.exec(key);
  return match === null ? null : { kind: match[1] as CellKind, row: Number(match[2]), column: Number(match[3]) };
}

/** Le modèle présente une colonne d'objectif à unité (barre Répétitions | Durée). */
export function objectiveHasUnit(model: FormatModelKey): boolean {
  return model !== "UNTIL_FAILURE";
}

/**
 * Tableaux présents au récapitulatif — Complément du 5 novembre 2026 (Hermann), §11, §15–§16 : Superset (par tour) ; Tabata, 30/30, Renforcement et À l'échec
 * dès deux mouvements (Objectif | Pause | Charge) ; Death by dès deux mouvements.
 */
export function hasSummaryTable(model: FormatModelKey, movements: readonly ModelMovement[]): boolean {
  switch (model) {
    case "DEATH_BY":
    case "TABATA":
    case "INTERVALS_30_30":
    case "HIIT":
    case "STRENGTH":
    case "UNTIL_FAILURE":
      return movements.length > 1;
    default:
      return true;
  }
}

/**
 * Recette du 06/11/2026 (n-emom, Hermann : « Il ne faut pas recopier la saisie d'une colonne vers une autre. Je ne sais pas d'où vient
 * ce besoin. » ; t-coche-q : « une valeur doit être entrée manuellement pour chaque colonne sans recopie automatique » ; réponse A :
 * « Oui retirée partout (c'est une erreur d'interprétation) ») : aucune colonne ne recopie S1.
 * [Complément du 5 novembre 2026, §14, §11 : EMOM et Superset préremplis avec la valeur de S1 — remplacé.]
 */

/**
 * Ordre de Suivant (MAJ 04/11 §6 quater bis) : Progression et For time, objectif S1 → Sn (ou Tour 1 → n), puis
 * charges, puis ligne suivante ; AMRAP, Objectif → Par tour → Charge ; EMOM, Objectif → Charge → + / série ; Death
 * by, Départ → Incrément. Les cases grisées sont sautées.
 *
 * Hermann, 10/12/2026 (« Tu peux déjà aligner tous les formats avec les changements suivants : […] Clavier ») : comme l'exercice libre
 * (D-633 (2)), Précédent / Suivant parcourent toute une colonne (toutes les lignes du tableau), puis la colonne suivante ; chaque bloc
 * (Buy-in, En boucle, Buy-out) est parcouru en entier avant le suivant. Colonnes des tableaux à une ligne par mouvement : Séries,
 * Objectif (Départ), Pause (Incrément, Par tour), puis Charge ; tableaux des séries : pour chaque série, les objectifs, puis les charges.
 * [Ordre ligne par ligne (chaque ligne en entier, puis la suivante) — remplacé.]
 */
export function tableCellOrder(model: FormatModelKey, movements: readonly ModelMovement[], answers: ModelAnswers): string[] {
  const cells: { readonly key: string; readonly group: number; readonly column: number; readonly row: number }[] = [];
  /** Bloc d'une ligne, dans l'ordre d'affichage (AMRAP : Buy-in, En boucle ; For time : Buy-in, En boucle, Buy-out). */
  const groupOf = (item: ModelMovement): number => {
    if (model === "AMRAP") return item.buyIn === true ? 0 : 1;
    if (model === "FOR_TIME") {
      const role = movementRole(item);
      return role === "BUY_IN" ? 0 : role === "BUY_OUT" ? 2 : 1;
    }
    return 0;
  };
  // Complément du 5 novembre 2026 (Hermann), §16 : seules les charges appliquées au mouvement (« (+ kg) ») sont des cases à parcourir —
  // tableau des séries (For time, Progression, EMOM, Superset).
  // Hermann, 10/12/2026 (« Ces testé avec succès, tu peux déployer sur tous les formats ») : charge parcourue dès qu'elle est affichée
  // sur la carte du mouvement (« Avec », `loadOn`), comme son rendu. [`withLoad` et `loadOn` — remplacé.]
  const charged = (values: MovementValues) => values.loadOn === true;
  // Recette du 06/11/2026 (r-suivant, Hermann : « Le tableau des écrans de type Tabata, 30/30, Renforcement, Death by... » ; réponse C :
  // « ces 4 formats utilisent un tableau similaire. les "..." veut dire que s'il y a un autre format que j'ai oublié, il faut le corriger
  // aussi » ; t-coche-direct : « il faut que le bouton Suivant mette aussi le focus sur charge (Objectif > Pause > Charge > Ligne
  // suivante) ») : tableaux à une ligne par mouvement (Tabata, 30/30, Renforcement, À l'échec, Death by, AMRAP), la case de charge est
  // parcourue avec « Avec charge ». Spécification de Hermann du 08/11/2026 (B §4.1, §4.4) et c-tabata-recap (08/11/2026 après-midi) :
  // charge sous la première colonne après « +kg », dans tous ces tableaux — seule une charge affichée est parcourue (ordre Objectif >
  // Pause > Charge conservé). [Case de charge toujours parcourue avec « Avec charge » — remplacé le 08/11/2026.]
  movements.forEach((item, row) => {
    const values = item.values;
    const group = groupOf(item);
    const push = (key: string, column: number) => cells.push({ key, group, column, row });
    switch (model) {
      case "AMRAP": {
        const tour = movementRole(item) === "TOUR";
        // Unité à choisir (`UNIT_CHOICE_AT_ADD`) : cases désactivées tant que l'unité n'est pas choisie — sautées.
        if (values.mode === undefined && UNIT_CHOICE_AT_ADD.has(model)) {
          if (charged(values)) push(cellKey("load", row), 0.5);
          return;
        }
        if (values.max !== true) {
          push(cellKey("obj", row), 0);
          if (answers.increasingVolume === true && tour) push(cellKey("inc", row), 1);
        }
        // Charge juste après l'objectif (« objectif > charge > … », 10/12/2026).
        if (charged(values)) push(cellKey("load", row), 0.5);
        return;
      }
      case "DEATH_BY":
        if (movements.length > 1) {
          push(cellKey("start", row), 0);
          push(cellKey("sinc", row), 1);
        }
        if (movements.length > 1 && charged(values)) push(cellKey("load", row), 0.5);
        return;
      case "TABATA":
      case "INTERVALS_30_30":
      case "HIIT":
      case "STRENGTH":
      case "UNTIL_FAILURE":
        // Formats à tableau, écran unique (15/11/2026) : tableau dès un mouvement. [À partir de deux mouvements — remplacé.]
        // Renforcement (recette du 26/11/2026 après-midi) : la colonne « Séries » vient en premier.
        // À l'échec : même colonne en premier (recette du 29/11/2026, lot 24, constat b).
        if (model === "STRENGTH" || model === "UNTIL_FAILURE") push(cellKey("ser", row), 0);
        if (model !== "UNTIL_FAILURE") push(cellKey("obj", row), 1);
        // Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « objectif > charge > pause ») : charge entre l'objectif et la pause.
        // Recette iPhone du 10/12/2026 (Hermann : « objectif -> charge : il faut que ce soit le champ sur la carte mouvement, pas sur la
        // ligne Charge sous la carte ») : la charge affichée sous l'intervalle dès que le mouvement est chargé (« Avec »), comme son rendu.
        if (charged(values)) push(cellKey("load", row), 1.5);
        push(cellKey("pause", row), 2);
        return;
      case "EMOM":
      case "SUPERSET":
      case "FOR_TIME":
      case "PROGRESSION": {
        // Objectifs S1 → Sn (ou Tour 1 → n), puis charges, puis ligne suivante (ch13, ordre de Suivant).
        const count =
          // Règles de Hermann du 14/11/2026 (For time, FT-4) : buy-in et buy-out, leurs propres séries. [Une case — remplacé.]
          model === "FOR_TIME" ? forTimeSeriesCount(answers, item) : model === "SUPERSET" ? (answers.roundCount ?? 1) : (answers.seriesCount ?? 1);
        // For time sans questionnaire (15/11/2026) : cases désactivées tant que l'unité n'est pas choisie — sautées.
        // Hermann, 11/12/2026 (For time, séries Identiques) : seule la colonne « Tour 1 » est active — les autres, grisées, sont sautées.
        const span = model === "FOR_TIME" && values.seriesKind === "UNIFORM" ? Math.min(1, count) : count;
        if ((model !== "FOR_TIME" && !UNIT_CHOICE_AT_ADD.has(model)) || values.mode !== undefined) for (let column = 0; column < span; column += 1) push(cellKey("obj", row, column), 2 * column);
        if (charged(values)) for (let column = 0; column < span; column += 1) push(cellKey("load", row, column), 2 * column + 1);
        // D-681 (Hermann, 11/12/2026) : For time, Pause entre les séries Avec — pause de chaque tour après sa charge, sauf la dernière colonne.
        // Recette du 12/12/2026 (r1112-fortime-pause-dernier-tour KO, Hermann : « Il y a bien une case de pause, mais elle est
        // inaccessible, le focus ne s'y arrête pas ») : la pause du dernier tour, affichée pour un mouvement suivi d'un autre de son bloc
        // (D-681 (19)), est parcourue elle aussi. [Jamais la dernière colonne — remplacé.]
        if (model === "FOR_TIME" && values.pauseOn === true && values.mode !== undefined) {
          const followedInBlock = movements.slice(row + 1).some((next) => movementRole(next) === movementRole(item));
          const paused = followedInBlock ? span : Math.min(span, count - 1);
          for (let column = 0; column < paused; column += 1) push(cellKey("pause", row, column), 2 * column + 1.5);
        }
        return;
      }
      default:
        return;
    }
  });
  // Tri stable : bloc, ligne, puis colonne. Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « il faut objectif > charge >
  // pause > pause entre les côtés > cadence »), étendue à tous les formats le même jour (« tu peux déployer sur tous les formats ») :
  // mouvement par mouvement ; tableaux des séries : pour chaque série, l'objectif puis sa charge. [Colonne par colonne (D-673) — remplacé.]
  return [...cells]
    .sort((a, b) => a.group - b.group || a.row - b.row || a.column - b.column)
    .map((cell) => cell.key);
}

/**
 * Recette iPhone du 10/12/2026 (Hermann, Tabata / 30/30 / HIIT : « il faut objectif > charge > pause > pause entre les côtés > cadence (si
 * ces deux derniers champs sont déjà sélectionnés avec une valeur) ») : ordre du clavier du format déplié, mouvement `row` déployé — les
 * champs de sa feuille (Pause entre les côtés, Cadence) s'insèrent après les cases de sa ligne. Recette du 10/12/2026 (« il faut que ce soit
 * le champ sur la carte mouvement, pas sur la ligne Charge sous la carte ») : la charge parcourue est celle de la carte ; tous les formats
 * (même jour). [Charge de la feuille après l'objectif — remplacé.]
 */
export function withSheetFields(cells: readonly string[], row: number, rest: readonly string[]): string[] {
  // Après la dernière case de la ligne du mouvement (sa pause, sinon sa dernière case) ; aucune case : à la fin.
  let last = -1;
  cells.forEach((key, at) => {
    if (parseCellKey(key)?.row === row) last = at;
  });
  return last < 0 ? [...cells, ...rest] : [...cells.slice(0, last + 1), ...rest, ...cells.slice(last + 1)];
}

/**
 * Durée d'une case de tableau. Recette du 05/11/2026 au soir (r-tabata, Hermann : « Les durées sont arrondies (entrée 01:30 affiche
 * 1 min ») : « 1 min 30 s » dépassait la case et n'en montrait que « 1 min » — format court « 1 min 30 », comme « 12 min 30 »
 * (recette n-charge-colonne : « considérer l'espace max pris par une valeur en durée »). Minutes ou secondes seules : inchangé.
 */
export function formatSeconds(seconds: number): string {
  // Hermann, 08/11/2026 au soir : « Et tu dois encore modifier le format des durées. » ; « Partout veut bien dire partout » : M′SS″ / S″. [« 1 min 30 », « 12 min » — remplacés le 08/11/2026 au soir.]
  return formatPrimeDuration(seconds);
}

export function formatLoad(kg: number): string {
  return `${formatDecimal(kg)} kg`;
}

/** Durées des Formats au format M′SS″ / S″ (spécification de Hermann du 08/11/2026) — formateur du domaine, réexporté. */
export { formatPrimeDuration };

/** Objectif avec son unité (« 10 rép. », « 45 s », « 1 min 30 »). */
export function formatObjective(mode: ExecutionMode | undefined, value: number): string {
  return (mode ?? "REPETITIONS") === "DURATION" ? formatSeconds(value) : `${value} ${t().repetitionsUnit}`;
}

/** Bornes des saisies (bornes existantes de même sens). */
const DURATION_BOUNDS = { min: 1, max: 99 * 60 + 59 };

function entryOf(kind: CellEntryKind, value: number | null): string {
  if (value === null) return "";
  if (kind === "duration") return mmssDigitsOf(value);
  return formatDecimal(value);
}

function valueOf(kind: CellEntryKind, text: string, durationMin = DURATION_BOUNDS.min): number | null {
  if (text === "") return null;
  if (kind === "duration") return cellDurationSeconds(text, { min: durationMin, max: DURATION_BOUNDS.max });
  if (kind === "integer") return Number(text);
  const parsed = Number.parseFloat(text.replace(",", "."));
  // Charge au quart de kilogramme (AD-19).
  return Number.isFinite(parsed) ? Math.round(parsed * 4) / 4 : null;
}

/**
 * Champ de valeur d'un tableau ou d'une ligne de paramètres : au repos, la valeur formatée (ou « — ») ; en saisie, la
 * composition au clavier (première frappe qui remplace, durée « MM:SS » remplie par la droite) — mêmes règles que les
 * cellules de la feuille des paramètres d'exécution (D-434, `cellEntry`). Rendu : convention unique des champs de valeur
 * (`valueField`, remarque générale e du 06/11/2026) — cadre blanc, orange ou rouge, sans liseré, valeur centrée. En saisie : standard
 * unique du focus (`fieldFocus`, recette iPhone du 27/11/2026 matin) — agrandi, liseré bleu (`${testID}-focus-frame`).
 *
 * - Dans un tableau (`width` fourni) : cadre de 44 × 24, rayon 10, marge horizontale 0, texte centré, sans fond une fois rempli ;
 *   vide : « — » rouge (`colors.danger`) sur fond rouge clair (`colors.dangerSurface`) ; charge (`load`) : texte Regular 11 sans
 *   cadre (spécification de Hermann du 08/11/2026, A §4.5, B §4.5). [Cadre blanc à la largeur mesurée de sa colonne — remplacé le
 *   08/11/2026.] `onMeasure`, facultatif, déclare encore la largeur naturelle du texte.
 * - Sur une ligne de paramètres (`width` absent) : cadre à la largeur de son texte.
 */
export function TableCell({
  kind,
  value,
  onChange,
  format,
  placeholder,
  missing = false,
  disabled = false,
  active = false,
  inputRef,
  onFocus,
  onBlur,
  label,
  width,
  onMeasure,
  sign,
  signed = false,
  barOnly = false,
  badge = false,
  durationMin,
  entrySuffix = "",
  load = false,
  pending = false,
  fit = false,
  compact = false,
  alignRight = false,
  distanceUnit,
  testID,
}: {
  /**
   * Hermann, 10/12/2026 (For time, « Ajoute la distance au Mode ») : case de distance — valeur en micromètres, saisie au pavé décimal
   * dans cette unité (`parseDistanceInput`), mêmes règles que les cases de distance de l'exercice libre.
   */
  readonly distanceUnit?: DistanceUnit;
  /**
   * Recette iPhone du 26/11/2026 (après-midi, Hermann : « La dernière colonne du tableau est alignée à droite ») : texte calé à droite
   * de la case (dernière colonne des tableaux Tabata, 30/30, HIIT, Renforcement, Death by).
   */
  readonly alignRight?: boolean;
  /**
   * Charge d'un tableau (recette du 08/11/2026 soir, e-emom-focus et e-tabata-kg, Hermann : « 12,25 kg est rogné ») : style de
   * tableau, largeur du texte. Au repos, texte à sa largeur naturelle, sans cadre (peut dépasser la colonne de part et d'autre) ; en
   * saisie, cadre ajusté au texte saisi, au moins 44 (`TABLE_LAYOUT.columnWidth`), petite marge de 4. [Champ de 44 fixe
   * (c-emom-recap, 08/11 après-midi), puis de 80 — remplacés le 08/11/2026 soir.]
   */
  readonly fit?: boolean;
  /** Hermann, 24/12/2026 (correction du For time, paramètres globaux) : « Le texte sans limite dans le cadre est rogné à droite » : marge horizontale réduite (4) — valeur d'un stepper du tiroir global du For time (90 entre les boutons). */
  readonly compact?: boolean;
  /**
   * Recette du 06/11/2026 (t-coche-direct, Hermann : « après activation des charges, le cadre de valeur de la charge doit être orange ») :
   * charge facultative à renseigner, cadre orange. [Liseré orange — retiré (remarque e : « Pas de liseré, dans aucune situation » ;
   * w-charge-un : « Supprimer le liseré du cadre orange »).]
   */
  readonly pending?: boolean;
  /** Complément du 5 novembre 2026 (Hermann) : case de charge — valeur entre parenthèses, Regular 12, case vide « (—) » grise. */
  readonly load?: boolean;
  /**
   * Unité toujours affichée pendant la saisie — recette du 05/11/2026 (k-fortime-pastille, Hermann : « j'entre "12,5", le tableau
   * présente "12,5" au lieu de "12,5 kg". Toujours afficher "kg" ») ; le curseur reste devant l'unité.
   */
  readonly entrySuffix?: string;
  /**
   * Ligne de paramètres : le texte de la case vide (« Sans limite », « variable ») s'affiche comme une valeur — Hermann, 05/11/2026 :
   * « on utilise systématiquement le clavier pour renseigner les valeurs, plus aucun stepper ».
   */
  readonly badge?: boolean;
  /** Durée minimale admise (0 pour une pause) ; 1 s par défaut. */
  readonly durationMin?: number;
  /**
   * Case atteinte seulement par Précédent / Suivant de la barre du clavier — recette du 05/11/2026 (e-fortime-charge, Hermann :
   * « Une seule zone tactile utile qui est la première, la charge s'atteint avec les boutons suivant / précédent du clavier »).
   */
  readonly barOnly?: boolean;
  /** Case signée : « + » ou « − » toujours affiché devant la valeur en saisie. */
  readonly signed?: boolean;
  /** Case signée (incrément de charge EMOM, recette du 04/11/2026) : signe imposé, « − » affiché devant la valeur. */
  readonly sign?: 1 | -1;
  readonly kind: CellEntryKind;
  readonly value: number | null;
  readonly onChange: (value: number | null) => void;
  readonly format: (value: number) => string;
  /** Texte de la cellule vide ; « — » par défaut. */
  readonly placeholder?: string;
  /** Valeur à renseigner, ou en cause (contrôle EMOM) : cadre rouge. */
  readonly missing?: boolean;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly inputRef?: (input: TextInput | null) => void;
  readonly onFocus?: () => void;
  readonly onBlur?: () => void;
  readonly label: string;
  /** Largeur commune de la colonne (tableaux) ; absente : cadre à la largeur de son texte (lignes de paramètres). */
  readonly width?: number;
  /** Largeur naturelle du texte, déclarée au tableau (0 au démontage). */
  readonly onMeasure?: (width: number) => void;
  readonly testID: string;
}) {
  const [focused, setFocused] = useState(false);
  const [entry, setEntry] = useState<CellEntryState>({ text: "", fresh: true });
  const formatTint = useContext(InlineFormatTintContext);
  const measureRef = useRef(onMeasure);
  useEffect(() => {
    measureRef.current = onMeasure;
  }, [onMeasure]);
  useEffect(() => () => measureRef.current?.(0), []);
  // Hermann, 04/11/2026 : « Appuyer sur durée doit mettre le champ dans le format cible 00:00 pour guider la première
  // saisie » — en saisie, une durée s'affiche toujours « MM:SS », « 00:00 » quand elle est vide.
  const effectiveSign = sign ?? (value !== null && value < 0 ? -1 : 1);
  // Case signée (incrément de charge EMOM) — Hermann, 04/11/2026 : « le + doit apparaître dans la cellule lors de la saisie ».
  const signPrefix = effectiveSign < 0 ? "−" : signed ? "+" : "";
  const suffix = focused && kind !== "duration" && entry.text !== "" ? entrySuffix : "";
  // Recette du 05/11/2026 (k-clavier-vide, Hermann : « quand la cellule affiche "sans limite", la largeur de son cadre doit
  // s'adapter ») : pastille vide, le texte de remplacement est affiché comme une valeur, la pastille prend sa largeur.
  const shown = focused
    ? kind === "duration"
      ? formatMmss(entry.text)
      : signPrefix + entry.text + suffix
    : value === null
      ? badge
        ? (placeholder ?? "")
        : ""
      : format(value);
  // « Appuyer manuellement sur un champ doit positionner le curseur à droite de la valeur » : la saisie se compose par la
  // droite, le curseur y reste.
  const caret = focused ? { start: shown.length - suffix.length, end: shown.length - suffix.length } : undefined;
  const fixed = width !== undefined;
  const inTable = fixed || fit;
  const fieldStyle = [
    valueFieldStyles.field,
    // D-646 (ex-D-629, 03/12/2026) : champ de valeur hors tableau du format déplié en place, sur la couleur claire du format.
    !inTable && formatTint !== null ? { backgroundColor: formatTint.light } : null,
    inTable ? (load ? styles.tableCharge : styles.tableField) : load ? styles.fieldLoad : null,
    disabled ? (inTable ? styles.tableDisabled : valueFieldStyles.disabled) : null,
    !disabled && pending ? valueFieldStyles.toVerify : null,
    !disabled && missing ? valueFieldStyles.toComplete : null,
    // Recette iPhone du 16/11/2026 (r16-charge-orange, Hermann : « +kg sans rien saisir : la charge devient orange puis immédiatement
    // après bleue ») : une case à vérifier encore vide reste orange pendant la saisie ; le surlignage de saisie revient dès un chiffre.
    (active || focused) && !(pending && !disabled) ? valueFieldStyles.active : null,
    fit && (active || focused) ? styles.tableChargeFocus : null,
    focused && kind === "duration" && entry.text === "" ? styles.cellGuide : null,
    alignRight ? styles.cellAlignRight : null,
    compact ? styles.cellCompact : null,
  ];
  const sizerText = shown === "" ? (placeholder ?? t().dash) : shown;
  // Recette iPhone du 27/11/2026 (matin), Hermann : « Appliquer le même principe d'affichage des champs qui ont le focus, clavier ouvert
  // pour : - Compte à rebours - Fin de séance - les champs des tableaux des formats (la hauteur des lignes du tableau ne doit pas
  // varier). » — standard unique du focus (`fieldFocus`) : le champ en saisie grossit (transformation seule, aucune mise en page
  // déplacée) et porte le liseré bleu ; le fond de saisie est inchangé (jeton commun).
  const reduceMotion = useReduceMotion();
  const inFocus = !disabled && (active || focused);
  const focusScale = useFieldFocusScale(inFocus, reduceMotion);
  // Essai A′ du 11/12/2026 (Hermann : « en s'assurant que les boutons sont effectivement parfaitement synchronisés avec le clavier ») :
  // barre RATTACHÉE au clavier natif (`InputAccessoryView` de la case, montée juste après son `TextInput`), si l'hôte la fournit
  // (`KeyboardAccessoryContext` : Formats, durée en place de la Composition). iOS la monte et la descend avec le clavier. [Barre posée
  // au niveau de l'écran et remontée en JS (mécanisme RC-1), qui suivait le clavier avec retard — remplacée.]
  const bar = useAttachedKeyboardBar(Boolean(active) || focused);
  const focusFrame = inFocus ? (
    <FieldFocusFrame radius={StyleSheet.flatten<TextStyle>(fieldStyle).borderRadius as number | undefined} testID={testID} />
  ) : null;
  const input = (
    <TextInput
      ref={inputRef}
      inputAccessoryViewID={bar.id}
      value={shown}
      onFocus={() => {
        setFocused(true);
        setEntry({
          text:
            distanceUnit !== undefined
              ? value === null
                ? ""
                : distanceInputText(Math.abs(value), distanceUnit)
              : entryOf(kind, value === null ? null : Math.abs(value)),
          fresh: true,
        });
        onFocus?.();
      }}
      onBlur={() => {
        setFocused(false);
        onBlur?.();
      }}
      onChangeText={(next) => {
        const state = composeCellEntry(kind, entry, shown, next);
        setEntry(state);
        const parsed = distanceUnit !== undefined ? parseDistanceInput(state.text, distanceUnit) : null;
        const magnitude = parsed !== null ? (parsed.ok ? parsed.micrometres : null) : valueOf(kind, state.text, durationMin);
        onChange(magnitude === null ? null : effectiveSign * magnitude);
      }}
      editable={!disabled}
      pointerEvents={barOnly ? "none" : undefined}
      selection={caret}
      // Recette n° 3 bis du 03/11/2026 (f3s-clavier, « Supprimer le bouton "Next" du clavier ») : pavé numérique sans
      // touche de retour ; Précédent / Suivant / Fermer dans la barre au-dessus du clavier.
      keyboardType={kind === "decimal" ? "decimal-pad" : "number-pad"}
      contextMenuHidden
      placeholder={placeholder ?? t().dash}
      // Tableau : cellule vide « — » en rouge (A §4.5, B §4.5).
      // Hermann, 11/12/2026 (général) : charge activée, « (—) » du tableau en bleu (valeur modifiable), grisé seulement si la case l'est.
      // [« (—) » toujours gris — remplacé.] Pause (sans texte d'attente propre) : inchangée.
      placeholderTextColor={load ? (placeholder !== undefined && !disabled ? valueFieldColors.editable : LOAD_EMPTY) : missing && fixed ? colors.danger : missing || badge ? valueFieldColors.editable : valueFieldColors.disabled}
      accessibilityLabel={label}
      style={fixed ? [...fieldStyle, { width }] : [...fieldStyle, styles.cellOverlay]}
      testID={testID}
    />
  );
  if (fixed) {
    return (
      <View style={[styles.fieldSlot, { width }]} pointerEvents="box-none">
        {onMeasure ? (
          <View style={styles.measureBox} pointerEvents="none">
            <Text
              style={[...fieldStyle, styles.measureText]}
              numberOfLines={1}
              onLayout={(event) => onMeasure(event.nativeEvent.layout.width)}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              testID={`${testID}-measure`}
            >
              {sizerText}
            </Text>
          </View>
        ) : null}
        <Animated.View pointerEvents="box-none" style={fieldFocusTransform(focusScale)} testID={`${testID}-focus-scale`}>
          {input}
          {bar.accessory}
          {focusFrame}
        </Animated.View>
      </View>
    );
  }
  // Recette du 06/11/2026 (t-emom-duree, t-coche-direct) : sur iPhone, un champ de saisie sans largeur fixe garde la largeur de son
  // premier texte. La pastille d'une ligne de paramètres prend donc la largeur d'un texte invisible identique à celui affiché ; le
  // champ la recouvre exactement.
  return (
    <Animated.View pointerEvents="box-none" style={fieldFocusTransform(focusScale)} testID={`${testID}-focus-scale`}>
      <Text style={[...fieldStyle, styles.cellSizer]} numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {sizerText}
      </Text>
      {input}
      {bar.accessory}
      {focusFrame}
    </Animated.View>
  );
}

type RowChange = (index: number, values: MovementValues) => void;

function rowName(item: ModelMovement): string {
  const role = movementRole(item);
  return `${item.exercise.name}${role === "BUY_IN" ? t().table.buyInSuffix : role === "BUY_OUT" ? t().table.buyOutSuffix : ""}`;
}

/** Mot de l'étiquette sous le nom : « rép. » ou « durée » ; « — » pour un mouvement EMOM dont l'unité n'est pas encore choisie. */
function unitWordOf(mode: ExecutionMode | undefined, undecided = false): string {
  const tt = t().table;
  if (mode === undefined && undecided) return t().dash;
  return (mode ?? "REPETITIONS") === "DURATION" ? tt.durationUnitShort : tt.repetitionsUnitShort;
}

/**
 * Titre d'une colonne de valeurs, centré sur sa colonne de 44 (A §4.3, B §4.3) ; un titre plus large que la colonne (« Incrément »,
 * « Par tour ») déborde également des deux côtés.
 */
function HeadCell({ label }: { readonly label: string }) {
  const head = useTableHeader();
  return (
    <View style={styles.column}>
      <Text style={[styles.headText, styles.headCentered, { top: head.textTop }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Nom (une ligne, points de suspension) et étiquette sous le nom, à leurs positions fixes (A §4.4, B §4.4). */
function NameBlock({
  name,
  tag,
  style,
  testID,
  onPress,
}: {
  readonly name: string;
  readonly tag: React.ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID: string;
  /** For time (FT-3, 14/11/2026) : le nom ouvre la modale des paramètres d'exécution de l'Exercice. */
  readonly onPress?: () => void;
}) {
  return (
    <View style={[styles.nameArea, style]}>
      {onPress === undefined ? (
        <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail" testID={`${testID}-title`}>
          {name}
        </Text>
      ) : (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={t().table.openParameters.replace("{name}", name)}
          style={styles.namePress}
          testID={`${testID}-open`}
        >
          <Text style={[styles.name, styles.nameLink]} numberOfLines={1} ellipsizeMode="tail" testID={`${testID}-title`}>
            {name}
          </Text>
        </Pressable>
      )}
      <View style={styles.tag} testID={`${testID}-tag`}>
        {tag}
      </View>
    </View>
  );
}

/**
 * Étiquette « (rép., +kg) », « (durée, −kg) » (A §4.4, B §4.4) : parenthèses, virgule et « +kg » / « −kg » en bleu, le mot en gris ;
 * « +kg » / « −kg » ajoute ou retire la charge du mouvement. Sans « Avec charge » : « (rép.) ».
 */
function UnitTag({
  unit,
  withLoad,
  on,
  onToggle,
  name,
  testID,
  toggleTestID,
}: {
  readonly unit: string;
  readonly withLoad: boolean;
  readonly on: boolean;
  readonly onToggle: () => void;
  readonly name: string;
  readonly testID: string;
  readonly toggleTestID: string;
}) {
  return (
    <View style={styles.tagRow} testID={testID}>
      {/* Recette du 08/11/2026 après-midi (c-tabata-recap, Hermann : « Mettre les Parenthèse en gris ») : parenthèses en #595E66 ;
          virgule et « +kg » / « −kg » en bleu. [Parenthèses en bleu (spécification du 08/11/2026, A §4.4, B §4.4) — remplacé.] */}
      <Text style={styles.tagText}>
        <Text style={styles.tagUnit}>(</Text>
        <Text style={styles.tagUnit}>{unit}</Text>
        {withLoad ? ", " : <Text style={styles.tagUnit}>)</Text>}
      </Text>
      {withLoad ? (
        <>
          <ChargeToggle short on={on} onPress={onToggle} name={name} testID={toggleTestID} />
          <Text style={[styles.tagText, styles.tagUnit]}>)</Text>
        </>
      ) : null}
    </View>
  );
}

/**
 * Colonne de valeur d'une ligne : cadre de 44 × 24 à y = 10 (sans charge) ou 2,5 (avec charge) ; charge centrée dessous à y = 24,5,
 * sans cadre (A §4.4, B §4.4).
 */
function ValueSlot({ charged, cell, charge = null, testID }: { readonly charged: boolean; readonly cell: React.ReactNode; readonly charge?: React.ReactNode; readonly testID?: string }) {
  return (
    <View style={styles.column} pointerEvents="box-none" testID={testID}>
      <View style={[styles.cellAt, { top: charged ? TABLE_LAYOUT.cellTopCharged : TABLE_LAYOUT.cellTop }]} pointerEvents="box-none" testID={testID === undefined ? undefined : `${testID}-cell`}>
        {cell}
      </View>
      {charge !== null ? (
        <FadeView style={styles.chargeAt} pointerEvents="box-none" testID={testID === undefined ? undefined : `${testID}-charge`}>
          {charge}
        </FadeView>
      ) : null}
    </View>
  );
}

/** Texte non modifiable ou absent dans une colonne (« — » du buy-in AMRAP, « à l'échec »), à la place du texte d'une cellule. */
function SlotText({ text, style, testID }: { readonly text: string; readonly style?: StyleProp<TextStyle>; readonly testID?: string }) {
  return (
    <Text style={[styles.slotText, style]} numberOfLines={1} testID={testID}>
      {text}
    </Text>
  );
}

/** Charge d'une cellule : « (12 kg) », Inter Regular 11, bleu, sans cadre ; atteinte par Précédent / Suivant de la barre du clavier. */
export function ChargeValue({
  value,
  onChange,
  binding,
  label,
  tappable = false,
  disabled = false,
  testID,
}: {
  /**
   * Colonne « Charge » des Formats à tableau (décision de Hermann du 15/11/2026 : « Sur la colonne charge : soit elle est grisée soit
   * elle est active ») : la charge active se touche comme une case. Sous une cellule : atteinte par Précédent / Suivant seulement.
   */
  readonly tappable?: boolean;
  /** Hermann, 11/12/2026 (For time, séries Identiques) : charge héritée de « Tour 1 », grisée. */
  readonly disabled?: boolean;
  readonly value: number | null;
  readonly onChange: (value: number | null) => void;
  readonly binding: ReturnType<CellBinding>;
  readonly label: string;
  readonly testID: string;
}) {
  return (
    <TableCell
      kind="decimal"
      value={value}
      // Complément du 5 novembre 2026 (Hermann), §9 : « (12 kg) » ; affichage seulement, la valeur reste décimale.
      format={(entered) => `(${formatLoad(entered)})`}
      placeholder={t().table.loadEmpty}
      entrySuffix=" kg"
      // Recette du 08/11/2026 soir (e-emom-focus, e-tabata-kg, Hermann : « 12,25 kg est rogné ») : au repos, texte à sa largeur naturelle,
      // centré sous la cellule, sans cadre ni retour à la ligne ; en saisie, cadre ajusté au texte, au moins 44 (c-emom-recap : « Au
      // focus le cadre de la valeur charge est trop large »). [Champ de 80, puis de 44 fixe (rognait « (12,25 kg) ») — remplacés le
      // 08/11/2026.]
      fit
      load
      // Recette du 05/11/2026 (e-fortime-charge) : la charge s'atteint par Précédent / Suivant.
      barOnly={!tappable}
      disabled={disabled}
      onChange={onChange}
      {...binding}
      label={label}
      testID={testID}
    />
  );
}

/** En-tête d'un tableau à une ligne par mouvement : « Mouvement » à x = 16, titres centrés sur leurs colonnes. */
function MovementTableHeader({ heads }: { readonly heads: readonly string[] }) {
  const head = useTableHeader();
  return (
    <View style={[styles.header, { height: head.height }]}>
      <View style={styles.nameArea}>
        <Text style={[styles.headText, styles.headName, { top: head.textTop }]} numberOfLines={1}>
          {t().table.movement}
        </Text>
      </View>
      <View style={styles.columns}>
        {heads.map((head, index) => (
          <HeadCell key={index} label={head} />
        ))}
      </View>
    </View>
  );
}

/** Ligne de 44 d'un tableau à une ligne par mouvement : séparateur en haut, nom et étiquette, colonnes calées à droite. */
function MovementLine({ name, tag, children, testID }: { readonly name: string; readonly tag: React.ReactNode; readonly children: React.ReactNode; readonly testID: string }) {
  return (
    <View style={styles.line} testID={testID}>
      <NameBlock name={name} tag={tag} testID={testID} />
      <View style={styles.columns}>{children}</View>
      <View style={styles.lineSeparator} pointerEvents="none" />
    </View>
  );
}

/** Incrément signé (« + 2 », « − 1′00″ ») : écriture inchangée, sans unité (B §4.4). */
export function signedText(value: number, mode: ExecutionMode | undefined, distanceUnit?: DistanceUnit): string {
  // D-692 (14/12/2026) : incrément par tour AMRAP en Distance, dans l'unité du mouvement.
  const magnitude = mode === "DURATION" ? formatPrimeDuration(Math.abs(value)) : mode === "DISTANCE" ? formatDistance(Math.abs(value), distanceUnit ?? "m") : Math.abs(value);
  return `${value < 0 ? "−" : "+"} ${magnitude}`;
}

/** Valeur sans unité (« 10 ») ou durée au format M′SS″ (B §4.4) ; distance avec son unité (« 400 m », 10/12/2026). */
export function valueText(value: number, mode: ExecutionMode | undefined, distanceUnit?: DistanceUnit): string {
  if (mode === "DISTANCE") return formatDistance(value, distanceUnit ?? "m");
  return mode === "DURATION" ? formatPrimeDuration(value) : String(value);
}

/** Style racine d'un tableau de format : sans retrait bas dans le cadre du format déplié en place (recette du 12/12/2026). */
function useInlineTableStyle() {
  const inlineTable = useContext(InlineTableContext);
  return inlineTable === null ? styles.table : [styles.table, styles.tableInline];
}


/**
 * AMRAP — tableau « paramètres en colonnes » (spécification de Hermann du 08/11/2026, B) : Mouvement | Objectif | (Par tour) | Max ;
 * plus de colonne Charge, la charge est affichée sous l'Objectif ; Max grise l'Objectif et Par tour, pas la charge ; buy-in : Par tour
 * « — ». [Mouvement | Objectif | Par tour | (Charge) | Max (MAJ 04/11 §4.3 bis) — remplacé le 08/11/2026.]
 */
export function AmrapTable({
  movements,
  increasing,
  withLoad,
  onChange,
  onAddLoad = () => undefined,
  cell,
}: {
  readonly movements: readonly ModelMovement[];
  readonly increasing: boolean;
  readonly withLoad: boolean;
  readonly onChange: RowChange;
  readonly onAddLoad?: (index: number) => void;
  readonly cell: CellBinding;
}) {
  const tableStyle = useInlineTableStyle();
  const tt = t().table;
  const heads = [tt.objective, ...(increasing ? [tt.perRound] : []), tt.max];
  return (
    <View style={tableStyle} testID="format-amrap-table">
      <MovementTableHeader heads={heads} />
      {movements.map((item, index) => {
        const values = item.values;
        const tour = movementRole(item) === "TOUR";
        const max = values.max === true;
        const name = rowName(item);
        const mode = values.mode;
        const charged = withLoad && values.loadOn === true;
        return (
          <MovementLine
            key={item.exercise.id}
            name={name}
            tag={
              <UnitTag
                unit={unitWordOf(mode)}
                withLoad={withLoad}
                on={values.loadOn === true}
                onToggle={() => (values.loadOn === true ? onChange(index, { ...values, loadOn: false }) : onAddLoad(index))}
                name={name}
                testID={`format-amrap-${index}-unit`}
                toggleTestID={`format-amrap-${index}-charge`}
              />
            }
            testID={`format-amrap-row-${index}`}
          >
            <ValueSlot
              charged={charged}
              testID={`format-amrap-${index}-obj`}
              cell={
                <TableCell
                  kind={mode === "DURATION" ? "duration" : "integer"}
                  value={values.repetitions ?? null}
                  format={(value) => valueText(value, mode)}
                  width={TABLE_LAYOUT.columnWidth}
                  missing={!max && values.repetitions == null}
                  disabled={max}
                  onChange={(value) => onChange(index, { ...values, repetitions: value })}
                  {...cell(cellKey("obj", index))}
                  label={`${name}, ${tt.objective}`}
                  testID={`format-amrap-reps-${index}`}
                />
              }
              charge={
                charged ? (
                  <ChargeValue
                    value={values.loadKg ?? null}
                    onChange={(entered) => onChange(index, { ...values, loadKg: entered })}
                    binding={cell(cellKey("load", index))}
                    label={`${name}, ${tt.load}`}
                    testID={`format-amrap-load-${index}`}
                  />
                ) : null
              }
            />
            {increasing ? (
              <ValueSlot
                charged={charged}
                testID={`format-amrap-${index}-inc`}
                cell={
                  tour ? (
                    <TableCell
                      kind={mode === "DURATION" ? "duration" : "integer"}
                      value={values.increment ?? null}
                      // Complément du 5 novembre 2026 (Hermann), §8 : incrément signé, signe saisi par « ± » de la barre du clavier.
                      format={(value) => signedText(value, mode)}
                      width={TABLE_LAYOUT.columnWidth}
                      missing={!max && values.increment == null}
                      disabled={max}
                      onChange={(value) => onChange(index, { ...values, increment: value })}
                      {...cell(cellKey("inc", index))}
                      label={`${name}, ${tt.perRound}`}
                      testID={`format-amrap-increment-${index}`}
                    />
                  ) : (
                    <SlotText text={t().dash} />
                  )
                }
              />
            ) : null}
            {/* Recette du 05/11/2026 (n-charge-colonne, Hermann : « Max en Répétitions seulement ») : Max indisponible en Durée. Radio de
                20 centré dans sa colonne, toujours à y = 12 (B §4.4). */}
            <Pressable
              onPress={() => onChange(index, { ...values, max: !max })}
              disabled={mode === "DURATION"}
              accessibilityRole="radio"
              accessibilityState={{ checked: max, disabled: mode === "DURATION" }}
              accessibilityLabel={`${name}, ${tt.max}`}
              style={styles.column}
              testID={`format-amrap-max-${index}`}
            >
              <View style={[styles.radio, max ? styles.radioOn : null, mode === "DURATION" ? styles.radioDisabled : null]} testID={`format-amrap-radio-${index}`}>
                {max ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          </MovementLine>
        );
      })}
    </View>
  );
}

// [EMOM : tableau Mouvement | Objectif | (Charge | ± / série), incrément de charge et mention « sans charge à partir de la
// série X » — remplacés le 05/11/2026 (Complément du 5 novembre 2026 (Hermann), §14) par le tableau des séries S1…Sn (`SeriesTable`, modèle EMOM).]

// [Case de charge commune d'un mouvement dans une colonne Charge (`ChargeCell` : AMRAP, Death by, Tabata, 30/30, Renforcement, À
// l'échec — Complément du 5 novembre 2026, §9, §16 ; recette du 06/11/2026, t-coche-direct : case toujours présente, cadre orange tant
// qu'elle est vide) — remplacée le 08/11/2026 par la spécification de Hermann (B §4.1 : « Il n'y a plus de colonne « Charge » : la
// charge est affichée sous l'Objectif » ; §4.4 : étiquette « (rép., +kg) » sous le nom).]

/** « (+ kg) » / « (− kg) » — Complément du 5 novembre 2026 (Hermann), Figma : Inter SemiBold 11, bleu KODJO, texte seul. */
export function ChargeToggle({
  on,
  onPress,
  name,
  testID,
  short = false,
}: {
  readonly on: boolean;
  readonly onPress: () => void;
  readonly name: string;
  readonly testID: string;
  /** Dans l'étiquette sous le nom du mouvement : « +kg » / « −kg », entre « (rép., » et « ) ». */
  readonly short?: boolean;
}) {
  const tt = t().table;
  const label = short ? (on ? tt.removeLoadShort : tt.addLoadShort) : on ? tt.removeLoad : tt.addLoad;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${on ? tt.removeLoadAccessibility : tt.addLoadAccessibility}`}
      testID={testID}
    >
      <Text style={styles.chargeToggle}>{label}</Text>
    </Pressable>
  );
}

/**
 * Death by à plusieurs mouvements (MAJ 04/11 §4.3) : Mouvement | Départ | Incrément — grammaire commune du tableau « paramètres en
 * colonnes » (spécification de Hermann du 08/11/2026, B : « Tout ce qui est commun doit rester identique ») : valeurs sans unité
 * (« 1 », « + 1 », « 10″ »), unité dans l'étiquette sous le nom, charge sous la première colonne. [Unité dans les cases (« 1 rép. »,
 * « + 1 rép. », Complément du 5 novembre 2026, §13) et colonne Charge — remplacées le 08/11/2026.] Charge : « +kg » / « −kg » par mouvement,
 * comme l'AMRAP (c-tabata-recap, 08/11/2026). [t-coche-direct (06/11/2026) : pas de « +kg », charge toujours présente, cadre orange avec
 * un trait si vide — remplacé le 08/11/2026.]
 */
export function DeathByTable({
  movements,
  withLoad = false,
  onChange,
  onAddLoad = () => undefined,
  cell,
}: {
  readonly movements: readonly ModelMovement[];
  readonly withLoad?: boolean;
  readonly onChange: RowChange;
  readonly onAddLoad?: (index: number) => void;
  readonly cell: CellBinding;
}) {
  const tableStyle = useInlineTableStyle();
  const tt = t().table;
  return (
    <View style={tableStyle} testID="format-death-by-table">
      <MovementTableHeader heads={[tt.start, tt.increment]} />
      {movements.map((item, index) => {
        const values = item.values;
        const name = rowName(item);
        const mode = values.mode;
        const kind = mode === "DURATION" ? "duration" : "integer";
        // Charge affichée après « +kg » (c-tabata-recap, 08/11/2026). [t-coche-direct : charge toujours présente — remplacé le 08/11/2026.]
        const charged = withLoad && values.loadOn === true;
        return (
          <MovementLine
            key={item.exercise.id}
            name={name}
            tag={
              // Recette du 08/11/2026 après-midi (c-tabata-recap, Hermann : « Il manque +kg ou -kg pour choisir ou pas de mettre une charge
              // au mouvement par ligne. ») : « +kg » / « −kg » par mouvement, comme l'AMRAP. [t-coche-direct (06/11/2026) : « retirer (+kg) »,
              // étiquette réduite à l'unité — remplacé le 08/11/2026.]
              <UnitTag
                unit={unitWordOf(mode)}
                withLoad={withLoad}
                on={values.loadOn === true}
                onToggle={() => (values.loadOn === true ? onChange(index, { ...values, loadOn: false }) : onAddLoad(index))}
                name={name}
                testID={`format-death-by-${index}-unit`}
                toggleTestID={`format-death-by-${index}-charge`}
              />
            }
            testID={`format-death-by-row-${index}`}
          >
            <ValueSlot
              charged={charged}
              testID={`format-death-by-${index}-start`}
              cell={
                <TableCell
                  kind={kind}
                  value={values.start ?? null}
                  format={(value) => valueText(value, mode)}
                  width={TABLE_LAYOUT.columnWidth}
                  missing={values.start == null || values.start < 1}
                  onChange={(value) => onChange(index, { ...values, start: value })}
                  {...cell(cellKey("start", index))}
                  label={`${name}, ${tt.start}`}
                  testID={`format-death-by-start-${index}`}
                />
              }
              charge={
                charged ? (
                  <ChargeValue
                    value={values.loadKg ?? null}
                    onChange={(entered) => onChange(index, { ...values, loadKg: entered })}
                    binding={cell(cellKey("load", index))}
                    label={`${name}, ${tt.load}`}
                    testID={`format-death-by-load-${index}`}
                  />
                ) : null
              }
            />
            <ValueSlot
              charged={charged}
              testID={`format-death-by-${index}-sinc`}
              cell={
                <TableCell
                  kind={kind}
                  value={values.startIncrement ?? null}
                  format={(value) => signedText(value, mode)}
                  width={TABLE_LAYOUT.columnWidth}
                  missing={values.startIncrement == null || values.startIncrement === 0}
                  onChange={(value) => onChange(index, { ...values, startIncrement: value })}
                  {...cell(cellKey("sinc", index))}
                  label={`${name}, ${tt.increment}`}
                  testID={`format-death-by-increment-${index}`}
                />
              }
            />
          </MovementLine>
        );
      })}
    </View>
  );
}

/**
 * Tabata, 30/30, Renforcement, À l'échec à plusieurs mouvements — Complément du 5 novembre 2026 (Hermann), §15–§17 : Mouvement |
 * Objectif | Pause, dans son propre cadre ; Objectif (Durée ou Répétitions, au clavier ; « à l'échec » pour À l'échec) et Pause propres
 * au mouvement, réglages du questionnaire par défaut. Grammaire commune du tableau « paramètres en colonnes » (spécification de
 * Hermann du 08/11/2026, B) : valeurs sans unité, durées M′SS″, charge sous l'Objectif. [Colonne Charge avec « Avec charge » —
 * remplacée le 08/11/2026.] Charge : « +kg » / « −kg » par mouvement, comme l'AMRAP (c-tabata-recap,
 * 08/11/2026). [t-coche-direct (06/11/2026) : pas de « +kg », charge toujours présente, cadre orange avec un trait si vide — remplacé
 * le 08/11/2026.]
 */
export function ObjectivePauseTable({
  model,
  movements,
  objectiveFallback,
  pauseFallback,
  withLoad,
  onChange,
  onAddLoad,
  cell,
}: {
  readonly model: "TABATA" | "INTERVALS_30_30" | "HIIT" | "STRENGTH" | "UNTIL_FAILURE";
  readonly movements: readonly ModelMovement[];
  /** Objectif commun du questionnaire (travail par série, répétitions par série). */
  readonly objectiveFallback: number | undefined;
  /** Pause commune du questionnaire (ou de l'Exercice de base). */
  readonly pauseFallback: (index: number) => number;
  readonly withLoad: boolean;
  readonly onChange: RowChange;
  readonly onAddLoad: (index: number) => void;
  readonly cell: CellBinding;
}) {
  const tableStyle = useInlineTableStyle();
  const tt = t().table;
  const defaultMode = model === "TABATA" || model === "INTERVALS_30_30" || model === "HIIT" ? "DURATION" : "REPETITIONS";
  return (
    <View style={tableStyle} testID="format-objective-pause-table">
      <MovementTableHeader heads={[tt.objective, tt.pause]} />
      {movements.map((item, index) => {
        const values = item.values;
        const name = rowName(item);
        const mode = values.mode ?? defaultMode;
        const objective = values.repetitions !== undefined ? values.repetitions : mode === defaultMode ? (objectiveFallback ?? null) : null;
        const pause = values.pause ?? pauseFallback(index);
        // Charge affichée après « +kg » (c-tabata-recap, 08/11/2026). [t-coche-direct : charge toujours présente — remplacé le 08/11/2026.]
        const charged = withLoad && values.loadOn === true;
        return (
          <MovementLine
            key={item.exercise.id}
            name={name}
            tag={
              // Recette du 08/11/2026 après-midi (c-tabata-recap, Hermann : « Il manque +kg ou -kg pour choisir ou pas de mettre une charge
              // au mouvement par ligne. ») : « +kg » / « −kg » par mouvement, comme l'AMRAP. [t-coche-direct (06/11/2026) : « retirer (+kg) »,
              // étiquette réduite à l'unité — remplacé le 08/11/2026.]
              <UnitTag
                unit={unitWordOf(mode)}
                withLoad={withLoad}
                on={values.loadOn === true}
                onToggle={() => (values.loadOn === true ? onChange(index, { ...values, loadOn: false }) : onAddLoad(index))}
                name={name}
                testID={`format-objective-${index}-unit`}
                toggleTestID={`format-objective-${index}-charge`}
              />
            }
            testID={`format-objective-row-${index}`}
          >
            <ValueSlot
              charged={charged}
              testID={`format-objective-${index}-obj`}
              cell={
                model === "UNTIL_FAILURE" ? (
                  // Valeur non modifiable : texte noir, sans cadre (remarque e : « noir (non modifiable) »).
                  <SlotText text={t().atFailure} style={styles.failureText} testID={`format-objective-${index}`} />
                ) : (
                  <TableCell
                    kind={mode === "DURATION" ? "duration" : "integer"}
                    value={objective}
                    format={(value) => valueText(value, mode)}
                    width={TABLE_LAYOUT.columnWidth}
                    missing={objective === null}
                    onChange={(value) => onChange(index, { ...values, mode, repetitions: value })}
                    {...cell(cellKey("obj", index))}
                    label={`${name}, ${tt.objective}`}
                    testID={`format-objective-${index}`}
                  />
                )
              }
              charge={
                charged ? (
                  <ChargeValue
                    value={values.loadKg ?? null}
                    onChange={(entered) => onChange(index, { ...values, loadKg: entered })}
                    binding={cell(cellKey("load", index))}
                    label={`${name}, ${tt.load}`}
                    testID={`format-objective-load-${index}`}
                  />
                ) : null
              }
            />
            <ValueSlot
              charged={charged}
              testID={`format-objective-${index}-pause`}
              cell={
                <TableCell
                  kind="duration"
                  durationMin={0}
                  value={pause}
                  format={formatPrimeDuration}
                  width={TABLE_LAYOUT.columnWidth}
                  onChange={(value) => (value === null ? undefined : onChange(index, { ...values, pause: value }))}
                  {...cell(cellKey("pause", index))}
                  label={`${name}, ${tt.pause}`}
                  testID={`format-pause-${index}`}
                />
              }
            />
          </MovementLine>
        );
      })}
    </View>
  );
}

/**
 * Tableau « séries en colonnes » (spécification de Hermann du 08/11/2026, A) : Progression (S1…Sn), For time (Tour 1…n), EMOM (S1…Sn)
 * et Superset (Tour 1…n) — une colonne par série ou tour, nom fixe, trois colonnes visibles, colonnes suivantes défilantes ; plus de
 * colonne Unité (« rép. » ou « durée » dans l'étiquette sous le nom) ; charge « (12 kg) » sous chaque cellule, sans cadre, quand
 * « Avec charge » est activé et que le mouvement est chargé. Recette n° 3 du 03/11/2026 (f3-depart) : la série ajoutée et la cellule
 * saisie restent visibles. Les valeurs au-delà de N restent en réserve (f3-fortime). Une seule forme pour les quatre Formats
 * (remarque e du 06/11/2026). [Variante For time / EMOM / Superset « sans fond, zones de saisie blanches » (`bare`) — fondue dans la
 * forme commune.]
 */
export function SeriesTable({
  model,
  movements,
  count,
  withLoad,
  onChange,
  onAddLoad = () => undefined,
  overflow = [],
  cell,
  indexOffset = 0,
  title,
  headingKind,
  rowCount,
  onOpenParameters,
}: {
  /** [Variante For time « sans fond » — remplacée par la forme commune ; prop conservée sans effet.] */
  readonly bare?: boolean;
  /**
   * For time (règles de Hermann du 14/11/2026, FT-4, FT-12) : un tableau par zone — buy-in, tours, buy-out. `indexOffset` : rang du
   * premier mouvement dans la liste complète ; `title` : titre de la colonne des noms ; `headingKind` : colonnes « Tour n » ou
   * « Sn » ; `rowCount` : séries réelles de chaque ligne ; `onOpenParameters` : le nom ouvre la modale des paramètres (FT-3).
   */
  readonly indexOffset?: number;
  readonly title?: string;
  readonly headingKind?: "round" | "series";
  readonly rowCount?: (item: ModelMovement) => number;
  readonly onOpenParameters?: (index: number) => void;
  /**
   * Complément du 5 novembre 2026 (Hermann), §11, §14 : EMOM (S1…Sn) et Superset (Tour 1…n) reprennent ce tableau. [Chaque série préremplie avec la
   * valeur de S1 — remplacé le 06/11/2026 : chaque colonne se saisit à la main.]
   */
  readonly model: "FOR_TIME" | "PROGRESSION" | "EMOM" | "SUPERSET";
  readonly movements: readonly ModelMovement[];
  readonly count: number;
  /** « Avec charge » du questionnaire : rend disponibles « +kg » / « −kg » de chaque ligne (§9, §16). */
  readonly withLoad: boolean;
  readonly onChange: RowChange;
  /** « +kg » : la ligne de charge apparaît, le clavier s'ouvre sur sa première case. */
  readonly onAddLoad?: (index: number) => void;
  /** EMOM : cases en cause dans le contrôle des fenêtres (cadres rouges). */
  readonly overflow?: readonly { readonly index: number; readonly column: number }[];
  readonly cell: CellBinding;
}) {
  const tableStyle = useInlineTableStyle();
  const tableHead = useTableHeader();
  const tt = t().table;
  const reduceMotion = useReduceMotion();
  const columns = Array.from({ length: count }, (_, index) => index);
  const width = TABLE_LAYOUT.columnWidth;
  const step = width + TABLE_LAYOUT.columnGap;
  const visible = Math.max(1, Math.min(count, SERIES_VISIBLE_COLUMNS));
  const visibleWidth = visible * width + (visible - 1) * TABLE_LAYOUT.columnGap;
  const charged = (values: MovementValues) => withLoad && values.loadOn === true;
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(0);
  const animation = useRef<number | null>(null);
  const shownCount = useRef(count);
  useEffect(() => {
    if (count > shownCount.current) scrollRef.current?.scrollToEnd({ animated: false });
    shownCount.current = count;
  }, [count]);
  useEffect(
    () => () => {
      if (animation.current !== null) cancelAnimationFrame(animation.current);
    },
    [],
  );
  // Remarque B du 06/11/2026 : « déplacer le tableau lentement ».
  const shiftTo = (target: number) => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
    const from = scrollX.current;
    if (reduceMotion || from === target) {
      scrollRef.current?.scrollTo({ x: target, animated: false });
      scrollX.current = target;
      return;
    }
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / COLUMN_SHIFT_MS);
      const eased = 1 - (1 - progress) ** 3;
      const x = from + (target - from) * eased;
      scrollRef.current?.scrollTo({ x, animated: false });
      scrollX.current = x;
      animation.current = progress < 1 ? requestAnimationFrame(tick) : null;
    };
    animation.current = requestAnimationFrame(tick);
  };
  // Recette du 06/11/2026 (t-coche-q, Hermann : « mettre le focus sur une valeur de la dernière colonne du tableau décale les colonnes du
  // tableau vers la gauche d'une colonne automatiquement, sauf si c'est la dernière. Cela permet de voir qu'il reste des colonnes à
  // renseigner ») : la colonne suivante est rendue visible avec celle qui prend le focus.
  const revealColumn = (at: number) => {
    const left = at * step;
    const right = left + width + (at < count - 1 ? step : 0);
    if (left < scrollX.current) shiftTo(left);
    else if (right > scrollX.current + visibleWidth) shiftTo(right - visibleWidth);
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
  const heading = (at: number) =>
    ((headingKind ?? (model === "FOR_TIME" || model === "SUPERSET" ? "round" : "series")) === "round" ? tt.round : tt.series).replace("{n}", String(at + 1));
  const prefix = model === "FOR_TIME" ? "format-for-time" : model === "EMOM" ? "format-emom" : model === "SUPERSET" ? "format-superset" : "format-progression";
  // Valeurs d'une ligne : For time (volumes, loads) ; Progression (cells).
  const objectiveAt = (values: MovementValues, at: number) => (model === "FOR_TIME" ? (values.volumes?.[at] ?? null) : (values.cells?.[at]?.repetitions ?? null));
  const loadAt = (values: MovementValues, at: number) => (model === "FOR_TIME" ? (values.loads?.[at] ?? null) : (values.cells?.[at]?.loadKg ?? null));
  const set = (values: MovementValues, at: number, patch: { readonly objective?: number | null; readonly load?: number | null }): MovementValues => {
    if (model === "FOR_TIME") {
      const volumes = [...(values.volumes ?? [])];
      const loads = [...(values.loads ?? [])];
      while (volumes.length <= at) volumes.push(null);
      while (loads.length <= at) loads.push(null);
      if (patch.objective !== undefined) volumes[at] = patch.objective;
      if (patch.load !== undefined) loads[at] = patch.load;
      return { ...values, volumes, loads };
    }
    let cells = values.cells ?? [];
    if (patch.objective !== undefined) cells = withSeriesValue(cells, at, "repetitions", patch.objective, false);
    if (patch.load !== undefined) cells = withSeriesValue(cells, at, "loadKg", patch.load, false);
    return { ...values, cells };
  };
  return (
    <View style={[tableStyle, styles.seriesTable]} testID={`${prefix}-table`}>
      <View style={styles.seriesNames} testID={`${prefix}-names`}>
        {/* Recette du 08/11/2026 après-midi (c-emom-recap, Hermann : « Le titre mouvement n'est pas correctement aligné ») : le titre,
            positionné en absolu, ignorait la marge gauche de 16 de son conteneur (x = 0 au lieu de 16) ; il est désormais dans une zone
            au retrait de 16, comme les noms. */}
        <View style={[styles.seriesNamesHeader, { height: tableHead.height }]} testID={`${prefix}-head-zone-outer`}>
          <View style={styles.seriesHeadName} testID={`${prefix}-head-zone`}>
            <Text style={[styles.headText, styles.headName, { top: tableHead.textTop }]} numberOfLines={1} testID={`${prefix}-head-name`}>
              {title ?? tt.movement}
            </Text>
          </View>
        </View>
        {movements.map((item, local) => {
          const index = indexOffset + local;
          return (
          <View key={item.exercise.id} style={styles.seriesNameLine} testID={`${prefix}-${index}-name`}>
            <NameBlock
              name={rowName(item)}
              style={styles.seriesNameBlock}
              testID={`${prefix}-${index}-name`}
              {...(onOpenParameters !== undefined ? { onPress: () => onOpenParameters(index) } : {})}
              tag={
                <UnitTag
                  unit={unitWordOf(item.values.mode, model === "EMOM")}
                  withLoad={withLoad}
                  on={item.values.loadOn === true}
                  onToggle={() => (item.values.loadOn === true ? onChange(index, { ...item.values, loadOn: false }) : onAddLoad(index))}
                  name={rowName(item)}
                  testID={`${prefix}-${index}-unit`}
                  toggleTestID={`${prefix}-${index}-charge`}
                />
              }
            />
            <View style={styles.lineSeparator} pointerEvents="none" />
          </View>
          );
        })}
      </View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={[styles.seriesScroll, { width: TABLE_LAYOUT.nameGap + visibleWidth + TABLE_LAYOUT.sideInset }]}
        onScroll={(event) => {
          scrollX.current = event.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
        testID={`${prefix}-series`}
      >
        <View>
          <View style={[styles.seriesHeadLine, { height: tableHead.height }]} testID={`${prefix}-head`}>
            {columns.map((at) => (
              <HeadCell key={at} label={heading(at)} />
            ))}
          </View>
          {movements.map((item, local) => {
            const index = indexOffset + local;
            const values = item.values;
            const mode = values.mode;
            const loaded = charged(values);
            // [Buy-in / buy-out du For time : une seule exécution — buy-in au premier tour, buy-out au dernier (recette iPhone du
            // 07/11/2026, y-format-cadres) — remplacé le 14/11/2026 (règles de Hermann, FT-4, FT-12) : buy-in et buy-out ont leurs
            // propres séries, affichées dans leur tableau (S1…Sn) ; une ligne plus courte laisse ses colonnes en trop vides.]
            const own = rowCount?.(item) ?? count;
            return (
              <View key={item.exercise.id} style={styles.seriesValueLine} testID={`${prefix}-${index}-values`}>
                {columns.map((at) => {
                  if (at >= own) return <View key={at} style={styles.column} />;
                  const slot = at;
                  const objective = objectiveAt(values, slot);
                  const label = tt.cellLabel.replace("{movement}", item.exercise.name).replace("{column}", heading(at));
                  return (
                    <ValueSlot
                      key={at}
                      charged={loaded}
                      testID={`${prefix}-${index}-${at}-slot`}
                      cell={
                        <TableCell
                          kind={mode === "DURATION" ? "duration" : "integer"}
                          value={objective}
                          format={(value) => valueText(value, mode)}
                          missing={objective === null || overflow.some((cellAt) => cellAt.index === index && cellAt.column === at)}
                          width={width}
                          onChange={(value) => onChange(index, set(values, slot, { objective: value }))}
                          {...bind(cellKey("obj", index, slot), at)}
                          label={label.replace("{kind}", tt.objectiveKind)}
                          testID={model === "FOR_TIME" ? `${prefix}-${index}-${at}` : `${prefix}-${index}-${at}-reps`}
                        />
                      }
                      charge={
                        loaded ? (
                          <ChargeValue
                            value={loadAt(values, slot)}
                            onChange={(value) => onChange(index, set(values, slot, { load: value }))}
                            binding={bind(cellKey("load", index, slot), at)}
                            label={label.replace("{kind}", tt.loadKind)}
                            testID={`${prefix}-${index}-${at}-load`}
                          />
                        ) : null
                      }
                    />
                  );
                })}
                <View style={styles.lineSeparator} pointerEvents="none" />
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Cadre du tableau (370, fond et rayon portés par le cadre de l'écran) : pas de marge haute, marge basse 3,5 (A §4.2, B §4.2).
  table: { paddingBottom: TABLE_LAYOUT.bottomInset },
  // Recette du 12/12/2026 (Hermann : « Tous les formats : la marge en bas de la dernière carte d'un mouvement est trop grande de quelques
  // pixels ») : format déplié en place, cadre du tableau fermé au bas de la dernière ligne (Figma `13638:24364`, « Lignes du tableau »
  // 314 → 434, dernier mouvement 374 → 434). [Retrait bas de 3,5 aussi dans le cadre — remplacé.]
  tableInline: { paddingBottom: 0 },
  header: { flexDirection: "row", height: TABLE_LAYOUT.headerHeight, paddingHorizontal: TABLE_LAYOUT.sideInset },
  // En-tête : Inter Medium 12, #595E66, texte de 15 à y = 6,5 (A §4.3, B §4.3).
  headText: { fontFamily: "Inter_500Medium", fontWeight: "500", fontSize: 12, lineHeight: 15, color: SECTION },
  headName: { position: "absolute", top: TABLE_LAYOUT.headerTextTop, left: 0, right: 0, textAlign: "left" },
  headCentered: { position: "absolute", top: TABLE_LAYOUT.headerTextTop, left: (TABLE_LAYOUT.columnWidth - 100) / 2, width: 100, textAlign: "center" },
  // Colonne Mouvement : de x = 16 jusqu'à 12 avant la première colonne de valeurs.
  nameArea: { flex: 1, minWidth: 0, marginRight: TABLE_LAYOUT.nameGap },
  name: { position: "absolute", top: TABLE_LAYOUT.nameTop, left: 0, right: 0, height: 16, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 16, color: LABEL },
  // For time (FT-3, 14/11/2026) : nom touchable, ouvre la modale des paramètres ; zone de la hauteur du nom et de son étiquette.
  namePress: { position: "absolute", top: 0, left: 0, right: 0, height: TABLE_LAYOUT.tagTop },
  nameLink: { color: valueFieldColors.editable },
  tag: { position: "absolute", top: TABLE_LAYOUT.tagTop, left: 0, right: 0, height: 13 },
  tagRow: { flexDirection: "row", alignItems: "center", height: 13 },
  // Étiquette : Inter Semi Bold 11 ; parenthèses, virgule et ±kg en bleu, « rép. » / « durée » en gris.
  tagText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 11, lineHeight: 13, color: valueFieldColors.editable },
  tagUnit: { color: SECTION },
  line: { flexDirection: "row", height: TABLE_LAYOUT.rowHeight, paddingHorizontal: TABLE_LAYOUT.sideInset },
  // Séparateur de 1 en haut de chaque ligne de mouvement.
  lineSeparator: { position: "absolute", top: 0, left: 0, right: 0, height: 1, backgroundColor: ROW_SEPARATOR },
  // Colonnes de 44, 12 entre deux colonnes, calées à droite.
  columns: { flexDirection: "row", gap: TABLE_LAYOUT.columnGap },
  column: { width: TABLE_LAYOUT.columnWidth, alignSelf: "stretch" },
  cellAt: { position: "absolute", left: 0, width: TABLE_LAYOUT.columnWidth, height: TABLE_LAYOUT.cellHeight },
  chargeAt: { position: "absolute", top: TABLE_LAYOUT.chargeTop, left: (TABLE_LAYOUT.columnWidth - CHARGE_BOX_WIDTH) / 2, width: CHARGE_BOX_WIDTH, height: 13, alignItems: "center" },
  // Texte non modifiable ou absent dans une colonne (« — » du buy-in AMRAP, « à l'échec ») : à la place du texte d'une cellule.
  slotText: {
    position: "absolute",
    top: 4,
    left: (TABLE_LAYOUT.columnWidth - 100) / 2,
    width: 100,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 16,
    color: valueFieldColors.disabled,
  },
  failureText: { fontFamily: "Inter_600SemiBold", fontWeight: "600", color: valueFieldColors.readOnly },
  fieldSlot: { alignItems: "center" },
  cellAlignRight: { textAlign: "right" },
  // Cellule de tableau : cadre de 44 × 24, rayon 10, marge horizontale 0, sans fond une fois remplie (A §4.5, B §4.5).
  cellCompact: { paddingHorizontal: 4 },
  tableField: { height: TABLE_LAYOUT.cellHeight, minHeight: TABLE_LAYOUT.cellHeight, paddingHorizontal: 0, backgroundColor: "transparent" },
  // Charge : « (12 kg) », Inter Regular 11, bleu, hauteur 13, sans cadre (A §4.4, B §4.4).
  tableCharge: {
    height: 13,
    minHeight: 13,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 0,
    backgroundColor: "transparent",
    fontFamily: "Inter_400Regular",
    fontWeight: "400",
    fontSize: 11,
    lineHeight: 13,
  },
  // Charge en saisie : cadre ajusté au texte, au moins la largeur de la cellule, petite marge (recette du 08/11/2026 soir).
  tableChargeFocus: { minWidth: TABLE_LAYOUT.columnWidth, paddingHorizontal: 4, borderRadius: 4 },
  tableDisabled: { color: TABLE_DISABLED },
  // Complément du 5 novembre 2026 (Hermann) (Figma) : charge entre parenthèses, Regular 12 (hors tableau).
  fieldLoad: { fontFamily: "Inter_400Regular", fontWeight: "400", fontSize: 12 },
  // Mesure de la largeur naturelle du texte : hors flux, invisible, sans contrainte de largeur.
  measureBox: { position: "absolute", top: 0, left: 0, width: 1000, flexDirection: "row", alignItems: "flex-start", opacity: 0 },
  measureText: { alignSelf: "flex-start" },
  // « 00:00 » de guidage, atténué tant que rien n'est tapé.
  cellGuide: { color: valueFieldColors.disabled },
  // Ligne de paramètres : texte invisible qui dimensionne, champ posé par-dessus.
  cellSizer: { opacity: 0 },
  cellOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, minWidth: 0 },
  chargeToggle: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 11, lineHeight: 13, color: valueFieldColors.editable },
  // Radio Max de 20, centré dans sa colonne de 44, à y = 12 (B §4.4).
  radio: {
    position: "absolute",
    top: TABLE_LAYOUT.radioTop,
    left: (TABLE_LAYOUT.columnWidth - 20) / 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#9499A8",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: valueFieldColors.editable, backgroundColor: valueFieldColors.editable },
  radioDisabled: { borderColor: valueFieldColors.disabled, opacity: 0.5 },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FFFFFF" },
  seriesTable: { flexDirection: "row", overflow: "hidden" },
  // Le nom prend toute la place laissée par les colonnes, calées à droite ; l'écart de 12 appartient à la zone défilante.
  seriesNames: { flex: 1, minWidth: 0 },
  seriesNamesHeader: { height: TABLE_LAYOUT.headerHeight, paddingLeft: TABLE_LAYOUT.sideInset },
  seriesHeadName: { flex: 1 },
  seriesNameLine: { height: TABLE_LAYOUT.rowHeight, paddingLeft: TABLE_LAYOUT.sideInset, flexDirection: "row" },
  seriesNameBlock: { marginRight: 0 },
  seriesHeadLine: { flexDirection: "row", height: TABLE_LAYOUT.headerHeight, gap: TABLE_LAYOUT.columnGap, paddingLeft: TABLE_LAYOUT.nameGap, paddingRight: TABLE_LAYOUT.sideInset },
  seriesValueLine: { flexDirection: "row", height: TABLE_LAYOUT.rowHeight, gap: TABLE_LAYOUT.columnGap, paddingLeft: TABLE_LAYOUT.nameGap, paddingRight: TABLE_LAYOUT.sideInset },
  seriesScroll: { flexGrow: 0, flexShrink: 0 },
});

/** En-tête des tableaux des formats (Inter Medium 12/15, #595E66), partagé avec les tableaux des séries de l'exercice déplié. */
export const tableHeadTextStyle = styles.headText;
