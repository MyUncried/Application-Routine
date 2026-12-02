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

## Modifications réalisées
Aucune modification applicative ; ce rapport seulement.

## Tests
Aucun test applicable (diagnostic sans correction).

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-02_EXEC-MEDIA-ARRET-VIDEO.md`

## Commit final / état Git
Commit documentaire sur `claude/admiring-babbage-5v0tzs` (hash communiqué dans la conversation), arbre propre après push.
