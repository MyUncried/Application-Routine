# 2026-12-26 — D719-PREMIER-PALIER-DECLENCHEMENT

## Identifiant et objectif
Correctif D-719 demandé par Hermann le 26/12/2026 (règle : commit `60fbda0ce`, branche `docs/programmes-paliers-reconciliation-20261210`). Dans un programme en cycles, la case Déclenchement du premier palier de chaque cycle affichait « Début charge », quel que soit le critère choisi. Elle doit afficher la valeur dans ce critère : « 0 séance » ou « 0 semaine » par défaut (début de la charge ; D-708 : P1 au minimum 0). Elle est en bleu et modifiable comme les autres paliers. Classe B.

## Branche et commit de départ
`fix/d719-premier-palier-declenchement`, créée depuis `integration/fortime-programmes-20261211` @ `19b1a4cd7`.

## Périmètre demandé
Case Déclenchement du premier palier de chaque cycle. Le reste ne change pas : un seul critère ; des valeurs réglables par palier et par cycle ; des valeurs reprises par défaut du palier précédent et du cycle précédent.

## Périmètre réellement traité
- **Fenêtre Paliers** :
  - la case affiche la valeur dans le critère choisi : 0 quand aucune valeur n'est enregistrée ;
  - elle est modifiable au clavier (séances) ou à la roue (durée), avec un minimum de 0 ;
  - elle est incluse dans Précédent / Suivant ;
  - le libellé « Début charge » est retiré (`triggerLoadStart`, fr et en).
- **`setPassValue`** : le rang 1 d'un cycle est maintenant réglable. La valeur est reportée au même rang des autres cycles, comme pour les autres rangs ; ce comportement existait déjà et n'a pas été modifié.
- **Dérivation des paliers** (`deriveCycleSchemaPassages`, `projectSlotLevels`, `projectLevelStarts`) et **service** (`withCycleOpeningReference`, `refreshScheduleIn`) :
  - un premier palier de cycle réglé à N ≥ 1 démarre après N séances, ou après la durée, comptées depuis le début de sa charge ;
  - avant ce déclenchement, la référence s'applique ;
  - la frise le place à sa première séance ;
  - réglé à 0, il démarre au début de la charge, comme avant.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** — tous ces comportements sont inchangés, et les tests existants passent :
  - un seul critère (menu « Paliers déclenchés ») ;
  - les critères des paliers suivants ;
  - la copie d'un palier ajouté ;
  - les valeurs reportées à droite dans le même cycle ;
  - la ligne Cycle et le filet ;
  - le palier non atteint, qui est sauté ;
  - la semaine allégée, qui garde le palier en cours ;
  - un premier palier réglé à 0 démarre au début de la charge ;
  - les modes hors schéma des cycles (D-708, D-705) ;
  - les paliers passés ou actifs, qui restent figés.
- **CHANGE** : la case du premier palier de chaque cycle (affichage, saisie, minimum 0) et le calcul d'un premier palier réglé à N ≥ 1.
- **FORBIDDEN** : aucune migration ; pas de conversion des données ; aucune autre case ni aucun autre mode modifiés.

## Constats
- Un premier palier enregistré sans valeur (`passValue` null, données D-719) est lu comme 0. Aucune donnée n'est réécrite.

## Synchronisation code / documentation
Classe B. La règle est déjà au registre (ch. 07, `60fbda0ce`, « D-719 corrigé ») ; aucun patch du registre n'est nécessaire.

## Hypothèses non démontrées (À CLARIFIER)
- **Comportement d'un premier palier de cycle réglé à N ≥ 1.** Interprétation retenue, par analogie avec D-708 (« avant P1 on utilise les paramètres de référence ») : en début de charge, la référence s'applique jusqu'au déclenchement ; les séances ou le temps passé se comptent depuis le début de la charge. L'autre lecture possible serait que le dernier palier du cycle précédent continue. À confirmer par Hermann.
- **Report de la valeur aux autres cycles.** Modifier la valeur du déclencheur d'un rang la reporte au même rang dans tous les cycles ; c'est le comportement existant pour les autres rangs. Le registre (« la valeur se règle pour chaque palier et chaque cycle ») semble dire que seule la case modifiée change. Non modifié ici : pas de changement extrapolé. À confirmer.

## Preuves et tests
- `npx tsc --noEmit` : 0 erreur.
- Nouveaux tests :
  - `RoutineLevelsSheet.test.tsx` : « 0 séance » et modification au clavier dans le Cycle 2 ; « 0 semaine » en durée ;
  - `routineLevels.d719.test.ts` : 3 cas (2 séances, frise, 3 jours) ;
  - `cycleSchema.d719.persistence.test.ts` : P1 à 2 séances, en base réelle.
- Fichiers de test qui importent les fichiers modifiés (15), lancés avec `--maxWorkers=2` : 354 tests sur 355 passent. L'échec est dans `CalendarWeekScreen.integration` (« D-714 précisé — recette 3 / recette 1 ») : il est instable et échoue aussi sur la base `19b1a4cd7` (vérifié dans un worktree temporaire, retiré depuis).

## Modifications réalisées
- Fichiers applicatifs :
  - `src/domain/planning/routineLevels.ts` ;
  - `src/features/programs/RoutineLevelService.ts` ;
  - `src/features/programs/levelMatrixDraft.ts` ;
  - `src/features/programs/RoutineLevelsSheet.tsx` ;
  - `src/shared/i18n/resources/frPrograms.ts` ;
  - `src/shared/i18n/resources/enPrograms.ts`.
- Fichiers de test : les trois cités ci-dessus.

## Éléments non corrigés ou hors périmètre
- Les deux points À CLARIFIER ci-dessus.

## Vérifications restant à faire sur iPhone
- Mode « Après N séances » : le premier palier de chaque cycle affiche « 0 séance » et se modifie.
- En « Après une durée définie » : il affiche « 0 semaine ».
- Réglé à 2 séances : sur la frise, P1 apparaît à la 3e séance de la charge.

## Commit final et état Git
Voir le commit de livraison sur `fix/d719-premier-palier-declenchement`, fusionné dans l'intégration.
