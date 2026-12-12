# Programmes — lot 3 : écran du programme en plein écran (spec BMAD)

- **Plan directeur approuvé** : PR #475, commit `ee597b0c3`, § « Lot 3 — Écran du programme en plein écran (D-633, D-634, D-670, CE-PROG-02-C) », matrice C01, C11, C12, C21, A-E1, A-E2, A07 ; Q3-1 arbitrée (B).
- **Sources normatives** : D-633, D-634, D-670, D-673 (Figma PROG 13c `14409:25937`), CE-PROG-02-C (chapitre 13), D-669 A01, A07 ; Figma PROG 13 `12848:47314`, 16 `14232:25861`, 17 `14068:26247` (lus, non modifiés).
- **Branche** : `programmes/lot-3-ecran-programme-20261212`, empilée sur le lot 2b (`ef088d42a`). Pas de fusion dans `main`, pas de fusion des branches de documentation.
- **Consigne de Hermann (12/12/2026)** : « ok, va donc jusqu'au lot 5 » ; « je vais me coucher, s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ».

## Stories

| Story | Contenu | État |
|---|---|---|
| S1 — Gabarit | Route `program-sheet` en `fullScreenModal` ; en-tête fixe (croix, titre) ; « Enregistrer » pleine largeur en bas ; bouton flottant « + » (ajouter une phase, rattacher une routine, planifier une séance) ; marges D-634 (C21) | livrée (étape A) |
| S2 — Zone de contexte et période | Nom ; blocs Début, Durée, Fin ; carte unique (PROG 13c) : Début, Pendant, Fin, calendrier de la planification dans la carte, « Date de fin fixe » en dernier ; cadenas après la fin fixe ; Durée : roue native `@expo/ui` à deux colonnes (nombre ; jours, semaines) ; Durée et Fin se recalculent ; nouveau début : durée gardée, ou fin gardée si fixe (D-673) ; objectif ni affiché ni saisi (conservé en base) | livrée (étape A) |
| S3 — « Enregistrer » (A-E1) | Actif dès qu'une modification valide existe (champs, rattachement, retrait, routine planifiée depuis l'écran) ; grisé si invalide ou identique ; en création, actif dès qu'il y a un nom (période par défaut) | livrée (étape A) |
| S4 — Phrase de réglage | Périodes, repos, intégré ou inséré, conséquence entre parenthèses, « Valeur modifiable » | à faire |
| S5 — Phases | « Sans phase », ajout, suppression, durée (D-670), « Terminer la phase » (A07), cartes | à faire |

## Choix faits pendant le développement (à présenter à Hermann)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C7 | Titres « Créer un programme » / « Modifier le programme » conservés. | Décision explicite de Hermann (contre-recette du 23/11, m) ; D-633 et CE-PROG-02-C écrivent « Nouveau programme » / « Programme » (ou le nom) sans citation de Hermann sur ce point. | C — à confirmer |
| C8 | Période par défaut d'un nouveau programme : à partir d'aujourd'hui, 4 semaines. | A-E1 (« en création, actif dès qu'il y a un nom ») suppose une période par défaut ; CE-PROG-02-C la prévoit sans la fixer (les dates dessinées sont illustratives). | C — à confirmer |
| C9 | Une copie (« Dupliquer ») reste sans dates (« Choisir ») et « Enregistrer » grisé jusqu'au choix des dates. | Décision de Hermann du 21/11/2026 (« copie sans dates »). | A (décision conservée) |
| C10 | Durée : la roue s'ouvre en popover depuis le bloc Durée ou la ligne « Pendant » ; Début et Fin affichent le calendrier dans la carte (PROG 13c). Toucher de nouveau le bloc de la ligne choisie ferme la carte. | Roue native existante (`PlanningWheelPopover`, REWORK06) ; la maquette ne dessine pas la roue. | C — rendu à valider |
| C11 | Icônes du menu « + » : phase = circuit, routine existante = cycle, planifier = séance. | Pas de maquette du menu du programme. | C — rendu à valider |
| C12 | Tant que le plan (lot 4) n'existe pas, les routines restent listées au format du Journal (toucher : planification ; glisser : « Retirer »), sous la ligne « Suivi de la douleur » ; sans routine : « Ajoute une routine ou planifie une séance avec + ». La carte d'une routine (PROG 18) vient avec le plan. | Lot 4 : la sélection se fait dans le plan. | D (étape intermédiaire) |
| C13 | « Changer la date de début » avec une fin fixe : la fin reste, ramenée au début si elle le précède. | D-673 ; une fin antérieure au début est impossible. | A |

## Synchronisation code et documentation
- **Classe A** : S1 à S3 appliquent D-633, D-634, D-673, CE-PROG-02-C, A-E1. Les formulations remplacées dans le code (feuille native, coche, « Du … au / pendant … », ligne d'information D-582, objectif) portent leur annotation datée dans les commentaires.
- **Classe C** : C7, C8, C10, C11 — à confirmer.
- **Classe D** : C12.
- Documents : aucun modifié (A/D) ; CE-PROG-02 (contrat du livré) devra être marqué remplacé par CE-PROG-02-C pour l'écran du programme lors de l'intégration documentaire — **préparé, non appliqué** (pas de fusion de branche de documentation).

## PRESERVE
Enregistrement en une transaction et empreinte (lot 1, T3) ; bornes liées, « Ajuster les dates », confirmation du raccourcissement au choix de la date, retrait confirmé (lot 2) ; collisions à l'extension (lot 2b) ; p4-croix ; consentement de la douleur (D-551) ; lignes de routines (D-544).
