# 2026-12-21 — Composition : formats dans le rail (D-713) — état avant code

## Mission

- **Identifiant** : COMPOSITION-FORMATS-RAIL-D713.
- **Objectif** : appliquer D-713 et la spécification `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` en delta sur l'existant en test.
- **Branche** : `feat/composition-formats-rail-20261221`, au commit de départ `5cf313c73`. Ce commit contient `integration/fortime-programmes-20261211` @ `81b90523d`.
- **Worktree** : `C:\Dev\KODJO-FORMATS-RAIL`, créé pour cette mission. La branche existante est suivie, sans aucun changement de branche dans un autre worktree.
- **État** : analyse faite, **aucun fichier applicatif modifié**. Ce rapport consigne l'analyse et les ambiguïtés bloquantes, signalées avant le code comme le demande la mission.

## Sources lues

- La spécification (§1 à §10).
- Le prompt de mission.
- Le registre : D-713 et l'annotation de D-608.
- Figma (`G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP »), en captures :
  - « Exercice, format et circuit repliés (déroulé affiché) » ;
  - « Exercice libre et format AMRAP — exercices dans le rail — buy-in en tours » ;
  - « For time — paramètres globaux du format, option B (bouton Réglages) » ;
  - « For time — paramètres du mouvement déployé (tiroir) » ;
  - « Format Tabata — paramètres globaux (tiroir) » ;
  - « Format Superset — paramètres globaux et locaux (tiroir) » ;
  - « Format Renforcement — paramètres globaux et locaux (tiroir) » ;
  - « Exercice libre — paramètres du mouvement déployé (tiroir) ».
- Écrans restant à lire en détail au moment de leur lot :
  - Death by, Progression, À l'échec ;
  - Superset en tours variables ;
  - 30/30 et HIIT ;
  - EMOM ;
  - rails imbriqués ;
  - séries variables de l'exercice libre.

## Constats sur l'existant (baseline gelée)

- **Formats dépliés** : ils le sont déjà en place dans la Composition (D-642, D-645), avec `FormatModelScreen` en mode `inline`.
  - Les paramètres globaux s'y affichent toujours en lignes (`parameterRows`, 31 + 2 + 2).
  - Les mouvements s'affichent en tableaux : `DimensionBlock` et `SeriesBlock` de `ForTimeBlocks.tsx`.
  - Les paramètres d'un mouvement se déploient sous sa ligne : `ExecutionParametersSheet` en mode `inline`, présentation en lignes.
- **Liste / Déroulé** : le Déroulé affiche déjà la frise des formats (`CircuitFormatTimeline`, vue `TIMELINE`).
- **Données** :
  - Tabata, 30/30 et HIIT : aucune valeur propre au mouvement (`initialMovementValues` renvoie `{}`). Intervalle et pause sont globaux.
  - Renforcement : nombre de séries et objectif globaux uniquement (`seriesCount`, `repetitions`).
  - Progression et À l'échec : nombre de séries global ; la Progression a des cellules par série.
  - Superset : cellules par tour (`cells`). Le tableau par tour existe donc déjà dans les données.
- **Taille des fichiers concernés** :
  - `CompositionScreen.tsx` : 12 719 lignes ;
  - `ExecutionParametersSheet.tsx` : 7 137 lignes ;
  - `FormatModelScreen.tsx` : 3 919 lignes ;
  - `ForTimeBlocks.tsx` : 1 160 lignes.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE**
  - Données et schéma : `SessionDraft`, structure, `formatModels`, réédition `applyModelReedit`.
  - Calcul des durées et exécution.
  - Valeurs par défaut et bornes de chaque champ.
  - Le nombre de tours propre du buy-in et du buy-out (For time, AMRAP).
  - Le relais de sélection des mouvements (modale de sélection existante, `handMovementsToFormat`).
  - La vue Déroulé et sa frise.
  - L'exercice hors format et les circuits, hors présentation de la récupération.
  - Les primitives natives : roulettes, contrôles segmentés natifs, clavier.
- **CHANGE**
  - Présentation de la carte d'un format dans la Composition :
    - en-tête : illustration, nom, pastilles, durée sur la surface Réglages ;
    - rail et cartes miroir ;
    - libellés de zone servant de bouton d'ajout ;
    - tiroir global en cadres de 173 × 76 ;
    - tiroir du mouvement en cadres de 152 × 76.
  - Exercice libre : tiroir du mouvement.
  - Retrait de la récupération après l'exercice, le format ou le circuit des paramètres affichés.
- **FORBIDDEN**
  - Toute nouvelle donnée ou règle de calcul.
  - Toute migration.
  - Tout remplacement de primitive native.
  - Toute modification hors de la présentation de la Composition : exécution, synthèse, catalogue, programmes.

## Ambiguïtés bloquantes (avant code)

Chacune ne bloque que le contrôle concerné.

1. **Tabata, 30/30, HIIT, tiroir du mouvement, « Intervalle · Pause (Global | Personnaliser) »** : un intervalle et une pause propres à un mouvement n'existent pas dans les données. « Personnaliser » serait une nouvelle règle, alors que la spécification dit qu'aucune règle fonctionnelle ne change. Proposition : afficher le cadre en « Global » seul, et noter « Personnaliser » À clarifier.
2. **Renforcement, Progression, À l'échec, paramètres marqués « * »** (Nombre de séries, Objectifs, Pause entre les séries), globaux et locaux avec « Égaliser » : une valeur propre à chaque mouvement n'existe pas aujourd'hui, sauf les cellules de la Progression. Même question : rester global seul (cadre local absent ou en lecture), ou ouvrir la valeur locale, ce qui serait une nouvelle donnée.
3. **Ordre du choix de mode** : le Figma du For time montre « Durée | Distance | Répétitions » (Répétitions choisi, à droite). Celui de l'exercice libre montre « Distance | Répétitions | Durée » (Durée choisie, à droite). Faut-il réordonner les segments pour que l'option choisie soit toujours à droite, ou garder un ordre fixe avec Répétitions à droite (§4) ?
4. **« Récupération entre les mouvements » hors « À la suite »** : la spécification la note À clarifier (§6) ; le Figma du For time la montre grisée. Proposition : grisée, comme Figma, en attendant ta décision.
5. **Ampleur** : la mission touche presque toute la présentation de la Composition des formats. Découpage proposé, livré et recetté dans l'ordre :
   - (1) carte : en-tête, surface Réglages, rail, zones-boutons ;
   - (2) tiroir global, avec les steppers ;
   - (3) tiroir du mouvement, formats puis exercice libre, Superset en tableau ;
   - (4) retrait de la récupération.

## Tests

Aucun test applicable à ce stade : aucun code modifié.

## Fichiers modifiés

Ce rapport seulement.
