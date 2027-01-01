# 2027-01-01 — SEANCES-MANQUEES-ADHERENCE

## Identifiant et objectif
Séances manquées déplacées dans l'écran Adhérence (demande de Hermann du 01/01/2027, classe B ; D-721, D-728, DSF § 5 et § 10 ; Figma `16187:30749`, `16019:30399`). Demande recopiée textuellement dans `_bmad-output/SEANCES-MANQUEES-ADHERENCE/spec.md`.

## Branche et commit de départ
Worktree temporaire `C:\Dev\KODJO-MANQ-ADH`, branche `feat/manquees-adherence-20270101`, partie de `origin/integration/fortime-programmes-20261211` à `f1e1741a4`.

## Périmètre demandé / traité
1. Écran Programme : carte « N SÉANCES MANQUÉES » retirée ; carte « PAR ROUTINE » en lecture seule sous Cumul (réalisées / planifiées sur tout le programme, barre 4 pt réalisées · manquées · à venir, « N routines terminées ⌄ » repliée, mention). — Traité.
2. Écran Adhérence, carte Par routine : créneaux manqués sous leur routine (retrait 12, filet, date, retard, Ignorer · Replanifier · Faire maintenant ; replanifié : « Replanifiée · <date> » + « Modifier »), plus en retard d'abord. — Traité ; code de replanification déplacé (handlers de l'ancienne carte), pas refait.
3. « Faire maintenant » : `ProgramService.replanMissedNow` crée la séance ponctuelle aujourd'hui à la minute en cours, liée au créneau (`replacesSlot`), puis lance l'exécution rattachée à son créneau ; si une replanifiée à son tour manquée existe, elle est déplacée à maintenant (pas de doublon). — Traité.
4. Verdict : lien « N séances manquées à traiter → » qui défile jusqu'à Par routine. — Traité. Le verdict en tête n'existait pas dans le code : mis en œuvre d'après la DSF § 10 (revue de Hermann du 01/01/2027), ainsi que les lignes de routine sans chevron ni navigation (même revue).

PRESERVE vérifié par les tests existants restés verts : règles et taux de l'Adhérence, recommandation en pied de Par routine, « Ignorer » compté comme manquée.

## Constats
- DSF § 5 / § 10 et registre (ch. 07) déjà à jour sur `docs/programmes-paliers-reconciliation-20261210` (commits `c56e76691`, `8ece4e449`, autre session).
- Une phrase du registre (revue du 01/01) envoie encore le lien du verdict « vers la carte Séances manquées de l'écran Programme ».

## Preuves et tests
- `npx tsc --noEmit` : propre.
- eslint sur les fichiers modifiés : 0 erreur (avertissements préexistants seulement).
- Jest `--maxWorkers=2` : `ProgramDashboardScreen.test.tsx` 37/37 ; `programDashboard.test.ts` 48/48 ; nouveau `faireMaintenant.manquees.test.ts` (SQLite réel) 2/2 ; ensemble `src/features/programs`, `src/shared/i18n`, `seancesReplanifiees.d721` : 851/853, les 2 échecs étant les échecs connus préexistants `hardcodedUserText` (programPerfWorld.ts) et `ProgramCreationAbandon.integration`, sans rapport avec ce lot (déjà listés dans le rapport SEANCES-REPLANIFIEES).
- Tests ajoutés : compteurs réalisées / planifiées / manquées / à venir par routine, routines terminées, séance replanifiée comptée à la place du créneau, ordre des créneaux, formulations du verdict (exemples de la DSF), nombre « à traiter », « Faire maintenant » → `replacesSlot`, défilement du lien, retrait 12, absence de navigation.

## Hypothèses non démontrées / interprétations
Listées dans la spec du lot (formulations du verdict hors exemples DSF, replanifiée à son tour manquée = à traiter, ordre des lignes Par routine, « routines terminées » repliée par défaut, programme terminé = date seule sans action, ratio à côté du taux conservé).

## Modifications réalisées (fichiers)
- `src/features/programs/programDashboard.ts` (routineProgress, adherenceVerdict, untreatedMissedCount)
- `src/features/programs/ProgramService.ts` (replanMissedNow)
- `src/features/programs/ProgramDashboardScreen.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- tests : `ProgramDashboardScreen.test.tsx`, `programDashboard.test.ts`, `faireMaintenant.manquees.test.ts`
- `_bmad-output/SEANCES-MANQUEES-ADHERENCE/spec.md`, `registre-lien-verdict.patch`
- ce rapport

## Synchronisation code / documentation
Classe B. DSF/registre déjà à jour sur la branche docs (non fusionnée ici). Correctif du registre (lien du verdict) **préparé, non appliqué** : `_bmad-output/SEANCES-MANQUEES-ADHERENCE/registre-lien-verdict.patch`, `git apply --cached --check` OK sur un index temporaire de la branche docs.

## Hors périmètre / non corrigé
- Échecs préexistants `hardcodedUserText`, `ProgramCreationAbandon.integration`.
- Aucune recompilation native nécessaire (JS seul).

## Vérifications restant sur iPhone
Cahier « Recette Programmes », lot 109 (n° 969–973) et nouvelles versions des n° 964–967 : « Faire maintenant » lance la séance puis la ligne disparaît une fois terminée ; écran Programme sans action sur les manquées ; lien du verdict qui défile.

## Commit final et état Git
Voir le commit qui contient ce rapport (branche `feat/manquees-adherence-20270101`, fusionnée dans `integration/fortime-programmes-20261211`).
