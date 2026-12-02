# 2026-12-02 — EXEC-MEDIA-ARRET-VIDEO (diagnostic, état bloqué)

## Objectif
Signalement de Hermann : « la solution vient de s'arrêter pendant l'affichage d'une vidéo » (écran d'Exécution, média livré par `5831eb9e`).

## Branche / commit de départ
`claude/admiring-babbage-5v0tzs` @ `5831eb9e`.

## Périmètre
Demandé : comprendre l'arrêt. Traité : relecture de `src/features/execution/media/ExecutionMediaZone.tsx` et du code natif iOS d'`expo-video` 57.0.5 (`ios/VideoPlayer.swift`, `ios/VideoModule.swift`). Aucun fichier applicatif modifié.

## Constats
- Différence avec la consultation de l'Éditeur (`MediaConsultation.tsx`, recettée) : l'Éditeur crée un lecteur avec sa source (`useVideoPlayer(uri)`) ; l'Exécution crée un lecteur vide (`useVideoPlayer(null)`) puis charge par `replaceAsync`, garde le lecteur pendant tout l'exercice, partage ce lecteur entre deux `VideoView` successifs (demi-écran / `Modal`), écoute `timeUpdate` toutes les 0,5 s et règle `volume` à chaque début / fin d'annonce vocale (lecture `expo-speech` simultanée).
- Code natif `replaceAsync` : remplacement sur le fil principal, garde `hasBeenReleased` ; aucun point de plantage évident à la lecture.
- Côté JS : appels non protégés sur le lecteur (`play()`, `player.duration` dans `timeUpdate`) ; une exception JS non capturée ferme l'application en build de production.

## Hypothèses non démontrées (aucune privilégiée sans trace)
1. Exception JS non capturée sur un lecteur libéré ou dans un écouteur.
2. Conflit de session audio iOS entre `expo-video` (lecture) et `expo-speech` (annonce) au moment d'une annonce.
3. Plantage natif lié à l'enchaînement `replaceAsync` / passage d'un `VideoView` à l'autre.
4. « S'arrêter » = arrêt de la lecture (et non fermeture de l'application) : à confirmer.

## Preuves manquantes / vérifications demandées sur iPhone
- Nature : application fermée, écran rouge, ou vidéo arrêtée seule ?
- Moment : avant Lecture, pendant la lecture en demi-écran, en plein écran, à une annonce vocale, au changement de média ou d'exercice ?
- Journal de plantage : Réglages › Confidentialité et sécurité › Analyses et améliorations › Données d'analyse, fichier `.ips` au nom de l'application à l'heure de l'arrêt (ou console Metro / Xcode si build de développement).
- Type de build (développement / TestFlight).

## Second arrêt (signalé par Hermann, 02/12/2026)

- Scénario : exercice « A créer » en cours d'Exécution, sans interruption, vidéo ouverte en plein écran ; l'application s'arrête.
- Points communs avec le premier arrêt : vidéo affichée pendant une Exécution qui tourne ; aucune action signalée au moment de l'arrêt.
- Relecture complémentaire : désabonnement du signal vocal correct (`subscribeVoiceSpeaking` rend la suppression de l'écouteur) ; le plein écran ne monte qu'un `VideoView` ; les commandes du cadre flottant sont des `Pressable` / `expo-image` sans composant natif particulier.
- **Précédent comparable** : `2026-11-21_DIAG-CPU-MEMOIRE.md` et `2026-11-22_DIAG-CPU-MEMOIRE-2211.md` — fermetures par iOS sans rapport de plantage, fil JavaScript saturé, mémoire croissante (55 à 140 Mo/min) **avant** tout code média d'Exécution. Attribution de l'arrêt actuel : **indéterminée** entre (a) ce problème antérieur, (b) une charge ajoutée par le média (décodage vidéo plein écran, rendus toutes les 0,5 s par `timeUpdate`), (c) un défaut propre au lecteur.
- Preuve nécessaire : liste « Données d'analyse » de l'iPhone à l'heure des deux arrêts (fichiers `RoutineBMAD-*.ips`, `*.cpu_resource-*.ips`, `JetsamEvent-*.ips`) et journal de Metro de la session.

## Éléments complémentaires (Hermann, 02/12/2026)

- Premier arrêt, de mémoire : exercice lancé, vidéo ouverte en plein écran, sortie de l'application puis retour.
- Trois messages de la console (LogBox, application servie depuis `C:\Dev\KODJO-SERVE`) :
  1. « Les rappels n'ont pas pu être programmés » — `prepareAsync` → `AccessClosedResourceException: Access to closed resource` (ExpoSQLite), depuis `PlanningService.ts:125` (deux fois) ;
  2. « Le Profil n'a pas pu être chargé » — `prepareAsync` → `SQLiteErrorException: Error code 21: bad parameter or other API misuse`, depuis `SessionServiceProvider.tsx:339`.
- Lecture : ces erreurs signifient que la connexion SQLite utilisée par ces lectures **était déjà fermée**. Dans le code, la base principale est ouverte et fermée par `SQLiteProvider` (expo-sqlite) dans `SessionServiceProvider` ; elle n'est fermée que si ce fournisseur est démonté (rechargement JavaScript, Fast Refresh d'un module dont il dépend, ou démontage de l'arbre racine). Une fermeture native de l'application (plantage, Jetsam) repartirait d'un processus neuf et ne produirait pas ces erreurs.
- Hypothèse **plausible** (non démontrée) : l'« arrêt » observé est un rechargement / remontage de l'arbre JavaScript (retour à l'écran de départ), pendant que des lectures en cours utilisaient l'ancienne connexion. Origine possible : rechargement par Metro (fichier modifié dans `KODJO-SERVE`), erreur JavaScript fatale en développement, ou remontage de la racine. Le lien avec la vidéo en plein écran n'est pas établi ; le retour au premier plan déclenche aussi `reclaimExecutionAudio` (session audio désactivée puis réactivée) pendant que le lecteur vidéo est actif — point à examiner si l'arrêt est natif.
- Question décisive posée : l'application s'est-elle fermée (retour à l'écran d'accueil de l'iPhone) ou est-elle restée ouverte en revenant à son écran de départ ?

## Rapport iOS fourni : `RoutineBMAD.cpu_resource-2026-12-02-231545.ips`

| Mesure | Valeur |
|---|---|
| Fenêtre | 23:12:48 → 23:15:45 (177 s), processus 5182, premier plan, sur batterie |
| Processeur | 90 s sur 177 s (51 %, seuil iOS 50 % sur 180 s) ; `Action taken: none` |
| Mémoire du processus | **2 699,81 Mo → 3 109,92 Mo (+410 Mo en 161 s, ≈ 150 Mo/min)** |
| Pile la plus lourde (22 échantillons) | fil à boucle propre (`pthread → Foundation → <F833B928…> (React.framework) → CFRunLoop`), puis React.framework et le moteur `<25EB07E0…>` (Hermes) |

- Même signature que les rapports de DIAG-CPU-MEMOIRE (21/11, 22/11) : fil JavaScript saturé par le rendu React, mémoire croissante. Le diagnostic symbolisé du 22/11 (`bb60133d`) a démontré que cette saturation est du rendu React exécuté **en mode développement** (`consoleTaskRun`), avant tout code média ; la vérification en mode production (Metro `--no-dev`, port 8084) restait à faire par Hermann.
- Ce rapport n'est pas un plantage : iOS n'a rien fait (`Action taken: none`). À 3,1 Go et +150 Mo/min, une fermeture par iOS pour excès de mémoire peu après est **plausible** (JetsamEvent non consulté).

## Attribution (règle du diagnostic historique)

| Élément | Introduit | Détecté | Attribution |
|---|---|---|---|
| Saturation du fil JS et mémoire croissante (rendu React en mode développement) | antérieur au 21/11 (rapports `cpu_resource` des 20/11 et 21/11) | DIAG-CPU-MEMOIRE (21/11), symbolisé le 22/11 (`bb60133d`) | **démontrée** comme problème antérieur au média |
| Rendus supplémentaires dus au média (état `timeUpdate` toutes les 0,5 s, contenu du plein écran redessiné avec le cadre flottant et les commandes) | `5831eb9e` (02/12) | ce diagnostic (lecture du code) | contribution **plausible** à l'accélération, non mesurée |
| Arrêt de l'application des 02/12 | — | Hermann | **indéterminée** : fermeture mémoire plausible ; erreurs SQLite « connexion fermée » compatibles avec un rechargement JS ; aucune preuve de plantage natif |

## Vérifications proposées (avant toute correction)

1. Liste « Données d'analyse » à l'heure de l'arrêt : présence d'un `JetsamEvent-2026-12-02-…` (fermeture mémoire) ou d'un `RoutineBMAD-2026-12-02-….ips` (plantage).
2. Même scénario (vidéo en plein écran pendant un exercice) avec Metro en mode production (`--no-dev --minify`) : si la mémoire reste stable, l'arrêt relève du mode développement.
3. Correctif ciblé possible dans le seul composant média, à autoriser : ne suivre la progression vidéo (`timeUpdate`) que lorsque le plein écran est ouvert, et éviter tout rendu du média lorsqu'il est masqué.

## Liste « Données d'analyse » du 02/12 (capture de Hermann, 23h46)

- Rapports de Routine BMAD : **un seul**, `RoutineBMAD.cpu_resource-2026-12-02-231545.ips`. **Aucun rapport de plantage** `RoutineBMAD-2026-12-02-….ips`.
- `JetsamEvent` : 02:59:33 et 17:39:27 seulement ; **aucun après 23h15**, donc aucune fermeture pour manque de mémoire enregistrée à l'heure du second arrêt.
- Lecture : comme le 22/11 à 21h12, l'arrêt n'a laissé ni plantage natif ni fermeture mémoire. Avec les erreurs SQLite « connexion fermée », l'hypothèse la mieux soutenue devient un **rechargement ou remontage JavaScript** (application de développement servie par Metro), et non un plantage du lecteur vidéo. Attribution au média : **indéterminée**, aucune preuve d'un défaut propre au lecteur.
- Le `JetsamEvent` de 17:39:27 pourrait correspondre au premier arrêt si celui-ci a eu lieu vers 17h40 : heure à confirmer, contenu à lire.

## JetsamEvent du 02/12 (fournis par Hermann)

| Rapport | RoutineBMAD | État | Fermé par iOS ? |
|---|---|---|---|
| `JetsamEvent-2026-12-02-025933.ips` | plus gros processus, 1 662 Mo (max 1 864 Mo) | suspendu | **non** (aucune raison de fermeture) |
| `JetsamEvent-2026-12-02-173927.ips` | plus gros processus, 1 536 Mo | actif | **non** (aucune raison ; iOS a fermé d'autres applications : Instagram, Radio France… `long-idle-exit`) |

- Aucune fermeture de RoutineBMAD par iOS le 02/12 ; aucun plantage enregistré. Les deux arrêts ne sont donc ni un plantage natif ni une fermeture mémoire **enregistrés**.
- Confirmé à nouveau : l'application occupe 1,5 à 3,1 Go selon le moment (problème DIAG-CPU-MEMOIRE, antérieur au média), au point d'être le plus gros processus de l'iPhone et de provoquer la fermeture d'autres applications.
- Hypothèse la mieux soutenue : rechargement / remontage JavaScript (erreurs SQLite « connexion fermée »). Prochaine preuve utile : journal de Metro (« Reloading », « Bundling », erreur) à l'heure d'un arrêt.

## Journal de Metro : indisponible

- Hermann (02/12) : aucun terminal PowerShell affichant Metro sur le PC. Metro (servant `C:\Dev\KODJO-SERVE`) a donc vraisemblablement été lancé en arrière-plan par une autre session (Claude Code locale) : son journal est dans la sortie de cette tâche, non accessible depuis cette session cloud (aucun dossier de l'ordinateur partagé).
- Déclencheur plausible supplémentaire du rechargement : redémarrage ou remplacement de ce Metro par une autre session (l'application se recharge alors et les lectures en cours trouvent la base fermée). Non démontré.
- Vérification proposée à Hermann : `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CreationDate, CommandLine` (heure de lancement de Metro comparée à l'heure des arrêts), ou demander le journal à la session qui l'a lancé.

## Processus Metro (relevé de Hermann)

- Un seul Metro : `expo start -c --port 8081` depuis `C:\Dev\KODJO-SERVE`, lancé le 02/12 à **13:56** (PID 25764 / 2412), en mode développement (ni `--no-dev` ni `--minify`).
- **Aucun redémarrage de Metro** près des arrêts (23h15) : cette cause de rechargement est écartée.
- Déclencheurs restants d'un rechargement / remontage sans redémarrage de Metro : Fast Refresh après modification d'un fichier source de `KODJO-SERVE` (autre session, mise à jour Git), ou erreur JavaScript fatale en développement. Vérification proposée : journal Git de `KODJO-SERVE` et fichiers de `src` modifiés le soir du 02/12.

## Conclusion (02/12/2026)

- Hermann : une session Claude Code locale **modifiait des fichiers** pendant les essais, dans le dossier servi par Metro (`C:\Dev\KODJO-SERVE`).
- Mécanisme : Metro (mode développement) applique toute modification de source par rechargement à chaud ; selon le module touché, l'arbre est remonté ou rechargé, `SQLiteProvider` ferme la base, et les lectures en cours échouent (« Access to closed resource », « Error code 21 »). L'utilisateur voit l'application revenir à son écran de départ.
- Attribution de l'arrêt : **rechargement provoqué par les modifications locales — plausible et fortement soutenu** (seule cause compatible avec : aucun plantage, aucune fermeture iOS, aucun redémarrage de Metro, erreurs de connexion fermée, session locale en écriture). Non démontrée à la seconde près (heures des fichiers modifiées non relevées).
- Média d'exécution (`5831eb9e`) : **aucun défaut démontré** ; la coïncidence avec la vidéo n'est pas causale selon les preuves disponibles.
- Recommandation : servir les essais sur iPhone depuis un dossier qu'aucune session ne modifie pendant le test (ou suspendre les sessions qui écrivent dans `KODJO-SERVE`).
- Reste ouvert, indépendant : consommation mémoire et processeur (DIAG-CPU-MEMOIRE, mode développement), et le correctif proposé de réduction des rendus du média (non appliqué, non autorisé).

## Suite proposée pour la mémoire (question de Hermann, 02/12/2026)

1. **Mesure décisive, sans code** : même scénario servi par un second Metro en mode production (`npx expo start --dev-client --lan --port 8084 --no-dev --minify` depuis le dossier servi), 15 à 20 min d'usage, puis nouveaux `cpu_resource` / `JetsamEvent`. Mémoire stable → coût du mode développement (React 19 en développement), invisible pour une version installée. Toujours croissante → défaut de l'application.
2. Si défaut de l'application : profil mémoire ciblé (instantanés du tas par l'inspecteur Hermes, à intervalle, sur l'écran en cause) pour nommer ce qui s'accumule, puis correctif ciblé autorisé.
3. Réductions déjà identifiées, sous autorisation : média d'exécution (`timeUpdate` seulement en plein écran, aucun rendu quand il est masqué) ; rafraîchissement de l'écran d'Exécution toutes les 250 ms qui redessine tout l'écran (baseline gelée : demande de changement nécessaire).
4. Déjà corrigé : empilement d'onglets en fin de séance du Catalogue (`dismissTo`, NAV-FIN-SEANCE-CATALOGUE, présent dans `ExecutionScreen.tsx`).

## Modifications réalisées
Aucune modification applicative ; ce rapport seulement.

## Tests
Aucun test applicable (diagnostic sans correction).

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-02_EXEC-MEDIA-ARRET-VIDEO.md`

## Commit final / état Git
Commit documentaire sur `claude/admiring-babbage-5v0tzs` (hash communiqué dans la conversation), arbre propre après push.
