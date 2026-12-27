# PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT — catalogue des Mouvements déjà en mémoire affiché immédiatement

## Objectif

Constat (vidéo iPhone de Hermann, 27/12/2026) : en passant du segment Séances au segment Mouvements du Catalogue (vue Liste), la liste disparaît ; l'écran reste vide avec une roue de chargement pendant environ 0,5 s, les compteurs de la zone de contexte (« Rechercher (79 mouvements)… », « Tous (79) », « Familles (7) ») disparaissent, puis les cartes arrivent en fondu.

Décision de Hermann (27/12/2026). Question : « Veux-tu que, lorsque le catalogue des Mouvements est déjà en mémoire, la liste s'affiche immédiatement sans écran vide, sans roue de chargement et sans fondu d'arrivée ? » ; réponse : « Oui ». Classe B.

## Branche et commit de départ

- Branche : `perf/mouvements-affichage-immediat` (worktree `C:\Dev\KODJO-PERF-MVTIMM`).
- Départ : `origin/integration/fortime-programmes-20261211` à `664c14025` (Merge perf/mouvements-virtualisation).

## Périmètre demandé / traité

| Demande | Traité |
|---|---|
| 1. Lecture synchrone de la valeur déjà résolue (`ReadUntilWrite.peek`), exposée par le service (`MovementCatalogueService.cachedEntries`) | Oui. `peek()` ne renvoie rien si la lecture est en cours, en échec, périmée par une écriture, ou sans suivi des écritures. |
| 2. `useMovementCatalogue` : état initial `ready` si en mémoire, sinon `loading` | Oui, via l'option `fromMemory` (voir « À clarifier » : activée seulement pour le Catalogue). |
| 3. Compteurs, libellés, familles et catégories présents dès la première image | Oui : repères des cartes (`useMovementLabels` → `useCategoriesReferential` / `useBodyZonesReferential`, option `fromMemory`, `cachedCategories` / `cachedBodyZones`) ; catégories de la zone de contexte (`MovementCatalogueContext`) ; compteurs remontés par `useLayoutEffect` (avant l'image) au lieu de `useEffect`, dans la liste et la grille. Les compteurs « Rechercher (N) », « Tous (N) », « Familles (N) » viennent de ce résumé. |
| 4. Pas de fondu d'arrivée seulement quand la liste est montée prête depuis la mémoire | Oui : `listAppear` démarre à 1 et le fondu n'est pas lancé quand l'état initial est déjà prêt. Les entrées de cartes étaient déjà neutralisées au montage (`SheetMotionProvider` → `LayoutAnimationConfig skipEntering`) : rien à changer côté cartes. `SheetMotion`, `SheetMotionWithoutEntering` et `cardWindow.ts` non modifiés. |
| 5. Vue Grille | Oui : même chargement (`useMovementCatalogue`), même option ; la grille n'a pas de fondu d'apparition propre, seule la roue disparaît dans ce cas. |
| 6. Rien d'autre ne change | `reloadToken` (cartes refermées au retour), pastilles « New », relecture après écriture avec affichage conservé : inchangés. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : relecture à chaque `reloadToken` et au montage ; repli des cartes au retour ; pastilles « New » (D-510) ; fondu d'apparition après une vraie lecture (t-catalogue du 06/11) ; roue de chargement pour une vraie lecture ; animations des piles, filtres, révélations, glisser-déposer, actions glissées ; fenêtre de rendu (`cardWindow.ts`) ; comportement de la sélection des Mouvements d'une Séance et des Bibliothèques personnelles.
- **CHANGE** : segment Mouvements du Catalogue (Liste et Grille) avec catalogue en mémoire — liste, repères, compteurs et catégories dès le premier rendu ; ni roue ni fondu d'apparition.
- **FORBIDDEN** : `src/features/programs`, `src/infrastructure/database/ExpoDatabase.ts` (autre agent) ; tout autre comportement visible.

Démonstration PRESERVE : suites existantes vertes (voir Tests) ; test « sans `fromMemory` » (roue conservée) ; test « catalogue non lu » (roue puis fondu, `Animated.timing` à `MOTION_FADE_DURATION_MS`, opacité partant de 0) ; test « après une écriture ».

## Analyse historique

- `9b3db6e60` (PRE-8 B.3) : `useMovementCatalogue` démarre toujours en `loading` (lecture asynchrone à chaque montage) — origine de la roue.
- `8a5befaf0` (recette du 06/11, t-catalogue) : fondu d'apparition de la liste (`listAppear`) à chaque passage `ready`.
- `6873b0d77` (PERF-CATALOGUES, 27/12) : lecture gardée jusqu'à la prochaine écriture (`ReadUntilWrite`) ; les données sont en mémoire mais ne sont exposées que par une promesse, résolue après le premier rendu : la roue et le fondu restaient joués à chaque montage. Attribution : démontrée par lecture du code (état initial inconditionnel `loading`) ; ce n'est pas une régression introduite par l'optimisation, c'est un comportement d'origine que le cache n'exploitait pas.
- `347f9635f` (PERF-MOUVEMENTS-VIRTUALISATION) : fenêtre de rendu ; sans lien avec la roue (non modifiée ici).

## Documentation (classe B)

- Registre (chapitre 07) : présent sur `origin/docs/programmes-paliers-reconciliation-20261210` uniquement. Patch **préparé, non appliqué** : `_bmad-output/PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT/integration-documentaire-registre.patch` — nouvelle entrée D-722 (citation de la question et de la réponse) et annotation datée de la règle t-catalogue (« Afficher la liste des mouvements de manière progressive » [précisé le 27/12/2026 par D-722…]). Vérifié par `git apply --cached --check` sur un index temporaire issu de `git read-tree` de la branche documentaire : OK. Numérotation : D-721 est déjà prise par le patch de PERF-MOUVEMENTS-VIRTUALISATION (non appliqué) ; D-722 retenu, à renuméroter si besoin à l'application (choix technique).
- Code : citation de la décision et date dans les commentaires (`writeVersion.ts`, `MovementCatalogueService.ts`, `ActivityDefinitionService.ts`, `MovementCatalogueList.tsx`, `MovementCatalogueGrid.tsx`, `MovementCatalogueContext.tsx`, hooks de référentiels, `CatalogueScreen.tsx`) ; règles remplacées annotées `[… — remplacé]`.

## Tests

- `npx jest --maxWorkers=2 src/features/activities/__tests__/MovementCatalogueList.memoire.test.tsx` : 6/6 PASS (nouveau) — cache chaud (liste, repères, compteurs dès le premier rendu, sans attente ; aucune roue ; opacité 1, montée 0 ; aucun `Animated.timing` de fondu ; aucune lecture en base) ; cache froid (roue puis liste, fondu) ; sans `fromMemory` (roue) ; après écriture (roue au montage, puis montage immédiat ; liste montée conservée pendant la relecture) ; grille (froid puis chaud) ; zone de contexte (catégories au premier rendu).
- `npx jest --maxWorkers=2 src/features/activities/__tests__/MovementCatalogue src/features/activities/__tests__/ActivityDefinitionService.test.ts src/features/activities/__tests__/MovementSelectionScreen src/features/sessions/__tests__/CatalogueScreen src/features/catalogue/__tests__/PersonalLibraryScreens.test.tsx src/features/catalogue/__tests__/perfCatalogues.queryBudget.sqlite.test.ts src/features/sessions/__tests__/CatalogueLifecycle.e7.integration.test.tsx` : 22 suites, 200 tests PASS.
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : aucune erreur ni avertissement.
- Compilateur React (`rc.js`, non modifié, fichiers passés en chemin relatif `../KODJO-PERF-MVTIMM/…`) : mêmes fonctions compilées qu'à la base, aucun échec (liste 8, grille 3, zone de contexte 3, hooks 1+1+1, `CatalogueScreen` 5).

## À vérifier sur iPhone

- Séances → Mouvements (Liste) sans écriture entre-temps : liste immédiate, aucune roue, aucun fondu ; compteurs et catégories déjà présents.
- Même chose en Grille.
- Première ouverture du segment après lancement (ou après une modification) : roue puis liste en fondu, comme avant.
- Retour sur le Catalogue depuis une fiche : cartes refermées ; pastilles « New » présentes après une création.
- Si la roue réapparaît malgré tout au passage Séances → Mouvements, une écriture en base a eu lieu entre-temps (le cache est alors périmé, comportement voulu) : à signaler.

## À clarifier

- La sélection des Mouvements d'une Séance (`MovementSelectionScreen`) et les Bibliothèques personnelles (`PersonalLibraryScreens`) utilisent la même liste. La décision portant sur le catalogue des Mouvements, l'affichage immédiat n'y est **pas** activé (roue et fondu inchangés). L'étendre à ces écrans demande l'accord de Hermann (une ligne : `fromMemory` sur ces appels).

## Fichiers modifiés

- `src/shared/utils/writeVersion.ts`
- `src/features/activities/MovementCatalogueService.ts`
- `src/features/activities/ActivityDefinitionService.ts`
- `src/features/activities/useCategoriesReferential.ts`
- `src/features/activities/useBodyZonesReferential.ts`
- `src/features/activities/movementCatalogueLabels.ts`
- `src/features/activities/MovementCatalogueList.tsx`
- `src/features/activities/MovementCatalogueGrid.tsx`
- `src/features/activities/MovementCatalogueContext.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/activities/__tests__/MovementCatalogueList.memoire.test.tsx` (nouveau)
- `_bmad-output/PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT/integration-documentaire-registre.patch` (nouveau, préparé non appliqué)
- `.github/orchestration/reports/2026-12-27_PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT.md` (ce rapport)

## Commit final et état Git

Commit unique sur `perf/mouvements-affichage-immediat` (hash communiqué dans le compte rendu) ; rien de poussé ni fusionné ; worktree propre après commit.
