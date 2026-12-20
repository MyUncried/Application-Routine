# 2026-12-20 — CYCLES-PALIERS-ENREGISTRES

## Mission
Constat de Hermann : « programme de type cycle de charge, les paliers sont créés lors de la création d'une routine dans le programme, mais ne sont pas sauvegardés : aucun palier n'apparaît sur le plan, et quand on ouvre la routine après l'avoir enregistrée, les paliers n'existent plus. » Correction acceptée (« Oui »).

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `2ed6fc2d1`.

## Constats (cause démontrée par test)
- Au premier « Planifier une séance », l'écran du programme enregistre le programme sans ses phases ; les charges et semaines allégées ne sont écrites qu'à la coche du programme.
- La création d'office des paliers (`createCycleLevels`, à l'enregistrement de la routine) lisait le calendrier enregistré : pas de cycles, aucun palier, sans erreur.
- La fenêtre Paliers lit le brouillon du programme : d'où les paliers visibles pendant la création.
- Même cause que P2/P3 absents de la vue plan (question précédente close par ce constat).

## Modification
`createCycleLevels(routineId, now, draftVersionsOf?)` transmet le brouillon du programme à `editor` ; `PlanningScreen` passe `programDraftStructure(programId)?.versions`, comme la fenêtre Paliers.

## Synchronisation
Classe A (D-711 : paliers créés d'office, un par phase de charge). Aucun document modifié.

## Preuves et tests
- `cycleLevels.d711.persistence.test.ts` : nouveau test du parcours (programme enregistré sans phases, routine créée ; sans brouillon : 0 palier ; avec brouillon : 3 paliers sur les charges ; après la coche : paliers conservés, `levelStarts` P1, P2, P3).
- `PlanningScreen.cycles.d711` : appel avec le brouillon.
- `routineLevels.persistence` : non-régression.
- 31/31 PASS ; `tsc` OK ; `eslint` OK.

## Non corrigé
Une routine déjà créée avant la correction n'a pas de paliers : la recréer, ou ouvrir sa fenêtre Paliers et valider.

## Vérifications sur appareil
Cahier « Recette Programmes lot 2 », point 231.

## Fichiers modifiés
`src/features/programs/RoutineLevelService.ts`, `src/features/planning/PlanningScreen.tsx`, `src/features/programs/__tests__/cycleLevels.d711.persistence.test.ts`, `src/features/planning/__tests__/PlanningScreen.cycles.d711.test.tsx`.

## Commit final
Code : `b4a91b794`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée, sans fusion, rebase ni force-push.
