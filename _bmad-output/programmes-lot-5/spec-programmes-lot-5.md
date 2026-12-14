# Spec BMAD — Programmes, lot 5 : paliers, premier lot (paramètres d'exécution)

- **Plan** : plan directeur (PR #475, `ee597b0c3`), lot 5 ; plan détaillé `plan-detaille-lot-5.md` (repris de `4311c4b83`).
- **Branche** : `programmes/lot-5-paliers-20261214`, créée depuis `311e6d84c` (`programmes/vues-descriptives-20261213`, qui empile les lots 1 à 4, la frise au jour et les vues descriptives). Aucune fusion.
- **Instruction de Hermann (14/12/2026)** : « Le cahier de recette est ok. Je parle des lots de la gestion de programme. » ; plus tôt : « Puis passer aux [points] suivants ». Cadre permanent : le plan directeur est approuvé ; « privilégier le développement et les tests effectifs ; n'intervenir que pour les arbitrages fonctionnels ou UX réellement nécessaires ».

## Arbitrages de Hermann (14/12/2026), recopiés

Questions posées par écrit, réponses choisies par Hermann :

| # | Question posée | Réponse de Hermann |
|---|---|---|
| Q5-4 | « l'objectif en distance d'un exercice peut-il être un paramètre suivi par palier (la distance existe sur la branche du lot, pas encore sur main) ? » | « Oui (Recommandé) » : proposé seulement si le mouvement est en mode Distance. |
| Q5-5 | « un paramètre ajouté au suivi en cours de programme : le palier actif et les suivants prennent la valeur de référence de la séance, les paliers passés affichent « — » ? » | « Oui (Recommandé) » |
| Q5-6 | « quand on change la règle de passage d'une routine (manuel, après une durée, après N séances, transition de phase), à partir de quand s'applique-t-elle ? » | « Le jour même (Recommandé) » : dès l'enregistrement ; aucun passage daté avant. |
| Q5-7 | « une routine rattachée à un programme, déjà commencée et sans paliers, peut-elle en recevoir ? » | « Oui (Recommandé) » : le premier palier est actif dès l'enregistrement. |

- **Q5-8** (préconditions de fusion) : non posée ; choix A du plan détaillé appliqué, comme pour les lots 2b à 4 sous la consigne « s'il y a d'autres arbitrages, fait un choix et présente les moi » (12/12/2026) : lot 5 empilé sur les branches non fusionnées, fusions dans l'ordre plus tard.
- **Plan détaillé** : considéré approuvé par la consigne du 14/12 de poursuivre les lots et par les réponses ci-dessus ; choix C34 à C36 appliqués tels que proposés (à présenter).

## Étapes

| Étape | Contenu | État |
|---|---|---|
| 5A | Migration 061, dépôt, modèle, dérivation pure, consolidation transactionnelle | livrée |
| 5B | Contexte de lancement, application du palier, `prepare` / `start`, palier figé, incompatibilités | à faire |
| 5C | Matrice (PROG 14), paramètres suivis (PROG 14b) | à faire |
| 5D | Ligne « Paliers », carte de routine, Journal (passage manuel), Agenda | à faire |
| 5E | Rapport, synchronisation, vérifications iPhone | à faire |

## Choix techniques et interprétations (étape 5A)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C37 | Migration **061** (numérotée 053 au plan détaillé, avant les migrations 053 à 060 livrées depuis). | Numérotation séquentielle. | D |
| C38 | Palier figé d'un créneau dans une table `routine_occurrence_levels`, pas dans `routine_occurrences.level_id` (plan § 3). | Les lignes de `routine_occurrences` sont des exceptions d'occurrence, supprimées et réécrites à chaque enregistrement de la routine ; un créneau commencé n'y a pas toujours de ligne. | D |
| C39 | Le premier palier est un passage d'origine `START` (date d'effet : enregistrement, ou début de la routine s'il est postérieur, Q5-7). | La référence d'époque est relevée « à l'activation de chaque palier » (§ 2.4), le premier compris. | D |
| C40 | Après N séances : le passage prend effet **le jour de la N-ième séance complétée** (une séance suivante le même jour est au palier suivant) ; plusieurs paliers peuvent être franchis le même jour ; un jour de repos, au premier jour actif (A04). | « Créneaux complétés à ce palier » (§ 2.7) ; la date d'effet est « le jour où il a eu lieu ». | C — à confirmer |
| C41 | À la transition de phase : l'entrée dans la première phase depuis une période « sans phase » n'est pas une transition. | « Un palier par transition réelle » : passage d'une phase à une autre ; aucune règle pour le « sans phase ». | C — à confirmer |
| C42 | Date d'un créneau complété : date locale de sa dernière exécution (date réelle, comme C25). | Convention de l'Agenda (D-553). | D |
| C43 | Consolidation avant une nouvelle version du calendrier (dans la transaction de l'édition) et avant un détachement ; les lectures du calendrier se font sur l'état enregistré (ancien calendrier). | Plan détaillé § 2.4, § 2.5. | A |
| C44 | Concurrence : verrou d'écriture pris avant lecture, clé (routine, palier) et `INSERT OR IGNORE`. Testé par une course simulée sur deux connexions ; le verrou réel de l'appareil n'est pas reproductible sous Node. | P5B-7. | D |

## Synchronisation code / documentation

| Livraison | Classe | Règle | Documents |
|---|---|---|---|
| 5A — moteur des paliers (dérivation, consolidation, données) | A | Réconciliation § 2.1 à § 2.7, D-668, D-669 A04 A09 A10, D-671 A-P2, D-674, Q5-3 ; Q5-5, Q5-6, Q5-7 (Hermann, 14/12/2026, ci-dessus) | Aucun modifié ; report de Q5-4 à Q5-7 au registre (chapitre 07) à préparer en 5E (documentation non fusionnée : patch préparé, non appliqué). Comportement visible inchangé à ce stade (aucun écran). |

## À CLARIFIER

- C40, C41 (à confirmer à l'essai).
