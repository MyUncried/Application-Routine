# 2026-12-27 — AUCUNE-SANS-PALIERS

## Identifiant et objectif
Hermann, 27/12/2026 : « A corriger (c'est une régression) : La ligne Paliers n'apparaît que lorsque Répétition n'est pas égal à Aucune. Il ne doit plus y avoir de paliers, sur la frise, affiché dans le cadre de la routine sélectionnée, ou sur la page de planification. »

## Branche et commit de départ
`fix/aucune-sans-paliers`, depuis `13f81d7c6`.

## Analyse historique
- D-715 (26/12/2026) : « Paliers » seulement avec une répétition ; passer à « Aucune » demande une confirmation et supprime les paliers.
- Précision D-719 du 26/12/2026 (registre, tip `9fa706da3`) : « La ligne « Paliers » reste affichée dans ce cas, la séance revenant à chaque cycle ». Cette précision a introduit l'exception des programmes en cycles :
  - ligne affichée (`form.repetitionOn || cycleMode`) ;
  - pas de confirmation (`cycleProgram`) ;
  - paliers conservés et lus.
- Hermann la qualifie de régression et demande le retour à D-715, programme en cycles compris. Attribution **démontrée** : le comportement suivait la précision écrite ; la décision du 27/12 la remplace.

## Modifications
- **CHANGE** :
  - ligne « Paliers » masquée avec « Aucune », y compris en cycles ;
  - passer à « Aucune » une routine qui a des paliers demande la confirmation D-715, en cycles aussi, et les paliers sont supprimés à l'enregistrement ;
  - lecture des paliers (`RoutineLevelService.derivationInput`) : une routine sans répétition n'a aucun palier lu. Cela couvre la frise, le cadre de la routine, la planification et l'Agenda, brouillon compris, et même pour les paliers déjà enregistrés.
- **PRESERVE** :
  - séance unique par cycle (D-719) ;
  - paliers des routines répétées ;
  - données enregistrées (aucune suppression sans confirmation).
- **FORBIDDEN** : autres règles de D-719.

## Classe
**B** : décision explicite de Hermann du 27/12/2026, qui remplace la précision D-719 sur la ligne « Paliers ».
- Patch du registre préparé, non appliqué : `_bmad-output/recette-2712-aucune-sans-paliers/integration-documentaire-registre.patch`.
- `git apply --check` sur un index temporaire du tip `9fa706da3` : OK.

## Tests
- PlanningScreen (cycles d711, integration, deux planifications), cycleSchema.d719, cycleLevels.d711, levelSchedule.d713, routineLevels, manualLevelPass :
  - premier passage : 116/117 ; l'échec était le test qui vérifiait l'ancienne règle ;
  - ce test est adapté (« Paliers » masquée avec « Aucune » en cycles), et un nouveau test vérifie qu'aucun palier n'est lu pour une routine sans répétition ;
  - après ces changements, routineLevels et PlanningScreen.cycles.d711 : 32/32.
- CalendarWeekScreen.integration : un test D-714 a échoué de façon intermittente sur quatre passages (dont un avec deloadLabels, 44/46). Il passe seul et lors des trois derniers passages complets (45/45). Sa routine a une répétition : la modification ne la touche pas.
- `tsc` : 0 erreur.

## À vérifier sur iPhone
- Programme en cycles, routine avec paliers, passage en « Aucune » : confirmation, ligne « Paliers » masquée.
- Après l'enregistrement : aucun palier sur la frise, dans le cadre de la routine ni dans la planification.

## Fichiers modifiés
- `src/features/programs/RoutineLevelService.ts`
- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/__tests__/PlanningScreen.cycles.d711.test.tsx`
- `src/features/programs/__tests__/routineLevels.persistence.test.ts`
- le patch du registre
- ce rapport
