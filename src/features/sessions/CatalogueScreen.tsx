import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NavigationContext } from "expo-router/react-navigation";
import {
  clearDisplayedNewMovements,
  consumeNewMovementScrollTarget,
  noteNewMovementsDisplayed,
  useNewMovementMarks,
} from "@/features/activities/newMovementMarks";
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { MovementCatalogueGrid } from "@/features/activities/MovementCatalogueGrid";
import { MovementCatalogueList, useMovementCatalogue } from "@/features/activities/MovementCatalogueList";
import { MovementCatalogueContext } from "@/features/activities/MovementCatalogueContext";
import { requestFilterSheet } from "@/features/activities/filterSheetRelay";
import { MOVEMENT_EDIT_MODE_PARAM } from "@/features/activities/MovementScreen";
import {
  countActiveFilters,
  EMPTY_MOVEMENT_FILTERS,
  movementDimensionSelection,
  movementResultCount,
  prunedGesturalFamilies,
  withMovementDimension,
  type MovementCatalogueFilters,
  type MovementDimension,
} from "@/features/activities/movementCatalogueView";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import { useBodyZonesReferentialState } from "@/features/activities/useBodyZonesReferential";
import { useCategoriesReferentialState } from "@/features/activities/useCategoriesReferential";
import { listAssignableCategories } from "@/domain/categories/Category";
import { listAssignableBodyZones } from "@/domain/body-zones/BodyZone";
import { SPECIALTY_GROUPS, userEquipmentValues } from "@/domain/catalogue/dimensionReferentials";
import { frozenSpecialtiesAfterEdit, toggledSessionSpecialty } from "@/domain/catalogue/sessionSpecialties";
import { dimensionBands, dimensionQuestion } from "@/features/catalogue/catalogueDimensionBands";
import {
  movementDimensionMenu,
  movementDimensionPills,
  sessionDimensionMenu,
  sessionDimensionPills,
  toggledSelection,
  type DimensionTexts,
} from "@/features/catalogue/catalogueDimensionMenus";
import { useMovementDimensions } from "@/features/catalogue/useMovementDimensions";
import { SessionServiceContext } from "@/features/sessions/SessionServiceContext";
import {
  DimensionFilterRow,
  DimensionMenu,
  DimensionPanelLayer,
  MENU_BOUNDS_MARGIN,
  type MenuAnchor,
  type PanelGeometry,
  type PillRect,
} from "@/shared/ui/CatalogueDimensionFilters";
import { TabsOverlaySlot, useTabsOverlayTop } from "@/shared/ui/TabsOverlayHost";
import { catalogueCompositionParams } from "@/features/sessions/compositionRoutePresentation";
import { SessionCatalogueList, firstScreenSessionPhotoSources } from "@/features/sessions/SessionCatalogueList";
import { useMediaPreviewsReady, useMediaUriResolver } from "@/features/activities/MediaPreview";
import {
  NO_SESSION_CHIPS,
  sessionCatalogueContext,
  sessionDimensionSelection,
  isOnlyMovementFormatsOn,
  sessionResultCount,
  withOnlyMovementFormats,
  withSessionDimension,
  type SessionDimension,
} from "@/features/sessions/sessionCatalogueContext";
import type { SessionCatalogueProjection } from "@/features/sessions/sessionCatalogueProjection";
import { countActiveSessionFilters, EMPTY_SESSION_FILTERS, effectiveSessionFilters, type SessionCatalogueFilters } from "@/features/sessions/sessionCatalogueFilters";
import { SessionCatalogueContextBand } from "@/features/sessions/SessionCatalogueContextBand";
import { useSessionCatalogue } from "@/features/sessions/useSessionCatalogue";
import { strings } from "@/shared/i18n";
import { catalogueColors, countLabel } from "@/shared/ui/catalogueContext";
import { SessionDraftContext } from "@/features/sessions/SessionDraftContext";
import { type ListGridView } from "@/shared/ui/ListGridToggle";
import { cachedProfileOf } from "@/features/preferences/ProfileService";
import { ProfileServiceContext } from "@/features/preferences/ProfileServiceContext";
import type { ProgramStatus } from "@/domain/programs/Program";
import { ProgramActiveCarousel, ProgramViewToggle, useProgramViewByStatus } from "@/features/programs/ProgramActiveCarousel";
import { ProgramCatalogueBody, ProgramContext, useProgramSummaries } from "@/features/programs/ProgramCatalogue";
import { programCounts, visiblePrograms } from "@/features/programs/programPresentation";
import { useOptionalProgramService } from "@/features/programs/ProgramServiceContext";
import { CONTEXT_BAND_FADE_HEIGHT } from "@/shared/ui/ScreenShell";
import { takePlanningNotice } from "@/features/planning/planningNotice";
import { PlanningNoticeHost } from "@/features/planning/PlanningNoticeHost";
import { catalogueArrivalSegment, noteCatalogueSegment } from "@/features/planning/calendarArrival";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { FadeOnKeyChange } from "@/shared/ui/Fade";
import { listContentKey } from "@/shared/ui/listContentKey";
import { TopTabPanes } from "@/shared/ui/TopTabPanes";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { colors, dimensions, layout, spacing, type } from "@/shared/ui/tokens";
import { traceLatency } from "@/shared/utils/latencyTrace";
import { databaseWriteVersion } from "@/shared/utils/writeVersion";

/**
 * Segment de TYPE de contenu du Catalogue (V2-CAT-01, D-108). Seuls `activities` et `sessions` sont fonctionnels ; `circuits` reste visible mais désactivé.
 * PRE-8 (B.3, relevé Niveaux du 25/10 §7) : `movements`, Catalogue d'entretien des Mouvements, ajouté en premier ; les autres segments sont inchangés.
 */
export type CatalogueContentType = "movements" | "sessions" | "programs";
// PRE-8 (epic E, E.4 et E.8-a, plan approuvé du 28/10) : trois segments, Mouvements / Séances /
// Programmes (visible, indisponible). Le segment Exercices est retiré ; les anciennes définitions
// restent consultables et modifiables depuis la sélection d'Exercices de la Composition (commande
// Modifier, option 1), sans migration. Créer ouvre la Composition existante sur le segment Séances.

/** D-734 : bandes de famille des fenêtres Matériel et Spécialité ; autres filtres : aucune (puces sans bande). */
function bandsProp(dimension: string) {
  const bands = dimensionBands(dimension);
  return bands === undefined ? {} : { bands };
}

/**
 * Écran du Catalogue des séances (T01-S06). Seul point d'appel à
 * `useFocusEffect` de la feature — `useSessionCatalogue` reste pur et ne
 * connaît pas la navigation.
 *
 * Le cadre commun (en-tête, sélecteur de filtres, bouton `+ Créer`) reste
 * affiché dans les quatre états ; seul le corps central varie. Confirmé par
 * `catalogue-vide.png`, qui montre ce cadre conservé même à vide (voir le
 * plan d'implémentation).
 *
 * Correction LAY-01 (Phase 1, `2026-09-03_P0-plan-correction-layout-controls.md`,
 * `[ChatGPT] PLAN_APPROVED — PHASE 1 ONLY — CATALOGUE VIDE`) : l'écran est
 * désormais recomposé selon `Shell / Screen — Context=On, Bottom=Navigation`
 * (doc12 §12.26) — Header fixe (titre) → séparateur → bande Context (bleu
 * très pâle, `colors.selectionSurface`, seul token pâle déjà existant dans
 * ce code [remplacé le 06/11/2026 par la couleur `context` du Catalogue, D-501/D-509]) contenant le sélecteur de filtres et `+ Créer` → corps. La
 * hauteur du Header utilise `dimensions.header.contentHeight` (déjà défini,
 * jamais utilisé jusqu'ici) plutôt qu'une valeur locale improvisée ; les
 * insets système réels remplacent la réserve `0–92` du gabarit Figma, comme
 * l'exige doc12 §12.26 (« les insets système réels remplacent les réserves
 * de Safe Area lors de l'implémentation »). Aucune logique de données
 * modifiée — uniquement la structure visuelle et le regroupement des
 * éléments déjà existants.
 */

export function CatalogueScreen() {
  const router = useRouter();
  // Règle du 06/11/2026 : brouillon de séance au niveau de l'application, remis à zéro par « Créer » (absent : écran isolé).
  const sessionDraft = useContext(SessionDraftContext);
  // V2-CAT-01 (UI-CAT-R-005/006) : signal PONCTUEL, jamais persistant,
  // envoyé exclusivement par `CompositionScreen.handleSave` (ex-`CategoriesScreen`, supprimé par Q54) (`dismissTo`)
  // après un enregistrement réussi — force le retour déterministe sur
  // `Séances`, indépendamment du segment actif avant l'ouverture du
  // parcours de création. Absent de tout autre appelant : la restauration
  // normale du segment pendant l'aller-retour courant (édition d'une
  // Activité, sélection multiple…) n'est jamais affectée.
  const params = useLocalSearchParams<{ catalogueSegment?: string }>();
  const sessionCatalogue = useSessionCatalogue({ forCatalogue: true });
  // T01-S10/V2-CAT-01 (D-108) : `Séances` sélectionné par défaut à
  // l'ouverture et après relance complète — aucun segment n'est persisté.
  const [activeSegment, setActiveSegment] = useState<CatalogueContentType>("sessions");
  // D-562 (23/11/2026) : segment affiché, pour l'onglet ouvert en arrivant dans le calendrier (Programmes → Plan).
  useEffect(() => noteCatalogueSegment(activeSegment), [activeSegment]);
  // Étiquettes des Séances (24/12/2026) : état de l'écran, conservé au retour, jamais persisté. [Vue « Un exercice | Plusieurs » —
  // remplacée sur cet écran.]
  // D-723 (Hermann, 27/12/2026) : « Toutes (N) » et la rangée des étiquettes sont retirées ; plus aucune étiquette active.
  const sessionChips = NO_SESSION_CHIPS;
  // E.6 : filtres des Séances, état de l'écran (conservé au retour, perdu au relancement) ; aucun
  // filtre : Actives. Réinitialiser ne touche pas la vue (Q-E3, Q-E4).
  // D-722 § 4 (27/12/2026) : un seul état de filtres, partagé par la feuille globale et les pastilles.
  const [sessionFilters, setSessionFilters] = useState<SessionCatalogueFilters>(EMPTY_SESSION_FILTERS);
  // PRE-4 story 4.1 (AC1) : verrou synchrone contre le double appui sur
  // l'ouverture de l'Éditeur, en création (`Créer`, option `Un nouvel
  // exercice`) comme en modification (carte Exercice). Armé au premier appui,
  // avant tout rendu ; réarmé au focus suivant de l'écran (retour de
  // l'Éditeur), jamais au blur : deux appuis rapprochés, même sur deux
  // points d'entrée différents, n'empilent qu'un seul Éditeur.
  const isOpeningEditorRef = useRef(false);
  const [planningNotice, setPlanningNotice] = useState<string | null>(null);
  // Décision de Hermann du 16/11/2026 (ch07, « Catalogue des Mouvements — présentation en grille » ; CE-MVT-03, Bascule) :
  // catalogue des Mouvements en liste ou en grille, choix mémorisé dans le Profil (`movementCatalogueGridEnabled`, migration030).
  // Sans service de Profil (tests d'écran), la liste d'origine, sans mémorisation. `null` : choix pas encore lu (rien n'est
  // rendu, pour ne pas montrer la liste avant la grille mémorisée).
  const profileService = useContext(ProfileServiceContext);
  // Affichage en un temps (Hermann, 27/12/2026, « Tu peux lancer l'inventaire ») : Profil en mémoire (`cachedProfile`) — liste ou grille
  // mémorisée connue dès le premier rendu, sans attente.
  const [movementView, setMovementView] = useState<ListGridView | null>(() => {
    if (profileService === null) return "LIST";
    const known = cachedProfileOf(profileService);
    return known === undefined ? null : known.movementCatalogueGridEnabled ? "GRID" : "LIST";
  });
  useEffect(() => {
    if (profileService === null) return;
    let active = true;
    profileService
      .getProfile()
      .then((profile) => {
        if (active) setMovementView((current) => current ?? (profile.movementCatalogueGridEnabled ? "GRID" : "LIST"));
      })
      .catch(() => {
        if (active) setMovementView((current) => current ?? "LIST");
      });
    return () => {
      active = false;
    };
  }, [profileService]);
  const chooseMovementView = useCallback(
    (view: ListGridView) => {
      setMovementView(view);
      // Échec d'écriture : la présentation choisie reste affichée pour cette session (aucun message inventé).
      profileService?.setPreference("movementCatalogueGridEnabled", view === "GRID").catch(() => undefined);
    },
    [profileService],
  );
  // PRE-8 (B.3) : relecture du Catalogue des Mouvements à chaque retour au premier plan.
  const [movementsReloadToken, setMovementsReloadToken] = useState(0);
  // PRE-8 (B.7, arbitrage Q2 du 27/10) : filtres des Mouvements conservés pendant la session (état de
  // l'écran, jamais persisté), réinitialisés au relancement ; aucun filtre : Actifs seul.
  const [movementFilters, setMovementFilters] = useState<MovementCatalogueFilters>(EMPTY_MOVEMENT_FILTERS);
  // Recette A/B (D05) : libellés des critères choisis, pour le résumé de la commande étendue ; hors catégories depuis le
  // 23/12/2026 (elles se lisent, actives, dans la ligne des catégories).
  // Recette A/B (D02) : recherche des Mouvements dans la zone de contexte, conservée pendant la
  // session comme les filtres.
  const [movementQuery, setMovementQuery] = useState("");
  // PRE-9 CAT.1 (CE-CAT-CTX-01) : compteur « familles » / « mouvements » actif (état de l'écran,
  // jamais persisté, cumulé à la recherche et aux filtres) et compteurs de la liste affichée.
  // D-722 (27/12/2026) : « Familles (N) » retiré ; plus de compteur actif. [Compteur « familles » de la ligne 2 — remplacé.]
  const movementCounter = null;
  // D-722 : résumé « N résultats » retiré avec la ligne 2 ; la liste n'a plus à le remonter. [Résumé `movementSummary` — remplacé.]
  // D-510 (Hermann, 06/11/2026 ; KODJO-Badge-Nouveau-catalogue-mouvements-2026-11-06) : badge « New » des fiches créées
  // (bouton +, Ajouter un niveau, duplication, Composition) — état d'affichage en mémoire, commun à l'application
  // (`newMovementMarks`), jamais persisté. La vue Mouvements affichée déclare les marques qu'elle montre ; la quitter (onglets
  // du haut, barre du bas) les retire. [Recette du 06/11 (t-niveau) : état propre à l'écran, reconnu par comparaison de deux
  // lectures du Catalogue après Créer ou Ajouter un niveau depuis la liste — remplacé : ni Ajouter un niveau depuis la fiche, ni
  // la duplication, ni la Composition n'étaient reconnus.]
  const newMovementMarks = useNewMovementMarks();
  // Écran au premier plan (posé par l'effet de focus ci-dessous) : une fiche ouverte au-dessus du Catalogue le masque.
  const screenFocused = useRef(false);
  const [focusCount, setFocusCount] = useState(0);
  useEffect(() => {
    if (screenFocused.current && activeSegment === "movements") noteNewMovementsDisplayed();
  }, [activeSegment, newMovementMarks.ids, focusCount]);
  // t-niveau : changer d'onglet par la barre du bas retire les pastilles ; ouvrir une fiche (pile au-dessus des onglets) non.
  // Contexte de navigation de l’onglet (absent hors navigateur, par exemple dans un test isolé).
  const navigation = useContext(NavigationContext);
  // Contre-recette du 23/11/2026 (constats f et g — Hermann : « Aller de l'écran du Plan vers le catalogue doit amener à l'écran
  // des programmes » ; « aller de l'écran de l'agenda vers le catalogue doit amener à l'écran des séances ») : sens inverse de
  // D-562, arrivée par la barre de navigation depuis le calendrier ; depuis le Journal ou un autre onglet, segment inchangé.
  useEffect(() => {
    if (navigation === undefined) return undefined;
    const tab = navigation as unknown as {
      addListener: (event: "tabPress", handler: () => void) => () => void;
      isFocused: () => boolean;
    };
    return tab.addListener("tabPress", () => {
      const arrival = tab.isFocused() ? null : catalogueArrivalSegment();
      if (arrival !== null) setActiveSegment(arrival);
    });
  }, [navigation]);
  const changeSegment = (segment: CatalogueContentType) => {
    traceLatency(`Catalogue : appui sur le segment ${segment}`, { press: true });
    // t-niveau : changer de vue par la barre du haut retire les pastilles.
    if (segment !== activeSegment) clearDisplayedNewMovements();
    // Onglets gardés en mémoire (Hermann, 27/12/2026) : un menu ancré ouvert dans le segment quitté se ferme (il ne reste pas ouvert,
    // masqué, pour réapparaître au retour).
    if (segment !== activeSegment) setOpenMenu(null);
    if (activeSegment === "programs" && segment !== "programs") resetProgramDisplay();
    setActiveSegment(segment);
  };
  // PRE-9 CAT.1 : recherche des Séances dans la zone de contexte, conservée comme les filtres.
  const [sessionQuery, setSessionQuery] = useState("");
  // PROG-CAT-01 (CE-PROG-01, D-545) : statut affiché (Actifs par défaut) et recherche, état de l'écran, jamais persistés.
  const programService = useOptionalProgramService();
  const programCatalogue = useProgramSummaries(programService);
  const [programStatus, setProgramStatus] = useState<ProgramStatus>("ACTIVE");
  const [programQuery, setProgramQuery] = useState("");
  // Règle « Performance des listes » (Hermann, 27/12/2026, règles 8 et 14) : la saisie s'affiche aussitôt dans la zone de contexte ;
  // les listes suivent la recherche en différé (`useDeferredValue`), sans bloquer la frappe ni redessiner la liste à chaque
  // caractère pendant la saisie. Résultat identique une fois la saisie rendue. Classe D.
  const listedMovementQuery = useDeferredValue(movementQuery);
  const listedSessionQuery = useDeferredValue(sessionQuery);
  const listedProgramQuery = useDeferredValue(programQuery);
  // D-721 (Hermann, 24/12/2026) : bascule « Liste | Carrousel ». Recette du 25/12/2026 : carrousel par défaut pour les actifs, liste pour les
  // terminés ; vue choisie propre à chaque onglet. [La liste, vue au lancement — remplacé.]
  const [programView, setProgramView, resetProgramViews] = useProgramViewByStatus(programStatus);
  // Recette du 26/12/2026, écart c (Hermann : « Quand on quitte l'écran du catalogue des programmes, et qu'on y retourne, la vue par
  // défault doit être Actif + Carrousel. ») : quitter les programmes (autre segment du haut, autre onglet du bas) rétablit « Actifs » et
  // la vue par défaut de chaque onglet ; une fiche ouverte au-dessus du catalogue (programme, création, filtres) garde l'affichage.
  // [Onglet et vues gardés tant que l'écran restait monté — remplacé.]
  // Règle « Performance des listes » (Hermann, 27/12/2026, règle 12 : « Pas d'écriture de ref pendant le rendu ») : la remise à
  // zéro est faite directement par l'écouteur de sortie d'onglet et par le changement de segment.
  // [Ref réécrite à chaque rendu — remplacé : l'écran n'était pas compilé par le React Compiler. Classe D.]
  const resetProgramDisplay = () => {
    setProgramStatus("ACTIVE");
    resetProgramViews();
  };
  // t-niveau (déplacé le 27/12/2026, inchangé) : quitter l'onglet du Catalogue retire les pastilles et rétablit l'affichage des
  // programmes.
  useEffect(
    () =>
      navigation?.addListener("blur", () => {
        const tabs = navigation.getState();
        const focusedTab = tabs?.routes[tabs.index]?.name;
        if (focusedTab !== undefined && focusedTab !== CATALOGUE_TAB_ROUTE) {
          clearDisplayedNewMovements();
          setProgramStatus("ACTIVE");
          resetProgramViews();
        }
      }),
    [navigation, resetProgramViews],
  );
  const reloadPrograms = programCatalogue.reload;
  // Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS (mode d'apparition identique à la fiche des
  // mouvements du questionnaire par exemple) […] Catalogue des mouvements : Filtres […] Catalogue des séances :
  // Filtres ») : feuille native iOS (route `catalogue-filters`) ; ✓ applique ici, ✕ ferme sans appliquer.
  const openMovementFilters = () => {
    requestFilterSheet({
      kind: "movements",
      filters: movementFilters,
      onApply: (filters) => applyMovementFilters(filters),
      // D-722 § 5 : pied de la feuille — même total que la liste.
      countOf: (filters) => movementResultCount(movementEntries, listedMovementQuery, prunedGesturalFamilies(movementEntries, filters, movementDimensions), movementDimensions),
      userEquipment,
      // D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres, bandes illustrées et bouton « Voir les N mouvements ».
      aligned: true,
    });
    router.push("/catalogue-filters");
  };
  const openSessionFilters = () => {
    requestFilterSheet({
      kind: "sessions",
      filters: sessionFilters,
      onApply: (filters) => setSessionFilters(filters),
      countOf: (filters) => sessionResultCount(sessionProjections, listedSessionQuery, filters),
      userEquipment,
      // D-734, compléments § 4 (Hermann, 02/01/2027) : grande fenêtre Filtres, bandes illustrées et bouton « Voir les N séances ».
      aligned: true,
    });
    router.push("/catalogue-filters");
  };

  const { reload: reloadSessions, cancelPending: cancelPendingSessions } = sessionCatalogue;

  // D-722 / D-723 (Hermann, 27/12/2026 : « la logique de filtrage existe déjà. Tu la vérifies, tu la réutilises, tu la complètes ») —
  // pastilles de dimension et menus ancrés, sur les filtres existants des deux catalogues. Les chiffres des puces, le placeholder de la
  // recherche et le pied des menus sont dérivés de la même liste que celle affichée.
  const movementEntriesState = useMovementCatalogue(movementsReloadToken, true).state;
  const movementEntries = movementEntriesState.status === "ready" ? movementEntriesState.entries : NO_ENTRIES;
  const movementDimensions = useMovementDimensions(movementsReloadToken);
  const activityService = useActivityDefinitionService();
  const categoriesState = useCategoriesReferentialState(activityService, movementsReloadToken, true);
  const bodyZonesState = useBodyZonesReferentialState(movementsReloadToken, true);
  const categoriesReferential = categoriesState.categories;
  const bodyZonesReferential = bodyZonesState.zones;
  // Constat de Hermann du 27/12/2026 (vidéo iPhone, bascule Liste ↔ Grille : « Le contenu des écrans du catalogue des séances et des
  // mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. ») — règle « Affichage en un temps », règle 4 : entrées,
  // catégories et zones déjà lues par l'écran, données à la liste ou à la grille montée ensuite. La bascule écrit la vue dans le Profil,
  // ce qui périme les lectures gardées : la vue montée repartait d'un état vide (cartes, puis catégorie et zones). Elle relit ensuite
  // comme avant (aucune lecture de plus).
  const knownMovements = {
    entries: movementEntriesState.status === "ready" ? movementEntriesState.entries : undefined,
    categories: categoriesState.loaded ? categoriesReferential : undefined,
    bodyZones: bodyZonesState.loaded ? bodyZonesReferential : undefined,
  };
  // Mémorisé par le React Compiler (aucun `useMemo` manuel).
  // Liste de Hermann du 27/12/2026 : « Les matériels créés par l'utilisateur sont conservés, en fin de liste et hors famille, comme les
  // zones » — matériel actif lu avec les dimensions (aucune lecture de plus).
  const referentials = {
    categories: listAssignableCategories(categoriesReferential),
    bodyZones: listAssignableBodyZones(bodyZonesReferential),
    equipment: movementDimensions.equipment ?? [],
  };
  const userEquipment = userEquipmentValues(referentials.equipment);
  const sessionProjections = sessionCatalogue.state.status === "ready" ? sessionCatalogue.state.sessions : NO_SESSIONS;
  // Retirer une zone retire ses familles gestuelles (D-722 § 4).
  const applyMovementFilters = (next: MovementCatalogueFilters) => setMovementFilters(prunedGesturalFamilies(movementEntries, next, movementDimensions));
  const [openMenu, setOpenMenu] = useState<OpenMenu | null>(null);
  const sessionService = useContext(SessionServiceContext);
  const tDimensions = strings.screens.catalogueContext.dimensions;
  const dimensionTexts: DimensionTexts = {
    labels: tDimensions,
    clearPill: (dimension) => tDimensions.clearPill.replace("{dimension}", dimension),
    onlyFormats: { one: tDimensions.onlyFormatsPillOne, many: tDimensions.onlyFormatsPillMany },
  };
  // Refonte du 27/12/2026 (Hermann : « oui » à « Un seul composant pour le panneau de filtre ») : géométrie du panneau d'une seule
  // source, la mesure du cadre (rangée ou pastille de la carte), prise à l'ouverture ; défilement de la rangée lu sur le fil UI (la
  // pointe et le voile le suivent sans rendu de l'écran). [Point touché puis mesure de la pastille, défilement copié dans l'état de
  // l'écran (`pillsScroll`, `scrollAtOpen`) — remplacé.]
  const [panelGeometry, setPanelGeometry] = useState<{ readonly owner: OpenMenu["catalogue"]; readonly geometry: PanelGeometry } | null>(null);
  const openPill = (catalogue: "movements" | "sessions", dimension: string) => {
    setOpenMenu((current) => (current !== null && current.catalogue === catalogue && current.dimension === dimension ? null : { catalogue, dimension }));
  };
  const catalogueSegmentParam = params.catalogueSegment;
  // Règle « Performance des listes » (Hermann, 27/12/2026, règle 4 : « Un retour au premier plan ne relit que si une écriture a eu
  // lieu depuis la dernière lecture […]. L'écran garde l'affichage précédent pendant une relecture. Seul le contenu visible est
  // relu, par exemple le segment affiché. ») : Séances et Programmes sont lus au premier affichage de l'écran (comme avant, pour
  // qu'aucun segment ne s'ouvre vide), puis relus au retour au premier plan et au changement de segment seulement s'ils sont
  // affichés et périmés — une écriture en base a eu lieu depuis leur lecture (`writeVersion` : édition d'une séance, archivage,
  // import de bibliothèque, programme…), ou le jour a changé (programmes). Une lecture interrompue (sortie de l'écran) ou en échec
  // est périmée. Sans suivi des écritures (tests), relecture à chaque fois, comme avant. Les Mouvements gardent leur jeton à chaque
  // retour (cartes refermées) ; leur lecture est gardée par le service (`MovementCatalogueService.listEntries`).
  // [Séances et Programmes relus à chaque retour au premier plan, quel que soit le segment affiché — remplacé. Classe D.]
  const segmentReads = useRef<{ sessions: string | null; programs: string | null }>({ sessions: null, programs: null });
  const segmentsPrefetched = useRef(false);
  const sessionsInFlight = useRef(false);
  const shownSegment = useRef<CatalogueContentType>(activeSegment);
  const refreshSegment = useCallback(
    (segment: "sessions" | "programs", force: boolean) => {
      const version = databaseWriteVersion();
      const key = version === null ? null : segment === "programs" ? `${version}|${programService?.today() ?? ""}` : String(version);
      if (!force && key !== null && segmentReads.current[segment] === key) return;
      segmentReads.current[segment] = key;
      if (segment === "sessions") {
        sessionsInFlight.current = true;
        reloadSessions();
      } else {
        reloadPrograms();
      }
    },
    [programService, reloadPrograms, reloadSessions],
  );
  const sessionState = sessionCatalogue.state;
  useEffect(() => {
    // Lecture des Séances arrivée (ou première image) ; en échec, périmée.
    sessionsInFlight.current = false;
    if (sessionState.status === "error") segmentReads.current.sessions = null;
  }, [sessionState]);
  const programsFailed = programCatalogue.failed;
  useEffect(() => {
    if (programsFailed) segmentReads.current.programs = null;
  }, [programsFailed]);
  useEffect(() => {
    shownSegment.current = activeSegment;
    if (screenFocused.current && (activeSegment === "sessions" || activeSegment === "programs")) refreshSegment(activeSegment, false);
  }, [activeSegment, refreshSegment]);
  useFocusEffect(
    useCallback(() => {
      isOpeningEditorRef.current = false;
      screenFocused.current = true;
      // d3 (23/11) : message laissé par une feuille qui vient de se fermer.
      const pendingNotice = takePlanningNotice();
      if (pendingNotice !== null) setPlanningNotice(pendingNotice);
      setFocusCount((current) => current + 1);
      setMovementsReloadToken((current) => current + 1);
      if (!segmentsPrefetched.current) {
        segmentsPrefetched.current = true;
        refreshSegment("sessions", false);
        refreshSegment("programs", false);
      } else if (shownSegment.current === "sessions" || shownSegment.current === "programs") {
        refreshSegment(shownSegment.current, false);
      }
      // Consommé une seule fois : `setParams` l'efface immédiatement, pour
      // qu'un focus ultérieur SANS nouveau signal (retour d'édition d'une
      // Activité, par exemple) ne réapplique jamais ce forçage.
      if (catalogueSegmentParam === "sessions") {
        setActiveSegment("sessions");
        router.setParams({ catalogueSegment: undefined });
      }
      return () => {
        screenFocused.current = false;
        // Lecture des Séances interrompue : à refaire au prochain affichage.
        if (sessionsInFlight.current) segmentReads.current.sessions = null;
        cancelPendingSessions();
      };
    }, [
      refreshSegment,
      cancelPendingSessions,
      catalogueSegmentParam,
      router,
    ]),
  );

  const t = strings.screens.sessions;
  // PRE-9 CAT.1 (§4, §5) : liste des Séances, nombre de « Toutes » et formats des étiquettes d'une même dérivation.
  const sessionContext =
    sessionCatalogueContext(sessionCatalogue.state.status === "ready" ? sessionCatalogue.state.sessions : [], {
      query: listedSessionQuery,
      filters: sessionFilters,
      view: null,
      chips: sessionChips,
    });
  const sessionCountsKnown = sessionCatalogue.state.status === "ready" || sessionCatalogue.state.status === "empty";
  // Constat de Hermann du 27/12/2026 (« Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois,
  // je pensais que c'était réglé. ») — règle « Affichage en un temps », règle 5 : les cartes du premier écran attendent les miniatures de
  // leurs photos (même cache que les vignettes, aucun chargement en double) ; déjà en mémoire, la liste est là dès le premier rendu. Une
  // fois montrée, la liste reste affichée (relectures, recherche, filtres : les nouvelles cartes chargent leurs photos comme avant).
  // [Liste montrée dès la lecture, places réservées grises puis photos — remplacé.]
  const resolveMediaUri = useMediaUriResolver();
  const sessionPhotosReady = useMediaPreviewsReady(firstScreenSessionPhotoSources(sessionContext.visible, resolveMediaUri));
  const [sessionListShown, setSessionListShown] = useState(false);
  const sessionsReady = sessionCatalogue.state.status === "ready" && (sessionListShown || sessionPhotosReady);
  if (sessionsReady && !sessionListShown) setSessionListShown(true);
  const movementTotal = movementResultCount(movementEntries, listedMovementQuery, movementFilters, movementDimensions);
  // T01-S10/V2-CAT-01 (D-108, plan §4.1) : le titre suit le segment actif —
  // `Catalogue des séances` / `Catalogue des activités` / `Catalogue des
  // circuits`, un mapping RÉEL des trois segments même si `Circuits` reste
  // désactivé et donc inatteignable via l'interface (revue 5732014381,
  // obligation 2).
  const title =
    activeSegment === "movements"
      ? strings.screens.movement.catalogue.title
      : activeSegment === "programs"
        ? t.programsTitle
        : t.title;
  // D-501 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §3) : couleurs du Catalogue actif —
  // `background` pour le fond d'écran (barre d'état et en-tête fixe compris) et le fondu au-dessus de la navigation,
  // `context` pour la zone de contexte et l'onglet sélectionné (D-502).
  const palette = catalogueColors(activeSegment);

  const openMovement = (movementId: string | null) => {
    if (isOpeningEditorRef.current) {
      return;
    }
    isOpeningEditorRef.current = true;
    // Recette A/B (F07) : depuis le Catalogue des Mouvements, la fiche s’ouvre directement en
    // édition (un Mouvement archivé reste consultable seulement, B.8).
    router.push(
      movementId === null ? "/movement" : { pathname: "/movement", params: { movementId, mode: MOVEMENT_EDIT_MODE_PARAM } },
    );
  };

  // PRE-8 (B.3, CE-MVT-01 §3) : sur le segment Mouvements, `Créer` ouvre la fiche d'un Mouvement
  // nouveau. PRE-8 (E.4) : sur le segment Séances, `Créer` ouvre directement la Composition existante
  // (plus d'arbre d'options : le Catalogue autonome des Exercices est retiré). Même verrou de double
  // appui, réarmé au focus suivant.
  const handleCreatePress = () => {
    if (activeSegment === "movements") {
      openMovement(null);
      return;
    }
    if (activeSegment === "programs") {
      // D-704 (Hermann, 15/12/2026) : « Créer un programme » ouvre la page « Nouveau programme » (choix du format). [Écran du programme
      // en création, directement — remplacé.]
      if (isOpeningEditorRef.current) return;
      isOpeningEditorRef.current = true;
      router.push("/program-new");
      return;
    }
    if (isOpeningEditorRef.current) {
      return;
    }
    isOpeningEditorRef.current = true;
    // Complément du 5 novembre 2026 (Hermann, §1–§2, CE-CREATION-01) : « Créer » ouvre la modale de création commune
    // (Exercice libre et Formats) sur un nouveau brouillon de Séance, en mémoire ; rien n'est enregistré avant la
    // validation de la Composition. Règle de Hermann du 06/11/2026 (registre ch07 : aucun écran ouvert par anticipation) :
    // la modale s'ouvre directement au-dessus du Catalogue ; la Composition n'apparaît qu'après une validation.
    // [Référence du 02/11 : « Créer » ouvrait directement la Composition ; 05/11 : Composition `create=1` ouverte d'avance
    // sous la modale — remplacés.]
    sessionDraft?.resetDraft();
    router.push("/formats-window");
  };

  // PROG-CAT-01 (CE-PROG-02, D-548) : création et configuration dans la modale `program-sheet`, au-dessus du catalogue. D-696
  // (13/12/2026) : la copie a sa propre feuille, ouverte par le catalogue des programmes (`ProgramCopySheet`). [Copie dans la modale
  // `program-sheet` (`duplicateOf`) — remplacé.]
  const openProgram = (params: { readonly programId?: string }) => {
    if (isOpeningEditorRef.current) return;
    isOpeningEditorRef.current = true;
    router.push({ pathname: "/program-sheet", params });
  };
  const today = programService?.today() ?? "";
  // Liste et carrousel : programmes de l'onglet affiché, avec la recherche de la zone de contexte (même référence tant que rien ne change :
  // cartes du carrousel non relues). Recette du 25/12/2026 (Hermann : « l'option actifs - terminés doit être indépendante du format
  // d'affichage liste - carrousel »). [Carrousel : actifs seulement ; « Terminés » repassait à la liste, le carrousel sélectionnait
  // « Actifs » — remplacé.]
  const shownPrograms = useMemo(
    () => (programCatalogue.summaries === null ? [] : visiblePrograms(programCatalogue.summaries, programStatus, listedProgramQuery, today)),
    [programCatalogue.summaries, programStatus, listedProgramQuery, today],
  );
  const programCountsValue =
    programCatalogue.summaries === null ? null : programCounts(programCatalogue.summaries.map((summary) => summary.program), today);

  // D-722 § 3 / D-723 § 3 : menu ancré de la pastille ouverte (ou de la pastille Spécialité d'une carte de séance).
  const [menuHostTop, setMenuHostTop] = useState(0);
  const menuHost = useRef<View>(null);
  // Le menu est rendu dans la couche des onglets : son repère est le haut de cette couche (voir `useTabsOverlayTop`).
  const overlayTop = useTabsOverlayTop();
  // Hermann, 27/12/2026 : « la fenêtre peut être agrandi si nécessaire » — place des fenêtres : du bas de la zone de contexte (haut
  // du corps, remonté sous sa part fondue) au haut de la barre d'onglets, moins une marge.
  const [contextBottom, setContextBottom] = useState(0);
  const body = useRef<View>(null);
  const { height: windowHeight } = useWindowDimensions();
  const menuBounds = { top: contextBottom + MENU_BOUNDS_MARGIN, bottom: windowHeight - navigationBarTotalHeight() - MENU_BOUNDS_MARGIN };
  const panel = ((): { readonly key: string; readonly anchorKey: string | null; readonly render: (anchor: MenuAnchor) => ReactNode } | null => {
    if (openMenu === null) return null;
    const close = () => setOpenMenu(null);
    const key = `${openMenu.catalogue}:${openMenu.dimension}`;
    if (openMenu.catalogue === "movements" && activeSegment === "movements") {
      const dimension = openMenu.dimension as MovementDimension;
      const selection = movementDimensionSelection(movementFilters, dimension);
      const groups = movementDimensionMenu(dimension, referentials, movementEntries, listedMovementQuery, movementFilters, movementDimensions);
      const counts = new Map(groups.flatMap((group) => group.options.map((option) => [option.id, option.count] as const)));
      return { key, anchorKey: dimension, render: (anchor) => (
        <DimensionMenu
          anchor={anchor}
          title={dimensionQuestion(dimension, "movements", tDimensions)}
          groups={groups}
          selected={selection}
          onToggle={(id) => applyMovementFilters(withMovementDimension(movementFilters, dimension, toggledSelection(selection, id, counts.get(id) ?? null)))}
          // D-734 (Hermann, 02/01/2027) : « Effacer » propre au filtre, visible seulement avec un choix ; bouton « Voir les N mouvements »
          // qui ferme la fenêtre, à la place du pied « N mouvements correspondants » / « Effacer (N) ».
          footerLabel={null}
          footerAction={null}
          clearAction={
            selection.size === 0
              ? null
              : { label: tDimensions.clearFilter, onPress: () => applyMovementFilters(withMovementDimension(movementFilters, dimension, new Set())) }
          }
          resultButton={{ label: countLabel(movementTotal, { one: tDimensions.showMovementsOne, many: tDimensions.showMovementsMany }), onPress: close }}
          {...bandsProp(dimension)}
          onDismiss={close}
          testID="movement-dimension-menu"
        />
      ) };
    }
    if (openMenu.catalogue === "sessions" && activeSegment === "sessions") {
      const dimension = openMenu.dimension as SessionDimension;
      const selection = sessionDimensionSelection(sessionFilters, dimension);
      const groups = sessionDimensionMenu(dimension, referentials, sessionProjections, listedSessionQuery, sessionFilters);
      const counts = new Map(groups.flatMap((group) => group.options.map((option) => [option.id, option.count] as const)));
      return { key, anchorKey: dimension, render: (anchor) => (
        <DimensionMenu
          anchor={anchor}
          title={dimensionQuestion(dimension, "sessions", tDimensions)}
          groups={groups}
          selected={selection}
          onToggle={(id) => setSessionFilters(withSessionDimension(sessionFilters, dimension, toggledSelection(selection, id, counts.get(id) ?? null)))}
          // D-734 : « Effacer » propre au filtre et bouton « Voir les N séances » qui ferme la fenêtre.
          footerLabel={null}
          footerAction={null}
          clearAction={
            selection.size === 0
              ? null
              : { label: tDimensions.clearFilter, onPress: () => setSessionFilters(withSessionDimension(sessionFilters, dimension, new Set())) }
          }
          resultButton={{ label: countLabel(sessionContext.visible.length, { one: tDimensions.showSessionsOne, many: tDimensions.showSessionsMany }), onPress: close }}
          {...bandsProp(dimension)}
          // D-731 : ligne « Uniquement ces formats » du menu Format, seulement avec au moins un format coché.
          onlyFormats={
            dimension === "formats"
              ? {
                  label: tDimensions.onlyFormats,
                  help: tDimensions.onlyFormatsHelp,
                  value: isOnlyMovementFormatsOn(sessionFilters),
                  onChange: (only) => setSessionFilters(withOnlyMovementFormats(sessionFilters, only)),
                }
              : null
          }
          onDismiss={close}
          testID="session-dimension-menu"
        />
      ) };
    }
    if (openMenu.catalogue === "sessionSpecialties" && activeSegment === "sessions") {
      // D-722 § 6 (Hermann, 27/12/2026 : « Une modification manuelle les fige et les stocke. « Recalculer », ou une sélection vidée, les
      // rend au calcul. ») : menu des spécialités d'une séance, sans chiffres ; « Recalculer » seulement si elles sont figées.
      const session = sessionProjections.find((item) => item.id === openMenu.dimension);
      if (session === undefined) return null;
      const current = session.specialtyIds ?? [];
      const store = (next: readonly string[] | null) => {
        if (sessionService === null) return;
        sessionService.setSessionSpecialties(session.id, next).then(
          () => refreshSegment("sessions", true),
          (error: unknown) => console.error("Les spécialités de la séance n'ont pas pu être enregistrées.", error),
        );
      };
      return { key, anchorKey: null, render: (anchor) => (
        <DimensionMenu
          anchor={anchor}
          title={tDimensions.menuTitles.sessionSpecialties}
          groups={SPECIALTY_GROUPS.map((group) => ({ id: group.id, label: group.label, options: group.values.map((value) => ({ id: value.id, label: value.label, count: null })) }))}
          selected={new Set(current)}
          onToggle={(id) => store(frozenSpecialtiesAfterEdit(toggledSessionSpecialty(current, id)))}
          footerLabel={null}
          footerAction={session.specialtiesFrozen === true ? { label: tDimensions.recompute, onPress: () => store(null) } : null}
          onDismiss={close}
          // Hermann, 27/12/2026 : « Il faut un voile pour le second menu » — voile sur tout l'écran sauf la pastille de la carte ;
          // fermeture inchangée (chaque choix est déjà enregistré à l'appui).
          testID="session-specialties-menu"
        />
      ) };
    }
    return null;
  })();

  return (
    // Haut d'écran partagé `TabbedScreen` (Hermann, 19/11/2026, choix B : « ET APPLIQUE LE PARTOUT OÙ IL DOIT ÊTRE
    // UTILISÉ ») : assemblage inchangé, désormais porté par le composant.
    // PRE-9 CAT.1 (CE-CAT-CTX-01 : « Masquer le titre de page individuel dans les deux Catalogues ») : l'en-tête porte la
    // navigation des Catalogues Mouvements / Séances / Programmes à la place du titre. D-502 (Hermann, 06/11/2026) : trois
    // onglets à emplacements fixes, l'onglet sélectionné prend la couleur `context` du Catalogue et se raccorde à la zone de
    // contexte. [Avant (recette CAT.1 du 30/10/2026) : libellés texte séparés par « | » — remplacé.]
    // Recette 3 (T-49, EXT-R3-1, D-356) : plus de trait gris entre l'en-tête et la zone de contexte ; le bord bas de la zone
    // n'est dessiné par aucun élément. Recette iPhone du 29/10/2026 : le fondu des 20 % inférieurs va vers la TRANSPARENCE
    // (ch. 12, D-224), porté par `ContextBand`. PRE-9 CAT.1 (CE-CAT-CTX-01) : bande « Recherche et création » à deux lignes —
    // compteurs (ligne 1), Rechercher et Filtre / Tri / Créer (ligne 2) ; géométrie D-503 dans `CONTEXT_ZONE_GEOMETRY`.
    // Ordre des Mouvements [30/10/2026, Hermann : « rechercher, filtrer, trier puis créer »] conservé, identique pour les
    // Séances. D-501 : couleur `context` du Catalogue, opaque sur 80 % de la hauteur puis fondue ; le fond d'écran sous la
    // part fondue est le `background` du Catalogue.
    <View style={styles.screen}>
    <TabbedScreen
      title={title}
      palette={{ context: palette.context, background: palette.background }}
      // UI-FAB-01 (D-558, DSF Bouton flottant § 3) : bouton flottant « Créer » selon le segment — silhouette « + » (créer un
      // mouvement), liste « + » (créer une séance), carnet « + » (créer un programme) ; même action que l'ancien bouton
      // Créer de la zone de contexte (`handleCreatePress`).
      floatingCreate={{
        variant: activeSegment === "movements" ? "movement" : activeSegment === "programs" ? "program" : "session",
        label:
          activeSegment === "movements"
            ? strings.shared.floatingCreate.createMovement
            : activeSegment === "programs"
              ? strings.shared.floatingCreate.createProgram
              : strings.shared.floatingCreate.createSession,
        onPress: handleCreatePress,
      }}
      tabs={{
        options: [
          { value: "movements", label: strings.screens.movement.catalogue.segment },
          { value: "sessions", label: t.contentTypes.sessions },
          // PROG-CAT-01 (CE-PROG-01) : onglet Programmes actif. [Avant : visible et indisponible — remplacé.]
          { value: "programs", label: t.programsSegment },
        ],
        value: activeSegment,
        onChange: changeSegment,
        testID: "catalogue-content-type-row",
      }}
      // Recette du 24/12/2026 (Hermann) : zone de contexte de la liste conservée pour les deux vues des programmes. [D-721 : carrousel sans zone
      // de contexte, bande courte sous les onglets (Figma PROG 7g) — remplacé.]
      context={
        activeSegment === "movements"
          ? {
              // Nouvelle présentation du 23/12/2026 (Hermann) : deux lignes propres aux Mouvements, posées sur toute la bande.
              kind: "custom",
              layout: "centered",
              content: (
                <MovementCatalogueContext
                  query={movementQuery}
                  onChangeQuery={setMovementQuery}
                  total={movementEntriesState.status === "ready" ? movementTotal : null}
                  view={movementView ?? "LIST"}
                  onChangeView={chooseMovementView}
                  dimensionRow={
                    <DimensionFilterRow
                      pills={movementDimensionPills(referentials, movementEntries, movementFilters, movementDimensions, dimensionTexts)}
                      filterActive={countActiveFilters(movementFilters) > 0}
                      roundLabel={tDimensions.openSheet}
                      roundClearLabel={tDimensions.clearAll}
                      openKey={openMenu?.catalogue === "movements" ? openMenu.dimension : null}
                      // Bouton rond : plein, il efface tous les filtres ; sinon il ouvre la feuille globale.
                      onPressRound={() => {
                        setOpenMenu(null);
                        if (countActiveFilters(movementFilters) > 0) setMovementFilters(EMPTY_MOVEMENT_FILTERS);
                        else openMovementFilters();
                      }}
                      onPressPill={(key) => openPill("movements", key)}
                      onGeometry={(geometry) => setPanelGeometry({ owner: "movements", geometry })}
                      onClearPill={(key) => applyMovementFilters(withMovementDimension(movementFilters, key as MovementDimension, new Set()))}
                                            maskColor={palette.context}
                      testID="movement-dimension-filters"
                      roundTestID="catalogue-filter-action"
                    />
                  }
                />
              ),
            }
          : activeSegment === "sessions"
            ? {
                // Nouvelle présentation du 24/12/2026 (Hermann) : deux lignes, comme les Mouvements.
                kind: "custom",
                layout: "centered",
                content: (
                  <SessionCatalogueContextBand
                    total={sessionCountsKnown ? sessionContext.visible.length : null}
                    query={sessionQuery}
                    onChangeQuery={setSessionQuery}
                    dimensionRow={
                      <DimensionFilterRow
                        pills={sessionDimensionPills(referentials, sessionFilters, dimensionTexts)}
                        filterActive={countActiveSessionFilters(sessionFilters) > 0}
                        roundLabel={tDimensions.openSheet}
                        roundClearLabel={tDimensions.clearAll}
                        openKey={openMenu?.catalogue === "sessions" ? openMenu.dimension : null}
                        onPressRound={() => {
                          setOpenMenu(null);
                          if (countActiveSessionFilters(sessionFilters) > 0) setSessionFilters(EMPTY_SESSION_FILTERS);
                          else openSessionFilters();
                        }}
                        onPressPill={(key) => openPill("sessions", key)}
                        onGeometry={(geometry) => setPanelGeometry({ owner: "sessions", geometry })}
                        onClearPill={(key) => setSessionFilters(withSessionDimension(sessionFilters, key as SessionDimension, new Set()))}
                                                maskColor={palette.context}
                        testID="session-dimension-filters"
                        roundTestID="catalogue-filter-action"
                      />
                    }
                  />
                ),
              }
            : {
              kind: "custom",
              content:
                activeSegment === "programs" ? (
                  <ProgramContext
                    status={programStatus}
                    onChangeStatus={setProgramStatus}
                    counts={programCountsValue}
                    query={programQuery}
                    onChangeQuery={setProgramQuery}
                    widenSearch
                    // D-721 (Figma PROG 7f) : bascule « Liste | Carrousel » à droite de la ligne 1.
                    viewToggle={<ProgramViewToggle value={programView} onChange={setProgramView} />}
                  />
                ) : null,
            }
      }
    >

      {/* Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des mouvements : Filtres […]
          Catalogue des séances : Filtres ») : feuilles de filtres présentées par la route `catalogue-filters`
          (`openSessionFilters`, `openMovementFilters`). [Modales React Native rendues ici — remplacées.] */}

      {/*
       * Correction CAT-R04 (contre-recette iPhone, `[ChatGPT]
       * DEVICE_REVIEW_FAIL — REWORK 02`, 2026-09-03) : la navigation basse
       * est positionnée en absolu (`app/(tabs)/_layout.tsx`), donc jamais
       * comptée dans la hauteur `flex` normale de ce corps — sans réserve
       * explicite, `centeredBody` (plus bas) centrait son contenu sur
       * TOUTE la hauteur restante de l'écran, y compris la zone
       * visuellement recouverte par la barre flottante, décalant le cadre
       * de l'état vide trop bas. `paddingBottom` réserve exactement
       * l'espace réel de la navigation (`navigationBarTotalHeight()`, même
       * source — et désormais même formule de résiduel bas — que
       * `app/(tabs)/_layout.tsx`, correction `D`/`N-03`, 2026-09-03) — le
       * centrage de `centeredBody` s'effectue désormais uniquement entre le
       * bas de la bande Context et le haut réel de la barre.
       */}
      <View
        style={[
          styles.body,
          activeSegment === "movements" || activeSegment === "programs" || (activeSegment === "sessions" && sessionsReady)
            ? styles.bodyFlush
            : { paddingBottom: navigationBarTotalHeight() }]}
        ref={body}
        onLayout={() => body.current?.measureInWindow?.((_x, y) => setContextBottom(y + CONTEXT_BAND_FADE_HEIGHT))}
        testID="catalogue-body"
      >
        {/* Recette iPhone du 27/12/2026 (« je n'ai plus de fondu sur aucune transition entre les catalogues ») puis décision de Hermann
            du 27/12/2026 (« l'animation est la parfaite, elle est à utiliser pour toutes les transitions d'écrans ») : fondu au changement
            de segment. Décisions de Hermann du 27/12/2026 (« Les onglets déjà ouverts restent en mémoire […] ? » : « ok » ; fondu de
            300 ms : « ok ») : segments gardés en mémoire (`TopTabPanes`, montés à leur première ouverture), chacun garde sa recherche, ses
            filtres, sa position et ses cartes dépliées, et réapparaît en fondu de `MOTION_TAB_FADE_MS`. [Fondu propre au Catalogue
            (`catalogue-segment-content`) ; segment remonté à chaque changement (`TabbedScreen`, `ScreenTransitionFade`) — remplacés.] */}
        <TopTabPanes
          value={activeSegment}
          fade
          testID="catalogue-segment"
          panes={{
            movements: (
              // Règle « Animation des listes » (27/12/2026) : bascule Liste ↔ Grille des Mouvements — la nouvelle vue apparaît d'un seul
              // fondu standard (`FadeOnKeyChange`, clé `listContentKey`) ; filtres et recherche : fondu porté par chaque vue. [Bascule
              // instantanée — remplacé.]
              <FadeOnKeyChange remount={false} contentKey={listContentKey({ view: movementView ?? "LIST" })} style={styles.listFade} testID="catalogue-movement-view-fade">
                {movementView === "GRID" ? (
                  <MovementCatalogueGrid
                    fromMemory
                    known={knownMovements}
                    reloadToken={movementsReloadToken}
                    topInset={LIST_TOP_INSET}
                    bottomInset={navigationBarTotalHeight()}
                    query={listedMovementQuery}
                    filters={movementFilters}
                    dimensionData={movementDimensions}
                    counter={movementCounter}
                    onOpenMovement={openMovement}
                    newMovementIds={newMovementMarks.ids}
                    scrollTarget={newMovementMarks.scrollTarget}
                    onScrollTargetHandled={consumeNewMovementScrollTarget}
                  />
                ) : null}
                {movementView === "LIST" ? (
                  <MovementCatalogueList
                    // Décision de Hermann du 27/12/2026 : catalogue des Mouvements déjà en mémoire affiché immédiatement (« Oui »).
                    fromMemory
                    // D-726 (Hermann, 29/12/2026) : animation d'appui des cartes de catalogue.
                    pressFeedback
                    known={knownMovements}
                    reloadToken={movementsReloadToken}
                    topInset={LIST_TOP_INSET}
                    bottomInset={navigationBarTotalHeight()}
                    query={listedMovementQuery}
                    filters={movementFilters}
                    dimensionData={movementDimensions}
                    counter={movementCounter}
                    onOpenMovement={openMovement}
                    newMovementIds={newMovementMarks.ids}
                    scrollTarget={newMovementMarks.scrollTarget}
                    onScrollTargetHandled={consumeNewMovementScrollTarget}
                    onCreateVariant={(variantOf, placement) => {
                      if (isOpeningEditorRef.current) return;
                      isOpeningEditorRef.current = true;
                      router.push({ pathname: "/movement", params: { variantOf, placement } });
                    }}
                  />
                ) : null}
              </FadeOnKeyChange>
            ),
            sessions: (
              <>
                {sessionCatalogue.state.status === "loading" || (sessionCatalogue.state.status === "ready" && !sessionsReady) ? <LoadingBody /> : null}
                {sessionCatalogue.state.status === "empty" ? <EmptyBody /> : null}
                {sessionCatalogue.state.status === "error" ? (
                  <ErrorBody onRetry={() => refreshSegment("sessions", true)} />
                ) : null}
                {sessionsReady ? (
                  <ReadyBody
                    sessions={sessionContext.visible}
                    searching={listedSessionQuery.trim().length > 0}
                    // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes
                    // disparaissent;, et les autres remontent ») : recherche hors de la clé, cartes animées une par une.
                    contentKey={listContentKey({ filters: effectiveSessionFilters(sessionFilters) })}
                    query={listedSessionQuery}
                    resetToken={movementsReloadToken}
                    topInset={LIST_TOP_INSET}
                    bottomInset={navigationBarTotalHeight()}
                    onOpenSession={(sessionId) =>
                      // D-602 : composition présentée en modale iOS.
                      router.push({ pathname: "/composition", params: catalogueCompositionParams(sessionId) })
                    }
                    onStartSession={(sessionId) => router.push({ pathname: "/execution", params: { sessionId } })}
                    onPlanSession={(sessionId) => router.push({ pathname: "/planning", params: { sessionId } })}
                    onChanged={() => refreshSegment("sessions", true)}
                    onEditSpecialties={(sessionId, rect) => {
                      setPanelGeometry({ owner: "sessionSpecialties", geometry: { kind: "card", rect } });
                      setOpenMenu((current) => (current?.catalogue === "sessionSpecialties" && current.dimension === sessionId ? null : { catalogue: "sessionSpecialties", dimension: sessionId }));
                    }}
                  />
                ) : null}
              </>
            ),
            programs: (
              // Règle « Animation des listes » (Hermann, 27/12/2026 : « Je veux une bonne fois pour toute une transition standard. Ça change
              // à chaque fois. ») : statut, recherche ou vue (carrousel, liste) des Programmes changés — toute la liste remplacée d'un seul
              // fondu standard (`FadeOnKeyChange`, clé `listContentKey`), sans remontage. [Remplacement instantané — remplacé.]
              <FadeOnKeyChange
                remount={false}
                // Décision de Hermann du 28/12/2026 (« La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et
                // les autres remontent ») : liste — recherche hors de la clé, cartes animées une par une (`ProgramCatalogueBody`) ;
                // carrousel (pages horizontales) — fondu d'ensemble gardé à la frappe (recherche passée explicitement).
                contentKey={listContentKey({ scope: programStatus, view: programView, ...(programView === "CAROUSEL" ? { query: listedProgramQuery } : {}) })}
                style={styles.listFade}
                testID="catalogue-program-list-fade"
              >
                {programView === "CAROUSEL" && programService !== null && programCatalogue.summaries !== null ? (
                  <ProgramActiveCarousel
                    service={programService}
                    summaries={shownPrograms}
                    // Aucun programme : état vide du catalogue (PROG 8, D-592), le carrousel étant la vue par défaut des actifs depuis le 25/12/2026 ;
                    // « Terminés » vide : texte de la liste.
                    {...(programCatalogue.summaries.length === 0
                      ? { emptyLabel: strings.programs.catalogue.empty }
                      : programStatus === "TERMINATED"
                        ? { emptyLabel: strings.programs.catalogue.noMatch }
                        : {})}
                    today={today}
                    topInset={LIST_TOP_INSET}
                    bottomInset={navigationBarTotalHeight()}
                    onOpen={(programId) => openProgram({ programId })}
                    // Hermann, 27-28/12/2026 : « Écran « Tableau de bord » ouvert par un appui sur la carte d'un programme du carrousel
                    // « Programmes en cours » » — écran poussé, transition standard. Hermann, 28/12/2026 : « Le tableau de bord de suivi du
                    // programme doit rester actif pour les programmes terminés » — même ouverture depuis l'onglet « Terminés ». [Onglet
                    // « Terminés » : la carte n'ouvrait rien — remplacé.]
                    onOpenDashboard={(programId: string) => router.push({ pathname: "/program-dashboard", params: { programId } })}
                  />
                ) : null}
                {programView !== "CAROUSEL" && programService !== null ? (
                  <ProgramCatalogueBody
                    service={programService}
                    summaries={programCatalogue.summaries}
                    visible={shownPrograms}
                    query={listedProgramQuery}
                    contentKey={listContentKey({ scope: programStatus, view: programView })}
                    failed={programCatalogue.failed}
                    today={today}
                    topInset={LIST_TOP_INSET}
                    bottomInset={navigationBarTotalHeight()}
                    onOpen={(programId) => openProgram({ programId })}
                    onChanged={() => refreshSegment("programs", true)}
                    onRetry={() => refreshSegment("programs", true)}
                  />
                ) : null}
              </FadeOnKeyChange>
            ),
          }}
        />
      </View>
      {/* [Fondu et fond protégé au-dessus de la barre (D-501, `NavigationFade`) — retirés le 24/11/2026 (D-595, Hermann :
          choix « Liste sous la barre ») : la liste défile sous la barre en verre, comme dans le Calendrier et le Profil.] */}
      <PlanningNoticeHost message={planningNotice} onDismiss={() => setPlanningNotice(null)} testID="catalogue-notice" />
    </TabbedScreen>
      {/* D-722 § 3 : hôte des menus ancrés, sur tout l'écran ; transparent au toucher hors du menu ouvert. « Le bouton flottant doit
          se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il doit être derrière le voile » — le panneau est rendu
          dans la couche des onglets (`TabsOverlaySlot`), au-dessus de la barre de navigation et du bouton flottant ; même repère (écran
          entier), mesuré ici. Voile, fenêtre et fondus : un seul composant (`DimensionPanelLayer`, refonte du 27/12/2026). [Voile en
          bandes (`FilterRowVeil`) dans un `FadePresence`, panneaux dans un `FadeCrossPresence`, posés ici — remplacé.] */}
      <View
        ref={menuHost}
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        onLayout={() => menuHost.current?.measureInWindow?.((_x, y) => setMenuHostTop(y))}
        testID="catalogue-dimension-menu-host"
      >
        <TabsOverlaySlot>
          <DimensionPanelLayer
            panel={panel}
            geometry={panelGeometry !== null && (openMenu === null || panelGeometry.owner === openMenu.catalogue) ? panelGeometry.geometry : null}
            hostTop={overlayTop ?? menuHostTop}
            bounds={menuBounds}
            onDismiss={() => setOpenMenu(null)}
            testID="catalogue-dimension-panel"
          />
        </TabsOverlaySlot>
      </View>
    </View>
  );
}

// [D-501 : `NavigationFade` (fondu de 40 et fond protégé au-dessus de la barre) — retiré le 24/11/2026, D-595.]

/** Figma : dégradé de 40, fond protégé de 16 puis 8 jusqu'au haut de la barre (`y = 732..796` à 874). */

function LoadingBody() {
  return (
    <View style={styles.centeredBody}>
      <ActivityIndicator
        size="large"
        color={colors.primary}
        accessibilityLabel={strings.screens.sessions.loading.accessibilityLabel}
      />
    </View>
  );
}

/**
 * Correction CAT-R03 (contre-recette iPhone, `[ChatGPT]
 * DEVICE_REVIEW_FAIL`, 2026-09-03) : le texte de l'état vide était posé
 * seul dans le corps, sans cadre — désormais présenté dans un cadre
 * dédié (surface, bordure, rayon issus des tokens DS), centré
 * horizontalement et verticalement à l'intérieur de ce cadre, lui-même
 * centré dans le corps.
 */
function EmptyBody() {
  return (
    <View style={styles.centeredBody}>
      <View style={styles.emptyStateFrame} testID="catalogue-empty-frame">
        <Text style={styles.emptyMessage}>{strings.screens.sessions.empty.message}</Text>
      </View>
    </View>
  );
}

function ErrorBody({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.centeredBody}>
      <Text style={styles.errorMessage}>{strings.screens.sessions.error.message}</Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={strings.screens.sessions.error.retry}
        style={styles.retryAction}
      >
        <Text style={styles.retryLabel}>{strings.screens.sessions.error.retry}</Text>
      </Pressable>
    </View>
  );
}

/**
 * Liste du Catalogue (CE-T01-03).
 *
 * **T02-S02** — deux garanties rendues EXPLICITES plutôt que laissées aux
 * défauts de `FlatList` :
 *
 * - `scrollEnabled` : la liste reste TOUJOURS défilable. Le Catalogue n'a
 *   aucun état où le défilement serait neutralisé (contrairement à la
 *   Composition, qui le désarme pendant qu'une carte est soulevée) — le
 *   déclarer ici l'ancre dans le contrat testable de l'écran ;
 * - `showsVerticalScrollIndicator={false}` : l'indicateur vertical est
 *   masqué, la barre native se superposant aux cartes.
 *
 * La LARGEUR et la POSITION des cartes ne changent pas : `contentContainerStyle`
 * (`styles.list`) est repris strictement tel quel, et `SessionCard` conserve
 * sa propre géométrie — aucune marge, aucun padding horizontal n'est ajouté
 * ici.
 */
function ReadyBody({
  sessions,
  searching,
  resetToken,
  topInset,
  bottomInset,
  onOpenSession,
  onStartSession,
  onPlanSession,
  onChanged,
  onEditSpecialties,
  contentKey,
  query,
}: {
  /** Recherche affichée (28/12/2026) : ses changements animent les cartes une par une. */
  query: string;
  /** D-723 : pastille Spécialité de la carte — ouvre le menu des spécialités de la séance. */
  onEditSpecialties: (sessionId: string, rect: PillRect) => void;
  /** Planification : « Planifier » du glissé (Séance préremplie). */
  onPlanSession: (sessionId: string) => void;
  /** PRE-9 CAT.1 : liste déjà dérivée (`sessionCatalogueContext` : filtres, recherche et vue). */
  sessions: readonly SessionCatalogueProjection[];
  searching: boolean;
  /** Filtres et recherche : un changement remplace la liste en fondu standard (27/12/2026). */
  contentKey: string;
  resetToken: number;
  topInset: number;
  bottomInset: number;
  onOpenSession: (sessionId: string) => void;
  /** PRE-10 : Démarrer exécute la Séance (D-504). */
  onStartSession: (sessionId: string) => void;
  onChanged: () => void;
}) {
  // PRE-8 (E.2) : carte unique ; Statut Actives par défaut (CE-T03-01 révisé), filtres en E.6.
  // E.4, E.6 : Statut d'abord (Actives par défaut), puis filtres (Q-E3), combinés à la vue.
  // PRE-9 CAT.1 : la même liste fournit les nombres de la zone de contexte (aucune autre collection).
  return (
    <SessionCatalogueList
      sessions={sessions}
      emptyMessage={searching ? strings.screens.sessions.noResult : strings.screens.sessions.noMatch}
      resetToken={resetToken}
      contentKey={contentKey}
      query={query}
      topInset={topInset}
      bottomInset={bottomInset}
      onOpenSession={onOpenSession}
      onStartSession={onStartSession}
      onPlanSession={onPlanSession}
      onChanged={onChanged}
      onEditSpecialties={onEditSpecialties}
    />
  );
}

/** Menu ouvert : pastille d'un catalogue (`dimension`) ou spécialités d'une séance (`dimension` = identifiant de la séance). */
type OpenMenu = {
  readonly catalogue: "movements" | "sessions" | "sessionSpecialties";
  readonly dimension: string;
};
const NO_ENTRIES: readonly never[] = [];
const NO_SESSIONS: readonly SessionCatalogueProjection[] = [];

/**
 * Contre-recette n° 2 du 30/10/2026 (Hermann : « Liste qui défile derrière ») : le corps remonte
 * sous la part fondue de la zone de contexte ; au repos, la première carte garde sa place (8 sous
 * la bande, comme avant), puis la liste défile derrière le dégradé.
 */
const LIST_TOP_INSET = spacing[8] + CONTEXT_BAND_FADE_HEIGHT;

/** t-niveau : route de l’onglet du Catalogue dans la barre du bas (`app/(tabs)/index.tsx`). */
const CATALOGUE_TAB_ROUTE = "index";

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // A01 : marge standard `layout.screenGutter`. Segment Mouvements : la liste porte sa marge
  // elle-même (cartes glissées et filet de famille dans la marge, B06/B10).
  body: {
    flex: 1,
    paddingHorizontal: layout.screenGutter,
    // Contre-recette n° 2 : corps remonté sous la part fondue de la bande (voir `LIST_TOP_INSET`).
    marginTop: -CONTEXT_BAND_FADE_HEIGHT,
    paddingTop: spacing[16] + CONTEXT_BAND_FADE_HEIGHT,
  },
  bodyFlush: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  /** Cadre du fondu commun des listes (règle « Animation des listes », 27/12/2026) : toute la place du corps. */
  listFade: { flex: 1 },
  centeredBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[16],
  },
  // Cadre de l'état vide (CAT-R03) : surface/bordure/rayon issus des
  // tokens DS déjà utilisés ailleurs (`colors.surface`, `colors.border`,
  // `dimensions.standardCard.radius`) — le texte est centré à
  // l'intérieur de ce cadre, pas seulement dans l'écran.
  emptyStateFrame: {
    width: "100%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: dimensions.standardCard.radius,
    paddingHorizontal: spacing[24],
    paddingVertical: spacing[32],
    alignItems: "center",
    justifyContent: "center",
  },
  emptyMessage: {
    ...type.body,
    color: colors.textSecondary,
    textAlign: "center",
  },
  errorMessage: {
    ...type.body,
    color: colors.textSecondary,
    textAlign: "center",
  },
  retryAction: {
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  retryLabel: {
    ...type.button,
    color: colors.background,
  },
});

/* [Signature locale des filtres (`filtersSignature`) — remplacée le 27/12/2026 par la clé commune `listContentKey`
   (`src/shared/ui/listContentKey.ts`), règle « Animation des listes ».] */
