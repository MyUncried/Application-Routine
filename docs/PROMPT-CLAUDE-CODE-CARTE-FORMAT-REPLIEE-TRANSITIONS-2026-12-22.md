# Prompt Claude Code — Transition unique et fluide de la carte de format (22/12/2026)

Périmètre : uniquement la transition de pliage de la carte de format sur la composition de séance. La carte compacte (fonds, pastilles, photos, rail, bouton Réglages) est déjà développée : ne rien changer à son rendu ni à ses gestes.

Référence : docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md (§2, « Transition de pliage »).

Comportement : le passage de la carte compacte à la carte dépliée (et inversement), par appui sur la carte, est un seul mouvement continu, pas deux tiroirs successifs.

1. Une seule valeur de progression (0 = compacte, 1 = dépliée) pilote tout, sur le thread UI (Reanimated : valeur partagée + style animé ; ne pas mélanger avec LayoutAnimation sur ces éléments).
2. Hauteur : celle de la seconde partie est interpolée entre la hauteur mesurée de la version compacte et celle, mesurée, de la liste dépliée (mesurer par onLayout, liste montée hors écran ou en absolu invisible, pour connaître la hauteur finale avant d'animer). Conteneur en overflow masqué. À la fin du dépliage, repasser en hauteur automatique pour que le contenu dynamique (photos qui chargent, texte) ne soit pas figé.
3. Contenu : superposer les deux contenus dans le conteneur. Le contenu compact passe de 1 à 0 en opacité sur le premier tiers du mouvement (léger décalage vertical vers le haut), la liste passe de 0 à 1 sur les deux derniers tiers (léger décalage depuis le bas), avec un recouvrement court. Jamais de disparition ni d'apparition brutale ; jamais de saut de hauteur.
4. Ce qui est en dessous (cartes suivantes, rail, bouton flottant) suit la hauteur à chaque frame, sans saccade ; le rail reste continu.
5. Courbe d'accélération douce (ex. bézier standard de sortie), durée courte et cohérente avec les autres tiroirs (environ 250 à 320 ms) ; mêmes valeurs dans les deux sens.
6. Interruptible : un second appui en cours de mouvement repart de la valeur courante, sans repartir de zéro.
7. Pas de re-rendu React pendant l'animation ; ne monter les images lourdes de la liste qu'au début de la transition (préchargées si possible) pour éviter une saccade au premier dépliage.
8. Repliement avec paramètres globaux ET mouvements déployés (appui sur la carte) : les mouvements et le tiroir des paramètres globaux se replient simultanément, sur la même durée et la même courbe (deux hauteurs pilotées par le même temps) ; la seconde partie compacte réapparaît ensuite, dans un second temps, par le même mouvement continu (hauteur de 0 à la hauteur compacte, contenu qui s'estompe vers l'avant).
9. Désactivée si « réduire les animations » est actif (changement d'état immédiat). Les gestes restent indépendants : le bouton Réglages n'agit que sur le tiroir global, l'appui sur la carte que sur les mouvements.

Tests : transitions dans les deux sens et interrompues, absence de saut de hauteur, retour à la hauteur automatique en fin de dépliage, repliement simultané avec le tiroir global. Recette iPhone pour la fluidité. Rapport de mission dans `.github/orchestration/reports/`.
