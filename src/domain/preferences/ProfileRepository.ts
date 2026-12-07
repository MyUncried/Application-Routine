import type { DistanceUnitSystem } from "@/domain/activities/distance";

import type { EventGuidance, GuidanceEvent } from "./guidanceSettings";
import type { ProfileDurationSetting, Profile, Silhouette } from "./Profile";

/** Préférences locales à bascule indépendante (CE-UI-07 L2515/L2519/L2573). */
export type ProfilePreference =
  | "soundsEnabled"
  | "voiceAnnouncementsEnabled"
  | "vibrationEnabled"
  | "notificationsEnabled"
  | "announceObjectiveEnabled"
  | "announcePausesEnabled"
  | "announceSessionEnabled"
  | "announceSidesEnabled"
  | "announcePhasesEnabled"
  /** Annonce des tours (AMRAP, For time ; D-530). */
  | "announceRoundsEnabled"
  /** Catalogue des Mouvements présenté en grille (CE-MVT-03, Bascule, 16/11/2026). */
  | "movementCatalogueGridEnabled"
  /** Annonce d'approche de l'objectif de distance (D-663, RM-290). */
  | "announceDistanceApproachEnabled";

/**
 * Identité modifiable depuis Modifier le profil (CE-UI-01) — toujours les trois ensemble, atomiquement.
 * 13/11/2026 : `displayName` peut rester `null` quand seules la photo ou la silhouette sont enregistrées
 * (`ProfileService.saveAppearance`) ; un nom saisi reste validé par `saveIdentity`.
 */
export type ProfileIdentityInput = {
  readonly displayName: string | null;
  readonly photoUri: string | null;
  readonly silhouette: Silhouette | null;
};

/** Le Profil reste un agrégat SINGLETON : une seule ligne existe toujours après initialisation — jamais `null`. */
export interface ProfileRepository {
  get(): Promise<Profile>;
  /** Met à jour un seul des six réglages de durée, atomiquement — les cinq autres restent inchangés. */
  updateDefault(setting: ProfileDurationSetting, value: number): Promise<Profile>;
  /** Bascule une seule préférence, atomiquement — les trois autres restent inchangées. */
  updatePreference(preference: ProfilePreference, value: boolean): Promise<Profile>;
  /** Son et vibration d'un des neuf événements (RM-087), atomiquement — les autres restent inchangés. */
  updateGuidanceEvent(event: GuidanceEvent, setting: EventGuidance): Promise<Profile>;
  /** Enregistre nom, photo et silhouette ensemble, atomiquement (CE-UI-01 L1981/L2025/L2033). */
  updateIdentity(input: ProfileIdentityInput): Promise<Profile>;
  /** « Unités de distance » du Profil (D-657, RM-285) ; ne convertit aucune prescription enregistrée. */
  updateDistanceUnitSystem(system: DistanceUnitSystem): Promise<Profile>;
}
