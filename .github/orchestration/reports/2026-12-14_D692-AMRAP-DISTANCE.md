# 2026-12-14 — D692-AMRAP-DISTANCE

## Mission

- **Demande de Hermann :** « Il manque le mode distance pour le format AMRAP, qui suit les mêmes règles que répétition ». Question associée : « J'aimerais savoir pourquoi la distance a été supprimée de l'amrap ».
- **Type :** développement.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `22cf0ca90`.

## Constat (question de Hermann)

La Distance n'a jamais été supprimée de l'AMRAP : elle n'y a jamais été proposée.

- Le programme Distance / GPS (07/12) prévoyait l'exercice libre au lot 1 et les formats aux lots 2 à 5, l'incrément AMRAP en Distance au lot 5 (`2026-12-07_DISTANCE-LOT-1-PLAN.md`, ligne 9 ; `2026-12-07_DISTANCE-LOT-1.md` : « l'option Distance n'apparaît que pour l'exercice libre »).
- Le domaine admettait déjà la Distance en AMRAP (`formatDistanceCompatibility.ts`, « membre fixe : Répétitions ou Distance »).
- Le For time l'a reçue seul le 10/12, sur demande explicite de Hermann (`88f360654`). Aucune trace des lots 2 à 5 dans l'historique.

## PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | For time ; AMRAP en Répétitions et en Durée ; D-531 (Max interdit dans une boucle de plusieurs mouvements) ; buy-in. |
| **CHANGE** | AMRAP : Mode Distance, avec les règles des Répétitions. |
| **FORBIDDEN** | Tout autre changement. |

## Modifications réalisées

- `formatModels.ts` :
  - membre fixe de la boucle AMRAP : Répétitions ou Distance (`lastRepetitionsLocked`, `amrapLastRepetitionsRemovalLocked`) ;
  - exercice produit en Distance avec sa prescription (unité, mesure), y compris pour un mouvement seul.
- `formatReedit.ts` : unité et mesure relues.
- `FormatModelScreen.tsx` :
  - feuille du mouvement : contexte Distance (option Distance du Mode) ;
  - Distance acceptée au ✓ ;
  - tableau : objectif et « ± / tour » en distance, dans l'unité du mouvement ;
  - barre du clavier : m / km (yd / mi) actifs en AMRAP ;
  - Max disponible en Distance.
- `FormatTables.tsx` : `signedText` affiche un incrément en distance.
- `ExecutionParametersSheet.tsx` : pas d'« Autre résultat mesuré » en AMRAP (comme le For time).
- Registre ch. 07 : section D-692.

**Classement :** classe B.

## Hypothèse

« Mêmes règles que répétition » lu au sens large : Max (« à l'échec ») disponible en Distance, comme les Répétitions. L'exercice libre admet déjà une distance à l'échec. À retirer si Hermann ne le veut pas.

## Preuves et tests

- Nouveaux :
  - `formatModels.d692.test.ts` (3 tests) ;
  - `FormatModelScreen.amrapDureeRefusee0812` (1 test : Distance proposée et appliquée, Durée refusée, pas d'« Autre résultat mesuré »).
- Suites larges (`src/features/activities`, `src/features/sessions`, `src/shared/i18n`, `src/domain`) : 6 177 tests ; 23 échecs, identiques à l'exécution précédente (tous préexistants).
- `tsc --noEmit` : sans erreur.

## À vérifier sur iPhone

1. AMRAP, mouvement seul : Mode propose Distance ; choisie, l'objectif se saisit en m (km au clavier).
2. AMRAP, boucle d'un mouvement en Distance et un en Durée : la Durée est refusée au mouvement en Distance, qui ne se retire pas.
3. « ± / tour » en Distance : affiché « + 50 m ».
4. Exécution d'un AMRAP avec un mouvement en Distance (non vérifiée par les tests d'écran).

## Fichiers modifiés

- `src/domain/sessions/formatModels.ts`
- `src/domain/sessions/formatReedit.ts`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/FormatTables.tsx`
- `src/features/activities/ExecutionParametersSheet.tsx`
- tests cités
- registre ch. 07
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé puis fusionné dans `integration/fortime-programmes-20261211`.
