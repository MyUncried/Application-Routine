# 2026-12-26 — D714-REALISE-PREVU

## Identifiant et objectif

Demande de Hermann (26/12/2026), « Détail d'une séance dans l'Historique : réalisé et prévu (D-714, commit 33bcb8af7) » :

> - Chaque valeur s'affiche « réalisé / prévu », le prévu en gris (valeur du palier appliqué à la séance).
> - Réalisé égal au prévu : la valeur seule.
> - Exercice ou série non faits (séance partielle ou abandonnée) : ligne en gris, « — / prévu ».
> - Exercice commencé : séries faites « réalisé / prévu », séries non faites « — / prévu ».
> Classe B.
> Recette : séance de 3 exercices, objectif 12, abandonnée pendant la 2e série du 2e exercice, 10 répétitions faites à la 1re série. Exercice 1 fait comme prévu : « 12 » ; exercice 2 : « 10 / 12 » puis « — / 12 » ; exercice 3 : en gris, « — / 12 » partout.

## Branche et commit de départ

`fix/d714-realise-prevu`, créée depuis `origin/integration/fortime-programmes-20261211` @ `81e2847d4`.

## Périmètre

- Demandé : détail déplié d'une séance exécutée dans l'Historique (`CalendarWeekScreen`, liste `history`).
- Traité : celui-ci seulement. Agenda, Journal, séance manquée (valeurs prévues du palier) inchangés.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : détail de l'Agenda (valeurs du palier projeté) ; séance manquée de l'Historique ; composition des cartes du catalogue et du Journal (même composant `SessionCompositionTree`, rendu inchangé sans valeurs exécutées) ; séparateur « · », trois valeurs au plus puis « … », unité « rép. » ; exercices en Distance et tours de boucle AMRAP (valeurs exécutées seules, comme avant).
- CHANGE : ligne d'un exercice exécuté — chaque série « réalisé / prévu », prévu en gris (`colors.textSecondary`) ; égal : valeur seule ; série non faite : « — / prévu » ; aucune série faite : ligne en gris (nom et valeurs).
- FORBIDDEN : modifier l'instantané enregistré ; toucher aux fichiers des paliers (D-719, session parallèle) ; autre écran.

## Constats

- Le prévu est la cible de chaque série dans le plan compilé de l'instantané figé au lancement (palier appliqué, D-714). Les séries prévues sont lues dans les étapes du plan (`planLeavesOf`, nouvel export de `projection.ts`, lecture seule) ; une série jamais atteinte n'a pas de résultat et s'affiche « — / prévu ».
- Une série interrompue en répétitions sans répétitions enregistrées vaut « — » (règle existante de `seriesLines`) ; en durée, la durée active réalisée.

## Modifications

- `src/features/execution/executedValues.ts` : `executedComparison` (séries prévues/réalisées par exercice), `withExecutedComparison` (lignes « réalisé / prévu »), `executedVolumeText`.
- `src/features/sessions/sessionCatalogueProjection.ts` : champ facultatif `executed` de la ligne d'exercice (`ExecutedVolume`).
- `src/features/sessions/SessionCompositionTree.tsx` : rendu des segments, prévu en gris, ligne non faite en gris (seulement si `executed` est présent).
- `src/features/planning/PlanningService.ts` : `executedSnapshot` renvoie aussi la comparaison.
- `src/features/planning/CalendarWeekScreen.tsx` : arbre de la séance exécutée complété par la comparaison.
- `src/domain/execution/projection.ts` : export `planLeavesOf` (lecture).
- i18n `fr.ts` / `enCore.ts` : `executedValue` (« {done} / {planned} »), `executedMissing` (« — »).
- Tests : `executedValues.d714.test.ts` (cas de recette), `CalendarWeekScreen.integration.test.tsx` (recette 2 mise à jour, nouveau test de recette avec couleurs).

## Synchronisation code / documentation

Classe B. La règle est déjà écrite au registre ch. 07, D-714 (commit `33bcb8af7`, branche docs) : aucune propagation supplémentaire nécessaire, aucun patch. Formulations remplacées annotées dans le code (« [Valeurs réalisées seules — remplacé.] ») et dans le test (« [« 12 · 9 · 8 rép. » — remplacé.] »).

## Preuves et tests (seulement ceux qui couvrent les fichiers modifiés)

- `npx tsc --noEmit` : 0 erreur.
- `executedValues.d714.test.ts` : 3/3 (dont le cas de recette : ex1 « 12 · 12 · 12 rép. », ex2 « 10 / 12 · — / 12 · — / 12 rép. », ex3 « — / 12 · — / 12 · — / 12 rép. » en gris).
- `CalendarWeekScreen.integration.test.tsx`, tests D-714 : 4/4 (recette 1 et 3 inchangées ; recette 2 « 12 / 10 · 9 / 10 · 8 / 10 rép. » ; nouveau test de recette à l'écran, couleurs du prévu et des lignes vérifiées).
- `SessionCompositionTree.e3.test.tsx`, `recette3.circuits.test.tsx` (composant modifié) : 19/19.
- Non lancé : le reste de `CalendarWeekScreen.integration.test.tsx` (hors du chemin modifié, consigne de Hermann).

## Hypothèses non démontrées

- Exercice 1 fait comme prévu : affiché « 12 · 12 · 12 rép. » (chaque valeur seule, même format que le détail exécuté existant), et non « 3 × 12 rép. ».
- « En gris » : `colors.textSecondary` (gris des en-têtes de conteneur), pour le prévu comme pour la ligne non faite.
- Dans un exercice commencé, le « — » d'une série non faite reste en noir, seul « / prévu » est en gris.
- Exercice dans un Circuit ou un Cycle : une série prévue par tour/répétition, dans l'ordre du plan.

## Non corrigé / hors périmètre

Distance, boucles AMRAP : pas de « réalisé / prévu » (valeurs exécutées seules, comme avant).

## À vérifier sur iPhone

Cas de recette de Hermann (Historique, séance abandonnée) et une séance terminée avec une valeur corrigée.

## Fichiers modifiés

Liste « Modifications » ci-dessus et ce rapport.

## Commit final et état Git

Commit de cette branche contenant ce rapport ; branche poussée, non fusionnée dans l'intégration.
