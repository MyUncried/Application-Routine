# Prompt Claude Code — Carte Mouvement de la liste du Catalogue : ajustement de la présentation compacte (24/12/2026)

**Ce prompt remplace la version envoyée plus tôt, écrite sur une base de code périmée. Il fait foi.**

Périmètre : la carte `MovementCatalogueCard` de `src/features/activities/MovementCatalogueList.tsx` telle qu'elle est déjà développée (présentation compacte du 23/12/2026 : photo 54, pastille de couleur au coin de la photo, « Catégorie • zones » sur une ligne, Niveau bleu à droite du nom, chevrons `CardChevron`). Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », écrans « Mouvement — Catalogue — Piles » et « Pile déployée », composant « Carte — Mouvement — Liste compacte » (`15780:31050`). Spec : `docs/KODJO-Catalogues-cartes-modales-2026-11-06.md` §7, paragraphe « Carte de la liste compacte » (24/12/2026). Baseline gelée : tout le reste est inchangé (hauteur 72, photo 54 à 9 du bord, chevrons et leurs gestes, case de sélection, badge « New », coin replié, feuilles de pile, glisser, grille). On applique un **delta** de présentation. Documentation Expo v57 à lire avant de coder.

## Delta

1. **Ligne 2 : la Catégorie devient une pastille**, suivie à 8 des Zones corporelles.
   - Avant : texte unique « Mobilité • Hanches et bassin, Jambes ».
   - Après : pastille « Mobilité », puis « Hanches et bassin • Jambes ». **Les Zones sont séparées par « • »** (et non plus « , »). Zones Regular 12, gris, tronquées si trop longues.
   - Pastille : 20 de haut, rayon 10, marges 8 à gauche et à droite, nom de la Catégorie Medium 11, **fond = couleur de la Catégorie à 14 %, texte = cette couleur assombrie (× 0,7), ni liseré ni point**. Sans Catégorie : pas de pastille, les Zones seules.
   - Le bloc nom + ligne 2 est centré verticalement dans la carte : nom à 15 du haut, ligne 2 à 37, aligné à 76 du bord gauche.
2. **La pastille de couleur au coin de la photo disparaît** (sa couleur est portée par la nouvelle pastille de Catégorie). Retirer `categoryDot` et ses styles, y compris la variante « highlighted ».
3. **Le Niveau passe sur la photo** : « Niv. N » (N = rang, même source que `levelPastilleLabel` ; libellé « Niv. » à ajouter aux textes, avec traduction), blanc, Medium 10, centré dans une pastille 46 × 16, rayon 8, fond noir à 50 %, à 4 du bas et à 4 du bord gauche de la photo. Absent si la carte n'a pas de Niveau. **Le Niveau bleu à droite du nom est supprimé** : le Niveau n'est affiché qu'une fois. Le nom retrouve toute la largeur jusqu'au chevron ou à la case (arrêt à l'emplacement existant `TRAILING_WIDTH`).
4. Le décalage du texte devant le badge « New » (`detailsInset`) s'applique à la ligne 2 comme aujourd'hui.

Données : rien de nouveau (Catégorie nom et couleur, Zones, Niveau déjà fournis par `labels` et `level`), aucune migration.

## Hors périmètre

Les autres écrans du Catalogue dans Figma (Filtres, Actions glissées, Archivés, Ma bibliothèque…) dessinent encore l'ancienne carte (`10088:20050`) ; le code n'a qu'une carte pour toute la liste : appliquer le delta à `MovementCatalogueCard` et le noter dans le rapport. L'alignement de ces écrans Figma est à ma charge.

## Livraison

Tests ajustés (pastille de Catégorie, séparateur « • », « Niv. N » sur la photo, absence du Niveau à droite et du point de couleur) ; jamais de test visuel automatique. Rapport de mission dans `.github/orchestration/reports/`, classe de la synchronisation code / documentation, vérifications restant à faire sur iPhone.
