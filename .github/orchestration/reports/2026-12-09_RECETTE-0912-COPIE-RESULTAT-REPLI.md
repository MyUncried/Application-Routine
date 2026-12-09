# 2026-12-09 — RECETTE-0912-COPIE-RESULTAT-REPLI

## Identifiant et objectif

Recette iPhone du 09/12/2026, Hermann :
1. « lorsqu'on copie un exercice, il faut retirer l'information "(copie N)" dans le titre de l'exercice. Il n'est plus nécessaire de changer le nom. »
2. « Vérifie si l'affichage de "Résultat mesuré" ne doit pas être adapté aussi, car je me rends compte que l'animation n'est pas en mode tiroir. » (vidéo `ScreenRecording_12-09-2026_11-43-45_1.mp4`)
3. Repli d'une carte : « d'abord on ferme totalement le tiroir sans bouger la carte, puis lorsqu'il est refermé on peut repositionner le compte à rebours en haut si on peut voir toute la composition uniquement, sinon il ne faut rien bouger d'autre. »
4. « l'option glisser gauche "Dupliquer" une carte d'exercice est inactive » — précisé : exercice libre hors Circuit ou dans un Cycle, rien ne se passe à l'écran, mais la copie est enregistrée ; dans un Circuit, la copie apparaît.

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre`, `a95233ca9` (PR #468, sans fusion).

## 1. Copie sans « (copie N) »

- `duplicateActivity` (`composition.ts`) : la copie ne reçoit plus de numéro de copie et n'hérite pas de celui de sa source ; titre identique à la source. Les copies déjà enregistrées gardent leur numéro (non demandé). Duplication de Séance inchangée.
- Classe B. Annotations datées (texte d'origine conservé) : registre D-124 (ch07), RM-021 et règle de duplication (ch10), contrat d'écran de la Composition (ch13).
- Tests : assertions de numérotation remplacées (annotées) dans `composition.test`, `SessionDraft.test`, `sharedCorrection.a13.test`, `CompositionSaveFlow.integration.test` ; trois cas de numérotation passés en `it.skip` « [remplacé le 09/12/2026] ».
