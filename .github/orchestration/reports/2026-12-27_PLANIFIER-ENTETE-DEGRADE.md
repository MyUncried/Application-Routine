# 2026-12-27 — PLANIFIER-ENTETE-DEGRADE

## Objectif

Recette du 27/12/2026 (Hermann) : haut des feuilles « Planifier un parcours » et « Paliers ».
- a) Croix et coche abaissées : marge haute égale aux marges gauche et droite ; titre centré verticalement avec les boutons.
- b) La zone de contexte colorée de « Planifier un parcours » est remplacée par un dégradé linéaire vertical en arrière-plan : #EAEAFF à 0 %, #F2F2F7 entre 35 et 40 %, #F2F2F7 uni jusqu'en bas.
- c) Le nom du parcours et la synthèse dessous sont mis dans un cadre, avec leurs polices actuelles.
- m) « Paliers » : la zone de contexte, le nom de la routine et la synthèse sont retirés ; le tableau remonte ; même dégradé.
- n) « Paliers » : même en-tête que a).
- Test 764 v2 : le titre devient « Routine terminée » quand la planification d'une routine terminée s'ouvre en consultation seule.

## Branche et commit de départ

`fix/planifier-entete-degrade`, créée depuis `origin/integration/fortime-programmes-20261211` à `fd7ee9be92f7372c7264aca81575ccf9a56df5e3`. Worktree `C:\Dev\KODJO-WA`.

## Périmètre

- Demandé : les points a, b, c, m et n, plus le test 764 v2.
- Traité : tout le périmètre demandé.
- Non touché : la grille « Séances par créneau », le tableau des paliers et la feuille « Paramètres suivis » (PROG 14b).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : `NativeSheetTop` sans `gradient`, c'est-à-dire les autres feuilles (PlanningSelection, ProgramChoiceSheet, ProgramSheetScreen, Paramètres suivis). Le chemin est inchangé et les tests PlanningSelection et ProgramChoiceSheet passent. Restent aussi inchangés : les polices du nom et de la synthèse (`styles.name`, `styles.synthesis`), les règles du nom (D-553, D-695), la logique de consultation et le titre contextuel D-223 hors consultation.
- CHANGE : `SheetFixedTop` / `NativeSheetTop` reçoivent la prop `gradient` et la constante `SHEET_ACTIONS_TOP_INSET`. Nouveau composant partagé `SheetGradient`. Nouveau jeton `colors.groupedBackground`. Modifiés : le haut de PlanningScreen et de RoutineLevelsSheet (page principale), et la chaîne `titleFinished`.
- FORBIDDEN : aucune nouvelle dépendance (`react-native-svg` existait déjà), aucune primitive native remplacée, aucun changement de la grille ni du tableau.

## Analyse historique

- `bcdeafa30` (18/11) a introduit le haut standard `NativeSheetTop` (en-tête + `ContextBand`). `5cb145b7b` (recette D-593) a ajouté l'ombre non coupée. `3f4aa0cda` (12/12) a ajouté `topInset`.
- `81c9281b0` (test 764) a introduit la consultation seule. Le titre n'avait pas été changé, d'où le KO v2.
- Ce sont des évolutions demandées et non des régressions : aucune attribution de défaut.

## Implémentation

- `SHEET_ACTIONS_TOP_INSET = 16 − (48 − 38) / 2 = 11`. Le haut du cercle de 38 est à 16 du bord, comme ses marges latérales. Le titre est déjà centré dans la même hauteur de 48 que les boutons (`FixedHeader`).
- `SheetGradient` : dégradé SVG en `userSpaceOnUse` dans le repère de la feuille, dont la hauteur est mesurée. Le fond complet est derrière la liste. Le haut fixe repeint exactement le même dégradé et s'efface sur 12 pt (masque), donc la liste disparaît en fondu dessous, sans coupure nette.
- Couleurs : #EAEAFF (`contextBand`, la zone actuelle) → #F2F2F7 à 37,5 % → #F2F2F7. Les deux sont des tons froids bleutés. Les cadres `surfaceSubtle` (#F9FAFC, trait blanc) se détachent sur #F2F2F7. La valeur #F2F2F7 est conservée : c'est la couleur de Hermann et elle s'accorde à la palette.

## Documentation — classe B

- Chapitre 13 : CE-UI-12 reçoit l'annotation « Zone de contexte remplacée », le paragraphe « Haut de la feuille » et le titre « Routine terminée ». CE-PROG-04 reçoit le paragraphe « Haut de la feuille Paliers ».
- Chapitre 12 : ligne du jeton `color.groupedBackground`. `tokensSpecification.test.ts` passe.
- Registre (ch. 07) : patch préparé, non appliqué, dans `_bmad-output/PLANIFIER-ENTETE-DEGRADE/integration-documentaire-registre.patch`. Il ajoute la décision D-721. Il est vérifié par `git apply --cached --check` sur un index temporaire tiré de `origin/docs/programmes-paliers-reconciliation-20261210` : OK. Le numéro D-721 est provisoire (dernier connu : D-720) et peut entrer en collision avec un autre lot du même jour.

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : aucune erreur.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/PlanningScreen src/features/programs/__tests__/RoutineLevelsSheet.test.tsx` : 4 suites, 123 tests, PASS.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/PlanningSelection src/features/planning/__tests__/ProgramChoice` : 9 tests, PASS.
- `npx jest --maxWorkers=2 src/shared/ui/__tests__/tokensSpecification.test.ts` : 4 tests, PASS.
- Tests ajoutés ou adaptés : en-tête (paddingTop 11), absence de zone de contexte, cadre nom + synthèse, dégradé dessiné après mesure, titre « Routine terminée ». Pour Paliers, l'absence du nom et de la synthèse a remplacé leur ancienne vérification.

## À vérifier sur iPhone

- Rendu du dégradé et fondu du haut fixe pendant le défilement (masque SVG).
- Les marges haute et latérales des boutons sont égales et le titre est centré.
- Cadre du nom.
- Paliers : le tableau est remonté.
- Titre « Routine terminée ».

## À clarifier

Aucun point bloquant. Le numéro D-721 est à réconcilier à l'intégration du registre.

## Fichiers modifiés

- src/shared/ui/SheetGradient.tsx (nouveau)
- src/shared/ui/SheetFixedTop.tsx
- src/shared/ui/tokens.ts
- src/features/planning/PlanningScreen.tsx
- src/features/programs/RoutineLevelsSheet.tsx
- src/shared/i18n/resources/frPlanning.ts
- src/shared/i18n/resources/enPlanning.ts
- src/features/planning/__tests__/PlanningScreen.integration.test.tsx
- src/features/programs/__tests__/RoutineLevelsSheet.test.tsx
- docs/Specifications-fonctionnelles/12 – Architecture technique.md
- docs/Specifications-fonctionnelles/13 – Contrats d'écran.md
- _bmad-output/PLANIFIER-ENTETE-DEGRADE/integration-documentaire-registre.patch

## Commit final et état Git

Voir le commit qui contient ce rapport sur `fix/planifier-entete-degrade`. Rien n'est poussé ni fusionné.
