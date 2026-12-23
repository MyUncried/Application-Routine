# 2026-12-03 — COMPOSITION-AFFICHAGE-OUVERTURE

## Objectif

Constat de Hermann du 03/12/2026, cité tel quel : « Quand j'ouvre la séance il y a des bugs d'affichage au niveau du circuit ou de l'alignement horizontal de cadre. Cela se remet en place en cliquant quelque part sur l'écran en général. »

Deux captures iPhone, écran « Modifier une séance », séance « Renforcement » :

1. Circuit dans un Cycle (en-tête sur deux lignes, D-638). La ligne « Séries groupées » est dessinée sur la première carte du Circuit (Bhujangasana) ou sur le titre « Circuit » d'un autre Circuit. Un autre Circuit montre une bande blanche sous son en-tête, à la place de ses cartes.
2. Format Death by déplié en place. La pastille « À la suite » de la ligne Exécution chevauche la ligne « Condition d'arrêt … à l'échec ».

## Branche et départ

- Dépôt de travail : `C:\Dev\KODJO-SERVE`, branche `recette/agenda-axe-20261124` (servie par Metro). Aucune branche créée.
- Commit de départ : `fb922e36c`.

## Périmètre

- Demandé : trouver la cause, corriger à la racine (pas de rendu forcé), correction minimale. Conserver les primitives natives. Aucun changement de règle ni de données.
- Traité : les trois défauts visibles sur les captures.

## Constats et causes

### A. « Séries groupées » décalé (nature du Circuit), puis remis en place au toucher

- Mécanisme. Sur iOS, le déclencheur du menu de nature (`CircuitNatureMenu` → `NativeNatureMenu`) était une vue React Native hébergée dans le libellé du `Menu` SwiftUI (`Host matchContents` › `Menu label` › `RNHostView matchContents`).
- Lecture du code natif, `@expo/ui` 57.0.13 et `expo-modules-core` :
  - `ExpoSwiftUI.UIViewHost.makeUIView` place la vue React Native dans un conteneur jetable (`ReactViewIsolationContainer`).
  - Ce conteneur ne recale la vue (`hostedView.frame = bounds`) que dans son propre `layoutSubviews`.
  - React Native, lui, repositionne cette vue (`center`/`bounds`) à chaque mise à jour de sa mise en page. Voir `SwiftUIViewFrameObserver.swift` : « When React Native lays out views, it sets `center` and `bounds` ».
  - Conclusion : si une mise en page React Native arrive après la passe SwiftUI, le texte reste décalé jusqu'à la passe SwiftUI suivante. Un toucher, ou le menu qui reçoit l'événement, provoque cette passe. Cela correspond au « se remet en place en cliquant ».
- À l'ouverture de la Composition, les mesures s'enchaînent : colonnes de l'en-tête, hauteurs mesurées, blocs, en-têtes collants. Les mises en page tardives sont donc nombreuses.
- Ce défaut a déjà été observé deux fois, sous d'autres formes :
  - constat du 08/11 sur le même adjectif, palliatif `eb4c7093b` (hôte remonté une fois après la première mise en page) ;
  - recette du 29/11 (lot 24, `2e0dbef82`) : « DD… → GG… » et « Avec » dessinés au-dessus de leur cadre. La cause identifiée alors est la même : le texte était dessiné dans le libellé du menu natif. Le remède a été appliqué à `NativeSideOrderMenu` seulement.

### B. « À la suite » (Exécution du format déplié) sur la ligne « Condition d'arrêt »

Même mécanisme : `ExecutionMenu` (`FormatModelScreen.tsx`) héberge la pastille dans `RNHostView matchContents`. Depuis D-642, le format se déplie en place dans la liste de la Composition. La pastille subit donc les mêmes mises en page tardives.

### C. Bande blanche sous l'en-tête collé d'un Circuit

- La géométrie est démontrée par lecture du code, et un test la reproduit.
- La liste des cartes d'un Circuit déployé mord sur sa marge basse : `CIRCUIT_CARDS_BOTTOM_OVERLAP` = 14 − 10. La dernière carte finit donc à 10 du bas du Circuit.
- La plage de l'en-tête collant (`stickyRange`, `bottomInset: CIRCUIT_PADDING_VERTICAL` = 14) arrêtait l'en-tête 4 plus haut.
- En fin de course (en-tête poussé par le bas du Circuit, capture 1), les 4 derniers points de la dernière carte, blancs, dépassaient sous le fond collé.
- Ce défaut dépend du défilement, pas d'un rendu en retard. Un toucher ne le corrige pas. Il n'explique donc pas la partie « se remet en place » du constat.

## Historique et attribution

| Défaut | Mécanisme introduit par | Évolutions | Attribution |
|---|---|---|---|
| A | `5d8411d01` (20/10, story 3.2 : menu natif, déclencheur dans `RNHostView`) | `eb4c7093b` (08/11, palliatif : remontage après mise en page) ; `43f5a4648` (03/12, D-638 : nature sur une seconde ligne, emplacement sans marge haute négative, `flexShrink: 1`) | Mécanisme : **plausible**, fondé sur la lecture du code natif ; Jest ne joue pas SwiftUI. Rôle de D-638 : **indéterminé**. D-638 déplace le déclencheur et change le calendrier des mesures, ce qui peut rendre le décalage plus fréquent ou plus visible, mais rien ne prouve qu'il l'ait créé. Aucune preuve iPhone de bon rendu après le 08/11 pour ce cas n'a été retrouvée. |
| B | `ba7b88eb5` (03/11, menu natif de l'Exécution, pastille dans `RNHostView`) | `1d5de0e41` (03/12, D-642 : format déplié dans la liste) | **Plausible**, même mécanisme. D-642 a exposé le défaut, il n'a pas introduit le mécanisme. Les retouches de style du 03/12 (`3738f5608`, `3217868c3`…) ne touchent pas à l'hébergement. Aucun indice ne les met en cause. |
| C | `30e36ab05` (01/11, B.4c : en-têtes collants, `bottomInset` 14), en présence de `bc867a99d` (30/10 : la liste mord sur la marge basse) | `7710ab00b` (08/11 : marge basse 10, débord 6 → 4) | **Démontrée**. Le calcul est reproduit par le test (course 210 au lieu de 214). |

## Corrections

- **A** : `src/features/sessions/CircuitNatureMenu.tsx` (`NativeNatureMenu`). Même remède que `NativeSideOrderMenu` (29/11) :
  - le déclencheur est dessiné par React Native, à sa place dans l'en-tête ;
  - l'hôte du `Menu` SwiftUI est posé par-dessus (`StyleSheet.absoluteFill`, sans `matchContents`) ;
  - le libellé SwiftUI est vide (`Text " "`, `frame` à la taille mesurée du déclencheur, `contentShape` rectangle) et reçoit le toucher.
  - Le menu reste le menu natif iOS : mêmes options, coche, sous-titres, libellé et valeur d'accessibilité. La clé de remontage (`triggerLayoutKey`) est conservée.
- **B** : `src/features/sessions/FormatModelScreen.tsx` (`ExecutionMenu`). Même remède : la pastille est dessinée par React Native, l'hôte du menu natif est posé par-dessus, à sa taille. Menu natif conservé.
- **C** : `src/features/sessions/CompositionScreen.tsx` (`LayoutCircuitBlock`). Pour un Circuit déployé avec des cartes, la plage collante prend `bottomInset` = 14 − 4 = 10, soit le bas réel de la dernière carte. Le Circuit replié est inchangé (14).

PRESERVE / CHANGE / FORBIDDEN :

- **PRESERVE** : mesure et animation des cartes du Circuit (`useCircuitCardsReveal`, `headerBottom`, `rowHeight`), rail et anneaux, en-tête collant (hors course basse), glisser-déposer et actions glissées, menus natifs (`Menu` SwiftUI), Android et web (`NatureTrigger`, pastille qui fait défiler).
- **CHANGE** : hébergement du libellé des deux menus natifs ; `bottomInset` de la plage collante du Circuit déployé de la disposition générale.
- **FORBIDDEN** : rendu forcé, nouvelle primitive, règles, données.
- Le diff ne touche que les trois fonctions citées et les tests. La suite `CircuitHeader` (44 tests) reste verte, sans autre modification qu'un test adapté au nouvel hébergement. Les suites de glisser et d'actions glissées sont vertes (voir Tests).

Non corrigé, hors capture : le Circuit unique de l'ancien rendu (`legacyStickyRange`, `CompositionScreen.tsx`) a la même plage collante à 14. Il n'est ni cité ni visible sur les captures.

## Classe de synchronisation documentaire

D, technique. Ni règle ni donnée ne change : le rendu attendu est celui déjà décrit. Aucun document à mettre à jour.

## Tests

- `npx tsc --noEmit` : OK.
- `npx eslint` sur les fichiers touchés : 0 erreur. Un avertissement existait déjà (`FormatModelScreen.tsx` l. 646, hors diff).
- Nouveaux tests :
  - `CompositionScreen.affichageOuverture0312.test.tsx` (2/2) : nature hors de l'hôte natif, hôte par-dessus et libellé à la taille mesurée ; course de l'en-tête collé = 300 − 67 − 9 − 10. Avec l'ancien `bottomInset`, la course est de 210 : le test échoue (vérifié).
  - `FormatModelScreen.executionMenu0312.test.tsx` (1/1).
- Test adapté : `CircuitHeader.test.tsx`, cas « iOS: the adjective is the trigger… ». Il affirmait la présence de `RNHostView`, ce qui est justement l'ancien mécanisme.
- Suites passées, une à la fois, `--maxWorkers=1` :

| Suite | Résultat |
|---|---|
| CircuitHeader | 44/44 |
| CircuitCycleHeader.d638 | 5/5 |
| CircuitHeaderCarrier.c4 | 5/5 |
| StickyHeader | 10/10 |
| CompositionScreen.arbitrages0312 | 18/18 |
| CompositionScreen.d608 | 7 réussis, 2 ignorés |
| CompositionScreen.recette3circuits | 6/6 |
| CompositionScreen.b1b | 10/10 |
| CompositionScreen.circuitActions0411 | 9/9 |
| FormatModelScreen.c3 | 27 réussis, 32 ignorés |
| FormatModelScreen.emomSerieTour | 7/7 |
| FormatModelScreen.tableauUnique | 48/48 |
| CompositionScreen | 429 réussis, 2 ignorés, 1 échec connu (T01-S10, « modale plein écran… Démarrer »), hors périmètre |

- Jest ne joue ni SwiftUI ni l'hôte natif : aucun test ne prouve le rendu sur iPhone.

## Hypothèses non démontrées

Le mécanisme A/B (repositionnement par React Native après la passe SwiftUI) est déduit du code natif. Il n'a pas été observé sur l'appareil.

## À vérifier sur iPhone

1. Ouvrir « Renforcement » plusieurs fois, sans toucher l'écran :
   - « Séries groupées » est sous « Circuit », jamais sur une carte ni sur un titre ;
   - le menu de nature s'ouvre en touchant « Séries groupées » ;
   - le choix change la nature.
2. Déplier le format Death by : la pastille « À la suite » est sur la ligne Exécution, sans chevauchement ; le menu s'ouvre et le choix s'applique.
3. Faire défiler jusqu'à ce que l'en-tête d'un Circuit déployé soit poussé par le bas de son Circuit : aucune bande blanche sous l'en-tête collé.
4. Non-régression : déplier et replier un Circuit, glisser-déposer un Circuit et une carte, actions glissées d'un Circuit replié, rail continu.

## Fichiers modifiés

- `src/features/sessions/CircuitNatureMenu.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/CompositionScreen.tsx`
- `src/features/sessions/__tests__/CircuitHeader.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.affichageOuverture0312.test.tsx` (nouveau)
- `src/features/sessions/__tests__/FormatModelScreen.executionMenu0312.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-03_COMPOSITION-AFFICHAGE-OUVERTURE.md` (ce rapport)

## Commit final et état Git

Commit unique sur `recette/agenda-axe-20261124`, non poussé. Le hash est donné dans le compte rendu de livraison, puisque ce rapport est inclus dans le commit.
