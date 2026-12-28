# DSF — Carte de séance du catalogue et filtres du catalogue des Séances (27/12/2026)

Figma (page « Prototype MVP ») : composant `DSF / Cards / Séance — catalogue, photos` (`15797:31248`, variantes Mouvements = 1, 2, 3 ou plus, Sans photo) ; écrans « Catalogue des séances — Filtre actif Archivé — Cartes révisées » (`15988:29849`) et « … — Spécialités d’une séance » (`15991:29923`) ; zone de contexte reprise sur dix écrans du catalogue des Séances. Demandes de Hermann du 27/12/2026. Décision : D-723. Complète [DSF — Filtres des catalogues en pastilles](DSF-FILTRES-CATALOGUES-PASTILLES-2026-12-27.md) (D-722). La mosaïque et les informations de [DSF-CARTE-SEANCE-VISUEL-INFOS-2026-11-24](DSF-CARTE-SEANCE-VISUEL-INFOS-2026-11-24.md) sont conservées sauf ce qui est remplacé ci-dessous.

## 1. Carte de séance (catalogue)

- **Photos** : 64 × 64, pas de 72 ; liste des mouvements à leur droite, centrée verticalement (variantes 1 et 2) ; variante « 3 ou plus » : trois photos et une case « +N », noms des mouvements sur une ligne en dessous.
- **Étiquette de format** (en bas à droite de chaque photo) : fond de la couleur du format, texte blanc. Tabata `#E32626`, EMOM `#308EDA` ; AMRAP, Pour le temps (For time) et Libre : couleur du format assombrie de 28 %, opacité 0,88 (lisibilité du texte blanc).
- **Noms des mouvements** : 12 / 16, gris, sur deux lignes au plus ; ils remplacent les noms plus grands de la version précédente. Espace de 2 avec la ligne du bas.
- **Ligne du bas** : à gauche la **pastille de spécialité** puis le matériel (gris, 12 ; coupé en premier si la place manque ; « Sans matériel » si aucun) — le matériel est conservé, c'est le seul endroit où il est visible ; les zones corporelles ne figurent plus sur la carte ; à droite le bouton **Démarrer avec durée**.
- **Bouton Démarrer avec durée** : le bouton rond Démarrer existant, inchangé (28 × 28, relief, triangle bleu), prolongé à sa gauche d'une capsule de 28 de haut au même contour : horloge au trait fin (gris, 0,8) de la hauteur du triangle, puis la **durée** en Semi Bold 12 noir (ce n'est pas un bouton : texte noir). Marges gauche et haute du pictogramme égales (≈ 8). La durée ne figure plus ailleurs sur la carte.
- **Pastille de spécialité** : en bas à gauche de la carte, avant le matériel (22 de haut, largeur = texte + 24, appui = menu des spécialités de la séance, § 3). Le nom occupe toute la largeur et passe sur deux lignes seulement si nécessaire. Texte : spécialité principale (la plus représentée dans les mouvements ; à égalité, ordre de la classification ; si les spécialités ont été corrigées à la main, la première de la liste), suivie de « +N » s'il y en a d'autres. Pas de pastille si aucune spécialité n'est calculable.
- **Marges** : 12 en haut, 8 en bas, 16 sur les côtés, écart de 8 entre les blocs. Hauteurs : 146 (1 ou 2 mouvements, sans photo), 180 (3 ou plus ; noms sur deux lignes au plus).
- **Carte repliée de 72 pt** (composant `DSF / Cards / Séance — catalogue`, État = Repliée, `13168:28159`, écran « Séance déployée — actions glissées ») : même bouton Démarrer avec durée (capsule horloge + durée à gauche du bouton rond inchangé) ; la durée, le chronomètre et le point médian quittent la ligne 2, qui ne garde que les formats. La carte déployée garde son bouton « Démarrer » texte.
- Aucune séparation colorée entre le haut et le bas de la carte (essayée, écartée).

## 2. Zone de contexte du catalogue des Séances

Même présentation que le catalogue des Mouvements (D-722), sans bascule Liste | Grille.

- **Ligne 1** : recherche (326 de large, placeholder « Rechercher (N séances)… », N = résultat courant) et tri.
- **Ligne 2** : bouton rond du filtre global (plein dès qu'un filtre est actif, un appui efface tout) puis les pastilles, dans l'ordre : **Spécialité, Catégorie, Zones, Format, Matériel**. Pas de pastille Étiquettes, Mouvements ni Archivées.
- **Statut (Actives / Archivées)** n'est pas une pastille : il est dans la feuille de filtres globaux, qui porte toutes les familles avec leurs valeurs (Statut, Spécialité, Catégories, Zones, Format, Matériel ; voir [DSF — Filtres des catalogues en pastilles](DSF-FILTRES-CATALOGUES-PASTILLES-2026-12-27.md) § 8) ; l'état archivé se lit au bouton rond plein.
- Les anciens contrôles « Toutes (N) », « Actif étendu » et la rangée d'étiquettes sont retirés.

## 3. Menus de pastille du catalogue des Séances

Même structure que les menus du catalogue des Mouvements (D-722 § 3) ; les différences sont les suivantes.

- Les chiffres des puces comptent des **séances** ; le pied indique « N séances correspondantes » ; OU dans une dimension, ET entre dimensions, puces à 0 grisées.
- Les dimensions Catégorie, Zones, Matériel et Spécialité reprennent les groupes et libellés du catalogue des Mouvements ; la séance porte les valeurs affichées sur sa carte (zones et matériel de ses mouvements, spécialités calculées).
- **Format** (présentation spécifiée, sans écran) : menu ancré, titre « Format », une seule liste à plat des cinq formats (Tabata, EMOM, AMRAP, Pour le temps, Libre), puces « Nom · N » dont le texte prend la couleur du format ; pied « N séances correspondantes » et « Effacer (N) ».
- **Spécialités d'une séance** (menu ouvert par la pastille de la carte, Figma `15991:29923`) : mêmes 18 spécialités en 4 familles, **sans chiffres ni compteur** ; les spécialités calculées ou figées sont sélectionnées ; modification manuelle = figées ; « Recalculer » (symbole Réinitialiser, bleu, en bas à droite) n'apparaît que lorsque les spécialités sont figées et les rend au calcul ; vider la sélection équivaut à « Recalculer ».

## 4. Hors périmètre

Aucune nouvelle règle de calcul, de tri, d'archivage ni de glissé. Les écrans dérivés non redessinés (Séance déployée, Grille, essais, État vide, modale de planification, ainsi que les écrans du catalogue des Mouvements à zone de contexte ancienne) reprennent ces présentations sans maquette propre.
