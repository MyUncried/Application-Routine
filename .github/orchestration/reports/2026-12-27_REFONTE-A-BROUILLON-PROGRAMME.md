# 2026-12-27 — REFONTE-A-BROUILLON-PROGRAMME

## Identifiant et objectif

Refonte A, demandée par Hermann le 26/12/2026 (réponse « A », conditions 1 à 11, puis le message sur la suppression). Objectif : un seul objet « brouillon du programme », calculé par la même logique que l'enregistrement. Tous les lecteurs de l'écran du programme lisent cet objet. C'est une refonte interne, sans changement de règle ni de rendu.

## Branche et commit de départ

- Branche `refactor/brouillon-programme`, dans le worktree `C:\Dev\KODJO-BROUILLON`.
- Départ : `543665758` (tête de `integration/fortime-programmes-20261211`).

## Périmètre demandé

Conditions 1 à 11 de Hermann (26/12/2026), plus : « la suppression d'une routine, comme toute action après avoir ouvert le programme, n'est confirmée qu'à l'enregistrement des modifications du programme ».

## Périmètre réellement traité

### Le brouillon
- `ProgramService.applyEdit(scope, edit, check)` est désormais le corps unique de l'enregistrement.
- `commitEdit` l'exécute dans la vraie transaction.
- `draft()` et `withDraft()` l'exécutent dans une transaction annulée (`DraftRollback`) : rien n'est écrit.
- `exclusive()` fait passer prévisualisations et enregistrements l'un après l'autre.
- Tout ce que l'enregistrement faisait après coup a été déplacé dans `applyEdit` : paliers (`saveMatrix`), `adoptCycleSchema` et `extendCycleLevels` (D-719), consolidation, suppressions (`edit.remove`, terminées à la date du jour), rafraîchissement des créneaux. Le brouillon contient donc exactement ce qui sera écrit, y compris la conversion en schéma de cycle (D-719) et les cycles suivants.
- `ProgramDraftState` regroupe le programme, les versions de calendrier, les routines du programme, le plan (agenda), les synthèses de paliers, les débuts de paliers et `differs`. `differs` compare l'état avant et après l'application, dans la même transaction (programme, versions, routines touchées, paliers).

### Lecteurs branchés sur le brouillon
1. Bouton « Enregistrer » : `changed` vient de `differs`.
2. Croix du programme et « Terminer la phase » (A07) : même état `changed`.
3. Cartes de routine : ligne planning (routine lue dans `draftState.routines`) et ligne paliers (`levelSummaries`).
4. Frise des séances : `draftState.plan` (occurrences, séances réalisées, `startedOn`).
5. Frise des paliers : `draftState.levelStarts`.
6. Synthèse des paliers et structure partagée (versions du calendrier, jalons) : `shareProgramDraftStructure`, alimentée par le brouillon.
7. Fenêtre Paliers ouverte depuis le programme : éditeur lu par `read` dans le brouillon (`RoutineLevelService.bound(scope)`).
8. Planification ouverte depuis le programme : ligne « Paliers » lue par `read` dans le brouillon.

Hors de l'écran du programme (Agenda, Historique, tableau de bord D-717) et hors programme (routine seule), rien ne change : la lecture se fait sur l'état enregistré.

### Supprimé (patchwork)
- `followedRoutines`, `withMilestones`, `withDraftDeload`, `draftCycles`, `changedLevelsSummary`.
- Le recalcul `planOccurrences` et `previewedRoutineIds`.
- La boucle `deleteRoutine` après l'enregistrement.
- La surcouche `pendingLevels` / `pendingMatrix` de `levelStarts` (e64109add).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - toutes les règles et tous les rendus de l'écran du programme, de la planification et de la fenêtre Paliers ;
  - D-716 : les coches imbriquées valident dans le brouillon, les croix abandonnent ;
  - D-712, D-718 : actions immédiates avec confirmation ;
  - le dialogue de la croix (Confirmer/Annuler, décision r2512) ;
  - la routine seule (hors programme) ;
  - Agenda, Historique, tableau de bord.
  - Preuve : les 21 fichiers de tests existants concernés passent sans changement d'attente fonctionnelle. Seules les attentes de synchronisation ont été adaptées : `await flush()` et appels espionnés.
- **CHANGE** : la source interne des lecteurs, désormais le brouillon unique. La suppression d'une routine est écrite dans la transaction de l'enregistrement (`edit.remove`), conformément au message de Hermann. Avant, elle était écrite juste après le commit.
- **FORBIDDEN** : aucune nouvelle règle, aucun champ, aucune primitive remplacée, aucune écriture hors « Enregistrer ».

## Classes (synchronisation code/documentation)

- **D (technique)** : la refonte interne.
- **A** : la suppression écrite à l'enregistrement rejoint D-716 et le message de Hermann du 26/12/2026.
- Documents mis à jour : aucun.

## Analyse historique

- Parcours : modifications du programme et lecture par les lecteurs de l'écran.
- Avant D-716, la planification écrivait directement en base, et chaque lecteur relisait la base.
- Depuis D-716 (validation dans le brouillon), les lecteurs ont été adaptés un par un, chacun avec son propre recalcul :
  - `followedRoutines` (lot 2) ;
  - `withMilestones` (15/12) ;
  - `cycleAttachedRoutine` (25/12 M) ;
  - versions `programDraftStructure` (points 101/145) ;
  - `withDraftDeload` (26/12) ;
  - `changedLevelsSummary` (D-716) ;
  - surcouche `pendingMatrix` (e64109add, 26/12).
- Introduction du défaut : chaque recalcul ne reproduisait qu'une partie de l'enregistrement. Par exemple, la surcouche des paliers ignorait `adoptCycleSchema` et `extendCycleLevels`. Pour le constat 2 (cycles), l'explication est plausible : seul P1 apparaissait par cycle.
- Constat 1 (pas d'« Enregistrer » en programme libre) : non reproduit. Les tests de non-régression, joués avec la vraie fenêtre Paliers ouverte depuis la planification, passent sur `543665758` comme sur la refonte. La cause est donc **indéterminée**. La refonte supprime la classe de défaut (des lecteurs divergents) sans prouver la cause de ce cas précis.

## Preuves et tests

Nouveau fichier `src/features/programs/__tests__/ProgramDraft.refonteA.test.tsx`, 6 tests, sur les écrans réels :
- constat 1, en deux versions (relais et vraie fenêtre Paliers) : bouton actif, frise P1/P2, carte « 2 paliers », rien en base avant « Enregistrer », 2 paliers après ;
- constat 2, en deux versions (relais et vraie fenêtre Paliers) : P1 et P2 dans chacun des 3 cycles avant l'enregistrement ;
- état « modifié » : une planification validée sans changement laisse « Enregistrer » grisé et la frise inchangée ;
- fenêtre Paliers et planification rouvertes : paliers lus dans le brouillon, rien en base.

Résultats :
- 21 suites, 441 tests passent ; la dernière exécution de `ProgramScreens` et du nouveau fichier donne 119/119.
- `tsc --noEmit` : 0 erreur.
- Suites lancées : ProgramScreens, ProgramDraft.refonteA, ProgramNew.d704, ProgramSheet.dureeRepos.d702, RoutineLevelsSheet, cycleAttach.recette2612, cycleLevels.d711, cycleSchema.d719, deloadPause.recette2512, levelSchedule.d713, manualLevelPass, routineLevels.persistence, programLot1, programLot2.bornage, programMembership.lot4, programMilestones.phaseMove, ProgramService, PlanningScreen (integration, cycles.d711, programmeDeuxPlanifications), CalendarWeekScreen.integration.

### Performance (mesurée en Jest seulement)
- Le calcul du brouillon dans la transaction prend moins de 10 ms.
- Le nombre de rendus de la frise est identique à l'ancien code, à une unité près (par exemple 54 contre 55 sur le test le plus long).
- La suite est environ 1,5 fois plus lente en Jest. L'écart vient de l'attente du fil JavaScript et des tours d'`act` ajoutés, pas d'un calcul supplémentaire.

## Hypothèses non démontrées

- Durée du brouillon sur iPhone : SQLite natif sur une connexion dédiée, écritures suivies d'une annulation à chaque modification. Non mesurée.
- Sur iPhone, `withExclusiveTransactionAsync` utilise une connexion séparée. Toutes les lectures du brouillon passent par les dépôts de la portée de transaction (`raw.*`). En test, la connexion est unique : une lecture qui sortirait de la portée ne serait pas détectée.
- Cause du constat 1 : voir l'analyse historique.

## Exceptions connues

- Les acceptations de collision sont écrites après la transaction, comme avant.
- La durée du bandeau de contexte (`insertedRestDays`) est calculée à partir de la structure saisie, pas du brouillon.
- La frise se met à jour après un court délai, le temps du calcul asynchrone du brouillon.

## Éléments hors périmètre

Point 11, à traiter ensuite un par un et branchés sur le brouillon :
- premier palier « 0 séance » ;
- aucun palier par défaut en cycles ;
- dates du cycle ;
- semaine allégée D-720.

Question ouverte : « Aucune » + séance supplémentaire en semaine allégée.

## Vérifications à faire sur iPhone

- Constat 1 en programme libre : modifier seulement les paliers d'une routine enregistrée doit faire apparaître « Enregistrer ».
- Constat 2 en programme en cycles : la frise doit montrer tous les paliers dans chaque cycle.
- Réactivité de l'écran du programme à chaque modification (lenteur éventuelle).
- La croix doit tout abandonner. Supprimer une routine puis fermer avec la croix : la routine doit être toujours là.

## Fichiers modifiés

- `src/features/programs/ProgramService.ts`
- `src/features/programs/RoutineLevelService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/programSheetRelay.ts`
- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/features/planning/PlanningScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/ProgramSheet.dureeRepos.d702.test.tsx`
- `src/features/planning/__tests__/PlanningScreen.programmeDeuxPlanifications.test.tsx`
- `src/features/programs/__tests__/ProgramDraft.refonteA.test.tsx` (nouveau)
- ce rapport

## Commit final et état Git

Voir le message de livraison : commit sur `refactor/brouillon-programme`. Une revue indépendante du diff est recommandée avant la fusion.
