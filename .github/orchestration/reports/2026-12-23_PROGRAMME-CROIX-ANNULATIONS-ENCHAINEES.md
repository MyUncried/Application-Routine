# 2026-12-23 — Croix du programme : annulations enchaînées (« database is locked »)

## Mission
- Identifiant : PROGRAMME-CROIX-ANNULATIONS-ENCHAINEES.
- Objectif : corriger l'erreur relevée en recette iPhone « Le travail de la modale du programme n'a pas pu être annulé. … SQLiteErrorException: Error code 5: database is locked » (`ProgramSheetScreen.tsx:304`), sur demande de Hermann (« Ok », livraison B : commit sur la recette, fusion par l'autre session).
- Branche : `programmes/recette-20261222`, départ `383d05750` (déjà contenu dans `integration/fortime-programmes-20261211`, `e011eb90e`).

## Périmètre
- Demandé : la seule correction proposée — enchaîner les annulations de la croix.
- Traité : le bloc de démontage de `ProgramSheetScreen.tsx` (effet sans dépendance, l. 291-313).

## Constat
À la fermeture de l'écran du programme sans enregistrement, trois annulations étaient lancées en même temps, sans attente : rétablissement des paliers (`routineLevels.restore`), rétablissement des routines (`restoreRoutines`), suppression des routines et du programme créés dans la modale (`discardModalWork`). Chacune ouvre ses transactions exclusives ; en se chevauchant, l'une est refusée (« database is locked »), et l'annulation correspondante n'a pas lieu.

## Modification
Les trois annulations s'exécutent l'une après l'autre, dans le même ordre, chacune après la fin de la précédente ; mêmes conditions, mêmes messages d'erreur. Valeurs des références lues au démontage, comme avant.

## Hypothèses non démontrées
- Lien avec l'erreur « UNIQUE constraint failed: routine_entries.id » (PlanningScreen, même jour) : non démontré.
- Le chevauchement comme cause : déduit du code, non reproduit en test.

## Tests
- `npx tsc --noEmit` : OK.
- `jest ProgramScreens.test.tsx ProgramNew.d704.test.tsx ProgramSheet.dureeRepos.d702.test.tsx` : 132/132.

## Synchronisation code / documentation
Classe D (technique : ordre d'exécution, aucune règle changée ; la croix annule comme le prévoient les règles existantes). Aucun document modifié.

## Hors périmètre / à vérifier sur iPhone
- Données éventuellement restées après l'erreur (routine ou programme abandonné) : à vérifier par Hermann dans le Journal et la liste des programmes.
- Sur iPhone (après fusion dans la ligne d'intégration) : programme ouvert, paliers modifiés, routine modifiée et routine planifiée depuis le programme, puis croix › « Annuler les modifications » : plus d'erreur rouge, tout est rétabli et la routine planifiée n'existe plus.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `.github/orchestration/reports/2026-12-23_PROGRAMME-CROIX-ANNULATIONS-ENCHAINEES.md`

## Commit final et état Git
Voir le message de livraison (commit unique, poussé sur `origin/programmes/recette-20261222`).
