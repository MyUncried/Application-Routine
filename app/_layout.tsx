import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { useFonts } from "@expo-google-fonts/inter/useFonts";
import { Mali_500Medium_Italic } from "@expo-google-fonts/mali/500Medium_Italic";
import { RobotoCondensed_400Regular } from "@expo-google-fonts/roboto-condensed/400Regular";
import { RobotoCondensed_500Medium } from "@expo-google-fonts/roboto-condensed/500Medium";
import { RobotoCondensed_600SemiBold } from "@expo-google-fonts/roboto-condensed/600SemiBold";
import { RobotoCondensed_700Bold } from "@expo-google-fonts/roboto-condensed/700Bold";
import { Stack } from "expo-router/stack";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { movementRouteOptions } from "@/features/activities/movementRoutePresentation";
import { AccountGate } from "@/features/account/AccountGate";
import { creationRouteOptions } from "@/features/sessions/compositionRoutePresentation";
import { ExecutionRecoveryGate } from "@/features/execution/ExecutionRecoveryGate";
import { MigrationNoticeGate } from "@/features/migration/MigrationNoticeGate";
import { ReminderOpenGate } from "@/features/planning/ReminderOpenGate";
import { CreationDraftProviders } from "@/features/sessions/CreationDraftProviders";
import { SessionServiceProvider } from "@/features/sessions/SessionServiceProvider";
import { KodjoSplash } from "@/shared/ui/KodjoSplash";
import { NATIVE_SHEET_OPTIONS } from "@/shared/ui/nativeSheet";
import { RootErrorBoundary } from "@/shared/ui/RootErrorBoundary";
import { RootErrorFallback } from "@/shared/ui/RootErrorFallback";
import { installDevPerformanceGuard } from "@/shared/utils/devPerformanceGuard";
import { installDevSoundDiagnosticMenu } from "@/shared/utils/devSoundDiagnosticMenu";
import { MOTION_FADE_MS } from "@/shared/ui/motion";
import { fadeScreenLayout } from "@/shared/ui/Fade";

// Recette PRE-8 A/B : garde de développement contre l’échec natif de la mesure de rendu de React
// (écran de démarrage bloqué au rechargement) ; sans effet hors __DEV__.
installDevPerformanceGuard();
installDevSoundDiagnosticMenu();

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.warn("Impossible de conserver le splash natif affiché.", error);
});

/**
 * Layout racine : une pile Stack contenant le groupe d’onglets principal.
 *
 * `RootErrorBoundary` et `SessionServiceProvider` sont montés dès le tout
 * premier rendu, inconditionnellement — le chargement des polices
 * (`useFonts`) et l’ouverture/migration de la base SQLite (portées par
 * `SessionServiceProvider`) démarrent donc réellement en parallèle. Le
 * `<Stack>` passé en enfant du provider ne s’affiche qu’une fois les deux
 * initialisations réglées : polices chargées (ou en erreur) ET
 * `SessionService` effectivement construit (signalé par `onReady`).
 * `SessionServiceProvider` relaie ce `children` variable directement à son
 * propre contexte, sans jamais le faire transiter par `SQLiteProvider`
 * (voir `SessionServiceProvider.tsx` pour le détail — `SQLiteProvider` est
 * mémoïsé par `expo-sqlite` avec un comparateur qui ignore `children`, ce
 * qui rendrait une telle mise à jour invisible).
 *
 * Le splash natif ne se masque que lorsque les polices ET l’initialisation
 * SQLite sont l’une et l’autre réglées (prêtes ou en erreur) — voir
 * docs/Specifications-fonctionnelles/12 – Architecture technique.
 *
 * Les écrans hors onglets (composition, exécution, planification, etc.)
 * seront ajoutés ici comme écrans de pile au fil des prochaines tranches
 * (voir docs/Specifications-fonctionnelles/06 – Écrans et navigation de la V1).
 *
 * `(creation)` (T01-S07) est le premier de ces groupes : il porte son
 * propre `SessionDraftProvider` et son propre `Stack` imbriqué (voir
 * `app/(creation)/_layout.tsx`) — `headerShown: false` n'est pas hérité par
 * ce navigateur imbriqué, il y est donc répété explicitement.
 *
 * **T02-S02 (seconde recette visuelle, point 4)** — `gestureEnabled: false`
 * sur `(creation)`. Le geste natif de retour par glissement horizontal était
 * déjà désactivé dans le `Stack` IMBRIQUÉ, sans effet observable : sur le
 * PREMIER écran de ce navigateur imbriqué (`composition`), la pile interne
 * n'a rien à dépiler, et c'est le navigateur PARENT — celui-ci — qui traite
 * le geste, pour revenir de `(creation)` vers `(tabs)`. Désactiver l'option
 * uniquement sur l'enfant ne pouvait donc pas neutraliser le geste ; les deux
 * niveaux doivent la porter.
 *
 * **PRE-4 (story 1.2, AD-12, H24)** — `MigrationNoticeGate`, unique lecteur
 * de l’avis de migration, est monté ici une seule fois, à l’intérieur de
 * `SessionServiceProvider` (dont il lit le repository des avis) et donc
 * jamais en `children` de `SQLiteProvider`. Il n’est monté qu’une fois la
 * base prête et le splash applicatif retiré, pour que l’`Alert` native ne
 * s’affiche pas par-dessus le splash.
 *
 * `(tabs)` conserve son comportement de navigation par défaut : seul le
 * parcours de création est concerné. Aucune navigation EXPLICITE n'est
 * touchée — `Retour`, `Terminer`, `Continuer`, `Enregistrer la séance` et
 * `router.dismissTo` restent identiques.
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Mali_500Medium_Italic,
    // Fin de PRE-10 : police de l'écran d'Exécution (Figma `1992:8132`, styles « KODJO / Texte / Roboto Condensed … »).
    RobotoCondensed_400Regular, // Exercices de l’écran « Avant la séance », non gras (Hermann, 01/12/2026).
    RobotoCondensed_500Medium,
    RobotoCondensed_600SemiBold,
    RobotoCondensed_700Bold,
  });
  const [databaseReady, setDatabaseReady] = useState(false);
  const [rootError, setRootError] = useState<Error | null>(null);
  const [minimumSplashElapsed, setMinimumSplashElapsed] = useState(false);
  const [showAppSplash, setShowAppSplash] = useState(true);
  const [splashOpacity] = useState(() => new Animated.Value(1));

  // Références stables : un unique setState par callback, sans dépendance
  // recréée à chaque rendu. setDatabaseReady(true) est intrinsèquement
  // idempotent — plusieurs appels successifs (par ex. lors d’un remontage
  // en développement) laissent l’état inchangé après le premier, sans
  // effet de bord supplémentaire.
  const handleDatabaseReady = useCallback(() => setDatabaseReady(true), []);
  const handleRootError = useCallback((error: Error) => setRootError(error), []);

  const fontsSettled = fontsLoaded || Boolean(fontError);
  const databaseSettled = databaseReady || rootError !== null;

  useEffect(() => {
    const timer = setTimeout(() => setMinimumSplashElapsed(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleSplashLayout = useCallback(() => {
    void SplashScreen.hideAsync().catch((error: unknown) => {
      console.warn("Impossible de masquer le splash natif.", error);
    });
  }, []);

  useEffect(() => {
    if (!minimumSplashElapsed || !fontsSettled || !databaseSettled) {
      return;
    }

    if (fontError) {
      console.error("Impossible de charger les polices Inter.", fontError);
    }

    const animation = Animated.timing(splashOpacity, {
      toValue: 0,
      duration: MOTION_FADE_MS, // Règle générale des mouvements (06/12/2026). [Avant : 300 — remplacé.]
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) {
        setShowAppSplash(false);
      }
    });

    return () => animation.stop();
  }, [minimumSplashElapsed, fontsSettled, databaseSettled, fontError, splashOpacity]);

  return (
    <RootErrorBoundary fallback={<RootErrorFallback />} onError={handleRootError}>
      <SessionServiceProvider onReady={handleDatabaseReady}>
        <View style={styles.root}>
          {fontsSettled && databaseReady ? (
            // Règle de Hermann du 06/11/2026 (registre ch07) : brouillons de séance et de Format au niveau de l'application.
            // T1 Compte (CPT-02) : porte d'entrée É1 tant qu'aucun compte n'est rattaché.
            <AccountGate>
            <CreationDraftProviders>
            <Stack screenOptions={{ headerShown: false }} screenLayout={fadeScreenLayout}>
              <Stack.Screen name="(tabs)" />
              {/* D-602 (25/11/2026) : Composition ouverte par une carte du catalogue des séances en modale iOS ; autres ouvertures inchangées. */}
              <Stack.Screen name="(creation)" options={({ route }) => creationRouteOptions(route.params)} />
              {/* `profile-edit` est désormais un écran de l'onglet Profil, sous la barre de navigation (demande de Hermann
                  du 14/11/2026). [Avant : `<Stack.Screen name="profile-edit" />` dans la pile racine — remplacé.] */}
              {/* Demande de Hermann du 04/11/2026 (« Afficher en mode modale iOS (mode d'apparition identique à la fiche
                  des mouvements du questionnaire par exemple) […] Catalogue des mouvements : Créer un mouvement ») :
                  la création d'un Mouvement est une feuille native iOS ; consultation, modification et ajout d'un
                  niveau restent des écrans poussés. [Création en écran poussé — remplacée.] */}
              <Stack.Screen name="movement" options={({ route }) => movementRouteOptions(route.params)} />
              {/* Même demande : Filtres des Catalogues (Mouvements, Séances) en feuille native iOS. */}
              <Stack.Screen name="catalogue-filters" options={NATIVE_SHEET_OPTIONS} />
              {/* Profil › Préférences : « Choix d’un son » (Figma `12068:25044`), feuille native iOS. */}
              <Stack.Screen name="profile-sound" options={NATIVE_SHEET_OPTIONS} />
              {/* Règle de Hermann du 06/11/2026 (registre ch07 : « Je veux qu’on suive l’ordre des écrans et des modèles lorsqu’on les
                  ouvre et qu’on les ferme en fonction des décisions qu’ils ont prises ») : modale « Créer un exercice » (feuille native
                  ajustée à son contenu), questionnaire et récapitulatif d'un Format, fiche d'un mouvement en lecture seule — feuilles
                  natives iOS posées au-dessus de l'écran qui les ouvre (Catalogue des séances ou Composition), vitesse d'iOS.
                  [Feuilles du groupe `(creation)`, au-dessus d'une Composition ouverte d'avance — remplacées.] */}
              <Stack.Screen name="formats-window" options={{ presentation: "formSheet", sheetGrabberVisible: false, contentStyle: CREATION_SHEET_CONTENT, sheetAllowedDetents: "fitToContents", gestureEnabled: false }} />
              {/* [format-questionnaire — supprimé le 15/11/2026 : écran unique de chaque Format, décision de Hermann (registre ch07).] */}
              <Stack.Screen name="format-summary" options={{ presentation: "formSheet", sheetGrabberVisible: false, contentStyle: CREATION_SHEET_CONTENT, gestureEnabled: false }} />
              {/* Hermann, 24/12/2026 : la fiche tirée vers le bas depuis sa photo se ferme (geste natif). */}
              <Stack.Screen name="movement-sheet" options={{ presentation: "formSheet", gestureEnabled: true }} />
              {/* Recette du 15/11/2026 (bp-zone-contexte : « il doit apparaître comme une modale ») et arbitrage du même jour
                  (feuille plein écran fermée par ✕) : Créer une bibliothèque et Ma bibliothèque. [Avant : pile, entrée par la
                  droite — remplacé.] */}
              <Stack.Screen name="library-edit" options={{ presentation: "fullScreenModal" }} />
              <Stack.Screen name="library-mine" options={{ presentation: "fullScreenModal" }} />
              {/* PRE-10.3 (CE-EXEC-SESSION-01) : Exécution plein écran, sans geste de retour (aucun abandon silencieux du moteur). */}
              {/* Recette du 26/11/2026 (après-midi, Hermann : « j'appuie sur Démarrer - La séance s'exécute mais pas en plein écran,
                  mais en modale. KO (il faut en plein écran) ») : sans présentation propre, l'Exécution ouverte au-dessus d'une feuille
                  de la pile racine (fenêtre Formats, rappel touché) héritait d'une présentation modale (feuille, `getModalRouteKeys`).
                  Elle est désormais toujours plein écran (`fullScreenModal`), même fondu, quel que soit l'empilement. [Avant : écran
                  de pile sans `presentation` — remplacé.] */}
              <Stack.Screen name="execution" options={{ presentation: "fullScreenModal", gestureEnabled: false, animation: "fade" }} />
              {/* Planification (CE-UI-04/05) — recette du 17/11/2026 (f/g) : feuilles natives iOS, sans geste de fermeture
                  (abandon par ✕) ; « Catalogue des séances » posé dessus. [Modale plein écran, sélection dans le même
                  écran — remplacées.] */}
              {/* Recette du 14/12/2026 (Hermann, constat h : « Ouvre la modale Planifier un parcours en plein écran ») : plein écran,
                  sans geste de fermeture (✕ / ✓), comme la modale du programme (D-633). Interprétation : la même modale sert à une
                  séance et à un parcours, et une séance devient un parcours dans la modale ouverte (« Changer ») — une présentation
                  ne change pas après l'ouverture : plein écran dans les deux cas. [Feuille native (`NATIVE_SHEET_OPTIONS`) —
                  remplacée.] */}
              {/* Recette du 14/12/2026, 02:40 (Hermann : « Ouverture de la modale du catalogue des séances, lorsqu'on planifie une séance,
                  elle monte tout en haut, le bouton annuler et valider ne sont plus atteignables ») : la feuille « Catalogue des séances »
                  posée sur cette modale plein écran monte jusqu'en haut de l'écran, même avec son détent. Retour à la feuille native,
                  dernier état où le catalogue s'ouvrait à la bonne hauteur ; constat h rouvert (À CLARIFIER). [Plein écran
                  (`fullScreenModal`, constat h) — retiré.] */}
              <Stack.Screen name="planning" options={NATIVE_SHEET_OPTIONS} />
              <Stack.Screen name="planning-selection" options={NATIVE_SHEET_OPTIONS} />
              {/* D-545 (23/11/2026) : modale « Rattacher un programme » ouverte par la ligne Programme, feuille native. */}
              <Stack.Screen name="planning-program" options={NATIVE_SHEET_OPTIONS} />
              {/* D-539 (20/11/2026) : modale « Filtrer par routine » de l'Agenda, feuille native. */}
              <Stack.Screen name="agenda-routine-filter" options={NATIVE_SHEET_OPTIONS} />
              {/* PROG-CAT-01 (CE-PROG-02, D-548) : « Créer ou configurer un programme », feuille native avec poignée au-dessus du
                  catalogue ; « Rattacher une routine existante » posée dessus ; consentement au suivi de la douleur (« PROG —
                  13b », D-551), feuille ajustée à son contenu, fermée par le geste comme par « Annuler ». */}
              {/* Lot 3 des programmes (D-633 : « la modale ne prend pas tout l’écran, il me semble qu’elle devrait ») : plein écran,
                  gabarit de la composition. [Feuille native avec poignée — remplacée.] */}
              {/* D-704 : page « Nouveau programme » et liste « Partir d’un de mes programmes », plein écran sous l’écran du programme. */}
              {/* Recette du 22/12/2026 (Hermann : « Rien. Juste la page des catalogues. », puis « un voile gris pendant le fondu ») :
                  posée par-dessus le catalogue (qui reste affiché derrière, contrairement au plein écran) ; fermée en fondu, transparente,
                  avec l'écran du programme créé depuis un format. [Plein écran — remplacé.] */}
              <Stack.Screen
                name="program-new"
                options={({ route }) =>
                  (route.params as { closeFade?: string } | undefined)?.closeFade !== undefined
                    ? { presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } }
                    : { presentation: "transparentModal" }
                }
              />
              <Stack.Screen name="program-copy-source" options={{ presentation: "fullScreenModal" }} />
              {/* Recette du 20/12/2026 (Hermann : « Il faut ouvrir la modale sur l'écran du choix du format, puis basculer sur l'écran
                  du programme formaté. ») : depuis un format, écran transparent en fondu par-dessus la page des formats ; l'écran du
                  programme y apparaît en fondu à la validation de la carte. [Plein écran ouvert d'abord, puis la carte — remplacé.] */}
              <Stack.Screen
                name="program-sheet"
                options={({ route }) =>
                  (route.params as { format?: string } | undefined)?.format !== undefined
                    ? // Hermann, 20/12/2026 (délai avant la carte) : ouverture sans fondu d'écran (écran invisible, la carte garde son fondu) ;
                      // fondu rétabli par l'écran une fois la carte affichée, pour les fermetures. [animation « fade » à l'ouverture — remplacé.]
                      { presentation: "transparentModal", animation: "none", contentStyle: { backgroundColor: "transparent" } }
                    : { presentation: "fullScreenModal" }
                }
              />
              <Stack.Screen name="program-attach" options={NATIVE_SHEET_OPTIONS} />
              {/* Lot 5 des programmes : paliers d'une routine (PROG 14, PROG 14b). */}
              <Stack.Screen name="routine-levels" options={NATIVE_SHEET_OPTIONS} />
              <Stack.Screen
                name="pain-consent"
                options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: "fitToContents", contentStyle: { backgroundColor: "#FFFFFF" } }}
              />
              {/* [Feuille native « Fréquence » (CE-UI-11) — retirée le 18/11/2026 (D-523) : la fréquence se règle dans la grille
                  du formulaire (D-519). « Rappel personnalisé » en feuille (Figma 1992:7187) — remplacé le 17/11/2026.] */}
            </Stack>
            </CreationDraftProviders>
            {/* PRE-10.2 (ch12 §12.33) : Exécution interrompue détectée au démarrage → Reprendre / Arrêter la séance.
                T1 Compte : montés derrière la porte d'entrée, une fois un compte rattaché. */}
            {!showAppSplash ? <ExecutionRecoveryGate /> : null}
            {/* RM-054b : toucher un rappel ouvre l'écran d'Exécution de la première Séance de son occurrence. */}
            {!showAppSplash ? <ReminderOpenGate /> : null}
            </AccountGate>
          ) : null}
          {databaseReady && !showAppSplash ? <MigrationNoticeGate /> : null}
          {showAppSplash ? (
            <KodjoSplash opacity={splashOpacity} onLayout={handleSplashLayout} />
          ) : null}
        </View>
      </SessionServiceProvider>
    </RootErrorBoundary>
  );
}

/** Feuilles natives de la création (04/11/2026, Hermann : « l'écran blanc s'arrête avant la fin de l'écran ») : fond blanc plein. */
const CREATION_SHEET_CONTENT = { backgroundColor: "#FFFFFF" } as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
