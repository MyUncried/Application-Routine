# 2026-12-14 — PROGRAMMES-LOT-5-PALIERS — Lot 5 des programmes : paliers (paramètres d'exécution)

## Mission

- **Objectif** : développer le lot 5 du plan directeur des programmes (paliers, premier lot), selon le plan détaillé `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md`.
- **Demande** : Hermann, 14/12/2026 : « Le cahier de recette est ok. Je parle des lots de la gestion de programme. »
- **Branche** : `programmes/lot-5-paliers-20261214`, créée depuis `311e6d84c` (`programmes/vues-descriptives-20261213`) ; plan détaillé repris par `cherry-pick` de `4311c4b83`.
- **Méthode** : BMAD (spec du lot `_bmad-output/programmes-lot-5/spec-programmes-lot-5.md`) ; arbitrages Q5-4 à Q5-7 demandés à Hermann et recopiés dans la spec.

## Périmètre

- **Demandé** : lot 5, étapes 5A à 5E.
- **Traité dans cette livraison** : étape 5A.

## Étape 5A — moteur des paliers

### Modifications

- `src/domain/planning/routineLevels.ts` (nouveau) :
  - modèle des paliers et natures datées ;
  - dérivation pure et chronologique des passages (durée en repos intégré ou inséré, plusieurs échéances dans un repos, après N séances, transition de phase, changement de nature, dernier palier) ;
  - opérations de la matrice.
- `src/domain/planning/RoutineLevelRepository.ts` (nouveau) : port de persistance.
- `src/infrastructure/database/migrations/migration061.ts` (nouveau), `DATABASE_VERSION` 61 :
  - tables des paliers, natures, paramètres suivis, valeurs, passages, événements, et palier figé des créneaux ;
  - `executions.level_id`.
- `src/infrastructure/database/repositories/SqliteRoutineLevelRepository.ts` (nouveau) : dépôt et transaction des paliers.
- `src/features/programs/RoutineLevelService.ts` (nouveau) : lecture du palier actif, consolidation idempotente, enregistrement de la matrice, passage manuel.
- `ProgramService` :
  - consolidation avant une nouvelle version du calendrier (dans la transaction de l'édition) et avant un détachement ;
  - accès `routineLevels`.
- `ProgramTransaction`, `sqliteProgramTransaction` : dépôt des paliers dans la transaction.
- `SessionServiceProvider` : service des paliers branché.
- Tests de version 60 → 61 ; listes de tables attendues des tests 031 et 033 complétées.

### Constats, preuves et tests

- `routineLevels.test.ts` : 13 réussis (P5B-1 à P5B-6, P5B-8, Q5-5, Q5-7, matrice).
- `routineLevels.persistence.test.ts` : 6 réussis (migration 061 depuis 60, premier palier, lecture sans écriture, consolidation idempotente, P5B-5, P5B-6, P5B-7 en course simulée, palier figé et palier d'exécution).
- Suites `features/programs`, `domain/planning`, `domain/programs`, `infrastructure/database`, `features/planning` :
  - 1267 réussis, 4 ignorés ;
  - 4 échecs déjà présents avant le lot : copie des séances, `copyNumber` attendu null, reçu 1, dans `SqliteSessionRepository` P3-18, `mfnPersistence.a12` et `mfnServices.a13` (×2). Ils sont hors périmètre et sans lien avec les paliers.
- `tsc` : 0 erreur ; eslint propre sur les fichiers touchés.

### Hypothèses non démontrées

- Verrou réel de l'appareil pour deux consolidations simultanées. Il n'est pas reproductible sous Node, dont le `BEGIN IMMEDIATE` échoue au lieu d'attendre. La clé (routine, palier) et `INSERT OR IGNORE` sont prouvés par la course simulée.

### Non fait, hors périmètre

- Étapes 5B à 5E.
- Les 4 échecs de la copie des séances.

### Vérifications sur iPhone

Aucune pour 5A : aucun écran modifié. La migration 61 s'applique au lancement.

## État

- **Commit** : voir le commit de livraison de l'étape 5A sur la branche.
- **Git** : branche `programmes/lot-5-paliers-20261214`, poussée.
