# 2026-12-20 — FRISE-CYCLES-PALIERS-NOM

## Mission
Constats de Hermann (20/12/2026), programme « Cycles avec allègement » avec une routine créée, vue plan :
1. « seul le premier palier est affiché, P2 et P3 ne le sont pas » ;
2. « sur les phases allégées, le nom de la routine ne doit pas apparaître, sinon on ne voit plus la séparation ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `080d22691`.

## Point 2 — corrigé
Le nom n'est posé que sur les morceaux de charge (semaines en pause et semaines allégées exclues), repris sur chaque charge. PRESERVE : barre continue, trame, pointillés, badge « −50 % », cas Pause. Commit `b9a63cf0e`. Classe A.

## Point 1 — diagnostic, non corrigé (en attente d'observation)
- Chaîne : `PlanningScreen` → `createCycleLevels` (un palier Par phase par charge traversée, calendrier ENREGISTRÉ du programme) → `levelStarts` (projection, `until` = fin du plan) → étiquettes de la frise.
- Preuve : sonde temporaire dans `cycleLevels.d711.persistence.test.ts` (programme en cycles enregistré, routine jusqu'à la fin du programme) : `levelStarts` = P1 12/08, P2 09/09, P3 07/10. Calcul et affichage corrects dans ce cas. Sonde retirée (fichier restauré, aucun diff).
- Hypothèses (non démontrées) : (a) seul P1 a été créé, car le calendrier enregistré au moment de la création de la routine (premier « Planifier une séance » d'un programme en création) ne contient pas toutes les charges couvertes par la routine ; (b) les paliers existent mais la lecture de la frise n'est pas relancée après leur création.
- Observation demandée à Hermann : la fenêtre Paliers de cette routine liste-t-elle P2 et P3 ? Oui → (b) ; non → (a).

## Preuves et tests
`jest dayStrip.deload.d711 + dayStrip.frise-jour` : 28/28 PASS ; `tsc` OK ; `eslint` OK.

## Vérifications sur appareil
Point 226 du cahier « Recette Programmes lot 2 ».

## Fichiers modifiés
`src/features/programs/ProgramPlan.tsx`, `src/features/programs/__tests__/dayStrip.deload.d711.test.tsx`.

## Commit final
Code : `b9a63cf0e`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée sur origin, sans fusion, rebase ni force-push.
