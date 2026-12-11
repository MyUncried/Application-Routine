# Programmes, lot 1 — calendrier versionné, repos dans les occurrences, édition transactionnelle (spec du lot)

Ouvert le 11/12/2026 sur instruction de Hermann (« Poursuis le développement du lot 1 selon la méthodologie BMAD effectivement utilisée dans le projet, en réutilisant les travaux et artefacts existants »). Cadrage : `.github/orchestration/reports/2026-12-11_PROGRAMMES-CADRAGE-BMAD-V2.md` (commit `c501c27e6ccb5437ea548637eede4b401ee02199`).

- **Branche** : `programmes/lot-1-calendrier-20261211`, créée depuis `main` = `a8f26feb5e06899daf72fdf7cc95ed5a748353a3` (vérifié le 11/12/2026 après `git fetch`).
- **Plan directeur approuvé** : PR #475, commit `ee597b0c3273529a927f18de956357eb73f7328d` ; conclusions fonctionnelles et techniques du rapport R4 (commit `a672d282461e898b2aab086d76a74e2ca23a5ab6`), préalables L1-P1 à L1-P6.
- **Sources hors de `main`** (D-673, D-674 ; arbitrages Q1-1, Q5-2, Q5-3, Q3-1) : recopiées dans `sources-normatives-hors-main.md` (même dossier), sans fusion de branche.
- **Sources sur `main`** : registre D-628 à D-635, D-668 à D-672 ; `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` ; `docs/KODJO-Programme-bornage-routines-2026-12-10.md` ; `docs/KODJO-Paliers-reconciliation-2026-12-10.md`.

## Objectif du lot

Livrer le moteur, sans changement visible : aucun programme n'a de repos ni de phase tant que l'écran du lot 3 n'existe pas. Le lot 1 fournit le modèle de données, le calendrier versionné, l'effet des repos sur les occurrences (D-674), les marques des séances placées à la main, l'échéance ferme du domaine (D-673) et l'écriture transactionnelle du programme, avec la revalidation du lancement.

Hors du lot : écrans (lot 3), bornage D-635 et dialogues (lot 2), plan du programme (lot 4), paliers (lots 5 et 6).

## Choix techniques retenus (classe D)

- **Réglage temporel versionné**, table `program_calendar_versions` : `effective_from`, `anchor_date`, réglage en JSON validé par le domaine (mode glissant ou calendaire, longueur de période, durée prescrite L, repos, phases). Une version créée avant le démarrage remplace la précédente ; après, elle prend effet demain (P8).
- **Marche chronologique** (T1) : chaque jour est classé par la version de son jour. Les quantités consommées s'accumulent d'une version à l'autre. Exception : une version dont l'ancrage change (nouveau début, Q3-1) recalcule l'état comme si le programme avait commencé à ce nouveau début ; le passé reste intact.
- **Identité d'une occurrence décalée** (L1-P1) : la clé reste la date nominale produite par la répétition, ce qui conserve exceptions, suppressions, traces, liens d'exécution et rang. La date effective s'en déduit. En inséré, la répétition se déroule sur les jours qui ne sont pas des repos insérés : l'écart nominal depuis le début de la routine est compté en jours non insérés. Un repos intégré retire une occurrence générée sans la décaler.
- **Marque B2** (L1-P2) : colonne `routine_occurrences.manual_date_time`. Elle est posée dès que l'utilisateur change la date ou l'heure d'une occurrence, et conservée si une modification ultérieure revient aux valeurs de la routine. La comparaison porte sur la date générée (décalée), plus sur la clé.
- **Marque B3** : la création d'une routine rattachée à un programme par l'écran de planification (« + Planifier une séance » depuis le programme, ou programme choisi depuis l'Agenda, arbitrage B-2) enregistre la première occurrence avec la marque B2. Aucune nouvelle colonne.
- **Contexte calendrier des routines** : rempli au seul chargement des routines, et ignoré à l'écriture. Une routine sans programme n'a pas de contexte, et sa sortie est strictement identique.
- **Fin fixe** (D-673, L1-P4) : `programs.end_fixed`. Avec une fin fixe, la durée L est la variable : elle est recalculée quand le début ou la fin change, et le début ne change jamais automatiquement. Les repos insérés reportent la fin (D-633), et une fin ferme n'est jamais déplacée (D-669 A01). L'option « insérés » est donc indisponible avec une fin fixe, avec sa raison.

## Stories

### S1 — Calendrier du programme (domaine pur)

Fichiers : `src/domain/programs/ProgramStructure.ts`, `programCalendar.ts`, `phaseMutations.ts` (nouveaux), `Program.ts`.

- Réglage, validation : 1 ≤ repos < cadence ; calendaire et inséré seulement si le repos dure un multiple de 7 jours (D-632) ; insérés indisponibles avec une fin fixe.
- Placement des repos (calendrier § 2) ; fin en intégré et en inséré ; jours actifs ; bandes des phases, fractions P3 et P4, extension de la dernière phase ; dépassement signalé ; début de bande et premier jour actif.
- Versions, ancrages, recalage Q3-1, fin fixe D-673.
- Mutations M1 à M8, avec les options d'échéance ferme indisponibles et leur raison (D-669 A01, D-670).

**Critères d'acceptation**
- Étant donné les exemples E1 à E4, R2-01a à R2-01e et C08 du plan directeur, quand le calendrier est calculé, alors les repos, la fin et les bandes correspondent aux résultats écrits.
- Étant donné une version ajoutée en cours de programme, quand on recalcule, alors aucun jour antérieur à sa date d'effet ne change de classement, de phase ni de période (invariant de préfixe, tests de propriété).
- Étant donné un nouveau début après le démarrage, alors le passé est inchangé et l'avenir suit le nouveau début, avec ou sans fin fixe.
- Étant donné une fin fixe, quand une mutation déplacerait la fin, alors l'option est indisponible avec sa raison.

### S2 — Repos dans les occurrences (T2, D-674)

Fichiers : `src/domain/planning/occurrences.ts`, `Routine.ts`, `PlanningService.ts` (`updateOccurrence`, création « + Planifier une séance »).

- Priorité : commencée > placée ou modifiée à la main (B2, B3, créneau ajouté) > générée (retirée en intégré, décalée en inséré) > trace.
- Le rang ne change pas ; les rappels et comptages sont calculés depuis les mêmes occurrences.

**Critères d'acceptation**
- Étant donné une routine sans programme, alors les occurrences sont identiques à celles de `main` (non-régression sur un jeu de routines).
- Scénarios D674-a à D674-e du plan directeur, et exemple R4 : une séance tous les 2 jours, repos de 2 jours tous les 5 jours. Intégré : J1, J3, J7. Inséré : J1, J3, J7, J11, J13.
- Étant donné une occurrence décalée puis modifiée, supprimée ou commencée, alors son identité, son lien d'exécution et sa trace restent ceux de sa clé nominale, sans doublon.
- Étant donné un retour manuel aux valeurs de la routine, alors la marque est conservée et l'occurrence reste sur un repos créé ensuite.

### S3 — Persistance et migration

Fichiers : `migration050.ts` (arbitrage M-1), `constants.ts`, `migrateDatabase.ts`, `SqliteProgramRepository.ts`, `ProgramRepository.ts`, `SqliteRoutineRepository.ts`.

- Migration : `programs.end_fixed` (0) ; `program_calendar_versions`, avec une version initiale par programme (début, L = fin − début + 1, glissant 7 jours, sans repos ni phase) ; `routine_occurrences.manual_date_time`, remplie pour les occurrences non commencées dont la date ou l'heure est enregistrée.
- Aucune donnée existante réécrite, hors de ces ajouts.

**Critères d'acceptation**
- Étant donné une base à la version précédente avec données, quand on migre, alors chaque programme a sa version initiale, les occurrences gardent leurs dates, et la chaîne complète se rejoue depuis la version 49.

### S4 — Édition transactionnelle et lancement (T3, L1-P6)

Fichiers : `ProgramService.ts`, `programEditProjection.ts` (nouveau), dépôts (variante transactionnelle), `SqliteExecutionRepository.ts`, `ExecutionService.ts`, `ProgramSheetScreen.tsx` (raccordement seulement).

- Projection pure, puis empreinte des faits lus, puis confirmations existantes. La persistance se fait en une transaction : prise du verrou, relecture de l'empreinte, annulation si elle diffère.
- Les rappels sont rafraîchis après la transaction. L'annulation compensatoire `discardModalWork` est conservée.
- Lancement depuis une occurrence : dans la transaction de création, l'occurrence est résolue de nouveau sous verrou. Si elle n'est plus admissible, rien n'est créé.

**Critères d'acceptation**
- Étant donné un échec en milieu de transaction, alors la base est identique à l'état initial.
- Concurrence sur deux connexions distinctes : un lancement validé d'abord fait diverger l'empreinte ; une édition validée d'abord rend le lancement impossible sur une occurrence retirée ; un lancement pendant l'édition attend ou échoue proprement.
- Le comportement visible des écrans existants est inchangé.

## PRESERVE (plan directeur)

Catalogue, duplication et suppression des programmes ; suivi de la douleur ; identité des routines et des occurrences historiques ; occurrences, rappels et planification des routines sans programme ; rotation x/n ; exceptions ; rattrapage sur 10 jours ; lancement libre ; rattachement automatique D-553 ; reprise d'une exécution ; `executions.program_id` ; `discardModalWork` ; écran de planification.

## Arbitrages de Hermann (11/12/2026)

- **M-1 — Ordre d'intégration des migrations** (T4) : « Formats d'abord, lot 1 en 50 ». La chaîne 46 à 49 est intégrée avant le lot 1, dont la migration prend le numéro 50. [Précisé le 11/12/2026 par Hermann : « M-1 ne doit pas bloquer la recette. Renumérote dès maintenant la migration du lot 1 en 50. Pour la recette, prépare une branche dédiée contenant la chaîne 46–49 actuelle (empreintes identiques sur toutes les branches) puis le lot 1 ; aucune fusion dans main. » — remplace : « D'ici là, elle est enregistrée provisoirement à la suite de `main` (46) pour les tests de la branche, puis renumérotée à l'intégration. La recette iPhone du lot 1 attend cette intégration. »] La migration est `migration050`, appliquée seulement depuis la version 49 : seule, la branche du lot ne migre pas au-delà de 45 (arrêt explicite, sans saut de 46 à 49) ; ses tests de base s'exécutent sur la branche de recette.
- **B-1 — Créneau décalé au-delà de la fin propre de la routine** (L1-P3) : « La fin de la routine est ferme ». Une séance générée qu'un repos inséré décalerait après la dernière date de la routine n'est pas produite. Interprétation technique : la dernière date vaut pour « jusqu'au » comme pour « pendant N » (`lastPossibleDate`). Une borne liée au programme relève du lot 2.
- **B-2 — Séance créée à la main depuis l'Agenda** (D-674 B3) : « Oui, même règle ». Toute routine créée par l'écran de planification avec un programme choisi, depuis le programme ou depuis l'Agenda, enregistre sa première séance avec la marque B2.

## Suivi

| Story | État | Commit | Tests |
|---|---|---|---|
| S1 | livrée, recette iPhone sur la branche de recette | commit de livraison du lot | `programCalendar.test.ts` (16), `phaseMutations.test.ts` (13) |
| S2 | livrée, recette iPhone sur la branche de recette | commit de livraison du lot | `occurrencesRestDays.test.ts` (17), `occurrenceModification.test.ts` |
| S3 | livrée, migration 050 (M-1) | commit de livraison du lot | `programLot1.persistence.test.ts` (migration 050 depuis 49), tests de version ajustés à 50 |
| S4 | livrée, recette iPhone sur la branche de recette | commit de livraison du lot | `programLot1.persistence.test.ts` (transaction, conflit, revalidation, deux connexions WAL), `ExecutionService.pre10`, `beforeSession.d577`, `CalendarWeekScreen.integration` |

Suite complète (11/12/2026) : 4 suites et 6 tests en échec, tous présents à l'identique sur `main` (`a8f26feb`) avant le lot ; aucune régression. Détail dans `.github/orchestration/reports/2026-12-11_PROGRAMMES-LOT-1.md`.

**Écarts au plan de la spec**
- S4 : pas de fichier `programEditProjection.ts`. La projection existante de `ProgramSheetScreen` est conservée ; l'empreinte est calculée par le dépôt (`editFingerprint`), sur les routines de la projection, et relue sous verrou dans `ProgramService.commitEdit`.
- S4 (relecture du 11/12) : une occurrence commencée n'est jamais décalée après coup ; lancée à une date décalée par un repos inséré, cette date est figée dans la transaction du lancement (D-536).
- Interface du lot 1 vers les écrans de réglage (lot 2) : les mutations et le calendrier existent dans le domaine, sans écran (hors périmètre du lot 1).

**Synchronisation code et documentation**
- S1, S2 : classe A — conformité au plan directeur approuvé (`ee597b0c`) et aux décisions D-673 et D-674 (registre sur `docs/programmes-paliers-reconciliation-20261210`, recopiées dans `sources-normatives-hors-main.md`). Aucune spécification modifiée sur la branche ; ces sources ne sont pas sur `main` (pas de fusion des branches de documentation).
- Arbitrages B-1, B-2, M-1 : classe B, recopiés textuellement ci-dessus ; leur report dans le registre (chapitre 07) se fera avec l'intégration de la documentation des programmes, **non appliqué ici**.
- S3, S4 : classe D (migration, transaction, verrou, empreinte, revalidation) ; le gel de la date au lancement applique D-536 (classe A).
