# 2026-12-12 — PROGRAMMES-LOT-2B — Recouvrements et collisions

## Mission

- **Identifiant** : PROGRAMMES-LOT-2B.
- **Objectif** : lot 2b du plan directeur des programmes (PR #475, commit `ee597b0c3`) — signaler les recouvrements et collisions entre routines (B14 à B16, B22, B23, O3 ; B09 et B12 « contrôle de recouvrement »), sans suppression ni fusion automatique, avec « Garder les deux » mémorisé.
- **Méthode** : BMAD (spec du lot `_bmad-output/programmes-lot-2b/spec-programmes-lot-2b.md`), sans autre protocole d'orchestration.
- **Instruction de Hermann (12/12/2026)** : « ok, va donc jusqu'au lot 5 » ; « je vais me coucher, s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ».

## Branche et commit de départ

- Branche : `programmes/lot-2b-recouvrements-20261212`, créée sur `programmes/lot-2-bornage-20261211` à `103f8d1f9` (lot 2 recetté, fusion du clavier validé comprise).
- Worktree : `C:\Dev\kodjo-programmes-lot2` (Metro de recette, port 8082, sert ce worktree).

## Périmètre demandé / traité

| Demandé (plan) | Traité |
|---|---|
| Trois cas distincts : information, collision effective, historique | Oui (`collisions.ts`) |
| Contrôle à la création et à la modification des dates, fréquence, composition (B22, B23) | Oui, à l'enregistrement d'une routine dans la planification |
| Contrôle à l'extension de la période (B09, B12) | Oui, à la coche de la modale du programme |
| « Garder les deux » mémorisé par paire, réévalué si l'une change (B16) | Oui, migration 051 |
| Jamais de suppression ni de fusion | Respecté |

## Arbitrages et choix

- Arbitrages de Hermann du 12/12/2026 (avant le code) : B14 « Même séance seulement » ; B14 en « Snackbar 2 s » ; B15 « Modifier ». Texte complet dans la spec.
- Choix faits sans Hermann (C1 à C6), listés dans la spec, § « Choix faits pendant le développement », **à lui présenter** : libellés, bleu de « Garder les deux », pas de contrôle pour une occurrence seule ni pour un simple changement de programme, paire qui tombe si l'heure d'origine change, pas de contrôle au rattachement, recouvrement non doublé d'une collision.

## Constats

- Inventaire T4 (12/12/2026) : `main` en 45 ; aucune migration au-delà de 50 sur les branches distantes ; la migration du lot prend le numéro **051**.
- Le moteur d'occurrences existant suffit (séances jouées, occurrences commencées) : aucune règle d'occurrence n'est réécrite.

## Modifications réalisées

- **Domaine** : `src/domain/planning/collisions.ts` (détection pure, identité de paire, fusion des rapports, interface du store).
- **Données** : `migration051.ts` (`routine_collision_acceptances`), `constants.ts` (version 51), `migrateDatabase.ts`, `SqliteCollisionAcceptanceRepository.ts`, branchement dans `SessionServiceProvider.tsx`.
- **Service** : `PlanningService` (`draftCollisions`, `periodCollisions`, `acceptCollisions`, `DRAFT_ROUTINE_ID`, `CollisionView`) ; `ProgramService` (`periodCollisions`, `acceptCollisions`).
- **Écrans** : `CollisionDialog.tsx` (fenêtre et textes) ; `PlanningScreen.tsx` (contrôle avant écriture, mémorisation, snackbar de 2 s) ; `ProgramSheetScreen.tsx` (contrôle à la coche) ; durée de notice : `planningNotice.ts`, `PlanningNoticeHost.tsx`, Agenda, Plan, Journal.
- **i18n** : `frPlanning.ts`, `enPlanning.ts` (`collisions`).

## Preuves et tests

- `npx tsc --noEmit` : propre. [Correctif du 12/12/2026 : au commit `497ae0c32`, tsc signalait 4 erreurs de type dans `programLot2b.recouvrements.test.ts` (jours de semaine typés `number`), non vues avant la livraison ; corrigées par le commit suivant (type `Weekday`), tsc vérifié propre.] `eslint` sur tous les fichiers touchés ou créés : propre.
- Nouveaux tests : `programLot2b.recouvrements.test.ts` (10 : collision et dates, l'heure ignorée, séances différentes, B22, B23, occurrence commencée, « Garder les deux » mémorisé puis réévalué, identité symétrique, B14 même séance et séance différente, périodes sans jour commun, période étendue, migration 051) ; `PlanningScreen.integration.test.tsx` (fenêtre, bleu, « Modifier » sans écriture, « Garder les deux »).
- Tests adaptés : version courante 50 → 51 (tests de migrations), liste des tables (031, 033) ; aide `save` de l'écran de planification (collision incidente acceptée) ; identités à largeur fixe dans ce même fichier (l'ordre `created_at, id` dépendait du nombre de tests précédents).
- `jest -w 2` par morceaux :
  - programmes + planification : 351 réussis, 1 ignoré ;
  - `src/infrastructure/database` + persistance du lot 1 : 607 réussis, 4 échecs **préexistants** (PRE-7 A1.2/A1.3, PRE-3 P3-18), identiques sans les modifications ;
  - `src/domain` + `src/shared` : 1 échec de jetons **préexistant** (empreinte de `tokens.ts`) ; le garde-fou des textes en dur a signalé `CollisionDialog.tsx`, corrigé (texte déplacé dans l'i18n) ;
  - autres features : activités (2), exécution (5, D-683) — **préexistants**, identiques sur la base (8 échecs avec comme sans) ;
  - séances : 20 échecs, **identiques sur la base** (20 avec comme sans, mêmes 10 suites).

## Hypothèses non démontrées

- Rendu de la fenêtre et de la snackbar sur iPhone : non vérifié (aucun contrôle visuel automatique).
- Volume : le contrôle relit toutes les routines à chaque enregistrement ; sans mesure sur une base réelle.

## Éléments non corrigés ou hors périmètre

- Occurrence modifiée seule (Agenda) : non contrôlée (choix C3).
- Report au registre (chapitre 07) et à la conception des arbitrages du 12/12 : préparé dans la spec, non appliqué (pas de fusion de branche de documentation).
- Échecs préexistants listés ci-dessus : non traités (hors lot).

## Vérifications à faire sur appareil réel (Routine Dev, port 8082)

1. Planifier une séance déjà planifiée le même jour par une autre routine : fenêtre « N séances en double avec « nom » », dates, « Garder les deux » en bleu, « Modifier » laisse l'écran ouvert sans rien enregistrer.
2. « Garder les deux », puis rouvrir et réenregistrer la routine sans changement de jour : plus de fenêtre.
3. Même séance, jours différents, périodes communes : snackbar « Chevauche « nom », sans séance en double » pendant 2 s environ.
4. Séances différentes : aucun signalement.
5. Modale d'un programme : repousser la fin alors qu'une autre routine joue la même séance après l'ancienne fin : fenêtre à la coche.
6. Ouverture de l'app : migration 51 sans perte (routines, Agenda, Journal identiques).

## Fichiers modifiés

Voir `git show --stat` du commit de livraison (51 fichiers modifiés, 6 créés, dont la spec et ce rapport).

## Commit final et état Git

- Commit de livraison : voir ci-dessous (code, tests, spec et rapport dans le même commit).
- Branche poussée sur `origin`. Aucune PR, aucune fusion dans `main`, aucune fusion de branche de documentation.
