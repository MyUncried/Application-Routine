# DSF — Filtres des catalogues en pastilles (27/12/2026)

Écrans Figma (page « Prototype MVP ») : « Mouvement — Catalogue — Piles » (`10266:20575`), « Mouvement — Catalogue — Filtre actif » (`10465:23141`), et ses cinq menus de pastille : Catégorie (`15972:29645`), Zones (`15958:29321`), Famille gestuelle (`15972:29886`), Spécialité (`15973:29807`), Matériel (`15973:30049`). Demandes de Hermann du 27/12/2026. Décision : [D-722](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md). Cible de conception ; le catalogue des Mouvements est le premier écran refait.

## 1. Ligne de filtres

Deux lignes sous les onglets, toutes les hauteurs de contrôle à 34.

- **Ligne 1** : recherche (placeholder « Rechercher (N mouvements)… », N = résultat courant), bouton de tri 34 × 34, bascule « Liste | Grille » de 78 × 34 (option sélectionnée à droite).
- **Ligne 2** : à gauche le bouton du filtre global (34 × 34, rond), puis les pastilles de filtre par dimension, dans une bande à défilement horizontal : **Catégorie**, **Zones**, **Famille gestuelle**, **Spécialité**, **Matériel**.
- **Famille gestuelle** n'apparaît que si au moins une zone est choisie (ses valeurs dépendent des zones).
- Le bouton rond reste toujours à l'écran ; les pastilles passent derrière lui, sous un masque rond de même fond dont la marge égale l'écart entre deux pastilles. Un trait bleu d'un pixel n'apparaît que là où une pastille touche ce masque.
- Le bouton rond est plein (sélectionné) dès qu'un filtre est actif ; un appui l'efface alors tous les filtres.
- Les contrôles de la ligne 2 sont sans « Tous » ni « Familles » : les anciens compteurs « N familles · N mouvements » ne sont plus présentés.

## 2. Pastille

- **Inactive** : libellé de la dimension (34 de haut, sans chevron).
- **Active** : fond bleu clair, liseré et texte bleus. Libellé = première option choisie, suivie de « +N » s'il y en a d'autres (« Renforcement », « Dos +1 »). À droite, une zone tactile de 34 de large séparée par un trait vertical et portant une croix : elle efface cette dimension seule. Le nombre d'options n'est pas affiché ailleurs.
- Un appui sur la pastille ouvre son menu ; un appui sur la pastille ouverte ou en dehors du menu le ferme et valide le choix.

## 3. Menu de pastille

Carte blanche ancrée sous la pastille (370 de large, marges de 16, coins 16, ombre, liseré gris), avec une pointe vers la pastille ouverte. Ce n'est pas une modale : pas de voile, pas de bouton « OK », pas de coche, pas de chevron.

De haut en bas : titre de la dimension (Semi Bold 15) ; groupes (titre en petites majuscules noires, première lettre à 15 et le reste à 12, sans séparateur entre groupes) ; trait de séparation ; **pied** sur une seule ligne : à gauche « N mouvements correspondants » (gris, 13), à droite **« Effacer (N) »** (bleu, 13, précédé du symbole « Réinitialiser » des modales), uniquement si une option est choisie.

- **Pastille d'option** : 26 de haut, libellé « Nom · N » ; sélectionnée = fond bleu clair, liseré et texte bleus. N = nombre de mouvements obtenus si l'on ajoute cette option, les filtres des autres dimensions restant appliqués.
- **Option sans mouvement (N = 0)** : grisée (composant « Catégorie sélectionnable », variante « Libellé seul — indisponible »), non sélectionnable ; si elle était déjà choisie, elle reste décochable.
- **Compteur du bas** : total de la liste après toutes les combinaisons (même nombre que le placeholder de la recherche), mis à jour à chaque appui.
- Hauteur : celle du contenu, sans défilement (Spécialité : 584, la carte finit à 776 sur 874, au-dessus de la navigation).

## 4. Règles de combinaison

- **OU à l'intérieur d'une dimension, ET entre les dimensions.** Aucun contrôle ET/OU n'est proposé.
- Un mouvement porte une ou plusieurs valeurs par dimension (zones, spécialités, matériel…) ; il correspond à une dimension s'il porte au moins une des options choisies.
- Choisir une dimension réduit les chiffres des autres menus (§3).
- Famille gestuelle : une zone retirée du filtre retire ses familles du filtre.

## 5. Contenus des dimensions

Les libellés et regroupements viennent des référentiels de classification ; les chiffres des maquettes sont des exemples.

- **Catégorie** : liste à plat (Renforcement, Cardio, Mobilité, Étirements, Équilibre, Coordination, Récupération, Respiration, Méditation, Autre) et « + Créer une catégorie » (la création reste possible).
- **Zones corporelles** (13 en 3 familles) : Haut du corps (Cou, Épaules, Bras, Poignets et mains) ; Tronc (Pectoraux, Dos, Abdos / Core) ; Bas du corps (Hanches et bassin, Fessier, Cuisses, Genoux, Jambes, Chevilles et pieds).
- **Famille gestuelle** : un groupe par zone choisie (titre = la zone), valeurs du référentiel (exemples Figma : Flexion, Extension, Rotation, Tirage, Squat, Fente, Charnière de hanche…).
- **Spécialité** (18 en 4 familles) : *Disciplines de force & poids de corps* (Musculation, Force athlétique, Calisthénie / Street workout) ; *Conditionnement & cardio* (Fitness, Cross-training, Hyrox, Prépa physique) ; *Corps, santé & rééducation* (Yoga, Pilates, Kinésithérapie, Postural & Dos, Sport Santé / Senior) ; *Sports spécifiques* (Course à pied / Trail, Cyclisme, Sports de raquette, Sports collectifs, Sports de combat, Natation / Glisse).
- **Matériel** (14 en 4 familles) : Sans matériel & supports (Poids du corps, Tapis / Sol, Mur / Banc) ; Poids libres (Haltères, Kettlebell, Barre & disques, Médecine ball) ; Élastiques & suspension (Élastiques, Sangles (TRX), Barre de traction) ; Petit matériel & cardio (Box / Step, Swiss ball, Rouleau / Balle, Ergomètre).
- La spécialité est la porte d'entrée vers des bibliothèques de mouvements spécialisées : un mouvement ne porte que ses une à trois spécialités principales (un mouvement de base n'est pas étiqueté dans toutes). La fiche de mouvement garde sa ligne « Spécialité » (choix multiple, facultatif) avec le même regroupement.

## 6. Spécialités d'une séance

- Une séance n'a pas de saisie de spécialité : elle porte les spécialités présentes dans **au moins la moitié de ses mouvements**, trois au plus, calculées à la lecture (une modification de la séance les met à jour).
- Une modification manuelle les fige ; une action « Recalculer » les rend au calcul ; vider la sélection équivaut à « Recalculer » (pas d'état figé à vide).
- La pastille Spécialité du catalogue des Séances ouvre le même menu et filtre sur ces spécialités calculées.

## 7. Reste à dessiner ou à décider

- Accès à la modale de filtres globaux quand des filtres sont actifs (le bouton rond efface alors tout) ; la modale « Filtres » est décrite au § 8.
- Point d'entrée de la modification manuelle des spécialités d'une séance : la pastille de spécialité de la carte ouvre le menu, « Recalculer » en bas à droite (voir [DSF — Carte de séance du catalogue](DSF-CARTE-SEANCE-CATALOGUE-REVISION-2026-12-27.md), D-723).
- Catalogue des Séances : traité dans le DSF de la carte de séance (D-723). Autres écrans dérivés du catalogue des Mouvements (Pile déployée, Actions glissées, Grille, 2 colonnes, Archivés) : à reprendre sur le modèle de la ligne de filtres.
- Valeurs réelles des familles gestuelles ; cible anatomique (autre pastille dépendante de la zone) non dessinée.

## 8. Feuille de filtres globaux (complément du 27/12/2026)

Figma : « Mouvement — Catalogue — Filtres » (`10462:23370`) et « Catalogue des séances — Filtrer — Panneau ouvert » (`4168:11149`). Même présentation pour les deux : une section par famille, valeurs en puces à plat, contenu défilant.

- **Séances** : Statut des séances (Actives, Archivées), Spécialité, Catégories, Zones corporelles, Format (grille de vignettes conservée), Matériel. La section **Étiquettes** disparaît.
- **Mouvements** : Statut, Niveaux, Utilisation, Catégories, Zones corporelles, Spécialité, Matériel.
- **Pied fixe** (trait de séparation) : à gauche « N séances / mouvements correspondants » (même total que la liste), à droite « Réinitialiser ».
- Les valeurs sont celles des menus de pastille ; la feuille et les pastilles portent le même état de filtre. Famille gestuelle, qui dépend des zones, reste dans la pastille.
