# 2026-12-08 — DISTANCE-ENREGISTREMENT

## Identifiant et objectif

Écart de recette iPhone signalé par Hermann le 08/12/2026 : « Seance un exercice en distance, 3 séries de 400m. Je ne peux pas enregistrer la séance ».

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` (worktree `C:\Dev\KODJO-DISTANCE`, servi par Metro à l'iPhone), départ `490e25de5`. PR #468, sans fusion.

## Périmètre demandé / traité

Enregistrement d'une Séance comportant un exercice en mode Distance. Traité, ainsi qu'un second défaut du même chemin, trouvé pendant la reproduction : l'unité propre à une série était perdue à l'enregistrement.

## Constats

1. **Cause du refus** : `satisfiesActivityCheck` (`SqliteSessionRepository.ts`) est le contrôle fait avant l'écriture. Il reproduit le CHECK composite de `activities` mais ne connaissait que les modes Durée et Répétitions. La branche `DISTANCE` ajoutée au CHECK par la migration 049 n'y avait jamais été reportée. Toute Activité en Distance était donc refusée avant l'écriture (`contractError`), et la relecture aurait été refusée de la même façon (`assertActivityRow`).
2. **Unité par série perdue** (D-666, unité par série validée par Hermann) : la copie au format Catalogue v5 ne transmettait pas `distanceUnit` des lignes. Les quatre points concernés sont `splitResolvedParameters` et la résolution dans `Movement.ts`, `serializeCatalogExecutionParameters` et le lecteur Catalogue. Après enregistrement, une série saisie « 1 km » serait revenue dans l'unité de l'exercice.
3. Constat annexe : un ancien test de migration (`migrateDatabase.test.ts`, P3-17) supposait encore une pause de 900 s hors bornes. Ce n'est plus le cas depuis le passage à 0..5400 s du 07/12. L'assertion a été réécrite (texte d'origine conservé et annoté) ; elle vérifie désormais que la borne 5400 est appliquée.

## Modifications

- `src/infrastructure/database/repositories/SqliteSessionRepository.ts` : branche `DISTANCE` du miroir (durée et répétitions scalaires nulles, comme la migration 049).
- `src/domain/activities/ExecutionParameters.ts` : `distanceUnit` des lignes écrit et relu (lecture stricte existante `readRowDistanceUnit`).
- `src/domain/activities/Movement.ts` : `distanceUnit` conservé au découpage et à la résolution.
- Tests : `src/infrastructure/database/__tests__/distanceSessionSave.r0812.test.ts` (nouveau, aller-retour SQLite réel) ; `migrateDatabase.test.ts` (assertion P3-17).

## Preuves et tests

- `distanceSessionSave.r0812` : 4 / 4 (3 × 400 m en séries identiques et variables ; unité d'une série à 1 km conservée ; miroir du CHECK).
- `src/infrastructure/database` + `src/domain/activities` : 1 679 / 1 679 après la correction de P3-17 (seul échec avant correction : P3-17).
- `src/domain/sessions` + `SessionService` : 1 167 / 1 167.
- `npx tsc --noEmit -p .` : 0 erreur.

## Hypothèses non démontrées

Aucune sur la cause, reproduite par le test. Le parcours sur iPhone reste à confirmer.

## Éléments non corrigés / hors périmètre

Aucun.

## Vérifications sur iPhone

Cahier, ligne « r0812-distance-enregistrer » : séance avec un exercice en Distance, 3 × 400 m, enregistrée, puis rouverte avec les valeurs et l'unité de chaque série.

## Synchronisation code / documentation

Classe A : le code rejoint des règles déjà écrites (migration 049 / D-666, unité par série). Aucun document normatif modifié.

## Commit final et état Git

Voir le commit qui contient ce rapport (`git log`) ; branche poussée sur la PR #468.
