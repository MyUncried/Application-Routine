# 2026-12-10 — FORMATS-CHARGE-CARTE-ORDRE-SUIVANT

## Objectif

Hermann, 10/12/2026 : « Ces testé avec succès, tu peux déployer sur tous les formats ». Il valide ainsi sur Tabata, 30/30 et HIIT les points annoncés comme applicables à tous les formats (« Concernant ces deux points cela concerne tous les formats ») :

- cadre compact du champ de charge ;
- ordre de Suivant « objectif > charge > pause > pause entre les côtés > cadence » ;
- charge saisie sur la carte du mouvement.

- Branche : `feat/formats-presentation-champs` (PR #473)
- Commit de départ : `1101d5f6b`
- Classe : B (D-676 complété, D-673 (4) annoté)

## Périmètre traité (formats dépliés en place dans la Composition)

| Point | Avant | Après |
|---|---|---|
| Champ de charge en saisie | compact dans tous les formats dépliés depuis `4a573ef71` (`frameless`) | inchangé : déjà appliqué partout |
| Ordre de Suivant (`tableCellOrder`) | Tabata, 30/30, HIIT mouvement par mouvement ; autres formats colonne par colonne | tous les formats mouvement par mouvement, la charge juste après l'objectif (AMRAP : objectif, charge, par tour ; Death by : départ, charge, incrément ; Renforcement : séries, objectif, charge, pause ; tableaux des séries : chaque série, puis sa charge) |
| Charge parcourue | `withLoad` et `loadOn` | `loadOn` (« Avec »), comme la charge affichée sur la carte |
| Pause entre les côtés et Cadence de la feuille | Tabata, 30/30, HIIT : après la pause | tous les formats : après la dernière case de la ligne du mouvement (`withSheetFields`) |
| « Avec » dans la feuille | Tabata, 30/30, HIIT : focus sur la charge de la carte | tous les formats ; EMOM, Progression et For time compris, dont la feuille porte un tableau des séries : focus sur la charge de la première série de la carte |

Hors périmètre : page du format (modale) ; séparateur sous « Charge » (Tabata, 30/30, HIIT seulement, extension non demandée).

## Modifications

- `FormatTables.tsx` : `tableCellOrder` en bloc, puis ligne, puis colonne ; `charged = loadOn` ; `withSheetFields(cells, row, rest)`.
- `FormatModelScreen.tsx` : `keyboardChained` pour tout format déplié ; focus de la première charge de la carte ; demande abandonnée après 1 s si la case n'est pas rendue.
- `ExecutionParametersSheet.tsx` : « Avec » appelle `focusLoad` même quand la feuille affiche un tableau des séries.
- Tests :
  - `formats.recette0611` : ordre mouvement par mouvement (Tabata, Renforcement, Death by, AMRAP, EMOM), `withSheetFields` ;
  - `mouvementsFormats0612` : focus de la charge de la carte pour les 11 formats.

## Comparaison historique

Évolution validée, pas une régression. L'ordre colonne par colonne venait de D-673 (4) (10/12, matin) ; il est remplacé par la règle de la recette iPhone du soir. Aucun succès antérieur n'est reclassé.

## Preuves et tests

- `tsc --noEmit` : OK.
- `jest --maxWorkers=1 FormatModelScreen ForTime formats Format` : 883 réussis. Les 10 échecs sont dans `app/__tests__/formatsWindowRoute.test.tsx` ; ils échouent aussi avec les sources de `HEAD` (vérifié en remettant les trois fichiers source).
- `mouvementsFormats0612`, `formats.recette0611`, `d603` : 72/72.
- Non exécuté : la suite complète (arrêt précédent du système faute de mémoire).

## À vérifier sur iPhone

- Pour chaque format déplié :
  - Suivant / Précédent dans le tableau et vers la feuille ;
  - « Avec », puis clavier sur la charge de la carte.

## État Git

Le commit de livraison contient ce rapport ; il est poussé sur `feat/formats-presentation-champs`.
