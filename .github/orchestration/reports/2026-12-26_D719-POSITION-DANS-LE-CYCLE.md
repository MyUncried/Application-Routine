# 2026-12-26 — D-719 : position dans le cycle (KO 796)

- **Objectif** : corriger le KO du cas 796 en appliquant la règle donnée par Hermann (registre ch. 07, D-719, commit `cca97c05d`).
  - Le KO : programme en cycles, routine avec paliers, répétition passée à « Aucune », confirmation, validation : toute la routine disparaissait de la frise.
  - La cause : avec « Aucune », il ne restait qu'une séance, à la date de début, déjà passée.
- **Départ** : `fix/d719-position-cycle` depuis l'intégration `f6f1f9f20` (worktree `C:\Dev\KODJO-D719-POS`).

## Historique (règle du 06/10)
- Le défaut a été introduit avant D-715. Une routine en cycle était une répétition continue (D-711) ; « Aucune » n'y était pas prévue.
- D-715 (`e699628c5`) l'a seulement rendu visible : la confirmation menait à « Aucune ».
- Attribution démontrée par le code de `producedDates` (une seule date sans répétition).

## Modifications
- **Domaine** :
  - `Routine.cycleWindow` : Début et Jusqu'au en jours depuis le début du cycle ; `CYCLE_END` = fin de chaque cycle.
  - `Routine.programCycles` : cycles du programme, fournis au chargement.
  - `cycleSpans` (`deloadCycles.ts`).
  - `occurrences.ts` : séances produites cycle par cycle, position ramenée à la dernière date d'un cycle plus court ; « Aucune » donne une séance par cycle. Rien avant le premier jour de la routine.
- **Base** : migration 077, colonne `routines.cycle_window_json` (`NULL` = routine continue, routines existantes inchangées). `DATABASE_VERSION` 77, assertions de version mises à jour.
- **Dépôt** : enregistrement et lecture de la position ; cycles injectés comme les jours allégés.
- **Service** : position portée par le brouillon, en création et en modification.
- **Écran de planification**, en programme en cycles :
  - Début et Jusqu'au deviennent des dates modifiables, bornées par le cycle affiché (cycle en cours, sinon le premier, sinon le dernier) ; par défaut, début et fin du cycle. L'heure reste modifiable.
  - La ligne « Paliers » est affichée même avec « Aucune » ; pas de confirmation de suppression (D-715 hors cycles seulement).
  - Pendant et la phrase grise sont inchangés.
- **Frise du programme** : routines du brouillon calculées avec les cycles du brouillon.

## Interprétations techniques
- Jusqu'au réglé sur la fin du cycle suit la fin de chaque cycle, même allongé.
- Programme terminé : on affiche le dernier cycle.
- Le premier jour enregistré de la routine reste sa borne : aucune séance avant.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : routines hors cycles ; routines en cycle déjà enregistrées (continues tant qu'elles ne sont pas réenregistrées) ; Pendant ; phrase grise ; semaines allégées.
- **CHANGE** : Début et Jusqu'au en cycle ; « Aucune » en cycle ; ligne Paliers en cycle.
- **FORBIDDEN** : autres lignes.

## Synchronisation documentaire
- Classe **B**. Le registre est déjà à jour (`cca97c05d`).
- Les commentaires de code annotent `[Début « Début du cycle » et Jusqu'au « Fin du cycle », grisés — remplacé.]`.
- Les patchs D-722 et D-719 (cycles suivants) ont été régénérés sur `cca97c05d` ; `git apply --check --cached` OK. Ils sont **préparés, non appliqués**.

## Tests
- `npx jest --maxWorkers=2` :
  - `PlanningScreen.cycles.d711` 4/4 ;
  - `occurrencesCycleWindow.d719`, `occurrences`, `occurrencesDeload.d711` : 26/26 ;
  - `PlanningScreen.integration`, `planningDraft.d698`, `planningDraftRecette1412`, `ProgramScreens`, `migrateDatabase`, `migration072`, `migration073` : 242/242.
- `tsc --noEmit` : 0 erreur.
- Les autres fichiers de test touchés (numéro de version seul) n'ont pas été lancés.

## À vérifier sur iPhone
Cahier n° 796 (v2) à 800.

## Fichiers / commit / état Git
- Domaine : `Routine.ts`, `occurrences.ts`, `deloadCycles.ts`.
- Base et dépôt : `migration077.ts`, `migrateDatabase.ts`, `constants.ts`, `SqliteRoutineRepository.ts`.
- Planification : `PlanningService.ts`, `planningDraft.ts`, `PlanningScreen.tsx`.
- Programme : `ProgramSheetScreen.tsx`.
- Tests ; deux patchs ; ce rapport.
- Le commit de ce rapport est fusionné dans l'intégration.
