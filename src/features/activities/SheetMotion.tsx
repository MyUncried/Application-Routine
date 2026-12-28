import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import { StyleSheet, View, type FlatList, type ScrollView, type ScrollViewProps, type ViewProps } from "react-native";
import Reanimated, {
  Easing,
  type FlatListPropsWithLayout,
  LayoutAnimationConfig,
  LinearTransition,
  ReduceMotion,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
  type LayoutAnimation,
  type LayoutAnimationsValues,
  type SharedValue,
  useSharedValue,
} from "react-native-reanimated";
import { runOnUISync, scheduleOnUI } from "react-native-worklets";

import { SwipeScrollLockContext } from "@/shared/ui/swipeScrollLock";
import { MOTION_MOVE_MS, MOTION_ZONE_MS } from "@/shared/ui/motion";
import { useSearchComposedMotion, useSearchItemLayout } from "@/shared/ui/searchListMotion";

/**
 * PRE-4 Q39 (Hermann, 2026-10-17, recette iPhone, E-13 ; NFR-10) — apparitions
 * et disparitions de la Feuille Paramètres d'exécution rendues fluides par les
 * animations de mise en page de Reanimated, exécutées sur le fil UI (plus aucune
 * animation de `height` sur le fil JS). Q40 (E-14) : durée unique de 350 ms et
 * courbe commune (`SHEET_MOTION_EASING`).
 *
 * PRE-4 Q41 (Hermann, 2026-10-17, recette iPhone, E-15 ; remplace le fondu de
 * Q39/Q40) — « Le fondu perdure, il faut le supprimer. Les contrôles segmentés
 * doivent simplement apparaître de bas en haut, suivant la délimitation de la
 * barre horizontale du dessous, et disparaître de la même manière. »
 *
 * - AUCUNE opacité animée, nulle part (ni entrée, ni sortie, ni transition).
 * - Révélation par le bas : chaque élément qui apparaît est rendu dans un cadre
 *   de découpe (`overflow: "hidden"`). Le bas de ce cadre est la barre
 *   horizontale (séparateur) placée sous lui : à l'entrée, le cadre s'ouvre de 0
 *   à sa hauteur (`revealClipEntering`) pendant que la barre glisse vers le bas
 *   (transition de place des voisines, même durée, même courbe), et le contenu
 *   monte de sa hauteur jusqu'à sa place (`revealContentEntering`) : il sort de
 *   sous la barre, vers le haut. À la sortie, symétrique : le contenu redescend
 *   sous la barre pendant que le cadre se referme et que la barre remonte.
 * - `layout` : transition de place linéaire amortie, sans fondu ; les lignes
 *   voisines, le groupe, le corps défilant et la feuille glissent vers leur
 *   nouvelle place au lieu de sauter.
 *
 * Toutes ces animations portent sur `height` (cadre natif) et `transform`, sur
 * le fil UI (fonctions worklet de mise en page). « Réduire les animations »
 * (NFR-10, D-4, D-7) : le fournisseur ne transmet AUCUNE animation, le
 * changement est immédiat ; chaque `withTiming` porte en plus
 * `ReduceMotion.System`, filet natif si le réglage change entre deux rendus.
 * Aucun jeton de `tokens.ts` n'est concerné.
 *
 * Les entrées des éléments déjà présents à l'ouverture de la Feuille sont
 * neutralisées (`LayoutAnimationConfig skipEntering`) : seule la montée de la
 * Feuille (`sheetEntry`, inchangée) anime l'ouverture ; à la fermeture, aucune
 * sortie n'est jouée (`skipExiting`).
 *
 * Limite : Jest ne joue aucune animation. La synchronisation réelle du bord du
 * cadre et de la barre qui glisse, et l'absence de fondu, se jugent sur iPhone.
 */
export const SHEET_MOTION_MS = MOTION_ZONE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 350 — remplacé.]
/** Q40 : courbe commune à l'entrée, à la sortie et à la transition de place. */
const SHEET_MOTION_EASING = Easing.out(Easing.cubic);
const SHEET_TIMING = { duration: SHEET_MOTION_MS, easing: SHEET_MOTION_EASING, reduceMotion: ReduceMotion.System };

/** Q41 : le cadre de découpe s'ouvre de 0 à sa hauteur ; son bord bas suit la barre qui descend. */
export function revealClipEntering(values: EntryAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { height: 0 },
    animations: { height: withTiming(values.targetHeight, SHEET_TIMING) },
  };
}

/** Q41 : le cadre de découpe se referme jusqu'à 0 ; son bord bas suit la barre qui remonte. */
export function revealClipExiting(values: ExitAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { height: values.currentHeight },
    animations: { height: withTiming(0, SHEET_TIMING) },
  };
}

/** Q41 : le contenu part de sa hauteur sous sa place (caché sous la barre) et monte jusqu'à elle. */
export function revealContentEntering(values: EntryAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: values.targetHeight }] },
    animations: { transform: [{ translateY: withTiming(0, SHEET_TIMING) }] },
  };
}

/** Q41 : le contenu redescend de sa hauteur, sous la barre. */
export function revealContentExiting(values: ExitAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: 0 }] },
    animations: { transform: [{ translateY: withTiming(values.currentHeight, SHEET_TIMING) }] },
  };
}

/**
 * Recette iPhone du 08/12/2026 (Hermann : « La même animation doit être appliquée pour les mouvements suivants : […] Ajout / suppression
 * d'une ligne du tableau des séries ; Affichage / Disparition de la ligne des résultats mesurés ») — même mouvement que le tiroir de la
 * carte dépliée : le cadre de découpe s'ouvre de haut en bas (`revealClipEntering`) et le contenu sort de sous l'élément du dessus, en
 * descendant avec le bord bas du cadre ; à la sortie, le cadre se referme de bas en haut et le contenu remonte sous l'élément du dessus.
 * [Pour ces éléments, contenu sorti de sous la barre du dessous (`revealContentEntering`) — remplacé.]
 */
export function drawerContentEntering(values: EntryAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: -values.targetHeight }] },
    animations: { transform: [{ translateY: withTiming(0, SHEET_TIMING) }] },
  };
}

/** Tiroir (08/12/2026) : le contenu remonte de sa hauteur, sous l'élément du dessus, pendant que le cadre se referme. */
export function drawerContentExiting(values: ExitAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: 0 }] },
    animations: { transform: [{ translateY: withTiming(-values.currentHeight, SHEET_TIMING) }] },
  };
}

/**
 * Recette iPhone du 08/12/2026 (Hermann : « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau
 * s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière
 * fluide, sans apparition / disparition. ») — sortie « tiroir » : l'élément retiré reste affiché tel quel, immobile, pendant la durée
 * de la transition de place ; le cadre qui le contient se raccourcit (même durée, même courbe) et le recouvre de bas en haut par sa
 * découpe.
 */
export function revealHoldExiting(): LayoutAnimation {
  "worklet";
  return {
    initialValues: { opacity: 1 },
    animations: { opacity: withTiming(1, SHEET_TIMING) },
  };
}

const sheetLayout = LinearTransition.duration(SHEET_MOTION_MS)
  .easing(SHEET_MOTION_EASING)
  .reduceMotion(ReduceMotion.System);

/**
 * Recette du 19/10 (RC-5) — lignes d'un tableau de la Feuille : à la dépose d'un glisser (ou
 * à un déplacement par action accessible), les autres lignes glissent vers leur nouvelle
 * place, plus lentement et visiblement, au lieu de sauter. La ligne déposée s'insère avec
 * la même durée et la même courbe (`DraggableRow`, `sheetTable.tsx`).
 */
export const SHEET_ROW_SHIFT_MS = MOTION_MOVE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 280 — remplacé.]
const ROW_SHIFT_TIMING = { duration: SHEET_ROW_SHIFT_MS, easing: SHEET_MOTION_EASING, reduceMotion: ReduceMotion.System };

/**
 * RC-5 : transition de place d'une ligne de tableau — seule la POSITION glisse ; la taille
 * est posée directement (une ligne qui s'agrandit sous elle, ± de Pause ou roue, garde sa
 * propre révélation, comme avant).
 */
export function rowShiftLayout(values: LayoutAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: {
      originX: values.currentOriginX,
      originY: values.currentOriginY,
      width: values.targetWidth,
      height: values.targetHeight,
    },
    animations: {
      originX: withTiming(values.targetOriginX, ROW_SHIFT_TIMING),
      originY: withTiming(values.targetOriginY, ROW_SHIFT_TIMING),
    },
  };
}

type SheetMotion = {
  readonly clipEntering?: typeof revealClipEntering;
  readonly clipExiting?: typeof revealClipExiting;
  readonly contentEntering?: typeof revealContentEntering;
  readonly contentExiting?: typeof revealContentExiting;
  readonly drawerContentEntering?: typeof drawerContentEntering;
  readonly drawerContentExiting?: typeof drawerContentExiting;
  readonly holdExiting?: typeof revealHoldExiting;
  readonly layout?: typeof sheetLayout;
  readonly rowLayout?: typeof rowShiftLayout;
};

const NO_MOTION: SheetMotion = {};
const SHEET_MOTION: SheetMotion = {
  clipEntering: revealClipEntering,
  clipExiting: revealClipExiting,
  contentEntering: revealContentEntering,
  contentExiting: revealContentExiting,
  drawerContentEntering,
  drawerContentExiting,
  holdExiting: revealHoldExiting,
  layout: sheetLayout,
  rowLayout: rowShiftLayout,
};

const SheetMotionContext = createContext<SheetMotion>(NO_MOTION);

/**
 * Essai du 09/12/2026 : le tiroir fournit déjà chaque hauteur intermédiaire. Ses ancêtres suivent ces cibles sans une seconde
 * interpolation ; hors tiroir, leur transition habituelle reste intacte. La fonction est installée une seule fois et lit le garde UI.
 * Les quatre animations numériques remplacent aussi celles d'une transition encore en cours (Reanimated fusionne les animations).
 */
/** Tenue d'une cible suivie (valeur constante, invisible) : plusieurs trames à 60 et 120 Hz avant la fin de l'animation. */
const DRAWER_FOLLOW_HOLD_MS = 100;

export function followDrawerLayout(
  normalLayout: (values: LayoutAnimationsValues) => LayoutAnimation,
  active: SharedValue<boolean>,
): (values: LayoutAnimationsValues) => LayoutAnimation {
  return (values) => {
    "worklet";
    if (!active.value) return normalLayout(values);
    const target = {
      originX: values.targetOriginX,
      originY: values.targetOriginY,
      width: values.targetWidth,
      height: values.targetHeight,
    };
    // Recette iPhone du 09/12/2026 (vidéo 11-24-18) : avec des cibles numériques (withTiming de durée 0), progression et fin tombent
    // dans la même trame ; le proxy Fabric (LayoutAnimationsProxy_Legacy) efface alors l'animation « réglée » et sa dernière mise à
    // jour avant de l'appliquer, après avoir retenu la mutation de mise en page : la surface restait à son ancienne hauteur.
    // Valeur constante (départ = cible) tenue quelques trames, pour que la cible soit montée avant la fin : aucun mouvement visible.
    const hold = { duration: DRAWER_FOLLOW_HOLD_MS };
    return {
      initialValues: { ...target },
      animations: {
        originX: withTiming(target.originX, hold),
        originY: withTiming(target.originY, hold),
        width: withTiming(target.width, hold),
        height: withTiming(target.height, hold),
      },
    };
  };
}

/**
 * Recette iPhone du 09/12/2026 (« Résultat mesuré » en tiroir, au milieu de la carte) : garde de suivi transmis à toutes les vues de la
 * feuille — celles sous le tiroir suivent son bord comme la surface et le corps, sans seconde interpolation. `undefined` : aucun garde.
 */
export const DrawerFollowContext = createContext<SharedValue<boolean> | undefined>(undefined);

function useDrawerFollowingLayout(layout: SheetMotion["layout"] | SheetMotion["rowLayout"], explicit?: SharedValue<boolean>) {
  const inherited = useContext(DrawerFollowContext);
  const active = explicit ?? inherited;
  return useMemo(() => {
    if (layout === undefined || active === undefined) return layout;
    return followDrawerLayout(typeof layout === "function" ? layout : layout.build(), active);
  }, [active, layout]);
}

/**
 * Essai du 09/12/2026 : armer avant le changement React ; terminer depuis l'effet qui suit la remise dans le flux. Deux trames UI
 * gardent le suivi pendant cette remise en place. Ce séquencement n'est pas une preuve de montage natif : recette iPhone requise.
 * Une nouvelle demande invalide toute libération déjà programmée, y compris ouvrir → fermer → ouvrir.
 */
export function useDrawerLayoutFollow() {
  const active = useSharedValue(false);
  const generation = useSharedValue(0);
  const request = useRef(0);
  const begin = useCallback(() => {
    const current = ++request.current;
    runOnUISync(() => {
      "worklet";
      generation.value = current;
      active.value = true;
    });
  }, [active, generation]);
  const finish = useCallback(() => {
    const current = request.current;
    scheduleOnUI(() => {
      "worklet";
      if (generation.value !== current || !active.value) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (generation.value === current) active.value = false;
        });
      });
    });
  }, [active, generation]);
  useEffect(() => () => {
    const current = ++request.current;
    runOnUISync(() => {
      "worklet";
      generation.value = current;
      active.value = false;
    });
  }, [active, generation]);
  return useMemo(() => ({ active, begin, finish }), [active, begin, finish]);
}

/** Q39 : fournit les animations de mise en page à la Feuille ; aucune si « Réduire les animations ». */
export function SheetMotionProvider({ reduceMotion, children }: { reduceMotion: boolean; children: ReactNode }) {
  return (
    <SheetMotionContext.Provider value={reduceMotion ? NO_MOTION : SHEET_MOTION}>
      <LayoutAnimationConfig skipEntering skipExiting>
        {children}
      </LayoutAnimationConfig>
    </SheetMotionContext.Provider>
  );
}

/**
 * Recette iPhone du 08/12/2026 (paramètres avancés ; Hermann : « chaque ligne semble se dévoiler de haut en bas indépendamment sur sa
 * ligne, mais elles n'apparaissent pas de dessous la ligne Paramètres avancés » ; vidéo `ScreenRecording_12-08-2026_23-10-00`, image
 * par image : la ligne « Cadence » coupée par son propre cadre de découpe, qui s'ouvre de haut en bas pendant le tiroir) : contenu
 * d'un tiroir — aucune révélation propre à l'apparition de ses éléments, quel que soit le moment de leur montage ; seul le tiroir les
 * dévoile. Sorties et transitions de place inchangées.
 */
export function SheetMotionWithoutEntering({ active = true, children }: { active?: boolean; children?: ReactNode }) {
  const motion = useContext(SheetMotionContext);
  // Recette du 08/12/2026 (Hermann : « seule la dernière ligne a un problème, la ligne de chaque côté fonctionne très bien ») : pendant
  // le tiroir, ni entrée ni transition de place — un cadre qui suit la ligne Cadence (cadre « Cadence » de l'exercice libre, vide, au
  // fond de la carte) glissait vers sa nouvelle place pendant 800 ms quand les lignes du dessus prenaient leur hauteur, et passait
  // par-dessus la dernière ligne. Hors mouvement (`active` faux) : animations de la feuille inchangées.
  const value = useMemo<SheetMotion>(() => {
    if (!active) return motion;
    const { clipEntering: _clip, contentEntering: _content, drawerContentEntering: _drawer, layout: _layout, rowLayout: _row, ...rest } = motion;
    return rest;
  }, [active, motion]);
  return <SheetMotionContext.Provider value={value}>{children}</SheetMotionContext.Provider>;
}

/** RC-5 : vrai sous « Réduire les animations » (aucune animation transmise par le fournisseur). */
export function useSheetMotionReduced(): boolean {
  return useContext(SheetMotionContext) === NO_MOTION;
}

/**
 * Q39, Q41 : conteneur animé de la Feuille.
 *
 * - `appear` (défaut) : l'élément est révélé par le bas (Q41). Rendu en deux
 *   vues : le cadre de découpe (`testID`, `overflow: "hidden"`, entrée et sortie
 *   de hauteur, transition de place) et le contenu (`${testID}-content`, porte
 *   `style`, entrée et sortie par translation verticale).
 * - `appear={false}` : une seule vue (`testID`, `style`), transition de place seule.
 * - `transition="row"` (recette du 19/10, RC-5) sert aux lignes des tableaux : transition
 *   de place plus courte (`SHEET_ROW_SHIFT_MS`), pour que les lignes se décalent
 *   visiblement à la dépose ; `transition={false}` la retire (ligne portée par
 *   `DraggableRow` pendant son glisser et son insertion, sans seconde animation).
 * - `raised` place le cadre au-dessus de ses voisins (ligne saisie, RC-5).
 * - `clip={false}` lève la découpe (par ex. pendant un glisser du tableau, pour que
 *   la ligne portée suive le doigt hors de sa place).
 * - `enter={false}` : pas de révélation propre à l'apparition (le parent la porte, par
 *   ex. le groupe « Séries variables » qui découpe le tableau en s'agrandissant, E-20) ;
 *   la disparition reste celle de `appear`.
 * - `exit` (08/12/2026, tableau des séries de l'exercice libre déplié) : sortie de l'élément retiré — `"reveal"` (défaut) celle
 *   décrite ci-dessus (aucune pour `appear={false}`) ; `"hold"` l'élément reste affiché, immobile, pendant la transition de place
 *   (`revealHoldExiting` : son cadre, qui se raccourcit, le recouvre par sa découpe) ; `"none"` retiré sans animation propre (ses
 *   enfants animés jouent la leur).
 * - `bleed` élargit le cadre de découpe de part et d'autre (marge négative
 *   compensée par un padding égal : aucun texte ne bouge), pour qu'un fond de
 *   sélection débordant ne soit pas rogné.
 */
export function SheetMotionView({
  appear = true,
  enter = true,
  transition = true,
  followDrawer,
  clip = true,
  bleed = 0,
  raised = false,
  exit = "reveal",
  drawer = false,
  fixedTop,
  onLayout,
  style,
  testID,
  children,
  searchMotion = false,
}: {
  /** Carte d'une liste à recherche animée (`SearchMotionProvider`, 28/12/2026) : entrée et sortie de la recherche pendant la frappe. */
  searchMotion?: boolean;
  appear?: boolean;
  enter?: boolean;
  exit?: "reveal" | "hold" | "none";
  /** Tiroir (08/12/2026) : le contenu sort de sous l'élément du dessus et y rentre (au lieu de la barre du dessous). */
  drawer?: boolean;
  /**
   * Recette iPhone du 08/12/2026 (Hermann, ligne « Mesure du résultat » : « la ligne de séparation […] doit être présente tout le
   * temps, se dédoubler au début (l'une reste sur place, l'autre descend) » ; au retrait, « la ligne de séparation sous "Condition
   * d'arrêt" doit rester visible tout le temps et se confondre à la fin avec celle qui remonte vers elle ») : élément posé en haut du
   * cadre de découpe, immobile (il ne glisse pas avec le contenu), devant lui. Retours du même jour (« à aucun moment la ligne de
   * séparation après la condition d'arrêt ne doit disparaître » ; ajout d'une série : « la ligne de séparation entre les deux dernières
   * lignes apparaît en dernier, elle ne doit jamais disparaître (lorsque le bord bas descend, cette ligne le remplace immédiatement) ») :
   * posé par-dessus le contenu, hors du flux (aucune hauteur ajoutée), aux bords du contenu (`bleed` déduit), sans animation propre.
   */
  fixedTop?: ReactNode;
  transition?: boolean | "row";
  /** Essai du 09/12/2026 : suivre directement le layout d'un tiroir pendant son mouvement, sans retirer la configuration native. */
  followDrawer?: SharedValue<boolean>;
  clip?: boolean;
  bleed?: number;
  raised?: boolean;
  onLayout?: ViewProps["onLayout"];
  // Recette iPhone du 26/11/2026 (après-midi), point B : style animé admis (remontée de la modale avec le clavier).
  style?: ComponentProps<typeof Reanimated.View>["style"];
  testID?: string;
  children?: ReactNode;
}) {
  const motion = useContext(SheetMotionContext);
  const layout = useDrawerFollowingLayout(transition === "row" ? motion.rowLayout : transition ? motion.layout : undefined, followDrawer);
  // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres
  // remontent ») : carte d'une liste à recherche (`searchMotion`) — pendant un changement de recherche, entrée et sortie en fondu
  // (`useSearchComposedMotion`) ; sinon révélation et sortie propres, inchangées. Sans `searchMotion` : inchangé.
  const frameSearch = useSearchComposedMotion({
    entering: enter ? motion.clipEntering : undefined,
    exiting: exit === "reveal" ? motion.clipExiting : exit === "hold" ? motion.holdExiting : undefined,
    ownLayoutOnly: true,
  });
  const contentSearch = useSearchComposedMotion({
    entering: enter ? (drawer ? motion.drawerContentEntering : motion.contentEntering) : undefined,
    exiting: exit === "reveal" ? (drawer ? motion.drawerContentExiting : motion.contentExiting) : undefined,
    secondary: true,
  });
  const searching = searchMotion && motion !== NO_MOTION;
  if (!appear) {
    return (
      <Reanimated.View
        exiting={exit === "hold" ? motion.holdExiting : undefined}
        layout={layout}
        onLayout={onLayout}
        style={[style, raised ? styles.raised : null]}
        testID={testID}
      >
        {children}
      </Reanimated.View>
    );
  }
  return (
    <Reanimated.View
      entering={searching ? frameSearch.entering : enter ? motion.clipEntering : undefined}
      exiting={searching ? frameSearch.exiting : exit === "reveal" ? motion.clipExiting : exit === "hold" ? motion.holdExiting : undefined}
      layout={layout}
      onLayout={onLayout}
      style={[
        clip ? styles.clip : null,
        bleed > 0 ? { marginHorizontal: -bleed, paddingHorizontal: bleed } : null,
        raised ? styles.raised : null,
      ]}
      testID={testID}
    >
      <Reanimated.View
        entering={searching ? contentSearch.entering : enter ? (drawer ? motion.drawerContentEntering : motion.contentEntering) : undefined}
        exiting={searching ? contentSearch.exiting : exit === "reveal" ? (drawer ? motion.drawerContentExiting : motion.contentExiting) : undefined}
        style={style}
        testID={testID === undefined ? undefined : `${testID}-content`}
      >
        {children}
      </Reanimated.View>
      {fixedTop === undefined ? null : (
        <View pointerEvents="none" style={[styles.fixedTop, { left: bleed, right: bleed }]}>
          {fixedTop}
        </View>
      )}
    </Reanimated.View>
  );
}

/**
 * Recette iPhone du 2026-10-18 (E-20) : les éléments montés EN MÊME TEMPS qu'un parent
 * révélé (par ex. les lignes du tableau des séries variables à son apparition) ne jouent
 * pas leur propre révélation : seul le parent se révèle, et son contenu monte d'un seul
 * bloc, synchrone avec le cadre du groupe. Une ligne ajoutée ensuite (N augmente) garde
 * sa révélation (`LayoutAnimationConfig skipEntering` ne vaut qu'au montage).
 */
export function SheetMotionGroupMount({ children }: { children?: ReactNode }) {
  return <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>;
}

/** Q39 : corps défilant dont la hauteur suit le contenu en glissant (transition de mise en page seule). */
/**
 * Essai du 09/12/2026 : le tiroir fournit déjà les hauteurs intermédiaires ; le corps et la surface ne doivent pas les réinterpoler.
 * La désactivation du seul corps n'avait pas corrigé la découpe observée (rapport de diagnostic du 09/12). `transition={false}` garde
 * un corps sans transition de place ; `followDrawer` conserve sa configuration installée et suit les cibles pendant le tiroir,
 * y compris si une transition précédente était encore en cours.
 */
export function SheetMotionScrollView({ ref, scrollEnabled = true, transition = true, followDrawer, ...props }: ScrollViewProps & { ref?: Ref<ScrollView>; transition?: boolean; followDrawer?: SharedValue<boolean> }) {
  const motion = useContext(SheetMotionContext);
  const layout = useDrawerFollowingLayout(transition ? motion.layout : undefined, followDrawer);
  // Recette du 16/11/2026 (constat f) : la liste ne défile pas pendant le glisser gauche d'une carte (`swipeScrollLock`).
  const [swipeLocked, setSwipeLocked] = useState(false);
  return (
    <SwipeScrollLockContext.Provider value={setSwipeLocked}>
      <Reanimated.ScrollView {...props} scrollEnabled={scrollEnabled && !swipeLocked} ref={ref} layout={layout} />
    </SwipeScrollLockContext.Provider>
  );
}

/**
 * Règle « Performance des listes » (Hermann, 27/12/2026, règle 10 : « Liste virtualisée au-delà d'environ 20 éléments » ; demande
 * du même jour pour le Catalogue des Séances : « Je souhaite rien perdre en particulier. ») — variante virtualisée de
 * `SheetMotionScrollView` : mêmes transition de place du corps et verrou de défilement pendant un glissé (`swipeScrollLock`). Chaque
 * cellule reçoit la transition de place de la feuille (`itemLayoutAnimation`, mêmes durée et courbe que `SheetMotionView`) : dans une
 * liste virtualisée, c'est la cellule qui change de place, pas la vue qu'elle contient. Aucune animation sous « Réduire les
 * animations ». Les usages de `SheetMotionScrollView` sont inchangés.
 */
export function SheetMotionFlatList<T>({
  ref,
  scrollEnabled = true,
  ...props
}: Omit<FlatListPropsWithLayout<T>, "itemLayoutAnimation" | "layout" | "scrollEnabled"> & { ref?: Ref<FlatList<T>>; scrollEnabled?: boolean }) {
  const motion = useContext(SheetMotionContext);
  const layout = useDrawerFollowingLayout(motion.layout);
  // Décision de Hermann du 28/12/2026 : pendant un changement de recherche (`SearchMotionProvider`), les cellules restantes glissent
  // après le fondu de sortie des cartes retirées ; sinon transition de place de la feuille, inchangée.
  const itemLayout = useSearchItemLayout(motion.layout);
  const [swipeLocked, setSwipeLocked] = useState(false);
  return (
    <SwipeScrollLockContext.Provider value={setSwipeLocked}>
      <Reanimated.FlatList<T>
        {...props}
        scrollEnabled={scrollEnabled && !swipeLocked}
        ref={ref}
        layout={layout}
        itemLayoutAnimation={itemLayout as typeof motion.layout}
      />
    </SwipeScrollLockContext.Provider>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: "hidden",
  },
  raised: {
    zIndex: 1,
  },
  fixedTop: {
    position: "absolute",
    top: 0,
  },
});
