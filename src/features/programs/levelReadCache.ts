import type { LevelScheduleSegment } from "@/domain/planning/Routine";
import type { LevelNatureChange } from "@/domain/planning/routineLevels";
import type {
  LevelEvent,
  PlanningTracked,
  RoutineLevelRepository,
  RoutineLevelsSnapshot,
  RoutineLevelState,
  StoredLevelPassage,
  TrackedParameter,
} from "@/domain/planning/RoutineLevelRepository";
import type { RoutineLevel } from "@/domain/planning/routineLevels";
import type { Routine } from "@/domain/planning/Routine";
import type { RoutineRepository } from "@/domain/planning/RoutineRepository";
import type { CalendarVersion } from "@/domain/programs/ProgramStructure";
import type { Program } from "@/domain/programs/Program";
import type { ProgramRepository } from "@/domain/programs/ProgramRepository";
import type { ProgramWriteScope } from "@/domain/programs/ProgramTransaction";

/**
 * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 : « Une donnée déjà lue dans le même chargement […] est
 * transmise aux fonctions suivantes, jamais relue ») : dépôt des paliers d'un seul calcul (brouillon, enregistrement ou état enregistré
 * de la modale du programme). L'état des paliers et les paliers des exécutions de chaque routine sont lus une fois ; toute écriture passée
 * par ce dépôt oublie ce qu'elle peut changer, la lecture suivante relit la base. Choix technique (classe D) : aucun comportement modifié.
 */
export class CachedLevelRepository implements RoutineLevelRepository {
  private readonly states = new Map<string, Promise<RoutineLevelState>>();
  private readonly executionLevelsOf = new Map<string, Promise<ReadonlyMap<string, string>>>();
  readonly snapshot?: (routineIds: readonly string[]) => Promise<RoutineLevelsSnapshot>;
  readonly restore?: (snapshot: RoutineLevelsSnapshot) => Promise<void>;

  constructor(
    private readonly inner: RoutineLevelRepository,
    /**
     * Appelé au retour à un instantané des paliers. Les autres écritures des paliers ne touchent que les tables des paliers, qu'aucune
     * lecture des routines ni du programme ne lit.
     */
    private readonly onWrite: () => void = () => undefined,
  ) {
    if (inner.snapshot !== undefined) this.snapshot = (routineIds) => inner.snapshot!(routineIds);
    if (inner.restore !== undefined)
      this.restore = async (snapshot) => {
        this.forgetAll();
        this.onWrite();
        await inner.restore!(snapshot);
        this.forgetAll();
        this.onWrite();
      };
  }

  /** Lecture groupée des routines pas encore lues (`loadMany`, `executionLevelsMany`) ; sans lecture groupée : rien d'avance. */
  async prefetch(routineIds: readonly string[]): Promise<void> {
    const missing = [...new Set(routineIds)].filter((id) => !this.states.has(id));
    const work: Promise<unknown>[] = [];
    if (missing.length > 0 && this.inner.loadMany !== undefined) {
      const many = this.inner.loadMany(missing);
      for (const id of missing) this.remember(this.states, id, many.then((map) => map.get(id) ?? emptyState()));
      work.push(many);
    }
    const missingExecutions = [...new Set(routineIds)].filter((id) => !this.executionLevelsOf.has(id));
    if (missingExecutions.length > 0 && this.inner.executionLevelsMany !== undefined) {
      const many = this.inner.executionLevelsMany(missingExecutions);
      for (const id of missingExecutions) this.remember(this.executionLevelsOf, id, many.then((map) => map.get(id) ?? new Map<string, string>()));
      work.push(many);
    }
    await Promise.all(work);
  }

  /** Lecture mémorisée ; un échec n'est pas gardé. */
  private remember<T>(cache: Map<string, Promise<T>>, key: string, read: Promise<T>): Promise<T> {
    cache.set(key, read);
    read.catch(() => {
      if (cache.get(key) === read) cache.delete(key);
    });
    return read;
  }

  private forget(routineId: string): void {
    this.states.delete(routineId);
  }

  /** Écriture hors de ce dépôt (suppression d'une routine, paliers supprimés en cascade) : tout est relu. */
  forgetAll(): void {
    this.states.clear();
    this.executionLevelsOf.clear();
  }

  load(routineId: string): Promise<RoutineLevelState> {
    return this.states.get(routineId) ?? this.remember(this.states, routineId, this.inner.load(routineId));
  }

  executionLevels(routineId: string): Promise<ReadonlyMap<string, string>> {
    return this.executionLevelsOf.get(routineId) ?? this.remember(this.executionLevelsOf, routineId, this.inner.executionLevels(routineId));
  }

  routinesWithLevels(): Promise<readonly string[]> {
    return this.inner.routinesWithLevels();
  }

  async clearVanishedPhases(routineIds: readonly string[], phaseIds: readonly string[]): Promise<number> {
    for (const id of routineIds) this.forget(id);
    return this.inner.clearVanishedPhases(routineIds, phaseIds);
  }

  schedule(routineId: string): Promise<readonly LevelScheduleSegment[]> {
    return this.inner.schedule(routineId);
  }

  setSchedule(routineId: string, segments: readonly LevelScheduleSegment[]): Promise<void> {
    return this.inner.setSchedule(routineId, segments);
  }

  async saveMatrix(
    routineId: string,
    matrix: {
      readonly levels: readonly RoutineLevel[];
      readonly parameters: readonly TrackedParameter[];
      readonly values: ReadonlyMap<string, ReadonlyMap<string, unknown>>;
      readonly planningTracked?: PlanningTracked;
    },
    createdAt: string,
  ): Promise<void> {
    this.forget(routineId);
    await this.inner.saveMatrix(routineId, matrix, createdAt);
    this.forget(routineId);
  }

  async setNature(routineId: string, change: LevelNatureChange): Promise<void> {
    this.forget(routineId);
    await this.inner.setNature(routineId, change);
    this.forget(routineId);
  }

  async recordPassages(routineId: string, passages: readonly StoredLevelPassage[]): Promise<void> {
    this.forget(routineId);
    await this.inner.recordPassages(routineId, passages);
    this.forget(routineId);
  }

  async recordEvent(event: LevelEvent): Promise<void> {
    await this.inner.recordEvent(event);
  }

  events(routineId: string): Promise<readonly LevelEvent[]> {
    return this.inner.events(routineId);
  }

  async setExecutionLevel(executionId: string, levelId: string | null): Promise<void> {
    this.executionLevelsOf.clear();
    await this.inner.setExecutionLevel(executionId, levelId);
    this.executionLevelsOf.clear();
  }

  occurrenceLevel(routineId: string, occurrenceKey: string): Promise<string | null> {
    return this.inner.occurrenceLevel(routineId, occurrenceKey);
  }

  async setOccurrenceLevel(routineId: string, occurrenceKey: string, levelId: string): Promise<void> {
    await this.inner.setOccurrenceLevel(routineId, occurrenceKey, levelId);
  }
}

/**
 * Performance des listes (règle permanente, décision de Hermann du 27/12/2026 ; audit F01 : « cibler d'abord les lectures répétées » du
 * brouillon) : portée d'écriture d'un calcul du programme (brouillon ou enregistrement) dont les lectures répétées — routine, liste des
 * routines, programme et versions de son calendrier — sont lues une fois. Toute écriture d'une routine ou du programme oublie ces
 * lectures (une routine porte les jours de repos du calendrier de son programme) : la lecture suivante relit la transaction. Paliers : cache
 * propre (`CachedLevelRepository`), oublié aussi quand une suppression peut les effacer en cascade. Choix technique (classe D).
 */
export function cachedWriteScope(raw: ProgramWriteScope): ProgramWriteScope & { readonly levels?: CachedLevelRepository } {
  const routineOf = new Map<string, Promise<Routine | null>>();
  let routineList: Promise<readonly Routine[]> | null = null;
  const programOf = new Map<string, Promise<Program | null>>();
  const versionsOf = new Map<string, Promise<readonly CalendarVersion[]>>();
  let levels: CachedLevelRepository | undefined;
  const forgetReads = () => {
    routineOf.clear();
    routineList = null;
    programOf.clear();
    versionsOf.clear();
  };
  const forgetAll = () => {
    forgetReads();
    levels?.forgetAll();
  };
  const memo = <T>(cache: Map<string, Promise<T>>, key: string, read: () => Promise<T>): Promise<T> => {
    const known = cache.get(key);
    if (known !== undefined) return known;
    const value = read();
    cache.set(key, value);
    value.catch(() => {
      if (cache.get(key) === value) cache.delete(key);
    });
    return value;
  };
  // `cascade` : l'écriture peut supprimer des paliers en cascade (suppression d'une routine ou du programme) — paliers relus aussi.
  const write = async <T>(work: () => Promise<T>, cascade = false): Promise<T> => {
    const forget = cascade ? forgetAll : forgetReads;
    forget();
    try {
      return await work();
    } finally {
      forget();
    }
  };
  const inner = raw.routines;
  const routines: RoutineRepository = {
    list: () => {
      if (routineList === null) {
        const value = inner.list();
        routineList = value;
        value.catch(() => {
          if (routineList === value) routineList = null;
        });
      }
      return routineList;
    },
    get: (routineId) => memo(routineOf, routineId, () => inner.get(routineId)),
    save: (routine) => write(() => inner.save(routine)),
    delete: (routineId) => write(() => inner.delete(routineId), true),
    addExclusion: (routineId, occurrenceKey, at) => write(() => inner.addExclusion(routineId, occurrenceKey, at)),
  };
  const READS = new Set<string | symbol>([
    "list",
    "calendarVersionsFor",
    "editFingerprint",
    "executionCount",
    "executionFeedbacks",
    "executionFeedbacksFor",
    "painConsentAt",
    "planView",
    "painReadingCount",
  ]);
  const base = raw.programs;
  const programs = new Proxy(base, {
    get(target, property, receiver) {
      const value: unknown = Reflect.get(target, property, receiver);
      if (typeof value !== "function") return value;
      const call = (...args: unknown[]) => (value as (...a: unknown[]) => unknown).apply(target, args);
      if (property === "get") return (programId: string) => memo(programOf, programId, () => target.get(programId));
      if (property === "calendarVersions") return (programId: string) => memo(versionsOf, programId, () => target.calendarVersions(programId));
      if (READS.has(property)) return call;
      return (...args: unknown[]) => write(async () => call(...args), property === "delete");
    },
  }) as ProgramRepository;
  levels = raw.levels === undefined ? undefined : new CachedLevelRepository(raw.levels, forgetReads);
  return { programs, routines, ...(levels === undefined ? {} : { levels }) };
}

function emptyState(): RoutineLevelState {
  return { levels: [], natures: [], parameters: [], values: new Map(), passages: [] };
}

/** Lecture faite une fois pour un calcul (historique des exécutions, séance de référence…). */
export function once<T>(read: () => Promise<T>): () => Promise<T> {
  let value: Promise<T> | null = null;
  return () => {
    if (value === null) {
      value = read();
      value.catch(() => {
        value = null;
      });
    }
    return value;
  };
}

/** Lecture mémorisée par clé pour un calcul. */
export function onceBy<K, T>(read: (key: K) => Promise<T>): (key: K) => Promise<T> {
  const values = new Map<K, Promise<T>>();
  return (key) => {
    const known = values.get(key);
    if (known !== undefined) return known;
    const value = read(key);
    values.set(key, value);
    value.catch(() => {
      if (values.get(key) === value) values.delete(key);
    });
    return value;
  };
}
