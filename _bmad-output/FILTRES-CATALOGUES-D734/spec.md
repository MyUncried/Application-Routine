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

## Compléments du 02/01/2027 (Hermann) — classe B

Décision de Hermann, verbatim :

« Compléments D-734 (Hermann, 02/01/2027). Classe B.
1. Spécialités en 5 familles (SPECIALTY_GROUPS) :
   - « Sports d'endurance & plein air » : Course à pied / Trail, Cyclisme, Natation, Glisse.
   - « Sports d'opposition » : Sports collectifs, Sports de combat, Sports de raquette.
   - Remplace « Sports spécifiques ». « Natation / Glisse » est séparée en « Natation » et « Glisse » (ski, snowboard, surf). Séances portant « Natation / Glisse » : les rattacher à « Natation ».
   - Couleurs (D-732) : Endurance & plein air reprend celle de Sports (#F6EEDC / #7A5A1E) ; Opposition #EFE8F6 / #5B3C86. Images des bandes (Figma) : 16543:31827 (Endurance & plein air), 16543:31833 (Opposition).
2. Titres : Famille gestuelle « Quels mouvements veux-tu faire ? » ; Format « Quel format te tente ? ».
3. Bouton au singulier et à zéro : « Voir 1 séance », « Voir 0 mouvement » (ok).
4. Grande fenêtre Filtres (bouton rond), Figma « Mouvement — Catalogue — Filtres — Fenêtre alignée, bandes illustrées (proposition) » :
   - titre « Que cherches-tu ? » ; croix à gauche inchangée ; la coche est remplacée par « Effacer tout » (14 Medium, bleu), qui efface tous les filtres ;
   - Statut, Niveaux, Utilisation, Catégories : inchangés (pastilles sous leur titre) ;
   - Zones corporelles, Spécialité, Matériel : bandes illustrées comme dans leurs fenêtres, toutes repliées à l'ouverture, une seule dépliée à la fois dans toute la fenêtre ; une bande qui contient un choix l'affiche en bleu sur sa 2e ligne ;
   - pied : bouton « Voir les N mouvements / séances » (même style que les fenêtres de pastille), qui remplace « N … correspondants » et « Réinitialiser » et ferme la fenêtre.
Pas de test de migration, pas de contrôle du rendu. »

### Réalisation

- Référentiel (`dimensionReferentials.ts`) : 19 spécialités en 5 familles (`endurance`, `opposition` à la place de `sports`) ; `natation` et `glisse` à la place de `natation-glisse`. Couleurs D-732 (`specialtyFamilyColors.ts`) : `endurance` #F6EEDC / #7A5A1E, `opposition` #EFE8F6 / #5B3C86. Ces familles valent partout où `SPECIALTY_GROUPS` sert (fenêtre et feuille des catalogues, fiche Mouvement, filtre par routine de l'Agenda) : le référentiel est unique.
- Rattachement « Natation / Glisse » → « Natation » (choix technique) : **à la lecture**, sans migration ni réécriture (`canonicalSpecialtyId`) — liens `movement_specialties`, spécialités figées des séances (`sessions.specialty_ids_json`), libellé importé « Natation / Glisse », couleur, rang et libellé d'un identifiant ancien. Un nouvel enregistrement écrit `natation`. Raison : pas de version de schéma à réserver alors qu'une autre session pousse sur la ligne d'intégration ; aucune donnée perdue.
- Titres (§ 2) : `questions.gesturalFamilies`, `questions.formats` (fr/en).
- Bouton au singulier (§ 3) : déjà conforme (`countLabel`, « Voir {count} … » pour 0 et 1).
- Grande fenêtre (§ 4) : feuille du bouton rond des catalogues Mouvements et Séances seulement (`aligned`, posé par `CatalogueScreen`) ; onglet Routines, Journal, Format et sélection de la Planification : feuille d'avant. « Effacer tout » vide le brouillon (comme l'ancien « Réinitialiser », Statut compris) ; la fenêtre reste ouverte et le bouton se met à jour ; « Voir les N » applique et ferme ; ✕ ferme sans appliquer. Bandes : composant des fenêtres de pastille (`DimensionBandGroups`), bande dépliée tenue par la fenêtre (une seule pour toutes les sections, aucune à l'ouverture), en fondu (règle des mouvements). Titres des sections à bandes : ceux d'avant, sans chevron (maquette). Format (Séances) : non cité, inchangé.
- Images : Spécialité — les 5 familles prennent l'image de leur bande (`16538:31830`, `16538:31845`, `16538:31851`, `16543:31827`, `16543:31833`, maquette « Menu Spécialité en bandes illustrées »). Zones — `16544:32626`, `16544:32634`, `16544:32642` (grande fenêtre ; Bas du corps hors du cadre visible de la maquette : image source recadrée en 144 × 144).

### Interprétations et écarts (confirmés par Hermann le 02/01/2027 : « garde les images », « garde les bandes », « oui » pour le point 4)

1. Spécialité : la décision ne cite que les images des deux nouvelles familles ; les trois autres passent aussi du carré de couleur à leur image Figma, pour que la fenêtre Spécialité et la grande fenêtre (« comme dans leurs fenêtres ») soient identiques. [Carré de couleur D-732 — remplacé le 02/01/2027.]
2. Zones : la fenêtre de la pastille Zones n'avait pas de bandes, alors que D-734 au registre les prévoit (« Valeurs regroupées en familles (Matériel, Spécialité, Zones corporelles) ») : mise en conformité (classe A), avec les images de la grande fenêtre.
3. Noms des familles : ceux du référentiel (« Poids libres & Charges », « Chaise / Banc / Mur ») et non ceux de la maquette (« Poids libres », « Mur / Banc »).
4. « Effacer tout » n'applique rien tant que « Voir les N » n'est pas touché (✕ garde les filtres d'avant).

### PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : règles de filtrage, comptes, composant des pastilles et des bandes, Statut / Niveaux / Utilisation / Catégories de la grande fenêtre (sections repliables d'avant), section Format des Séances, feuilles de l'onglet Routines, de l'Agenda, de l'Historique, du Format et de la sélection de la Planification.
- CHANGE : référentiel des spécialités, couleurs D-732, titres Famille gestuelle et Format, grande fenêtre des catalogues, bandes Zones et images Spécialité.
- FORBIDDEN : schéma de base, autres écrans.

### Doc-sync (classe B)

- Registre (chapitre 07, branche `docs/programmes-paliers-reconciliation-20261210`) : compléments déjà inscrits sous D-734 par l'autre session. Patch `integration-documentaire-registre-complements.patch` — **préparé, non appliqué** (`git apply --check` sur index temporaire : OK) : table D-732 (5 familles, « Sports spécifiques » annotée remplacée), liste des images de D-734 (« Sports spécifiques » annotée), rattachement « Natation / Glisse » → « Natation » ajouté aux compléments.
