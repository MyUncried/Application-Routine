# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-8

## Identifiant et objectif

Vérifier, à la demande de Hermann, que « Suivi de la douleur » a la même taille et la même police que la phrase de réglage au-dessus : « Visuellement, je ne crois pas que le texte "Suivi de la douleur" soit identique en taille ou police au texte de dessus, tu peux vérifier ».

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `86878a6e9` (recette n° 7).

## Constats

- Phrase de réglage (`ProgramSettingPhrase.tsx`) : Inter Regular 15 (`type.body`, taille 15), interligne 24 ; valeurs en semi-gras bleu.
- « Suivi de la douleur » : Inter Medium 15. La taille était identique, pas la police.

## Modifications réalisées

- `ProgramSheetScreen.tsx` : `painLabel` passe en Inter Regular 15 (`type.body`, taille 15).
- `ProgramScreens.test.tsx` : la vérification porte maintenant sur la taille et la police.
- Spec du lot : R7-4 précisé.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/domain/programs src/shared/i18n` : 33 suites, 342 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Synchronisation code / documentation

Rendu seulement : aucune règle métier. Recopié dans la spec du lot ; aucun document touché.

## Hypothèses non démontrées

L'interligne n'est pas aligné sur celui de la phrase (24) : la ligne de l'interrupteur a sa propre hauteur (42) et centre le texte.

## Vérifications restant à faire sur iPhone

« Suivi de la douleur » et la phrase de réglage ont la même graisse et la même taille.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion.
