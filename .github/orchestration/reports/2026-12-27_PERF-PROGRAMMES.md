# 2026-12-27 — PERF-PROGRAMMES : modale du programme, carrousel, catalogue des programmes

## Objectif

Demande de Hermann du 27/12/2026 (« Oui » aux corrections proposées, priorités 2 et 3) : supprimer l'attente et les lectures répétées des écrans des programmes, **sans aucun changement de comportement ni de rendu visible**. Règles de la refonte A conservées (« Un seul objet brouillon du programme […] calculé par la même logique que l'enregistrement ») : le brouillon reste la source de vérité dès qu'une modification existe, `differs` et le bouton Enregistrer restent exacts. Classe documentaire : **D** (technique).

Complément du coordinateur : intégrer les constats F01–F04 de l'audit indépendant (`2026-12-27_AUDIT-PERFORMANCE-ECRANS-LISTES.md`, commit 6c1bc9069) et réutiliser le mécanisme `writeVersion` de `perf/catalogues` (fusionné dans l'intégration, 52e5fa1bb).

## Branche et commit de départ

- Branche : `perf/programmes` (worktree `C:\Dev\KODJO-PERF-PROG`).
- Départ : `4df4ad3c27bf0c282430379e62972c96faf12db7` (`origin/integration/fortime-programmes-20261211`).
- Intégration fusionnée en cours de mission (instruction du coordinateur) : `52e5fa1bb` → merge `6c6a5e515`.

## Périmètre demandé / traité

| Point | Demandé | Traité |
|---|---|---|
| 1a | Ouverture sans modification : état enregistré, sans brouillon à blanc | **Non retenu** (correction du coordinateur du 27/12, règle de Hermann « je ne suis pas d'accord pour que tu changes le comportement sans me dire ») : aucun critère sûr de normalisation ; comme avant, rien n'est affiché avant le brouillon, désormais 156/281 requêtes au lieu de 746/1 416 |
| 1b | Jamais deux fois le même calcul ; premier plan : recalcul seulement après écriture | Fait (clé sérialisée de la demande ; `databaseWriteVersion`) |
| 1c | Affichage précédent gardé pendant un calcul | Fait (inchangé : l'état précédent reste jusqu'au résultat) |
| 1d | Historique, utilisateur, paliers lus une fois par calcul | Fait (`cachedWriteScope`, `CachedLevelRepository`, `bound({ shareReads })`, `withRepository(…, { shareHistory })`, utilisateur mémorisé) ; consolidation conservée (le calendrier du brouillon en dépend) |
| 1e | `useMemo` des modèles du plan, props stables | Fait **par le React Compiler** : `ProgramSheetScreen` était refusé par le compilateur (4 blocages) ; il est désormais compilé (test `programs.reactCompiler.test.ts`) |
| 1f | Premier plan : `routinesOf` une fois ; Catalogue des séances seulement après écriture | Fait |
| 2a | `carouselDetailsFor` groupé + équivalence | Fait (`carouselSource`, `carouselDetailsFor`, `carouselDetails` conservé) |
| 2b | Projection minimale des séances | Fait (`listCatalogueSessionHeads`, `SELECT id, name, status`) |
| 2c | Pas de relecture par frappe ni par onglet | Fait (cache par objet programme lu ; relecture quand la liste est relue après écriture) |
| 2d | `listSummaries` : historique une fois, index `Map` | Fait (+ calendriers groupés) |
| 2e | Rendu du carrousel | Fait (séparateur hors rendu, `keyExtractor` stable, `getItemLayout` exact) ; `now` calculé à chaque rendu comme avant ; pas de `memo` manuel (compilateur actif, aucun coût observé) |
| 2f | Ne pas toucher CatalogueScreen | Respecté (le mécanisme `writeVersion` de perf/catalogues suffit) |
| 3 | Feuilles Attach / Choice / CopySource | Non applicable : Choice et CopySource affichent les cartes complètes (progression, phases) — lecture déjà optimisée par `listSummaries` ; AttachSheet n'utilise pas `listSummaries` |
| F02 | Lectures de la planification ouverte depuis la modale | Fait (lectures simultanées regroupées dans un seul brouillon ; état enregistré lu quand le brouillon de l'édition vide l'a confirmé identique) |
| F04 | Virtualisation de la liste Actifs/Terminés | **Restant** (voir À clarifier) |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : contenu affiché (routines, plan, frise, paliers, cartes, carrousel), règles de décompte (D-717, D-718, décision du 26/12 sur le Ressenti, D-721), `differs`, Enregistrer, croix, enregistrement (même `applyEdit`), gestes et primitives natives, CatalogueScreen, PlanningScreen.
- **CHANGE** : nombre et forme des lectures ; version des écritures d'une transaction (comptée après `COMMIT` seulement). Aucun changement visible (correction du 27/12 : l'affichage d'abord de l'état enregistré est retiré).
- **FORBIDDEN** : CatalogueScreen, PlanningScreen, changements visuels, InteractionManager, `removeClippedSubviews`.

Preuve PRESERVE : tests d'équivalence (ci-dessous) et suites existantes vertes ; aucun fichier de rendu modifié hors des lignes listées.

## Analyse historique (règle permanente)

- Brouillon complet à chaque ouverture : introduit par `ebce856f7` (refonte A, 26/12/2026) ; mesuré par `2026-12-27_DIAG-PERF-OUVERTURE-PROGRAMME.md` ; attribution **démontrée** (bancs ci-dessous).
- Lectures répétées dans `applyEdit` (routine relue ~9 fois, paliers, utilisateur 57 fois) : antérieures (lots 1–5 des programmes), révélées par la refonte A qui exécute `applyEdit` à blanc — introduction ≠ détection.
- Carrousel par carte : `2c6e3e9ac` (D-721) ; `listCatalogueSessions` complet par carte : D-718 (`4e0b3f3fd`).
- Version des écritures : `6873b0d77` (perf/catalogues) comptait les écritures d'une transaction annulée — chaque brouillon à blanc avançait la version, ce qui aurait fait relire le catalogue et la modale après chaque calcul ; corrigé ici (`ExpoDatabase` : compté après `COMMIT` seulement). Attribution **démontrée** par lecture du code (`withExclusiveTransactionAsync`).

## Mesures (base SQLite réelle `node:sqlite`, mêmes dépôts que l'iPhone)

AVANT mesuré au commit de départ dans un arbre temporaire (supprimé), mêmes scénarios ; APRÈS : `programs.perfBudget.test.ts`.

| Écran / scénario | AVANT requêtes (SELECT, lignes, ms) | APRÈS requêtes (SELECT, lignes, ms) |
|---|---|---|
| Ouverture modale, 5 routines (lectures + brouillon avant affichage) | 746 (731, 1 064, 152) | **156** (141, 267, ~65) |
| — (même ligne : lectures + brouillon avant affichage, comme avant) | | **156** (141, 267, ~65) |
| Ouverture modale, 10 routines | 1 416 (1 391, 1 734, 220) | **281** (256, 402, ~105) |
| — 10 routines (lectures + brouillon) | | **281** (256, 402, ~105) |
| Brouillon modifié, 5 routines | 735 (720 SELECT) | 148 (133) |
| Brouillon modifié, 10 routines | 1 405 (1 380 SELECT) | 273 (248) |
| Carrousel, 4 programmes | 44 (44, 258, 8) | **9** (9, 60, ~7) |
| Carrousel, 16 programmes | 176 (176, 3 720, 58) | **9** (9, 222, ~19) |
| `listSummaries`, 22 programmes | 65 (65, 1 901, 50) | **9** (9, 315, ~25) |

Budgets fixés dans le test : ouverture ≤ 50 + 32 × routines ; carrousel ≤ 10 ; `listSummaries` ≤ 12 ; brouillon ≤ 40 + 32 × routines (le brouillon écrit, puis relit, chaque routine : ce reste croît avec le nombre de routines). Sur l'iPhone, le carrousel lisait en plus deux catalogues complets des séances par carte (remplacés par une projection d'une requête).

## Constats de l'audit indépendant

| Constat | Classement | Preuve |
|---|---|---|
| F01 (brouillon complet à l'ouverture, lectures répétées) | **Partiel** — lectures répétées corrigées et vérifiées ; le brouillon de l'édition vide reste calculé avant tout affichage, comme avant (aucun critère sûr pour s'en passer sans changer l'affichage) | Total AVANT 746 (731 SELECT) → 156 (141 SELECT) pour 5 routines ; 1 416 (1 391) → 281 (256) pour 10 ; refonteA « constat 2 » prouve que l'état enregistré peut différer du brouillon d'une édition vide |
| F02 (lectures de la planification ouverte depuis la modale, partie programme) | **Corrigé et vérifié** | Lectures simultanées pour la même édition : un seul brouillon (`withDraft` regroupe) ; état enregistré lu (`withSaved`) quand le brouillon vide l'a confirmé (`differs` faux). Suites refonteA (fenêtre Paliers, planification rouverte) vertes |
| F03 (carrousel, `periodDone`) | **Corrigé et vérifié** | 44/176 → 9/9 requêtes ; cartes calculées à l'affichage (`details` mémorisé) ; `periodDone` indexé (`Map`), séances futures comprises ; équivalence avec l'ancien algorithme recopié (4 et 16 programmes, 22 pour `listSummaries`) |
| F04 (listes Actifs/Terminés et choix en ScrollView+map) | **Restant** | Voir À clarifier |

## Modifications réalisées (fichiers)

- `src/features/programs/ProgramService.ts` : `withSaved`, `carouselSource`, `carouselDetailsFor`, `listSummaries` groupé, portée mémorisée, regroupement de `withDraft`. [`savedState` — retiré avec l'affichage de l'état enregistré, 27/12.]
- `src/features/programs/levelReadCache.ts` (nouveau) : `CachedLevelRepository`, `cachedWriteScope`, `once`, `onceBy`.
- `src/features/programs/RoutineLevelService.ts` : `bound({ shareReads })`. [`batchReader` — retiré.]
- `src/features/planning/PlanningService.ts` : `withRepository(…, { shareHistory })`, historique passé à `periodSessionsFor`/`periodProgress`/`periodDone`, `periodDoneOf` indexé, `startedTestOf` exporté.
- Dépôts : `SqliteRoutineLevelRepository` (assemblage factorisé ; `loadMany`/`executionLevelsMany` retirés), `SqliteProgramRepository` (`calendarVersionsFor`, `executionFeedbacksFor`, utilisateur mémorisé), `SqliteRoutineRepository` (utilisateur mémorisé), `SqliteSessionRepository` (`listCatalogueHeads`) ; ports correspondants (méthodes optionnelles).
- `src/features/sessions/SessionService.ts` (`listCatalogueSessionHeads`), `SessionServiceProvider.tsx` (projection).
- `src/infrastructure/database/ExpoDatabase.ts` : écritures d'une transaction comptées après `COMMIT` seulement.
- `src/features/programs/ProgramSheetScreen.tsx` : file sans récursion, clé de demande, premier plan selon la version des écritures et le jour, jour courant `useCurrentDay` (nouveau `useCurrentDay.ts`), structure partagée déposée après le rendu, `lockList` compilable, Catalogue des séances relu après écriture.
- `src/features/programs/ProgramActiveCarousel.tsx` : source commune, cartes à la demande, séparateur hors rendu, `getItemLayout`.
- Tests : `programs.perfBudget.test.ts`, `programs.reactCompiler.test.ts`, `testing/programPerfWorld.ts` (nouveaux) ; `ProgramDraft.refonteA.test.tsx` (+1 test), `programActiveCarousel.d721.test.tsx` (doubles `carouselSource`).

## Tests

- `npx jest src/features/programs/__tests__/programs.perfBudget.test.ts --maxWorkers=2` : 8/8 PASS.
- `npx jest src/features/programs src/features/planning src/features/sessions src/infrastructure/database src/features/catalogue --maxWorkers=2` : voir résultat consigné ci-dessous.
- Échecs **préexistants** (identiques au commit de départ, vérifiés dans l'arbre temporaire) : `migration041.hiit.test.ts` (version 77 attendue 76), `ProgramCreationAbandon.integration.test.tsx` (« transaction requise »).
- `CalendarWeekScreen.integration.test.tsx` (D-714) : échec intermittent sous charge parallèle ; vert seul et en fichier complet.
- `npx tsc --noEmit -p .` : OK. ESLint sur les fichiers modifiés : 0 erreur (avertissements préexistants d'imports inutilisés).

Résultat consigné de la passe complète (`src/features/programs src/features/planning src/features/sessions src/infrastructure/database src/features/catalogue`, `--maxWorkers=2`) : 361 suites, **3 974 tests verts, 3 échecs** — `migration041.hiit` et `ProgramCreationAbandon` (préexistants, identiques au départ) et `CalendarWeekScreen` D-714 « recette 3 » (intermittent). Passe ciblée après la dernière modification (`ProgramScreens`, `ProgramDraft.refonteA`, `programs.reactCompiler`, `CalendarWeekScreen`) : 173 verts ; D-714 a échoué une fois sur deux passes sous charge et passe seul, en fichier complet et dans la passe suivante. Attribution de cette intermittence : **indéterminée** (le fichier ne touche aucun écran modifié ; il attend par `flush()` un nombre fixe de tours). Vérification ciblée proposée : 10 passes de `CalendarWeekScreen.integration.test.tsx` en parallèle avec `ProgramScreens.test.tsx` au commit de départ et à ce commit.

## Vérifications sur iPhone

1. Ouvrir un programme en cycles (5 à 10 routines avec paliers) : contenu affiché sans attente perceptible ; frise, paliers, routines identiques à avant ; Enregistrer absent.
2. Modifier puis annuler une modification (retour à l'identique) : Enregistrer disparaît sans recalcul visible.
3. Ouvrir la planification depuis la modale puis revenir sans rien changer : aucun rechargement visible.
4. Carrousel des actifs : cartes identiques (x/N, ressenti, prochaine séance) ; frappe dans la recherche et changement d'onglet sans clignotement.
5. Après une séance terminée : le carrousel et la liste reflètent la nouvelle progression au retour.

## À clarifier

1. **Ouverture sans brouillon (1a, F01) — résolu par la correction du coordinateur** : supprimer le brouillon de l'édition vide n'est pas équivalent quand l'état enregistré n'est pas normalisé (preuve : `ProgramDraft.refonteA` « constat 2 », paliers d'un cycle créés par `createCycleLevels`, étendus aux autres cycles par le brouillon seulement). La normalisation de `applyEdit` (`adjust`) couvre plusieurs règles (créneaux hors période, extension des paliers de cycle, calendriers des paliers, consolidation, phases disparues) : aucun critère sûr et bon marché ne la détecte sans la rejouer. Comportement d'avant conservé : rien n'est affiché avant le brouillon. Coût mesuré de l'ouverture : 156 requêtes (5 routines) et 281 (10 routines), au lieu de 746 et 1 416. [État enregistré affiché d'abord, puis brouillon de confirmation — retiré le 27/12/2026, changement visible non accordé.]
2. **F04, virtualisation de la liste des programmes** : non faite. La liste repose sur `SwipeActionsRow` (geste natif `Pan`) et le verrou `SwipeScrollLockContext` qui agit sur la vue native de la `ScrollView` ; la frise mesure sa largeur (`onLayout`). Le passage à `FlatList` change le conteneur des gestes et ne peut être validé qu'au toucher sur iPhone ; la liste compte quelques dizaines de cartes et sa lecture est désormais bornée (9 requêtes). À décider avec une recette tactile.
3. **Date du jour — rétabli** : la modale lit le jour par `useCurrentDay` (relu au premier plan, au retour de l'application et à minuit ; le premier plan relance aussi le brouillon un autre jour, comme avant) — compilée par le React Compiler, elle ne le fige plus. Le carrousel calcule de nouveau `now` à chaque rendu (code d'avant). Tests : `useCurrentDay.test.tsx` (minuit, retour au premier plan), d721 « Prochaine séance calculée à l'affichage ». [Jour mémorisé et heure de la dernière lecture — retirés le 27/12/2026.]
4. **`ExpoDatabase`** (fichier de perf/catalogues) : modifié pour qu'une transaction annulée n'avance pas la version des écritures ; à signaler à PERF-CATALOGUES.

## Instruction pour CatalogueScreen

Rien à modifier : CatalogueScreen relit déjà les programmes au retour seulement si leur segment est affiché, avec la clé « version des écritures + date du jour » (perf/catalogues). Avec la correction d'`ExpoDatabase`, les brouillons à blanc de la modale n'avancent plus cette version. Le carrousel relit ses données uniquement quand la liste lui apporte de nouveaux objets programme (relecture après écriture ou changement de jour) ; une recherche ou un changement d'onglet ne relit rien.

## Phrases de recette (une par comportement)

- OK si l'ouverture d'un programme montre routines, frise et paliers identiques à avant, plus vite.
- OK si, sans modification, le bouton Enregistrer reste absent après l'ouverture.
- OK si une modification annulée à l'identique fait disparaître Enregistrer.
- OK si un retour depuis la planification sans changement ne recharge rien de visible.
- OK si le carrousel montre les mêmes chiffres, ressentis et prochaine séance qu'avant.
- OK si une frappe dans la recherche du carrousel ne fait pas clignoter les cartes.

## Fichiers modifiés

Voir « Modifications réalisées ». Rapport : `.github/orchestration/reports/2026-12-27_PERF-PROGRAMMES.md`.

## Commit final et état Git

Commits de la mission sur `perf/programmes` : `9ab6c563e` (services), merge de l'intégration `6c6a5e515`, puis le commit de livraison qui contient ce rapport (hash communiqué dans le compte rendu de remise). Non poussé, rien fusionné ; arbre propre hors fichiers non suivis préexistants.


## Correction du 27/12/2026 (demande du coordinateur, règle de Hermann « je ne suis pas d'accord pour que tu changes le comportement sans me dire »)

- F01 : affichage préalable de l'état enregistré retiré (critère sûr introuvable, voir À clarifier n°1) ; `savedState`, `batchReader`, `loadMany`, `executionLevelsMany` retirés. Gains conservés : lectures mémorisées du brouillon, brouillon jamais recalculé à l'identique, premier plan relu seulement après écriture ou changement de jour, lectures de la planification regroupées.
- Date du jour : `useCurrentDay` dans la modale ; `now` du carrousel calculé à chaque rendu (code d'avant).
- F04 : laissé au coordinateur.
- Tests : `useCurrentDay.test.tsx` (2), d721 « Prochaine séance » (1), `programs.perfBudget.test.ts` (ouverture = lectures + brouillon), refonteA (un seul brouillon à l'ouverture).
- Suites après correction (`src/features/programs src/features/planning src/features/sessions src/infrastructure/database src/features/catalogue`, `--maxWorkers=2`) : 3 976 verts, 4 échecs — `migration041.hiit`, `ProgramCreationAbandon` (préexistants) et `CalendarWeekScreen` D-714 recettes 1 et 3. D-714 : **attribution démontrée hors de cette branche** — au commit de départ `4df4ad3c2`, `src/features/planning` + `ProgramScreens.test.tsx` en parallèle : échec de la recette 1 (passe 1), des recettes 1 et 3 (passe 2) ; intermittence liée à la charge. `npx tsc --noEmit -p .` OK ; ESLint 0 erreur ; React Compiler : `ProgramSheetScreen`, `ProgramActiveCarousel`, `useCurrentDay` compilés.
