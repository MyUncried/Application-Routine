# 2026-12-12 — Liste des unités de la barre du clavier (vérification), marge basse des tableaux des formats

- **Branche / départ :** `feat/formats-presentation-champs`, départ f6d8f90cb.
- **Missions demandées par Hermann le 12/12/2026**
  1. Barre du clavier de saisie des objectifs : un appui court sur l'unité ouvre une liste de 4 boutons : m/km (ou yd/mi), Répétitions, Durée. Règles de masquage, de sélection et de système. PRESERVE : l'appui long (système).
  2. « Tous les formats : la marge en bas de la dernière carte d'un mouvement est trop grande de quelques pixels, vérifie. »

## 1. Liste des unités — déjà livrée, vérifiée

La demande reprend la recette du 11/12 (autres remarques, b). Elle a été livrée le 11/12 par 95d9e7f89 (D-684, prop `unitMenu` de `KeyboardAccessoryBar`) et figure au cahier, ligne n° 429. Aucun code n'a été modifié.

Contrôle règle par règle :

| Règle | Où c'est démontré |
| --- | --- |
| Liste de 4 boutons : m, km, Répétitions, Durée (yd, mi, Répétitions, Durée en impérial) | `KeyboardAccessoryBar.uniteListe1112`, cas paramétré sur les deux systèmes ; `ExecutionParametersSheet.distance` |
| Flèches, « Fermer » et « à l'échec » masqués pendant la liste ; les 4 boutons remplissent la barre | même test (contenu habituel en `display: none`) ; style `slot` : `flexGrow 1`, `flexBasis 0` |
| Unité courante sélectionnée ; un choix change l'unité, referme la liste et rétablit la barre | même test ; `FormatModelScreen.uniteListe1112` (Renforcement, For time) |
| Liste limitée au système courant | test paramétré, aucun bouton de l'autre système |
| Appui court = toujours la liste, plus de bascule m ↔ km | test « appui court en Distance » |
| PRESERVE : appui long = choix du système, puis liste rouverte dans le nouveau système | test « appui long » (barre, feuille, For time) |
| Formats et exercice libre | `FormatModelScreen.uniteListe1112` ; `ExecutionParametersSheet.distance` |

Zone de toucher : chaque bouton fait 36 pt visibles, avec une marge de toucher de 8 pt en haut et en bas, soit 52 pt de haut. La largeur minimale est de 44 pt.

À vérifier sur iPhone : 4 boutons de même taille, lisibilité.

## 2. Marge basse sous le dernier mouvement d'un format déplié

- **Constat (Figma `13638:24364`, EMOM déplié).** Le cadre « Lignes du tableau » va de 314 à 434 ; le dernier mouvement occupe 374 → 434. Le cadre se ferme donc au bas de la dernière ligne, puis 8 pt séparent ce cadre du bas de la carte.
- **Dans le code**, le tableau gardait en plus, à l'intérieur du cadre, le retrait bas de la page du format :
  - 3,5 pt (`TABLE_LAYOUT.bottomInset`) pour les tableaux AMRAP, Death by, objectif / pause et séries ;
  - 4 pt (`BLOCK.bottomInset`) pour les blocs For time.
- **Correction.** Dans le format déplié en place (`InlineTableContext`), ce retrait passe à 0 :
  - nouveau `useInlineTableStyle` / `tableInline` dans `FormatTables.tsx` ;
  - `blockInline` dans `ForTimeBlocks.tsx`.
  La page du format reste inchangée.
- **Synchronisation code / documentation :** classe A (conformité à Figma, rendu). Aucun document modifié. Pas de ligne au cahier, car il s'agit d'un rendu.

## Tests

- `tsc` : propre.
- Barre du clavier : 5 suites (`KeyboardAccessoryBar*`, `FormatModelScreen.uniteListe1112`, `ExecutionParametersSheet.distance`, `ExecutionParametersSheet.keyboard0611`), 41 tests passés sur 41.
- Marge basse : nouveau test dans `CompositionScreen.auditFigma0712`, un cas par format, soit 11 formats. Il passe ; sans la correction, les 11 cas échouent.
- Formats, 19 suites (`FormatModelScreen.*`, `CompositionScreen.auditFigma0712`, `arbitrages0312`, `circuitAutourFormat0412`, `formats.recette0811`) : 233 passés, 32 ignorés, 0 échec.
- Comparaison historique : sans objet. Ni l'une ni l'autre demande n'est une régression : la première était déjà livrée, la seconde est un écart de rendu par rapport à Figma, présent depuis le cadre à liseré du 03/12.

## À vérifier sur iPhone

- Formats dépliés (EMOM, AMRAP, For time, Death by, Tabata…) : le cadre du tableau se ferme juste sous le dernier mouvement.
- Barre du clavier : taille et lisibilité des 4 boutons.

## Hors périmètre

La sélection multiple de l'exercice libre (demande du 11/12) est en cours et non commitée. Ses fichiers sont restés hors de ce commit, et deux tests de `CompositionMovementFlow` sont à analyser.

## Fichiers

- `src/features/sessions/FormatTables.tsx`
- `src/features/sessions/ForTimeBlocks.tsx`
- `src/features/sessions/__tests__/CompositionScreen.auditFigma0712.test.tsx`
- ce rapport
