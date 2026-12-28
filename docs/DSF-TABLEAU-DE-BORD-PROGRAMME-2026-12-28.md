# DSF — Tableau de bord d'un programme (28/12/2026)

Décisions de Hermann du 27 et du 28/12/2026 (D-722, registre, chapitre 07 ; séances manquées : D-721). Écran Figma : « Programme · Suivi — Programme (proposition) » (page « Prototype MVP »). Il remplace, pour l'indicateur Programme, l'écran « Programme · Suivi — Programme ».

Principe : le tableau de bord ne montre que des mesures de séances exécutées, comparées, quand c'est utile, aux séances prévues. Aucune estimation.

## 1. Définitions

- **Séance réalisée** : terminée, partielle ou abandonnée (D-717, définition unique).
- **Séances prévues (N)** : séances prévues par les routines actuellement rattachées au programme, sur toute sa période, chacune une fois (D-717).
- **Séance manquée** : séance d'un créneau passé, non réalisée, dont le délai de rattrapage est écoulé (D-540), et qui n'a pas été remplacée par une séance replanifiée réalisée (D-721). Une séance encore rattrapable n'est pas manquée.
- **Catégories, zones, spécialités d'une séance** : celles de ses mouvements. Une séance compte dans chacune ; les totaux par catégorie ou par zone ne s'additionnent donc pas.
- **Semaine** : semaine du programme (S1 = semaine de son début), du lundi au dimanche.

## 2. Haut de l'écran

- **Titre** « Tableau de bord », bouton retour sans halo blanc.
- **Fond** : dégradé linéaire vertical, de `#EFE8FF` (couleur de contexte des Programmes) tout en haut, derrière la barre d'état et l'en-tête, à `#F4F5F8` (fond de KODJO) à 37 % de la hauteur de l'écran, puis `#F4F5F8` uni. Pas de bandeau de contexte coupé net ; l'en-tête est transparent.
- **Ligne du programme** (cadre blanc, figé avec les tuiles lors du défilement) : nom (18 Semi Bold) suivi d'un chevron ⌄, pastille « S7 / 12 · Phase 2/3 » sur la ligne suivante [28/12/2026, conforme au développement] ; un appui ouvre le menu déroulant natif iOS des programmes en cours (pas de modale) et affiche le tableau de bord du programme choisi. Pastille sans « Phase » pour un programme sans phases.
- **Rangée des quatre tuiles** (figée avec la ligne du programme) ; cet écran est celui de la tuile Programme (sélectionnée). Règles de Hermann du 28/12/2026 :
  - **Programme** : réalisées ÷ N, « 17 / 32 ».
  - **Adhérence** : réalisées ÷ (réalisées + manquées) ; une séance encore rattrapable ne compte ni au numérateur ni au dénominateur.
  - **Complètes** : terminées ÷ réalisées (partielles et abandonnées non complètes).
  - **Douleur** (si le suivi de la douleur est actif, D-551) : moyenne des 8 derniers relevés de douleur avant la séance, « 2,4 / 10 » ; flèche : écart, en points, entre la moyenne des 4 derniers et celle des 4 précédents, ↓ vert si la douleur baisse, ↑ orange si elle monte ; pas de flèche s'il y a moins de 2 relevés de chaque côté ; sans relevé, « — / 10 » sans texte dessous.
  - **Ressenti** (à la place de Douleur si le suivi de la douleur est inactif) : moyenne du ressenti des 8 dernières séances réalisées et notées, exprimée par le libellé le plus proche (Très bien … Très mal) ; flèche : moyenne des 4 dernières comparée à celle des 4 précédentes, ↑ vert en hausse, ↓ gris en baisse ; mêmes seuils ; sans ressenti, « — » sans texte dessous.
  - Les 8 séances (ou relevés) sont les colonnes de la carte du programme dans le carrousel (D-717), qui affiche la même moyenne ; la flèche compare la moitié droite des colonnes à la moitié gauche.
  [Remplacé le 28/12/2026 : moyennes de la semaine en cours pour Douleur et Ressenti — les deux écrans ne mesuraient pas la même chose.]

## 3. Synthèse (carte sans titre)

- Deux tuiles : **durée cumulée** et **distance cumulée** des séances réalisées (valeurs 16 Semi Bold, libellés 10 Medium). La tuile distance est masquée si le programme n'a aucune distance mesurée ; la tuile durée prend alors toute la largeur.
- Dans chaque tuile :
  - **mini-histogramme** à droite de la valeur et de son libellé, aligné en haut (pas en dessous) [précisé le 28/12/2026, Hermann] des semaines, de S1 à la semaine en cours (12 dernières au plus), semaine en cours en bleu KODJO, autres en bleu pâle ;
  - **ligne « cette semaine »** : valeur réalisée depuis lundi, puis la variation par rapport à la semaine précédente au même jour (du lundi au même jour de la semaine), en % arrondi : vert si en hausse ou égale, gris si en baisse [28/12/2026 : l'orange reste réservé au manqué] ; sans % si la semaine précédente est à zéro.
- **Barre d'avancement** sur toute la largeur, sur N : réalisées (bleu), puis manquées (orange), puis le reste (gris). Légende : « 18 réalisées · 2 manquées · 36 en fin de programme », en gris, « manquées » en orange [28/12/2026, conforme au développement] ; « · 0 manquée » n'est pas affiché.
- Pas de tuile de répétitions (total non significatif, tous mouvements confondus).

## 4. Cumul à ce jour

[Remplacé le 28/12/2026 (Hermann) : les barres par catégorie et par zone sont remplacées par deux anneaux ; écran Figma de référence « Programme · Suivi — Programme (essai anneaux) ».]

- Une carte : titre « CUMUL À CE JOUR » à gauche, bascule texte **Séances | Durée** à droite (option choisie en bleu Semi Bold, l'autre en noir, filet vertical entre les deux) [28/12/2026, conforme au développement]. Deux colonnes, « Par catégorie » et « Par zone », séparées par un filet vertical ; à droite de chaque sous-titre, une icône « Agrandir » (deux flèches en diagonale).
- **Anneau** par colonne : 60 pt, aligné à gauche, épais (trou central de 30 % du diamètre), sans texte au centre. Chaque catégorie (ou zone) compte la totalité de ses séances réalisées (mode Séances) ou de leur temps (mode Durée) ; une séance compte dans chacune de ses catégories et de ses zones ; les secteurs sont proportionnels à la somme de ces parts.
- **Valeur dans le segment** (blanc, 9 Semi Bold) : nombre de séances, ou durée au format court « 4h10 » ; omise si elle ne tient pas dans le segment.
- **Légende à droite de l'anneau**, 9 pt, centrée verticalement sur lui : pastille de couleur (5 pt), nom, puis, s'il y a des séances manquées dans cette catégorie ou cette zone, leur nombre entre parenthèses en orange (Medium) : « Renforcement (1) ». Ni valeur ni pourcentage dans la légende. Ordre : valeur décroissante ; quatre lignes au plus, puis « Autres ».
- **Agrandir** : la carte s'agrandit sur place pour ce graphique (pas de modale) : anneau en grand sur toute la largeur, toutes les valeurs, légende complète avec les valeurs et les manquées ; l'icône devient « Réduire ».
- Couleurs : catégories comme dans la Répartition dans le temps ; zones dans une palette propre ; jamais d'orange.

## 5. Séances manquées (D-721)

- Carte « N SÉANCES MANQUÉES », chevron à droite ; un appui sur le titre la replie (titre seul) ou la déplie. Repliée à la première ouverture, puis dans le dernier état choisi. Masquée s'il n'y a aucune séance manquée.
- Une ligne par séance, sans cadre, séparées par un filet : photo 40 (coins 8) alignée à gauche, nom (13 Semi Bold), « N jours de retard » (orange) · durée, action **« Replanifier »** en toutes lettres (13 Semi Bold, bleu) qui ouvre Planifier pré-rempli (la séance, le programme, sans répétition). Tri : la plus en retard en premier.

## 6. Évolution globale

- En-tête : titre « ÉVOLUTION GLOBALE », à droite la même bascule **Séances | Durée** que le Cumul [28/12/2026, conforme au développement : remplace la pastille d'unité].
- **Mode Séances** : « Avancement · 18 / 36 séances » ; courbe du réalisé cumulé en % de N, semaine par semaine jusqu'à la semaine en cours ; courbe pointillée du prévu cumulé jusqu'à la fin ; écart « −N séances » en gris à droite de la ligne « Avancement », si le réalisé est sous le prévu à cette date, rien sinon ; sans légende, sans repère de semaine en cours [28/12/2026, conforme au développement].
- **Mode Durée** : « Temps cumulé · 8 h 15 » ; courbe des heures cumulées réalisées, sans courbe du prévu.
- Fond : axe des semaines S1 à la dernière semaine du programme ; bandes de phase nommées, la phase en cours légèrement plus marquée ; sans phases, pas de bandes. Teintes neutres, communes à l'Évolution et à la Répartition : bandes `#F9FAFC`, phase en cours `#F0F2FA`, noms de phase `#566173` [28/12/2026, Hermann : les couleurs de phase du programme, demandées le même jour, sont retirées].

## 7. Répartition dans le temps

- En-tête : titre et bascule **Séances | Durée**, comme l'Évolution ; dessous, bascule texte **Catégories | Zones** [28/12/2026, conforme au développement : sans Spécialités].
- Histogramme empilé par semaine du réalisé : séances (mode Séances) ou minutes (mode Durée). Axe vertical en nombres seuls ; unité dans la mention sous le graphique (« Séances réalisées par semaine et par catégorie » ou « … , en minutes »).
- Colonnes **alignées sur l'Évolution** : mêmes semaines (S1 à la fin du programme, semaines à venir vides), mêmes bandes et noms de phase, mêmes repères et styles de texte.
- Mention (« Séances réalisées par semaine et par catégorie ») au-dessus de la légende.
- Légende : une pastille par valeur, nom seul [28/12/2026 : totaux retirés, donnés par les anneaux du Cumul].
- Les séances manquées n'y figurent pas.

## 8. Unité Séances / Durée

- Un seul choix pour l'écran : les bascules du Cumul, de l'Évolution et de la Répartition en sont trois accès. Par défaut Séances, puis dernier choix conservé.
- La Synthèse ne change pas de mode.

## 9. Couleurs et textes

- Titres de carte en capitales, gris Medium ; sous-titres de colonne (« Par catégorie », « Par zone ») en noir Semi Bold.
- Bleu KODJO : réalisé. Orange : manqué, et seulement lui (une catégorie n'est jamais orange ; Étirements est violet `#8B5CF6`). Gris : à venir.
- Échelle : nom du programme 13 ; chiffres clés 16 Semi Bold ; titres de carte, lignes, options 11 ; légendes, mentions, libellés de tuiles 10 ; axes et repères 9. Action « Replanifier » 13 Semi Bold.
