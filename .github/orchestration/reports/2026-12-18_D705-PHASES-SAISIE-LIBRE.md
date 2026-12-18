# D-705 — Par phase : aucune phase pré-renseignée, roulette jusqu'à la dernière phase

- **Mission** : corriger la règle des champs « Phase » de l'écran Paliers (mode Par phase) selon la demande de Hermann du 18/12/2026.
- **Branche / départ** : `programmes/lot-5-paliers-20261214`, `4a6d9ebc7`.

## Demande

« Ce qui est attendu : aucun phase pré renseignée, l'utilisateur renseigne un palier par phase lui même. Premier palier il peut choisir parmi toutes les phases, du début du programme à la dernière phase. Chaque palier suivant peut choisir les phases qui suivent celle qui a été choisi et ainsi de suite. » Rectification : « il faut à chaque fois filtrer les phases qui traversent la routine, le reste de la logique est identique ». Réponses aux questions : coche grisée jusqu'au choix ; roulette jusqu'à la dernière phase (pas de limite avant la phase du palier suivant) ; phases déjà migrées gardées.

## Constat (code avant correction)

Phases attribuées d'office (ouverture, choix de « Par phase », ajout, insertion, enregistrement) ; roulette bornée avant la phase du palier suivant. Le filtrage sur les phases que traverse la routine était déjà conforme.

## Inventaire

- **PRESERVE** : filtrage sur les phases de la routine ; P1 depuis la première phase de la routine ; « Non atteint » et son message ; paliers passés ou actif non modifiables ; roulette native (`PlanningWheelPopover`) ; message « Plus de phase disponible avant la fin de la routine » ; calcul des passages (`deriveLevelPassages`, `withPhaseStart`) ; migration 067 et phases déjà enregistrées ; autres modes de déclenchement.
- **CHANGE** : aucune phase pré-renseignée pour les paliers à venir ; coche grisée tant qu'un palier à venir n'a pas de phase ; roulette jusqu'à la dernière phase ; paliers suivants vidés quand on choisit une phase égale ou postérieure à la leur ; règle d'ajout et d'insertion.
- **FORBIDDEN** : autres lignes de la matrice, primitives, persistance, frise, Agenda.

## Modifications

- `levelMatrixPresentation.ts` : `levelPhaseChoices` (toutes les phases après le plancher du palier précédent), `canAddLevelAfter` (remplace `newLevelPhase`), `levelUnreached` ; `unreachedMessage` ne compte plus un palier sans phase.
- `levelMatrixDraft.ts` : `setLevelPhase` vide les paliers suivants devenus incohérents ; `withStartedLevelPhases` (remplace `withLevelPhases`) ne renseigne que les paliers déjà commencés ; `missingLevelPhase` (coche).
- `RoutineLevelsSheet.tsx` : cellule « — » modifiable ; ajout/insertion sans phase ; coche grisée.
- Tests : `levelMatrixPresentation.test.ts`, `RoutineLevelsSheet.test.tsx` (test Par phase réécrit).
- Documentation : `spec-d703.md`, entrée « D-705 — Par phase : aucune phase pré-renseignée… » (classe B). Normes de la branche docs : précision à reporter — signalé, non appliqué.

## Tests

- `npx jest -w 2 src/features/programs/__tests__/RoutineLevelsSheet.test.tsx src/features/programs/__tests__/levelMatrixPresentation.test.ts` : 35/35 PASS.
- `npx tsc --noEmit` : 0 erreur. `eslint` sur les 5 fichiers touchés : 0 erreur.

## Hypothèses / interprétations

- [Interprétation, à confirmer] Un palier déjà commencé (passé ou actif) sans phase enregistrée s'affiche avec la phase où il a commencé.
- Ouvrir la roulette d'un palier « — » puis la fermer sans tourner retient la première phase proposée (comportement habituel des roulettes de l'écran).

## À vérifier sur iPhone

Voir le cahier (points 133 v3 et 146).

## Commit final / état Git

Commit de code : `3c40b6323`. Cahier mis à jour : version `1797587500-6f25` (point 133 v3, nouveau point 146, en-tête `3c40b6323`). Branche poussée, propre.
