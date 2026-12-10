# Claude Code — modale d'un mouvement For time : tableau unique en colonnes, Pause entre les séries, Cadence — 11/12/2026

Mission : aligner le **code** de la modale (carte dépliée) d'un mouvement **For time** sur les écrans Figma ci-dessous et sur la décision **D-635** (registre des décisions, chapitre 07). Lis `docs/AGENTS.md` et `CLAUDE.md`. Fichier Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP ». Les écrans Figma sont la cible pour la présentation ; une différence visuelle ne crée pas de règle métier.

## Écrans
| Écran | Nœud |
|---|---|
| For time : mouvement en boucle déployé (Pause sélectionnée) | 13685:1528 |
| Copie identique (à supprimer ou conserver selon Hermann) | 14430:1329 |
| Références du **même comportement** pour les séries Identiques / Variables et « Autres paramètres » : exercice libre déplié | 13531:24738 ; 13543:24368 ; 13574:24318 |

## Règles (D-635)
1. **Un seul tableau : celui en colonnes, une colonne par tour.** Supprimer le tableau en lignes (Série 1, 2, 3 avec Répétitions, Charge, Pause, poignée, ✕, « Ajouter une série »). Le nombre de séries est le nombre de tours (circuit) ; ajout et suppression passent par « Nombre de tours ». Le réordonnancement des séries disparaît.
2. **Ordre du bloc déplié :** Mode, Séries (Identiques / Variables, Variables à droite quand sélectionné), tableau en colonnes, Charge (Sans / Avec), puis « Autres paramètres » (déplié) avec les sous-lignes indentées « └ De chaque côté », « └ Pause entre les séries » (Sans / Avec, **Sans par défaut**, option sélectionnée à droite), « └ Cadence » (Autre / 1’’ / Sans, **champ existant de l'exercice libre**, ne rien changer à sa logique). Pas de ligne « Rôle » dans cette modale.
3. **Affichage conditionnel, par colonne, sous la valeur de répétitions :**
   - **charge** : « (20 kg) », petit, entre parenthèses, **uniquement si Charge = Avec** ;
   - **pause** : **uniquement si Pause entre les séries = Avec** ; titre « Pause » **une seule fois**, à gauche, aligné avec le nom du mouvement ; une durée par colonne au format M′SS″ (par exemple 1’00’’ au tour 1, 1’30’’ au tour 2), « — » tant qu'elle n'est pas saisie (valeur facultative sans défaut, D-634) ; **aucune pause dans la dernière colonne** (remplacée par la Récupération après l'exercice ou le Repos entre les tours) ;
   - charge et pause en police normale, pas en gras ;
   - sans charge ni pause : une seule ligne, la valeur.
4. **Centrage vertical :** le groupe de lignes affichées (valeur, puis charge, puis pause) est **centré verticalement** dans la hauteur de la ligne du mouvement (photo et nom) ; sans charge ni pause, la valeur seule est centrée verticalement sur la ligne. La hauteur de la ligne croît d'une ligne par information affichée.
5. **Identiques / Variables (comme l'exercice libre) :** Variables : chaque colonne porte sa valeur, sa charge, sa pause, toutes modifiables. Identiques : seule la première colonne est renseignée ; les suivantes reprennent ses valeurs et restent modifiables. **À CLARIFIER (ne pas trancher seul)** : modification d'une colonne suivante en Identiques ; recommandation : bascule visible du contrôle « Séries » sur Variables en conservant les valeurs. Aucun changement silencieux.
6. **Chronomètre :** la pause entre les séries **compte dans le chrono** du For time (le résultat est le temps total écoulé).
7. Contrôles segmentés : option sélectionnée **à droite**, texte centré dans le cadre.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : primitives natives (menu « De chaque côté » iOS, roulettes), clavier qui ne masque jamais le champ saisi, calculs et durées existants, Cadence et De chaque côté (logique inchangée), Récupération après l'exercice et Repos entre les tours (D-634), buy-in / buy-out.
- **CHANGE** : suppression du tableau en lignes ; ajout de la ligne Séries sous Mode (si absente), de la sous-ligne Pause entre les séries, de la ligne « Pause » du tableau ; regroupement de De chaque côté et Cadence sous « Autres paramètres ».
- **FORBIDDEN** : nouvelle modale ; remplacement d'une primitive native ; nouvelle règle de calcul ; réécriture massive des tests ; modification d'un autre format. Tout besoin hors de ce périmètre : arrêt `CHANGE_REQUEST_REQUIRED` ou `SCOPE_EXPANSION_REQUIRED`.

## Livraison
Tests ciblés (affichage conditionnel charge / pause, dernière colonne sans pause, Identiques / Variables, centrage), mise à jour de la documentation selon la règle de synchronisation code / documentation (classe B, D-635), rapport de mission dans `.github/orchestration/reports/` (`YYYY-MM-DD_<identifiant>.md`), commit avec le rapport, état Git final. Vérification sur iPhone par Hermann : affichage du tableau avec charge, sans charge, avec pause et valeurs saisies.
