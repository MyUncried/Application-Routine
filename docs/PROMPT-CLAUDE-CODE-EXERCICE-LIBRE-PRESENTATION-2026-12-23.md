# Prompt Claude Code — Exercice libre : nouvelle présentation du tiroir du mouvement (23/12/2026)

**Mission de présentation uniquement.** Ne pas redévelopper ni réécrire les comportements (saisie, valeurs, bornes, trait ou valeur, clavier et raccourcis, affichage conditionnel de la carte « Exécution des deux côtés ? », calculs, GPS, phases). Les reprendre tels que le code les fait aujourd'hui et ne toucher qu'à leur mise en page. Si un comportement dessiné dans Figma n'existe pas dans le code, ne pas le créer : le signaler en À CLARIFIER.

Périmètre : uniquement le tiroir de paramètres du mouvement de l'**Exercice libre** (séries identiques et séries variables). Les autres formats (Tabata, Death by, Superset, Renforcement, Progression, À l'échec, For time, AMRAP, EMOM…) sont hors périmètre : ne rien y changer, même si un composant est partagé (dans ce cas, ne modifier que ce que l'Exercice libre utilise, sans effet sur les autres).

Baseline gelée : branche `feat/composition-formats-rail-20261221`. Ce qui est déjà développé et validé reste tel quel ; la présentation s'applique en **delta**. Aucune règle fonctionnelle ne change : calculs, données, valeurs par défaut, bornes, mode d'exécution, GPS, phases, tableau des séries variables.

Références : `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` (§4, tableau « Exercice libre » et paragraphe de règles de présentation) fait foi. Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », écrans « Exercice libre — paramètres du mouvement déployé (tiroir) » et « Exercice libre — paramètres du mouvement déployé, séries variables (tiroir) ». Documentation Expo v57 à lire avant de coder.

## Contenu et ordre des blocs (de haut en bas)

**Séries identiques** : 1. cadre blanc unique « Mode + Autre résultat mesuré » ; 2. Séries | Durée ; 3. Charge | Pause, avec le lien « + Personnaliser chaque série » juste sous Charge ; 4. carte « Exécution des deux côtés ? » pleine largeur ; 5. ligne « Bip de cadence » ; 6. ligne « Phases du mouvement ».

**Séries variables** : même cadre Mode + Autre résultat mesuré ; tableau (Série, Durée, Charge, Pause) avec « + Ajouter une série » et « Regrouper les séries » ; pas de cadres Séries, Durée, Charge ni Pause (leurs valeurs sont dans le tableau) ; puis carte « Exécution des deux côtés ? », « Bip de cadence », « Phases du mouvement ».

## Règles de présentation

1. **Espaces** : 8 entre tous les cadres, à l'horizontale comme à la verticale. Les deux cadres d'une ligne font chacun 171 de large (ligne de 350).
2. **Cadre Mode + Autre résultat mesuré** : un seul cadre blanc, sans filet de séparation ; hauteur 74 ; 6 au-dessus du contrôle Mode, 6 entre le contrôle et la ligne, 6 en dessous. Contrôle segmenté à 6 de chaque bord, trois options de même largeur espacées de 4, ordre fixe (spec §4 : les segments ne sont pas réordonnés selon l'option choisie ; ne pas suivre l'ordre dessiné sur l'écran Figma si la spec dit autre chose). Ligne « Autre résultat mesuré » : titre à 14 du bord gauche, sélecteur et bouton GPS à droite, centrés verticalement.
3. **Cadres de 76 de haut** (Séries, Durée, Charge, Pause) : titre Semi Bold 12 aligné à gauche, à 14 du bord ; stepper à 14 des bords gauche, droit et bas (largeur du cadre moins 28) ; boutons − et + de 28 × 28, signes centrés dans le bouton, 6 entre bouton et valeur. Charge : « Égaliser » quand les séries diffèrent. Charge et Pause se présentent comme « Pause entre les séries » : un stepper seul, sans contrôle segmenté Sans | Avec. Le comportement de saisie reste celui du code (spec §4 le décrit, il n'est pas à redévelopper).
4. **Carte « Exécution des deux côtés ? »** : mise en page : titre et bascule Non | Oui sur la première ligne (bascule à 5 du haut et 5 du bord inférieur de la ligne). L'affichage conditionnel (le reste seulement avec Oui, la pause seulement avec Par côté) est celui du code, inchangé. Avec Oui : modes Par côté | Alterné. Le cadre « Pause entre les côtés » est à droite, aligné à gauche sur le cadre Pause du dessus, à 6 de l'option Par côté ; libellé sur une seule ligne, stepper aligné comme les autres cadres de 76. Sans le cadre de pause (Alterné), les deux options se partagent la largeur. Hauteur de l'option sélectionnée : 76 (celle d'un cadre Charge). L'état Non n'est pas dessiné : ne pas l'inventer, le signaler dans le rapport (À CLARIFIER, ne bloque pas le reste).
5. **Lignes « Bip de cadence » et « Phases du mouvement »** : cadres blancs pleine largeur de 38 de haut, titre Semi Bold 12 à 14 du bord gauche, contrôle à 14 du bord droit, centrés verticalement. Bip de cadence : stepper avec icône haut-parleur (la valeur « — » reste l'affichage existant pour aucun bip). Phases du mouvement : sélecteur « 3 phases » existant, comportement inchangé.
6. **Liseré** : 1 px intérieur, gris-bleu `#D6DBEB`, sur tous les cadres blancs du tiroir.
7. Aucune modale, aucun geste caché, aucune régression fonctionnelle (rien d'existant n'est retiré sans demande).

## Cadre de travail

PRESERVE / CHANGE / FORBIDDEN établis avant de coder et démontrés dans le rapport ; primitives natives de l'OS prioritaires ; aucune migration ni test de migration ; synchronisation code / documentation : classe A (le code rejoint la spec §4), citer la règle. Si une règle écrite manque ou se contredit : À CLARIFIER, ne bloquer que l'opération concernée.

Tests : rendu des deux variantes (séries identiques, séries variables) ; changement de Mode ; Charge « Égaliser » ; carte des deux côtés (Oui + Par côté, Oui + Alterné) ; valeurs, bornes et défauts inchangés. Les cas de test sont écrits par Claude Code et retirés de ses listes de recette. Recette iPhone limitée à ce qui se voit et se touche (alignements, marges, tailles tactiles). Rapport de mission dans `.github/orchestration/reports/`.
