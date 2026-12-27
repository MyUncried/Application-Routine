# 2026-12-27 — PERF-SEANCES-VIRTUALISATION

## Objectif

Demande de Hermann (27/12/2026) : virtualiser la liste du Catalogue des Séances (constat F04 de l'audit indépendant ; chapitre 12 « Les listes utilisent un composant virtualisé lorsqu'elles peuvent croître » ; règle permanente `.claude/rules/performance-listes.md`, règle 10). Il a plus de 20 séances. Sa condition : « Je souhaite rien perdre en particulier. »

## Branche et commit de départ

- Branche : `perf/seances-virtualisation` (worktree `C:\Dev\KODJO-PERF-SEANCES`).
- Départ : `d0b19a15c` (`origin/integration/fortime-programmes-20261211`).

## Périmètre demandé

`src/features/sessions/SessionCatalogueList.tsx` (segment Séances du Catalogue), et ce qui lui est strictement nécessaire : au besoin une variante de liste animée dans `SheetMotion.tsx`, sans changer les autres usages. Hors périmètre : Mouvements, Programmes, Agenda, Journal, sélecteurs de séance, contenu des cartes.

## Périmètre traité

- `SessionCatalogueList.tsx` : la `SheetMotionScrollView` qui faisait `sessions.map(<SessionCatalogueRow …>)` est remplacée par une `FlatList` Reanimated virtualisée.
- `SheetMotion.tsx` : ajout de `SheetMotionFlatList`, à côté de `SheetMotionScrollView`, qui reste inchangée.
- `SessionCatalogueCard.tsx` : changement nécessaire à la parade C, sans effet visible. La mémoire des photos illisibles (`Photos`, état local) est tenue par la liste quand elle la fournit, par un contexte facultatif. Sans ce contexte, la carte garde sa propre mémoire, comme avant. Le contenu de la carte (champs, ordre, photos, styles) ne change pas.
- Nouveau test : `src/features/sessions/__tests__/SessionCatalogueList.virtualisation.test.tsx`.

## PRESERVE / CHANGE / FORBIDDEN

| | Élément | Résultat |
|---|---|---|
| PRESERVE | Sortie animée (`clipExiting` / `contentExiting` de `SheetMotionView`), glissement des autres cartes (`sheetLayout`, `MOTION_ZONE_MS`, même courbe), effet d'entrée (`clipEntering` / `contentEntering`) | Mêmes fonctions et mêmes durées. Le glissement est porté par la cellule (`itemLayoutAnimation = motion.layout`), parce que dans une FlatList c'est la cellule qui change de place. La transition propre de la carte reste en place. |
| PRESERVE | Archiver, restaurer, supprimer, dupliquer, message « Annuler » au même endroit | Code des actions inchangé ; ancrage du message inchangé. |
| PRESERVE | `SwipeActionsRow`, `SwipeGestureRoot` unique, une seule carte ouverte, `revealedId` dans la liste, verrou de défilement pendant un glissé | Inchangés. `SheetMotionFlatList` fournit le même `SwipeScrollLockContext` que `SheetMotionScrollView`. `SwipeActionsRow` démarre ouverte quand `revealed` est vrai au montage, donc une carte ouverte qu'on remonte en faisant défiler reste ouverte. |
| PRESERVE | Marges `topInset`, `bottomInset`, réserve de la barre ; message de liste vide ; `reduceMotion` | `contentContainerStyle` repris à l'identique. Le message passe dans `ListEmptyComponent`, qui a la même condition (liste vide et message présent) et la même place. Sous « Réduire les animations », `NO_MOTION` : aucune animation, ni pour les cellules ni pour les cartes. |
| PRESERVE | Contenu, ordre, photos, testIDs (`catalogue-session-list`, `catalogue-session-item-<id>`, `session-card-<id>-…`, `catalogue-session-no-match`, `catalogue-session-list-frame`) | Conservés. |
| CHANGE | `ScrollView` + `.map` remplacés par une `FlatList` (`keyExtractor` = id, `initialNumToRender` 10, `windowSize` 5, sans `getItemLayout`, sans `removeClippedSubviews`, sans `InteractionManager`) | Fait. |
| CHANGE | Parade A : effet d'entrée réservé aux cartes réellement ajoutées | Les identifiants absents de la liste précédente sont calculés hors des cellules, en ajustant l'état pendant le rendu. Cette mémoire est effacée au premier événement de défilement. Une carte montée par le défilement reçoit `enter={false}`. |
| CHANGE | Parade B : sortie animée réservée aux cartes visibles | Les cartes visibles sont connues par `onViewableItemsChanged`. Une carte non visible reçoit `exit="none"` : une cellule démontée par le fenêtrage ne joue aucune sortie hors écran. |
| CHANGE | Parade C : état hors des cellules | La carte ouverte était déjà dans la liste. S'y ajoutent les cartes ajoutées, les cartes visibles et les photos illisibles. |
| FORBIDDEN | Nouvelle bibliothèque, changement de primitive native, modification des autres usages de `SheetMotion`, des Mouvements, des Programmes, de l'Agenda, du Journal et des sélecteurs | Rien de tout cela n'a été touché. |

## Analyse historique

- `6873b0d77` (PERF-CATALOGUES) : rangées `SessionCatalogueRow` mémoïsées, actions stables, racine de gestes unique. Le rapport `2026-12-27_PERF-CATALOGUES.md` (« À clarifier » n° 2) avait reporté la virtualisation parce que les animations de mise en page ne s'appliquent pas aux cellules recyclées. Cette livraison lève ce point par les parades A et B, et par `itemLayoutAnimation` pour le glissement.
- `4e0b3f3fd` (D-718), `013f6f21e` (nouvelle carte), `feb2c5093` (règle unique du glisser) : comportements repris tels quels.
- `SheetMotion.tsx` : dernières évolutions `766bab842` et `a74192ecd` (tiroir), qui ne sont pas touchées ; seul un ajout est fait.
- Vérifications faites dans les sources installées : Reanimated 4.5.1, `component/FlatList.tsx` (`itemLayoutAnimation` posé sur la cellule) et `AnimatedComponent.tsx` (`entering` lu une seule fois, au constructeur, ce qui permet de lever la mémoire après le montage). `LayoutAnimationsProxy` joue les sorties des vues imbriquées dans une cellule retirée. Dans `VirtualizedList`, les `initialNumToRender` premières cellules ne sont jamais démontées.

## Classe et documentation

Classe D : aucun comportement visible, aucune règle métier, aucun contrat ne change. Aucun document touché, aucun patch préparé.

## Mesures (banc Jest, 60 séances)

| | Avant | Après |
|---|---|---|
| Cartes montées au premier rendu | 60 | 10 |
| Cartes montées après défilement au bas de la liste (cartes de 100, écran de 800) | 60 | 36, dont les 10 premières, qui restent montées par conception de `VirtualizedList` |
| Requêtes au chargement | inchangées : la livraison ne touche aucune lecture | inchangées |

Résultat sur iPhone : non mesuré (à faire par Hermann dans Routine BMAD).

## Tests

- `npx jest --maxWorkers=2 src/features/sessions/__tests__/SessionCatalogueList.virtualisation.test.tsx` : 11/11 PASS. Les tests couvrent :
  - le nombre de cartes montées borné (10 sur 60) ;
  - l'id stable, et l'absence de `getItemLayout` et de `removeClippedSubviews` ;
  - aucun effet d'entrée au montage ;
  - l'effet d'entrée sur la carte qui revient par le filtre, par la duplication ou par la restauration ;
  - aucun effet d'entrée pour une carte montée par le défilement, y compris une carte ajoutée juste avant ;
  - la carte ouverte conservée après un aller-retour qui démonte sa cellule ;
  - une seule carte ouverte ;
  - le verrou de défilement pendant un glissé ;
  - la sortie animée réservée aux cartes visibles ;
  - archiver puis Annuler ;
  - la liste vide.
- `npx jest --maxWorkers=2` sur les suites existantes : SessionCatalogueList (e5 et nouvelle), CatalogueScreen (toutes), SessionCompositionTree.e3, SessionCatalogueCard, CatalogueLifecycle.e7, CatalogueCompositionEditFlow, SwipeActionsRow (nativeGesture, scrollLock), SheetMotion.drawerFollow, latences.realCopy (banc ignoré par défaut). Résultat : 15 suites PASS, 1 ignorée ; 140 tests PASS, 1 ignoré.
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les 4 fichiers : aucune erreur.
- React Compiler (`rc.js`) : `SessionCatalogueList` et `SessionCatalogueRow` compilés ; `SheetMotion.tsx` passe de 8 à 9 fonctions compilées (`SheetMotionFlatList` ajoutée) ; `SessionCatalogueCard` et `Photos` compilés, comme avant.

## À vérifier sur iPhone (Jest ne joue aucune animation)

1. Recherche ou filtre : les cartes visibles qui sortent jouent leur animation de sortie, les autres glissent à leur place, celles qui reviennent jouent leur effet d'entrée.
2. En faisant défiler vite vers le bas puis vers le haut, aucune carte ne joue d'effet d'entrée ni de sortie. Aucune zone blanche durable ne doit apparaître : `windowSize` 5 et 10 cartes au premier rendu.
3. Archiver, dupliquer, restaurer et supprimer : mêmes animations qu'avant ; message « Annuler » au même endroit.
4. Glissé : une seule carte ouverte ; la liste ne défile pas pendant le glissé ; une carte ouverte qu'on fait sortir puis revenir à l'écran est toujours ouverte.
5. Retour sur le segment : position de défilement conservée ; marges haute et basse identiques.
6. Transition de place du corps de liste (`layout`, désormais posée sur la FlatList Reanimated) quand le message d'erreur apparaît au-dessus de la liste.

## À clarifier

Aucun point bloquant. Limites relevées :

- Une carte retirée alors qu'elle est hors écran disparaît sans animation, comme le permet la parade B.
- Les 10 premières cartes restent montées en permanence ; c'est le fonctionnement de `VirtualizedList`.
- Une carte remontée recharge ses miniatures depuis le cache des médias. Une photo d'origine sans miniature peut être remesurée.

## Fichiers modifiés

- `src/features/sessions/SessionCatalogueList.tsx`
- `src/features/activities/SheetMotion.tsx`
- `src/features/sessions/SessionCatalogueCard.tsx`
- `src/features/sessions/__tests__/SessionCatalogueList.virtualisation.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-27_PERF-SEANCES-VIRTUALISATION.md` (ce rapport)
