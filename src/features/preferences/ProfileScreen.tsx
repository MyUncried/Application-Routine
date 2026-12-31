import { useFocusEffect, useRouter } from "expo-router";
import { Fragment, useCallback, useRef, useState, type ReactNode } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";

import type { DistanceUnitSystem } from "@/domain/activities/distance";
import type { GuidanceEvent, VoiceAnnouncement } from "@/domain/preferences/guidanceSettings";
import { profileDurationBounds, profileGuidance, type Profile, type ProfileDurationSetting } from "@/domain/preferences/Profile";
import type { ProfilePreference } from "@/domain/preferences/ProfileRepository";
import { GuidanceSection, GuidanceSegmentRow, GuidanceSettingsForm, GuidanceSwitchRow, GuidanceValueRow } from "@/features/preferences/GuidanceSettingsForm";
import { startScreenStore } from "@/features/execution/startScreenStore";
import { isDemoProgramsAvailable } from "@/features/programs/demo/demoAvailability";
import { runAdherenceDemo, runCompletesDemo, runDemoPrograms } from "@/features/programs/demo/runDemoPrograms";
import { useProfileService } from "@/features/preferences/ProfileServiceContext";
import {
  getNotificationPermissionStatus,
  isNotificationPermissionDenied,
  type NotificationPermissionStatus,
} from "@/features/preferences/notificationPermission";
import { strings } from "@/shared/i18n";
import { appLanguage } from "@/shared/i18n/locale";
import { PROFILE_UNIFORM_PALETTE, profileTabs } from "@/features/preferences/profileTabs";
import { FadeView } from "@/shared/ui/Fade";
import { navigationBarTotalHeight } from "@/shared/ui/navigationLayout";
import { ProfileNumberField } from "@/shared/ui/ProfileNumberField";
import { TabbedScreen } from "@/shared/ui/TabbedScreen";
import { TransientNotification } from "@/shared/ui/TransientNotification";
import { layout, minTouchTarget, spacing } from "@/shared/ui/tokens";
import { setDisplayDistanceSystem } from "@/shared/i18n/format";

/**
 * Profil › Préférences — Figma `1992:684` et `12093:25010` (deux positions de défilement), documentation publiée sur
 * main `ebe72f76` (CE-UI-07) ; demande de Hermann du 11/11/2026 (cahier, constat d) et précisions : « ne développe pas
 * l'écran Profil (navigation) - Profil (section), mais uniquement les écrans Profil (navigation) - Préférences » ; « tu
 * n'as pas utilisé la référence Figma pour le layout / La charte graphique, ni le contenu des préférences ou je vois
 * encore des anciennes entrées ».
 *
 * - Fond `#F7F7FF` ; en-tête : onglets Profil / Préférences / Communauté (même composant que les Catalogues, onglet
 *   sélectionné `#EAEAFF`), bande d'onglets de 14 fondue vers le fond.
 * - Contenu, dans l'ordre du Figma : Notifications, Séance (Compte à rebours de la séance, Fin de séance), Annonces
 *   vocales, Sons et vibrations. Sections espacées de 20, titre à 13 de son groupe.
 * - Onglet Profil : ouvre l'écran existant « Modifier le profil » (section Profil non développée). Onglet Communauté :
 *   hors MVP, indisponible.
 * [Remplacé le 11/11/2026 — bloc Identité en tête, groupes Exercice (Pause entre les côtés, Compte à rebours d'un
 * exercice, Fin d'exercice), Récupération après exercice, Guidage et Préférences (Sons, Vibration) : retirés de l'écran
 * (« anciennes entrées »). Les valeurs déjà enregistrées restent utilisées pour les nouveaux exercices.]
 * Retour de Hermann du 11/11/2026, 13 h 29 (cahier, y1) : « Supprimer le titre de section "Diagnostic des sons..." / Eloigner plus à gauche la colonne "Son", centrer le titre de la colonne / Compte à rebours et la fin de séance : utiliser le clavier et non pas le stepper / Remplacer "Toutes les X minutes" par "Toutes les minutes" (dans la modale et les préférences) »
 * - Compte à rebours de la séance et Fin de séance : saisie au clavier numérique (`ProfileNumberField`).
 *   [Stepper ouvert en place, un seul à la fois (D-227) — remplacé le 11/11/2026.]
 * - [Lien « Diagnostic des sons (développement) » en bas de l'écran — retiré le 11/11/2026.]
 */
const SESSION_SETTINGS: readonly ProfileDurationSetting[] = ["sessionInitialCountdownSecondsDefault", "sessionFinalPhaseSecondsDefault"];

/** Les sept annonces vocales reprennent les bascules enregistrées du Profil (« Annonce des tours » : D-530, 18/11/2026). */
const ANNOUNCEMENT_PREFERENCES: Readonly<Record<VoiceAnnouncement, ProfilePreference>> = {
  session: "announceSessionEnabled",
  names: "voiceAnnouncementsEnabled",
  phases: "announcePhasesEnabled",
  objective: "announceObjectiveEnabled",
  pauses: "announcePausesEnabled",
  sides: "announceSidesEnabled",
  rounds: "announceRoundsEnabled",
  // D-663 (07/12/2026).
  distanceApproach: "announceDistanceApproachEnabled",
};


export function ProfileScreen() {
  const router = useRouter();
  const profileService = useProfileService();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus>("undetermined");
  const [showStartScreen, setShowStartScreen] = useState(() => startScreenStore.state().showStartScreen);
  // Programmes de démonstration (outil de développement, 28/12/2026) : écriture en cours, puis message de fin bref. Jeux de test Adhérence
  // (29/12/2026) : même mécanique, un seul jeu à la fois pour les deux lignes ; « En cours… » sur la ligne appuyée.
  const [demoRunning, setDemoRunning] = useState<DemoSet | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const demoRunningRef = useRef(false);
  const t = strings.screens.profile;

  const reload = useCallback(() => {
    profileService.getProfile().then(setProfile, (error: unknown) => {
      console.error("Le Profil n'a pas pu être chargé.", error);
    });
    // T7 : lecture d'état seule, jamais une demande de permission.
    getNotificationPermissionStatus().then(setPermissionStatus, (error: unknown) => {
      console.error("L'état de permission Notifications n'a pas pu être lu.", error);
    });
  }, [profileService]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  async function commitSetting(setting: ProfileDurationSetting, value: number): Promise<boolean> {
    try {
      setProfile(await profileService.setDefault(setting, value));
      return true;
    } catch (error) {
      console.error("Le réglage n'a pas pu être enregistré.", error);
      return false;
    }
  }

  /** D-657 : « Unités de distance » enregistrées immédiatement (comme les autres préférences). */
  async function commitDistanceUnitSystem(system: DistanceUnitSystem) {
    if (!profile) return;
    setDisplayDistanceSystem(system);
    setProfile({ ...profile, distanceUnitSystem: system });
    try {
      setProfile(await profileService.setDistanceUnitSystem(system));
    } catch (error) {
      console.error("Les unités de distance n'ont pas pu être enregistrées.", error);
    }
  }

  async function commitPreference(preference: ProfilePreference, value: boolean) {
    if (!profile) return;
    setProfile({ ...profile, [preference]: value });
    try {
      setProfile(await profileService.setPreference(preference, value));
    } catch (error) {
      console.error("La préférence n'a pas pu être enregistrée.", error);
      setProfile((current) => (current ? { ...current, [preference]: !value } : current));
    }
  }

  async function commitVibration(event: GuidanceEvent, vibration: boolean) {
    if (!profile) return;
    const setting = { ...profile.guidanceEvents[event], vibration };
    setProfile({ ...profile, guidanceEvents: { ...profile.guidanceEvents, [event]: setting } });
    try {
      setProfile(await profileService.setGuidanceEvent(event, setting));
    } catch (error) {
      console.error("La vibration n'a pas pu être enregistrée.", error);
      reload();
    }
  }

  /** Un seul jeu à la fois ; chaque appui crée un jeu complet, sans toucher aux données existantes. */
  function createDemoSet(kind: DemoSet) {
    if (demoRunningRef.current) return;
    demoRunningRef.current = true;
    setDemoRunning(kind);
    const texts = kind === "PROGRAMS" ? t.demo : kind === "ADHERENCE" ? t.demo.adherence : t.demo.completes;
    (kind === "PROGRAMS" ? runDemoPrograms() : kind === "ADHERENCE" ? runAdherenceDemo() : runCompletesDemo()).then(
      () => setDemoNotice(texts.done),
      (error: unknown) => {
        console.error(
          kind === "PROGRAMS"
            ? "Les programmes de démonstration n'ont pas pu être créés."
            : kind === "ADHERENCE"
              ? "Les jeux de test Adhérence n'ont pas pu être créés."
              : "Les programmes de test Complètes n'ont pas pu être créés.",
          error,
        );
        setDemoNotice(texts.failed);
      },
    ).finally(() => {
      demoRunningRef.current = false;
      setDemoRunning(null);
    });
  }

  function renderDurationRow(setting: ProfileDurationSetting) {
    if (!profile) return null;
    const bounds = profileDurationBounds(setting);
    const label = setting === "sessionInitialCountdownSecondsDefault" ? t.settings.sessionInitialCountdown : t.settings.sessionFinalPhase;
    return (
      <ProfileNumberField
        key={setting}
        label={label.label}
        value={profile[setting]}
        min={bounds.min}
        max={bounds.max}
        onCommit={(value) => commitSetting(setting, value)}
        testID={`profile-setting-${setting}`}
      />
    );
  }


  return (
    // Haut d'écran partagé `TabbedScreen` (Hermann, 19/11/2026) : onglets Profil · Préférences · Communauté et, sans zone de
    // contexte, la bande courte sous les onglets (Figma « Bande — Onglets » : 14 de haut, `#EAEAFF` sur 80 % puis fondu vers
    // `#F7F7FF`).
    <TabbedScreen
      title={t.title}
      // PROG-CAT-01 (CE-PRF-01, D-552) : onglets Compte · Préférences · Confidentialité ; zone centrale de la couleur uniforme
      // de l'onglet (#EAEAFF), sans dégradé ni trait. Contenu des Préférences inchangé.
      // [Avant : Profil · Préférences · Communauté (désactivée), bande #EAEAFF fondue vers #F7F7FF — remplacé.]
      palette={PROFILE_UNIFORM_PALETTE}
      tabs={profileTabs("preferences", router)}
    >
      {profile ? (
        <ScrollView
          style={styles.body}
          // CE-UI-07 (R1) : la zone centrale défile au-dessus de la navigation basse fixe, marge finale = hauteur de la
          // navigation + 16 (même formule que `CatalogueScreen`).
          contentContainerStyle={[styles.bodyContent, { paddingBottom: navigationBarTotalHeight() + spacing[16] }]}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          testID="profile-screen-body"
        >
          {/* J1 « Gestion des langues » (D-569, Figma « Profil — Préférences » `1992:684`) : section en tête, ligne Langue
              qui ouvre le réglage iOS de langue de l'application (KODJO ne stocke aucune préférence de langue, règle 2).
              La ligne « Unité de charge » (kg · lb) viendra avec l'étape J3. */}
          <GuidanceSection title={t.language.sectionTitle} variant="screen" testID="profile-group-language">
            <GuidanceValueRow
              label={t.language.label}
              value={t.languageNames[appLanguage]}
              hint={t.language.hint}
              onPress={() => void Linking.openSettings()}
              variant="screen"
              testID="profile-language"
            />
            {/* Lot 1 Distance / GPS (D-657, Figma `13883:1431`) : « Unités de distance », Métrique | Impérial ; un changement ne convertit
                aucune prescription enregistrée. La ligne « Unité de charge » (kg · lb, J3) n'est pas développée. */}
            <View style={styles.divider} testID="profile-group-language-divider-distance" />
            <GuidanceSegmentRow<DistanceUnitSystem>
              label={t.language.distanceUnits}
              value={profile.distanceUnitSystem ?? "METRIC"}
              options={[
                { value: "METRIC", label: t.language.distanceSystems.METRIC },
                { value: "IMPERIAL", label: t.language.distanceSystems.IMPERIAL },
              ]}
              onChange={(system) => void commitDistanceUnitSystem(system)}
              variant="screen"
              testID="profile-distance-units"
            />
          </GuidanceSection>
          <GuidanceSection title={t.groups.notifications} variant="screen" testID="profile-group-notifications">
            <GuidanceSwitchRow
              label={t.notifications.label}
              subtitle={t.notifications.subtitle}
              // T7 : un état de permission refusé n'affiche jamais Notifications actif.
              value={profile.notificationsEnabled && !isNotificationPermissionDenied(permissionStatus)}
              onChange={(value) => void commitPreference("notificationsEnabled", value)}
              variant="screen"
              testID="profile-preference-notificationsEnabled"
            />
          </GuidanceSection>
          <GuidanceSection title={t.groups.session} variant="screen" testID="profile-group-session">
            {/* D-577 (27/11/2026, Figma `1992:684`) : « Afficher l'écran de démarrage de séance » en première ligne du groupe Séance,
                interrupteur activé par défaut ; désactivé, l'écran « Avant la séance » n'est affiché pour aucune séance (la douleur
                d'un Programme reste demandée). Enregistré par `startScreenStore`, hors du Profil SQLite. */}
            {withSeparators("profile-group-session", [
              <GuidanceSwitchRow
                key="showStartScreen"
                label={t.settings.showStartScreen}
                value={showStartScreen}
                onChange={(value) => {
                  setShowStartScreen(value);
                  startScreenStore.setShowStartScreen(value);
                }}
                variant="screen"
                testID="profile-preference-showStartScreen"
              />,
              ...SESSION_SETTINGS.map(renderDurationRow),
            ])}
          </GuidanceSection>
          <GuidanceSettingsForm
            settings={profileGuidance(profile)}
            onAnnouncementChange={(announcement, value) => void commitPreference(ANNOUNCEMENT_PREFERENCES[announcement], value)}
            onVibrationChange={(event, value) => void commitVibration(event, value)}
            onOpenSound={(event) => router.push({ pathname: "/profile-sound", params: { event } })}
            testIDPrefix="profile-guidance"
            variant="screen"
            announcementSubtitles={{ distanceApproach: t.language.approachThresholds[profile.distanceUnitSystem ?? "METRIC"] }}
          />
          {/* Programmes de démonstration (demande de Hermann du 28/12/2026) : Routine BMAD seulement, jamais en production. */}
          {isDemoProgramsAvailable() ? (
            <GuidanceSection title={t.demo.sectionTitle} variant="screen" testID="profile-group-demo">
              <GuidanceValueRow
                label={t.demo.create}
                value={demoRunning === "PROGRAMS" ? t.demo.running : ""}
                hint={t.demo.hint}
                onPress={() => createDemoSet("PROGRAMS")}
                variant="screen"
                testID="profile-demo-programs"
              />
              {/* Jeux de test de l'écran Adhérence (Hermann, 29/12/2026 : « Génère des jeux de test pour pouvoir tester ces cas »). */}
              <GuidanceValueRow
                label={t.demo.adherence.create}
                value={demoRunning === "ADHERENCE" ? t.demo.running : ""}
                hint={t.demo.adherence.hint}
                onPress={() => createDemoSet("ADHERENCE")}
                variant="screen"
                testID="profile-demo-adherence"
              />
              {/* Jeux de test de l'écran Complètes (Hermann, 31/12/2026 : « Je ne peux ni visualisé les différents écrans ni tester s'il n'y a
                  pas de scénarios et de données de test »). */}
              <GuidanceValueRow
                label={t.demo.completes.create}
                value={demoRunning === "COMPLETES" ? t.demo.running : ""}
                hint={t.demo.completes.hint}
                onPress={() => createDemoSet("COMPLETES")}
                variant="screen"
                testID="profile-demo-completes"
              />
            </GuidanceSection>
          ) : null}
        </ScrollView>
      ) : null}
      {demoNotice !== null ? (
        <FadeView pointerEvents="box-none" style={[styles.noticeAnchor, { bottom: navigationBarTotalHeight() + spacing[16] }]}>
          <TransientNotification message={demoNotice} onDismiss={() => setDemoNotice(null)} durationMs={DEMO_NOTICE_MS} testID="profile-demo-notice" />
        </FadeView>
      ) : null}
    </TabbedScreen>
  );
}

/** Message de fin des programmes de démonstration : bref (3 s, comme les messages d'appartenance des familles). */
const DEMO_NOTICE_MS = 3000;

/** Jeux de l'outil de développement : démonstration, Adhérence (29/12/2026), Complètes (31/12/2026). */
type DemoSet = "PROGRAMS" | "ADHERENCE" | "COMPLETES";


/** D-267 : un séparateur entre deux lignes consécutives d'un même groupe, jamais avant la première ni après la dernière. */
function withSeparators(groupTestID: string, rows: readonly ReactNode[]): ReactNode {
  return rows.map((row, index) => (
    <Fragment key={index}>
      {index > 0 ? <View style={styles.divider} testID={`${groupTestID}-divider-${index}`} /> : null}
      {row}
    </Fragment>
  ));
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  // Figma : contenu à 16 des bords, première section à 10 sous la bande d'onglets ; sections espacées de 20.
  bodyContent: {
    paddingHorizontal: layout.screenGutter,
    paddingTop: 10,
    gap: 20,
  },
  divider: {
    height: 1,
    backgroundColor: "#E0E3E8",
  },
  // Même ancrage que le message du Journal : au-dessus de la navigation basse.
  noticeAnchor: { position: "absolute", left: layout.screenGutter, right: layout.screenGutter, height: minTouchTarget },
});
