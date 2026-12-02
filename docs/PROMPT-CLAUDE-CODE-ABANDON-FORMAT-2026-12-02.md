# Claude Code — abandon d'un format pendant l'exécution (02/12/2026)

Mission : appliquer D-623 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, à lire sans la fusionner) et le contrat CE-FMT-06 complété (chapitre 13). Référence Figma (page Prototype MVP) : « Exécution d'une séance — AMRAP — En pause (arrêt ou abandon du format) » `13755:24887`. Lis aussi `docs/AGENTS.md` (Expo v57 : lire les docs versionnées avant de coder) et `CLAUDE.md`. Commit dédié, sans fusion.

Problème : pendant un format suivi d'autres éléments (Death by en premier, par exemple), le seul moyen d'interrompre le format est Pause puis Arrêt, qui termine toute la séance : on ne peut jamais exécuter la suite.

À faire, dans l'état En pause d'un format (Death by, AMRAP, For time, EMOM seulement ; Tabata, 30/30, Renforcement, Superset, Progression et À l'échec sont des circuits standards sans identité de format ni feuille de fin : leur comportement ne change pas) :
1. Pas de reprise : le bouton Pause est désactivé (comme dans l'écran de référence).
2. Le bouton d'arrêt (rond rouge, carré blanc, à gauche) arrête toute la séance : comportement et confirmation inchangés.
3. À droite, le bouton « Abandon format » (rond de 72, texte et liseré bleus du bleu principal, libellé sur deux lignes) remplace le bouton Suivant / Tour. Il clôt le format avec son résultat partiel, marqué incomplet, en passant par la feuille de fin existante du format (« Fin du Death by » et équivalents, résultat = tours acquis et répétitions partielles ou durée tenue), puis lance l'élément suivant. Aucun retour en arrière.
4. Il n'apparaît que s'il reste un élément après le format ; sur le dernier élément de la séance, seul l'Arrêt est proposé.
5. Hors état En pause, le Suivant / Tour de l'écran en cours d'exécution garde son sens (avancer d'un cran dans l'élément). Un exercice libre garde son Suivant : pas d'« Abandon format » pour lui.
6. Aucun changement de stockage ni de calcul des résultats : le résultat partiel utilise le même enregistrement que l'échec naturel d'un Death by ou l'arrêt d'un format.

Baseline gelée :
- PRESERVE : arrêt de la séance et sa confirmation, feuilles de fin existantes, calculs et stockage des résultats, gestes, accessibilité existante, écrans d'exécution hors état En pause, exercice libre.
- CHANGE : boutons de l'état En pause des formats (désactivation de Pause, bouton « Abandon format », règle de présence).
- FORBIDDEN : remplacer une primitive native par une imitation, créer un nouvel écran de résultat, toucher aux calculs, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Accessibilité : « Abandon format » est annoncé avec son effet (« Abandonner le format et passer à l'exercice suivant »).

Tests : en pause d'un format suivi d'un autre élément : Pause désactivé, arrêt à gauche, « Abandon format » à droite ; appui sur « Abandon format » : feuille de fin avec résultat partiel, résultat marqué incomplet, élément suivant lancé, impossible de revenir ; appui sur l'arrêt : séance arrêtée comme avant ; dernier élément : pas d'« Abandon format » ; exercice libre : Suivant inchangé, pas d'« Abandon format » ; les quatre formats se comportent de la même façon ; un Tabata (ou un autre départ rapide) en pause garde son comportement actuel. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation A (le code rejoint D-623). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git. À vérifier sur iPhone : lisibilité du libellé « Abandon format » sur deux lignes, geste d'abandon, enchaînement vers l'exercice suivant, absence du bouton sur le dernier élément.

---

# Texte à coller dans le cahier de recette

**Exécution — abandon d'un format (D-623)**

| N° | Cas | Résultat attendu | Résultat |
|---|---|---|---|
| C1 | Séance avec un Death by suivi d'un autre exercice ; pendant le Death by, appuyer sur Pause | Bouton d'arrêt rouge à gauche, Pause désactivé au centre, « Abandon format » (bleu) à droite ; pas de reprise | |
| C2 | Appuyer sur « Abandon format » | Feuille de fin avec le résultat partiel (tours acquis, répétitions partielles ou durée tenue) ; l'exercice suivant démarre ; aucun retour possible | |
| C3 | Après C1, appuyer sur l'arrêt | La séance s'arrête, comme avant | |
| C4 | Death by en dernier élément de la séance, appuyer sur Pause | Pas de bouton « Abandon format » ; seul l'arrêt est proposé | |
| C5 | AMRAP, For time puis EMOM suivis d'un autre élément, appuyer sur Pause | Mêmes boutons qu'en C1 ; même enchaînement qu'en C2 | |
| C5b | Tabata ou autre départ rapide (30/30, Renforcement…) suivi d'un autre élément, appuyer sur Pause | Comportement actuel inchangé ; aucun « Abandon format » | |
| C6 | Exercice libre suivi d'un autre élément | Son bouton Suivant garde son sens ; aucun « Abandon format » | |
| C7 | Format abandonné, ouvrir la synthèse de la séance | Le résultat du format est présent et marqué incomplet | |
