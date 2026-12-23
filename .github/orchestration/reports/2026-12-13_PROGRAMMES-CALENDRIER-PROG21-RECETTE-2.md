# 2026-12-13 — PROGRAMMES-CALENDRIER-PROG21-RECETTE-2

## Identifiant et objectif

Recette n° 2 du calendrier, inscrite comme recette n° 13 dans la spec du lot. Deux demandes de Hermann du 13/12/2026 :
- la carte sous le calendrier n'est pas figée et défile sous le calendrier figé ;
- la liste des routines est retirée sous la carte du jour.

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, départ `a9cf0ddfb`, propre et synchronisé. Documentation lue sans fusion : `docs/programmes-paliers-reconciliation-20261210` à `b7895449b`.

## Périmètre demandé / réellement traité

Les deux points, en vue calendrier uniquement. La frise au jour garde la liste des routines ; la liste et le tableau sont inchangés.

## Constats

- La carte du jour était un enfant du plan figé (`program-plan-board`) : elle se figeait avec le calendrier.
- Les programmes commencés s'ouvrent en vue calendrier : sept anciens tests y utilisaient la liste des routines.

## Modifications réalisées

- `src/features/programs/ProgramPlan.tsx` : la carte du jour est rendue après le plan, hors de lui. Le plan figé reçoit `zIndex: 1` pour que la carte passe dessous.
- `src/features/programs/ProgramSheetScreen.tsx` : `calendarShown` masque la liste des routines en vue calendrier.
- Tests :
  - `calendar.prog21.test.tsx` : carte du jour hors du plan figé ;
  - `ProgramScreens.test.tsx` : pas de routines en calendrier, plan figé au premier plan ;
  - les sept anciens tests passent par la frise au jour (`showRoutineList`), avec des requêtes limitées à la liste des routines.
- Spec du lot : recette n° 13 et tableau de synchronisation.
- Patch documentaire régénéré : **préparé, non appliqué**.

## Preuves et tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npx eslint src/features/programs` | PASS (0 erreur, 0 avertissement) |
| `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` | PASS : 39 suites, 421 tests |
| `git apply --cached --check` du patch sur un index temporaire de `b7895449b` | PASS |

## Hypothèses non démontrées

Le passage de la carte sous le calendrier figé, et son masquage par la marge figée, ne sont pas observables dans Jest (pas de défilement réel).

## Éléments non corrigés ou hors périmètre

- Q-CAL1 (surplus de séances) : toujours à arbitrer.
- Patch `doc-d692-precisions-20261213.patch` : périmé (déjà signalé).

## Synchronisation code / documentation

Classe B : registre D-633 annoté par patch, **préparé, non appliqué**.

## Vérifications restant à faire sur iPhone

1. Faire défiler la vue calendrier jusqu'à ce que le calendrier se fige : la carte du jour continue de défiler et passe sous le calendrier, sans le recouvrir.
2. Plus de liste des routines sous la carte du jour en calendrier ; elle est toujours là sous la frise au jour.

## Fichiers modifiés

- `src/features/programs/ProgramPlan.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/calendar.prog21.test.tsx`
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch`
- `.github/orchestration/reports/2026-12-13_PROGRAMMES-CALENDRIER-PROG21-RECETTE-2.md`

## Commit final et état Git

Commit unique, poussé. Son hash et l'état Git final figurent dans le compte rendu de livraison.
