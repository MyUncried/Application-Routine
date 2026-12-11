# Programmes, lot 1 — sources normatives hors de `main`

Copie conforme, pour lecture dans la branche du lot, de décisions validées par Hermann qui ne sont pas encore sur `main`. Aucune branche documentaire n'est fusionnée (cadrage du 11/12/2026). En cas d'écart, la source fait foi.

## Source 1 — registre, branche `docs/programmes-paliers-reconciliation-20261210`, commit `997b1eb702a36a6f67f3447e57ad0285a00cc040`

### D-673 — Période du programme : sélecteur unique et date de fin fixe

Décisions de Hermann du 10/12/2026, sur le modèle de l'app Rappels d'iOS : « Peut-on s'inspirer de ça pour un sélecteur unique pour la date de début, pendant (pour la durée) et la date de fin, avec un interrupteur en dernier pour une date de fin fixe ? » ; « On garde le sélecteur unique, tout est fait au même endroit, une fois. »

- Les blocs Début, Durée et Fin de la zone de contexte restent un résumé. Toucher l'un d'eux ouvre, sous la zone de contexte, une seule carte : lignes Début, Pendant, Fin, puis « Date de fin fixe » avec un interrupteur, en dernier.
- La ligne touchée se déploie sous son libellé, valeur surlignée : calendrier pour Début et Fin, roues natives (nombre ; jours | semaines) pour Pendant. On passe d'une ligne à l'autre sans refermer la carte. Pendant et Fin se recalculent (D-633).
- Fermeture : toucher la ligne ouverte replie son sélecteur ; toucher hors de la carte ou le bloc qui l'a ouverte referme la carte. Le défilement ne la referme pas. Aucune fermeture n'annule : les valeurs s'appliquent au fil de la saisie, « Enregistrer » valide le programme, la croix l'abandonne.
- Date de fin fixe (A01, D-669) : interrupteur activé, un cadenas bleu suit la date de fin dans le résumé. Une fin fixe n'est jamais reportée silencieusement ; un dépassement est signalé (D-633).
- Avec une date de fin fixe, la durée est la variable : elle se recalcule quand on change le début ou la fin ; la ligne « Pendant » n'est alors pas modifiable directement (valeur affichée en gris). La date de début ne change jamais automatiquement, seulement à la main. Hermann, 10/12/2026 : « la durée est la variable, la date de début ne peut changer que manuellement ».
- Pas de feuille ni de fenêtre flottante pour la période.

Figma : PROG 13c Créer un programme — Période, sélecteur unique (14409:25937). Classe B, cible de conception. Pas de modification du code.

### D-674 — Séances et jours de repos : générées ou placées à la main

Décision de Hermann du 11/12/2026 : « concernant la gestion des jours de repos, j'ai l'impression qu'on se complique la vie » ; règles A et B proposées par Hermann, précisions 1 à 3 acceptées (« ok, on est d'accord »).

- **A — Séances générées** : la planification d'une routine du programme ne place aucune séance un jour de repos. Un créneau qui tombe un jour de repos est décalé si le repos est inséré entre les périodes, supprimé s'il est intégré aux périodes. Règle actuelle, inchangée.
- **B1 — Planification globale d'une routine modifiée** : même règle que A.
- **B2 — Séance modifiée à la main** (date ou heure d'une séance) : elle peut être placée un jour de repos et y reste ; si un repos est ajouté plus tard ce jour-là, elle reste aussi.
- **B3 — Séance créée à la main** et rattachée au programme, depuis une routine ou non, un jour de repos : même règle que B2.
- **Ajout ou déplacement d'un repos** : les séances générées suivent A ; les séances placées ou modifiées à la main restent (B2).
- **Modification globale d'une routine** : une séance déjà modifiée à la main garde sa date, même un jour de repos (exceptions de planification conservées).
- **Comptage** : une séance faite un jour de repos compte comme les autres, dans « réalisées / prévues » (D-672) et pour le passage de palier « après N » (A09) ; elle porte sa marque dans le plan.

Remplace en partie, pour ces séances : « aucune séance pendant un repos » (D-633, D-672), « les compteurs de séances ne progressent pas pendant un repos » (D-669 A04), « jour sans occurrence » (D-630, calendrier du programme). Classe B, cible de conception. Pas de modification du code ni de Figma.


## Source 2 — plan directeur approuvé, PR #475, commit `ee597b0c3273529a927f18de956357eb73f7328d`

Fichier `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md`, approuvé par le rapport R4 (commit `a672d282461e898b2aab086d76a74e2ca23a5ab6`). Les arbitrages Q1-1, Q5-2, Q5-3 et Q3-1 y sont consolidés au même commit : registre D-630, D-633, D-669 A04 ; calendrier § 1, § 5, § 6 ; réconciliation des paliers § 2.3. Le calendrier du programme et la réconciliation des paliers (10/12/2026) sont sur `main`.
