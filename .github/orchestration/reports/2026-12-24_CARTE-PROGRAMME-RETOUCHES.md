# 2026-12-24 — CARTE-PROGRAMME-RETOUCHES

## Objectif

Retouches de la carte du catalogue des programmes (« bloc photo en coin », PROG 7f), demandées par Hermann le 24/12/2026 :

> « Écran catalogue du programme : - Augmente un peu la hauteur des cadres et la taille du texte à l'intérieur et du nom des phases (utilise la taille de la date) - mets "Programme Libre" lorsqu'il n'y a pas de format - il faut repositionner la pastille sur la deuxième ligne sous le nom du programme, on ne la voit pas où elle est »

## Départ

- Branche `feat/carte-programme-retouches-20261224`, créée depuis `origin/integration/fortime-programmes-20261211` à `24c7ca819`.
- Périmètre demandé = périmètre traité : la carte (`ProgramCatalogueCard`), sa frise (`ProgramCatalogueFrieze`, `catalogueFriezeLayout`) et les libellés VoiceOver des trois listes qui l'affichent.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : photo, dégradé, durée, séances faites et barre sur la photo ; nom ; symbole de la douleur ; bouton radio de « Rattacher un programme » ; règle « nom entier ou absent » de la frise ; couleurs des bandes et du statut ; reste de l'écran.
- **CHANGE** : bandes de 12 → 16 ; durée 7 → 12 et nom 9/7 → 12/10 (taille des dates) ; ligne « Programme libre » si le format est inconnu (carte et VoiceOver) ; pastille du statut déplacée de la photo vers la deuxième ligne, devant les dates.
- **FORBIDDEN** : tout autre élément de la carte ou de l'écran.

## Constats et choix

- « Cadres » compris comme les bandes de la frise ; « la taille de la date » = 12 (dates de la carte). Petites capitales du nom à 10 pour garder le rapport précédent [interprétation].
- Libellé : « Programme libre », libellé existant du format (la demande écrit « Programme Libre »).
- Pastille : la deuxième ligne sous le nom est celle des dates ; la pastille est placée devant elles. Elle suit maintenant le texte agrandi d'iOS comme les autres textes de droite.
- Conséquence sur la frise : avec des noms plus grands, moins de noms tiennent (maquette « Saison triathlon » : « Récupération » cède la place à « Spécifique »).

## Synchronisation code / documentation

Classe B. Documents annotés : registre (chapitre 07, entrée « Catalogue des programmes — carte « bloc photo en coin » », paragraphe « Retouches du 24/12/2026 »), chapitre 13 (CE-PROG-01), DSF des programmes.

## Fichiers modifiés

- `src/features/programs/ProgramCatalogueCard.tsx`
- `src/features/programs/ProgramCatalogueFrieze.tsx`
- `src/features/programs/catalogueFriezeLayout.ts`
- `src/features/programs/ProgramCatalogue.tsx`, `src/features/programs/ProgramCopySourceScreen.tsx`, `src/features/planning/ProgramChoiceSheet.tsx` (VoiceOver)
- `src/features/programs/__tests__/ProgramScreens.test.tsx`, `src/features/programs/__tests__/catalogueFriezeLayout.test.ts`
- Documentation citée ci-dessus et ce rapport.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `npx jest --maxWorkers=2 src/features/programs src/features/planning/__tests__/ProgramChoiceSheet.test.tsx` : 42 suites, 466 tests, tous verts.

## À vérifier sur iPhone

- Lisibilité de la pastille sur fond clair (couleurs à 60 % conservées).
- Hauteur de la frise et place des noms de phases.

## Commit final et état Git

Voir le commit de livraison sur la branche et la fusion dans l'intégration (compte rendu de la session).

## Complément — cycles avec allègement (24/12/2026)

Demande de Hermann : identifier les cycles de charge par leur nom dans la frise ; allègement de la couleur de sa charge en plus clair (thème à couleurs différentes), ou une couleur de charge et une plus claire pour l'allègement (thème monochrome).

- **PRESERVE** : couleurs des autres formats ; règles de la frise pour les autres formats ; thèmes eux-mêmes.
- **CHANGE** : `phaseColorMap` reçoit les rôles charge / allègement (D-711) ; nouveaux `phaseLightColor`, `phaseCycleRoles`, `MONOCHROME_PHASE_THEMES` ; écran du programme, frise de création et carte du catalogue les utilisent ; frise du catalogue : allègements sans nom.
- **FORBIDDEN** : couleur du programme dans le Journal (non citée, inchangée).
- Choix non arbitrés : monochrome, charge = 4e couleur et allègement = 2e ; autre thème, allègement = charge + 50 % de blanc.
- Classe B : registre, entrée « Cycles avec allègement — noms et couleurs des phases (24/12/2026) ».
- Tests : `cyclesAllegement2412.test.ts` (4 tests) ; `npx jest --maxWorkers=2 src/features/programs src/domain/programs src/features/planning` : 89 suites, 967 tests verts (1 ignoré) ; `tsc` propre.
- À vérifier sur iPhone : contraste de l'allègement clair sur le fond de la carte (thèmes Doux et Océan surtout).
