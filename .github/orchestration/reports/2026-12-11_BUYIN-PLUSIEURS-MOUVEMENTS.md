# Rapport de mission — BUYIN-PLUSIEURS-MOUVEMENTS (11/12/2026)

## Identifiant et objectif

- Mission : `BUYIN-PLUSIEURS-MOUVEMENTS`. Demande de Hermann du 11/12/2026 : « Il n'est plus possible d'ajouter plusieurs exercices en Buy-In sur un For Time (vérifier avec les autres formats concernés), c'est à corriger. »
- Branche : `feat/formats-presentation-champs` (PR #473).
- Commit de départ : `a78461a3e`.
- La correction est reportée sur la branche locale `integration/fortime-programmes-20261211`, que sert Metro 8081.

## Comparaison historique et constats

- `MovementSelectionScreen.tsx` : `const single = purpose === "BUY_IN"` date des commits PRE-9 C.3 `30e36ab05` (01/11) et `6c1418270` (02/11). La règle d'alors était « Mouvement du buy-in » unique.
- La recette du 08/11/2026 au soir a remplacé cette règle (« Il faut retirer la limite d'un exercice […] ») : plusieurs buy-in. `FormatModelScreen.addMovements` a été mis à jour ce jour-là, mais pas la modale.
- Depuis D-645 (03/12/2026), le format déplié ouvre cette modale pour « + Ajouter » et « + Modifier ». Le choix unique est donc redevenu visible.
- Attribution :
  - défaut introduit par un remplacement incomplet le 08/11, démontré ;
  - rendu visible par D-645, plausible : le chemin a été vérifié dans le code, mais la date exacte de la perte sur l'iPhone n'est pas prouvée.
- Formats concernés : le For time et l'AMRAP (buy-in de l'AMRAP, `formatModels.ts`) passent tous deux par cette modale. Le buy-out passe déjà par la finalité « boucle », en sélection multiple.

## Modifications

- `MovementSelectionScreen.tsx` : sélection multiple aussi pour le buy-in.
- Test ajouté dans `MovementSelectionScreen.cf2modifier.test.tsx` : buy-in avec deux mouvements, un troisième ajouté, les trois sont remis au format. Il échoue sans la correction et passe avec.
- Registre ch07 : D-681 (18), classe A.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `jest --maxWorkers=2` sur MovementSelection, FormatModelScreen, CompositionScreen.forTime, CompositionScreen.amrap et formats.recette : 21 suites, 223 tests réussis, 32 ignorés.

## Vérifications à faire sur iPhone

- For time puis AMRAP : sous Buy-in, ajouter deux mouvements ; puis, avec « + Modifier », en ajouter un troisième.

## Fichiers modifiés

- `src/features/activities/MovementSelectionScreen.tsx`
- `src/features/activities/__tests__/MovementSelectionScreen.cf2modifier.test.tsx`
- registre ch07
- ce rapport

## État Git

Le commit qui contient ce rapport est poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans la branche locale d'intégration. L'arbre est propre.
