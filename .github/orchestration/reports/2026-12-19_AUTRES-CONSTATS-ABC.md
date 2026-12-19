# Mission AUTRES-CONSTATS-ABC — recette du 19/12/2026, « Autres constats » a), b), c)

- **Objectif** : mettre en œuvre les trois demandes de Hermann inscrites dans « Autres constats » du cahier « Recette Programmes lot 2 ».
- **Branche** : `programmes/lot-5-paliers-20261214` (worktree `C:\Dev\kodjo-programmes-lot2`).
- **Commit de départ** : `8a5129f22`.

## Périmètre demandé (recopié du cahier)

a) Écran Paliers : au moins un palier et aucun paramètre suivi → coche grisée, phrase grise sous le tableau « Ajoute un paramètre pour enregistrer les paliers. » ; sans palier, enregistrement possible.
b) Planifier une séance, Pendant en mois : un mois se compte depuis la date de début (19/12 + 1 mois → 18/01) ; dans un programme, fin ramenée au multiple du rythme des phases le plus proche (égalité : le plus long), « Pendant » affiche la durée réelle ; hors programme, décompte des mois seul.
c) Écran Programme, carte de la routine, glisser à gauche : garder « Retirer » (D-549), ajouter « Supprimer » (rouge) ; confirmation native « Supprimer la routine <nom> ? », « Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées. », bouton destructif ; toucher en dehors annule.

## Inventaire PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : matrice et règles des paliers (Par phase, déclenchement, clavier) ; phrase « Ajoutez un paramètre pour le faire évoluer… » ; roulettes de la planification (jours 31, semaines 52, mois 18) ; « pendant N semaines/jours » ; « Jusqu'au » ; échéances D-698 ; bornage par la période du programme ; « Retirer » et sa confirmation (DecisionDialog) ; croix du programme pour les autres modifications.
- **CHANGE** : coche de l'écran Paliers et phrase (a) ; `endDateForCount`/`monthsCovered` en mois, arrondi au rythme dans `PlanningScreen` (b) ; action « Supprimer » et sa feuille (c) ; migration 071.
- **FORBIDDEN** : nouvelle règle non demandée ; changement de primitive ; changement de la confirmation de « Retirer ».
- Vérification : diff limité aux fichiers listés ci-dessous ; tests existants des éléments PRESERVE verts (RoutineLevelsSheet, PlanningScreen.integration, ProgramScreens).

## Constats et modifications

- a) `RoutineLevelsSheet.tsx` : `noTrackedParameter` (≥ 1 palier, 0 paramètre) grise la coche ; `FadeText` « Ajoute un paramètre pour enregistrer les paliers. » sous le tableau. i18n fr/en.
- b) `Routine.ts` : `monthsEnd` (même quantième N mois plus tard moins un jour ; quantième absent : dernier jour du mois, comme D-543), `monthsCovered` recalculé ; `lastDayOfMonthAfter` conservé pour la migration. `programWindow.ts` : `endOnRhythm`. `PlanningScreen.tsx` : rythme des phases (`periodDays` de la dernière version, brouillon du programme compris) ; Pendant en mois dans un programme → fin arrondie, enregistrée « jusqu'au » ; la roulette garde « mois » et le nombre ; la ligne « Pendant » affiche la durée réelle. Migration 071 (version 71) : routines « pendant N mois » en mois civils → « jusqu'au » leur fin actuelle (début un 1er : inchangées).
- c) `ProgramService.deleteRoutine` (règle du Journal) ; `ProgramSheetScreen.tsx` : action « Supprimer » (`colors.danger`) après « Retirer », action d'accessibilité, feuille d'actions iOS (titre, message, « Supprimer » destructif, annulation par le toucher en dehors) ; Android : `Alert` annulable. Suppression aussitôt ; instantané de la croix mis à jour.

## Hypothèses non démontrées / interprétations

- c) suppression appliquée aussitôt, non rétablie par la croix (comme le Journal). Paliers d'une routine supprimée : si des paliers d'autres routines ont été modifiés puis la croix touchée, la restauration des paliers porte sur les routines de l'instantané (non testé pour une routine supprimée).
- b) roulette gardée en mois dans un programme (choix technique pour permettre « 2 mois »).

## Synchronisation code / documentation

- a) Classe B ; spec-d703 ; registre des paliers (D-705 et suivantes) sur la branche de documentation : annotation **préparée, non appliquée**.
- b) Classe B ; RM-047a (ch. 10) annoté ; spec-d703.
- c) Classe B ; D-549 (ch. 07) complété ; spec-d703.

## Diagnostic historique

- b) La fin « mois civils » venait d'une interprétation de Claude (recette du 14/12/2026, commentaire `lastDayOfMonthAfter`) ; attribution démontrée ; défaut présent depuis l'introduction de l'unité Mois (14/12), détecté le 19/12.

## Preuves et tests

- `RoutineLevelsSheet.test.tsx` 33/33 (nouveau test a).
- Lot b + version 71 : 59 fichiers, 508 tests ; un échec (`migration059`, ancienne fin en mois civils) corrigé, relancé vert ; `PlanningScreen.integration` 53/53 (test « 1 mois » mis à jour, nouveau test b) ; `planningPendantJusquau`, `programWindow.rythme`, `migration071.pendantMois`, `migration069` verts.
- `ProgramScreens.test.tsx` 84/84 (nouveau test c) ; `ProgramService*` verts.
- tsc sans erreur ; eslint sans erreur (1 avertissement préexistant).
- Migration 071 couverte par Jest, hors recette iPhone.

## Non corrigé / hors périmètre

- 5 échecs préexistants de `ExecutionScreen.suppressionSynthese.test.tsx` (signalés précédemment), non relancés.

## À vérifier sur iPhone

- a) Paliers d'une routine sans paramètre suivi, ajouter P1 : coche grisée, phrase sous le tableau ; retirer P1 : coche active.
- b) Routine d'un programme hebdomadaire, Début 19/12, Pendant « 1 mois » : Pendant « 4 semaines », Jusqu'au 15 janv. ; « 2 mois » : « 9 semaines », 19 févr. Hors programme : 1 mois → 18 janv.
- c) Programme, frise au jour, carte de la routine, glisser à gauche : « Retirer » puis « Supprimer » rouge ; feuille de confirmation ; toucher en dehors : rien ; « Supprimer » : la routine disparaît, séances réalisées conservées.

## Fichiers modifiés

Voir le commit (code : RoutineLevelsSheet, Routine, programWindow, PlanningScreen, ProgramService, ProgramSheetScreen, migration071, migrateDatabase, constants, i18n ; docs : ch. 07, ch. 10, spec-d703 ; tests : nouveaux et version 71).

## Commit final et état Git

Commit de livraison contenant ce rapport ; état Git propre et poussé (voir message final).

## Complément 1 — cahier de recette

Points 173 à 175 ajoutés au cahier « Recette Programmes lot 2 » ; point 176 « Paliers sans paramètre suivi » (constat a) ajouté à la demande de Hermann (« Je ne vois pas de cas de test pour a) »). Aucun fichier applicatif modifié ; aucun test applicable.

## Complément 2 — résultats de recette et point 174

Recette iPhone (19/12) : 173, 175, 176 OK. 174 KO (« je ne peux sélectionner que le chiffre 1 pour l'unité mois »). Diagnostic : bornage existant de la roulette par la fin du programme (`maxEndCount`, mois entiers depuis le début, sans l'arrondi au rythme) ; programme de test se terminant avant début + 2 mois. Cause confirmée par Hermann (« en effet, c'était bien ça »). Décision : « On garde A » — règle actuelle conservée, aucun changement de code ; Hermann change lui-même le statut du point. Aucun test applicable.
