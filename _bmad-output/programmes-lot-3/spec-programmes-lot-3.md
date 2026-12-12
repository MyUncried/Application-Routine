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
| S4 — Phrase de réglage | « Par périodes [glissantes | calendaires] de [7] jours, [sans | avec] [2] jours de repos tous les [10] [jours | semaines], [intégrés aux périodes | insérés entre les périodes] (conséquence). » ; valeurs bleues sans cadre ; mots basculés d'un toucher, nombres en roue native ; options indisponibles grisées, raison sous la phrase (D-632, D-673, M8, P9) ; réglage enregistré comme version (T1 ; demain si le programme a commencé, P8) ; la durée prescrite L fixe la fin calculée par le domaine (inséré : P1) | livrée (étape B) |
| S5 — Phases | « Sans phase » avec « + » ; en-tête des phases (nom, durée), sélection, carte Nom / Durée / « Supprimer la phase » (à venir, à l'enregistrement) ou « Terminer la phase » (en cours) ; premier ajout = deux phases, puis ajout à la fin (P5), désactivé avec invitation si trop court ; durée par roue native de périodes, appliquée à la fermeture : dernière phase sans question, sinon dialogue natif à deux choix (D-670), option refusée par le domaine retirée et expliquée (fin fixe, phase suivante trop courte) ; « Terminer la phase » : A07 (Enregistrer ou Annuler d'abord), même choix que pour raccourcir, écrit aussitôt, « N créneaux seront supprimés » si la fin avance (D-543) ; dépassement des phases signalé, jamais ajusté (D-633) | livrée (étape C) |

## Choix faits pendant le développement (à présenter à Hermann)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C7 | Titres « Créer un programme » / « Modifier le programme » conservés. | Décision explicite de Hermann (contre-recette du 23/11, m) ; D-633 et CE-PROG-02-C écrivent « Nouveau programme » / « Programme » (ou le nom) sans citation de Hermann sur ce point. | C — à confirmer |
| C8 | Période par défaut d'un nouveau programme : à partir d'aujourd'hui, 4 semaines. | A-E1 (« en création, actif dès qu'il y a un nom ») suppose une période par défaut ; CE-PROG-02-C la prévoit sans la fixer (les dates dessinées sont illustratives). | C — à confirmer |
| C9 | Une copie (« Dupliquer ») reste sans dates (« Choisir ») et « Enregistrer » grisé jusqu'au choix des dates. | Décision de Hermann du 21/11/2026 (« copie sans dates »). | A (décision conservée) |
| C10 | Durée : la roue s'ouvre en popover depuis le bloc Durée ou la ligne « Pendant » ; Début et Fin affichent le calendrier dans la carte (PROG 13c). Toucher de nouveau le bloc de la ligne choisie ferme la carte. | Roue native existante (`PlanningWheelPopover`, REWORK06) ; la maquette ne dessine pas la roue. | C — rendu à valider |
| C11 | Icônes du menu « + » : phase = circuit, routine existante = cycle, planifier = séance. | Pas de maquette du menu du programme. | C — rendu à valider |
| C12 | Tant que le plan (lot 4) n'existe pas, les routines restent listées au format du Journal (toucher : planification ; glisser : « Retirer »), sous la ligne « Suivi de la douleur » ; sans routine : « Ajoute une routine ou planifie une séance avec + ». La carte d'une routine (PROG 18) vient avec le plan. | Lot 4 : la sélection se fait dans le plan. | D (étape intermédiaire) |
| C14 | Roue de la Durée : passer de jours à semaines arrondit au nombre de semaines qui couvre la période (la fin bouge, visible). | Comportement de la planification (Hermann, 23/11) ; P9 (« aucun arrondi silencieux ») vise la conversion de la périodicité du repos, appliquée à la phrase. | C — à confirmer |
| C15 | Passer de « sans » à « avec » propose 2 jours de repos tous les 10 jours. | Exemple de D-633. | C — à confirmer |
| C16 | Libellés des raisons d'indisponibilité et des conséquences en inséré (« N jours de repos ajoutés, date de fin reportée »). | P1 fixe le contenu, pas le texte. | C — à confirmer |
| C17 | « Dupliquer » reprend le rythme (périodes, repos, phases) du programme copié, sans les dates. | La décision du 21/11 (copie sans dates ni routines) précède les phases et repos. | C — à confirmer |
| C18 | M8 (« changement de mode interdit dès qu'une occurrence est passée ou commencée ») est évalué par l'écran comme « une routine du programme a déjà commencé ». | Approximation sûre (refuse plus tôt, jamais plus tard). | D |
| C19 | Noms par défaut « Phase N » (position à l'ajout), modifiables dans la carte. | Aucun nom par défaut écrit (Figma : noms d'exemple). | C — à confirmer |
| C20 | Pas de ligne « Volume » dans la carte de phase au lot 3 : elle arrive avec le comptage du plan (lot 4, D-672). | Le comptage des séances relève du lot 4. | D (étape intermédiaire) |
| C21 | Libellés des titres et messages des dialogues de phase (« Allonger « Phase 1 » », « Terminer « … » ? », « La phase se termine ce soir ; la suivante commence demain. », raisons). Les quatre libellés de choix sont ceux de D-670. | D-670 fixe les choix, pas les titres. | C — à confirmer |
| C22 | Ajouter des phases à un programme commencé (M1, M2 après le démarrage) : les phases commencent demain (nouvelle version, P8) ; les jours passés et aujourd'hui restent « sans phase ». Aucun refus ajouté. | Plan directeur (R3-01) : « traité au plan du lot 3 » ; invariant de préfixe du domaine (jours protégés). | C — à confirmer |
| C23 | « Terminer la phase » écrit tout de suite et garde l'écran ouvert sur le programme enregistré. | D-633 : « immédiat après une confirmation courte ». | A |
| C13 | « Changer la date de début » avec une fin fixe : la fin reste, ramenée au début si elle le précède. | D-673 ; une fin antérieure au début est impossible. | A |

## Synchronisation code et documentation
- **Classe A** : S1 à S3 appliquent D-633, D-634, D-673, CE-PROG-02-C, A-E1. Les formulations remplacées dans le code (feuille native, coche, « Du … au / pendant … », ligne d'information D-582, objectif) portent leur annotation datée dans les commentaires.
- **Classe C** : C7, C8, C10, C11 — à confirmer.
- **Classe D** : C12.
- Documents : aucun modifié (A/D) ; CE-PROG-02 (contrat du livré) devra être marqué remplacé par CE-PROG-02-C pour l'écran du programme lors de l'intégration documentaire — **préparé, non appliqué** (pas de fusion de branche de documentation).

## PRESERVE
Enregistrement en une transaction et empreinte (lot 1, T3) ; bornes liées, « Ajuster les dates », confirmation du raccourcissement au choix de la date, retrait confirmé (lot 2) ; collisions à l'extension (lot 2b) ; p4-croix ; consentement de la douleur (D-551) ; lignes de routines (D-544).
