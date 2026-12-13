# KODJO — Formats de programme : analyse et proposition

**Date :** 13/12/2026. **Statut :** proposition, à arbitrer par Hermann. Aucune règle validée.

**Demande de Hermann :** « Fais une analyse des programmes de sport, fitness, yoga, remise en forme… J'aimerais créer une page de format de programme similaire à ce que j'ai fait pour les formats de séances. »

**Référence de forme :** page « Créer un exercice » des formats de séance (Figma « P-Formats — Choix du format, deux colonnes », 9977:19613). On y trouve une grille de cartes à deux colonnes, avec pour chaque carte un nom, une phrase d'usage et un pictogramme. Toucher une carte ouvre un questionnaire court, puis un récapitulatif modifiable. Le questionnaire ne pose que les questions qui déterminent les champs à renseigner.

**Modèle de programme utilisé :** le programme actuel, sans ajout d'objet :
- période et structure : périodes, repos, Fréquence ;
- phases (D-691) ;
- routines : créneau, répétition, rotation « x fois sur n » ;
- paliers et leurs franchissements : manuel, après une durée, après N séances, à la transition de phase ;
- suivi de la douleur.

Le document « Programme / Modèle de Programme » V1.1 cité dans la documentation est introuvable dans le dépôt et le Drive. La proposition ne s'appuie donc pas dessus.

## 1. Ce que font les programmes du marché

| Famille | Exemples | Structure type | Progression |
|---|---|---|---|
| Progression linéaire | Débutant force, StrongLifts | 2 à 4 séances par semaine, 6 à 12 semaines | Charge ou répétitions en hausse chaque semaine |
| Cycles avec décharge | Programmes de force et d'hypertrophie | 3 semaines de charge et 1 semaine allégée, répétées | Décharge de 5 à 7 jours toutes les 4 à 6 semaines : moins de séries et de répétitions, ou charge plus légère |
| Périodisation par blocs | Préparation sportive | Accumulation, puis transformation, puis réalisation, 2 à 4 semaines chacune | Chaque bloc a sa propre séance |
| Ondulatoire | Quotidien (DUP) ou hebdomadaire (WUP) | Séances légère, moyenne et lourde en alternance | Variation plutôt que hausse continue |
| Répartition hebdomadaire | Corps entier, haut / bas, pousser / tirer / jambes | Semaine type répétée | Faible ou libre |
| Marche-course | « Couch to 5K » du NHS | 9 semaines, 3 sorties par semaine, un jour de repos entre deux sorties | Intervalles allongés chaque semaine ; refaire une semaine est conseillé si besoin |
| Préparation d'une échéance | Semi-marathon, trail, compétition | Base, développement, affûtage, calés sur la date de l'épreuve | Volume en hausse puis en baisse avant l'épreuve |
| Reprise après blessure | Protocoles « return to run » des NHS | 4 étapes : marche-jogging, jogging, jogging-course, course | Passage à l'étape suivante sur critère, avec un professionnel |
| Défi quotidien | 30 jours de yoga, de gainage, de mobilité | Une séance par jour, de 20 à 30 minutes | Thème ou difficulté qui évolue au fil des jours |
| Plan personnalisé hebdomadaire | Peloton, Freeletics, Nike Training Club | Objectif, activités, jours par semaine et durée demandés ; au moins un jour de récupération | Plan recalculé chaque semaine |

**Constats :**
- Le marché pense en semaines, en séances par semaine et en étapes nommées. Les mêmes trois réglages reviennent presque partout : la durée, le nombre de séances par semaine et la progression.
- Les applications grand public livrent du contenu tout fait. KODJO n'a aucun contenu préchargé : un modèle ne peut donc fournir que la structure, et l'utilisateur y place ses séances.
- La décharge n'est pas un jour de repos : c'est une semaine où l'on s'entraîne moins. Dans KODJO, elle se traduit par une phase et un palier, pas par un repos.

## 2. Proposition : page « Créer un programme »

Grille de 12 cartes construite comme celle des formats de séance. La phrase d'usage tient sur deux lignes au plus.

| Carte | Phrase d'usage |
|---|---|
| Programme libre | Construire son propre programme |
| Progression linéaire | Augmenter un peu chaque semaine |
| Cycles avec décharge | Progresser sans s'épuiser |
| Blocs | Enchaîner volume, intensité et pic de forme |
| Ondulatoire | Varier l'intensité au fil des séances |
| Semaine type | Répartir le travail sur la semaine |
| Marche-course | Courir 30 minutes en 9 semaines |
| Objectif date | Être prêt le jour J |
| Reprise | Revenir progressivement après un arrêt |
| Défi quotidien | Une séance par jour, sans interruption |
| Remise en forme | Cardio, renforcement et mobilité |
| Entretien | Garder son niveau |

## 3. Questionnaires et préremplissage

Principe commun :
- Le questionnaire demande la durée, les séances par semaine et la ou les séances à planifier, choisies dans le catalogue, plus une question propre au modèle si nécessaire.
- Il crée ensuite le programme complet (structure, phases, routines, paliers), qui s'ouvre dans l'écran du programme, entièrement modifiable.
- Un modèle n'est jamais conservé comme lien : après création, c'est un programme ordinaire.

| Modèle | Questions | Phases | Routines | Paliers et franchissement |
|---|---|---|---|---|
| Programme libre | Aucune | — | — | — (écran de création actuel) |
| Progression linéaire | Durée (8 sem.), séances par semaine (3), séance | Une seule | 1 routine, N fois par semaine | 1 palier par semaine, après 1 semaine |
| Cycles avec décharge | Nombre de cycles (3), semaines de charge (3), séances par semaine, séance | Charge 1, Décharge 1, Charge 2… (3 sem. / 1 sem.) | 1 routine transversale | 1 palier par phase, à la transition de phase ; la décharge est le palier allégé |
| Blocs | Durée d'un bloc (3 sem.), une séance par bloc, séances par semaine | Accumulation, Intensification, Réalisation | 1 routine par phase, avec la séance du bloc | Facultatifs |
| Ondulatoire | Durée, séances par semaine, 2 ou 3 séances (légère, moyenne, lourde) | Une seule | 1 routine en rotation sur les séances choisies | Aucun |
| Semaine type | Répartition (corps entier, haut / bas, pousser / tirer / jambes), jours, une séance par rôle | Aucune | 1 routine par rôle, à jours fixes | Aucun |
| Marche-course | Durée (9 sem.), séances par semaine (3), séance | Alterner, Allonger, Courir (3 sem. chacune) | 1 routine, un jour de repos entre deux séances | 1 palier par semaine, après 3 séances : une semaine incomplète se refait d'elle-même |
| Objectif date | Date de l'échéance, durée totale, séances par semaine, séance | Base (50 %), Développement (35 %), Affûtage (15 %, 1 à 2 sem.), calculées à partir de la fin | 1 routine transversale | 1 palier par phase, à la transition de phase |
| Reprise | Durée prévue, séances par semaine, séance | Étapes 1 à 4 | 1 routine | 1 palier par étape, franchissement manuel ; suivi de la douleur activé |
| Défi quotidien | Nombre de jours (30), séance ou séances en rotation, un repos par semaine ou aucun | Une seule | 1 routine quotidienne | Facultatifs, 1 par semaine |
| Remise en forme | Durée (12 sem.), séances de cardio, de renforcement et de mobilité par semaine | Démarrage (2 sem.), Progression, Consolidation | 1 routine transversale par activité | 1 palier par phase, à la transition de phase |
| Entretien | Séances par semaine, séances | Aucune | 1 routine, en rotation si plusieurs séances | Aucun |

## 4. Positions retenues dans la proposition

- **Valeurs des paliers.** Le modèle crée les paliers et leur franchissement en copiant la référence. L'utilisateur règle ensuite les valeurs dans la matrice. Aucune hausse automatique en pourcentage : les valeurs d'un palier restent explicites, et une règle de calcul obligerait à choisir les paramètres suivis dans le questionnaire.
- **Décharge.** Elle prend la forme de phases alternées et d'un palier par phase, sans nouveau mécanisme.
- **Ondulatoire.** Il passe par la rotation des séances de la routine, et non par des paliers en boucle.
- **Objectif date.** La date de l'échéance devient la date de fin fixe (D-673), et les phases sont calculées à rebours à la création.
- **Reprise.** KODJO n'interprète pas la douleur (application non médicale) : le passage d'étape reste manuel.
- **Modèle et domaine.** Aucun nouvel objet. Un modèle est une préconfiguration de création, comme Tabata ou les départs rapides des formats de séance.

## 5. À arbitrer

1. **Séances dans le questionnaire.** Proposition : le questionnaire demande les séances, comme un format demande ses mouvements. Un rôle laissé vide ne crée pas de routine. L'autre option, qui consiste à créer la structure seule et à ajouter les routines ensuite, laisserait les phases vides et les paliers impossibles à créer.
2. **Liste des 12 cartes.** Ajouts, retraits ou noms à revoir.

## Sources

- [NHS — plan Couch to 5K](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan)
- [Bell et al., 2022 — pratiques de décharge (PubMed)](https://pubmed.ncbi.nlm.nih.gov/36619355/)
- [IDEA Fit — types de périodisation](https://www.ideafit.com/types-of-periodization-training)
- [NHS Scotland — programme progressif de reprise de la course](https://rightdecisions.scot.nhs.uk/media/zt0pnsf0/return-to-run-progressive-program.pdf)
- [Peloton — plans personnalisés](https://www.onepeloton.com/en-AU/blog/personalized-workout-plan)
- [On — plan de semi-marathon en 12 semaines](https://www.on.com/en-us/stories/12-week-half-marathon-training-guide)
- [PureGym — répartitions d'entraînement](https://www.puregym.com/us/blog/workout-splits-explained-how-to-choose-the-right-one-for-your-goals)
- [30 Days of Yoga — App Store](https://apps.apple.com/us/app/id1358326797)
