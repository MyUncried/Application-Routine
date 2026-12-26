# 2026-12-26 — Test 764 : consultation seule d'une routine terminée, suppression / terminaison en brouillon

- **Objectif** : corriger les trois écarts du résultat du test 764 (Hermann, 26/12/2026) : « La planification, s'ouvre en modification, rien n'a changé. Après la suppression ou la terminaison d'une routine, le bouton enregistrer n'apparaît pas. Appuyer sur la croix Annuler n'annule pas la suppression ou la terminaison. »
- **Branche / commit de départ** : `fix/recette-2612-consultation-suppression`, depuis `integration/fortime-programmes-20261211` à `0d6998532`.
- **Périmètre demandé** : routine terminée ouverte depuis le programme → planification et Paliers en consultation seule (règle du test 756 suite, cahier n° 764–765) ; suppression et terminaison depuis le programme écrites par « Enregistrer », annulées par la croix.
- **Périmètre traité** : idem.

## Historique (règle VNext)
Sans objet : correction applicative de recette, aucun parcours VNext.

## Constats
1. La consultation seule (test 756 suite) n'avait jamais été implémentée : seul le cahier avait été mis à jour.
2. `ProgramSheetScreen.askDelete` appelait `programs.deleteRoutine` dès la confirmation : hors brouillon, donc ni « Enregistrer » ni annulation par la croix.

## Modifications
- `ProgramSheetScreen.tsx` : état `deleting` (routines supprimées ou terminées dans le brouillon) ; compte dans « modifié » ; retiré des routines gardées ; écrit après `commitEdit` (`programs.deleteRoutine`, qui termine à la date du jour une routine commencée) ; la croix l'oublie. Aperçu : routine jamais commencée masquée, routine commencée affichée arrêtée à la date du jour.
- `PlanningScreen.tsx` : `consultation` = routine ouverte depuis le programme (`programEdit`) et terminée (`routineActivity`, D-540). Sans coche ; nom, lignes, début, heure, semaines allégées non modifiables et grisés ; pastilles des jours et grille inactives (opacité) ; « Paliers » reste touchable et ouvre `/routine-levels` avec `consultation=1`.
- `RoutineLevelsSheet.tsx` + `app/routine-levels.tsx` : prop `consultation` — tous les paliers lus comme passés (valeurs grises, non modifiables), ni « + Paramètre », ni « + Ajouter un palier », en-têtes inactifs, sans coche.
- Tests : `ProgramScreens.test.tsx` (suppression écrite à l'enregistrement, croix qui annule, terminaison à l'enregistrement), `PlanningScreen.integration.test.tsx` (consultation seule), `RoutineLevelsSheet.test.tsx` (Paliers en consultation).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : confirmations « Supprimer la routine … ? » / « Terminer la routine ? » ; règle de terminaison (D-722 : date du jour, sans détacher) ; « Retirer » ; planification depuis le Journal, réactivation d'une routine terminée comprise (DSF Journal, l. 47) — inchangée, vérifiée par le test existant « réactivation depuis le Journal ».
- CHANGE : moment de l'écriture de la suppression/terminaison ; mode consultation depuis le programme.
- FORBIDDEN : données, calculs de paliers, génération des créneaux — non touchés.

## Synchronisation documentaire
- Classe **B** (décisions explicites de Hermann : test 756 suite, résultat du test 764).
- Registre (ch. 07, branche `docs/programmes-paliers-reconciliation-20261210`) : patch D-722 régénéré sur la tête actuelle `9da7f2d4a` (l'ancien ne s'appliquait plus après l'ajout de D-719) et complété de deux points ; `git apply --check --cached` sur index temporaire : OK. **Préparé, non appliqué** : `_bmad-output/recette-2612-supprimer-commencee/integration-documentaire-registre.patch`.
- Interprétation remplacée annotée dans le code (`askDelete`).

## Tests
`npx jest --maxWorkers=2` sur les fichiers couvrant directement les fichiers modifiés :
- `src/features/programs/__tests__/ProgramScreens.test.tsx` : 112/112 ;
- `RoutineLevelsSheet.test.tsx`, `PlanningScreen.integration.test.tsx`, `PlanningScreen.cycles.d711.test.tsx` : 116/116.
- `tsc --noEmit` : 0 erreur.

## Hypothèses non démontrées / hors périmètre
- « Terminée » = D-540 (aucun créneau à venir ni rattrapable), lue à l'ouverture.
- Le menu du mode des Paliers n'est pas rendu dans la fenêtre (mode porté par la planification) ; en consultation la ligne « Semaines allégées » est figée.

## À vérifier sur iPhone
Lignes 764, 765 (v2) et nouvelles lignes du cahier (suppression / terminaison puis Enregistrer ; puis croix).

## Fichiers modifiés
`app/routine-levels.tsx`, `src/features/planning/PlanningScreen.tsx`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/RoutineLevelsSheet.tsx`, trois fichiers de tests, le patch du registre, ce rapport.

## Commit final / état Git
Voir le commit qui contient ce rapport (branche `fix/recette-2612-consultation-suppression`), fusionné dans `integration/fortime-programmes-20261211`.
