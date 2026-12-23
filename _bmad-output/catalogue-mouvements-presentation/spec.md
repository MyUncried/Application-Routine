# Catalogue des mouvements — nouvelle présentation (spec du lot)

Statut : dessiné dans Figma et développé le 23/12/2026 ; à vérifier par Hermann sur iPhone.

## Demandes de Hermann (23/12/2026, verbatim)

> Voici les deux nouvelles vues du catalogue des mouvements, adapte les écrans "Mouvement — Catalogue — Piles", "Mouvement — Catalogue — Pile déployée" et "Mouvement — Catalogue — Grille — 4 colonnes" à la nouvelle présentation. On conserve la encore les onglets, et on intègre le reste. ON conserve tous les mécanismes (piles, etc.) et règles de déplacement qui existent déjà, sans les redévelopper.

> mettre la pastille de la catégorie à gauche pas à droite

Puis, le même jour, en réponse à trois questions (1. étiquette de la grille en bas à gauche de la photo ? 2. plusieurs catégories à la fois dans la ligne des catégories, comme dans le panneau Filtrer ? 3. « Tous » déplie-t-il aussi les piles ?) :

> 1. En bas à gauche
> 2. Non, on ne change pas les règles qui existent
> 3. Non

Puis, à « Est-ce que je développe cette nouvelle présentation du catalogue dans l'application ? » :

> oui

Image jointe : « Vue grille — exploration visuelle » (deux colonnes) et « Vue liste compacte — sélection rapide ».

## Lecture

- **Conserver** : onglets, piles (repli, déploiement, filet), déplacement, actions glissées, familles, tri, filtres, badge « New », bouton flottant, barre du bas.
- Première ligne : recherche avec le nombre de mouvements, filtre, bascule liste / grille.
- Deuxième ligne : catégories à défilement horizontal, « Tous (N) » en premier.
- Liste : carte de 72, photo de 54, nom, « Catégorie • zones », niveau, chevron ; pastille de couleur en bas à gauche de la photo. La description n'y figure plus.
- Grille : deux colonnes, photo sur toute la largeur, étiquette de catégorie en bas à gauche de la photo [en haut à gauche — remplacé le même jour], nom, zones. [Quatre colonnes, 16/11/2026 — à remplacer dans CE-MVT-03 au développement.]

## Interprétations, à confirmer par Hermann

- Tri, absent de l'image : au bout de la ligne des catégories.
- « 2 familles · 7 mouvements » devient « Familles (N) » et « Tous (N) » dans la ligne des catégories. Aujourd'hui, toucher « mouvements » déplie aussi les piles : [tranché le même jour : « Tous » ne déplie pas les piles].
- Chevron vers le bas sur une pile repliée (l'appui la déploie), vers la droite sur une carte qui ouvre sa fiche.
- Bleu, bouton flottant, barre du bas et ordre liste puis grille de la bascule : ceux de KODJO, pas ceux de l'image.
- Sens d'une pastille de catégorie : même filtre que le panneau Filtrer. [Tranché le même jour : une seule à la fois dans la ligne des catégories.] Le panneau Filtrer garde ses règles, choix multiple compris (lecture de « on ne change pas les règles qui existent »).

## À CLARIFIER

- Panneau Filtrer avec plusieurs catégories choisies : développé avec toutes leurs pastilles actives ; en toucher une ne garde qu'elle. À confirmer.
- Le résumé du bouton Filtre ne répète pas les catégories ; « N résultats » reste affiché avant le Tri. À confirmer.
- La carte compacte s'applique aussi à la sélection de mouvements pour une séance, dont la zone de recherche reste l'ancienne. À confirmer.
- Écrans voisins du catalogue (filtres, actions glissées, déplacement, archivés, fiche créée, pile déployée en grille) : non redessinés.

## Contrôle code / documentation

Classe B : chapitres 07 (registre), 12 et 13 (CE-MVT-03, CE-CAT-CTX-01), spécification PRE-9 des zones de contexte annotée. Rapport de développement : `.github/orchestration/reports/2026-12-23_CATALOGUE-MOUVEMENTS-PRESENTATION.md`.

Figma (`G6RY5Ebhgwb4AHIOYDwwvg`) : `10266:20575`, `10471:23291`, `12530:27177` ; cartes `15780:31050` et `15780:31060`. Rapport : `.github/orchestration/reports/2026-12-23_FIGMA-CATALOGUE-MOUVEMENTS-PRESENTATION.md`.
