# KODJO — Formats de programme : analyse et proposition

**Date :** 13/12/2026. **Statut :** orientation validée par Hermann le 13/12/2026 (trois niveaux, formats retenus, choix guidé des séances). Écrans et règles détaillées à concevoir.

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
- Les applications grand public livrent du contenu tout fait. KODJO fournira aussi du contenu packagé (mouvements, séances, programmes), encore à construire.
- La décharge n'est pas un jour de repos : c'est une semaine où l'on s'entraîne moins. Dans KODJO, elle se traduit par une phase et un palier, pas par un repos.

## 2. Trois façons de créer

La même logique s'applique aux programmes et aux séances.

| Niveau | Programme | Séance | Ce que l'utilisateur fait |
|---|---|---|---|
| Libre | Programme libre : ni structure ni contenu | Exercice libre | Tout construire |
| Format | Structure prédéfinie : phases, périodes, repos, forme des routines, passage des paliers | AMRAP, EMOM, Tabata… | Choisir les séances (ou les mouvements), puis régler les volumes |
| Modèle | Programme complet fourni par Kodjo : structure, séances, volumes | Séance type fournie par Kodjo (manque aujourd'hui) | Choisir la date de début et les jours de la semaine |

- Après création, on obtient un programme ou une séance ordinaire, entièrement modifiable. Aucun lien n'est conservé avec le format ou le modèle.
- Un modèle Kodjo est fabriqué à partir d'un format, auquel on ajoute des séances et des volumes.
- **À qui sert le format** : au coach ou au pratiquant confirmé qui a ses propres séances, à celui dont le sport n'est pas couvert par le contenu Kodjo, et à Kodjo pour produire ses modèles. Le grand public passe par les modèles.

## 3. Formats de programme retenus

Ne sont des formats que les structures qui apportent quelque chose par rapport au programme libre. Progression linéaire, Ondulatoire, Semaine type et Entretien n'existeront que comme modèles : en format, leur structure serait presque vide.

| Format | Phrase d'usage |
|---|---|
| Cycles avec décharge | Progresser sans s'épuiser |
| Blocs | Enchaîner volume, intensité et pic de forme |
| Objectif date | Être prêt le jour J |
| Marche-course | Courir 30 minutes en 9 semaines |
| Reprise | Revenir progressivement après un arrêt |
| Défi quotidien | Une séance par jour, sans interruption |

La page « Créer un programme » reprend la forme de « Créer un exercice » : une carte Programme libre, puis les six cartes de formats. Les modèles ont leur propre entrée, avec le contenu packagé. [Remplacé le 15/12/2026 par D-704 : page plein écran propre aux programmes (pas la forme de « Créer un exercice ») ; cartes illustrées par la frise des phases — Programme libre, Blocs, Cycles avec décharge, Objectif date ; puis « Utiliser un modèle » et « Partir d'un de mes programmes » ; Marche-course, Reprise et Défi quotidien arrivent avec les modèles.]

## 4. Questionnaires et préremplissage

Principe commun :
- Le questionnaire demande la durée, les séances par semaine et les séances à planifier, plus une question propre au format si nécessaire.
- Il crée ensuite le programme complet (structure, phases, routines, paliers), qui s'ouvre dans l'écran du programme.

| Format | Questions | Phases (type de séance attendu) | Routines | Paliers et franchissement |
|---|---|---|---|---|
| Cycles avec décharge | Nombre de cycles (3), semaines de charge (3), séances par semaine, séance | Charge 1, Décharge 1, Charge 2… (3 sem. / 1 sem.) | 1 routine transversale | 1 palier par phase, à la transition de phase ; la décharge est le palier allégé |
| Blocs | Durée d'un bloc (3 sem.), séances par semaine, une séance par bloc | Accumulation, Intensification, Réalisation | 1 routine par phase | Facultatifs | [19/12/2026, D-704 : réglage unique « Pendant », phases réparties environ 45 / 35 / 20 %, Réalisation 1 à 2 périodes.]
| Objectif date | Date de l'échéance, durée totale, séances par semaine, séance | Base (50 %), Développement (35 %), Affûtage (15 %, 1 à 2 sem.), calculées à partir de la fin | 1 routine transversale | 1 palier par phase, à la transition de phase |
| Marche-course | Durée (9 sem.), séances par semaine (3), séance (course) | Alterner, Allonger, Courir (3 sem. chacune) | 1 routine, un jour de repos entre deux séances | 1 palier par semaine, après 3 séances : une semaine incomplète se refait d'elle-même |
| Reprise | Durée prévue, séances par semaine, séance | Étapes 1 à 4 | 1 routine | 1 palier par étape, franchissement manuel ; suivi de la douleur activé |
| Défi quotidien | Nombre de jours (30), séance ou séances en rotation, un repos par semaine ou aucun | Une seule | 1 routine quotidienne | Facultatifs, 1 par semaine |

**Choix guidé des séances.** Chaque phase ou chaque rôle du format porte un type de séance attendu (course, mobilité, renforcement…). Le catalogue s'ouvre filtré sur ce type, avec un accès « Toutes les séances ». Le filtre guide sans interdire, pour ne pas gêner l'utilisateur confirmé, qui est la cible du format.

## 5. Règles retenues

- **Valeurs des paliers.** Le format crée les paliers et leur franchissement en copiant les valeurs de la séance de départ. L'utilisateur règle ensuite les valeurs dans la matrice. Pas de hausse automatique en pourcentage.
- **Décharge.** Elle prend la forme de phases alternées et d'un palier par phase. Ce n'est pas un repos.
- **Objectif date.** La date de l'échéance devient la date de fin fixe (D-673), et les phases sont calculées à rebours à la création.
- **Reprise.** KODJO n'interprète pas la douleur : le passage d'étape reste manuel.
- **Aucun nouvel objet** dans le modèle de domaine pour les formats : un format est une préconfiguration de création.

## 6. Ordre et dépendances

1. Les formats de programme d'abord : ils ne dépendent d'aucun contenu et servent à fabriquer les modèles.
2. Les modèles et les séances types ensuite, avec le contenu packagé de Kodjo.

**Dépendance à vérifier.** Le choix guidé suppose que chaque séance porte un type. Il faut vérifier que les catégories actuelles des séances suffisent ; sinon, il faudra définir les types de séance.

## Sources

- [NHS — plan Couch to 5K](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan)
- [Bell et al., 2022 — pratiques de décharge (PubMed)](https://pubmed.ncbi.nlm.nih.gov/36619355/)
- [IDEA Fit — types de périodisation](https://www.ideafit.com/types-of-periodization-training)
- [NHS Scotland — programme progressif de reprise de la course](https://rightdecisions.scot.nhs.uk/media/zt0pnsf0/return-to-run-progressive-program.pdf)
- [Peloton — plans personnalisés](https://www.onepeloton.com/en-AU/blog/personalized-workout-plan)
- [On — plan de semi-marathon en 12 semaines](https://www.on.com/en-us/stories/12-week-half-marathon-training-guide)
- [PureGym — répartitions d'entraînement](https://www.puregym.com/us/blog/workout-splits-explained-how-to-choose-the-right-one-for-your-goals)
- [30 Days of Yoga — App Store](https://apps.apple.com/us/app/id1358326797)
