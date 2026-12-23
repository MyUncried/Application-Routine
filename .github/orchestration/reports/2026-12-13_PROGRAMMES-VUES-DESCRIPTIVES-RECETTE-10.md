# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-10

## Identifiant et objectif

Demande de Hermann : « Augmente un peu la taille des noms de phase ».

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `f293814b2`.

## Périmètre

- Traité : le nom de la phase dans l'en-tête du tableau, ajouté à la recette n° 9, passe de 13 à 15.
- Interprétation : la demande suit directement ce changement. Les autres noms de phase (intertitre de la liste à 16, frise à 12, calendrier à 8) sont inchangés.

## Modifications réalisées

- `ProgramPlanDescriptive.tsx` : nom de la phase en 15 (interligne 18, remonté de 1), la durée reste à hauteur de la date des semaines.
- `ProgramPlanDescriptive.test.tsx` : taille 15 vérifiée.
- Spec du lot : R9-2 précisé.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 29 suites, 275 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Synchronisation code / documentation

Rendu seulement, sans règle métier ; recopié dans la spec du lot. Aucun document touché.

## Vérifications restant à faire sur iPhone

1. Vue tableau : le nom de la phase est plus grand et la durée reste alignée sur la date des semaines.
2. Un nom long est coupé proprement.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion.
