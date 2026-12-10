# 2026-12-10 — FOR-TIME-TABLEAU-LIBRE

## Objectif

Hermann, 10/12/2026 :

> For Time :
> - paramètre du mouvement : Ajouter le mode avec les trois options (pas de ligne Mesure du résultat) ;
> - séries variables : tableau au format d'exercice libre ;
> - séries identiques : tableau au format d'exercice libre.
>
> Tous les formats : s'il manque une barre de séparation horizontale après Charge, la rajouter.

Hermann a aussi validé, dans le même message : « Autres paramètres », les cartes déployées simultanées, la taille du focus et la séquence de « Suivant ».

- Branche : `feat/formats-presentation-champs` (PR #473)
- Commit de départ : `487d35eb0`
- Décision : D-679 (classe B)

## Livré

- `ExecutionParametersSheet.tsx` :
  - `freeSeriesInline` vaut `advancedInline` ou un For time déplié. Il pilote la ligne « Séries » de l'exercice libre (options seules, sélectionnée à droite), le tableau unique Identiques / Variables, les lignes « Série n », « + Ajouter une série », les cellules et la bascule en tiroir.
  - Le tableau d'une ligne (`inlineUniformTable`) est étendu au For time en Identiques. La Pause y reste en tiret (`tablePauseLocked`).
  - La case Charge du tableau d'une ligne affiche la charge commune même quand elle se saisit sur la carte (`uniformLoadCellShown`).
  - Le séparateur avant « Autres paramètres » apparaît pour tout mouvement de format (`leanFormat || quickScope`).
- Tests :
  - `mouvementsFormats0612` : séparateur dans les 11 formats ; nouveau test du tableau For time (Variables et Identiques).

## Non livré : Mode Distance du For time (D-679 (3), À FAIRE)

Figma (`13685:1528`) montre le Mode Durée | Distance | Répétitions. Les valeurs d'un mouvement de For time se saisissent sur la carte, tour par tour, en nombres entiers. Aujourd'hui, ni le modèle des formats ni les cases de la carte ne portent de distance :

- `volumes` est un nombre entier ;
- les modes du format n'admettent pas `DISTANCE` ;
- pas de clavier ni d'unité de distance dans les cases.

Le lot 1 Distance couvrait seulement l'exercice libre. Afficher l'option sans ce support donnerait un choix inutilisable ; elle n'est donc pas ajoutée. À faire, dans un lot :

- distance dans `MovementValues` du For time (micromètres, unité par tour) et dans la construction des séries ;
- cases de la carte en distance (saisie décimale, bouton d'unité de la barre du clavier) ;
- passage de `distance` à la feuille du For time, sans « Résultat mesuré ».

## Preuves et tests

- `tsc --noEmit` : OK.
- `jest --maxWorkers=1 ExecutionParametersSheet FormatModelScreen formats CompositionScreen.auditFigma CompositionScreen.d60 CompositionScreen.arbitrages` : 890 réussis. Les 10 échecs sont dans `formatsWindowRoute` ; ils échouaient déjà avant (vérifié le 10/12 sur `HEAD`).
- Tests For time (`ForTime forTime`) et `mouvementsFormats0612` : 135 réussis.

## À vérifier sur iPhone

- For time déplié, mouvement déployé : tableau en Variables et en Identiques.
- Passage de l'un à l'autre.
- Séparateur après « Charge » dans chaque format.

## Comparaison historique

Évolution demandée, pas une régression.

## État Git

Le commit de livraison contient ce rapport ; il est poussé sur `feat/formats-presentation-champs`.

## Complément — tableau retiré

Hermann, 10/12/2026 : « For Time : 1. Supprime le tableau en ligne pour les séries fixes et variables ».

- `ExecutionParametersSheet.tsx` : `forTimeInlineNoTable` (For time déplié). Plus de tableau ni de « + Ajouter une série », en Variables comme en Identiques. La ligne « Séries » garde les options de l'exercice libre. L'extension du tableau d'une ligne au For time est retirée.
- Test `mouvementsFormats0612` remplacé : pas de tableau dans les deux cas.
- Tests : `mouvementsFormats0612` et `src/features/activities/__tests__`, 1117 réussis. `tsc` OK.
- Registre : D-679 (1) annoté.
