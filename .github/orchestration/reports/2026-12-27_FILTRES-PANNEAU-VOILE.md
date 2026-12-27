# 2026-12-27 — FILTRES-PANNEAU-VOILE

## Objectif

Appliquer, en classe D, les demandes de présentation de Hermann du 27/12/2026 sur le panneau d'un filtre des catalogues :

1. « Catalogue (Séances, Mouvements, Programmes) — panneau d'un filtre ouvert :
   - voile noir 25-30 % sur l'écran derrière le panneau, rangée de filtres exceptée ; un appui sur le voile ferme le panneau ;
   - ombre du panneau plus marquée que celle des cartes ;
   - pastille du filtre ouvert mise en évidence (bleue) tant que son panneau est ouvert.
   Rangée de pastilles : elle ne passe plus sous le bouton rond des filtres (marge à gauche égale à la largeur du bouton, ou rangée qui commence après lui).
   Rien d'autre ne change. Classe D. »
2. « Pointe du panneau (lien vers la pastille du filtre) : même fond que le panneau, avec le même liseré que son bord (la pointe et le panneau forment un seul contour, sans trait à leur jonction), et la même ombre. Placée sous le centre de la pastille du filtre ouvert. »
3. « augmenter l'espace avant et après chaque titre de section de 4px »
4. « Fenêtre des formats : mettre les textes des pastilles en noir, et ajouter un cercle plein de couleur à gauche de chaque texte. »

## Branche et départ

- Branche : `fix/filtres-panneau-voile` (worktree `C:\Dev\KODJO-VOILE`).
- Départ : `origin/integration/fortime-programmes-20261211` à `e00bd66f9`.

## Périmètre demandé / traité

| Demande | Traité |
| --- | --- |
| Voile 25-30 % hors rangée, appui = fermeture (choix gardés) | Oui : noir à 27 %, deux bandes (au-dessus / au-dessous de la rangée), fondu standard `FadePressable` |
| Ombre plus marquée que les cartes | Oui : réglage local (aucun jeton d'ombre plus forte dans `tokens.ts`) |
| Pastille ouverte en bleu | Oui : style « active » existant tant que le menu est ouvert, même sans choix (sans croix) |
| Rangée après le bouton rond | Oui : masque rond retiré, bande à `marginLeft` = 34 + 6 |
| Programmes | Vérifié : le catalogue des Programmes n'a pas de pastilles (`ProgramContext` : statut, recherche, bascule de vue). Rien créé |
| Pointe en un seul contour | Oui (technique ci-dessous) |
| Titres de groupe +4 avant/après | Oui |
| Pastilles de format : texte noir + cercle | Oui, dans le composant commun `FilterChip` |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : logique de filtrage, comptes, ordre des pastilles, croix d'une pastille, bouton rond (plein = tout effacer), fermeture qui valide, menu des spécialités d'une carte de séance (sans voile, fermeture extérieure inchangée), feuilles globales hors couleur des puces de format, chargement des catalogues (travail parallèle), `AnchoredPanel` pour ses autres appelants (zone extérieure par défaut inchangée).
- CHANGE : voile, ombre, pointe, style de la pastille ouverte, départ de la rangée, marges des titres de groupe, puces de format.
- FORBIDDEN : nouveau fondu propre, nouvelle règle métier, Programmes (aucune pastille créée).

Preuve PRESERVE : suites `CatalogueScreen*`, `SessionFilterSheet.e6`, `MovementFilterSheet.b7`, `FilterSheetFrame*`, `AnchoredPanel` vertes sans modification de leurs attentes, hors les deux attentes de couleur du texte des formats (remplacées par la demande 4).

## Analyse historique

- `ba9d66cfd` introduit pastilles, menus ancrés (sans voile, pointe en image blanche sans liseré, ombre 0/8/12 à 16 %) et le masque rond sous le bouton.
- `6c72be4ca` : titre du menu centré et au pluriel.
- `e1238ea1c` : texte des puces Format à la couleur du format dans les feuilles.
- Aucun défaut ni régression : ce sont des évolutions de présentation.

## Techniques et valeurs

- Voile : `DimensionMenu` reçoit `filterRowVeil` (pastilles de la rangée seulement). `AnchoredPanel` accepte une zone extérieure fournie (`outside`) ; le menu y pose deux `FadePressable` `rgba(0, 0, 0, 0.27)` : de 0 au haut de la bande de la rangée, puis du bas de la bande au bas de l'écran. Bande = zone tactile de 44 centrée sur la pastille touchée. testID : `…-outside` (haut), `…-outside-below` (bas).
- Appui sur une pastille, menu ouvert : la rangée n'est plus couverte. La logique existante `openPill` s'applique alors : la même pastille ferme son menu (choix gardés), une autre pastille ouvre directement le sien. Auparavant la zone extérieure transparente couvrait aussi la rangée : sur iPhone, un appui sur une pastille fermait seulement le menu.
- Ombre : `0px 12px 24px rgba(10, 20, 79, 0.28)` (avant `0px 8px 12px rgba(10, 20, 79, 0.16)`) ; cartes : `0 / 2 / 10`, `#1A1A26` à 8 %.
- Pointe : deux carrés tournés de 45° (diagonale 16, apex à 8 au-dessus du panneau). Le premier, sous le panneau, porte la même ombre (sa part intérieure est cachée par le panneau). Le second, posé sur le panneau, est blanc, avec un liseré `cardsBorder` de 1 sur ses côtés haut et gauche, qui deviennent les deux côtés de la pointe ; il recouvre le bord du panneau à la jonction : un seul contour, sans trait. J'ai écarté le tracé SVG parce que je n'ai pas pu vérifier qu'une ombre portée SVG (filtres de `react-native-svg`) rend bien sur iOS. Les deux carrés gardent le `boxShadow` déjà utilisé par le panneau. L'abscisse est toujours le centre de la pastille (`pageX - locationX` + largeur mesurée), bornée aux coins du panneau comme avant. Elle suit le défilement de la rangée menu ouvert (`onScrollPills`, décalage depuis l'ouverture). L'image `assets/icons/filtre-menu-pointe.svg` n'est plus utilisée (fichier laissé).
- Rangée : `pillsFrame` `marginLeft: 40` (34 + 6), `marginRight: -16` ; plus de `paddingLeft` ni de masque. La propriété `maskColor` est retirée.
- Titres de groupe (`groupTitle`) : `marginTop: 4`, `marginBottom: 4`. Au-dessus : 8 → 12 (16 sous le titre du panneau : 12 → 16). En dessous : 6 → 10. Titre du panneau et feuilles globales inchangés.
- Puces de format (`FilterChip` `labelColor`) : texte `textPrimary` (sélectionné : style sélectionné existant), cercle plein de la couleur du format, 12 et écart 8, comme le point du filtre par routine (`dotColor`). Puce à 0 : opacité 0,4 de toute la puce, cercle compris. S'applique au menu Format et à la section Format des feuilles Séances, Journal et Planification.

## Classe et documentation

Classe D (Hermann). Aucun patch, aucune ligne au cahier. La formulation du DSF « Filtres des catalogues en pastilles » § 3, « pas de voile », ainsi que le texte coloré du format (D-723 § 3), sont dépassés par ces demandes. Les commentaires de code sont annotés `[… — remplacé]`.

## Tests

- `npx jest --maxWorkers=2 src/features/sessions/__tests__/CatalogueScreen src/features/sessions/__tests__/SessionFilterSheet` : 7 suites, 76 tests, PASS. Après correction du dernier test : `CatalogueScreen.cat1`, 12/12.
- `npx jest --maxWorkers=2 AnchoredPanel FilterSheetFrame MovementFilterSheet SessionFilterSheet` : 6 suites, 28 tests, PASS.
- Nouveaux tests (`CatalogueScreen.cat1`) :
  - voile à 27 % hors bande, et appui qui ferme en gardant le choix ;
  - deux ombres à 0/12/24 ;
  - rangée touchable : une autre pastille ouvre son menu, la même le ferme ;
  - pastille ouverte en bleu sans choix ;
  - pointe au centre de la pastille (mesures simulées), qui suit un défilement de 30 ;
  - rangée à `marginLeft` 40 sans masque ;
  - marges des titres de groupe.
- Format : texte noir et cercle dans le menu (`cat1`) et dans la feuille (`SessionFilterSheet.e6`) ; puce à 0 à opacité 0,4.
- `npx tsc --noEmit -p .` : OK. ESLint sur les fichiers modifiés : aucune erreur.
- `rc.js` : les composants des quatre fichiers sont compilés. Un KO existait déjà sur la base (`FilterSheetPrimitives@62`, règle ESLint désactivée).

## À vérifier sur iPhone

- Le voile couvre l'en-tête et la liste mais pas la rangée. La barre de navigation flottante, rendue par le layout des onglets, peut rester hors du voile.
- La pointe et le panneau forment un seul contour, sans trait ni crénelage à la jonction. L'ombre de la pointe ne se voit pas dans le panneau.
- Un défilement de la rangée, menu ouvert, déplace la pointe.
- Un appui sur une autre pastille ouvre son menu directement.
- Les cercles des formats sont bien lisibles, et les puces à 0 sont grisées.

## À clarifier

- Menu des spécialités d'une carte de séance : ce n'est pas un panneau de filtre, donc il n'a pas de voile et la pastille de la carte n'est pas mise en évidence. Il reçoit toutefois l'ombre, la pointe et les marges des titres, communes au composant.

## Fichiers modifiés

- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/activities/AnchoredPanel.tsx`
- `src/features/activities/FilterSheetPrimitives.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/SessionFilterSheet.tsx` (commentaire)
- `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx`
- `src/features/sessions/__tests__/SessionFilterSheet.e6.test.tsx`
- ce rapport
