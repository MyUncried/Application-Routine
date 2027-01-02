# Fenêtres de filtre des catalogues Mouvements et Séances — D-734

Lot du 02/01/2027, classe B. Ligne d'intégration `integration/fortime-programmes-20261211`.

## Décision de Hermann (texte verbatim)

« Fenêtres de filtre des catalogues Mouvements et Séances (Hermann, 02/01/2027, D-734 ; Figma « Mouvement — Catalogue — Filtre actif — Menu Matériel en bandes illustrées (proposition) »). Classe B.
1. Titre en question, 17 Semi Bold : Matériel « Avec quoi t'entraînes-tu ? » ; Zones « Que veux-tu travailler ? » ; Catégorie « Quel type de séance ? » (catalogue Mouvements : « Quel type de mouvement ? ») ; Spécialité « Vers quoi veux-tu progresser ? ». Remplace le titre reprenant le nom de la pastille.
2. « Effacer » (14 Medium, bleu #0508E5), aligné à droite sur le titre, visible seulement si un choix est fait dans ce filtre ; efface les choix de ce filtre uniquement. Pas de croix : toucher en dehors ferme (inchangé).
3. Filtres dont les valeurs sont regroupées (Matériel, Spécialité) : une bande par famille — cadre arrondi 12, fond #F4F5F8, 8 entre les bandes ; image 48 × 48 (coins 10) à gauche ; nom de la famille 15 Semi Bold ; 2e ligne 12 : sans choix, valeurs de la famille en gris #566173 séparées par « · », tronquées ; avec choix, valeurs choisies en bleu (Medium) ; chevron à droite. Toucher la bande la déplie : fond #EEF0FF, chevron vers le haut, pastilles existantes dessous (composant inchangé). Une seule bande dépliée à la fois. À l'ouverture : bande contenant un choix dépliée, sinon la première.
   - Images Matériel : exporter depuis Figma les rectangles 16528:31762 (Sans matériel & Supports), 16528:31768 (Poids libres), 16528:31774 (Élastiques & Suspension), 16528:31780 (Petit matériel & Cardio).
   - Spécialité : carré 48 de la couleur de fond de la famille (D-732 : Force #E6ECF5, Conditionnement #FCE8E6, Santé #E3F2EA, Sports #F6EEDC).
4. Filtres sans familles : mêmes titre, « Effacer » et bouton ; pastilles sans bande.
5. Remplacer « N mouvements/séances correspondant(e)s » par un bouton pleine largeur, fond #0508E5, 15 Semi Bold blanc, coins 22, hauteur 44 : « Voir les N mouvements » / « Voir les N séances », mis à jour à chaque choix ; il ferme la fenêtre.
PRESERVE : valeurs, comptes, règles de filtrage, composant des pastilles, pastilles grisées à 0.
Recette iPhone : ouvrir Matériel sans choix → 1re bande dépliée ; avec un choix → sa bande dépliée ; « Effacer » vide ce filtre ; le bouton ferme et affiche les résultats.
Pas de test de migration, pas de contrôle du rendu. »

Règle complémentaire de Hermann (02/01/2027, transmise par la session de coordination) : ne proposer aucun rendu qui s'écarte de Figma ou du format existant sans le signaler ; suivre strictement les mesures de la maquette.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : valeurs et familles des référentiels (`EQUIPMENT_GROUPS`, `SPECIALTY_GROUPS`, zones, catégories), comptes par option (`movementOptionCounts`, `sessionOptionCounts`), règles de filtrage (`toggledSelection`, `withMovementDimension`, `withSessionDimension`), composant des pastilles (`FilterChip compact`, `DimensionOptionGroups`), pastilles à 0 grisées ; fermeture par appui à l'extérieur ; voile, pointe et placement de la fenêtre ; ligne « Uniquement ces formats » (D-731). Fenêtres de l'onglet Routines, de l'Agenda/Historique et menu des spécialités d'une carte de séance : inchangés (mêmes props qu'avant).
- CHANGE : titre, « Effacer », bandes, bouton de résultat des fenêtres des pastilles des catalogues Mouvements et Séances.
- FORBIDDEN : toute autre fenêtre, la feuille des filtres globaux (bouton rond), les pastilles de la rangée.

## Mesures reprises de Figma (`16528:31617`, fenêtre 370 × 489)

- Marges latérales 12 ; titre à 16 du haut ; « Effacer » aligné à droite sur le titre ; bandes à 14 sous le titre ; 8 entre les bandes.
- Bande repliée 346 × 64 : marge 8, image 48 (coins 10), texte à 10 de l'image (nom 15 Semi Bold #1D222B, résumé 12 à 3 sous le nom, 246 de large), chevron 14 à 8 du résumé et 12 du bord droit.
- Bande dépliée (`16528:31767`) : puces à 9 sous l'en-tête, 8 entre deux puces, 14 entre deux lignes, 11 sous la dernière ligne.
- Bouton `16528:31651` : 346 × 44, coins 22, 14 sous la dernière bande, 14 au-dessus du bas.

## Doc-sync (classe B)

- Registre (chapitre 07) : D-734 déjà inscrite sur `docs/programmes-paliers-reconciliation-20261210` par l'autre session. Formulation contraire trouvée dans D-731 (« puis le total « N séances correspondantes » ») : annotation datée préparée dans `integration-documentaire-registre.patch`, **préparé, non appliqué** (`git apply --check` sur index temporaire : OK).
- Contrats d'écran (chapitre 13) et chapitre 06 de la branche d'intégration : aucune formulation des fenêtres de pastilles ; rien à modifier.

## Points à clarifier (non bloquants)

1. Familles gestuelles (Mouvements) et Format (Séances) n'ont pas de question dans la décision : elles gardent leur titre d'avant (« Familles gestuelles », « Formats »), dans le nouveau style (17 Semi Bold, à gauche).
2. Libellé du bouton pour 0 ou 1 résultat : « Voir 1 séance », « Voir 0 mouvement » (la décision ne donne que la forme plurielle).
3. Noms des familles : ceux du référentiel (« Poids libres & Charges ») et non ceux de la maquette (« Poids libres »), selon PRESERVE valeurs.
4. Matériels créés par l'utilisateur (famille sans titre) : puces sans bande, sous les bandes, comme avant.
