# 2026-12-27 — FILTRES-COMPTEURS-PROPRES

## Objectif

Décision de Hermann du 27/12/2026 (classe B) : chaque pastille d'option affiche toujours ses propres éléments (comptage par facettes standard).

- Question posée : « Faut-il que chaque pastille affiche toujours ses propres séances, comme décrit ci-dessus, dans toutes les familles des trois catalogues ? »
- Proposition à laquelle renvoyait « ci-dessus » : « Chaque pastille garde toujours ses propres séances, quelle que soit la sélection dans la même famille. On aurait Musculation · 0 grisée, Yoga · 10, Hyrox · 4, comme dans ta 2ᵉ capture. Seuls les filtres des autres familles (Catégorie, Zones, Format, Matériel) feraient varier ces chiffres. Le total réel reste affiché en bas : « 4 séances correspondantes ». »
- Réponse : « oui ».
- Origine : avec Hyrox coché, toutes les spécialités affichaient au moins 4 (union avec les options cochées de la même famille), et les pastilles vides paraissaient actives.

## Branche et commit de départ

- Branche : `fix/filtres-compteurs-propres` (worktree `C:\Dev\KODJO-COMPTE`).
- Départ : `origin/integration/fortime-programmes-20261211` à `d719b6909`.

## Périmètre demandé / traité

- Demandé : compteur de chaque option = éléments qui portent l'option et passent les filtres des autres familles, la recherche et le Statut ; options cochées de la même famille ignorées ; même règle pour les options cochées et non cochées ; option à 0 grisée ; pied inchangé ; portée : toutes les familles à pastilles des trois catalogues, feuilles globales, Journal et Planification si elles affichent ces compteurs.
- Traité :
  - `movementOptionCounts` (`src/features/activities/movementCatalogueView.ts`) et `sessionOptionCounts` (`src/features/sessions/sessionCatalogueContext.ts`). Ce sont les deux seules fonctions de comptage par option. Elles sont appelées par `catalogueDimensionMenus.ts`, que je n'ai pas modifié. La règle est unique : la sélection de la dimension est remplacée par la seule option comptée.
  - Catalogue des Programmes, feuilles globales (`SessionFilterSheet`, `MovementFilterSheet`), feuilles du Journal et de la Planification (`RoutineFilterSheet`, sélection) : aucun chiffre par option, seulement un total ou un nombre par statut. Rien à changer.
  - Familles en « ET » : aucune. Toutes les dimensions sont en OU à l'intérieur, et en ET entre elles (`sessionCatalogueFilters.ts`, `movementCatalogueView.ts`). Le cas ne se présente pas.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : filtrage de la liste (OU dans une dimension, ET entre dimensions), total du pied et du placeholder (`movementResultCount`, `sessionResultCount`), grisé à 0 et décochage (`toggledSelection`), présentation de `CatalogueDimensionFilters.tsx` (non touché), chargement du catalogue des Séances (non touché), libellés des pastilles. Les tests de ces comportements restent verts sans modification.
- CHANGE : chiffre des options, cochées ou non, dans les menus ancrés des Mouvements et des Séances.
- FORBIDDEN : fichiers de présentation et de chargement travaillés en parallèle, documentation normative appliquée directement (seulement un patch préparé).

## Analyse historique

- `ba9d66cfd` (27/12) : D-722/D-723, chiffre = « cette seule option dans sa dimension ».
- `302aa15ff` (27/12) : chiffre = union avec les options choisies de la dimension (D-722 § 3, lecture « si on l'ajoute »).
- `e1238ea1c` (27/12) : option cochée = « Contribution propre » (point 8 de Hermann), et union conservée pour les options non cochées.
- Cette livraison : la même règle pour toutes les options (facettes). Il s'agit d'un changement de règle décidé par Hermann, pas d'une régression. Le défaut constaté découle directement de la règle d'union de `302aa15ff`. Attribution : démontrée.

## Documentation — classe B

Patch préparé, **non appliqué** : `_bmad-output/FILTRES-COMPTEURS-PROPRES/integration-documentaire-registre.patch` (cible `origin/feat/composition-formats-rail-20261221`).

- DSF-FILTRES § 3 : la nouvelle règle remplace « N = … union … Option déjà choisie : sa Contribution propre … ». Le texte d'origine est conservé et annoté « remplacé le 27/12/2026 ».
- Registre ch. 07 :
  - D-722, « Chiffre d'une puce = résultat si on l'ajoute » : annoté comme remplacé.
  - D-724, compléments de recette, « Chiffre d'une option déjà choisie » : l'union des options non choisies est annotée comme remplacée. La contribution propre est étendue à toutes les options.
  - Nouveau bloc D-724 « Compléments du 27/12/2026 — Chiffres des options : comptage par facettes ». Il cite la proposition, la question et la réponse.
- DSF carte § 3 (« Les chiffres des puces comptent des séances ») et DSF filtres § 4 (« Choisir une dimension réduit les chiffres des autres menus ») : compatibles, inchangés.
- Vérification : index temporaire depuis `e0c85ab33`. Les patchs FILTRES-CATALOGUES-PASTILLES, FILTRES-REFERENTIELS-RECETTE, SPECIALITES-18-FICHE-AGENDA, SPECIALITES-MOUVEMENTS-PERSONNELS et FORMATS-PASTILLES-JOURNAL-PLANIF ont été appliqués depuis leurs blobs de l'intégration, puis `git apply --cached --check` a été lancé sur ce patch : **OK**.

## Tests

- `npx jest --maxWorkers=2 src/features/sessions/__tests__/CatalogueScreen src/features/activities/__tests__/movementCatalogueView src/features/sessions/__tests__/sessionCatalogueFilters src/features/sessions/__tests__/SessionFilterSheet` : 10 suites, 97 tests, **PASS**.
  - Nouveau test : avec Hyrox coché, Musculation 0, Yoga 10, Cross-training 18, Hyrox 4, total 4. Avec Matériel = tapis (autre famille) : Yoga 3, Cross-training 6, Hyrox 1.
  - Les tests de l'ancienne règle (union, contribution propre) ont été mis à jour, avec la citation de la décision et l'annotation « remplacé ».
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les 5 fichiers modifiés : OK.
- `rc.js` (React Compiler) sur les 2 modules : aucun KO (aucun composant).

## À vérifier sur iPhone

- Catalogue des Séances, Spécialité, Hyrox coché : les autres spécialités gardent leurs propres chiffres, celles à 0 sont grisées, et le pied indique le vrai total.
- Catalogue des Mouvements : même comportement (Zones, Spécialité, Matériel…).

## Fichiers modifiés

- `src/features/activities/movementCatalogueView.ts`
- `src/features/sessions/sessionCatalogueContext.ts`
- `src/features/activities/__tests__/movementCatalogueView.d722.test.ts`
- `src/features/sessions/__tests__/sessionCatalogueFilters.d723.test.ts`
- `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx`
- `_bmad-output/FILTRES-COMPTEURS-PROPRES/integration-documentaire-registre.patch`
- `.github/orchestration/reports/2026-12-27_FILTRES-COMPTEURS-PROPRES.md`
