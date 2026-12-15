# 2026-12-12 — CLAVIER-FLECHES-A-GAUCHE

## Identifiant et objectif

Mission `CLAVIER-FLECHES-A-GAUCHE`. Demande de Hermann, recopiée textuellement : « Il faut que l'emplacement des flèches soit toujours aligné à gauche, puis les autres boutons dans l'ordre actuels ».

## Branche et commit de départ

- Branche de travail : `claude/awesome-brahmagupta-y0ytfs`.
- Commit de départ : `0c7358151` (liste des unités : parts flexibles exactes).
- La livraison est reportée par fusion sur la branche d'essai iPhone `claude/essai-clavier-verre-programmes`.

## Périmètre demandé

Ordre des emplacements de la barre du clavier numérique : chevrons ⌃ ⌄ toujours au premier emplacement, puis les autres boutons dans l'ordre actuel.

Liste établie avant modification :

| Statut | Éléments |
|---|---|
| PRESERVE | contenu de chaque emplacement ; liste des unités (pleine largeur, flèches masquées) ; choix du système ; animations ; rendu des capsules |
| CHANGE | position des chevrons et décalage d'un emplacement des autres boutons |
| FORBIDDEN | ajout ou retrait d'un bouton, nouveau geste |

## Périmètre réellement traité

Tout se trouve dans `KeyboardAccessoryBar.tsx`, que partagent toutes les barres : exercice libre et feuilles de paramètres, tableaux des formats (barre animée), durée en place, fin de séance, fiche Mouvement.

**Barre non animée** (feuilles de paramètres, exercice libre, autres champs)

- La paire de chevrons est déplacée en tête du contenu.
- L'ordre devient : chevrons, unité (ou emplacement réservé, ou « À l'échec »), « À l'échec » (ou emplacement réservé, ou bouton d'unité de distance), Fermer.

**Barre animée** (tableaux des formats)

- Chevrons à `left: 0` et `chevronWidth + écart`.
- Calque des unités Répétitions / Durée, bouton ±, bouton d'unité : `left: step`.
- Bouton d'option (« À l'échec », « Sans limite ») et bouton d'unité de distance : `left: 2 × step`.
- Fermer : `3 × step`, sans changement.
- En mode choix, l'autre unité apparaît à `step + step`. Elle occupe le 3e emplacement pendant que les chevrons sont masqués, comme elle occupait auparavant l'emplacement suivant.
- Les chevrons sont aussi placés en tête de l'arbre, pour que l'ordre de lecture VoiceOver suive l'ordre visuel.

## Constats

Avant la modification, les chevrons étaient au 3e emplacement (D-684 (1), D-666 (2), B9).

## Preuves et tests

- `npx tsc --noEmit` : OK.
- ESLint sur les fichiers touchés : aucun problème.
- Suites `KeyboardAccessoryBar*`, `ExecutionParametersSheet*`, `FormatModelScreen*`, `CarrierDurationSheet*`, `CompositionScreen.mouvementsFormats0612` : **749 PASS, 32 ignorés, 2 FAIL préexistants**. Les deux échecs sont dans `ExecutionParametersSheet.test` (PRE4-3.8/AC7 et « barre : À l'échec… », D-434) et échouaient déjà sur la base non modifiée.

Tests adaptés à l'ordre demandé (les anciennes formulations sont gardées en commentaire, marquées comme remplacées) :
- `KeyboardAccessoryBar.uniteListe1112` : au repos, ordre flèches, unité, « à l'échec », Fermer, pour les deux barres ; après un choix, la barre rétablie commence par les flèches puis l'unité.
- `ExecutionParametersSheet.distance` : séries variables en Distance, chevrons puis unité, « À l'échec », Fermer.

Test ajouté :
- `KeyboardAccessoryBar.uniteListe1112`, barre animée avec une barre de 402 pt : précédent à 0, suivant dans le 1er emplacement, unité à 1 pas, « à l'échec » à 2 pas, Fermer à 3 pas.

## Hypothèses non démontrées

- La barre animée place ses boutons à partir de la largeur mesurée de la barre (`slotWidth`), comme avant cette mission. Une mesure de la barre rattachée au clavier fausse sur certains écrans a été constatée lors de la mission précédente (liste des unités écrasée, vidéo de 03:18). Ce mécanisme n'a pas été modifié ici ; il est à surveiller sur la page des formats.
- Rendu et ordre réels à confirmer sur iPhone.

## Éléments non corrigés ou hors périmètre

- Les deux échecs Jest préexistants cités plus haut.
- La dépendance de la barre animée à la largeur mesurée n'a pas été changée.

## Vérifications restant à effectuer sur iPhone

- Flèches toujours à gauche, sur chaque barre : exercice libre, feuille des paramètres, tableaux des formats, charge, pause, durée en place, fin de séance.
- Ordre des autres boutons inchangé.
- Animations de la barre des formats : apparition et disparition de l'unité, choix Répétitions / Durée.
- Ordre de lecture VoiceOver.

## Documentation (synchronisation code / documentation)

Classe B.
- Registre (chapitre 07) : D-684 (1) annoté comme remplacé ; **D-684 (5)** ajouté (citation, portée, éléments inchangés, formulations remplacées).
- Contrats d'écran (chapitre 13) : « Précédent et Suivant au centre » annoté comme remplacé.

## Fichiers modifiés

- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/features/activities/__tests__/KeyboardAccessoryBar.uniteListe1112.test.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.distance.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`
- `.github/orchestration/reports/2026-12-12_CLAVIER-FLECHES-A-GAUCHE.md` (ce rapport)

## Commit final et état Git

Un seul commit de livraison (code, tests, documentation et ce rapport) sur `claude/awesome-brahmagupta-y0ytfs`, poussé sur `origin` puis fusionné dans `claude/essai-clavier-verre-programmes`. Le hash et l'état final sont donnés dans la réponse de clôture : un rapport ne peut pas contenir le hash du commit qui le contient.
