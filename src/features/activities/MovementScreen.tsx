import * as Crypto from "expo-crypto";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Keyboard, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Reanimated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { createEmptyExecutionParameters } from "@/domain/activities/ExecutionParameters";
import { decodeInstructionSteps, encodeInstructionSteps } from "@/domain/activities/instructionSteps";
import { gesturalFamilyKey, validateMovement, type Movement, type MovementGesturalFamily } from "@/domain/activities/Movement";
import { savableMovementPhases, type MovementPhaseList } from "@/domain/activities/movementPhaseList";
import type { MovementSaveDecision } from "@/domain/activities/movementSave";
import { specialtyLabel, specialtyRank } from "@/domain/catalogue/dimensionReferentials";
import { movementLevelPosition, variantLevelPosition, type MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import type { Category } from "@/domain/categories/Category";
import type { BodyZone } from "@/domain/body-zones/BodyZone";
import type { DraftMediaItem } from "@/domain/media/ActivityMedia";
import { DEFAULT_EXERCISE_COUNTDOWN_SECONDS, DEFAULT_EXERCISE_END_SECONDS, type Silhouette } from "@/domain/preferences/Profile";
import {
  ActivityEditorForm,
  editorSideMargin,
  type ActivityEditorFormValue,
  type EditorCategory,
} from "@/features/activities/ActivityEditorForm";
import { ImportedMovementAction, ImportedMovementInfoPanel } from "@/features/catalogue/ImportedMovementBadge";
import { MovementSheetHeader, MovementSheetHeaderSeparator } from "@/features/activities/MovementSheetCards";
import { importedMovementInfo, type ImportedMovementInfo } from "@/features/catalogue/importedMovements";
import type { MovementChoice, MovementLevels } from "@/features/activities/ActivityDefinitionService";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import type { EditorLevel } from "@/features/activities/MovementLevelMenu";
import { MovementLevelsScreen } from "@/features/activities/MovementLevelsScreen";
import type { VariantPlacement } from "@/features/activities/MovementResultCard";
import { MovementSaveDialog } from "@/features/activities/MovementSaveDialog";
import { gesturalFamilyOptions, useGesturalFamilyChoices } from "@/features/activities/useGesturalFamilyChoices";
import { useMovementOriginChoice } from "@/features/activities/useMovementOriginChoice";
import { cachedProfileOf } from "@/features/preferences/ProfileService";
import { useProfileService } from "@/features/preferences/ProfileServiceContext";
import { displayMemory } from "@/features/planning/calendarMemory";
import { CategoryPickerModal } from "@/features/reference-data/CategoryPickerModal";
import { EquipmentPickerModal } from "@/features/reference-data/EquipmentPickerModal";
import { GesturalFamilyPickerModal, gesturalFamilyPickerGroups } from "@/features/reference-data/GesturalFamilyPickerModal";
import { SpecialtyPickerModal } from "@/features/reference-data/SpecialtyPickerModal";
import { equipmentNamesOf, useEquipmentReferentialState } from "@/features/reference-data/useEquipmentReferential";
import { useReferentialService } from "@/features/reference-data/ReferentialServiceContext";
import { useReferenceSheet } from "@/features/reference-data/useReferenceSheet";
import { EditMovementAction, EditorHeader } from "@/features/sessions/ExerciseScreen";
import { handMovementsToComposition, handMovementToFreeExercise, requestFormatsWindowClose } from "@/features/sessions/movementExercises";
import { useCompositionExitGuard } from "@/features/sessions/useCompositionExitGuard";
import { strings } from "@/shared/i18n";
import { ScreenShell } from "@/shared/ui/ScreenShell";
import { colors, dimensions, minTouchTarget, spacing, type } from "@/shared/ui/tokens";
import { useReduceMotion } from "@/shared/ui/useReduceMotion";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { FadeView } from "@/shared/ui/Fade";
import { databaseWriteVersion } from "@/shared/utils/writeVersion";

/**
 * PRE-8 (story B.2, CE-MVT-01, DSF Mouvements §3) — fiche d'un Mouvement depuis le Catalogue
 * des Mouvements : création indépendante, variante explicite, consultation puis modification par
 * le crayon. Contenu partagé SEUL (nom, Catégorie, Zones, Description en étapes, médias dans le
 * gabarit photo, structure des phases) : aucun paramètre d'exécution, aucun Exercice ni Séance
 * créé.
 *
 * Réutilise sans les recopier les mécanismes livrés : éditeur commun (`ActivityEditorForm`,
 * variante `"movement"`), recherche et unicité du nom (`useMovementOriginChoice`, R01–R08, C01),
 * feuilles de Catégorie et de Zones, menu de Niveau, réordonnancement des niveaux existant,
 * dialogue C03 (`MovementSaveDialog`), garde d'abandon, import de médias.
 *
 * - Création : formulaire vierge, pastille « Niveau ». PRE-9 CAT.2 : cartes Résultat, sans action de
 *   réutilisation [remplace « Ouvrir ce mouvement », décision de Hermann du 30/10/2026] ; « Ajouter
 *   un niveau » reprend seulement
 *   Catégorie, Zones et nom commencé, avec l'invite « (compléter le nom) ».
 * - Variante (route `variantOf` + `placement`, ou choix du panneau) : nouvelle identité, insérée
 *   avant (plus facile) ou après (plus difficile) son origine ; aucune seconde confirmation.
 * - Consultation : lecture seule ; crayon → édition ; Niveau → consulter un autre membre (sans
 *   reclassement) ou ajouter un niveau.
 * - Édition : table C03 du Catalogue (`MovementCatalogueService.assessSave`).
 *
 * Terminer revient au contexte appelant ; ✕ protège un brouillon modifié. Une erreur
 * d'enregistrement conserve la saisie pour réessayer.
 */

type Mode = "create" | "consult" | "edit";

/**
 * Recette A/B (F07) : valeur du paramètre de route `mode` qui ouvre la fiche d'un Mouvement existant
 * directement en édition (`/movement?movementId=…&mode=edit`), depuis le Catalogue des Mouvements
 * seulement. Sans ce paramètre, la fiche s'ouvre en consultation (crayon → édition).
 */
export const MOVEMENT_EDIT_MODE_PARAM = "edit";

type Draft = {
  readonly name: string;
  readonly instructionSteps: readonly string[];
  readonly bodyZoneIds: readonly string[];
  /** Matériel (Hermann, 24/12/2026), facultatif. */
  readonly equipmentIds: readonly string[];
  /** Spécialités d'un mouvement personnel (Hermann, 27/12/2026), facultatives : identifiants des 18. */
  readonly specialtyIds: readonly string[];
  /** Familles gestuelles d'un mouvement personnel (Hermann, 31/12/2026), facultatives, trois au plus, dans l'ordre des catalogues. */
  readonly gesturalFamilies: readonly MovementGesturalFamily[];
  readonly media: readonly DraftMediaItem[];
  readonly categoryId: string | null;
  readonly phases: MovementPhaseList;
  readonly aliases: readonly string[];
};

const EMPTY_DRAFT: Draft = {
  name: "",
  instructionSteps: [],
  bodyZoneIds: [],
  equipmentIds: [],
  specialtyIds: [],
  gesturalFamilies: [],
  media: [],
  categoryId: null,
  phases: { phases: [], nextPhaseId: 1 },
  aliases: [],
};

/**
 * Recette iPhone du 29/10/2026 (Hermann : « Remplacer le texte par défaut "Nom de l'exercice" par "Nom
 * du mouvement", le mettre en gris clair (le texte écrit manuellement est bien noir) ») : même gris
 * clair que les invites des étapes de Description et des Phases de la fiche (`#AEB3BA`).
 */
const MOVEMENT_NAME_PROMPT = { text: strings.screens.movement.namePrompt, color: "#AEB3BA" } as const;

/** Paramètres neutres exigés par le type de l'éditeur commun ; jamais affichés ni enregistrés ici. */
const UNUSED_PARAMETERS = createEmptyExecutionParameters({
  countdownSeconds: DEFAULT_EXERCISE_COUNTDOWN_SECONDS,
  endSeconds: DEFAULT_EXERCISE_END_SECONDS,
});

function draftOf(movement: Movement): Draft {
  return {
    name: movement.name,
    instructionSteps: decodeInstructionSteps(movement.description),
    bodyZoneIds: [...movement.bodyZoneIds],
    equipmentIds: [...(movement.equipmentIds ?? [])],
    specialtyIds: [...(movement.specialtyIds ?? [])],
    gesturalFamilies: [...(movement.gesturalFamilies ?? [])],
    media: [...movement.media],
    categoryId: movement.categoryId,
    phases: { phases: movement.phases, nextPhaseId: movement.nextPhaseId },
    aliases: movement.aliases,
  };
}

function draftKey(draft: Draft): string {
  return JSON.stringify({
    ...draft,
    instructionSteps: encodeInstructionSteps(draft.instructionSteps),
    phases: savableMovementPhases(draft.phases.phases),
    media: draft.media.map((item) => item.assetId),
    bodyZoneIds: [...draft.bodyZoneIds].sort(),
    equipmentIds: [...draft.equipmentIds].sort(),
    specialtyIds: [...draft.specialtyIds].sort(),
    gesturalFamilies: draft.gesturalFamilies.map(gesturalFamilyKey).sort(),
  });
}

/** Mouvement enregistrable du brouillon, sous l'identité donnée. */
export function movementOfDraft(draft: Draft, id: string, levelGroup: Movement["levelGroup"]): Movement {
  return {
    id,
    name: draft.name.trim(),
    description: encodeInstructionSteps(draft.instructionSteps),
    media: draft.media,
    categoryId: draft.categoryId ?? "",
    bodyZoneIds: draft.bodyZoneIds,
    equipmentIds: draft.equipmentIds,
    specialtyIds: draft.specialtyIds,
    gesturalFamilies: draft.gesturalFamilies,
    phases: savableMovementPhases(draft.phases.phases),
    nextPhaseId: draft.phases.nextPhaseId,
    aliases: draft.aliases,
    levelGroup,
  };
}

/**
 * Familles cochées dans la fenêtre, dans l'ordre des catalogues ; une famille déjà choisie qui n'y figure plus (catalogue retiré) garde
 * son identité et son libellé.
 */
function familiesOfKeys(keys: readonly string[], families: readonly MovementGesturalFamily[], current: readonly MovementGesturalFamily[]): readonly MovementGesturalFamily[] {
  const chosen = new Set(keys);
  const result: MovementGesturalFamily[] = [];
  const seen = new Set<string>();
  for (const family of [...families, ...current]) {
    const key = gesturalFamilyKey(family);
    if (!chosen.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(family);
  }
  return result;
}

function toEditorCategory(categoryId: string | null, categories: readonly Category[]): EditorCategory {
  if (!categoryId) return null;
  const found = categories.find((candidate) => candidate.id === categoryId);
  return found ? { name: found.name, color: found.color } : null;
}

/**
 * PRE-9 A.2 (ARB-22a, D-449) : valeur du paramètre de route `context` qui ouvre la création d'un
 * Mouvement depuis la Composition (« Créer un nouvel exercice »), `/movement?context=session`.
 */
export const MOVEMENT_SESSION_CONTEXT = "session";

/**
 * D-608 (D-573 point 5, Hermann, 26/11/2026 ; Formats § 9.10) : « Pas de bouton « + Créer un mouvement » : un nom inexistant validé crée
 * le mouvement » — sur l'écran « Exercice libre — Choix du mouvement », la fiche de création s'ouvre avec le nom saisi
 * (`/movement?context=free&name=…`), même fiche et mêmes règles qu'en contexte Séance ; le mouvement enregistré (ou choisi) revient à
 * cet écran, qui ouvre la page de l'exercice libre. Annulée : retour à l'écran de choix.
 */
export const MOVEMENT_FREE_EXERCISE_CONTEXT = "free";

/**
 * `inSheet` — demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS […] Catalogue des mouvements : Créer un
 * mouvement ») : création présentée en feuille native iOS (route `/movement`), en-tête sans marge de zone sûre haute.
 */
export function MovementScreen({
  inSheet = false,
  onCoveredChange,
}: {
  readonly inSheet?: boolean;
  /** La fiche d'un mouvement choisi recouvre (ou non) la création. */
  readonly onCoveredChange?: (covered: boolean) => void;
} = {}) {
  const covered = onCoveredChange !== undefined ? { onCoveredChange } : {};
  const params = useLocalSearchParams<{ movementId?: string; variantOf?: string; placement?: string; mode?: string; context?: string; returnDepth?: string; name?: string }>();
  const placement: VariantPlacement = params.placement === "BEFORE_ORIGIN" ? "BEFORE_ORIGIN" : "AFTER_ORIGIN";
  const openInEdit = params.mode === MOVEMENT_EDIT_MODE_PARAM;
  // PRE-9 A.2 : création seulement (ni fiche existante ni variante dans ce contexte, CE-MVT-01 §3).
  if (params.context === MOVEMENT_SESSION_CONTEXT) {
    return (
      <MovementSheet
        key="session"
        movementId={null}
        variantOf={null}
        variantPlacement="AFTER_ORIGIN"
        inSheet={inSheet}
        {...covered}
        onMovementChosen={(movement) => handMovementsToComposition([movement])}
      />
    );
  }
  if (params.context === MOVEMENT_FREE_EXERCISE_CONTEXT) {
    return (
      <MovementSheet
        key="free"
        movementId={null}
        variantOf={null}
        variantPlacement="AFTER_ORIGIN"
        inSheet={inSheet}
        {...covered}
        initialName={params.name ?? ""}
        closesFormatsWindow={false}
        catalogueAccess={false}
        onMovementChosen={handMovementToFreeExercise}
      />
    );
  }
  return (
    <MovementSheet
      key={`${params.movementId ?? ""}|${params.variantOf ?? ""}|${placement}|${openInEdit ? "edit" : ""}`}
      movementId={params.movementId ?? null}
      variantOf={params.variantOf ?? null}
      variantPlacement={placement}
      openInEdit={openInEdit}
      inSheet={inSheet}
        {...covered}
      returnDepth={params.returnDepth === "2" ? 2 : 1}
    />
  );
}

/**
 * Recette A/B (b8-3, ch07) : rang affiché d'un membre de la famille, même règle que le Catalogue
 * (`MovementCatalogueService.listEntries`) — un membre actif est numéroté parmi les seuls actifs ;
 * un membre archivé garde son rang dans la famille complète. `entry.rank` reste la position complète.
 */
function displayedLevelPosition(levels: MovementLevels, movementId: string): MovementLevelPosition | null {
  const entry = levels.levels.find((candidate) => candidate.movement.id === movementId);
  if (entry === undefined) return levels.position;
  const members = levels.levels.filter((candidate) => entry.archived === true || candidate.archived !== true);
  return movementLevelPosition(
    entry.movement,
    members.map((candidate) => candidate.movement),
  );
}

/**
 * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas appliquer
 * des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») : ouverture d'une fiche
 * existante déjà lue (mouvement, niveaux, archivage, provenance importée), gardée pour une clé — version des écritures, mouvement. Une
 * réouverture sans écriture depuis s'affiche complète dès le premier rendu, sans relire ; une écriture change la clé : la fiche relit.
 * Portée : le service des Mouvements (`ActivityDefinitionService`) ; capacité : 8 fiches. Sans suivi des écritures (tests avec des doubles) : rien gardé.
 */
type MovementOpening = {
  readonly movement: Movement;
  readonly levels: MovementLevels | null;
  readonly archived: boolean;
  readonly imported: ImportedMovementInfo | null;
};
const MOVEMENT_OPENING_CAPACITY = 8;
const movementOpeningKey = (movementId: string | null): string | null => {
  const version = databaseWriteVersion();
  return movementId === null || version === null ? null : `${version}|${movementId}`;
};

export function MovementSheet({
  movementId,
  variantOf,
  variantPlacement,
  openInEdit = false,
  readOnly = false,
  inSheet = false,
  onCoveredChange,
  onBodyMeasure,
  onMovementChosen,
  overlay,
  returnDepth = 1,
  initialName = "",
  closesFormatsWindow = true,
  catalogueAccess = true,
}: {
  /**
   * Recette du 12/12/2026 (Hermann, autres remarques, c : « appuyer sur Entrer quand le nom n'existe pour aucun mouvement ouvre
   * actuellement la modale de création des mouvements : le titre doit être "Créer un mouvement" ; l'accès au catalogue des mouvements
   * doit être désactivé sur cet écran (on vient déjà d'y accéder et on a appuyé sur Entrer pour créer un nouveau mouvement) ») :
   * `false` — titre « Créer un mouvement », sans recherche des mouvements existants pendant la saisie du nom (interprétation de
   * « l'accès au catalogue ») ; l'unicité du nom reste contrôlée. [« Choisir ou créer un mouvement » et recherche — remplacés dans ce
   * contexte.]
   */
  readonly catalogueAccess?: boolean;
  /** D-608 (D-573 point 5) : nom de départ de la création (nom inexistant validé sur le choix du mouvement de l'exercice libre). */
  readonly initialName?: string;
  /**
   * D-608 : la fin (enregistrée ou mouvement choisi) retire la modale « Créer un exercice » (contexte Séance, r-creer). `false` :
   * retour à l'écran appelant seulement (choix du mouvement de l'exercice libre, qui ouvre ensuite sa page).
   */
  readonly closesFormatsWindow?: boolean;
  /**
   * m-carte (recette du 05/11/2026 au soir) : nombre de fiches de mouvement retirées à l'enregistrement — 2 pour un niveau ajouté
   * depuis le menu Niveau d'une fiche (retour au Catalogue des mouvements, pas à la fiche précédente).
   */
  readonly returnDepth?: 1 | 2;
  /**
   * Recette du 05/11/2026 au soir (r-creer, m-carte) : fiche d'un mouvement choisi, posée en fondu par-dessus la fiche de création
   * (même feuille) — Retour (chevron, recette du 06/11/2026, t-fiche-choix) et coche fournis par la fiche de création ; une fin
   * d'édition revient à elle. [« croix » — remplacé par Retour.]
   */
  readonly overlay?: {
    readonly onClose: () => void;
    readonly validate?: { readonly onPress: () => void; readonly accessibilityLabel: string };
  };
  /** Demande de Hermann du 04/11/2026 : création en feuille native iOS — en-tête sans marge de zone sûre haute. */
  readonly inSheet?: boolean;
  /** Fiche d'un mouvement choisi posée par-dessus, ou retirée. */
  readonly onCoveredChange?: (covered: boolean) => void;
  readonly movementId: string | null;
  readonly variantOf: string | null;
  readonly variantPlacement: VariantPlacement;
  /** Recette A/B (F07) : fiche ouverte depuis le Catalogue des Mouvements, directement en édition. */
  readonly openInEdit?: boolean;
  /**
   * Recette iPhone n° 3 du 03/11/2026 (autres constats, Hermann : « Mouvement de l'écran du questionnaire ou du
   * récapitulatif : un appui court doit ouvrir la fiche du mouvement en modale, par le bas, lecture seule sans
   * possibilité de modification ») : consultation sans crayon ni menu Niveau (route `movement-sheet`).
   */
  readonly readOnly?: boolean;
  /**
   * Recette n° 3 bis du 03/11/2026 (f3s-fiche) : consultation seule en feuille — sans bouton Terminer ni marge
   * haute de zone sûre ; hauteurs du corps rendues pour ajuster la feuille à son contenu.
   */
  readonly onBodyMeasure?: (measure: { readonly frame: number; readonly content: number }) => void;
  /**
   * PRE-9 A.2 (ARB-22a, CE-MVT-01 §3-§4) : création depuis une Séance. Terminer enregistre le
   * Mouvement puis le rend à l'appelant (« revient au contexte appelant avec l'identité
   * enregistrée ») ; le toucher d'une carte Composition (PRE-9 CAT.2, ancien « Utiliser ce
   * mouvement ») rend le Mouvement existant, sans doublon ni fiche
   * ouverte (son contenu reste en lecture seule dans la Séance) ; « La création de variante depuis
   * une séance reste exclue » : l'action « Créer une variante » n'est pas proposée. Absent :
   * comportement du Catalogue des Mouvements, inchangé.
   */
  readonly onMovementChosen?: (movement: Movement) => void;
}) {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();
  // Fiche existante : la photo est défilée derrière l'en-tête (23/12/2026).
  const service = useActivityDefinitionService();
  // Une seule instance par service : le chargement ne doit pas se relancer à chaque rendu.
  const catalogue = useMemo(() => service.movementCatalogue, [service]);
  const t = strings.screens.movement;
  const editorStrings = strings.screens.activities.editor;
  const sideMargin = editorSideMargin(useWindowDimensions().width);

  // Affichage en un temps (27/12/2026) : fiche existante déjà ouverte sans écriture depuis — état final pris dès le premier rendu.
  const [kept] = useState<MovementOpening | undefined>(() =>
    catalogue === null ? undefined : displayMemory<MovementOpening>(service, "movement-opening", MOVEMENT_OPENING_CAPACITY).get(movementOpeningKey(movementId)),
  );
  // F07 : le Catalogue ouvre la fiche en édition ; un Mouvement archivé reste en consultation (B.8), un Mouvement importé aussi (A-2).
  const [mode, setMode] = useState<Mode>(
    movementId === null ? "create" : kept !== undefined && openInEdit && !kept.archived && kept.imported === null ? "edit" : "consult",
  );
  const [origin, setOrigin] = useState<Movement | null>(kept?.movement ?? null);
  // D-608 : nom saisi sur l'écran « Exercice libre — Choix du mouvement », repris tel quel (fiche non modifiée tant qu'il reste).
  const [initial, setInitial] = useState<Draft>(() =>
    kept !== undefined ? draftOf(kept.movement) : initialName.trim() === "" ? EMPTY_DRAFT : { ...EMPTY_DRAFT, name: initialName },
  );
  const [draft, setDraft] = useState<Draft>(initial);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    catalogue === null ? "error" : kept !== undefined ? "ready" : movementId !== null || variantOf !== null ? "loading" : "ready",
  );
  const [levels, setLevels] = useState<MovementLevels | null>(kept?.levels ?? null);
  const [variant, setVariant] = useState<{ readonly originId: string; readonly placement: VariantPlacement; readonly position: MovementLevelPosition } | null>(null);
  const [nameHintVisible, setNameHintVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [isDone, setIsDone] = useState(false);
  // Recette du 05/11/2026 au soir (m-carte, Hermann : « Créer un mouvement, choisir un mouvement. Le mouvement sélectionner doit
  // apparaître en fondu par dessus la fiche ouverte. Appuyer sur annuler ramène à la fiche pour la création telle qu’elle était au
  // changement de fiche » ; r-creer : « Il faut que la fiche sélectionnée remplace le contenu vierge (apparition en fondu). Croix à
  // gauche pour annuler > composition de séance vierge, coche à droite > composition de séance avec l’exercice ») : le mouvement
  // touché s'affiche par-dessus la fiche de création, conservée dessous. [Demande du 05/11 (soir) : remplacement de la route par
  // la fiche du mouvement — remplacé.]
  const [chosen, setChosen] = useState<Movement | null>(null);
  const isCovered = chosen !== null;
  useEffect(() => onCoveredChange?.(isCovered), [isCovered, onCoveredChange]);
  // Sortie vers la Composition (contexte Séance) : la garde d'abandon est levée avant la navigation (le nom tapé servait à chercher).
  const [leaving, setLeaving] = useState(false);
  const isSessionContext = onMovementChosen !== undefined;
  const [pendingDecision, setPendingDecision] = useState<{ readonly decision: MovementSaveDecision; readonly movement: Movement } | null>(null);
  const [isLevelsScreenOpen, setIsLevelsScreenOpen] = useState(false);
  // PRE-8 (B.8) : un Mouvement archivé s'ouvre en consultation seule (ni crayon, ni ajout de niveau),
  // comme une Séance archivée ; il se restaure depuis les Archives du Catalogue.
  const [isArchived, setIsArchived] = useState(kept?.archived ?? false);
  // A-2 (11/11/2026, Figma 12119:25304) : Mouvement importé d’une Bibliothèque — lecture seule, ni crayon ni
  // duplication ; sa provenance (« Bibliothèque · rév. N ») remplace le crayon. Les Exercices restent réglables.
  const [importedFrom, setImportedFrom] = useState<ImportedMovementInfo | null>(kept?.imported ?? null);
  // Recette du 11/11/2026 (a1-lecture-seule) : fenêtre d'information de la fiche importée, ouverte et fermée d'un appui.
  const [importedInfoOpen, setImportedInfoOpen] = useState(false);
  const [bodyZonesToken, setBodyZonesToken] = useState(0);
  const { zones: bodyZones, loaded: bodyZonesLoaded } = useBodyZones(bodyZonesToken);
  const { categories, loaded: categoriesLoaded, reload: reloadCategories } = useCategories();
  const { silhouette, loaded: silhouetteLoaded } = useSilhouette();
  const [mediaDraftId] = useState(() => `movement:${movementId ?? Crypto.randomUUID()}`);
  const categoryAccessRef = useRef<View>(null);
  const categorySheet = useReferenceSheet(categoryAccessRef);
  const equipmentAccessRef = useRef<View>(null);
  const equipmentSheet = useReferenceSheet(equipmentAccessRef);
  const specialtyAccessRef = useRef<View>(null);
  const specialtySheet = useReferenceSheet(specialtyAccessRef);
  const gesturalFamilyAccessRef = useRef<View>(null);
  const gesturalFamilySheet = useReferenceSheet(gesturalFamilyAccessRef);
  const { equipment, loaded: equipmentLoaded } = useEquipmentReferentialState();
  // Affichage en un temps (27/12/2026) : une fiche existante (ou une variante) n'affiche son contenu — et ses commandes d'en-tête —
  // qu'une fois le mouvement, ses Zones, sa Catégorie, la silhouette et le matériel connus, tous ensemble ; jamais le matériel ajouté
  // après coup. La création reste affichée aussitôt, comme avant (rien à lire).
  // Hermann, 31/12/2026 (« la famille gestuelle doit être renseignée pour une fiche créée aussi ») : familles des catalogues proposées
  // sous les zones de la fiche (fenêtre du filtre Famille gestuelle des Mouvements), lues seulement pour un mouvement personnel modifiable.
  const familyChoices = useGesturalFamilyChoices(!readOnly && importedFrom === null && loadState === "ready");
  const familyOptions = useMemo(() => gesturalFamilyOptions(familyChoices.families, draft.gesturalFamilies), [familyChoices.families, draft.gesturalFamilies]);
  const familyGroups = useMemo(
    () =>
      gesturalFamilyPickerGroups({
        // Zones de la fiche, dans l'ordre du référentiel (même ordre que la fenêtre du filtre).
        zones: bodyZones.filter((zone) => draft.bodyZoneIds.includes(zone.id)).map((zone) => ({ id: zone.id, name: zone.name })),
        families: familyOptions,
        familiesByMovement: familyChoices.familiesByMovement,
        zonesByMovement: familyChoices.zonesByMovement,
      }),
    [draft.bodyZoneIds, bodyZones, familyOptions, familyChoices.familiesByMovement, familyChoices.zonesByMovement],
  );
  const isShown =
    loadState === "ready" && (movementId === null && variantOf === null ? true : bodyZonesLoaded && categoriesLoaded && silhouetteLoaded && equipmentLoaded);
  const nameRef = useRef(draft.name);

  const load = useCallback(
    (isCancelled: () => boolean) => {
      const targetId = movementId ?? variantOf;
      // Sans service de Mouvement, l'état initial est déjà « erreur » (voir `loadState`).
      if (!catalogue || targetId === null) return;
      // Affichage en un temps : fiche reprise de la mémoire, rien à relire (aucune écriture depuis sa lecture).
      if (kept !== undefined) return;
      const openingKey = movementOpeningKey(movementId);
      Promise.all([
        catalogue.findMovement(targetId),
        service.supportsMovementLevels ? service.getMovementLevels(targetId) : null,
        movementId !== null ? catalogue.isArchived(movementId) : false,
        movementId !== null ? importedMovementInfo(movementId).catch(() => null) : null,
      ])
        .then(([movement, movementLevels, archived, imported]) => {
          if (isCancelled()) return;
          if (!movement) {
            setLoadState("error");
            return;
          }
          if (movementId !== null) {
            displayMemory<MovementOpening>(service, "movement-opening", MOVEMENT_OPENING_CAPACITY).set(openingKey, {
              movement,
              levels: movementLevels,
              archived,
              imported,
            });
            const loaded = draftOf(movement);
            setOrigin(movement);
            setInitial(loaded);
            setDraft(loaded);
            setLevels(movementLevels);
            setIsArchived(archived);
            setImportedFrom(imported);
            // F07 : le Catalogue ouvre la fiche en édition ; un Mouvement archivé reste en consultation (B.8),
            // un Mouvement importé aussi (A-2).
            if (openInEdit && !archived && imported === null) setMode("edit");
          } else {
            // Variante (« Ajouter un niveau ») : Catégorie, Zones et nom commencé seulement.
            const started: Draft = { ...EMPTY_DRAFT, name: movement.name, categoryId: movement.categoryId, bodyZoneIds: [...movement.bodyZoneIds] };
            setInitial(started);
            setDraft(started);
            setNameHintVisible(true);
            setVariant({
              originId: movement.id,
              placement: variantPlacement,
              position: variantLevelPosition(movementLevels?.position ?? null, variantPlacement),
            });
          }
          setLoadState("ready");
        })
        .catch((error: unknown) => {
          if (isCancelled()) return;
          console.error("Le mouvement n'a pas pu être chargé.", error);
          setLoadState("error");
        });
    },
    [catalogue, service, movementId, variantOf, variantPlacement, openInEdit, kept],
  );

  useEffect(() => {
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const isDirty = draftKey(draft) !== draftKey(initial);
  const { isPendingExit, cancelExit, confirmExit } = useCompositionExitGuard(isDirty && !isDone && !leaving, () => {
    service.abandonMediaDraft(mediaDraftId).catch(() => undefined);
    // Arbitrage de Hermann du 06/11/2026 (« A. Revenir à la modale avec tous les formats. ») : annulée, la fiche ouverte par
    // Exercice libre revient à la modale « Créer un exercice » (n-cat-libre : « Annulée > Modale de Création d'un exercice »). [r-creer :
    // « amène à la composition de séance vide » — remplacé : la Composition vide d'un « Créer » renvoyait aussitôt au Catalogue.]
  });

  useEffect(() => {
    if (!isDone) return;
    if (overlay !== undefined) {
      overlay.onClose();
      return;
    }
    // r-creer : enregistrée, la fiche ouverte par Exercice libre revient directement à la Composition, avec l'exercice.
    if (isSessionContext && closesFormatsWindow) requestFormatsWindowClose();
    // m-carte : « Après Appui sur ajouter un niveau et validation d’un nouveau niveau, ne pas revenir sur la fiche précédente mais
    // sur le catalogue des mouvements » — toutes les fiches de mouvement empilées se retirent.
    if (returnDepth > 1 && typeof router.dismiss === "function") {
      router.dismiss(returnDepth);
      return;
    }
    router.back();
    // `overlay` est stable pendant la vie de la fiche ; seule la fin compte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone]);
  useEffect(() => {
    if (!leaving) return;
    service.abandonMediaDraft(mediaDraftId).catch(() => undefined);
    router.back();
  }, [leaving, mediaDraftId, router, service]);
  const closeSheet = () => {
    if (overlay !== undefined) {
      overlay.onClose();
      return;
    }
    // Annulée (Exercice libre) : retour à la modale « Créer un exercice » (arbitrage du 06/11/2026, choix A).
    router.back();
  };
  // Recette iPhone du 06/11/2026 (t-fiche-choix, t-cat-choix ; reformulation validée par Hermann) : « Appuyer sur le bouton retour,
  // ramène à la fiche de mouvement telle qu’elle était avant d’avoir sélectionné le mouvement du résultat de la recherche, appuyer
  // sur valider la ferme et on arrive à la composition de séance » (Exercice libre) / « … au catalogue de mouvements » (Catalogue).
  // Retour ne fait que retirer la fiche choisie : le brouillon de création (nom tapé, champs saisis) est l'état de cette fiche,
  // conservé dessous. [Séance : « la croix revient à la modale « Créer un exercice » » (arbitrage du 06/11/2026, A, appliqué à la
  // fiche choisie) — remplacé : la croix de la fiche choisie devient Retour ; la croix de la fiche de création garde l'arbitrage A.]
  const chosenOverlay = (movement: Movement) => ({
    onClose: () => setChosen(null),
    validate: {
      onPress: isSessionContext
        ? () => {
            // r-creer : coche → Composition avec l'exercice.
            onMovementChosen?.(movement);
            if (closesFormatsWindow) requestFormatsWindowClose();
            setLeaving(true);
          }
        : // t-cat-choix : coche → Catalogue des mouvements (fermeture de la fiche de création, sans enregistrement).
          () => setLeaving(true),
      accessibilityLabel: t.validate,
    },
  });
  // t-fiche-choix : la fiche choisie est en lecture seule — le clavier du nom (ouvert pendant la recherche) se ferme.
  const choose = (movement: Movement) => {
    Keyboard.dismiss();
    setChosen(movement);
  };

  const onlyNameEntered = draftKey({ ...draft, name: "", categoryId: null, bodyZoneIds: [], equipmentIds: [], specialtyIds: [], gesturalFamilies: [] }) === draftKey(EMPTY_DRAFT);
  const searchContext = useMemo(() => ({ categoryId: draft.categoryId, bodyZoneIds: draft.bodyZoneIds }), [draft.categoryId, draft.bodyZoneIds]);
  // Recette A/B B.10 (remarque 7) : la recherche de mouvement similaire vaut aussi pour un nouveau
  // niveau (menu Niveau, Plus facile / Plus difficile du Catalogue), dès que le nom repris est modifié
  // (invite « (compléter le nom) » retirée) — même mécanisme que la création.
  const originChoice = useMovementOriginChoice({
    service,
    name: draft.name,
    available: catalogueAccess && mode === "create" && !nameHintVisible && loadState === "ready" && onlyNameEntered,
    uniqueness: {
      excludedMovementId: mode === "edit" ? (origin?.id ?? null) : null,
      suspended: mode === "consult",
      messageHidden: nameHintVisible,
    },
    context: searchContext,
    // PRE-9 CAT.2 (CE-MVT-RESULT-01) et décision de Hermann du 30/10/2026 : « Utiliser ce mouvement
    // n'est plus utile sur la carte de résultat de recherche dans la composition de séance,
    // l'utilisateur doit simplement appuyer sur la carte pour l'utiliser. Et À partir du catalogue
    // des mouvements, cette option n'est pas utile, seul la création d'un niveau est une action
    // pertinente. » — Catalogue : carte Résultat, « Ajouter un niveau » seul [remplace « Ouvrir ce
    // mouvement », recette A/B B.10 remarque 6] ; Séance : carte Composition, toucher = utiliser.
    cardVariant: onMovementChosen !== undefined ? "composition" : "result",
    ...(onMovementChosen === undefined ? { actionLabels: t.suggestion } : {}),
    ...(onMovementChosen !== undefined
      ? {
          onSameMovement: (choice: MovementChoice) => {
            // PRE-9 A.2 : le Mouvement existant devient l'Exercice de la Séance ; aucun doublon. r-creer : sa fiche s'affiche d'abord
            // en fondu ; la coche le remet à la Composition.
            choose(choice.movement);
          },
        }
      : {}),
    ...(onMovementChosen === undefined ? { onOpenMovement: (choice: MovementChoice) => choose(choice.movement) } : {}),
    onVariant: onMovementChosen !== undefined ? undefined : (choice, placement) => {
      setSaveError(false);
      setVariant({ originId: choice.movement.id, placement, position: variantLevelPosition(choice.level, placement) });
      setDraft((current) => ({
        ...current,
        categoryId: current.categoryId ?? choice.movement.categoryId,
        bodyZoneIds: current.bodyZoneIds.length === 0 ? [...choice.movement.bodyZoneIds] : current.bodyZoneIds,
      }));
      setNameHintVisible(true);
    },
  });

  function patchForm(next: Partial<ActivityEditorFormValue>) {
    setSaveError(false);
    if (next.name !== undefined) {
      if (next.name !== nameRef.current) setNameHintVisible(false);
      nameRef.current = next.name;
    }
    setDraft((current) => ({
      ...current,
      ...(next.name !== undefined ? { name: next.name } : {}),
      ...(next.instructionSteps !== undefined ? { instructionSteps: next.instructionSteps } : {}),
      ...(next.bodyZoneIds !== undefined ? { bodyZoneIds: next.bodyZoneIds } : {}),
      ...(next.media !== undefined ? { media: next.media } : {}),
    }));
  }

  // Recette A/B B.10 (b2-5, remarque 7) : en création (Mouvement ou niveau), un nom déjà utilisé
  // garde le clavier sur le Nom à l'appui sur Entrée et rend le reste de la fiche non modifiable
  // jusqu'à un nom disponible ; le message d'unicité (`10175:20349`) reste affiché au-dessus.
  const isNameBlocking = mode === "create" && originChoice.nameTaken;
  const candidate = movementOfDraft(draft, origin?.id ?? "draft", origin?.levelGroup ?? null);
  const isValid = validateMovement(candidate).ok;

  async function write(run: () => Promise<{ readonly status: string }>, saved?: Movement) {
    setIsSaving(true);
    setSaveError(false);
    try {
      const result = await run();
      if (result.status === "SAVED") {
        service.commitMediaDraft(mediaDraftId);
        // PRE-9 A.2 (CE-MVT-01 §4) : identité enregistrée rendue au contexte appelant (Séance).
        if (saved !== undefined) onMovementChosen?.(saved);
        setIsDone(true);
        return;
      }
      if (result.status === "DUPLICATE_NAME") {
        originChoice.markNameTaken(candidate.name);
      } else {
        setSaveError(true);
      }
    } catch (error) {
      console.error("Le mouvement n'a pas pu être enregistré.", error);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleFinish() {
    if (!catalogue || isSaving || !isValid) return;
    if (mode === "create") {
      const movement = movementOfDraft(draft, Crypto.randomUUID(), null);
      if (variant !== null) {
        await write(() => catalogue.createVariant(movement, variant.originId, variant.placement === "BEFORE_ORIGIN" ? "EASIER" : "HARDER"));
      } else {
        await write(() => catalogue.createIndependent(movement), movement);
      }
      return;
    }
    if (mode !== "edit" || origin === null) return;
    const movement = movementOfDraft(draft, origin.id, origin.levelGroup);
    try {
      const assessment = await catalogue.assessSave(movement);
      if (assessment.status !== "ASSESSED") {
        setSaveError(true);
        return;
      }
      switch (assessment.decision.kind) {
        case "NONE":
          setIsDone(true);
          return;
        case "SILENT":
          await write(() => catalogue.update(movement));
          return;
        case "CONFIRM":
        case "CHOICE":
          setPendingDecision({ decision: assessment.decision, movement });
          return;
      }
    } catch (error) {
      console.error("La sauvegarde du mouvement n'a pas pu être évaluée.", error);
      setSaveError(true);
    }
  }

  const levelMenu = useMemo<EditorLevel | null>(() => {
    if (variant !== null) return { position: variant.position, menu: null };
    if (mode === "create") return { position: null, menu: null };
    if (levels === null) return { position: null, menu: null };
    // F07 : ouverte en édition depuis le Catalogue, la fiche garde le menu Niveau (consulter un autre
    // membre, ajouter un niveau) ; une édition entrée par le crayon le garde fermé, comme avant.
    if (origin === null) return { position: levels.position, menu: null };
    if (readOnly) return { position: displayedLevelPosition(levels, origin.id), menu: null };
    // A-2 (11/11/2026) : Mouvement importé en lecture seule — ni nouveau niveau dérivé de lui, ni
    // réordonnancement (entrées grisées) ; consulter un autre niveau reste permis (recette fn6, 12/11).
    const imported = importedFrom !== null;
    if (mode === "edit" && !openInEdit) return { position: displayedLevelPosition(levels, origin.id), menu: null };
    const total = levels.position?.total ?? 0;
    return {
      position: displayedLevelPosition(levels, origin.id),
      menu: {
        currentDefinitionId: null,
        // Recette A/B B.10 (q6-2) : un niveau archivé reste consultable, signalé « (archivé) ».
        levels: levels.levels.map((entry) => {
          const displayed = displayedLevelPosition(levels, entry.movement.id);
          return {
            rank: entry.rank,
            displayRank: displayed?.rank ?? entry.rank,
            total: displayed?.total ?? total,
            name: entry.movement.name,
            movementId: entry.movement.id,
            exercises: [],
            archived: entry.archived === true,
          };
        }),
        // Recette A/B B.10 (b2-8) : « Ouvrir un autre niveau », textes réduits (panneau de repli).
        levelsLabel: strings.screens.activities.editor.levelMenu.openOtherLevel,
        compact: true,
        onChangeLevel: () => undefined,
        // « Ajouter un niveau » : variante explicite de ce mouvement, avant ou après lui.
        onAddLevel: isArchived || imported ? null : (placement) => router.push({ pathname: "/movement", params: { variantOf: origin.id, placement, returnDepth: "2" } }),
        onReorderLevels: imported ? null : () => setIsLevelsScreenOpen(true),
        movementChoice: {
          currentMovementId: origin.id,
          // « Changer de niveau » : consulter un autre membre, sans reclassement.
          onChangeMovement: (id) => {
            if (id !== origin.id) {
              router.replace({ pathname: "/movement", params: openInEdit ? { movementId: id, mode: MOVEMENT_EDIT_MODE_PARAM } : { movementId: id } });
            }
          },
        },
      },
    };
  }, [variant, mode, levels, origin, router, isArchived, openInEdit, readOnly, importedFrom]);

  // Ordre de Hermann du 01/11/2026 (ch13 CE-T03-08 « Menu Créer — état cible », l.5269) : ouverte par
  // « Créer un exercice » de la Composition (contexte Séance), la fiche porte ce titre et sa
  // confirmation ce libellé ; les autres contextes gardent les leurs.
  // r-creer (Q2 du 06/11) : « Choisir ou créer un mouvement » pour la fiche ouverte par Exercice libre. [Ordre du 01/11/2026 :
  // « Créer un exercice » — remplacé.]
  const title =
    mode === "create" ? (isSessionContext && catalogueAccess ? t.titles.sessionChooseOrCreate : t.titles.create) : mode === "edit" ? t.titles.edit : t.titles.consult;
  const formValue: ActivityEditorFormValue = {
    name: draft.name,
    instructionSteps: draft.instructionSteps,
    executionParameters: UNUSED_PARAMETERS,
    bodyZoneIds: draft.bodyZoneIds,
    media: draft.media,
  };
  // Nouvelle présentation (Hermann, 23/12/2026) : boutons posés sur la photo, puis sur le contenu qui monte, sans barre (24/12/2026).
  // Hermann, 24/12/2026 : « l'ancien titre réapparaît lorsqu'on déplace le contenu vers le haut » et « nouveau mouvement : supprimer
  // le titre Nouveau mouvement » — aucun titre visible, création comprise ; il reste lu par VoiceOver.
  // [Titre rendu avec la barre pleine ; création : en-tête au-dessus du corps, « Nouveau mouvement » — remplacés.]
  const isHeaderBare = loadState !== "error";
  // Fiche en feuille : boutons à 8 du bord de la photo.
  const headerTopInset = readOnly || inSheet ? spacing[8] : insets.top;
  const shownTitle = mode === "create" && !isSessionContext ? t.sheet.createTitle : title;
  // Hermann, 24/12/2026 : « Retirer le bouton […] tant que toutes les informations obligatoires ne sont pas renseignées. »
  const canSave = isValid && !originChoice.nameTaken;
  // Hermann, 29/12/2026 (D-729) : croix ou glissement vers le bas de la fiche avec des modifications non enregistrées —
  // « Enregistrer / Abandonner ». Enregistrer vaut la coche (la fiche reste ouverte si elle ne peut pas encore être enregistrée) ;
  // Abandonner rejoue la fermeture interceptée. Fermer le dialogue sans choisir reste sur la fiche.
  // [Dialogue « Abandonner les modifications ? » — Annuler / Confirmer (`ExerciseExitConfirmModal`) — remplacé.]
  useEffect(() => {
    if (!isPendingExit) return;
    const l = t.leaveDialog;
    Alert.alert(
      l.title,
      mode === "create" ? l.createMessage : l.editMessage,
      [
        {
          text: l.save,
          onPress: () => {
            cancelExit();
            if (canSave) void handleFinish();
          },
        },
        { text: l.discard, style: "destructive", onPress: confirmExit },
      ],
      { cancelable: true, onDismiss: cancelExit },
    );
    // Un dialogue par fermeture interceptée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPendingExit]);

  return (
    <ScreenShell>
      <MovementSheetHeader bare={isHeaderBare}>
      <EditorHeader
        title={shownTitle}
        titleHidden={loadState !== "error"}
        raisedActions={isHeaderBare}
        onClose={closeSheet}
        // t-fiche-choix, t-cat-choix (06/11/2026) : « que la Croix se transforme en bouton retour » — fiche d'un mouvement choisi.
        accessibilityLabel={overlay !== undefined ? t.back : t.close}
        {...(overlay !== undefined ? { backIcon: true } : {})}
        trailing={
          isShown && importedFrom !== null
            ? <ImportedMovementAction open={importedInfoOpen} raised={isHeaderBare} onPress={() => setImportedInfoOpen((open) => !open)} />
            : isShown && mode === "consult" && !isArchived && !readOnly ? <EditMovementAction raised={isHeaderBare} onPress={() => setMode("edit")} /> : null
        }
        topInset={headerTopInset}
        // Demande de Hermann du 05/11/2026 (soir) : « fiche modifier un mouvement : retirer le bouton d'action en bas, mettre un
        // bouton d'action standard Valider en haut à droite » — coche d'en-tête (§18–§19), même règle d'activation que « Terminer ».
        // Recette du 05/11/2026 au soir (m-valider, Hermann : « En création, retirer le bouton terminer, mettre la Coche valider en
        // haut ») : aussi en création.
        // t-cat-choix : la coche de la fiche choisie vaut en consultation ; entrée en édition par le crayon, la coche enregistre.
        {...(overlay?.validate !== undefined && mode === "consult"
          ? { validate: { onPress: overlay.validate.onPress, enabled: isShown, accessibilityLabel: overlay.validate.accessibilityLabel } }
          : // [En création aussi — remplacé le 23/12/2026 (Hermann : « il n'y a pas de bouton enregistrer en haut à droite […] Le
            // bouton en bas dit déjà "Créer le mouvement" »).]
            isShown && mode === "edit" && !readOnly
            ? {
                validate: {
                  onPress: () => {
                    void handleFinish();
                  },
                  enabled: !isSaving && canSave,
                  accessibilityLabel: t.validate,
                },
              }
            : {})}
      />
      <MovementSheetHeaderSeparator bare={isHeaderBare} />
      {isShown && importedFrom !== null && importedInfoOpen ? (
        <ImportedMovementInfoPanel info={importedFrom} onClose={() => setImportedInfoOpen(false)} />
      ) : null}
      </MovementSheetHeader>
      {loadState === "error" ? (
        <FadeView style={[styles.loadErrorBody, { paddingHorizontal: sideMargin }]} testID="movement-load-error">
          <Text style={styles.loadErrorMessage}>{t.loadError}</Text>
          <Pressable
            onPress={() => {
              setLoadState("loading");
              load(() => false);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.retry}
            style={styles.loadErrorRetry}
            testID="movement-load-retry"
          >
            <Text style={styles.loadErrorRetryLabel}>{t.retry}</Text>
          </Pressable>
        </FadeView>
      ) : null}
      {isShown ? (
        <ActivityEditorForm
          variant="movement"
          value={formValue}
          onChange={patchForm}
          movementPhases={{ value: draft.phases, onChange: (phases) => setDraft((current) => ({ ...current, phases })) }}
          bodyZones={bodyZones}
          onBodyZonesPickerClose={() => setBodyZonesToken((current) => current + 1)}
          silhouette={silhouette}
          category={toEditorCategory(draft.categoryId, categories)}
          onOpenCategory={() => {
            setSaveError(false);
            categorySheet.open();
          }}
          isCategoryPickerOpen={categorySheet.isOpen}
          categoryAccessRef={categoryAccessRef}
          profileSideRecoverySecondsDefault={0}
          contentLocked={mode === "consult"}
          onNameEndEditing={originChoice.onNameEndEditing}
          // t-fiche-choix (06/11/2026) : « il faut aussi que le résultat de la recherche disparaisse » — panneau retiré tant qu'un
          // mouvement choisi est affiché ; Retour le rend tel qu'il était.
          nameAssist={chosen === null ? originChoice.nameAssist : null}
          // Recette A/B B.10 (q6-2) : un Mouvement archivé est signalé après son nom, en gris.
          nameHint={
            isArchived ? t.archivedNameSuffix : nameHintVisible ? editorStrings.movementSuggestion.completeNameHint : null
          }
          namePrompt={MOVEMENT_NAME_PROMPT}
          // Recette A/B B.10 (remarque 5) : curseur dans le Nom à l'ouverture d'une création.
          autoFocusName={mode === "create"}
          bodyLocked={isNameBlocking}
          keepNameFocusOnSubmit={isNameBlocking}
          level={levelMenu}
          mediaService={service}
          mediaDraftId={mediaDraftId}
          finishLabel={isSessionContext ? t.sessionFinish : t.sheet.createFinish}
          onFinish={() => {
            void handleFinish();
          }}
          isFinishDisabled={isSaving || !canSave}
          errorMessage={saveError ? t.saveError : null}
          // Bouton du bas en création seulement (23/12/2026) ; modification : coche de l'en-tête ; consultation : aucune commande.
          hideFinish={readOnly || mode !== "create" || !canSave}
          movementPresentation={{
            mode,
            aliases: draft.aliases,
            safetyNotes: importedFrom?.safetyNotes ?? null,
            equipment: equipmentNamesOf(draft.equipmentIds, equipment) ?? importedFrom?.equipment ?? null,
            equipmentAccess: { ref: equipmentAccessRef, isOpen: equipmentSheet.isOpen, open: equipmentSheet.open },
            // Hermann, 27/12/2026 (« Tu peux lancer la saisie manuelle des spécialités des mouvements personnels dans la fiche
            // mouvement. ») : mouvement importé, spécialités de sa fiche, en lecture seule (inchangé) ; mouvement personnel, celles
            // saisies, choisies dans la feuille Spécialité.
            specialties: importedFrom !== null ? importedFrom.classification.specialties.map((item) => item.label) : draft.specialtyIds.map(specialtyLabel),
            ...(importedFrom === null ? { specialtyAccess: { ref: specialtyAccessRef, isOpen: specialtySheet.isOpen, open: specialtySheet.open } } : {}),
            // Hermann, 31/12/2026 (« la famille gestuelle doit être renseignée pour une fiche créée aussi ») : mouvement importé, familles
            // de sa fiche, en lecture seule (inchangé) ; mouvement personnel, celles saisies, choisies dans la fenêtre Familles gestuelles.
            gesturalFamilies:
              importedFrom !== null ? importedFrom.classification.gesturalFamilies.map((item) => item.label) : draft.gesturalFamilies.map((item) => item.label),
            ...(importedFrom === null
              ? { gesturalFamilyAccess: { ref: gesturalFamilyAccessRef, isOpen: gesturalFamilySheet.isOpen, open: gesturalFamilySheet.open } }
              : {}),
            headerOverlap: headerTopInset + dimensions.header.contentHeight,
          }}
          {...(onBodyMeasure !== undefined ? { onBodyMeasure } : {})}
          finishSlotTestID="movement-finish-slot"
          finishActionTestID="movement-finish-action"
          errorTestID="movement-save-error"
        />
      ) : null}

      {categorySheet.isMounted ? (
        <CategoryPickerModal
          key={categorySheet.generation}
          // Hermann, 28/12/2026 : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de l'écran avec voile grisé ».
          centered
          visible={categorySheet.isOpen}
          onDismissed={categorySheet.dismissed}
          selectedId={draft.categoryId}
          onSelect={(id) => setDraft((current) => ({ ...current, categoryId: id }))}
          onCategoryRetired={(id) => setDraft((current) => (current.categoryId === id ? { ...current, categoryId: null } : current))}
          onClose={() => {
            categorySheet.close();
            reloadCategories();
          }}
        />
      ) : null}

      {equipmentSheet.isMounted ? (
        <EquipmentPickerModal
          key={equipmentSheet.generation}
          centered
          visible={equipmentSheet.isOpen}
          onDismissed={equipmentSheet.dismissed}
          selectedIds={draft.equipmentIds}
          onConfirm={(ids) => {
            setSaveError(false);
            setDraft((current) => ({ ...current, equipmentIds: ids }));
          }}
          onEquipmentRetired={(id) => setDraft((current) => ({ ...current, equipmentIds: current.equipmentIds.filter((item) => item !== id) }))}
          onClose={equipmentSheet.close}
        />
      ) : null}

      {specialtySheet.isMounted ? (
        <SpecialtyPickerModal
          key={specialtySheet.generation}
          centered
          visible={specialtySheet.isOpen}
          onDismissed={specialtySheet.dismissed}
          selectedIds={draft.specialtyIds}
          onConfirm={(ids) => {
            setSaveError(false);
            setDraft((current) => ({ ...current, specialtyIds: [...ids].sort((a, b) => specialtyRank(a) - specialtyRank(b)) }));
          }}
          onClose={specialtySheet.close}
        />
      ) : null}

      {gesturalFamilySheet.isMounted ? (
        <GesturalFamilyPickerModal
          key={gesturalFamilySheet.generation}
          centered
          visible={gesturalFamilySheet.isOpen}
          onDismissed={gesturalFamilySheet.dismissed}
          families={familyOptions}
          groups={familyGroups}
          selectedIds={draft.gesturalFamilies.map(gesturalFamilyKey)}
          onConfirm={(keys) => {
            setSaveError(false);
            setDraft((current) => ({ ...current, gesturalFamilies: familiesOfKeys(keys, familyChoices.families, current.gesturalFamilies) }));
          }}
          onClose={gesturalFamilySheet.close}
        />
      ) : null}


      {pendingDecision !== null && catalogue ? (
        pendingDecision.decision.kind === "CHOICE" ? (
          <MovementSaveDialog
            variant="CHOICE"
            otherCount={pendingDecision.decision.otherCount}
            withoutNewMovementDetail
            onConfirm={(choice) => {
              const movement = pendingDecision.movement;
              setPendingDecision(null);
              if (choice === "UPDATE") {
                void write(() => catalogue.update(movement));
              } else if (originChoice.checkDistinctName(movement.name)) {
                // « Créer un nouveau mouvement » : original et Exercices inchangés, nouvelle entrée sans famille.
                void write(() => catalogue.createAsNew(movement, Crypto.randomUUID()));
              }
            }}
            onCancel={() => setPendingDecision(null)}
          />
        ) : (
          <MovementSaveDialog
            variant="CONFIRM"
            otherCount={pendingDecision.decision.kind === "CONFIRM" ? pendingDecision.decision.otherCount : 0}
            onConfirm={() => {
              const movement = pendingDecision.movement;
              setPendingDecision(null);
              void write(() => catalogue.update(movement));
            }}
            onCancel={() => setPendingDecision(null)}
          />
        )
      ) : null}

      {originChoice.overlays}

      {isLevelsScreenOpen && origin !== null ? (
        <MovementLevelsScreen
          service={service}
          movementId={origin.id}
          onClose={() => {
            setIsLevelsScreenOpen(false);
            if (mode === "edit") {
              // F07 : en édition, seuls les rangs sont relus — le brouillon en cours est conservé.
              service
                .getMovementLevels(origin.id)
                .then(setLevels)
                .catch((error: unknown) => console.error("Les niveaux du mouvement n'ont pas pu être relus.", error));
            } else {
              load(() => false);
            }
          }}
        />
      ) : null}

      {chosen !== null ? (
        <Reanimated.View
          entering={reduceMotion ? undefined : FadeIn.duration(CHOSEN_FADE_MS)}
          exiting={reduceMotion ? undefined : FadeOut.duration(CHOSEN_FADE_MS)}
          style={[StyleSheet.absoluteFill, styles.chosenOverlay]}
          testID="movement-chosen-overlay"
        >
          <MovementSheet
            key={chosen.id}
            movementId={chosen.id}
            variantOf={null}
            variantPlacement="AFTER_ORIGIN"
            inSheet={inSheet}
            readOnly={isSessionContext}
            overlay={chosenOverlay(chosen)}
          />
        </Reanimated.View>
      ) : null}
    </ScreenShell>
  );
}

/** Fondu d'apparition de la fiche d'un mouvement choisi (m-carte, r-creer). */
const CHOSEN_FADE_MS = MOTION_FADE_MS; // Règle générale des mouvements (06/12/2026, motion.ts). [Avant : 300 — remplacé.]
/** Au-dessus de toutes les couches de l'éditeur de création (la plus haute, le voile du menu Niveau, est à 10). */
const CHOSEN_OVERLAY_Z_INDEX = 100;

/**
 * Zones corporelles du référentiel persistant (relu à la fermeture de leur feuille). Affichage en un temps (27/12/2026) : prises en
 * mémoire dès le premier rendu (`cachedBodyZones`) ; `loaded` une fois la liste connue (lue ou en échec).
 */
function useBodyZones(refreshToken: number): { readonly zones: readonly BodyZone[]; readonly loaded: boolean } {
  const service = useActivityDefinitionService();
  const [state, setState] = useState<{ readonly zones: readonly BodyZone[]; readonly loaded: boolean }>(() => {
    const known = typeof service.cachedBodyZones === "function" ? service.cachedBodyZones() : undefined;
    return known !== undefined ? { zones: known, loaded: true } : { zones: [], loaded: false };
  });
  useEffect(() => {
    let cancelled = false;
    service.listBodyZones().then(
      (result) => {
        if (!cancelled) setState((current) => (current.loaded && current.zones === result ? current : { zones: result, loaded: true }));
      },
      (error: unknown) => {
        if (cancelled) return;
        console.error("Impossible de charger les Zones corporelles.", error);
        setState((current) => (current.loaded ? current : { ...current, loaded: true }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service, refreshToken]);
  return state;
}

/** Catégories (pilule), relues à la fermeture de leur feuille ; en mémoire dès le premier rendu (27/12/2026, `cachedCategories`). */
function useCategories() {
  const referentialService = useReferentialService();
  const [state, setState] = useState<{ readonly categories: readonly Category[]; readonly loaded: boolean }>(() => {
    const known = typeof referentialService.cachedCategories === "function" ? referentialService.cachedCategories() : undefined;
    return known !== undefined ? { categories: known, loaded: true } : { categories: [], loaded: false };
  });
  const reload = useCallback(() => {
    referentialService.listCategories().then(
      (result) => setState((current) => (current.loaded && current.categories === result ? current : { categories: result, loaded: true })),
      (error: unknown) => {
        console.error("Impossible de charger les catégories.", error);
        setState((current) => (current.loaded ? current : { ...current, loaded: true }));
      },
    );
  }, [referentialService]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { categories: state.categories, loaded: state.loaded, reload };
}

/** Silhouette du Profil pour le sélecteur de Zones ; Profil en mémoire dès le premier rendu (27/12/2026, `cachedProfile`). */
function useSilhouette(): { readonly silhouette: Silhouette | null; readonly loaded: boolean } {
  const profileService = useProfileService();
  const [state, setState] = useState<{ readonly silhouette: Silhouette | null; readonly loaded: boolean }>(() => {
    const known = cachedProfileOf(profileService);
    return known !== undefined ? { silhouette: known.silhouette, loaded: true } : { silhouette: null, loaded: false };
  });
  useEffect(() => {
    let cancelled = false;
    profileService.getProfile().then(
      (profile) => {
        if (!cancelled) setState((current) => (current.loaded && current.silhouette === profile.silhouette ? current : { silhouette: profile.silhouette, loaded: true }));
      },
      () => {
        if (!cancelled) setState((current) => (current.loaded ? current : { ...current, loaded: true }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [profileService]);
  return state;
}

const styles = StyleSheet.create({
  // t-fiche-choix, m-carte (06/11/2026) : l'éditeur de la fiche de création est rendu sans conteneur (fragment) ; ses couches
  // superposées — zone de contexte (nom, Catégorie, Zones, Niveau, `zIndex` 1), panneau des résultats (`zIndex` 2), voile du
  // menu Niveau (`zIndex` 10) — sont donc sœurs de cette fiche et passaient devant elle : résultats restés visibles, contexte vierge
  // de la création affiché à la place de celui du mouvement choisi. La fiche choisie passe au-dessus de toutes.
  chosenOverlay: { backgroundColor: colors.background, zIndex: CHOSEN_OVERLAY_Z_INDEX, elevation: CHOSEN_OVERLAY_Z_INDEX },
  loadErrorBody: {
    flex: 1,
    justifyContent: "center",
    gap: spacing[12],
  },
  loadErrorMessage: {
    ...type.body,
    color: colors.textPrimary,
    textAlign: "center",
  },
  loadErrorRetry: {
    minHeight: minTouchTarget,
    alignSelf: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[16],
  },
  loadErrorRetryLabel: {
    ...type.button,
    color: colors.primary,
  },
});
