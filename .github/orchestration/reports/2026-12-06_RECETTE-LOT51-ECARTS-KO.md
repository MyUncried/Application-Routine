# Recette, lot 51 : correction des écarts KO (cahier relu le 06/12/2026)

## Identifiant et objectif

Demande de Hermann (06/12/2026) : « Lot 51 : les écarts marqués KO n'ont pas été corrigés. »

Source : cahier de recette en ligne (version 83), résultats relus dans sa base. Quatre lignes du lot 51 sont KO : `cf2-modifier-mvts@v3`, `e4-deplacement@v2`, `r0412-format-ouvert`, `r0412-sortir-format`. S'y ajoutent les remarques générales (« constats ») mises à jour le 05/12 : g (nouvelle formulation) et q.

Les pièces jointes ont été lues :
- capture `IMG_1333.png` (cf2) ;
- trois vidéos, lues en planches d'images à 1 puis 8 images par seconde (e4-deplacement × 2, r0412-format-ouvert).

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `b6699cced` (mission précédente, mouvements repliés et dépliés), arbre propre. Aucune fusion, aucun rebase, aucun push.

## Constats, causes et corrections

### r0412-sortir-format — fonction retirée (décision de Hermann)

- **Constat de Hermann** : « L'exercice ne sort pas de la carte. Je ne veux pas de la fonction de sortir un exercice d'un format. »
- **Correction** : la sortie d'un mouvement par une ligne du tableau portée au-delà du format (remarque e du 04/12, `5093143f4`) est retirée. Elle passait par `onDragOut` (`ForTimeBlocks.tsx`), `onMovementOut` / `dragOut` (`FormatModelScreen.tsx`) et son branchement dans `CompositionScreen.tsx`. Ces modifications sont inversées à l'identique (`git apply -R` des seuls passages concernés). Une annotation datée est laissée dans la Composition.
- Une ligne portée hors du tableau reste dans le format. Le réordonnancement dans un bloc est inchangé.

### e4-deplacement — carte de format « bloquée » en montant

- **Vidéo** : For time (buy-in, deux mouvements), dernier de la séance, sous un exercice libre. Porté vers le haut jusqu'à couvrir le haut de la carte Bird-dog, la carte précédente ne lui fait pas de place, et il revient à sa place au lâcher. Avec un déplacement plus long, il passe.
- **Cause démontrée** (banc d'écran, `layoutDrop.ts`) : la place que l'élément saisi quitte, quand il est le dernier de la liste de la séance, avait son ordonnée collée sous la carte qui le précède (`bas + 8`), au lieu du milieu de la place qu'il occupait, comme entre deux éléments.

  | Déplacement | Carte d'exercice (non dernière) | Carte de format (dernière), avant correction | Carte de format (dernière), après correction |
  |---|---|---|---|
  | 65 | reste | reste | reste |
  | 75 | **passe** | reste | reste |
  | 85 | passe | reste | **passe** |
  | 95 | passe | reste | passe |
  | 105 | passe | **passe** | passe |

  Mesures du banc : cartes de 80 de haut, écart de 20. Une carte de format dernière devait donc franchir toute la hauteur de sa voisine au lieu de son milieu. Le défaut n'est pas propre aux formats : il touche tout élément dernier (ou premier, pour une descente).
- **Correction** : pour la place que l'élément saisi quitte, en fin (ou en tête) d'une suite sans fin (ou tête) mesurée, l'ordonnée est au milieu de ce qu'il occupait. Cela ne vaut que si le voisin est une carte d'exercice : un voisin Circuit offre ses propres places à sa fin, inchangées. Le test existant `recette2composition` (cr4-replie b), qui couvre ce cas Circuit, l'a confirmé.
- **« Les cartes sautent »** et carte EMOM qui disparaît un instant pendant l'arrêt d'un exercice sur elle (vidéo 1, 1,5 à 1,7 s) : **non reproduit au banc**. L'en-tête de l'EMOM reste rendu après son ouverture. La correction de rendu de la carte ouverte (ci-dessous) change ce passage : **à revérifier sur iPhone**.

### r0412-format-ouvert — la carte doit s'ouvrir ; l'exercice déposé doit rester visible

- **Vidéo** : arrêt d'un exercice sur la carte AMRAP. Les mouvements apparaissent en cartes séparées sous l'en-tête, sans cadre ni fond de carte : ils « sortent de la carte ». Après la dépose, le format se replie et il faut le rouvrir pour voir l'exercice inséré.
- **Corrections** (`CompositionScreen.tsx`) :
  1. Une carte de format ouverte pour une dépose prend l'aplat d'un Circuit déployé, à la couleur du format (`formatModelColors(…).background`) : ses mouvements sont dans la carte. Repliée, elle n'a toujours aucun aplat propre (D-642).
  2. Un exercice déposé dans une carte de format la laisse dépliée (D-645) : il est visible dans son tableau, sans geste supplémentaire.

### cf2-modifier-mvts@v3 — cartes figées sur le titre et la recherche

- **Capture** : modale « Utiliser des mouvements existants », champ de recherche actif. Les deux cartes figées sont dessinées sur le titre et sur la zone de contexte, la liste commence beaucoup plus bas. Même effet après « Filtrer », selon Hermann.
- **Cause** : non démontrée au banc (Jest ne calcule pas la mise en page). Les deux déclencheurs réduisent la hauteur disponible de la modale (clavier, feuille des filtres). La zone figée était une sœur de l'en-tête et du corps.
- **Correction** (`MovementSelectionScreen.tsx`) :
  - la zone figée est placée dans le corps de l'écran (`flex: 1`, `minHeight: 0`, découpé) ;
  - l'en-tête et la zone de contexte sont dans un conteneur non compressible.
  - La zone figée ne peut plus passer sur le titre ni sur la recherche. Le défilement interne et le plafond de 40 % (D-607) sont inchangés.

### Remarque g — arrondi haut droit de la carte glissée à gauche

- **Cause** : la ligne de synthèse glissée (teintée depuis le 04/12) avait des coins carrés. Une fois déplacée, son bord droit n'est plus sous l'arrondi de la carte.
- **Correction** (`FormatCard.tsx`) : la ligne glissée porte l'arrondi intérieur de la carte à droite, en haut, et en bas aussi quand elle est toute la carte (ni déroulé ni zone dépliée). Au repos, ces arrondis épousent ceux de la carte.

### Remarque q — lenteurs

Pas de correction dans ce lot. Le changement de jour de l'Agenda et l'affichage du catalogue des mouvements ont été traités le 04/12. « Séances » du Catalogue et Agenda ↔ Routines demandent une refonte des listes : la décision, posée le 04/12, attend toujours Hermann (À CLARIFIER 2 du rapport `2026-12-04_RECETTE-0412-ECARTS-LOT29-ET-REMARQUES.md`).

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Règles de déplacement du domaine (`layoutMoves`, `layoutOperations` : aucun diff), places offertes par un Circuit voisin, réordonnancement d'une ligne dans son bloc, cartes repliées et dépliées des formats, modale de sélection (règles, contenu), calculs, stockage, exécution | Retrait de la sortie par le tableau ; ordonnée de la place quittée (`layoutDrop.ts`) ; aplat de la carte ouverte et format laissé déplié après une dépose ; place de la zone figée ; arrondi de la ligne glissée | Fusion, rebase, reset, push, stash ; refonte des listes (q) ; remplacement de primitive |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `CompositionScreen.deposeFormat0412.test.tsx` (10 tests) :
  - carte ouverte avec l'aplat du format, exercice déposé dedans, format laissé déplié (nouveau) ;
  - For time avec buy-in, For time, EMOM, AMRAP avec buy-in, derniers de la séance, montés de 85 : première place (nouveau ; échouait avant la correction, banc ci-dessus) ;
  - ligne portée au-dessus ou au-dessous du tableau : reste dans le format (attendu de la remarque e remplacé, annoté et daté, texte d'origine conservé).
- `MovementSelectionScreen.cf2modifier.test.tsx` (9 tests) : zone figée dans le corps découpé ; en-tête non compressible.
- `FormatCard.lot51.test.tsx` (nouveau, 3 tests) : arrondis de la ligne glissée.
- Suites de déplacement : `layoutDrop*`, `layoutDragShifts*`, `recette2composition`, `recette3.circuits`, `deplacement0412`, `glisserFormat0412`, soit 125 tests verts.
- Jest complet : **non exécuté**. Il a été lancé (`--maxWorkers=6`), puis arrêté par Claude Code faute de mémoire sur le poste (Metro arrêté en même temps). La dernière vérification large reste celle de la mission précédente (`b6699cced`) : `src/features/sessions` et `app` en entier, plus les suites des feuilles de paramètres et du domaine des séances, avec seulement les échecs préexistants connus. Jest complet est à relancer quand la mémoire le permet.

## Vérifications restant à faire sur iPhone

1. For time (avec buy-in), EMOM, AMRAP derniers de la séance : les monter en première place. La carte doit passer dès le milieu de la carte précédente.
2. Exercice libre porté près d'un EMOM, puis arrêté dessus : la carte ne doit ni disparaître ni sauter (non reproduit au banc).
3. Arrêt d'un exercice sur une carte AMRAP :
   - la carte s'ouvre, mouvements dans son cadre coloré ;
   - déposer l'exercice dans la boucle : le format reste déplié avec l'exercice dans son tableau.
4. Modale « + Modifier » avec deux mouvements figés : toucher Rechercher, puis Filtrer. Les cartes figées doivent rester sous la recherche.
5. Glisser à gauche une carte de format : coin haut droit arrondi.

## À CLARIFIER (Hermann)

1. Remarque q : refonte des listes « Séances » et Agenda ↔ Routines (question posée le 04/12, sans réponse).

## Synchronisation code / documentation

- **Classe B** (demandes explicites de Hermann du 05/12, citées ci-dessus) :
  - retrait de la sortie d'un mouvement par le tableau ;
  - carte de format ouverte dans son cadre, format laissé déplié après une dépose ;
  - arrondi de la ligne glissée.
  Formulations à reporter dans Formats § 9.9 / D-645 (branche de documentation), avec celles du 04/12 encore en attente : **à reporter**, non fait (la source normative n'est pas sur cette branche).
- **Classe A** : place quittée d'un déplacement (règle existante : franchir le milieu de la voisine, recette n° 2 du 31/10) ; zone figée (D-607 point 1).
- **Classe D** : aucune.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash : donné dans le compte rendu de livraison.
