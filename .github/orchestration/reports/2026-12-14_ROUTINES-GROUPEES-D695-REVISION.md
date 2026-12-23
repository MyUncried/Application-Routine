# Rapport de mission — ROUTINES-GROUPEES-D695-REVISION

- **Objectif** : réviser la vue Routines et la carte de routine (D-695, demande du 14/12/2026), puis corriger le bloc des dates après la recette iPhone du même jour (pas d'année, tailles de police, jauge plus haute).
- **Dépôt / branche** : `C:\Dev\kodjo-programmes-lot2`, `programmes/vues-descriptives-20261213`.
- **Commit de départ** : `8baada2e5`.
- **Méthode** : BMAD, spec du lot (section « D-695 révisée »).

## Périmètre demandé et traité

- **Traité** :
  - groupement par programme et en-têtes ;
  - tri dans chaque groupe ;
  - nouvelle carte : dates, jauge, exercices, fréquence ;
  - retraits (pastille, zones, ligne des créneaux, barre pleine largeur) ;
  - vérification du chevron et des noms sans suffixe ;
  - corrections de la recette : pas d'année, tailles fixes, jauge à 6 pt.
- **Non traité** : le chevron des contrôles qui ne sont pas des cartes. La question est posée à Hermann.

## Constats

- La première version suivait la règle écrite « année si différente » et réduisait automatiquement la police des dates longues. Les deux s'écartaient de Figma. Sur iPhone, cela donnait des dates avec l'année, rapetissées dans le cadre.
- La règle « année si différente » du registre D-695 contredit la recette « Pas d'année ».

## Modifications

- `src/features/planning/journal.ts`.
- `src/features/planning/JournalRoutineCard.tsx`.
- `src/features/planning/JournalScreen.tsx`.
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts`.
- Tests : `journal.test.ts`, `JournalRoutineCard.c2311.test.tsx`, `JournalScreen.integration.test.tsx`.
- Spec du lot.

## Preuves et tests

- **Valeurs Figma relevées** (composant 14706:26801 et écran 1992:5510) :
  - cadre 80 × 84 ;
  - date de début 14 Semi Bold ;
  - « au » 10 et fin 12 Regular #595E66, 3 pt sous le début ;
  - jauge 54 de large, 11 pt sous la fin, à 10 des deux bords, couleurs #6F73E6 sur #D2D3F2 ;
  - nom 14 à x = 90, exercices 9 pt sous le nom, fréquence 3 pt sous les exercices ;
  - en-tête de groupe 32 de haut, pastille 10, écart 4 entre les éléments.
- `npx jest -w 2 src/features/planning src/domain/planning src/features/programs src/shared/i18n` : 616 réussis, 1 ignoré, 0 échec.
- `npx tsc --noEmit -p .` : 0 erreur.
- La suite des séances n'est pas relancée : aucun fichier des séances ni de la persistance n'a changé. Les 24 échecs préexistants (rapport D-697) restent hors périmètre.

## Hypothèses non démontrées / interprétations

Voir la spec : libellés de fréquence, hauteur 6 de la jauge, programme inconnu, marge des dates de l'en-tête, chevron.

## Non corrigé / hors périmètre

- Formulation « année si différente » du registre D-695 (branche de documentation).
- Chevron des contrôles qui ne sont pas des cartes.
- Unité mois.

## Vérifications sur iPhone

- **Groupes** : ordre, en-têtes (pastille, nom, dates), « Sans programme » en dernier, groupe vide masqué.
- **Bloc des dates** : jour + mois sans année, tailles 14 / 10 / 12 sans réduction, jauge de 6 sous les dates, ensemble centré.
- **Corps de la carte** : nom, exercices tronqués par « + », fréquence.
- **Repères et gestes** : repères d'état, glisser (Dupliquer, Terminer), dépliage, ouverture de la planification depuis le cadre, recherche et filtres.

## Commit final et état Git

Le hash du commit de livraison et l'état Git sont communiqués dans le message de clôture. Le rapport est inclus dans ce commit.
