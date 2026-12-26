# 2026-12-26 — Frise du programme : paliers du brouillon affichés avant l'enregistrement

- **Signalement de Hermann** : « un programme, tout type, je créé des paliers à une routine, valide les paliers et la planification. Les paliers n'apparaissent pas. Je sauvegarde et réouvre, ils apparaissent dans la frise. »
- **Départ** : intégration `9c5168a4c` ; branche `fix/frise-paliers-brouillon`.

## Historique (règle du 06/10)
- Le défaut a été introduit par D-716 (coche de la planification dans le brouillon du programme, 26/12). Depuis, les paliers validés restent dans `routineChanges` jusqu'à « Enregistrer ».
- Mais `levelStarts`, qui calcule les étiquettes P1, P2… de la frise, ne lisait que la base.
- La frise n'était donc à jour qu'après l'enregistrement. Attribution démontrée par le code.

## Modifications
- `RoutineLevelService.levelStarts` : paramètre `pendingMatrix`. Les paliers du brouillon sont appliqués en mémoire comme `saveMatrix` les enregistrerait (paliers, paramètres, valeurs, nature, passage `START` du premier palier) ; rien n'est écrit.
- `ProgramSheetScreen` : la frise passe à `levelStarts` les paliers et la routine du brouillon ; elle couvre aussi les routines planifiées depuis le programme.
- Le test `PlanningScreen.programmeDeuxPlanifications` corrige une erreur de type (sans effet sur l'app).

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : routines sans changement ; mode Manuel sans étiquette ; enregistrement.
- **CHANGE** : la frise montre les paliers du brouillon.
- **FORBIDDEN** : le reste de l'écran.

## Synchronisation documentaire
- Classe **A** : conformité à D-716, la frise montre la routine « telle qu'elle sera ».
- Aucun document modifié.

## Tests
- `npx jest --maxWorkers=2` : `ProgramScreens`, `routineLevels.persistence`, `PlanningScreen.programmeDeuxPlanifications` : 141/141.
- `tsc --noEmit` : 0 erreur.

## À vérifier sur iPhone
Cahier n° 801.

## Fichiers / commit / état Git
- `RoutineLevelService.ts`, `ProgramSheetScreen.tsx`, deux tests, ce rapport.
- Le commit de ce rapport est fusionné dans l'intégration.
