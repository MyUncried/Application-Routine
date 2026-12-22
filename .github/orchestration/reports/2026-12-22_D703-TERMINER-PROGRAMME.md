# 2026-12-22 — D703-TERMINER-PROGRAMME : dernière phase en fin fixe

## Identifiant et objectif

- Mission : suite de D-703, fin fixe (rapport `2026-12-22_D703-FIN-FIXE.md`, commit `f5a0205ea`).
- Objectif : sur la dernière phase, en fin fixe, proposer « Terminer le programme » à la place de « Terminer la phase », et lever le blocage provisoire.

## Branche et commit de départ

- Branche `programmes/fin-fixe-d703-20261222`, au commit `f5a0205ea`.
- Source : registre ch. 07, D-703, branche `docs/programmes-paliers-reconciliation-20261210`, commit `50eefe8ea`.

## Périmètre demandé et traité

- Dernière phase en cours, en fin fixe : « Terminer le programme ».
  - On reprend l'action et la confirmation de la liste des programmes (PROG 7c).
  - Aucune phase n'est allongée et la date de fin planifiée ne bouge pas.
- Les autres phases sont inchangées : « Terminer la phase » allonge la phase qui suit.
- Le blocage provisoire est levé.
- Les deux points sont traités.

## Modifications réalisées

- `ProgramCatalogue.tsx` : la confirmation PROG 7c est extraite telle quelle dans `ProgramTerminationDialog`. Elle garde les mêmes propriétés et les mêmes identifiants de test, et la liste des programmes l'utilise.
- `ProgramSheetScreen.tsx` :
  - `endsProgram(id)` : la phase est en cours, c'est la dernière, la fin est fixe et le programme est enregistré ;
  - l'entrée du menu et la ligne de la carte deviennent « Terminer le programme » ;
  - le plan vient de `deletionPlan`, puis la confirmation est partagée ;
  - `deleteProgram(id, mode)` est appelé, puis retour à la liste.
- `ProgramPhases.tsx` : propriété facultative `terminateLabel` (par défaut « Terminer la phase »).
- `phaseMutations.ts` : commentaire seulement.
- Libellés : `terminateProgram` (« Terminer le programme », « End program »).
- Tests :
  - `ProgramScreens.test.tsx` : dernière phase en cours → « Terminer le programme », croix qui annule, confirmation, retour, programme terminé ; fin et versions du calendrier inchangées ;
  - phase en cours suivie d'une autre → « Terminer la phase ».
- Spec BMAD D-703 : décision recopiée, et l'À CLARIFIER est marqué résolu.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : confirmation et effets de « Terminer ce programme ? » (tests CE-PROG-03 de la liste, verts) ; « Terminer la phase » des autres phases (test vert).
- CHANGE : dernière phase en fin fixe.
- FORBIDDEN : allonger une phase ou déplacer la fin. Le test vérifie que les versions du calendrier et la date de fin sont identiques.

## Synchronisation code / documentation

Classe **B**. La règle est déjà écrite sur la branche de documentation (`50eefe8ea`) ; rien à appliquer sur la branche de code. La trace est dans la spec BMAD D-703.

## Hypothèses non démontrées

Un brouillon non enregistré de l'écran est abandonné avec le programme. Il n'y a pas de dialogue « Enregistrer ou Annuler » préalable, comme dans la liste.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `npx eslint` sur les fichiers modifiés : 0 erreur.
- `npx jest` sur `ProgramScreens`, `ProgramNew.d704` et `src/domain/programs` : 15 suites, 293 tests, tous verts.

## À vérifier sur iPhone

Programme commencé, en fin fixe, dernière phase en cours : sa carte propose « Terminer le programme ». La confirmation « Terminer ce programme ? » s'affiche, puis le programme est terminé et on revient à la liste.

## Fichiers modifiés

- `src/features/programs/ProgramCatalogue.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/ProgramPhases.tsx`
- `src/domain/programs/phaseMutations.ts`
- `src/shared/i18n/resources/frPrograms.ts`
- `src/shared/i18n/resources/enPrograms.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`
- ce rapport.

## Commit final et état Git

Le commit unique et le push sont indiqués dans le message de livraison.
