# 2026-12-18 — PALIERS-FRISE-SEANCES-MANUEL

## Identifiant et objectif
Retours de Hermann du 18/12/2026, cités textuellement :
- « Après N séances : KO, les paliers ne s'affichent plus sur la fris jour » ;
- « Par phase, ou Après Une durée : OK » ;
- « Manuellement : KO, par définition on ne sait pas quand le palier sera déclencher, il ne faut donc pas en afficher sur le plan (actuellement P1 est affiché) ».

Consigne permanente du même jour : ne plus mettre de tests de migration des données dans les recettes iPhone. Ils sont couverts par les tests automatiques, et seul un échec est signalé dans le rapport.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `4c15ac308`.

## Diagnostic et historique
- **Après N séances** :
  - Règle D-708 : P1 est déclenché après N séances de la référence (`referenceStart`).
  - La projection de la frise (`projectSlotLevels`, `projectLevelStarts`) ne comptait que les créneaux planifiés ayant déjà un palier. Ceux de la référence étaient ignorés : P1 n'était jamais atteint et aucun palier ne s'affichait.
  - Introduction : avec la référence D-708. Détection : recette du 18/12.
  - Le test D-703 de projection partait d'un P1 déjà actif, donc ne couvrait pas ce cas.
  - Attribution : plausible. Le nouveau test échoue sans le correctif, mais la routine de ton iPhone n'a pas été relue.
- **Manuellement** : `levelStarts` affichait le passage `START` (P1). Nouvelle règle : rien en mode Manuel.

## Modifications réalisées
- `routineLevels.ts` : créneaux planifiés de la référence comptés comme séances de la référence, dans les deux fonctions de projection.
- `RoutineLevelService.levelStarts` : nature Manuel du jour → liste vide.
- Tests :
  - `routineLevels.test.ts` : projection depuis la référence, P1 puis P2 ;
  - `routineLevels.persistence.test.ts` : Manuel, aucun palier.

## Preuves et tests
- Les deux nouveaux tests échouent sans le correctif (vérifié avec `git stash`) et passent avec.
- Jest sur les 5 fichiers qui importent `routineLevels` et `RoutineLevelService` : **202/202 PASS**.
- tsc propre ; eslint propre sur les fichiers modifiés.
- Migrations : aucune dans ce lot. Aucun échec à signaler.

## Synchronisation documentaire
- Séances : classe **A** (D-708).
- Manuel : classe **B**. Le registre du chapitre 07 (point « Paliers sur la frise ») n'existe que sur la branche de documentation non fusionnée. L'annotation est **préparée, non appliquée**, dans `spec-d703.md`.

## Hors périmètre
Les créneaux de la frise du jour (valeurs projetées par palier) profitent aussi du correctif de `projectSlotLevels`. C'est le même calcul ; aucun autre affichage n'est modifié.

## Vérifications sur iPhone
Dans le cahier, points 157 et 158.

## Fichiers modifiés
- `src/domain/planning/routineLevels.ts`
- `src/features/programs/RoutineLevelService.ts`
- les deux tests
- `spec-d703.md`

## Commit final et état Git
- Code : `bab943c01`. Ce rapport est dans le commit suivant, rattaché à `bab943c01`.
