# 2026-12-10 — PAUSES-REPOS-SANS-DEFAUT

## Objectif

Hermann, 10/12/2026 : « Pas de valeur par défaut pour les pauses et les repos ». Portée arbitrée (question posée) : « Paramètres globaux seuls ».

- Branche : `feat/formats-presentation-champs` (PR #473, vers `recette/agenda-axe-20261124`)
- Commit de départ : `d96cb8803`
- Décision : D-675 (classe B)

## Périmètre demandé / traité

Repos des paramètres globaux de tous les formats, page du format et format déplié de la Composition :

| Ligne | Formats | Avant | Après |
|---|---|---|---|
| Récupération / Pause entre les mouvements | Tabata, EMOM, Death by | 1′00″ | « — » |
| Récupération / Pause entre les mouvements | 30/30, HIIT, Renforcement, Progression, À l’échec | « Sans limite » affiché si vide | « — » |
| Repos entre deux AMRAP (blocs) | AMRAP | 2′00″ | « — » |
| Repos après chaque tour de boucle | AMRAP | 0″ | « — » |
| Repos entre les tours (réponse, ligne non affichée) | For time | 0″ | aucune |

Une case vidée revient à « — » (avant : gardait la valeur précédente). Sans valeur, aucun repos n’est joué ni compté (le domaine lisait déjà `?? 0` ou `undefined`).

Hors périmètre, inchangés : pauses de chaque série dans les tableaux (Tabata 10″, 30/30 30″, HIIT 20″, pause reprise de l’exercice au Renforcement et à l’échec) ; « Récupération après le tour » du Superset ; « Récupération » entre les blocs (D-648 (1)), déjà sans valeur ; réouverture d’un format enregistré (valeurs lues dans la séance).

## Modifications

- `src/domain/sessions/formatModels.ts` : `initialAnswers` sans `recoveryBetweenSeconds` (Tabata, EMOM, Death by), sans `restBetweenBlocksSeconds` / `loopRestSeconds` (AMRAP), sans `restBetweenRoundsSeconds` (For time) ; anciennes valeurs annotées.
- `src/features/sessions/FormatModelScreen.tsx` : `REST_KEYS` ; ligne de repos : placeholder « — », case vidée = réponse retirée (Superset exclu).
- Tests : `formatModels.c3` (valeurs initiales, durées avec repos saisi et sans), `FormatModelScreen.c3` (Tabata : « — » et 8′00″, 1′00″ saisie → 8′50″, case vidée → « — »), `FormatModelScreen.tableauUnique` (AMRAP « — »).
- Documentation : registre ch07, section D-675 ; D-674 « valeurs par défaut inchangées » annotée ; ch13 AMRAP « (0’’ par défaut) » annotée.

## Comparaison historique

Pas de régression : évolution arbitrée. Les valeurs venaient des « Défauts validés » (`initialAnswers`, ch07) et de CE-FMT AMRAP ; le point ouvert du rapport D-674 (« — » de la maquette contre 1′00″ de l’app) est tranché par cette décision. Aucun succès antérieur reclassé.

## Preuves et tests

- `tsc --noEmit` : OK.
- `jest --maxWorkers=2 src/domain/sessions src/features/sessions` : échecs du changement corrigés (3 fichiers, repassés verts). Restent les 8 fichiers déjà en échec sur la base (rapport D-673) et `CompositionScreen.recette1` (fermeture animée), en échec aussi avec le code de base (vérifié en remettant les deux fichiers source de `HEAD`).

## Hypothèses non démontrées

Aucune.

## À vérifier sur iPhone

Lignes de repos à « — » à l’ouverture d’un format ; saisie puis case vidée.

## État Git

Commit final et push sur `feat/formats-presentation-champs` : voir l’historique de la branche (commit qui contient ce rapport).
