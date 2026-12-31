/**
 * D-578 à D-581 (décisions de Hermann du 27/11/2026) — écran de fin de séance : logique pure, sans React ni stockage.
 * Contrat CE-UI-08 ; prompt `docs/PROMPT-CLAUDE-CODE-FIN-SEANCE-2026-11-27.md` (branche de documentation).
 *
 * - `SessionFeeling` : ressenti à cinq niveaux (D-579), du plus négatif au plus positif ; aucune autre valeur (pas d'effort perçu 1–10,
 *   D-581).
 * - `endStateStyle` : couleurs du voile et du cadre et symbole de l'Agenda par état (D-580).
 * - `formatRealDuration` : durée réelle au format minutes’secondes’’ (« 16’30’’ »).
 * - `exerciseTally` : exercices terminés / exercices de la séance (CE-UI-08 : le nombre terminé exclut les partiels).
 * - `capturedValues` : valeurs de chaque série (répétitions, durées capturées, distances), source de l'enregistrement ;
 *   `enteredValueRows` : lignes de « Valeurs saisies », une par valeur saisie à la main (demande de Hermann du 08/12/2026).
 *   [« Valeurs saisies », une ligne par exercice et une colonne par série — remplacé le 08/12/2026.]
 */
import type { ExecutablePlan, LeafSpec } from "@/domain/execution/plan";
import { seriesLines, type BusinessStatus, type OccurrenceResult } from "@/domain/execution/results";
import type { SessionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { structureExercises } from "@/domain/sessions/structure";
import type { MediaView } from "@/domain/media/MediaAsset";
import { FEEDBACK_FEELINGS, type FeedbackFeeling, type SeriesDistanceWrite, type SeriesRepetitionsWrite } from "@/domain/feedback/ExecutionFeedbackRepository";
import type { ExecutionMode } from "@/domain/activities/ExecutionParameters";
import type { DistanceUnit } from "@/domain/activities/distance";
import { correctedDistanceResult, manualDistanceResult, type DistanceResult } from "@/domain/execution/distanceResult";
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

/**
 * D-723 (Hermann, 28/12/2026 : « un carrousel des photos des exercices en demandant de sélectionner ceux qui sont concernés par le niveau
 * de douleur ») — exercice proposé sous « Quand as-tu eu mal ? » : clé de l'exercice de la séance, identifiant de définition du mouvement
 * (`sourceMovementId`, enregistré ; `null` pour un instantané sans filiation), nom et premier média de sa galerie (URI de stockage, vue
 * retenue) ; `photo` nul : aucun média.
 */
export type PainExercise = {
  readonly key: string;
  readonly movementId: string | null;
  readonly name: string;
  readonly photo: { readonly uri: string; readonly isVideo: boolean; readonly view: MediaView | null } | null;
};

/**
 * D-723 : exercices réellement faits dans la séance (« pas ceux sautés ou non commencés »), dans l'ordre d'exécution, un par exercice
 * (un exercice joué à plusieurs tours n'apparaît qu'une fois). Un exercice est fait si l'une de ses séries est allée à son terme ou a
 * duré (temps actif) ; une occurrence jamais atteinte ne produit aucun résultat, une série passée (`SKIPPED`) ou close sans temps actif
 * ne compte pas [interprétation technique de « sauté » et « non commencé »]. Nom, filiation et média lus dans l'instantané figé au
 * lancement ; sans instantané (Exécution reprise sans Séance préparée) : aucun exercice.
 */
export function painExercisesOf(snapshot: SessionSnapshot | null, occurrences: readonly OccurrenceResult[]): readonly PainExercise[] {
  if (snapshot === null) return [];
  const byId = new Map(structureExercises(snapshot.structure).map((item) => [item.id, item] as const));
  const seen = new Set<string>();
  const exercises: PainExercise[] = [];
  for (const occurrence of occurrences) {
    if (seen.has(occurrence.exerciseId)) continue;
    const done = occurrence.series.some((step) => step.completion !== "SKIPPED" && (step.completion === "COMPLETED" || step.cumulativeActiveMs > 0));
    const item = byId.get(occurrence.exerciseId);
    if (!done || item === undefined || item.exercise === null) continue;
    seen.add(occurrence.exerciseId);
    const first = [...item.exercise.media].map((media, index) => ({ media, index })).sort((a, b) => a.media.position - b.media.position || a.index - b.index)[0]?.media;
    const asset = first?.asset ?? null;
    const isVideo = asset === null ? false : asset.kind != null ? asset.kind === "VIDEO" : typeof asset.mimeType === "string" && asset.mimeType.toLowerCase().startsWith("video/");
    exercises.push({
      key: occurrence.exerciseId,
      movementId: item.exercise.sourceMovementId,
      name: item.exercise.name,
      photo: asset === null ? null : { uri: asset.uri, isVideo, view: asset.view ?? null },
    });
  }
  return exercises;
}

/**
 * D-733 (Hermann, 31/12/2026) : « pour chaque exercice écourté ou passé, question facultative « Pourquoi as-tu écourté <exercice> ? » ».
 * Écourté : une série non menée à son terme (partielle, interrompue — l'exercice en cours à l'abandon — ou close par son bloc) ; passé :
 * une série passée. Exercices non commencés (sans résultat) exclus. Une entrée par exercice de la séance, dans l'ordre d'exécution.
 */
export function shortenedExercisesOf(snapshot: SessionSnapshot | null, occurrences: readonly OccurrenceResult[]): readonly { readonly key: string; readonly name: string }[] {
  if (snapshot === null) return [];
  const byId = new Map(structureExercises(snapshot.structure).map((item) => [item.id, item] as const));
  const seen = new Set<string>();
  const exercises: { key: string; name: string }[] = [];
  for (const occurrence of occurrences) {
    if (seen.has(occurrence.exerciseId)) continue;
    const item = byId.get(occurrence.exerciseId);
    if (item === undefined || item.exercise === null) continue;
    if (occurrence.status !== "PARTIAL" && !occurrence.series.some((step) => step.completion === "SKIPPED")) continue;
    seen.add(occurrence.exerciseId);
    exercises.push({ key: occurrence.exerciseId, name: item.exercise.name });
  }
  return exercises;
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
  /** D-665 (présentation du 07/12/2026) : rang d'exécution de la série (fin de sa première étape) ; absent : ordre de la liste. */
  readonly order?: number;
  /** Numéro de série affiché « S1 », « S2 »… (`SeriesLine.series`) ; absent : rang dans la ligne de l'exercice. */
  readonly series?: number;
  /** Cycle de la série (répétition du Cycle, « C1 ») ; absent ou `null` : hors cycle (« — »). */
  readonly cycle?: { readonly id: string; readonly repetition: number } | null;
  /** Tour de circuit de la série (« T1 ») ; absent ou `null` : exercice exécuté en séries (« S1 »). */
  readonly tour?: { readonly id: string; readonly number: number } | null;
  /** Résultat de distance de la série (D-664) et étape qui le porte ; absent : aucun résultat de distance. */
  readonly distance?: DistanceResult | null;
  readonly distanceStepKey?: string | null;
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

/** Distance tapée dans une case de « Valeurs saisies » : longueur exacte et unité choisie (RM-285). */
export type EditedDistance = { readonly micrometres: number; readonly unit: DistanceUnit };

/**
 * Distances écrites à Enregistrer (demande de Hermann du 08/12/2026, point 3 : « La valeur modifiée prend l'origine « correction »
 * (D-664) ; seule la valeur effective est conservée. ») : seulement les cases modifiées. Une distance saisie (ou déjà corrigée) modifiée
 * devient une correction ; la case vide d'une mesure GPS incomplète, une fois remplie, est la saisie de repli (origine « saisie », distance
 * partielle gardée en trace, D-664) [interprétation, À CLARIFIER : case vide remplie = repli plutôt que correction].
 */
export function seriesDistanceWrites(values: readonly CapturedValue[], edited: Readonly<Record<string, EditedDistance>>): readonly SeriesDistanceWrite[] {
  return values.flatMap((value) =>
    value.cells.flatMap((cell) => {
      const next = edited[cell.seriesKey];
      const original = cell.distance ?? null;
      if (next === undefined || original === null || !isEnteredDistance(cell)) return [];
      const stepKey = cell.distanceStepKey ?? cell.stepKey;
      if (original.origin === "GPS") return [{ stepKey, distance: manualDistanceResult(next.micrometres, next.unit, original) }];
      if (next.micrometres === original.micrometres && next.unit === original.unit) return [];
      return [{ stepKey, distance: correctedDistanceResult(next.micrometres, next.unit) }];
    }),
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
    value.cells.some(isEnteredCell) ? [{ ...value, cells: value.cells.map((cell) => (isEnteredCell(cell) ? cell : { ...cell, value: null })) }] : [],
  );
}

/**
 * D-664 / D-665 (Hermann, 07/12/2026 ; conception Distance § 9) : distance saisie à la main — « Distance saisie sans GPS : case
 * « 400 m », modifiable » (origine saisie, ou déjà corrigée) ; « Mesure GPS incomplète : case vide, à saisir ». Une distance mesurée par
 * le GPS jusqu'au bout n'est pas affichée.
 */
export function isEnteredDistance(cell: CapturedCell): boolean {
  const distance = cell.distance ?? null;
  if (distance === null) return false;
  return distance.origin === "MANUAL" || distance.origin === "CORRECTION" || (distance.origin === "GPS" && distance.incomplete === true);
}

/** Valeur saisie à la main (D-665) : distance saisie (ou case d'une mesure GPS incomplète), sinon répétitions saisies (constat h). */
export function isEnteredCell(cell: CapturedCell): boolean {
  return isEnteredDistance(cell) || isEditableCell(cell);
}

/**
 * Ligne de « Valeurs saisies » (D-665, présentation du 07/12/2026 ; demande de Hermann du 08/12/2026, Figma « P-Synthèse de séance —
 * Terminée — Valeurs par série ») : une ligne par valeur saisie, dans l'ordre d'exécution, en quatre colonnes — Exercice, Cycle
 * (« C1 », « — » hors cycle), Série / Tour (« S1 » pour un exercice exécuté en séries, « T1 » pour un exercice d'un circuit à tours ;
 * jamais les deux), Valeur saisie. `null` dans une colonne : valeur identique à la ligne précédente du même groupe, non réécrite.
 */
export type EnteredRow = {
  readonly key: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly cell: CapturedCell;
  /** Case de distance (pavé décimal et bouton d'unité) ou de répétitions (pavé numérique). */
  readonly kind: "DISTANCE" | "REPETITIONS";
  /** « S1 » ou « T1 », toujours renseigné (annonce VoiceOver de la case) ; `stepLabel` : affiché, toujours écrit depuis le 08/12/2026. */
  readonly step: string;
  readonly exerciseLabel: string | null;
  readonly cycleLabel: string | null;
  readonly stepLabel: string | null;
};

/**
 * Lignes affichées et non-répétition (demande de Hermann du 08/12/2026, point 2) : « dans les colonnes Exercice, Cycle et Série / Tour,
 * une valeur identique à celle de la ligne précédente n'est pas réécrite (cellule vide), tant qu'on reste dans le même groupe » —
 * - Cycle : groupe = répétition du cycle ; hors cycle, « — » une fois par occurrence de l'exercice (première ligne de l'exercice) ;
 * - Exercice : nom réécrit à chaque changement d'exercice ou de groupe de cycle ;
 * - Série / Tour : toujours écrit (recette iPhone du 08/12/2026, autres remarques, e : « l'information du nombre de tours TN ou de
 *   séries SN doit toujours être affichée »). [« S » change à chaque série ; « T1 » écrit une fois quand plusieurs exercices se suivent
 *   dans le même tour — remplacé le 08/12/2026.]
 * [Interprétation technique : « C » + numéro de la répétition du cycle (C1, C2… comme T1, T2… pour les tours) ; groupe d'un « T » : le
 * circuit dans la même répétition de cycle.]
 */
export function enteredValueRows(values: readonly CapturedValue[]): readonly EnteredRow[] {
  const cells = values.flatMap((value) =>
    value.cells.flatMap((cell, index) => (isEnteredCell(cell) ? [{ value, cell, series: cell.series ?? index + 1 }] : [])),
  );
  const ordered = cells
    .map((entry, index) => ({ ...entry, index }))
    .sort((a, b) => (a.cell.order ?? a.index) - (b.cell.order ?? b.index) || a.index - b.index);
  let previous: { exerciseId: string; cycleGroup: string; stepGroup: string; stepLabel: string } | null = null;
  return ordered.map(({ value, cell, series }) => {
    const cycle = cell.cycle ?? null;
    const tour = cell.tour ?? null;
    const occurrence = cell.seriesKey.replace(/#[^#]*$/, "");
    const cycleGroup = cycle === null ? `none:${occurrence}` : `cycle:${cycle.id}#${cycle.repetition}`;
    const stepLabel = tour === null ? labels.seriesColumn(series) : labels.tourColumn(tour.number);
    const stepGroup = `${cycleGroup}|${tour === null ? `occ:${occurrence}` : `tour:${tour.id}`}`;
    const newCycle = previous === null || previous.cycleGroup !== cycleGroup;
    const newExercise = newCycle || previous === null || previous.exerciseId !== value.exerciseId;
    previous = { exerciseId: value.exerciseId, cycleGroup, stepGroup, stepLabel };
    return {
      key: cell.seriesKey,
      exerciseId: value.exerciseId,
      name: value.name,
      cell,
      kind: isEnteredDistance(cell) ? "DISTANCE" : "REPETITIONS",
      step: stepLabel,
      exerciseLabel: newExercise ? value.name : null,
      cycleLabel: newCycle ? (cycle === null ? labels.noCycle : labels.cycleColumn(cycle.repetition)) : null,
      stepLabel,
    };
  });
}

const labels = strings.execution.endSession;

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
      // D-665 (présentation du 07/12/2026) : rang d'exécution, cycle, tour et résultat de distance de la série.
      const steps = occurrence.series.filter((step) => (step.series ?? 1) === line.series);
      const context = steps[0]?.context ?? null;
      const carrier = steps.find((step) => step.distanceDone !== undefined) ?? null;
      cells.push({
        seriesKey: seriesKeyOf(occurrence.occurrenceKey, line.series),
        mode: line.mode,
        value: line.done,
        stepKey: line.stepKey,
        partialKey: line.partialKey,
        order: Math.min(...steps.map((step) => step.endedAtMs)),
        series: line.series,
        cycle: context?.cycle ? { id: context.cycle.id, repetition: context.cycle.repetition } : null,
        tour: context?.circuit ? { id: context.circuit.id, number: context.circuit.tour } : null,
        distance: carrier?.distanceDone ?? null,
        distanceStepKey: carrier?.key ?? null,
      });
    }
    byExercise.set(occurrence.exerciseId, cells);
  }
  return [...byExercise.entries()]
    .filter(([, cells]) => cells.length > 0)
    .map(([exerciseId, cells]) => ({ exerciseId, name: plan.exercises[exerciseId]?.name ?? "", cells }));
}
