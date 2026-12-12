# Programmes, lot 2 — bornage strict des routines (spec du lot)

Ouvert le 11/12/2026 sur instruction de Hermann (« Testé, ok. Passe au lot 2 »), après le test du lot 1 sur iPhone (Routine Dev).

- **Branche** : `programmes/lot-2-bornage-20261211`, créée depuis la branche de recette du lot 1 `recette/programmes-lot-1-20261211` = `86f2b9aa9` (chaîne Formats 46 à 49, puis lot 1 en 50 ; arbitrage M-1). Aucune fusion dans `main`.
- **Plan directeur approuvé** : PR #475, commit `ee597b0c3`, § « Lot 2 — Bornage strict des routines (D-635, D-669 A11) », matrice de couverture « C13, B01–B13, B17–B21, B24 » et « A-E3 ».
- **Sources normatives** : registre D-635 et D-669 A11 (O1, O2, O3, O6), présents sur la branche ; `docs/KODJO-Programme-bornage-routines-2026-12-10.md` (matrice B01 à B24). La ligne A-E3 du § 1 (« Routines qui débordent déjà ») n'existe que sur la branche du plan (`plan/programmes-paliers-20261210-v2`, blob `651b90554`) ; elle est recopiée ici : « La mise à jour ne les modifie pas. Le dialogue « Ajuster les dates » / « Annuler » s'affiche à leur prochaine modification ou à celle du programme. Aucune seconde routine n'est créée. » (A-E3, Hermann, 10/12/2026 : « Pour le reste, c'est validé » ; « D635 est juste »).

## Objectif du lot

Appliquer D-635 sur les écrans actuels. Une routine rattachée à un programme ne garde plus de créneau à venir hors de la période du programme, et ses bornes égales à celles du programme le suivent.

Hors du lot :
- recouvrements et collisions (B14 à B16, B22, B23 ; lot 2b) ;
- écran plein écran (lot 3) ;
- paliers (B20, partie « paliers » de B24 ; lot 5).

## Choix techniques retenus (classe D)

- **Bornes liées sans nouvelle donnée.** D-635 définit la liaison par l'égalité : « une borne de routine égale à celle du programme en dépend ». La liaison se calcule donc à l'enregistrement du programme, en comparant les bornes de la routine à la période enregistrée avant la modification. Il n'y a ni colonne ni migration. Le plan prévoyait « un indicateur par borne » ; ce choix est une décision d'implémentation. Un détachement (B24) ne laisse aucune trace de liaison : les bornes deviennent des dates propres d'elles-mêmes.
- **Extension** (`followedProgramPeriod`, `PlanningService`) :
  - fin liée et fin du programme retardée : « jusqu'au » la nouvelle fin. Une routine « pendant N » dont la dernière date est la fin du programme est liée : elle devient « jusqu'au ».
  - début lié et début du programme avancé : nouveau début, jamais avant aujourd'hui, pour ne créer aucune occurrence passée. Le jour retenu est le premier qui laisse les occurrences existantes identiques, ce qui conserve le rythme « toutes les N ».
- **Rétrécissement** : réutilisation de `removeOutsidePeriod` / `withinProgramDates` (D-567). Les bornes sont ramenées à la période et les créneaux à venir hors période sont retirés. Le passé et les occurrences commencées restent intacts.
- **Écriture** : dans la transaction d'édition du lot 1 (`commitEdit`). Ordre : programme, détachements, rattachements, bornes liées, puis ajustement. `adjust` vaut `true` seulement après la confirmation affichée à l'écran. Les enregistrements sans confirmation (`createProgram`, `updateProgram` avant « + Planifier » ou « Rattacher ») suivent les bornes liées sans rien retirer.
- **Décompte de la confirmation** (`ProgramService.periodAdjustment`) : bornes liées suivies en mémoire, puis comptage des créneaux à venir hors de la nouvelle période. Une routine rattachée dans la modale n'est recomptée que si la période a changé depuis son « Ajuster les dates ».
- **B04** : `periodSlotCountsFor` compte aussi à part les créneaux à venir avant le début (`before`).

## Stories

### S1 — Rattachement : « Ajuster les dates » / « Annuler » (B01 à B05, B08, B21, O6)

Fichiers : `OutsidePeriodDialog.tsx`, `ProgramAttachSheet.tsx`, `programSheetRelay.ts`, `frPrograms.ts`, `enPrograms.ts`.

- Une routine qui déborde affiche « N créneaux sont en dehors de la période de ce programme », puis « Ajuster les dates » / « Annuler ». Si elle déborde des deux côtés, les deux nombres sont donnés séparément (« 1 avant le début, 2 après la fin »).
- « Les garder dans le calendrier » et « Les supprimer » sont retirés (D-566, D-587 remplacés pour la cible).
- B21 : « Aucune séance de cette routine ne tombe dans le programme », « Modifier les dates » / « Annuler ». « Modifier les dates » ouvre la planification de la routine, dates ramenées et bornées par la période. L'enregistrement la rend à la modale du programme (rattachement écrit à la coche, p4-croix).

### S2 — Planification depuis le Journal (O2, B13, A-E3, B21)

Fichier : `PlanningScreen.tsx`.

- En modification, les dates sont bornées par la période du programme de la routine, ou du programme choisi dans la modale. C'est la même règle qu'à la création ; la recette du 23/11 (d4) est remplacée.
- Une routine qui déborde déjà (A-E3), ou un programme choisi pour une routine qui déborde, déclenche « Ajuster les dates » / « Annuler ».
- Programme choisi alors qu'aucune séance ne tombe dans sa période (B21) : « Modifier les dates » ramène le brouillon dans la période, et l'écran reste ouvert.

### S3 — Programme modifié (B09 à B12, B17 à B19, O1, A-E3)

Fichiers : `ProgramService.ts`, `ProgramSheetScreen.tsx`, `PlanningService.ts`.

- Période raccourcie (début retardé ou fin avancée) : « N créneaux seront supprimés », « Confirmer » / « Annuler » (D-543 étendu au début, O1).
- Aucun raccourcissement mais des créneaux déjà hors période (A-E3) : « Ajuster les dates » / « Annuler ».
- Période étendue : les bornes liées suivent, sans question (B09, B12, B19). Les rappels sont rafraîchis après l'écriture (lot 1).

## Interprétations à confirmer en recette (non bloquantes)

- [**B24, « Confirmation » du détachement** : le retrait d'une routine (glisser à gauche) reste différé dans la modale et n'est écrit qu'à la coche ; la croix annule tout (p4-croix). La coche tient lieu de confirmation, et aucune fenêtre supplémentaire n'est ajoutée. À confirmer par Hermann. — Tranché le 11/12/2026 : voir « Recette du 11/12/2026 ».]
- **B12, « incohérences des dates propres signalées »** : avec le bornage strict, une date propre reste dans la période, donc aucune incohérence ne peut naître d'une extension. Les routines qui débordaient déjà sont traitées par A-E3. Aucun signalement supplémentaire.
- **B21 avec plusieurs routines choisies** : une routine sans séance à la fois. Les autres routines choisies restent à choisir de nouveau.
- [**Bouton « Modifier les dates »** : il garde le rouge de l'action principale des confirmations des programmes, car la fenêtre partagée n'a pas d'action principale neutre. — Tranché le 11/12/2026 : bleu, voir « Recette du 11/12/2026 ».]
- **B10, début retardé** : la règle D-567 s'applique. Le début de la routine est ramené au nouveau début s'il n'y a pas de séance réalisée avant. Les créneaux passés non réalisés d'avant ce début ne sont alors plus produits. Une séance réalisée n'est jamais touchée.

## PRESERVE

Catalogue, duplication et suppression des programmes ; rattachement et détachement différés (p4-croix) ; planification depuis un programme (fenêtre bornée existante) ; occurrence de l'Agenda hors période (« Aucun », D-564) ; D-536 (confirmation des créneaux modifiés) ; [snackbar des créneaux supprimés (d3) — remplacée le 11/12/2026, voir ci-dessous] ; lot 1 (calendrier, repos, transaction, empreinte, revalidation du lancement).

## Recette du 11/12/2026 — décisions de Hermann et corrections

Cahier interactif (12 points) : 7 OK, 1 sans objet, 5 KO. Notes de Hermann recopiées textuellement.

| Point | Note de Hermann | Correction | Classe |
|---|---|---|---|
| l2-deborde-fin (OK avec note) | « Il n'est pas nécessaire d'afficher le snackbar avec le nombre de créneaux supprimés, il a déjà été mentionné dans la fenêtre de confirmation. » | Plus de snackbar après « Ajuster les dates » ou « Confirmer » : coche de la modale du programme et planification depuis le Journal. d3 est remplacé dans ces deux cas. | B |
| l2-aucune (B21) | « lorsque la planification s'ouvre, la date de début et la date de fin sont égales à la date de fine du programme. La date de début doit correspondre à la date de début du programme ou au lendemain de la date du jour, et la date de fin à celle de la date de fin du programme. » | `reframedInWindow` : début = début du programme s'il est après aujourd'hui, sinon le lendemain (au plus la fin du programme) ; fin = « jusqu'au » la fin du programme. Appliqué à l'ouverture depuis « Rattacher » et à « Modifier les dates » dans la planification du Journal. [Interprétation : un programme qui commence aujourd'hui donne le lendemain, lecture littérale ; « pendant N » devient « jusqu'au ».] | B |
| l2-q-detacher (B24) | « Il faut une message de confirmation. » | « Retirer » ouvre « Retirer « nom » du programme ? », [message « La routine et ses créneaux restent dans le Journal. » — retiré le 12/12/2026, Hermann : « retirer le sous-titre "la routine et ses créneaux..." »] « Annuler » / « Retirer ». Le retrait reste écrit à la coche (p4-croix). Rejoint la matrice B24 (« Confirmation »). [Interprétation : libellés.] | A |
| Planification (12/12) | « Planifier une séance, programme affecté, créneau en dehors de la période du programme : le bouton du message "Ajuster les dates" doit être en bleu. » | `OutsidePeriodDialog confirmTone="primary"` dans `PlanningScreen` ; rattachement et modale du programme gardent le rouge. | B |
| l2-q-rouge | « Bouton d'action en bleu » | `DecisionDialog` : `confirmTone="primary"` (fond `colors.primary`), utilisé par « Modifier les dates ». | B |
| l2-allonger, l2-raccourcir | « … mais seulement après l'enregistrement du programme. » Proposition du 11/12 : aperçu immédiat de la nouvelle fin des routines dans la liste du programme ; « N créneaux seront supprimés » dès le choix de la date, « Annuler » rend l'ancienne date, la coche enregistre sans redemander. Réponse de Hermann (12/12/2026) : « Cela me va ». | Liste : routines affichées bornes liées suivies (`ProgramService.followedRoutines`). Raccourcissement par rapport à la période acceptée : question à la fermeture du calendrier ou de la roulette ; « Confirmer » l'accepte ; la coche ne redemande pas. Rien n'est écrit avant la coche (p4-croix). [Confirmation à la coche (D-543) — remplacée pour un raccourcissement déjà confirmé ; A-E3 sans raccourcissement reste à la coche.] | B |

Documents : la matrice `docs/KODJO-Programme-bornage-routines-2026-12-10.md` (B21 « dates bornées par le programme », B24 « Confirmation ») n'est pas contredite ; la précision des dates de B21 et la couleur du bouton sont portées ici, à reporter au registre (chapitre 07) lors de l'intégration documentaire, avec B-1, B-2 et M-1. La décision d3 (23/11) n'est pas écrite dans une source normative de cette branche : son remplacement est noté ici.

## Suivi

| Story | État | Tests |
|---|---|---|
| S1 | livrée | `ProgramAttachSheet.test.tsx` (B04, B05, O6, B21), `ProgramScreens.test.tsx` (p4-rattacher), `ProgramService.test.ts` |
| S2 | livrée | `PlanningScreen.integration.test.tsx` (O2/B13/A-E3, B03/B05, B21) |
| S3 | livrée | `programLot2.bornage.test.ts` (11 : B09, B10, B11, B12, B18, B04/B05, A-E3), `ProgramScreens.test.tsx` (D-543, A-E3), `programMembership.lot4.test.ts` |

Détail des tests et de la suite complète : `.github/orchestration/reports/2026-12-11_PROGRAMMES-LOT-2.md`.

**Synchronisation code et documentation**
- **Classe A — conformité.** S1 à S3 appliquent des règles déjà écrites et arbitrées : D-635, D-669 A11 (O1, O2, O6), matrice B01 à B24, A-E3. Aucune spécification n'est modifiée.
- **Préparé, non appliqué.** Le bornage (`docs/KODJO-Programme-bornage-routines-2026-12-10.md`, en-tête « Conception cible, non implémentée ») et D-635 (« comportement implémenté inchangé jusqu'au lot concerné ») devront porter l'annotation datée « implémenté au lot 2 des programmes » lors de l'intégration de la documentation des programmes. La ligne A-E3 n'est pas sur `main`. Il n'y a pas de fusion des branches de documentation.
- **Classe C — interprétations ci-dessus.** Elles ne sont pas promues en règles ; elles sont à confirmer en recette.
- **Classe D.** Bornes liées calculées, `adjust`, `periodAdjustment`, décompte `before`.
