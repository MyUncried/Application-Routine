# 2026-12-20 — CYCLES-PALIERS-FRISE-BROUILLON

## Mission
Constat de Hermann après `b4a91b794` : « Le premier palier s'affiche, pas les deux autres. Sur le plan. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `d716cc8e7`.

## Constat (démontré par test)
Les paliers sont bien enregistrés (correction précédente). La frise (`levelStarts`, appelée par l'écran du programme) dérivait leurs débuts sur le calendrier enregistré ; un programme pas encore enregistré n'y a pas de phases : P1 est placé au début de la routine, P2 et P3 (début de phase de charge) ne trouvent pas leur phase.

## Modification
`levelStarts(routineId, today, until, draftVersions?)` transmet le calendrier du brouillon à la dérivation existante ; `ProgramSheetScreen` passe `programDraftStructure(storedId)?.versions` et relit quand le réglage ou le début du brouillon changent.

## Synchronisation
Classe A (D-703 paliers sur la frise ; D-711). Aucun document modifié.

## Preuves et tests
`cycleLevels.d711.persistence` : sans brouillon, P1 seul (constat reproduit) ; avec, P1, P2, P3. Avec `ProgramScreens`, `routineLevels.persistence`, `dayStrip.frise-jour` : 93/93 et 49/49 PASS ; `tsc` et `eslint` OK.

## Vérifications sur appareil
Cahier « Recette Programmes lot 2 », point 232.

## Fichiers modifiés
`src/features/programs/RoutineLevelService.ts`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/__tests__/cycleLevels.d711.persistence.test.ts`.

## Commit final
Code : `d69d89fbb`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée, sans fusion, rebase ni force-push.
