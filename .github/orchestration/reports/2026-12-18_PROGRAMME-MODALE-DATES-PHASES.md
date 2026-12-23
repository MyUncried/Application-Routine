# 2026-12-18 — PROGRAMME-MODALE-DATES-PHASES

## Identifiant et objectif
Demande de Hermann du 18/12/2026 sur la création d'un programme. Le texte est recopié dans `spec-d703.md`, section « Création d'un programme — modale des dates ».
- Modale des dates :
  - croix, valider et titre « Programme » ; un toucher en dehors ne fait rien ;
  - « Pendant » devient « Durée », « Phases » devient « Structuré par phases » ;
  - la ligne « Période » passe sous « Structuré par phases » et s'appelle « Rythme des phases », avec ses phrases grises.
- Phases activées :
  - Durée grisée ;
  - ouverture sur la vue Plan ;
  - durée de la phase unique modifiable ;
  - durée réelle dans le cadre des phases ;
  - « N périodes » retiré en période personnalisée.

Arbitrages :
- « Rythme des phases » avec des phases, « Période » sans ;
- en période personnalisée, « 30 jours » ;
- « Frise au jour, toujours ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `2b8b66131`.

## Écart corrigé en cours de mission
J'avais remplacé « Personnalisée » par « Tous les N jours » dans le segmenté de la Période, sans demande. Hermann l'a signalé (« Je n'ai pas demandé à changer le titre du contrôle segmenté ») ; c'est rétabli avant le commit. Consigne rappelée : ne changer que ce qui est demandé explicitement, et poser une question si je dois interpréter.

## Modifications réalisées
- `ProgramSheetScreen.tsx` :
  - modale : en-tête commun (`ModalHeader`), `dismissOnOutsidePress={false}` ;
  - photo du brouillon et du réglage à l'ouverture, rétablie par la croix ;
  - ligne Période déplacée sous « Structuré par phases », libellé et phrases selon les phases ;
  - Durée verrouillée dès que les phases font la durée ;
  - durée réelle d'une phase (`realPhaseText`, jours de sa bande).
- `ProgramPhases.tsx` : durée de la phase unique modifiable ; Supprimer et Terminer restent absents.
- `programPlanModel.defaultPlanView` : frise au jour.
- i18n fr/en.

## Preuves et tests
- Tests mis à jour ou ajoutés dans `ProgramScreens.test.tsx` :
  - croix, coche et toucher extérieur ;
  - ordre des lignes, libellés et phrases avec et sans phases ;
  - segmenté « Personnalisée » inchangé ;
  - Durée de la modale grisée et durée de la phase unique active ;
  - durées réelles ;
  - vue d'ouverture.
- `programPlanModel.test.ts` : vue d'ouverture.
- Jest sur les 6 fichiers de l'écran du programme et du plan : **157/157 PASS**.
- tsc propre ; eslint propre sur les fichiers modifiés.
- Migrations : aucune.

## Hypothèses non démontrées
- Durée réelle en hebdomadaire, « X semaines et Y jours » (cas des 3 jours) : couverte par le code, sans test d'écran dédié. À vérifier sur l'iPhone (point 160).
- « La durée de la première phase dépend du champ période » : comportement existant gardé. À la création, la phase 1 dure une période.

## Question ouverte
L'unité « mois » de la roulette de la durée du programme (signalée en cours de mission) :
- cette roulette n'a que « jours | semaines » depuis le lot 3 (D-633) ;
- « mois » existe dans le « Pendant » de la planification d'une routine (D-697) ;
- aucun changement de ma part, question posée à Hermann.

## Synchronisation documentaire
Classe B. Les annotations du registre (chapitre 07, branche de documentation non fusionnée) sont **préparées, non appliquées** dans `spec-d703.md`.

## Vérifications sur iPhone
Cahier, points 159 à 161.

## Fichiers modifiés
- `ProgramSheetScreen.tsx`, `ProgramPhases.tsx`, `programPlanModel.ts`
- i18n fr/en
- `ProgramScreens.test.tsx`, `programPlanModel.test.ts`
- `spec-d703.md`

## Commit final et état Git
- Code : `59b62e58a`. Ce rapport est dans le commit suivant, rattaché à `59b62e58a`.
