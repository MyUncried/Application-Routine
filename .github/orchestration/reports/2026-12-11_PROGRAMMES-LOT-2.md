# 2026-12-11 — PROGRAMMES-LOT-2 — Bornage strict des routines (D-635)

## Mission

- **Identifiant** : PROGRAMMES-LOT-2.
- **Objectif** : développer le lot 2 du plan directeur des programmes (bornage strict D-635, D-669 A11), selon la méthodologie BMAD. Instruction de Hermann du 11/12/2026 : « Testé, ok. Passe au lot 2 ».
- **Branche** : `programmes/lot-2-bornage-20261211`, worktree `C:\Dev\kodjo-programmes-lot2`.
- **Commit de départ** : `86f2b9aa9`, tête de la branche de recette du lot 1 `recette/programmes-lot-1-20261211` (Formats 46 à 49, puis lot 1 en 50 ; arbitrage M-1).
- **Spec du lot** : `_bmad-output/programmes-lot-2/spec-programmes-lot-2.md`.

## Périmètre

- **Demandé** : lot 2 du plan directeur (PR #475, `ee597b0c3`) : bornage strict sur l'écran actuel, dialogue « Ajuster les dates » / « Annuler », bornes liées, dates bornées, programme raccourci, routines qui débordent déjà. Critères : B01 à B13, B17 à B21, B24 et A-E3.
- **Traité** :
  - **Rattachement** : B01 à B05, B08, B21.
  - **Bornes liées** : B09, B12, B19 (prolongation par repos inséré : même chemin que B12, sans écran de repos avant le lot 3).
  - **Programme raccourci** : B10, B11 (O1).
  - **Planification** : dates bornées depuis le Journal (B13, O2).
  - **Passé** : protection du passé (B17, B18).
  - **Données existantes** : routines qui débordent déjà (A-E3).
  - **Détachement** : B24 traité comme interprétation (voir plus bas).
- **Hors périmètre** :
  - B14 à B16, B22, B23 (lot 2b) ;
  - B20 et la partie « paliers » de B24 (lot 5) ;
  - écran plein écran (lot 3).

## Constats

- La liaison d'une borne est définie par D-635 comme l'égalité avec la borne du programme. Elle se calcule à l'enregistrement, sans nouvelle colonne ni migration, alors que le plan prévoyait « un indicateur par borne » (choix technique, classe D). Conséquence : aucune migration 051.
- Avant ce lot, la coche du programme ne comptait que les créneaux entre la nouvelle et l'ancienne fin (D-543). Un début retardé (B10) et les routines qui débordaient déjà (A-E3) n'étaient pas traités.
- `updateProgram` (enregistrement préalable à « + Planifier » et « Rattacher ») passe par la même transaction. Pour ne rien supprimer sans confirmation, `commitEdit` reçoit un indicateur explicite `adjust`, vrai seulement après la confirmation à l'écran.

## Modifications

| Fichier | Changement |
|---|---|
| `src/features/planning/PlanningService.ts` | `followedProgramPeriod`, `followedRoutines`, `followProgramPeriod` (bornes liées) ; décompte `before` (B04) ; `draftPeriodCounts` |
| `src/features/programs/ProgramService.ts` | `ProgramEdit` : `attach: string[]`, `adjust` (remplace `removeOutside` et `shorten`) ; `commitEdit` suit les bornes liées puis ajuste ; `periodAdjustment` remplace `shortenedSlotCount`, `removeShortenedSlots`, `applyRoutineChanges` |
| `src/features/programs/OutsidePeriodDialog.tsx` | « Ajuster les dates » / « Annuler », nombres séparés (B04) ; `NoSessionInPeriodDialog` (B21) |
| `src/features/programs/ProgramAttachSheet.tsx`, `programSheetRelay.ts` | nouveau dialogue ; B21 : planification bornée, puis rattachement dans la modale |
| `src/features/programs/ProgramSheetScreen.tsx` | confirmation : période raccourcie (« N créneaux seront supprimés ») ou débordement existant (« Ajuster les dates ») |
| `src/features/planning/PlanningScreen.tsx` | dates bornées en modification (O2) ; « Ajuster les dates » ; B21 ; planification bornée ouverte depuis « Rattacher » |
| `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts` | `outsideAdjust`, `outsideSides`, `noneTitle`, `noneEdit` ; `outsideKeep` et `outsideDelete` retirés |
| Tests | nouveau `programLot2.bornage.test.ts` (11) ; ajouts dans `ProgramAttachSheet.test.tsx` (+2), `ProgramScreens.test.tsx` (+1), `PlanningScreen.integration.test.tsx` (+1) ; tests D-566 « Garder » / « Supprimer » réécrits pour D-635 (deux tests d'intégration, p4-rattacher, `programMembership.lot4`, `ProgramService`, `programLot1.persistence`) |
| `_bmad-output/programmes-lot-2/spec-programmes-lot-2.md` | spec du lot |

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- ESLint sur les fichiers modifiés : 0 erreur, 0 avertissement (3 avertissements corrigés : deux imports inutilisés et une dépendance de hook).
- Suites ciblées `src/features/programs`, `src/features/planning`, `src/domain/programs`, `src/domain/planning` : 41 suites, 424 tests réussis, 1 ignoré (préexistant), 0 échec.
- Suite complète par morceaux (`-w 2`), comparée à la branche de recette du lot 1 (`86f2b9aa9`) :

| Morceau | Lot 2 | Recette du lot 1 |
|---|---|---|
| `src/shared`, `src/infrastructure`, `src/domain`, `app` | 3754 réussis, 15 échecs dans 5 suites | 3754 réussis, 15 échecs (mêmes suites) |
| `src/features` hors séances, programmes et planification | 1659 réussis, 0 échec | — (morceau découpé autrement) |
| `src/features/sessions` | 2180 réussis, 21 échecs dans 11 suites | 2178 réussis, 20 échecs |

- Toutes les suites en échec échouent aussi sans le lot 2 : mfnPersistence.a12, mfnServices.a13, SqliteSessionRepository, formatsWindowRoute, pre4Story11Controls, CatalogueLifecycle.e7, CompositionMovementFlow, CompositionScreen.r7, CompositionScreen, CompositionScreen.recette1 (instable), ExerciseRecovery, ExerciseScreen, compositionDeletion, compositionRail, movementPhaseDurations.a2b. Le lot 2 ne modifie aucun de ces domaines.
- Écart d'un test sur les séances : `CompositionScreen.mouvementsFormats0612` (« For time — pause entre les séries par tour, D-681 ») échoue à l'identique, 1 test sur 51, sur la branche de recette du lot 1 relancée le 11/12. Il est préexistant, venu de la branche Formats, et absent de la liste du rapport du lot 1. Ce n'est pas une régression du lot 2.
- Aucune recette iPhone n'a encore été faite pour ce lot.

## Hypothèses non démontrées

- Rendu et lisibilité sur iPhone des nouveaux dialogues : longueur de « Ajuster les dates » dans un bouton de 147 points, et seconde ligne « 1 avant le début, 2 après la fin ».
- Comportement de la roulette native de dates quand la valeur courante dépasse le maximum (routine qui déborde déjà, ouverte depuis le Journal) : non vérifiable en Jest.
- Migration 050 sur une base réelle remplie : toujours non démontrée, car la base de Routine Dev était vide. À vérifier au prochain test iPhone si une base remplie est disponible.

## Éléments non corrigés ou hors périmètre

- Interprétations à confirmer par Hermann (spec, « Interprétations à confirmer en recette ») :
  - B24 : la coche tient lieu de confirmation du détachement ;
  - B12 : aucun signalement de date propre ;
  - B21 : une routine à la fois ;
  - « Modifier les dates » affiché en rouge ;
  - B10 : règle D-567 pour le début.
- La documentation du bornage et D-635 indiquent « conception cible, non implémentée ». L'annotation « implémenté au lot 2 » est préparée et non appliquée (pas de fusion des branches de documentation).
- `ProgramService.calendarFor` (point latent du lot 1, motif de repos en inséré) : sans objet tant qu'aucun écran ne modifie les repos (lot 3).

## Vérifications à faire sur appareil réel (Routine Dev)

Cahier de recette interactif (même format que la recette Programmes : verdicts OK / KO / Sans objet, notes, pièces jointes, réponses enregistrées) : https://claude.ai/artifact/2pp3UvcWrXCAqFgS21Y6JT — 12 points : les 7 vérifications ci-dessous, les 3 questions, plus le lancement (n° 1) et l’avancée du début (n° 8, B09).

1. Rattacher une routine qui déborde après la fin : « N créneaux sont en dehors de la période de ce programme », puis « Ajuster les dates ». La fin de la routine devient celle du programme et la snackbar affiche le nombre retiré.
2. Rattacher une routine qui déborde des deux côtés : deux nombres séparés.
3. Rattacher une routine dont aucune séance ne tombe dans la période : « Modifier les dates » ouvre la planification bornée. Après l'enregistrement, la routine apparaît dans le programme ; la coche l'enregistre.
4. Modifier depuis le Journal une routine d'un programme : les calendriers « Début le » et « jusqu'au » s'arrêtent à la fin du programme.
5. Allonger la fin du programme : une routine qui finissait à la fin du programme est prolongée, une routine qui finissait avant ne bouge pas.
6. Raccourcir le programme (début retardé ou fin avancée) : « N créneaux seront supprimés » ; « Annuler » ne change rien.
7. Routine rattachée avant le lot 2 qui déborde déjà (s'il en reste une) : la coche du programme, sans autre changement, propose « Ajuster les dates » / « Annuler ».

À trancher pendant la recette :
- détachement : le glisser à gauche, puis la coche, suffit-il comme confirmation (B24) ?
- « Modifier les dates » en rouge : acceptable ?
- lisibilité de « Ajuster les dates » dans le bouton et de la ligne « X avant le début, Y après la fin ».

Installation : Routine Dev, Metro du lot 2 en réseau local (`http://192.168.0.16:8082`), base en version 50, aucune migration dans ce lot. Le tunnel `exp.direct` livrait l'application à l'ordinateur mais pas à l'iPhone.

## Constat de recette du 11/12 au soir — « Maximum update depth exceeded » (Composition)

- Erreur console React levée depuis `onLayout` de `useMeasuredFrame` (`src/features/sessions/CompositionScreen.tsx:9069-9080`), voie `startTransition`. Contexte donné : 5 mouvements et 3 séances créés.
- Hors lot 2 : la branche du lot 2 ne modifie aucun fichier de `src/features/sessions` depuis la base de recette `86f2b9aa9` (vérifié : diff vide). Le code vient de la chaîne Formats (PR #473), dont la tête `95d9e7f89` n’a pas de correction plus récente de ce fichier.
- Antécédent : même erreur le 01/11/2026 (onLayout du Cycle, non systématique) ; atténuation en place (tolérance de 0,5, mesures au repos en transition). Elle ne suffit pas ici : une mesure oscille encore entre deux valeurs écartées de plus de 0,5.
- Attribution : indéterminée tant que l’écran et le geste ne sont pas connus (candidats : `useReportedBox` des exercices, cartes de format, Circuit, Cycle). Aucune correction faite ; question posée à Hermann sur l’écran, le geste et la suite (écran rouge ou simple bandeau).

- Suite : Hermann, 11/12 : « Ne t'en occupe pas. » Rien n'est fait sur ce point dans le lot 2.

## Corrections après la recette du 11/12/2026

Résultats du cahier interactif : 7 OK, 1 sans objet (l2-ancienne), 5 KO. Le détail et les notes de Hermann sont dans la spec BMAD du lot, § « Recette du 11/12/2026 ».

- **Snackbar retirée** (note sur l2-deborde-fin) : plus de message du nombre de créneaux supprimés après une confirmation qui l'affiche déjà (`ProgramSheetScreen.tsx` commit, `PlanningScreen.tsx` `afterSave`). Classe B.
- **B21, dates proposées** (l2-aucune) : `reframedInWindow` (`programWindow.ts`) à l'ouverture depuis « Rattacher » et pour « Modifier les dates » du Journal. Début : celui du programme, ou le lendemain si le programme a commencé ; fin : celle du programme. Avant : `withinWindow` ramenait début et fin à la fin du programme pour une routine postérieure. Classe B.
- **B24, confirmation du retrait** (l2-q-detacher) : fenêtre « Retirer « nom » du programme ? » avant le retrait différé. Classe A (matrice B24).
- **Bouton bleu** (l2-q-rouge) : `DecisionDialog` reçoit `confirmTone` (`"primary"` : fond `colors.primary`) ; défaut inchangé (rouge) pour tous les autres appelants. Classe B.
- [**Non corrigé, à clarifier** (l2-allonger, l2-raccourcir) — tranché le 12/12, Hermann : « Cela me va ».] Commit suivant : la liste du programme montre les routines bornes liées suivies dès le changement de période ; un raccourcissement ouvre « N créneaux seront supprimés » à la fermeture du calendrier ou de la roulette (« Annuler » rend la période acceptée, « Confirmer » l'accepte) ; la coche ne redemande pas. Rien n'est écrit avant la coche. Tests : `ProgramScreens.test.tsx` (D-543 réécrit, nouveau test l2-allonger) ; `jest -w 2 src/features/programs src/features/planning` : 340 réussis, 1 ignoré ; tsc et eslint propres. Classe B.

Tests :
- `npx tsc --noEmit` : propre ; `eslint` sur les fichiers touchés : propre.
- `jest -w 2 src/features/programs src/features/planning` : 34 suites, 339 réussis, 1 ignoré.
- Autres utilisateurs de `DecisionDialog` (`EditorAccessibility.story46`, `DecisionDialog.confirmAfterDismiss`, `ExerciseExitConfirmModal`) : 26 réussis.
- Ajouts : `programPresentation.test.ts` (B21, trois cas de `reframedInWindow`), `ProgramAttachSheet.test.tsx` (bouton bleu), `ProgramScreens.test.tsx` (confirmation du retrait, « Annuler » puis « Retirer ») ; deux attentes de snackbar de `PlanningScreen.integration.test.tsx` passées à `null`.

À vérifier sur iPhone : l2-aucune (dates à l'ouverture), l2-q-rouge (bleu), l2-q-detacher (fenêtre), l2-deborde-fin et l2-raccourcir (plus de snackbar).

Seconde recette (12/12/2026, versions 2 du cahier) : un seul commentaire de Hermann, « retirer le sous-titre "la routine et ses créneaux..." » ; la fenêtre de « Retirer » n'a plus de message. Puis : « Planifier une séance, programme affecté, créneau en dehors de la période du programme : le bouton du message "Ajuster les dates" doit être en bleu. » — `OutsidePeriodDialog` reçoit `confirmTone`, `"primary"` dans `PlanningScreen` seulement (rattachement et modale du programme inchangés, en rouge). Classe B. Tests : tsc et eslint propres ; `jest -w 2 src/features/programs src/features/planning` : 340 réussis, 1 ignoré (`ProgramScreens.test.tsx` et `PlanningScreen.integration.test.tsx` adaptés).

## Fichiers modifiés, commit, état Git

- **Code, tests et spec** : commit `e598d8fa1`.
- **Rapport** : commit documentaire suivant, rattaché à `e598d8fa1`.
- **Branche** : `programmes/lot-2-bornage-20261211`, poussée sur `origin`. Aucune PR, aucune fusion dans `main`, aucune fusion de branche de documentation.
- **Worktree** : `C:\Dev\kodjo-programmes-lot2` ; `node_modules` en jonction vers `C:\Dev\kodjo-programmes-lot1\node_modules` (non suivi).
- **Metro de recette** (port 8082) : il sert toujours la branche de recette du lot 1. Le lot 2 n'est pas installé sur l'iPhone.
