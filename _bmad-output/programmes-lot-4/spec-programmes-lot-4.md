# Spec BMAD — Programmes, lot 4 : plan du programme

- **Source** : plan directeur (PR #475, `ee597b0c3`), lot 4 ; décisions D-633 (plan, ligne de titre, frises, calendrier), D-672 (comptage, navigation), AR-2 / AR-3 (séance un jour de repos) ; CE-PROG-02-C (*Programme en cours*, comptage, navigation) ; Figma PROG 19 `14207:25691`, PROG 20 `14227:25776`, PROG 21 `14259:25942` (lus le 12/12/2026, lecture seule).
- **Instruction** : Hermann, 12/12/2026 : « ok, va donc jusqu'au lot 5 » ; « s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ».
- **Branche** : `programmes/lot-4-plan-programme-20261212`, empilée sur le lot 3 (`81ce6a120`).

## Stories

| Story | Contenu | État |
|---|---|---|
| S1 — Moteur pur | `programPlanModel.ts` : jours (repos par version T1, phase, débuts de période, transitions), barres, une marque par séance (états de l'Agenda D-599 via `buildAgendaGroups` ; supprimée en gris hors compteurs ; lancée non terminée « à venir »), séance rendue un jour de repos marquée et comptée (AR-2, AR-3), « prévues » / « réalisées », durées prévue (« ≈ », « ≥ ») et réalisée, couleurs de la frise à la semaine, navigation (vue par défaut, plage initiale, pas, bornes, semaines du mois) | livrée (étape A) |
| S2 — Vue mémorisée | Migration 052 `programs.plan_view` (plan directeur, § Migration, ligne 4) ; écrite aussitôt, hors brouillon, hors empreinte d'édition, sans changer `updated_at` | livrée (étape A) |
| S3 — Trois vues et navigation | Ligne de titre (période ou mois, ‹ ›, contrôle « Vue du plan ») ; frise au jour (6 semaines), frise à la semaine (13 semaines), calendrier (un mois, carte du jour) ; flèches et glissement horizontal ; flèche grisée aux bornes ; pas de pincement | livrée (étape B) |
| S4 — Sélection et cartes | Toucher une barre sélectionne la routine, sa carte s'affiche (PROG 18, reportée du lot 3, C12) ; sélection conservée au changement de vue ou de plage, effacée si l'élément disparaît ; Volume dans la carte de phase (C20 du lot 3) | livrée (étape B) |

## Choix (à présenter à Hermann)

| # | Choix | Raison | Classe |
|---|---|---|---|
| C24 | Les frises comptent leurs semaines depuis le début du programme (repère « 15 sept. », « 22 sept. »), pas depuis le lundi ; la plage à l'ouverture commence à la semaine du programme qui contient aujourd'hui, ramenée pour ne pas dépasser la fin. | Figma PROG 19 et 20 (premier repère = début du programme) ; D-672 : « la plage s'arrête au début et à la fin du programme ». | D |
| C25 | Une séance exécutée est placée à sa date réelle (comme l'Agenda, D-553), bornée au programme. | Même convention que l'Agenda (D-672 : « états de l'Agenda »). | A |
| C26 | Barre d'une routine : de son début à sa fin (« jusqu'au », « pendant N », créneau unique), bornée au programme et étendue aux séances déplacées. | D-633 ne fixe pas l'étendue ; la routine est bornée au programme (D-635). | D |
| C27 | Qualification de la durée prévue : « ≥ » dès qu'une séance a une durée minimale ou inconnue, sinon « ≈ » dès qu'une est estimée (ou bornée par un For time), sinon exacte. | « qualification existante » (D-672) ; une somme hérite de la qualification la plus faible. | D |

| C28 | Durées du plan en minutes (« 40 min », « 1 h 50 », préfixe « ≈ » / « ≥ »), comme Figma PROG 19 à 21 ; l'Agenda garde son format. Volume : « 4 / 6 séances · 50 min / ≈ 1 h 30 » une fois la phase commencée, « 6 séances · ≈ 1 h 30 » avant, « Aucune séance prévue » sans séance. | Figma (texte des maquettes) ; aucun format écrit pour le plan. | C — à confirmer |
| C29 | Carte de routine : section Paliers « Aucun », sans « Modifier › » tant que les paliers n'existent pas (lot 5). Planification : synthèse RM-259 et « Modifier › » vers la planification de la routine. | D-633 (deux sections) ; paliers au lot 5. | D (étape intermédiaire) |
| C30 | La liste des routines (lignes du Journal, « Retirer » au glissement, B24) reste sous le plan : le plan ne propose pas de retrait. | Aucune règle ne place le retrait dans le plan ; ne pas perdre B24. | C — à confirmer |
| C31 | Rendu : repos en colonnes grises par-dessus la grille, sous les barres (sans pointillés de bord de barre) ; deux séances le même jour côte à côte ; hachures du calendrier dessinées en traits fins. | Approximation du rendu de PROG 19 et 21, à valider visuellement. | D |
| C32 | Nouveau programme : la vue choisie n'est pas mémorisée avant le premier enregistrement (vue par défaut à la réouverture). | Pas de programme où l'écrire ; hors brouillon (D-672). | D |
| C33 | Une phase ou une routine sélectionnée remplace l'autre (une seule carte). | D-633 : « toucher sélectionne ; carte sous le plan ». | A |

## Synchronisation code / documentation

- S1 à S4 : classe **A** (D-672, D-633, AR-2, AR-3 ; plan directeur, migration du lot 4). Aucun document à modifier.
- C24 à C33 : classe **A/C/D** selon le tableau, consignés ici ; aucun document normatif modifié.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : écran du programme du lot 3 (gabarit, zone de contexte, phrase, phases, dialogues) ; Plan général (CE-UI-16) et Agenda inchangés (le calendrier du programme n'est pas le Plan général) ; migrations 001 à 051.
- CHANGE : `programs` + `plan_view` ; écran du programme : plan et sélection de routine.
- FORBIDDEN : pincement ; vue mémorisée dans le brouillon ; modification d'une occurrence ou d'une exécution par le plan.
