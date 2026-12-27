# Prompt Claude Code — Filtres des catalogues en pastilles et carte de séance (27/12/2026)

À copier-coller. Base : branche `feat/composition-formats-rail-20261221` (vérifier le code réel, pas une branche périmée).

```
Filtres des catalogues en pastilles de dimension et carte de séance révisée. Figma (page « Prototype MVP ») : Mouvements « Piles » `10266:20575`, « Filtre actif » `10465:23141`, menus `15972:29645` `15958:29321` `15972:29886` `15973:29807` `15973:30049` ; Séances « Filtre actif Archivé — Cartes révisées » `15988:29849`, « … — Spécialités d’une séance » `15991:29923`, composant carte `15797:31248`, carte repliée `13168:28159`. Specs : docs/DSF-FILTRES-CATALOGUES-PASTILLES-2026-12-27.md et docs/DSF-CARTE-SEANCE-CATALOGUE-REVISION-2026-12-27.md (D-722, D-723).

PRINCIPE : la logique de filtrage existe déjà. Tu la vérifies, tu la réutilises, tu la complètes ; tu ne la réécris pas et tu ne crées rien en parallèle.

Étape 0, avant tout code : lis le code réel et donne-moi en dix lignes ce qui existe et ce qui manque, en séparant le vérifié du supposé. Points à vérifier : domain/catalogue/catalogueFilters.ts (axes specialties, gesturalFamilies, sheetClassification, classificationFilterOptions, movementsWithValue) ; la feuille globale des Mouvements (Statut, Niveaux, Utilisation, Catégories, Zones) et FilterCommand ; sessionCatalogueFilters.ts (SessionCatalogueFilters, matchesSessionFilters, statut, catégories, zones, étiquettes, format) ; sessionCatalogueProjection ; CatalogueContextZone et CatalogueCommands ; SessionCard ; les référentiels réels (spécialités, matériel, familles gestuelles). Si un élément de la spec manque ou contredit le code, tu me le signales avant de coder. Puis enchaîne sans attendre, sauf contradiction.

Logique à développer (en étendant l'existant) :
1. OU dans une dimension, ET entre dimensions, sans contrôle ET/OU.
2. Dimensions Mouvements : Catégorie, Zones, Famille gestuelle (seulement si une zone est choisie ; une zone retirée retire ses familles), Spécialité, Matériel. Dimensions Séances : Spécialité, Catégorie, Zones, Format, Matériel. Le Statut (Actives / Archivées) reste dans la feuille globale, qui n'est pas modifiée.
3. Chiffre d'une puce d'option = résultat si on l'ajoute, autres dimensions appliquées (mouvements ou séances selon le catalogue) ; puce à 0 grisée et non sélectionnable, décochable si déjà choisie ; compteur du bas et placeholder de recherche = total de la liste après toutes les combinaisons.
4. Effacement : croix de la pastille = cette dimension ; bouton rond = tous les filtres ; « Effacer (N) » du menu = sa dimension.
5. Spécialités d'une séance : calculées à la lecture (présentes dans au moins la moitié des mouvements, trois au plus) ; principale = la plus représentée, à égalité l'ordre de la classification, si figées la première ; modification manuelle = valeur figée stockée ; « Recalculer » ou sélection vidée = retour au calcul. Le filtre Spécialité des Séances et la pastille de la carte s'appuient sur ce calcul.
6. Référentiels alignés sur la spec : 18 spécialités en 4 familles, 14 matériels en 4 familles, formats Tabata / EMOM / AMRAP / Pour le temps / Libre.

Écrans impactés (reprendre la présentation, composants communs, pas de variante par écran) :
- Zone de contexte commune : Mouvements = ligne 1 recherche « Rechercher (N mouvements)… » + tri 34 + bascule Liste | Grille 78 × 34 ; Séances = recherche « Rechercher (N séances)… » + tri. Ligne 2 : bouton rond (plein dès qu'un filtre est actif) puis pastilles à défilement passant derrière lui ; pastille active = première option + « +N » et croix dans sa zone tactile de 34. Retirer « Tous », « Familles », « Toutes (N) », « Actif étendu » et la rangée d'étiquettes.
- Menus ancrés (pas une modale, pas de « OK », un appui à l'extérieur valide) : titre, groupes en petites majuscules, puces « Nom · N », pied « N mouvements / séances correspondantes » + « Effacer (N) » avec le symbole Réinitialiser existant. Menu Format : liste à plat des cinq formats, texte de la couleur du format. Menu des spécialités d'une séance : sans chiffres, « Recalculer » seulement si figées.
- Écrans touchés : catalogue des Mouvements (liste, piles, pile déployée, actions glissées, grille, 2 colonnes, archivés) ; catalogue des Séances (liste, actions glissées, archivées, état vide, séance déployée) ; modale « Planifier une séance » pour la carte.
- SessionCard et carte repliée (delta visuel, comportements inchangés) : photos 64 ; noms de mouvements 12 / 16 gris ; ligne du bas « Zones • matériel » ; durée déplacée dans le bouton Démarrer existant prolongé à gauche d'une capsule (horloge au trait fin gris + durée Semi Bold 12 noire) ; étiquettes de format sur les photos de la couleur du format (Tabata, EMOM ; AMRAP, Pour le temps, Libre assombries de 28 %, opacité 0,88, texte blanc) ; pastille de spécialité en haut à droite du nom (« +N » si plusieurs, nom sur deux lignes si besoin, appui = menu) ; marges 12 haut / 8 bas ; sur la carte repliée de 72 pt la durée quitte la ligne 2.

Ne pas faire : modifier la feuille de filtres globaux ; bascule ET/OU ; changer la fiche de mouvement, le tri, les niveaux, la mosaïque ou le glissé des cartes ; inventer une règle (ce qui manque, tu me le signales).

Tests ciblés : combinaison OU/ET, chiffres des puces, puces à 0, effacement (croix, bouton rond, pied de menu), famille gestuelle dépendante des zones, calcul et gel des spécialités d'une séance, filtre Format. Rapport de mission dans .github/orchestration/reports/. Je valide sur iPhone.
```
