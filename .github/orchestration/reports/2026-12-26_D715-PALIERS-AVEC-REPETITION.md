# 2026-12-26 — D-715 : Paliers seulement avec une répétition

- **Objectif** : appliquer D-715 (Hermann, 26/12/2026 ; registre, commit `31c588e51` de `docs/programmes-paliers-reconciliation-20261210`).
- **Départ** : `fix/d715-paliers-repetition` depuis `integration/fortime-programmes-20261211` à `ce6d0e839` (worktree `C:\Dev\KODJO-D715-REP` ; `C:\Dev\KODJO-D715`, ancien worktree d'une autre branche, non touché).
- **Périmètre** : écran de planification.

## Modifications
- `PlanningScreen.tsx` :
  - ligne « Paliers » affichée seulement si une répétition est définie ;
  - répétition passée à « Aucune » sur une routine qui a des paliers (enregistrés ou validés dans la fenêtre Paliers) : confirmation native « Les paliers de cette routine seront supprimés. » (Annuler / Confirmer). Annuler : le segmenté natif est remonté, la répétition garde sa valeur. Confirmer : la ligne disparaît ; à l'enregistrement, matrice vide (`saveMatrix`, suppression en cascade des passages et valeurs) ; ouverte depuis un programme, la matrice vide part dans le brouillon du programme.
  - revenir à une répétition avant d'enregistrer annule la suppression (choix technique : rien n'est écrit avant l'enregistrement).
- i18n fr/en : `levelsRemovedConfirm`, `levelsRemovedConfirmAction`, `levelsRemovedCancel`.
- Tests : `PlanningScreen.integration.test.tsx` (deux tests D-715 ; routines du bloc « Lot 5 » avec une répétition), `cycleSchema.d719.persistence.test.ts` (matrice vide : paliers et passages supprimés en base).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : ouverture, synthèse et coche des Paliers ; brouillon du programme (D-716).
- CHANGE : visibilité de la ligne ; suppression des paliers avec « Aucune » répétition.
- FORBIDDEN : autres lignes de la planification.

## Synchronisation documentaire
Classe **B**, registre à jour (`31c588e51`). Patchs D-722 et D-719 (cycles suivants) régénérés sur cette tête : `git apply --check --cached` OK. **Préparés, non appliqués.**

## Tests
`npx jest --maxWorkers=2` : `PlanningScreen.integration.test.tsx` + `PlanningScreen.cycles.d711.test.tsx` 64/64 ; `cycleSchema.d719.persistence.test.ts` 8/8. `tsc --noEmit` : 0 erreur.

## À vérifier sur iPhone
Cahier n° 794 à 796.

## Fichiers / commit / état Git
`PlanningScreen.tsx`, `frPlanning.ts`, `enPlanning.ts`, deux tests, deux patchs, ce rapport ; commit de ce rapport fusionné dans l'intégration.
