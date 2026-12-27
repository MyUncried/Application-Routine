# 2026-12-27 — PERF-CATALOGUES

## Objectif

Sous-mission « Performance des listes », priorités 5 (catalogues) et 6 (écrans Catalogue et Composition), plus le cache au retour sur ces écrans. Demande de Hermann du 27/12/2026, répondue « Oui ». Le travail porte uniquement sur la performance : aucun comportement ni rendu visible ne change. Classe D.

## Branche et commit de départ

- Branche : `perf/catalogues`.
- Worktree : `C:\Dev\KODJO-PERF-CAT`.
- Départ : `4df4ad3c2` (« Merge docs/regle-performance-listes »), sur `origin/integration/fortime-programmes-20261211`.

## Périmètre demandé et périmètre traité

| Demande | Traité |
|---|---|
| 1a. CatalogueScreen compilable par le React Compiler | Oui (KO → OK) |
| 1b. Au retour, relire seulement le segment affiché, et seulement après une écriture ; garder l'affichage précédent ; relire après une écriture d'un enfant | Oui |
| 1c. `useDeferredValue` sur les recherches | Oui (Mouvements, Séances, Programmes) |
| 2a. MovementCatalogueList et SessionCatalogueList : éléments mémoïsés, props stables, un seul filtrage par frappe | Oui |
| 2b. Une seule racine de gestes par liste | Oui (`SwipeGestureRoot`) |
| 2c. Virtualisation par FlatList | Non : compromis décrit dans « À clarifier » |
| 2d. `listEntries` en lectures parallèles, référentiels lus une fois | Oui |
| 3. PersonalLibraryScreens et MovementSelectionScreen | Oui |
| 4. Lectures du registre hors transaction exclusive | Oui, avec une transaction gardée là où la cohérence l'exige |
| 5. Composition : lecture groupée, pas de relecture sans écriture | Oui ; hook l.6975 corrigé ; `eslint-disable` gardés (voir « À clarifier ») |
| 6. FreeExerciseScreen | Oui |
| Complément de l'audit (F02 à F10) | Voir « Constats de l'audit indépendant » |

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE.** Ces éléments sont restés inchangés : le diff ne touche aucun de ces mécanismes, et leurs suites passent.

- Glisser-déposer et réordonnancement des Mouvements : mêmes mesures `onLayout`, même `onTouchMove`, même défilement automatique.
- Actions glissées de `SwipeActionsRow` : même `Pan` natif, mêmes seuils.
- Animations d'entrée, de sortie et de réordonnancement (`SheetMotion`, `CatalogueMotionView`, durées de `motion.ts`).
- Primitives natives.
- Recherche, filtres et compteurs (mêmes fonctions de vue).
- Ordre des familles, médias, différences entre actifs et archivés.
- Autosauvegarde du titre de « Ma bibliothèque ».
- Garde contre les relectures concurrentes de `LibraryScreens`.
- Clés remontées après un déplacement dans la Composition.

**CHANGE.**

- Nombre et lieu des lectures SQLite : cache jusqu'à la prochaine écriture, lectures groupées, lectures du registre sur la connexion partagée une fois l'instantané frais.
- Mémoïsation des cartes.
- Racine de gestes par liste.
- Recherche différée.
- Compilation par le React Compiler.

**FORBIDDEN, non touché.** `src/features/planning`, `execution`, `programs`, `ProgramService`, `SessionServiceProvider`, les autres worktrees, Metro.

## Analyse historique (commits concernés)

- **Lectures par famille.** La lecture `listGroup` par famille de `listMovementLevelPositions` vient de `366caaf2c` (PRE-7 R-6). `MovementCatalogueService.listEntries` utilise déjà `familyMembersOf` depuis le 04/12/2026 ; la même dérivation est maintenant appliquée aux deux méthodes du service.
- **Transactions du registre.** Les lectures du registre se font dans une transaction exclusive depuis l'incident du 9/11 (« could not be read back » : la connexion principale relit un instantané antérieur juste après une écriture faite sur une autre connexion ; commentaire de `SqliteMovementRepository.create`). La protection est conservée : la première lecture qui suit une écriture reste en transaction.
- **Racine de gestes par rangée.** Elle vient de la recette du 26/11/2026 (règle unique du glisser-pour-options).
- **Remise à zéro des programmes.** La ref réécrite pendant le rendu de CatalogueScreen vient de `7a077b680` (recette du 26/12, « Actifs + Carrousel au retour »). Le comportement est conservé, le patron est remplacé.
- **Attribution.** Les coûts ont été introduits avec ces fonctionnalités et détectés par l'audit du 27/12. Attribution démontrée par lecture du code ; aucune régression fonctionnelle n'est en cause.

## Modifications

- **`src/shared/utils/writeVersion.ts` (nouveau).** Version globale des écritures SQLite et `ReadUntilWrite<T>` : une lecture gardée jusqu'à la prochaine écriture. Le cache est désactivé (version `null`) tant qu'aucune `ExpoDatabase` n'a été construite, donc les tests qui utilisent des doublures sont inchangés.
- **`ExpoDatabase.ts`.** `execAsync` et `runAsync` signalent une écriture. Une transaction exclusive la signale aussi après COMMIT.
- **`SqliteCatalogueRegistry.ts`.**
  - Les lectures passent par `read()` : transaction pour la première lecture après une écriture, connexion partagée ensuite.
  - `personalLibraries` fait une seule requête avec jointure.
  - Nouvelle méthode `installedMovementIds()`, qui applique la même règle que `isInstalledMovement`.
  - `state()` et `localAuthorId` restent en transaction (cohérence entre plusieurs tables ; lecture-ou-création).
- **`MovementCatalogueService.listEntries`.** Lectures indépendantes faites ensemble, résultat gardé par dépôt jusqu'à la prochaine écriture.
- **`ActivityDefinitionService`.**
  - `listMovementChoices` et `listMovementLevelPositions` n'utilisent plus de lecture par famille (`familyMembersOf`).
  - Ces deux lectures, ainsi que `listCategories` et `listBodyZones`, sont gardées jusqu'à la prochaine écriture. Le catalogue est donc lu une fois pour tous les éditeurs de format.
- **`movementCatalogueLabels.useMovementLabels`.** Tables de libellés indexées et objet stable par Mouvement.
- **`CatalogueScreen`.** Compilable ; relecture au retour seulement pour le segment affiché et seulement après une écriture ; enfants (`onChanged`, `onRetry`) en relecture forcée ; recherches différées.
- **`MovementCatalogueList`.**
  - Compilable : `importedLibrariesOf` est sorti du try/catch.
  - Cartes mémoïsées.
  - Filtrage dérivé une fois (`shownItems`), état gardé si les entrées sont identiques.
  - Une seule racine de gestes.
- **`SessionCatalogueList`.** Rangées mémoïsées `SessionCatalogueRow` avec actions stables par identifiant ; une seule racine de gestes.
- **`SwipeActionsRow`.** Ajout de `SwipeGestureRoot` et de son contexte : sous une liste qui fournit la racine, la rangée n'en ajoute pas. Ailleurs, rien ne change.
- **`PersonalLibraryScreens`.**
  - Entrées lues au retour sur l'écran, filtrées en mémoire : aucune entrée-sortie pendant la frappe ni au changement de filtre.
  - `persist` regroupe les écritures (une à la fois, puis la dernière intention) et réutilise les entrées lues. Un changement de titre seul garde l'ordre enregistré.
- **`MovementSelectionScreen`.** Index des entrées au lieu de `find`. Les lectures de l'écran, de la liste et d'« Ajouter » sont une même lecture gardée.
- **`FreeExerciseScreen`.**
  - Carte mémoïsée `FreeExerciseCard`, recherche différée, index au lieu de `find`.
  - La touche Entrée utilise la saisie exacte, même si la liste différée n'a pas encore suivi.
- **`LibraryScreens`.** Libellés des références construits une fois par catalogue ; envoi : Mouvements importés lus en une fois.
- **`CompositionScreen`.** Le hook de `ActivityZoneList` est appelé avant le retour d'une zone vide (règle des hooks). Une liste vide ne remonte rien, donc les générations ne changent pas.

## Requêtes avant → après (base SQLite réelle, `perfCatalogues.queryBudget.sqlite.test.ts`)

Mesure « avant » : le même scénario, exécuté dans un worktree temporaire à `4df4ad3c2`, supprimé ensuite (jonction retirée d'abord).

| Scénario | Avant | Après |
|---|---|---|
| Catalogue, 20 Mouvements : ouverture / retour sans écriture | 8 req, 40 lignes / 8 req | 8 req, 40 lignes, 2 ms / **0** |
| Catalogue, 80 Mouvements : ouverture / retour | 8 req, 160 lignes / 8 req | 8 req, 160 lignes, 3 ms / **0** |
| Ma bibliothèque, 8 caractères saisis (80 Mouvements) | 64 req, 1 280 lignes | **0** |
| Composition, 10 familles : positions / choix / retour | 66 / 67 / 133 req (120 lignes chacune) | **6 / 7 / 0** (60 lignes), 1 ms |
| Composition, 40 familles : positions / choix / retour | 246 / 247 / 493 req (480 lignes) | **6 / 7 / 0** (240 lignes), 3-4 ms |
| Registre : fiches installées (2 lectures) | 2 transactions exclusives | 1re après écriture : 1 ; suivantes : **0** |
| Envoi : Mouvements importés (30) | 30 req, 30 transactions | **1 req**, 0 transaction |

- **Budgets fixés dans le test**, indépendants du nombre d'éléments : ouverture ≤ 8 ; retour 0 ; frappe 0 ; positions ≤ 6 ; choix ≤ 7 ; Mouvements importés 1.
- **Volume lu.** Le nombre de lignes reste proportionnel au catalogue à l'ouverture. Il était doublé « avant » dans la Composition (lecture complète plus relecture par famille).

## React Compiler, avant → après

| Fichier | Avant | Après |
|---|---|---|
| CatalogueScreen | KO@90 « This value cannot be modified » (CatalogueScreen non compilé), 4 OK | **5 OK, 0 KO** |
| CompositionScreen | 31 OK ; KO à 473, 1039 ×4, 6975, 7765, 10415 | **32 OK** (`ActivityZoneList` compilée) ; KO 473, 1039 ×4, 7768, 10418 |
| MovementCatalogueList | 6 OK, KO@244 (try/catch) | **7 OK, 0 KO** |
| SessionCatalogueList | 1 OK | 2 OK |
| PersonalLibraryScreens | 9 OK, KO@332 (try/catch, `save`) | 9 OK, KO@382 (même `save`, inchangé) |
| FreeExerciseScreen / SwipeActionsRow | 1 / 1 OK | 2 / 2 OK |

## Tests

- `npx tsc --noEmit -p .` : PASS (aucune sortie).
- `npx eslint <fichiers modifiés>` : 0 erreur. Il reste 1 avertissement antérieur (`pageCount`, FreeExerciseScreen).
- `npx jest --maxWorkers=1 src/features/catalogue/__tests__/perfCatalogues.queryBudget.sqlite.test.ts` : PASS, 6/6.
- `npx jest --maxWorkers=2 <suites couvrant les fichiers modifiés>` : voir le résultat consigné ci-dessous. La liste compte 180 fichiers : catalogue, sélection, bibliothèques, SwipeActionsRow, CatalogueScreen*, CompositionScreen*, FormatModelScreen*, FreeExerciseScreen, ExpoDatabase*.

Résultat : PASS — Test Suites: 89 passed, 89 total ; Tests: 1345 passed, 40 skipped (préexistants), 1385 total.

## Classe et documentation

Classe D (technique, sans effet sur l'utilisateur ni sur les contrats). Aucun document fonctionnel n'est touché, et aucun patch du registre n'est préparé. Les choix d'architecture (cache jusqu'à la prochaine écriture, racine de gestes de liste) sont documentés dans les commentaires du code et dans ce rapport.

## Constats de l'audit indépendant

- **F02 (catalogue) — corrigé et vérifié.**
  - Au retour, seul le segment affiché est relu, et seulement après une écriture (clé : version des écritures ; pour les Programmes, version plus date du jour).
  - `onProgramsChanged` existe, mais n'est notifié qu'à l'annulation (`ProgramService` l.883, hors périmètre). Les Programmes sont donc relus au retour quand leur segment est affiché.
  - Preuves : suites `CatalogueScreen*` ; compilateur OK.
- **F04 (Mouvements, Séances, sélections) — partiel.**
  - Cartes mémoïsées, une seule racine de gestes, filtrage unique : corrigé.
  - Virtualisation : non faite (voir « À clarifier »).
- **F06 — corrigé et vérifié.**
  - Plus de lecture par famille dans `listMovementChoices` ni dans `listMovementLevelPositions` (6-7 requêtes au lieu de 66-247).
  - Instantané partagé par les éditeurs de format (lecture gardée).
  - En sélection, le parent, la liste et « Ajouter » partagent la même lecture.
  - Les différences actifs/archivés, l'ordre des familles et les médias sont conservés : même dérivation `familyMembersOf`, suites FormatModelScreen*.
- **F07 — corrigé et vérifié.**
  - `persist` ne relit plus le catalogue : il réutilise les entrées de l'écran. Un titre seul ne réordonne pas.
  - Les écritures sont regroupées, avec la dernière intention gardée : la boucle de `drainLibraryWrites` écrit toujours la dernière demande en attente.
  - Preuve : `PersonalLibraryScreens.test.tsx`.
- **F08 — corrigé et vérifié.**
  - Libellés des références construits une fois par catalogue.
  - Envoi : 1 requête au lieu de 30 requêtes et 30 transactions.
  - La garde de relecture n'est pas touchée.
  - Lectures du registre hors transaction une fois l'instantané frais.
- **F09 — restant.** Préchargement des vignettes limité, éviction de la Map d'ImageRef et vidéos de la galerie par le limiteur commun : non traités, faute de temps.
- **F10 (Composition) — partiel.**
  - Fait : `ActivityZoneList` compilée (règle des hooks), référentiels et positions sans relecture au retour.
  - Restant : les plans de déplacement recalculés pour chaque exercice à chaque changement du brouillon, et les quatre `eslint-disable` de `CompositionScreen` (l.1462, 2401, 2894, 2923), qui rendent intentionnellement un effet « une fois par dépliage ». Les retirer changerait le moment des effets, ce qui n'est ni sûr ni local.
  - Les changements de clé après un déplacement ne sont pas touchés.

## À clarifier

1. **Virtualisation des Mouvements (F04).** Le glisser-déposer mesure la boîte de chaque carte et de chaque membre (`onLayout`) pour calculer les cibles, suit le doigt avec `onTouchMove` sur le conteneur de toutes les cartes, fait défiler automatiquement une `ScrollView` par sa ref, et anime l'entrée, la sortie et le réordonnancement par des animations de mise en page sur des vues toutes montées.

   Avec une FlatList :

   - les cartes hors fenêtre n'ont plus de boîte mesurée, donc pas de cible de dépose au-delà de l'écran pendant le défilement automatique ;
   - l'animation de mise en page des cartes recyclées se perd ;
   - `getItemLayout` ne peut pas être exact, car les hauteurs varient (pastilles, familles dépliées, actions).

   Une solution sans perte demande de réécrire le calcul des cibles à partir de hauteurs estimées, ce qui touche une baseline gelée. Ce changement demande une autorisation séparée (`CHANGE_REQUEST_REQUIRED`).

2. **Virtualisation des Séances.** Faisable pour le défilement et les actions glissées : l'état « ouvert » est déjà hors des cellules (`revealedId`). Mais `SheetMotionView` anime l'entrée et la sortie par des animations de mise en page, qui ne s'appliquent pas aux cellules recyclées d'une FlatList. Avec une centaine de Séances, la mémoïsation des rangées couvre déjà le coût des rendus. À arbitrer si le volume réel le justifie.

3. **`eslint-disable` de la Composition (l.1462, 2401, 2894, 2923).** Ils empêchent la compilation du composant principal. Les retirer impose de revoir le moment de quatre effets. Ce n'est pas fait (ni sûr ni local).

## À vérifier sur iPhone

Hermann vérifie lui-même le rendu et l'ergonomie. Les fonctions vérifiables sont :

- les actions glissées des cartes de Mouvements et de Séances sous la racine unique ;
- le glisser-déposer des Mouvements ;
- l'actualisation du catalogue après une création ou une suppression faite dans une fiche.

## Fichiers modifiés

- `src/shared/utils/writeVersion.ts` (nouveau)
- `src/infrastructure/database/ExpoDatabase.ts`
- `src/infrastructure/catalogue/SqliteCatalogueRegistry.ts`
- `src/features/activities/{ActivityDefinitionService.ts, MovementCatalogueService.ts, movementCatalogueLabels.ts, MovementCatalogueList.tsx, MovementSelectionScreen.tsx, SwipeActionsRow.tsx}`
- `src/features/catalogue/{LibraryScreens.tsx, PersonalLibraryScreens.tsx}`
- `src/features/catalogue/__tests__/perfCatalogues.queryBudget.sqlite.test.ts` (nouveau)
- `src/features/sessions/{CatalogueScreen.tsx, SessionCatalogueList.tsx, FreeExerciseScreen.tsx, CompositionScreen.tsx}`
- `.github/orchestration/reports/2026-12-27_PERF-CATALOGUES.md`
