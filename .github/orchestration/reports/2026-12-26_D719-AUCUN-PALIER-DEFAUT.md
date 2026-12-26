# 2026-12-26 — D719-AUCUN-PALIER-DEFAUT

## Identifiant et objectif
D-719, demande de Hermann du 26/12/2026 (règle : commit `92642d3c5`, registre ch. 07). Dans un programme en cycles, une routine planifiée ne reçoit plus de paliers d'office.
- La ligne affiche « Paliers : Aucun ».
- La routine se répète à chaque cycle avec ses valeurs de référence, et la semaine allégée réduit ces valeurs (réduction inchangée).
- Le premier palier ajouté par l'utilisateur crée le schéma, recopié à chaque cycle.

Classe B.

## Branche et commit de départ
`fix/d719-aucun-palier-defaut`, créée depuis `integration/fortime-programmes-20261211` @ `7f25d21aa`.

## Périmètre demandé / traité
- **Création d'office retirée.** La planification (`PlanningScreen`) ne crée plus de paliers à la création d'une routine de cycle, et l'enregistrement du programme non plus. Le champ `cycleLevels` est retiré de `ProgramService` et de `programSheetRelay`.
- **Paliers : Aucun avant la création.** L'aperçu « N paliers » (`cycleLevelsPreview`) est retiré.
- **Fenêtre Paliers vide par défaut.** Le service ne présente plus la matrice d'office (`shownView`). Les charges du programme (`cycleLoadIds`) sont maintenant exposées dès que le programme est en cycles.
- **Premier palier ajouté.** `startCycleSchema` crée un P1 par charge de la routine, au début de sa charge (valeur 0), avec les valeurs de référence. Le schéma est actif aussitôt : la ligne Cycle et les règles D-719 s'appliquent.
- **Semaine allégée sans palier dans l'Agenda.** Le détail déplié d'un créneau allégé affiche la séance de référence réduite (`deloadPercentOn` + `reduceVolume`). Jusqu'ici, la réduction n'était appliquée qu'aux créneaux avec palier. À l'exécution, la réduction était déjà indépendante des paliers ; c'est inchangé.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** :
  - la réduction de la semaine allégée (pourcentage et règle de calcul) ;
  - les règles D-719 du schéma (ajout dans chaque cycle, critère, valeurs, premier palier à 0) ;
  - les routines déjà enregistrées avec leurs paliers ;
  - le rattachement d'une routine qui a des paliers (`adoptCycleSchema`) ;
  - l'ajout d'un cycle (`extendCycleLevels`) ;
  - les programmes sans cycle.
- **CHANGE** : plus de paliers d'office ; premier palier ajouté = schéma ; réduction visible dans l'Agenda sans palier.
- **FORBIDDEN** : aucune migration ; aucune donnée existante modifiée.

## Synchronisation code / documentation
Classe B. La règle est au registre (`92642d3c5`, docs). La règle remplacée, D-711 « paliers créés d'office », est annotée `[remplacé]` dans le code. Aucun patch du registre n'est nécessaire.

## Preuves et tests
- `npx tsc --noEmit` : 0 erreur.
- 36 fichiers de test importent les fichiers modifiés. Je les ai lancés avec `--maxWorkers=2` : 538 tests passent. 2 échecs attendus, dans `PlanningScreen.cycles.d711`, vérifiaient l'ancienne règle ; ces tests sont mis à jour et passent (2/2).
- Nouveaux tests :
  - `RoutineLevelsSheet.test.tsx` : aucun palier, puis le premier ajouté donne un P1 par cycle, à 0 ;
  - `CalendarWeekScreen.integration.test.tsx` : routine sans palier, la semaine allégée passe de 4 tours à 2 tours, sans étiquette de palier.

## Hypothèses non démontrées
- `createCycleLevels` reste dans le service : les tests s'en servent pour préparer des données. Il n'est plus appelé par l'application.

## Vérifications restant à faire sur iPhone
- Programme à 3 cycles, planifier une séance : « Paliers : Aucun ».
- Semaine allégée : les séries sont réduites dans l'Agenda et à l'exécution.
- Ajouter un palier : il apparaît dans chaque cycle.

## Fichiers modifiés
- Fichiers applicatifs :
  - `src/features/planning/PlanningScreen.tsx` ;
  - `src/features/planning/CalendarWeekScreen.tsx` ;
  - `src/features/programs/ProgramService.ts` ;
  - `src/features/programs/programSheetRelay.ts` ;
  - `src/features/programs/RoutineLevelService.ts` ;
  - `src/features/programs/levelMatrixDraft.ts` ;
  - `src/features/programs/RoutineLevelsSheet.tsx`.
- Tests : les deux fichiers cités ci-dessus, `PlanningScreen.cycles.d711`, et quatre tests où le champ `cycleLevels` est retiré.

## Commit final et état Git
Commit de livraison sur `fix/d719-aucun-palier-defaut`, fusionné dans l'intégration.
