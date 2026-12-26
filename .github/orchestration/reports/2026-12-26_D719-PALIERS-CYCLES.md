# 2026-12-26 — D719-PALIERS-CYCLES

## Identifiant et objectif

- Mission : D-719, « Paliers d'un programme en cycles : un schéma répété à chaque cycle » (demande de Hermann du 26/12/2026).
- Règle : registre ch. 07, D-719 (branche `docs/programmes-paliers-reconciliation-20261210`, commit `077de1ca3`) ; elle remplace, dans D-711, « un palier par charge, Par phase ». Figma : « PROG 14c Paliers d'une routine — Cycles avec allègement » (`15491:28371`).

## Branche et commit de départ

- Branche : `feat/d719-paliers-cycles`, créée depuis `origin/integration/fortime-programmes-20261211` à `81e2847d4`.
- Worktree temporaire `C:\Dev\KODJO-D719` (jonction `node_modules`), retiré en fin de mission.

## Périmètre demandé

CHANGE 1 à 8 (programme en cycles seulement) : schéma du cycle ; déclenchement (P1 au début de chaque charge, suivants par leur critère depuis le début du précédent, palier non atteint sauté) ; semaine allégée inchangée ; fenêtre Paliers (colonne par palier et par cycle, ligne « Cycle », renumérotation, filet, « Début charge ») ; routine créée depuis le « + » ; rattachement d'une routine à paliers ; ajout et suppression d'un cycle ; frise et Agenda appliqués au schéma de chaque cycle. PRESERVE : programmes sans cycle (D-715), règles D-707 à D-713, semaines allégées. FORBIDDEN : règle non citée, refactoring hors périmètre.

## Périmètre réellement traité

Tout le CHANGE, sauf les points listés « À CLARIFIER » (étiquette de l'Agenda, synthèse, routines rattachées avant D-719).

### PRESERVE / CHANGE / FORBIDDEN

| | Élément | État |
|---|---|---|
| PRESERVE | Routine sans programme ou programme sans cycle (avec ou sans phases) : dérivation, frise, fenêtre Paliers | inchangés — le mode schéma ne s'active que si le programme est en cycles **et** que les paliers sont rattachés à une charge (`isCycleSchema`) ; test « programme sans cycle » |
| PRESERVE | D-707 à D-713 (palier du créneau, déclenchement par palier, figé, passage manuel, planification par palier) | chemins existants inchangés ; suite `routineLevels.test.ts`, `levelSchedule.d713`, `manualLevelPass`, `planningTracked` verts |
| PRESERVE | Semaines allégées (D-711) : réduction du palier en cours, rappel gris | inchangées ; `deloadPause.recette2512`, `PlanningScreen.cycles.d711` verts |
| PRESERVE | Routine créée depuis le « + » : un palier par charge (`cycleLevelMatrix`) | inchangé — c'est le schéma d'un palier recopié à chaque cycle (CHANGE 5) |
| CHANGE | Dérivation des passages, projection (frise), rattachement, cycle ajouté / supprimé, fenêtre Paliers | voir « Modifications réalisées » |
| FORBIDDEN | Agenda, synthèse, migration de données, autres écrans | non touchés |

### Modèle de données retenu (aucune migration)

Aucun changement de schéma de base. Le schéma de chaque cycle est porté par les tables existantes :
- `routine_levels` : une ligne par palier **et par cycle** ; `phase_id` = charge du cycle (déjà utilisée par « Par phase », migration 067) ; les paliers consécutifs d'une même charge forment un cycle ; le premier palier d'un cycle n'a pas de critère (`pass_value` NULL), les suivants gardent `pass_value` / `pass_unit`.
- `routine_level_natures` : le mode en vigueur (Après N séances, Après une durée) vaut pour les paliers suivants de chaque cycle (D-709 inchangé).
- Le mode schéma est déduit (programme en cycles + paliers rattachés à une charge) ; rien n'est stocké en plus.

## Constats

- Le code D-711 portait déjà un palier par charge rattaché à sa charge (`startPhaseId`) : le schéma d'un palier en est le cas particulier ; seul un schéma à plusieurs paliers par cycle demandait une dérivation propre.
- Le glissement D-711 du 22/12 (valeurs gardées, dernier palier « Non atteint ») contredit « un cycle supprimé emporte ses valeurs » de D-719 ; D-719, plus récente et explicite, est appliquée (À CLARIFIER 9 de la spec).

## Modifications réalisées

- `src/domain/planning/routineLevels.ts` : entrée `cycleSchema` ; `deriveCycleSchemaPassages` (P1 au début de chaque charge, repos intégré compris ; paliers suivants par leur critère, comptés depuis le début du précédent, pendant la charge seulement ; palier non atteint sauté ; règles A04 / repos inséré / A09 réutilisées) ; `opensCycle`, `cycleGroups`, `rankInCycle` ; projection : le premier palier d'un cycle n'est pas décalé à sa première séance.
- `src/features/programs/RoutineLevelService.ts` : `isCycleSchema`, `cycleSchemaFromLevels` (rattachement : premier cycle garde les identifiants, valeurs recopiées), `droppedCycleLevels` (remplace `glidedCycleLevels`), `extendedCycleLevels` recopie tout le schéma du cycle précédent ; dérivation (lecture sur brouillon comprise, rattachement non encore enregistré inclus), début de P1 à sa charge quel que soit le mode, pas de référence avant P1 dans le schéma ; frise renumérotée par cycle ; planification datée : début de charge et temps passé posés d'avance ; `adoptCycleSchema` ; éditeur : `cycleSchema`, `cycleLoadIds`.
- `src/features/programs/ProgramService.ts` : suppression d'un cycle → `droppedCycleLevels` ; rattachement → `adoptCycleSchema` avant la copie aux cycles ajoutés.
- `src/features/programs/levelMatrixDraft.ts` : `addSchemaLevel`, `deleteSchemaLevel` (même rang dans chaque cycle) ; valeurs et planification reportées à droite dans le même cycle ; critère d'un rang identique dans chaque cycle ; modes proposés Séances / Durée.
- `src/features/programs/RoutineLevelsSheet.tsx` : ligne « Cycle » (« Cycle N » / « CN »), en-têtes renumérotés, filet vertical entre cycles, « Début charge » au premier palier de chaque cycle, pastille limitée à Séances / Durée, ajout / insertion / suppression au même rang dans chaque cycle.
- i18n fr / en : `triggerLoadStart`, `cycleRow`, `cycleColumn`, `cycleColumnShort`.
- Tests : `routineLevels.d719.test.ts` (nouveau), `cycleSchema.d719.persistence.test.ts` (nouveau), `RoutineLevelsSheet.test.tsx` (describe D-719), `cycleLevels.d711.persistence.test.ts` (attendus remplacés : renumérotation, suppression d'un cycle).
- Documentation : `_bmad-output/d719-paliers-cycles/spec-d719.md` (À CLARIFIER), `_bmad-output/d719-paliers-cycles/integration-documentaire-registre.patch`.

## Synchronisation code / documentation

Classe **B**. D-719 est déjà au registre (branche docs). Propagation : D-711 point 6 et la ligne « Cycles avec allègement » de D-713 annotés « remplacé par D-719 » — patch **préparé, non appliqué**, `git apply --cached --check` sur un index temporaire à `077de1ca3` : APPLY_OK. Aucune autre formulation contraire trouvée dans `docs/` (recherche ciblée).

## Preuves et tests

- `npx tsc --noEmit -p .` : aucune erreur. `npx eslint` sur les fichiers modifiés et nouveaux : aucune remarque.
- Tests demandés par Hermann (Jest, `--maxWorkers=2`) :
  - `src/domain/planning/__tests__/routineLevels.d719.test.ts` — 3/3 PASS : passages effectifs (P2 après 3 séances réalisées de P1, P1 au début de chaque charge), palier non atteint sauté et semaine allégée, passages projetés.
  - `src/features/programs/__tests__/cycleSchema.d719.persistence.test.ts` — 6/6 PASS (base réelle) : schéma à 2 paliers sur 3 cycles (frise), palier non atteint, « seul le Cycle 2 change », rattachement d'une routine à 2 paliers « Après N séances » (P1 « Début charge », P2 4 séances), programme sans cycle (paliers tels quels), ajout et suppression d'un cycle.
  - `RoutineLevelsSheet.test.tsx`, describe D-719 — 2/2 PASS : ligne Cycle, renumérotation, « Début charge » / « 4 séances », filet ; ajout d'un palier dans chaque cycle.
- Fichiers de test qui importent directement les fichiers modifiés : `routineLevels.test.ts`, `RoutineLevelsSheet.test.tsx`, `PlanningScreen.cycles.d711`, `cycleAttach.recette2612`, `cycleLevels.d711.persistence`, `deloadPause.recette2512`, `levelSchedule.d713.persistence`, `manualLevelPass`, `planningTracked.persistence`, `routineLevels.persistence`, `CalendarWeekScreen.integration`, `PlanningScreen.integration`, `ProgramScreens` — tous PASS, sauf dans `ProgramScreens.test.tsx` : « D-703, fin fixe : supprimer une phase » (dépassement des 30 s, préexistant, déjà constaté le 26/12 avant cette mission) et le test suivant « D-703 : programme court » échoué par cascade (renderer démonté) — relancé seul : PASS.
- `cycleLevels.d711.persistence.test.ts` : deux attendus remplacés par D-719 (rangs de la frise renumérotés par cycle ; cycle supprimé qui emporte ses valeurs), annotés « [… — remplacé] ».
- Aucun test de migration (aucune migration).

## Hypothèses non démontrées

- Rendu de la ligne « Cycle » et du filet sur iPhone (largeur « Cycle N » / « CN », défilement synchronisé) : non vu sur appareil.
- Seuil « quand la place manque » fixé à 56 px de largeur de groupe (choix technique).
- Paliers passés d'un cycle supprimé (cycle déjà commencé) : laissés tels quels (règle existante des paliers figés).

## Éléments non corrigés ou hors périmètre

Voir `spec-d719.md`, À CLARIFIER 1 à 9 — notamment : Agenda « Palier N/M » et synthèse non renumérotés ; routines rattachées avant D-719 (dont « Tabata Burpee paliers ») non converties, aucune migration.

## Vérifications restant à faire sur iPhone

Les 5 points de recette de Hermann (Routine BMAD, après fusion dans l'intégration).

## Fichiers modifiés

- `src/domain/planning/routineLevels.ts`
- `src/features/programs/RoutineLevelService.ts`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/levelMatrixDraft.ts`
- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`
- `src/domain/planning/__tests__/routineLevels.d719.test.ts` (nouveau)
- `src/features/programs/__tests__/cycleSchema.d719.persistence.test.ts` (nouveau)
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`
- `src/features/programs/__tests__/cycleLevels.d711.persistence.test.ts`
- `_bmad-output/d719-paliers-cycles/spec-d719.md`, `_bmad-output/d719-paliers-cycles/integration-documentaire-registre.patch` (nouveaux)
- ce rapport

## Commit final et état Git

- Commit final : le commit de livraison qui contient ce rapport, sur `feat/d719-paliers-cycles` (hash communiqué dans le compte rendu de la mission), poussé sur `origin`.
- Non fusionné dans `integration/fortime-programmes-20261211` (consigne). État Git attendu après commit : arbre propre ; worktree `C:\Dev\KODJO-D719` retiré (jonction `node_modules` supprimée d'abord).
