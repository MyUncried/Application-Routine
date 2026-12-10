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

## Reprise — vidéo de recette du 10/12/2026, 13:33 (ligne disparue après un dépôt)

**Constat (vidéo `ScreenRecording_12-10-2026_13-33-42_1.mp4`, planches à 8 images/s).** Le libellé est bien aligné sur le texte des cartes. Après le dépôt d'EMOM dans le Circuit (≈ 2,2 s), « Repos entre les tours » disparaît. Le fond du Circuit garde sa place, vide sous EMOM. La ligne ne réapparaît qu'au geste suivant (≈ 4,6 s).

**Comparaison historique.**
- Le défaut a été introduit par `71da4c4c6`, qui place la ligne en permanence dans une vue translatée par `motion.bottom`. La vidéo est postérieure à ce commit (10:59).
- Avant ce commit, la ligne n'avait aucune translation : elle était en retard pendant le geste, mais ne disparaissait jamais.
- Attribution : démontrée pour l'introduction, c'est-à-dire que la seule modification de cette ligne est l'enveloppe. Le mécanisme exact est plausible et non prouvé sur appareil : au dépôt, le registre renouvelle ses valeurs (`e4-deplacement@v5`) et la vue translatée garde la translation de l'aperçu, qui cache la ligne sous la carte suivante.
- Les autres éléments du bord bas, le fond (`layered`) et la queue du rail (`LayoutRailTail`), n'utilisent ces translations que pendant le geste (`motion.active`). Ils ne présentent pas ce défaut.

**Correction (classe D, aucun document).** `RestLineShift` enveloppe la ligne dans la translation seulement pendant le geste. Au repos, la ligne est rendue sans enveloppe : la vue est neuve et ne porte aucune translation résiduelle. C'est le même principe que pour le fond et le rail.

**Tests.**
- Nouveau test dans `CompositionScreen.recette2.test.tsx` :
  - au repos, aucune translation ;
  - pendant l'aperçu, la ligne suit le bas du fond (translation > 0) ;
  - après le dépôt, l'enveloppe est retirée.
- `arbitrages0312` : le test de 11:00 est ajusté, avec annotation de remplacement. Il vérifie qu'il n'y a pas de translation au repos.
- `src/features/sessions` : 2151 réussis et 17 échecs. Ces 17 échecs sont identiques sur la base non modifiée `e79fd190e` (worktree temporaire, retiré). Ils sont donc préexistants et sans lien avec cette correction.
- `tsc` : propre pour `sessions/`.

**À vérifier sur iPhone.** Déposer une carte dans un Circuit de plusieurs tours, puis en retirer une : la ligne doit rester visible à sa place après chaque dépôt.
