import { Image } from "expo-image";
import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  Pressable,
  type ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Reanimated, {
  Easing as ReanimatedEasing,
  LinearTransition,
  ReduceMotion,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
  type LayoutAnimation,
} from "react-native-reanimated";

import type { Movement } from "@/domain/activities/Movement";
import type { MovementFamilyOutcome, MovementPriorMemberships } from "@/domain/activities/MovementRepository";
import type { MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import { fillTemplate } from "@/features/activities/movementChoicePresentation";
import type { VariantPlacement } from "@/features/activities/MovementResultCard";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { CardWindow, useCardWindowNear } from "@/features/activities/cardWindow";
import { loadCatalogueVideoCover } from "@/features/activities/catalogueVideoCover";
import { categoryPillColors } from "@/features/activities/categoryPillColors";
import { CardChevron } from "@/features/activities/CardChevron";
import { MediaPreview, firstMediaPreviewSource, useMediaUriResolver } from "@/features/activities/MediaPreview";
import { preloadPhotoThumbnails } from "@/features/activities/photoThumbnails";
import { SELECTED_MOVEMENT_CARD_HEIGHT, SelectedMovementCard } from "@/features/activities/SelectedMovementCard";
import { levelPastilleLabel } from "@/features/activities/MovementLevelMenu";
import { importedMovementInfo, personalLibraryTitlesContaining } from "@/features/catalogue/importedMovements";
import {
  familyPositionOf,
  type MovementCatalogueEntry,
  type MovementCatalogueService,
  type MovementLifecycleResult,
} from "@/features/activities/MovementCatalogueService";
import {
  MOTION_EASING,
  MOTION_FADE_DURATION_MS,
  MOTION_FADE_EASING,
  MOTION_SHIFT_DURATION_MS,
} from "@/features/sessions/compositionMotion";
import { DecisionDialog } from "@/features/sessions/DecisionDialog";
import { withoutPinned } from "@/features/sessions/formatCatalogueSelection";
import { useDragAutoScroll } from "@/features/sessions/useDragAutoScroll";
import { strings } from "@/shared/i18n";
import { pluralOf } from "@/shared/i18n/plural";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { colors, dimensions, fixedRadii, layout, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";

import {
  movedTo,
  reorderedFamilyIds,
  visibleMovementItems,
  type MovementCatalogueFilters,
  type MovementStatusFilter,
  type MovementCatalogueItem,
  type MovementDimensionData,
} from "./movementCatalogueView";
import {
  allMovementsCount,
  applyMovementCounter,
  movementCatalogueSummary,
  pileKeysOf,
  pilesHidingIds,
  type MovementCatalogueSummary,
  type MovementCounter,
} from "./movementCatalogueCounters";
import { useMovementLabelsState, type KnownMovementReferentials, type MovementLabels } from "./movementCatalogueLabels";
import { dragIntent, placedOrder, previewLevels, reorderAnchor, type DragIntent, type DragSlot } from "./movementFamilyDrag";
import { SheetMotionProvider, SheetMotionScrollView, SheetMotionView } from "./SheetMotion";
import { SWIPE_ACTION_WIDTH, SwipeActionsRow, SwipeGestureRoot, type SwipeAccessibilityAction, type SwipeAction } from "./SwipeActionsRow";
import { MOTION_ZONE_MS } from "@/shared/ui/motion";
import { FadeOnKeyChange, FadeText, FadeView } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { SearchMotionProvider, useSearchComposedMotion, useSearchListMotion } from "@/shared/ui/searchListMotion";
import { traceLatency } from "@/shared/utils/latencyTrace";

/**
 * PRE-8 — segment « Mouvements » du Catalogue : catalogue d'ENTRETIEN des Mouvements persistants,
 * distinct du Catalogue des Séances et sans contenu lançable (B.3), complété par les arbitrages de
 * Hermann du 27/10/2026 :
 *
 * - **B.5 Piles** (Figma `10266:20575`, `10471:23291`) : une famille d'au moins deux membres
 *   affichés est une pile, rang le plus haut en tête (Q-B2) ; toucher une pile fermée la déplie ;
 *   dépliée, chaque carte ouvre sa fiche et la marge gauche (filet de famille) la replie. La
 *   recherche présente les mêmes piles dépliables. Rangs de la famille complète, archivés compris.
 * - **B.6 Actions glissées** (`10475:47634`) : « Partager » grisé (non opérationnel), « Ajouter un
 *   niveau » déploie le choix Plus facile / Plus difficile sous les actions puis ouvre la fiche du
 *   nouveau Niveau, « Archiver ».
 * - **B.7 Recherche et filtres** (Q1 à Q4, Q3 définitif) : `visibleMovementItems` ; la saisie est
 *   portée par la zone de contexte du Catalogue (`query`).
 * - **B.8 Archives** (Q5 à Q8, `10495:24054` à `10500:23772`) : archivage refusé tant qu'un
 *   Exercice persisté utilise le Mouvement (« Archivage impossible »), annulation immédiate de
 *   l'archivage et de la restauration, suppression définitive confirmée, sans annulation ni cascade.
 *
 * Recette A/B du 27/10 (Figma `10579:21580`, `10465:23141`) :
 * - B01–B04, B07 : carte `Carte — Mouvement` pleine largeur utile, fond `#F9FAFC`, bordure 0,5
 *   `#CCD1E0`, rayon 12, ombre 8 % 0/2/10 ; titre 15/18 ; deux premières étapes de la
 *   description, une ligne chacune, tronquées indépendamment ; 8 entre média et texte.
 * - B05 : déploiement, repli, insertion et retrait par les animations de mise en page communes
 *   (`SheetMotion`), neutralisées par « Réduire les animations ».
 * - B06 : toute la marge gauche de la pile déployée (filet compris), sur sa hauteur, la replie.
 * - B08 : appui long sur une carte d'une pile déployée, puis glisser : réordonnancement de la
 *   famille (`MovementCatalogueService.reorderFamily`), actions accessibles équivalentes.
 * - B09 : la carte du dessus d'une pile condensée ne glisse pas.
 * - B11, B12 : « Ajouter un niveau » ; choix Figma `10579:21707` / `10579:21709` déployé dans le
 *   Catalogue, qui repousse les cartes suivantes et allonge le filet.
 *
 * PRE-8, familles de niveaux (règles A à E du 28/10/2026, DSF « Composition et ordre des familles »,
 * CE-MVT-03) — un seul geste, l'appui long puis le glisser, sur toute carte active :
 * - A : dans l'emprise du filet, réordonnancement (pile repliée dépliée d'abord, niveaux recalculés
 *   en direct, aucun message) ; seule la clé du Mouvement déplacé est écrite ;
 * - B, D : au-delà du filet, sortie (filet raccourci, cartes refermées, pastille retirée) ; sortie
 *   du dernier couple : famille dissoute ; le Mouvement libéré reprend sa place par nom ;
 * - C : un Mouvement sans famille posé sur une carte sans famille forme une famille, sur un membre
 *   il y entre ; le côté de la carte visée fixe le niveau ; filet de formation et niveaux
 *   provisoires ; une pile repliée se déplie à l'approche ; un membre ne se pose sur aucune carte ;
 * - E : appliqué au relâchement ; message de 3 s avec Annuler quand l'appartenance change.
 * Ordre du Catalogue : par nom (Trier grisé) ; aucune position manuelle des entrées (B5).
 */

const t = strings.screens.movement.catalogue;
const tVariant = strings.screens.activities.editor.movementSuggestion;
const tLibraries = strings.libraries.movementList;

type LoadState =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly entries: readonly MovementCatalogueEntry[] };

/**
 * Entrées du Catalogue des Mouvements, relues à chaque `reloadToken`.
 *
 * `fromMemory` — décision de Hermann du 27/12/2026 (vidéo iPhone du passage Séances → Mouvements ; question : « Veux-tu que,
 * lorsque le catalogue des Mouvements est déjà en mémoire, la liste s'affiche immédiatement sans écran vide, sans roue de
 * chargement et sans fondu d'arrivée ? » ; réponse : « Oui ») : entrées déjà lues et toujours valables (aucune écriture depuis,
 * `MovementCatalogueService.cachedEntries`) rendues prêtes dès le premier rendu ; sinon, lecture avec roue de chargement, comme
 * avant. La relecture au montage et à chaque `reloadToken` est inchangée. Classe B. [État initial toujours « chargement » —
 * remplacé pour le Catalogue.]
 */
export function useMovementCatalogue(
  reloadToken: number,
  fromMemory = false,
  /**
   * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
   * je pensais que c'était réglé. ») — règle « Affichage en un temps », règle 4 : entrées déjà lues par l'écran appelant, prises comme
   * état initial quand la mémoire est périmée (la bascule Liste ↔ Grille écrit la vue dans le Profil) ; relues ensuite comme avant.
   */
  given?: readonly MovementCatalogueEntry[],
): {
  readonly state: LoadState;
  readonly reload: () => void;
  readonly catalogue: MovementCatalogueService | null;
} {
  const service = useActivityDefinitionService();
  const catalogue = useMemo(() => service.movementCatalogue, [service]);
  // Sans service de Mouvement : erreur dès l'état initial (aucune écriture d'état synchrone en effet).
  const [state, setState] = useState<LoadState>(() => {
    if (!catalogue) return { status: "error" };
    const cached = (fromMemory && typeof catalogue.cachedEntries === "function" ? catalogue.cachedEntries() : undefined) ?? given;
    return cached === undefined ? { status: "loading" } : { status: "ready", entries: cached };
  });
  const generation = useRef(0);
  const reload = useCallback(() => {
    const current = ++generation.current;
    if (!catalogue) return;
    traceLatency("Mouvements : lecture du catalogue");
    catalogue.listEntries().then(
      (entries) => {
        traceLatency(`Mouvements : ${entries.length} entrées lues`);
        // Règle « Performance des listes » (27/12/2026, règle 4) : lecture gardée (aucune écriture depuis) — même liste, aucun
        // nouveau rendu.
        if (generation.current === current)
          setState((previous) => (previous.status === "ready" && previous.entries === entries ? previous : { status: "ready", entries }));
        // Recette iPhone du 19/11/2026 : miniatures préparées pour toute la liste (défilement, grille, retours).
        preloadPhotoThumbnails(entries.flatMap(({ movement }) => {
          const first = firstMediaPreviewSource(movement.media);
          if (!first || first.isVideo) return [];
          return [typeof service.resolveMediaUri === "function" ? service.resolveMediaUri(first.uri) : first.uri];
        }));
      },
      (error: unknown) => {
        console.error("Le catalogue des mouvements n'a pas pu être chargé.", error);
        if (generation.current === current) setState({ status: "error" });
      },
    );
  }, [catalogue, service]);
  useEffect(() => {
    reload();
  }, [reload, reloadToken]);
  return { state, reload, catalogue };
}

/** Données du Catalogue des Mouvements déjà lues par l'écran appelant (entrées, catégories, zones). */
export type KnownMovementCatalogue = KnownMovementReferentials & { readonly entries?: readonly MovementCatalogueEntry[] };

const LOADING: LoadState = { status: "loading" };

/**
 * Constat de Hermann du 27/12/2026 (vidéo iPhone, catalogue des Mouvements, bascule Liste ↔ Grille : « Le contenu des écrans du
 * catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. ») — règle « Affichage en un
 * temps » (règles 4 et 5) : entrées et repères des cartes (catégorie, zones) ensemble. Les entrées ne sont « prêtes » qu'une fois les
 * repères connus : la liste et la grille montrent leurs cartes complètes d'un coup, jamais photo et nom puis catégorie et zones. Données
 * déjà lues par l'écran appelant (`given`) : premier rendu complet, puis relecture comme avant. [Entrées prêtes dès leur lecture,
 * repères ajoutés ensuite — remplacé.]
 */
export function useShownMovementCatalogue(
  reloadToken: number,
  fromMemory = false,
  given?: KnownMovementCatalogue,
): {
  readonly state: LoadState;
  readonly reload: () => void;
  readonly catalogue: MovementCatalogueService | null;
  readonly labelsOf: (movement: Movement) => MovementLabels;
} {
  const read = useMovementCatalogue(reloadToken, fromMemory, given?.entries);
  const labels = useMovementLabelsState(reloadToken, fromMemory, given);
  const state = read.state.status === "ready" && !labels.loaded ? LOADING : read.state;
  return { state, reload: read.reload, catalogue: read.catalogue, labelsOf: labels.labelsOf };
}

type Notice = { readonly message: string; readonly undo: () => void; readonly durationMs?: number };
type Refusal = { readonly kind: "ARCHIVE" | "DELETE"; readonly exerciseCount: number };
/**
 * B08, familles (A à C) : carte portée — membre d'une pile déployée (`pileKey`) ou Mouvement sans
 * famille (`pileKey` nul) ; `originCenter` : centre de la carte au départ, dans le repère de la liste.
 */
type Drag = {
  readonly id: string;
  readonly pileKey: string | null;
  readonly ids: readonly string[];
  readonly from: number;
  /** Doigt, centre et haut de la carte au départ ; relevés au premier déplacement (gestionnaire du doigt). */
  readonly origin: { readonly y: number; readonly center: number; readonly top: number } | null;
  /**
   * Déplacement du doigt seul. Le défilement automatique accumulé s'y ajoute hors rendu (`scrollFollow`,
   * `scrollDelta`) : recette du 28/10 (f3-01), redessiner tout le Catalogue à chaque image faisait
   * trembler la carte portée.
   */
  readonly dy: number;
  /**
   * Recette du 28/10 (FAM-05) : déplacement de la place de la carte portée depuis le départ — une pile
   * dépliée au-dessus d'elle la fait descendre ; retranché du décalage pour qu'elle reste sous le doigt.
   */
  readonly drift: number;
  readonly intent: DragIntent;
};
type Box = { readonly y: number; readonly height: number };
/** B08 : ordre affiché juste après une dépose, valable pour les entrées lues avant elle. */
type OrderOverride = { readonly entries: readonly MovementCatalogueEntry[]; readonly pileKey: string; readonly ids: readonly string[] };

/** D-508 (Figma `10124:21979`) : carte et feuilles de pile de 72. [Avant : 80 — remplacé.] */
const CARD_HEIGHT = 72;
/** Écart entre les cartes d'une pile déployée (Figma `10579:21580` : 4). */
const MEMBER_GAP = spacing[4];
/** Écart entre deux entrées du Catalogue, sous l'épaisseur d'une pile (Figma : 12). */
const ITEM_GAP = spacing[12];
/** Débord de l'épaisseur d'une pile condensée, par feuille (Figma : 6 puis 12) ; retrait 8 puis 16. */
const LEAF_STEP = 6;
const LEAF_INSET = spacing[8];
/** Familles, règle E5 du 28/10/2026 : fenêtre d'annulation des changements d'appartenance. */
const FAMILY_NOTICE_MS = 3000;
/**
 * Recette du Catalogue connecté, 15/11/2026 (Hermann : « Mouvement archivé […] réduire la durée à 2.5 secondes ») :
 * durée d’affichage du message « Mouvement archivé ». [Avant : durée par défaut du message temporaire, 5 s — remplacé.]
 */
const ARCHIVE_NOTICE_MS = 2500;
/** Recette du 28/10 : zone de touche du filet élargie vers la carte (une carte s'ouvrait par mégarde). */
const COLLAPSE_HIT_EXTRA = 12;
/** Recette du 28/10 : arrêt sur une famille repliée avant qu'elle se déplie (valeur technique, non spécifiée). */
const EXPAND_DWELL_MS = 500;
/** d-nonreg (06/11/2026) : calme après le relâchement — écriture, relecture et retour des cartes (valeur technique). */
const DROP_SETTLE_MS = 900;
/**
 * Recette iPhone du 06/11/2026 (t-glisser, Hermann : « Cela ne doit arriver que lorsqu'on arrête consciemment la carte au
 * dessus d'une autre, pas seulement quand on passe dessus. » ; décision validée : « ok, on testera ce que ça donne ») : le
 * filet de placement dans une famille (C1, C2) et le décalage de la carte visée n'apparaissent que si la carte portée reste
 * immobile environ 0,4 s au-dessus d'une autre. Passer dessus sans s'arrêter ne déclenche rien ; le relâchement n'applique
 * que la place annoncée. [Avant : filet et décalage dès le survol — remplacé.]
 * [Recette iPhone du 07/11/2026 (y-pile, Hermann : « quand la pile est ouverte, les cartes ne se déplacent à l'intérieur de
 * la pile que lorsqu'on s'arrête dessus. On ne retrouve plus le déplacement fluide des cartes […] à l'intérieur de la
 * famille. ») : l'arrêt ne vaut plus que pour former une famille sur une carte sans famille (C1) ; dans une pile ouverte
 * (C2), la place s'ouvre au passage, comme au réordonnancement (A) — remplacé pour C2.]
 */
export const PLACE_DWELL_MS = 400;
/** t-glisser : tremblement du doigt toléré pendant l'arrêt (valeur technique, non spécifiée). */
const PLACE_DWELL_TOLERANCE = 6;

export function MovementCatalogueList({
  reloadToken,
  query,
  filters,
  onOpenMovement,
  onCreateVariant,
  selection,
  topInset,
  bottomInset = 0,
  counter,
  onSummaryChange,
  newMovementIds,
  scrollTarget = null,
  onScrollTargetHandled,
  onlyIds,
  excludedIds,
  readOnly = false,
  fromMemory = false,
  pressFeedback = false,
  dimensionData,
  known,
}: {
  /**
   * Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
   * je pensais que c'était réglé. ») : entrées, catégories et zones déjà lues par l'écran hôte (segment Mouvements du Catalogue), pour
   * un premier rendu complet même quand la mémoire a été périmée par une écriture (bascule Liste ↔ Grille). Absent : comportement
   * d'avant.
   */
  readonly known?: KnownMovementCatalogue;
  /**
   * D-722 (Hermann, 27/12/2026) : valeurs Spécialité, Famille gestuelle et Matériel des Mouvements, pour les filtres de ces dimensions.
   * Absent : aucune valeur (comportement d'avant).
   */
  readonly dimensionData?: MovementDimensionData;
  /**
   * Décision de Hermann du 27/12/2026 (« Veux-tu que, lorsque le catalogue des Mouvements est déjà en mémoire, la liste s'affiche
   * immédiatement sans écran vide, sans roue de chargement et sans fondu d'arrivée ? » — « Oui ») : segment Mouvements du
   * Catalogue — entrées, catégories et zones déjà en mémoire rendues dès le premier rendu, sans roue ni fondu d'apparition de la
   * liste. Absent (sélection, Bibliothèques) : comportement d'avant.
   */
  readonly fromMemory?: boolean;
  /**
   * D-726 (Hermann, 29/12/2026 : « Lorsque j'appuie sur une fiche mouvement du catalogue (mode liste ou carrousel) j'aimerais une
   * animation standard qui marque l'appui sur la carte ») : segment Mouvements du Catalogue — animation d'appui « Carte » partagée
   * (`useCardPress`) sur chaque carte. Absent (sélection, Bibliothèques) : aucune animation, comme avant.
   */
  readonly pressFeedback?: boolean;
  /**
   * Recette du 04/12/2026 (cf2-modifier-mvts) : Mouvements figés en tête par l'écran hôte (sélection d'un format en modification, D-572),
   * retirés de la liste qui défile dessous (`withoutPinned`). Absent : liste inchangée.
   */
  readonly excludedIds?: ReadonlySet<string>;
  /**
   * Bibliothèques personnelles (12/11/2026, Figma « Ma bibliothèque » 12210:26150) : liste restreinte à ces Mouvements
   * (membres d'une Bibliothèque), mêmes cartes, piles, recherche et filtres. Absent : tout le Catalogue.
   */
  readonly onlyIds?: ReadonlySet<string>;
  /**
   * Bibliothèques personnelles : consultation seule — le toucher ouvre la fiche, sans actions glissées, appui long,
   * réordonnancement ni badge « New ».
   */
  readonly readOnly?: boolean;
  readonly reloadToken: number;
  /**
   * D-510 (Hermann, 06/11/2026) : fiches créées depuis la dernière sortie du catalogue des mouvements, badge « New »
   * (`newMovementMarks`, en mémoire, non persisté). Absent hors de l'onglet Mouvements du catalogue (règle 9).
   */
  readonly newMovementIds?: ReadonlySet<string>;
  /**
   * D-510, règle 8 : dernière fiche créée vers laquelle la liste se positionne au retour (sa pile si elle est repliée, sans la
   * déployer). Une fiche exclue par les filtres ou la recherche n'est pas rendue visible : la cible est alors abandonnée.
   */
  readonly scrollTarget?: string | null;
  /** D-510 : la cible a été atteinte (ou n'est pas affichée). */
  readonly onScrollTargetHandled?: (id: string) => void;
  /** Contre-recette n° 2 du 30/10 : réserve en tête de liste quand la liste défile sous la zone de contexte. */
  readonly topInset?: number;
  /** D-595 complément (Hermann, 24/11/2026, choix « Liste sous la barre ») : réserve sous la dernière carte quand la liste défile sous la barre de navigation. */
  readonly bottomInset?: number;
  /** PRE-9 CAT.1 (CE-CAT-CTX-01) : compteur actif de la zone de contexte ; absent : aucun. */
  readonly counter?: MovementCounter | null;
  /** PRE-9 CAT.1 : compteurs de la liste affichée (`null` tant qu’elle n’est pas prête). */
  readonly onSummaryChange?: (summary: MovementCatalogueSummary | null) => void;
  /** Recherche saisie dans la zone de contexte du Catalogue (D02). */
  readonly query: string;
  readonly filters: MovementCatalogueFilters;
  readonly onOpenMovement: (movementId: string) => void;
  readonly onCreateVariant: (originId: string, placement: VariantPlacement) => void;
  /**
   * PRE-9 A.2 (ARB-22a : « La sélection des Mouvements réutilise le parcours existant du
   * Catalogue ») — même liste, mêmes piles, même recherche et mêmes filtres, en mode sélection pour
   * une Séance : Mouvements actifs seulement, quel que soit le filtre d'état (Q6 : un Mouvement
   * archivé n'est jamais proposé pour créer un Exercice) ; le toucher d'une carte la coche ou la
   * décoche (une pile repliée se déplie d'abord) ; ni actions glissées, ni réordonnancement, ni
   * fiche ouverte. `bottomInset` : réserve sous la liste (zone d'action de l'écran hôte).
   */
  readonly selection?: {
    readonly selectedIds: ReadonlySet<string>;
    /** Contre-recette du 30/10 (Hermann) : Mouvements déjà présents dans la Séance, marqués « Dans la séance ». */
    readonly inSessionIds?: ReadonlySet<string>;
    readonly onToggle: (movement: MovementCatalogueEntry["movement"]) => void;
    readonly bottomInset: number;
    /**
     * Rendu du choix : case (`CHOICE`, D-508, Séance) ou carte sélectionnée (`HIGHLIGHT`, Bibliothèques personnelles,
     * Figma 12206:26333 : fond #EAEAFF, contour 1,5 bleu Kodjo, sans case). Absent : `CHOICE`.
     */
    readonly appearance?: "CHOICE" | "HIGHLIGHT" | "SELECTED_MOVEMENT";
    /**
     * Recette iPhone du 04/12/2026 (cf2-modifier-mvts, Hermann : « La carte des mouvements sélectionnés est au bon format, la
     * carte des mouvements du catalogue est à un ancien format (uniquement pour les format, c'est ok pour l'exercice libre) » ;
     * « Cliquer sur la photo doit faire apparaître la fiche du mouvement ») : avec `SELECTED_MOVEMENT`, chaque carte de la liste
     * est la carte partagée « Mouvement sélectionné » (`SelectedMovementCard`, celle des mouvements figés, du catalogue d'un
     * format et de l'exercice libre) ; le toucher de sa photo appelle `onPhotoPress` (Fiche du mouvement), le reste de la carte
     * garde son comportement (cocher, ou déplier une pile repliée).
     */
    readonly onPhotoPress?: (movementId: string) => void;
  };
}) {
  const { state, reload, catalogue, labelsOf } = useShownMovementCatalogue(reloadToken, fromMemory, known);
  // Décision du 27/12/2026 : liste montée directement prête (catalogue en mémoire) — ni fondu ni montée d'apparition.
  const [readyAtMount] = useState(() => state.status === "ready");
  // PRE-9 A.2 (Q6) : en sélection, le filtre d'état est ramené à « Actifs » (défaut, Q2).
  const selecting = selection !== undefined;
  // Recette du 04/12/2026 (cf2-modifier-mvts) : cartes « Mouvement sélectionné » (format) — feuilles et filet des piles à leur hauteur.
  const selectedMovementCards = selection?.appearance === "SELECTED_MOVEMENT";
  const cardHeight = selectedMovementCards ? SELECTED_MOVEMENT_CARD_HEIGHT : CARD_HEIGHT;
  const shownFilters = useMemo(
    () => (!selecting ? filters : { ...filters, statuses: new Set<MovementStatusFilter>() }),
    [filters, selecting],
  );
  const reduceMotion = useReduceMotion();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [variantFor, setVariantFor] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const [reorderFailed, setReorderFailed] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [override, setOverride] = useState<OrderOverride | null>(null);
  const [memberStep, setMemberStep] = useState(CARD_HEIGHT + MEMBER_GAP);
  /**
   * Recette iPhone du 06/11/2026 au soir (d-nonreg : « Ouvrir une pile, déplacer un mouvement : il disparaît, ou se
   * repositionne mal » ; t-glisser : « Lorsqu'on arrête la carte sur une famille, celle-ci s'ouvre avec un gros soubresaut »).
   * Les glissements de pile et révélations ajoutés le 06/11 (t-catalogue, 8a5befaf) jouaient aussi pendant le geste et à la
   * dépose : la carte portée repartait sous la carte du dessus (sortie de pile) et les membres glissaient pendant que la
   * carte suivait le doigt. Ces animations ne jouent plus pendant le geste ni pendant `DROP_SETTLE_MS` après le relâchement
   * (relecture du Catalogue comprise) — comportement du 28/10 (FAM) ; elles restent pour le repli / dépli à la main.
   */
  const [dropSettling, setDropSettling] = useState(false);
  const dropSettleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (dropSettleTimer.current !== null) clearTimeout(dropSettleTimer.current);
    },
    [],
  );
  const gestureQuiet = drag !== null || dropSettling;
  const [familyFailed, setFamilyFailed] = useState(false);
  // Familles : place mesurée des entrées (repère de la liste) et des membres (repère de leur pile).
  const itemBoxes = useRef(new Map<string, Box>());
  const memberBoxes = useRef(new Map<string, Box>());
  // Copie de la carte portée pour les gestionnaires de mise en page (mise à jour après chaque rendu).
  const dragRef = useRef<Drag | null>(null);
  // D-510, règle 8 : défilement vers la fiche nouvelle, en attente de la mesure de son entrée.
  const onItemMeasured = useRef<(() => void) | null>(null);
  /**
   * Décisions de Hermann du 27/12/2026 (« Il est plus important que le défilement et que l'affichage du catalogue soit fluide. » ;
   * « Le glisse est déposé doit être fluide aussi » ; « Et je ne suis pas d'accord pour que tu changes le comportement sans me
   * dire ») : seules les cartes proches de la zone visible sont montées (`cardWindow.ts`) ; entrées, piles, filets, cadres animés
   * et mesures restent ceux d'avant. Classe D.
   */
  const [cardWindow] = useState(() => new CardWindow());
  // Décalage du défilement au départ d'un glisser : la fenêtre suit le défilement automatique (`onAutoScrolled`).
  const dragScrollBase = useRef(0);
  const recordItemBox = useCallback((key: string, event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    itemBoxes.current.set(key, { y, height });
    cardWindow.setBox(key, y, height);
    onItemMeasured.current?.();
    // FAM-05 : la place de la carte portée a changé (pile dépliée au-dessus) — elle reste sous le doigt.
    const current = dragRef.current;
    if (current === null || current.origin === null) return;
    const top = liftedTopIn(current, itemBoxes.current, memberBoxes.current);
    if (top === undefined) return;
    setDrag((latest) => (latest === null || latest.origin === null || latest.id !== current.id ? latest : { ...latest, drift: top - latest.origin.top }));
  }, [cardWindow]);
  const recordMemberBox = useCallback((id: string, event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    memberBoxes.current.set(id, { y, height });
  }, []);

  // Recette A/B du 27/10 (remarque 4) : au retour dans le Catalogue (`reloadToken`), aucune carte
  // ne reste ouverte ni aucun choix de Niveau déployé ; filtres, recherche et piles dépliées restent.
  const [seenReloadToken, setSeenReloadToken] = useState(reloadToken);
  if (seenReloadToken !== reloadToken) {
    setSeenReloadToken(reloadToken);
    setRevealedId(null);
    setVariantFor(null);
  }
  const lastTouchY = useRef(0);
  // Défilement automatique pendant le geste : celui de la Composition (PRE-6 story 7.4, recetté),
  // partagé. La carte portée suit le défilement par une valeur animée, sans redessiner la liste.
  const scrollRef = useRef<ScrollView>(null);
  const viewportRef = useRef<View>(null);
  const autoScroll = useDragAutoScroll({
    scrollTo: (offset) => scrollRef.current?.scrollTo({ y: offset, animated: false }),
    measure: (callback) => viewportRef.current?.measureInWindow((_x, top, _width, height) => callback(top, height)),
  });
  const [scrollFollow] = useState(() => new Animated.Value(0));
  // Recette du 05/11/2026 au soir (m-carte, Hermann : « Régression : déplacer un mouvement dans le catalogue, le mouvement suit le
  // doigt mais n’est pas fluide ») : la carte portée suit aussi le doigt par une valeur animée, hors rendu ; la liste n'est
  // redessinée que si la décision du geste (place visée, famille survolée) ou la place de la carte portée change — comme pour le
  // défilement (f3-01).
  const [fingerFollow] = useState(() => new Animated.Value(0));
  const liftedFollower = useMemo(() => Animated.add(scrollFollow, fingerFollow), [scrollFollow, fingerFollow]);
  const gesture = useRef({ dy: 0 });
  const scrollDelta = useRef(0);
  const scrollLatest = useRef<((delta: number) => void) | null>(null);
  // Famille repliée survolée par la carte portée, et son dépliage différé.
  const expandHover = useRef<{ key: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  // t-glisser (06/11/2026) : place visée (C1, C2) en attente d'un arrêt de `PLACE_DWELL_MS`, et position de la carte portée
  // (déplacement total depuis le départ, doigt et défilement) au début de l'arrêt.
  const placeDwell = useRef<{ key: string; total: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const clearPlaceDwell = () => {
    if (placeDwell.current !== null) clearTimeout(placeDwell.current.timer);
    placeDwell.current = null;
  };
  useEffect(
    () => () => {
      if (placeDwell.current !== null) clearTimeout(placeDwell.current.timer);
    },
    [],
  );

  // Règle « Performance des listes » (Hermann, 27/12/2026, règle 13) : recherche et filtres appliqués une fois par saisie — la même
  // dérivation sert la liste et « Tous (N) » quand elle est identique (tout le Catalogue, sans catégorie choisie). [Dérivation
  // refaite pour le compteur à chaque saisie — remplacé. Classe D, résultats identiques.]
  const shownItems = useMemo(() => {
    if (state.status !== "ready") return [];
    const source = onlyIds === undefined ? state.entries : state.entries.filter((entry) => onlyIds.has(entry.movement.id));
    return visibleMovementItems(source, query, shownFilters, dimensionData);
  }, [state, query, shownFilters, onlyIds, dimensionData]);
  const items = useMemo(() => {
    if (state.status !== "ready") return [];
    // PRE-9 CAT.1 : le compteur actif (« familles » / « mouvements ») se cumule à la recherche et aux filtres.
    const shown = shownItems;
    const visible = applyMovementCounter(excludedIds === undefined ? shown : withoutPinned(shown, excludedIds), counter ?? null);
    if (override === null || override.entries !== state.entries) return visible;
    return visible.map((item): MovementCatalogueItem => {
      if (item.kind !== "PILE" || item.key !== override.pileKey) return item;
      const byId = new Map(item.members.map((member) => [member.movement.id, member]));
      const members = override.ids.map((id) => byId.get(id)).filter((member) => member !== undefined);
      return members.length === item.members.length ? { ...item, members } : item;
    });
  }, [state, shownItems, override, counter, excludedIds]);

  // Recette iPhone CAT.1 du 30/10/2026 (Hermann, cat-bascule : « appuyer sur mouvements déplie toutes
  // les listes affichées ») : à l'activation du compteur « mouvements », toutes les piles affichées se
  // déplient ; à sa désactivation (ou au passage à « familles »), l'état de dépliage d'avant revient
  // (choix minimal, non spécifié). Ajusté pendant le rendu : aucune image intermédiaire repliée.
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
  // Recette iPhone CAT.1 du 30/10/2026, constat a) (Hermann : « les piles où se trouvent un ou des
  // mouvements déjà utilisés doivent être dépliées si le ou les mouvements ne sont pas visibles ») :
  // en sélection, à la première lecture du Catalogue, une pile dont un membre masqué est déjà dans la
  // Séance s'ouvre dépliée. Les gestes de l'utilisateur ne sont plus surchargés ensuite.
  const inSessionIds = selection?.inSessionIds;
  const [inSessionUnfolded, setInSessionUnfolded] = useState(false);
  if (!inSessionUnfolded && state.status === "ready" && inSessionIds !== undefined) {
    setInSessionUnfolded(true);
    const hiding = pilesHidingIds(items, inSessionIds);
    if (hiding.length > 0) setExpanded((current) => new Set([...current, ...hiding]));
  }

  // PRE-9 CAT.1 (CE-CAT-CTX-01) : compteurs dérivés de la liste courante elle-même (familles affichées,
  // Mouvements des piles repliées compris, cartes affichées). Remontés à l’écran hôte (zone de contexte).
  const all = useMemo(() => {
    if (state.status !== "ready") return 0;
    if (onlyIds === undefined && shownFilters.categoryIds.size === 0) {
      return shownItems.reduce((total, item) => total + (item.kind === "PILE" ? item.members.length : 1), 0);
    }
    return allMovementsCount(state.entries, query, shownFilters, dimensionData);
  }, [state, query, shownFilters, onlyIds, shownItems, dimensionData]);
  const summary = useMemo(() => ({ ...movementCatalogueSummary(items, expanded), all }), [items, expanded, all]);
  const ready = state.status === "ready";
  // Décision du 27/12/2026 (affichage immédiat) : compteurs remontés à la zone de contexte avant que l'image ne soit affichée.
  // [`useEffect` — remplacé : choix technique, même valeur.]
  useLayoutEffect(() => {
    onSummaryChange?.(ready ? summary : null);
  }, [onSummaryChange, ready, summary]);
  // D-510, règle 8 : au retour après une création, la liste se positionne sur la fiche nouvelle, ou sur sa pile repliée
  // (carte de tête), sans la déployer ; tri, filtres et piles inchangés. La position vient de la mise en page mesurée de
  // l'entrée (`itemBoxes`) et, dans une pile dépliée, de la carte (`memberBoxes`, repère de la pile).
  const scrollTargetItem =
    scrollTarget === null || state.status !== "ready"
      ? null
      : (items.find((item) =>
          item.kind === "SINGLE" ? item.entry.movement.id === scrollTarget : item.members.some((member) => member.movement.id === scrollTarget),
        ) ?? null);
  const pendingScroll = useRef<{ readonly id: string; readonly itemKey: string } | null>(null);
  const scrollToPending = useCallback(() => {
    const pending = pendingScroll.current;
    if (pending === null) return;
    const box = itemBoxes.current.get(pending.itemKey);
    if (box === undefined) return;
    const member = expanded.has(pending.itemKey) ? memberBoxes.current.get(pending.id) : undefined;
    pendingScroll.current = null;
    scrollRef.current?.scrollTo({ y: Math.max(0, box.y + (member?.y ?? 0) - spacing[12]), animated: !reduceMotion });
    onScrollTargetHandled?.(pending.id);
  }, [expanded, onScrollTargetHandled, reduceMotion]);
  useEffect(() => {
    if (scrollTarget === null || state.status !== "ready") return;
    if (scrollTargetItem === null) {
      // Règle 7 : fiche exclue par un filtre actif ou par la recherche — elle ne s'affiche pas, aucun défilement.
      if (state.entries.some((entry) => entry.movement.id === scrollTarget)) onScrollTargetHandled?.(scrollTarget);
      return;
    }
    pendingScroll.current = { id: scrollTarget, itemKey: scrollTargetItem.key };
    scrollToPending();
  }, [scrollTarget, scrollTargetItem, state, onScrollTargetHandled, scrollToPending]);
  useEffect(() => {
    onItemMeasured.current = scrollToPending;
  }, [scrollToPending]);

  // Recette iPhone du 06/11/2026 (t-catalogue, Hermann : « Afficher la liste des mouvements de manière progressive (la c'est
  // une apparition brute) ») : à son apparition, la liste entre en fondu avec une courte montée (durée et courbe de fondu
  // du projet, `MOTION_FADE_DURATION_MS`) ; immédiate sous « Réduire les animations ». [Avant : apparition d'un coup — remplacé.]
  // Décision de Hermann du 27/12/2026 (« sans fondu d'arrivée » quand le catalogue est déjà en mémoire — « Oui ») : liste montée
  // directement prête, affichée aussitôt ; après une vraie lecture, fondu inchangé.
  const [listAppear] = useState(() => new Animated.Value(readyAtMount ? 1 : 0));
  useEffect(() => {
    if (!ready) return;
    if (readyAtMount) {
      traceLatency("Mouvements : liste rendue depuis la mémoire, sans fondu d'apparition");
      return;
    }
    traceLatency("Mouvements : liste rendue, début du fondu d'apparition");
    if (reduceMotion) {
      listAppear.setValue(1);
      return;
    }
    const animation = Animated.timing(listAppear, {
      toValue: 1,
      duration: MOTION_FADE_DURATION_MS,
      easing: MOTION_FADE_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [listAppear, ready, readyAtMount, reduceMotion]);
  const listAppearStyle = useMemo(
    () => ({
      opacity: listAppear,
      transform: [{ translateY: listAppear.interpolate({ inputRange: [0, 1], outputRange: [LIST_APPEAR_RISE, 0] }) }],
    }),
    [listAppear],
  );

  const entryById = useMemo(
    () => new Map(state.status === "ready" ? state.entries.map((entry) => [entry.movement.id, entry]) : []),
    [state],
  );
  // Fenêtre de rendu (27/12/2026) : les affiches des vidéos restent préparées pour toute la liste, comme lorsque toutes les
  // cartes affichées étaient montées (mêmes cartes, dans l'ordre de la liste ; même file limitée à deux générations, même
  // cache) — une carte qui entre dans la fenêtre affiche la sienne sans attente.
  const resolveCardUri = useMediaUriResolver();
  useEffect(() => {
    for (const item of items) {
      const shown = item.kind === "SINGLE" ? [item.entry] : expanded.has(item.key) ? item.members : item.members.slice(0, 1);
      for (const { movement } of shown) {
        const first = firstMediaPreviewSource(movement.media);
        if (first?.isVideo === true) void loadCatalogueVideoCover(resolveCardUri(first.uri));
      }
    }
  }, [items, expanded, resolveCardUri]);
  const groupSizes = useMemo(() => {
    const sizes = new Map<string, number>();
    if (state.status === "ready") {
      // Décision de Hermann du 03/11/2026 : seuls les membres actifs comptent — le seul actif d'une
      // famille dont les autres sont archivés (D4) est libre.
      for (const entry of state.entries) {
        const groupId = entry.movement.levelGroup?.groupId;
        if (groupId && !entry.archived) sizes.set(groupId, (sizes.get(groupId) ?? 0) + 1);
      }
    }
    return sizes;
  }, [state]);
  /** C1 : sans famille dans les données (un groupe réduit à ce seul Mouvement compte comme libre). */
  const isFree = (entry: MovementCatalogueEntry) =>
    entry.movement.levelGroup === null || (groupSizes.get(entry.movement.levelGroup.groupId) ?? 0) <= 1;

  const run = useCallback(
    (action: () => Promise<MovementLifecycleResult>, onDone: () => void, refusalKind: Refusal["kind"]) => {
      setRevealedId(null);
      setVariantFor(null);
      setActionFailed(false);
      action().then(
        (result) => {
          if (result.status === "DONE") onDone();
          else if (result.status === "REFERENCED") setRefusal({ kind: refusalKind, exerciseCount: result.exerciseCount });
          reload();
        },
        (error: unknown) => {
          console.error("L'action sur le mouvement a échoué.", error);
          setActionFailed(true);
          reload();
        },
      );
    },
    [reload],
  );

  const archive = useCallback(
    (movementId: string) => {
      if (!catalogue) return;
      const proceed = () =>
        run(
          () => catalogue.archive(movementId),
          () => setNotice({ message: t.archived, durationMs: ARCHIVE_NOTICE_MS, undo: () => run(() => catalogue.restore(movementId), () => undefined, "ARCHIVE") }),
          "ARCHIVE",
        );
      // Bibliothèques personnelles (décision de Hermann du 12/11/2026 : « avant de le supprimer on l'archive, donc il faut
      // l'annoncer pendant l'archive ») : un Mouvement membre d'une Bibliothèque personnelle est annoncé avant d'être
      // archivé ; il reste membre, mais n'y apparaît plus tant qu'il est archivé. Registre indisponible : archivage direct.
      void (async () => {
        let titles: readonly string[] = [];
        try {
          titles = await personalLibraryTitlesContaining(movementId);
        } catch {
          titles = [];
        }
        if (titles.length === 0) {
          proceed();
          return;
        }
        const names = titles.map((title) => fillTemplate(tLibraries.libraryName, { title })).join(", ");
        Alert.alert(
          tLibraries.archiveTitle,
          fillTemplate(pluralOf(titles.length, { one: tLibraries.archiveMessageSingular, other: tLibraries.archiveMessagePlural }), { names }),
          [
            { text: tLibraries.cancel, style: "cancel" },
            { text: tLibraries.archive, onPress: proceed },
          ],
        );
      })();
    },
    [catalogue, run],
  );

  const restore = useCallback(
    (movementId: string) => {
      if (!catalogue) return;
      run(
        () => catalogue.restore(movementId),
        () => setNotice({ message: t.restored, undo: () => run(() => catalogue.archive(movementId), () => undefined, "ARCHIVE") }),
        "ARCHIVE",
      );
    },
    [catalogue, run],
  );

  /**
   * Décision de Hermann du 13/11/2026 (suppression d'un Mouvement importé) : « l'interdire, garder l'archivage, et s'en
   * défaire en désinstallant la bibliothèque ». Un Mouvement importé n'ouvre pas la confirmation de suppression : une
   * alerte l'explique. Registre indisponible : la confirmation habituelle s'ouvre, le service refuse de toute façon.
   */
  const requestDelete = (movementId: string) => {
    void (async () => {
      const libraries = await importedLibrariesOf(movementId);
      if (libraries === null) {
        setDeleteCandidate(movementId);
        return;
      }
      const names = libraries.map((title) => fillTemplate(tLibraries.libraryName, { title })).join(", ");
      const origin =
        libraries.length === 0
          ? tLibraries.originUnknown
          : fillTemplate(pluralOf(libraries.length, { one: tLibraries.originSingular, other: tLibraries.originPlural }), { names });
      Alert.alert(
        tLibraries.deleteImpossibleTitle,
        fillTemplate(tLibraries.deleteImpossibleMessage, { origin }),
        [{ text: tLibraries.ok }],
      );
    })();
  };

  const confirmDelete = useCallback(() => {
    const movementId = deleteCandidate;
    setDeleteCandidate(null);
    if (!catalogue || movementId === null) return;
    // Suppression définitive : confirmation préalable, aucune annulation ensuite (Q8).
    run(() => catalogue.deleteArchived(movementId), () => setNotice(null), "DELETE");
  }, [catalogue, deleteCandidate, run]);

  /** B08 : écrit le nouvel ordre affiché d'une pile ; les membres masqués gardent leur place. */
  const commitOrder = (pileKey: string, shownDescending: readonly string[]) => {
    if (!catalogue || state.status !== "ready") return;
    const familyAscending = state.entries
      .filter((entry) => entry.movement.levelGroup?.groupId === pileKey && familyPositionOf(entry) !== null)
      .sort((left, right) => (familyPositionOf(left)?.rank ?? 0) - (familyPositionOf(right)?.rank ?? 0))
      .map((entry) => entry.movement.id);
    setReorderFailed(false);
    setOverride({ entries: state.entries, pileKey, ids: shownDescending });
    catalogue.reorderFamily(pileKey, reorderedFamilyIds(familyAscending, shownDescending)).then(
      (done) => {
        if (!done) {
          setOverride(null);
          setReorderFailed(true);
        }
        reload();
      },
      (error: unknown) => {
        console.error("L'ordre des niveaux n'a pas pu être enregistré.", error);
        setOverride(null);
        setReorderFailed(true);
        reload();
      },
    );
  };

  /** Familles : cartes affichées et leur place, lues au moment du geste (gestionnaires seulement). */
  const slotsNow = (): readonly DragSlot[] => {
    const slots: DragSlot[] = [];
    for (const item of items) {
      const box = itemBoxes.current.get(item.key);
      if (!box) continue;
      if (item.kind === "SINGLE") {
        const entry = item.entry;
        // Toute carte isolée active reçoit un Mouvement libre : sans famille, création (C1) ; singleton subi
        // (membre restant après archivage) ou famille masquée par un filtre, entrée dans son groupe (C2, D4).
        slots.push({ id: entry.movement.id, familyKey: null, collapsedKey: null, joinable: !entry.archived, top: box.y, height: box.height - ITEM_GAP });
      } else if (!expanded.has(item.key)) {
        slots.push({ id: item.members[0]!.movement.id, familyKey: null, collapsedKey: item.key, joinable: false, top: box.y, height: CARD_HEIGHT });
      } else {
        item.members.forEach((member, index) => {
          const own = memberBoxes.current.get(member.movement.id);
          if (!own) return;
          const gap = index > 0 ? MEMBER_GAP : 0;
          slots.push({ id: member.movement.id, familyKey: item.key, collapsedKey: null, joinable: !member.archived, top: box.y + own.y + gap, height: own.height - gap });
        });
      }
    }
    return slots;
  };

  const startDrag = (id: string, pileKey: string | null, ids: readonly string[], from: number) => {
    setRevealedId(null);
    setVariantFor(null);
    // Le déplacement du doigt est relu au premier mouvement (`moveDrag`).
    fingerFollow.setValue(0);
    setDrag({ id, pileKey, ids, from, origin: null, dy: 0, drift: 0, intent: { kind: "NONE" } });
  };

  const liftedTop = (current: Drag) => liftedTopIn(current, itemBoxes.current, memberBoxes.current);

  /** Départ du geste : doigt au toucher initial, centre et haut de la carte portée dans le repère de la liste. */
  const originOf = (current: Drag, slots: readonly DragSlot[]) => {
    const slot = slots.find((candidate) => candidate.id === current.id);
    const pile = current.pileKey !== null ? itemBoxes.current.get(current.pileKey) : undefined;
    const center = slot ? slot.top + slot.height / 2 : (pile?.y ?? 0) + CARD_HEIGHT / 2;
    return { y: lastTouchY.current, center, top: liftedTop(current) ?? 0 };
  };

  /** Ce que ferait le relâchement, carte portée décalée de `total` (doigt et défilement) depuis le départ. */
  const intentAt = (current: Drag, origin: NonNullable<Drag["origin"]>, slots: readonly DragSlot[], total: number): DragIntent => {
    const entry = entryById.get(current.id);
    return dragIntent({
      slots,
      draggedId: current.id,
      familyKey: current.pileKey,
      centerY: origin.center + total,
      reorderTo: Math.max(0, Math.min(current.ids.length - 1, current.from + Math.round(total / memberStep))),
      free: current.pileKey === null && entry !== undefined && isFree(entry),
    });
  };

  /** C5, recette du 28/10 : une famille repliée ne se déplie que si la carte portée s'arrête dessus. */
  const hoverFamily = (hovered: string | null, restart: boolean) => {
    if (hovered === expandHover.current?.key && !restart) return;
    if (expandHover.current !== null) clearTimeout(expandHover.current.timer);
    expandHover.current =
      hovered === null
        ? null
        : {
            key: hovered,
            timer: setTimeout(() => {
              expandHover.current = null;
              setExpanded((current) => (current.has(hovered) ? current : new Set(current).add(hovered)));
            }, EXPAND_DWELL_MS),
          };
  };

  /**
   * t-glisser (06/11/2026) : décision du geste annoncée. Une pose sur une carte (`PLACE`) n'est annoncée — filet, décalage,
   * niveaux provisoires — qu'après un arrêt de `PLACE_DWELL_MS` sur la même place ; tout déplacement au-delà de la
   * tolérance relance l'attente. Une place déjà annoncée le reste tant que la carte ne la quitte pas. Les autres décisions
   * (réordonnancement dans le filet, sortie, approche d'une famille repliée) restent immédiates.
   * y-pile (07/11/2026) : l'entrée dans une pile ouverte (C2, `familyKey` non nul) est elle aussi immédiate — les membres
   * s'écartent au passage, comme au réordonnancement ; l'arrêt reste exigé pour former une famille (C1).
   */
  const announcedIntent = (current: Drag, raw: DragIntent, total: number): DragIntent => {
    if (raw.kind !== "PLACE" || raw.familyKey !== null || sameIntent(raw, current.intent)) {
      clearPlaceDwell();
      return raw;
    }
    const key = JSON.stringify(raw);
    const pending = placeDwell.current;
    if (pending === null || pending.key !== key || Math.abs(total - pending.total) > PLACE_DWELL_TOLERANCE) {
      clearPlaceDwell();
      const draggedId = current.id;
      placeDwell.current = {
        key,
        total,
        timer: setTimeout(() => {
          placeDwell.current = null;
          setDrag((latest) => (latest === null || latest.id !== draggedId ? latest : { ...latest, intent: raw }));
        }, PLACE_DWELL_MS),
      };
    }
    return { kind: "NONE" };
  };

  const moveDrag = (pageY: number) => {
    if (drag === null) return;
    const slots = slotsNow();
    if (drag.origin === null) {
      // Premier déplacement : départ du défilement automatique, que la carte portée suit.
      autoScroll.begin();
      autoScroll.attach((delta) => scrollLatest.current?.(delta));
      scrollFollow.setValue(0);
      dragScrollBase.current = cardWindow.currentOffset();
    }
    const origin = drag.origin ?? originOf(drag, slots);
    const dy = pageY - origin.y;
    scrollDelta.current = autoScroll.track(pageY);
    const top = liftedTop(drag);
    const drift = top === undefined ? drag.drift : top - origin.top;
    const total = dy + scrollDelta.current;
    const raw = intentAt(drag, origin, slots, total);
    hoverFamily(raw.kind === "EXPAND" ? raw.familyKey : null, false);
    const intent = announcedIntent(drag, raw, total);
    gesture.current.dy = dy;
    fingerFollow.setValue(dy - drift);
    if (drag.origin === null || drift !== drag.drift || !sameIntent(intent, drag.intent)) setDrag({ ...drag, origin, dy, drift, intent });
  };

  /**
   * Défilement automatique, à chaque image : la carte portée suit par sa valeur animée ; la liste
   * n'est redessinée que si la décision du geste change. Défiler n'est pas s'arrêter : le dépliage
   * d'une famille survolée attend la fin du défilement (recette du 28/10, f3-01).
   */
  const onAutoScrolled = (delta: number) => {
    scrollDelta.current = delta;
    scrollFollow.setValue(delta);
    // Fenêtre de rendu : les cartes vers lesquelles la liste défile sont montées avant d'apparaître (aucun état de l'écran écrit).
    cardWindow.setOffset(dragScrollBase.current + delta);
    if (drag === null || drag.origin === null) return;
    const total = gesture.current.dy + delta;
    const raw = intentAt(drag, drag.origin, slotsNow(), total);
    hoverFamily(raw.kind === "EXPAND" ? raw.familyKey : null, true);
    // t-glisser : défiler n'est pas s'arrêter — la position change à chaque image, l'attente d'une pose repart.
    const intent = announcedIntent(drag, raw, total);
    if (!sameIntent(intent, drag.intent)) setDrag({ ...drag, intent });
  };

  useEffect(() => {
    scrollLatest.current = onAutoScrolled;
    dragRef.current = drag;
  });
  // FAM-05 : la place de la carte portée a changé (pile dépliée au-dessus) — la valeur animée la garde sous le doigt.
  const liftedDrift = drag === null || drag.origin === null ? null : drag.drift;
  useLayoutEffect(() => {
    if (liftedDrift !== null) fingerFollow.setValue(gesture.current.dy - liftedDrift);
  }, [fingerFollow, liftedDrift]);

  const stopDrag = () => {
    setDrag(null);
    if (dropSettleTimer.current !== null) clearTimeout(dropSettleTimer.current);
    setDropSettling(true);
    dropSettleTimer.current = setTimeout(() => {
      dropSettleTimer.current = null;
      setDropSettling(false);
    }, DROP_SETTLE_MS);
    autoScroll.end();
    scrollDelta.current = 0;
    if (expandHover.current !== null) clearTimeout(expandHover.current.timer);
    expandHover.current = null;
    clearPlaceDwell();
  };

  /** E : application au relâchement ; message de 3 s avec Annuler quand l'appartenance change. */
  const applyFamily = (action: () => Promise<MovementFamilyOutcome>) => {
    setReorderFailed(false);
    setFamilyFailed(false);
    action().then(
      (outcome) => {
        if (outcome.status !== "OK") {
          setOverride(null);
          setFamilyFailed(true);
        } else {
          const message = familyMessage(outcome.operation);
          if (message !== null) setNotice({ message, durationMs: FAMILY_NOTICE_MS, undo: () => undoFamily(outcome.previous) });
        }
        reload();
      },
      (error: unknown) => {
        console.error("La famille de niveaux n'a pas pu être modifiée.", error);
        setOverride(null);
        setFamilyFailed(true);
        reload();
      },
    );
  };

  const undoFamily = (previous: MovementPriorMemberships) => {
    if (!catalogue) return;
    catalogue.restoreFamilyMemberships(previous).then(
      (restored) => {
        if (!restored) setFamilyFailed(true);
        reload();
      },
      (error: unknown) => {
        console.error("L'annulation n'a pas pu être appliquée.", error);
        setFamilyFailed(true);
        reload();
      },
    );
  };

  const endDrag = () => {
    const current = drag;
    stopDrag();
    if (current === null || !catalogue || state.status !== "ready") return;
    const { intent } = current;
    if (intent.kind === "REORDER" && current.pileKey !== null && intent.to !== current.from) {
      const shown = movedTo(current.ids, current.from, intent.to);
      const anchor = reorderAnchor(shown, current.id);
      if (anchor === null) return;
      setOverride({ entries: state.entries, pileKey: current.pileKey, ids: shown });
      applyFamily(() => catalogue.placeInFamily(current.id, anchor.anchorId, anchor.side));
    } else if (intent.kind === "LEAVE") {
      applyFamily(() => catalogue.leaveFamily(current.id));
    } else if (intent.kind === "PLACE") {
      applyFamily(() => catalogue.placeInFamily(current.id, intent.anchorId, intent.side));
    }
  };

  /** A4, B2, C4 : niveaux annoncés pendant le geste, `null` hors geste structurant. */
  const levelPreview = ((): ReadonlyMap<string, MovementLevelPosition | null> | null => {
    if (drag === null) return null;
    const { intent } = drag;
    const withActivity = (ids: readonly string[]) => ids.map((id) => ({ id, active: entryById.get(id)?.archived !== true }));
    if (intent.kind === "REORDER") return previewLevels(withActivity(movedTo(drag.ids, drag.from, intent.to)));
    if (intent.kind === "LEAVE") {
      const levels = new Map(previewLevels(withActivity(drag.ids.filter((id) => id !== drag.id))));
      levels.set(drag.id, null);
      return levels;
    }
    if (intent.kind === "PLACE") {
      const pile = intent.familyKey === null ? null : items.find((item) => item.kind === "PILE" && item.key === intent.familyKey);
      const displayed = pile && pile.kind === "PILE" ? pile.members.map((member) => member.movement.id) : [intent.anchorId];
      return previewLevels(withActivity(placedOrder(displayed, drag.id, intent.anchorId, intent.side)));
    }
    return null;
  })();

  /**
   * C2, ch10 règle 5, recette du 28/10 (FAM-06) : la place visée s'ouvre pendant une entrée ou une
   * création — membres à partir du rang d'arrivée (`at`) ou carte visée (`anchorShift`), puis entrées
   * suivantes, décalés d'un pas ; places mesurées inchangées (décalage visuel seulement).
   */
  const opening = ((): { readonly itemKey: string; readonly at: number; readonly anchorShift: number } | null => {
    if (drag === null || drag.intent.kind !== "PLACE") return null;
    const { intent } = drag;
    if (intent.familyKey === null) return { itemKey: intent.anchorId, at: -1, anchorShift: intent.side === "ABOVE" ? memberStep : 0 };
    const pile = items.find((item) => item.kind === "PILE" && item.key === intent.familyKey);
    if (!pile || pile.kind !== "PILE") return null;
    const order = placedOrder(pile.members.map((member) => member.movement.id), drag.id, intent.anchorId, intent.side);
    return { itemKey: pile.key, at: order.indexOf(drag.id), anchorShift: 0 };
  })();
  const openingIndex = opening === null ? -1 : items.findIndex((item) => item.key === opening.itemKey);

  const actionsFor = (entry: MovementCatalogueEntry): readonly SwipeAction[] =>
    entry.archived
      ? [
          { key: "restore", label: t.actions.restore, backgroundColor: colors.selection, onPress: () => restore(entry.movement.id) },
          {
            key: "delete",
            label: t.actions.delete,
            backgroundColor: colors.danger,
            onPress: () => {
              setRevealedId(null);
              requestDelete(entry.movement.id);
            },
          },
        ]
      : [
          // « Partager » : nouveau, non opérationnel — visible et grisé (arbitrage du 27/10).
          { key: "share", label: t.actions.share, backgroundColor: colors.selection, disabled: true, onPress: () => undefined },
          {
            key: "variant",
            label: t.actions.addLevel,
            backgroundColor: colors.movementLevelAction,
            // B11 : la carte reste ouverte ; le choix se déploie sous les actions.
            onPress: () => setVariantFor((current) => (current === entry.movement.id ? null : entry.movement.id)),
          },
          { key: "archive", label: t.actions.archive, backgroundColor: colors.movementArchiveAction, onPress: () => archive(entry.movement.id) },
        ];

  const choose = (originId: string, placement: VariantPlacement) => {
    setVariantFor(null);
    setRevealedId(null);
    onCreateVariant(originId, placement);
  };

  const renderRow = (
    entry: MovementCatalogueEntry,
    openOrExpand: () => void,
    catalogueOptions: {
      readonly pileCount?: number;
      readonly swipe: boolean;
      readonly onLongPress?: () => void;
      readonly reorderActions?: readonly SwipeAccessibilityAction[];
      /** D-510 : pile repliée dont un niveau caché est nouveau (« New ↓ » sur la tête). */
      readonly hidesNew?: boolean;
      /**
       * Recette du 15/11/2026 (bp-zone-contexte, Hermann : « Les piles ne sont pas identifiées comme sélectionnées, alors que
       * si on les déplie leurs mouvements le sont. Les piles doivent être sélectionnées aussi, visuellement ») : en sélection
       * `HIGHLIGHT`, pile repliée dont au moins un Mouvement est choisi — sa carte de tête prend l'apparence sélectionnée.
       */
      readonly pileHighlighted?: boolean;
    },
    /** Fenêtre de rendu (27/12/2026) : entrée de la liste qui porte la carte, et son rang. */
    slot: { readonly key: string; readonly index: number },
  ) => {
    // PRE-9 A.2 (ARB-22a) : en sélection, une carte (hors pile repliée) se coche au toucher ; ni
    // actions glissées, ni appui long, ni réordonnancement.
    const choosing = selection !== undefined && catalogueOptions.pileCount === undefined;
    const onPress = choosing ? () => selection.onToggle(entry.movement) : openOrExpand;
    const options: typeof catalogueOptions =
      selection === undefined && !readOnly ? catalogueOptions : { pileCount: catalogueOptions.pileCount, swipe: false };
    const highlight = choosing && selection.appearance === "HIGHLIGHT";
    const selected = choosing && selection.selectedIds.has(entry.movement.id);
    const inSession = choosing && (selection.inSessionIds?.has(entry.movement.id) ?? false);
    const id = entry.movement.id;
    const level = levelPreview?.has(id) ? levelPreview.get(id)! : entry.level;
    const levelLabel = level !== null ? levelPastilleLabel(level) : null;
    // D-510 (règles 6 et 9) : « New » sur une fiche nouvelle ; « New ↓ » sur la tête d'une pile repliée dès qu'un niveau caché
    // est nouveau ; jamais en sélection pour une Séance (ni hors de l'onglet Mouvements, où `newMovementIds` est absent).
    const newState: NewState =
      selection !== undefined || readOnly ? "NO" : catalogueOptions.hidesNew === true ? "IN_PILE" : (newMovementIds?.has(id) ?? false) ? "YES" : "NO";
    // D-510 (accessibilité) : « nouveau » avec le nom ; « contient un niveau nouveau » pour une tête signalant un niveau caché.
    const newAccessibility = newState === "YES" ? t.newAccessibility : newState === "IN_PILE" ? t.newInPileAccessibility : null;
    const label =
      options.pileCount !== undefined
        ? [fillTemplate(t.pileAccessibilityLabel, { name: entry.movement.name, count: String(options.pileCount) }), newAccessibility]
            .filter(Boolean)
            .join(", ")
        : [
            entry.movement.name,
            levelLabel,
            entry.archived ? t.archivedAccessibility : null,
            newAccessibility,
            inSession ? strings.screens.activities.selection.inSessionAccessibility : null,
          ]
            .filter(Boolean)
            .join(", ");
    const actions = actionsFor(entry);
    const choicesOpen = options.swipe && variantFor === id && revealedId === id;
    return (
      <CardWindowSlot
        cardWindow={cardWindow}
        windowKey={slot.key}
        index={slot.index}
        // Carte ouverte, choix de Niveau déployé ou carte portée : toujours montée, où que soit la liste.
        keep={revealedId === id || variantFor === id || (drag !== null && drag.id === id)}
        height={cardHeight}
        testID={`movement-card-${id}-placeholder`}
        render={() => (
          <View>
            <SwipeActionsRow
              actions={actions}
              enabled={options.swipe}
              joined={choicesOpen}
              revealed={options.swipe && revealedId === id}
              onReveal={() => {
                setVariantFor(null);
                setRevealedId(id);
              }}
              onHide={() => {
                setVariantFor((current) => (current === id ? null : current));
                setRevealedId((current) => (current === id ? null : current));
              }}
              onPress={onPress}
              onLongPress={options.onLongPress}
              extraAccessibilityActions={options.reorderActions}
              accessibilityLabel={label}
              accessibilityHint={
                options.pileCount !== undefined ? t.pileExpandHint : choosing ? undefined : options.reorderActions ? t.reorderHint : t.openAccessibilityHint
              }
              {...(choosing ? { accessibilityState: { selected } } : {})}
              // Recette du 26/11/2026 (après-midi) : règle unique du glisser-pour-options (`Pan` natif, `@/shared/gestures`).
              nativeGesture
              // D-726 : animation d'appui de la carte, dans le Catalogue seulement (jamais en sélection).
              pressFeedback={pressFeedback && selection === undefined}
              testID={`movement-card-${id}`}
            >
              {selectedMovementCards ? (
                // Recette du 04/12/2026 (cf2-modifier-mvts) : carte partagée « Mouvement sélectionné », sans `onPress` propre — le
                // toucher de la carte reste celui de la rangée (cocher, déplier) ; sa photo ouvre la Fiche du mouvement.
                <SelectedMovementCard
                  movement={entry.movement}
                  levelRank={level?.rank ?? null}
                  selected={selected}
                  {...(selection?.onPhotoPress !== undefined ? { onPhotoPress: () => selection.onPhotoPress!(id) } : {})}
                  testID={`movement-card-selected-${id}`}
                />
              ) : (
                <MovementCatalogueCard
                  entry={entry}
                  labels={labelsOf(entry.movement)}
                  // Pile repliée : l'appui la déploie ; choix d'un Mouvement : l'appui n'ouvre rien ; sinon il ouvre la fiche.
                  chevron={options.pileCount !== undefined ? "DOWN" : choosing ? null : "RIGHT"}
                  level={level}
                  selection={choosing && !highlight ? (selected ? "CHECKED" : "EMPTY") : "NONE"}
                  highlighted={(highlight && selected) || catalogueOptions.pileHighlighted === true}
                  inSession={inSession}
                  newState={newState}
                />
              )}
            </SwipeActionsRow>
            {choicesOpen ? (
              <SheetMotionView style={[styles.variantChoices, { width: actions.length * SWIPE_ACTION_WIDTH }]} testID={`movement-card-${id}-variant-choices`}>
                <VariantChoice
                  label={tVariant.easier}
                  arrow={ARROW_EASIER}
                  corner="left"
                  onPress={() => choose(id, "BEFORE_ORIGIN")}
                  testID={`movement-card-${id}-easier`}
                />
                <VariantChoice
                  label={tVariant.harder}
                  arrow={ARROW_HARDER}
                  corner="right"
                  onPress={() => choose(id, "AFTER_ORIGIN")}
                  testID={`movement-card-${id}-harder`}
                />
              </SheetMotionView>
            ) : null}
          </View>
        )}
      />
    );
  };

  const collapse = (key: string) => {
    setRevealedId(null);
    setVariantFor(null);
    setExpanded((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  };

  const renderPile = (item: Extract<MovementCatalogueItem, { kind: "PILE" }>, itemIndex: number) => {
    const slot = { key: item.key, index: itemIndex };
    const isExpanded = expanded.has(item.key);
    const ids = item.members.map((member) => member.movement.id);
    const pileDrag = drag !== null && drag.pileKey === item.key ? drag : null;
    const dropIndex = pileDrag !== null && pileDrag.intent.kind === "REORDER" ? pileDrag.intent.to : null;
    // B2 : la carte portée hors du filet — les cartes suivantes se referment, le filet raccourcit.
    const leaving = pileDrag !== null && pileDrag.intent.kind === "LEAVE";
    // C2 : un Mouvement entre dans la pile — le filet s'allonge d'une place.
    const joiningAt = opening !== null && opening.itemKey === item.key && opening.at >= 0 ? opening.at : null;
    // Recette A/B du 27/10 (remarque 2) : pendant le glisser et jusqu'à la relecture du nouvel ordre,
    // ni découpe ni transition de place — la carte portée reste visible au-dessus des autres, les
    // voisines se décalent sous elle (`DragShift`) et rien ne saute à la dépose.
    const settling = drag !== null || (override !== null && override.pileKey === item.key && state.status === "ready" && override.entries === state.entries);
    const leaves = Math.min(item.members.length - 1, 2);
    return (
      <View
        style={isExpanded ? null : { paddingBottom: leaves * LEAF_STEP }}
        testID={isExpanded ? `movement-pile-${item.key}-expanded` : `movement-pile-${item.key}`}
      >
        {!isExpanded
          ? Array.from({ length: leaves }, (_, index) => leaves - index).map((depth) => (
              // t-catalogue (06/11/2026) : au repli, l'épaisseur de la pile n'apparaît qu'une fois les cartes rentrées.
              <Reanimated.View
                key={`leaf-${depth}`}
                entering={reduceMotion || gestureQuiet ? undefined : leafEntering}
                style={[styles.leaf, { top: depth * LEAF_STEP, left: depth * LEAF_INSET, right: depth * LEAF_INSET }, selectedMovementCards ? { height: cardHeight } : null]}
                accessible={false}
                importantForAccessibility="no"
                testID={`movement-pile-${item.key}-leaf-${depth}`}
              />
            ))
          : null}
        {isExpanded ? (
          // B06 : toute la marge gauche, filet compris, sur la hauteur de la pile, la replie.
          <Pressable
            onPress={() => collapse(item.key)}
            accessibilityRole="button"
            accessibilityLabel={t.pileCollapse}
            style={styles.collapseZone}
            hitSlop={{ right: COLLAPSE_HIT_EXTRA }}
            testID={`movement-pile-${item.key}-collapse`}
          >
            <View
              style={[
                styles.rail,
                selectedMovementCards ? { top: cardHeight / 2, bottom: cardHeight / 2 } : null,
                leaving ? { bottom: cardHeight / 2 + memberStep } : joiningAt !== null ? { bottom: cardHeight / 2 - memberStep } : null,
              ]}
              testID={`movement-pile-${item.key}-rail`}
            />
          </Pressable>
        ) : null}
        {item.members.map((member, index) => {
          if (!isExpanded && index > 0) return null;
          const isLifted = pileDrag !== null && pileDrag.from === index;
          let shift = 0;
          if (pileDrag !== null && dropIndex !== null && !isLifted) {
            if (index > pileDrag.from && index <= dropIndex) shift = -memberStep;
            else if (index < pileDrag.from && index >= dropIndex) shift = memberStep;
          } else if (leaving && !isLifted && index > pileDrag.from) {
            shift = -memberStep;
          } else if (joiningAt !== null && index >= joiningAt) {
            shift = memberStep;
          }
          const row = !isExpanded
            ? renderRow(
                member,
                () => {
                  setRevealedId(null);
                  setVariantFor(null);
                  setExpanded((current) => new Set(current).add(item.key));
                },
                {
                  pileCount: item.members.length,
                  swipe: false,
                  pileHighlighted:
                    selection?.appearance === "HIGHLIGHT" && item.members.some((other) => selection.selectedIds.has(other.movement.id)),
                  hidesNew: item.members.some((other, rank) => rank > 0 && (newMovementIds?.has(other.movement.id) ?? false)),
                  // A3 : appui long sur une pile repliée — elle se déplie, la carte du dessus est portée.
                  onLongPress: member.archived
                    ? undefined
                    : () => {
                        setExpanded((current) => new Set(current).add(item.key));
                        startDrag(member.movement.id, item.key, ids, 0);
                      },
                },
                slot,
              )
            : renderRow(member, () => onOpenMovement(member.movement.id), {
                swipe: drag === null,
                onLongPress: member.archived ? undefined : () => startDrag(member.movement.id, item.key, ids, index),
                reorderActions: [
                  ...(index > 0
                    ? [
                        {
                          name: "moveHarder",
                          label: fillTemplate(t.moveHarder, { name: member.movement.name }),
                          onAction: () => commitOrder(item.key, movedTo(ids, index, index - 1)),
                        },
                      ]
                    : []),
                  ...(index < ids.length - 1
                    ? [
                        {
                          name: "moveEasier",
                          label: fillTemplate(t.moveEasier, { name: member.movement.name }),
                          onAction: () => commitOrder(item.key, movedTo(ids, index, index + 1)),
                        },
                      ]
                    : []),
                ],
              }, slot);
          return (
            // Recette iPhone du 06/11/2026 (t-catalogue, Hermann : « appuyer sur le bouton pile : replier et déplier les
            // mouvements lentement avec un glissement des carte ») : au dépliage, chaque carte glisse depuis la carte du
            // dessus jusqu'à sa place, sous les cartes qui la précèdent ; au repli, elle remonte sous la carte du dessus.
            // [Avant : révélation par le bas, 350 ms (B05) — remplacé.]
            <CatalogueMotionView
              key={member.movement.id}
              appear={index > 0 && !gestureQuiet ? { slideFrom: -index * memberStep } : false}
              transition={!settling && !gestureQuiet}
              raised={isLifted}
              style={[
                index > 0 ? styles.memberSpacing : null,
                !gestureQuiet ? { zIndex: item.members.length - index } : null,
                isLifted ? styles.liftedFrame : null,
              ]}
              onLayout={(event: LayoutChangeEvent) => {
                recordMemberBox(member.movement.id, event);
                if (index === 0 && isExpanded) setMemberStep(event.nativeEvent.layout.height + MEMBER_GAP);
              }}
              testID={`movement-pile-${item.key}-member-${member.movement.id}`}
            >
              {/* Recette du 27/10 (r10-glisser) : une seule enveloppe pour la carte portée et ses voisines —
                  changer d'enveloppe au début du glisser démontait la carte sous le doigt et figeait le geste. */}
              <DragShift
                shift={isLifted ? 0 : shift}
                follower={isLifted ? liftedFollower : null}
                active={drag !== null}
                follow={isLifted}
                reduceMotion={reduceMotion}
                style={isLifted ? styles.lifted : null}
                testID={isLifted ? `movement-pile-${item.key}-lifted` : `movement-card-${member.movement.id}-slot`}
              >
                {row}
              </DragShift>
            </CatalogueMotionView>
          );
        })}
      </View>
    );
  };

  /** Familles (C) : carte sans famille, portable ; filet de formation quand elle est la carte visée (C1, C4). */
  const renderSingle = (entry: MovementCatalogueEntry, itemKey: string, itemIndex: number) => {
    const id = entry.movement.id;
    const isLifted = drag !== null && drag.id === id;
    const forming = drag !== null && drag.intent.kind === "PLACE" && drag.intent.familyKey === null && drag.intent.anchorId === id ? drag.intent : null;
    return (
      <View>
        {forming !== null ? (
          <FadeView
            // La place s'ouvre au-dessus (carte visée décalée d'un pas) ou en dessous : le filet relie les deux centres.
            style={[styles.formationRail, { top: CARD_HEIGHT / 2, height: memberStep }]}
            testID={`movement-card-${id}-formation-rail`}
          />
        ) : null}
        <DragShift
          shift={isLifted ? 0 : opening !== null && opening.itemKey === id ? opening.anchorShift : 0}
          follower={isLifted ? liftedFollower : null}
          active={drag !== null}
          follow={isLifted}
          reduceMotion={reduceMotion}
          style={isLifted ? styles.lifted : null}
          testID={isLifted ? `movement-card-${id}-lifted` : `movement-card-${id}-slot`}
        >
          {renderRow(entry, () => onOpenMovement(id), {
            swipe: drag === null,
            onLongPress: entry.archived ? undefined : () => startDrag(id, null, [id], 0),
          }, { key: itemKey, index: itemIndex })}
        </DragShift>
      </View>
    );
  };

  const renderItem = (item: MovementCatalogueItem, index: number) => (item.kind === "SINGLE" ? renderSingle(item.entry, item.key, index) : renderPile(item, index));

  const searching = query.trim().length > 0;
  // Règle « Animation des listes » (27/12/2026) : clé commune de l'ensemble affiché (filtres, compteur actif). Décision de Hermann du
  // 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ») : la
  // recherche n'est plus dans la clé ; ses changements sont animés carte par carte (`useSearchListMotion`). [Recherche dans la clé —
  // remplacé.] Le passage du compteur (Familles ↔ Mouvements) reste un changement d'ensemble, en fondu.
  const contentKey = listContentKey({ filters: shownFilters, scope: counter ?? null });
  const searchIds = useMemo(
    () =>
      items.flatMap((item) =>
        item.kind === "SINGLE"
          ? [item.key]
          : [item.key, ...(expanded.has(item.key) ? item.members : item.members.slice(0, 1)).map((member) => `${item.key}:${member.movement.id}`)],
      ),
    [items, expanded],
  );
  const searchMotion = useSearchListMotion({ query, contentKey, ids: searchIds });

  return (
    <View style={styles.container} testID="movement-catalogue">
      {/* Familles : échec signalé par le message d'action existant, aucun libellé inventé (CE-MVT-03). */}
      {actionFailed || reorderFailed || familyFailed ? (
        <FadeText style={styles.actionError} accessibilityLiveRegion="polite" testID="movement-catalogue-action-error">
          {reorderFailed ? t.reorderError : t.actionError}
        </FadeText>
      ) : null}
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
      {state.status === "ready" ? (
        // B05 : monté avec la liste prête — les entrées présentes à l'ouverture ne s'animent pas ;
        // celles qui apparaissent ou disparaissent ensuite (pile dépliée, filtre, archivage) oui.
        <SheetMotionProvider reduceMotion={reduceMotion}>
          <CatalogueMotionContext.Provider value={!reduceMotion}>
            {/* Place de la liste à l'écran : défilement automatique pendant le geste. */}
            <Animated.View style={[styles.viewport, listAppearStyle]} testID="movement-catalogue-appear">
              <View ref={viewportRef} style={styles.viewport} collapsable={false}>
                {/* Règle « Performance des listes » (27/12/2026, règle 15) : une seule racine de gestes pour toutes les cartes. */}
                <SwipeGestureRoot style={styles.viewport}>
                <SheetMotionScrollView
                  ref={scrollRef}
                  contentContainerStyle={[
                    styles.list,
                    selection !== undefined ? { paddingBottom: selection.bottomInset } : bottomInset > 0 ? { paddingBottom: spacing[24] + bottomInset } : null,
                    topInset !== undefined ? { paddingTop: spacing[4] + topInset } : null,
                  ]}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  scrollEnabled={drag === null}
                  onScroll={(event) => {
                    autoScroll.handleScroll(event.nativeEvent.contentOffset.y);
                    cardWindow.setOffset(event.nativeEvent.contentOffset.y);
                  }}
                  scrollEventThrottle={16}
                  onContentSizeChange={(_width, height) => autoScroll.handleContentSize(height)}
                  onLayout={(event: LayoutChangeEvent) => {
                    autoScroll.handleLayout(event.nativeEvent.layout.height);
                    cardWindow.setViewport(event.nativeEvent.layout.height);
                  }}
                  testID="movement-catalogue-list"
                >
                  {/* Familles : un seul suivi du doigt pour toute la liste — la carte portée peut quitter sa pile. */}
                  <View
                    onTouchStart={(event) => {
                      lastTouchY.current = event.nativeEvent.pageY;
                    }}
                    onTouchMove={drag !== null ? (event) => moveDrag(event.nativeEvent.pageY) : undefined}
                    onTouchEnd={drag !== null ? endDrag : undefined}
                    // Geste interrompu par le système : abandon, rien n'est écrit.
                    onTouchCancel={drag !== null ? stopDrag : undefined}
                    onLayout={(event: LayoutChangeEvent) => cardWindow.setOrigin(event.nativeEvent.layout.y)}
                    testID="movement-catalogue-items"
                  >
                    {/* Règle « Animation des listes » (Hermann, 27/12/2026, vidéo 23:51, effacement du filtre Spécialité : « Je veux une bonne
                        fois pour toute une transition standard. Ça change à chaque fois. ») : filtres, recherche ou compteur changés — toute
                        la liste est remplacée d'un seul fondu standard (`FadeOnKeyChange`, clé `listContentKey`), sans entrée, sortie ni
                        glissement des cartes, sans trou. Pile dépliée, archivage, retrait d'une carte (même clé) : animations propres
                        conservées. [Révélation des cartes revenues, disparition de celles retirées et glissement des voisines au changement
                        de filtre — remplacé.] Message de liste vide : dans le même fondu (même emplacement qu'avant, liste vide).
                        Recherche (Hermann, 28/12/2026) : hors de la clé, cartes animées une par une (`SearchMotionProvider`). */}
                    <SearchMotionProvider motion={searchMotion}>
                    <FadeOnKeyChange contentKey={contentKey} testID="movement-catalogue-list-fade">
                    {items.length === 0 ? (
                      <FadeText style={styles.message} testID="movement-catalogue-empty">
                        {state.entries.length === 0 ? t.empty : searching ? t.noResult : t.noMatch}
                      </FadeText>
                    ) : null}
                    {items.map((item, index) => {
                      const lifted = drag !== null && drag.pileKey === null && item.kind === "SINGLE" && item.entry.movement.id === drag.id;
                      return (
                        // t-catalogue (06/11/2026) : mêmes durée et courbe que le glissement des cartes d'une pile, pour que les
                        // entrées suivantes descendent et remontent avec elles.
                        <CatalogueMotionView
                          key={item.key}
                          appear="reveal"
                          still={gestureQuiet}
                          bleed={layout.screenGutter}
                          clip={drag === null}
                          transition={!gestureQuiet}
                          raised={lifted}
                          style={[styles.item, lifted ? styles.liftedFrame : null]}
                          onLayout={(event: LayoutChangeEvent) => recordItemBox(item.key, event)}
                          testID={`movement-item-${item.key}`}
                        >
                          {/* C2 : entrées qui suivent la place ouverte, décalées d'un pas ; même enveloppe hors geste. */}
                          <DragShift
                            shift={openingIndex >= 0 && index > openingIndex && !lifted ? memberStep : 0}
                            active={drag !== null}
                            follow={false}
                            follower={null}
                            reduceMotion={reduceMotion}
                            style={null}
                            testID={`movement-item-${item.key}-shift`}
                          >
                            {renderItem(item, index)}
                          </DragShift>
                        </CatalogueMotionView>
                      );
                    })}
                    </FadeOnKeyChange>
                    </SearchMotionProvider>
                  </View>
                </SheetMotionScrollView>
                </SwipeGestureRoot>
              </View>
            </Animated.View>
          </CatalogueMotionContext.Provider>
        </SheetMotionProvider>
      ) : null}
      <View pointerEvents="box-none" style={styles.noticeAnchor}>
        <TransientNotification
          message={notice?.message ?? null}
          actionLabel={t.undo}
          onAction={() => {
            const undo = notice?.undo;
            setNotice(null);
            undo?.();
          }}
          onDismiss={() => setNotice(null)}
          durationMs={notice?.durationMs}
          testID="movement-catalogue-notice"
        />
      </View>
      {refusal !== null ? <RefusalDialog refusal={refusal} onClose={() => setRefusal(null)} /> : null}
      {deleteCandidate !== null ? (
        <DecisionDialog
          title={t.deleteConfirm.title}
          titleStyle={{ ...type.modalTitle, color: colors.dialogTitleText }}
          message={t.deleteConfirm.message}
          messageStyle={{ ...type.dialogMessage, color: colors.dialogMessageText, textAlign: "center" }}
          cancelLabel={t.deleteConfirm.cancel}
          cancelLabelStyle={{ ...type.dialogNeutralActionLabel, color: colors.dialogNeutralActionText }}
          confirmLabel={t.deleteConfirm.confirm}
          confirmLabelStyle={type.dialogDestructiveActionLabel}
          confirmBordered={false}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDelete}
          testIDPrefix="movement-delete-confirm"
        />
      ) : null}
    </View>
  );
}

/**
 * Bibliothèques d'un Mouvement importé, `null` pour un Mouvement personnel ou registre indisponible (décision du 13/11/2026,
 * `requestDelete`). Règle « Performance des listes » (27/12/2026, règle 12) : sortie de la liste, dont elle empêchait la
 * compilation par le React Compiler (expression conditionnelle dans un `try`). Inchangée.
 */
async function importedLibrariesOf(movementId: string): Promise<readonly string[] | null> {
  try {
    return (await importedMovementInfo(movementId))?.libraries ?? null;
  } catch {
    return null;
  }
}

/** Même décision du geste (évite de redessiner la liste à chaque image du défilement). */
function sameIntent(left: DragIntent, right: DragIntent): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

/** Haut de la carte portée dans le repère de la liste (gestionnaires seulement). */
function liftedTopIn(current: Drag, itemBoxes: ReadonlyMap<string, Box>, memberBoxes: ReadonlyMap<string, Box>): number | undefined {
  if (current.pileKey === null) return itemBoxes.get(current.id)?.y;
  const pile = itemBoxes.get(current.pileKey);
  const own = memberBoxes.get(current.id);
  return pile && own ? pile.y + own.y : undefined;
}

/** Règle E2 : message d'un changement d'appartenance ; aucun pour un simple réordonnancement (E3). */
function familyMessage(operation: Extract<MovementFamilyOutcome, { status: "OK" }>["operation"]): string | null {
  switch (operation) {
    case "CREATED":
      return t.family.created;
    case "DISSOLVED":
      return t.family.dissolved;
    case "LEFT":
      return t.family.left;
    case "JOINED":
      return t.family.joined;
    case "REORDERED":
      return null;
  }
}

/**
 * Fenêtre de rendu (décisions de Hermann du 27/12/2026, `cardWindow.ts`) : carte montée quand son entrée est proche de la zone
 * visible (ou `keep`) ; sinon place vide de la hauteur de la carte (72, comme la rangée), sans contenu ni cible d'accessibilité.
 * Seule cette place est redessinée quand l'entrée entre dans la fenêtre ou en sort : ni l'écran ni les autres cartes.
 */
function CardWindowSlot({
  cardWindow,
  windowKey,
  index,
  keep,
  height,
  testID,
  render,
}: {
  readonly cardWindow: CardWindow;
  readonly windowKey: string;
  readonly index: number;
  readonly keep: boolean;
  readonly height: number;
  readonly testID: string;
  readonly render: () => ReactNode;
}) {
  const near = useCardWindowNear(cardWindow, windowKey, index);
  if (near || keep) return render();
  return <View style={{ height }} accessible={false} importantForAccessibility="no-hide-descendants" testID={testID} />;
}

/** « Archivage impossible » (Figma `10495:24054`) ; même patron pour un refus de suppression. */
/**
 * Recette A/B du 27/10 (remarque 2) : décalage d'une voisine pendant le glisser d'une pile,
 * progressif (`MOTION_SHIFT_DURATION_MS`, immédiat si « Réduire les animations ») ; à la dépose
 * (`active` faux) il revient à zéro sans animation, la nouvelle place prenant le relais.
 */
function DragShift({
  shift,
  active,
  follow,
  follower,
  reduceMotion,
  style,
  testID,
  children,
}: {
  readonly shift: number;
  readonly active: boolean;
  /** Carte portée : suit le doigt, sans animation. */
  readonly follow: boolean;
  /** Carte portée : défilement automatique accumulé, ajouté hors rendu (`null` sinon). */
  readonly follower: Parameters<typeof Animated.add>[1] | null;
  readonly reduceMotion: boolean;
  readonly style: StyleProp<ViewStyle>;
  readonly testID: string | undefined;
  readonly children: ReactNode;
}) {
  const [offset] = useState(() => new Animated.Value(0));
  const translation = useMemo(() => (follower === null ? offset : Animated.add(offset, follower)), [offset, follower]);
  // f2-04 : appliqué avant l'affichage, dans la même image que le défilement de la liste.
  useLayoutEffect(() => {
    if (!active || reduceMotion || follow) {
      offset.setValue(active ? shift : 0);
      return;
    }
    const animation = Animated.timing(offset, {
      toValue: shift,
      duration: MOTION_SHIFT_DURATION_MS,
      easing: MOTION_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [offset, shift, active, follow, reduceMotion]);
  return (
    <Animated.View style={[style, { transform: [{ translateY: translation }] }]} testID={testID}>
      {children}
    </Animated.View>
  );
}

/**
 * Recette iPhone du 06/11/2026 (t-catalogue, Hermann : « replier et déplier les mouvements lentement avec un glissement des
 * carte ») : animations de mise en page du Catalogue des Mouvements, sur le fil UI (Reanimated), à la durée de fondu du projet
 * (`MOTION_FADE_DURATION_MS`, 450 ms) et sur la courbe des glissements (`MOTION_EASING`, Bézier 0,33 ; 1 ; 0,68 ; 1). Même
 * principe que `SheetMotionView` (B05 : révélation par le bas des entrées qui apparaissent, transition de place des
 * voisines), plus lent ; les membres d'une pile glissent depuis la carte du dessus (`slideFrom`). Aucune animation sous
 * « Réduire les animations » (`CatalogueMotionContext` faux).
 */
const CATALOGUE_MOTION_MS = MOTION_ZONE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : MOTION_FADE_DURATION_MS — remplacé.]
const CATALOGUE_TIMING = {
  duration: CATALOGUE_MOTION_MS,
  easing: ReanimatedEasing.bezier(0.33, 1, 0.68, 1),
  reduceMotion: ReduceMotion.System,
};
const catalogueLayout = LinearTransition.duration(CATALOGUE_MOTION_MS)
  .easing(ReanimatedEasing.bezier(0.33, 1, 0.68, 1))
  .reduceMotion(ReduceMotion.System);
/** Vrai : animations de mise en page actives (faux sous « Réduire les animations »). */
const CatalogueMotionContext = createContext(false);
/** t-catalogue : la liste monte de 12 pendant son fondu d'apparition. */
const LIST_APPEAR_RISE = spacing[12];

function revealFrameEntering(values: EntryAnimationsValues): LayoutAnimation {
  "worklet";
  return { initialValues: { height: 0 }, animations: { height: withTiming(values.targetHeight, CATALOGUE_TIMING) } };
}
function revealFrameExiting(values: ExitAnimationsValues): LayoutAnimation {
  "worklet";
  return { initialValues: { height: values.currentHeight }, animations: { height: withTiming(0, CATALOGUE_TIMING) } };
}
function revealContentEntering(values: EntryAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: values.targetHeight }] },
    animations: { transform: [{ translateY: withTiming(0, CATALOGUE_TIMING) }] },
  };
}
function revealContentExiting(values: ExitAnimationsValues): LayoutAnimation {
  "worklet";
  return {
    initialValues: { transform: [{ translateY: 0 }] },
    animations: { transform: [{ translateY: withTiming(values.currentHeight, CATALOGUE_TIMING) }] },
  };
}
/** t-catalogue : un membre de pile part de la carte du dessus (`offset` négatif) et glisse jusqu'à sa place. */
function slideEntering(offset: number) {
  return (): LayoutAnimation => {
    "worklet";
    return {
      initialValues: { transform: [{ translateY: offset }] },
      animations: { transform: [{ translateY: withTiming(0, CATALOGUE_TIMING) }] },
    };
  };
}
/** t-catalogue : au repli, le membre remonte sous la carte du dessus. */
function slideExiting(offset: number) {
  return (): LayoutAnimation => {
    "worklet";
    return {
      initialValues: { transform: [{ translateY: 0 }] },
      animations: { transform: [{ translateY: withTiming(offset, CATALOGUE_TIMING) }] },
    };
  };
}
/** t-catalogue : l'épaisseur d'une pile repliée apparaît à la fin du repli (fondu court). */
function leafEntering(): LayoutAnimation {
  "worklet";
  return {
    initialValues: { opacity: 0 },
    animations: {
      opacity: withDelay(CATALOGUE_MOTION_MS - MOTION_FADE_DURATION_MS / 3, withTiming(1, { duration: MOTION_FADE_DURATION_MS / 3 })),
    },
  };
}

/**
 * t-catalogue : cadre animé d'une entrée ou d'un membre de pile.
 * - `appear="reveal"` : comme `SheetMotionView` — cadre de découpe (`testID`) et contenu (`${testID}-content`, porte `style`) ;
 * - `appear={{ slideFrom }}` : une seule vue, qui glisse depuis `slideFrom` à l'apparition et y retourne à la disparition ;
 * - `appear={false}` : une seule vue, transition de place seule.
 */
function CatalogueMotionView({
  appear,
  still = false,
  transition = true,
  clip = true,
  bleed = 0,
  raised = false,
  onLayout,
  style,
  testID,
  children,
}: {
  readonly appear: "reveal" | { readonly slideFrom: number } | false;
  /** d-nonreg : ni révélation ni disparition animées (geste en cours ou tout juste relâché) ; même arbre de vues. */
  readonly still?: boolean;
  readonly transition?: boolean;
  readonly clip?: boolean;
  readonly bleed?: number;
  readonly raised?: boolean;
  readonly onLayout?: (event: LayoutChangeEvent) => void;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children?: ReactNode;
}) {
  const animated = useContext(CatalogueMotionContext);
  const appearing = animated && !still;
  const layoutTransition = animated && transition ? catalogueLayout : undefined;
  const slideFrom = appear !== false && appear !== "reveal" ? appear.slideFrom : null;
  const slide = useMemo(
    () => (slideFrom === null ? null : { entering: slideEntering(slideFrom), exiting: slideExiting(slideFrom) }),
    [slideFrom],
  );
  // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres
  // remontent ») : pendant un changement de recherche, la carte disparaît ou revient en fondu et les autres glissent
  // (`useSearchComposedMotion`) ; hors recherche, ses animations propres (révélation, glissement de pile) sont inchangées. Aucune sous
  // « Réduire les animations ».
  const single = useSearchComposedMotion({
    entering: animated && slide !== null ? slide.entering : undefined,
    exiting: animated && slide !== null ? slide.exiting : undefined,
    layout: layoutTransition,
    ownLayoutOnly: true,
  });
  const frame = useSearchComposedMotion({
    entering: appearing ? revealFrameEntering : undefined,
    exiting: appearing ? revealFrameExiting : undefined,
    layout: layoutTransition,
    ownLayoutOnly: true,
  });
  const content = useSearchComposedMotion({
    entering: appearing ? revealContentEntering : undefined,
    exiting: appearing ? revealContentExiting : undefined,
    secondary: true,
  });
  const searchable = animated;
  if (appear !== "reveal") {
    return (
      <Reanimated.View
        entering={searchable ? single.entering : undefined}
        exiting={searchable ? single.exiting : undefined}
        layout={single.layout as typeof layoutTransition}
        onLayout={onLayout}
        style={[style, raised ? styles.raisedFrame : null]}
        testID={testID}
      >
        {children}
      </Reanimated.View>
    );
  }
  return (
    <Reanimated.View
      entering={appearing ? frame.entering : undefined}
      exiting={appearing ? frame.exiting : undefined}
      layout={frame.layout as typeof layoutTransition}
      onLayout={onLayout}
      style={[
        clip ? styles.clipFrame : null,
        bleed > 0 ? { marginHorizontal: -bleed, paddingHorizontal: bleed } : null,
        raised ? styles.raisedFrame : null,
      ]}
      testID={testID}
    >
      <Reanimated.View
        entering={appearing ? content.entering : undefined}
        exiting={appearing ? content.exiting : undefined}
        style={style}
        testID={testID === undefined ? undefined : `${testID}-content`}
      >
        {children}
      </Reanimated.View>
    </Reanimated.View>
  );
}

function RefusalDialog({ refusal, onClose }: { readonly refusal: Refusal; readonly onClose: () => void }) {
  const texts = refusal.kind === "ARCHIVE" ? t.archiveRefused : t.deleteRefused;
  const message =
    refusal.exerciseCount === 1 ? texts.messageOne : fillTemplate(texts.messageMany, { count: String(refusal.exerciseCount) });
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogBackdrop} testID="movement-refusal-dialog">
        <View style={styles.dialogCard} accessibilityRole="alert">
          <Text style={styles.dialogTitle}>{texts.title}</Text>
          <Text style={styles.dialogMessage} testID="movement-refusal-message">
            {message}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.archiveRefused.acknowledge}
            style={styles.dialogAction}
            testID="movement-refusal-acknowledge"
          >
            <Text style={styles.dialogActionLabel}>{t.archiveRefused.acknowledge}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const ARROW_EASIER = require("../../../assets/icons/catalogue-niveau-plus-facile.svg");
const ARROW_HARDER = require("../../../assets/icons/catalogue-niveau-plus-difficile.svg");

/** B11 : `Action glissée — Niveau plus facile / plus difficile` (Figma `10579:21707`, `10579:21709`). */
function VariantChoice({
  label,
  arrow,
  corner,
  onPress,
  testID,
}: {
  readonly label: string;
  readonly arrow: number;
  readonly corner: "left" | "right";
  readonly onPress: () => void;
  readonly testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.variantChoice, corner === "left" ? styles.variantChoiceLeft : styles.variantChoiceRight]}
      testID={testID}
    >
      <Text style={styles.variantLabel}>{label}</Text>
      <Image source={arrow} style={styles.variantArrow} accessible={false} />
    </Pressable>
  );
}

/**
 * Carte d'un Mouvement — présentation compacte du 23/12/2026 (Hermann ; Figma « Carte — Mouvement — Liste compacte »
 * `15780:31050`) : 72 de haut, photo de 54 à 9 du bord (rayon 10), Niveau (« Niv. N ») en pastille sur la photo, nom, puis
 * Catégorie en pastille teintée et zones séparées par « • » sur une ligne, bloc centré en hauteur, chevron (droite : ouvre la
 * fiche ; bas : déploie la pile ; case à sa place en sélection).
 * [Point de couleur au coin de la photo, « Catégorie • zones » en texte et Niveau bleu à droite du nom — remplacés le 24/12/2026.]
 * La description n'y figure plus. Fond, liseré, ombre et hauteur : D-508.
 * [Photo de 64 à 4 du bord, deux étapes de la description, Niveau noir (D-508) — remplacés.]
 *
 * D-508 (Hermann, 06/11/2026 ; Figma « Carte — Mouvement » `10124:21979`) : 72 de haut, photo 64 à 4
 * du bord (rayon 8), nom et description à 8 de la photo, nom à 8 du haut, Niveau à 12 du bord droit sur la ligne de base du
 * nom (en sélection : 12 avant la case, centrée verticalement), fond blanc, liseré à 50 %. Deux premières étapes de la
 * description, une par ligne, tronquées indépendamment (B03). [Avant : 80 de haut, photo à 8 du bord, rayon 12, fond
 * `#F9FAFC`, Niveau bleu, sélection par fond et contour bleus — remplacé.]
 *
 * D-510 : état « Nouveau » du composant (Non / Oui / Dans la pile) — badge « New » ou « New ↓ » en onglet au coin bas droit.
 *
 * Règle « Performance des listes » (Hermann, 27/12/2026, règle 11) : carte mémoïsée — elle n'est redessinée que si l'une de ses
 * données change (entrée, repères, niveau, sélection, badge). Rendu inchangé. Classe D.
 */
const MovementCatalogueCard = memo(function MovementCatalogueCard({
  entry,
  labels,
  chevron,
  level,
  selection = "NONE",
  highlighted = false,
  inSession = false,
  newState = "NO",
}: {
  /** Bibliothèques personnelles : carte sélectionnée (Figma 12206:26333), sans case. */
  readonly highlighted?: boolean;
  readonly entry: MovementCatalogueEntry;
  readonly labels: MovementLabels;
  readonly chevron: "RIGHT" | "DOWN" | null;
  readonly level: MovementLevelPosition | null;
  /** D-508 : case de sélection pour une Séance (Figma « Sélection » : Absente / Vide / Cochée). */
  readonly selection?: "NONE" | "EMPTY" | "CHECKED";
  /**
   * Contre-recette n° 2 du 30/10 (Hermann) : Mouvement déjà présent dans la Séance marqué par un
   * coin replié bleu Kodjo dans l'angle inférieur droit, à l'intérieur du contour (bordure continue,
   * arrondi de l'angle épousé, dimensions inchangées) ; remplace la mention « Dans la séance ».
   */
  readonly inSession?: boolean;
  /** D-510 : Non / Oui (« New ») / Dans la pile (« New ↓ », tête d'une pile repliée dont un niveau caché est nouveau). */
  readonly newState?: NewState;
}) {
  const resolveUri = useMediaUriResolver();
  const { movement } = entry;
  const preview = firstMediaPreviewSource(movement.media);
  const zones = labels.zones.join(" • ");
  const pill = labels.category !== null ? categoryPillColors(labels.category.color ?? colors.disabled) : null;
  const badge = newState === "NO" ? null : NEW_BADGES[newState];
  return (
    <View
      style={[styles.card, entry.archived ? styles.cardArchived : null, highlighted ? styles.cardHighlighted : null]}
      testID={`movement-card-surface-${movement.id}`}
    >
      <View style={[styles.thumbnail, entry.archived ? styles.faded : null]}>
        {preview ? (
          <MediaPreview
            uri={resolveUri(preview.uri)}
            isVideo={preview.isVideo}
            imageStyle={styles.thumbnailImage}
            fallbackStyle={[styles.thumbnailImage, styles.thumbnailFallback]}
            imageTestID={`movement-card-image-${movement.id}`}
            fallbackTestID={`movement-card-fallback-${movement.id}`}
          />
        ) : (
          <View style={[styles.thumbnailImage, styles.thumbnailFallback]} testID={`movement-card-empty-${movement.id}`} />
        )}
        {level !== null ? (
          <View style={styles.levelPill} testID={`movement-card-level-pill-${movement.id}`}>
            <Text style={styles.level} numberOfLines={1} testID={`movement-card-level-${movement.id}`}>
              {fillTemplate(t.cardLevel, { rank: String(level.rank) })}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={[styles.texts, entry.archived ? styles.faded : null]} testID={`movement-card-texts-${movement.id}`}>
        <Text style={styles.name} numberOfLines={1} testID={`movement-card-name-${movement.id}`}>
          {movement.name}
        </Text>
        {pill !== null || zones.length > 0 ? (
          <View
            style={[styles.details, badge !== null ? { marginRight: badge.detailsInset } : null]}
            testID={`movement-card-details-${movement.id}`}
          >
            {pill !== null ? (
              <View style={[styles.categoryPill, { backgroundColor: pill.surface }]} testID={`movement-card-category-${movement.id}`}>
                <Text style={[styles.categoryPillText, { color: pill.text }]} numberOfLines={1} testID={`movement-card-category-name-${movement.id}`}>
                  {labels.category?.name}
                </Text>
              </View>
            ) : null}
            {zones.length > 0 ? (
              <Text style={styles.zones} numberOfLines={1} testID={`movement-card-zones-${movement.id}`}>
                {zones}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
      <View style={styles.trailing}>
        {selection !== "NONE" ? (
          <Image
            source={selection === "CHECKED" ? RADIO_CHECKED : RADIO_EMPTY}
            style={styles.choice}
            accessible={false}
            testID={`movement-card-choice-${movement.id}-${selection === "CHECKED" ? "checked" : "empty"}`}
          />
        ) : chevron !== null ? (
          <CardChevron direction={chevron} testID={`movement-card-chevron-${movement.id}-${chevron === "DOWN" ? "down" : "right"}`} />
        ) : null}
      </View>
      {badge !== null ? (
        // D-510 : onglet logé dans le coin bas droit, découpé par l'arrondi de la carte ; pas une cible tactile.
        <View style={styles.newBadgeClip} pointerEvents="none" testID={`movement-card-badge-clip-${movement.id}`}>
          <View style={[styles.newBadge, { width: badge.width }]} testID={`movement-card-new-${movement.id}`}>
            <Image source={badge.shape} style={[styles.newBadgeShape, { width: badge.width }]} accessible={false} />
            <Text style={styles.newBadgeLabel} testID={`movement-card-badge-label-${movement.id}`}>
              {badge.label}
            </Text>
          </View>
        </View>
      ) : null}
      {inSession ? (
        <View style={styles.foldedCorner} pointerEvents="none" testID={`movement-card-in-session-${movement.id}`}>
          <View style={styles.foldedCornerTriangle} />
        </View>
      ) : null}
    </View>
  );
});

/** Emplacement du chevron ou de la case, jusqu'au bord droit de la carte (Figma : Niveau arrêté à 332 sur 370). */
const TRAILING_WIDTH = 38;

/** D-510 : états « Nouveau » de la carte Mouvement. */
export type NewState = "NO" | "YES" | "IN_PILE";

/**
 * D-510 (Figma `11762:2205`, `11765:2101`) : onglet vert `color/status/positive-text` de 32 de haut (corps de 24, raccord
 * inversé de rayon 8 au-dessus), 55 de large pour « New », 69 pour « New ↓ » ; libellé à 18,5 du bord gauche de l'onglet, 12
 * du haut. Ligne catégorie et zones arrêtée à 8 de l'onglet (depuis le 23/12/2026 ; avant : la description).
 */
export const NEW_BADGES = {
  YES: {
    label: t.newBadge,
    width: 55,
    detailsInset: 55 + 8 - TRAILING_WIDTH,
    shape: require("../../../assets/icons/catalogue-badge-nouveau.svg"),
  },
  IN_PILE: {
    label: t.newInPileBadge,
    width: 69,
    detailsInset: 69 + 8 - TRAILING_WIDTH,
    shape: require("../../../assets/icons/catalogue-badge-nouveau-pile.svg"),
  },
} as const;
/** D-508 : case de sélection (Figma « DSF / Controls / Radio », `5544:4736`, `5544:4739`). */
const RADIO_CHECKED = require("../../../assets/icons/radio-selectionne.svg");
const RADIO_EMPTY = require("../../../assets/icons/radio-non-selectionne.svg");

const THUMBNAIL_SIZE = 54;
/** Coin replié (contre-recette n° 2) : côté de la zone triangulaire, découpe à 45°. */
const FOLDED_CORNER_SIZE = 18;
/** Photo à 8,5 dans une bordure de 0,5 — 9 du bord extérieur. [D-508 : 4 du bord — remplacé le 23/12/2026.] */
const CARD_BORDER = 0.5;
const CARD_INSET = 9;
const CARD_PADDING = CARD_INSET - CARD_BORDER;
/** Niveau sur la photo : pastille de 46 × 16 à 4 du bas et de la gauche, noir à 50 % (sans jeton d'opacité). */
const LEVEL_PILL = { width: 46, height: 16, inset: 4, surface: "rgba(0, 0, 0, 0.5)" } as const;
/** Pastille de la Catégorie : 20 de haut ; un nom très long laisse au moins 40 % de la ligne aux zones. */
const CATEGORY_PILL_HEIGHT = 20;
const CATEGORY_PILL_MAX_WIDTH = "60%";
const HIGHLIGHT_BORDER = 1.5;
/** D-508 : liseré existant (`color/cards/border`, #CCD1E0) à 50 % d'opacité, carte et feuilles de pile. */
const CARD_BORDER_COLOR = "rgba(204, 209, 224, 0.5)";
/** Figma : filet de 2, à 8 des cartes, du milieu de la première au milieu de la dernière carte. */
const RAIL_WIDTH = 2;
const RAIL_TO_CARD = spacing[8];
/** t-catalogue : plan de la zone de repli, au-dessus de toute carte d'une pile. */
const COLLAPSE_ZONE_Z = 1000;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actionError: {
    ...type.supporting,
    color: colors.danger,
    marginHorizontal: layout.screenGutter,
    marginBottom: spacing[8],
  },
  list: {
    paddingHorizontal: layout.screenGutter,
    paddingTop: spacing[4],
    paddingBottom: spacing[24],
  },
  item: {
    paddingBottom: ITEM_GAP,
  },
  viewport: {
    flex: 1,
  },
  memberSpacing: {
    paddingTop: MEMBER_GAP,
  },
  // Cadre de la carte portée : au-dessus des voisines (le `raised` du cadre porte le zIndex).
  liftedFrame: {
    zIndex: 2,
    elevation: 8,
  },
  lifted: {
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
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
  // D-508 : feuilles de pile de 72, blanches, liseré 0,5 à 50 % et même ombre que la carte (chaque couche ombre la suivante),
  // en retrait de 8 puis 16 (écarts conservés). [Figma `Pile — feuille 1/2` : bordure 1 `#E0E3ED`, sans ombre — remplacé.]
  leaf: {
    position: "absolute",
    height: CARD_HEIGHT,
    borderRadius: fixedRadii[12],
    borderWidth: CARD_BORDER,
    borderColor: CARD_BORDER_COLOR,
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // B06 : marge gauche entière de la pile déployée (du bord de l'écran au bord des cartes).
  collapseZone: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -layout.screenGutter,
    width: layout.screenGutter,
    // t-catalogue (06/11/2026) : au-dessus des cartes de la pile, ordonnées du dessus vers le dessous (`zIndex` décroissant) —
    // la zone de touche élargie vers la carte reste prioritaire. [Avant : 1 — remplacé.]
    zIndex: COLLAPSE_ZONE_Z,
  },
  clipFrame: {
    overflow: "hidden",
  },
  raisedFrame: {
    zIndex: 1,
  },
  // C1, C4 : filet de formation, à la place du filet d'une famille, vers la carte portée.
  formationRail: {
    position: "absolute",
    left: -RAIL_TO_CARD - RAIL_WIDTH,
    width: RAIL_WIDTH,
    borderRadius: 1,
    backgroundColor: colors.movementFamilyRail,
  },
  rail: {
    position: "absolute",
    top: CARD_HEIGHT / 2,
    bottom: CARD_HEIGHT / 2,
    right: RAIL_TO_CARD,
    width: RAIL_WIDTH,
    borderRadius: 1,
    backgroundColor: colors.movementFamilyRail,
  },
  variantChoices: {
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing[2],
    marginTop: spacing[2],
  },
  variantChoice: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: colors.movementLevelAction,
  },
  variantChoiceLeft: {
    borderBottomLeftRadius: fixedRadii[12],
  },
  variantChoiceRight: {
    borderBottomRightRadius: fixedRadii[12],
  },
  variantLabel: {
    ...type.swipeActionLabel,
    color: colors.background,
  },
  variantArrow: {
    width: 9,
    height: 12.6,
  },
  noticeAnchor: {
    position: "absolute",
    left: layout.screenGutter,
    right: layout.screenGutter,
    bottom: spacing[16],
    height: minTouchTarget,
  },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: colors.overlayScrim,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[24],
  },
  dialogCard: {
    width: dimensions.decisionDialog.width,
    maxWidth: "100%",
    backgroundColor: colors.background,
    borderRadius: dimensions.decisionDialog.radius,
    padding: dimensions.decisionDialog.padding,
    gap: dimensions.decisionDialog.gap,
  },
  dialogTitle: {
    ...type.modalTitle,
    color: colors.dialogTitleText,
    textAlign: "center",
  },
  dialogMessage: {
    ...type.dialogMessage,
    color: colors.dialogMessageText,
  },
  dialogAction: {
    height: dimensions.decisionDialog.actionHeight,
    borderRadius: dimensions.decisionDialog.actionRadius,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  dialogActionLabel: {
    ...type.button,
    color: colors.background,
  },
  // D-508 : `Carte — Mouvement` — fond blanc, liseré 0,5 à 50 %, rayon 12, ombre 8 % 0/2/10.
  // [B04 : fond `#F9FAFC`, liseré `#CCD1E0` plein — remplacé.]
  card: {
    height: CARD_HEIGHT,
    flexDirection: "row",
    alignItems: "flex-start",
    padding: CARD_PADDING,
    paddingRight: 0,
    borderRadius: fixedRadii[12],
    borderWidth: CARD_BORDER,
    borderColor: CARD_BORDER_COLOR,
    backgroundColor: colors.background,
    shadowColor: colors.movementCardShadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // D-508 : sélection pour une Séance par la case (Figma « Sélection » Vide / Cochée), à la place du chevron.
  // [PRE-9 A.2 : fond et contour de sélection (`colors.selectionSurface`, `colors.selection`) — remplacé.]
  choice: {
    width: 20,
    height: 20,
  },
  trailing: {
    width: TRAILING_WIDTH - CARD_BORDER,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    paddingRight: 4,
  },
  cardArchived: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  // Bibliothèques personnelles (Figma 12206:26333, « Carte — Mouvement » sélectionnée) : contour 1,5 bleu Kodjo, fond
  // #EAEAFF ; marge intérieure réduite d'autant (photo à 9 du bord extérieur, comme la carte normale).
  cardHighlighted: {
    borderWidth: HIGHLIGHT_BORDER,
    borderColor: colors.primary,
    backgroundColor: colors.contextBand,
    padding: CARD_INSET - HIGHLIGHT_BORDER,
    paddingRight: 0,
  },
  faded: {
    opacity: 0.6,
  },
  thumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: 10,
    overflow: "hidden",
  },
  thumbnailImage: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
  },
  thumbnailFallback: {
    backgroundColor: colors.surface,
  },
  // Bloc centré dans la carte : nom (18) à 15 du haut, 4 d'écart, ligne 2 (20) à 37 ; à 13 de la photo.
  texts: {
    flex: 1,
    alignSelf: "stretch",
    justifyContent: "center",
    gap: spacing[4],
    marginLeft: 13,
  },
  name: {
    ...type.compactCardTitle,
    color: colors.textPrimary,
  },
  // Dimensions minimales : à la taille de texte standard, exactement celles de Figma.
  levelPill: {
    position: "absolute",
    left: LEVEL_PILL.inset,
    bottom: LEVEL_PILL.inset,
    minWidth: LEVEL_PILL.width,
    minHeight: LEVEL_PILL.height,
    borderRadius: LEVEL_PILL.height / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LEVEL_PILL.surface,
  },
  level: {
    ...type.movementCardLevel,
    fontSize: 10,
    lineHeight: 12,
    color: colors.background,
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
  },
  categoryPill: {
    minHeight: CATEGORY_PILL_HEIGHT,
    maxWidth: CATEGORY_PILL_MAX_WIDTH,
    flexShrink: 0,
    justifyContent: "center",
    paddingHorizontal: spacing[8],
    borderRadius: CATEGORY_PILL_HEIGHT / 2,
  },
  categoryPillText: {
    ...type.movementCardLevel,
    fontSize: 11,
    lineHeight: 13,
  },
  zones: {
    ...type.movementCardDescription,
    flex: 1,
    color: colors.textSecondary,
  },
  // D-510 : l'onglet couvre le liseré et suit l'arrondi du coin bas droit de la carte (découpe propre au badge : l'ombre de
  // la carte reste intacte).
  newBadgeClip: {
    position: "absolute",
    top: -CARD_BORDER,
    left: -CARD_BORDER,
    right: -CARD_BORDER,
    bottom: -CARD_BORDER,
    borderRadius: fixedRadii[12],
    overflow: "hidden",
  },
  newBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    height: 32,
  },
  newBadgeShape: {
    position: "absolute",
    top: 0,
    left: 0,
    height: 32,
  },
  // D-510 : « New », Inter Medium 12, blanc, sans gras ni majuscules forcées. [Recette du 06/11 : rouge, « NEW » — remplacé.]
  newBadgeLabel: {
    ...type.movementCardLevel,
    position: "absolute",
    left: 18.5,
    top: 12,
    lineHeight: 16,
    color: colors.background,
  },
  // Positionné dans la boîte intérieure à la bordure : le contour de la carte reste continu ; le
  // rayon intérieur (rayon extérieur moins la bordure) épouse l'arrondi de l'angle.
  foldedCorner: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: FOLDED_CORNER_SIZE,
    height: FOLDED_CORNER_SIZE,
    borderBottomRightRadius: fixedRadii[12] - CARD_BORDER,
    overflow: "hidden",
  },
  foldedCornerTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: FOLDED_CORNER_SIZE,
    borderLeftColor: "transparent",
    borderBottomWidth: FOLDED_CORNER_SIZE,
    borderBottomColor: colors.primary,
  },
});
