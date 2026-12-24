# 2026-12-24 — FIGMA-PROG-7G-PROGRAMMES-ACTIFS

## Objectif

Demande de Hermann (24/12/2026), avec une maquette : « Voici la nouvelle vue du programme actif, mets à jour Figma avec un nouvel écran, il est en complément de l'écran du catalogue des programmes, c'est une vue des programmes actifs. »

## Périmètre

- Figma uniquement (fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP »). Aucun code applicatif, aucune spécification modifiée.
- Nouvel écran `15825:29106` « PROG 7g Programmes actifs — Carrousel des programmes en cours », placé sous PROG 7f (`15819:29032`).

## Réalisé

- Copie de PROG 7f pour garder l'en-tête, les onglets, la barre d'état, le bouton flottant et la navigation (instances du design system inchangées) ; liste, recherche, filtres et pastilles retirés.
- Ligne « Actifs (3) » et pastille « Terminés (5) › ».
- Carte du programme en cours, en calques éditables : photo du format (photo existante du fichier) avec statut « En cours » et symbole de la douleur, barre de progression sous la photo ; nom, « dates · durée · Semaine N sur M » ; frise des phases (noms, bandes « 4S », repère d'aujourd'hui) ; bloc « Tableau de bord & suivi » (séances faites, douleur) ; « Prochaine : … » ; bouton « Gérer le plan et les phases ».
- Deuxième carte (À venir, cycles avec allègement : charges nommées, allègements plus clairs) coupée au bord droit, comme dans la maquette ; pagination à trois points.

## Hypothèses non démontrées

- Fond de l'écran : celui du catalogue des programmes (#F9F6FF), pas le gris de la maquette.
- Contenu de la deuxième carte et textes « Prochaine » : exemples.
- Aucune règle fonctionnelle déduite de l'écran : comportement (balayage, ouverture du tableau de bord, Terminés) non documenté ; à décider si l'écran est retenu.

## Tests

Aucun test applicable (Figma seul). Contrôle par capture de l'écran.

## État Git

Rapport seul, sur `feat/carte-programme-retouches-20261224`, fusionné dans l'intégration.
