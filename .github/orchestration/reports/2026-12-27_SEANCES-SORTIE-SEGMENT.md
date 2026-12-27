# 2026-12-27 — SEANCES-SORTIE-SEGMENT

## Objectif
Recette iPhone du 27/12/2026. Hermann : « il y a une image parasite quand on ouvre le catalogue des [mouvements] ». Puis, capture à l'appui : « c'est en fait l'effacement du contenu du catalogue des séances qu'on voit par derrière ».

- Branche : `fix/seances-sortie-segment`
- Départ : intégration `df851bcbe`

## Analyse historique
- **Dernier comparable :** la vidéo de 12:43, prise avant la fusion de la virtualisation des Séances (`077e6da79`). Au passage Séances → Mouvements, les Séances disparaissent d'un coup et l'écran est vide. On ne voit aucune trace des cartes.
- **Mécanisme introducteur :** `0296ffcde` (perf/seances-virtualisation). Les cartes passent dans une `FlatList` Reanimated (`SheetMotionFlatList`), et les cartes visibles reçoivent `exit="reveal"`. Quand la liste entière est démontée au changement de segment, ces sorties se jouent derrière le segment suivant.
- **Attribution :** plausible. Elle repose sur la comparaison des deux vidéos et sur le seul changement du chemin de démontage. Elle n'est pas démontrée en test : Jest ne joue pas les animations natives.

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**
- Sortie animée d'une carte retirée pendant que la liste est affichée (archivage, suppression, filtre).
- Entrée des cartes.
- Fondu d'ouverture.
- Virtualisation.

**CHANGE**
- Démontage de toute la liste (changement de segment, sortie de l'écran) : plus de sortie animée, comme avant.

**FORBIDDEN**
- Mouvements.
- Programmes.
- Autres animations.

## Modification
`src/features/sessions/SessionCatalogueList.tsx` : la liste est enveloppée dans `LayoutAnimationConfig skipExiting` (Reanimated 4.5.1). Ce réglage n'agit qu'au démontage de l'enveloppe elle-même.

## Synchronisation documentaire
Classe A : retour au comportement d'avant la virtualisation. Aucun document modifié.

## Tests
- `npx jest --maxWorkers=2` sur `SessionCatalogueList*` et `CatalogueScreen*` : 92/92 PASS.
- `tsc` OK, ESLint OK, compilateur React OK.
- Limite : le double Jest de `LayoutAnimationConfig` est transparent, donc la suppression des sorties au démontage n'est vérifiable que sur iPhone.

## À vérifier sur iPhone
- Séances → Mouvements, puis Séances → Programmes : aucune carte de Séance visible derrière.
- Archiver une séance : sa sortie animée est toujours là.

## Commit final
Voir l'historique de la branche.

## État Git
Propre après le commit.
