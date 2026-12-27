# PERF-MOUVEMENTS-VIRTUALISATION — fenêtre de rendu des cartes du catalogue des Mouvements

## Objectif

Rendre fluides le défilement et l'affichage de la vue Liste du catalogue des Mouvements (`src/features/activities/MovementCatalogueList.tsx`), qui montait toutes ses cartes dans une `ScrollView` (`items.map`). Garder le glisser-déposer entier et fluide. Ne changer aucun comportement visible.

Décisions de Hermann du 27/12/2026, mot pour mot :

1. « le mouvement de glisser déposé du catalogue des mouvements devrait être assez marginal, ce n'est pas une opération que l'on devrait faire tous les jours. Il est plus important que le défilement et que l'affichage du catalogue soit fluide. »
2. « Le glisse est déposé doit être fluide aussi »
3. « Et je ne suis pas d'accord pour que tu changes le comportement sans me dire »

Plus tôt : « Je souhaite rien perdre en particulier. »

La phrase 3 remplace la consigne intermédiaire « si un détail du geste ne peut pas être conservé, la fluidité l'emporte ». Aucun écart n'a été implémenté. La conception retenue n'en produit aucun par construction (voir plus bas).

## Branche et commit de départ

- Branche : `perf/mouvements-virtualisation`
- Worktree : `C:\Dev\KODJO-PERF-MVT`
- Départ : `d0b19a15c`, tête de `origin/integration/fortime-programmes-20261211`

## Périmètre demandé / traité

| Demandé | Traité |
|---|---|
| Virtualiser la vue Liste des Mouvements | Oui : fenêtre de rendu des cartes. Ce n'est pas une `FlatList`, voir « Conception » et « À clarifier » n° 1 |
| Glisser-déposer : REORDER, LEAVE, PLACE, défilement automatique, écartement, arrêt t-glisser | Inchangés ; tests proches et éloignés |
| Carte portée jamais perdue quand sa place sort de la fenêtre | Oui : elle est gardée montée dans son enveloppe d'origine (`keep`) |
| Géométrie des emplacements pour toute la liste | Oui : mesures exactes, puisque toutes les enveloppes restent montées ; aucune estimation |
| État hors des cellules | Inchangé : `expanded`, `revealedId`, `variantFor`, `drag` et sélection vivent dans la liste |
| Dépliage animé, actions glissées, recherche, filtres, compteurs, sélection, position au retour, marges, photos, testIDs | Conservés |
| Compilable par le React Compiler | Oui |
| Variantes réutilisant la liste | Elles bénéficient de la fenêtre (voir « Variantes ») |
| Vue Grille | Non touchée |

## Conception (adaptée après lecture du code)

Une `FlatList` démonte les cellules hors de sa fenêtre et les remonte au retour. Dans cette liste, cela aurait changé des comportements visibles :

- Les entrées portent des animations d'entrée et de sortie (`CatalogueMotionView` : révélation et glissement des membres, t-catalogue du 06/11). Ces animations auraient joué à chaque cellule remontée par le défilement.
- Le glissement de place des entrées qui suivent une famille dépliée (`LinearTransition`) se fait entre vues sœurs. Dans une `FlatList`, chaque entrée est seule dans sa cellule : il faudrait `itemLayoutAnimation`, qui a un rendu différent.
- La carte portée passe au-dessus des autres par `zIndex` entre vues sœurs.
- Le doigt est suivi par la vue touchée. Démonter la cellule d'origine pendant le défilement automatique aurait figé le geste (recette du 27/10, r10-glisser : « changer d'enveloppe au début du glisser démontait la carte sous le doigt et figeait le geste »).

Solution retenue (`src/features/activities/cardWindow.ts`) :

- Toute la structure reste montée : entrées, piles, épaisseurs, filets, cadres animés, `DragShift`.
- Seul le contenu coûteux de chaque rangée est fenêtré : rangée à actions glissées (`GestureDetector`, `Pressable`), carte (photo, textes, pastilles). Une rangée lointaine est remplacée par une place vide de 72, la hauteur exacte de la carte (`CARD_HEIGHT`, `SELECTED_MOVEMENT_CARD_HEIGHT`). Mises en page, mesures (`itemBoxes`, `memberBoxes`), animations et suivi du doigt sont donc ceux d'avant.
- Fenêtre :
  - une entrée entre dans la fenêtre à moins de 2 hauteurs d'écran de la zone visible, et en sort au-delà de 3 ;
  - avant la première mesure, les 20 premières entrées sont montées.
- Pas de `setState` de l'écran au défilement. Chaque place s'abonne à sa propre entrée (`useSyncExternalStore`). Seules les places qui entrent dans la fenêtre ou en sortent sont redessinées. L'écran et les autres cartes ne le sont pas.
- Sources de la fenêtre :
  - `onScroll` de la liste ;
  - pendant un glisser, le rappel de trame du défilement automatique (`onAutoScrolled`, décalage de départ + défilement accumulé). Les cartes vers lesquelles la liste défile sont montées avant d'apparaître.
- Toujours montées, où que soit la liste (`keep`) : carte ouverte par glissé (`revealedId`), choix de Niveau déployé (`variantFor`), carte portée (`drag.id`).
- Affiches vidéo : celles des cartes affichées restent demandées pour toute la liste, dans l'ordre de la liste (même file de 2 générations, même cache), comme quand toutes les cartes étaient montées. Les miniatures photo étaient déjà préchargées pour tout le catalogue (`preloadPhotoThumbnails`, inchangé).
- Pas de `getItemLayout`, de `removeClippedSubviews` ni d'`InteractionManager`.

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**. Ces éléments sont inchangés dans le diff, et les suites existantes passent.

- Glisser-déposer, tout le code inchangé :
  - `startDrag`, `moveDrag`, `onAutoScrolled` (sauf l'ajout d'une ligne qui avance la fenêtre), `intentAt`, `slotsNow`, `announcedIntent` (arrêt de 0,4 s), `hoverFamily` (500 ms) ;
  - `DragShift`, `liftedFollower`, `endDrag`, `applyFamily`, `DROP_SETTLE_MS`.
- Enveloppes et animations : `CatalogueMotionView` (révélation, `slideFrom`, `LinearTransition`, feuilles), `SheetMotionProvider`, fondu d'apparition, durées de `motion.ts`.
- Mesures : `recordItemBox` (une ligne ajoutée qui nourrit la fenêtre), `recordMemberBox`, `memberStep`, FAM-05 (dérive).
- Actions glissées : `SwipeActionsRow` non modifié ; mêmes props et même racine `SwipeGestureRoot`.
- Rendu des cartes : `MovementCatalogueCard` et `SelectedMovementCard` non modifiés.
- Recherche et filtres (`useDeferredValue` de l'écran hôte), compteurs, sélection (`CHOICE`, `HIGHLIGHT`, `SELECTED_MOVEMENT`), « Dans la séance », badge « New », défilement vers la fiche nouvelle (D-510), marges `topInset` / `bottomInset`.
- testIDs existants : tous conservés.

**CHANGE** :

- Le contenu d'une rangée lointaine n'est pas monté : place vide de même hauteur, `movement-card-<id>-placeholder`, non accessible.
- Affiches vidéo demandées par la liste au lieu de chaque carte montée. Mêmes affiches, même ordre, même file.

**FORBIDDEN**, respecté :

- Pas de `FlatList` avec perte d'animations.
- Pas de changement de primitive ni de durée.
- Aucune modification de `SheetMotion.tsx`, `SwipeActionsRow.tsx`, `SessionCatalogueList.tsx` ou `src/features/programs`.

## Écarts du geste

Aucun. Les trois intentions, le défilement automatique, l'écartement des cartes, le filet de formation, l'arrêt t-glisser, le dépliage à l'approche et le message avec Annuler suivent le même code.

Pendant un glisser accompagné de défilement automatique, une seule chose est nouvelle : les places qui entrent dans la fenêtre sont redessinées, environ 8 cartes par écran parcouru. La liste elle-même n'est pas redessinée. Cela ne se produit pas à chaque mouvement du doigt.

## Analyse historique (commits concernés)

| Commit | Date | Apport |
|---|---|---|
| `4c44cca2f` | 27/10 | r10-glisser : une seule enveloppe pour la carte portée et ses voisines. C'est la contrainte qui exclut de démonter la cellule d'origine |
| `828e72252` | 06/11 | m-carte : la carte portée suit le doigt par valeurs animées, sans redessiner la liste |
| `8a5befaf0` | 06/11 | t-catalogue : animations de dépliage lentes et révélation des entrées ; t-glisser : `PLACE_DWELL_MS` |
| `3e58ac9ed`, `23a02a98f` | 23-24/12 | Carte compacte de 72 de haut. Rend exacte la place vide de 72 |
| `6873b0d77` | 27/12 | PERF-CATALOGUES : cartes mémoïsées, `SwipeGestureRoot` unique. Virtualisation reportée (« À clarifier » n° 1 de ce rapport, levée ici sans perte) |

Il ne s'agit pas d'une régression à corriger : c'est une optimisation demandée.

## Mesures

| Mesure (150 Mouvements, banc Jest) | Avant | Après |
|---|---|---|
| Cartes montées au premier rendu | 150 | 20 |
| Cartes montées après mesure (zone de 800) | 150 | 29 |
| Cartes montées après défilement en bas de liste | 150 | moins de 60 (fenêtre et hystérésis) |
| Entrées (structure) montées | 150 | 150 (inchangé, voulu) |
| Requêtes SQLite au chargement | inchangé | inchangé (aucune lecture modifiée) |

Le « avant » a été mesuré en exécutant le même test sur le fichier d'origine : 150 cartes reçues.

La correction est établie dans le code et mesurée sur banc. Elle n'a pas encore été mesurée dans Routine BMAD sur iPhone.

## Tests

- `npx jest --maxWorkers=2 src/features/activities/__tests__/MovementCatalogueList.fenetre.test.tsx` : **7/7 PASS** (nouveau).
  - 150 Mouvements : cartes bornées (20 puis 29), montage et démontage au défilement.
  - Famille dépliée conservée après un défilement aller-retour.
  - Carte ouverte par glissé gardée montée et ouverte loin de la zone visible.
  - Recherche : résultat ciblé, et recherche large bornée.
  - Glisser vers une carte éloignée par défilement automatique :
    - cible montée ;
    - carte portée toujours rendue (`-lifted`) ;
    - filet de formation après l'arrêt ;
    - famille créée au relâchement.
  - REORDER puis LEAVE dans une liste de 150.
  - Aucune entrée ni place redessinée pendant 19 mouvements du doigt sans changement de la place visée (identité des propriétés rendues).
- Suites existantes, toutes **PASS**, avec la commande `npx jest --maxWorkers=2 --silent` :
  - `MovementCatalogueList.{b5,d510,fam,r0611}` ;
  - `MovementSelectionScreen.{cat1,cf2modifier}` ;
  - `PersonalLibraryScreens` ;
  - `CatalogueScreen*` ;
  - `CompositionMovementFlow.integration` ;
  - `CompositionScreen.cf2modifier` ;
  - `FormatModelScreen.{c3,r0711,tableauUnique}`.
  - Résultat : 19 suites passées, 250 tests PASS, 33 ignorés. Ces 33 tests sont des `it.skip` déjà présents dans les sources. La mesure `latences.realCopy.render.bench` reste ignorée, comme avant.
- `npx tsc --noEmit -p .` : PASS.
- ESLint sur `MovementCatalogueList.tsx`, `cardWindow.ts` et le nouveau test : aucune erreur.
- React Compiler (script `rc.js`) :
  - `MovementCatalogueList.tsx` : 8 fonctions compilées sur 8, dont `MovementCatalogueList` et `CardWindowSlot` ;
  - `cardWindow.ts` : `useCardWindowNear` compilé.
  - Aucun échec.

## Variantes réutilisant la liste

Elles passent toutes par `renderRow` et bénéficient de la même fenêtre :

- onglet Mouvements du Catalogue (`CatalogueScreen`) ;
- sélection de Mouvements pour une Séance (`MovementSelectionScreen`, `CHOICE`, « Dans la séance ») et pour un Format (`SELECTED_MOVEMENT`, Mouvements épinglés exclus par `excludedIds`) ;
- Bibliothèques personnelles (`PersonalLibraryScreens`, `onlyIds`, `readOnly`, `HIGHLIGHT`, piles sélectionnées). « Tout sélectionner » est calculé par l'écran hôte sur la collection, sans dépendre des cartes montées : inchangé.

## Classe et documents

- Fenêtre de rendu : **classe D**, technique et sans effet visible attendu. Elle est commentée dans le code, avec les citations.
- Priorité « fluidité du défilement, de l'affichage et du glisser-déposer ; aucun changement de comportement sans accord » : **classe B**, décision explicite de Hermann du 27/12/2026.
  - Le registre (chapitre 07) n'existe que sur `origin/docs/programmes-paliers-reconciliation-20261210`.
  - Patch **préparé, non appliqué** : `_bmad-output/PERF-MOUVEMENTS-VIRTUALISATION/integration-documentaire-registre.patch`. Il ajoute D-721 « Catalogue des Mouvements : fluidité d'abord, aucun changement de comportement sans accord ».
  - Vérifié avec `GIT_INDEX_FILE=<temp>/idx git read-tree origin/docs/programmes-paliers-reconciliation-20261210`, puis `git apply --cached --check` : OK.
  - Le numéro D-721 sera renuméroté à l'intégration si un autre lot l'a pris (numérotation technique).

## À vérifier sur iPhone (Routine BMAD)

- Défilement rapide (lancer) d'un catalogue long : aucune place vide visible. La fenêtre monte les cartes 2 écrans à l'avance. Un lancer très violent pourrait la dépasser : c'est le seul risque visible connu, voir « À clarifier » n° 2.
- Glisser d'une carte jusqu'en bas d'une longue liste par défilement automatique :
  - la carte suit le doigt sans saccade ;
  - les cartes atteintes sont là ;
  - l'écartement et le filet apparaissent comme avant.
- Dépliage et repli lents d'une famille, haut et bas de liste ; glissement des entrées suivantes.
- Carte ouverte par glissé, puis défilement loin et retour : toujours ouverte.
- Cartes à vidéo en bas de liste : affiche présente à l'arrivée.
- VoiceOver : parcours carte par carte au-delà du premier écran.

## À clarifier

1. **Écart à la lettre de la règle 10 (`FlatList`).** La fenêtre de rendu garde montées les enveloppes légères des 150 entrées (environ 6 vues natives par entrée, contre plus de 25 avec la carte). Une vraie `FlatList` les démonterait aussi, mais changerait des comportements visibles :
   - révélation rejouée pour chaque carte remontée au défilement ;
   - glissement des entrées suivantes au dépliage confié à `itemLayoutAnimation` ;
   - `zIndex` de la carte portée à gérer par cellule ;
   - cellule de la carte portée démontée pendant le défilement automatique, ce qui fige le geste (r10-glisser).

   À ne faire que si la mesure sur iPhone montre que la fenêtre ne suffit pas, et avec l'accord de Hermann sur chacun de ces points.
2. **Lancer très rapide.** Si une place vide apparaît sur iPhone, deux options, à choisir par Hermann :
   - (a) élargir la fenêtre : plus de cartes montées, aucun changement visible ;
   - (b) donner à la place vide l'aspect d'une carte sans contenu : changement visible.

## Fichiers modifiés

- `src/features/activities/MovementCatalogueList.tsx` (modifié)
- `src/features/activities/cardWindow.ts` (nouveau)
- `src/features/activities/__tests__/MovementCatalogueList.fenetre.test.tsx` (nouveau)
- `_bmad-output/PERF-MOUVEMENTS-VIRTUALISATION/integration-documentaire-registre.patch` (nouveau, préparé, non appliqué)
- `.github/orchestration/reports/2026-12-27_PERF-MOUVEMENTS-VIRTUALISATION.md` (ce rapport)

## Commit final et état Git

Le hash du commit qui contient ce rapport est communiqué dans la réponse de livraison, puisqu'un fichier ne peut pas contenir le hash de son propre commit. L'état Git attendu après le commit est un arbre propre sur `perf/mouvements-virtualisation`, sans rien poussé ni fusionné.
