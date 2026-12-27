# 2026-12-27 — PLANIFIER-GRILLE-CRENEAUX

## Objectif

Recette du 27/12/2026 (Hermann), écran « Planifier un parcours », bloc « Séances par créneau » :

- d) « Séances par créneau : réduire le nombre de colonnes par défaut à 2, les aligner à droite, par défaut les deux colonnes et tous leurs points sont sélectionnées. »
- e) « Utiliser toute la largeur disponible jusqu'à la première colonne (en conservant une marge) pour le nom de la séance »
- f) « Ajouter un texte d'action "+ Ajouter un créneau" aligné à droite de "Séances par créneau", pour pouvoir ajouter des colonnes »
- g) « un appui long sur le titre d'un colonne permet de la supprimer via un popover, les deux premières colonnes ne peuvent être supprimées. »
- h) « Augmenter la taille du texte du nom des séances »

## Branche et commit de départ

- Branche : `fix/planifier-grille-creneaux` (worktree `C:\Dev\KODJO-WB`)
- Départ : `fd7ee9be9` (`origin/integration/fortime-programmes-20261211`)

## Périmètre

- Demandé : d à h ci-dessus.
- Traité : d à h. Hors périmètre, non touchés : en-tête, fond, cadre du nom / synthèse, écran Paliers, autres cartes.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE (vérifié par les tests existants restés verts) : règles de la grille (au moins un point par ligne et par colonne, RM-254 ; mention calculée, RM-255 ; cycle de 1 à 7, RM-253 ; cycle existant > 7 signalé, RM-263, `gridIssues` inchangé) ; occurrence seule (colonne focalisée, D-536) ; réordonnancement des lignes ; « Changer » ; consultation grisée ; stockage (fréquence « x fois sur n », aucun nouveau champ) ; moteur des occurrences.
- CHANGE : grille par défaut d'une nouvelle planification (2 créneaux pointés) ; colonnes affichées = celles du cycle (au plus 7) ; action « + Ajouter un créneau » ; menu natif « Supprimer le créneau » sur #3 et suivantes ; taille du nom des séances (12 → 15 semi-gras, `type.listCardTitle`) ; toucher un numéro de colonne ne règle plus le cycle (sauf cycle existant > 7).
- FORBIDDEN (respecté) : aucune primitive native remplacée (menu = `ContextMenu` d'`@expo/ui`, comme `ProgramPlan` D-703) ; aucun changement des règles métier de la grille.

## Analyse historique

- Grille créneaux × rotation introduite par `a22f9f71b` (« feat(planification): grille de créneaux… (CE-UI-12) », D-519 à D-527) : 7 colonnes toujours affichées, colonnes hors cycle grisées, toucher #n = cycle de n (RM-253, RM-260), départ #1 seul.
- Pas de régression : il s'agit d'une évolution demandée (classe B), aucun défaut à attribuer.

## Modifications

- `src/features/planning/planningGrid.ts` : `DEFAULT_CYCLE = 2`, `FIXED_COLUMNS = 2`, `withoutColumn(grid, column)` (retire une colonne et ses points, les suivantes avancent ; ligne vidée → jouée partout ; refusée pour #1, #2 ou hors cycle).
- `src/features/planning/planningDraft.ts` : `initialDraft` — grille de départ portée à 2 créneaux pointés (`withCycle`) ; `draftFromRoutine` inchangé (routine existante telle qu'enregistrée, y compris 1 créneau).
- `src/features/planning/PlanningScreen.tsx` : ligne titre + « + Ajouter un créneau » (style du « Changer » de la grille, grisé à 7, désactivé en consultation, absent pour une occurrence seule) ; `SlotGrid` n'affiche que `min(cycle, 7)` colonnes ; appui long sur #3+ → `ContextMenu` natif iOS « Supprimer le créneau » (destructif), repli `Alert` hors iOS, action VoiceOver « Supprimer le créneau » ; toucher un numéro seulement si cycle > 7 (RM-263) ; nom des séances en `type.listCardTitle`.
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts` : `addSlot`, `removeSlot`.
- Tests : `PlanningScreen.integration.test.tsx` (tests de grille réécrits pour 2 colonnes par défaut, ajout, plafond 7, suppression par menu, suppression au milieu, routine existante à 1 et 3 créneaux ; fréquence enregistrée par défaut `{ x: 2, n: 2 }`) ; `planningGrid.test.ts` (défaut à 2, `withoutColumn`).

## Classe et documentation

Classe B (évolution explicite de Hermann). La source normative (ch07, ch10, ch13) est sur `origin/docs/programmes-paliers-reconciliation-20261210` : patch **préparé, non appliqué** `_bmad-output/PLANIFIER-GRILLE-CRENEAUX/integration-documentaire-registre.patch` — nouvelle décision **D-725** (numéro provisoire, à vérifier à l'intégration : D-723/D-724 peuvent être pris par les autres missions du jour), annotations datées « [Remplacé le 27/12/2026 (D-725)…] » sur RM-253, RM-260 (ch10) et CE-UI-12 contenu + interactions (ch13). Vérifié : `GIT_INDEX_FILE=<temp> git read-tree origin/docs/…` puis `git apply --cached --check` → OK.

## Tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__/PlanningScreen src/features/planning/__tests__/planningGrid src/features/planning/__tests__/planningDraft` : 6 suites, 90 tests PASS (base de départ : 85 PASS).
- `npx jest --maxWorkers=2` CalendarWeekScreen.integration, planningPendantJusquau, programWindow.rythme, ProgramDraft.refonteA, programPresentation, ProgramScreens, `src/shared/i18n` : 272 PASS, 1 FAIL préexistant sans lien (`hardcodedUserText.test.ts` : `src/features/programs/ProgramService.ts:58`, fichier non modifié).
- `npx tsc --noEmit -p .` : OK. ESLint sur les fichiers modifiés : aucune erreur.

## Hypothèses non démontrées / À clarifier

- Toucher un numéro de colonne ne règle plus la longueur du cycle (sauf cycle existant > 7) : interprétation technique, car un toucher sur #1 aurait supprimé #2, contraire à « les deux premières colonnes ne peuvent être supprimées ».
- Une routine existante enregistrée sur 1 créneau s'affiche avec 1 colonne (« telle qu'enregistrée ») ; « + Ajouter un créneau » permet d'en ajouter.
- Marge avant la première colonne conservée à 4 (aucune valeur demandée).

## À vérifier sur iPhone

- Nouvelle planification : #1 et #2 seuls, à droite, tous pointés ; nom en plus grand, sur toute la largeur.
- « + Ajouter un créneau » à droite du titre ; grisé à 7.
- Appui long sur #3+ : menu natif « Supprimer le créneau » (aspect, aperçu du titre) ; aucun menu sur #1 et #2 ; le défilement et le déplacement des lignes ne sont pas gênés.

## Fichiers modifiés

- `src/features/planning/planningGrid.ts`
- `src/features/planning/planningDraft.ts`
- `src/features/planning/PlanningScreen.tsx`
- `src/shared/i18n/resources/frPlanning.ts`
- `src/shared/i18n/resources/enPlanning.ts`
- `src/features/planning/__tests__/PlanningScreen.integration.test.tsx`
- `src/features/planning/__tests__/planningGrid.test.ts`
- `_bmad-output/PLANIFIER-GRILLE-CRENEAUX/integration-documentaire-registre.patch`
- `.github/orchestration/reports/2026-12-27_PLANIFIER-GRILLE-CRENEAUX.md`

## Commit final et état Git

Voir le commit de livraison sur `fix/planifier-grille-creneaux` (un seul commit, code + rapport + patch) ; rien poussé, rien fusionné.
