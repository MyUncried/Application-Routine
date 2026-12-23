# 2026-12-12 — PROGRAMMES-LOT-4 — Plan du programme

## Mission

- **Identifiant** : PROGRAMMES-LOT-4.
- **Objectif** : lot 4 du plan directeur (PR #475, `ee597b0c3`) — plan du programme : trois vues, comptage et navigation (D-633, D-672 ; AR-2, AR-3 ; CE-PROG-02-C ; C20).
- **Méthode** : BMAD (spec `_bmad-output/programmes-lot-4/spec-programmes-lot-4.md`), sans autre protocole d'orchestration.
- **Instruction de Hermann (12/12/2026)** : « ok, va donc jusqu'au lot 5 » ; « s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ».

## Branche et commit de départ

- Branche `programmes/lot-4-plan-programme-20261212`, empilée sur le lot 3 (`81ce6a120`).
- Commits : `23c175a89` (étape A : moteur, migration 052, service), `282e0c1eb` (étape B : écran), puis le commit de ce rapport.

## Périmètre demandé / traité

| Demandé (plan, lot 4) | Traité |
|---|---|
| Moteur pur `programPlanModel.ts` : périodes, colonnes, repos par version ; barres ; une marque par séance (états de l'Agenda ; supprimée en gris hors compteurs), séance un jour de repos (AR-2, AR-3) ; « réalisées » et « prévues » ; durées qualifiées et réalisées ; couleurs de la frise à la semaine | Oui |
| Trois vues : frise au jour (6 semaines), frise à la semaine (13 semaines), calendrier (un mois) ; composant sur mesure | Oui |
| Navigation : flèches ou glissement, une semaine (frises) ou un mois (calendrier) ; arrêt aux bornes, flèche grisée ; vue mémorisée par programme, hors brouillon ; sélection conservée au changement de vue, effacée si l'élément disparaît ; pas de pincement | Oui |
| La sélection d'une phase ou d'une routine affiche sa carte | Oui (carte de routine PROG 18, reportée du lot 3 ; Volume de la carte de phase) |
| Migration `programs.plan_view` (plan, § Migration, ligne 4) | Oui (052) |

## Constats

- Les paliers n'existant pas encore, la carte de routine affiche « Paliers : Aucun » sans action (C29).
- La liste des routines du lot 3 reste sous le plan pour garder « Retirer » (B24) (C30).
- Dans les tests, le registre des gestes de `react-native-gesture-handler/jest-utils` garde le geste du premier rendu ; le test du glissement part donc de la vue d'ouverture. Sur l'appareil, `GestureDetector` suit le geste courant (recréé à chaque rendu).

## Modifications réalisées

- Nouveaux : `src/features/programs/programPlanModel.ts`, `ProgramPlan.tsx`, `ProgramRoutineCard.tsx`, `src/infrastructure/database/migrations/migration052.ts`, `src/features/programs/__tests__/programPlanModel.test.ts`.
- `ProgramSheetScreen.tsx` : chargement des données de l'Agenda sur la période du brouillon, projections du Catalogue (si le service des séances existe), plan, vue mémorisée, sélection routine / phase / jour, Volume, carte de routine.
- `ProgramPhases.tsx` : ligne Volume.
- `ProgramRepository.ts`, `SqliteProgramRepository.ts`, `ProgramService.ts` : `planView`, `setPlanView`, `planData`.
- `constants.ts` (version 52), `migrateDatabase.ts` (étape 51 → 52).
- i18n : `frPrograms.ts`, `enPrograms.ts` (`plan`, `phases.volume`).
- Tests : `ProgramScreens.test.tsx` (6 tests du plan) ; versions figées 51 → 52 dans 39 fichiers de tests.

## Preuves et tests

- `npx tsc --noEmit` : propre. `eslint` (`src/features/programs`, `src/shared/i18n`, migration, dépôt) : propre.
- `programPlanModel.test.ts` : 12/12 (marques, comptage, supprimée, lancée non terminée, qualification, séance un jour de repos, débuts de période glissants et calendaires, transitions de phase, frise à la semaine, navigation, migration 052 avec données).
- `ProgramScreens.test.tsx` : 44/44.
- `jest -w 2 src/features/programs src/features/planning src/domain src/shared src/infrastructure` : 4107 réussis, 7 ignorés, 5 échecs **préexistants** (PRE-7 A1.2, A1.3 ×2, PRE-3 P3-18, empreinte de `tokens.ts` PRE4-1.1/AC25), identiques à la base des lots 2b et 3.

## Synchronisation code / documentation

- Classe **A** pour le moteur, la vue mémorisée, les vues et la navigation (D-633, D-672, AR-2, AR-3, plan directeur).
- Choix C24 à C33 consignés dans la spec du lot (classes C/D) ; aucun document normatif modifié.

## Hypothèses non démontrées

- Rendu sur iPhone des trois vues, du contrôle « Vue du plan », des marques (9 pt), des hachures et du glissement : non vérifié ; aucun contrôle visuel automatique. **Validation visuelle de Hermann requise**.
- Durée réelle d'une séance complétée = fin − début de l'Exécution (même calcul que l'Agenda).

## Éléments non traités ou hors périmètre

- Paliers (lot 5), planification par palier (lot 6).
- Rendu fin des repos sur les barres (pointillés), à revoir après validation visuelle (C31).

## Vérifications à faire sur appareil réel (Routine Dev, port 8082)

La base de l'appareil passe de la version 51 à 52 au rechargement (colonne ajoutée, aucune donnée modifiée).

1. Programme à venir de 6 semaines au plus : frise au jour ; plus long : frise à la semaine ; commencé : calendrier du mois en cours.
2. Flèches ‹ › et glissement horizontal : une semaine (frises), un mois (calendrier) ; flèche grisée aux bornes.
3. Changer de vue, fermer, rouvrir : la vue est retrouvée ; « Enregistrer » reste grisé.
4. Frise au jour : repères de période, repos gris, jour courant teinté, barres et marques aux couleurs de l'Agenda.
5. Frise à la semaine : « réalisées / prévues » (vert, orange, rouge ; bleu en cours ; gris à venir).
6. Calendrier : bandes de phase, repos hachuré, pastilles ; toucher un jour : carte du jour.
7. Toucher une barre : carte de la routine, « Modifier › » ; toucher une phase : carte de phase avec Volume.

## Fichiers modifiés

`git diff --stat 81ce6a120..HEAD` sur la branche.

## Commit final et état Git

- Code : `282e0c1eb` ; rapport : commit suivant sur la même branche, poussé.
- Aucune PR, aucune fusion dans `main`, aucune fusion de branche de documentation.
