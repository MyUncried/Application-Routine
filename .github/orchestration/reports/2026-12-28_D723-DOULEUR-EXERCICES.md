# D723-DOULEUR-EXERCICES — Fin de séance : douleur rattachée aux exercices (28/12/2026)

## Objectif

Demande de Hermann du 28/12/2026 (classe B, registre D-723 déjà à jour) : sur l'écran de fin de séance (terminée, partielle, arrêtée),
quand le suivi de la douleur s'applique (`painOption`), rattacher la douleur de fin de séance de 6 à 10 aux exercices désignés
(carrousel « Quand as-tu eu mal ? », sélection obligatoire), afficher le repère de la douleur d'avant la séance, et enregistrer le
niveau unique rattaché aux mouvements (identifiant de définition), effacé par « Effacer les relevés » (D-551).

## Branche et commit de départ

- Branche : `feat/d723-douleur-exercices` (worktree `C:\Dev\KODJO-D723`).
- Départ : `origin/integration/fortime-programmes-20261211` @ `8c1b3111e`.

## Périmètre demandé / traité

| Point | Demandé | Traité |
|---|---|---|
| 1. Douleur 6–10 : ligne « Quand as-tu eu mal ? » + lien « À tous les exercices » (coche tout / décoche tout) | oui | oui |
| 1. Carrousel horizontal des exercices réellement faits (photo 72, coins 12, nom sur une ligne tronquée), sélection multiple (contour blanc 3, coche blanche) | oui | oui |
| 1. Enregistrer désactivé sans exercice coché, sans message | oui | oui |
| 1. Douleur ramenée à 5 ou moins : carrousel retiré, sélection effacée | oui | oui |
| 2. Repère (triangle blanc, sans texte) sous la valeur notée avant la séance ; aucune présélection | oui | oui |
| 3. Enregistrement : niveau unique `painAfter` + identifiants de définition de mouvement ; effacé par « Effacer les relevés » | oui | oui (migration 082) |
| 4. Affichage « Mouvements associés à la douleur » du détail Douleur | hors périmètre | non traité |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE (vérifié) : échelle (`PainScale` sans `marker` : rendu identique ; seule une prop facultative ajoutée), ressenti, commentaire,
  photo, règles d'enregistrement quand la douleur vaut 5 ou moins ou n'est pas suivie (`painMovementIds` absent de l'entrée et de
  l'écriture ; tests existants `endSession.*`, `beforeSession.d577` — appel exact de `finalizeExecution` à douleur 1 inchangé — verts).
- CHANGE : carrousel et lien sous l'échelle (fondu standard `FadeView`, durées de `motion.ts`), condition de « Enregistrer », repère sous
  l'échelle, table `execution_pain_movements`, effacement D-551 et suppression d'une Exécution étendus à cette table.
- FORBIDDEN (respecté) : aucune modale ; sélection obligatoire de 6 à 10.

## Analyse historique (commits concernés)

- `ca4b8f63c` — douleur « avant » stockée (`recordPainBefore`, migration 043).
- `9829be1ad` — écrans de fin de séance D-578 à D-581, `PainScale`, douleur « après » (migration 044).
- `f7f205b72` — fin de séance à chaque séance d'un parcours (douleur après de la séance N = douleur avant de N+1).
- `128fee0e8`, `a63b3efeb` — suppression de l'Exécution (D-683), passage de palier (D-710) : mêmes écrans, non modifiés ici.
Aucun défaut ni régression en cause : évolution validée.

## Constats et décisions techniques

- Exercices « réellement faits » (`painExercisesOf`, `endSession.ts`) : occurrence atteinte dont une série est allée à son terme
  (`COMPLETED`) ou a duré (temps actif > 0), hors `SKIPPED` ; une occurrence jamais atteinte ne produit aucun résultat. Un exercice joué
  à plusieurs tours n'apparaît qu'une fois, dans l'ordre d'exécution. [Interprétation technique de « sauté » et « non commencé ».]
- Nom, `sourceMovementId` et premier média (ordre de la galerie, vue retenue) lus dans l'instantané figé au lancement ; vignette par le
  composant partagé `MediaPreview` (cadrage `crop`), miniatures préchargées à l'ouverture (`useMediaPreviewsReady`, sans attente).
- Repère : douleur enregistrée par `recordPainBefore` pour l'Exécution affichée (état posé après l'écriture réussie) ; placé 4 pt sous la
  case choisie agrandie (58 de haut) pour rester visible quand la même valeur est choisie ; place réservée sous l'échelle seulement
  quand le repère existe.
- Coche : rond blanc 20 avec trait de la couleur du cadre (relevé Figma `16133:30588`/`16133:30589`), en fondu.
- Persistance : table additive `execution_pain_movements (execution_id, movement_id, recorded_at)`, clé (Exécution, mouvement),
  `ON DELETE CASCADE` ; écrite dans la transaction de finalisation (remplacement à chaque finalisation, rien à 5 ou moins) ; effacée
  par `erasePainReadings` (transaction avec les relevés) et par `discard`. `DATABASE_VERSION` 81 → 82 (aucun autre 082 trouvé sur les
  branches distantes et worktrees).
- Figma lu (lecture seule) : cadre `16133:30467` « P-Synthèse de séance — Terminée — Douleur rattachée aux exercices (proposition) ».

## Documentation (règle de synchronisation)

- Classe B, documentation déjà à jour : D-723 vérifié en lecture sur `origin/docs/programmes-paliers-reconciliation-20261210`
  (chapitre 07, « D-723 — Douleur de fin de séance rattachée aux exercices ») ; conforme au code livré. Aucun patch préparé.
- Remarque : le commentaire de `migrateDatabase.ts` pour la migration 078 cite « D-722 / D-723 (Hermann, 27/12/2026) » pour les filtres
  des catalogues — collision de numérotation dans un commentaire existant, non modifié (hors périmètre).
- Choix technique (table 082) : classe D, consigné ici et dans `constants.ts`.

## Tests

- `npx tsc --noEmit -p .` : OK.
- `npx jest --maxWorkers=2` sur `endSession.d723` (nouveau, 10 tests), `migration082.painMovements` (nouveau, 3 tests), `endSession.*`,
  `beforeSession.d577` (assertion du repère ajoutée au parcours), `ExecutionScreen.{amrapRemarques,arretCompteARebours,chain,suppressionSynthese}`,
  `ProgramService.test` : 134 + tests verts.
- Tests de schéma (version 82 : 56 fichiers mis à jour, listes de tables de 031/033, lecture directe dans 045) : 60 suites vertes sur 61.
  Échec préexistant non lié : `migration041.hiit.test.ts` attend `user_version` 76 après migration complète (déjà en échec au départ,
  `git show 8c1b3111e:…` ligne 77).
- Affichage en un temps : test `displayInOneStep` (échelle et repère au premier rendu).
- ESLint sur les fichiers touchés : aucune erreur ajoutée (4 erreurs préexistantes dans `ScreenFade` d'`ExecutionScreen.tsx`, identiques
  au départ). React Compiler (`rc.js`) : `EndSessionScreen`, `PainExerciseItem`, `PainScale` compilés ; KO d'`ExecutionScreen`
  identiques au départ.

## Hypothèses non démontrées / à clarifier

- Douleur de 6 à 10 sans aucun exercice fait (séance arrêtée avant le premier exercice, ou Exécution reprise sans instantané préparé) :
  pas de carrousel, « Enregistrer » n'est pas bloqué (sinon impossible d'enregistrer). À CLARIFIER si un autre comportement est voulu.
- Exercice d'un instantané sans filiation (`sourceMovementId` nul, antérieur au modèle MFN) : proposé et cochable, mais aucun mouvement
  enregistré pour lui.

## À vérifier sur iPhone

Douleur 6 → carrousel et Enregistrer désactivé ; cocher un exercice → Enregistrer actif ; « À tous les exercices » coche puis décoche
tout ; revenir à 5 → carrousel masqué ; repère présent après une douleur notée avant la séance le même jour. Rendu (photos, coche,
alignement du lien) : contrôle de Hermann.

## Fichiers modifiés

- `src/features/execution/EndSessionScreen.tsx`, `PainScale.tsx`, `ExecutionScreen.tsx`, `endSession.ts`
- `src/domain/feedback/ExecutionFeedbackRepository.ts`, `src/domain/programs/ProgramRepository.ts`, `src/features/programs/ProgramService.ts`
- `src/infrastructure/database/migrations/migration082.ts` (nouveau), `migrateDatabase.ts`, `constants.ts`
- `src/infrastructure/database/repositories/SqliteExecutionFeedbackRepository.ts`, `SqliteProgramRepository.ts`, `SqliteExecutionRepository.ts`
- `src/shared/i18n/resources/frExecution.ts`, `enExecution.ts`
- Tests : `endSession.d723.test.tsx` et `migration082.painMovements.test.ts` (nouveaux), `beforeSession.d577.test.tsx`, version 82 dans
  les tests de schéma.

## Commit final et état Git

Voir le commit de livraison sur `feat/d723-douleur-exercices` (ce rapport y est inclus) ; rien poussé, rien fusionné.
