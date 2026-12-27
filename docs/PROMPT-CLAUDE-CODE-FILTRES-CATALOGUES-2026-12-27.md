# Prompt Claude Code — Filtres des catalogues en pastilles (27/12/2026)

À copier-coller. Base : branche `feat/composition-formats-rail-20261221` (vérifier le code réel avant de commencer).

```
Filtres du catalogue des Mouvements en pastilles de dimension (Figma « Mouvement — Catalogue — Piles » `10266:20575` et « Filtre actif » `10465:23141`, menus `15972:29645`, `15958:29321`, `15972:29886`, `15973:29807`, `15973:30049` ; spec docs/DSF-FILTRES-CATALOGUES-PASTILLES-2026-12-27.md, D-722). Lis la spec et les écrans, vérifie le code réel, puis applique ce delta.

Déjà développé, à réutiliser : domain/catalogue/catalogueFilters.ts (axes specialties et gesturalFamilies, sheetClassification, libellés des référentiels), MovementCatalogueFilters et la feuille « catalogue-filters » (Statut, Niveaux, Utilisation, Catégories, Zones), FilterCommand, SessionCatalogueFilters, importedMovements.

À faire :
1. Catalogue des Mouvements, ligne 1 : recherche (placeholder « Rechercher (N mouvements)… »), tri 34 × 34, bascule Liste | Grille 78 × 34. Ligne 2 : bouton rond du filtre global (plein dès qu'un filtre est actif, un appui efface tout) puis pastilles à défilement horizontal passant derrière lui : Catégorie, Zones, Famille gestuelle (seulement si une zone est choisie), Spécialité, Matériel. Retirer « Tous » et « Familles ».
2. Pastille active : première option + « +N », croix d'effacement de la dimension dans sa propre zone tactile (34 de large, trait séparateur).
3. Menu de pastille ancré (pas une modale, pas de « OK », un appui à l'extérieur valide) : titre, groupes en petites majuscules, puces « Nom · N », pied : « N mouvements correspondants » à gauche, « Effacer (N) » à droite avec le symbole « Réinitialiser » existant si sélection. Contenus : Catégories existantes + « Créer une catégorie » ; Zones en 3 familles ; Familles gestuelles groupées par zone choisie ; Spécialités et Matériel groupés par famille. Groupes et libellés viennent des référentiels du catalogue (champ `kind` si présent) ; vérifie ce que contiennent les référentiels réels et aligne-les sur la spec (18 spécialités en 4 familles, 14 matériels en 4 familles).
4. Combinaison : OU dans une dimension, ET entre dimensions, sans contrôle ET/OU. Chiffre d'une puce = résultat si on l'ajoute, autres dimensions appliquées ; puce à 0 grisée et non sélectionnable (décochable si déjà choisie) ; compteur du bas = total de la liste. Une zone retirée retire ses familles gestuelles du filtre.
5. Spécialités d'une séance : calculées à la lecture, celles présentes dans au moins la moitié des mouvements, trois au plus, sans saisie. Le filtre Spécialité du catalogue des Séances s'appuie sur ce calcul. La modification manuelle (valeur figée, « Recalculer ») n'est pas dessinée : ne l'implémente pas.

Ne pas faire : la feuille de filtres globaux existante reste telle quelle (accès quand des filtres sont actifs non tranché) ; pas de bascule ET/OU ; pas de changement de la fiche de mouvement, du tri, des familles de niveaux ni du catalogue des Séances au-delà de la pastille Spécialité. Aucune nouvelle règle : ce qui manque dans la spec, tu me le signales.

Tests ciblés (combinaison OU/ET, chiffres des puces, puces à 0, effacement par croix et par bouton rond, famille gestuelle dépendante des zones, calcul des spécialités d'une séance). Je valide sur iPhone.
```
