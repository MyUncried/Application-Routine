# Pause entre les côtés visible dans les formats — 07/12/2026

- **Mission** : demande de Hermann du 07/12/2026 : « Si le changement de côté est activé, la pause au changement de côté est une variable avec une ligne visible, pourquoi a-t-elle disparu ? Ce sont encore des régressions ».
- **Branche / départ** : `recette/agenda-axe-20261124`, `98ae8272a`.

## Historique (diagnostic obligatoire)

| Date | Commit | Effet |
|---|---|---|
| 19/10 | `448a563b8`, `db7f24fcb` | Ligne Pause entre les côtés visible sous Avec (PRE-5 2.5, RC-6) : dernier état conforme. |
| 17/11 | `e8f6eb2dc` | Retrait écrit pour For time : décision de Hermann, conservée. |
| 18/11 | `5e8c70820` | Retrait écrit pour EMOM en Répétitions (emom-9) : décision de Hermann, conservée. |
| 25/11 | `7d68c994c` | **Introduction du défaut**. Pour D-604 (« Charge et De chaque côté »), j'ai lu « De chaque côté » comme la seule option ; la ligne a été masquée pour tout format, porteur ou à départ rapide. La valeur continuait de compter dans la durée. |
| 29/11 | `2e0dbef82` | Rétablie pour À l'échec seulement (lot 24). |
| 07/12 | — | **Détection** par Hermann. Progression : durée ≥ 1′22″ avec des pauses à 0″ ; le reste venait de valeurs sans ligne. |

Attribution : **démontrée** (`git log -L` sur la condition `sideSettingsShown`).

## Modification

- `ExecutionParametersSheet.tsx` : `sideSettingsShown = bilateral && !forTimeSheet && !(emomSheet && mode === "REPETITIONS")`. L'ancienne condition est annotée.
- Registre ch07, D-604 : précision datée. Classe **B** : règle précisée par la demande explicite de Hermann.

## Tests

- Nouveau : `ExecutionParametersSheet.pauseCotes0712.test.tsx`. Progression, Renforcement, Tabata, 30/30, Superset et À l'échec : ligne présente sous Avec, absente sous Sans.
- Attendus annotés : `ExecutionParametersSheet.format0711` (EMOM en Durée, AMRAP) et `FormatModelScreen.d603` (liste des absents).
- `npx jest src/features/activities src/features/sessions` : seuls restent les échecs préexistants connus. Ce sont rail, suppression, ExerciseScreen, ExerciseRecovery, a2b, e7, r7, et deux de CompositionScreen (D-511, modale plein écran). Aucun échec dans `src/features/activities`.
- `npx tsc --noEmit -p .` : 0 erreur.

## Non traité : à arbitrer

- **Récupération des mouvements d'un format** : D-604 l'a retirée de la modale, à régler « sur l'écran principal du format ». La Progression n'a pourtant aucun réglage de récupération. La Récupération héritée de chaque exercice compte dans la durée, sans ligne visible (ex. : Progression de Bhujangasana et Bird-dog). C'est une décision de Hermann : soit afficher une ligne, soit ne plus la compter.

## Vérifications sur iPhone

1. Progression : déplier Bhujangasana (De chaque côté : Avec). La ligne « Pause entre les côtés » est visible et modifiable ; changer sa valeur change la « Durée totale ».
2. Même contrôle dans Renforcement, Tabata et Superset.
3. For time et EMOM en répétitions : toujours sans cette ligne.

## Fichiers, commit, état Git

Code, test, registre et ce rapport dans un seul commit (hash dans le compte rendu). Branche non poussée, aucune fusion.
