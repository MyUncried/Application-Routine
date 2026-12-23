# 2026-12-18 — FRISE-PALIER-PREMIERE-SEANCE

## Objectif
Appliquer la correction proposée dans `2026-12-18_FRISE-PALIER-SEANCES-DECALAGE.md` (Hermann : « oui, car la frise est incorrecte »).

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `cf22089f8`.

## Modification
`routineLevels.projectLevelStarts` : en « Après N séances », chaque passage projeté prend la date du premier créneau fait à ce palier, comme dans l'agenda (`projectSlotLevels`).
- Un palier sans créneau d'ici la fin de la fenêtre n'apparaît pas.
- Les passages enregistrés, et les modes durée et par phase, sont inchangés.

## Tests
- `routineLevels.test.ts` mis à jour :
  - test D-703 : P2 au créneau qui suit la 2e séance de P1 ;
  - test du 18/12 : P1 et P2 sur leur première séance.
- Jest sur les 5 fichiers qui importent `routineLevels` et `RoutineLevelService` : **202 PASS, 1 FAIL**.
  - L'échec (`ProgramScreens.test.tsx`, « D-703, fin fixe : supprimer une phase ») ne vient pas de ce changement : le test passe relancé seul. Il a échoué sous la charge de la série complète.
- tsc propre ; eslint propre.

## Synchronisation documentaire
Classe A (D-708), consignée dans `spec-d703.md`.

## Vérification sur iPhone
Cahier, point 157 (nouvelle version) : dans ton scénario du 22 décembre, « P1 » doit être sur le 25.

## Fichiers modifiés
- `src/domain/planning/routineLevels.ts`
- `src/domain/planning/__tests__/routineLevels.test.ts`
- `spec-d703.md`

## Commit final et état Git
- Code : `299496fea`. Ce rapport est dans le commit suivant, rattaché à `299496fea`.
