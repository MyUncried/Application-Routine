# 2026-12-21 — LOT6-REPETITION-JOURS (D-713)

## Identifiant et objectif
Lot 6 — Répétition et jours par palier (D-713). Section « Planification » (Répétition, Jours) en tête de la fenêtre Paliers ; créneaux
selon le palier en vigueur.

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221`, créée depuis `4243c54ba` (fin du lot 5 : frise des paliers sur le brouillon).

## Périmètre demandé
Points 1 à 8 de la demande : section Planification et Réf. ; Répétition au clavier numérique avec le bouton d'unité ; Jours (case
encadrée, pastilles sous le tableau, « — » en répétition en jours) ; écriture des jours (LMeV, L-MeV, L-S, « N j », « Tous ») ; mise en
page PROG 14 ; créneaux (posés d'avance en temps passé et Par phase, recalculés au passage en N séances et Manuel, passé inchangé) ;
paliers franchis figés et grisés ; Cycles avec allègement.

## Périmètre réellement traité
Tout le périmètre. Mise en page PROG 14 : le cadre « Paliers déclenchés » / « Déclenchement », la légende et « + Ajouter un palier »
étaient déjà séparés et conformes (recette du 14/12) — conservés. Aucune ligne « Séances / sem. » n'existait dans la fenêtre Paliers.

## Constats
- Le passage manuel (D-710) enregistre son passage après la consolidation : un recalcul explicite des créneaux y a été ajouté.
- La fin de séance ne consolidait pas les passages « Après N séances » : appel ajouté (`consolidateAfterExecution`).

## Preuves et tests
- `levelPlanning.d713.test.ts` : 10/10 (LMeV, L-S, L-MeV, MaMeVS, « 4 j », « Tous », « 1 sem. », « 10 j », héritage de Réf., « — » en
  jours, flèches, fusion de la planification datée, créneaux par tranche, passé inchangé).
- `levelSchedule.d713.persistence.test.ts` : 4/4 (Durée posée d'avance et modification du palier actif à partir d'aujourd'hui ;
  N séances recalculées au passage ; Manuel au passage manuel ; Par phase posée d'avance ; passé et réalisé inchangés).
- `RoutineLevelsSheet.test.tsx` : 38/38 (dont 5 nouveaux D-713).
- `migration073.levelPlanning.test.ts` : 1/1 (colonnes, table, routines existantes sans planification datée, idempotence, suppression
  en cascade). Migration non soumise en recette.
- Non-régression ciblée (`src/infrastructure/database`, `src/features/programs`, `src/domain/planning`, JournalScreen, PlanningScreen) :
  1207 réussis, 6 échecs **déjà présents sur la base `4243c54ba`** (vérifié en remisant les changements) :
  copies de séance (`SqliteSessionRepository` P3-18, `copiesAndSnapshots.story13` AC9, `mfnPersistence.a12`, `mfnServices.a13` ×2) et
  `migration069` (lecture des routines à la version 69 : « no such column: deload_json », depuis la 072). Hors périmètre, non corrigés.
- Attendus de version figés passés de 72 à 73 (même balayage que la migration 072) ; listes de tables des tests 031 et 033 complétées.
- `tsc` : OK. `eslint` sur les fichiers touchés : OK, sauf 4 erreurs `react-hooks` d'`ExecutionScreen.tsx` déjà présentes sur la base.

## Hypothèses non démontrées / À CLARIFIER (consignés dans la spec du lot, non bloquants)
1. Flèches : Jours, plus de jours = ▲ ; Répétition, période plus courte = ▲ ; égalité sans marque.
2. Routine sans répétition : « — », non modifiable.
3. Changement de Réf. : règle actuelle de modification d'une routine.
4. Toucher de nouveau la case Jours encadrée referme les pastilles.
5. Répétition et jours reportés aux paliers suivants non passés (règle des valeurs du 14/12).

## Modifications réalisées
Domaine (`levelPlanning.ts`, `occurrences.ts`, `Routine.ts`, `routineLevels.ts`, `RoutineLevelRepository.ts`), migration 073,
dépôts SQLite (paliers, routines), service des paliers (`refreshScheduleIn`, `refreshSchedules`, `consolidateAfterExecution`, passage
manuel), `ProgramService`, `ExecutionScreen` (fin de séance), brouillon (`setLevelPlanning`), fenêtre Paliers, `WeekdayPills` (extrait
de `PlanningScreen` sans changement de rendu), `EditableField` (prop `unitMenu` transmise), libellés fr/en.

## Synchronisation code / documentation
Classe A pour chaque comportement (D-713, complément DSF du 21/12, D-709, D-710, D-711) ; choix techniques classe D (spec du lot) ;
À CLARIFIER non promus en règle. Documents normatifs modifiés : aucun (A/D).

## Non corrigé / hors périmètre
Les 6 échecs de tests et les 4 erreurs eslint préexistants ci-dessus.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », points 233 à 240 : section et Réf. ; Répétition P2 ; Jours P2 et changement de palier ; écriture des
jours ; répétition en jours « — » ; créneaux au passage (Manuel) ; Cycles (posés d'avance à Charge 2) ; palier franchi grisé. Rendu,
bouton d'unité de la barre et fondu du cadre à confirmer sur l'iPhone.

## Fichiers modifiés
Commit `0b8a284b7` (74 fichiers, dont 48 tests de version) ; ce rapport.

## Commit final
Code : `0b8a284b7`. Rapport : commit suivant sur la même branche.

## État Git
Branche `programmes/lot-6-repetition-jours-20261221`, synchronisée avec `origin` après push ; arbre propre.
