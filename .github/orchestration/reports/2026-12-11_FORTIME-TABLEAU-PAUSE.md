# 2026-12-11 — FORTIME-TABLEAU-PAUSE

## Identifiant et objectif

- Mission : `FORTIME-TABLEAU-PAUSE` — appliquer le prompt du 11/12/2026 (`docs/PROMPT-CLAUDE-CODE-FORTIME-TABLEAU-PAUSE-2026-12-11.md` sur `origin/docs/planification-grille-creneaux`, lu par `git show` après `git fetch`) comme un delta sur D-679 et D-680. Le travail en cours sur la même branche est inclus : « Ajoute la distance au Mode » (D-679 (3)), demandé par Hermann le 10/12/2026.
- Branche : `feat/formats-presentation-champs` (PR #473). Commit de départ : `a795b83ff`.
- Figma : `G6RY5Ebhgwb4AHIOYDwwvg`, nœud `13685:1528`, lu par `get_design_context` avec la capture d'écran.

## Périmètre demandé / traité

| Règle (prompt, D-635 provisoire → D-681) | État |
|---|---|
| 1. Un seul tableau, en colonnes ; aucun tableau en lignes | Déjà conforme (D-679 (1), vérifié par le test « ligne Séries sans tableau »). Aucune modification. |
| 2. Ordre : Mode, Séries, Charge, Autres paramètres → └ De chaque côté, └ Pause entre les séries (Sans / Avec, Sans par défaut), └ Cadence ; pas de Rôle | Pause : la durée unique en première ligne devient un choix Sans / Avec, placé sous « De chaque côté ». Cadence : **absente jusqu'ici en For time**, ajoutée (contrôle de l'exercice libre réutilisé tel quel). Rôle : déjà retiré (D-680 (1), vérifié). |
| 3. Sous la valeur : « (20 kg) » si Avec ; pause si Avec, titre « Pause » une fois à gauche ; « — » à saisir ; rien dans la dernière colonne ; police normale | Fait : la case de pause reprend le style de la case de charge et s'atteint de la même façon (Précédent / Suivant). |
| 4. Groupe centré verticalement ; la ligne s'agrandit | Fait pour le For time seulement (`forTimeRowGeometry`). La ligne passe de 48 à 62 quand la charge et la pause sont affichées ensemble ; la charge seule passe du haut 2 au haut 6 (centrée). Autres formats : géométrie inchangée. |
| 5. Identiques / Variables | Variables : valeurs par colonne. Identiques : une saisie dans la colonne 1 est reprise par les colonnes encore vides ou égales à l'ancienne valeur (valeur, charge, pause). Modifier une colonne suivante : **À CLARIFIER**, non tranché. |
| 6. Le chronomètre compte la pause | Conforme sans modification, vérifié à la lecture du code : le chronomètre `elapsed` du For time (`projection.ts`) tourne pendant toute la portée. La durée estimée reste hors pause (D-680). Pas de test dédié. |
| 7. Option sélectionnée à droite | Conforme : `SegmentedControl` existant. |
| D-679 (3) : Mode Distance | Fait : trois options, aucun « Résultat mesuré » en For time. Les cases de distance de la carte se saisissent au pavé décimal (`400 m`). |

## Constats et historique (règle de comparaison)

- D-680 (2), livré au commit `a795b83ff`, gardait une pause unique dans `values.pause`. D-681 la remplace pour la saisie et l'affichage par `values.pauseOn` et `values.pauses` (une pause par tour). Le domaine écrit chaque pause dans sa série (`pauseSeconds`). L'exécution reste celle de D-680 : le filtre `BETWEEN_SERIES_PAUSES` de `plan.ts` n'est pas modifié.
- Séries identiques : la dernière série n'a pas de pause. Elle reste pourtant « identique » aux autres pour la comparaison, sinon le contrôle « Séries » basculerait seul sur Variables.
- Défaut trouvé pendant le travail : le second choix du Mode (Durée puis Distance) était perdu. La feuille déployée applique plusieurs changements de suite avant un nouveau rendu, et l'indicateur `pending` de `parametersSheet` n'était jamais remis à zéro. Correction : `pending = false` au début de `commit()`.
- Le tiroir « Autres paramètres » (`DrawerReveal`) garde son contenu figé pendant son animation. Le choix Sans / Avec lit donc des références à jour (`seriesPauseOnRef`, `seriesPauseRef`).
- For time choisi sans aucun objectif saisi : la feuille appliquait le Mode seulement si la configuration était valide. En For time déplié, un Mode dont seuls les objectifs manquent est maintenant appliqué ; les cases rouges « — » de la carte demandent ensuite les valeurs.

## Hypothèses non démontrées / points à arbitrer

- **À CLARIFIER (règle 5)** : modifier une colonne suivante en Identiques. La recommandation du prompt (basculer « Séries » sur Variables en gardant les valeurs) n'est pas appliquée.
- **Possible contradiction**, sans blocage : l'écran Figma montre des pauses avec Exécution « En alternance », alors que D-680 ne joue pas la pause en alternance. La règle d'exécution D-680 est gardée, comme le prompt le demande.
- Réouverture d'une séance enregistrée : « Avec » est relu à partir d'une pause saisie. « Avec » sans aucune pause saisie redevient « Sans » (aucune valeur perdue).
- Distance : une seule unité par mouvement sur la carte, sans changement d'unité depuis une case.
- Le déplacement d'une ligne par appui long garde le pas de 48. Une ligne de 62 (charge et pause) se déplace avec un léger décalage.
- Figma `14430:1329` (copie identique) : supprimer ou garder ce nœud revient à Hermann. Rien n'est fait dans Figma.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : primitives natives, clavier, calculs, logique de De chaque côté et de la Cadence, Récupération après l'exercice et Repos entre les tours (D-634), buy-in et buy-out. Aucun de ces éléments n'est modifié ; la Cadence réutilise `cadenceControl` sans changement.
- CHANGE : ligne Pause entre les séries (Sans / Avec), ligne « Pause » du tableau, Cadence ajoutée aux « Autres paramètres » du For time, Mode Distance.
- FORBIDDEN, respecté : aucune nouvelle modale, aucune règle de calcul nouvelle. Les autres formats ne sont pas touchés : géométrie et ligne de pause seulement quand `SeriesAccess.pause` est défini, ce qui n'est le cas que pour le For time.

## Modifications

- `src/domain/sessions/formatModels.ts` :
  - `MovementValues.pauseOn` et `pauses` ;
  - `forTimeParameters` calcule la pause de chaque série ; elle ne reçoit plus de pause unique ;
  - distance (`MovementValues.distance`, prescription en mode Distance, `lastRepetitionsLocked`).
- `src/domain/sessions/formatReedit.ts` : `forTimeValuesOf` lit les pauses par tour et la distance ; `sheetValuesOf` garde `pauseOn` et `pauses`.
- `src/features/activities/ExecutionParametersSheet.tsx` :
  - prop `seriesPause` ;
  - ligne Sans / Avec ;
  - Cadence ajoutée au For time ;
  - champ « pause » unique retiré ;
  - pas de « Résultat mesuré » en For time ;
  - Mode appliqué quand seuls les objectifs manquent.
- `src/features/sessions/ForTimeBlocks.tsx` :
  - pause par colonne ;
  - titre « Pause » ;
  - géométrie centrée et hauteur de chaque ligne ;
  - reprise des valeurs en Identiques ;
  - case de distance.
- `src/features/sessions/FormatTables.tsx` : la case gère la distance (`distanceUnit`) ; le clavier parcourt les cases de pause ; `valueText` affiche la distance.
- `src/features/sessions/FormatModelScreen.tsx` :
  - Distance acceptée en For time ;
  - `distance` et `seriesPause` passés à la feuille ;
  - barre d'unités masquée en Distance ;
  - `pending` remis à zéro.
- Tests :
  - `CompositionScreen.mouvementsFormats0612.test.tsx` : lignes For time, Distance, pause par tour, centrage ;
  - `forTime.series.pre11.test.ts` : le test D-680 est remplacé par les tests D-681.
- Docs : registre ch07, D-679 (3) annoté comme livré, D-680 (2) annoté, D-681 ajouté. Synchronisation code / documentation : classe B.

## Preuves et tests

- `npx tsc --noEmit -p .` : aucune erreur.
- `npx jest --maxWorkers=1 CompositionScreen.mouvementsFormats0612` : 48 tests, tous PASS. Ils couvrent :
  - les lignes du For time (Cadence comprise) ;
  - le Mode Distance (`400 m`, pavé décimal) ;
  - Sans par défaut, puis Avec : titre « Pause » unique, une pause par tour sauf la dernière, valeurs 1′00″ et 1′30″, retour à Sans ;
  - le centrage (48 → 62, haut 6 / 12).
  Une exécution avec `--maxWorkers=2` a échoué une fois sur le test Sans / Avec, avant la correction des références du tiroir ; elle est ensuite passée.
- `npx jest --maxWorkers=2 forTime.series.pre11 forTime (domaine, exécution)` : 4 suites, 37 tests, tous PASS (pauses par tour ; Sans, Avec sans valeur, Sans gardant les valeurs ; exécution D-680 inchangée).
- Suite élargie (`--maxWorkers=2`, formats, For time, feuille, exécution et autres fichiers retenus par le motif) : **arrêtée par Claude Code pour mémoire insuffisante, non relancée**. Avant l'arrêt : 44 suites vertes, dont `ExecutionParametersSheet.test`, `ExecutionScreen.forTime.pre11`, `FormatModelScreen.tableauUnique` et `FormatModelScreen.c3`. 12 suites en échec. Parmi elles, 11 figurent comme échecs préexistants dans les rapports des 02 au 07/12 :
  - `CompositionScreen.test` (T01-S10, REWORK04), `r7`, `compositionRail`, `compositionDeletion` ;
  - `ExerciseScreen` ×3, `ExerciseRecovery`, `movementPhaseDurations.a2b`, `CompositionMovementFlow.integration` ;
  - `CatalogueLifecycle.e7`, `pre4Story11Controls`, `formatsWindowRoute`.
  La douzième, `SqliteSessionRepository.test` (« PRE-3, NodeSqliteDatabase REAL »), porte sur la base SQLite réelle, que cette mission ne touche pas. Son caractère préexistant n'a pas été revérifié sur le commit de départ.

## Vérifications sur iPhone (Hermann)

- Tableau du For time : avec charge, sans charge, avec pause et valeurs saisies, avec charge et pause (ligne agrandie, groupe centré).
- Sans / Avec de la pause : par défaut Sans ; Avec fait apparaître le titre « Pause » et les cases « — », sauf dans la dernière colonne.
- Cadence (Autre / 1’’ / Sans) sous « Pause entre les séries ».
- Mode Distance : saisie `400` → « 400 m ».
- Exécution : chaque pause jouée après la série de son tour, mais pas en « En alternance ».

## Commit final et état Git

- Commit de livraison : `88f360654` (code, tests, registre, ce rapport), poussé sur `origin/feat/formats-presentation-champs`.
- État Git après livraison : arbre propre, branche synchronisée avec `origin`.
