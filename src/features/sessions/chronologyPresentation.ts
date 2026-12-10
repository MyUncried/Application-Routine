/**
 * D-630 (registre ch. 07, 03/12/2026 ; DSF Circuit, Cycle, Liste et Déroulé § 8 ; Figma « Composition — Déroulé (chronologie de la
 * séance) » `13818:24906`) — vue Déroulé de la Composition : la chronologie de la séance, en lecture seule.
 *
 * Aucune règle nouvelle : la suite ordonnée des étapes est celle que le moteur exécuterait, obtenue par la même chaîne que le
 * lancement d'une séance (`ExecutionService` : instantané d'exécution → lançabilité → `compileExecutablePlan`, lui-même construit
 * sur le développement du plan `expandStructure` / `expandComposedStructure`). Les durées sont celles du plan (`plannedMs`,
 * contribution exacte ou estimée), au format sexagésimal existant (`formatPrimeDuration`). Ce module ne fait que lire le plan et
 * le mettre en lignes : titres de bloc (exercice à séries, format, passage de circuit, passage de cycle), lignes de travail, lignes
 * grises (compte à rebours, pauses, changement de côté, récupérations, repos, point d'arrêt, fin de séance). Aucune heure de début.
 *
 * Fonctions pures, sans React.
 */

import { formatPrimeDuration } from "@/domain/activities/durationFormat";
import type { SeriesTarget } from "@/domain/activities/ExecutionParameters";
import {
  compileExecutablePlan,
  launchabilityOf,
  type AmrapScopeConfig,
  type ChildSpec,
  type DeathByScopeConfig,
  type EmomScopeConfig,
  type ExecutablePlan,
  type ForTimeScopeConfig,
  type LeafSpec,
} from "@/domain/execution/plan";
import type { FormatModelKey } from "@/domain/sessions/formatModels";
import { containerLetters } from "@/domain/sessions/layoutOperations";
import type { Activity } from "@/domain/sessions/Session";
import { toStructuredSessionInput, type SessionDraft } from "@/domain/sessions/SessionDraft";
import type { StructuredSession } from "@/domain/sessions/SessionRepository";
import { createExecutionSnapshot } from "@/domain/sessions/sessionSnapshot";
import { mapStructure, structureCircuits, type SessionStructure, type StructureStopPointLocation } from "@/domain/sessions/structure";
import { formatModelName } from "@/features/sessions/carrierPresentation";
import { strings } from "@/shared/i18n";
import { formatDistanceValue } from "@/shared/i18n/format";

/** Structure enregistrable de la Composition (identifiants d’Exercices), lue pour les Circuits et Cycles. */
export type ChronologyStructure = SessionStructure<string, StructureStopPointLocation>;

/** Teinte d'une barre ou d'un titre : couleur d'un format, du circuit, de l'exercice standard, ou gris des lignes grises. */
export type ChronologyTone = { readonly kind: "FORMAT"; readonly model: FormatModelKey; readonly light?: true } | { readonly kind: "CIRCUIT" } | { readonly kind: "EXERCISE" } | { readonly kind: "CYCLE" } | { readonly kind: "MUTED" } | { readonly kind: "COUNTDOWN" };

export type ChronologyItem =
  | { readonly kind: "TITLE"; readonly key: string; readonly text: string; readonly tone: ChronologyTone }
  | {
      readonly kind: "ROW";
      readonly key: string;
      /** Partie en Semi Bold (« S1 », « I1 », « Buy-in », nom du mouvement) ; ligne grise : son libellé. */
      readonly lead: string;
      /** Suite en gris (« · 0′45″ », « · Squat 10 @8 kg · Fente 5×2 ») ; vide sinon. */
      readonly detail: string;
      /** Durée affichée (avec « ≈ » pour une estimation) ; `null` : sans durée (point d'arrêt, durée inconnue). */
      readonly duration: string | null;
      /** Durée lue par VoiceOver (sans primes) ; `null` sans durée. */
      readonly durationSeconds: number | null;
      readonly muted: boolean;
      readonly tone: ChronologyTone;
      /**
       * Recette iPhone du 09/12/2026 (cahier, d630-chronologie, Hermann) : « Réduire l'espace entre deux lignes d'un même exercice » —
       * `SAME` : ligne du même exercice que la précédente (série suivante) ; « Supprimer l'espace entre la ligne d'une série d'un
       * exercice et sa pause, les traits verticaux doivent être continus » — `ATTACHED` : pause collée à sa série. Absent : espacement
       * ordinaire.
       */
      readonly link?: "SAME" | "ATTACHED";
    };

const t = () => strings.screens.composition.chronology;

const MS = 1000;

/** Instantané d'exécution de la Composition en cours : même chaîne que le lancement d'une séance (voir l'en-tête). */
export function compositionExecutablePlan(draft: SessionDraft): { readonly plan: ExecutablePlan; readonly structure: ChronologyStructure } | null {
  if (!draft.exercises.some((exercise) => exercise.type === "EXERCISE")) return null;
  let counter = 0;
  const input = toStructuredSessionInput(draft, () => `chronology-${(counter += 1)}`);
  if (!input.ok) return null;
  const byId = new Map(draft.exercises.map((exercise) => [exercise.id, exercise]));
  try {
    const structure = mapStructure(input.value.structure, (exercise) => {
      const own = byId.get(exercise.id);
      // Contenu du Mouvement : seul le nom est lu par l'affichage ; le plan ne lit que les paramètres d'exécution et le Format.
      return {
        ...exercise,
        name: own?.name ?? "",
        sourceMovementId: exercise.sourceMovementId ?? own?.sourceMovementId ?? exercise.id,
        categoryId: null,
        bodyZoneIds: [],
        media: [],
      } as unknown as Activity;
    });
    const session = {
      id: "composition-chronology",
      name: input.value.name,
      origin: input.value.origin ?? null,
      initialCountdownSeconds: input.value.initialCountdownSeconds,
      finalPhaseSeconds: input.value.finalPhaseSeconds,
      structure: { ...structure, stopPoints: structure.stopPoints.map((point, index) => ({ ...point, id: `chronology-stop-${index}` })) },
    } as unknown as StructuredSession;
    const snapshot = createExecutionSnapshot(session);
    if (launchabilityOf(snapshot).status !== "launchable") return null;
    return { plan: compileExecutablePlan(snapshot), structure: mapStructure(input.value.structure, (exercise) => exercise.id) };
  } catch {
    // Brouillon incomplet (instantané refusé) : pas de chronologie.
    return null;
  }
}

/**
 * Audit Figma du 07/12/2026 (13818:24906 ; DSF §8 : « S1 · 0’45’’ ») : la cible en durée d'une ligne s'écrit toujours en minutes et
 * secondes (« 0′45″ », « 1′30″ ») ; la colonne des durées garde `formatPrimeDuration`. [Avant : `formatPrimeDuration` (« 45″ ») — remplacé.]
 */
function minutesSeconds(totalSeconds: number): string {
  const total = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(total / 60)}′${String(total % 60).padStart(2, "0")}″`;
}

/** Objectif d'une étape : « 0′45″ », « 12 rép. », « échec » ; charge « @8 kg ». `bare` : nombre de répétitions sans unité (lignes groupées). */
function targetText(leaf: LeafSpec, bare = false): string {
  const target: SeriesTarget | undefined = leaf.target;
  let text = "";
  if (target?.kind === "NUMBER") {
    text =
      leaf.mode === "DURATION"
        ? minutesSeconds(target.value)
        : leaf.mode === "DISTANCE" && leaf.distanceUnit !== undefined
          ? formatDistanceValue(target.value, leaf.distanceUnit)
          : bare
            ? String(target.value)
            : `${target.value} ${strings.executionParameters.sheet.repetitionsUnit}`;
  } else if (target?.kind === "FAILURE") {
    text = strings.screens.composition.seriesStrip.failure;
  }
  return leaf.loadKg !== undefined ? `${text} @${leaf.loadKg} kg`.trim() : text;
}

const sideSuffix = (leaf: LeafSpec) => (leaf.side === "RIGHT" ? ` ${t().right}` : leaf.side === "LEFT" ? ` ${t().left}` : "");

function durationOf(ms: number | null, estimated: boolean): { readonly duration: string | null; readonly durationSeconds: number | null } {
  if (ms === null) return { duration: null, durationSeconds: null };
  const seconds = Math.round(ms / MS);
  return { duration: `${estimated ? "≈ " : ""}${formatPrimeDuration(seconds)}`, durationSeconds: seconds };
}

/** Mouvements d'un groupe d'étapes (fenêtre EMOM, buy-in, tour d'AMRAP) : « Squat 10 @8 kg · Fente 5×2 ». */
function movementsText(plan: ExecutablePlan, leaves: readonly LeafSpec[]): string {
  const groups: { exerciseId: string; leaf: LeafSpec; count: number }[] = [];
  for (const leaf of leaves) {
    if (leaf.kind !== "ACTIVITY" || leaf.exerciseId === undefined) continue;
    const last = groups[groups.length - 1];
    if (last !== undefined && last.exerciseId === leaf.exerciseId && last.leaf.series === leaf.series) last.count += 1;
    else groups.push({ exerciseId: leaf.exerciseId, leaf, count: 1 });
  }
  return groups
    .map(({ exerciseId, leaf, count }) => [plan.exercises[exerciseId]?.name ?? "", `${targetText(leaf, true)}${count > 1 ? `×${count}` : ""}`].filter((part) => part.length > 0).join(" "))
    .join(" · ");
}

const leavesOf = (items: readonly ChildSpec[]): LeafSpec[] => items.flatMap((item) => (item.type === "LEAF" ? [item.leaf] : []));

const MUTED_LABELS: Partial<Record<LeafSpec["kind"], () => string>> = {
  INITIAL_COUNTDOWN: () => t().countdown,
  SERIES_PAUSE: () => t().pause,
  SIDE_RECOVERY: () => t().sideChange,
  POST_ACTIVITY_RECOVERY: () => t().recovery,
  BLOCK_REST: () => t().rest,
  STOP_POINT: () => t().stopPoint,
  SESSION_END: () => t().sessionEnd,
};

/**
 * Chronologie de la séance à partir de son plan exécutable (voir l'en-tête). `structure` : structure enregistrable de la
 * Composition, lue pour les modèles d'origine, noms et lettres des Circuits et Cycles.
 */
export function chronologyOf(plan: ExecutablePlan, structure: ChronologyStructure): readonly ChronologyItem[] {
  const items: ChronologyItem[] = [];
  const letters = containerLetters(structure);
  const circuits = new Map(structureCircuits(structure).map((circuit) => [circuit.id, circuit]));
  /**
   * Recette du 07/12/2026 (constat a, Hermann : « Circuit 2 tours avec un Tabata 2 series avec deux mouvements à la suite et un exercice
   * libre : la liste Déroulé est incorrecte : circuit passage 1/1 (tabata), puis circuit passage 1/2 (exercice libre) […] au lieu de
   * circuit passage 1/2 (tabata + exercice libre), puis circuit passage 2/2 (tabata + exercice libre). ») : carte de format posée dans
   * un circuit groupé (D-631, `circuit.formats`) → circuit qui l'entoure. Le plan joue la carte à chaque passage, sous
   * `…/passage:<circuit>#<passage>/…` (`expandComposedStructure`) ; ses étapes portent le contexte de la carte (son propre tour), d'où
   * l'ancien titre « passage 1 / 1 ». [Carte inconnue de `circuits` : titre de circuit propre « passage 1 / 1 » — remplacé le 07/12/2026.]
   */
  const nested = new Map(
    structureCircuits(structure).flatMap((outer) => (outer.formats ?? []).map((card) => [card.id, { outer, model: (card.originModel ?? null) as FormatModelKey | null }] as const)),
  );
  /** Passage du circuit `outerId` pendant lequel une étape de carte imbriquée est jouée (`/passage:<id>#<n>/` de sa clé), `null` sinon. */
  const passOf = (leafKey: string, outerId: string): number | null => {
    const marker = `/passage:${outerId}#`;
    const at = leafKey.indexOf(marker);
    if (at < 0) return null;
    const digits = /^\d+/.exec(leafKey.slice(at + marker.length));
    return digits === null ? null : Number(digits[0]);
  };
  let cycleKey: string | null = null;
  let containerKey: string | null = null;
  let occurrenceKey: string | null = null;
  let index = 0;
  const key = (name: string) => `${name}-${(index += 1)}`;
  const title = (text: string, tone: ChronologyTone) => items.push({ kind: "TITLE", key: key("title"), text: text.toUpperCase(), tone });
  // Recette iPhone du 09/12/2026 (cahier, d630-chronologie, Hermann) : exercice de la dernière ligne de travail, tant que ses lignes se suivent.
  let lastWork: string | null = null;
  const row = (lead: string, detail: string, ms: number | null, estimated: boolean, muted: boolean, tone: ChronologyTone, leaf?: LeafSpec) => {
    const previous = items[items.length - 1];
    const afterRow = previous !== undefined && previous.kind === "ROW";
    let link: "SAME" | "ATTACHED" | undefined;
    if (leaf?.kind === "SERIES_PAUSE" && afterRow && !previous.muted && lastWork !== null) link = "ATTACHED";
    else if (leaf?.kind === "ACTIVITY") {
      const work = leaf.occurrenceKey ?? null;
      if (work !== null && work === lastWork && afterRow) link = "SAME";
      lastWork = work;
    } else lastWork = null;
    items.push({ kind: "ROW", key: key("row"), lead, detail, ...durationOf(ms, estimated), muted, tone, ...(link === undefined ? {} : { link }) });
  };
  const passage = (count: number, at: number) => t().passage.replace("{current}", String(at)).replace("{count}", String(count));
  // Recette iPhone du 09/12/2026 (cahier, d630-chronologie, Hermann) : « Terminologie pour un circuit : utiliser Tour, et non Passage ». [`passage` pour
  // les circuits — remplacé ; le cycle garde « passage ».]
  const tour = (count: number, at: number) => t().tour.replace("{current}", String(at)).replace("{count}", String(count));
  const enterCycle = (leaf: LeafSpec | undefined) => {
    const cycle = leaf?.context?.cycle ?? null;
    const next = cycle === null ? null : `${cycle.id}#${cycle.repetition}`;
    if (next === cycleKey) return;
    cycleKey = next;
    containerKey = null;
    if (cycle !== null) {
      const letter = letters.get(cycle.id);
      title(`${letter === undefined ? t().cycle : `${t().cycle} ${letter}`} · ${passage(cycle.count, cycle.repetition)}`, { kind: "CYCLE" });
    }
  };
  /** Modèle d'origine du Circuit d'une étape (Format conteneur), `null` pour un Circuit standard ou hors Circuit. */
  const modelOf = (circuitId: string | undefined): FormatModelKey | null => (circuitId === undefined ? null : ((circuits.get(circuitId)?.originModel ?? null) as FormatModelKey | null));
  const formatTitle = (model: FormatModelKey, members: number, extra: readonly string[]) => [formatModelName(model, members), ...extra].join(" · ");

  const leafRow = (leaf: LeafSpec, toneOverride: ChronologyTone | null) => {
    const mutedLabel = MUTED_LABELS[leaf.kind];
    if (leaf.kind === "WINDOW_REST" || leaf.kind === "CLOSURE" || leaf.blockWeight === true) return;
    if (mutedLabel !== undefined) {
      row(mutedLabel(), "", leaf.kind === "STOP_POINT" ? null : leaf.plannedMs, false, true, leaf.kind === "INITIAL_COUNTDOWN" ? { kind: "COUNTDOWN" } : { kind: "MUTED" }, leaf);
      return;
    }
    if (leaf.kind !== "ACTIVITY") return;
    enterCycle(leaf);
    const circuit = leaf.context?.circuit ?? null;
    const model = modelOf(circuit?.id);
    const name = leaf.exerciseId === undefined ? "" : (plan.exercises[leaf.exerciseId]?.name ?? "");
    const estimated = leaf.contribution === "estimated";
    const card = circuit === null ? undefined : nested.get(circuit.id);
    const cardPass = card === undefined ? null : passOf(leaf.key, card.outer.id);
    if (card !== undefined && cardPass !== null && toneOverride === null) {
      // Carte de format dans un circuit groupé : rangée dans le passage du circuit qui l'entoure, aux couleurs de son format.
      const next = `${card.outer.id}#${cardPass}`;
      if (next !== containerKey) {
        containerKey = next;
        occurrenceKey = null;
        const letter = letters.get(card.outer.id);
        const named = card.outer.name?.trim() || (letter === undefined ? t().circuit : `${t().circuit} ${letter}`);
        title(`${named} · ${tour(card.outer.repeatCount, cardPass)}`, { kind: "CIRCUIT" });
      }
      const seriesLabel = (leaf.seriesCount ?? 1) > 1 && leaf.series != null ? ` · S${leaf.series}` : "";
      row(`${name}${sideSuffix(leaf)}`, `${seriesLabel} · ${targetText(leaf)}`, leaf.plannedMs, estimated, false, card.model !== null ? { kind: "FORMAT", model: card.model } : { kind: "EXERCISE" }, leaf);
      return;
    }
    if (circuit !== null && toneOverride === null) {
      const next = model !== null ? `format:${circuit.id}` : `${circuit.id}#${circuit.tour}`;
      if (next !== containerKey) {
        containerKey = next;
        occurrenceKey = null;
        const own = circuits.get(circuit.id);
        if (model !== null) {
          title(own?.name?.trim() || formatTitle(model, own?.exercises.length ?? 0, [t().rounds.replace("{count}", String(circuit.count))]), { kind: "FORMAT", model });
        } else {
          const letter = letters.get(circuit.id);
          const named = own?.name?.trim() || (letter === undefined ? t().circuit : `${t().circuit} ${letter}`);
          title(`${named} · ${tour(circuit.count, circuit.tour)}`, { kind: "CIRCUIT" });
        }
      }
      const seriesLabel = (leaf.seriesCount ?? 1) > 1 && leaf.series != null ? ` · S${leaf.series}` : "";
      row(`${name}${sideSuffix(leaf)}`, `${seriesLabel} · ${targetText(leaf)}`, leaf.plannedMs, estimated, false, model !== null ? { kind: "FORMAT", model } : { kind: "EXERCISE" }, leaf);
      return;
    }
    if (circuit === null && toneOverride === null) containerKey = null;
    const tone = toneOverride ?? { kind: "EXERCISE" as const };
    if ((leaf.seriesCount ?? 1) > 1 && toneOverride === null) {
      if (leaf.occurrenceKey !== occurrenceKey) {
        occurrenceKey = leaf.occurrenceKey ?? null;
        title(`${name} · ${t().series.replace("{count}", String(leaf.seriesCount))}`, { kind: "MUTED" });
      }
      row(`S${leaf.series ?? 1}${sideSuffix(leaf)}`, ` · ${targetText(leaf)}`, leaf.plannedMs, estimated, false, tone, leaf);
      return;
    }
    occurrenceKey = leaf.occurrenceKey ?? null;
    row(`${name}${sideSuffix(leaf)}`, ` · ${targetText(leaf)}`, leaf.plannedMs, estimated, false, tone, leaf);
  };

  const scope = (spec: Extract<ChildSpec, { type: "SCOPE" }>["scope"]) => {
    const config = spec.config as { readonly format: string };
    const first = leavesOf((config as { readonly items?: readonly ChildSpec[] }).items ?? [])[0];
    enterCycle(first);
    containerKey = null;
    occurrenceKey = null;
    switch (config.format) {
      case "EMOM": {
        const emom = config as EmomScopeConfig;
        const tone: ChronologyTone = { kind: "FORMAT", model: "EMOM" };
        const windows = emom.windows.map((window) => leavesOf(emom.items.slice(window.start, window.end)));
        const members = new Set(windows.flat().flatMap((leaf) => (leaf.kind === "ACTIVITY" && leaf.exerciseId !== undefined ? [leaf.exerciseId] : []))).size;
        const extra = [t().intervals.replace("{count}", String(emom.windows.length)), ...(members > 1 ? [t().movementsEach.replace("{count}", String(members))] : [])];
        title(formatTitle("EMOM", members, extra), tone);
        emom.windows.forEach((window, position) => {
          const rest = windows[position]!.find((leaf) => leaf.kind === "WINDOW_REST");
          row(`I${window.number}`, ` · ${movementsText(plan, windows[position]!)}`, rest?.plannedMs ?? window.ms ?? emom.windowMs, false, false, tone);
        });
        return;
      }
      case "AMRAP": {
        const amrap = config as AmrapScopeConfig;
        const tone: ChronologyTone = { kind: "FORMAT", model: "AMRAP" };
        const members = new Set([...amrap.buyIn, ...amrap.loop.map((item) => item.leaf)].flatMap((leaf) => (leaf.exerciseId === undefined ? [] : [leaf.exerciseId]))).size;
        title(formatTitle("AMRAP", members, [formatPrimeDuration(amrap.blockMs / MS), ...(amrap.blocks > 1 ? [t().block.replace("{current}", String(amrap.block)).replace("{count}", String(amrap.blocks))] : [])]), tone);
        const buyIn = amrap.buyIn.filter((leaf) => leaf.kind === "ACTIVITY");
        const buyInKnown = buyIn.every((leaf) => leaf.plannedMs !== null);
        const buyInMs = buyIn.reduce((sum, leaf) => sum + (leaf.plannedMs ?? 0), 0);
        if (buyIn.length > 0) {
          row(t().buyIn, ` · ${movementsText(plan, buyIn)}`, buyInKnown ? buyInMs : null, buyIn.some((leaf) => leaf.contribution === "estimated"), false, { kind: "FORMAT", model: "AMRAP", light: true });
        }
        const loop = amrap.loop
          .filter((item) => item.leaf.kind === "ACTIVITY")
          .map((item) => {
            const text = movementsText(plan, [item.leaf]);
            return item.increment === 0 ? text : `${text} (${item.increment > 0 ? "+" : "−"}${Math.abs(item.increment)}${t().perRound})`;
          });
        row(t().roundsLead, loop.length > 0 ? ` · ${loop.join(" · ")}` : "", buyIn.length > 0 && buyInKnown ? Math.max(0, amrap.blockMs - buyInMs) : buyIn.length > 0 ? null : amrap.blockMs, false, false, tone);
        return;
      }
      case "FOR_TIME": {
        const forTime = config as ForTimeScopeConfig;
        const model = (modelOf(forTime.elementKind === "CIRCUIT" ? forTime.elementId : undefined) ?? "FOR_TIME") as FormatModelKey;
        const tone: ChronologyTone = { kind: "FORMAT", model };
        const leaves = leavesOf(forTime.items);
        const members = new Set(leaves.flatMap((leaf) => (leaf.exerciseId === undefined ? [] : [leaf.exerciseId]))).size;
        title(formatTitle(model, members, forTime.capMs === null ? [t().noLimit] : [formatPrimeDuration(forTime.capMs / MS)]), tone);
        leaves.forEach((leaf) => leafRow(leaf, tone));
        return;
      }
      case "DEATH_BY": {
        const deathBy = config as DeathByScopeConfig;
        const tone: ChronologyTone = { kind: "FORMAT", model: "DEATH_BY" };
        const members = new Set(deathBy.slots.flatMap((slot) => slot.members.map((member) => member.exerciseId))).size;
        title(formatTitle("DEATH_BY", members, [t().untilFailure]), tone);
        deathBy.slots.forEach((slot) => {
          const leaves = slot.members.flatMap((member) => member.leaves);
          row(t().eachInterval, ` · ${movementsText(plan, leaves)}`, slot.windowMs, false, false, tone);
        });
        return;
      }
      default:
        leavesOf((config as { readonly items?: readonly ChildSpec[] }).items ?? []).forEach((leaf) => leafRow(leaf, null));
    }
  };

  for (const child of plan.items) {
    if (child.type === "SCOPE") scope(child.scope);
    else leafRow(child.leaf, null);
  }
  return items;
}
