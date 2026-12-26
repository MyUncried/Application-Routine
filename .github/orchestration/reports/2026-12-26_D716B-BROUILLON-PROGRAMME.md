# 2026-12-26 — D716B-BROUILLON-PROGRAMME

## Mission

Demande de Hermann (26/12/2026), « D-716 incomplet (registre, commit c5f9fc6df) — delta seulement ». Texte exact :

> Constat : programme existant → j'ajoute une routine existante → « Enregistrer » apparaît ; je modifie un palier, je valide Paliers puis la planification → « Enregistrer » disparaît.
>
> Cause : ton commit b187375ad laisse la coche de la planification écrire la routine et ses paliers en base quand elle est ouverte depuis un programme. L'état « modifié » de l'écran du programme se déduit ensuite d'instantanés pris au chargement, qui ne contiennent pas une routine rattachée pendant la session.
>
> À corriger :
> 1. Planification ouverte depuis un programme : sa coche n'écrit rien, elle valide dans le brouillon du programme, paliers compris. Seul « Enregistrer » du programme écrit tout, en une transaction. La croix du programme abandonne tout.
> 2. Bouton « Enregistrer » : affiché dès que le brouillon diffère de l'état enregistré, quelle que soit la fenêtre (routine ajoutée ou retirée, planification, paliers, repos, phases, dates) ; affiché jusqu'à « Enregistrer » ou « Abandonner ». L'état « modifié » se calcule sur le brouillon entier, pas par instantanés de la base.
> 3. Hors programme : la coche de la planification reste l'enregistrement, inchangée.
>
> Test : la séquence du constat ; « Enregistrer » reste affiché jusqu'au bout ; « Abandonner » : ni la routine rattachée ni le palier ne restent.

- Branche : `fix/d716-brouillon-programme`, créée depuis `integration/fortime-programmes-20261211` @ `451b6755d`. Worktree `C:\Dev\KODJO-D716B`.
- Règle : registre, chapitre 07, D-716, complément du 26/12/2026 (commit `c5f9fc6df`, branche `docs/programmes-paliers-reconciliation-20261210`).

## Constats

- Avant cette mission (`b187375ad`), la coche de la planification ouverte depuis un programme appelait `updateRoutine` ou `createRoutine`, puis `saveMatrix` pour les paliers validés.
- L'écran du programme détectait ces écritures en comparant la base à des instantanés :
  - instantanés des routines et des paliers pris au chargement (18/12/2026) ;
  - instantanés pris au rattachement (25/12/2026, M) ;
  - liste des routines créées depuis l'écran (p4-croix).
  - La croix rétablissait ces instantanés.
- Une routine rattachée pendant la session, puis ouverte en planification, était écrite avec ses nouvelles valeurs. La comparaison ne la reconnaissait plus comme modifiée, et « Enregistrer » disparaissait : c'est le constat.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - la coche de la planification ouverte hors programme (Journal, Agenda), qui enregistre comme avant, paliers compris (D-716 du 26/12) ;
  - les contrôles de la planification : validations, collisions « Garder les deux », confirmation des créneaux D-536, créneau dans le passé ;
  - les actions immédiates déjà décidées comme telles : « Terminer la phase » (A07), « Supprimer » une routine (19/12/2026, c) ;
  - le dialogue de la croix (Enregistrer / Abandonner / Retour).
- **CHANGE** :
  - la coche de la planification ouverte depuis l'écran d'un programme rend la routine, telle qu'elle sera, et ses paliers au brouillon du programme ; rien n'est écrit. Cela vaut pour une routine du programme, une routine rattachée, une routine planifiée depuis le programme, et « Modifier les dates » du rattachement ;
  - « Enregistrer » du programme écrit ces routines dans la transaction du programme ;
  - l'état « modifié » se calcule sur le brouillon entier ;
  - les instantanés de la base sont retirés.
- **FORBIDDEN** : changer la coche hors programme ; écrire depuis la planification ouverte depuis un programme.

## Modifications

- `programSheetRelay.ts` :
  - `ProgramRoutineChange` : routine du brouillon, paliers, paliers d'office, paires gardées ;
  - `requestProgramRoutineEdit` / `takeProgramRoutineEdit` : demande déposée par l'écran du programme ;
  - `seedPendingRoutineLevels` : paliers du brouillon repris à la réouverture ;
  - la demande de rattachement porte `programId` et `onRoutineChange`.
- `PlanningService.ts` :
  - `previewUpdate` et `previewCreation` donnent la routine telle que `updateRoutine` et `createRoutine` l'écriraient, mêmes règles, sans écrire ;
  - `createRoutine(draft, id?)` garde l'identifiant provisoire.
- `PlanningScreen.tsx` :
  - avec une demande du programme, la coche appelle `validateInProgram` : aperçu, `onValidate`, fermeture ;
  - la ligne Programme n'est pas proposée, car la routine reste dans ce programme. Voir « Hypothèses ».
- `ProgramSheetScreen.tsx` :
  - état `routineChanges` ;
  - routines du brouillon montrées telles qu'elles seront, dans la liste et le plan ;
  - routines planifiées ici ajoutées à la liste ;
  - synthèse des paliers du brouillon ;
  - `changed` et le dialogue de la croix reposent sur le brouillon ;
  - « Retirer » oublie la modification d'une routine, et une routine planifiée ici n'est pas créée ;
  - « Enregistrer » transmet `routines` à `commitEdit` ;
  - retirés : `levelSnapshotRef`, `routineSnapshotRef`, `attachSnapshotsRef`, `plannedHere`, les relectures de comparaison, les rétablissements à la croix et `routineKey`.
  - La croix supprime encore le programme nouveau enregistré pour planifier ou rattacher (voir « Éléments non corrigés »).
- `ProgramAttachSheet.tsx` : « Modifier les dates » passe par le brouillon.
- `ProgramService.commitEdit` :
  - `routines` sont écrites dans la transaction du programme, avant les rattachements ;
  - un refus annule tout ;
  - les paliers (ou paliers d'office) et les paires gardées sont écrits à la suite, dans le même enregistrement.
- Tests :
  - `ProgramScreens` : 5 tests réécrits sur le brouillon (la coche simulée par `validateFromPlanning`) et 2 ajoutés, dont la séquence du constat ;
  - `ProgramCreationAbandon` : planification simulée sur le brouillon ;
  - `ProgramAttachSheet` : un test D-716 ;
  - `PlanningScreen.integration` : 2 tests (routine du programme ; « + Planifier une séance »).

## Synchronisation code / documentation

- **Classe B.** La source normative est le registre D-716, complément du 26/12/2026 (`c5f9fc6df`, sur la branche documentaire, non fusionnée ici).
- Les règles remplacées sont annotées dans le code et les tests `[… — remplacé]` :
  - instantanés des 17, 18 et 25/12 ;
  - p4-croix ;
  - « Modifier les dates » relu après écriture.

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- Tests ciblés :
  - `ProgramCreationAbandon` et `ProgramAttachSheet` : 10/10 ;
  - `ProgramScreens`, tests touchés et D-703 : 22 réussis, 1 échec. L'échec est D-703 « fin fixe » (dépassement de 30 s), déjà en échec avant cette mission ;
  - `PlanningScreen.integration`, lot 5 Paliers : 8/8.
- Suite complète `jest src/features/programs src/features/planning --maxWorkers=2` : résultat ci-dessous (section « Suite complète »).

## Hypothèses non démontrées

- La ligne Programme de la planification est masquée quand elle est ouverte depuis un programme. Changer de programme depuis là demandait une écriture immédiate ; le retrait se fait depuis l'écran du programme. C'est un choix de Claude, à confirmer.
- Les paliers sont écrits par leur service, dans sa propre transaction, juste après celle du programme et dans le même enregistrement. C'est le même chemin que les paliers de cycle existants. Les inclure dans la transaction du programme demanderait de refondre le service des paliers. Si leur écriture échouait, le programme et les routines resteraient enregistrés.

## Éléments non corrigés ou hors périmètre

- Un **nouveau** programme est encore enregistré au premier « + Planifier une séance » ou « Rattacher » (comportement antérieur), puis supprimé par la croix. Cette écriture ne vient pas de la planification. L'éviter demanderait que la planification fonctionne sur un programme non enregistré.
- « Rattacher » : toucher la date d'une carte ouvre la planification de cette routine candidate, pas encore rattachée. Ce n'est pas « Modifier les dates ». Ce chemin n'a pas changé : il enregistre, comme depuis le Journal.
- La frise des paliers de l'écran du programme lit les paliers enregistrés. Les paliers validés dans le brouillon y apparaissent après « Enregistrer ». La carte de la routine, elle, montre déjà leur synthèse.

## Vérifications sur iPhone

- La séquence du constat sur un programme existant :
  1. rattacher une routine existante ;
  2. modifier un palier ;
  3. valider Paliers, puis la planification.
- Attendu : « Enregistrer » reste affiché. « Abandonner » : ni la routine rattachée ni le palier ne restent. « Enregistrer » : les deux sont enregistrés.
- « + Planifier une séance » depuis un programme, puis la croix et « Abandonner » : aucune routine créée.
- Hors programme (Journal) : la coche de la planification enregistre, comme avant.

## Fichiers modifiés

- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/PlanningService.ts`
- `src/features/planning/__tests__/PlanningScreen.integration.test.tsx`
- `src/features/programs/ProgramAttachSheet.tsx`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramAttachSheet.test.tsx`
- `src/features/programs/__tests__/ProgramCreationAbandon.integration.test.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/programSheetRelay.ts`
- ce rapport

## Suite complète

`jest src/features/programs src/features/planning --maxWorkers=2` : 80 suites exécutées, 848 tests réussis, 1 ignoré, 1 échec. L'échec est D-703 « fin fixe » (dépassement de 30 s), déjà en échec avant cette mission et sans lien avec le brouillon.

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `fix/d716-brouillon-programme`, fusionné dans `integration/fortime-programmes-20261211`.
