import { haversineMeters } from "./geo";

/**
 * Spike Distance / GPS (Issue #465, plan 7435604515 + delta R1 7435797225) — compteur de distance d'UNE étape (`clé#tentative`
 * d'une exécution), module pur.
 *
 * - Fenêtres de travail : le compteur ne compte que les points dont l'instant d'ACQUISITION est dans l'intervalle de travail
 *   ouvert (F3). Point acquis avant l'ouverture (pré-acquisition, compte à rebours), pendant une Pause ou dans un intervalle déjà
 *   fermé (point tardif) : rejeté. Chaque intervalle repart d'un nouvel ancrage : aucune liaison entre segments.
 * - Filtres (seuils = hypothèses de recette, réglables) : précision absente ou trop large, point trop vieux à réception,
 *   horodatage non croissant, vitesse implicite aberrante. Anti-dérive : un déplacement inférieur à
 *   max(pas minimal, facteur × (précision₁ + précision₂)) ne s'ajoute pas ; l'ancrage est conservé.
 * - Pertes : écart > `lossGapMs` entre deux points de qualité d'un intervalle → compteur incomplet, ancrage rompu (la corde n'est
 *   jamais comptée : aucune mesure fabriquée). Pas d'ancrage dans `anchorTimeoutMs` après l'ouverture → incomplet.
 * - Seules les coordonnées du dernier ancrage sont gardées en mémoire ; l'instantané de diagnostic n'en contient aucune.
 */
export type FilterSettings = {
  /** Précision horizontale maximale acceptée (m). */
  readonly maxAccuracyM: number;
  /** Âge maximal d'un point à réception (ms). */
  readonly maxAgeMs: number;
  /** Vitesse implicite maximale entre l'ancrage et le point (m/s). */
  readonly maxSpeedMps: number;
  /** Pas minimal ajouté (m). */
  readonly minStepM: number;
  /** Facteur appliqué à la somme des précisions pour le pas anti-dérive. */
  readonly jitterFactor: number;
  /** Délai maximal du premier point de qualité après l'ouverture d'un intervalle (ms). */
  readonly anchorTimeoutMs: number;
  /** Écart au-delà duquel deux points de qualité successifs signalent une perte (ms). */
  readonly lossGapMs: number;
  /** Âge maximal du dernier point de qualité pour juger l'atteinte fiable (ms). */
  readonly freshnessMs: number;
};

export const DEFAULT_FILTER_SETTINGS: FilterSettings = {
  maxAccuracyM: 20,
  maxAgeMs: 5000,
  maxSpeedMps: 12,
  minStepM: 3,
  jitterFactor: 0.5,
  anchorTimeoutMs: 10_000,
  lossGapMs: 10_000,
  freshnessMs: 3000,
};

/** Position reçue de la plateforme (transitoire). `atMs` : acquisition ; `receivedAtMs` : réception par l'application. */
export type GpsFix = {
  readonly atMs: number;
  readonly receivedAtMs: number;
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyM: number | null;
};

export type RejectReason = "ACCURACY" | "STALE" | "NON_MONOTONIC" | "OUT_OF_WINDOW" | "SPEED";
export type FixOutcome = "ANCHOR" | "COUNTED" | "BELOW_STEP" | RejectReason;
export type IncompleteReason = "NO_ANCHOR" | "LOSS" | "PERMISSION" | "REDUCED_ACCURACY" | "TRACKING_ERROR" | "RESTORED";

export type Crossing = { readonly objectiveM: number; readonly atMs: number; readonly receivedAtMs: number };

export type CounterSnapshot = {
  readonly meters: number;
  readonly complete: boolean;
  readonly incomplete: readonly IncompleteReason[];
  readonly intervals: number;
  readonly openInterval: boolean;
  readonly accepted: number;
  readonly belowStep: number;
  readonly rejected: Readonly<Record<RejectReason, number>>;
  readonly firstFixDelaysMs: readonly number[];
  readonly maxGapMs: number;
  readonly medianAccuracyM: number | null;
  readonly lastQualityAtMs: number | null;
  readonly crossing: Crossing | null;
};

type Anchor = { readonly atMs: number; readonly latitude: number; readonly longitude: number; readonly accuracyM: number };
type Interval = { readonly startMs: number; endMs: number | null; anchored: boolean; lastQualityAtMs: number | null };

const MAX_ACCURACY_SAMPLES = 2000;

export class DistanceCounter {
  private metersValue = 0;
  private readonly intervalsList: Interval[] = [];
  private anchor: Anchor | null = null;
  private lastSeenAtMs = Number.NEGATIVE_INFINITY;
  private readonly incompleteSet = new Set<IncompleteReason>();
  private acceptedCount = 0;
  private belowStepCount = 0;
  private readonly rejectedCounts: Record<RejectReason, number> = { ACCURACY: 0, STALE: 0, NON_MONOTONIC: 0, OUT_OF_WINDOW: 0, SPEED: 0 };
  private readonly firstFixDelays: number[] = [];
  private maxGap = 0;
  private readonly accuracies: number[] = [];
  private crossingValue: Crossing | null = null;

  constructor(
    private readonly settings: FilterSettings = DEFAULT_FILTER_SETTINGS,
    private readonly objectiveM: number | null = null,
  ) {}

  get meters(): number {
    return this.metersValue;
  }

  get complete(): boolean {
    return this.incompleteSet.size === 0;
  }

  /** Ouvre un intervalle de travail (ouverture de l'étape, reprise après Pause). Sans effet si un intervalle est déjà ouvert. */
  openInterval(atMs: number): void {
    const current = this.current();
    if (current !== null) return;
    this.intervalsList.push({ startMs: atMs, endMs: null, anchored: false, lastQualityAtMs: null });
    this.anchor = null;
  }

  /** Ferme l'intervalle ouvert (Pause, fin d'étape, perte d'éligibilité) ; contrôle ancrage et perte finale. */
  closeInterval(atMs: number): void {
    const current = this.current();
    if (current === null) return;
    current.endMs = Math.max(atMs, current.startMs);
    const since = current.lastQualityAtMs ?? current.startMs;
    const tail = current.endMs - since;
    if (!current.anchored && current.endMs - current.startMs > this.settings.anchorTimeoutMs) this.incompleteSet.add("NO_ANCHOR");
    else if (current.anchored && tail > this.settings.lossGapMs) this.incompleteSet.add("LOSS");
    if (current.anchored) this.maxGap = Math.max(this.maxGap, tail);
    this.anchor = null;
  }

  markIncomplete(reason: IncompleteReason): void {
    this.incompleteSet.add(reason);
  }

  /** Traite UN point (les lots sont triés par l'appelant, `processBatch`). */
  addFix(fix: GpsFix): FixOutcome {
    const { settings } = this;
    if (fix.atMs <= this.lastSeenAtMs) return this.reject("NON_MONOTONIC");
    this.lastSeenAtMs = fix.atMs;
    const current = this.current();
    if (current === null || fix.atMs < current.startMs) return this.reject("OUT_OF_WINDOW");
    if (fix.receivedAtMs - fix.atMs > settings.maxAgeMs) return this.reject("STALE");
    if (fix.accuracyM === null || !Number.isFinite(fix.accuracyM) || fix.accuracyM > settings.maxAccuracyM) return this.reject("ACCURACY");

    // Point de qualité : contrôle des écarts (ancrage tardif, perte).
    const previous = current.lastQualityAtMs;
    const gap = fix.atMs - (previous ?? current.startMs);
    if (previous === null) {
      if (gap > settings.anchorTimeoutMs) this.incompleteSet.add("NO_ANCHOR");
    } else {
      this.maxGap = Math.max(this.maxGap, gap);
      if (gap > settings.lossGapMs) {
        this.incompleteSet.add("LOSS");
        this.anchor = null;
      }
    }
    current.lastQualityAtMs = fix.atMs;
    this.sampleAccuracy(fix.accuracyM);

    const anchor = this.anchor;
    if (anchor === null) {
      if (!current.anchored) this.firstFixDelays.push(fix.atMs - current.startMs);
      current.anchored = true;
      this.anchor = { atMs: fix.atMs, latitude: fix.latitude, longitude: fix.longitude, accuracyM: fix.accuracyM };
      this.acceptedCount += 1;
      return "ANCHOR";
    }
    const step = haversineMeters(anchor.latitude, anchor.longitude, fix.latitude, fix.longitude);
    const dtMs = fix.atMs - anchor.atMs;
    if (dtMs > 0 && (step / dtMs) * 1000 > settings.maxSpeedMps) return this.reject("SPEED");
    const threshold = Math.max(settings.minStepM, settings.jitterFactor * (anchor.accuracyM + fix.accuracyM));
    if (step < threshold) {
      this.belowStepCount += 1;
      return "BELOW_STEP";
    }
    const before = this.metersValue;
    this.metersValue = before + step;
    this.anchor = { atMs: fix.atMs, latitude: fix.latitude, longitude: fix.longitude, accuracyM: fix.accuracyM };
    this.acceptedCount += 1;
    const objective = this.objectiveM;
    if (objective !== null && this.crossingValue === null && before < objective && this.metersValue >= objective) {
      // Franchissement interpolé sur le segment (instant d'acquisition), réception distincte.
      const ratio = (objective - before) / step;
      this.crossingValue = { objectiveM: objective, atMs: Math.round(anchor.atMs + ratio * dtMs), receivedAtMs: fix.receivedAtMs };
    }
    return "COUNTED";
  }

  /**
   * Atteinte FIABLE de l'objectif à l'instant `nowMs` : objectif franchi, compteur complet, intervalle ouvert, dernier point de
   * qualité acquis depuis au plus `freshnessMs`.
   */
  reliablyReached(nowMs: number): boolean {
    const current = this.current();
    if (this.objectiveM === null || current === null || !this.complete) return false;
    if (this.metersValue < this.objectiveM || current.lastQualityAtMs === null) return false;
    return nowMs - current.lastQualityAtMs <= this.settings.freshnessMs;
  }

  snapshot(): CounterSnapshot {
    const current = this.current();
    const sorted = [...this.accuracies].sort((a, b) => a - b);
    const median = sorted.length === 0 ? null : sorted[Math.floor(sorted.length / 2)]!;
    return {
      meters: this.metersValue,
      complete: this.complete,
      incomplete: [...this.incompleteSet],
      intervals: this.intervalsList.length,
      openInterval: current !== null,
      accepted: this.acceptedCount,
      belowStep: this.belowStepCount,
      rejected: { ...this.rejectedCounts },
      firstFixDelaysMs: [...this.firstFixDelays],
      maxGapMs: this.maxGap,
      medianAccuracyM: median,
      lastQualityAtMs: current?.lastQualityAtMs ?? this.intervalsList[this.intervalsList.length - 1]?.lastQualityAtMs ?? null,
      crossing: this.crossingValue,
    };
  }

  private current(): Interval | null {
    const last = this.intervalsList[this.intervalsList.length - 1];
    return last !== undefined && last.endMs === null ? last : null;
  }

  private reject(reason: RejectReason): RejectReason {
    this.rejectedCounts[reason] += 1;
    return reason;
  }

  private sampleAccuracy(accuracy: number): void {
    if (this.accuracies.length < MAX_ACCURACY_SAMPLES) this.accuracies.push(accuracy);
  }
}

/** Ordre chronologique d'acquisition d'un lot (la plateforme peut livrer des lots différés ou désordonnés). */
export function sortBatch(fixes: readonly GpsFix[]): readonly GpsFix[] {
  return [...fixes].sort((a, b) => a.atMs - b.atMs);
}
