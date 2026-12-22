# Prompt Claude Code — Carte de format repliée, bouton Réglages actif, transitions de pliage (22/12/2026)

Référence : docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md (§2, « Deux gestes indépendants », « Carte compacte », « Transitions de pliage »). Écrans Figma : « Formats repliés — carte compacte (proposition) » et les écrans de paramètres globaux de chaque format. Ne changer rien d'autre.

1. **Deux fonds** : la carte compacte a deux fonds de la couleur du format ; le haut (en-tête) plus soutenu, la seconde partie plus claire. Bords arrondis conservés.

1bis. **Rail** : le rail traverse la carte compacte de haut en bas (visible sur les deux fonds, derrière l'illustration du format et les photos, qui sont centrées sur lui). Un trait horizontal de la couleur du rail relie les mini photos entre elles par leur centre, derrière les photos (il part du rail et va jusqu'à la dernière photo).

2. **Pastilles sous le nom** : dans l'ordre « Buy-in », « N tours », « Buy-out », seulement celles qui existent pour le format, puis le mode d'exécution choisi (« En alternance », « À la suite », « Dans chaque intervalle ») en dernière pastille. Les pastilles sont sur une seule ligne et ne doivent jamais toucher ni passer sous le bouton Réglages : le mode d'exécution est la première pastille omise quand la place manque (le For time avec Buy-in et Buy-out ne l'affiche pas), sans tronquer ni passer à la ligne.

3. **Photos et noms** : au plus trois photos de mouvements, à la taille de celles de la carte dépliée (44 px, même rayon), placées de gauche à droite avec un petit espace de 8 px entre elles, la première photo centrée sur l'axe du rail (un léger chevauchement est toléré si la largeur manque). Au-delà de trois mouvements, privilégier ceux de la boucle ; le « +n » (mouvements non montrés) se superpose à la dernière photo (voile sombre, texte blanc) et ne prend aucune place supplémentaire. La liste des noms correspond aux photos affichées (même ordre) et occupe toute la largeur restante à droite, sur plusieurs lignes si nécessaire (la carte grandit de la hauteur nécessaire). Le « +n » n'est pas répété dans le texte.

4. **Bouton Réglages actif** (paramètres globaux déployés) : seul le signe Réglages (petit cadre à gauche) prend la teinte plus foncée de la couleur du format, avec le signe en blanc. La surface autour du signe et de la durée garde sa teinte claire. La durée reste noire dans les deux états.
5. **Dépliage des mouvements** (appui sur la carte, mouvements repliés) : la seconde partie de la carte compacte se replie d'abord en tiroir vers le haut (hauteur animée vers 0, contenu rogné), puis les mouvements se déploient en tiroir vers le bas, en séquence. Pas de disparition brutale.
6. **Repliement avec paramètres globaux ET mouvements déployés** (appui sur la carte) : les mouvements et le tiroir des paramètres globaux se replient simultanément en tiroir ; ensuite seulement, la seconde partie de la carte compacte apparaît en tiroir vers le bas.
7. Animations avec les primitives existantes de l'app (Reanimated/LayoutAnimation selon l'usage actuel), durées courtes et cohérentes avec les autres tiroirs, désactivées si « réduire les animations » est actif. Les gestes restent indépendants : le bouton Réglages n'agit que sur le tiroir global, l'appui sur la carte que sur les mouvements.

Tests : états (compacte, mouvements ouverts, global ouvert, les deux), enchaînement des transitions, absence de saut de hauteur. Recette iPhone pour le rendu des transitions. Rapport de mission dans `.github/orchestration/reports/`.
