# Claude Code — Composition : formats dans le rail, tiroirs sans modale (D-720)

**Branche de travail** : `feat/composition-formats-rail-20261221`, issue de `integration/fortime-programmes-20261211` (formats et programmes en cours de test). Ne rien refaire : l'existant (écrans de composition, formats, tiroirs, données) est la baseline gelée ; la présentation du rail s'y applique en **delta**. L'état antérieur de la composition reste intact sur la branche d'intégration.

Mission : appliquer D-720 (registre, ch07) et la spécification `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md`, qui fait foi (§3 paramètres globaux, §4 paramètres d'un mouvement, tableaux par format). Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » ; écrans cités par leur nom (spec §10). **Aucune règle fonctionnelle ne change** (calculs, exécution, données, nombre de tours du buy-in).

Périmètre : formats AMRAP, For time, EMOM « dans chaque intervalle », Tabata, 30/30, HIIT, Death by, Superset, Renforcement, Progression, À l'échec et exercice libre, dans la Composition (séance, circuit, cycle, rails imbriqués).

1. **Carte du format** : en-tête (illustration, nom, pastilles, durée à droite sur la surface Réglages), rail et cartes miroir, frise commandée par « Liste / Déroulé ». L'appui sur la carte ouvre ou ferme uniquement les mouvements ; la surface Réglages ouvre ou ferme uniquement le tiroir global (états indépendants), clair tiroir fermé, foncé ton sur ton tiroir ouvert ; la durée reste noire. Mouvements repliés : carte compacte (spec §2).
2. **Zones** : le libellé de zone est le bouton d'ajout d'un mouvement ; aucune autre ligne d'ajout.
3. **Tiroir global** (surface Réglages) : cadres et libellés du §3 de la spec, steppers (focus sans clavier sur un stepper à deux valeurs, clavier au second appui), carte « Mouvements exécutés » pleine largeur, une colonne par option côte à côte avec pictogramme, option choisie à droite, ligne « Récupération entre les mouvements » intégrée à la carte uniquement en « À la suite » (spec §3), plus de cadre de récupération séparé ni grisé.
4. **Tiroir du mouvement** : choix du mode, cadres du §4, Cadence en bas à droite, « Résultat mesuré » (Tabata, 30/30, HIIT), tableau des tours du Superset. Remplace la modale « Paramètres d'exécution » pour ces formats : mêmes champs, valeurs par défaut et bornes.
5. **Récupération** : ne plus la proposer dans les paramètres d'exercice, de format et de circuit ; **ne supprimer ni la donnée ni son effet**. Réintégration dans le « + » = second lot, hors mission.
6. **À clarifier** (spec §6) : ne bloquer que l'opération concernée.

Règles du projet : baseline gelée ; primitives natives de l'OS prioritaires ; Expo v57 (documentation versionnée avant de coder) ; PRESERVE / CHANGE / FORBIDDEN avant de coder, démontrés dans le rapport ; aucune migration ni test de migration ; les cas de test sont écrits par Claude Code et retirés de ses listes de recette ; recette iPhone limitée à ce qui se voit et se touche. Synchronisation code / documentation : lot de classe B.
