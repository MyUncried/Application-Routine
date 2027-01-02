# 2027-01-02 — REPLANIFIEES-COMPTAGE-ROUTINE-RETIREE

- **Objectif** : appliquer les décisions de Hermann du 02/01/2027 (classe B) — séance replanifiée comptée à la place de la manquée (frise, liste) ; routine d'origine retirée du programme (séances replanifiées non faites supprimées, ligne gardée seulement avec une séance exécutée, plus de ligne à part).
- **Branche / départ** : `integration/fortime-programmes-20261211`, `cea4a4f2a` (worktree temporaire).
- **Périmètre demandé / traité** : décompte de la frise et de la liste ; suppression/terminaison d'une routine depuis le programme ; lignes de la frise. Traité en entier, sauf « Retirer » (À CLARIFIER, spec du lot).

## Constats
- La frise et la liste comptaient la manquée et sa replanifiée ; le décompte par routine ignorait les replanifiées (autre routine).
- « Supprimer » depuis le programme laissait les séances replanifiées non faites ; une routine jamais commencée dont seule la replanifiée était faite était supprimée réellement.
- Le tableau de bord (`periodItemsOf`) appliquait déjà D-721 : inchangé.

## Modifications
- `src/features/programs/programPlanModel.ts` : marque `replaced` ; décompte sans elle, replanifiées incluses dans la routine d'origine ; routine ponctuelle sans origine dans le programme écartée.
- `src/features/programs/planDescription.ts` : liste sans la manquée remplacée.
- `src/features/planning/PlanningService.ts` : `deleteRoutine(…, { withReplacements })` — replanifiées suivent la routine ; fin à la dernière séance exécutée.
- `src/features/programs/ProgramService.ts` : suppression depuis le programme avec `withReplacements`.
- `src/features/programs/ProgramSheetScreen.tsx` : « Terminer » proposé si une replanifiée est exécutée.
- Tests : `replanifiees.frise.test.tsx` (cas remplacé + décompte), `routineRetiree.replanifiees.test.ts` (nouveau, SQLite), `programLot1.persistence.test.ts` (fin à la dernière séance).
- Doc : `_bmad-output/REPLANIFIEES-COMPTAGE-ROUTINE-RETIREE/spec.md`, patch registre préparé non appliqué.

## Preuves et tests
- `jest --maxWorkers=2 src/features/programs src/features/planning` : 1199 passés, 3 échecs — `ProgramCreationAbandon.integration` (connu, antérieur), `programLot1.persistence` (attendu, corrigé : PASS), `CalendarWeekScreen.integration` « recette 3 » (échec sous charge ; PASS seul et en `--maxWorkers=1`, 46/46).
- Tests ciblés : 7/7 ; `tsc --noEmit` : propre ; eslint : 0 erreur (avertissements antérieurs).

## Hypothèses non démontrées / hors périmètre
- « Retirer » et début de ligne : À CLARIFIER (spec).

## Vérifications sur iPhone
- Frise/liste : nombre de séances inchangé après une replanification ; manquée recomptée après suppression de la replanifiée.
- Supprimer une routine avec replanifiée non faite : elle disparaît ; avec séance exécutée : ligne jusqu'à la dernière séance exécutée.

## Commit final / état Git
Voir le commit qui contient ce rapport sur `integration/fortime-programmes-20261211`.

## Complément du 02/01/2027 — réponses de Hermann (« Retirer », début et fin de la ligne)

- Départ : `02b51a697` ; worktree temporaire.
- « Retirer » : routine avec une séance faite (initiale ou replanifiée) — terminée à la date du retrait, gardée dans le programme (comme « Terminer ») ; sans séance faite — détachée, séances replanifiées non faites supprimées (`PlanningService.hasStartedSlot`, `deleteReplacements` ; `ProgramService.commitEdit`, `detachRoutine`).
- Fin de ligne : « Supprimer / Terminer / Retirer » terminent à la date du retrait (date du jour) — retour de la règle du 26/12/2026 ; la fin « à la dernière séance exécutée » de `02b51a697` est remplacée.
- Début de ligne : date de début de la routine, non modifié par `02b51a697` ni par ce complément (vérifié : `barStart` inchangé).
- Tests : `routineRetiree.replanifiees.test.ts` (6 cas, dont 3 « Retirer »), `programLot1.persistence.test.ts` (fin à la date du jour) : 22/22 ; `programActiveCarousel.d721.test.tsx` mis à jour (routine commencée retirée : sa séance faite reste) ; suites programmes + planification : 1 202 passés, 3 échecs — `ProgramCreationAbandon.integration` (connu), `CalendarWeekScreen.integration` recette 1/3 (échouent aussi sur `02b51a697`, sans lien), `programActiveCarousel.d721` (attendu, corrigé : 21/21) ; `tsc` propre ; eslint 0 erreur.
- Registre : patch `registre-replanifiees.patch` complété (réponses), toujours préparé non appliqué ; `git apply --cached --check` OK.
- À vérifier sur iPhone : « Retirer » d'une routine avec et sans séance faite (ligne, points, Agenda).

## Complément du 02/01/2027 (2) — suppression de « Retirer » (Hermann, remplace D-549)

- Départ : `d330270b7` ; worktree temporaire.
- Balayage de la routine : une seule action, « Supprimer » (jamais commencée) ou « Terminer » (commencée, séance replanifiée faite comprise) ; libellés des fenêtres de Hermann (message de suppression : « Ses créneaux à venir sont supprimés. »).
- Retirés : bouton et action d'accessibilité « Retirer », fenêtre de confirmation, état `detaching`, champ `ProgramEdit.detach` et son chemin dans `commitEdit`, logique « Retirer traité comme Terminer » (`hasStartedSlot`, `deleteReplacements`) de `d330270b7`. i18n : clés `detach*` retirées, `routineActionCancel`.
- Conservés : « Rattacher une routine existante » ; `detachRoutine` pour Planifier (programme changé pour « Aucun »), rétabli à son comportement d'origine.
- Tests : cas « Retirer » retirés (`ProgramScreens`, `routineRetiree.replanifiees`, `ProgramService`, `programLot2.bornage` passé sur `detachRoutine`, `programActiveCarousel.d721` rétabli) ; bouton « Terminer » vérifié ; `ProgramService` « p4-rattacher » : 6 créneaux retirés (la routine reste). Suites programmes + planification : 1 199 passés, 3 échecs — `ProgramCreationAbandon` (connu), `CalendarWeekScreen` recette 3 (échoue aussi avant ce lot), `ProgramService` (attendu, corrigé) ; reprise ciblée `ProgramService` + `ProgramScreens` + `routineRetiree` : 139/139. `tsc` propre ; eslint 0 erreur.
- Documentation : registre et contrats d'écran déjà à jour sur la branche de documentation (autre session) ; patch du registre retiré (sans objet) ; patch de la spécification programme-catalogue préparé, non appliqué.
- À vérifier sur iPhone : routine jamais commencée → Supprimer ; routine commencée → Terminer, séances faites sur la frise.

## Complément du 02/01/2027 (3) — « Aucun » dans Planifier (Hermann)

- Départ : `792fb7ed1` ; worktree temporaire.
- `ProgramService.leaveProgram` remplace le détachement seul dans Planifier : séances replanifiées non faites supprimées ; routine jamais commencée détachée (inchangé) ; routine commencée : scission.
- **Moyen de scission** : la routine d'origine (identifiant, séances faites, passages de paliers) reste dans le programme, terminée aujourd'hui ; une nouvelle routine sans programme la continue à partir de la date réglée (au plus tôt aujourd'hui), avec ses réglages, entrées recréées et paliers copiés (`copyLevels`). Limites : occurrences modifiées une à une non reprises ; séance déjà faite aujourd'hui exclue de la suite.
- Écran : à « Aucun », échéances → dates réelles (existant) ; routine commencée : début déverrouillé, aujourd'hui par défaut.
- Tests : `aucunPlanifier.scission` (4), `aucunPlanifier.paliers` (1), `PlanningScreen.integration` « Aucun » (échéances → dates modifiables), `programActiveCarousel.d721` (séance faite toujours comptée). Suites programmes + planification : 1 206 passés, 2 échecs déjà présents avant ce lot (`ProgramCreationAbandon`, `CalendarWeekScreen` recette 3). `tsc` propre ; eslint 0 erreur.
- Documentation : patch registre préparé, non appliqué ; aucune formulation contraire dans les contrats.
- Non automatisé : début déverrouillé d'une routine commencée dans l'écran (vérifié sur iPhone).

## Complément du 02/01/2027 (4) — limites de la scission « Aucun » (réponses de Hermann)

- Départ : `d4e77a8f2` ; worktree temporaire.
- Séances à venir modifiées une à une (heure, contenu) : reprises par la suite hors programme (rang recalculé, entrées renvoyées) ; l'origine terminée ne garde que ses séances commencées.
- Routine sans répétition : jamais scindée. Séance à venir : sort du programme avec elle. Séance faite — **interprétation** : rien à venir, aucune suite, elle reste comptée dans le programme.
- Tests : `aucunPlanifier.scission` 8 cas (3 nouveaux), `aucunPlanifier.paliers`. Suites programmes + planification : 1 210 passés, 1 échec déjà présent (`ProgramCreationAbandon`). `tsc` propre ; eslint 0 erreur.
- À vérifier sur iPhone : séance modifiée pour un jour, reprise par la routine hors programme.
