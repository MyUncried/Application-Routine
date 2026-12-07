# Écart entre la durée de la carte et « Durée totale » d'un format déplié — 07/12/2026

- **Mission** : expliquer pourquoi la carte Progression affiche « ≥ 1′15″ » et la ligne « Durée totale » « ≥ 1′22″ » (question de Hermann, 07/12/2026).
- **Branche / départ** : `recette/agenda-axe-20261124`, `9e1d40d2c`.
- **Périmètre demandé** : explication. **Traité** : diagnostic seul, aucun fichier applicatif modifié.

## Constats

| Cas (iPhone) | Carte | Durée totale |
|---|---|---|
| Progression, 1 série | ≥ 30″ | ≥ 34″ |
| Progression, 2 séries | ≥ 45″ | ≥ 58″ |
| Progression, 3 séries | ≥ 1′15″ | ≥ 1′22″ |
| Renforcement « À la suite » | ≈ 1′45″ | 1′50″ |

- Même calcul des deux côtés : `computeStructureDuration`. Essai temporaire (27 combinaisons de pause entre les côtés et de récupération, construction puis relecture `modelStateOfCircuit`) : valeurs identiques. Le test a été supprimé.
- La différence vient de l'affichage :
  - **carte** : `formatSessionDurationEstimate` (`src/features/sessions/compositionPresentation.ts`) arrondit au pas `SESSION_DURATION_ROUNDING_SECONDS = 15` : vers le bas pour « ≥ », au plus proche pour « ≈ » ;
  - **« Durée totale »** (`FormatModelScreen`, `modelDurationText`) : valeur exacte.
- Vérification : 34 → 30, 58 → 45 et 82 → 75 (plancher au quart de minute) ; 110 → 105 (arrondi au plus proche). Les quatre cas concordent.
- Durée exacte de la Progression : 24″ par série (12 rép. × cadence 1″ × 2 côtés), plus 10″ fixes (pause entre les côtés et récupération). Bird-dog : répétitions sans cadence, travail inconnu, d'où « ≥ ».

## Hypothèses non démontrées

- La répartition exacte des 10″ fixes entre la pause des côtés et la récupération n'a pas été lue. Le journal temporaire n'a pas atteint l'iPhone.

## À arbitrer (classe C)

- Cohérence d'affichage : la carte arrondit au quart de minute, la ligne « Durée totale » montre la valeur exacte. Les options sont soit la valeur exacte partout dans le format, soit l'arrondi partout. Aucune modification sans décision.

## Modifications, tests, état Git

- Aucun fichier applicatif modifié (journal temporaire retiré par `git checkout --`). Tests : essai ponctuel décrit ci-dessus, non conservé ; aucun autre test applicable.
- Fichier modifié : ce rapport. Branche non poussée, aucune fusion.
- Vérification sur iPhone : aucune nécessaire tant que l'arbitrage n'est pas rendu.
