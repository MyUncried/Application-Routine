# 2026-12-26 — D-719 : valeur de déclenchement reportée aux cycles suivants seulement

- **Objectif** : appliquer les réponses de Hermann (26/12/2026) aux deux points ouverts de D-719 : « 1. On applique la référence » ; « 2. Elle doit être reportée au même palier de tous les cycles qui suivent, pas de tous les cycles. »
- **Départ** : `fix/d719-declencheur-cycles-suivants` depuis `integration/fortime-programmes-20261211` à `885456f97`.
- **Périmètre** : `setPassValue` (schéma des cycles) ; point 1 déjà conforme (`withCycleOpeningReference`, livraison d41d9686e), aucun code.

## Modifications
- `src/features/programs/levelMatrixDraft.ts` : `setPassValue` reporte la valeur au même rang dans le cycle modifié et les cycles suivants uniquement (paliers protégés exclus, comme avant).
- Test `cycleSchema.d719.persistence.test.ts` : P2 du cycle 2 à 5 → `[0, 2, null, 5, null, 5]` (le cycle 1 garde 2). Le test du P1 du cycle 1 (reporté à tous) reste valable.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : critère (unité) commun ; paliers passés/actifs figés ; valeurs des paramètres ; référence avant un premier palier N ≥ 1.
- CHANGE : portée du report de la valeur de déclenchement.
- FORBIDDEN : calcul des passages, données enregistrées — non touchés.

## Synchronisation documentaire
Classe **B**. Patch du registre D-719 (deux précisions, ancienne formulation annotée « remplacé ») : `_bmad-output/d719-declencheur-cycles-suivants/integration-documentaire-registre.patch`, `git apply --check --cached` sur `origin/docs/programmes-paliers-reconciliation-20261210` : OK. **Préparé, non appliqué.**

## Tests
`npx jest --maxWorkers=2` : `cycleSchema.d719.persistence.test.ts`, `RoutineLevelsSheet.test.tsx` — 61/61.

## À vérifier sur iPhone
Fenêtre Paliers d'un programme en cycles : changer le déclencheur de P2 du cycle 2 → cycles 2 et 3 changent, cycle 1 inchangé.

## Fichiers modifiés / commit / état Git
`levelMatrixDraft.ts`, un test, le patch, ce rapport ; commit contenant ce rapport sur la branche, fusionné dans l'intégration.
