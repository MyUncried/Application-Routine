# 2026-12-26 — D-719 : bornes à la phase de charge, semaine allégée selon la même planification

- **Objectif** : appliquer la validation de Hermann (registre ch. 07, D-719, commit `9fa706da3`).
  - Bornes de Début et Jusqu'au : la phase de charge du cycle, pas la semaine allégée.
  - Jusqu'au égal à la fin de la charge suit la fin de chaque charge, même allongée.
  - Les séances de la semaine allégée découlent de la même planification (mêmes jours, même heure), selon « Semaines allégées ».
  - Programme terminé : dernier cycle (déjà en place). Rien avant la création de la routine (déjà en place).
- **Départ** : `fix/d719-bornes-charge` depuis l'intégration `56c2d88e3` (worktree `C:\Dev\KODJO-D719-CH`).

## Modifications
- `CycleSpan` porte `loadEnd` (fin de la charge) ; `cycleSpans` le remplit.
- `occurrences.ts` :
  - fenêtre bornée par la charge ;
  - `CYCLE_END` = fin de la charge de chaque cycle ;
  - la répétition se poursuit dans l'allégée (mêmes jours, même heure). La réduction des séries (D-720) ou la Pause (D-711) s'appliquent comme avant.
  - « Aucune » : pas de séance ajoutée dans l'allégée, une seule séance par cycle (interprétation).
- `PlanningScreen.tsx` : calendriers de Début et Jusqu'au bornés par la charge du cycle affiché ; Jusqu'au par défaut à la fin de la charge.
- Tests : `occurrencesCycleWindow.d719.test.ts`, `PlanningScreen.cycles.d711.test.tsx`.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : routines continues (sans position) ; Pendant ; phrase grise ; réglage des semaines allégées.
- **CHANGE** : bornes ; séances de l'allégée.
- **FORBIDDEN** : autres lignes.

## Synchronisation documentaire
- Classe **B**, registre déjà à jour (`9fa706da3`).
- Les formulations remplacées sont annotées dans le code et les tests.
- Les patchs D-722 et D-719 (cycles suivants) ont été régénérés sur `9fa706da3` ; `git apply --check --cached` OK. Ils sont **préparés, non appliqués**.

## Tests
- `npx jest --maxWorkers=2` : `occurrencesCycleWindow.d719` + `PlanningScreen.cycles.d711` 10/10.
- `tsc --noEmit` : 0 erreur.

## À vérifier sur iPhone
Cahier n° 798 (v2), 799 (v2), 800.

## Fichiers / commit / état Git
- Domaine : `Routine.ts`, `deloadCycles.ts`, `occurrences.ts`.
- Écran : `PlanningScreen.tsx`.
- Deux tests, deux patchs, ce rapport.
- Le commit de ce rapport est fusionné dans l'intégration.
