# 2026-12-26 — D717-SEANCE-REALISEE

## Mission

Il s'agit de la demande de Hermann du 26/12/2026. La règle est au registre, chapitre 07, D-717, commit `1a32d4cf5` sur la branche de documentation.

- Séance réalisée, définition unique : terminée, partielle ou abandonnée.
- Les deux indicateurs du tableau de bord du programme comptent le même ensemble : les séances prévues par les routines actuellement rattachées, chacune une seule fois, d'après sa dernière exécution réalisée.

Contexte :
- branche `fix/d721-ressenti-ensemble`, partie de l'intégration `625603424` ;
- worktree `C:\Dev\KODJO-R2612-RESSENTI`.

## Les quatre comptages vérifiés

| Comptage | Avant | Traitement |
|---|---|---|
| « x / N séances » du tableau de bord (`PlanningService.periodProgress`) | Terminée ou partielle ; abandonnée exclue | **Aligné** : toute dernière exécution terminée (statut métier présent) compte. |
| « Ressenti » du tableau de bord (`ProgramService.carouselDetails`) | Toutes les exécutions du programme ayant un ressenti | **Aligné** : une colonne par séance comptée dans x, avec le ressenti de sa dernière exécution, les 8 plus récentes. Ne comptent plus les relances, les routines retirées ou supprimées, ni les exécutions sans séance prévue. |
| Verrouillage du début de routine, D-706 (`firstRealizedDates`) | Toute exécution terminée, abandonnée comprise (correction du 17/12/2026) | Déjà conforme (A). |
| « N séances » du déclenchement des paliers, D-708 (`levelCompletions`) | Créneau complété seulement (A09) | **Aligné** : tout créneau avec une séance réalisée compte. Seul un créneau sans exécution terminée est exclu. |

Hors des quatre comptages cités, rien n'a changé : le décompte « faites » du plan du programme (`programPlanModel`, état `COMPLETED`) reste tel quel.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - suivi de la douleur (colonnes de douleur inchangées) ;
  - D-706 ;
  - rendu du tableau de bord ;
  - plan du programme.
- **CHANGE** :
  - `PlanningService.ts` : `periodDone` donne les séances réalisées et les exécutions retenues, et `periodProgress` s'appuie dessus ;
  - `ProgramService.ts` : Ressenti limité aux exécutions retenues dans x quand la douleur n'est pas suivie ;
  - `RoutineLevelService.ts` : `levelCompletions` compte tout créneau réalisé.
- **FORBIDDEN** : respecté. Aucun autre comptage modifié, aucun refactoring.

## Synchronisation code / documentation

- **Classe B.** La source normative est D-717, `1a32d4cf5`, sur la branche de documentation. La copie de l'intégration n'est pas réécrite.
- Formulations remplacées, annotées dans le code et les tests :
  - A09 « partiels et arrêtés exclus » ;
  - « arrêtées exclues » (PROG 7f) ;
  - « toutes les exécutions du programme ayant un ressenti ».

## Tests

- `programActiveCarousel.d721.test` :
  - séances terminée et partielle comptées dans x, chacune avec sa colonne ;
  - relance avec deux ressentis : une colonne, la dernière ;
  - dernière exécution sans ressenti, exécution sans séance prévue, routine retirée : aucune colonne ;
  - séance abandonnée avec ressenti : x + 1 et sa colonne.
  - 19/19 passés.
- `routineLevels.persistence.test` : D-717, séances abandonnée et partielle comptées pour le passage de palier, créneau en cours non compté.
- `ProgramService.test` : PROG 7f, séance abandonnée comptée (3/10).
  - Avec la suite des paliers : 48/48 passés.
- `npx tsc --noEmit` : 0 erreur.
- Suite `jest src/features/programs src/features/planning` : 845 tests, 844 passés, 1 ignoré, 0 en échec (le test « D-703 fin fixe » qui dépassait son délai est passé cette fois).

## À vérifier sur iPhone

1. Abandonner une séance du programme avec un ressenti : x augmente de 1 et le Ressenti montre sa colonne.
2. Relancer une séance deux fois avec deux ressentis différents : une seule colonne, avec le dernier.
3. Routine avec paliers en mode N séances : une séance abandonnée compte pour le passage au palier suivant.
