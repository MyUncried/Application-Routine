# KODJO — Paliers : réconciliation de la PR #464 avec la cible du 10/12/2026

Décision : D-671 ([registre](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md)). Conception cible, non implémentée.

**Sources :**
- [conception du 4/12/2026](KODJO-Conception-programmes-phases-paliers-2026-12-04.md) et [contre-revue](KODJO-Contre-revue-programmes-phases-paliers-2026-12-04.md), importées de la PR #464 comme documents historiques ;
- décisions de `main` : D-628 à D-635, D-668 à D-670 ;
- [calendrier d'un programme](KODJO-Programme-calendrier-repos-phases-2026-12-10.md).

**Règle de lecture.** La PR #464 n'est pas fusionnée telle quelle. Ses numéros de décision (D-650 à D-655, D-666) sont déjà utilisés sur d'autres branches pour d'autres sujets. Ils ne sont donc pas repris dans le registre de `main`. On les cite ici sous la forme « #464/D-6xx ». Le contenu retenu est porté par D-671 et par ce document. En cas de divergence, les décisions de `main` priment.

## 1. Correspondance, décision par décision

| Décision #464 | Objet | Statut | Fondement |
|---|---|---|---|
| #464/D-650 | Routine rattachée bornée au programme ; routine qui déborde ramenée dans la période ; alerte de recouvrement à moins d'une heure | **Remplacée** : bornage, bornes liées et propres, confirmation au raccourcissement, collision = même séance de référence le même jour | D-633, D-635, D-669 A11 |
| #464/D-650 (suite) | « Continuer hors du programme » par une nouvelle routine reprenant le rang de rotation | **Reportée** : ne contredit pas la cible, mais hors premier lot | — |
| #464/D-651 | Phases : dates ou « à la suite », routines de phase, phases parallèles, duplication, phase vide, décalage des routines liées | **Remplacée** : phases successives définies par une durée en périodes ; aucune routine liée à une phase ; « Terminer la phase » et durées selon D-670 | D-628 à D-633, D-670 |
| #464/D-652 | Planification (répétition, grille des séances) variable par palier | **Retenue, second lot de paliers** | D-669 P1 |
| #464/D-653 | Valeurs explicites prioritaires sur la référence ; changements de référence signalés ; incompatibilités | **Retenue** | D-669 P2 |
| #464/D-654 | Flèches ▲ ▼, mention « modifié » | **Retenue** | D-669 P2 |
| #464/D-655 | Franchissement : natures, nombre par palier, confirmation | **Retenue et modifiée** (§ 2.7) : natures de D-629, durée en jours ou semaines, confirmation supprimée | D-629, D-633, D-668, D-669 A04, A09 |
| #464/D-655 | Démarrage différé d'une routine, routine en attente, dépendances | **Reportée** | D-669 P3 |
| #464/D-655 | Retour manuel à un palier antérieur | **Reporté** | D-669 A08 |
| #464/D-666 | Changement de la période du programme (décalage global, bornes, routines déplacées durée conservée) | **Remplacée** : une borne liée suit le programme ; une date propre reste inchangée et l'incohérence est signalée | D-635 |
| #464/D-666 | Fin de programme obligatoire et ferme | **Remplacée** : fin recalculable, échéance ferme explicite | D-633, D-669 A01 |
| #464/D-666 | Référentiel des paramètres éligibles | **Retenu sans changement** | D-669 P2 |
| #464/D-666 | Planification par palier : ancrage, exception incompatible, rang de rotation | **Retenue avec #464/D-652, second lot** | D-669 P1 |
| #464/D-666 | Règle de passage unique pour la routine, nombre par palier | **Retenue** (identique à D-629) ; « routines transversales seulement » sans objet | D-629, D-633 |
| #464 § 12 | Étapes 1 à 3 | **Remplacées** par le découpage du plan de développement | Plan en cours |
| Figma PROG 15, 15b | Écrans de phases | **Historiques** | D-633 (M01) |

Les règles RM-277 à RM-283 et les contrats CE-PROG-04 et CE-PROG-05 de la PR #464 ne sont pas importés tels quels. Le contrat de la matrice est repris, adapté, dans le chapitre 13 (CE-PROG-04).

## 2. Règles retenues

Les renvois « § n » visent la [conception du 4/12/2026](KODJO-Conception-programmes-phases-paliers-2026-12-04.md).

### 2.1 Définition (§ 5.1, retenue)

- Une routine rattachée a zéro palier, ou une suite ordonnée de paliers. Un seul palier est actif à la fois.
- Un palier a un numéro automatique, un nom facultatif, les valeurs des paramètres suivis et, selon la nature de passage, une valeur de passage (§ 2.7).
- Le nombre de paliers est libre. Il n'y a pas de groupe de paliers.
- Les paliers d'une routine sont communs à ses séances (D-633).

### 2.2 Matrice (§ 5.2, retenue)

- Une ligne par paramètre suivi, une colonne par palier, une colonne Référence en lecture seule.
- « + Paramètre » ouvre « Paramètres suivis » (PROG 14b), où ne sont listés que les réglages éligibles.
- Le premier palier copie la référence ; un nouveau palier copie le précédent, puis chaque valeur est indépendante.
- Organisation : ajout en fin, insertion et suppression ; pas de réorganisation libre. Identifiant stable par palier. Le palier actif et les paliers passés ne se suppriment pas.
- Sans objet au premier lot : le refus de supprimer un palier visé par une dépendance (les dépendances relèvent de P3, reporté).

### 2.3 Application (§ 5.3, retenue)

- Le palier s'applique au lancement d'une séance, quand le contenu est résolu puis figé. [Précisé le 11/12/2026, arbitrage Q5-2 — Hermann, 11/12/2026 : « A, confirmé. Une séance rattrapée se lance avec le palier actif au moment du lancement. Un palier en durée progresse avec le temps ; celui qui veut lier la progression aux séances faites choisit un palier « après N séances », dont le compteur n'avance pas pour une séance manquée. »]
- Les valeurs du palier actif remplacent celles de la référence pour les seuls paramètres suivis.
- Une exception d'occurrence (D-536) ne modifie pas le palier, qui s'applique aux séances présentes.
- Une occurrence hors du programme n'existe pas pour une routine rattachée (D-635).

### 2.4 Modification en cours de programme (§ 5.4, retenue sauf retour arrière)

- Ajout d'un paramètre suivi : les paliers passés affichent « — », sans valeur déduite. Le palier actif et les paliers futurs reçoivent la valeur de référence, à confirmer.
- Les paliers passés sont en lecture seule et grisés, avec leur référence d'époque.
- Une modification du palier actif ne s'applique qu'aux occurrences non commencées ; elle est tracée.
- Dernier palier : la routine y reste jusqu'à sa fin (D-668).
- Retour à un palier antérieur : reporté (D-669 A08).

### 2.5 Historique (§ 5.5, retenu et réduit)

Sont historisés, avec la date et l'origine (règle ou action) :
- les activations et franchissements ;
- les alignements sur la référence ;
- les exécutions sans paramètre incompatible.

Ce journal sert au comptage « depuis l'activation ». Les confirmations (supprimées par D-633) et les retours en arrière (reportés) sortent du premier lot.

### 2.6 Paramètres éligibles, référence, iso-structure (§ 6, 8, 9, retenus)

- **Paramètres éligibles** : référentiel du § 6 repris sans changement (#464/D-666, D-669 P2). La partie « Séance et planification » (répétition, grille des séances) relève du second lot (§ 2.9).
- **Séance de référence** : § 8 repris sans changement (#464/D-653) :
  - priorité des valeurs explicites ;
  - signalement des changements de référence ;
  - alignement explicite seulement ;
  - incompatibilités à résoudre, ou exécution sans le paramètre, confirmée et tracée.
- **Iso-structure** : § 9 repris. Les évolutions hors palier passent par une autre séance et une autre routine. Cette routine a ses propres dates dans le programme (D-635) : son démarrage automatique au franchissement d'un palier est reporté (P3).

### 2.7 Franchissement (§ 10.1, modifié)

- **Nature unique pour la routine** (D-629). « Passer au palier suivant » propose :
  - **Manuel** : aucune valeur ;
  - **Après une durée** : en jours ou en semaines (D-669 A09), comptée depuis l'activation du palier ;
  - **Après N séances** : créneaux complétés à ce palier ; les créneaux partiels, arrêtés, manqués et supprimés ne comptent pas (D-669 A09) ;
  - **À la transition de phase** : un palier par transition réelle, sans valeur (D-668). Disponible pour toute routine rattachée à un programme avec phases. Devient Manuel si les phases sont supprimées ou si la routine est détachée (D-635, D-669 A10).
- **Valeur par palier.** La ligne « Passage après » de la matrice porte la valeur de chaque palier, copiée à la création d'un palier. Elle est absente pour Manuel et À la transition de phase.
- **Repos.** Un palier en durée s'écoule pendant un repos intégré et il est suspendu pendant un repos inséré. Un passage qui échoit pendant un repos s'applique au premier jour actif suivant (D-669 A04).
- **Confirmation.** « Me demander de confirmer » est supprimé (D-633) : le passage automatique s'applique sans confirmation. Un palier est « franchi », jamais « validé ».
- **Dernier palier.** Il n'a pas de franchissement : la routine y reste jusqu'à sa fin (D-668). Il ne déclenche pas d'autre routine (P3 reporté).

### 2.7 bis Précisions validées le 10/12/2026 (A-P1 à A-P3)

- **A-P1** : un créneau à plusieurs séances est complété quand toutes ses séances sont complétées.
- **A-P2** : la nature de passage peut changer en cours de routine ; le palier actif reste actif ; le compteur de la nouvelle nature part de l'activation du palier actif ; « À la transition de phase » ne compte que les transitions postérieures au changement.
- **A-P3** : un paramètre suivi dont l'élément a été supprimé de la référence est une incompatibilité : signalée ; exécution sans ce paramètre confirmée et tracée.

Source : D-671, complément du 10/12/2026 (Hermann : « Pour le reste, c'est validé »).

### 2.8 Affichage (§ 11, retenu)

- Flèches ▲ ▼ sans fond coloré, mention « modifié » si la qualification est inconnue (#464/D-654).
- Lieux d'affichage :
  - l'écran du programme (CE-PROG-02-C) : ligne « Paliers [Aucun | synthèse] » de la planification, palier actif dans le détail d'une routine (PROG 18) ;
  - le Journal : palier actif et action de passage manuel ;
  - l'Agenda : mention du palier, sans action.
- Matrice Figma PROG 14 (`13973:25338`) et PROG 14b (`13993:25406`) : voir § 4.

### 2.9 Planification par palier (§ 7, second lot)

Le contenu du § 7 est retenu, y compris l'ancrage, l'exception incompatible et le rang de rotation (#464/D-666). Il n'entre pas dans le premier lot de paliers, qui ne fait varier que les paramètres d'exécution (D-669 P1).

## 3. Cas de référence : reprise de la course (§ 13, adapté)

- **Routine 1** : paliers sur le nombre de tours, de 5 à 30, nature Manuel ou Après N séances.
- **Routine 2** : course continue. Sans démarrage différé (P3), elle est créée avec une date de début estimée et sa date est modifiée le jour venu.
- **Routine 3** : changements de direction, nouvelle séance et nouvelle routine.
- L'appréciation à H+24 n'est pas recueillie. Le passage manuel se décide le lendemain.

## 4. Points ouverts

- **Figma PROG 14** : vérifié le 10/12/2026 ; conforme au § 2.7 (pas de carte de confirmation, nature « Séances », ligne « Passage après »). La maquette montre aussi une ligne de planification (« Séances / sem. ») : elle relève du second lot (P1) et reste la cible de ce lot.
- **Reportés** :
  - démarrage différé (P3) ;
  - retour arrière (A08) ;
  - planification par palier (P1, second lot) ;
  - continuer une routine hors du programme.
