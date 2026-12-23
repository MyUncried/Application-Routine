# Rapport de mission — PROGRAMMES-CARTE-ROUTINE-COPIE-D695-D696

- **Objectif** : développer le KO n° 31 du cahier « Recette Programmes lot 2 » (`d694-carte-geste`) : carte de routine (D-695), copie d'un programme (D-696), fenêtre de fin d'un programme, avec la correction de Hermann (« Terminer » au lieu de « Supprimer »).
- **Dépôt / branche** : `C:\Dev\kodjo-programmes-lot2`, `programmes/vues-descriptives-20261213`.
- **Commit de départ** : `3c84a8151` (D-694).
- **Méthode** : BMAD, spec du lot `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md` (section « Recette n° 31 »).

## Périmètre demandé

Commentaire KO du point 31 (texte intégral dans le cahier) : carte de la vue Routines, copie d'un programme, fenêtre de suppression devenue fenêtre de fin, tests. Le cahier comptait aussi un second KO, `d694-texte-blanc` : selon Hermann, il ne demande pas de correction (« le texte noir se lit bien »). Il est passé en OK dans le cahier.

## Périmètre traité

Tout le périmètre demandé, sauf le stockage relatif des dates (D-696). La consigne était de proposer la migration avant de coder : elle est proposée, pas développée (voir la spec). Les paliers ne sont pas applicables : il n'existe pas de modèle de paliers dans le code.

## Constats

- Les routines enregistrent des dates absolues. La copie décale ces dates de l'écart entre les deux débuts. Le changement de date de début d'un programme garde le comportement du lot 2.
- D-695 « Même nom » contredit l'unicité des noms D-580 (ancien « D-563 nom »). Le code suit D-695 : contrôle retiré.
- Sur la branche de documentation, le registre n'annote pas D-580 comme remplacée. Un patch est préparé mais pas appliqué.

## Modifications

- **Carte de routine et Journal** : `JournalRoutineCard.tsx` (variante complète), `journal.ts` (colonne de dates, répétition, exercices, pastille du programme, avancement, tri), `JournalScreen.tsx`, `PlanningService.ts` (`journalData` avec les exécutions ; unicité des noms retirée), `PlanningScreen.tsx` (plus de « (2) » ni de « nom déjà utilisé »), `Routine.ts`.
- **Copie** : `src/domain/programs/programCopy.ts` (calcul pur), `ProgramService.duplicateProgram` (une transaction), `ProgramCopySheet.tsx` (feuille PROG 7d), `CatalogueScreen.tsx`. L'ancien chemin `duplicateOf` est retiré de `ProgramSheetScreen.tsx`, `app/program-sheet.tsx` et `Program.ts`.
- **Terminer** : `ProgramCatalogue.tsx` (action « Terminer », fenêtre), `DecisionDialog.tsx` (variante `closeOnTop`).
- **Textes** : `frPlanning.ts`, `enPlanning.ts`, `frPrograms.ts`, `enPrograms.ts`.
- **Tests** : `journal.test.ts`, `JournalRoutineCard.c2311.test.tsx`, `JournalScreen.integration.test.tsx`, `PlanningScreen.integration.test.tsx`, `routineNameUnique.test.ts`, `agendaSeances.test.ts`, `migration032.routineName.test.ts`, `ProgramScreens.test.tsx`, `ProgramService.test.ts`, nouveaux `programCopy.test.ts` et `DecisionDialog.closeOnTop.test.tsx`.
- **Documentation** : section ajoutée à la spec du lot ; patch `_bmad-output/programmes-vues-descriptives/patch-D580-remplace-par-D695.patch` (préparé, non appliqué).

## Preuves et tests

- `npx jest -w 2 src/domain src/features/programs src/features/planning src/shared/i18n src/infrastructure/database src/features/sessions` : 6 232 tests ; 6 161 réussis, 47 ignorés, 24 en échec. Le nombre d'échecs est le même qu'au rapport D-694 (24). Tous sont dans les séances, les activités et la persistance des séances (Composition, ExerciseScreen, compositionRail, mfn*, SqliteSessionRepository, CatalogueLifecycle « carte → Composition »). Aucun n'est dans la planification, les programmes ou l'i18n.
- Les deux agents ont aussi lancé les suites ciblées : 95/95 (Journal, Planification, noms), 291/291 (suites voisines), 76/76 (ProgramScreens, ProgramService).
- `npx tsc --noEmit -p .` : 0 erreur.
- `git apply --check --cached` du patch D-580 sur un index temporaire lu à `origin/docs/programmes-paliers-reconciliation-20261210` (`eb45e2c5a`) : OK.

## Hypothèses non démontrées / interprétations

Elles sont listées dans la spec (section « Interprétations techniques ») :
- libellés de répétition « k×/N sem. » et « Une seule fois » ;
- « sans fin » jamais atteint ;
- règle d'avancement pour les créneaux supprimés ;
- exercices non répétés dans un parcours ;
- début de la copie prérempli à aujourd'hui ;
- fond du voile de la feuille ;
- règle du chevron limitée aux cartes.

## Non corrigé / hors périmètre

- Stockage relatif des dates des routines (migration proposée, en attente de décision).
- Les 24 échecs préexistants des séances.
- Q-CAL1 (calendrier) reste ouverte.

## Vérifications sur iPhone

- **Carte de routine** :
  - hauteur 84 ;
  - pastille (couleur du thème, « Sans programme ») ;
  - répétition alignée à droite ;
  - troncature « + » des exercices ;
  - barre d'avancement ;
  - tri par date de début ;
  - grands corps de texte.
- **Duplication** :
  - feuille flottante (hauteur, coins, en-tête) ;
  - calendrier du début (minimum aujourd'hui) ;
  - Pendant et Fin calculés ;
  - thème ;
  - routines recréées dans le calendrier, originales inchangées.
- **Terminer** :
  - action glissée « Terminer » ;
  - fenêtre (croix, titre centré, deux boutons, second bouton seulement si des routines ont des créneaux à venir) ;
  - effets (Terminé avec historique, supprimé sinon).
- **Duplication d'une routine depuis le Journal** : le nom est conservé.

## Fichiers modifiés

Voir « Modifications » ; liste exacte dans le commit de livraison.

## Commit final et état Git

Le hash du commit de livraison et l'état Git sont communiqués dans le message de clôture. Le rapport est inclus dans ce commit ; il ne peut pas contenir son propre hash.
