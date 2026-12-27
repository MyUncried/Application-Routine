import { validateMovement, type Movement } from "@/domain/activities/Movement";
import { markMovementCreated } from "@/features/activities/newMovementMarks";
import {
  DuplicateMovementNameError,
  type DeleteMovementOutcome,
  type MovementFamilyOutcome,
  type MovementPriorMemberships,
  type MovementRepository,
} from "@/domain/activities/MovementRepository";
import { decideMovementSave, movementContentOf, type MovementSaveDecision } from "@/domain/activities/movementSave";
import { movementLevelPosition, type MovementLevelPosition } from "@/domain/activities/movementSuggestion";
import { ReadUntilWrite } from "@/shared/utils/writeVersion";

/**
 * PRE-8 (story B.1, CE-MVT-01, DSF Mouvements §3) — services du Mouvement autonome, depuis le
 * Catalogue des Mouvements. Aucun Exercice ni Séance n'est créé ; un Mouvement peut exister sans
 * Exercice.
 *
 * - **Création indépendante** : sans groupe (pastille « Niveau »), nom disponible (C01).
 * - **Variante** : explicitement choisie, plus facile (avant l'origine) ou plus difficile (après),
 *   dans une seule transaction ; le groupe naît au deuxième membre ; aucune seconde
 *   confirmation de correction.
 * - **Sauvegarde C03 depuis le Catalogue** : aucun Exercice n'est l'objet édité ; tous les
 *   Exercices liés (définitions du Catalogue et Exercices de Séance) sont comptés une fois
 *   chacun ; les exécutions sont vérifiées par identité (0 tant que le moteur T04 n'existe pas).
 * - **Créer un nouveau mouvement** : l'original et ses Exercices restent inchangés ; la nouvelle
 *   entrée est indépendante, sans rattachement automatique à la famille (Q10 de v7).
 *
 * Le rang d'un membre est dérivé de l'ordre de sa famille (`movementLevelPosition`), jamais de sa
 * place dans une vue filtrée. PRE-8, recette A/B du 27/10 (b8-3) : le rang AFFICHÉ d'un membre actif
 * est recalculé sur les seuls membres actifs (archiver un niveau renumérote les autres) ; un membre
 * archivé garde son rang dans la famille complète. L'ordre des piles suit toujours la famille
 * complète (`familyPosition`).
 */

/** Un Mouvement du Catalogue avec sa position de Niveau et son nombre d'Exercices liés. */
export type MovementCatalogueEntry = {
  readonly movement: Movement;
  /** Rang affiché (b8-3) ; `null` : Mouvement indépendant (pastille « Niveau »). */
  readonly level: MovementLevelPosition | null;
  /** Position dans la famille complète, archivés compris (ordre des piles) ; absente : `level`. */
  readonly familyPosition?: MovementLevelPosition | null;
  /** Exercices liés, chacun une fois (définitions du Catalogue et Exercices de Séance). */
  readonly exerciseCount: number;
  /** PRE-8 (B.8) : Mouvement archivé ; il garde sa famille et sa position (Q5). */
  readonly archived: boolean;
};

/** Famille de Niveaux (pile) ou Mouvement indépendant : membres dans l'ordre de la famille. */
export type MovementFamily = {
  /** Identifiant du groupe, ou du Mouvement pour une entrée indépendante. */
  readonly key: string;
  readonly members: readonly MovementCatalogueEntry[];
};

export type MovementWriteResult =
  | { readonly status: "SAVED"; readonly movement: Movement }
  | { readonly status: "DUPLICATE_NAME" }
  | { readonly status: "INVALID" }
  | { readonly status: "NOT_FOUND" }
  /** A-2 (11/11/2026) : Mouvement importé d’une Bibliothèque, ni modifiable ni duplicable ; rien n’est écrit. */
  | { readonly status: "PROTECTED" };

export type MovementSaveAssessment =
  | { readonly status: "ASSESSED"; readonly decision: MovementSaveDecision; readonly executionCount: number }
  | { readonly status: "NOT_FOUND" };

/**
 * PRE-8 (B.8, Q8) : issue d'une action de cycle de vie depuis le Catalogue. `REFERENCED` : refus,
 * rien n'est écrit ; `exerciseCount` alimente le message « utilisé par N exercices ».
 * `STALE` : l'état a changé entre-temps (déjà archivé, déjà restauré, introuvable) ; la liste est relue.
 */
export type MovementLifecycleResult =
  | { readonly status: "DONE" }
  | { readonly status: "REFERENCED"; readonly exerciseCount: number }
  | { readonly status: "STALE" }
  /** Décision de Hermann du 13/11/2026 : un Mouvement importé ne se supprime pas ; rien n’est écrit. */
  | { readonly status: "PROTECTED" };

/** Difficulté choisie pour une variante (DSF « Variante et niveau »). */
export type VariantDifficulty = "EASIER" | "HARDER";

/** Exécutions enregistrées d'un Mouvement, par identité : aucune avant le moteur T04. */
export type MovementExecutionCounter = (movementId: string) => Promise<number>;

const NO_EXECUTIONS: MovementExecutionCounter = async () => 0;

/**
 * A-2 (11/11/2026) : vrai si le Mouvement est rattaché à une fiche importée (registre des
 * catalogues). Par défaut, aucun Mouvement n’est importé (doublures et tests antérieurs).
 */
export type ImportedMovementCheck = (movementId: string) => Promise<boolean>;

const NOTHING_IMPORTED: ImportedMovementCheck = async () => false;

/** Lectures du Catalogue gardées jusqu'à la prochaine écriture, par repository (27/12/2026). */
const entriesCache = new WeakMap<MovementRepository, ReadUntilWrite<readonly MovementCatalogueEntry[]>>();

export class MovementCatalogueService {
  constructor(
    private readonly movements: MovementRepository,
    private readonly countExecutions: MovementExecutionCounter = NO_EXECUTIONS,
    private readonly importedCheck: ImportedMovementCheck = NOTHING_IMPORTED,
  ) {}

  /**
   * A-2 : Mouvement importé d’une Bibliothèque (lecture seule, ni copie ni duplication). Les
   * paramètres des Exercices qui l’utilisent restent modifiables (BIB-08).
   */
  isImported(movementId: string): Promise<boolean> {
    return this.importedCheck(movementId);
  }

  /** Mouvement par identifiant (fiche), `null` s'il est inconnu. */
  findMovement(movementId: string): Promise<Movement | null> {
    return this.movements.findById(movementId);
  }

  /**
   * Exercices liés au Mouvement, chacun une fois, sans multiplier séries, tours ni planifications.
   * [PRE-9 A.3 du 04/11/2026 : occurrences de Séance seulement ; les anciennes définitions du
   * Catalogue sont supprimées par la migration 021.]
   */
  async countLinkedExercises(movementId: string): Promise<number> {
    return this.movements.countOccurrences(movementId);
  }

  /**
   * Tous les Mouvements, Mouvements sans Exercice compris, avec rang dérivé et Exercices liés.
   *
   * Règle « Performance des listes » (Hermann, 27/12/2026, règles 4 et 7) : lecture gardée jusqu'à la prochaine écriture en
   * base (`ReadUntilWrite`, par repository : la liste, la grille, la zone de contexte, les sélections et les Bibliothèques
   * partagent la même lecture) ; les trois lectures indépendantes partent ensemble. [Lecture complète à chaque appel, trois
   * lectures en série — remplacé. Choix technique, classe D.]
   */
  listEntries(): Promise<readonly MovementCatalogueEntry[]> {
    let cache = entriesCache.get(this.movements);
    if (cache === undefined) {
      cache = new ReadUntilWrite<readonly MovementCatalogueEntry[]>();
      entriesCache.set(this.movements, cache);
    }
    return cache.get(() => this.readEntries());
  }

  /**
   * Décision de Hermann du 27/12/2026 (« Veux-tu que, lorsque le catalogue des Mouvements est déjà en mémoire, la liste
   * s'affiche immédiatement sans écran vide, sans roue de chargement et sans fondu d'arrivée ? » — « Oui ») : entrées déjà lues
   * par `listEntries` et toujours valables (aucune écriture depuis), sans attente ; `undefined` sinon (lecture à faire, en
   * cours ou en échec).
   */
  cachedEntries(): readonly MovementCatalogueEntry[] | undefined {
    return entriesCache.get(this.movements)?.peek();
  }

  private async readEntries(): Promise<readonly MovementCatalogueEntry[]> {
    // Recette iPhone du 19/11/2026 : Exercices liés comptés en une lecture (une requête par Mouvement auparavant).
    const [all, archivedIds, occurrences] = await Promise.all([
      this.movements.search(""),
      this.movements.listArchivedIds(),
      this.movements.countAllOccurrences ? this.movements.countAllOccurrences() : Promise.resolve(null),
    ]);
    // Recette iPhone du 04/12/2026 (remarque q, Hermann : « Affichage du catalogue des mouvements : 0,5 à 1 s d'écran blanc ») :
    // membres de chaque famille tirés de la lecture complète ci-dessus, dans l'ordre de `listGroup` (rang croissant, puis
    // identifiant). [Une lecture `listGroup` par famille, chacune suivie de ses lectures de détail — remplacé : choix technique.]
    const groups = familyMembersOf(all);
    const entries: MovementCatalogueEntry[] = [];
    for (const movement of all) {
      let level: MovementLevelPosition | null = null;
      let familyPosition: MovementLevelPosition | null = null;
      const archived = archivedIds.has(movement.id);
      if (movement.levelGroup !== null) {
        const members = groups.get(movement.levelGroup.groupId) ?? [movement];
        familyPosition = movementLevelPosition(movement, members);
        level = archived
          ? familyPosition
          : movementLevelPosition(
              movement,
              members.filter((member) => !archivedIds.has(member.id)),
            );
      }
      entries.push({
        movement,
        level,
        familyPosition,
        exerciseCount: occurrences ? occurrences.get(movement.id) ?? 0 : await this.countLinkedExercises(movement.id),
        archived,
      });
    }
    return entries;
  }

  /**
   * Familles du Catalogue : un groupe d'au moins deux membres forme une pile (membres dans
   * l'ordre de la famille, rang croissant) ; un Mouvement indépendant, ou seul dans son groupe,
   * forme une entrée simple. Ordre des familles : celui du repository (nom normalisé) de leur
   * premier membre rencontré.
   */
  async listFamilies(): Promise<readonly MovementFamily[]> {
    return groupFamilies(await this.listEntries());
  }

  /**
   * Recette A/B (B08, MFN-05, D-445) : réordonne une famille depuis une pile déployée
   * (`orderedIds` : tous ses membres, rang croissant, archivés compris) par
   * `MovementRepository.reorder` (permutation exacte, transaction exclusive). Identités, contenus,
   * Exercices et résultats historiques inchangés ; seuls les rangs dérivés changent.
   */
  async reorderFamily(groupId: string, orderedIds: readonly string[]): Promise<boolean> {
    return (await this.movements.reorder(groupId, orderedIds)).status === "OK";
  }

  /**
   * PRE-8, familles de niveaux (règles A et C du 28/10/2026) : pose un Mouvement juste au-dessus
   * (niveau supérieur) ou en dessous de l'ancre — réordonnancement dans sa famille, entrée dans une
   * famille, ou création d'une famille avec un Mouvement sans famille. Appliqué immédiatement (E1).
   */
  placeInFamily(movementId: string, anchorId: string, side: "ABOVE" | "BELOW"): Promise<MovementFamilyOutcome> {
    return this.movements.placeInFamily(movementId, anchorId, side);
  }

  /** Membres d'un groupe de niveaux, dans l'ordre (archivés compris). */
  listFamilyMembers(groupId: string): Promise<readonly Movement[]> {
    return this.movements.listGroup(groupId);
  }

  /**
   * Familles des fiches importées (11/11/2026) : écrit l'ordre complet d'un groupe, Mouvements entrants
   * compris (`MovementRepository.setFamilyOrder`). Réservé au chargement des Bibliothèques.
   */
  async setFamilyOrder(groupId: string, orderedIds: readonly string[]): Promise<boolean> {
    return (await this.movements.setFamilyOrder(groupId, orderedIds)).status === "OK";
  }

  /** PRE-8, familles (règles B et D) : sortie d'une famille ; dissolution du dernier couple. */
  leaveFamily(movementId: string): Promise<MovementFamilyOutcome> {
    return this.movements.leaveFamily(movementId);
  }

  /** PRE-8, familles (règle E) : Annuler — rétablit les appartenances d'avant l'opération. */
  restoreFamilyMemberships(previous: MovementPriorMemberships): Promise<boolean> {
    return this.movements.restoreFamilyMemberships(previous);
  }

  /** PRE-8 (B.8) : le Mouvement est-il archivé ? (fiche en consultation seule). */
  async isArchived(movementId: string): Promise<boolean> {
    return (await this.movements.listArchivedIds()).has(movementId);
  }

  /**
   * PRE-8 (B.8, Q5, Q8) : archive un Mouvement actif, refusé tant qu'un Exercice persisté le
   * référence ; aucune suppression d'Exercice, de Séance ni de planification, famille et rangs
   * inchangés. Aussi l'annulation immédiate d'une restauration.
   */
  async archive(movementId: string): Promise<MovementLifecycleResult> {
    const outcome = await this.movements.archive(movementId);
    if (outcome.status === "ARCHIVED") return { status: "DONE" };
    if (outcome.status === "REFERENCED") return { status: "REFERENCED", exerciseCount: outcome.exerciseCount };
    return { status: "STALE" };
  }

  /** PRE-8 (B.8, Q7, Q8) : restaure un Mouvement archivé ; aussi l'annulation immédiate d'un archivage. */
  async restore(movementId: string): Promise<MovementLifecycleResult> {
    const outcome = await this.movements.restore(movementId);
    return outcome.status === "RESTORED" ? { status: "DONE" } : { status: "STALE" };
  }

  /** PRE-8 (B.8, Q8) : suppression définitive d'un Mouvement archivé, sans cascade, après confirmation. */
  async deleteArchived(movementId: string): Promise<MovementLifecycleResult> {
    // Décision de Hermann du 13/11/2026 : suppression d'un Mouvement importé interdite ; on garde l'archivage et on
    // s'en défait en désinstallant la Bibliothèque.
    if (await this.importedCheck(movementId)) return { status: "PROTECTED" };
    const outcome = await this.movements.deleteArchived(movementId);
    if (outcome.status === "DELETED") return { status: "DONE" };
    if (outcome.status === "REFERENCED") return { status: "REFERENCED", exerciseCount: outcome.exerciseCount };
    return { status: "STALE" };
  }

  /** Création indépendante (sans groupe), après validation et contrôle d'unicité. */
  async createIndependent(movement: Movement): Promise<MovementWriteResult> {
    const result = await this.write(() => this.movements.create({ ...movement, levelGroup: null }), movement);
    // D-510 : fiche effectivement créée (bouton +, Exercice libre, duplication « Créer un nouveau mouvement ») — badge « New ».
    if (result.status === "SAVED") markMovementCreated(result.movement.id);
    return result;
  }

  /** Variante explicitement choisie, insérée avant (plus facile) ou après (plus difficile) l'origine. */
  async createVariant(movement: Movement, originId: string, difficulty: VariantDifficulty): Promise<MovementWriteResult> {
    // A-2 (11/11/2026) : aucun niveau dérivé d'un Mouvement importé (le niveau rejoindrait sa famille).
    if (await this.importedCheck(originId)) return { status: "PROTECTED" };
    if (!validateMovement({ ...movement, levelGroup: null }).ok) {
      return { status: "INVALID" };
    }
    try {
      const outcome = await this.movements.createVariant(
        { ...movement, levelGroup: null },
        originId,
        difficulty === "EASIER" ? "BEFORE_ORIGIN" : "AFTER_ORIGIN",
      );
      if (outcome.status !== "CREATED") return { status: "NOT_FOUND" };
      // D-510 : nouveau niveau (Ajouter un niveau) — badge « New ».
      markMovementCreated(outcome.movement.id);
      return { status: "SAVED", movement: outcome.movement };
    } catch (error) {
      if (error instanceof DuplicateMovementNameError) {
        return { status: "DUPLICATE_NAME" };
      }
      throw error;
    }
  }

  /** Décision C03 (sans écriture) pour une modification depuis le Catalogue. */
  async assessSave(draft: Movement): Promise<MovementSaveAssessment> {
    const current = await this.movements.findById(draft.id);
    if (!current) {
      return { status: "NOT_FOUND" };
    }
    const executionCount = await this.countExecutions(draft.id);
    return {
      status: "ASSESSED",
      decision: decideMovementSave(movementContentOf(current), movementContentOf(draft), await this.countLinkedExercises(draft.id), executionCount),
      executionCount,
    };
  }

  /**
   * Désinstallation d'une Bibliothèque (décisions de Hermann du 13/11/2026) : seul canal qui retire un Mouvement importé
   * du Catalogue, actif ou archivé. Refusé (`REFERENCED`) tant qu'une Séance l'utilise : il reste alors au Catalogue.
   */
  removeForUninstall(movementId: string): Promise<DeleteMovementOutcome> {
    return this.movements.delete(movementId);
  }

  /** Nombre d'occurrences de Séance qui utilisent le Mouvement (aperçu de la désinstallation). */
  sessionUseCount(movementId: string): Promise<number> {
    return this.movements.countOccurrences(movementId);
  }

  /** « Mettre à jour ce mouvement » (ou mise à jour silencieuse) : même identité, groupe conservé. */
  async update(movement: Movement): Promise<MovementWriteResult> {
    // A-2 : garde métier, pas seulement visuelle.
    if (await this.importedCheck(movement.id)) return { status: "PROTECTED" };
    return this.write(() => this.movements.update(movement), movement);
  }

  /**
   * Révision appliquée par sa source (chargement CA-3, « Mettre à jour » d’une Bibliothèque) : seul
   * canal autorisé à modifier un Mouvement importé (MOUV-D4), après décision explicite du destinataire.
   */
  async updateFromSource(movement: Movement): Promise<MovementWriteResult> {
    return this.write(() => this.movements.update(movement), movement);
  }

  /**
   * « Créer un nouveau mouvement » depuis le Catalogue : nouvelle identité indépendante, sans
   * groupe ; l'original et ses Exercices restent inchangés.
   */
  async createAsNew(movement: Movement, newId: string): Promise<MovementWriteResult> {
    // A-2 : aucune duplication d’un Mouvement importé, même pour une version personnelle.
    if (await this.importedCheck(movement.id)) return { status: "PROTECTED" };
    return this.createIndependent({ ...movement, id: newId, levelGroup: null });
  }

  private async write(run: () => Promise<Movement | null>, movement: Movement): Promise<MovementWriteResult> {
    if (!validateMovement(movement).ok) {
      return { status: "INVALID" };
    }
    try {
      const saved = await run();
      return saved ? { status: "SAVED", movement: saved } : { status: "NOT_FOUND" };
    } catch (error) {
      if (error instanceof DuplicateMovementNameError) {
        return { status: "DUPLICATE_NAME" };
      }
      throw error;
    }
  }
}

/** Position d'une entrée dans sa famille complète (b8-3 : distincte du rang affiché). */
export function familyPositionOf(entry: MovementCatalogueEntry): MovementLevelPosition | null {
  return entry.familyPosition === undefined ? entry.level : entry.familyPosition;
}

/**
 * Membres de chaque famille (groupe de niveaux) parmi `movements`, dans l'ordre de `MovementRepository.listGroup` : rang
 * (`sortKey`) croissant, puis identifiant. Pure ; `movements` doit contenir tous les Mouvements (lecture complète).
 */
export function familyMembersOf(movements: readonly Movement[]): ReadonlyMap<string, readonly Movement[]> {
  const groups = new Map<string, Movement[]>();
  for (const movement of movements) {
    if (movement.levelGroup === null) continue;
    const members = groups.get(movement.levelGroup.groupId);
    if (members === undefined) groups.set(movement.levelGroup.groupId, [movement]);
    else members.push(movement);
  }
  for (const members of groups.values()) {
    members.sort((left, right) => {
      const bySortKey = left.levelGroup!.sortKey - right.levelGroup!.sortKey;
      if (bySortKey !== 0) return bySortKey;
      return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
    });
  }
  return groups;
}

/** Regroupe les entrées en familles (voir `listFamilies`), pure. */
export function groupFamilies(entries: readonly MovementCatalogueEntry[]): readonly MovementFamily[] {
  const families: { key: string; members: MovementCatalogueEntry[] }[] = [];
  const byKey = new Map<string, { key: string; members: MovementCatalogueEntry[] }>();
  for (const entry of entries) {
    const key =
      familyPositionOf(entry) !== null && entry.movement.levelGroup !== null ? entry.movement.levelGroup.groupId : entry.movement.id;
    let family = byKey.get(key);
    if (!family) {
      family = { key, members: [] };
      byKey.set(key, family);
      families.push(family);
    }
    family.members.push(entry);
  }
  for (const family of families) {
    family.members.sort((left, right) => (familyPositionOf(left)?.rank ?? 0) - (familyPositionOf(right)?.rank ?? 0));
  }
  return families;
}
