# 2026-12-22 — REPOS-CYCLES-SEMAINES-SEULES

## Objectif
Recette du 22/12/2026, point 227. Hermann : « dans ce cas précis, les valeurs de l'unité jour ne sont pas un multiple de 7, donc le test est KO. Mais on peut simplement retirer l'unité jour dans ce cas précis. »

## Branche et commit de départ
`programmes/recette-20261222`, `452bd0f70`.

## Périmètre
- Demandé : retirer l'unité « jours » de la roulette « Autre » (repos intégré) pour un programme en Cycles en période hebdomadaire.
- Traité : exactement ce cas (`isCycleSetting && isWeeklyPeriod`).

## Constats
- La branche contient bien la limitation D-711 (commit `0bb72c6af`, inclus) : en Cycles, les jours proposés sont 7, 14, 21… Elle ne s'applique qu'aux programmes dont les phases portent le rôle charge / allégée (`cycle`), c'est-à-dire ceux qui ont été créés avec le format « Cycles avec allègement » depuis D-711.
- Hypothèse non démontrée : si l'iPhone propose des jours qui ne sont pas des multiples de 7, le programme testé n'est sans doute pas reconnu comme programme en Cycles (programme plus ancien ou d'un autre format). Le retrait de l'unité « jours » ne s'applique pas non plus à ce programme.

## Modifications
- `src/features/programs/ProgramStructureCard.tsx` : `weeksOnly = cyclic && weekly`. La roulette d'unité ne propose que « semaines ». Une récurrence multiple de 7 s'affiche en semaines. Le passage à « Autre » se fait en semaines.
- `src/features/programs/__tests__/ProgramStructureCard.cycles.d711.test.tsx` : le test hebdomadaire attend « semaines » comme seule unité.
- `_bmad-output/programmes-cycles-d711/spec-repos-cycliques.md` : annotation datée (classe B).

## Synchronisation code / documentation
Classe B, évolution validée explicitement par Hermann. Source mise à jour : `spec-repos-cycliques.md` du lot D-711. La documentation fonctionnelle générale n'a pas été touchée : elle ne décrit pas les unités de cette roulette.

## Tests
- `tsc --noEmit` : sans erreur.
- `ProgramStructureCard.cycles.d711` + `ProgramStructureCard.repos.d702` : 19/19.
- `ProgramScreens.test.tsx` : un seul échec, le test long connu « D-703, fin fixe : supprimer une phase… », qui dépasse son délai sous charge et passe seul.

## Hors périmètre
Programmes non reconnus comme Cycles ; période personnalisée (inchangée).

## Vérification sur iPhone
Programme créé avec « Cycles avec allègement », Hebdomadaire, repos « Intégrés », Fréquence « Autre » : la roulette d'unité ne propose que « semaines ».

## Fichiers modifiés
Les trois fichiers ci-dessus et ce rapport.

## Commit final et état Git
Voir le message de livraison.
