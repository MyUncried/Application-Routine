import { Image } from "expo-image";
import { useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";

import { ParcoursBadge } from "@/features/planning/ParcoursBadge";
import { AccentBar, GLASS_BODY_STOPS, GLASS_FRAME_STOPS, GlassSurface, GradientFill, SilverGauge } from "@/features/planning/silverGlass";
import { CIRCUIT_REVEAL_BEZIER } from "@/features/sessions/CircuitHeader";
import { fitCategoryCount } from "@/features/sessions/SessionCard";
import { strings } from "@/shared/i18n";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import { CheckBox } from "@/shared/ui/CheckBox";
import { MOTION_ZONE_MS } from "@/shared/ui/motion";
import { colors, layout, spacing, type } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

/**
 * Carte d'une routine du Journal (D-535, DSF Journal § 3 ; Figma « Calendrier — Journal — MVP » `1992:5510`) — même
 * famille que la carte de l'Agenda (DSF Agenda § 5), hauteur 72 :
 * - cadre : date de création (« 12 nov. », 15 semi-gras) et année (13, gris) ;
 * - ligne 1 : chevron + nom de la routine (16) ; ligne 2 : zones corporelles (13, gris) ; ligne 3 : récurrence (13, gris) ;
 * - à droite : bouton carré « Modifier la planification » (crayon).
 *
 * Recette du 19/11/2026 au soir (Hermann) :
 * - navigation (constat B) : le cadre de gauche ouvre la planification, le centre déploie, la droite porte l'action ;
 * - code couleur (constat E) : routine planifiée (au moins une occurrence à venir) → bleu, comme une occurrence à venir
 *   de l'Agenda ; sinon (rien de planifié ni d'exécuté, ou séances exécutées sans rien à venir) → gris ;
 * - glissé vers la gauche : Dupliquer et Supprimer (constat C), porté par l'écran.
 * [Teinte unique #EAEAFF ; toucher la carte entière la déployait ; ni glissement — remplacé.]
 *
 * Recette du 20/11/2026 (r20-j-deploye, r20-j-navigation — Hermann) : « Retirer le crayon » ; « Mettre le symbole des
 * zones corporelles avant le texte de la deuxième ligne » ; « Mettre en troisième ligne le texte du nombre
 * d'occurrences », formulé « N créneaux, du X mois au Y mois » (`journalSlotsLine`). [Ligne 3 : récurrence ; crayon à
 * droite — remplacé.]
 *
 * D-695 (Hermann, 14/12/2026 ; Figma « Carte routine » `14706:26801`, remesurée le 14/12/2026) — carte complète du Journal,
 * hauteur 84 :
 * - colonne gauche (cadre 80 × 84, inchangé), centrée verticalement : date de début (14 Semi Bold) ; « au » (10) + date de fin
 *   (12 Regular gris), 3 sous la date ; jauge d'avancement de 4 (rayon 2, #6F73E6 sur #D2D3F2), 11 sous la date de fin, de 54
 *   de large, à 10 du repère d'état et 10 du bord droit du cadre ;
 * - ligne 1 : chevron (16, à 8 du cadre), nom (14 Semi Bold), Ⓟ d'un parcours (6 après le nom) ;
 * - ligne 2 : exercices dans l'ordre, séparés par « · », tronqués par « + », 12 Regular gris, sans symbole ;
 * - ligne 3 : fréquence en toutes lettres, 12 Regular gris ;
 * - lignes 2 et 3 au bord du nom ; 9 sous la ligne 1 (hauteur 18, celle du Ⓟ), 3 entre les lignes 2 et 3 ; l'ensemble centré
 *   verticalement ; textes à 12 du repère de droite. Repères d'état gauche et droit inchangés.
 * [13/12/2026 : nom en 15 ; pastille du programme et répétition sur la ligne 2, exercices en ligne 3 ; barre d'avancement de 3 en
 * bas de la carte, de la colonne gauche au repère de droite (#6F73E6 sur #D9DAF3) ; « au 15 déc. » en un seul texte de 12 —
 * remplacés.]
 * [Hauteur 72 ; date de création et année ; zones corporelles (ligne 2) et « N créneaux, du … au … » avec le symbole du
 * calendrier (ligne 3) — remplacés pour la carte complète. Variantes `compact` et `selection` inchangées.]
 */

// D-638 (Hermann, 14/12/2026 ; DSF Routines — couleurs des programmes § 1) : carte de 90 avec 3 de marge interne en haut et en bas
// (`JournalScreen`, `item`), cadre des dates de 84. [Recette du 14/12/2026 : cadre de 80 dans un emplacement de 84 (2 de chaque
// côté) — remplacé.]
// Recette du 14/12/2026, 15 h 40 (Hermann : « Réduire de 2 la marge en haut et en bas des cartes des routines (déployées aussi), ne
// pas changer leur position pour augmenter l'espace entre les cartes ») : 80, marge de liste portée à 3 (`JournalScreen`).
// [84 (D-638) — remplacé.]
export const JOURNAL_ROW_HEIGHT = 80;
const FRAME_WIDTH = 80;
const FRAME_RADIUS = 10;
const BAR_WIDTH = 6;
/** D-695 (14/12/2026 ; Figma `14706:26801`) : jauge à 10 du repère d'état et 10 du bord droit du cadre. */
const GAUGE_INSET = 10;
/** Mêmes teintes que l'Agenda : bleu (à venir) et gris. */
const TINTS = {
  planned: { frame: "#E3ECFF", bar: "#8EAAE8", band: "rgba(227, 236, 255, 0.18)" },
  idle: { frame: "#F0F0F5", bar: "#B8BAC9", band: "rgba(240, 240, 245, 0.18)" },
  // D-539 : carte de la modale « Filtrer par routine » (Figma `12798:26906`) — lilas #EAEAFF, trait #B0B0F2.
  selection: { frame: "#EAEAFF", bar: "#B0B0F2", band: "rgba(234, 234, 255, 0.18)" },
} as const;
/** D-539 : hauteur du cadre de la carte réduite (Figma : 52). */
export const JOURNAL_SELECTION_ROW_HEIGHT = 52;
/** D-544 : hauteur d'une routine dans la carte Planifications du programme (Figma « PROG — 13 » : 44). */
const COMPACT_ROW_HEIGHT = 44;
const CHEVRON = require("../../../assets/icons/icon-suivant.svg");
const MAX_SCALE = 1.6;

export function JournalRoutineCard({
  date,
  year = "",
  name,
  parcours = false,
  slots = "",
  end = "",
  endPrefix = "",
  repetition = "",
  exercises = [],
  progress = 0,
  level = null,
  planned,
  expanded,
  onOpen,
  onToggleExpanded,
  selection,
  compact = false,
  glass,
  testID,
}: {
  /** Cadre : date de création (`compact`, `selection`) ; D-695 : date de début (carte complète). */
  readonly date: string;
  /** Cadre, seconde ligne des variantes `compact` et `selection` (année). Ignoré par la carte complète (D-695 : `end`). */
  readonly year?: string;
  readonly name: string;
  /** Routine à plusieurs séances : repère « P » devant le nom (recette du 20/11/2026, constat A). */
  readonly parcours?: boolean;
  /** [Ligne 2 de la carte complète : zones corporelles — retirée par D-695 ; ignoré.] */
  readonly detail?: string;
  /**
   * Seconde ligne des variantes `compact` et `selection` (créneaux, « 12 créneaux, du 26 nov. au 28 déc. »). [Ligne 3 de la carte
   * complète — retirée par D-695.]
   */
  readonly slots?: string;
  /** D-695 : colonne gauche de la carte complète, sous la date de début — date de fin (« 15 déc. ») ou « sans fin ». */
  readonly end?: string;
  /** D-695 (14/12/2026) : « au », en 10, devant la date de fin ; vide pour « sans fin ». */
  readonly endPrefix?: string;
  /**
   * D-695 (14/12/2026) : ligne 3 — fréquence en toutes lettres (« Tous les jours », « 3 fois par semaine »). [13/12/2026 : à
   * droite de la ligne 2, avec la pastille du programme (`program`, retirée) — remplacé.]
   */
  readonly repetition?: string;
  /** D-695 (14/12/2026) : ligne 2 — exercices dans l'ordre. [Ligne 3 — remplacé.] */
  readonly exercises?: readonly string[];
  /** D-695 : part remplie de la jauge d'avancement, de 0 à 1 (créneaux complétés / planifiés). */
  readonly progress?: number;
  /**
   * Recette du 17/12/2026 (autres remarques, b — Hermann : « écrire sur la troisième ligne de la carte, aligné à droite "1er palier
   * sur N" / "2e palier sur N", ou "2nd palier sur 2", "er", "e", et "nd" en exposant. Si il n'y a pas de palier, ne rien écrire ») :
   * palier actif et nombre de paliers ; `null` : rien.
   */
  readonly level?: { readonly rank: number; readonly count: number } | null;
  /** Au moins une occurrence à venir : teinte bleue. */
  readonly planned: boolean;
  readonly expanded: boolean;
  /** Cadre de gauche : ouvrir la planification. */
  readonly onOpen: () => void;
  readonly onToggleExpanded: () => void;
  /**
   * D-539 (20/11/2026, DSF Agenda § 9) : carte de la modale « Filtrer par routine » — ligne 1 (nom) et ligne 3 seulement,
   * cadre de gauche, case à cocher à droite à la place du chevron et de la ligne 2 ; toucher la carte coche ou décoche.
   */
  readonly selection?: {
    readonly checked: boolean;
    readonly onToggle: () => void;
    readonly accessibilityHint?: string;
    /**
     * Contre-recette du 23/11/2026 (c, Hermann, modale de rattachement d'un programme) : « appuyer sur la date de chaque carte
     * doit permettre d'ouvrir la modale planification en modification » — le cadre de gauche devient un bouton, comme dans le
     * Journal. Absent : toucher le cadre coche ou décoche, comme le reste de la carte.
     */
    readonly onOpen?: () => void;
    /** Même recette : « afficher le cadre avec le nom et l'année en gris » — teinte grise du Journal sur le cadre. Absent : lilas. */
    readonly dimmed?: boolean;
  };
  /**
   * D-544 (23/11/2026, DSF Programmes § 2 ; Figma « PROG — 13 » `12862:250`, carte Planifications) : ligne d'une routine dans
   * la modale du programme — cadre 80 × 44 (date de création, année), traits d'état gauche et droite, bande de prolongement ;
   * nom (`listCardTitle`) et seconde ligne (`slots`, `supporting`), à 14 du cadre ; ni chevron, ni zones, ni bouton : le
   * toucher et le glissé sont portés par l'appelant (`SwipeActionsRow`). `detail`, `expanded`, `onOpen` et
   * `onToggleExpanded` sont ignorés.
   */
  readonly compact?: boolean;
  /**
   * D-638 (Hermann, 14/12/2026 ; DSF Routines — couleurs des programmes § 3 et 4) : carte complète de la vue Routines en verre
   * argenté neutre (cadre des dates, corps, jauge), traits épais gauche et droit à la teinte foncée du programme (`accent`), argent
   * foncé sans programme (`null`) ; les traits ne codent plus l'état (`planned` ignoré pour la couleur). Absent : teintes d'état.
   */
  readonly glass?: { readonly accent: string | null };
  readonly testID: string;
}) {
  const t = strings.planning.journal;
  if (compact) {
    const tintOf = planned ? TINTS.planned : TINTS.idle;
    return (
      <View style={[styles.row, styles.compactRow]} testID={testID}>
        <View style={[styles.band, { backgroundColor: tintOf.band }]} />
        <View style={[styles.bar, styles.barRight, { backgroundColor: tintOf.bar }]} />
        <View style={[styles.frame, styles.compactFrame, styles.selectionColumn, { backgroundColor: tintOf.frame }]} testID={`${testID}-frame`}>
          <View style={[styles.bar, { backgroundColor: tintOf.bar }]} testID={`${testID}-${planned ? "planned" : "idle"}`} />
          <Text style={[styles.date, styles.selectionLine1]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} adjustsFontSizeToFit testID={`${testID}-date`}>
            {date}
          </Text>
          <Text style={[styles.secondary, styles.selectionLine2]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-year`}>
            {year}
          </Text>
        </View>
        <View style={[styles.body, styles.compactBody, styles.selectionColumn]}>
          <View style={styles.titleLine}>
            <Text style={[styles.name, styles.selectionLine1]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-name`}>
              {name}
            </Text>
            {parcours ? <ParcoursBadge placement="after" stroke={1} testID={`${testID}-parcours`} /> : null}
          </View>
          <Text style={[styles.secondary, styles.selectionLine2]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-slots`}>
            {slots}
          </Text>
        </View>
      </View>
    );
  }
  if (selection !== undefined) {
    const tintOf = TINTS.selection;
    const frameTint = selection.dimmed === true ? TINTS.idle : tintOf;
    const frameContent = (
      <>
        <View style={[styles.bar, { backgroundColor: frameTint.bar }]} testID={selection.dimmed === true ? `${testID}-dimmed` : undefined} />
        <Text style={[styles.date, styles.selectionLine1]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} adjustsFontSizeToFit testID={`${testID}-date`}>
          {date}
        </Text>
        <Text style={[styles.secondary, styles.selectionLine2]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-year`}>
          {year}
        </Text>
      </>
    );
    const frameStyle = [styles.frame, styles.selectionColumn, { backgroundColor: frameTint.frame }];
    return (
      <Pressable
        onPress={selection.onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selection.checked }}
        accessibilityLabel={[name, slots].filter((part) => part !== "").join(", ")}
        style={[styles.row, styles.selectionRow]}
        testID={testID}
      >
        <View style={[styles.band, { backgroundColor: tintOf.band }]} />
        <View style={[styles.bar, styles.barRight, { backgroundColor: tintOf.bar }]} />
        {/* Recette du 20/11/2026 (Hermann, modale du filtre) : « l'espace entre les deux premières lignes est trop important :
            aligner verticalement le nom de la routine avec la date ; aligner verticalement la ligne du nombre de créneaux avec
            l'année » → mêmes hauteurs de ligne et même écart dans les deux colonnes. [Écart 4 au cadre, 2 au texte, hauteurs
            libres — remplacé.] */}
        {selection.onOpen === undefined ? (
          <View style={frameStyle} testID={`${testID}-frame`}>
            {frameContent}
          </View>
        ) : (
          <Pressable onPress={selection.onOpen} accessibilityRole="button" accessibilityLabel={`${t.edit}, ${name}`} style={frameStyle} testID={`${testID}-frame`}>
            {frameContent}
          </Pressable>
        )}
        <View style={[styles.body, styles.selectionBody, styles.selectionColumn]}>
          {/* D-553 (21/11/2026, § 5 ; Figma `12798:26926`) : ligne du filtre présentée comme le Journal — Ⓟ après le nom d'un parcours. */}
          <View style={styles.titleLine}>
            <Text style={[styles.name, styles.selectionLine1]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-name`}>
              {name}
            </Text>
            {parcours ? <ParcoursBadge placement="after" stroke={1} testID={`${testID}-parcours`} /> : null}
          </View>
          <Text style={[styles.secondary, styles.selectionLine2]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-slots`}>
            {slots}
          </Text>
        </View>
        <View style={styles.selectionCheck} pointerEvents="none">
          <CheckBox checked={selection.checked} testID={`${testID}-check`} />
        </View>
      </Pressable>
    );
  }
  const tint = planned ? TINTS.planned : TINTS.idle;
  const filled = Math.max(0, Math.min(1, progress));
  return (
    <View style={[styles.row, styles.fullRow, glass === undefined ? null : styles.glassRow]} testID={testID}>
      {glass === undefined ? (
        <>
          <View style={[styles.band, { backgroundColor: tint.band }]} />
          <View style={[styles.bar, styles.barRight, { backgroundColor: tint.bar }]} />
        </>
      ) : (
        <>
          {/* D-638 : corps — horizontal blanc 70 % → #E2E5EB 55 %, contour à reflets de 1, reflet haut blanc 90 %. */}
          <View style={styles.band} pointerEvents="none">
            <GlassSurface fill={GLASS_BODY_STOPS} fillDirection="horizontal" contourWidth={1} highlightOpacity={0.9} testID={`${testID}-glass-body`} />
          </View>
          <AccentBar accent={glass.accent} style={[styles.bar, styles.barRight]} testID={`${testID}-accent-right`} />
        </>
      )}
      {/* [D-695 du 13/12/2026 : barre d'avancement de 3 en bas de la carte, de la colonne gauche au repère de droite — remplacée
          le 14/12/2026 par la jauge de la colonne gauche.] */}
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${t.edit}, ${name}`}
        style={[styles.frame, styles.fullFrame, glass === undefined ? { backgroundColor: tint.frame } : styles.glassFrame]}
        testID={`${testID}-frame`}
      >
        {glass === undefined ? (
          <View style={[styles.bar, { backgroundColor: tint.bar }]} testID={`${testID}-${planned ? "planned" : "idle"}`} />
        ) : (
          <>
            {/* D-638 : cadre des dates — ombre portée #141929 10 % (0 ; 2), flou 8 ; diagonale blanc → #ECEEF2 → #D4D8E0 ; contour à
                reflets de 1,2 ; reflet haut blanc 95 %. */}
            <View style={styles.glassShadow} pointerEvents="none" testID={`${testID}-glass-shadow`} />
            <GlassSurface
              fill={GLASS_FRAME_STOPS}
              fillDirection="diagonal"
              contourWidth={1.2}
              highlightOpacity={0.95}
              radius={FRAME_RADIUS}
              initialSize={{ width: FRAME_WIDTH, height: JOURNAL_ROW_HEIGHT }}
              testID={`${testID}-glass-frame`}
            />
            <AccentBar accent={glass.accent} style={styles.bar} testID={`${testID}-accent-left`} />
          </>
        )}
        {/* D-695 (Hermann, 14/12/2026 ; Figma `14706:26801`) : date de début (14 Semi Bold) ; « au » (10) + date de fin (12 Regular
            gris) ; jauge 11 sous la date de fin ; l'ensemble centré verticalement. */}
        <Text style={styles.startDate} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-date`}>
          {date}
        </Text>
        <Text style={[styles.secondary, styles.endLine]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-end`}>
          {endPrefix === "" ? null : (
            <Text style={styles.endPrefix} testID={`${testID}-end-prefix`}>
              {`${endPrefix} `}
            </Text>
          )}
          {end}
        </Text>
        {/* D-695 (14/12/2026) : jauge d'avancement — part remplie = créneaux complétés / planifiés (`routineProgress`), vide tant
            qu'aucun n'est complété. */}
        {glass === undefined ? (
          <View style={styles.gauge} pointerEvents="none" testID={`${testID}-progress`}>
            <View style={[styles.gaugeFill, { width: `${filled * 100}%` }]} testID={`${testID}-progress-fill`} />
          </View>
        ) : (
          // D-638 : jauge argentée, 6 visibles.
          <SilverGauge ratio={filled} style={styles.glassGauge} testID={`${testID}-progress`} />
        )}
      </Pressable>
      <Pressable
        onPress={onToggleExpanded}
        accessibilityRole="button"
        accessibilityLabel={[name, exercises.join(", "), repetition].filter((part) => part !== "").join(", ")}
        accessibilityHint={expanded ? t.collapse : t.expand}
        accessibilityState={{ expanded }}
        style={[styles.body, styles.fullBody]}
        testID={`${testID}-toggle`}
      >
        <View style={[styles.titleLine, styles.fullTitleLine]}>
          {/* D-695 : « > » sur la carte repliée, pivoté vers le bas quand la carte est dépliée (règle de toutes les cartes
              dépliables). */}
          {/* Recette du 14/12/2026 (Hermann, Routines : « l'apparition et la disparition des éléments de la routine doivent se faire
              en tiroir ») : le chevron pivote pendant le mouvement du tiroir (même durée, même courbe). [Pivot immédiat — remplacé.] */}
          <RotatingChevron expanded={expanded} testID={testID} />
          {/* Recette du 20/11/2026 (Hermann : « Je vois bien le P … à droite du nom dans l'agenda, mais pas dans le journal, c'est
              à corriger ») : repère « P » après le nom, cercle affiné, comme l'Agenda. [Devant le nom, trait de 1,5 — remplacé.] */}
          <Text style={[styles.name, styles.fullName]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-name`}>
            {name}
          </Text>
          {parcours ? <ParcoursBadge placement="after" stroke={1} testID={`${testID}-parcours`} /> : null}
        </View>
        {/* D-695 (14/12/2026) : lignes 2 (exercices, 9 sous le nom) et 3 (fréquence, 3 plus bas), au bord du nom (après le chevron).
            [13/12/2026 : pastille du programme et répétition en ligne 2, exercices en ligne 3 — remplacé.] */}
        {exercises.length === 0 ? null : <ExercisesLine names={exercises} style={styles.exercisesLine} testID={`${testID}-exercises`} />}
        {repetition === "" && level === null ? null : (
          <View style={[styles.thirdLine, styles.textColumn, exercises.length === 0 ? styles.exercisesLine : styles.frequency]} testID={`${testID}-line3`}>
            <Text style={[styles.secondary, styles.repetition, styles.thirdLineLead]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-repetition`}>
              {repetition}
            </Text>
            {level === null ? null : <LevelRank rank={level.rank} count={level.count} testID={`${testID}-level`} />}
          </View>
        )}
      </Pressable>
    </View>
  );
}

/** Autres remarques du 17/12/2026, b : « 1er palier sur N », « 2e palier sur N », « 2nd palier sur 2 », suffixe en exposant. */
function LevelRank({ rank, count, testID }: { readonly rank: number; readonly count: number; readonly testID: string }) {
  const tl = strings.programs.levels;
  const suffix = rank === 1 ? tl.cardFirst : rank === 2 && count === 2 ? tl.cardSecondOfTwo : tl.cardOther;
  const rest = fillTemplate(tl.cardRest, { count: String(count) });
  return (
    <View style={styles.levelRank} accessible accessibilityLabel={`${rank}${suffix}${rest}`} testID={testID}>
      <Text style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE}>{String(rank)}</Text>
      <Text style={[styles.secondary, styles.levelSuperscript]} maxFontSizeMultiplier={MAX_SCALE} testID={`${testID}-suffix`}>{suffix}</Text>
      <Text style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE}>{rest}</Text>
    </View>
  );
}

/**
 * Recette du 14/12/2026 (Hermann, Routines : « l'apparition et la disparition des éléments de la routine doivent se faire en
 * tiroir ») — chevron de la carte complète : « > » replié, vers le bas déplié (D-695), pivot animé sur la durée et la courbe du
 * tiroir de la zone dépliée (`DrawerReveal` : `MOTION_ZONE_MS`, `CIRCUIT_REVEAL_BEZIER`), parti au même toucher. « Réduire les
 * animations » : immédiat.
 */
function RotatingChevron({ expanded, testID }: { readonly expanded: boolean; readonly testID: string }) {
  const reduceMotion = useReduceMotion();
  const rotation = useAnimatedStyle(() => {
    const target = expanded ? "90deg" : "0deg";
    return {
      transform: [{ rotate: reduceMotion ? target : withTiming(target, { duration: MOTION_ZONE_MS, easing: Easing.bezier(...CIRCUIT_REVEAL_BEZIER) }) }],
    };
  }, [expanded, reduceMotion]);
  return (
    <Reanimated.View style={[styles.chevron, rotation]} pointerEvents="none" testID={`${testID}-chevron${expanded ? "-open" : ""}`}>
      <Image source={CHEVRON} style={styles.chevron} accessible={false} />
    </Reanimated.View>
  );
}

/**
 * Recette du 14/12/2026 (Hermann, Routines : « les bandes verticales colorées à gauche et à droite doivent apparaître aussi pour
 * couvrir la hauteur du texte déplié » ; « le fond de la zone de texte dépliée doit aussi être coloré de la couleur de la carte ») —
 * zone dépliée d'une carte complète du Journal, posée par l'écran dans le tiroir sous la carte : repères d'état gauche et droit (6,
 * teinte de la carte, planifiée ou non) sur toute sa hauteur ; fond de la bande de prolongement de la carte (`band`, Figma « Carte
 * routine » `14706:26801`, « Bande — prolongement du cadre ») sur toute la largeur. Collée à la carte : repères continus.
 * [Zone dépliée sans fond ni repères, aux marges de l'écran — remplacé.]
 */
export function JournalRoutineExpansion({
  planned,
  bottomPadding = spacing[8],
  topPadding = spacing[8],
  glass,
  testID,
  children,
}: {
  readonly planned: boolean;
  /**
   * D-638 (14/12/2026) : zone dépliée d'une carte en verre — traits à la teinte foncée du programme (argent foncé sans programme),
   * continus avec ceux de la carte ; fond du corps de la carte (dégradé horizontal du verre). Absent : teintes d'état.
   */
  readonly glass?: { readonly accent: string | null };
  /**
   * Marge sous le contenu ; par défaut celle du haut (8). Le Journal la réduit de la marge propre à son dernier élément ; négative,
   * elle reprend une partie de cette marge propre (vide).
   */
  readonly bottomPadding?: number;
  /** Marge au-dessus du contenu (8 par défaut). */
  readonly topPadding?: number;
  readonly testID: string;
  readonly children: ReactNode;
}) {
  const tint = planned ? TINTS.planned : TINTS.idle;
  return (
    <View style={[styles.expansion, glass === undefined ? null : styles.glassRow]} testID={testID}>
      {glass === undefined ? (
        <>
          <View style={[styles.expansionBand, { backgroundColor: tint.band }]} pointerEvents="none" testID={`${testID}-band`} />
          <View style={[styles.bar, { backgroundColor: tint.bar }]} pointerEvents="none" testID={`${testID}-bar-left`} />
          <View style={[styles.bar, styles.barRight, { backgroundColor: tint.bar }]} pointerEvents="none" testID={`${testID}-bar-right`} />
        </>
      ) : (
        <>
          <GradientFill stops={GLASS_BODY_STOPS} direction="horizontal" testID={`${testID}-band`} />
          <AccentBar accent={glass.accent} style={styles.bar} testID={`${testID}-bar-left`} />
          <AccentBar accent={glass.accent} style={[styles.bar, styles.barRight]} testID={`${testID}-bar-right`} />
        </>
      )}
      <View
        style={[styles.expansionContent, { paddingTop: topPadding }, bottomPadding < 0 ? { paddingBottom: 0, marginBottom: bottomPadding } : { paddingBottom: bottomPadding }]}
        testID={`${testID}-content`}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * D-695 : ligne 2 (14/12/2026 ; [ligne 3 — remplacé]) — exercices séparés par « · », « tronquée par « + » » : autant de noms entiers que la ligne en contient, puis
 * « + » s'il en reste. Mesure hors écran de chaque nom, du séparateur et du « + » (même principe que la ligne des mouvements
 * de la carte de séance, `fitCategoryCount`). Avant la mesure : tous les noms, sur une ligne.
 */
function ExercisesLine({ names, style, testID }: { readonly names: readonly string[]; readonly style?: StyleProp<ViewStyle>; readonly testID: string }) {
  const t = strings.planning.journal;
  const [available, setAvailable] = useState<number | null>(null);
  // Règle de performance (Hermann, 27/12/2026 ; règle 15 : « Pas de `setState` dans `onLayout` ») : mesures gardées hors de l'état ; la
  // ligne n'est recalculée qu'une fois toutes les mesures connues, puis à chaque mesure qui change. Même ligne affichée. [Un état
  // mis à jour par mesure, la carte redessinée à chaque nom mesuré — remplacé ; choix technique.]
  const measures = useRef<Readonly<Record<string, number>>>({});
  const [widths, setWidths] = useState<Readonly<Record<string, number>>>({});
  const measure = (key: string, event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (measures.current[key] === width) return;
    const next = { ...measures.current, [key]: width };
    measures.current = next;
    if (names.every((_, index) => next[`n:${index}`] !== undefined) && next.sep !== undefined && next.more !== undefined) setWidths(next);
  };
  const overflow = ` ${t.exercisesOverflow}`;
  const measured = available !== null && names.every((_, index) => widths[`n:${index}`] !== undefined) && widths.sep !== undefined && widths.more !== undefined;
  const shown = measured
    ? fitCategoryCount(
        names.map((_, index) => widths[`n:${index}`]!),
        widths.sep!,
        () => widths.more!,
        available,
      )
    : names.length;
  return (
    <View style={[styles.textColumn, style]} onLayout={(event) => setAvailable(event.nativeEvent.layout.width)} testID={testID}>
      <Text style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} testID={`${testID}-label`}>
        {names.slice(0, shown).join(t.exercisesSeparator)}
        {shown < names.length ? overflow : ""}
      </Text>
      {/* Mesures hors écran : chaque nom, le séparateur et le « + ». */}
      <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {names.map((name, index) => (
          <Text key={`n:${index}`} style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE} onLayout={(event) => measure(`n:${index}`, event)} testID={`${testID}-measure-name-${index}`}>
            {name}
          </Text>
        ))}
        <Text style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE} onLayout={(event) => measure("sep", event)} testID={`${testID}-measure-separator`}>
          {t.exercisesSeparator}
        </Text>
        <Text style={styles.secondary} maxFontSizeMultiplier={MAX_SCALE} onLayout={(event) => measure("more", event)} testID={`${testID}-measure-more`}>
          {overflow}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "stretch", minHeight: JOURNAL_ROW_HEIGHT, backgroundColor: colors.background },
  band: { position: "absolute", top: 0, bottom: 0, left: FRAME_WIDTH - 10, right: 0 },
  bar: { position: "absolute", top: 0, bottom: 0, left: 0, width: BAR_WIDTH },
  barRight: { left: undefined, right: 0 },
  frame: {
    width: FRAME_WIDTH,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    paddingLeft: layout.screenGutter,
    paddingRight: spacing[4],
    paddingVertical: spacing[4],
    justifyContent: "center",
    gap: 4,
    overflow: "hidden",
  },
  date: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 15, color: colors.textPrimary },
  // DSF Agenda § 5 (décision de Hermann du 20/11/2026) : tailles des cartes des catalogues — « Card name » = `type.listCardTitle`
  // (Inter Semi Bold 15), « Card metadata » = `type.supporting` (Inter Regular 12), sans interligne fixe comme la carte de
  // séance (`SessionCard`) : hauteurs inchangées. [16 et 13 en dur — remplacés.]
  secondary: { ...type.supporting, lineHeight: undefined, color: colors.textSecondary },
  body: { flex: 1, paddingLeft: spacing[8], paddingRight: layout.screenGutter + BAR_WIDTH, paddingVertical: spacing[4], justifyContent: "center", gap: 2 },
  titleLine: { flexDirection: "row", alignItems: "center", gap: 2 },
  chevron: { width: 16, height: 16 },
  // [Pivot immédiat du chevron (`chevronDown`, 90°) — remplacé le 14/12/2026 par `RotatingChevron`.]
  // Nom à sa largeur (au plus la place disponible) : le repère « P » le suit immédiatement.
  name: { flexShrink: 1, ...type.listCardTitle, lineHeight: undefined, color: colors.textPrimary },
  // [Pastille des zones devant la ligne 2 (`zonesLine`) — retirée par D-695.]
  // D-695 (Hermann, 14/12/2026 ; Figma « Carte routine » `14706:26801`, remesurée) : carte complète de 84.
  // [13/12/2026 : nom à 12 du haut, pastille à 37, exercices à 63 (écarts de 7), trait d'avancement de 3 en bas (#D9DAF3) ;
  // textes à 4 du repère de droite — remplacé.]
  fullRow: { minHeight: JOURNAL_ROW_HEIGHT },
  // Colonne gauche : cadre 80 × 84 inchangé, date à 16 du bord (10 du repère) ; dates et jauge centrées verticalement, sans écart
  // automatique (écarts mesurés : 3 sous la date de début, 11 sous la date de fin).
  fullFrame: { gap: 0 },
  startDate: { fontFamily: "Inter_600SemiBold", fontWeight: "600", fontSize: 14, color: colors.textPrimary },
  endLine: { marginTop: 3 },
  // « au » en 10 dans la ligne de la date de fin (12).
  endPrefix: { fontSize: 10 },
  // Jauge : 54 × 4, rayon 2, à 10 du repère d'état et 10 du bord droit du cadre (80 = 6 + 10 + 54 + 10).
  // Recette du 14/12/2026 (Hermann : « Augmente la hauteur de la jauge ») : 6 pt, coins arrondis 3 ; tailles de police fixes, sans
  // réduction automatique (« Taille de la police »). [Jauge de 4 pt, rayon 2 ; dates réduites à la largeur — remplacé.]
  gauge: { marginTop: 11, width: FRAME_WIDTH - BAR_WIDTH - 2 * GAUGE_INSET, height: 6, borderRadius: 3, backgroundColor: "#D2D3F2", overflow: "hidden" },
  gaugeFill: { height: 6, borderRadius: 3, backgroundColor: "#6F73E6" },
  // D-638 (DSF Routines — couleurs des programmes § 3) : variante verre de la vue Routines. Cadre sans découpe pour laisser passer
  // l'ombre portée, posée sur un fond plein de même forme.
  // Recette du 14/12/2026 (Hermann : « Il y a une transparence quand on affiche et retire les options ») : le verre translucide est
  // posé sur un fond plein, celui de l'écran — rendu identique au repos, et les actions glissées ne se voient plus à travers la carte.
  // [Ligne sans fond (`transparent`) — remplacé.]
  glassRow: { backgroundColor: colors.background },
  glassFrame: { overflow: "visible" },
  glassShadow: {
    position: "absolute", top: 0, bottom: 0, left: 0, right: 0,
    borderTopRightRadius: FRAME_RADIUS,
    borderBottomRightRadius: FRAME_RADIUS,
    backgroundColor: "#ECEEF2",
    shadowColor: "#141929",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  glassGauge: { marginTop: 11, width: FRAME_WIDTH - BAR_WIDTH - 2 * GAUGE_INSET },
  // Corps : chevron à 8 du cadre ; textes à 12 du repère de droite ; lignes centrées verticalement.
  fullBody: { paddingRight: BAR_WIDTH + spacing[12], gap: 0 },
  // Ligne 1 de 18 (hauteur du Ⓟ) : écart de 9 constant sous le nom, parcours ou non.
  fullTitleLine: { minHeight: 18 },
  fullName: { fontSize: 14 },
  // Lignes 2 et 3 au bord du nom : chevron (16) et écart (2) de la ligne 1.
  textColumn: { marginLeft: 16 + 2, flexShrink: 1 },
  exercisesLine: { marginTop: 9 },
  frequency: { marginTop: 3 },
  thirdLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  thirdLineLead: { flex: 1 },
  levelRank: { flexDirection: "row", alignItems: "flex-start" },
  levelSuperscript: { fontSize: 8, lineHeight: 10 },
  // Hermann, 15/12/2026 (écran Routines) : « mettre la fréquence de la carte de routine en gras ».
  repetition: { fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  // Recette du 14/12/2026 (Routines) : zone dépliée — fond de la carte (`row`) sous la bande de prolongement, sur toute la largeur ;
  // contenu aux marges de l'écran, 8 au-dessus et au-dessous (repères de 6 dans la marge de 16).
  expansion: { backgroundColor: colors.background },
  expansionBand: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
  expansionContent: { paddingHorizontal: layout.screenGutter, paddingVertical: spacing[8], gap: spacing[8] },
  measure: { position: "absolute", top: 0, left: 0, flexDirection: "row", opacity: 0 },
  // D-539 : carte réduite de 52 ; case à cocher à x = 340 du contenu (26 du bord droit de l'écran, trait compris).
  selectionRow: { minHeight: JOURNAL_SELECTION_ROW_HEIGHT },
  selectionBody: { paddingRight: spacing[8] },
  // Colonnes alignées ligne à ligne : écart 2, ligne 1 (date, nom ; 15) en 18, ligne 2 (année, créneaux ; 12) en 15.
  selectionColumn: { gap: 2, paddingVertical: spacing[4], justifyContent: "center" },
  selectionLine1: { lineHeight: 18 },
  selectionLine2: { lineHeight: 15 },
  selectionCheck: { justifyContent: "center", paddingRight: layout.screenGutter + 10 },
  // D-544 (Figma `12862:250`) : ligne de 44 dans la carte du programme ; date à 12 du bord du cadre ; texte à 14 du cadre.
  compactRow: { minHeight: COMPACT_ROW_HEIGHT },
  compactFrame: { paddingLeft: spacing[12] },
  compactBody: { paddingLeft: 14, paddingRight: BAR_WIDTH + spacing[8] },
});
