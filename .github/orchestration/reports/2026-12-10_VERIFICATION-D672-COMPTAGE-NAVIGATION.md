# 2026-12-10 — VERIFICATION-D672-COMPTAGE-NAVIGATION

- **Mission** : vérifier D-672, la décision sur le comptage des séances et la navigation dans le plan. Elle a été écrite par une autre session Claude (commit `ea7a603b`, rapport `2026-12-10_PROGRAMME-PLAN-COMPTAGE-NAVIGATION.md`). La vérification compare D-672 aux sources, puis on y applique les arbitrages de Hermann.
- **Demande** : Hermann, 10/12/2026 (« Vérifie pour le comptage »).
- **Branche** : `docs/programmes-paliers-reconciliation-20261210`. Départ : `8cd5a744` en local (correction de PROG 14, pas encore poussée), et `ea7a603b` sur le dépôt distant.

## Intégration Git

- L'autre session a écrit sur la même branche pendant mon travail. Hermann a autorisé la fusion de son commit, faite sans réécrire l'historique : commit de fusion `acebc139`.
- Il y a eu un seul conflit, dans le registre : la dernière ligne de D-671 et l'ajout de D-672 se touchaient. Il est résolu en gardant ma ligne de D-671 (PROG 14 vérifié) et le texte entier de D-672.

## Constats

Sources comparées : D-599, D-633, RM-276, D-669 (A09, A12), et les maquettes Figma PROG 19 et PROG 20, lues sans modification.

- **Conforme** : la plus grande partie de D-672 reprend D-633 :
  - la vue à l'ouverture, mémorisée par programme ;
  - les marques aux couleurs de l'Agenda ;
  - les couleurs de la frise à la semaine ;
  - le volume en séances et en durée.
- **Conforme** : « prévues » exclut les séances supprimées, comme RM-276. « Réalisées » ne compte que les séances complétées, en application de A12 : aucune règle existante ne compte les séances partielles, ce qui a été vérifié par recherche dans la documentation.
- **Écart de statut** : huit compléments étaient des choix de l'autre session, enregistrés comme décisions de classe B. Le rapport de cette session reconnaissait lui-même qu'ils étaient « à contrôler en revue ». Ils ont été présentés à Hermann sous les numéros N1 à N8.
- **Contradiction** : D-672 disait « un créneau à plusieurs séances porte une marque », alors que D-633 dit « une marque par séance ».
- **Navigation** : D-672 faisait avancer les flèches d'une fenêtre entière, en reprenant la formulation « écran de frise » de D-633. Hermann attend un déplacement d'une semaine, par les flèches ou par glissement. Aucune trace écrite de cette règle n'a été trouvée avant ce jour.

## Arbitrages de Hermann (10/12/2026)

- N1, séance supprimée : convention de l'Agenda.
- N2, N3 et N5 à N8 : validés.
- N4 : option A, une plage de 13 semaines pour la frise à la semaine.
- Navigation : on passe d'une semaine à l'autre avec les flèches ou en glissant vers la gauche ou la droite.

## Modifications

- **Registre, D-672** :
  - validations citées ;
  - une marque par séance ;
  - séance supprimée selon l'Agenda ;
  - déplacement d'une semaine pour les frises et d'un mois pour le calendrier, par les flèches ou par glissement.
- **Registre, D-633** : formulation « écran de frise » annotée, texte d'origine conservé.
- **Chapitre 13 (CE-PROG-02-C)** : sections Comptage et Navigation alignées sur D-672.

## Hypothèses (confirmées par Hermann le 10/12/2026 : « je suis ok pour les deux hypothèses »)

- Le pas d'une semaine est appliqué aussi à la frise au jour. Hermann ne s'y est pas opposé.
- Le glissement est appliqué aussi au calendrier, où il déplace d'un mois.

## Tests et vérifications

- Aucun test applicable (documentation seule).
- Aucune vérification sur appareil : la conception n'est pas implémentée.

**Commit final et état Git** : voir le message de livraison.
