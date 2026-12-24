# DSF — Programmes actifs en carrousel (24/12/2026)

Écran Figma : « PROG 7g Programmes actifs — Carrousel des programmes en cours » (`15825:29106`, page « Prototype MVP »). Demande de Hermann du 24/12/2026, sur une maquette de référence. Décision : [D-721](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md). **Vue supplémentaire du même écran** (onglet Programmes) : la vue en liste du catalogue (PROG 7, 7f) est conservée telle quelle, avec ses actions glissées.

## 1. Écran

- Onglets Mouvements · Séances · Programmes (Programmes sélectionné), bouton flottant « Créer » et navigation du catalogue conservés.
- Ligne « Actifs (N) » à gauche (20, Semi Bold), pastille « Terminés (N) › » à droite. Ni recherche, ni filtre, ni tri : peu de programmes actifs. [24/12/2026, recette de Hermann : remplacé par la zone de contexte de la liste, commune aux deux vues.]
- Carrousel horizontal, une carte par programme actif : cartes de 354 aux marges de 16, écart de 12, la carte suivante dépasse à droite. Pagination par points sous la carte (le point du programme affiché est allongé).
- Carte (hauteur 520 à 540 selon le contenu, au-dessus du bouton flottant), de haut en bas :
  1. **Photo** du format (170 de haut) [24/12/2026, Hermann : la photo prend la hauteur que laissent les autres blocs, 110 au moins ; pastille « Semaine x sur y » en bas à gauche, type de programme en blanc dessous] : pastille de statut (En cours, À venir) en haut à gauche, symbole du suivi de la douleur en haut à droite [retiré le 24/12/2026, Hermann], trait de progression en bas (séances faites / prévues, programme en cours seulement).
  2. **Nom** (20, Semi Bold) puis « dates · durée · Semaine N sur M » (13, gris). [24/12/2026, Hermann : « dates · 13 sem. » ; la semaine passe en pastille sur la photo.]
  3. **Frise des phases** sur toute la largeur : noms en petites majuscules au-dessus des bandes, durée « 4S » dans chaque bande, repère d'aujourd'hui sous la bande en cours.
  4. **Cadre « Tableau de bord & suivi ›** (§2).
  5. **Prochaine séance** : ligne 1 « Prochaine séance · demain à 8h00 » (petit, gris), ligne 2 le nom de la séance (13, Semi Bold). [24/12/2026, Hermann : bloc toujours présent ; sans séance, « Aucune séance planifiée ».] Chevron à droite.
  6. **Bouton** « Gérer le plan et les phases › » (contour bleu, 40 de haut).
- Espacements : photo → nom 20 ; [24/12/2026, Hermann : 8] entre les blocs 12 à 16 ; marge intérieure de la carte 16.

## 2. Cadre « Tableau de bord & suivi »

Une rangée de deux blocs de même hauteur (42), séparés par un trait vertical.

- **Gauche — séances** : anneau d'avancement (séances faites / séances prévues, pas une ligne : la frise des phases en est déjà une), puis « 9 / 39 séances » et « 23 % réalisé ».
- **Droite — douleur** : « Douleur : 2/10 » suivi d'une pastille d'évolution (« -3 pts » : dernière mesure moins la première colonne affichée ; verte si la douleur baisse, rouge si elle monte, grise si stable) ; dessous, une colonne par séance récente (8 au plus, la plus ancienne à gauche, hauteur croissante avec la valeur), chacune de la couleur de la valeur sur l'échelle de douleur (0 vert #2EA85C → 10 rouge #DB332E). L'évolution n'est écrite qu'une fois (pastille).
- **Douleur non suivie** : le bloc de droite devient « Ressenti » (cinq niveaux, D-579) avec la même présentation en colonnes, une par séance, chacune de la couleur du ressenti choisi. Couleurs et libellé de la pastille : proposition au §3, à valider.
- Programme non commencé : anneau vide, « 0 / N séances », pas de colonnes. [24/12/2026, Hermann : mêmes blocs qu'un programme commencé ; colonnes grises, « Semaine 0 sur N ».]

## 3. Reste à valider ou à décider

- **Ressenti** : cinq niveaux (Très mal, Mal, Neutre, Bien, Très bien) sans couleur dans le fichier Figma. Proposition : Très bien = vert #2EA85C, Bien = #80B74B, Neutre = #FACC33, Mal = #E87030, Très mal = #DB332E (cinq valeurs de l'échelle de douleur). Écran Figma du ressenti non dessiné.
- **Accès au carrousel** : le carrousel est une seconde vue de l'onglet Programmes, à côté de la liste ; la bascule se fait par un contrôle segmenté visible à deux options « Liste | Carrousel » (option sélectionnée à droite, pas de geste caché), présent dans les deux vues ; dessiné dans Figma (78 × 32, icône liste et icône carrousel) : sur la ligne « Actifs (N) » du carrousel, à gauche de « Terminés (N) › » (PROG 7g, carrousel sélectionné à droite) ; dans la liste, à droite des pastilles Actifs · À venir · Terminés (PROG 7f, liste sélectionnée à droite, l'ordre des deux options s'inverse donc d'une vue à l'autre). Dessiné sur PROG 7f et 7g seulement. « Terminés (N) › » ouvre la liste filtrée sur Terminés.
- **Chevron du tableau de bord** : le tableau de bord est reporté après le MVP ; le cadre n'ouvre rien tant qu'il n'existe pas.
- Contenus des deuxièmes cartes (textes « Prochaine séance », données de douleur) : exemples de la maquette.
