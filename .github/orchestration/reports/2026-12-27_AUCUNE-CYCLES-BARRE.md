# 2026-12-27 — AUCUNE-CYCLES-BARRE

## Identifiant et objectif
Constat de Hermann du 27/12/2026, sur la frise.
- Parcours : programme en cycles, routine répétée tous les jours avec deux paliers, puis passage en répétition « Aucune ».
- Constat : « la durée de la routine s'arrête au premier jour de la Charge 3 ».

## Branche et commit de départ
`fix/aucune-cycles-barre`, depuis `3608de532`.

## Constats
- En cycles, « Aucune » produit une séance par cycle (D-719), la dernière au début du dernier cycle.
- `routineEnd` (`programPlanModel.ts`) renvoyait la date de début pour une routine sans répétition. La barre s'arrêtait donc à la dernière séance.
- Règle D-719 (registre, 26/12/2026) : « Répétée à chaque cycle, du <début du programme> au <fin du programme> ». Les dates enregistrées vont du début de la Charge 1 à la fin du programme.

## Analyse historique
- `routineEnd` date d'avant D-719. La séance par cycle a été ajoutée par D-719 (`lastPossibleDate`, occurrences), sans adapter la barre de la frise.
- Défaut introduit par D-719, détecté le 27/12. Attribution **démontrée** par le code.

## Modifications
- **CHANGE** : en programme en cycles, la barre d'une routine « Aucune » va jusqu'à la fin du dernier cycle.
- **PRESERVE** : les séances (une par cycle) ; « Aucune » hors cycles (une séance, barre d'un jour) ; les autres répétitions.
- **FORBIDDEN** : génération des créneaux, dates enregistrées.

## Classe
**A** (D-719). Documents mis à jour : aucun.

## Tests
- `programPlanModel.test.ts` : 20/20, dont deux nouveaux tests (cycles et hors cycles).
- `tsc` : 0 erreur.

## À vérifier sur iPhone
Le parcours de Hermann : après le passage en « Aucune », la barre couvre tout le programme, avec une séance au début de chaque cycle.

## Fichiers modifiés
- `src/features/programs/programPlanModel.ts`
- `src/features/programs/__tests__/programPlanModel.test.ts`
- ce rapport

## Commit / état Git
Voir le message de livraison.
