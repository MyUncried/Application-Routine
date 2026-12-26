# 2026-12-26 — D714-DEPLIE-VALEURS

## Mission

Demande de Hermann (26/12/2026), « Détail déplié des séances — Agenda et Historique (D-714 précisé, commit 8a200e84e) ». Texte exact :

> Constats :
> - Agenda : le détail déplié de la routine n'affiche que les valeurs de la référence, pas celles du palier, alors que la carte affiche « Palier N ».
> - Historique : le détail déplié n'affiche que les valeurs de la référence, pas ce qui a été exécuté.
>
> À corriger :
> 1. Agenda : le détail déplié affiche les valeurs du palier en vigueur à la date du créneau (D-707), le même palier que l'étiquette « Palier N » de la carte.
> 2. Historique, séance exécutée : le détail déplié affiche les valeurs réellement exécutées, série par série, celles des « Valeurs saisies » de la synthèse de séance, et le palier appliqué.
> 3. Historique, séance manquée : les valeurs prévues de son palier.
>
> Reprends l'affichage existant du détail ; seule la source des valeurs change. Classe A.

- Branche : `fix/d714-deplie-valeurs`, créée depuis `integration/fortime-programmes-20261211` @ `7fa6290f5`. Worktree `C:\Dev\KODJO-D714DEPLIE`.
- Règle : registre, chapitre 07, D-714 précisé du 26/12/2026 (commit `8a200e84e`, branche `docs/programmes-paliers-reconciliation-20261210`).

## Constats

- **Agenda.** Le détail lisait les valeurs projetées du palier (correction du 17/12/2026), mais par un calcul distinct de celui de l'étiquette :
  - l'étiquette venait de `projectedRanks` ;
  - le détail venait de `projectedAssignments`, appliqué aux séances du catalogue, avec un état des paliers et une lecture des séances différents de ceux du lancement.
  - Un échec du second calcul était ignoré sans trace.
- **Reproduction.** Avec de vraies données de test (programme, 2 paliers, paramètre « tours »), l'ancien code affichait bien les valeurs de P2. La cause propre à l'iPhone **n'est pas démontrée** (voir « Hypothèses »).
- **Historique.**
  - Séance exécutée : le détail affichait l'instantané figé au lancement, c'est-à-dire les valeurs prévues et non les valeurs réalisées.
  - Séance manquée : le détail affichait la séance de référence, car le palier n'était calculé que pour les créneaux du jour et à venir.
  - Le palier (« Palier N/M ») n'était pas affiché dans l'Historique.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - l'affichage du détail (`SessionCompositionTree`, mêmes lignes et libellés) ;
  - l'étiquette « Palier N/M » de l'Agenda ;
  - l'allègement D-711 ;
  - les routines sans programme : aucune étiquette ni valeur de palier, comme avant ;
  - les instantanés et résultats enregistrés, qui ne sont pas modifiés ;
  - l'écran de fin de séance.
- **CHANGE** :
  - la source des valeurs du détail :
    - Agenda : palier du créneau, calculé avec la même règle que le lancement ;
    - Historique, exécutée : valeurs réalisées, série par série, relues dans les résultats enregistrés ;
    - Historique, manquée : palier en vigueur à la date du créneau (D-707) ;
  - « Palier N/M » en bas des cartes de l'Historique : palier appliqué ou prévu.
- **FORBIDDEN** : changer l'affichage du détail ; écrire quoi que ce soit en lisant.

## Modifications

- `RoutineLevelService.slotLevels` : palier (rang) et valeurs par séance de chaque créneau demandé, en un seul calcul. La règle est celle de `launchLevel` :
  - créneau commencé : palier figé ; rien s'il a été lancé sans palier ;
  - créneau passé non commencé : palier à sa date (D-707) ;
  - créneau du jour ou à venir : palier projeté.
- `CalendarWeekScreen` :
  - un seul effet alimente l'étiquette et le détail ;
  - les séances sont lues comme au lancement (`getSessionForConsultation`) ;
  - erreur journalisée par routine ;
  - étiquette aussi sur les créneaux passés ;
  - au dépli d'une carte exécutée, lecture de la séance telle qu'exécutée.
- `executedValues.ts` (nouveau) :
  - `executedValues` : valeurs de chaque série, calculées comme l'écran de fin (`capturedValues`) à partir de l'instantané et des résultats enregistrés, corrections comprises ;
  - `withExecutedValues` : chaque exercice reçoit une série par série exécutée, que l'affichage existant d'une série variable rend « 10 · 9 · 8 rép. » ;
  - `partialRepetitionsOf` : extrait de `ExecutionService.partialRepetitions`, qui l'utilise désormais (classe D).
- `PlanningService.executedSnapshot`, nouvelle dépendance `executionResults`, branchée dans `SessionServiceProvider`.
- `agendaCards` : `executionId` sur les cartes exécutées.

## Synchronisation code / documentation

- **Classe A** : le code rejoint la règle écrite (registre D-714 précisé, `8a200e84e`). Aucune spécification modifiée.
- Les formulations remplacées sont annotées dans le code, entre crochets.

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `executedValues.d714.test.ts` (2 tests, exécution simulée par le moteur) :
  - répétitions corrigées 10, 9, 8 : « 10 · 9 · 8 rép. » au lieu de « 3 × 10 rép. » ;
  - durées réalisées (ms → s) : « 45″ · 40″ » ;
  - exercice sans valeur : inchangé.
- `CalendarWeekScreen.integration`, « D-714 précisé » (3 tests, vrais services de paliers et vraie base) :
  - recette 1 : Agenda, P1 « 2 tours », P2 « 5 tours », étiquette « Palier 2/2 » ;
  - recette 2 : Historique, valeurs saisies 12, 9, 8 affichées « 12 · 9 · 8 rép. » ;
  - recette 3 : Historique, créneau expiré en P2 : « Palier 2/2 » et « 5 tours » ; créneau en P1 : « 2 tours ».
- Consigne de Hermann (26/12) : seuls les tests nécessaires. Lancés : fichiers couvrant les fichiers modifiés (ExecutionService.*, endSession.repetitionsDone, executedValues, agendaFooter, agendaHistorique.d714, agendaSeances, executedSnapshot, CalendarWeekScreen.integration, tests de persistance des paliers, ProgramScreens).

## Hypothèses non démontrées

- **Cause sur iPhone (Agenda).** L'ancien calcul, rejoué en test avec de vraies données, affiche les valeurs de P2. Pistes plausibles, sans preuve :
  - un échec silencieux du second calcul (lecture du catalogue entier ou d'un paramètre de palier) ;
  - un état des paliers différent de celui du lancement.
- Le nouveau calcul est celui du lancement, et l'étiquette et le détail en dépendent ensemble : ils ne peuvent plus diverger.
- **Historique.** L'Historique montrant aussi la référence, il est possible que, sur l'iPhone, le palier ne s'applique pas du tout à certaines séances, au lancement compris (paramètres du palier qui ne correspondent plus aux éléments de la séance, écartés comme inapplicables). Non vérifiable sans la base de l'iPhone. La recette 1 le tranchera.

## Éléments non corrigés ou hors périmètre

- Séries en **distance** : le détail garde les valeurs prévues (palier appliqué), pas la distance réalisée.
- Routines **sans programme** (D-715) : ni étiquette ni valeur de palier dans l'Agenda, comme avant. Non demandé.

## Vérifications sur iPhone

- Recette 1, 2 et 3 du message de Hermann (lignes du cahier).

## Fichiers modifiés

- `src/features/execution/executedValues.ts` (nouveau)
- `src/features/execution/ExecutionService.ts`
- `src/features/execution/__tests__/executedValues.d714.test.ts` (nouveau)
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/PlanningService.ts`
- `src/features/planning/agendaCards.ts`
- `src/features/planning/__tests__/CalendarWeekScreen.integration.test.tsx`
- `src/features/programs/RoutineLevelService.ts`
- `src/features/sessions/SessionServiceProvider.tsx`
- ce rapport

## Résultats

- 251 tests, 239 réussis au premier passage, avec quatre corrections tournant en parallèle sur la machine.
- « liste longue » de l'Agenda : échec réel, corrigé (le calcul des paliers ne remplace plus un état vide par un autre état vide, ce qui relançait un rendu de la liste). Relancé seul : réussi.
- ProgramScreens : 11 échecs relancés seuls, 9 réussis ; les 2 restants sont des dépassements du délai de 30 s (dont D-703 « fin fixe — supprimer une phase », déjà en dépassement avant cette mission). D-714 ne modifie pas ces écrans : attribution à la charge de la machine plausible, non démontrée.

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `fix/d714-deplie-valeurs`, fusionné dans `integration/fortime-programmes-20261211`.
