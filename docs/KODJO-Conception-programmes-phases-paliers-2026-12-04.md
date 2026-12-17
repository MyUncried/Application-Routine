# KODJO — Conception : programmes, phases et paliers

> [Historique — réconcilié le 10/12/2026 par D-671 ([réconciliation](KODJO-Paliers-reconciliation-2026-12-10.md)). Ce document provient de la PR #464 (branche `docs/conception-paliers-integ-20261204`), fermée sans fusion. Les numéros D-650 à D-655 et D-666 cités ici sont ceux de cette branche ; dans le registre de `main`, ils ne désignent pas ces décisions. Les règles en vigueur sont celles de la réconciliation et de D-628 à D-635, D-668 à D-671. Texte d’origine conservé.]


**Date :** 4 décembre 2026.

**Décisions :** D-650 à D-655 et D-666 (registre ch07), arbitrages de Hermann des 4 et 8/12/2026, classe B.

**Sources :**
- document de travail « KODJO_Conception_programmes_phases_paliers_2026-12-04.docx » (version du 4 décembre) ;
- [contre-revue du 4/12/2026](KODJO-Contre-revue-programmes-phases-paliers-2026-12-04.md) ;
- modèle existant au commit `55131e2` : `Routine.ts`, `occurrences.ts`, `Program.ts`, `programMembership.ts`, `structure.ts`, `ExecutionParameters.ts`.

**Statut :** conception validée. La mise en œuvre se fait en trois étapes (§ 12). Tous les points sont tranchés.

## 1. Principes

1. **Programme.** Un programme regroupe des routines sur une période.
2. **Phase.** Une phase, facultative, regroupe des routines sur une période commune.
3. **Palier.** Un palier fait évoluer la prescription d'une routine à composition constante, appelée iso-structure.
4. **Composition.** Un changement de composition (format, ajout ou retrait d'un élément) passe par une autre séance et une autre routine.
5. **Valeurs.** Les valeurs d'un palier sont explicites : il n'y a aucun héritage dynamique.
6. **Historique.** Ce qui a été prescrit et exécuté n'est jamais réécrit. Une occurrence commencée reste figée (D-536).

## 2. Objets et responsabilités

| Objet | Responsabilité | Relations |
| --- | --- | --- |
| Programme | Nom, objectif, période (début et fin obligatoires), suivi de la douleur | 0..n phases ; 0..n routines |
| Phase | Période ; regroupement de routines ; fin par date ou à la main | 1 programme ; 0..n routines de phase |
| Routine | Créneau (début, heure, répétition), séances référencées, rotation « x fois sur n », retraits, occurrences enregistrées, rappel | 0..1 programme ; 0..1 phase ; 0..n paliers |
| Séance | Composition et paramètres de référence | Référencée par 0..n routines |
| Palier | Configuration explicite des paramètres suivis d'une routine, et condition de franchissement | 1 routine ; ordre dans la suite des paliers |
| Occurrence, Exécution | Créneau effectif ; exécution avec copie figée du contenu au lancement | Occurrence calculée (enregistrée seulement si modifiée ou commencée) ; exécution liée à l'occurrence |

**Le mot « phase ».** La phase de programme est distincte des phases de guidage cyclique d'un mouvement ([PHC-20261026](KODJO-Phases-Guidage-Cyclique-2026-10-26.md)). Les deux notions apparaissent dans des écrans différents, sans risque de confusion à l'usage.

## 3. Rattachement d'une routine au programme (D-650)

- **Bornes.** Une routine rattachée à un programme est entièrement contenue dans sa période. Si elle est liée à une phase, elle est contenue dans la période de la phase.
- **Routine existante qui déborde.** La routine rattachée garde son identité et son historique ; ses dates sont ramenées à la période. Les occurrences commencées et l'historique ne sont jamais réaffectés.
- **Continuer hors du programme.** L'utilisateur peut créer une nouvelle routine pour la partie future hors période :
  - même créneau et mêmes séances ;
  - rotation « x fois sur n » reprise au rang où elle en était ;
  - nom suffixé « (2) » seulement si le nom est déjà pris parmi les routines actives (D-580).
- **Recouvrements.** Si deux routines contiennent la même séance au même jour, à moins d'une heure d'écart, une alerte s'affiche. Ce n'est jamais une suppression automatique.
- **Règles remplacées.** D-564, D-566, D-567, D-587 et RM-275 sont remplacées dans la cible. Elles restent en vigueur jusqu'à la mise en œuvre de l'étape 1.

**Changement de la période du programme (D-666).**
- **Décalage de tout le programme.** Toutes ses routines sont décalées du même nombre de jours. Les jours de la semaine restent ceux fixés par la répétition de chaque routine. Seules les occurrences à venir bougent ; les séances réalisées restent dans le Journal.
- **Changement d'une seule borne.**
  - Une routine qui commençait au début du programme, ou se terminait à sa fin, suit la borne déplacée.
  - Les autres routines ne bougent pas. Une routine qui déborde de la nouvelle période est coupée à la nouvelle borne, sans décalage : les occurrences hors période disparaissent.
  - Une routine entièrement hors de la nouvelle période est déplacée dans la période, durée conservée : elle commence à la nouvelle date de début, ou se termine à la nouvelle date de fin. Si elle est plus longue que la période, elle est coupée.
- **Les deux bornes changent sans même durée.** La règle d'une seule borne s'applique à chacune.

## 4. Phases (D-651)

- **Période.** Dates de début et de fin, ou « à la suite » de la phase précédente, avec une durée. Les phases successives sont contiguës par défaut.
- **Routines.**
  - Une routine de phase prend ses dates de la phase : début et fin liés.
  - Une routine transversale reste rattachée au programme seul.
  - Une routine appartient au plus à une phase.
- **Phases parallèles.** Les phases peuvent se chevaucher : leurs routines sont distinctes, il n'y a donc pas de double prescription.
- **Fin.** Par date, ou « Terminer la phase » à la main, ce qui démarre la phase suivante si elle est « à la suite ».
- **Décalage.** Prolonger ou décaler une phase décale les routines liées et les phases « à la suite ». Une date fixe incompatible est signalée.
- **Affectation.** Une routine change de phase par appui long (menu natif « Phase ») ; une routine rattachée ou planifiée hors d'une phase est transversale (« Toutes les phases »). Écrans Figma « PROG — 15 » et « PROG — 15b ».
- **Phase vide.** Une phase sans routine est permise : elle sert de repère de lecture.
- **Duplication.** Dupliquer une phase copie ses routines de phase et leurs paliers. Les routines transversales ne sont pas dupliquées.
- **Passage de palier au changement de phase.** Règle générique de la routine (§ 10.1), à l'étape 2.
- **Étape 3.** Les liens conditionnels ciblés sont prévus à l'étape 3 : tel palier activé par telle phase, routine démarrée par une phase, phase déclenchée par le franchissement de paliers, conditions ET / OU.

## 5. Paliers

### 5.1 Définition

- **Composition.** Une routine a zéro palier, ou une suite ordonnée de paliers. Un seul palier est actif à la fois.
- **Contenu d'un palier :**
  - un numéro automatique ;
  - un nom facultatif ;
  - les valeurs des paramètres suivis ;
  - une condition de franchissement (§ 10).
- **Nombre.** Le nombre de paliers est libre, sans plafond.
- **Portée.** Il n'existe pas de groupe de paliers : deux exercices qui progressent à des moments différents se décrivent dans la même matrice. Le seul cas non couvert est celui de déclenchements indépendants au sein d'une même séance ; il reste hors cible.

### 5.2 Matrice

- **Présentation.** La matrice est le support principal de conception. Une ligne par paramètre suivi, une colonne par palier, et une colonne Référence en lecture seule.
- **Paramètres suivis.** L'utilisateur ajoute un paramètre depuis la matrice, en choisissant dans la hiérarchie de la routine : planification, séances, éléments, paramètres. « + Paramètre » ouvre l'écran « Paramètres suivis » (Figma `13993:25406`) : Planification, puis chaque séance et ses éléments en cartes repliables (photo, nom, réglages suivis listés sous le nom) ; seuls les réglages éligibles (§ 6) sont listés, cochés quand ils sont suivis ; ✓ valide. Décocher un paramètre suivi le retire de la matrice.
- **Création d'un palier.** Le premier palier copie la référence. Un nouveau palier copie les valeurs et la condition du palier précédent ; chaque valeur devient ensuite indépendante.
- **Organisation :**
  - ajout en fin de suite, insertion et suppression ; pas de réorganisation libre ;
  - les paliers sont désignés par un identifiant stable : une insertion ne change pas la cible d'une dépendance ;
  - supprimer un palier visé par une dépendance est refusé, avec une explication ;
  - le palier actif et les paliers passés ne se suppriment pas.

### 5.3 Application

- **Moment.** Le palier s'applique au lancement d'une séance, quand le contenu courant est résolu puis figé (ch04, « instantané »). [Précisé le 17/12/2026 par D-707 : palier en cours à la date du créneau, rattrapage compris.]
- **Valeurs appliquées.** Les valeurs du palier actif remplacent celles de la référence pour les seuls paramètres suivis.
- **Hors période.** Une occurrence hors de la période du programme n'existe plus pour une routine rattachée (§ 3).
- **Exceptions d'occurrence.** Une exception d'occurrence (D-536 : date et heure, séances, rappel) ne modifie pas le palier. Le palier s'applique aux séances présentes dans l'occurrence.

### 5.4 Modification en cours de programme

- **Ajouter un paramètre suivi.**
  - Les paliers passés affichent « — » (non suivi), sans valeur déduite.
  - Le palier actif et les paliers futurs reçoivent la valeur de référence, à confirmer.
- **Paliers passés.** Ils sont en lecture seule et grisés, avec leur configuration et leur référence d'époque.
- **Palier actif.** Une modification ne s'applique qu'aux occurrences non commencées ; elle est tracée.
- **Retour à un palier antérieur.** Le palier est réactivé : c'est un événement daté. Ses valeurs futures restent modifiables, et le passé n'est pas réécrit.
- **Dernier palier.** Sa prescription s'applique par défaut jusqu'à la fin de la routine.

### 5.5 Historique

Sont historisés, avec la date, l'origine (règle ou action) et l'auteur :
- les activations ;
- les franchissements ;
- les confirmations ;
- les retours en arrière ;
- les alignements sur la référence ;
- les exécutions sans paramètre incompatible (§ 8).

Ce journal sert aussi au comptage « depuis l'activation ».

## 6. Paramètres éligibles

**Statut : validé par Hermann le 8/12/2026 (D-666).**

**Principe.** Un palier ne change que des valeurs. La composition, la nature des choix (mode, format, organisation) et le guidage restent ceux de la séance de référence. Tabata, 30/30, HIIT, Renforcement, Superset, Progression et À l'échec produisent des exercices standards : ils sont couverts par la partie Exercice. Seuls AMRAP, For time, Death by et EMOM ont des réglages propres.

**Effet sur la difficulté :** ▲ plus difficile, ▼ plus facile, « modifié » quand il n'est pas qualifiable (D-654).

**Exercice**

| Réglage | Palier | Effet |
| --- | --- | --- |
| Mouvement : autre niveau de sa famille | Oui | ▲ ou ▼ selon l'ordre des niveaux |
| Nombre de séries (séries identiques) | Oui | ▲ si hausse |
| Objectif : durée, répétitions ou distance (nature fixée par le mode ; unité de distance libre, comparaison sur la longueur exacte) | Oui | ▲ si hausse ; « À l'échec » : modifié |
| Tableau des séries variables | Oui, en bloc | modifié |
| Charge | Oui | ▲ si hausse |
| Pause (entre les séries) | Oui | ▼ si hausse |
| Pause entre les côtés, Récupération | Non | Réglage d'enchaînement, rarement un levier de progression |
| Durées des phases du mouvement | Non | Rythme, pas difficulté |
| Mode, De chaque côté, Condition d'arrêt | Non | Structure |
| Cadence, Compte à rebours, Fin d'exercice | Non | Guidage |
| GPS, Mesure du résultat | Non | Façon de mesurer |
| Durée de l'exercice | Non | Calculée |

**Circuit et cycle**

| Réglage | Palier | Effet |
| --- | --- | --- |
| Nombre de tours | Oui | ▲ si hausse |
| Nature (groupées, alternées) | Non | Structure |

**Formats à réglages propres**

| Format | Réglage | Palier | Effet |
| --- | --- | --- | --- |
| AMRAP | Durée | Oui | ▲ si hausse |
| AMRAP | Incrément par tour | Oui | ▲ si hausse |
| AMRAP | Rôle buy-in | Non | Structure |
| For time | Temps limite | Oui | ▼ si hausse ; « Sans limite » : modifié |
| For time | Exécution (en alternance, à la suite) | Non | Structure |
| Death by | Objectif de départ | Oui (objectif) | ▲ si hausse |
| Death by | Incrément par intervalle | Oui | ▲ si hausse |
| Death by | Intervalle | Oui | ▼ si hausse |
| EMOM | Intervalle | Oui | ▼ si hausse |
| EMOM | Nombre d'intervalles | Oui (nombre de séries) | ▲ si hausse |

**Séance et planification**

| Réglage | Palier | Effet |
| --- | --- | --- |
| Répétition : chaque jour, tous les N jours, jours de la semaine, chaque mois (D-652) | Oui, en bloc | ▲ si plus fréquent |
| Heure | Non | Ne fait pas progresser l'effort ; se change dans la routine |
| Grille des séances : quelle séance sur quel créneau (D-519), si la routine a plusieurs séances | Oui, en bloc | modifié |
| Compte à rebours initial, phase finale | Non | Guidage |
| Structure de la séance : éléments, ordre, points d'arrêt, activation | Non | Iso-structure (§ 9) |
| Dates, borne de fin, rappel | Non | Routine |

Il n'existe pas de fréquence propre à chaque séance. Les séances d'une routine partagent le créneau, et la rotation « x fois sur n » filtre les occurrences (D-329).

## 7. Planification dans les paliers (D-652)

- **Principe.** La répétition (fréquence, jours) et la grille des séances peuvent varier d'un palier à l'autre ; l'heure ne varie pas (D-666). Changer de fréquence fait partie de la progression ; cela respecte l'iso-structure.
- **Date de passage connue** (condition temporelle). L'Agenda applique par anticipation la planification du palier suivant à partir de cette date.
- **Date de passage indéterminée** (à la main, par comptage, avec confirmation). L'Agenda suit le palier actif. À l'activation du nouveau palier, les occurrences futures et leurs rappels sont recalculés.
- **Préservation.** Les occurrences passées et commencées sont conservées, ainsi que leur historique.
- **Exceptions.** Les exceptions manuelles des occurrences futures sont traitées selon les règles existantes (D-536), après un contrôle de compatibilité avec la nouvelle planification.
- **Routine distincte.** Elle reste possible quand la composition change. Elle n'est pas imposée pour une simple évolution de la planification.

- **Ancrage de la nouvelle répétition (D-666).** Elle part de la date d'activation du palier.
- **Exception devenue incompatible (D-666).** Elle est conservée et signalée ; l'utilisateur la traite.
- **Rang de rotation (D-666).** Le rang de la grille des séances continue après un changement de répétition ; une nouvelle grille de palier repart de sa première position.

## 8. Séance de référence et paliers (D-653)

- **Priorité.** Les valeurs explicites des paliers priment sur la référence, premier palier compris.
- **Paramètres non suivis.** Ils suivent la référence pour les occurrences futures.
- **Paramètres suivis.** Leurs valeurs sont conservées. Un changement de leur référence est signalé :
  - dans la matrice, avec l'ancienne et la nouvelle valeur ;
  - sur la routine du programme et dans le programme.
  
  L'utilisateur conserve les valeurs, ou aligne explicitement les cellules qu'il choisit. Aucun alignement n'est automatique.
- **Palier actif.** Les effets ne portent que sur les occurrences futures, et sont tracés.
- **Paliers terminés.** Leur configuration historique est conservée, avec la référence de l'époque. Ils sont grisés et non modifiables.
- **Changement non bloquant ou incompatibilité.**
  - Un changement non bloquant est seulement signalé.
  - Une incompatibilité empêche d'appliquer la prescription : élément supprimé, format changé, mouvement hors famille… Elle est résolue explicitement avant l'exécution concernée.
  - L'utilisateur peut aussi confirmer l'exécution sans le paramètre, si la composition reste valide. Cette décision est tracée.
- **Exécution en cours.** Sa copie figée n'est pas touchée.

| Cas | Règle |
| --- | --- |
| Nom de la séance | Suit la référence |
| Paramètre non suivi | Suit la référence, occurrences futures |
| Paramètre suivi | Cellule conservée ; changement signalé |
| Mouvement remplacé dans la référence | Suivi par le palier : cellule conservée, signalée ; sinon suit la référence |
| Élément suivi supprimé | Incompatibilité à résoudre |
| Format changé | Lignes devenues incompatibles : à résoudre |
| Occurrence modifiée à la main | D-536 ; le palier s'applique aux séances présentes |
| Exécution en cours | Aucun effet |
| Même séance dans plusieurs routines | Chaque routine applique ses propres paliers |

## 9. Iso-structure

**Dans un palier :**
- les valeurs des paramètres éligibles (§ 6) ;
- le remplacement d'un mouvement par un autre niveau de sa famille.

**Hors palier :**
- le changement de format ;
- l'ajout ou le retrait d'un exercice, d'un circuit ou d'un cycle ;
- la réorganisation ;
- l'activation ou la désactivation d'un élément.

Ces évolutions passent par une autre séance et une autre routine, qui démarre à la fin de la première ou au franchissement d'un de ses paliers (§ 10.2).

## 10. Franchissement et démarrage différé (D-655)

### 10.1 Franchissement d'un palier

- **Règle de passage, unique pour la routine (D-666).** « Passer au palier suivant » se choisit une fois, au-dessus de la matrice :
  - à la main ;
  - après N séances complétées à ce palier (occurrences de la routine ; partielles, arrêtées, manquées et supprimées exclues) ;
  - après N semaines depuis l'activation du palier ;
  - au changement de phase : chaque nouvelle phase active le palier suivant. Étape 2, routines transversales seulement.
- **Nombre par palier.** Avec « séances » ou « semaines », la ligne « Passage après » de la matrice porte le nombre de chaque palier (un nouveau palier copie celui du précédent). Avec « à la main » ou « au changement de phase », cette ligne n'apparaît pas.
- **Confirmation.** « Me demander de confirmer » se règle une fois pour la routine, pour les règles automatiques. Tant que la confirmation n'est pas donnée, le palier courant reste actif. C'est la validation manuelle : elle se prend en voyant la douleur et le ressenti des dernières séances (D-551, D-613). Il n'existe pas de statut « validé » : un palier est « franchi ».
- **Dernier palier.** Il a lui aussi une condition. Son franchissement peut démarrer une autre routine, et plus tard une phase.

### 10.2 Démarrage différé d'une routine

- **Déclencheurs possibles :**
  - à une date ;
  - à la main ;
  - à la fin effective d'une autre routine ;
  - au franchissement d'un palier choisi d'une autre routine, qui continue de son côté.
- **Routine en attente.** Elle ne génère aucun créneau confirmé. Le Plan et le Journal l'affichent « En attente de … ». L'événement fixe sa date de début.

### 10.3 Contrôles

- **Dépendances circulaires.** Elles sont refusées.
- **Cibles inaccessibles.** Une dépendance vers un palier supprimé ou vers une routine inactive est signalée.
- **Retour manuel.** Revenir à un palier précédent est toujours possible.

## 11. Affichage (D-654)

- **Écarts de difficulté.** Dans la matrice, une flèche ▲ (plus difficile) ou ▼ (plus facile) signale l'écart avec le palier précédent, sans fond coloré. Le vert et le rouge signifient déjà Complétée et Manquée (D-599).
- **Qualification.** Elle est automatique quand KODJO la connaît (§ 6). Sinon, la mention neutre « modifié » s'affiche.
- **Lieux d'affichage :**
  - « PROG — 13 Créer ou configurer un programme » : routine avec son palier actif, accès à la matrice ;
  - « PROG — 6 Détail d'un programme » : palier actif de chaque routine ;
  - Journal : palier actif et action de passage manuel ;
  - Agenda : mention du palier sur la carte, sans action. Changer de palier depuis une occurrence se confondrait avec une exception d'occurrence.
- **Écran.** Figma « PROG — 14 Paliers d'une routine — Matrice » (`13973:25338`), première proposition du 8/12/2026 : règle de passage et confirmation au-dessus ; matrice reprenant le tableau du format Progression (lignes regroupées par élément, colonne Référence, palier actif sur fond lavande, paliers franchis grisés, ▲ ▼) ; « + Ajouter un palier » dessous. Au-delà de 4 paliers, défilement horizontal, colonne des libellés fixe.

## 12. Dates et étapes de mise en œuvre

- **Programme.** Sa date de fin est obligatoire et ferme, y compris pour une rééducation ouverte ; la prolonger reste simple (D-666). Une routine en attente n'a pas de date de début tant que l'événement attendu n'est pas survenu.
- **Dates prévisionnelles.** Les dates indicatives, recalculées et distinctes des dates fermes, arrivent à l'étape 3.

| Étape | Contenu |
| --- | --- |
| 1 — Paliers | Matrice, planification comprise ; règle de passage de la routine (main, séances, semaines) et nombre par palier ; confirmation ; retour ; démarrage différé ; rattachement borné (D-650) ; historique ; affichage |
| 2 — Phases | Phases successives ou parallèles, routines de phase, décalage groupé, duplication ; passage de palier au changement de phase |
| 3 — Enchaînements | Liens conditionnels phase ↔ palier ; conditions ET / OU ; objectifs mesurables ; évaluation automatique du ressenti ; dates prévisionnelles ; reprise guidée après interruption ; régression proposée sur la douleur |

Chaque étape est utilisable seule et ne modifie pas la précédente.

## 13. Cas de référence : reprise de la course

**Protocole fourni :**
1. Alternance de 30 s de course et 30 s de marche, de 5 à 30 minutes selon la tolérance.
2. Après 30 minutes franchies, 10 minutes de course continue, sans marche ni changement de direction.
3. Puis ± 5 minutes et vitesse selon la gêne ; changements de direction à partir de 20 minutes.
4. Appréciation à H+24.

**Représentation KODJO :**
- **Routine 1.** Circuit de deux exercices, course 30 s et marche 30 s, ou format 30/30. Paliers sur le nombre de tours, de 5 à 30.
  - *Hypothèse :* le pas de +5 tours par palier n'est pas fixé par le protocole.
- **Routine 2.** Course continue, durée à partir de 10 minutes. Elle démarre au franchissement du dernier palier de la routine 1, avec confirmation.
- **Routine 3.** La réintroduction des changements de direction change la composition : une troisième séance et une troisième routine sont nécessaires.
- **Non couvert à l'étape 1.** L'appréciation à H+24 n'est pas recueillie. La confirmation se fait manuellement, le lendemain.
