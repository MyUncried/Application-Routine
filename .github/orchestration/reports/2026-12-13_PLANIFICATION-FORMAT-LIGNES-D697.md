# Rapport de mission — PLANIFICATION-FORMAT-LIGNES-D697

- **Objectif** : passer « Planifier une séance / Planifier un parcours » au format en lignes (D-697), sans changer le contenu, l'ordre ni les règles.
- **Dépôt / branche** : `C:\Dev\kodjo-programmes-lot2`, `programmes/vues-descriptives-20261213`.
- **Commit de départ** : `4a0cb8301`.
- **Méthode** : BMAD, spec du lot `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md` (section « D-697 »).

## Périmètre demandé et traité

Les sections, les lignes et leur dépliage ; la roulette de répétition (avec le préfixe accordé automatiquement) ; la Fin en « Pendant | Jusqu'au » ; les Jours dans la ligne ; la roulette du rappel avec « Autre… » ; les tests demandés. Tout est traité, sauf trois points À CLARIFIER : l'unité mois, la ligne Paliers et l'unité de « Pendant » (voir la spec).

## Constats

- L'unité Mois n'existe plus dans le modèle (D-526).
- Il n'existe pas encore de matrice de paliers.
- La roulette native `@expo/ui` n'a pas de rendu Android. C'était déjà le cas de la carte de structure du programme.

## Modifications

- `src/features/planning/PlanningScreen.tsx` : le nouveau format.
- `src/features/planning/planningDraft.ts` : libellés purs.
- `src/domain/planning/Routine.ts` : préréglages du rappel.
- `src/features/programs/ProgramStructureCard.tsx` : export de `Segmented`, sans autre changement.
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts` : nouveaux libellés.
- Tests : `PlanningScreen.integration.test.tsx`, `planningGrid.test.ts`.
- Spec du lot : section D-697.

## Preuves et tests

- `npx jest -w 2 src/features/planning src/domain/planning src/features/programs src/shared/i18n` : 614 réussis, 1 ignoré, 0 échec.
  - Cas couverts : accord du préfixe ; « Aucune » masque Fin et Jours ; bascule Pendant / Jusqu'au ; Jours pour les semaines seulement ; roulette du rappel avec « Autre… » et valeur personnalisée ; une seule ligne dépliée ; date et heure de Début séparées.
- `npx jest -w 2 src/domain src/features/programs src/features/planning src/shared/i18n src/infrastructure/database src/features/sessions` : 6 237 tests ; 6 166 réussis, 47 ignorés, 24 en échec.
  - Ce sont les 24 échecs préexistants des séances et de leur persistance, dans les 13 mêmes suites qu'au commit de départ.
  - Aucun n'est dans la planification ni dans les programmes.
- `npx tsc --noEmit -p .` : 0 erreur.

## Hypothèses non démontrées / interprétations

Voir la spec : bornage du nombre au changement d'unité ; « Autre… » dans la ligne ; taille du contrôle segmenté ; Android.

## Non corrigé / hors périmètre

- Mois, Paliers et Pendant restent À CLARIFIER.
- Les 24 échecs préexistants des séances ne sont pas corrigés.
- Le passage en dates relatives des routines (D-696) attend ta décision.

## Vérifications sur iPhone

- **Sections et lignes** : sections grises, lignes de 44, valeurs bleues, fond bleu clair sur la ligne dépliée, une seule ligne dépliée à la fois.
- **Début** : date et heure s'ouvrent séparément (calendrier, roulette).
- **Répétition** : roulette à trois colonnes, « Tous les » / « Toutes les » qui suit l'unité, « Aucune » qui masque Fin et Jours.
- **Fin** : contrôle segmenté natif, calendrier ou roulette, libellés « Jusqu'au … » / « Pendant … ».
- **Jours** : pastilles dans la ligne, unité semaines seulement.
- **Rappel** : roulette et « Autre… » (heures / minutes), autorisation des notifications inchangée.
- **Bloc Séance par créneau** : inchangé.
- **Enregistrement** : création, modification depuis le Journal, modification d'une occurrence.

## Commit final et état Git

Le hash du commit de livraison et l'état Git sont communiqués dans le message de clôture. Le rapport est inclus dans ce commit.
