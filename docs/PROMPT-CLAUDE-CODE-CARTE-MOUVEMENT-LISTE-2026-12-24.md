# Prompt Claude Code — Carte Mouvement de la liste du Catalogue : nouvelle présentation (24/12/2026)

Périmètre : la carte `MovementCatalogueCard` (`src/features/activities/MovementCatalogueList.tsx`) et ses feuilles de pile, en vue liste. Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », écrans « Mouvement — Catalogue — Piles » et « Mouvement — Catalogue — Pile déployée », composant « Carte — Mouvement — Liste compacte » (`15780:31050`). Spec : `docs/KODJO-Catalogues-cartes-modales-2026-11-06.md` §7, paragraphe « Carte de la liste compacte » (24/12/2026). Baseline gelée : branche `feat/composition-formats-rail-20261221` ; on applique un delta, rien d'autre ne change (vue grille, piles, glisser, sélection, badge « New », coin replié, actions glissées, recherche). Documentation Expo v57 à lire avant de coder.

## Carte (72 de haut, inchangé ; feuilles de pile à 72, mêmes décalages)

1. **Photo** : 54 × 54, centrée verticalement, à 9 du bord gauche. [Avant : 64.]
2. **Ligne 1 : le nom** seul, Semi Bold 15, une ligne tronquée. Le « Niveau N » ne s'affiche plus à droite du nom.
3. **Ligne 2** : pastille de la Catégorie puis, à 8, les Zones corporelles séparées par « • » (« Cuisses • Fessiers »), Regular 12, gris, tronquées si trop longues.
   - Pastille : 20 de haut, rayon 10, marges 8 à gauche et à droite, nom de la Catégorie Medium 11, **fond = couleur de la Catégorie à 14 %, texte = cette couleur assombrie (× 0,7), ni liseré ni point**.
   - Les deux lignes forment un bloc centré verticalement (nom à 15 du haut, ligne 2 à 37), aligné à 76 du bord gauche.
4. **Niveau sur la photo** : « Niv. N » (N = rang, comme `levelPastilleLabel`), blanc, Medium 10, centré dans une pastille 46 × 16, rayon 8, fond noir à 50 %, à 4 du bas et à 4 du bord gauche de la photo. Absent si la carte n'a pas de Niveau. Le Niveau n'est affiché qu'à cet endroit.
5. **Description** (deux étapes) : n'est plus affichée sur cette carte.

Données : Catégorie (`categoryId`, nom et couleur déjà portés par les Catégories) et Zones (`bodyZoneIds`, libellés existants) viennent des données existantes ; aucune donnée nouvelle, aucune migration. Réutiliser les résolveurs de libellé et de couleur déjà en place (filtres du Catalogue, fiche du Mouvement) ; ne rien inventer.

## Chevrons (dessinés dans Figma, à droite de la carte)

Figma : « Chevron — ouvrir la fiche » (`15780:31057`) sur toutes les cartes ; « Chevron — déployer la pile » (`15780:31059`) sur la carte de tête d'une pile condensée à la place du précédent. Le code n'a aujourd'hui aucun chevron : toucher une pile fermée la déplie, la photo ouvre la fiche en sélection seulement. Ne pas changer ces gestes ni en inventer ; **lister sous « Écarts code / Figma »** ce qu'il faut décider pour les chevrons (zone tactile, effet de chaque chevron, rendu en sélection) et ne développer que ce qui est écrit dans la spec ou déjà dans le code.

## Hors périmètre

Les autres écrans du Catalogue dans Figma (Filtres, Actions glissées, Archivés, Ma bibliothèque…) dessinent encore l'ancienne carte (`10088:20050`). Le code n'a qu'une carte pour toute la liste : appliquer la nouvelle présentation à `MovementCatalogueCard`, et le noter dans le rapport ; l'alignement de ces écrans Figma est à ma charge.

## Livraison

Tests ajustés (libellés, ordre, absence de la description sur la carte) ; jamais de test visuel automatique. Rapport de mission dans `.github/orchestration/reports/`, classe de la synchronisation code / documentation, vérifications restant à faire sur iPhone.
