# 2026-12-15 — D693-DISTANCE-TOUS-FORMATS

## Mission

- **Demande de Hermann :** « EMOM : explique moi pourquoi la distance n'est pas proposé dans les modes », puis « À tous » (EMOM, Death by, Renforcement, Superset / Tri-set / Giant set, Progression, À l'échec).
- **Type :** développement.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `d21f3e0c2`.

## Constat

Le lot 1 Distance (07/12) ne proposait la Distance qu'à l'exercice libre ; les formats étaient prévus aux lots 2 à 5, jamais réalisés. Le tableau de compatibilité (`formatDistanceCompatibility.ts`) admettait déjà la Distance pour ces formats. For time (10/12) et AMRAP (D-692, 14/12) l'ont reçue sur demande.

## PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | For time et AMRAP (D-692) ; Tabata, 30/30, HIIT ; comportement en Répétitions et en Durée de tous les formats. |
| **CHANGE** | Mode Distance pour EMOM, Death by, Renforcement, Superset, Progression, À l'échec. |
| **FORBIDDEN** | Mesure du résultat de l'EMOM (non demandée) ; tout autre changement. |

## Modifications réalisées

- `formatModels.ts` : `withMovementDistances` — prescription de distance (unité, mesure) posée si et seulement si le Mode est Distance, pour les six formats.
- `formatReedit.ts` : unité et mesure relues pour tout format.
- `FormatModelScreen.tsx` :
  - feuille du mouvement : contexte Distance (option Distance du Mode), sans « Autre résultat mesuré » ;
  - Distance acceptée au ✓ selon `distanceModeAllowedIn` ;
  - cases génériques (Renforcement, À l'échec, Death by) en distance ; les cases des séries (EMOM, Superset, Progression) l'affichaient déjà (composant du For time) ;
  - barre du clavier : m / km actifs pour tous ces formats, Death by compris.
- `ExecutionParametersSheet.tsx` : option `resultMeasure: false` du contexte Distance (remplace la condition propre à l'AMRAP de D-692).
- Registre ch. 07 : D-693.

**Classement :** classe B.

## Preuves et tests

- Nouveaux :
  - `formatModels.d693.test.ts` (10 tests : six formats produits en Distance, relecture EMOM, Tabata / 30/30 / HIIT inchangés) ;
  - `FormatModelScreen.amrapDureeRefusee0812` (3 tests : EMOM, Renforcement, Death by proposent Distance).
- Suites larges : lancées puis interrompues par le système (mémoire insuffisante), non terminées ; à relancer.
- `tsc --noEmit` : sans erreur.

## Hypothèses non démontrées

L'exécution d'une séance (minuteur, affichage) avec un mouvement en Distance dans ces formats n'est pas couverte par les tests d'écran.

## À vérifier sur iPhone

1. EMOM, Superset, Progression : Mode Distance, cases des séries en m / km.
2. Renforcement, À l'échec : objectif en distance.
3. Death by (un et plusieurs mouvements) : départ et « ± / tour » en distance ; m / km au clavier.
4. Exécution d'une séance de chacun de ces formats avec un mouvement en Distance.

## Fichiers modifiés

`src/domain/sessions/formatModels.ts`, `src/domain/sessions/formatReedit.ts`, `src/features/sessions/FormatModelScreen.tsx`, `src/features/activities/ExecutionParametersSheet.tsx`, tests cités, registre ch. 07, ce rapport.

## Commit final et état Git

Commit qui contient ce rapport, poussé puis fusionné dans `integration/fortime-programmes-20261211`.
