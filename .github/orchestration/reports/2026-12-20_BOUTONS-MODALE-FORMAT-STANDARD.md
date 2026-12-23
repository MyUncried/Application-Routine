# 2026-12-20 — BOUTONS-MODALE-FORMAT-STANDARD

## Mission
Demande de Hermann (20/12/2026) : « Les boutons annuler et valider des modales de programme ne sont pas standards. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `c400c9608`.

## Périmètre demandé / traité
Diagnostic : les modales de programme Période, Repos et Dupliquer utilisent déjà l'en-tête commun `ModalHeader`. Seule la carte de création ouverte depuis un format (D-704, en-tête photo `ProgramFormatHeader`) avait ses propres boutons : cercles blancs de 34 pt avec ombre, croix et coche dessinées en caractères de texte, coche bleue sur fond blanc.
Arbitrage de Hermann (question posée avant le code) : « Oui, boutons standard ». Traité : remplacement par `ModalCancelAction` et `ModalValidateAction`, à la même place sur la photo (haut 12, bords 12).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : photo, dégradé, titre, hauteur de l'en-tête, actions des boutons (croix et coche), libellés VoiceOver, testID, autres modales. Tous inchangés.
- CHANGE : rendu de la croix et de la coche de l'en-tête photo.
- FORBIDDEN : `ModalHeaderActions` et `HeaderCircleAction` (non modifiés).

## Synchronisation
Classe A : le complément du 5/11/2026 (§18–§19) et D-593 imposent le composant commun. Aucun document modifié.

## Preuves et tests
- Nouveau test (`ProgramNew.d704.test.tsx`) : pictogramme partagé de la croix, coche sur cercle bleu de 38 (`colors.wheelActionValidateBackground`), positions conservées, plus de caractères « ✕ » / « ✓ ».
- `jest ProgramNew.d704 + ProgramCreationAbandon.integration` : 23/23 PASS.
- `tsc --noEmit` : OK. `eslint` sur les fichiers touchés : OK.

## Hypothèses non démontrées
Rendu sur iPhone non vérifié (une suite verte ne le prouve pas).

## Vérifications sur appareil
Recette point 216 (`format-boutons-standard`), cahier « Recette Programmes lot 2 ».

## Fichiers modifiés
- `src/features/programs/ProgramFormatHeader.tsx`
- `src/features/programs/__tests__/ProgramNew.d704.test.tsx`

## Commit final
Code : `ed0b4a74c`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée sur origin, sans fusion, rebase ni force-push.
