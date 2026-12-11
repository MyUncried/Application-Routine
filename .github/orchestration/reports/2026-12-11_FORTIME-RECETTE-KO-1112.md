# Rapport de mission — FORTIME-RECETTE-KO-1112 (11/12/2026)

## Identifiant et objectif

- Mission : `FORTIME-RECETTE-KO-1112`. Objectif : corriger les trois lignes KO du cahier de recette du 11/12/2026.
- Branche : `feat/formats-presentation-champs` (PR #473).
- Commit de départ : `bc772cf4c`.

## Périmètre

Demande de Hermann : « Les tests sont réalisés, regarde le cahier de recette. » Il a mis trois lignes en KO :

1. `r1112-mode-distance` : « l’unité (rép.) sous le nom n’est pas modifiée » (capture IMG_1466 : Mode Distance, « (rép.) » sous le nom).
2. `r1112-identiques@v3` : « L’option reste sur identique mais quand on repasse variable les colonnes restent en format identique ».
3. `r1112-pause-execution` : « La pause ne s’exécute pas ».

Les libellés séries / tours (commit `bc772cf4c`) n'ont pas encore été vérifiés par Hermann.

## Comparaison historique et constats

- **Unité.** `parametersLine` (`ForTimeBlocks.tsx`) ne connaissait que la durée et les répétitions. Le Mode Distance (D-679 (3), commit `88f360654`) a été ajouté sans unité dédiée. Défaut introduit le 11/12 et détecté dans cette recette. Attribution démontrée.
- **Retour sur Variables.** `sheetValuesOf` relisait le type de séries avec le réglage enregistré `identicalSeries` (commit `c71173cef`, D-681 (10)). Ce réglage forçait Identiques même après le choix de Variables dans la feuille. Le test d'écran ne reproduisait pas le défaut, faute de réglage enregistré. Un test du domaine le reproduit : il échoue sans la correction et passe avec. Attribution démontrée : `c71173cef`.
- **Pause.** D-680 (2) (commit `a795b83ff`) ne jouait la pause que si une autre série suivait dans la même occurrence. En « En alternance », chaque tour est une occurrence distincte, donc la pause n'était jamais jouée. C'était la règle écrite : le rapport `2026-12-11_FORTIME-TABLEAU-PAUSE.md` la signalait comme « possible contradiction » avec Figma.
  - Second défaut : lorsqu'une Récupération est saisie, elle remplaçait la dernière pause de chaque occurrence (D-248), puis le For time la supprimait. La pause disparaissait donc aussi.
  - Le KO de Hermann porte sur une ligne qui attend une pause après les tours 1 et 2. Il vaut décision : classe B, D-681 (17).

## Modifications

- `ForTimeBlocks.tsx` + `fr.ts` / `enScreensActivities.ts` : « (distance) » en Mode Distance.
- `formatReedit.ts` (`sheetValuesOf`) : le type de séries est lu dans les paramètres appliqués par la feuille, sans le réglage enregistré.
- `plan.ts` (`emitOccurrence`) :
  - la pause est jouée si une autre série du mouvement suit dans le registre complet de l'exercice, ce qui couvre l'alternance ;
  - en For time, la Récupération ne remplace plus une pause entre deux tours.
- Tests :
  - nouveau `forTime.pauseTours1112` : alternance, mouvement seul, chrono continu pendant la pause ;
  - `forTime.series.pre11` : retour sur Variables ;
  - `mouvementsFormats0612` : colonnes modifiables après Variables ;
  - `forTime.recette1711` : deux attentes « aucune pause » remplacées.
- Registre ch07 :
  - D-681 (15) et (16), classe A ;
  - D-681 (17), classe B ;
  - D-680 (2) annotée comme remplacée.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `jest --maxWorkers=2` sur l'exécution (domaine et écrans), FormatModelScreen, formats.recette, CompositionScreen.forTime, mouvementsFormats0612, ExecutionParametersSheet, formatSheetContext, les tests For time et formatReedit du domaine, et i18n : 117 suites, 1386 tests réussis, 32 ignorés.
- Le nouveau test de pause échouait avant la correction (aucune pause dans le plan). Le test du retour sur Variables échoue lui aussi sans la correction.

## Hypothèses non démontrées

- La séance de Hermann est en « En alternance » (capture : deux mouvements, Exécution « En alternance »). Si elle était en « À la suite », la pause était déjà jouée et la cause du KO serait autre.

## Hors périmètre

- Exécution du Mode Distance : Hermann ne l'a pas encore testée.

## Vérifications à faire sur iPhone

- Mode Distance : « (distance) » sous le nom.
- Identiques, puis Variables : les colonnes 2 et suivantes redeviennent modifiables.
- Séance : pause de 1′00″ après le tour 1 et de 1′30″ après le tour 2, aucune après le dernier tour ; le chrono continue.

## Fichiers modifiés

- `src/features/sessions/ForTimeBlocks.tsx`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/enScreensActivities.ts`
- `src/domain/sessions/formatReedit.ts`
- `src/domain/execution/plan.ts`
- tests : `forTime.pauseTours1112` (nouveau), `forTime.series.pre11`, `mouvementsFormats0612`, `forTime.recette1711`
- registre ch07
- ce rapport

## Commit final et état Git

Le commit qui contient ce rapport est poussé sur `origin/feat/formats-presentation-champs`. L'arbre est propre après le push.
