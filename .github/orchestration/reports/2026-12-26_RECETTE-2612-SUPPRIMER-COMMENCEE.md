# 2026-12-26 — RECETTE-2612-SUPPRIMER-COMMENCEE

## Mission

Réponse de Hermann (26/12/2026) au point À CLARIFIER du rapport `2026-12-26_RECETTE-2612-RETRAIT.md` :

> 1. Non, les paliers manuels ne sont toujours pas affichés et ne doivent pas être convertis.
> 2. Non : ne la fais pas quitter le programme. Routine commencée (au moins une séance réalisée) : « Supprimer » la termine à la date du jour, sans la détacher. Créneaux à venir retirés ; elle reste sur la frise avec ses seules séances réalisées, qui continuent de compter dans le tableau de bord (D-717) ; ses séances prévues après l'arrêt sortent du N. Confirmation : « Terminer la routine ? Ses séances réalisées restent dans le programme. » Routine jamais commencée : suppression réelle, inchangée. Même principe que D-718.
> 3. je ne sais plus.

- Branche `fix/recette-2612-supprimer-commencee`, créée depuis `integration/fortime-programmes-20261211` @ `75cb05212`.
- Points 1 et 3 : rien à modifier (paliers manuels non affichés, inchangé ; point c tronqué abandonné).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : suppression réelle d'une routine jamais commencée et sa confirmation ; suppression depuis le Journal (D-537 / D-540) ; « Retirer » ; séances réalisées et historique.
- CHANGE : routine commencée supprimée depuis le programme — répétition arrêtée à la date du jour (échéance de fin oubliée), créneaux non commencés retirés, rattachement au programme conservé ; confirmation « Terminer la routine ? » / « Ses séances réalisées restent dans le programme. » / « Terminer ».
- FORBIDDEN : détacher la routine ; supprimer une exécution ; convertir les paliers manuels.

## Modifications

- `PlanningService.deleteRoutine(routineId, { endOn })` : option `endOn` (fin de répétition ramenée à cette date si elle est plus tardive, `endMilestone` à `null`). Sans l'option (Journal) : inchangé.
- `ProgramService.deleteRoutine` : passe `endOn: today()` ; le détachement ajouté par `ff255c62c` est retiré.
- `ProgramSheetScreen` : routine commencée (première séance réalisée, `firstRealizedDates`) → confirmation « Terminer la routine ? ».
- i18n fr/en : `endRoutine`, `endRoutineTitle`, `endRoutineMessage`.
- Tableau de bord D-717 : non modifié ; les séances prévues après l'arrêt n'existent plus (répétition arrêtée, créneaux retirés), elles sortent donc du N.

## Synchronisation code / documentation

- Classe B (décision explicite de Hermann). Nouvelle décision D-722 (numérotation technique, D-719 à D-721 déjà employés hors registre).
- Le registre n'existe que sur `docs/programmes-paliers-reconciliation-20261210` : patch `_bmad-output/recette-2612-supprimer-commencee/integration-documentaire-registre.patch`, vérifié (`git apply --cached --check` sur un index temporaire à la tête `8a200e84e`…) — **préparé, non appliqué**.
- Formulations remplacées annotées dans le code et le test (« [… — remplacé] »).

## Tests (seulement ceux qui couvrent les fichiers modifiés)

- `npx tsc --noEmit` : 0 erreur.
- `programLot1.persistence.test.ts` : 16/16 (test de la routine commencée mis à jour : toujours rattachée, fin au jour, séance réalisée seule restante).
- `ProgramScreens.test.tsx`, tests de suppression : 2/2 (routine jamais commencée inchangée ; nouvelle confirmation « Terminer la routine ? »).

## Hypothèses non démontrées / limites

- « Commencée » à l'écran = au moins une séance réalisée (`firstRealizedDates`) ; côté service, la règle du Journal retient toute occurrence commencée. Une routine dont la seule séance est commencée mais non réalisée garde la confirmation de suppression, et le service la termine quand même. Non tranché, non demandé.
- Pas de vérification sur iPhone.

## À vérifier sur iPhone

- Ligne du cahier « Supprimer une routine commencée » (version suivante).

## Fichiers modifiés

- `src/features/planning/PlanningService.ts`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- `src/features/programs/__tests__/programLot1.persistence.test.ts`, `ProgramScreens.test.tsx`
- `_bmad-output/recette-2612-supprimer-commencee/integration-documentaire-registre.patch`
- ce rapport

## Commit et état Git

Commit de cette branche contenant ce rapport, fusionné dans `integration/fortime-programmes-20261211`.
