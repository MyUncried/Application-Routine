# Recette du 06/12/2026 : première place inaccessible depuis la deuxième (Composition)

## Identifiant et objectif

Demande de Hermann (06/12/2026, conversation) :

> « Il faut régler un problème dans la composition de séance :
> - un exercice libre en deuxième position, je ne peux pas le mettre en première position devant Progression, ni aucun autre format
> - mais je peux faire passer la Progression en deuxième position et l'exercice libre passe en première
> - Progression peut repasser en première position, mais pas les formats qui suivent, en fait, test réalisé, je peux faire passer les formats de la troisième ou de la quatrième position à la première, mais pas le format qui est en deuxième. »

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `0ae91729f` (lot 51), arbre propre. Aucune fusion, aucun rebase, aucun push.

## Périmètre

Demandé : déplacement d'une carte de la deuxième place à la première dans la Composition. Traité : la destination d'une carte portée en butée haute. Rien d'autre.

## Constat et cause (démontrée au banc)

- Depuis le 04/12 (« soubresaut au déplacement »), la carte soulevée est bornée : son haut ne monte pas au-dessus du haut de la place la plus haute où elle peut se poser (`layoutHighestLanding`).
- La destination, elle, se lit au centre de la poignée de la carte (`handleY` + translation), en choisissant la place la plus proche.
- En butée, ce centre est à une demi-hauteur de carte sous le haut de la première carte. Pour une carte nettement plus haute que la première carte de la séance, il reste plus près de sa propre place que de la première place, qu'elle ne peut donc jamais viser, quel que soit le geste.
- La Progression à un mouvement est une carte d'exercice basse ; un exercice libre ou une carte de format sont plus hauts : d'où « pas devant Progression », alors que Progression, plus basse, passe devant eux.

Banc (`CompositionScreen.premierePlace0612.test.tsx`, cartes en séance, doigt porté bien au-dessus), avant la correction :

| Hauteur 1re carte | Hauteur carte saisie (2e) | Exercice libre 2e | Format 2e |
|---|---|---|---|
| 60 | 80, 120 | passe | passe |
| 60 | 160, 200 | **reste** | **reste** |
| 80 | 80 à 160 | passe | passe |
| 80 | 200 | **reste** | **reste** |
| 120 | 80 à 200 | passe | passe |

Le banc bloque aussi, avant correction, des formats en 3e place dans certaines hauteurs : la cause est la même ; sur iPhone, les hauteurs réelles ont fait apparaître le défaut surtout depuis la 2e place.

## Correction

- `layoutDragShifts.ts` : `layoutHighestLandingDrop` rend la place la plus haute quand la carte est en butée (son haut affiché est celui de cette place), sinon `null`.
- `CompositionScreen.tsx` (`retargetLayoutDrag`) : en butée, la destination est cette place la plus haute, là où la carte est affichée ; hors butée, calcul inchangé. Le lâcher relit la même destination : pas de saut.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Borne haute du 04/12 (`layoutHighestLanding`), places offertes (`layoutDrop.ts` : aucun diff), ouverture d'un format à l'arrêt, dépose hors d'un format replié, règles de déplacement du domaine | Destination d'une carte en butée haute | Fusion, rebase, reset, push, stash ; refonte du glisser |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `CompositionScreen.premierePlace0612.test.tsx` (nouveau, 38 tests) : exercice libre 2e et format 2e devant Progression, format 3e, exercice libre devant un EMOM, douze couples de hauteurs ; carte portée sans atteindre la butée : reste à sa place.
- Suites de déplacement : `CompositionScreen.deposeFormat0412`, `layoutDrop*`, `layoutDragShifts*`, `recette2composition`, `recette3.circuits`, `deplacement0412`, `glisserFormat0412` : 14 suites, 174 tests verts.
- Suites qui citent la borne haute ou le Compte à rebours initial (10 suites, 621 tests) : un seul échec, `CompositionScreen.test.tsx` « modale plein écran … Démarrer » (`composition-save-action` introuvable), sans lien avec le déplacement, déjà en échec avant (échecs connus de `src/features/sessions`).
- Jest complet : non exécuté (mémoire du poste, voir rapport du lot 51).

## Hypothèses non démontrées

Les hauteurs réelles des cartes sur iPhone ne sont pas mesurées ; le banc couvre de 60 à 200.

## Vérifications restant à faire sur iPhone

1. Exercice libre en 2e place, Progression en 1re : le monter tout en haut. OK s'il prend la première place.
2. Même chose avec un format (EMOM, For time, Tabata) en 1re place.
3. Format en 2e place derrière Progression : le monter en première place.
4. Format en 3e ou 4e place : toujours possible.

## Synchronisation code / documentation

Classe A : la règle existante (D-451, recette n° 2 du 31/10 : un élément peut prendre toute place admise, dont la première) est rétablie. Aucun document modifié.

## Fichiers modifiés

- `src/features/sessions/layoutDragShifts.ts`
- `src/features/sessions/CompositionScreen.tsx`
- `src/features/sessions/__tests__/CompositionScreen.premierePlace0612.test.tsx` (nouveau)
- ce rapport

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash donné dans le compte rendu.
