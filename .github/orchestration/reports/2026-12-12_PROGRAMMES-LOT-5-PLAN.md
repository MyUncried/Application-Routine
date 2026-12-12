# 2026-12-12 — PROGRAMMES-LOT-5-PLAN — Plan détaillé du lot 5 (paliers)

## Mission

- **Identifiant** : PROGRAMMES-LOT-5-PLAN.
- **Objectif** : rédiger le plan détaillé du lot 5 (paliers, premier lot : paramètres d'exécution), fermer les préalables P5-A et P5-B avec leurs preuves, le soumettre à Hermann. **Aucun code du lot 5.**
- **Instruction** : Hermann, 12/12/2026 : « ok, va donc jusqu'au lot 5 ».

## Branche et commit de départ

- Branche `programmes/lot-5-plan-20261212`, empilée sur le lot 4 (`846f8f2ee`).

## Périmètre demandé / traité

- Plan détaillé : `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md` — P5-A (contexte de lancement, prescription, 11 critères nommés), P5-B (dérivation chronologique, exemple daté du repos, changement de nature, consolidation, 8 critères nommés), données (migration 053), écrans, éligibilité et Distance (F08), étapes 5A à 5E, PRESERVE / CHANGE / FORBIDDEN, choix C34 à C36, questions Q5-4 à Q5-8.

## Constats

- La reprise d'une exécution interrompue relit l'instantané enregistré sans passer par `prepare` (`ExecutionService.resumeRecovered` → `load`) : l'hypothèse du plan directeur est confirmée par le code.
- Le rattachement automatique est aujourd'hui calculé au départ (`ExecutionScreen` l.522), après le figement de la séance (l.263) : il doit être déplacé avant `prepare` et revalidé au départ.
- F08 : Distance n'est pas sur `main` (`a8f26feb5` : `ExecutionMode = "DURATION" | "REPETITIONS"`) ; elle est sur la base du lot.
- Les lots 1 à 4 ne sont pas fusionnés dans `main` (précondition du plan directeur) : Q5-8.

## Preuves et tests

Aucun test applicable (plan documentaire, aucun code). Lectures citées avec leurs lignes dans le plan (§ en-tête et § 1.1).

## Hypothèses non démontrées

- Identité stable des circuits et cycles à la modification d'une séance : relevée dans les types (`structure.ts`), à confirmer par un test au début de 5A (les activités sont fusionnées par identité, `SessionRepository.update`).

## Modifications réalisées

- `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md` (nouveau) ; ce rapport.

## Éléments non traités ou hors périmètre

- Code du lot 5 : attend l'approbation du plan et les réponses Q5-4 à Q5-8.
- Lot 6 (planification par palier).

## Vérifications sur appareil réel

Aucune (aucun code).

## Fichiers modifiés, commit final, état Git

- Deux fichiers documentaires ; commit sur `programmes/lot-5-plan-20261212`, poussé. Aucune PR, aucune fusion.
