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
| 5B | Contexte de lancement, application du palier, `prepare` / `start`, palier figé, incompatibilités | livrée |
| 5C | Matrice (PROG 14), paramètres suivis (PROG 14b) | à faire |
| 5D | Ligne « Paliers », carte de routine, Journal (passage manuel), Agenda | livrée |
| 5E | Rapport, synchronisation, vérifications iPhone | livrée |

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

## Choix techniques et interprétations (étape 5B)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C45 | Paramètres éligibles codés `SERIES_COUNT`, `TARGET` (cible native : nombre, échec), `SERIES_TABLE` (séries variables, en bloc), `LOAD` (si la charge est activée), `PAUSE`, `ROUNDS` (circuit, cycle), `FORMAT:<réglage>` (durée d'AMRAP, incrément par tour, temps limite, intervalle). | Référentiel § 6 (D-666). | A |
| C46 | [Livré le 14/12/2026 — Hermann : « Il manque le niveau comme paramètre de palier à sélectionner ». Ligne « Niveau » (« Niv. N », rang dans la famille, 1 = le plus facile, ▲ vers un niveau plus difficile), choix par la feuille d'actions native, report à droite ; au lancement, l'occurrence lit le Mouvement choisi (contenu, phases transférées par rang, comme « Changer de niveau » de l'écran Exercice) ; Mouvement introuvable : paramètre écarté et signalé (A-P3). Proposé seulement dans une famille d'au moins deux niveaux.] « Mouvement : autre niveau de sa famille » (éligible, § 6) n'est pas encore proposé. | Il remplace le mouvement lu par l'occurrence (nom, médias, phases) : à traiter avec la matrice (5C). | C — reporté dans le lot |
| C47 | Contexte relu au départ (C34) : si seul le **lien** a changé (minuit, créneau commencé ailleurs), l'instantané est identique et la séance part avec le nouveau lien ; si le **palier** a changé, rien n'est lancé et l'aperçu est recalculé. | « Aperçu identique à ce qui sera lancé » sans relance inutile ; le rattachement existant n'est jamais empêché. | D |
| C48 | Après le départ : palier de l'exécution, palier figé du créneau, paramètres écartés et consolidation enregistrés dans une transaction des paliers **juste après** la création de l'exécution, pas dans la même. | Le moteur d'exécution et son dépôt ne sont pas modifiés (PRESERVE) ; écriture idempotente. Écart au plan détaillé (§ 2.5 : « dans la même transaction »), sans effet sur le comptage : une exécution sans palier enregistré ne compte pas « à ce palier ». | D — écart signalé |
| C49 | Sans service des paliers (tests qui ne les concernent pas), l'écran garde l'ancien chemin (préparation sans contexte, rattachement au départ). | Non-régression. | D |
| C50 | L'aperçu des noms d'un parcours (première séance) est préparé sans contexte. | Il ne lit que les noms des séances, que le palier ne change pas. | D |

## Choix techniques et interprétations (étape 5C)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C51 | Non proposés dans la matrice à ce premier jet : tableau des séries variables (en bloc) et objectif « Échec » ou non défini. | Leur saisie demande l'éditeur des séries, pas une roue ; ils restent éligibles (§ 6) et appliqués s'ils sont suivis. | C — reporté dans le lot |
| C52 | [Remplacé le 14/12/2026 pour les valeurs des paliers par la saisie au clavier, demande de Hermann.] Valeurs saisies avec la roue native en popover (comme la durée d'une phase), appliquées à la fermeture ; règle de passage et actions d'un palier (insérer après, supprimer) par la feuille d'actions native. | REWORK06 (primitives natives). Rendu non dessiné par Figma. | D |
| C53 | « Paramètres suivis » remplace le contenu de la même feuille (pas de seconde feuille empilée) ; ✕ revient aux paliers sans rien changer, la coche applique la sélection au brouillon. | Aucune écriture avant la coche des paliers. | D |
| C54 | Un paramètre retiré quitte tous les paliers (y compris passés) ; les exécutions passées gardent leur instantané. | Une valeur sans paramètre suivi n'a plus de ligne. | C — à confirmer |
| C55 | ▲ ▼ par rapport à la colonne précédente (référence pour P1). Plus = plus difficile (séries, objectif, charge, tours, durée d'AMRAP, incrément) ; pause plus courte = plus difficile ; autres réglages (temps limite, intervalle, fenêtre) : « modifié ». | Maquette PROG 14 (« 45″ ▲ » après « 1′00″ »). Sens des réglages de format non écrit. | C — à confirmer |
| C56 | Valeur de passage d'un palier : roue 1 à 100 séances, ou 1 à 52 jours ou semaines ; « — » tant qu'elle n'est pas saisie (le palier ne passe pas). | Aucune valeur par défaut inventée. | D |
| C57 | Photo de l'élément : emplacement gris de la maquette, sans média. | Maquette PROG 14 / 14b. | D |
| C58 | Section « Planification » de la maquette (répétition, grille des séances) absente. | Lot 6 (plan § 5). | A |

## Choix techniques et interprétations (étape 5D)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C59 | « Passer au palier suivant » (Journal) agit sans confirmation. | Plan § 7, FORBIDDEN : « confirmation de passage ». Le passage est irréversible (A08) : une confirmation reste possible si Hermann la demande. | C — à confirmer |
| C60 | Ligne « Paliers » de la planification, juste au-dessus de « Rappel » (D-697 : « Ordre : … ; Paliers, Rappel ») : seulement en modification d'une routine enregistrée et rattachée à un programme (pas d'occurrence de l'Agenda, pas pendant un changement de programme non enregistré). Synthèse « Aucun », « Palier N sur M », ou « N paliers » avant le premier palier actif. | Plan § 4 (« routine rattachée ») ; libellés [interprétation]. | C — à confirmer |
| C61 | Carte de routine du programme : la ligne existante « Paliers : » reçoit la synthèse. Pas de « Modifier › » : toucher la carte ouvre déjà la planification. | Recette du 13/12/2026 (Hermann : « retirer "modifier" »). | A |
| C62 | Journal : dans la zone dépliée, « Palier N sur M » et l'action, ou « Dernier palier ». Agenda : « Palier N » en tête de la ligne 2, pour les créneaux du jour et à venir seulement (palier actif). | Plan § 4. Le palier réellement appliqué aux créneaux passés n'est pas relu. | C — à confirmer |

## Registre des décisions (patch préparé, non appliqué)

[Remplacé de nouveau le 15/12/2026 : D-701 et D-702 ont été pris sur la branche de documentation (période du programme, plusieurs repos, jusqu’à `d1e757231`). Les décisions du lot deviennent **D-703**, dans `_bmad-output/programmes-lot-5/registre-D-703-paliers-D-698-precisions.patch`, régénéré sur `d1e757231` (la précision de D-698 se place dans sa nouvelle rédaction). Vérifié par `git apply --cached --check` sur un index temporaire lu depuis `d1e757231`. **Préparé, non appliqué.** Le patch D-701 est retiré. Texte d’origine :] [Remplacé le 15/12/2026 : D-698, D-699 et D-700 ont été pris sur la branche de documentation (échéances, libellé « Au début de… », valeur minimale de passage). Les décisions du lot sont désormais rédigées comme **D-701** dans `_bmad-output/programmes-lot-5/registre-D-701-paliers-D-698-precisions.patch`, avec la recette de la feuille (clavier, ligne du passage, niveau du mouvement, palier actif), la précision de D-672, l'annotation de D-635 (bornes liées remplacées par les échéances explicites) et la précision de D-698 du 15/12/2026. Rien de D-699 ni de D-700 n'y est repris. Vérifié par `git apply --cached --check` sur un index temporaire lu depuis `9fe48f95b`. **Préparé, non appliqué.** L'ancien patch `registre-D-698-paliers.patch` est retiré. Texte d'origine :] Les réponses Q5-4 à Q5-7 sont rédigées comme **D-698** dans `_bmad-output/programmes-lot-5/registre-D-698-paliers.patch`. Ce patch vise le chapitre 07 de la branche `docs/programmes-paliers-reconciliation-20261210`, non fusionnée. Il a été vérifié par `git apply --cached --check` sur un index temporaire lu depuis cette branche. **Préparé, non appliqué.** D-698 est le premier numéro libre : le plus haut sur toutes les branches est D-697.

## Synchronisation code / documentation

| Livraison | Classe | Règle | Documents |
|---|---|---|---|
| Recette du 14/12/2026 — libellé « En début de phase » | B (demande de Hermann du 14/12/2026) | « le terme "à la transition de phase" associé au nom de la phase pas clair, on peut comprendre "En transition vers" ou "En transition de". Remplacer par "En début de phase" » | Libellés : choix « En début de phase », résumé « Début de phase » (anglais : « At the start of a phase », « Phase start »). Règle D-668 inchangée. Annotés : `docs/KODJO-Paliers-reconciliation-2026-12-10.md`, `docs/DSF-PROGRAMMES-2026-11-23.md` (D-668), `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md`. Registre (D-668) : annotation à reporter dans le patch D-698 à la prochaine régénération (non appliqué). [Remplacé le 15/12/2026 par D-699 (registre) : « Au début de chaque phase » pour la nature, « Au début de <phase> » pour un passage ; code aligné (classe A) ; annotations des documents mises à jour.] |
| Recette du 14/12/2026 — palier actif | B (demande de Hermann du 14/12/2026) | « Mets une astérisque à côté du titre du palier actif, et une légende » | Spec du lot. « P2 * » dans l'en-tête, légende « * Palier actif » en tête de la légende [remplace la mention « actif » au-dessus du tableau, recette du 14/12/2026]. |
| Recette du 14/12/2026 — photo du catalogue de planification | B (demande de Hermann du 14/12/2026 ; hors périmètre paliers, écran Planifier) | « Planifier un parcours, catalogue des séances : appuyer sur la photo doit faire apparaître la fiche du mouvement » | Toucher une image de la mosaïque (D-600) ouvre la fiche en lecture seule du Mouvement de cette image (`/movement-sheet`) ; le reste de la carte coche la séance. Concerne la feuille de sélection commune (séance et parcours). Image d'une ancienne occurrence sans Mouvement : pas de fiche, la carte coche. Précision de la DSF Carte de séance (variante Sélection, D-602) à reporter sur la branche de documentation (non appliqué). |
| Recette du 14/12/2026 — ligne du passage | B (demande de Hermann du 14/12/2026) | « Tu peux passer Passage après au clavier aussi, et changer son intitulé en fonction du critère sélectionné : Durée, Nb de séances. Retirer la ligne Passage après quand aucune valeur ne doit être renseignée. Par contre, avec l'option "à transition de phase" la valeur du critère peut être calculée, on peut mettre le nom de la phase en petit » | Spec du lot. Valeur au clavier (entier ≥ 1 ; pour une durée, suffixe « j » ou « sem. » pour changer d'unité) [remplace la roue du passage (5C)] ; intitulé « Durée » / « Nb de séances » / « Phase » ; ligne absente en passage manuel ; en transition de phase, nom de la phase de chaque palier (passé/actif : phase de son passage ; suivants : une phase de plus par palier), en petit, non modifiable. Registre : précision à reporter dans le patch D-698 à la prochaine régénération (non appliqué). |
| Recette du 14/12/2026 — niveau du mouvement | A (réconciliation § 6 : « Mouvement : autre niveau de sa famille », éligible) ; demande de Hermann du 14/12/2026 | « Il manque le niveau comme paramètre de palier à sélectionner » | Spec du lot (C46). Valeur stockée : identifiant du Mouvement ; aucune migration. |
| Recette du 14/12/2026 — valeurs des paliers au clavier | B (demande explicite de Hermann) | Hermann, 14/12/2026 : « Utiliser le clavier plutôt que les modales pour la modification des valeurs de palier » | Spec du lot (cette ligne). Remplace, pour les valeurs des paliers, la roue native en popover de 5C (C52 : « Toucher une valeur ouvre la roue native (REWORK06) »). Le clavier iOS est lui aussi une primitive native ; la décision explicite de Hermann vaut autorisation (REWORK06 § 4). La roue reste pour « Passage après », non visé. |
| Recette du 14/12/2026 — frise au jour d'un programme de moins de 6 semaines | B (demande explicite de Hermann) | Hermann, 14/12/2026 : « Écran créer un programme, but Plan : lorsque le nombre de semaines inférieur à 6, élargir les colonnes pour prendre toute la largeur. » | Registre, D-672 (« Fenêtre : frise au jour, 6 semaines ») : précision datée ajoutée dans le patch `registre-D-698-paliers.patch` (préparé, vérifié, non appliqué). |
| Recette du 14/12/2026 — feuille « Paliers » | B (demande explicite de Hermann) | Hermann, 14/12/2026 : « les paliers et la références sont alignés à droite quelque soit le nombre de paliers » ; « les lignes du nom des exercices ne sont pas bornées par les colonnes de palier » ; « 3 paliers + la référence présentés simultanément au maximum, au delà le tableau déroule, élargir de les colonnes de chaque palier en considérant ce nombre » ; « la colonne de référence en gris » ; « la photo n'apparaît pas sur le gabarit photo » ; « la colonne de référence est figée lors du défilement » ; « lorsqu'on change une valeur, toutes les valeurs à sa droite changent » ; « la ligne du passage au palier suivant doit être posée juste au dessus de la ligne de ses valeurs » | Spec du lot (cette ligne). Propagation à droite : règle fonctionnelle, ajoutée à D-698 (patch du registre préparé, vérifié, non appliqué). Le reste relève du rendu (Figma PROG 14 non modifié : lecture seule). |
| 5D — points d'entrée (planification, carte de routine, Journal, Agenda) | A (C pour C59, C60, C62) | Plan détaillé § 4 ; recette du 13/12/2026 (carte de routine) | Aucun ; textes ajoutés (fr, en). |
| 5C — matrice et paramètres suivis | A (C pour C51, C54, C55) | CE-PROG-04 ; Figma PROG 14, 14b ; réconciliation § 2.2, § 2.4 ; Q5-5, Q5-6 | Aucun ; textes « Paliers » (fr, en) ajoutés. Feuille sans point d'entrée avant 5D. |
| 5B — palier appliqué au lancement | A | Réconciliation § 2.3, § 2.6 ; D-666 ; D-536 ; Q5-2 A ; Q5-4 (Hermann, 14/12/2026) ; A-P3 (rendu C35) | Aucun ; textes « Palier incomplet » / « Lancer sans ce paramètre » ajoutés (fr, en). Comportement visible : seulement pour une routine qui a des paliers (aucune ne peut encore en recevoir avant 5C). |
| 5A — moteur des paliers (dérivation, consolidation, données) | A | Réconciliation § 2.1 à § 2.7, D-668, D-669 A04 A09 A10, D-671 A-P2, D-674, Q5-3 ; Q5-5, Q5-6, Q5-7 (Hermann, 14/12/2026, ci-dessus) | Aucun modifié ; report de Q5-4 à Q5-7 au registre (chapitre 07) à préparer en 5E (documentation non fusionnée : patch préparé, non appliqué). Comportement visible inchangé à ce stade (aucun écran). |

## À CLARIFIER

- C40, C41 (à confirmer à l'essai).
