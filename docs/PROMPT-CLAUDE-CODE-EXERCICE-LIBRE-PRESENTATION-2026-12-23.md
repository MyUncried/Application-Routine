# Prompt Claude Code — Exercice libre : tiroir du mouvement, mise en conformité avec Figma et la spec §4 (23/12/2026)

**Ce prompt remplace le prompt initial et les trois précisions envoyées ensuite. Il fait foi.**

Périmètre : uniquement le tiroir de paramètres du mouvement de l'**Exercice libre** (séries identiques et séries variables). Les autres formats (Tabata, Death by, Superset, Renforcement, Progression, À l'échec, For time, AMRAP, EMOM…) sont hors périmètre et gardent leur rendu actuel. `ExecutionParametersSheet` est partagé (mode « en place », `frameless`) : limiter la nouvelle présentation à l'Exercice libre, sans effet sur les autres formats.

Baseline gelée : branche `feat/composition-formats-rail-20261221`. Ce qui est développé et validé reste tel quel ; on applique un **delta**.

Références : `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` fait foi, en particulier §4 (règles de présentation de l'Exercice libre) et les paragraphes « Pause entre les côtés » et « Bip de cadence et Pause » (décisions de Hermann du 22/12/2026). Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », écrans « Exercice libre — paramètres du mouvement déployé (tiroir) » et « … séries variables (tiroir) ». Documentation Expo v57 à lire avant de coder.

## Deux natures de travail, à ne pas confondre

**A. À développer (contrôles nouveaux, décidés et écrits dans la spec).** Le code a aujourd'hui les anciens contrôles Sans | Avec (Charge, Pause) et le segmenté Cadence Autre / 1 s / Sans. La spec les remplace :
1. **Stepper à trait ou valeur** pour Charge, Pause entre les séries et Bip de cadence : un stepper seul, qui affiche un trait « — » pour « sans » ou une valeur. Plus de segmenté Sans | Avec ni Autre / 1 s / Sans. Réutiliser `InlineStepper` (`src/shared/ui/ProfileStepper.tsx`, boutons 28, politiques de maintien existantes) et la saisie clavier existante (`KeyboardField`, barre `KeyboardAccessoryBar`).
2. **Clavier avec raccourcis** au toucher sur la valeur (bleue, éditable) : cadence 1″, 2″, 3″, 5″ ; pause 15″, 30″, 45″, 1′ ; charge selon la spec ; et « Sans » pour revenir au trait. Les pastilles 15″ 30″ 45″ 1′ et le crayon de saisie libre quittent le cadre Pause.
3. **« Égaliser »** : sur Charge et Pause entre les séries, il remplace la valeur quand les séries diffèrent et, au toucher, remet toutes les séries à la même valeur.
4. **Carte « Exécution des deux côtés ? »** (pleine largeur), qui remplace le « Changement de côté » Avec / Sans et les cadres « Par côté » et « Pause entre les côtés » : titre et bascule Non | Oui ; le reste n'apparaît que si Oui ; avec Oui, options Par côté | Alterné ; la pause entre les côtés apparaît à droite seulement avec Par côté. L'état Non se déduit de cette règle (titre et bascule seuls).

Règle commune : **aucune donnée nouvelle, aucune migration**. Le trait n'est que l'affichage de l'état « sans » déjà porté par les données (par exemple cadence 0 = Sans, charge désactivée) ; Non / Oui et Par côté / Alterné se rattachent aux données de côté existantes. Valeurs par défaut, bornes et pas de saisie : ceux du code.

**B. À présenter uniquement (comportements existants, ne pas les redévelopper).** Mode (Distance | Répétitions | Durée), « Autre résultat mesuré » et GPS, Séries, Durée, « Phases du mouvement » (sélecteur existant), tableau des séries variables, calculs, phases, valeurs, bornes. On reprend ce que le code fait aujourd'hui et on ne touche qu'à la mise en page.

Si un élément dessiné dans Figma n'a ni équivalent dans le code ni description dans la spec, ne pas l'inventer : le lister dans le rapport sous « Écarts code / Figma » (avec ce qui manque) ; Hermann décide. « À CLARIFIER » est réservé aux règles absentes à la fois de la spec et de Figma, et ne bloque que l'opération concernée.

## Contenu et ordre des blocs (de haut en bas)

**Séries identiques** : 1. cadre blanc unique « Mode + Autre résultat mesuré » ; 2. Séries | Durée ; 3. Charge | Pause, avec le lien « + Personnaliser chaque série » juste sous Charge ; 4. carte « Exécution des deux côtés ? » ; 5. ligne « Bip de cadence » ; 6. ligne « Phases du mouvement ».

**Séries variables** : même cadre Mode + Autre résultat mesuré ; tableau (Série, Durée, Charge, Pause) avec « + Ajouter une série » et « Regrouper les séries » ; pas de cadres Séries, Durée, Charge ni Pause (leurs valeurs sont dans le tableau) ; puis carte « Exécution des deux côtés ? », « Bip de cadence », « Phases du mouvement ». Le lien « Personnaliser » et « Regrouper » correspondent au régime identiques / variables existant (même donnée).

## Règles de présentation

1. **Espaces** : 8 entre tous les cadres, à l'horizontale comme à la verticale. Les deux cadres d'une ligne font chacun 171 de large (ligne de 350).
2. **Cadre Mode + Autre résultat mesuré** : un seul cadre blanc, sans filet de séparation ; hauteur 74 ; 6 au-dessus du contrôle Mode, 6 entre le contrôle et la ligne, 6 en dessous. Contrôle segmenté à 6 de chaque bord, trois options de même largeur espacées de 4, **ordre fixe** Distance | Répétitions | Durée non réordonné selon l'option choisie (spec §4 : ne pas suivre l'ordre dessiné sur l'écran Figma si la spec dit autre chose). Ligne « Autre résultat mesuré » : titre à 14 du bord gauche, sélecteur et bouton GPS à droite, centrés verticalement.
3. **Cadres de 76 de haut** (Séries, Durée, Charge, Pause) : titre Semi Bold 12 aligné à gauche, à 14 du bord ; stepper à 14 des bords gauche, droit et bas (largeur du cadre moins 28) ; boutons − et + de 28 × 28, signes centrés dans le bouton, 6 entre bouton et valeur.
4. **Carte « Exécution des deux côtés ? »** : titre et bascule Non | Oui sur la première ligne (bascule à 5 du haut et 5 du bord inférieur de la ligne). Avec Oui : modes Par côté | Alterné ; le cadre « Pause entre les côtés » (stepper, 0 à 300 s, 10 s par défaut, initialisée depuis le Profil) est à droite, aligné à gauche sur le cadre Pause du dessus, à 6 de l'option Par côté ; libellé sur une seule ligne. Sans le cadre de pause (Alterné), les deux options se partagent la largeur. Hauteur de l'option sélectionnée : 76. Condition d'affichage actuelle de la pause entre les côtés conservée.
5. **Lignes « Bip de cadence » et « Phases du mouvement »** : cadres blancs pleine largeur de 38 de haut, titre Semi Bold 12 à 14 du bord gauche, contrôle à 14 du bord droit, centrés verticalement. Bip de cadence : stepper à trait ou valeur avec icône haut-parleur. Phases du mouvement : sélecteur « n phases » existant.
6. **Liseré** : 1 px intérieur, gris-bleu `#D6DBEB`, sur tous les cadres blancs du tiroir.
7. Aucune modale, aucun geste caché, aucune régression fonctionnelle : rien d'existant n'est retiré sans demande, hors les anciens contrôles que la spec remplace (partie A).

## Cadre de travail

PRESERVE / CHANGE / FORBIDDEN établis avant de coder et démontrés dans le rapport ; primitives natives de l'OS prioritaires ; aucune migration ni test de migration ; synchronisation code / documentation : classe A (le code rejoint la spec §4 et les décisions du 22/12 déjà écrites), citer la règle.

Tests : partie A (stepper trait / valeur, clavier et raccourcis, « Sans » qui revient au trait, « Égaliser », carte des deux côtés Non / Oui / Par côté / Alterné) ; partie B (rendu des deux variantes, changement de Mode) ; valeurs, bornes et défauts inchangés ; autres formats inchangés. Les cas de test sont écrits par Claude Code et retirés de ses listes de recette. Recette iPhone limitée à ce qui se voit et se touche (alignements, marges, tailles tactiles). Rapport de mission dans `.github/orchestration/reports/`, avec la section « Écarts code / Figma ».
