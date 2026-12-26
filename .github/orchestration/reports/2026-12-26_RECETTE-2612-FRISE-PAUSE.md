# 2026-12-26 — RECETTE-2612-FRISE-PAUSE

## Mission

Écart de recette de Hermann (26/12/2026, captures iPhone) : « Ajouter une routine existante à un programme en mode cycle : après l'ajout on voit bien les cycles allégés, si on change la semaine allégée en mode Aucune séance, les séances restent affichées. Si j'enregistre le programme et que je l'ouvre, les séances en trop ont disparu de la frise. »

- Branche `fix/recette-2612-frise-pause`, créée depuis `integration/fortime-programmes-20261211` @ `3bf19f611`.
- Périmètre demandé : créneaux d'une routine modifiée dans le brouillon, sur la frise du programme. Périmètre traité : idem, plus la vérification d'une routine déjà rattachée passée à « Aucune séance » dans le brouillon.

## Analyse historique (avant correction)

- Parcours : programme en cycles enregistré → « Rattacher une routine existante » → planification de la routine → Semaines allégées « Aucune séance » → coche → frise du brouillon (sans enregistrer).
- Mécanismes en jeu :
  - `ca6f2a100` (17/12/2026) : les créneaux à venir d'une routine affichée « telle qu'elle sera » sont recalculés par `routineOccurrences` sur la routine du brouillon, au lieu des occurrences stockées.
  - `98678a426` (20/12/2026, D-711) : la Pause est un filtre de `routineOccurrences` qui exige `programDeloadDays`. Ce champ est rempli **seulement** au chargement par `SqliteRoutineRepository`, à partir du calendrier enregistré du programme de la routine.
  - `b087bae00` (26/12/2026) : la routine rattachée modifiée dans le brouillon est affichée par `attachedShown`, réglage des semaines allégées compris. La barre est donc coupée, mais aucune preuve d'écran ne portait sur les points des créneaux ; le test ajouté était au niveau service (`cycleAttach.recette2612.test.ts`).
- Cause démontrée par test d'écran : une routine rattachée dans le brouillon n'appartient pas encore au programme ; elle n'a donc pas de `programDeloadDays`, et `routineOccurrences` ne retire aucun créneau en Pause. Après enregistrement, le dépôt fournit ces jours, d'où la disparition à la réouverture.
- Introduction : combinaison de `98678a426` (jours allégés fournis par le seul dépôt) et `ca6f2a100` (créneaux recalculés sur la routine du brouillon). Détection : recette du 26/12, après que `b087bae00` a rendu le réglage visible sur la barre. Attribution : **démontrée** par le test qui échoue avant la correction.
- Dernier succès comparable : aucun. Le parcours « rattacher puis Pause, sans enregistrer » n'avait jamais été vérifié sur les points de la frise.
- Routine déjà rattachée (stockée) passée à « Aucune séance » dans le brouillon : test vert avant comme après (ses jours allégés viennent du dépôt).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : occurrences stockées et commencées ; barres et coupures de la frise ; programmes sans cycle ; paliers (D-719 en cours ailleurs, fichiers non touchés) ; écriture à l'enregistrement.
- CHANGE : créneaux recalculés d'une routine affichée « telle qu'elle sera » : jours allégés pris dans le calendrier du brouillon (programme en cycles seulement).
- FORBIDDEN : toute autre règle ; refactoring ; modification de `programPlanModel`, des paliers ou du dépôt.

## Synchronisation code / documentation

Classe **A** : le code rejoint D-711 (Pause : aucune séance pendant une phase allégée) et D-716 (la frise du brouillon montre la routine telle qu'elle sera). Aucun document modifié.

## Modifications

- `src/features/programs/ProgramSheetScreen.tsx` : `draftDeloadDays` (`deloadDays` + `deloadPhaseIds` du calendrier du brouillon) et `withDraftDeload`, appliqués uniquement dans le calcul des créneaux des routines prévisualisées. Le diff est minimal (10 lignes) et signalé : ce fichier est partagé avec la session D-719.
- `src/features/programs/__tests__/ProgramScreens.test.tsx` : deux tests d'écran, avec une vraie séance et un service des séances, car les créneaux ne s'affichent que pour une séance active.

## Tests

- Avant correction : « routine existante rattachée … Aucune séance » **échoue** (point du 20/08 présent) ; « routine déjà rattachée … » passe.
- Après correction : `ProgramScreens.test.tsx -t "frise du brouillon|rattach|cycle|allég|D-716|17/12"` : 15/15.
- `tsc --noEmit` : 0 erreur.
- Non lancé : le reste de `ProgramScreens.test.tsx`, hors du chemin modifié.

## Hypothèses non démontrées

- Si le calendrier du brouillon change (phases ajoutées sans enregistrer), une routine **non prévisualisée** garde les jours allégés enregistrés : non demandé, non traité.

## À vérifier sur iPhone

- Ligne du cahier « rattacher, Aucune séance, sans enregistrer : plus de créneau sur les semaines allégées ».

## Fichiers modifiés

- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport

## Commit et état Git

Commit de cette branche contenant ce rapport ; branche poussée, non fusionnée.
