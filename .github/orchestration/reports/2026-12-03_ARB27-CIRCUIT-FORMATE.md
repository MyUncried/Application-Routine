# ARB27-CIRCUIT-FORMATE — créer un circuit autour d'un format (D-636), 03/12/2026

## Identifiant et objectif
Cahier de recette, Autres remarques d) : « IL faut pouvoir Créer un circuit autour d'un AMRAP, d'un For Time, d'un Death by ou d'un EMOM. » Décision de Hermann (03/12/2026) : « Option 1, étendue aux quatre formats. Création en séries groupées. Séries alternées inchangées (§6.1). Le réglage du circuit ne change pas. »

## Branche et commit de départ
`feat/arb27-circuit-formate` depuis `recette/agenda-axe-20261124` @ `350e7a816` (worktree `C:\Dev\KODJO-ABANDON`).

## Constat
`eligibleExercise` (`src/domain/sessions/layoutOperations.ts`) excluait tout Exercice formaté de la pose d'un Circuit ou d'un Cycle (« relève d'ARB-27 (C.4), refusé sans altération d'ici là »). Le glisser-déposer d'un Exercice formaté dans un Circuit groupé existant était déjà admis (matrice §6.1, `formattedMemberFits`).

## Modification
- `eligibleExercise(draft, id, container)` : un Exercice formaté est éligible à la pose d'un **Circuit** si `formattedMemberFits(exercice, TOURS, 1)` (vrai pour les quatre formats) ; Cycle inchangé. Le Circuit posé est celui de `wrapped` (1 tour, séries groupées) ; l'Exercice, ses séries et son Format ne sont pas modifiés.
- Le périmètre ajustable (`envelopeSpanReach`) suit les mêmes candidats : un Exercice formaté n'y borne plus le périmètre d'un Circuit (il borne toujours celui d'un Cycle).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : séries alternées (§6.1, `applyLayoutNatureChange` refuse toujours AMRAP, For time, Death by — testé) ; pose d'un Cycle ; réglages du Format et de l'Exercice (testé : exercice identique après pose) ; Circuits porteurs.
- CHANGE : éligibilité d'un Exercice formaté à la pose d'un Circuit.
- FORBIDDEN : aucun changement de stockage, de moteur ni d'écran.

## Classe documentaire
B : registre ch. 07, nouvelle section **D-636** (constat, question, réponse recopiée, portée, annotation de la ligne « Restent ouverts »).

## Tests
- `npx tsc --noEmit` : OK.
- Nouveau `layoutOperations.arb27.d636.test.ts` (11 tests : quatre formats éligibles, Circuit TOURS 1 tour, exercice inchangé ; séries alternées refusées pour AMRAP / For time / Death by ; Cycle non éligible).
- Adaptés avec annotation datée : `layoutOperations.b2.test.ts`, `layoutOperations.b4b.test.ts`.
- `npx jest src/features/sessions src/domain/sessions --maxWorkers=1` : 2996 réussis, 6 échecs, tous préexistants (ExerciseScreen ×3, PRE-8 E.7, CompositionScreen T01-S10, recette1).

## Hypothèse
« Le réglage du circuit ne change pas » : le Circuit créé a les réglages par défaut d'une pose (1 tour, séries groupées) et l'Exercice formaté garde les siens.

## À vérifier sur iPhone
Menu Créer → Circuit : un exercice AMRAP, For time, EMOM ou Death by est désignable ; Confirmer crée le circuit autour, format inchangé ; le périmètre peut s'étendre par-dessus ; passer le circuit en séries alternées reste refusé (sauf EMOM).

## Fichiers modifiés
`src/domain/sessions/layoutOperations.ts`, `src/domain/sessions/__tests__/layoutOperations.arb27.d636.test.ts` (nouveau), `layoutOperations.b2.test.ts`, `layoutOperations.b4b.test.ts`, registre ch. 07, ce rapport.

## Commit et état Git
Voir le message de livraison.
