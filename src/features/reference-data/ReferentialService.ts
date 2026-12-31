import type { BodyZone, CreateBodyZoneInput } from "@/domain/body-zones/BodyZone";
import type { BodyZoneMutationResult, BodyZoneRepository } from "@/domain/body-zones/BodyZoneRepository";
import type { Category, CategoryColor } from "@/domain/categories/Category";
import type {
  CategoryMutationResult,
  CategoryRepository,
  CreateCategoryReferentialInput,
} from "@/domain/categories/CategoryRepository";
import type { CreateEquipmentInput, Equipment } from "@/domain/equipment/Equipment";
import type { EquipmentMutationResult, EquipmentRepository } from "@/domain/equipment/EquipmentRepository";
import type { CreateLabelInput, Label, LabelColor } from "@/domain/labels/Label";
import type { LabelMutationResult, LabelRepository } from "@/domain/labels/LabelRepository";
import type { MovementGesturalFamily } from "@/domain/activities/Movement";
import { ReadUntilWrite } from "@/shared/utils/writeVersion";

/**
 * Lecture des spécialités (`movement_specialties`, 27/12/2026) et des familles gestuelles (`movement_gestural_families`, 31/12/2026) des
 * mouvements personnels, et des zones de chaque mouvement (familles proposées sous les zones de la fiche).
 */
export type MovementSpecialtyReader = {
  listSpecialtiesByMovement(): Promise<ReadonlyMap<string, readonly string[]>>;
  listGesturalFamiliesByMovement?(): Promise<ReadonlyMap<string, readonly MovementGesturalFamily[]>>;
  listBodyZonesByMovement?(): Promise<ReadonlyMap<string, readonly string[]>>;
};

/**
 * Orchestration applicative des référentiels (Catégorie, Zone, Étiquette, Matériel
 * depuis le 24/12/2026 — V2-PRE-2, plan §6.3) : listes et opérations explicites
 * (créer/renommer/recolorer/retirer, avec réactivation D2). Ne dépend que
 * du Domaine et des interfaces de Repository, jamais de React, Expo ou
 * d'une implémentation concrète (même patron que `SessionService`).
 */
export class ReferentialService {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly bodyZoneRepository: BodyZoneRepository,
    private readonly labelRepository: LabelRepository,
    private readonly equipmentRepository: EquipmentRepository,
    /** Absent (doubles de test) : aucune spécialité de mouvement personnel. */
    private readonly movementSpecialties?: MovementSpecialtyReader,
  ) {}

  /**
   * Règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`, Hermann, 27/12/2026 : « Ne peux tu pas
   * appliquer des principes d'affichage et des tests automatiques sur ce sujet ? » ; « Tu peux lancer l'inventaire ») : Catégories,
   * Zones et Matériel lus une fois tant qu'aucune écriture n'a eu lieu (`ReadUntilWrite`, règle « Performance des listes », règle 4 ;
   * portée : ce service, une liste par référentiel), et rendus sans attente (`cached…`) aux écrans qui s'affichent dès le premier rendu.
   * Sans suivi des écritures (tests avec des doubles) : relus à chaque appel, comme avant. Classe A.
   */
  private readonly categories = new ReadUntilWrite<readonly Category[]>();
  private readonly bodyZones = new ReadUntilWrite<readonly BodyZone[]>();
  private readonly equipment = new ReadUntilWrite<readonly Equipment[]>();

  listCategories(): Promise<readonly Category[]> {
    return this.categories.get(() => this.categoryRepository.listAll());
  }

  cachedCategories(): readonly Category[] | undefined {
    return this.categories.peek();
  }

  cachedBodyZones(): readonly BodyZone[] | undefined {
    return this.bodyZones.peek();
  }

  cachedEquipment(): readonly Equipment[] | undefined {
    return this.equipment.peek();
  }

  createCategory(input: CreateCategoryReferentialInput): Promise<CategoryMutationResult> {
    return this.categoryRepository.create(input);
  }

  renameCategory(id: string, name: string): Promise<CategoryMutationResult> {
    return this.categoryRepository.rename(id, name);
  }

  recolorCategory(id: string, color: CategoryColor): Promise<CategoryMutationResult> {
    return this.categoryRepository.recolor(id, color);
  }

  retireCategory(id: string): Promise<CategoryMutationResult> {
    return this.categoryRepository.retire(id);
  }

  isCategoryUsed(id: string): Promise<boolean> {
    return this.categoryRepository.isUsed(id);
  }

  listBodyZones(): Promise<readonly BodyZone[]> {
    return this.bodyZones.get(() => this.bodyZoneRepository.listAll());
  }

  createBodyZone(input: CreateBodyZoneInput): Promise<BodyZoneMutationResult> {
    return this.bodyZoneRepository.create(input);
  }

  renameBodyZone(id: string, name: string): Promise<BodyZoneMutationResult> {
    return this.bodyZoneRepository.rename(id, name);
  }

  retireBodyZone(id: string): Promise<BodyZoneMutationResult> {
    return this.bodyZoneRepository.retire(id);
  }

  isBodyZoneUsed(id: string): Promise<boolean> {
    return this.bodyZoneRepository.isUsed(id);
  }

  listEquipment(): Promise<readonly Equipment[]> {
    return this.equipment.get(() => this.equipmentRepository.listAll());
  }

  createEquipment(input: CreateEquipmentInput): Promise<EquipmentMutationResult> {
    return this.equipmentRepository.create(input);
  }

  renameEquipment(id: string, name: string): Promise<EquipmentMutationResult> {
    return this.equipmentRepository.rename(id, name);
  }

  retireEquipment(id: string): Promise<EquipmentMutationResult> {
    return this.equipmentRepository.retire(id);
  }

  isEquipmentUsed(id: string): Promise<boolean> {
    return this.equipmentRepository.isUsed(id);
  }

  /** Matériels de chaque mouvement qui en a (carte de séance). */
  listMovementEquipment(): Promise<ReadonlyMap<string, readonly string[]>> {
    return this.equipmentRepository.listByMovement();
  }

  /**
   * Spécialités saisies des mouvements personnels (Hermann, 27/12/2026 : « Tu peux lancer la saisie manuelle des spécialités des
   * mouvements personnels dans la fiche mouvement. ») : identifiants des 18, par mouvement qui en a.
   */
  async listMovementSpecialties(): Promise<ReadonlyMap<string, readonly string[]>> {
    return this.movementSpecialties === undefined ? new Map() : this.movementSpecialties.listSpecialtiesByMovement();
  }

  /**
   * Familles gestuelles saisies des mouvements personnels (Hermann, 31/12/2026 : « la famille gestuelle doit être renseignée pour une
   * fiche créée aussi »), par mouvement qui en a.
   */
  async listMovementGesturalFamilies(): Promise<ReadonlyMap<string, readonly MovementGesturalFamily[]>> {
    const reader = this.movementSpecialties;
    return reader?.listGesturalFamiliesByMovement === undefined ? new Map() : reader.listGesturalFamiliesByMovement();
  }

  /** Zones corporelles de chaque mouvement (familles gestuelles proposées sous les zones de la fiche, 31/12/2026). */
  async listMovementBodyZones(): Promise<ReadonlyMap<string, readonly string[]>> {
    const reader = this.movementSpecialties;
    return reader?.listBodyZonesByMovement === undefined ? new Map() : reader.listBodyZonesByMovement();
  }

  listLabels(): Promise<readonly Label[]> {
    return this.labelRepository.listAll();
  }

  createLabel(input: CreateLabelInput): Promise<LabelMutationResult> {
    return this.labelRepository.create(input);
  }

  renameLabel(id: string, name: string): Promise<LabelMutationResult> {
    return this.labelRepository.rename(id, name);
  }

  recolorLabel(id: string, color: LabelColor): Promise<LabelMutationResult> {
    return this.labelRepository.recolor(id, color);
  }

  retireLabel(id: string): Promise<LabelMutationResult> {
    return this.labelRepository.retire(id);
  }

  isLabelUsed(id: string): Promise<boolean> {
    return this.labelRepository.isUsed(id);
  }
}
