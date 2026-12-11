# 2026-12-11 — PROGRAMMES-LOT-1 : développement du lot 1 (calendrier, repos, édition transactionnelle)

## Identifiant et objectif

- **Mission** : `PROGRAMMES-LOT-1`. Développer le lot 1 du plan directeur des programmes, phases, repos et paliers. Le plan est approuvé (cadrage `2026-12-11_PROGRAMMES-CADRAGE-BMAD-V2.md`, commit `c501c27e`). Méthode : BMAD, avec la spec de lot `_bmad-output/programmes-lot-1/spec-programmes-lot-1.md`.
- Les anciens protocoles d'orchestration (V1.3, VNext) n'ont pas été appliqués, sur instruction de Hermann. Le présent rapport répond à la règle de livraison documentaire de `CLAUDE.md`.

## Branche et commit de départ

- Branche : `programmes/lot-1-calendrier-20261211`, worktree `C:\Dev\kodjo-programmes-lot1`.
- Départ : `origin/main` `a8f26feb5e06899daf72fdf7cc95ed5a748353a3`.
- Commits du lot :
  - `8bf051b30` : spec BMAD et sources normatives hors de `main`.
  - `be92027c2` : code et tests.
  - Rapport : le commit qui contient ce fichier.

## Périmètre demandé

Le lot 1 du plan directeur (T1 à T4) comprend :
- le calendrier versionné ;
- les repos intégrés et insérés ;
- les phases et leurs mutations (domaine) ;
- les repos dans les occurrences (D-674) ;
- la persistance et la migration ;
- l'édition transactionnelle du programme ;
- la revalidation du lancement (L1-P6 du rapport R4).

Les conclusions fonctionnelles et techniques de R4 sont prises en compte. Ses prescriptions relatives aux anciens protocoles ne le sont pas.

## Périmètre réellement traité

| Story | Contenu |
|---|---|
| S1 | `ProgramStructure.ts` (réglage, validation, sérialisation), `programCalendar.ts` (calendrier versionné, repos, fin intégrée ou insérée, bandes de phases P3 et P4, dépassement, `withNewVersion`, recalage Q3-1, fin fixe D-673), `phaseMutations.ts` (M1 à M8, réglage des repos, refus motivés). |
| S2 | `occurrences.ts` : un repos intégré retire la séance générée ; un repos inséré la décale par le décalage cumulé, avec clé et rang nominaux. Les séances commencées, déplacées à la main (marque `manualDateTime`, D-674 B2) ou ajoutées gardent leur date. B-1 : une séance décalée au-delà de la dernière date de la routine n'est pas produite. B-2 et B3 : la première séance d'une routine créée avec un programme est marquée. |
| S3 | Migration provisoire **046** : `programs.end_fixed`, `program_calendar_versions` (une version initiale par programme), `routine_occurrences.manual_date_time` (occurrences non commencées dont la date ou l'heure est enregistrée). `DATABASE_VERSION = 46`. Dépôts : versions, empreinte d'édition, repos chargés avec les routines. |
| S4 | `ProgramService.commitEdit` écrit en une transaction : verrou d'écriture (`UPDATE … WHERE 0`), empreinte relue sous verrou, `CONFLICT` puis annulation si elle diffère. Programme, versions, rattachements et créneaux raccourcis sont écrits ensemble ; les rappels sont rafraîchis après validation. `discardModalWork` est inchangé. Le lancement (`SqliteExecutionRepository.create`) est revalidé sous verrou : l'occurrence doit exister, à la date présentée (`occurrenceDate` transmis par l'Agenda), avec le rang lancé. Sinon `OccurrenceUnavailableError` : rien n'est écrit et l'écran d'exécution revient à l'Agenda. Une date décalée est figée au lancement (D-536). |

## Constats

- **Défaut trouvé par la relecture indépendante, puis corrigé.** Une séance commencée sans date enregistrée était décalée après coup par un repos inséré : rattachement à un programme, ou nouvelle version. La séance commencée garde désormais son jour d'origine. Une séance lancée à une date décalée a cette date figée dans la transaction du lancement. Les tests de régression sont dans `occurrencesRestDays.test.ts` et `programLot1.persistence.test.ts`.
- **Point latent, non corrigé.** `calendarFor` recalcule la durée prévue avec le motif de repos de la version courante seulement. Si le motif changeait entre versions en mode inséré, une sauvegarde à dates inchangées pourrait ajouter une version. Ce cas est inatteignable au lot 1, qui n'a aucun écran de réglage des repos. Il est à reprendre avec le lot 2.
- La relecture n'a trouvé aucun autre défaut sérieux. Elle a vérifié :
  - des occurrences identiques à `main` pour les routines sans programme ;
  - aucune transaction imbriquée ;
  - le verrou pris avant toute lecture ;
  - une migration idempotente ;
  - aucun rappel rafraîchi dans une transaction annulée.

## Preuves et tests

- `npx tsc --noEmit -p .` : aucune erreur.
- Suites ciblées (`src/domain/planning`, `src/features/programs`, `src/features/planning`, `src/features/execution`, `src/infrastructure/database`) : **1112 réussis sur 1112** après la correction.
- Suite complète `npx jest` (avant la correction de relecture, qui ne touche que les suites ciblées relancées ci-dessus) : 526 suites ; **7201 réussis, 6 en échec, 33 ignorés**.
- Les 4 suites en échec échouent aussi sur `main` `a8f26feb`, vérifié une à une. Ce sont des échecs antérieurs au lot, pas des régressions :
  - `CatalogueLifecycle.e7.integration` ;
  - `CompositionScreen` ;
  - `ExerciseScreen` ;
  - `pre4Story11Controls` (empreinte de `tokens.ts`).
- La référence `main` donnait aussi 4 suites et 6 tests en échec.
- Nouveaux tests :
  - `programCalendar.test.ts` (16, dont une propriété d'invariant de préfixe sur 60 tirages) ;
  - `phaseMutations.test.ts` (13) ;
  - `occurrencesRestDays.test.ts` (17) ;
  - `programLot1.persistence.test.ts` (14), qui couvre :
    - la migration depuis la version 45 avec données, et son rejeu ;
    - les versions après un changement de fin ;
    - les repos chargés et la marque B3 ;
    - D-674 B2 ;
    - l'annulation complète sur échec ;
    - `CONFLICT` ;
    - l'écriture groupée avec rafraîchissement des rappels ;
    - `discardModalWork` ;
    - la revalidation du lancement (repos intégré, date décalée, routine libre) ;
    - deux connexions WAL distinctes (verrou et occurrence retirée non ressuscitée).
- Tests existants ajustés :
  - version de schéma 45 → 46 (tests de migration 012 à 045, même pratique que la branche Formats) ;
  - table `program_calendar_versions` dans les inventaires 031 et 033 ;
  - marque `manualDateTime` (037, `occurrenceModification`) ;
  - paramètre `occurrenceDate` (`CalendarWeekScreen.integration`) ;
  - routine réelle pour les lancements liés (`ExecutionService.pre10`, `beforeSession.d577`) ;
  - fixtures `endFixed`.

## PRESERVE

Éléments conservés, d'après les tests existants verts et inchangés dans leur intention :
- catalogue, duplication et suppression des programmes ;
- suivi de la douleur (`ProgramService.painOption`, `beforeSession.d577`) ;
- occurrences, rappels et planification des routines sans programme (`restContext` nul, donc chemin inchangé) ;
- rotation, exceptions, rattrapage D-540 ;
- lancement libre ;
- rattachement D-553 ;
- `executions.program_id` : même date qu'auparavant sans repos ;
- `discardModalWork` ;
- écran de planification (`ProgramScreens`, 26 tests).

## Hypothèses non démontrées

- Le verrou par écriture sans effet suppose le mode WAL d'expo-sqlite et la transaction différée de `withExclusiveTransactionAsync`. La preuve vient de `node:sqlite` sur deux connexions, pas de l'iPhone.
- Sans `busy_timeout`, un lancement simultané à une édition échoue proprement au lieu d'attendre. Ce choix est accepté comme « échoue proprement » (critère S4).

## Modifications réalisées

Voir `git show --stat be92027c2` : 67 fichiers, dont 11 nouveaux. Domaine (`src/domain/programs`, `src/domain/planning`), dépôts SQLite, migration 046, `ProgramService`, `PlanningService`, raccordements `ProgramSheetScreen`, `ExecutionScreen`, `CalendarWeekScreen`, `executionChain` et `app/execution.tsx`, puis les tests.

## Non corrigé, hors périmètre

- **Renumérotation 046 → 050** à l'intégration après la chaîne Formats 46 à 49 (arbitrage M-1) : `migration046.ts`, `constants.ts`, `migrateDatabase.ts` et les tests de version.
- Écrans de réglage des phases et repos : lot 2.
- Point latent de `calendarFor` (voir Constats).
- Report des arbitrages B-1, B-2 et M-1 au registre (chapitre 07) : à faire avec l'intégration de la documentation des programmes, qui est hors de `main`. **Non appliqué.**
- Formatage Prettier non appliqué : aucun fichier touché n'était conforme sur `main` (fins de ligne).

## À vérifier sur appareil réel

Après l'intégration M-1, recette iPhone :
- Agenda d'une routine de programme avec repos intégrés, puis insérés ;
- séance déplacée à la main sur un repos ;
- lancement d'une séance retirée entre l'affichage et le lancement (retour à l'Agenda) ;
- modification d'un programme pendant qu'une séance démarre ;
- migration d'une base réelle (programmes, occurrences déplacées).

## Fichiers modifiés

- `_bmad-output/programmes-lot-1/spec-programmes-lot-1.md` (suivi, écarts, synchronisation) ;
- les fichiers de `be92027c2` ;
- le présent rapport.

## Synchronisation code et documentation

- **A** : plan directeur, D-673, D-674, D-536.
- **B** : arbitrages B-1, B-2 et M-1, recopiés dans la spec ; registre à reporter (préparé, non appliqué).
- **D** : technique.

Détail dans la spec, section Suivi.

## Commit final et état Git

- Commit du rapport : voir le message de livraison.
- La branche est poussée sur `origin` sans PR ni fusion.
