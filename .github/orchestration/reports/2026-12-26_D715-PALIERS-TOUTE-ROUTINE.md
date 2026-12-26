# 2026-12-26 — D715-PALIERS-TOUTE-ROUTINE

## Mission

Il s'agit de la demande de Hermann du 26/12/2026 « Paliers pour toute routine, avec ou sans programme (D-715) ».

Spécification : registre chapitre 07, D-715, branche `docs/programmes-paliers-reconciliation-20261210`, commit `a19ec3be6`.

- Branche : `feat/d715-paliers-toute-routine`, depuis `integration/fortime-programmes-20261211` @ `bd2938672`. Worktree `C:\Dev\KODJO-D715`.
- Périmètre demandé : CHANGE 1 à 3 ; PRESERVE et FORBIDDEN tels que fixés par la demande.
- Périmètre traité : le même.

## Constats

- La ligne « Paliers » de la planification n'apparaissait que pour une routine rattachée à un programme (`routineProgramId != null`) ou pour une nouvelle routine d'un programme (`newLevelsProgramId`).
- Le service des paliers (`RoutineLevelService`) gère déjà une routine sans programme. C'est le cas d'une routine détachée (D-635) :
  - sans programme, `hasPhases` vaut faux, et `natureChoices(false)` propose Manuel, temps passé et N séances, sans « Au début de chaque phase » ;
  - rattacher une routine (`ProgramService.attachRoutine`) ne fait que poser le programme, donc les paliers et leur mode restent ;
  - le programme rattaché a des phases, donc `hasPhases` devient vrai et « Au début de chaque phase » est proposé (D-709).
- L'écran Paliers (`app/routine-levels.tsx`, `RoutineLevelsSheet`) n'exige aucun programme. Il est réutilisé tel quel.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : inchangés par le diff, qui ne touche que trois conditions de `PlanningScreen.tsx` :
  - la fenêtre Paliers ;
  - les règles D-707 à D-713 ;
  - les routines de programme, y compris la création d'office des paliers d'un cycle (D-711) ;
  - les routines détachées ;
  - la ligne masquée quand on change de programme dans le menu avant d'enregistrer.
- **CHANGE** : `PlanningScreen.tsx`.
  - `levelsRoutineId` : la ligne apparaît dès que la routine est lue (`routineProgramId !== undefined`).
  - `newLevels` : à la création, la ligne apparaît aussi sans programme ; les paliers validés sont enregistrés à la création, comme avant (constat h).
- **FORBIDDEN** : respecté. Aucun nouveau composant, aucune règle non citée, aucun refactoring.

## Synchronisation code / documentation

- **Classe B.** La source normative est déjà à jour sur `docs/programmes-paliers-reconciliation-20261210` (`a19ec3be6`) :
  - D-715 ajouté ;
  - D-6xx et la ligne « Planification » annotés.
- La copie du registre de la branche d'intégration sera alignée à la fusion de cette branche de documentation. Rien n'est réécrit ici, pour ne pas créer de conflit.

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `PlanningScreen.integration.test.tsx`, bloc « Lot 5 — ligne Paliers » :
  - ligne Paliers d'une routine sans programme, avec synthèse et ouverture de la fenêtre Paliers ;
  - création hors programme : ligne « Paliers Aucun », fenêtre ouverte sur la routine en cours, sans programme ;
  - le test « routine sans programme : aucune ligne Paliers » est remplacé et annoté.
- `routineLevels.persistence.test.ts`, bloc « D-715 », en base réelle :
  - 2 paliers en N séances sans programme, modes sans « Au début de chaque phase » ;
  - rattachement à un programme à phases : paliers et mode conservés, « Au début de chaque phase » proposé.
- Résultats : voir le compte rendu de clôture.

## À vérifier sur iPhone (recette de Hermann)

1. Planifier une séance hors programme : la ligne « Paliers » est présente ; créer 2 paliers en mode N séances.
2. Le choix du mode ne propose pas « Au début de chaque phase ».
3. Rattacher la routine à un programme : les paliers sont conservés, et « Au début de chaque phase » est proposé.

Pas de test de migration : aucune donnée n'est migrée.
