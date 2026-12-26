# 2026-12-26 — RECETTE-2612-RETRAIT

## Mission

Recette de Hermann du 26/12/2026, deux écarts :

- **a) (Autres remarques, « Écarts non corrigés »)** : « Dans une programme, glisser gauche, retirer et supprimer une routine qui a déjà commencée, le message de confirmation s'affiche, après confirmation : - supprimer : le cadre de la routine disparaît, rien d'autre ne se passe. La routine reste dans son intégralité. - retirer : le cadre de la routine disparaît, la routine dans frise aussi. » (capture IMG_2078).
- **r2512-routine-rattachee-croix (KO)** : « Retirer l'option "Enregistrer" de la fenêtre de dialogue, ne conserver que "Abandonner" et "Annuler" (remplacer "Abandonner" par "Confirmer" et "Retour" par "Annuler") ».

- Branche `fix/recette-2612-retrait`, depuis `origin/integration/fortime-programmes-20261211` @ `7fa6290f5`.

## Constats

- **Supprimer une routine commencée.** `ProgramService.deleteRoutine` applique la règle du Journal (D-537 / D-540) : les créneaux non commencés sont exclus et la routine devient terminée. Mais elle gardait son `programId`, donc :
  - elle restait dans la liste des routines du programme ;
  - sa barre restait sur la frise jusqu'à la fin de sa répétition ;
  - la frise n'était pas relue (pas de `planReload`), donc ses créneaux à venir restaient affichés.
  Seule la carte de détail disparaissait, ce qui correspond au constat « rien d'autre ne se passe ».
- **Retirer.** Depuis D-716, le retrait se fait dans le brouillon : la routine quitte la liste et la frise, puis elle est détachée à « Enregistrer ». C'est conforme à D-549 et à D-567 (« routine détachée : toutes ses occurrences hors programme »). Je lis le constat de Hermann comme le comportement de référence opposé à « Supprimer », pas comme un écart. Aucun changement.
- **Croix du programme.** Le dialogue « Modifications non enregistrées » proposait « Enregistrer » / « Abandonner » / « Retour » (D-716).

## Règles

- D-712 : Supprimer = confirmation « Supprimer la routine <nom> ? », action immédiate ; « Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées. »
- D-716, « Hors périmètre » : la suppression d'une routine du programme garde son action immédiate.
- D-717 : les indicateurs ne comptent que les routines « actuellement rattachées » ; celles « retirées du programme ou supprimées » ne comptent plus.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - la feuille de confirmation de la suppression ;
  - la suppression d'une routine non commencée, effacée entièrement ;
  - les séances réalisées et l'historique ;
  - le retrait par le brouillon (D-716) ;
  - le titre et le message du dialogue de la croix ;
  - les dialogues A07.
- **CHANGE** :
  - la routine commencée supprimée quitte le programme, et la frise est relue ;
  - les boutons de la croix deviennent « Confirmer » / « Annuler ».
- **FORBIDDEN** : effacer une exécution ou une occurrence commencée ; modifier les autres dialogues.

## Modifications

- `ProgramService.deleteRoutine` : quand la routine existe encore après la suppression (commencée), elle est détachée (`setRoutineProgram(id, null)`) et ses rappels sont rafraîchis. **Interprétation** de D-717.
- `ProgramSheetScreen` :
  - `setPlanReload` après la suppression, pour relire la frise ;
  - dialogue de la croix : `[Confirmer (destructif, quitte sans enregistrer), Annuler (reste)]`, sans « Enregistrer ».
- `frPrograms` / `enPrograms` :
  - `leaveDiscard` « Confirmer » / « Confirm » ;
  - nouvelle clé `leaveCancel` « Annuler » / « Cancel » ;
  - message « Confirmer rétablit le programme… » (au lieu de « Abandonner rétablit… »).

## Synchronisation code / documentation

- **Croix : classe B** (demande explicite de Hermann). Elle remplace la formulation de D-716 « Quitter le programme avec des modifications non enregistrées demande « Enregistrer » ou « Abandonner » (même principe que A07) ».
  - Le registre n'existe que sur `docs/programmes-paliers-reconciliation-20261210`. Patch **préparé, non appliqué**, à ajouter sous la puce de D-716 :
    « [Remplacé le 26/12/2026 (recette, r2512-routine-rattachee-croix, Hermann : « ne conserver que "Abandonner" et "Annuler" (remplacer "Abandonner" par "Confirmer" et "Retour" par "Annuler") ») : la croix d'un programme modifié demande « Confirmer » (abandonne tout) ou « Annuler » (reste) ; « Enregistrer » n'y figure plus.] »
- **Suppression : classe A pour D-712** (créneaux à venir retirés), plus une **interprétation** pour la sortie du programme (D-717). Elle reste à confirmer (voir « À CLARIFIER »).
- Les annotations dans le code sont faites.

## Tests

Seuls les fichiers de test qui couvrent les fichiers modifiés ont été lancés (consigne de Hermann) :

- `npx tsc --noEmit` : 0 erreur (relancé après la mise à jour des tests).
- `ProgramScreens.test.tsx`, `ProgramCreationAbandon.integration.test.tsx`, `programLot1.persistence.test.ts` : premier passage (fichiers entiers, `--maxWorkers=2`) : 122 réussis, 6 échoués.
  - Le test « « Enregistrer » enregistre le programme » est devenu obsolète : il est remplacé par le test « Confirmer » / « Annuler » (« Annuler » reste, rien n'est écrit).
  - Les 5 autres échecs ont été relancés seuls et passent : « croix sans modification », les 2 tests de création abandonnée et « D-703 : programme court ». Leur échec venait de l'enchaînement après un dépassement de délai.
  - Seul « D-703, fin fixe : supprimer une phase » échoue encore, par dépassement de délai (30 s). Cet échec existait avant cette mission (déjà constaté à la livraison D-716B).
  - Nouveau test : suppression d'une routine commencée. Le créneau commencé est conservé, les créneaux non commencés sont retirés, et la routine quitte le programme.
  - Les attentes du dialogue de la croix suivent les nouveaux libellés.

## Hypothèses / À CLARIFIER

- **À CLARIFIER** : une routine commencée supprimée depuis le programme doit-elle quitter le programme (choix appliqué, cohérent avec D-717) ou y rester avec ses seules séances réalisées sur la frise ?
- Effet du choix appliqué :
  - ses séances réalisées passent « hors programme » (D-567) ;
  - devenue terminée et sans programme, elle peut figurer dans la liste « Rattacher une routine existante ».

## Vérifications sur iPhone

- Supprimer une routine commencée depuis l'écran du programme.
- La croix du programme après une modification.

## Fichiers modifiés

- `src/features/programs/ProgramService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/shared/i18n/resources/frPrograms.ts`
- `src/shared/i18n/resources/enPrograms.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/ProgramCreationAbandon.integration.test.tsx`
- `src/features/programs/__tests__/programLot1.persistence.test.ts`
- ce rapport

## Commit et état Git

Commit de la branche `fix/recette-2612-retrait`, poussée ; non fusionnée.
