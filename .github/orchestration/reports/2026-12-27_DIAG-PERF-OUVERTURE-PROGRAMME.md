# 2026-12-27 — DIAG-PERF-OUVERTURE-PROGRAMME

## Identifiant et objectif

- **Mission** : diagnostic seul, sans correction.
- **Demande de Hermann (27/12/2026)**, avec la vidéo `ScreenRecording_12-27-2026_10-30-37_1.mp4` : « Problème de performance de l'affichage. Fais un diagnostic precis des causes réelles. »
- **Type** : diagnostic. Aucun fichier applicatif n'est modifié. Ce rapport et les sources du banc de mesure sont les seuls ajouts.

## Branche et commit de départ

- Branche `diag/perf-ouverture-programme`, partie de `integration/fortime-programmes-20261211` en `5d0063431`.
- Travail fait dans la copie de travail séparée `C:\Dev\KODJO-PERF`.

## Périmètre

- **Demandé** : cause réelle de la lenteur d'affichage montrée dans la vidéo.
- **Traité** : ouverture de la modale « Modifier le programme » d'un programme en cycles, depuis la carte « Gérer le plan et les phases ».

## Constats

### 1. Ce que montre la vidéo (analyse image par image, 60 i/s)

| Instant | Écran |
|---|---|
| 0,55 s | Toucher de « Gérer le plan et les phases » |
| 0,75 – 0,95 s | Montée de la feuille |
| 1,00 s | En-tête, dates et frise des phases affichés |
| 1,00 – 2,85 s | **Rien d'autre** : zone des routines vide pendant ≈ 1,85 s |
| 2,85 s | Toutes les lignes de routines apparaissent d'un coup (Pont…, Tabata…, course Tabata, Circuit autour de format Tabata, Air squat + Renforcement) |

La feuille elle-même est fluide. Le défaut est l'attente des lignes de routines.

### 2. D'où viennent les lignes de routines (code)

`ProgramSheetScreen.tsx`, effets de chargement :

1. `getProgram` + `calendarVersions`, puis `setDraft`, `setSetting` et `setStored`. La frise des phases s'affiche à ce moment-là (1,00 s).
2. Ce rendu fabrique `draftEdit`, qui lance `pumpDraft` puis `programs.draft(edit, from, to)`.
3. Les lignes, le plan et les paliers de la frise ne lisent que `draftState`, le résultat de ce calcul. Aucun affichage intermédiaire n'existe.

`ProgramService.draft` (refonte A) rejoue **l'enregistrement complet** dans une transaction toujours annulée (`DraftRollback`) :

- `stateKey` avant ;
- `applyEdit` complet, avec toutes ses écritures : consolidation des passages par routine, `saveWithCalendar`, `followProgramPeriod` et `removeOutsidePeriod` par routine, `extendCycleLevels`, `refreshSchedules`… ;
- `stateKey` après ;
- `agendaData` ;
- `summary` et `levelStarts` par routine ;
- puis `ROLLBACK`.

Ce travail est refait même quand rien n'est modifié, c'est-à-dire à chaque ouverture.

Sur l'iPhone, chaque calcul passe aussi par `ExpoDatabase.withExclusiveTransactionAsync`, qui :

- ouvre une **nouvelle connexion SQLite** (`openDatabaseAsync`, `useNewConnection`) ;
- applique les pragmas ;
- fait `BEGIN`, le travail, `ROLLBACK` ;
- ferme la connexion.

Dans expo-sqlite 57.0.1, chaque `runAsync`, `getFirstAsync` ou `getAllAsync` fait 3 à 4 allers-retours vers le fil natif : `prepareAsync`, `executeAsync`, lecture, `finalizeAsync` (`node_modules/expo-sqlite/src/SQLiteDatabase.ts`, lignes 358 à 413).

### 3. Mesure en base SQLite réelle (`node:sqlite`, mêmes dépôts et services que l'appareil)

Scénario : programme « Cycles avec allègement » de 3 cycles, routines du programme avec un palier par cycle, autres routines hors programme. Pour un calcul du brouillon (`programs.draft`) :

| Routines du programme / autres | Requêtes SQL | Temps node:sqlite (synchrone) |
|---|---|---|
| 5 / 0 à 40 | **735** | 117 – 123 ms |
| 10 / 20 | **1 405** | 193 ms |

- Le coût est **linéaire** : environ 135 requêtes par routine du programme.
- Le nombre de routines hors programme ne change rien, car `listRoutines` lit tout en 6 requêtes.

Détail pour 5 routines :

| Étape | Appels | Requêtes |
|---|---|---|
| `applyEdit` (corps de l'enregistrement, écritures comprises) | 1 | **512** (70 %) |
| ↳ `Levels.consolidateIn` (passages dérivés) | 5 | 175 |
| ↳ `Levels.extendCycleLevels` | 1 | 105 |
| ↳ `Levels.refreshSchedules` | 1 | 105 |
| ↳ `followProgramPeriod` + `removeOutsidePeriod` | 5 + 5 | 70 |
| `stateKey` (avant et après, pour `differs`) | 2 | 68 |
| `Levels.summary` + `Levels.levelStarts` | 5 + 5 | 140 |
| `listRoutines` (toutes les routines, 7 fois) | 7 | 42 |
| `agendaData` (le plan affiché) | 1 | **7** |

Lectures répétées dans un même calcul, pour 5 routines :

- `SELECT id FROM users WHERE singleton_key = ?` : 57 fois.
- Les 5 tables de paliers d'une routine (`routine_levels`, `routine_level_natures`, `routine_tracked_parameters`, `routine_level_values`, passages) : 55 fois chacune, soit 11 fois par routine.
- Historique **complet** des exécutions (`occurrenceExecutions().list()`, jointure `link`/`execution`) : 41 fois. Sur l'iPhone, cette lecture grossit avec l'historique réel ; dans le banc elle est vide.

**Ordre de grandeur sur l'iPhone** : 735 requêtes font environ 2 500 allers-retours natifs asynchrones, plus l'ouverture et la fermeture d'une connexion. Cela correspond aux ≈ 1,85 s observées. Le coût par aller-retour sur l'iPhone n'est pas mesuré ; voir « Hypothèses ».

### 4. Calculs redondants (écran réel en test, `ProgramDraft.refonteA`, base réelle)

Appels relevés à l'ouverture d'un programme existant, puis à un retour au premier plan :

- Ouverture : `getProgram` et `calendarVersions`, puis `draft` n° 1, en cascade et non en parallèle.
- Chaque retour au premier plan (`useFocusEffect` : `setPlanReload`) :
  - relance un `draft` complet avec une **édition identique** (815 octets, contenu inchangé) ;
  - relance `routinesOf` 3 fois.
- Un calcul dépassé pendant son exécution est jeté (`draftInputRef.current === input`) et le suivant repart de zéro. Si une entrée change pendant le calcul n° 1, l'attente double.

## Cause réelle

Classe : **démontrée** par la structure du code et par le comptage des requêtes.

Depuis la refonte A, les lignes de routines de la modale attendent un calcul du brouillon qui rejoue tout l'enregistrement du programme :

- dans une transaction annulée, sur une connexion SQLite neuve ;
- environ 735 requêtes pour 5 routines ;
- 70 % de ce volume se trouve dans `applyEdit`, travail inutile quand rien n'est modifié. Ce sont surtout des lectures : 720 SELECT et 15 écritures sur les 735 appels. [« 70 % de ce volume sont des écritures et des consolidations inutiles » — remplacé le 27/12/2026, formulation inexacte relevée par l'audit indépendant `2026-12-27_AUDIT-PERFORMANCE-ECRANS-LISTES.md`, F01.] ;
- les mêmes lectures sont refaites 11 à 57 fois.

Avant la refonte A, le plan affiché venait de `programs.planData`, une lecture directe d'`agendaData` de 7 requêtes.

### Facteurs aggravants

1. **Cascade** : rien ne se calcule avant la fin du chargement du programme et du rendu qui suit.
2. **Aucun affichage intermédiaire** : les routines enregistrées, déjà lues par `routinesOf`, ne sont pas montrées pendant le calcul.
3. **Recalcul sans changement** : chaque retour au premier plan (fermeture de Planifier ou de Paliers) relance un calcul complet avec la même édition.
4. **Coût qui croît avec l'usage** : l'historique complet des exécutions est relu environ 8 fois par routine. Plus Hermann s'entraîne, plus l'ouverture ralentit.

## Analyse historique

| Élément | Valeur |
|---|---|
| Parcours | Programmes → carte → « Gérer le plan et les phases » → modale du programme |
| Mécanisme en cause | `ProgramService.draft` lu par l'écran, introduit par `ebce856f7` « refactor(programmes): brouillon unique du programme (refonte A) », 27/12/2026 |
| Chemin remplacé | `programs.planData(planStart, planEnd)` et `programs.followedRoutines(...)`, lectures directes (diff de `ebce856f7`, lignes `-` de `ProgramSheetScreen.tsx`) |
| Corps rejoué | `applyEdit`, issu de l'enregistrement T3, avec la consolidation des paliers (`56f73ddba`, lot 5A) et `extendCycleLevels` (`98678a426`, D-711), jusque-là exécutés seulement à « Enregistrer » |
| Introduction et détection | Introduit par `ebce856f7`, détecté par la recette du 27/12/2026 (cette vidéo) |
| Dernier succès comparable | Aucune vidéo conservée de la même ouverture avant `ebce856f7` |
| Attribution | Volume de requêtes : **démontrée**. Part exacte dans les 1,85 s : **plausible**, faute de mesure sur l'iPhone. |

Ce n'est pas un problème d'animation : la feuille, le thème et la frise des phases s'affichent à temps.

## Hypothèses non démontrées

- Coût d'un aller-retour expo-sqlite sur cet iPhone : non mesuré, la console Metro 8081 n'est pas accessible.
- Nombre de calculs du brouillon déclenchés à l'ouverture sur l'iPhone : un seul attendu (focus avant la fin du chargement), non observé directement.
- Volume réel de l'historique des exécutions de Hermann : inconnu, il aggrave le facteur 4.

## Pistes de correction (non appliquées, à décider)

1. **Ouverture sans modification** : lire l'état enregistré directement (plan, routines, paliers), sans transaction à blanc ; `differs = false`. Le brouillon complet n'est calculé qu'après une vraie modification.
2. **Ne jamais recalculer une édition identique** : mémoriser la dernière entrée de `pumpDraft`.
3. **Afficher tout de suite les routines enregistrées** pendant un calcul, puis remplacer par le brouillon.
4. **Dans `draft`** : lire une fois par calcul l'historique des exécutions, l'utilisateur et les paliers de chaque routine (cache de portée) ; ne pas consolider les passages dans un brouillon.
5. Éventuellement, une connexion de brouillon réutilisée au lieu d'une connexion neuve à chaque calcul.

Les pistes 1 à 3 suppriment l'attente à l'ouverture. La piste 4 réduit le coût de chaque modification.

## Preuves et tests

- Vidéo : planches à 12 i/s (`ff3.py`) et détection de mouvement image par image (`frames.py`).
- Banc 1, `draftCost.perf.test.ts` : 4 cas PASS. Requêtes et temps par calcul, détail par étape et par requête.
- Banc 2, `openCount.perf.test.tsx` : PASS. Appels de service à l'ouverture de l'écran réel.
- Commande : `npx jest <banc> --maxWorkers=1`, dans `C:\Dev\KODJO-PERF`.
- Les sources des bancs sont conservées dans `_bmad-output/diag-perf-ouverture-programme/` (extension `.txt`, hors de la suite Jest).
- Aucun test applicatif n'est lancé, puisqu'aucun code applicatif n'est modifié.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : tout le code applicatif, inchangé.
- **CHANGE** : ce rapport et les deux sources de banc archivées.
- **FORBIDDEN** : toute correction tant que Hermann ne l'a pas demandée ; toute modification de la ligne d'intégration hors de ce rapport.

Classe de synchronisation code/documentation : **D**, aucun comportement modifié. Aucun document mis à jour.

## Vérifications restant à faire sur l'iPhone

- Après correction : temps entre la montée de la feuille et l'affichage des routines.
- Optionnel, avant correction : une mesure temporaire du temps de `programs.draft` sur l'appareil.

## Fichiers modifiés

- `.github/orchestration/reports/2026-12-27_DIAG-PERF-OUVERTURE-PROGRAMME.md`
- `_bmad-output/diag-perf-ouverture-programme/draftCost.perf.test.ts.txt`
- `_bmad-output/diag-perf-ouverture-programme/openCount.perf.test.tsx.txt`

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `diag/perf-ouverture-programme`, fusionné dans `integration/fortime-programmes-20261211`.
