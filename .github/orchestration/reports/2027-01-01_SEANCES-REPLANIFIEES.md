# 2027-01-01 — SEANCES-REPLANIFIEES

## Identifiant et objectif

Séances manquées replanifiées (demande de Hermann du 01/01/2027, D-721, DSF § 5 ; Figma « P-Planifier une séance — Séances replanifiées (proposition) », nœud `16499:31412`). Classe B. Texte exact de la demande : `_bmad-output/SEANCES-REPLANIFIEES/spec.md`.

## Branche et commit de départ

`integration/fortime-programmes-20261211`, départ `877323a92`.

## Périmètre demandé / traité

1. « Replanifier » : aujourd'hui sélectionné ; calendrier de la ligne Début ouvert sur le mois du créneau manqué, date marquée en rouge — traité (`MarkedDateCalendar`, `UICalendarView` du module local `kodjo-calendar`).
2. Carte Séances manquées : « Replanifiée · jeu. 7 janv. », sans « Ignorer », « Modifier » ; plus de doublon ; séance replanifiée à son tour manquée : ligne en retard, « Replanifier » modifie la même séance — traité (`programDashboard.ts`, `ProgramDashboardScreen.tsx`).
3. « Modifier » → Planifier de la routine d'origine, cadre « Séances replanifiées » (ligne « Remplace le … », date et heure bleues touchables, calendrier et roulette dans la ligne, balayage gauche = suppression) — traité (`ReplannedSessionsSection.tsx`, `PlanningService.pendingReplacements` / `moveReplacement`).
4. Vue Routines : plus de carte pour les routines `replacesSlot` — traité (`JournalScreen.tsx`).

## Constats

- Le calendrier de la ligne Début (`DatePicker` SwiftUI) ne permet ni d'ouvrir un autre mois que celui de la sélection, ni de marquer une date. Le module natif local `modules/kodjo-calendar` (`UICalendarView`, D-563, resté compilé mais inutilisé depuis le 23/11/2026) porte déjà `visibleDate` ; propriétés `markedDate`, `markedColor`, `minimumDate` ajoutées en Swift. Pas de réimplémentation : primitive native conservée.
- Balayage : rangée partagée `SwipeActionsRow` (geste natif, règle unique du glisser-pour-options), déjà utilisée dans la feuille du programme.

## Preuves et tests

- `npx tsc --noEmit` : OK.
- `npx eslint` sur les fichiers modifiés : aucune erreur nouvelle (2 erreurs préexistantes dans `PlanningWheelPopover.tsx`, non touché).
- Jest ciblé (`--maxWorkers=2`) : `seancesReplanifiees.d721` (2), `MarkedDateCalendar` (2), `ProgramDashboardScreen` (+2), `PlanningScreen.integration` (+2), `JournalScreen.integration` (+1) — verts.
- Jest complet (`--maxWorkers=2`) : voir « Résultat de la suite complète » ci-dessous.

## Hypothèses non démontrées

- Rendu et geste sur iPhone (aucun contrôle de rendu demandé).
- L'application installée contient le module `KodjoCalendar` (compilé depuis le 23/11/2026) : le mois d'ouverture fonctionne sans nouvelle compilation ; la marque rouge et la borne basse native demandent une nouvelle compilation de l'application.

## Modifications réalisées

Voir la liste des fichiers. Choix techniques : changements de la séance replanifiée enregistrés aussitôt (routine distincte, fenêtre d'origine parfois en consultation seule) ; « Replanifier » d'une séance replanifiée à son tour manquée ouvre la même fenêtre que « Modifier ».

## Non corrigé / hors périmètre

- Figma ne montre pas l'action révélée par le balayage : « Supprimer » rouge (`colors.danger`), patron des autres rangées glissées.
- Synchronisation documentaire : classe B ; DSF § 5 et registre D-721 déjà mis à jour par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (`5b46c2111`, `c914c666d`), non fusionnée ici — rien à préparer.

## Vérifications restant à faire sur iPhone

Replanifier une manquée → calendrier de Début ouvert sur le mois du créneau, date en rouge (après nouvelle compilation), aujourd'hui sélectionné ; statut « Replanifiée » et « Modifier » ; changer la date et l'heure depuis la fenêtre de la routine ; balayer la ligne et supprimer → la manquée revient ; vue Routines sans carte pour la séance replanifiée.

## Fichiers modifiés

- `modules/kodjo-calendar/ios/KodjoCalendarModule.swift`
- `src/features/planning/MarkedDateCalendar.tsx` (nouveau), `ReplannedSessionsSection.tsx` (nouveau), `PlanningScreen.tsx`, `PlanningService.ts`, `JournalScreen.tsx`
- `src/features/programs/programDashboard.ts`, `ProgramDashboardScreen.tsx`, `programPresentation.ts`
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts`, `frPrograms.ts`, `enPrograms.ts`
- Tests : `src/features/planning/__tests__/seancesReplanifiees.d721.test.ts` (nouveau), `MarkedDateCalendar.test.tsx` (nouveau), `PlanningScreen.integration.test.tsx`, `JournalScreen.integration.test.tsx`, `src/features/programs/__tests__/ProgramDashboardScreen.test.tsx`
- `_bmad-output/SEANCES-REPLANIFIEES/spec.md` (nouveau), ce rapport

## Résultat de la suite complète

Suite complète (`--maxWorkers=2`) : 776 suites vertes, 14 en échec au premier passage. Deux causées par la livraison et corrigées : `programDashboard.test.ts` (nouveau champ `replacement` attendu) et `planningAffichageImmediat` (le cadre relisait les routines à l'ouverture : lecture désormais prise dans les lectures gardées de l'état actif / terminé). Relancées vertes. Les 12 autres sont les échecs connus préexistants (`hardcodedUserText`, `ProgramCreationAbandon.integration`, `legacyModeConfinement`, `migration041.hiit`, `CatalogueLifecycle.e7`, `CatalogueScreen.cat1`, `pre4Story11Controls`, `tokensSpecification`, `visualAssets`, `movementCatalogueView.d722`, `ExecutionParametersSheet`) et `CalendarWeekScreen.integration`, instable : il échoue aussi sur le commit de départ `877323a92` (vérifié dans un worktree temporaire, retiré).

## Commit final et état Git

Commit de livraison contenant ce rapport ; hash et état Git communiqués dans le compte rendu.
