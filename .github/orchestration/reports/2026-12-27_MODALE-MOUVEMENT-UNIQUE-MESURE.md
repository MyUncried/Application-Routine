# 2026-12-27 — MODALE-MOUVEMENT-UNIQUE-MESURE (diagnostic, sans modification applicative)

## Objectif

Hermann, après la livraison MODALE-MOUVEMENT-UNIQUE (vidéo `ScreenRecording_12-27-2026_03-48-14`) : « Ça n'a rien de fluide ». Il faut mesurer où le mouvement perd sa fluidité avant toute nouvelle correction.

- Branche : `integration/fortime-programmes-20261211`, départ `ef3850080`.
- Périmètre : analyse image par image (60 i/s) de deux vidéos.
  - Vidéo 03:07 : version `e1de9722f`, avant la refonte.
  - Vidéo 03:48 : version `44424d8a7`, après la refonte.
- Méthode : écart moyen entre images successives de tout l'écran (image nouvelle = M, image répétée = .). Suivi du bord haut de la carte et du décalage du contenu entre images.

## Constats

- **Coordination** : sur 03:48, le bord haut de la carte et le contenu avancent ensemble, ou s'arrêtent ensemble. On ne voit plus un mouvement qui s'arrête pendant qu'un autre continue. Le bas de la carte reste fixe (y = 680 sur toute la vidéo).
- **Cadence** :
  - Ouverture (0,80 → 1,55 s) : 60 i/s pendant environ 0,27 s, puis environ 20 i/s pendant environ 0,25 s (images répétées 2 à 3 fois, puis sauts de 15 à 21 px), puis de nouveau 60 i/s.
  - Fermeture (2,64 → 3,35 s) : même schéma, avec des sauts de 9 à 24 px.
- **Avant la refonte** (03:07) : les mêmes trous d'images existent déjà au milieu de chaque mouvement.
- **Conclusion démontrée** : le défaut restant ne vient pas de la coordination des mouvements. Pendant environ un quart de seconde, l'écran ne produit plus qu'une image sur trois.

## Hypothèses non démontrées

1. Coût de mise en page à chaque image : hauteur du tiroir et hauteur de la zone visible sont des propriétés de mise en page, donc toute la modale est recalculée à chaque image. Elle contient des roulettes et des calendriers natifs montés dans des tiroirs fermés.
2. Travail sur le fil JavaScript qui retarde les validations de l'animation : aucun gestionnaire `onLayout` de la carte n'appelle `setState` pendant le mouvement (vérifié dans le code).
3. Pertes d'images dues à l'enregistrement d'écran : la constatation de Hermann à l'œil va contre cette hypothèse.

## Vérification nécessaire sur iPhone

Moniteur de performance (menu de développement → « Perf Monitor ») pendant l'ouverture du thème : il indique si c'est le fil UI ou le fil JS qui chute. Cette mesure départage les hypothèses 1 et 2 et oriente la correction :

- fil UI qui chute : animation par transformations seulement, sans mise en page à chaque image ;
- fil JS qui chute : supprimer le rendu concurrent.

## Modifications, tests, état

- Aucun fichier applicatif modifié. Aucun test applicable (diagnostic).
- Fichier : ce rapport.
