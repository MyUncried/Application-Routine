# Claude Code — modale d'un mouvement For time : tableau unique en colonnes, Pause entre les tours, Cadence — 11/12/2026

Mission : aligner le **code** de la modale (carte dépliée) d'un mouvement **For time** sur les écrans Figma ci-dessous et sur la décision **D-635** (rédigée sur la branche `docs/planification-grille-creneaux`, dont la numérotation est antérieure à la tienne). Lis `docs/AGENTS.md` et `CLAUDE.md`. Fichier Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP ». Les écrans Figma sont la cible pour la présentation ; une différence visuelle ne crée pas de règle métier.

## Branche de travail et état déjà livré (à lire en premier)
Travaille sur `feat/formats-presentation-champs`. Ce prompt est écrit sur `docs/planification-grille-creneaux` ; ne fusionne pas cette branche. **Cette branche porte déjà du For time** : D-679 (ligne « Séries » sans tableau, séparateur après Charge) et D-680 (pas de ligne « Rôle » ; « Pause entre les tours » dans « Autres paramètres », **une seule pause pour toutes les séries**, jouée entre deux séries, pas en « En alternance », hors durée estimée). Lis D-677, D-679, D-680 et le code correspondant avant toute modification, puis **ne fais que le delta** ci-dessous ; ne refais rien de ce qui est déjà conforme (tableau en lignes déjà supprimé, Rôle déjà retiré : vérifier seulement).
- **Delta décidé par Hermann le 11/12/2026, plus récent que D-680 :** la pause n'est plus une valeur unique : **une durée par colonne** (tour) dans le tableau en colonnes, affichée sous la charge (ou sous la valeur sans charge), avec le titre « Pause » une fois à gauche ; pas de pause dans la dernière colonne ; Identiques / Variables comme l'exercice libre. Ce point **remplace D-680 (2)** pour la saisie et l'affichage ; l'exécution (jouée entre deux séries, pas en alternance, hors durée estimée) reste celle de D-680 sauf contradiction que tu consignes. Si une contradiction bloque, arrête-toi en `CLARIFICATION_REQUIRED`.
- La Cadence sous « Autres paramètres » existe probablement déjà (D-677) : vérifier le format de l'exercice libre (Autre / 1’’ / Sans), ne rien recréer.
- Enregistre la décision dans le registre de **ta** branche sous le prochain numéro libre (le « D-635 » de ce prompt est un numéro provisoire ; Hermann renumérote à la fusion).
- Le chrono : si D-680 prévoit que la pause n'entre pas dans la durée estimée, conserve-le ; la règle 6 ci-dessous ne concerne que le temps réel écoulé.

## Écrans
| Écran | Nœud |
|---|---|
| For time : mouvement en boucle déployé (Pause sélectionnée) | 13685:1528 |
| Copie identique (à supprimer ou conserver selon Hermann) | 14430:1329 |
| Références du **même comportement** pour les séries Identiques / Variables et « Autres paramètres » : exercice libre déplié | 13531:24738 ; 13543:24368 ; 13574:24318 |

## Règles (D-635)
1. **Un seul tableau : celui en colonnes, une colonne par tour.** (Tableau en lignes : déjà supprimé par D-679, vérifier.) Supprimer le tableau en lignes (Série 1, 2, 3 avec Répétitions, Charge, Pause, poignée, ✕, « Ajouter une série »). Le nombre de séries est le nombre de tours (circuit) ; ajout et suppression passent par « Nombre de tours ». Le réordonnancement des séries disparaît.
2. **Ordre du bloc déplié :** Mode, Tours (Identiques / Variables, Variables à droite quand sélectionné), tableau en colonnes, Charge (Sans / Avec), puis « Autres paramètres » (déplié) avec les sous-lignes indentées « └ De chaque côté », « └ Pause entre les tours » (Sans / Avec, **Sans par défaut**, option sélectionnée à droite), « └ Cadence » (Autre / 1’’ / Sans, **champ existant de l'exercice libre**, ne rien changer à sa logique). Pas de ligne « Rôle » dans cette modale.
3. **Affichage conditionnel, par colonne, sous la valeur de répétitions :**
   - **charge** : « (20 kg) », petit, entre parenthèses, **uniquement si Charge = Avec** ;
   - **pause** : **uniquement si Pause entre les tours = Avec** ; titre « Pause » **une seule fois**, à gauche, aligné avec le nom du mouvement ; une durée par colonne au format M′SS″ (par exemple 1’00’’ au tour 1, 1’30’’ au tour 2), « — » tant qu'elle n'est pas saisie (valeur facultative sans défaut, D-634) ; **aucune pause dans la dernière colonne** (remplacée par la Récupération après l'exercice ou le Repos entre les tours) ;
   - charge et pause en police normale, pas en gras ;
   - sans charge ni pause : une seule ligne, la valeur.
4. **Centrage vertical :** le groupe de lignes affichées (valeur, puis charge, puis pause) est **centré verticalement** dans la hauteur de la ligne du mouvement (photo et nom) ; sans charge ni pause, la valeur seule est centrée verticalement sur la ligne. La hauteur de la ligne croît d'une ligne par information affichée.
5. **Identiques / Variables (comme l'exercice libre) :** Variables : chaque colonne porte sa valeur, sa charge, sa pause, toutes modifiables. Identiques : seule la première colonne est renseignée ; les suivantes reprennent ses valeurs et restent modifiables. **À CLARIFIER (ne pas trancher seul)** : modification d'une colonne suivante en Identiques ; recommandation : bascule visible du contrôle « Tours » sur Variables en conservant les valeurs. Aucun changement silencieux.
6. **Chronomètre :** la pause entre les séries **compte dans le chrono** du For time (le résultat est le temps total écoulé).
7. **Ordre des paramètres globaux du format For time (Figma) :** Nombre de tours, Temps limite (optionnel), Exécution, puis Récupération après l'exercice. Si le code diffère, l'aligner (conformité à la référence, pas une nouvelle règle).
8. **Retirer la phrase** « Au moins un exercice reste en répétitions : la durée n’est pas disponible pour celui-ci. » (clé `lastRepetitionsLocked`, testID `execution-sheet-duration-refused`) affichée sous la Cadence ; elle n'existe pas dans Figma. La règle sous-jacente est conservée : quand le mode Durée n'est pas disponible, l'option « Durée » est simplement grisée et non sélectionnable, sans message. Ajuster le test `ExecutionParametersSheet.format0711`.
9. **Vocabulaire :** « Tours » (ex-« Séries ») et « Pause entre les tours », dans les libellés, les clés i18n, l'accessibilité et les tests, pour le For time uniquement.
10. **Buy-in et buy-out :** mêmes paramètres que les mouvements en boucle (trois modes, Cadence, De chaque côté, Charge, Tours propres au bloc) **sauf la pause** : ne pas afficher « Pause entre les tours » en buy-in ni en buy-out. Le mode Distance suit le lot Distance, hors périmètre ici.
11. **Ordre du Mode :** Distance / Durée / Répétitions (Figma aligné sur le développement actuel, aucun changement de code).
12. Contrôles segmentés : option sélectionnée **à droite**, texte centré dans le cadre.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : primitives natives (menu « De chaque côté » iOS, roulettes), clavier qui ne masque jamais le champ saisi, calculs et durées existants, Cadence et De chaque côté (logique inchangée), Récupération après l'exercice et Repos entre les tours (D-634), buy-in / buy-out.
- **CHANGE** : suppression du tableau en lignes ; ajout de la ligne Tours sous Mode (si absente), de la sous-ligne Pause entre les tours, de la ligne « Pause » du tableau ; regroupement de De chaque côté et Cadence sous « Autres paramètres ».
- **FORBIDDEN** : nouvelle modale ; remplacement d'une primitive native ; nouvelle règle de calcul ; réécriture massive des tests ; modification d'un autre format. Tout besoin hors de ce périmètre : arrêt `CHANGE_REQUEST_REQUIRED` ou `SCOPE_EXPANSION_REQUIRED`.

## Livraison
Tests ciblés (affichage conditionnel charge / pause, dernière colonne sans pause, Identiques / Variables, centrage), mise à jour de la documentation selon la règle de synchronisation code / documentation (classe B, D-635), rapport de mission dans `.github/orchestration/reports/` (`YYYY-MM-DD_<identifiant>.md`), commit avec le rapport, état Git final. Vérification sur iPhone par Hermann : affichage du tableau avec charge, sans charge, avec pause et valeurs saisies.
