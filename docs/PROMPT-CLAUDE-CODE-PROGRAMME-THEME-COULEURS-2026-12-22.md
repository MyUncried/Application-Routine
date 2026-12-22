# Prompt Claude Code — Modale des dates du programme : ouverture de la liste des thèmes (22/12/2026)

Contexte : dans la modale des dates d'un programme (Début, Pendant, Fin, Date de fin fixe, Rythme des phases, Thème de couleurs), un appui sur la ligne « Thème de couleurs » déploie la liste des thèmes sous la ligne. Aujourd'hui la liste défile vers le bas et sort de la zone visible : il faut faire glisser vers le haut pour tout voir.

Comportement attendu (écran Figma « PROG 13e Créer un programme — Période, choix du thème de couleurs ») :
1. Appui sur la ligne « Thème de couleurs » : la ligne remonte en haut de la carte (le contenu de la carte défile de façon animée jusqu'à ce que la ligne soit en haut) et la liste des thèmes apparaît en dessous, entièrement visible, sans geste de défilement.
2. Sélection d'un thème : la liste se referme et la ligne redescend à sa place d'origine (le contenu revient à sa position initiale).
3. Un nouvel appui sur la ligne, liste ouverte, la referme de la même façon.

Contraintes :
- Aucune modale ni geste caché ; aucun autre changement de la modale (champs, libellés, ordre, états).
- Conserver la primitive de défilement existante ; corriger la logique d'ouverture (position de défilement ou animation de la mise en page), sans réécrire la modale.
- Tests ciblés sur l'ouverture, la fermeture à la sélection et le retour à la position d'origine. Une suite verte ne valide pas le rendu : prévoir la recette sur iPhone.
- Référence : docs/KODJO-Programme-catalogue-creation-configuration-2026-11-20.md, paragraphe « Modale des dates — ligne Thème de couleurs ».
- Rapport de mission dans `.github/orchestration/reports/`.
