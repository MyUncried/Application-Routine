# 2026-12-18 — PLANIF-PENDANT-DUREE-EXACTE

## Identifiant et objectif
Planifier une séance : la ligne « Pendant » affichait « 2 semaines » pour une fin au 27 déc. depuis un début le 18 déc. (10 jours). Demande de Hermann : « Pourquoi est ce que la modale affiche deux semaines, et pas dans ce cas le nombre de jours exactes ? À corriger. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `51ccb762b`.

## Périmètre demandé
- Afficher la durée exacte.
- Arbitrage de Hermann : « Toujours ». « Au-delà de 31 jours, si la durée ne fait pas un nombre entier de semaines : afficher « N semaines et J jours » (ex. « 6 semaines et 3 jours »), comme la ligne d'information de la carte du programme. La roulette s'ouvre alors en semaines sur N ; la tourner donne un nombre entier de semaines. Jusqu'à 31 jours : le nombre de jours. Pas de semaines civiles. »

## Périmètre traité et constat
- Cause : « pendant N semaines » comptait les semaines civiles qui contiennent la fin (RM-047a, D-331).
  - Lundi 14 → dimanche 20 déc. : semaine 1.
  - Lundi 21 → dimanche 27 déc. : semaine 2.
  - Le 18 déc. → 27 déc. donnait donc « 2 semaines ».
- Correction :
  - `planningDraft.exactDuring` donne la durée exacte, début compris :
    - « N semaines » pour N × 7 jours ;
    - sinon le nombre de jours jusqu'à 31 ;
    - au-delà, « N semaines et J jours », roulette en semaines sur N.
  - Ce calcul s'applique à chaque fin choisie par date ou par échéance (`withEndDate`, `withStartDate`, relecture d'une routine en « jusqu'au »).
  - `weeksUntil` et `Routine.endDateForCount` comptent des semaines de 7 jours depuis « Début le ».
  - `duringValueLabel` affiche « N semaines et J jours ».
  - Les mois restent des mois civils, sans changement.
- Migration 069, version 69 : une routine enregistrée « pendant N semaines » qui ne commence pas un lundi passe en « jusqu'au » sa date de fin actuelle. Ni sa fin ni ses créneaux ne changent.
- La migration 062 garde son calcul historique en semaines civiles.

## Interprétations à confirmer
1. Durée par défaut d'une nouvelle planification : 4 semaines exactes (début + 27 jours), au lieu de début + 28 jours, qui s'afficherait « 29 jours ».
2. Les routines existantes hors lundi passent en « jusqu'au » plutôt que d'être raccourcies.

## Synchronisation documentaire
- Classe **B**.
- RM-047a (chap. 10) est annoté sur cette branche, avec le texte d'origine conservé.
- D-331 (chap. 07) n'a pas de formulation contraire.
- Branche `docs/programmes-paliers-reconciliation-20261210` : la même annotation de RM-047a est à reporter. **Signalé, non appliqué.**
- La spec `spec-d703.md` est complétée.

## Preuves et tests
- Jest ciblé sur 94 fichiers (planification, programmes, migrations et tests de version) : **876/876 PASS**.
- Nouveau test `migration069.pendantSemaines.test.ts` et `planningPendantJusquau.test.ts` : 14/14 PASS.
- `tsc --noEmit` : propre. eslint sur les fichiers modifiés : propre.
- 11 tests ont été mis à jour : ils attendaient les semaines civiles, la règle remplacée.

## Hypothèses non démontrées
- La liste des routines converties par la migration 069 sur l'iPhone n'est pas encore relevée. Elle apparaîtra dans le journal Metro `[migration 069]` après un Reload.

## Hors périmètre
- La ligne d'information de la carte du programme n'est pas modifiée.
- La suppression de phase (D-703) fait l'objet d'une mission séparée.

## Vérifications sur iPhone
Elles sont décrites dans le cahier, au point 151.

## Fichiers modifiés
- `src/features/planning/planningDraft.ts`
- `src/domain/planning/Routine.ts`
- `src/infrastructure/database/migrations/migration069.ts` (nouveau)
- `migration062.ts`, `migrateDatabase.ts`, `constants.ts`
- i18n fr/en
- Tests : 11 mis à jour, 1 nouveau, et les assertions de version 68 → 69.
- Chap. 10 (RM-047a) et `spec-d703.md`.

## Commit final et état Git
- Code : `9f4faf564`. Ce rapport est dans le commit suivant, rattaché à `9f4faf564`.
