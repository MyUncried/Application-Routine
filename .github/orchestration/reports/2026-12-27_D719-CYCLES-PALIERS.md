# 2026-12-27 — D719-CYCLES-PALIERS

## Objectif

Corriger trois tests de recette KO de D-719 (paliers d'un programme en cycles, un schéma répété à chaque cycle) :

- n°775 « Modifier une valeur de P2 du Cycle 2. OK si seul le Cycle 2 change. » — KO, Hermann : « changer un valeur de paramètre ou de déclenchement sur P1 cycle 1 doit modifier P1 cycle 2 et suivant, l'inverse n'est pas vrai (changer P1 cycle 2 ne doit pas changer P1 cycle 1). »
- n°776 « Ajouter un cycle au programme, puis ouvrir les Paliers de la routine. OK si le nouveau cycle a P1 et P2 avec les valeurs du cycle précédent. » — KO : cycle inséré entre 1 et 2, le cadre sous la frise garde l'ancien nombre de paliers, la fenêtre Paliers ne montre pas le cycle inséré (cycles décalés : « Cycle 2 » nommé « Cycle 3 »…) ; après fermeture et réouverture, nombre de paliers diminué.
- n°777 « Programme sans cycle, rattacher la même routine. OK si ses paliers restent tels quels (P1 après 2 séances, P2 après 4), sans ligne « Cycle ». » — KO sans note.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-WD`, branche `fix/d719-cycles-paliers`, créée depuis `origin/integration/fortime-programmes-20261211` à `fd7ee9be9`.

## Périmètre

- Demandé : les trois KO ; analyse historique ; tests des fichiers touchés ; ne pas toucher à l'interface du tableau de la fenêtre Paliers ni aux en-têtes/fonds d'écran.
- Traité : n°775 (règle de report des valeurs) ; n°776 (cause démontrée côté fenêtre Paliers rouverte depuis la planification) ; n°777 (paliers d'un cycle repris au rattachement à un programme sans cycles), avec un point à clarifier.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : règle du tableau hors cycles (« toutes les valeurs à sa droite changent », 14/12/2026) ; report du déclencheur (c6db05619) ; rattachement à un programme en cycles (schéma du cycle, `cycleSchemaFromLevels`) ; ajout/suppression d'un cycle à l'enregistrement ; D-715 pour une routine qui ne vient pas d'un programme en cycles ; interface de la fenêtre Paliers (en-tête, « + Palier », lignes, bande « Cycle ») ; en-têtes et fonds d'écran. Vérifié : aucun de ces fichiers ni comportements modifiés (suites listées ci-dessous vertes, `RoutineLevelsSheet.tsx` non modifié).
- CHANGE : `setLevelValue` / `setLevelPlanning` en schéma des cycles ; ouverture de la planification depuis le programme (plus de copie « en attente » des paliers validés) ; rattachement à un programme sans cycles d'une routine venue d'un programme en cycles.
- FORBIDDEN : tableau de la fenêtre Paliers, en-têtes/fonds, autres worktrees, intégration.

## Analyse historique

| KO | Mécanisme | Commit d'introduction | Détection | Attribution |
|---|---|---|---|---|
| n°775 | `setLevelValue`/`setLevelPlanning` limités au cycle du palier (`cycleOf`) | 705709466 (26/12 18:06, D-719 : « valeur modifiée : son cycle seulement ») | recette n°775 du 27/12 | **Démontrée** : la règle du commit est celle que Hermann remplace. c6db05619 n'avait corrigé que le déclencheur (`setPassValue`). |
| n°776 | Paliers validés recopiés « en attente » (`seedPendingRoutineLevels`) à la réouverture de la planification ; la fenêtre Paliers affiche cette copie à la place du brouillon | copie : 0c0320875 (26/12 13:55, D-716) ; priorité de la copie dans la fenêtre : b187375ad (26/12 02:13, D-716) ; lecture du brouillon par la fenêtre : ebce856f7 (refonte A, 27/12 01:45) | recette n°776 du 27/12 | **Démontrée** pour la fenêtre Paliers (test écran : bande « Cycle 1, Cycle 3, Cycle 4 » avant correction, « Cycle 1 » à « Cycle 4 » après). La copie datait d'avant la refonte A, où elle était la seule source ; depuis ebce856f7 le brouillon contient déjà ces paliers et le cycle inséré, la copie figée le masque. **Indéterminée** pour le cadre sous la frise et la perte après réouverture : non reproduits (brouillon et enregistrement corrects dans 7 variantes service — avant le début, pendant le Cycle 1, pendant l'Allégée 1, fin libre/fixe — et 2 variantes écran). |
| n°777 | Rattachement à un programme en cycles enregistré : paliers convertis en schéma (6 paliers sur 3 cycles) ; rattachement ensuite à un programme sans cycles : « tels quels » = les 6 paliers convertis | 705709466 (`cycleSchemaFromLevels`, D-719) | recette n°777 du 27/12 | **Démontrée** par test : avant correction, 6 paliers (copies des cycles 2 et 3 sans charge) au lieu de 2. Plausible : test réalisé après n°774 enregistré (sinon le rattachement rattache les paliers d'origine, test existant vert). |

## Modifications

- `src/features/programs/levelMatrixDraft.ts` : `followingCyclesScope` — une valeur modifiée sur Pn du cycle k change Pn et les paliers à sa droite dans le cycle k, puis les mêmes paliers des cycles suivants ; jamais les précédents. Appliqué aux valeurs (`setLevelValue`) et à la section Planification (`setLevelPlanning`). `[À droite dans le même cycle seulement — remplacé.]`
- `src/features/programs/ProgramSheetScreen.tsx` : la planification rouverte depuis le programme ne reçoit plus les paliers validés en « attente » ; planification et fenêtre Paliers les lisent dans le brouillon du programme (qui les contient, cycle inséré compris). Annotation `[seedPendingRoutineLevels — remplacé]`.
- `src/features/programs/RoutineLevelService.ts` : `levelsFromCycleSchema` (pure) — paliers du premier cycle, sans charge ; copies retirées sauf palier commencé (D-709).
- `src/features/programs/ProgramService.ts` (`applyEdit`) : routine rattachée à un programme sans cycles depuis un programme en cycles — paliers d'un cycle repris, avant que les charges soient vidées (même transaction, donc aussi dans le brouillon).

## Documentation (règle de synchronisation)

- n°775 : **B** (demande explicite de Hermann). n°776 : **A** (D-719 : « le cycle ajouté reçoit le schéma avec les valeurs du précédent »). n°777 : **B** pour le retour aux paliers d'un cycle (attente explicite du test KO) + **C** pour la valeur du premier palier (à clarifier).
- Registre ch. 07 (D-719) : patch **préparé, non appliqué** `_bmad-output/d719-cycles-paliers/integration-documentaire-registre.patch` (deux puces ajoutées après « Ajout ou suppression d'un cycle »). Vérifié : `git apply --cached --check` OK sur un index temporaire lu depuis `origin/docs/programmes-paliers-reconciliation-20261210`. Les patchs antérieurs `d719-paliers-cycles` et `d719-declencheur-cycles-suivants` ne s'appliquent plus tels quels sur cette branche (constat, hors périmètre) ; le mien touche une zone distincte.

## À clarifier

- n°777 : le premier palier revient avec la valeur du schéma (« 0 séance », début), pas « après 2 séances » : au rattachement au programme en cycles, D-719 remplace son critère par le début de chaque charge et la valeur d'origine n'est conservée nulle part. Le restituer exige une décision (garder le déclencheur d'origine de P1 au rattachement en cycles, contraire au texte actuel « son P1 démarre au début de chaque charge »).
- n°775 : « reporté au même palier des cycles suivants » appliqué à chaque palier modifié : changer P1 du Cycle 1 change aussi P2 du Cycle 1 (règle du tableau) et donc P2 des cycles suivants. Interprétation retenue ; à confirmer.

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers touchés : aucune erreur ajoutée (4 erreurs `react-hooks/refs` déjà présentes à HEAD dans `ProgramSheetScreen.tsx`).
- `npx jest --maxWorkers=2` : `ProgramDraft.refonteA.test.tsx` (10/10, dont 2 nouveaux n°776 écran) ; `cycleSchema.d719.recette2712.test.ts` (nouveau, 8/8 : 7 variantes n°776 service, n°777) ; `cycleSchema.d719.persistence.test.ts` (8/8, test n°775 réécrit) ; `RoutineLevelsSheet`, `ProgramScreens`, `cycleLevels.d711.persistence`, `cycleAttach.recette2612`, `ProgramService`, `programMembership.lot4`, `routineLevels.persistence`, `levelSchedule.d713.persistence`, `cyclesAllegement2412`, `ProgramAttachSheet`, `PlanningScreen.cycles.d711`, `PlanningScreen.programmeDeuxPlanifications`, `routineLevels.d719` : 281/281.
- Échecs constatés avant correction : n°776 écran (bande sans « Cycle 2 ») ; n°777 (6 paliers) ; n°775 (P1 du Cycle 1 sans effet sur le Cycle 2, ancienne assertion `[4,4,4,99,4,4]`).

## À vérifier sur iPhone

- n°775 : modifier une valeur de P1 du Cycle 1 → change aussi les cycles suivants ; modifier P1 du Cycle 2 → le Cycle 1 ne change pas.
- n°776 : programme à trois cycles, un palier par cycle (validé ou enregistré), « Ajouter un cycle après » le Cycle 1 → carte « 4 paliers », fenêtre Paliers « Cycle 1 » à « Cycle 4 », le cycle inséré avec les valeurs du Cycle 1 ; enregistrer, fermer, rouvrir → 4 paliers. Si le cadre sous la frise reste à l'ancien nombre sur l'iPhone, noter la date du jour et les dates du programme (cas non reproduit).
- n°777 : routine rattachée et enregistrée dans un programme en cycles, puis rattachée à un programme sans cycles → deux paliers, sans ligne « Cycle » (P1 au début, P2 après 4 séances).

## Fichiers modifiés

- `src/features/programs/levelMatrixDraft.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/RoutineLevelService.ts`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/__tests__/cycleSchema.d719.persistence.test.ts`
- `src/features/programs/__tests__/cycleSchema.d719.recette2712.test.ts` (nouveau)
- `src/features/programs/__tests__/ProgramDraft.refonteA.test.tsx`
- `_bmad-output/d719-cycles-paliers/integration-documentaire-registre.patch` (nouveau)
- `.github/orchestration/reports/2026-12-27_D719-CYCLES-PALIERS.md` (ce rapport)

## Commit final et état Git

Voir le commit de livraison sur `fix/d719-cycles-paliers` (hash communiqué dans le compte rendu) ; rien poussé ni fusionné.
