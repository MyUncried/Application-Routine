import { seriesCountOf, seriesRowsOf } from "@/domain/activities/ExecutionParameters";
import { formatPhraseDuration } from "@/domain/activities/durationFormat";
import type { SessionDurationResult } from "@/domain/activities/executionCalculations";
import { SESSION_COLORS, type Activity } from "@/domain/sessions/Session";
import type { CatalogueSessionRecord, SessionStatus } from "@/domain/sessions/SessionRepository";
import { computeStructureDuration, cycleExercises, mapStructure, structureCircuits, structureExercises, type StructureCircuit, type StructureElement } from "@/domain/sessions/structure";
import type { SessionSnapshot, SessionSnapshotExercise } from "@/domain/sessions/sessionSnapshot";
import { circuitMemberViews } from "@/domain/sessions/nestedFormats";
import type { CircuitNature } from "@/domain/sessions/circuit";
import type { FormatModelKey } from "@/domain/sessions/formatModels";
import { modelStateOfCircuit } from "@/domain/sessions/formatReedit";
import type { SessionDraftExercise } from "@/domain/sessions/SessionDraft";
import type { ElementFormat } from "@/domain/sessions/formats";
import type { MediaView } from "@/domain/media/MediaAsset";
import { firstMediaPreviewSource, type MediaPreviewSource } from "@/features/activities/MediaPreview";
import { isDisplayableRecovery } from "@/features/sessions/ActivityRecoveryLine";
import { carrierHeaderOf, circuitDisplayTitle } from "@/features/sessions/carrierPresentation";
import { COMPACT_LIST_SEPARATOR, formatCompactDuration, formatOccurrencePrescription, formatOccurrenceSummary, isIncompleteSummary, isToVerifySummary } from "@/features/sessions/compositionPresentation";
import { formatReadableDistance } from "@/shared/i18n/format";
import { strings } from "@/shared/i18n";
import { computeSessionSpecialties, effectiveSessionSpecialties } from "@/domain/catalogue/sessionSpecialties";
import { equipmentPartsOfText } from "@/domain/catalogue/dimensionReferentials";

import type { MovementDimensionData } from "@/features/activities/movementCatalogueView";

import { sessionExerciseVolumes, type ExerciseVolume } from "./sessionExerciseVolumes";
import { FREE_SESSION_FORMAT, sessionFormatOf, type SessionFormatKey } from "./sessionFormats";

/**
 * PRE-8 (epic E, story E.1 ; spécification « Carte de séance et catalogue des séances » du 27/10,
 * §1 et §2 ; D-449 §6) — projection de LECTURE d'une Séance pour le Catalogue unifié. Fonction pure :
 * rien n'est stocké ni réécrit (ni catégories agrégées, ni photo dérivée, ni rang).
 *
 * - Compte : Exercices définis dans la composition, chacun une fois, sans multiplier par séries,
 *   tours ni répétitions de Cycle ; deux Exercices du même Mouvement comptent deux ; les
 *   récupérations (et les anciennes Récupérations autonomes) ne comptent pas.
 * - Catégories : dédupliquées, ordre de première apparition dans la composition (carte et filtres).
 * - Zones corporelles et Étiquette : pour les filtres seulement (Q-E3), jamais sur la carte.
 * - Visuel : média de l'Exercice unique, sinon premier média dans l'ordre de composition, sinon
 *   vignette du format, sinon Libre. Aucun format n'est persisté (Q-E5) : le repli est Libre.
 * - [Synthèse : nom du format (jamais aujourd'hui), sinon nombre d'Exercices, sinon — un seul
 *   Exercice — son volume (« 3 × 1 min 30 s », « 1 × 45 s ») ; « 1 exercice » n'est jamais produit.
 *   — remplacé le 06/11/2026.]
 *   D-505 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §5) : ligne 3
 *   « N circuits · N exercices » (`shownCircuitCount`, `exerciseCount`) ; le nombre de circuits est
 *   omis sans circuit, ou pour un seul circuit joué une seule fois ; « 1 exercice » pour une Séance
 *   d'un seul Exercice. Une Séance sans Exercice garde « 0 exercice » (D-392, Q-E6).
 * - Durée : autorité unique du Domaine (`computeStructureDuration`), aucune nouvelle formule.
 * - Arbre de la composition : un conteneur (Cycle, Circuit) n'apparaît que s'il se répète ou
 *   contient plus d'un Exercice ; ses membres sont décalés d'un niveau ; deux décalages au plus.
 */

export type CatalogueCategoryRef = { readonly id: string; readonly name: string; readonly color: string };

/**
 * Image d'un mouvement dans la mosaïque (D-600) : premier média du Mouvement, avec la vue retenue stockée avec l'asset
 * (marquage des photos ; absente : image entière).
 */
export type CatalogueMosaicImage = {
  readonly key: string;
  readonly uri: string;
  readonly isVideo: boolean;
  readonly view: MediaView | null;
};

export type CatalogueVisual =
  | { readonly kind: "MEDIA"; readonly source: MediaPreviewSource }
  | { readonly kind: "FORMAT"; readonly format: SessionFormatKey };

export type CatalogueTreeLine =
  | { readonly kind: "CYCLE"; readonly key: string; readonly depth: number; readonly repeatCount: number }
  | {
      readonly kind: "CIRCUIT";
      readonly key: string;
      readonly depth: number;
      readonly repeatCount: number;
      readonly nature: CircuitNature;
      /**
       * Recette iPhone n° 3 du 03/11/2026 (autres constats) : nom du Format (Circuit porteur) ou du modèle
       * d'origine, à la place de « Circuit » ; absent : « Circuit ».
       */
      readonly title?: string;
    }
  | {
      readonly kind: "EXERCISE";
      readonly key: string;
      readonly depth: number;
      readonly name: string;
      readonly volume: string;
      /**
       * D-714 précisé (26/12/2026) : Historique, séance exécutée — valeurs « réalisé / prévu » série par série (`volume` porte le même
       * texte) ; absent : volume seul.
       */
      readonly executed?: ExecutedVolume;
    }
  | { readonly kind: "RECOVERY"; readonly key: string; readonly depth: number; readonly seconds: number };

/**
 * D-714 précisé (Hermann, 26/12/2026) : valeurs d'un exercice exécuté, série par série — réalisé (`null` : non fait, « — ») et prévu
 * (`null` : égal au réalisé, valeur seule) ; `missed` : aucune série faite (ligne en gris).
 */
export type ExecutedVolume = {
  readonly values: readonly { readonly done: string | null; readonly planned: string | null }[];
  /** « … » : plus de séries que l'affichage n'en montre. */
  readonly overflow: string;
  /** Unité à la fin (« rép. »), espace compris ; vide en durée. */
  readonly unit: string;
  readonly missed: boolean;
};

/** Format d'un mouvement dans la séance : Format ou modèle d'origine de son Circuit, sinon le sien, sinon Libre. */
export type CatalogueMovementFormat = FormatModelKey | "FREE";

export type CatalogueMovement = {
  readonly key: string;
  readonly name: string;
  /** « 8 × 20″ » ; `null` : paramètres à compléter ou à vérifier. */
  readonly volume: string | null;
  /** `null` : mouvement sans photo. */
  readonly image: CatalogueMosaicImage | null;
  readonly format: CatalogueMovementFormat;
};

/**
 * Carte du catalogue des Séances, carrousel structuré (Hermann, 30/12/2026 ; Figma « Catalogue des séances — Carrousel structuré
 * (proposition) ») : une vignette par mouvement, dans l'ordre de la séance — nom et objectif propre du mouvement (« 45″ », « 2 × 30″ »,
 * « 2 × 15 rép. », « 3 × 10–15 rép. », « 2 × échec » ; vide : paramètres à compléter ou à vérifier ; le nombre de tours n'y est jamais
 * répété). Valeurs lues dans la prescription réelle (`formatOccurrencePrescription`, séries de l'exécution), jamais inventées.
 * [Objectifs à gauche : lignes « MOVEMENT » préfixées « + » / « N × » et en-têtes « N tours : » — remplacés le 30/12/2026.]
 */
export type CatalogueVignette = {
  readonly key: string;
  readonly name: string;
  readonly objective: string;
  /** `null` : mouvement sans photo (illustration de son format). */
  readonly image: CatalogueMosaicImage | null;
  readonly format: CatalogueMovementFormat;
};

/**
 * Bloc de la structure, au-dessus des vignettes qu'il couvre (`first` à `last`, inclus) : circuit « 2 tours », format « AMRAP 12′ »,
 * « Tabata · 8 tours », cycle « 2 passages ». `row` : niveau, 0 en haut ; un bloc qui en contient d'autres est au-dessus d'eux, les
 * blocs les plus intérieurs sont tous sur le niveau du bas.
 */
/** `title` : nom du format en tête de `label`, écrit en noir (Hermann, 31/12/2026 : « écrire le nom du format en noir pour le faire ressortir ») ; `null` : « 2 tours », « 2 passages ». */
export type CatalogueBlock = { readonly key: string; readonly label: string; readonly title: string | null; readonly format: CatalogueMovementFormat | null; readonly first: number; readonly last: number; readonly row: number };

/** Carrousel de la carte : vignettes, blocs et nombre de niveaux (0 : aucun bloc, aucune hauteur réservée). */
export type CatalogueCarousel = { readonly vignettes: readonly CatalogueVignette[]; readonly blocks: readonly CatalogueBlock[]; readonly rows: number };

/** Noms lus à part (référentiels) pour la carte du catalogue ; absents : zones et matériel vides. */
export type CatalogueCardReferences = {
  readonly zoneNames: ReadonlyMap<string, string>;
  /** Noms du matériel par Mouvement. */
  readonly equipmentNames: ReadonlyMap<string, readonly string[]>;
  /**
   * D-722 / D-723 (Hermann, 27/12/2026) : spécialités et matériel (14 emplacements) de chaque Mouvement, et spécialités figées des Séances.
   * Absents : aucune spécialité ni matériel filtrable.
   */
  readonly movementDimensions?: MovementDimensionData;
  readonly frozenSpecialties?: ReadonlyMap<string, readonly string[]>;
};

export type SessionCatalogueProjection = {
  readonly id: string;
  readonly name: string;
  readonly status: SessionStatus;
  readonly labelId: string | null;
  readonly exerciseCount: number;
  /** Chevron du nom : seulement pour plusieurs Exercices (spécification §1). */
  readonly expandable: boolean;
  readonly categories: readonly CatalogueCategoryRef[];
  readonly bodyZoneIds: readonly string[];
  readonly format: SessionFormatKey;
  /**
   * Repli du visuel (fin de l'ancienne cascade, D-600) : sans image de mouvement, vignette du format, sinon Libre.
   * `MEDIA` : la séance a au moins une image (la carte affiche alors la mosaïque).
   */
  readonly visual: CatalogueVisual;
  /**
   * D-600 (Hermann, 24/11/2026) : images de la mosaïque — mouvements distincts de la séance, dans l'ordre de la composition,
   * ceux qui n'ont pas d'image étant ignorés ; un mouvement répété compte une fois.
   */
  readonly mosaic: readonly CatalogueMosaicImage[];
  /** D-601 / D-602 : ligne 3 — noms des mouvements distincts, dans l'ordre de la composition. */
  readonly movementNames: readonly string[];
  /**
   * Nouvelle carte du catalogue des séances (Hermann, 24/12/2026) : mouvements distincts, avec leur volume, leur image et le nom du
   * format dans lequel ils sont joués. Facultatifs, comme les champs suivants : absents d'une projection d'une autre origine.
   */
  readonly movements?: readonly CatalogueMovement[];
  /** Carte du catalogue des Séances (Hermann, 30/12/2026) : carrousel structuré. Absent : déduit de `movements`, sans bloc. */
  readonly carousel?: CatalogueCarousel;
  /** Zones corporelles de la séance, dans l'ordre de la composition (noms du référentiel). */
  readonly zoneNames?: readonly string[];
  /** Matériel des mouvements de la séance, sans doublon. */
  readonly equipmentNames?: readonly string[];
  /**
   * D-722 § 6 / D-723 (Hermann, 27/12/2026 : « Calculées à la lecture : présentes dans au moins la moitié des mouvements, trois au plus »
   * ; « Une modification manuelle les fige et les stocke ») : spécialités de la séance, la principale en premier — figées si
   * `specialtiesFrozen`, sinon calculées. `specialtiesComputed` : valeurs du calcul (sélection de « Recalculer »).
   */
  readonly specialtyIds?: readonly string[];
  readonly specialtiesComputed?: readonly string[];
  readonly specialtiesFrozen?: boolean;
  /** D-723 : matériel des mouvements de la séance, en emplacements des 14 (filtre Matériel). */
  readonly equipmentIds?: readonly string[];
  /** D-601 / D-602 : ligne 2 — noms des formats de la séance, distincts, dans l'ordre de la composition (vide : « Libre »). */
  readonly formatNames: readonly string[];
  /**
   * D-505 (Hermann, 06/11/2026) : nombre de Circuits affiché en ligne 3 (« N circuits · N exercices »),
   * compte structurel (Circuits des Cycles compris, sans multiplier par tours ni passages) ; `null`
   * quand il est omis : aucun Circuit, ou un seul Circuit joué une seule fois. [Avant : `summary`,
   * format ou volume en ligne 3 — remplacé.]
   */
  readonly shownCircuitCount: number | null;
  readonly duration: SessionDurationResult;
  /**
   * Recette du 14/11/2026 (Hermann : « For time, avec ou sans limite : la carte de séance présente " >=0". C'est incorrect » ; « Écrire soit "Sans limite", soit mettre le cap de temps déterminé "<=..." ») : Séance avec un For time — `null` : « Sans limite » (un For time sans Durée
   * maximum) ; nombre : borne haute en secondes (part connue + Durées maximum). Absent : aucun For time, ou un Death by (durée
   * non déterminable, emplacement vide).
   */
  readonly forTimeBound?: number | null;
  readonly tree: readonly CatalogueTreeLine[];
  /**
   * Contre-recette iPhone du 30/10/2026 (Hermann : « Une séance incomplète doit avoir le même format
   * qu'un exercice incomplet (fond rouge liseré rouge) ») : au moins un de ses Exercices porte la
   * synthèse « Paramètres à compléter. » — même signal que la carte d'Exercice de la Composition
   * (D-448 point 7, `isIncompleteSummary`). Lecture seule, rien n'est stocké.
   */
  readonly incomplete: boolean;
  /**
   * PRE-9, contre-recette n° 3 du 31/10/2026 (cr4-verifier, Hermann : « La carte de la séance dans le
   * catalogue de séances doit aussi être orange. ») : au moins un de ses Exercices porte la synthèse
   * « Paramètre à vérifier » (`isToVerifySummary`, marque `phasesToVerify` encore active) — et aucun
   * n'est à compléter (`incomplete` prime). La carte suit ses Exercices : la marque d'un Exercice
   * tombe à l'ouverture de sa feuille des paramètres. Lecture seule, rien n'est stocké.
   */
  readonly toVerify: boolean;
  /**
   * D-692 (13/12/2026, essai) : volume prévu de chaque exercice de la séance (liste et tableau du plan d'un programme). Absent : projection
   * construite sans composition (instantané, anciennes données de test).
   */
  readonly exerciseVolumes?: readonly ExerciseVolume[];
};

const isExercise = (activity: Activity) => activity.type !== "RECOVERY";

/** Durée d'une ancienne Récupération autonome (première cible chiffrée), sinon `null`. */
function legacyRecoverySeconds(activity: Activity): number | null {
  const target = seriesRowsOf(activity.executionParameters)[0]?.target;
  return target?.kind === "NUMBER" ? target.value : null;
}

/**
 * Volume d'un Exercice dans l'emplacement de synthèse (spécification §1 : « 3 × 1 min 30 s »,
 * « 1 × 45 s ») : la synthèse d'occurrence existante (`formatOccurrenceSummary`), dont une série
 * unique chiffrée prend la forme « 1 × cible » exigée par la spécification. Les autres formes
 * (échec, séries variables, paramètres à compléter) sont reprises telles quelles.
 * [D-505 (Hermann, 06/11/2026) : la ligne 3 de la carte n'affiche plus de volume — fonction plus lue par la
 * carte, conservée pour ses appelants de test.]
 */
export function formatCatalogueVolume(activity: Activity): string {
  const summary = formatOccurrenceSummary({ executionParameters: activity.executionParameters });
  const parameters = activity.executionParameters;
  const rows = seriesRowsOf(parameters);
  const single =
    seriesCountOf(parameters) === 1 &&
    parameters.series.kind === "UNIFORM" &&
    parameters.mode !== null &&
    rows[0]?.target.kind === "NUMBER";
  return single
    ? strings.screens.composition.occurrenceCard.seriesTimes.replace("{n}", "1").replace("{target}", summary)
    : summary;
}

function exerciseLines(activity: Activity, depth: number): CatalogueTreeLine[] {
  if (!isExercise(activity)) {
    const seconds = legacyRecoverySeconds(activity);
    return seconds !== null && isDisplayableRecovery(seconds)
      ? [{ kind: "RECOVERY", key: activity.id, depth, seconds }]
      : [];
  }
  const lines: CatalogueTreeLine[] = [
    {
      kind: "EXERCISE",
      key: activity.id,
      depth,
      name: activity.name,
      volume: formatOccurrenceSummary({ executionParameters: activity.executionParameters }),
    },
  ];
  if (isDisplayableRecovery(activity.postActivityRecoverySeconds)) {
    lines.push({ kind: "RECOVERY", key: `${activity.id}:recovery`, depth, seconds: activity.postActivityRecoverySeconds });
  }
  return lines;
}

const exerciseCountOf = (exercises: readonly Activity[]) => exercises.filter(isExercise).length;

/** Spécification §2 : un conteneur n'apparaît que s'il se répète ou contient plus d'un Exercice. */
const isShownContainer = (repeatCount: number, exercises: readonly Activity[]) =>
  repeatCount > 1 || exerciseCountOf(exercises) > 1;

/** Recette iPhone n° 3 du 03/11/2026 : nom du Circuit (Format ou modèle d'origine), comme la Composition. */
function titleOf(circuit: StructureCircuit<Activity>): { readonly title?: string } {
  const title = circuitDisplayTitle(circuit);
  return title === undefined ? {} : { title };
}

function circuitLines(circuit: StructureCircuit<Activity>, depth: number): CatalogueTreeLine[] {
  const shown = isShownContainer(circuit.repeatCount, circuit.exercises);
  const childDepth = shown ? depth + 1 : depth;
  return [
    ...(shown
      ? [
          {
            kind: "CIRCUIT" as const,
            key: circuit.id,
            depth,
            repeatCount: circuit.repeatCount,
            nature: circuit.nature,
            ...titleOf(circuit),
          },
        ]
      : []),
    ...circuit.exercises.flatMap((exercise) => exerciseLines(exercise, childDepth)),
  ];
}

/**
 * Durée de la carte Catalogue (D-391, Hermann 17/10/2026 : « durées exactes et estimées des cartes
 * Catalogue et Composition affichées en minutes et secondes, sans arrondi à la minute supérieure ;
 * règles des durées partielles avec ≥ conservées ») : montant exact, préfixé « ≈ » (estimée) ou « ≥ »
 * (borne minimale), comme la durée de la carte Exercice du Catalogue (`totalClauseAmount`).
 */
export function formatCatalogueSessionDuration(duration: SessionDurationResult, forTimeBound?: number | null): string {
  const amount = formatPhraseDuration(Number.isFinite(duration.seconds) ? Math.max(0, duration.seconds) : 0);
  const { estimatedPrefix, lowerBoundPrefix } = strings.shared.durationNature;
  // Recette du 14/11/2026 (Hermann : « For time, avec ou sans limite : la carte de séance présente " >=0". C'est incorrect » ; « Écrire soit "Sans limite", soit mettre le cap de temps déterminé "<=..." »).
  if (forTimeBound === null) return strings.screens.composition.carrier.noLimit;
  if (forTimeBound !== undefined) return `${strings.shared.durationNature.upperBoundPrefix}${formatPhraseDuration(forTimeBound)}`;
  if (duration.kind === "estimated") return `${estimatedPrefix}${amount}`;
  // Recette du 14/11/2026 (Hermann : « For time, avec ou sans limite : la carte de séance présente " >=0". C'est incorrect ») :
  // spécification carte et catalogue §1 — « Pour For time et Death by, où la durée n'est pas déterminable, l'emplacement reste
  // vide » ; une borne nulle (rien de connu) n'affiche rien. Une borne connue garde « ≥ » (durées partielles, D-391).
  if (duration.kind === "lowerBound") return duration.seconds > 0 ? `${lowerBoundPrefix}${amount}` : "";
  return amount;
}

/**
 * Recette du 14/11/2026 (Hermann : « For time, avec ou sans limite : la carte de séance présente " >=0". C'est incorrect » ; « Écrire soit "Sans limite", soit mettre le cap de temps déterminé "<=..." ») : borne d'une Séance qui contient un For time — `null` dès qu'un For time n'a pas
 * de Durée maximum (« Sans limite ») ; sinon part connue + somme des Durées maximum, chacune multipliée par ses passages (tours
 * d'un Circuit standard, passages d'un Cycle). `undefined` sans For time, ou avec un Death by (emplacement vide, spécification
 * carte et catalogue §1).
 */
function forTimeBoundOf(elements: readonly StructureElement<Activity>[], duration: SessionDurationResult): number | null | undefined {
  const caps: { readonly cap: number | null; readonly times: number }[] = [];
  let deathBy = false;
  const capOf = (settings: Readonly<Record<string, unknown>>) => (typeof settings.timeCapSeconds === "number" && settings.timeCapSeconds > 0 ? settings.timeCapSeconds : null);
  const exercise = (activity: Activity, times: number) => {
    if (activity.format?.key === "FOR_TIME") caps.push({ cap: capOf(activity.format.settings), times });
    if (activity.format?.key === "DEATH_BY") deathBy = true;
  };
  const circuit = (item: StructureCircuit<Activity>, times: number) => {
    const format = item.format ?? null;
    if (format?.key === "FOR_TIME") caps.push({ cap: capOf(format.settings), times });
    else if (format?.key === "DEATH_BY") deathBy = true;
    else if (format === null) item.exercises.forEach((member) => exercise(member, times * Math.max(1, item.repeatCount)));
  };
  for (const element of elements) {
    if (element.kind === "EXERCISE") exercise(element.exercise, 1);
    else if (element.kind === "CIRCUIT") circuit(element.circuit, 1);
    else {
      const times = Math.max(1, element.cycle.repeatCount);
      for (const member of element.cycle.members) {
        if (member.kind === "EXERCISE") exercise(member.exercise, times);
        else circuit(member.circuit, times);
      }
    }
  }
  if (caps.length === 0 || deathBy) return undefined;
  if (caps.some((item) => item.cap === null)) return null;
  const known = Number.isFinite(duration.seconds) ? Math.max(0, duration.seconds) : 0;
  return known + caps.reduce((total, item) => total + (item.cap ?? 0) * item.times, 0);
}

export function projectSessionTree(record: Pick<CatalogueSessionRecord, "structure">): readonly CatalogueTreeLine[] {
  return record.structure.elements.flatMap((element): CatalogueTreeLine[] => {
    switch (element.kind) {
      case "EXERCISE":
        return exerciseLines(element.exercise, 0);
      case "CIRCUIT":
        return circuitLines(element.circuit, 0);
      case "CYCLE": {
        const { cycle } = element;
        const shown = isShownContainer(cycle.repeatCount, cycleExercises(cycle));
        return [
          ...(shown ? [{ kind: "CYCLE" as const, key: cycle.id, depth: 0, repeatCount: cycle.repeatCount }] : []),
          // PRE-9 (A.1, D-451) : Exercices directs et Circuits du Cycle, dans leur ordre.
          ...cycle.members.flatMap((member) =>
            member.kind === "CIRCUIT" ? circuitLines(member.circuit, shown ? 1 : 0) : exerciseLines(member.exercise, shown ? 1 : 0),
          ),
        ];
      }
      default: {
        const unreachable: never = element;
        return unreachable;
      }
    }
  });
}

/**
 * D-505 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §5) : nombre de Circuits de la
 * ligne 3 — compte structurel du Domaine (`structureCircuits`, Circuits des Cycles compris), chacun une
 * fois, jamais multiplié par tours ni passages. Omis (`null`) sans Circuit, ou pour un seul Circuit joué
 * une seule fois : un tour, hors d'un Cycle répété (un Circuit d'un tour dans un Cycle de plusieurs
 * passages est joué plusieurs fois — interprétation retenue de « joué une seule fois »).
 */
export function shownCircuitCountOf(structure: Pick<CatalogueSessionRecord["structure"], "elements">): number | null {
  // Un Circuit sans Exercice (ancien Circuit implicite vide, PRE-9 B.2 : « un conteneur n'est jamais
  // vide ») ne compte pas.
  const circuits = structureCircuits(structure).filter((circuit) => circuit.exercises.some(isExercise));
  if (circuits.length === 0) return null;
  if (circuits.length > 1) return circuits.length;
  const only = circuits[0]!;
  const enclosingCycle = structure.elements.find(
    (element) =>
      element.kind === "CYCLE" && element.cycle.members.some((member) => member.kind === "CIRCUIT" && member.circuit.id === only.id),
  );
  const cyclePasses = enclosingCycle?.kind === "CYCLE" ? enclosingCycle.cycle.repeatCount : 1;
  return only.repeatCount === 1 && cyclePasses === 1 ? null : 1;
}

/** Catégories distinctes des exercices d'une Séance (projection dérivée des exercices, jamais stockée sur la Séance). */
export function sessionCategoryIds(record: Pick<CatalogueSessionRecord, "structure">): readonly string[] {
  const ids: string[] = [];
  for (const exercise of structureExercises(record.structure).filter(isExercise)) if (exercise.categoryId && !ids.includes(exercise.categoryId)) ids.push(exercise.categoryId);
  return ids;
}

/** Clé d'un mouvement : son Mouvement source, sinon l'occurrence elle-même (ancienne donnée sans Mouvement). */
const movementKeyOf = (exercise: Activity) => exercise.sourceMovementId ?? `occurrence:${exercise.id}`;

/**
 * D-600 / D-601 : mouvements distincts dans l'ordre de la composition — noms (ligne 3) et images (mosaïque ; un mouvement sans
 * image est ignoré de la mosaïque, pas de la ligne 3).
 */
export function distinctMovementsOf(exercises: readonly Activity[]): { mosaic: CatalogueMosaicImage[]; movementNames: string[] } {
  const seen = new Set<string>();
  const mosaic: CatalogueMosaicImage[] = [];
  const movementNames: string[] = [];
  for (const exercise of exercises) {
    const key = movementKeyOf(exercise);
    if (seen.has(key)) continue;
    seen.add(key);
    if (exercise.name.trim().length > 0) movementNames.push(exercise.name);
    const first = exercise.media?.[0];
    const source = firstMediaPreviewSource(exercise.media);
    if (first && source) mosaic.push({ key, uri: source.uri, isVideo: source.isVideo, view: first.asset.view ?? null });
  }
  return { mosaic, movementNames };
}

/** Nom affiché d'un format de mouvement. */
export function movementFormatLabel(format: CatalogueMovementFormat): string {
  return format === "FREE" ? sessionFormatOf(FREE_SESSION_FORMAT).label : strings.screens.sessionModels.cards[format].title;
}

/**
 * Volume d'un mouvement sur la carte du catalogue : séries et cible. Une cible unique jouée à chaque tour d'un Circuit ou passage d'un
 * Cycle compte ses tours (« 8 × 20″ ») ; un format aux tours indéterminés (AMRAP, Death by) garde la prescription seule.
 */
function movementVolume(exercise: Activity, times: number, undetermined: boolean): string | null {
  const facts = { executionParameters: exercise.executionParameters, phasesToVerify: exercise.phasesToVerify, format: exercise.format };
  const prescription = formatOccurrencePrescription(facts);
  if (isIncompleteSummary(prescription) || isToVerifySummary(prescription)) return null;
  if (undetermined) return prescription;
  const parameters = exercise.executionParameters;
  const rows = seriesRowsOf(parameters);
  if (seriesCountOf(parameters) === 1 && parameters.series.kind === "UNIFORM" && rows[0]?.target.kind === "NUMBER") {
    return strings.screens.composition.occurrenceCard.seriesTimes.replace("{n}", String(times)).replace("{target}", prescription);
  }
  return prescription;
}

/** Mouvements distincts de la séance, dans l'ordre de la composition ; un mouvement repris avec un autre volume les additionne (« 8 × 20″ + 3 × 10 rép. »). */
export function catalogueMovementsOf(elements: readonly StructureElement<Activity>[]): readonly CatalogueMovement[] {
  const found = new Map<string, { name: string; volumes: string[]; image: CatalogueMosaicImage | null; format: CatalogueMovementFormat }>();
  const undeterminedFormat = (key: FormatModelKey | null | undefined) => key === "AMRAP" || key === "DEATH_BY";
  const add = (exercise: Activity, carrier: FormatModelKey | null, times: number, undetermined: boolean) => {
    if (!isExercise(exercise)) return;
    const key = movementKeyOf(exercise);
    const format = carrier ?? exercise.format?.key ?? "FREE";
    const volume = movementVolume(exercise, times, undetermined || undeterminedFormat(exercise.format?.key));
    const known = found.get(key);
    if (known) {
      if (volume !== null && !known.volumes.includes(volume)) known.volumes.push(volume);
      return;
    }
    const first = exercise.media?.[0];
    const source = firstMediaPreviewSource(exercise.media);
    found.set(key, {
      name: exercise.name,
      volumes: volume === null ? [] : [volume],
      image: first && source ? { key, uri: source.uri, isVideo: source.isVideo, view: first.asset.view ?? null } : null,
      format,
    });
  };
  const circuit = (value: StructureCircuit<Activity>, times: number, outer: FormatModelKey | null) => {
    const carrier = value.format?.key ?? value.originModel ?? outer;
    const undetermined = undeterminedFormat(value.format?.key);
    const rounds = Math.max(1, value.repeatCount);
    for (const member of circuitMemberViews(value)) {
      if (member.kind === "FORMAT") circuit(member.format, times * rounds, carrier);
      // Circuit de Séries : les séries de l'exercice comptent déjà les tours.
      else add(member.exercise, carrier, value.nature === "SERIES" ? times : times * rounds, undetermined);
    }
  };
  for (const element of elements) {
    if (element.kind === "EXERCISE") add(element.exercise, null, 1, false);
    else if (element.kind === "CIRCUIT") circuit(element.circuit, 1, null);
    else {
      const passes = Math.max(1, element.cycle.repeatCount);
      for (const member of element.cycle.members) {
        if (member.kind === "EXERCISE") add(member.exercise, null, passes, false);
        else circuit(member.circuit, passes, null);
      }
    }
  }
  return [...found].map(([key, value]) => ({ key, name: value.name, volume: value.volumes.length > 0 ? value.volumes.join(" + ") : null, image: value.image, format: value.format }));
}

const timesPart = (count: number) => strings.screens.sessions.catalogueCard.timesPart.replace("{n}", String(count));

/**
 * Volume découpé en séries et cible : « 3 × 12 rép. » → 3 et « 12 rép. » ; une cible unique (« 45″ », « 1 × 45″ » : une série) ou un
 * volume qui ne se découpe pas sans perte (volumes additionnés « … + … », incrément) reste entier dans la cible, sans séries.
 */
export function splitCatalogueVolume(volume: string | null): { readonly series: number | null; readonly target: string | null } {
  if (volume === null) return { series: null, target: null };
  const match = volume.includes(" + ") ? null : /^(\d+) × (.+)$/.exec(volume);
  if (match === null) return { series: null, target: volume };
  const series = Number(match[1]);
  return { series: series === 1 ? null : series, target: match[2]! };
}

/** Carrousel déduit des mouvements distincts (projection d'une autre origine, sans structure) : aucun bloc. */
export function carouselFromMovements(movements: readonly CatalogueMovement[]): CatalogueCarousel {
  return {
    vignettes: movements.map((movement) => ({ key: movement.key, name: movement.name, objective: movement.volume ?? "", image: movement.image, format: movement.format })),
    blocks: [],
    rows: 0,
  };
}

/**
 * Plage « min–max » au plus court (Hermann, 30/12/2026 : « 3 × 1′39″–2′01″ », « 3 × 10–15 rép. ») : l'unité commune n'est écrite qu'une fois
 * (« 400–800 m ») ; une seule valeur : la valeur.
 */
function valueRange(min: string, max: string): string {
  if (min === max) return min;
  const unitOf = (value: string) => /^(.*\d) (\D+)$/.exec(value);
  const low = unitOf(min);
  const high = unitOf(max);
  const shortMin = low !== null && high !== null && low[2] === high[2] ? low[1]! : min;
  return strings.screens.sessions.catalogueCard.valueRange.replace("{min}", shortMin).replace("{max}", max);
}

/**
 * Séries et cible d'un mouvement sur la carte (Hermann, 30/12/2026) : séries identiques telles que la prescription les écrit (« 3 × 12 rép. »,
 * incréments inchangés « 12 rép. +2/10″ ») ; séries variables en plage (« 3 × 10–15 rép. ») ; toutes à l'échec : « 2 × échec » (une seule :
 * « à l'échec », inchangé). `null` : paramètres à compléter ou à vérifier.
 */
function objectiveVolumeOf(exercise: Activity): { readonly series: number | null; readonly target: string | null } {
  const prescription = formatOccurrencePrescription({ executionParameters: exercise.executionParameters, phasesToVerify: exercise.phasesToVerify, format: exercise.format });
  if (isIncompleteSummary(prescription) || isToVerifySummary(prescription)) return { series: null, target: null };
  const parameters = exercise.executionParameters;
  const count = seriesCountOf(parameters);
  const rows = seriesRowsOf(parameters);
  const card = strings.screens.sessions.catalogueCard;
  if (count > 1 && rows.every((row) => row.target.kind === "FAILURE")) return { series: count, target: card.failure };
  const variable = parameters.series.kind === "VARIABLE" && rows.length > 1 && exercise.format?.key !== "DEATH_BY" && !prescription.includes(" +") && !prescription.includes(" −");
  if (!variable || parameters.mode === null) return splitCatalogueVolume(prescription);
  const numbers = rows.flatMap((row) => (row.target.kind === "NUMBER" ? [row.target.value] : []));
  if (numbers.length === 0) return splitCatalogueVolume(prescription);
  const mode = parameters.mode;
  const show = (value: number) =>
    mode === "DURATION"
      ? formatCompactDuration(value)
      : mode === "DISTANCE" && parameters.distance !== undefined
        ? formatReadableDistance(value)
        : `${value} ${strings.executionParameters.sheet.repetitionsUnit}`;
  const range = valueRange(show(Math.min(...numbers)), show(Math.max(...numbers)));
  // Séries variables dont une partie va à l'échec : plage des valeurs chiffrées, puis « échec ».
  const target = numbers.length < rows.length ? `${range}${COMPACT_LIST_SEPARATOR}${card.failure}` : range;
  return { series: rows.length, target };
}

/** Objectif propre d'une vignette : « 2 × 15 rép. », « 45″ » ; circuit de séries alternées : la cible seule (les séries sont les tours). */
function vignetteObjectiveOf(exercise: Activity, ignoreSeries: boolean, blockCount: number | null): string {
  const { series, target } = objectiveVolumeOf(exercise);
  if (target === null) return "";
  // « Le nombre de tours n'est jamais répété dans l'objectif » : dans un format (EMOM 6 tours), séries égales au compte de son étiquette
  // omises — le format les porte ; dans un circuit ordinaire, les séries propres s'ajoutent aux tours et restent (« 3 tours », « 3 × 12 rép. »).
  return !ignoreSeries && series !== null && series > 1 && series !== blockCount ? `${timesPart(series)} ${target}` : target;
}

/**
 * Compte affiché sur l'étiquette d'un circuit, repris de la pastille de la carte de format de la Composition (`formatCardChips`) pour que
 * la carte corresponde exactement à la séance (Hermann, 31/12/2026 : « L'affichage ne correspond pas exactement à la séance ») :
 * Tabata, 30/30, HIIT, Renforcement, Progression, Jusqu'à l'échec : « N séries » ; AMRAP, Death by : aucun ; autres : « N tours » (plus d'un).
 */
function circuitCountOf(circuit: StructureCircuit<Activity>, model: FormatModelKey | null): { readonly count: number; readonly text: string } | null {
  const forms = strings.screens.composition.formatCard;
  const text = (unit: { readonly one: string; readonly other: string }, count: number) => (count === 1 ? unit.one : unit.other).replace("{count}", String(count));
  if (model === "AMRAP" || model === "DEATH_BY") return null;
  if (model === "TABATA" || model === "INTERVALS_30_30" || model === "HIIT" || model === "STRENGTH" || model === "PROGRESSION" || model === "UNTIL_FAILURE") {
    let count: number | undefined;
    try {
      count = modelStateOfCircuit(model, circuit as unknown as StructureCircuit<SessionDraftExercise>).answers.seriesCount;
    } catch {
      count = undefined;
    }
    return count === undefined ? null : { count, text: text(forms.series, count) };
  }
  const rounds = Math.max(1, circuit.repeatCount);
  return rounds > 1 ? { count: rounds, text: text(forms.rounds, rounds) } : null;
}

/** Formats qui ne se comptent pas en tours (Hermann, 30/12/2026) : AMRAP, EMOM, Death by, For time avec temps limite. */
function uncountedFormat(format: ElementFormat | null | undefined): format is ElementFormat {
  if (format === null || format === undefined) return false;
  if (format.key === "FOR_TIME") return typeof format.settings.timeCapSeconds === "number";
  return format.key === "AMRAP" || format.key === "EMOM" || format.key === "DEATH_BY";
}

const plural = (count: number, unit: { readonly singular: string; readonly plural: string }) =>
  strings.screens.sessions.catalogueCard.repeatValue.replace("{count}", String(count)).replace("{unit}", count > 1 ? unit.plural : unit.singular);

/** Format non compté en tours : « AMRAP 12′ », « EMOM 10′ », « For time ≤ 20′ », « Death by » (durée de l'en-tête de la Composition). */
function uncountedFormatLabel(format: ElementFormat, nature: CircuitNature): string {
  const card = strings.screens.sessions.catalogueCard;
  const duration = carrierHeaderOf({ nature, format }, undefined)?.duration;
  // Hermann, 31/12/2026 : « Formats : écrire les durées/intervalles 1'00" plutôt que 1' » — notation de l'app (« AMRAP 12′00″ »).
  // [Minutes rondes sans secondes, « AMRAP 12′ » (30/12/2026) — remplacé le 31/12/2026.]
  const text = duration && duration.text !== "—" && duration.tone !== "MUTED" ? duration.text : null;
  const title = strings.screens.sessionModels.cards[format.key].title;
  return text === null ? title : card.formatBlock.replace("{title}", title).replace("{duration}", text);
}

/** Emplacement « Poids du corps » (« Aucun ») : pas un équipement. */
const NO_EQUIPMENT_SLOT = "poids-du-corps";

/**
 * Équipements de la ligne 2 (Hermann, 31/12/2026 : « retirer les doublons dans les équipements » ; « ne pas indiquer "Aucun" lorsque la
 * séance a des exercices qui utilisent des équipements ») : noms tels qu'écrits, un seul par emplacement de matériel (« Barre » et le
 * texte importé « Barre, disques » : un seul, le premier rencontré ; un texte qui couvre un seul emplacement reste entier) ; texte sans
 * emplacement gardé une fois (casse ignorée) ; « Aucun » / « Poids du corps » jamais écrit — seul, la ligne dit « Sans équipement ».
 */
export function sessionEquipmentNames(names: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const parts = equipmentPartsOfText(name);
    const slots = new Set(parts.map((part) => part.slot));
    const single = parts.length > 0 && slots.size === 1 && !slots.has(null);
    const entries = single ? [{ text: name.trim(), slot: parts[0]!.slot }] : parts;
    for (const entry of entries) {
      const key = entry.slot !== null ? `slot:${entry.slot}` : `text:${entry.text.toLocaleLowerCase("fr")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (entry.slot !== NO_EQUIPMENT_SLOT) result.push(entry.text);
    }
  }
  return result;
}

/**
 * Carrousel structuré de la carte du catalogue (Hermann, 30/12/2026) : une vignette par mouvement, dans l'ordre de la séance ; au-dessus,
 * les blocs de la structure :
 * - circuit joué plus d'une fois : « N tours » ; circuit porteur d'un format ou issu d'un modèle compté en tours : « Tabata · 8 tours »
 *   (nom seul pour un tour) ; format non compté en tours (AMRAP, EMOM, Death by, For time avec temps limite) : « AMRAP 12′ » ;
 * - cycle joué plus d'une fois : « N passages », un niveau au-dessus des blocs qu'il contient ;
 * - mouvement libre, circuit d'un tour sans format, cycle d'un passage : aucun trait.
 * Le nombre de tours n'est jamais répété dans l'objectif des vignettes. [Objectifs à gauche « N tours : », « + », « N × » — remplacés le
 * 30/12/2026.]
 */
export function catalogueCarouselOf(elements: readonly StructureElement<Activity>[]): CatalogueCarousel {
  const vignettes: CatalogueVignette[] = [];
  const found: { key: string; label: string; title: string | null; format: CatalogueMovementFormat | null; first: number; last: number; height: number }[] = [];
  /** Ajoute un bloc sur les vignettes produites depuis `first` ; rend la hauteur de la pile (blocs intérieurs compris). */
  const block = (key: string, label: string | null, first: number, inner: number, format: CatalogueMovementFormat | null = null): number => {
    if (label === null || vignettes.length === first) return inner;
    const title = format !== null ? strings.screens.sessionModels.cards[format as FormatModelKey].title : null;
    const named = title !== null && label.startsWith(title);
    found.push({ key, label, title: named ? title : null, format: named ? format : null, first, last: vignettes.length - 1, height: inner + 1 });
    return inner + 1;
  };
  const exercise = (value: Activity, carrier: CatalogueMovementFormat, ignoreSeries: boolean, blockCount: number | null = null, inCircuit = false): number => {
    if (!isExercise(value)) return 0;
    const first = vignettes.length;
    const media = value.media?.[0];
    const source = firstMediaPreviewSource(value.media);
    const key = movementKeyOf(value);
    vignettes.push({
      key: `${key}:${first}`,
      name: value.name,
      objective: vignetteObjectiveOf(value, ignoreSeries, blockCount),
      image: media && source ? { key, uri: source.uri, isVideo: source.isVideo, view: media.asset.view ?? null } : null,
      format: carrier === "FREE" ? (value.format?.key ?? "FREE") : carrier,
    });
    // Trait propre au mouvement seulement hors d'un circuit (spec : « Mouvement au format non compté en tours hors d'un circuit ») : dans un
    // circuit EMOM, chaque membre porte aussi le format, sans trait à lui.
    return block(`block:${value.id}`, !inCircuit && uncountedFormat(value.format) ? uncountedFormatLabel(value.format, "TOURS") : null, first, 0, value.format ? value.format.key : null);
  };
  const circuit = (value: StructureCircuit<Activity>, outer: CatalogueMovementFormat): number => {
    const first = vignettes.length;
    const carrier = value.format?.key ?? value.originModel ?? outer;
    const model = value.format?.key ?? value.originModel ?? null;
    const count = circuitCountOf(value, model);
    let inner = 0;
    for (const member of circuitMemberViews(value)) {
      inner = Math.max(inner, member.kind === "FORMAT" ? circuit(member.format, carrier) : exercise(member.exercise, carrier, value.nature === "SERIES", model !== null ? (count?.count ?? null) : null, true));
    }
    const card = strings.screens.sessions.catalogueCard;
    const title = uncountedFormat(value.format) ? uncountedFormatLabel(value.format, value.nature) : model !== null ? strings.screens.sessionModels.cards[model].title : null;
    const label = title === null ? (count?.text ?? null) : count === null ? title : card.formatBlockRounds.replace("{title}", title).replace("{rounds}", count.text);
    return block(`block:${value.id}`, label, first, inner, model);
  };
  for (const element of elements) {
    if (element.kind === "EXERCISE") exercise(element.exercise, "FREE", false);
    else if (element.kind === "CIRCUIT") circuit(element.circuit, "FREE");
    else {
      const { cycle } = element;
      const first = vignettes.length;
      let inner = 0;
      for (const member of cycle.members) inner = Math.max(inner, member.kind === "EXERCISE" ? exercise(member.exercise, "FREE", false) : circuit(member.circuit, "FREE"));
      const passes = Math.max(1, cycle.repeatCount);
      block(`block:${cycle.id}`, passes > 1 ? plural(passes, strings.screens.sessions.catalogueCard.cycleUnit) : null, first, inner);
    }
  }
  const rows = found.reduce((max, item) => Math.max(max, item.height), 0);
  return { vignettes, blocks: found.map(({ key, label, title, format, first, last, height }) => ({ key, label, title, format, first, last, row: rows - height })), rows };
}

/**
 * D-601 / D-602 : noms des formats de la séance — Format porté par un Circuit (ou son modèle d'origine) ou par un Exercice,
 * distincts, dans l'ordre de la composition.
 */
export function formatNamesOf(elements: readonly StructureElement<Activity>[]): string[] {
  const keys: FormatModelKey[] = [];
  const add = (key: FormatModelKey | null | undefined) => {
    if (key && !keys.includes(key)) keys.push(key);
  };
  const circuit = (value: StructureCircuit<Activity>) => {
    add(value.format?.key ?? value.originModel ?? null);
    for (const exercise of value.exercises) add(exercise.format?.key ?? null);
  };
  for (const element of elements) {
    if (element.kind === "EXERCISE") add(element.exercise.format?.key ?? null);
    else if (element.kind === "CIRCUIT") circuit(element.circuit);
    else
      for (const member of element.cycle.members) {
        if (member.kind === "CIRCUIT") circuit(member.circuit);
        else add(member.exercise.format?.key ?? null);
      }
  }
  return keys.map((key) => strings.screens.sessionModels.cards[key].title);
}

export function projectSessionForCatalogue(
  record: CatalogueSessionRecord,
  categoriesById: ReadonlyMap<string, CatalogueCategoryRef>,
  references?: CatalogueCardReferences,
): SessionCatalogueProjection {
  const exercises = structureExercises(record.structure).filter(isExercise);
  const exerciseCount = exercises.length;

  const categories: CatalogueCategoryRef[] = [];
  const bodyZoneIds: string[] = [];
  for (const exercise of exercises) {
    const category = exercise.categoryId ? categoriesById.get(exercise.categoryId) : undefined;
    if (category && !categories.some((known) => known.id === category.id)) categories.push(category);
    for (const zoneId of exercise.bodyZoneIds) if (!bodyZoneIds.includes(zoneId)) bodyZoneIds.push(zoneId);
  }

  // Aucun format persisté (Q-E5) : toute Séance est Libre et le premier emplacement n'affiche jamais
  // de format.
  const format = FREE_SESSION_FORMAT;
  const media = exercises.map((exercise) => firstMediaPreviewSource(exercise.media)).find((source) => source !== null);
  const visual: CatalogueVisual = media ? { kind: "MEDIA", source: media } : { kind: "FORMAT", format };
  const { mosaic, movementNames } = distinctMovementsOf(exercises);
  const formatNames = formatNamesOf(record.structure.elements);

  const summaries = exercises.map((exercise) =>
    formatOccurrenceSummary({ executionParameters: exercise.executionParameters, phasesToVerify: exercise.phasesToVerify }),
  );
  const incomplete = summaries.some(isIncompleteSummary);
  const duration = computeStructureDuration(record.structure);
  const forTimeBound = forTimeBoundOf(record.structure.elements, duration);
  const movements = catalogueMovementsOf(record.structure.elements);
  return {
    id: record.id,
    name: record.name,
    status: record.status,
    labelId: record.labelId,
    exerciseCount,
    // [Recette iPhone n° 3 du 03/11/2026 : chevron et vue déployée pour toute séance — ce champ n'est plus lu par la carte.]
    expandable: exerciseCount > 1,
    categories,
    bodyZoneIds,
    format,
    visual,
    mosaic,
    movementNames,
    formatNames,
    movements,
    carousel: catalogueCarouselOf(record.structure.elements),
    ...(references
      ? {
          zoneNames: bodyZoneIds.flatMap((id) => references.zoneNames.get(id) ?? []),
          equipmentNames: sessionEquipmentNames(exercises.flatMap((exercise) => (exercise.sourceMovementId ? (references.equipmentNames.get(exercise.sourceMovementId) ?? []) : []))),
          ...sessionDimensionsOf(record.id, movements, references),
        }
      : {}),
    shownCircuitCount: shownCircuitCountOf(record.structure),
    duration,
    ...(forTimeBound !== undefined ? { forTimeBound } : {}),
    tree: projectSessionTree(record),
    incomplete,
    toVerify: !incomplete && summaries.some(isToVerifySummary),
    exerciseVolumes: sessionExerciseVolumes(record.structure),
  };
}

/**
 * D-722 § 6 / D-723 : spécialités (calculées sur les mouvements distincts de la séance, ou figées) et matériel de la séance, lus avec les
 * références de la carte. Sans valeurs des Mouvements : aucun champ.
 */
function sessionDimensionsOf(
  sessionId: string,
  movements: readonly CatalogueMovement[],
  references: CatalogueCardReferences,
): Pick<SessionCatalogueProjection, "specialtyIds" | "specialtiesComputed" | "specialtiesFrozen" | "equipmentIds"> {
  const dimensions = references.movementDimensions;
  if (dimensions === undefined) return {};
  const computed = computeSessionSpecialties(movements.map((movement) => dimensions.byMovement.get(movement.key)?.specialties ?? []));
  const frozen = references.frozenSpecialties?.get(sessionId) ?? null;
  return {
    specialtyIds: effectiveSessionSpecialties(frozen, computed),
    specialtiesComputed: computed,
    specialtiesFrozen: frozen !== null && frozen.length > 0,
    equipmentIds: [...new Set(movements.flatMap((movement) => dimensions.byMovement.get(movement.key)?.equipment ?? []))],
  };
}

/**
 * Recette du 22/11/2026 (constat b — Hermann : « Modifier une séance dans le catalogue modifie la séance dans la routine (OK), les
 * occurrences non-exécutées (OK), mais aussi les occurrences exécutées (KO) ») : projection d'une Séance telle qu'elle a été
 * exécutée, depuis son instantané (FMT-06 : modifier la Séance ne modifie pas rétroactivement une exécution). Composition, Zones,
 * Catégories, durée et, depuis la recette du 23/12/2026 (« toutes les photos ne s'affichent pas »), photos viennent de l'instantané.
 * [Aucun média : la carte de l'Agenda n'en montrait pas — remplacé.]
 */
export function projectSnapshotForCatalogue(
  snapshot: SessionSnapshot,
  categoriesById: ReadonlyMap<string, CatalogueCategoryRef>,
): SessionCatalogueProjection {
  let position = 0;
  const structure = mapStructure(snapshot.structure, (item: SessionSnapshotExercise): Activity => ({
    id: item.id,
    type: item.type,
    structuralPosition: "IN_TOUR",
    position: position++,
    name: item.exercise?.name ?? "",
    executionParameters: item.executionParameters,
    postActivityRecoverySeconds: item.postActivityRecoverySeconds,
    instruction: null,
    bodyZoneIds: item.exercise?.bodyZoneIds ?? [],
    categoryId: item.exercise?.categoryId ?? null,
    ...(item.exercise?.sourceMovementId != null ? { sourceMovementId: item.exercise.sourceMovementId } : {}),
    media: (item.exercise?.media ?? []).map((media) => ({ id: media.asset.id, activityId: item.id, assetId: media.asset.id, position: media.position, asset: media.asset })),
    format: item.format,
  }));
  return projectSessionForCatalogue(
    { id: snapshot.sessionId, name: snapshot.name, color: SESSION_COLORS[0], labelId: null, status: "ACTIVE", archivedAt: null, updatedAt: "", structure },
    categoriesById,
  );
}
