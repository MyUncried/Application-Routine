# Rapport de mission — INTEGRATION-FORTIME-PROGRAMMES (11/12/2026)

## Contexte et objectif

- **Erreur constatée sur Routine BMAD :** « Database version 50 is newer than supported version 49 ».
- **Cause :** la base de l'iPhone a reçu la migration 050 du lot 1 des programmes (branche `recette/programmes-lot-1-20261211`). La branche For time `feat/formats-presentation-champs` (PR #473) ne connaît que la version 49 et refuse donc d'ouvrir la base. Une base ne peut pas redescendre de version.
- **Objectif :** servir Metro 8081 depuis une ligne qui contient à la fois le For time et le lot Programmes. Accord de Hermann le 11/12/2026 (« Ok »).

## Branches et commits

- Branche locale `integration/fortime-programmes-20261211`, dans le dossier `C:\Dev\KODJO-INTEG-FT-PROG`.
- Point de départ : `feat/formats-presentation-champs` à `a78461a3e`.
- Fusion de `origin/recette/programmes-lot-1-20261211` à `86f2b9aa9`. Cette branche contient déjà les Formats jusqu'à `bc772cf4c`.
- Commit de fusion : `fda10780b`, sans conflit.

## Constats et preuves

- **Migration 050** : ajouts seulement (`programs.end_fixed`, table `program_calendar_versions`, `routine_occurrences.manual_date_time`). Aucune donnée existante n'est réécrite.
- **Version de base** de la ligne intégrée : `DATABASE_VERSION = 50`.
- **Compilation** : `npx tsc --noEmit` ne signale aucune erreur.
- **Tests** : aucun test Jest relancé sur la ligne intégrée. Les deux branches ont été testées séparément ; voir les rapports de leurs missions.

## Opérations

- Le Metro 8081 précédent (dossier KODJO-DISTANCE, processus démarrés par cette session) a été arrêté par son PID.
- Metro 8081 a été relancé en tunnel depuis la ligne intégrée.
- Le Metro 8082 de l'autre session n'a pas été touché.

## Hors périmètre

- Rien n'a été modifié dans la PR #473 ni dans la branche de l'autre session.
- Aucun push.

## Vérifications à faire sur iPhone

- Routine BMAD s'ouvre sans l'erreur de version.
- Les corrections For time du jour sont présentes.

## État Git

La branche locale contient ce rapport dans son dernier commit. Elle n'est pas poussée.
