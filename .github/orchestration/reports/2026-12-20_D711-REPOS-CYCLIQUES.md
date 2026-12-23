# 2026-12-20 — D711-REPOS-CYCLIQUES

## Mission
« Programme Cycles avec allègement — repos cycliques (D-711) » : récurrence des jours de repos limitée aux multiples du rythme des phases ; repos ponctuel libre ; repos existants conservés ; rythme changé après coup signalé « Ne suit plus les cycles ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `daacc3f83`. Source : `origin/docs/programmes-paliers-reconciliation-20261210` @ `678751ec7` (registre ch. 07, D-711 « Repos » ; D-702).

## Périmètre traité
- Constat d'analyse : les rythmes « Début / Fin de semaine (période) » sont déjà des multiples du rythme (toutes les N périodes) ; seul « Autre » (tous les X jours | semaines) pouvait sortir du rythme. Il est borné en cycles : jours k × N, semaines dont la durée est un multiple de N (toutes en hebdomadaire) ; changement d'unité et passage à « Autre » ramenés à la valeur autorisée suivante.
- « Une fois » : inchangé, libre.
- Rythme changé après coup : mention grise « Ne suit plus les cycles » sous la synthèse du repos (et dans son libellé VoiceOver) ; récurrence conservée ; à la modification, seules les valeurs autorisées.
- Autres formats : inchangés (testé).
- PRESERVE / CHANGE / FORBIDDEN : `_bmad-output/programmes-cycles-d711/spec-repos-cycliques.md`.

## Repos existants hors rythme
Aucune donnée d'appareil accessible depuis cette session : je ne peux pas les recenser. Ils ne sont jamais modifiés ; dans l'app, chacun porte la mention « Ne suit plus les cycles » sur sa ligne (programme en cycles, récurrence « Autre » non multiple du rythme). Aucune migration.

## Synchronisation
Classe A (registre D-711, branche docs @ `678751ec7`). Aucun document modifié.

## Preuves et tests
- `ProgramStructureCard.cycles.d711.test.tsx` (nouveau, 7 tests) : règles pures ; hebdomadaire (roulette en semaines, repos du dimanche au même rang de chaque cycle de 28 jours) ; personnalisé 10 jours (10, 20… ; semaines ramenées à 70) ; passage à « Autre » ramené ; ponctuel libre ; autre format inchangé ; rythme changé après coup. 7/7 PASS.
- Non-régression : `ProgramScreens` + `deloadCycles.d711` 96/96 PASS ; `tsc` OK ; `eslint` OK.

## Vérifications sur appareil
Cahier « Recette Programmes lot 2 », points 227 à 230.

## Fichiers modifiés
`src/domain/programs/deloadCycles.ts`, `src/features/programs/ProgramStructureCard.tsx`, `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`, `src/features/programs/__tests__/ProgramStructureCard.cycles.d711.test.tsx` (nouveau), spec BMAD.

## Commit final
Code : `0bb72c6af`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée sur origin, sans fusion, rebase ni force-push.
