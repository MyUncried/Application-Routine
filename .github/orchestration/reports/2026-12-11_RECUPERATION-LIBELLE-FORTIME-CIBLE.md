# Rapport de mission — RECUPERATION-LIBELLE-FORTIME-CIBLE (11/12/2026)

## Identifiant et objectif

- Mission : `RECUPERATION-LIBELLE-FORTIME-CIBLE`. Deux demandes de recette de Hermann, le 11/12/2026.
- Branche : `feat/formats-presentation-champs` (PR #473). Commit de départ : `c71173cef`.

## Périmètre demandé (texte de Hermann)

1. « "Récupération" dois devenir Récupération après l'exercice, c'était une décision déjà prise, pour l'exercice libre et tous les formats »
2. « For Time : Lorsque je sélectionne séries identiques, le ligne nombre de répétition / objectif de durée ne doit pas apparaître »

## Périmètre traité

1. La ligne de réglage « Récupération » s'appelle désormais « Récupération après l’exercice » à deux endroits :
   - la feuille des paramètres d'exécution, pour l'exercice libre et les mouvements ;
   - la dernière ligne des paramètres de chaque format.

   La version anglaise suit (« Recovery after the exercise »).
2. Sur l'écran du For time (feuille dépliée en place, avec le tableau des tours), en séries Identiques, la ligne « Nombre de répétitions » / « Objectif de durée » n'apparaît plus : la valeur se saisit dans le Tour 1 du tableau. La modale ouverte depuis la composition n'a pas de tableau ; elle garde donc cette ligne, qui y est le seul endroit de saisie.

## Constats et comparaison historique

- **Point 1.** La décision existe : D-634 (2), du 10/12/2026, fixe le vocabulaire « Récupération après l'exercice » pour la fin du format (commits `f2cdb9881` et `cda783f75`). Elle est écrite sur la branche documentaire `origin/docs/planification-grille-creneaux`, absente de cette branche.
  - D-674 (`4c37f6bbf`, 10/12) n'avait appliqué ce libellé qu'au Tabata, au 30/30 et au HIIT dépliés.
  - Classe A (conformité à une règle écrite). La source normative n'est pas fusionnée ici : aucune fusion n'a été faite, on se contente de la citer.
- **Point 2.** Depuis `1e2a5964c` (D-681 (7)), le Tour 1 du tableau porte la valeur en Identiques. La ligne de cible commune faisait donc double emploi. Classe B (demande explicite de Hermann). Le registre de cette branche reçoit D-681 (11).
- **Autres libellés « Récupération », laissés inchangés** (pas de changement extrapolé) :
  - la ligne de la carte « Récupération 20 s » sous l'occurrence ;
  - le titre de phase pendant l'exécution ;
  - le menu Placement ;
  - le Déroulé ;
  - la catégorie « Récupération ».

## Modifications

- `src/shared/i18n/resources/frExecutionParameters.ts`, `fr.ts`, `enExecutionParameters.ts` et `enScreensActivities.ts` : libellés modifiés, ancien libellé annoté comme remplacé.
- `src/features/activities/ExecutionParametersSheet.tsx` : `uniformTargetShown` est faux pour la feuille For time en place.
- Tests, `CompositionScreen.mouvementsFormats0612` :
  - le libellé attendu de la Progression est mis à jour ;
  - le test des Identiques vérifie l'absence de la ligne de cible. Ce test échoue si on retire la correction.
- Registre ch07 : ajout de D-681 (11).

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- Tests ciblés : `mouvementsFormats0612`, `ExecutionParametersSheet.format0711` et `ExerciseRecovery`. Résultat : 79 tests passent. 2 échouent, dans `ExerciseRecovery` ; ces échecs existaient déjà avant (`execution-sheet-validate` introuvable, voir le rapport `2026-12-11_FORTIME-TABLEAU-PAUSE.md`).
- Campagne large `src/features/activities`, `src/features/sessions` et `src/shared/i18n`, lancée avant la restriction du point 2 : 241 suites vertes, 11 en échec.
  - 9 de ces suites figurent dans la liste des échecs déjà connus : `CompositionScreen.test`, `r7`, `compositionRail`, `compositionDeletion`, `ExerciseScreen`, `ExerciseRecovery`, `movementPhaseDurations.a2b`, `CompositionMovementFlow.integration` et `CatalogueLifecycle.e7`.
  - Les 2 autres échouaient à cause de ces changements et passent maintenant : le libellé dans `mouvementsFormats0612`, la modale de la composition dans `format0711`.

## Hypothèses non démontrées

- La longueur du nouveau libellé dans la feuille et dans les cadres des formats doit être vérifiée sur l'iPhone (retour à la ligne éventuel).

## Hors périmètre

- Le stockage de D-634 (1), c'est-à-dire la Récupération globale au format plutôt que portée par chaque mouvement, n'est pas traité.
- La copie Figma `14430:1329`.

## Vérifications à faire sur iPhone

- La feuille d'un exercice libre et le cadre des paramètres d'un format affichent « Récupération après l’exercice ».
- For time, Séries sur Identiques : la ligne « Nombre de répétitions » / « Objectif de durée » n'apparaît pas.

## Fichiers modifiés

- `src/shared/i18n/resources/frExecutionParameters.ts`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/enExecutionParameters.ts`
- `src/shared/i18n/resources/enScreensActivities.ts`
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`. L'arbre est propre après le push.
