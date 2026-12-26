# 2026-12-26 — D716-ENREGISTREMENT-PROGRAMME

## Mission

Il s'agit de la demande de Hermann du 26/12/2026 « Enregistrement d'un programme : une seule sauvegarde, au niveau le plus haut (D-716) ».

Spécification : registre chapitre 07, D-716, branche `docs/programmes-paliers-reconciliation-20261210`, commit `7c99dddc9`.

- Branche : `feat/d716-enregistrement-programme`. Elle part de `feat/d715-paliers-toute-routine` @ `fd5d8695a`, car les deux missions touchent la ligne Paliers. Worktree `C:\Dev\KODJO-D716`.
- Constat de départ : programme en modification → routine → Paliers. Un palier est modifié et la fenêtre Paliers validée, puis la planification est fermée par la croix. La planification n'est pas enregistrée, mais les paliers le sont.

## Écritures directes trouvées depuis l'écran du programme

| # | Fenêtre | Écriture avant D-716 | Traitement |
|---|---|---|---|
| 1 | Paliers ouverte depuis la planification d'une routine **enregistrée** | `saveMatrix` à la coche des Paliers | **Corrigé.** La coche garde les paliers en attente dans la planification (`setPendingRoutineLevels`). La coche de la planification les écrit ; sa croix les abandonne. C'est déjà ce qui se faisait pour une nouvelle routine (constat h). |
| 2 | Planification d'une routine ouverte depuis le programme | La coche de la planification écrit la routine et ses paliers | **Non différé** jusqu'à « Enregistrer » du programme. L'abandon rétablit déjà routines et paliers (instantanés du 17/12, du 18/12 et du 25/12, « La croix doit tout annuler »). La croix du programme demande maintenant « Enregistrer » ou « Abandonner ». Voir « Écart » ci-dessous. |
| 3 | Paliers ouverte depuis la carte d'une routine de l'écran du programme | `saveMatrix` à la coche des Paliers | Inchangé : la fenêtre ne s'ouvre pas depuis une planification. Ces paliers sont rétablis par « Abandonner » (instantané des paliers). |
| 4 | « + Planifier une séance » dans un nouveau programme | Le programme est enregistré pour pouvoir planifier (p4-croix) | Inchangé. Programme et routines sont supprimés par « Abandonner » (`discardModalWork`). |
| 5 | Carte de période (dates, durée, format), structure (phases, repos), rattacher ou retirer une routine | Aucune : brouillon de l'écran, écrit par « Enregistrer » (`commitEdit`, lot 1 T3) | Conforme (A). |
| 6 | « Terminer la phase » (A07), suppression d'une routine (D-712) | Écriture immédiate, décidée comme telle | PRESERVE. |
| 7 | Accord au suivi de la douleur | Immédiat, valable pour toute l'application | PRESERVE (règle p4-croix). |
| 8 | Vue du plan (jour, semaine, calendrier) | Préférence d'affichage mémorisée | D (technique). |

## Écart à la lettre de CHANGE 1, à arbitrer

Pour une routine d'un programme, la coche de la planification écrit encore la routine et ses paliers. L'écran du programme les rétablit sur « Abandonner ». Le résultat observable est celui de D-716 (recette 1 à 3), mais il ne passe pas par une écriture unique dans la transaction du programme.

Différer toute l'écriture d'une planification jusqu'à `commitEdit` serait une refonte : création ou modification de la routine, collisions, rappels, créneaux exécutés, cycles. Elle dépasse « refactoring hors périmètre (FORBIDDEN) ». Elle n'est pas faite sans accord.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - rendu de la fenêtre Paliers, de la planification et du programme ;
  - « Terminer la phase » (A07) et la suppression d'une routine (D-712) ;
  - règles des paliers et des routines ;
  - Paliers ouverte hors planification, qui enregistre comme avant (test).
- **CHANGE** :
  - `RoutineLevelsSheet.tsx` : coche sans écriture dès que la fenêtre est ouverte depuis la planification ; elle se rouvre sur les paliers en attente ;
  - `PlanningScreen.tsx` : paliers en attente d'une routine enregistrée, affichés dans la ligne Paliers et écrits par la coche (création comme modification). Une coche avec seulement des paliers en attente enregistre.
  - `ProgramSheetScreen.tsx` : la croix avec une modification non enregistrée affiche le dialogue de A07, « Modifications non enregistrées », avec « Enregistrer » (s'il est possible), « Abandonner » et « Retour ».
    - En modification, une modification est toute différence de la coche (`changed`).
    - En création, c'est le travail fait depuis l'ouverture : routine planifiée ou rattachée, routine ou paliers modifiés.
    - Sans modification, la fermeture est directe.
- **FORBIDDEN** : respecté. Aucune règle métier modifiée, aucun refactoring.

## Synchronisation code / documentation

- **Classe B.** La source normative est D-716, `7c99dddc9`, sur la branche de documentation.
- La copie du registre de l'intégration sera alignée à la fusion de cette branche ; rien n'est réécrit ici.
- Formulations remplacées, annotées dans le code et les tests :
  - « Annuler les modifications ? » / « Continuer » ;
  - « routine enregistrée : paliers écrits par l'écran Paliers ».

## Tests

- `RoutineLevelsSheet.test` :
  - D-716 : une routine enregistrée ouverte depuis la planification n'est pas écrite par la coche, et ses paliers restent en attente ;
  - D-716 : ouverte hors planification, la coche enregistre.
- `PlanningScreen.integration.test` :
  - D-716 : la coche de la planification enregistre les paliers en attente sur la routine, hors programme (recette 4) ;
  - D-716 : la croix de la planification abandonne les paliers en attente, sans aucune écriture (recette 1).
- `ProgramScreens.test` :
  - D-716 : croix après une modification du programme puis « Abandonner », rien n'est enregistré ;
  - D-716 : croix puis « Enregistrer », le programme est enregistré ;
  - D-716 : croix sans modification, fermeture directe ;
  - tests du 17/12, du 18/12 et du 25/12 : les paliers et les routines sont rétablis par « Abandonner », avec les libellés mis à jour.
- `ProgramCreationAbandon.integration.test` : la croix après une routine planifiée affiche le dialogue, puis « Abandonner » (5 tests passés).
- `npx tsc --noEmit` : 0 erreur.
- `jest src/features/programs src/features/planning` : 838 tests, 833 passés, 4 en échec, 1 ignoré.
  - 3 échecs dans `ProgramCreationAbandon`, attendus (croix avec dialogue) : tests mis à jour, 5/5 passés.
  - 1 échec antérieur : `ProgramScreens` › « D-703, fin fixe : supprimer une phase… », dépassement de 30 s. Il échoue aussi sans D-716 (branche D-715), hors périmètre.
- Relance ciblée de `ProgramScreens` (D-716, 17/12, 18/12, 23/11 l) : 11 tests passés.

## À vérifier sur iPhone (recette de Hermann)

1. Programme en modification → routine → Paliers : modifier un palier et valider, puis la croix sur la planification. En rouvrant, le palier n'a pas changé.
2. Même séquence, coche de la planification puis « Enregistrer » du programme : le palier est modifié.
3. Même séquence, coche de la planification puis croix du programme : « Enregistrer » ou « Abandonner » est proposé. Avec « Abandonner », rien n'a changé.
4. Routine hors programme : la coche de la planification enregistre, paliers compris.
