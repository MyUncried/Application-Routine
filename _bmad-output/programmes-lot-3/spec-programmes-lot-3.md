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

## Recette en direct du 12/12/2026 — haut d'écran et modale de la période

Demandes de Hermann, citées textuellement (classe B : évolutions validées de l'écran du programme ; rendu, aucune règle métier) :

| # | Demande | Réalisation |
|---|---|---|
| R1 | « mettre la zone de contexte au bon format standard (courbure, sous le bouton d'action, dégradé, transparent…) » ; « Attention : il y a un composant standard à utiliser » | Haut standard `NativeSheetTop` (en-tête, `ContextBand` fondue, halo sous la croix, liste qui défile derrière) ; réglage facultatif `topInset` ajouté au composant pour le plein écran. |
| R2 | « Appuyer sur les dates de début et de fin, ou le nombre de semaine ouvre la même modale iOS, par dessus l'écran, fond grisé, cliquer en dehors la ferme » | Carte de la période (PROG 13c) dans la modale standard `PlanningPopover` ; un toucher sur le fond grisé ferme. |
| R3 | « le calendrier doit s'ouvrir sous la date qui est sélectionnée, en mode tiroir, et se fermer de la même manière » ; « Conserver la barre de séparation horizontale sous la ligne de la date et la ligne Pendant, lorsqu'on l'active » | Un tiroir sous chaque ligne (calendrier sous Début et sous Fin, roue sous Pendant), séparateur conservé sous la ligne ; mouvement des tiroirs de la composition (800 ms, même courbe). |
| R4 | « Réduire l'espace avant et après la roulette du nombre de jours / semaines » ; « jours / semaines ne s'affiche pas complément » | Roue resserrée (hauteur visible 132) ; colonne des unités élargie (116). Réglages facultatifs `height` et `width` ajoutés à la roue partagée. |
| R5 | « Aucun des paramètres modifiés dans la modale ne doivent changer le statut du bouton tant que la modale n'est pas fermée. Lorsqu'elle l'est le bouton peut changer de statut et réouvrir la modale fait apparaître les choix déjà validés, pas encore enregistrés » | État d'« Enregistrer » relevé à l'ouverture de la modale et affiché tant qu'elle est ouverte ; les choix s'appliquent au brouillon (« Date de fin fixe » reste enregistrée avec le programme, D-673). |
| R6 | « Réduire l'espace avant la première ligne du calendrier (mois année) et la barre de séparation » ; « L'espace après le calendrier est trop grand aussi » ; « à gauche et à droite les textes ne sont pas alignés : Début, Décembre, LUN. » ; « Décembre 2026 est écrit plus gros que Début » ; « le numéro des jours du mois est trop gros par rapport à tout le reste » | Calendrier natif de largeur et de hauteur fixes (rentré de 6 de chaque côté, hauteur 324 + 8 dessous), texte réduit d'un cran (`dynamicTypeSize("small")` : le calendrier natif ne règle pas un seul de ses textes). Réglages facultatifs `width`, `height`, `compact` ajoutés à `DateCalendar`. |
| R7 | « C'est pénible de ne pas pouvoir stabiliser de simples marges. Vérifie, fais une analyse tellement approfondie et corrige » ; validé : « Ok ça me parait très bien, on peut clôturer la modale de choix du calendrier. » | Cause : le calendrier natif d'iOS fige l'espacement de ses semaines à sa création et ne le recalcule qu'à un changement d'environnement (sélecteur d'applications, arrêt de l'enregistrement d'écran) ; le tiroir générique le recréait à chaque ouverture pendant la mesure et le mouvement. Tiroir propre à la carte (`PeriodDrawer`) : contenu de hauteur connue, créé une fois à l'ouverture de la modale, seulement découvert. |

Suite de la recette, même jour (classe B, rendu ; R10 et R12 précisent une règle) :

| # | Demande | Réalisation |
|---|---|---|
| R8 | « Suivi de la douleur, vérifie Figma : pas de cadre, lignes de séparation avant et après » | PROG 13 / 19 : ligne de 42 sans carte, séparateurs pleine largeur dessus et dessous. |
| R9 | « Retire le texte "ajouter une routine..." qui n'existe pas dans Figma et que je n'ai jamais demandé. » | Invitation retirée. Écart signalé : Figma PROG 13 la porte (calque « État vide — invitation ») et D-633 (création) la cite. |
| R10 | « Dates du programme sous la douleur : retirer la date, comme dans Figma » | Interprété : pas d'année dans le titre des frises (« 12 déc. – 8 janv. »). Calendrier inchangé (année hors de l'année en cours). |
| R11 | Cadre des phases : « augmenter l'espace entre le cadre et la barre de séparation » ; « fond blanc, liseré fin » ; « il faut un espace entre le bord des cadres » ; « il faut réduire un peut l'espace avec la ligne du calendrier » ; « Mettre la ligne de sélection de la vue au dessus des phases (voir Figma) » | Ligne de titre du plan, puis cadres des phases (blancs, liseré fin, séparés de 8 ; phase choisie : liseré bleu — choix C), puis frise. |
| R12 | « Les cadres des phases ne doit pas apparaître dans la vue calendrier mois » ; « Un programme sans phase à en faite une seule phase réelle - qui porte le nom du programme. » ; « Et du coup, dans la vue calendrier on doit voir le bandeau de la phase. » | Pas de cadres en vue calendrier (la phase choisie est désélectionnée en y passant). Sans phase : cadre et bandeau du calendrier au nom du programme (affichage seul). **À CLARIFIER** : sélection et carte de cette phase ; premier « + » qui la garde ou non. [Résolu le 12/12/2026 par Hermann (« Oui, phase réelle. Un programme a toujours au moins une phase. ») : règles P-1 à P-7 dans `_bmad-output/programmes-structure-d690/spec-programmes-structure-d690.md`, livrées sur `programmes/structure-d690-20261212`.] |

Documents (R9, R10, R12 modifient D-633 — invitation de création, année du titre, cadre « Sans phase ») : annotations datées à porter au registre (chapitre 07) lors de l'intégration documentaire — **préparé, non appliqué** (registre de cette branche en retard sur la branche de documentation des paliers ; pas de fusion).

Choix techniques (classe D) : roue de la durée dans la carte, plus en modale séparée (pas de modale ouverte depuis une modale) ; panneau de la modale qui garde ses mesures pendant le mouvement d'un tiroir (`DrawerMotionContext`). Les écrans de la planification et la composition ne changent pas (réglages ajoutés facultatifs, absents chez eux).
Documents : aucun document normatif modifié (rendu de l'écran) ; contrat CE-PROG-02-C à compléter des points R2 à R6 lors de l'intégration documentaire — **préparé, non appliqué** (pas de fusion de branche de documentation).

## PRESERVE
Enregistrement en une transaction et empreinte (lot 1, T3) ; bornes liées, « Ajuster les dates », confirmation du raccourcissement au choix de la date, retrait confirmé (lot 2) ; collisions à l'extension (lot 2b) ; p4-croix ; consentement de la douleur (D-551) ; lignes de routines (D-544).
