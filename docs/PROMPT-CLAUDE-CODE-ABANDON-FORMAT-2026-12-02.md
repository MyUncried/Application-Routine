# Claude Code — bouton « Passer » en pause et symbole « Fait » (03/12/2026)

Mission : appliquer D-623 et D-624 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner) et le contrat CE-FMT-06 complété (chapitre 13). Référence Figma (page Prototype MVP) : « Exécution d'une séance — AMRAP — En pause (arrêt ou passer) » `13755:24887` ; écran en cours d'exécution : « Exécution d'une séance — AMRAP » `8982:15775` (symbole « Fait » du bouton de droite). Lis aussi `docs/AGENTS.md` (Expo v57 : lire les docs versionnées avant de coder) et `CLAUDE.md`. Commit dédié, sans fusion.

Problème : pendant un format suivi d'autres éléments, le seul moyen d'interrompre un effort est Pause puis Arrêt, qui termine toute la séance. Un premier développement a ajouté un abandon à l'échelle du format ; la recette EMOM du 03/12 le corrige : le saut se fait à l'échelle de l'effort.

À faire, dans l'état En pause d'un Death by, AMRAP, For time ou EMOM seulement (Tabata, 30/30, Renforcement, Superset, Progression et À l'échec sont des circuits standards sans identité de format : comportement inchangé) :
1. Pas de reprise : Pause est désactivé. L'arrêt (rond rouge, à gauche) arrête toute la séance : comportement et confirmation inchangés.
2. À droite, un seul bouton **« Passer »** (rond de 72, texte et liseré bleus) remplace le bouton de validation ; libellé identique pour les quatre formats. Il est **toujours présent** et **grisé, non masqué,** quand il ne reste rien après.
3. EMOM : « Passer » saute l'**effort en cours** et lance l'effort suivant **dans l'ordre d'exécution existant** (ne le recalcule pas, suis celui que le moteur utilise déjà pour enchaîner les efforts) :
   - « Dans l'intervalle » : les exercices partagent le même intervalle, l'effort est **l'intervalle**. « Passer » sur A ou sur B saute l'intervalle entier : l'effort suivant est **A du tour suivant**. Dernier tour : l'élément suivant de la séance. Exemple, A, B × 2 tours : pause sur A (tour 1) → « Passer » → A tour 2 (pas B) ; pause sur B (tour 1) → « Passer » → A tour 2 ; pause sur A ou B du tour 2 → « Passer » → élément suivant.
   - « À la suite » : l'effort suivant est le **tour suivant du même exercice**. L'exercice suivant ne démarre qu'après le dernier tour de l'exercice en cours. Exemple, 2 exercices × 2 tours : A1 → « Passer » → **A2** (pas B1) ; A2 → « Passer » → B1 ; B1 → « Passer » → B2 ; B2 → « Passer » → élément suivant de la séance.
   - Dernier effort du format : « Passer » passe à l'élément suivant de la séance ; il n'est grisé que s'il ne reste rien après le format.
4. Death by : « Passer » saute l'intervalle en cours, c'est-à-dire l'échec : le format se clôt avec son résultat partiel (tours acquis, répétitions partielles ou durée tenue), marqué incomplet, par la feuille de fin existante, puis l'élément suivant démarre.
5. AMRAP, For time : « Passer » saute le reste du bloc ; même résultat partiel marqué incomplet et même feuille de fin, puis l'élément suivant démarre.
6. Pendant l'exécution (hors pause), le bouton de droite porte le symbole « Fait » (coche) à la place du symbole « suivant » ; son comportement ne change pas (il valide l'effort, le tour ou l'exercice terminé). Applique-le à tous les écrans d'exécution où ce bouton existe, en modifiant le composant d'icône et non chaque occurrence.
7. Aucun changement de stockage ni de calcul : le résultat partiel utilise le même enregistrement que l'échec naturel d'un Death by ou l'arrêt d'un format.

Baseline gelée :
- PRESERVE : arrêt de la séance et sa confirmation, feuilles de fin existantes, calculs et stockage des résultats, ordre d'exécution des efforts, gestes, accessibilité existante, exercice libre, Tabata et départs rapides.
- CHANGE : boutons de l'état En pause des quatre formats (Pause désactivé, « Passer » avec sa règle de présence et de grisage), symbole « Fait » du bouton de validation.
- FORBIDDEN : remplacer une primitive native par une imitation, créer un nouvel écran de résultat, toucher aux calculs, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Accessibilité : « Passer » est annoncé avec son effet (« Passer cet intervalle » en EMOM « Dans l'intervalle », « Passer cet effort » en EMOM « À la suite » ; « Passer le reste du bloc et continuer » en Death by, AMRAP, For time) et avec son état grisé ; le bouton de validation est annoncé « Fait ».

Tests : EMOM deux exercices, deux tours : (a) « Dans l'intervalle », pause sur n'importe quel exercice : Pause désactivé, « Passer » actif lance l'effort suivant ; sur le dernier exercice du dernier tour : « Passer » lance l'élément suivant de la séance, grisé seulement si l'EMOM est le dernier élément ; (b) « À la suite » (un tour groupé), pause au premier tour du premier exercice : « Passer » lance le deuxième tour du premier exercice ; pause au premier tour du deuxième exercice : « Passer » actif lance son deuxième tour ; pause au deuxième tour du deuxième exercice : « Passer » lance l'élément suivant, grisé seulement si l'EMOM est le dernier élément. Dans les trois cas, « Passer » ne saute jamais à l'exercice suivant avant le dernier tour de l'exercice en cours. Death by et AMRAP / For time : « Passer » clôt avec le résultat partiel marqué incomplet et lance l'élément suivant ; un format dernier élément : « Passer » grisé. Arrêt : séance arrêtée comme avant. Tabata, départs rapides et exercice libre : comportement inchangé. Symbole « Fait » présent en exécution. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation A (le code rejoint D-623 et D-624). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : libellé « Passer » lisible, effort suivant lancé dans l'ordre en EMOM (les trois cas « À la suite » inclus), bouton grisé en fin de format, symbole « Fait », enchaînement vers l'élément suivant après Death by, AMRAP et For time.

---

# Texte à coller dans le cahier de recette

**Exécution — pouvoir passer un effort sans arrêter la séance (D-623, D-624)**

Problème : en pause pendant un format (EMOM, Death by, AMRAP, For time) suivi d'autres efforts ou éléments, le seul moyen d'avancer est l'Arrêt, qui termine toute la séance ; et le bouton de validation porte un symbole « suivant » trompeur.

Correction : en pause, remplacer le bouton de droite par un bouton « Passer » (toujours présent, grisé s'il ne reste rien après) qui saute l'effort en cours en EMOM, ou clôt le bloc avec son résultat partiel en Death by, AMRAP et For time ; pendant l'exécution, le bouton de validation porte le symbole « Fait ».

Détail : décisions D-623 et D-624 du registre des décisions (`docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`), écran Figma « Exécution d'une séance — AMRAP — En pause (arrêt ou passer) » ; consignes de développement dans `docs/PROMPT-CLAUDE-CODE-ABANDON-FORMAT-2026-12-02.md`.
