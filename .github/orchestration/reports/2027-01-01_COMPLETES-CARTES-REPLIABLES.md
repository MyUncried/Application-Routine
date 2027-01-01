# 2027-01-01 — COMPLETES-CARTES-REPLIABLES

## Identifiant et objectif

Écran Complètes : cartes d'analyse repliables et constat en tête sous le seuil. Demande de Hermann du 01/01/2027 (D-729, DSF § 11), classe B.

## Branche et commit de départ

`integration/fortime-programmes-20261211`, départ `2b5b0d2dc`.

## Périmètre demandé

1. Les cartes Tolérance et douleur, Durée, Progression et Fatigue sont toujours présentes, à leur place.
   - Elles sont dépliées d'office si elles sont en alerte ou en observation.
   - Sinon elles sont repliées : titre, chevron, verdict gris.
   - Un toucher les déplie ou les replie. Dépliées, elles montrent le graphique et le constat, sans pastille ni pied d'action.
   - L'état n'est pas mémorisé.
   - La ligne « Rien de marquant côté … » est supprimée.
2. Sous le seuil :
   - un encart en tête, avec deux formulations (« C'est beaucoup… » si N/M ≥ 1/3 et N ≥ 2, sinon « Trop peu… ») ;
   - les quatre analyses repliées avec « Pas encore assez de séances pour comparer », dépliables, sans action ;
   - l'exception douleur inchangée.

## Périmètre réellement traité

Tout le périmètre demandé.

## Constats

- Les verdicts au-delà du seuil reprennent le constat « sans écart » existant de la douleur et du ressenti. Pour la Fatigue, c'est l'exemple de Hermann.
- Durée et Progression n'avaient pas de constat « sans écart ». Leur formulation suit le modèle de l'exemple. Le détail est dans la spec du lot.
- Sous le seuil, les calculs des analyses ne sont pas faits (inchangé). Dépliée, la carte affiche seulement « Pas encore assez de séances pour comparer ».
  - La DSF du 01/01, écrite par l'autre session, dit « dépliables pour voir les points ». Ce n'est pas réalisé et c'est signalé.
- Les cartes en alerte ou en observation restent inchangées et ne sont pas repliables.

## Preuves et tests

- `tsc --noEmit` : propre.
- eslint sur les fichiers touchés : propre.
- Jest (`--maxWorkers=2`) sur `src/features/programs`, `src/shared/i18n` et `src/domain/programs` : 1007 réussis, 2 échecs.
  - Les 2 échecs existaient déjà, hors lot : `hardcodedUserText` (programPerfWorld.ts) et `ProgramCreationAbandon.integration`.
- Tests d'écran :
  - sous le seuil, le test existant est réécrit pour le constat en tête et les quatre cartes repliées et dépliables ;
  - nouveau test de la formulation « Trop peu » ;
  - nouveau test d'une carte sans signal au-delà du seuil : repliée, dépliée (graphique et constat, sans pastille), puis repliée.

## Hypothèses non démontrées

Le rendu n'est pas vérifié sur iPhone : le chevron, le fondu et la longueur des verdicts sur une ligne.

## Modifications réalisées

- `ProgramCompletesView.tsx` :
  - nouveaux composants `CollapsibleTrack` et `NotEnoughTrack` ;
  - chaque carte d'analyse accepte `quiet` (verdict), et son contenu est factorisé en `body` ;
  - l'encart est placé en tête avec le nouveau texte ;
  - la ligne « Rien de marquant côté … » est retirée.
- i18n fr/en :
  - nouvelles clés `neutralHead`, `neutralHeadOne`, `neutralMany`, `neutralFew`, `notEnough` et les verdicts `*Quiet` ;
  - clés supprimées : `neutral`, `quietLine`, `quietAnd`.
- `programCompletions.ts` : commentaire du champ `quiet` mis à jour.
- Spec du lot : demande recopiée mot pour mot et classement A–D.

## Éléments non corrigés ou hors périmètre

- Points visibles sous le seuil (« dépliables pour voir les points ») : à faire trancher par Hermann.
- Les échecs de tests existants, cités plus haut.

## Vérifications restant à effectuer sur appareil réel

- Une carte sans signal est repliée et se déplie au toucher.
- Sous le seuil, le constat s'affiche en tête avec la bonne formulation.

## Fichiers modifiés

- `src/features/programs/ProgramCompletesView.tsx`
- `src/features/programs/programCompletions.ts`
- `src/features/programs/__tests__/ProgramDashboardScreen.completes.test.tsx`
- `src/shared/i18n/resources/frPrograms.ts`
- `src/shared/i18n/resources/enPrograms.ts`
- `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md`
- ce rapport

## Documentation

- DSF § 11 et registre D-729 sont déjà à jour sur `docs/programmes-paliers-reconciliation-20261210` (commits `7d05396da` et `9ee06431c`, autre session). Aucun patch préparé.
- Cahier de recette : ligne 954 en v2 (sous le seuil), nouvelle ligne 961 (carte repliée), ligne 959 en v2 (huit programmes de test, dont h).

## Commit final et état Git

Ce rapport est inclus dans le commit de livraison. Son hash et l'état Git final sont communiqués dans le compte rendu.
