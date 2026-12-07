/**
 * D-578 à D-581 (décisions de Hermann du 27/11/2026) — écran de fin de séance : logique pure, sans React ni stockage.
 * Contrat CE-UI-08 ; prompt `docs/PROMPT-CLAUDE-CODE-FIN-SEANCE-2026-11-27.md` (branche de documentation).
 *
 * - `SessionFeeling` : ressenti à cinq niveaux (D-579), du plus négatif au plus positif ; aucune autre valeur (pas d'effort perçu 1–10,
 *   D-581).
 * - `endStateStyle` : couleurs du voile et du cadre et symbole de l'Agenda par état (D-580).
 * - `formatRealDuration` : durée réelle au format minutes’secondes’’ (« 16’30’’ »).
 * - `exerciseTally` : exercices terminés / exercices de la séance (CE-UI-08 : le nombre terminé exclut les partiels).
 * - `capturedValues` : « Valeurs saisies », une ligne par exercice et une colonne par série (répétitions, durées capturées).
 */
import type { ExecutablePlan, LeafSpec } from "@/domain/execution/plan";
import { seriesLines, type BusinessStatus, type OccurrenceResult } from "@/domain/execution/results";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { FEEDBACK_FEELINGS, type FeedbackFeeling, type SeriesRepetitionsWrite } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";
import { strings } from "@/shared/i18n";

/** Ressenti à cinq niveaux (D-579), du plus négatif au plus positif : le modèle enregistré (`FeedbackFeeling`). */
export const SESSION_FEELINGS = FEEDBACK_FEELINGS;
export type SessionFeeling = FeedbackFeeling;

export type EndState = "COMPLETED" | "PARTIAL" | "STOPPED";

/** Statut métier → état de l'écran : `INTERRUPTED` (arrêt volontaire) = « Séance arrêtée ». */
export function endStateOf(status: BusinessStatus | null): EndState {
  return status === "COMPLETED" ? "COMPLETED" : status === "PARTIAL" ? "PARTIAL" : "STOPPED";
}

export const END_STATE_STYLE: Readonly<Record<EndState, { readonly veil: string; readonly card: string; readonly icon: "COMPLETED" | "PARTIAL" | "STOPPED" }>> = {
  COMPLETED: { veil: "rgba(31, 158, 122, 0.35)", card: "#148061", icon: "COMPLETED" },
  PARTIAL: { veil: "rgba(245, 140, 26, 0.35)", card: "#BD620B", icon: "PARTIAL" },
  STOPPED: { veil: "rgba(204, 56, 56, 0.35)", card: "#8E1F1F", icon: "STOPPED" },
};

/** « 16’30’’ » : minutes (sans borne à 60) et secondes sur deux chiffres, arrondi à la seconde inférieure. */
export function formatRealDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return strings.execution.endSession.realDuration(String(Math.floor(total / 60)).padStart(2, "0"), String(total % 60).padStart(2, "0"));
}

/**
 * Exercices de la séance, d'après la composition : un par exercice, multiplié par les tours d'un circuit et les répétitions d'un
 * cycle. [Interprétation technique, À CLARIFIER : unité du compte (exercice ou occurrence d'exercice) ; un bloc à durée (AMRAP)
 * peut jouer plus de tours que son compte — le total retenu n'est jamais inférieur au nombre d'occurrences exécutées.]
 */
export function plannedExerciseCount(snapshot: SessionSnapshot | null): number | null {
  if (snapshot === null) return null;
  let count = 0;
  for (const element of snapshot.structure.elements) {
    if (element.kind === "EXERCISE") count += 1;
    else if (element.kind === "CIRCUIT") count += element.circuit.exercises.length * element.circuit.repeatCount;
    else {
      const perRound = element.cycle.members.reduce((sum, member) => sum + (member.kind === "EXERCISE" ? 1 : member.circuit.exercises.length * member.circuit.repeatCount), 0);
      count += perRound * element.cycle.repeatCount;
    }
  }
  return count;
}

export function exerciseTally(occurrences: readonly OccurrenceResult[], planned: number | null): { readonly done: number; readonly total: number } {
  const done = occurrences.filter((occurrence) => occurrence.status === "COMPLETED").length;
  return { done, total: Math.max(planned ?? 0, occurrences.length) };
}

/**
 * Cellule d'une série dans « Valeurs saisies ». `REPETITIONS` : champ modifiable si la valeur a été saisie à la main (`isEditableCell`,
 * 01/12/2026), sinon cadre en pointillés non modifiable [toujours modifiable — remplacé le 01/12/2026] ; `DURATION` : cadre en pointillés non modifiable ;
 * `value` nul : série sans valeur capturée (non réalisée, ou interrompue sans saisie) — case vide, non modifiable [lecture prudente,
 * À CLARIFIER]. Clé de série : `<occurrence>#<série>`.
 */
export type CapturedCell = {
  readonly seriesKey: string;
  readonly mode: ExecutionMode;
  readonly value: number | null;
  /** Résultat de la série où écrire les répétitions faites (`SeriesLine.stepKey`, `SeriesLine.partialKey`). */
  readonly stepKey: string;
  readonly partialKey: string | null;
};

/**
 * Écritures des répétitions faites à l'appui sur Enregistrer (arbitrage de Hermann du 28/11/2026, option A ajustée) : **toutes** les
 * séries de répétitions affichées, avec la valeur affichée (cible ou valeur d'origine par défaut, valeur corrigée sinon), pour figer
 * l'historique. Séries en durée : rien (non modifiables). Séries sans valeur (case vide) : rien. Recette du 01/12/2026 (constat h) :
 * seule une série saisie à la main (`isEditableCell`) prend la valeur corrigée, écrite à la place de la saisie ; une série en lecture
 * seule garde sa valeur affichée.
 */
export function seriesRepetitionWrites(values: readonly CapturedValue[], edited: Readonly<Record<string, number>>): readonly SeriesRepetitionsWrite[] {
  return values.flatMap((value) =>
    value.cells.flatMap((cell) =>
      cell.mode !== "REPETITIONS" || cell.value === null
        ? []
        : [{ stepKey: cell.stepKey, partialKey: cell.partialKey, repetitions: (isEditableCell(cell) ? edited[cell.seriesKey] : undefined) ?? cell.value }],
    ),
  );
}

/**
 * Recette iPhone de Hermann du 01/12/2026 (constat h : « sur la page de Séance terminée, seules les valeurs saisies manuellement par
 * l'utilisateur à la fin d'un exercice peuvent être modifiée, les autre ne sont affichées qu'en lecture. Les valeurs modifiées sont à
 * enregistrer en remplacement des valeurs initialement saisies. ») : une série de répétitions n'est modifiable que si sa valeur a été
 * saisie dans une modale à la fin de l'exercice ou du tour (`partialKey` : saisie enregistrée par le format — Arrêt, Durée maximum, fin
 * de bloc ou de fenêtre). Une série validée (Suivant, + Tour, Succès) affiche sa valeur en lecture seule.
 * [Chaque répétition est un champ modifiable (27/11/2026) — remplacé le 01/12/2026.]
 */
export function isEditableCell(cell: CapturedCell): boolean {
  return cell.mode === "REPETITIONS" && cell.value !== null && cell.partialKey !== null;
}

export type CapturedValue = {
  readonly exerciseId: string;
  readonly name: string;
  /** Séries de l'exercice dans l'ordre d'exécution (tours successifs compris) : colonnes S1, S2, S3… */
  readonly cells: readonly CapturedCell[];
};

/**
 * D-665 (décision de Hermann du 07/12/2026, remplace en partie D-613 ; RM-291, CE-UI-08) : « La zone « Valeurs saisies » de l'écran de
 * fin de séance n'affiche que les valeurs saisies à la main par l'utilisateur, pour qu'il puisse les corriger : répétitions déclarées
 * (préremplies avec la cible, modifiables) […]. Ne sont plus affichées : les durées capturées par le chronomètre (cases en pointillés,
 * ex. « Gainage 00’45’’ ») […]. Un exercice sans valeur saisie n'a pas de ligne. Une séance sans aucune valeur saisie n'affiche pas la
 * zone « Valeurs saisies » (titre et séparateur compris). » — lignes affichées : séries de répétitions seules (champs et cases telles
 * qu'avant, constat h du 01/12/2026 inchangé) ; un exercice sans série de répétitions n'a pas de ligne. Affichage seulement : les
 * durées restent enregistrées (`capturedValues` et l'enregistrement sont inchangés). [Durées capturées affichées en pointillés
 * (D-613) — remplacé le 07/12/2026.]
 */
/*
 * D-650 (réponse de Hermann du 07/12/2026 à la question « répétitions des séries validées sans saisie (Suivant, + Tour, Succès),
 * affichées en pointillés : les garder, les rendre modifiables ou les retirer de la zone ? » : « les retirer de la zone. ») : seules
 * les séries saisies à la main (`isEditableCell`) sont affichées ; un exercice sans aucune n'a pas de ligne. Dans une ligne gardée,
 * les autres séries restent des cases vides, pour que chaque colonne garde sa série (S1, S2…). Affichage seulement : les valeurs
 * validées restent enregistrées comme avant (`seriesRepetitionWrites` lit `values`). [Séries de répétitions validées gardées, en
 * pointillés (D-665 du 07/12/2026) — remplacé le même jour.]
 */
export function enteredValues(values: readonly CapturedValue[]): readonly CapturedValue[] {
  return values.flatMap((value) =>
    value.cells.some(isEditableCell) ? [{ ...value, cells: value.cells.map((cell) => (isEditableCell(cell) ? cell : { ...cell, value: null })) }] : [],
  );
}

export function seriesKeyOf(occurrenceKey: string, series: number): string {
  return `${occurrenceKey}#${series}`;
}

/**
 * « Valeurs saisies » (prompt révisé, point 4 ; Figma « Valeurs par série » `13461:27870` ; décision de Hermann du 27/11/2026) :
 * une ligne par exercice (ordre de première exécution), **une colonne par série**, sans total par exercice. Valeur d'une série :
 * répétitions réalisées (cible atteinte, ou nombre saisi pour une série interrompue) ou durée réalisée (cible, ou durée tenue).
 * Les répétitions faites enregistrées (`StepResult.repetitionsDone`, arbitrage de Hermann du 28/11/2026) sont lues par `seriesLines`.
 * [Valeurs additionnées par exercice — remplacé le 27/11/2026.] [Corrections lues dans une table séparée — remplacé le 28/11/2026.]
 */
export function capturedValues(
  plan: ExecutablePlan,
  occurrences: readonly OccurrenceResult[],
  partials: ReadonlyMap<string, number>,
  leafOf: (key: string) => LeafSpec | undefined,
): readonly CapturedValue[] {
  const byExercise = new Map<string, CapturedCell[]>();
  for (const occurrence of occurrences) {
    const cells = byExercise.get(occurrence.exerciseId) ?? [];
    for (const line of seriesLines(occurrence, leafOf, partials)) {
      cells.push({ seriesKey: seriesKeyOf(occurrence.occurrenceKey, line.series), mode: line.mode, value: line.done, stepKey: line.stepKey, partialKey: line.partialKey });
    }
    byExercise.set(occurrence.exerciseId, cells);
  }
  return [...byExercise.entries()]
    .filter(([, cells]) => cells.length > 0)
    .map(([exerciseId, cells]) => ({ exerciseId, name: plan.exercises[exerciseId]?.name ?? "", cells }));
}
