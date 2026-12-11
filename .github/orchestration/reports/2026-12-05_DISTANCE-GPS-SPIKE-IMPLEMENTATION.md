# Spike Distance / GPS : implémentation (Issue #465)

## Identification

- Mission : `DISTANCE-GPS-SPIKE-IMPLEMENTATION`. Prototype de mesure de distance GPS et de passage automatique de série (Issue #465).
- Autorisation : `[ChatGPT] PLAN_APPROVED` (commentaire 7436476505). Elle couvre le plan 7435604515 et le delta R1 7435797225.
- Dépôt : MyUncried/Application-Routine.
- Branche : `spike/distance-gps-20261204`. Baseline `main@55131e26`.
- Point de départ autorisé : HEAD `75f7316c`.
- Mode : `CLOUD`. Écrivain unique : session Claude Code 01CHGR5RKQUbYjdGNcA8K9zj.
- Statut : **IMPLEMENTATION_READY_FOR_REVIEW**, suivi de **USER_VALIDATION** pour la recette physique sur iPhone, qui n'a pas encore eu lieu.

## Périmètre

- **Demandé** : le plan approuvé et le delta R1, instrumentation expérimentale comprise.
- **Réellement traité** :
  - tous les points du plan et de R1 ;
  - aucune migration SQLite, aucune modification du moteur, de Figma, d'une règle produit ou de `main` ;
  - aucun build EAS lancé et aucun coût engagé.

## Modifications réalisées

### Configuration native, isolée dans la variante `gps-spike`

- `package.json` / `package-lock.json` : ajout de `expo-location ~57.0.24` et `expo-task-manager ~57.0.24`, choisis par `npx expo install`.
  - Le plan citait ~57.0.13. La version 57.0.24 satisfait ~57.0.13, et `expo install --check` ne signale rien.
- `app.config.js` : nouvelle variante `APP_VARIANT=gps-spike`.
  - Identité : « Routine GPS », `com.ankusha.kodjo.gpsspike`, schéma `routine-gps`, OTA désactivées, `extra.gpsSpike: true`.
  - Plugins : `expo-location` en arrière-plan (Always iOS, sans permission Motion) et `expo-dev-client` sans schéma généré.
  - Les quatre autres variantes reçoivent le mod `withoutGpsSpikeNative`, qui retire les clés de localisation et `fetch` / `location` de l'Info.plist. Elles bloquent aussi les quatre permissions Android de localisation (`blockedPermissions`).
- `eas.json` : profils `development-gps-spike` et `recette-gps-spike`, réservés à l'initiative du propriétaire.

### Module `src/features/distance-spike/` (nouveau)

**Modules purs**
- `distanceUnits` : unités m, km, ft, yd et mi, conversion, bornes 1 à 180 000 m.
- `geo` : formule de haversine.
- `distanceAccumulator` :
  - compteur par étape `clé#tentative`, avec des fenêtres de travail fondées sur l'instant d'acquisition ;
  - filtres : précision, âge, monotonie, vitesse ;
  - anti-dérive, pertes, absence d'ancrage, franchissement interpolé ;
  - aucune coordonnée dans l'instantané.
- `distanceRouting` :
  - rôles CIBLE, COMPLÉMENTAIRE et ÉCHEC_DÉCLARÉ ;
  - une CIBLE sur une étape chronométrée ou portée par un format pilote est rétrogradée en COMPLÉMENTAIRE.
- `recetteConfig` : configuration de recette en mémoire seulement.
- `spikeJournal` : journal borné sans coordonnées, exportable.

**Contrôleur et runtime**
- `GpsSpikeController` : file sérialisée.
  - Il démarre et arrête le suivi selon l'état d'exécution, gère les permissions et la précision réduite, et tient une génération par suivi (rappel tardif → `LATE_CALLBACK` et arrêt).
  - Il émet `NEXT` sur la cible exacte une seule fois (verrou local et garde `STALE_TARGET` existante), sans nouvelle tentative.
  - Il libère l'audio à l'arrêt en arrière-plan.
- `GpsSpikeRuntime` : tâche sans contrôleur ⇒ journal `ORPHAN_*` et arrêt du suivi.
- `locationTask` : tâche `TaskManager` définie au chargement, uniquement dans la variante spike. Paramètres : BestForNavigation, Fitness, pas de pause automatique, indicateur iOS visible.
- `signalRecorder` : `SIGNAL_EMITTED` et `SIGNAL_SCHEDULED` avec leur retard, `PULSE_GAP` au-delà de 1,5 s. Aucun rattrapage n'est ajouté.
- `GpsSpikeBridge` : montage du contrôleur et journal des changements d'état de l'application.

### Diagnostic

- Écran `GpsDiagnosticScreen`, route `app/diagnostic-gps.tsx`, lien `routine-gps://diagnostic-gps`.
- Fonctions : permissions, activation, choix de séance, rôle, objectif et unité par exercice, seuils, résumés en direct, export et effacement du journal.
- Hors variante, l'écran affiche « indisponible ».

### Branchements minimaux (27 lignes modifiées)

- `app/_layout.tsx` : import de la tâche et montage de `<GpsSpikeBridge />`.
- `ExecutionScreen.tsx` : la Pause automatique et la libération audio en arrière-plan sont neutralisées seulement si `gpsSpikeKeepsRunning()`. C'est le point R1 F1.
- `SessionServiceProvider.tsx` : enregistreur de signaux branché seulement si la variante spike est active. Les callbacks d'origine sont appelés sans modification.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : `src/domain/**`, `src/infrastructure/**`, `ExecutionService`, adaptateurs audio, `docs/**`, Figma.
  - Preuve : `git diff --stat 75f7316c -- src/domain src/infrastructure src/features/execution/ExecutionService.ts src/features/execution/audio docs` est vide.
- **PRESERVE** : configuration des 4 variantes existantes.
  - Preuve : `npx expo config --type introspect` par variante, comparé à la baseline. `ios.infoPlist`, entitlements, `android.permissions`, nom, schéma, `extra` et `updates` sont IDENTIQUES pour production, development, bmad et catalogue.
  - Le test `appConfigVariants.test.ts` vérifie la même chose.
- **CHANGE** : uniquement les fichiers listés ci-dessus.
- **FORBIDDEN, respecté** : migration, moteur, règles produit, fusion dans `main`, build EAS, coordonnées persistées ou exportées.

## Preuves et tests

| Commande | Résultat |
|---|---|
| `npx jest src/features/distance-spike src/features/diagnostics/__tests__/GpsDiagnosticScreen.test.tsx` | PASS, 39 tests |
| `npx jest src/features/distance-spike src/features/diagnostics src/features/execution src/domain/execution` | PASS, 48 suites, 347 tests |
| `npx jest` (suite complète) | 7 180 réussis, 6 échecs, 33 ignorés |
| `npx tsc --noEmit` | PASS |
| `npx eslint` sur les fichiers touchés | PASS, 0 erreur, 0 avertissement |
| `npx expo config --type introspect` sur les 5 variantes | conforme (voir PRESERVE) |

**Les 6 échecs de la suite complète sont préexistants.** Ce sont exactement les mêmes noms de tests sur un worktree de `75f7316c` :
- `CompositionScreen` : 1 test ;
- `ExerciseScreen` : 3 tests (PRE-7 A2.1) ;
- `CatalogueLifecycle.e7` : 1 test ;
- `pre4Story11Controls` : 1 test (empreinte de `tokens.ts`, fichier non modifié).

Un 7ᵉ échec venait du spike : du texte français dans l'export du journal, signalé par `hardcodedUserText`. Il a été corrigé : la ligne d'export devient `DROPPED count=N`.

Couverture simulée (Node SQLite, horloge et ordonnanceur simulés, vrai `ExecutionService`) :
- précision de la mesure : moins de 1 % d'écart sur 400 m ;
- immobilité bruitée de 10 min : dérive ≤ 10 m, aucun déclenchement ;
- rejets ;
- pré-acquisition, Pause, lots tardifs, perte, absence d'ancrage ;
- un seul `NEXT APPLIED`, repos exclu ;
- course avec un appui manuel → `IGNORED STALE_TARGET` ;
- Réinitialiser ;
- objectif complémentaire en Durée sans commande ;
- rétrogradation TIMED et format ;
- permission refusée, précision réduite, autre séance ;
- arrêt, rappel tardif, libération audio ;
- échec d'envoi sans nouvelle tentative ;
- course démarrage/arrêt et tâche orpheline, restauration, échec de démarrage ;
- garde de l'écran de diagnostic ;
- cinq variantes de configuration.

## Critères d'acceptation

- **AC10** (tests automatisés, non-régression, TypeScript) : **CONFORME**. Preuves ci-dessus. Les résultats simulés sont distingués des résultats physiques.
- **AC01 à AC09** : **NON VÉRIFIABLE** avant la recette iPhone.
  - Les mécanismes sont implémentés et couverts en simulation.
  - Le protocole physique proposé figure dans le plan 7435604515, avec ses critères.
  - En particulier, la faisabilité écran verrouillé (AC04) reste NON VÉRIFIABLE.

## Hypothèses non démontrées

- **Seuils** : précision 20 m, âge 5 s, vitesse 12 m/s, pas de 3 m, facteur 0,5, ancrage 10 s, perte 10 s, fraîcheur 3 s. Ce sont des hypothèses de recette, réglables depuis le diagnostic.
- **Signaux sonores** : un signal émis ou programmé n'est pas un signal audible. Le journal distingue trou de pulse, émission et programmation ; l'audibilité ne peut se constater que sur l'appareil.
- **iOS écran verrouillé** : rien ne prouve encore que la localisation en arrière-plan maintient le pulse et l'audio.

## Éléments non corrigés ou hors périmètre

- **Module natif** : `expo-location` et `expo-task-manager` sont autolinkés dans toute variante construite depuis cette branche. Il reste inerte hors spike : pas de permission, pas de clé, pas de tâche définie.
- **`fetch`** : `UIBackgroundModes` contient `fetch` dans la variante spike, ajouté par `expo-task-manager`.
- **Configuration de recette** : en mémoire seulement, perdue en cas de fermeture forcée.
- **Formats spécialisés** : le passage automatique (auto-NEXT) dans les formats est exclu de la preuve. Il est rétrogradé en complémentaire.
- **Android** : non testé physiquement.
- **Synchronisation code/documentation : classe D (technique, spike).** Aucun comportement de production n'est modifié hors variante spike, et aucune source normative n'est touchée, conformément à l'Issue.

## Vérifications restant à faire sur appareil réel (Hermann)

1. Build, à l'initiative du propriétaire : `eas build --profile recette-gps-spike --platform ios`, ou `development-gps-spike` pour un client de développement.
2. Ouvrir `routine-gps://diagnostic-gps`. Accorder la localisation « Toujours » en précision exacte, activer le GPS, choisir la séance et attribuer les rôles et objectifs.
3. Dérouler AC01 à AC09 selon le protocole du plan, puis exporter le journal (aucune coordonnée) et le joindre à l'Issue.

## Fichiers modifiés

`app.config.js`, `eas.json`, `package.json`, `package-lock.json`, `app/_layout.tsx`, `app/diagnostic-gps.tsx` (nouveau), `src/features/execution/ExecutionScreen.tsx`, `src/features/sessions/SessionServiceProvider.tsx`, `src/features/diagnostics/GpsDiagnosticScreen.tsx` (nouveau) et son test, `src/features/distance-spike/**` (nouveau : 13 sources, 7 tests, 1 fixture), et ce rapport.

## Performance

- Durée IA et coût : NON VÉRIFIABLE.
- Contexte : ÉLEVÉ, avec un compactage de session pendant l'implémentation.
- Permissions refusées : aucune.
- Inefficacités : une première tentative de filtrage du manifeste Android a été inefficace et remplacée par `blockedPermissions`.
- Action : CONTINUER.

## Commit final et état Git

Hash et état communiqués dans le commentaire IMPLEMENTATION_READY_FOR_REVIEW de l'Issue #465 et dans la PR brouillon. Branche `spike/distance-gps-20261204`, poussée vers `origin`, non fusionnée.

## Recette du 05/12/2026 : connexion refusée dans « Routine GPS »

**Constat de Hermann (capture iPhone, 13:00) :** l'écran de connexion de « Routine GPS » affiche « La connexion n'a pas abouti. Réessayez. ». Le bouton utilisé (Apple ou Google) n'est pas connu.

**Cause probable (déduite du code et de `_bmad-output/compte/reglages-externes-T1.md`, non vérifiée dans les consoles) :** la variante introduit une nouvelle identité, `com.ankusha.kodjo.gpsspike` avec le schéma `routine-gps`. Les réglages externes de la connexion ne la connaissent pas :
- **Apple sur iOS (natif) :** Supabase vérifie que le jeton Apple est émis pour un des Client IDs du fournisseur Apple. `com.ankusha.kodjo.gpsspike` n'y figure pas. L'App ID doit aussi avoir la capacité Sign in with Apple.
- **Google (page web) :** l'adresse de retour `routine-gps://auth/callback` (`Linking.createURL("auth/callback")`) ne figure pas dans les Redirect URLs de Supabase.

**Écart du plan :** cet impact des nouveaux identifiants sur les réglages externes de connexion n'avait pas été anticipé. Aucun code n'est modifié : la correction relève des consoles du propriétaire.

**Réglages à faire par Hermann :**
1. Supabase → Authentication → Providers → Apple → Client IDs : ajouter `com.ankusha.kodjo.gpsspike` à la fin de la liste, en gardant le Services ID en premier.
2. Supabase → Authentication → URL Configuration → Redirect URLs : ajouter `routine-gps://auth/callback`.
3. Apple Developer → Identifiers → `com.ankusha.kodjo.gpsspike` : vérifier que Sign in with Apple est coché. Si la capacité a dû être ajoutée, refaire le build pour régénérer le profil.

Les points 1 et 2 ne demandent pas de nouveau build.

## Recette du 05/12/2026 : premier essai (intérieur, 12:19–12:22 UTC)

**Séance utilisée :** 2 Séries × 100 répétitions, séance de recette `32193517…`. Journal exporté par Hermann, sans coordonnées.

**Ce que le journal démontre :**
- **Démarrage et arrêt du suivi :** démarré à l'entrée en exécution (`TRACKING_STARTED reason=STATUS_RUNNING`), arrêté à la Pause (`TRACKING_STOPPED reason=STATUS_PAUSED`).
- **Fréquence des positions :** environ 1 par seconde, âge 9 à 85 ms à réception. Le premier point avait 5,4 s d'âge : c'est une position mise en cache.
- **Pulse :** 270 appels, aucun trou > 1,5 s, maximum 271 ms.
- **Signaux :** émis avec 7 à 31 ms de retard. C'est une émission, pas une audibilité constatée.
- **Écran actif :** pas de verrouillage pendant l'exécution.

**Anomalie :** aucun point n'a été attribué à une étape. Tous les lots indiquent `target=- NO_WINDOW=1`, y compris pendant la Série 1 (12:19:52 → 12:20:41). Il n'y a eu aucun comptage et aucun passage automatique. La fin de la Série 1 et la Pause ne sont pas d'origine GPS : aucune entrée `AUTO_NEXT`.

**Analyse :**
- Le suivi a démarré : séance et activation étaient donc reconnues (`isRecetteExecution` vrai).
- `NO_WINDOW` pendant une Série signifie qu'aucun rôle n'était enregistré pour l'exercice (`config.roles[exerciseId]` absent). Les identifiants d'exercice du diagnostic et du moteur ont la même source (`activity.id`, dans `sessionSnapshot.ts` et `plan.ts`).
- **Causes probables, non tranchées :**
  - rôle non choisi avant « Appliquer » ;
  - séance retouchée dans la liste après « Appliquer ». Ce geste remet volontairement les rôles à zéro (`GpsDiagnosticScreen`, sélection de séance).
- **Défaut de diagnostic :** l'en-tête du journal n'inclut ni les rôles ni les objectifs appliqués, ce qui empêche de trancher. Corriger cela demande une autorisation ; rien n'est modifié ici.

**Autres constats :**
- **Permission en arrière-plan refusée** (`background=denied`) : l'autorisation « Toujours » n'est pas accordée. Elle est indispensable pour AC04 (écran verrouillé).
- **Essai à l'intérieur :** il n'est pas représentatif de la précision (AC01, AC02).

**Cause confirmée par Hermann :** le rôle de l'exercice était resté sur « Aucun ». `NO_WINDOW` correspond donc au comportement attendu : aucun défaut du prototype n'est mis en évidence. Le manque d'informations dans l'en-tête du journal reste à traiter, sous réserve d'autorisation.

## Recette du 05/12/2026 : deuxième essai (extérieur, 12:48–12:57 UTC)

**Configuration :** séance `32193517…`, exercice `704d14a0…` en rôle CIBLE, objectif 400 m, seuils par défaut. Permission : premier plan accordé, arrière-plan refusé (`background=denied`), précision exacte. Journal exporté par Hermann, sans coordonnées.

**Ce que le journal démontre :**
- **Fenêtre de travail :** ouverte au début de la Série 1 (12:48:30.969). Pendant le compte à rebours initial, les points sont ignorés (`NO_WINDOW`).
- **Positions :** environ 1 par seconde.
  - 29 points comptés (ancrages compris), 222 sous le pas anti-dérive, 1 seul rejet (`OUT_OF_WINDOW`), aucun rejet pour précision ou vitesse.
  - Précision médiane 14,2 m, d'où un pas effectif d'environ 14 m : un ajout toutes les 7 à 10 s, par pas de 10 à 20 m.
- **Pause et reprise (AC05) :**
  - pause de 12:50:44 à 12:54:25 ; fenêtre fermée, suivi arrêté ;
  - à la reprise, le premier point (acquis 1,5 s avant) est rejeté `OUT_OF_WINDOW` et un nouvel ancrage est pris ;
  - le compteur reprend à 233,5 m, sans corde à travers la pause.
- **Franchissement (AC03) :**
  - 401,3 m à 12:56:23.083 ; franchissement interpolé à 12:56:22.204 (acquisition) ;
  - `NEXT` demandé dans la même milliseconde, `APPLIED` 9 ms plus tard ;
  - signal de transition émis à +8 ms, soit environ 0,9 s entre le franchissement et le signal émis ;
  - une seule transition. Le repos qui suit est exclu (`NO_WINDOW`), et le suivi s'arrête à la Pause de 12:56:26.
- **Arrière-plan avec la seule permission « au premier plan » :**
  - deux passages en arrière-plan pendant la Série (12:49:28 → 12:49:54 et 12:50:02 → 12:50:11), avec `tracking=true`, points à 1 Hz et signal MINUTE émis (+25 ms) ;
  - un suivi démarré au premier plan se poursuit donc écran verrouillé, pour une durée courte. Le franchissement lui-même a eu lieu application active : **AC04 n'est pas démontré**.
- **Pulse :** les deux écarts signalés (`1651516 ms` et `218486 ms`) correspondent aux périodes hors exécution, entre deux séances et pendant la Pause. Ce ne sont pas des trous en cours d'exécution.

**Non démontré :**
- **Exactitude (AC01) :** la distance réelle du parcours est inconnue.
- **Origine de la Pause de 12:50:44 :** à confirmer (geste de Hermann ou autre). Elle précède de 12 ms un passage `inactive`.
- **Signaux :** émission seulement ; l'audibilité dépend du témoignage de Hermann.

**Pause de 12:50:44 (précision de Hermann : « J'ai dû réouvrir la page après ») :**
- **Source dans le code :** un signal `PAUSE` n'est émis que pour une Pause `reason: "USER"` (`ExecutionService.ts:455`). Le gestionnaire d'arrière-plan d'`ExecutionScreen` est neutralisé dans cette variante ; de plus, il ne réagit qu'à l'état `background`, arrivé ici à 12:50:45.583, après la Pause.
- **Interprétation (plausible, non démontrée) :** appui involontaire sur le bouton Pause au moment de verrouiller l'écran ou de ranger le téléphone, juste avant le passage `inactive` (+12 ms).
- **Reprise :** Hermann a rouvert l'application et relancé la séance à 12:54:25.
- **Conséquence pour AC04 :** l'essai écran verrouillé doit éviter tout contact avec l'écran au verrouillage. Ce n'est pas un défaut du suivi GPS.
- **Confirmé par Hermann :** « Oui j'ai appuyé sur pause ». La Pause de 12:50:44 est un geste volontaire. Le comportement observé (fenêtre fermée, suivi arrêté, reprise sans corde) est conforme à AC05.

**Signaux non entendus (déclaration de Hermann, deuxième essai) :**
- Le journal montre les signaux émis (`SIGNAL_EMITTED`, 7 à 36 ms de retard). La délégation `onSignal` → `ExecutionSignalAdapter.play` est inchangée (diff de `SessionServiceProvider.tsx`).
- **Cause démontrée pour les signaux émis en arrière-plan :** la session audio d'exécution est ouverte avec `shouldPlayInBackground: false` (`src/infrastructure/audio/ExecutionSounds.ts:58`, code de production non modifié par le spike). Écran verrouillé, les sons ne peuvent donc pas être joués. C'est un blocage pour la partie sonore d'AC04. [Remplacé le 05/12/2026 : contredit par le cinquième essai, où les sons ont été entendus écran verrouillé ; voir « Cinquième essai : audibilité ».]
  - Le lever demande de modifier le mode audio pour la variante spike : changement hors du plan approuvé, soumis à autorisation (`CHANGE_REQUEST_REQUIRED`).
- **Signaux émis application active, cause indéterminée :** compte à rebours de 12:48:27 à 12:48:31, transition de 12:56:23. Pistes : volume, téléphone en poche, bruit, réglages sonores du profil de « Routine GPS » (installation neuve, valeur par défaut `soundsEnabled = true`). Vérification proposée : écran de diagnostic des sons et compte à rebours écouté écran allumé, avant le départ.
- **Distance réelle du deuxième essai :** inconnue (Hermann). Essai comparatif proposé avec Runkeeper en parallèle. Runkeeper est une référence GPS indépendante, pas une vérité terrain.

## Recette du 05/12/2026 : troisième essai (extérieur, 13:06–13:09 UTC, Runkeeper en parallèle)

**Configuration :** même séance, rôle CIBLE, objectif 400 m, seuils par défaut. Permission en arrière-plan toujours refusée. Journal exporté par Hermann, sans coordonnées.

**Ce que le journal démontre :**
- **Durée de la Série :** fenêtre ouverte à 13:06:10.850, franchissement à 13:08:50, soit environ 159 s et une vitesse moyenne d'environ 2,5 m/s.
- **Points :** 29 acceptés, 131 sous le pas, aucun rejet. Précision médiane 14,2 m, délai du premier point 173 ms, écart maximal 1,0 s.
- **Franchissement :**
  - mesure finale 406,1 m ;
  - franchissement interpolé à 13:08:47.720 (instant d'acquisition) ;
  - `NEXT` demandé à 13:08:50.080, `APPLIED` 9 ms plus tard.
- **Retard de déclenchement :** 2,36 s entre l'instant interpolé du franchissement et la demande, soit environ 6 m de dépassement à cette vitesse.
  - Cause : la granularité du pas anti-dérive. Avec une précision médiane de 14 m, un ajout n'a lieu que tous les 5 à 7 s, par pas de 14 à 17 m ; le dernier ajout est à 390 m (13:08:44), le suivant à 406,1 m.
  - Le dépassement possible va jusqu'à environ un pas, soit environ 15 m ou 6 s.
- **Repos :** points exclus (`NO_WINDOW`). Arrière-plan de 13:08:55 à 13:09:16 avec suivi maintenu.
- **Fin de séance (AC09, partiel) :** `FINISH` à 13:09:25.090, puis `TRACKING_STOPPED reason=STATUS_FINISHED` 44 ms plus tard.

**En attente de Hermann :**
- distance affichée par Runkeeper au déclenchement ;
- audibilité des signaux écran allumé.

**Audibilité des signaux, troisième essai (écran allumé, déclaration de Hermann) :**
- **Entendus :** compte à rebours initial, fin de Série (transition déclenchée par le GPS), fin de séance.
- **Signal de minute :** incertain.
- **Conclusion :** écran allumé, les signaux, y compris la transition GPS, sont joués. Les signaux non entendus du deuxième essai ne sont pas expliqués par un défaut de délégation.
- **Écran verrouillé :** le blocage `shouldPlayInBackground: false` reste valable. [Remplacé le 05/12/2026 : contredit par le cinquième essai, où les sons ont été entendus écran verrouillé ; voir « Cinquième essai : audibilité ».]

## Recette du 05/12/2026 : quatrième essai (extérieur, ligne quasi droite, Runkeeper en parallèle, 13:13–13:17 UTC)

**Routine GPS (journal, sans coordonnées) :**
- Série de 13:13:41.000 (ouverture de la fenêtre) à 13:16:08.083 (`NEXT APPLIED` à +7 ms), soit 147,1 s.
- 413,9 m mesurés au déclenchement ; franchissement de 400 m interpolé à 13:16:02.852.
- 27 points acceptés, 121 sous le pas, 1 rejet `OUT_OF_WINDOW` (point acquis avant l'ouverture). Précision médiane 14,2 m.
- Fin de séance : `TRACKING_STOPPED reason=STATUS_FINISHED` à 13:16:43.137.
- Suivi maintenu en arrière-plan pendant les bascules vers Runkeeper (13:13:40–13:13:51, ouverture de la fenêtre comprise ; 13:16:13–13:16:24, repos).

**Runkeeper (capture de Hermann) :** départ 14:13 heure locale (13:13 UTC), **0,43 km en 2:48**, allure 6:29/km, tracé quasi rectiligne.

**Comparaison (estimation, non démontrée) :**
- Les bascules d'application du journal (`inactive` à 13:13:22, retour à 13:13:29 ; `inactive` à 13:16:11.982) situent Runkeeper d'environ 13:13:25 à 13:16:13, ce qui est cohérent avec 2:48.
- Runkeeper inclut donc environ 16 s avant la Série (compte à rebours) et environ 5 s après le déclenchement.
- Runkeeper arrondit à 10 m (0,43 km, soit 425 à 435 m).
- Routine GPS : 413,9 m sur la Série seule. Écart avec Runkeeper de 11 à 21 m (2,7 à 5 %), dans le sens d'une sous-estimation par Routine GPS, ou nul si Hermann a marché pendant le compte à rebours ou après l'arrêt.
- Cohérent avec le seuil proposé de 5 %, sans valeur de preuve pour AC01 : Runkeeper n'est pas une vérité terrain et les intervalles diffèrent.

**Retard de déclenchement, confirmé et plus marqué :**
- 5,2 s entre le franchissement interpolé (13:16:02.852) et la demande (13:16:08.083), soit un dépassement d'environ 14 m au déclenchement (413,9 m pour un objectif de 400 m).
- Cause démontrée : le pas anti-dérive ≈ max(3, 0,5 × (14 + 14)) ≈ 14 m impose des ajouts toutes les 5 à 6 s ; dernier ajout avant l'objectif à 397,7 m (13:16:02.093), le suivant à 413,9 m.
- Ordre de grandeur : jusqu'à environ un pas (≈ 15 m ou ≈ 6 s) au-delà de l'objectif.
- Pistes, sans décision ni autorisation : déclenchement sur le franchissement estimé au lieu du dernier ajout, pas anti-dérive réduit pendant le mouvement, facteur de dérive à recalibrer (avec AC02). Toute modification relève d'une nouvelle autorisation ; les seuils restent des hypothèses de recette.

## Recette du 05/12/2026 : cinquième essai, écran verrouillé (AC04), 3 Séries, Runkeeper en parallèle (13:25–13:33 UTC)

**Configuration observée dans le journal :** 3 Séries, rôle CIBLE, objectif **400 m** (et non 200 m comme envisagé), repos de 10 s entre les Séries, récupération finale de 30 s. Seuils par défaut. Permission : premier plan accordée, arrière-plan refusée, précise. Hermann immobile pendant le compte à rebours et les repos ; il déclare avoir marché 15 à 20 m à la fin, avant d'arrêter Runkeeper.

**Écran verrouillé, démontré par le journal :**
- Passage en arrière-plan à 13:25:15.070, 2,3 s après l'ouverture de la première fenêtre. Aucun `APP_STATE` ensuite jusqu'au retour `active` à 13:33:29.094, soit **8 min 14 s en arrière-plan sans interruption**, toute la séance comprise.
- Pendant toute cette durée :
  - points GPS reçus et traités environ toutes les secondes (`TICK_APPLIED`, âge du point de 75 à 104 ms) ;
  - aucun `PULSE_GAP` ; le seul relevé (13:25:03, 500 s) précède la séance et correspond à l'arrière-plan antérieur au départ.
- Les compteurs d'en-tête (5 écarts, maximum ≈ 27,5 min) couvrent, présomption non démontrée, la vie de l'application et non cette seule séance.
- Deux trous de points de 3 s et 5 s (13:32:58 → 13:33:06) pendant la récupération finale, hors fenêtre : sans effet sur la mesure.
- Le suivi est maintenu écran verrouillé avec la seule permission « Lorsque l'app est active », comme aux essais précédents.

**Transitions automatiques écran verrouillé (cœur d'AC04) : démontrées fonctionnellement.**

| Série | Fenêtre | Durée | Mesure | Franchissement interpolé → demande | Retard | Réponse |
|---|---|---|---|---|---|---|
| 1 | 13:25:12.754 → 13:27:37.081 | 144,3 s | 402,8 m | 13:27:36.045 → 13:27:37.080 | 1,0 s | `APPLIED` +12 ms |
| 2 | 13:27:47.081 → 13:30:15.081 | 148,0 s | 415,4 m | 13:30:09.589 → 13:30:15.081 | 5,5 s | `APPLIED` +11 ms |
| 3 | 13:30:25.081 → 13:32:48.081 | 143,0 s | 406,0 m | 13:32:45.117 → 13:32:48.080 | 3,0 s | `APPLIED` +8 ms |

- Les trois `NEXT` ont été appliqués en arrière-plan. Les transitions suivantes ont toutes eu lieu écran verrouillé :
  - `SERIES_PAUSE` ×2 ;
  - `POST_ACTIVITY_RECOVERY` ;
  - `SESSION_END` ;
  - `FINISH` ;
  - `TRACKING_STOPPED reason=STATUS_FINISHED background=true`, 39 ms après `FINISH`.
- Aucune Série supplémentaire, aucun double `NEXT`. Une seule fenêtre par Série (`#1`). Repos et récupération exclus (`NO_WINDOW`).
- Série 3 : un rejet `OUT_OF_WINDOW`, pour un point acquis 10 ms avant l'ouverture de la fenêtre ; l'ancre est prise au point suivant. Comportement attendu.
- Série 1 : un rejet `SPEED` à 13:26:40 (saut ponctuel). L'ajout suivant (+19,2 m en 2 s) reste plausible.

**Signaux écran verrouillé :**
- **Émis, démontré :** compte à rebours, minutes, transitions et fin, avec 6 à 27 ms de retard. Les minuteries JS s'exécutent donc en arrière-plan.
- **Audibles : non démontré.** Le blocage `shouldPlayInBackground: false` (`ExecutionSounds.ts:58`) reste la cause attendue. [Remplacé le 05/12/2026 : contredit par le cinquième essai, où les sons ont été entendus écran verrouillé ; voir « Cinquième essai : audibilité ».]
- **À confirmer par Hermann :** ce qu'il a entendu ou non, et comment il a su que chaque Série était terminée.

**Retard de déclenchement, confirmé sur trois Séries :**
- Retards de 1,0 s, 5,5 s et 3,0 s ; dépassements de 2,8 m, 15,4 m et 6,0 m.
- Série 2 : dernier ajout à 398,3 m (13:30:09.087), à 1,7 m de l'objectif, puis 6 s sous le pas avant l'ajout à 415,4 m. C'est le cas le plus défavorable du pas anti-dérive d'environ 14 m.
- Série 3 : dernier ajout à 385,1 m, puis 10 s sous le pas avant l'ajout à 406,0 m.
- La précision médiane est identique dans les trois Séries (14,2459… m) et dans les essais précédents. Il s'agit vraisemblablement d'une valeur quantifiée par iOS ; cette constante fixe le pas à environ 14 m.

**Comparaison Runkeeper (estimation, non démontrée) :**
- **Runkeeper :** départ 14:25 heure locale (13:25 UTC), **1,29 km en 8:59**, soit 1 285 à 1 295 m avec l'arrondi. En retirant les 15 à 20 m de marche finale déclarés, il reste environ 1 265 à 1 280 m.
- **Routine GPS :** 402,8 + 415,4 + 406,0 = **1 224,2 m** sur les seules fenêtres.
- **Écart :** environ 41 à 56 m (3,3 à 4,4 %), dans le sens d'une sous-estimation par Routine GPS, comme au quatrième essai (2,7 à 5 %).
- Runkeeper inclut ce que la fenêtre exclut : la course après le déclenchement jusqu'à l'arrêt réel (non connue, l'écran étant verrouillé) et tout déplacement pendant les repos. Runkeeper a aussi duré environ 38 s de plus que la séance (8:59 contre 8:21).
- Résultat cohérent avec le seuil proposé de 5 %, mais sans valeur de preuve pour AC01.
- **Batterie :** 62 % sur la capture, sans valeur de départ. Pas de mesure pour AC08.

**Statut AC04 après cet essai :**
- Suivi et transitions automatiques écran verrouillé : **démontrés** sur 3 Séries.
- Signaux sonores écran verrouillé : **non audibles attendus**, blocage hors plan soumis à autorisation.
- AC04 reste donc **partiellement conforme**.

**Cinquième essai : audibilité écran verrouillé (déclaration de Hermann) et correction d'analyse**

> « J'ai entendu les compte à rebours, les annonces. Pas de compte à rebours avant la fin des séries, arrêt direct sur la récupération. Pas de bip à la minute. »

- **Sons audibles écran verrouillé : constaté.** Comptes à rebours et annonces entendus pendant 8 min d'arrière-plan continu, y compris l'annonce de la transition déclenchée par le GPS.
- **Correction de mon analyse antérieure :** le « blocage `shouldPlayInBackground: false` » était une attribution erronée. Je l'avais présentée comme démontrée ; elle était seulement déduite du code, sans essai. Les trois mentions précédentes sont annotées comme remplacées, texte d'origine conservé.
  - Le réglage `shouldPlayInBackground: false` ne concerne que la session `expo-audio` (`ExecutionSounds.ts:58`).
  - Quand le module natif `react-native-audio-api` est présent, les sons passent par `ScheduledSounds`. Celui-ci règle la session iOS en catégorie `playback` (`ScheduledSounds.ts:50`), qui joue en arrière-plan tant que l'application reste active — ici, maintenue par le suivi de localisation.
  - Attribution **plausible**, non démontrée par une trace native.
- **Pas de bip à la minute : conforme au réglage par défaut.** Les signaux `MINUTE` sont bien émis (journal), mais le réglage par défaut « Toutes les minutes » est `sound: "NONE"` (`src/domain/preferences/guidanceSettings.ts:58`). L'installation neuve de « Routine GPS » applique ce défaut. Ce n'est pas un défaut du spike ; cela explique aussi le « signal de minute incertain » du troisième essai.
- **Pas de compte à rebours avant la fin d'une Série en distance : conséquence attendue.** Les bips des dernières secondes ne sont produits que pour une fin dont l'instant est connu d'avance. Une Série terminée par le GPS n'a pas d'instant de fin prévisible : le passage se fait directement à la phase suivante, avec son annonce.
  - Une éventuelle annonce d'approche (par exemple « 50 m restants ») serait une **règle produit non arbitrée** (classe C), hors du périmètre du spike. Aucune décision n'est prise ici.

**Statut AC04 révisé :** suivi, transitions automatiques et signaux sonores écran verrouillé **constatés sur un essai** (3 Séries, 8 min). La demande d'autorisation sur l'audio en arrière-plan devient sans objet pour cette configuration (bibliothèque de sons présente). Reste non vérifié : un essai plus long, et l'interaction avec une musique d'une autre application.

**Annonce d'approche de l'objectif de distance : souhait exprimé, non arbitré**

> Hermann, 05/12/2026, en réponse à « Prévenir à l'approche de l'objectif, par exemple « 50 m restants », serait une nouvelle règle à décider » : « oui, par exemple. »

- **Classement :** souhait produit (classe C), et non décision complète. Seuils, forme du signal (bip, voix) et réglage restent à fixer. Le spike n'en implémente rien (périmètre du `PLAN_APPROVED`).
- **Questions à trancher avant toute règle :**
  - seuil ou seuils d'approche, en mètres fixes ou en pourcentage ;
  - forme du signal : bips analogues aux dernières secondes, annonce vocale, ou les deux ;
  - réglage associé dans « Guidage sonore » et sa valeur par défaut ;
  - comportement si le seuil est franchi pendant le retard de déclenchement, qui peut atteindre environ 15 m.
- **Contrainte technique relevée par le spike :** avec un pas d'environ 14 m, l'instant de passage d'un seuil d'approche serait lui aussi connu avec un retard de 0 à 6 s. Cette contrainte est commune avec l'amélioration du déclenchement.
- **Suite :** à reporter dans la spécification du lot Distance qui suivra le spike, après arbitrage.

## Recette du 05/12/2026 : sixième essai, immobilité (AC02), écran verrouillé (13:48–14:00 UTC)

**Configuration :** même séance réduite à une Série, rôle CIBLE, objectif 400 m, seuils par défaut. Téléphone immobile, écran verrouillé de 13:48:51 à 14:00:33 (arrière-plan continu). Arrêt par **Pause** à 14:00:35 (et non par « Suivant ») : fenêtre fermée, `TRACKING_STOPPED reason=STATUS_PAUSED`. Lieu (extérieur ou intérieur) et batterie : en attente de Hermann.

**Résultat :**
- Fenêtre de 13:48:50.257 à 14:00:35.252, soit **11 min 45 s**.
- Distance comptée immobile : **30,0 m à 10 min** (13:58:50), **48,9 m à la fermeture**.
- Hypothèse de recette (< 50 m en 10 min) : respectée. La marge est faible : 48,9 m en 11 min 45 s. [Remplacé le 11/12/2026 : critère mal lu. Voir « Correction AC02 » en fin de rapport.]
- Le résumé indique `complet=false incomplet=LOSS` : la mesure a traversé une perte de signal, ce qui est le comportement attendu.

**Déroulé (démontré par le journal) :**
1. **13:48:52 → 13:55:39 (≈ 7 min) :** un point toutes les 5 à 7 s (âge 7 à 23 ms), tous sous le pas anti-dérive, donc **0 m**. Un trou de 17 s (13:50:34 → 13:50:52) dépasse `lossGapMs` (10 s) et provoque une nouvelle ancre, sans corde à travers le trou.
2. **13:55:39 :** la cadence passe brusquement à un point par seconde (âge 74 à 90 ms), ce qui suggère un changement de source de position côté iOS. Hypothèse plausible, non démontrée.
   - Deux sauts dépassent le pas : +12,5 m (13:55:40) et +17,5 m (13:55:54), soit 30,0 m.
3. **13:56:30 → 13:58:01 :** précision dégradée au-delà de 20 m, 149 rejets `ACCURACY` au total. 92 s sans point accepté (`écartMax = 92,2 s`), puis ré-ancrages à 13:58:02, 13:58:28 et 13:58:51. La perte n'est pas comblée.
4. **14:00:08 :** un troisième saut de +18,9 m, soit 48,9 m.

**Analyse :**
- Toute la dérive tient en **trois sauts isolés de 12 à 19 m**, pas en une accumulation lente. Le filtre anti-dérive (pas ≈ 0,5 × somme des précisions, soit environ 14 à 20 m) a écarté 207 petits déplacements. Seuls passent les sauts supérieurs au pas, qui coïncident avec la transition de source et les dégradations de précision.
- Points acceptés : 8 ; précision médiane 15,4 m (contre 14,2 m en course).
- Sur un objectif de 400 m, 49 m de dérive représentent environ 12 %. Cette dérive n'intervient que si l'utilisateur reste immobile pendant la fenêtre, ce qui n'est pas le cas d'usage visé.
- **Piste, sans décision ni autorisation :** rejeter un saut isolé dont la vitesse implicite est incohérente avec les points voisins, ou exiger deux points consécutifs concordants avant de compter. Un réglage `jitterFactor` plus élevé réduirait la dérive mais aggraverait le retard de déclenchement (voir les essais 3 à 5). Ce compromis est à calibrer, les seuils restant des hypothèses de recette.
- **AC02 :** conforme à l'hypothèse sur cet essai unique, avec une marge faible. La batterie (AC08) est en attente des relevés de Hermann. [Remplacé le 11/12/2026 : critère mal lu. Voir « Correction AC02 » en fin de rapport.]

**Annonce d'approche : réponses de Hermann (05/12/2026), décision produit**

> « 1. 100, 50, 10 / 2. Annonce vocale, un bip ne dit rien / 3. Une ligne dans guidage sonore, activée au départ. Je finaliserai dans Figma »

Réponse aux trois questions ci-dessus (Hermann les a intitulées « Concernant AC02 », mais elles portent sur l'annonce d'approche) :
- **Seuils :** 100 m, 50 m et 10 m restants.
- **Forme :** annonce vocale, sans bip seul.
- **Réglage :** une ligne dans « Guidage sonore », activée par défaut. Le rendu sera finalisé par Hermann dans Figma.

**Classement :** évolution validée (classe B) pour le futur lot Distance. Elle n'est pas implémentée dans le spike, faute d'autorisation, et le registre des décisions (chapitre 07) n'est pas modifié sur cette branche. Le texte ci-dessus est à recopier dans la spécification du lot Distance ou au registre à l'ouverture du lot.

**Points restant à préciser lors de la spécification (non tranchés ici) :**
- Objectif inférieur ou égal à un seuil (par exemple 80 m) : seuils sans objet ignorés ou non.
- Libellé exact de l'annonce, par exemple « 100 mètres », ainsi que sa langue et sa forme.
- Priorité ou fusion avec une autre annonce simultanée.
- Seuil de 10 m et granularité actuelle : avec un pas d'environ 14 m et un retard de 0 à 6 s (essais 3 à 5), le passage à 10 m restants serait souvent détecté au même point que la fin de Série, voire après. L'annonce « 10 m » est donc peu fiable tant que le déclenchement n'est pas amélioré.

**Sixième essai, batterie (déclaration de Hermann) :** 60 % avant et 60 % après, sur environ 12 min de suivi écran verrouillé.
- La consommation n'est pas mesurable à cette résolution, qui est de 1 % ; la seule conclusion est qu'elle est inférieure à 1 % pour 12 min.
- AC08 reste **non vérifié** : il faut un essai plus long (au moins 30 à 60 min) avec relevé avant et après, ou les statistiques de batterie d'iOS par application.
- Lieu de l'essai : toujours en attente.

**Sixième essai, lieu (déclaration de Hermann) :** téléphone **à l'intérieur**.
- Cette condition est défavorable au GPS : signal atténué, réflexions sur les murs, bascules probables vers la localisation Wi-Fi ou cellulaire. Elle concorde avec la précision médiane plus mauvaise (15,4 m contre 14,2 m) et les 149 rejets `ACCURACY`. Le lien de causalité avec les trois sauts reste plausible, non démontré.
- Cet essai n'est pas représentatif de l'usage visé, en extérieur. Il constitue plutôt un **cas défavorable** : 30 m à 10 min, sous l'hypothèse de 50 m. [Remplacé le 11/12/2026 : critère mal lu. Voir « Correction AC02 » en fin de rapport.]
- **AC02 extérieur non vérifié :** un essai immobile de 10 min dehors, à découvert, reste à faire pour couvrir le cas nominal.
- **Indicateur de signal (déclaration de Hermann) :** « deux barres ».
  - iOS n'affiche pas la qualité du GPS. Les barres de la barre d'état mesurent le réseau mobile.
  - La seule mesure de qualité de localisation disponible est la précision du journal : médiane de 15,4 m, avec des passages au-delà de 20 m.
  - Un réseau mobile faible peut dégrader l'aide à la localisation, mais n'explique pas à lui seul la dérive. Effet non démontré.

## Conclusion du spike proposée pour revue (05/12/2026)

**Décision de Hermann (05/12/2026) :** « Ok pour ce plan en trois étapes. Je ferai la sortie dehors sur la solution consolidée. »
1. Conclusion du spike rédigée ici et publiée sur l'Issue #465.
2. PR #466 laissée en brouillon, **non fusionnée** : le spike n'a pas vocation à rejoindre `main`.
3. Le lot Distance s'ouvrira dans l'application principale selon le protocole : spécification, plan, revue ChatGPT, `PLAN_APPROVED`, développement.

**Statut proposé :** `IMPLEMENTATION_READY_FOR_REVIEW` → clôture du spike soumise à la revue ChatGPT. Claude ne déclare pas la clôture.

### Verdict de faisabilité

**FAISABLE.** La distance GPS peut piloter la fin d'une Série sur iPhone, y compris écran verrouillé, avec la seule permission « Lorsque l'app est active ».

### Critères d'acceptation après recette iPhone (essais 1 à 6)

| AC | Statut | Preuve ou motif |
|---|---|---|
| AC01 précision | PARTIEL, indicatif | Écart de −3 à −5 % contre Runkeeper sur 2 essais (413,9 m contre 430 m ; 1 224 m contre environ 1 270 m). Runkeeper n'est pas une vérité terrain ; pas de distance connue. Reporté. |
| AC02 dérive immobile | CONFORME à l'hypothèse, cas défavorable | 30,0 m à 10 min, 48,9 m à 11 min 45 s, à l'intérieur, en 3 sauts isolés. Extérieur non vérifié, reporté. | [Remplacé le 11/12/2026 : critère mal lu. Voir « Correction AC02 » en fin de rapport.]
| AC03 « Suivant » manuel | NON VÉRIFIÉ | Reporté au lot Distance (branchement du spike destiné à être réécrit). |
| AC04 écran verrouillé | CONFORME sur 1 essai | 3 Séries, 8 min en arrière-plan continu : 3 `NEXT APPLIED`, fin de séance et arrêt du suivi ; sons entendus. Reste : essai plus long, musique d'une autre application. |
| AC05 repos, Pause, Réinitialiser | PARTIEL | Repos exclus (`NO_WINDOW`) ; Pause et reprise sans corde à travers la pause (essai 2). Réinitialiser et changement de côté non testés. |
| AC06 permission, perte de signal | PARTIEL | Perte de signal (`LOSS`, 92 s) et ré-ancrage sans rattrapage démontrés (essai 6). Refus de permission non testé. |
| AC07 Durée et EMOM | NON VÉRIFIÉ | Reporté. |
| AC08 batterie | NON VÉRIFIÉ | 60 % → 60 % en 12 min, soit moins de 1 % ; résolution insuffisante. Reporté. |
| AC09 arrêt, abandon, fermeture forcée | PARTIEL | Arrêt du suivi à `FINISHED` démontré (essais 3 à 5). Abandon et fermeture forcée non testés. |

### Constats techniques à reporter au lot Distance

1. **Retard de déclenchement :** de 1,0 à 5,5 s, avec un dépassement de 2,8 à 15,4 m. Cause démontrée : le pas anti-dérive d'environ 14 m (précision iOS quasi constante de 14,2 m). Pistes : déclencher sur le franchissement estimé, et adapter le pas pendant le mouvement.
2. **Dérive immobile :** elle tient en sauts isolés de 12 à 19 m, liés aux dégradations de précision ou de source. Piste : rejeter un saut non confirmé par les points voisins. Le compromis avec le retard de déclenchement reste à calibrer.
3. **Audio écran verrouillé :** fonctionne via la bibliothèque de sons courts (catégorie `playback`). Mon attribution antérieure à `shouldPlayInBackground` était erronée et a été corrigée.
4. **Configuration externe :** un identifiant d'application différent impose une déclaration Supabase (connexion Apple). Ce point n'avait pas été anticipé par le plan.
5. **Le journal** ne reporte pas les rôles appliqués dans son en-tête. C'est à prévoir dans l'outillage de recette du lot.

### Calibration du GPS pendant la recette du lot Distance (à inscrire au plan)

Demande de Hermann (05/12/2026) : « Pourrons-nous affiner le réglage du GPS pendant les tests du développement principal », puis « Oui, ajoute ces quatre points au rapport ».

1. **Réglages centralisés :** précision maximale, pas anti-dérive, délai de perte, etc., regroupés en un seul endroit, comme `recetteConfig` dans le spike, et modifiables sans toucher au reste du code.
2. **Écran de réglage et export du journal réservés aux builds de recette :** ajustement d'un seuil sur le téléphone, nouvel essai et envoi du journal, sans nouveau build. Absents de la version publiée, dont les valeurs sont figées.
3. **Journal sans coordonnées repris du spike**, avec les réglages appliqués dans l'en-tête (rôles et seuils) pour que les essais soient comparables.
4. **Étape de calibration explicite dans la recette :**
   - immobilité en extérieur ;
   - distance connue ;
   - retard de déclenchement ;
   - batterie.
   Les valeurs retenues deviennent les valeurs par défaut, avec leur justification tirée des journaux ; c'est un choix technique à consigner au chapitre 12.

**Réserves :**
- Un réglage de seuil prévu au plan approuvé ne demande pas de nouvelle approbation à chaque essai. Un changement de méthode en demande une, par exemple le rejet des sauts isolés ou le déclenchement sur le franchissement estimé.
- Une calibration sur un seul iPhone reste indicative : prévoir une marge, ou un contrôle sur un second appareil si possible.

### Décision produit reçue pendant la recette (classe B, non implémentée)

Annonce d'approche de l'objectif de distance : annonces **vocales à 100, 50 et 10 m restants**, une ligne dans « Guidage sonore » **activée par défaut**, rendu à finaliser par Hermann dans Figma. Points à préciser et réserve sur le seuil de 10 m : voir plus haut. À recopier dans la spécification du lot Distance ou au registre (chapitre 07).

### Reporté à la recette de la solution consolidée (décision de Hermann)

AC02 en extérieur, AC08 batterie sur 30 à 60 min, AC01 sur une distance connue, ainsi que AC03, AC05 (Réinitialiser), AC06 (refus de permission), AC07 et AC09 (abandon, fermeture forcée).

### État de livraison

- **Branche :** `spike/distance-gps-20261204`, à jour avec `origin`.
- **Code :** aucune modification de code depuis le commit d'implémentation `1ebe4e29`. Les commits suivants ne touchent que ce rapport.
- **Tests automatisés :** pas de nouvelle exécution depuis la livraison ; voir la section des tests en début de rapport.
- **Vérifications restant sur appareil réel :** voir « Reporté » ci-dessus.

## Correction AC02 (11/12/2026), à la suite de la revue indépendante finale

**Source :** revue `.github/orchestration/reports/2026-12-05_DISTANCE-GPS-SPIKE-FINAL-REVIEW.md` (commit `5022d5ff`, intégré sur la branche par fusion autorisée par Hermann le 11/12/2026, sans réécriture d'historique).

**Critère approuvé (plan, commentaire 7435604515) :** « AC02 : 10 min immobile, téléphone posé, objectif 50 m ; critère : dérive cumulée ≤ 10 m, 0 déclenchement. »

**Erreur de ma part :** j'ai lu « objectif 50 m » comme le seuil de dérive. En conséquence :
- j'ai fait conserver à Hermann un objectif de 400 m au lieu de 50 m ;
- j'ai qualifié le sixième essai de « conforme à l'hypothèse ».

Les quatre mentions correspondantes sont annotées comme remplacées, texte d'origine conservé.

**Verdict corrigé :**
- **Sixième essai (intérieur) : NON CONFORME.** Dérive cumulée de 30,0 m à 10 min, pour un maximum de 10 m.
- **Déclenchement :** avec un objectif de 50 m, la Série se serait terminée seule. La mesure était à 48,9 m à 11 min 45 s ; le seuil n'était donc pas encore atteint à la fermeture, mais la marge était de 1,1 m et le critère « 0 déclenchement » n'est pas démontré.
- **Extérieur : NON VÉRIFIABLE.** À refaire dans la recette du lot Distance, avec un objectif de 50 m, téléphone posé à découvert, 10 min.
- **Ligne AC02 du tableau de conclusion :** à lire « NON CONFORME (intérieur) ; extérieur non vérifié, reporté ».

**Autres réserves de la revue reprises pour le lot Distance (non corrigées dans le spike, qui n'est pas destiné à être fusionné) :**
- `DistanceCounter.addFix` met à jour la fraîcheur et les statistiques de qualité avant le rejet `SPEED` : un point aberrant peut faire passer la mesure pour à jour.
- `closeInterval` ne marque `NO_ANCHOR` qu'au-delà du délai : une Série courte sans aucun point peut apparaître complète. Il faut séparer distance nulle et absence de mesure.
- La dérive immobile doit être réduite par une amélioration du filtre (rejet des sauts isolés), à calibrer avec le retard de déclenchement.
