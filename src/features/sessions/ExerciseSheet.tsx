import { useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";

import { decodeInstructionSteps } from "@/domain/activities/instructionSteps";
import type { MovementPhaseList } from "@/domain/activities/movementPhaseList";
import { variantLevelPosition } from "@/domain/activities/movementSuggestion";
import type { MovementLevels } from "@/features/activities/ActivityDefinitionService";
import { ActivityEditorForm, type ActivityEditorFormValue } from "@/features/activities/ActivityEditorForm";
import { useActivityDefinitionService } from "@/features/activities/ActivityDefinitionServiceContext";
import type { EditorLevel } from "@/features/activities/MovementLevelMenu";
import { MovementSheetHeader } from "@/features/activities/MovementSheetCards";
import { importedMovementInfo, type ImportedMovementInfo } from "@/features/catalogue/importedMovements";
import {
  EditorHeader,
  editorLevelOf,
  isPersistedMovementOccurrence,
  occurrencePhaseList,
  toEditorCategory,
  useBodyZonesReferential,
  useCategories,
  useProfileDefaults,
} from "@/features/sessions/ExerciseScreen";
import { formatCompactDuration } from "@/features/sessions/compositionPresentation";
import { useSessionDraft } from "@/features/sessions/SessionDraftContext";
import { ReferentialServiceContext } from "@/features/reference-data/ReferentialServiceContext";
import { equipmentNamesOf, useEquipmentReferential } from "@/features/reference-data/useEquipmentReferential";
import { strings } from "@/shared/i18n";
import { ScreenShell } from "@/shared/ui/ScreenShell";
import { dimensions, spacing } from "@/shared/ui/tokens";

const noop = () => undefined;

/** Récupération propre à l'Exercice, en phrase ; `null` si elle n'est pas renseignée. */
function recoverySentence(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined) return null;
  const card = strings.executionParameters.card;
  return seconds > 0 ? card.recoveryBeforeNext.replace("{duration}", formatCompactDuration(seconds)) : card.noRecoveryBeforeNext;
}

function renseignedPhases(list: MovementPhaseList): MovementPhaseList {
  return { ...list, phases: list.phases.filter((phase) => phase.label.trim().length > 0) };
}

/**
 * Recette iPhone du 04/11/2026 — décision de Hermann (texte exact) : « décision prise concernant l'affichage
 * de la fiche exercice ou mouvement lors d'un appui court sur la photo d'une carte d'exercice dans la
 * composition de séance. Affichage de la fiche d'exercice avec photo, description phase et synthèse des
 * paramètres d'exécution. Pas de bouton d'action en bas, en lecture seule (donc pas d'accès aux paramètres
 * d'exécution en modification), pas d'affichage du titre de section ni de son champ si aucune valeur n'y est
 * renseignée. Affichage au format de la modale iOS, apparition et disparition par le bas. »
 *
 * Précision de Hermann du même jour (texte exact) : « oui, le reste la fiche ne change pas et on garde les
 * informations de la zone de contexte telles qu'elles sont, renseignées ou pas. »
 *
 * Fiche de l'Exercice (occurrence du brouillon de Séance) en consultation seule, présentée en feuille
 * (route `exercise-sheet`) : même gabarit que l'éditeur d'un Exercice existant (`CompositionExerciseEditor`) —
 * zone de contexte inchangée (nom, Catégorie, Zones corporelles, pastille de Niveau, renseignés ou non, sans
 * accès) ; dans le corps, sections sans valeur absentes ; synthèse des paramètres non touchable ; aucun
 * `Terminer`. Rien n'est écrit dans le brouillon.
 *
 * [23/12/2026, Hermann : « La nouvelle fiche sera affichée non seulement à la création et du catalogue, mais partout où on
 * affiche la fiche de mouvement (composition de séance, catalogue de sélection) » — remplace la zone de contexte par la
 * présentation commune ; « Dans cette séance » devient une carte, avant la Classification.]
 */
export function ExerciseSheet({
  exerciseId,
  onBodyMeasure,
}: {
  readonly exerciseId: string | null;
  readonly onBodyMeasure?: (measure: { readonly frame: number; readonly content: number }) => void;
}) {
  const router = useRouter();
  const { draft } = useSessionDraft();
  const service = useActivityDefinitionService();
  const bodyZones = useBodyZonesReferential(service);
  const { categories } = useCategories();
  const profile = useProfileDefaults();
  const exercise = exerciseId === null ? null : (draft.exercises.find((candidate) => candidate.id === exerciseId) ?? null);
  const [mediaDraftId] = useState(() => `exercise-sheet:${exerciseId ?? "none"}`);

  // Nouvelle présentation (23/12/2026) : la photo est défilée derrière l'en-tête.

  // Pastille de Niveau de la zone de contexte, comme l'éditeur d'un Exercice existant (sans menu : lecture seule).
  const movementId = (exercise?.sourceMovementId ?? "").trim();
  const persisted = exercise !== null && movementId.length > 0 && isPersistedMovementOccurrence(exercise, draft.movements);
  const variantOrigin = !persisted && movementId.length > 0 ? (draft.movements?.[movementId]?.levelOrigin ?? null) : null;
  const lookupId =
    service.supportsMovementLevels === true ? (persisted ? movementId : (variantOrigin?.movementId ?? null)) : null;
  const [loaded, setLoaded] = useState<{ readonly id: string; readonly levels: MovementLevels | "error" } | null>(null);
  useEffect(() => {
    if (lookupId === null) return;
    let cancelled = false;
    Promise.resolve()
      .then(() => service.getMovementLevels(lookupId))
      .then(
        (result) => {
          if (!cancelled) setLoaded({ id: lookupId, levels: result ?? "error" });
        },
        (error: unknown) => {
          if (cancelled) return;
          console.error("Les niveaux du mouvement n'ont pas pu être chargés.", error);
          setLoaded({ id: lookupId, levels: "error" });
        },
      );
    return () => {
      cancelled = true;
    };
  }, [service, lookupId]);
  // Consigne de sécurité, matériel et classification d'un mouvement importé : lus comme sur la fiche du Catalogue.
  const importedId = persisted ? movementId : null;
  const [imported, setImported] = useState<{ readonly id: string; readonly info: ImportedMovementInfo | null } | null>(null);
  useEffect(() => {
    if (importedId === null) return;
    let cancelled = false;
    importedMovementInfo(importedId)
      .catch(() => null)
      .then((info) => {
        if (!cancelled) setImported({ id: importedId, info });
      });
    return () => {
      cancelled = true;
    };
  }, [importedId]);
  // Matériel propre du mouvement enregistré (24/12/2026) : lu à part, l'occurrence de la séance ne le porte pas.
  const equipment = useEquipmentReferential();
  const referentials = useContext(ReferentialServiceContext);
  const [ownEquipment, setOwnEquipment] = useState<{ readonly id: string; readonly ids: readonly string[] } | null>(null);
  useEffect(() => {
    if (importedId === null || !referentials || typeof referentials.listMovementEquipment !== "function") return;
    let cancelled = false;
    referentials.listMovementEquipment().then(
      (byMovement) => {
        if (!cancelled) setOwnEquipment({ id: importedId, ids: byMovement.get(importedId) ?? [] });
      },
      (error: unknown) => console.error("Le matériel du mouvement n'a pas pu être lu.", error),
    );
    return () => {
      cancelled = true;
    };
  }, [importedId, referentials]);
  const importedFrom = imported !== null && imported.id === importedId ? imported.info : null;
  const levels = loaded !== null && loaded.id === lookupId ? loaded.levels : null;
  const levelPending = lookupId !== null && levels === null;
  let level: EditorLevel | null = null;
  if (persisted) {
    level = editorLevelOf(levels, null);
  } else if (variantOrigin !== null && levels !== null && levels !== "error") {
    level = { position: variantLevelPosition(levels.position, variantOrigin.placement), menu: null };
  }

  const value: ActivityEditorFormValue | null =
    exercise === null
      ? null
      : {
          name: exercise.name,
          instructionSteps: decodeInstructionSteps(exercise.instruction),
          executionParameters: exercise.executionParameters,
          bodyZoneIds: exercise.bodyZoneIds,
          media: exercise.media ?? [],
        };

  return (
    <ScreenShell>
      <MovementSheetHeader bare>
      <EditorHeader
        // Hermann, 24/12/2026 : l'ancien titre ne réapparaît plus quand le contenu monte.
        titleHidden
        raisedActions
        // Titre de consultation de la fiche d'un Exercice existant (`CompositionExerciseEditor`, Figma
        // `10419:22924` « Mouvement — Repris (lecture seule) ») ; le nom de l'Exercice suit, en tête de fiche.
        // Complément du 5 novembre 2026 (§10, Figma `11580:21528`) : titre « Fiche de l'exercice ».
        title={strings.executionParameters.card.exerciseSheetTitle}
        onClose={() => router.back()}
        accessibilityLabel={strings.screens.movement.close}
        topInset={spacing[8]}
      />
      </MovementSheetHeader>
      {value !== null && exercise !== null && !levelPending ? (
        <ActivityEditorForm
          variant="movement"
          executionParametersCard
          value={value}
          onChange={noop}
          // Phases de l'occurrence (libellés, ordre) ; une phase sans libellé n'est pas une valeur renseignée.
          movementPhases={{ value: renseignedPhases(occurrencePhaseList(exercise, draft.movements)), onChange: noop }}
          bodyZones={bodyZones}
          silhouette={profile.silhouette}
          category={toEditorCategory(exercise.categoryId ?? null, categories)}
          onOpenCategory={noop}
          level={level}
          profileSideRecoverySecondsDefault={0}
          exerciseSignals="absent"
          // Contenu verrouillé : nom, Catégorie et Zones affichés sans accès (`contentLocked`).
          contentLocked
          hideEmptySections
          parametersReadOnly
          // Complément du 5 novembre 2026 (§10) : « Dans cette séance » — Phrase des paramètres et Récupération propre à
          // l'Exercice (Figma `11580:21528` : « Récupération de 30 s avant l'exercice suivant. »).
          inThisSession={{ recovery: recoverySentence(exercise.postActivityRecoverySeconds) }}
          mediaService={service}
          mediaDraftId={mediaDraftId}
          finishLabel=""
          onFinish={noop}
          isFinishDisabled
          hideFinish
          movementPresentation={{
            mode: "consult",
            aliases: [],
            safetyNotes: importedFrom?.safetyNotes ?? null,
            equipment: equipmentNamesOf(ownEquipment?.id === importedId ? ownEquipment?.ids : undefined, equipment) ?? importedFrom?.equipment ?? null,
            specialties: importedFrom?.classification.specialties.map((item) => item.label) ?? [],
            gesturalFamilies: importedFrom?.classification.gesturalFamilies.map((item) => item.label) ?? [],
            headerOverlap: spacing[8] + dimensions.header.contentHeight,
          }}
          {...(onBodyMeasure !== undefined ? { onBodyMeasure } : {})}
          finishSlotTestID="exercise-sheet-finish-slot"
          finishActionTestID="exercise-sheet-finish-action"
        />
      ) : null}
    </ScreenShell>
  );
}
