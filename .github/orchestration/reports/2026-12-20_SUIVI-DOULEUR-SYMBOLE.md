# 2026-12-20 — SUIVI-DOULEUR-SYMBOLE

## Mission
« Suivi de la douleur : symbole et emplacements (20/12/2026) » : symbole partagé `icon/suivi-douleur` à quatre emplacements ; ligne « Suivi de la douleur » dans la carte de création et la modale des dates, retirée de l'écran du programme ; mention dans la phrase de synthèse.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `2abc2db3a`. Source : `origin/docs/programmes-paliers-reconciliation-20261210` @ `cde2850c0` ; Figma `15429:3470` et ses instances (lecture seule).

## Périmètre traité
- Partie 2 (ligne, phrase, consentement) : déjà livrée le 20/12 (`d0355f654`, consentement `13ce4cc9c`) et conforme à la demande ; non modifiée, couverte par les tests existants (ligne absente de l'écran, présente avant « Thème de couleurs », mention bleue qui ouvre la modale, consentement à la première activation).
- Partie 1 : symbole partagé `PainTrackingSymbol` (icône `pain-tracking` = export SVG Figma, attributs racine retirés, tracé inchangé), non touchable :
  - Profil › Confidentialité : après le titre de section, 22, écart 10, décoratif ;
  - carte de création / modale des dates : après le libellé, 20, écart 6, décoratif, interrupteur toujours à droite ;
  - liste des programmes : après le nom, 22, écart 6, seulement si le suivi est activé ; « Suivi de la douleur activé » ajouté au libellé VoiceOver de la carte ;
  - vue Routines : après le nom dans l'en-tête de groupe, 20, écart 8, une fois par programme, « Suivi de la douleur activé » ; dates toujours à droite ;
  - écran du programme : aucun symbole.

## PRESERVE / CHANGE / FORBIDDEN
Voir `_bmad-output/programmes-carte-dates-douleur-fin/spec-symbole-douleur.md`. PRESERVE vérifié par les suites existantes (125/125) : ligne, phrase, consentement, date de fin, alignements.

## Constats
- Effet de bord : `ProgramCard` sert aussi à « Rattacher un programme » ; le symbole y apparaît aussi (même carte).
- Écart de la liste des programmes : boîte de texte fixe dans Figma ; 6 retenu, comme la carte de création.

## Synchronisation
Classe A : règle écrite au registre ch. 07 et dans DSF-PROGRAMMES (branche docs @ `cde2850c0`). Aucun document modifié, aucun patch.

## Preuves et tests
- Nouveaux tests : `ProgramNew.d704` (ligne de la carte), `ProgramScreens` (liste : présence conditionnelle, taille, écart, VoiceOver ; écran du programme sans symbole ; profil), `JournalScreen.integration` (en-tête de groupe, une seule occurrence, dates à droite).
- `jest ProgramNew.d704 + ProgramScreens + JournalScreen.integration` : 125/125 PASS ; `ProgramAttachSheet` : 4/4 PASS.
- `tsc --noEmit` OK ; `eslint` sur les fichiers touchés OK.
- Aucune migration de données.

## Hypothèses non démontrées
Rendu sur iPhone (finesse du trait de 0,5 à 20/22 pt, alignement vertical) non vérifié.

## Vérifications sur appareil
Cahier « Recette Programmes lot 2 », points 217 à 219.

## Fichiers modifiés
`assets/icons/icon-suivi-douleur.svg` (nouveau), `src/features/programs/PainTrackingSymbol.tsx` (nouveau), `src/shared/ui/KodjoIcon.tsx`, `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`, `src/features/programs/PrivacyScreen.tsx`, `ProgramCatalogue.tsx`, `ProgramSheetScreen.tsx`, `src/features/planning/JournalScreen.tsx`, tests des trois suites, spec BMAD.

## Commit final
Code : `d00eade58`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée sur origin, sans fusion, rebase ni force-push.
