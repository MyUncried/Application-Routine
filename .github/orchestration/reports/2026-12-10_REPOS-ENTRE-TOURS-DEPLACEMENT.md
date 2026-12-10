# Ligne « Repos entre les tours » : suivi du déplacement et alignement du texte — 10/12/2026

## Mission

- Demande de Hermann, en conversation, après la recette de `e4-deplacement@v5` :
  - « déplacement de au dessus ou sous un circuit déplié, la ligne de repos entre les tours se déplace après » ;
  - « il faut que le texte soit aligné à gauche avec les autres textes ».
- Branche : `feat/distance-lot-1-socle-exercice-libre` (PR #468). Commit de départ : `c5d40ea65`.

## Analyse historique (règle du 06/10)

- La ligne a été introduite par `9ff239050` (03/12, D-638).
  - Dès l'origine, elle n'est portée par aucune translation. Pendant l'aperçu d'un glisser, le fond et le rail du Circuit suivent `motion.bottom`, mais pas la ligne : elle ne rejoint sa place qu'au rendu de la nouvelle disposition, après le lâcher.
  - Défaut présent depuis l'introduction, et non une régression de `c5d40ea65` (`e4-deplacement@v5`). Attribution **démontrée** par lecture du code ; sa détection est plus récente.
- Le libellé est placé à `SEQUENCE_LABEL_INSET + CARD_OUTSET` depuis `9ff239050`, c'est-à-dire à l'abscisse des bornes (« Compte à rebours »).
  - La DSF (D-638, §1, reprise dans l'en-tête de `CircuitRestLine.tsx`) prescrit « libellé à l'abscisse du texte des cartes ».
  - Écart à la règle écrite, présent depuis l'origine.

## Modifications

- `CompositionScreen.tsx` :
  - la ligne est enveloppée dans un `Animated.View` translaté par `motion.bottom` ;
  - `labelInset` passe à `OCCURRENCE_CARD_TEXT_LEFT`, soit 60 depuis le bord des cartes.
- `OccurrenceCard.tsx` : export de `OCCURRENCE_CARD_TEXT_LEFT`. La valeur est inchangée.
- Test ajouté dans `CompositionScreen.arbitrages0312.test.tsx`.

## Synchronisation code / documentation

- Alignement : classe **A** (conformité à D-638, DSF §1). Aucun document modifié.
- Suivi du bas du Circuit : classe **D** (rendu).

## Tests

- `npx jest --maxWorkers=2` sur `CompositionScreen*`, `Circuit*` et `OccurrenceCard*` : 859 réussis.
- 3 échecs, ceux qui existaient déjà (D-511, T01-S10, R-7), vérifiés sur la base dans la mission `2026-12-10_E4-DEPLACEMENT-V5`.
- `arbitrages0312` : 19 réussis.
- `tsc --noEmit` : aucune erreur dans `src/features/sessions/`.

## Hors périmètre

- Les points d'arrêt rendus en fin de Circuit (`LayoutStopRows`, position finale) ne suivent pas `motion.bottom` non plus. Rien n'a été observé à leur sujet ; ils ne sont pas modifiés.

## À vérifier sur iPhone (8081)

- Ces deux points sont visuels. Hermann les vérifie en direct ; ils ne sont pas ajoutés au cahier.
- Déplacer une carte au-dessus puis au-dessous d'un Circuit déplié de plusieurs tours : la ligne doit suivre le bas du Circuit.
- Le texte « Repos entre les tours » doit être aligné sur le nom des cartes.
