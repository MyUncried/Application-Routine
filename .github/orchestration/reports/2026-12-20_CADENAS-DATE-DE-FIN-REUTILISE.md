# 2026-12-20 — CADENAS-DATE-DE-FIN-REUTILISE

## Identifiant et objectif
Hermann, 20/12/2026 : « Réutilise le cadenas qu'il y a sur l'écran du programme ». Le cadenas de « Date de fin » (carte de création et modale des dates) devient celui de l'écran du programme.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214` @ `8ca90013e`.

## Périmètre demandé / traité
Le rendu du cadenas de la carte, et uniquement lui.

## Constats
Ce point tranche l'interprétation C2 de CARTE-DATES-DOULEUR-FIN. Le cadenas de l'écran est un glyphe dessiné, `LockGlyph` : anse et corps bleus, 10 × 12.

## Modifications réalisées
- `LockGlyph` reçoit deux paramètres facultatifs : `open` (anse relevée) et `color`.
- `EndLock` l'utilise :
  - fermé pour une fin fixe, ouvert pour une fin libre ;
  - bleu, ou gris quand il est non touchable.
- Les symboles iOS `lock` / `lock.open` et l'import `@expo/ui` correspondant sont retirés.
- PRESERVE : cadenas de l'écran (appel sans les nouveaux paramètres, rendu identique), libellés VoiceOver, bascule, états grisés, règles de fin.

## Synchronisation code / documentation
Classe A : le registre D-633 demande « Même symbole que sur l'écran du programme ». La décision est consignée dans `_bmad-output/programmes-carte-dates-douleur-fin/spec-carte-dates.md`.

## Preuves et tests
- Tests du cadenas adaptés : glyphe ouvert / fermé et couleur du corps (bleu ; gris en Objectif date et avec des repos insérés).
- `ProgramScreens` + `ProgramNew.d704` : 104/104 PASS.
- `tsc` OK ; eslint OK.

## Hypothèses non démontrées / iPhone
Rendu de l'anse ouverte et zone de toucher à vérifier : point 213 du cahier « Recette Programmes lot 2 » (version 1797782538-fb47).

## Hors périmètre
Rien d'autre.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`, `ProgramNew.d704.test.tsx`
- `_bmad-output/programmes-carte-dates-douleur-fin/spec-carte-dates.md`

## Commit final et état Git
- Code : `a2994a8bf`, poussé.
- Rapport et alignement de la classe de synchronisation dans la spec : commit documentaire rattaché à `a2994a8bf`.
- Aucune fusion, aucun rebase, aucun force-push.
