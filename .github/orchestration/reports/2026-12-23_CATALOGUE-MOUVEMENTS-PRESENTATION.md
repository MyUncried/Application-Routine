# Catalogue des mouvements — développement de la nouvelle présentation

- **Mission** : CATALOGUE-MOUVEMENTS-PRESENTATION. Développer dans l'application la présentation dessinée le même jour dans Figma. Demandes verbatim, interprétations et points à clarifier : `_bmad-output/catalogue-mouvements-presentation/spec.md`.
- **Branche et commit de départ** : `claude/zealous-feynman-kv9ge9`, `b40907496`.
- **Périmètre demandé et traité** : zone de recherche, carte de liste et grille du catalogue des Mouvements.

## Modifications

- **Zone de recherche** : recherche avec le nombre de mouvements, filtre, bascule agrandie ; puis « Tous », « Familles », catégories et tri.
- **Carte de liste** : photo de 54, pastille de catégorie en bas à gauche, « Catégorie • zones », niveau bleu, chevron.
- **Grille** : deux colonnes, étiquette de catégorie en bas à gauche de la photo, nom, zones.

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Onglets, bande, piles, filet, déplacement, actions glissées, familles, tri, panneau Filtrer, badge « New », bouton flottant, choix liste / grille mémorisé | Zone de contexte des Mouvements, carte de liste, grille | Domaine, base de données, règles de famille et de filtre, cartes des Formats, Séances, Programmes, Journal |

Contrôle des PRESERVE : hauteur de carte (72) et pas de liste inchangés ; aucun fichier de déplacement, de famille, de domaine ou de base modifié ; leurs tests passent sans adaptation.

## Constats

- La carte compacte sert aussi à la sélection de mouvements pour une séance : elle y change donc, alors que la zone de recherche de cet écran reste l'ancienne.
- « Tous » ne déplie plus les piles, contrairement à l'ancien compteur « mouvements » (décision de Hermann).

## Preuves et tests

- `tsc` sans erreur ; ESLint sans erreur sur les fichiers modifiés.
- Jest, ensemble principal : 301 suites, 3 799 tests, 35 échecs : 33 préexistants et 2 instables. Autres suites : 386 suites, 4 869 tests, les 12 mêmes échecs préexistants. `reference-data` : 125 tests, 0 échec.
- Les 2 instables, dans la Composition : `mouvementsFormats0612` (« Sans par défaut… ») passe rejoué seul ; `CompositionScreen` (« D-442 — a card step… ») a échoué deux fois, puis passé trois fois, dont une avec le fichier entier ; le fichier entier donne alors le même résultat que le code de départ (2 échecs préexistants, 428 réussis). Cause de l'instabilité non recherchée.
- Tests adaptés à la nouvelle présentation : dimensions de la grille, contenu de la carte, zone de recherche des Mouvements. Tests ajoutés : catégories, « Tous », « Familles », chevrons, étiquette, positionnement en grille.

## Hypothèses non démontrées

Interprétations listées au chapitre 13, CE-CAT-CTX-01 : catégories multiples du panneau, résumé du bouton Filtre, « N résultats », place du tri. Rendu et fluidité non vérifiés : aucun navigateur ni contrôle visuel automatique.

## Non corrigé, hors périmètre

Échecs de tests préexistants ; zone de recherche de la sélection de mouvements ; écrans Figma voisins non redessinés ; captures du chapitre 06 non remplacées.

## À vérifier sur iPhone

1. Position de la recherche, des pastilles et du tri sous les onglets ; défilement des catégories.
2. Pile : chevron vers le bas, déploiement, filet, déplacement et actions glissées.
3. Grille : hauteurs égales dans une rangée, feuille et liseré des piles, badge « New ».
4. Création d'un mouvement en grille : la grille se place sur sa carte.
5. Sélection de mouvements pour une séance : case à droite.

## Documentation

Classe B : chapitres 07, 12 et 13, spécification PRE-9 des zones de contexte annotée, spec du lot.

## Fichiers et état Git

Code : `MovementCatalogueContext.tsx`, `CardChevron.tsx`, `movementCatalogueLabels.ts` (nouveaux), `MovementCatalogueList.tsx`, `MovementCatalogueGrid.tsx`, `movementCatalogueCounters.ts`, `useBodyZonesReferential.ts`, `MovementFilterSheet.tsx`, `FilterSheetRoute.tsx`, `filterSheetRelay.ts` (`src/features/activities`) ; `CatalogueScreen.tsx` ; `CatalogueCommands.tsx`, `ListGridToggle.tsx` ; textes français et anglais ; six fichiers de tests. Commit final : celui qui contient ce rapport. Arbre propre après envoi.
