# 2026-12-31 — TABLEAU-DE-BORD-COMPLETES

## Identifiant et objectif
Écran Complètes du tableau de bord d'un programme et collecte des données D-733 (demande de Hermann du 31/12/2026, classe B ; DSF tableau de bord § 11, D-729, D-733).

## Branche et commit de départ
`wt/complètes-20261231` (worktree `C:\Dev\KODJO-WT-COMPLETES`), issue de `integration/fortime-programmes-20261211` à `b85794539`.

## Périmètre demandé
Points 0 à 4 de la demande, PRESERVE, FORBIDDEN, recette iPhone (texte dans `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md`).

## Périmètre traité
- 0. Tuile Complètes sélectionnable, écran Complètes dans le même écran (fondu commun), en-tête et tuiles fixes.
- 1. Calculs purs `src/features/programs/programCompletions.ts` (seuils en constantes nommées) ; lecture groupée des données (`completionDataFor`, `programCompletionsData.ts`).
- 2. Cartes Nature, Tolérance et douleur (zones, nuage, exception sous le seuil, entrées par exercice et deux liens), Durée, Progression, Fatigue, Séances non terminées (2 puis « Voir les N séances ») ; ligne grise unique des pistes sans signal ; encart neutre sous le seuil ; ligne « Suivre la douleur… » du DSF § 11.
- 3. Priorité douleur > progression > durée > rythme ; pastille « Priorité » ; autres cartes « Priorité : régler d'abord … » ; action horodatée (`program_completion_actions`) → « En observation », pied daté, « Encore N séances », « En attente : … » ; nouvelle analyse après 6 séances ou 14 jours.
- 4. Raison facultative par exercice écourté ou passé sur la synthèse ; option du programme « Effort de la séance » (désactivée par défaut), roulette native 0–10 avec l'échelle CR-10. Douleur du lendemain non développée (demande).
- Migration 085 (tables de raisons, effort, actions ; colonne `programs.effort_tracking`).

## Constats / non réalisé
- **Raison de l'arrêt** : aucune fenêtre de confirmation n'existe ; en créer une serait une modale nouvelle (FORBIDDEN). Non réalisé ; la raison d'une séance vient de la raison du premier exercice écourté (l'exercice en cours à l'arrêt reçoit la question). Stockage prêt.
- **Liens** : matrice des paliers sans présélection ; composition de la séance sans ouverture directe des paramètres ni catalogue filtré par famille.
- **Ligne de la liste** : pas d'écran de synthèse d'une séance passée ; ouvre le Calendrier au jour de la séance.

## Hypothèses non démontrées
Formes de la carte Durée (horizontale : 2/3 des arrêts à ±20 % de la médiane ; diagonale : 2/3 des arrêts dans le dernier tiers) ; appui sur le lien prioritaire = action appliquée.

## Preuves et tests
- `npx tsc --noEmit -p .` : OK.
- Nouveaux tests : `programCompletions.test.ts` 15/15, `ProgramDashboardScreen.completes.test.tsx` 5/5 (navigation, affichage en un temps, encart neutre, douleur 7 → Priorité + action enregistrée, observation), `endSession.d733.test.tsx` PASS (raisons, option Effort).
- Suite complète (`--maxWorkers=2`) : 9569 réussis, 13 échecs, 49 ignorés. Échecs **préexistants** (identiques sur `b85794539` dans `C:\Dev\KODJO-INTEG-FT-PROG`) : legacyModeConfinement, ExecutionParametersSheet, movementCatalogueView.d722, ProgramCreationAbandon, CatalogueLifecycle.e7, CatalogueScreen.cat1, migration041.hiit, hardcodedUserText, pre4Story11Controls, tokensSpecification, visualAssets. **Instable** : CompositionScreen.recette1 « ancien modèle » (fermeture animée sous minuterie réelle, déjà signalée instable dans le test ; réussit sur la base, échoue ici ; sans lien avec le lot).
- Tests de version 84→85 et listes de tables mis à jour. Pas de test de migration ni de contrôle du rendu (demande).

## Modifications réalisées / doc-sync
Classe B. Contrat CE-UI-08 (chapitre 13) appliqué. DSF § 11 et registre D-729/D-733 : annotations **préparées, non appliquées** (`_bmad-output/TABLEAU-DE-BORD-COMPLETES/integration-documentaire-main.patch`, `git apply --check` OK sur `docs/programmes-paliers-reconciliation-20261210`). Migration : classe D.

## Vérifications sur iPhone
Cahier « Recette Programmes », lot 97, n° 950 à 955.

## Fichiers modifiés
Voir `git show --stat ddd9039d4` (code, i18n, migration 085, tests, contrat CE-UI-08, spec du lot) et ce rapport.

## Commit final / état Git
Code : `ddd9039d4` ; rapport : commit suivant sur `wt/complètes-20261231`, fusionné ff-only dans `integration/fortime-programmes-20261211`.
