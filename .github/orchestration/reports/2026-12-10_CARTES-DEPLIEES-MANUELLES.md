# 2026-12-10 — CARTES-DEPLIEES-MANUELLES

## Objectif

Hermann, 10/12/2026 : « Lorsqu'on ouvre une carte d'exercice ou de format, si une autre carte était ouverte, elle se ferme. Arrêter ce comportement. Ouverture et fermeture doivent se faire manuellement. »

- Branche : `feat/formats-presentation-champs` (PR #473)
- Commit de départ : `ae43e1051`
- Décision : D-678 (classe B ; la règle d'une seule carte dépliée n'était écrite que dans le code)

## Modifications (`CompositionScreen.tsx`)

- L'état d'une carte unique (`inlineExercise`, `inlineFormat`) est remplacé par deux listes, `inlineExercises` et `inlineFormats`. Chaque toucher ajoute ou retire sa propre carte.
- Plus aucun repli automatique :
  - quand on déplie une autre carte ;
  - quand on touche une carte non dépliable (feuille, fiche) ;
  - quand on pose un exercice libre ou un format.
- Le calque de la barre du clavier et des cartes d'arrondi est séparé par format déplié (`InlineOverlaySlot` avec une clé par format). Sinon, le retrait de celui d'un format effacerait celui d'un autre.
- « Paramètres à vérifier » est acquitté à chaque nouveau dépliage, comme avant.
- Conservé : le repli de toutes les cartes au choix « Ajout d'un circuit » ou « Ajout d'un cycle ». C'était une demande explicite du 08/12, constat a.

## Tests

- `tsc --noEmit` : OK.
- Nouveau test dans `arbitrages0312` : deux exercices et un format dépliés ensemble ; un toucher replie seulement sa carte. Résultat : 20/20.
- `jest --maxWorkers=1 CompositionScreen` : 790 réussis, 4 échecs. Ces 4 échecs existaient déjà, vérifiés sur `HEAD` :
  - `CompositionScreen.test` : D-511 et modale plein écran ;
  - `recette1` ;
  - `r7`.

## À vérifier sur iPhone

- Plusieurs cartes dépliées en même temps.
- Clavier et barre du clavier dans chacune.
- Défilement.

## Comparaison historique

Évolution demandée, pas une régression.

## État Git

Le commit de livraison contient ce rapport ; il est poussé sur `feat/formats-presentation-champs`.
