# Prompt Claude Code — Carte de format repliée, bouton Réglages actif, transitions de pliage (22/12/2026)

Référence : docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md (§2, « Deux gestes indépendants », « Carte compacte », « Transitions de pliage »). Écrans Figma : « Formats repliés — carte compacte (proposition) » et les écrans de paramètres globaux de chaque format. Ne changer rien d'autre.

1. **Carte compacte, seconde partie** : fond de la couleur claire du format (la même que le haut de la carte), bords bas arrondis de la carte conservés.
2. **Photos et noms** : photos des mouvements à la taille de celles de la carte dépliée (44 px, même rayon), alignées à gauche, placées de gauche à droite avec un petit espacement, la pastille « +n » à la même taille en dernière position au-delà de trois. La liste des noms occupe la largeur restante à droite, sur plusieurs lignes si nécessaire (la carte grandit de la hauteur nécessaire). Rien n'est chevauché.
3. **Bouton Réglages actif** (paramètres globaux déployés) : seul le signe Réglages (petit cadre à gauche) prend la teinte plus foncée de la couleur du format, avec le signe en blanc. La surface autour du signe et de la durée garde sa teinte claire. La durée reste noire dans les deux états.
4. **Dépliage des mouvements** (appui sur la carte, mouvements repliés) : la seconde partie de la carte compacte se replie d'abord en tiroir vers le haut (hauteur animée vers 0, contenu rogné), puis les mouvements se déploient en tiroir vers le bas, en séquence. Pas de disparition brutale.
5. **Repliement avec paramètres globaux ET mouvements déployés** (appui sur la carte) : les mouvements et le tiroir des paramètres globaux se replient simultanément en tiroir ; ensuite seulement, la seconde partie de la carte compacte apparaît en tiroir vers le bas.
6. Animations avec les primitives existantes de l'app (Reanimated/LayoutAnimation selon l'usage actuel), durées courtes et cohérentes avec les autres tiroirs, désactivées si « réduire les animations » est actif. Les gestes restent indépendants : le bouton Réglages n'agit que sur le tiroir global, l'appui sur la carte que sur les mouvements.

Tests : états (compacte, mouvements ouverts, global ouvert, les deux), enchaînement des transitions, absence de saut de hauteur. Recette iPhone pour le rendu des transitions. Rapport de mission dans `.github/orchestration/reports/`.
