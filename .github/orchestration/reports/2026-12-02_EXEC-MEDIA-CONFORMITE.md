# EXEC-MEDIA-CONFORMITE — Média de l'écran d'exécution d'un exercice : mise en conformité

**Statut : `SCOPE_EXPANSION_REQUIRED` — arrêt avant tout code (aucun fichier applicatif modifié).**

## Identification
- **Mission** : mettre le média de l'écran d'exécution d'un exercice en conformité avec D-203, D-216, D-611, D-627
  et `docs/CONCEPTION-EXECUTION-MEDIA.md` § 3 à 10. Classe A annoncée : corriger seulement les écarts constatés ;
  arrêt `CHANGE_REQUEST_REQUIRED` / `SCOPE_EXPANSION_REQUIRED` avant code si un écart exige une substitution ou un diff
  hors du composant média.
- **Branche de travail** : `claude/admiring-babbage-5v0tzs`, commit local de départ `aae8648`. Cette branche est déjà
  fusionnée dans `main` (merge `88d07b1d`) et a 448 commits de retard sur `main`.
- **Référence analysée** : `origin/main@8116d47d` (« docs: D-627 vidéo d'exécution, lecture continue au plein écran »),
  lue par `git show` / `git grep`, sans toucher à l'arbre de travail. L'avance rapide de la branche sur `origin/main` a
  été **refusée par le contrôle des permissions** de la session ; aucune autre opération Git n'a été tentée pour la
  contourner.

## Périmètre
- **Demandé** : vérifier les règles 1 à 9 et D-627, corriger seulement les écarts, tests ciblés, rapport.
- **Traité** : lecture des sources normatives et recherche du composant média d'exécution dans `main` et dans
  **toutes** les branches distantes. Aucun code écrit. Figma (`4997:6113`, `5588:4363`, `5009:6069`) non ouvert : la
  conclusion ne dépend pas du rendu ; aucune ouverture n'est nécessaire tant que le périmètre n'est pas arbitré.

## Sources lues
- `docs/CONCEPTION-EXECUTION-MEDIA.md` (main), § 1 à 14.
- Registre (chapitre 07, main) : D-203 (l. 571), D-216 (l. 603), D-611 (l. 3424), D-627 (l. 3528). **D-627 est déjà
  consignée** au registre et au § 7 de la conception (commit `8116d47d`) : rien à ajouter.

## Constat principal : la fonctionnalité n'existe pas dans le code
Preuves (sur `origin/main@8116d47d`) :
1. `src/features/execution/` (25 fichiers) ne contient **aucun** composant média, galerie, plein écran ou lecteur vidéo.
   Les seules occurrences de « media » dans `ExecutionScreen.tsx` (2 752 lignes) sont l'appareil photo de séance
   (`SessionPhotoCamera`, `SessionPhotoStore`), sans rapport.
2. Aucune occurrence de glissé / `Gesture` / `PanResponder` / bascule de vue dans `ExecutionScreen.tsx` : ni la
   permutation infos ↔ média (zone du bas), ni cadran ↔ gros chiffres (zone du haut, même D-611).
3. Aucune branche distante ne contient de fichier média sous `src/features/execution/`, ni de code citant
   D-203, D-216, D-611 ou D-627.
4. L'historique de `main` ne contient aucun commit d'implémentation (recherche `--grep` sur D-203/D-216/« plein écran
   média », `-S MediaConsultation` sur `src/features/execution`) : **jamais implémentée**, pas une régression.
5. Les données sont disponibles : l'Activité du plan d'exécution porte `media` (cf.
   `src/domain/execution/testing/simulation.ts`), mais aucun écran d'exécution ne l'affiche.
6. Le seul lecteur média existant est `src/features/activities/MediaConsultation.tsx` (Éditeur, PRE-4 story 4.5,
   AD-17/Q27) : `expo-video` natif en **plein écran natif immédiat**, sans galerie, sans navigation, et documenté
   « aucun lien avec le moteur d'Exécution ». L'architecture (`ARCHITECTURE-SPINE.md`, AD-17) le restreint à l'Éditeur
   et interdit un lecteur partagé.

## Écarts par règle

| # | Règle | État constaté | Nature |
|---|---|---|---|
| 1 | Zone du bas à deux vues, glissé, pas de ⇄, sans déplacement | absente | à créer |
| 2 | Un média, ordre, flèches, non circulaire, borne, pagination | absente | à créer |
| 3 | Affichage entier, ratio conservé | absente | à créer |
| 4 | Vidéo sans lecture automatique, bouton Lecture, son abaissé pendant la voix | absente ; l'abaissement exige un couplage avec `src/infrastructure/speech/ExecutionVoice.ts` | à créer, hors composant |
| 5 | Plein écran par le bouton d'extension, rotation, fond #0A0A0C, cadre flottant | absente ; le cadre flottant reprend l'état du moteur | à créer, hors composant |
| 6 | D-627 lecture continue | absente ; incompatible avec le patron de `MediaConsultation` (plein écran natif qui démarre la lecture, pause à la sortie) | à créer |
| 7 | Retour au même média ; fermeture en fin d'exercice | absente ; couplage aux transitions du moteur | à créer, hors composant |
| 8 | Mémoire par exercice pendant la séance | absente | à créer |
| 9 | Média introuvable | absente | à créer |

**Écarts corrigés : aucun. Écarts laissés : tous (1 à 9 et D-627).**

## Pourquoi arrêt `SCOPE_EXPANSION_REQUIRED`
La mission est cadrée comme une conformité de classe A sur un composant existant. Il n'y a pas de composant à corriger :
respecter les règles demande une **fonctionnalité nouvelle** dont le diff dépasse nécessairement le composant média :
- intégration dans la zone du bas de `ExecutionScreen.tsx` (baseline gelée, recettes successives, déjà 2 752 lignes) ;
- un geste horizontal sur la zone du bas, alors que la zone du haut a ses propres appuis (lancer, retenir, reprendre) ;
- couplage audio avec `ExecutionVoice` (abaissement du son) ;
- cadre flottant alimenté par la projection du moteur ;
- fermeture liée aux transitions d'étape ;
- état de séance (mémoire par exercice) ;
- une décision d'architecture : réutiliser `expo-video` hors de l'Éditeur, contre AD-17 « Éditeur seulement / pas de
  lecteur partagé ». Le plein écran ne peut pas être le plein écran natif de `VideoView` si le cadre flottant
  d'exécution doit lui être superposé ; il faudrait une vue plein écran KODJO (`Modal`) contenant un `VideoView`
  natif. C'est une **primitive native conservée** (pas de lecteur réimplémenté), mais un choix à valider.

Règle 8 du Change Control : « Tout diff dépassant le composant ciblé […] impose un arrêt `SCOPE_EXPANSION_REQUIRED` ».

## PRESERVE / CHANGE / FORBIDDEN (établis, non exercés faute de code)
- **PRESERVE** : `ExecutionScreen.tsx` et sa zone du bas (aucune modification) ; `MediaConsultation.tsx` et la galerie
  de l'Éditeur ; `ExecutionVoice.ts` ; moteur `src/domain/execution/**` ; `VideoPoster.ts`. **Démontré** : `git status`
  ne montre aucun fichier applicatif modifié ; seul ce rapport est commité.
- **CHANGE** (proposé, non autorisé) : nouveau composant de zone média d'exécution + vue plein écran ; points
  d'accroche dans `ExecutionScreen.tsx` ; abonnement du lecteur aux annonces de `ExecutionVoice`.
- **FORBIDDEN** : lecteur vidéo ou plein écran réimplémentés en composants React Native ; lecture automatique ;
  modification du moteur ou des instantanés ; bouton ⇄.

## Proposition pour l'arbitrage (à valider avant tout code)
1. Nouveau module `src/features/execution/media/` : vue média de la zone du bas (`expo-image` `contain`, `VideoView`
   natif sans contrôles natifs, bouton Lecture central, flèches, pagination, erreur discrète) ; vue plein écran
   (`Modal` plein écran, fond `#0A0A0C`, orientations autorisées, **même** `VideoPlayer` transmis au plein écran pour
   D-627, contrôles Lecture/Pause, progression, Fermer, cadre flottant) ; état de séance pur et testable (vue + index
   par exercice, réinitialisé à chaque séance).
2. Accroches minimales dans `ExecutionScreen.tsx` : glissé horizontal sur la zone du bas (geste
   `react-native-gesture-handler`, déjà présent), fermeture à la fin de l'exercice.
3. Abaissement du volume : événement début/fin d'annonce exposé par `ExecutionVoice`, sans changer le texte prononcé.
4. Décision à prendre : exception à AD-17 (lecteur natif aussi à l'Exécution) ; permutation de la zone du haut
   (cadran ↔ gros chiffres, même D-611) incluse ou non dans ce lot.
5. Tests ciblés listés par la mission, et vérifications sur iPhone (lecture continue au plein écran, bouton
   d'extension seul, rotation, cadre flottant, son abaissé pendant une annonce).

## Incohérence documentaire relevée (non corrigée, hors périmètre)
`CONCEPTION-EXECUTION-MEDIA.md` § 3, annotation de la puce « swipe » : « les boutons de bascule restent », en
contradiction avec D-611 (2) « Aucun écran d'exécution ne comporte de bouton ⇄ ». D-611 (2) prévaut ; l'annotation est
à corriger lors du lot d'implémentation.

## Hypothèses non démontrées
- Faisabilité de passer un même `VideoPlayer` d'un `VideoView` (demi-écran) à un autre (plein écran `Modal`) sans
  coupure sur iOS : plausible (le lecteur est indépendant de la vue dans `expo-video`), **à démontrer sur iPhone**.

## Tests
Aucun test applicable : aucun code modifié. Les tests ciblés demandés sont reportés au lot d'implémentation.

## Vérifications sur appareil réel
Sans objet tant que la fonctionnalité n'existe pas (liste reprise au point 5 de la proposition).

## Synchronisation code / documentation
Aucun code livré : rien à classer. Rien n'a été mis à jour dans la documentation (D-627 déjà consignée par `8116d47d`).

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-02_EXEC-MEDIA-CONFORMITE.md` (ce rapport, seul fichier).

## Commit final / état Git
Commit de livraison qui contient ce rapport, sur `claude/admiring-babbage-5v0tzs`, poussé ; arbre propre.
