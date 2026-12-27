# 2026-12-27 — PLANIFIER-AFFICHAGE-IMMEDIAT

## Objectif

Vidéo iPhone de Hermann du 27/12/2026, 19:00, analysée image par image par la session principale. Écran « Modifier le programme » (Rééducation genou droit). Hermann touche la routine « Course Demi-Fond 3×400 », terminée le 26/12, et la feuille de planification monte :

- de 0,8 s à 1,35 s, la feuille est entièrement blanche ;
- vers 1,40 s, pendant environ 0,1 s, elle montre l'état modifiable : titre « Planifier une séance », coche, valeurs en bleu ;
- vers 1,50 s, elle bascule sur l'état final : « Routine terminée », croix, valeurs grisées.

Demande : « Corriger l'affichage, une page blanche, puis des informations affichées dans un drôle d'ordre ».

## Branche et commit de départ

- Branche : `fix/planifier-affichage-immediat`, dans le worktree `C:\Dev\KODJO-PLANIF-IMM`.
- Départ : `origin/integration/fortime-programmes-20261211` à `d24b93e57`.

## Périmètre demandé / traité

| Cas d'ouverture de la feuille | Avant | Après |
|---|---|---|
| Routine **terminée** depuis l'écran du programme (cas de la vidéo) | Page blanche (lectures du programme et du calendrier), puis état modifiable, puis « Routine terminée » | Données en mémoire : « Routine terminée » en lecture seule dès la première image. À froid : rien, puis l'état final d'un coup |
| Routine **active** depuis l'écran du programme | Page blanche (mêmes lectures), puis le formulaire | Formulaire complet dès la première image si les données sont en mémoire. L'état reste modifiable, inchangé |
| Nouvelle planification depuis le programme (« + Planifier », `programId`) | Attente du programme et du calendrier | Programme et calendrier pris en mémoire (lus par l'écran du programme) |
| Routine depuis le **Journal** | Routine et programme déposés. Le calendrier du programme était attendu | Calendrier pris en mémoire s'il est déjà lu, sinon attendu comme avant. Pas d'état « terminé » (consultation réservée au programme, DSF Journal) : pas d'état intermédiaire possible |
| Créneau depuis l'**Agenda** ou le **Plan** | Page blanche (lecture du créneau, puis de la routine, du programme et du calendrier) | Créneau et routine déposés par l'écran, déjà lus : formulaire dès la première image. Programme et calendrier en mémoire s'ils sont lus, sinon attendus |
| Nouvelle planification simple (`date`, `sessionId`), duplication, ajout d'un créneau (Plan, case vide) | Pas d'état terminé. Brouillon immédiat (nouvelle) ou lecture (duplication, ajout) | Inchangé. La duplication et l'ajout lisent encore leur brouillon : aucune donnée équivalente n'est en mémoire dans l'écran appelant (voir « À clarifier ») |

## Cause

1. **Passage par l'état modifiable.** `consultation` valait `false` au premier rendu. Elle était calculée par un effet après l'affichage : `planning.routineActivity()` lit toutes les routines et les Exécutions liées. Le formulaire, qui n'attendait pas ce calcul, s'affichait modifiable puis basculait. Le mécanisme vient de `81c9281b0` (26/12, test 764, consultation seule d'une routine terminée).
2. **Page blanche.** L'écran du programme déposait la routine avec `program: undefined`. La planification relisait donc le programme (`getProgram`) et son calendrier (`calendarVersions`). Le formulaire attend ces deux lectures depuis la recette du 14/12 (`structureResolved` : D-698 `8d448b9ac`, puis `ca6f2a100`). L'écran du programme les avait pourtant déjà lues. Depuis l'Agenda et le Plan, rien n'était déposé : le formulaire restait vide pendant la lecture du créneau (`getOccurrence`).

Analyse historique : l'attente des lectures a été introduite volontairement le 14/12 (KO « Format » : « rien ne change pendant l'ouverture »). La consultation, ajoutée le 26/12 (`81c9281b0`), n'a pas été rattachée à cette attente. C'est ce qui a introduit le passage par l'état modifiable. Attribution démontrée par la lecture du code. Ce n'est pas une régression des optimisations de performance du 27/12.

## Modifications

- `PlanningService` :
  - `routineActivity()` passe par une lecture gardée jusqu'à la prochaine écriture, sur la version des écritures. Les routines et le test des créneaux commencés sont gardés. L'état est calculé à l'heure de l'appel, donc l'expiration suit le temps.
  - Une lecture en cours est partagée. La capacité est d'une lecture.
  - `peekRoutineActivity()` rend l'état sans attente.
  - `journalData()` dépose ses lectures, qui sont identiques, si aucune écriture n'a eu lieu pendant la lecture. Les lectures du Journal ne changent pas.
- `ProgramService` :
  - `getProgram` et `calendarVersions` passent par `ReadUntilWrite` (patron existant), par programme, avec une capacité de 8 programmes (le plus ancien sort d'abord).
  - Nouveaux `peekProgram`, `peekCalendarVersions` et `prefetchRoutineActivity()`. Ce dernier ne lit rien sans suivi des écritures.
- `ProgramSheetScreen` :
  - Le programme enregistré, déjà lu, est déposé avec la routine.
  - Au chargement et après une écriture (même déclencheur que la relecture des routines), l'état actif / terminé est lu en arrière-plan.
- `routineOpeningRelay` : nouveau dépôt du créneau et de sa routine (`primeOccurrenceOpening` / `takeOccurrenceOpening`), sur le même patron que `primeRoutineOpening`.
- `CalendarWeekScreen` et `PlanScreen` : le créneau touché et sa routine, déjà lus, sont déposés avant d'ouvrir la feuille.
- `PlanningScreen` :
  - `consultationState` vaut `undefined` tant que l'état n'est pas connu. Il est pris dans `peekRoutineActivity()` s'il est en mémoire et fait partie de `formReady`. En cas d'échec de lecture, le formulaire est modifiable, comme avant.
  - L'état initial du programme, de `programReadId` et de la structure du programme vient des `peek` (même calcul, `structureOf`).
  - Le créneau déposé donne le mode et le formulaire initiaux. La lecture du créneau et celle de la routine sont alors sautées.
  - Les commentaires citent la vidéo et la décision du 27/12. Les règles remplacées sont annotées `[… — remplacé]`.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - contenu, libellés et titres (« Routine terminée », « Planifier une séance ») ;
  - règle de consultation : seulement depuis le programme, sur l'état enregistré (D-540, calcul `isRoutineActiveAt` inchangé) ;
  - lecture seule, croix et ligne Paliers en consultation ;
  - gestes, navigation, relectures et effets existants (catalogue, programme, calendrier, paliers) ;
  - aucun fondu ajouté ni modifié (fondu standard intact) ;
  - lectures du Journal et de l'Agenda.
- **CHANGE** : état initial de la feuille quand les données sont en mémoire ; moment d'affichage à froid (une fois tout prêt, statut compris).
- **FORBIDDEN** (travail parallèle) : `ActivityEditorForm`, `RoutineFilterSheet`, `SessionFilterSheet` — non touchés.

Démonstration PRESERVE : suites existantes vertes (ci-dessous), aucun test existant modifié.

## Budget de requêtes

Ouverture de la feuille, données en mémoire :

- routine depuis le programme : 0 lecture de routines, d'Exécutions, de programme ou de calendrier. Avant : 4 lectures (`routineActivity` : 2 ; `getProgram` : 1 ; `calendarVersions` : 1). Les spies du test le vérifient ;
- créneau depuis l'Agenda ou le Plan : 0 lecture du créneau ni de la routine. Avant : `getOccurrence` (2) et `getRoutine` (1). Programme et calendrier : 0 s'ils sont en mémoire.

Écran du programme : l'état actif / terminé est lu en arrière-plan au chargement et après une écriture. Cela fait 2 lectures si elles ne sont pas déjà gardées (Journal visité sans écriture depuis : 0). C'est un déplacement des lectures de la feuille vers l'écran appelant, signalé ici. Le rechargement de l'écran du programme sans écriture reste à 0 (programme et calendrier gardés).

Le reste ne change pas. Aucune mesure n'a été faite sur iPhone.

## Documentation (classe A)

Conformité, sans modification de spécification. Règles citées :

- décision de Hermann du 27/12/2026 sur le Calendrier (registre, patch D-725 préparé par PERF-CALENDRIER-AFFICHAGE-IMMEDIAT) : « quand les données sont en mémoire, l'écran s'affiche aussitôt, complet, sans écran vide ; [les informations] sont calculées avant l'affichage, et non ajoutées ensuite » ;
- règle permanente `.claude/rules/performance-listes.md` (règles 3 et 4 : lire une fois, passer en paramètre ; cache invalidé par les écritures, borné, demande en cours partagée).

Aucun document mis à jour, aucun patch préparé.

## Tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__/planningAffichageImmediat.test.tsx` (nouveau) : 4/4 PASS.
  - Routine terminée, données en mémoire : premier rendu = « Routine terminée », sans coche, nom non modifiable, à chaque étape. Aucune lecture de routines, de programme ni de calendrier.
  - Routine terminée à froid : rien n'est affiché avant l'état final, jamais l'état modifiable.
  - Routine active : « Planifier une séance », coche, nom modifiable (inchangé).
  - Créneau de l'Agenda déposé : formulaire au premier rendu, sans `getOccurrence`.
- `npx jest --maxWorkers=2 src/features/planning src/features/programs` : 92 suites exécutées, 959 PASS, 1 ignoré, 2 FAIL, tous deux préexistants :
  - `ProgramCreationAbandon.integration` (« croix après une routine planifiée depuis le programme ») échoue aussi sur la base `d24b93e57`, vérifié dans un worktree temporaire puis retiré.
  - `CalendarWeekScreen.integration` D-714 « recette 1 » et « recette 3 » sont instables, déjà avant cette livraison (rapport PERF-CALENDRIER-AFFICHAGE-IMMEDIAT). Sur la base, « recette 1 » échoue et « recette 3 » échoue 1 fois sur 3 lancée seule. Sur la branche, « recette 3 » échoue 2 fois sur 3 lancée seule. Le code touché dans cet écran se limite au dépôt du créneau au toucher, qui n'est pas exercé par ces tests. Non corrigés.
  - Couverts et verts : `PlanningScreen.integration` (dont test 756/764), `JournalScreen.integration`, `ProgramScreens`, `ProgramAttachSheet`, `calendarAffichageImmediat`, `agendaLoad.perf`, `occurrenceModification`.
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés et le test : 0 erreur. 12 avertissements, tous préexistants dans `ProgramService.ts` et `ProgramSheetScreen.tsx`.
- Compilateur React (`rc.js`) : résultat identique à la base pour `PlanningScreen` (3 fonctions compilées), `CalendarWeekScreen` (1, écran sauté pour un `eslint-disable` préexistant), `PlanScreen` (2) et `ProgramSheetScreen` (6).
- `migration041.hiit` (échec préexistant sur la base) : non lancé, non corrigé.

## Hypothèses non démontrées

- La page blanche de 0,6 s vient des lectures attendues par le formulaire : démontré dans le code, à constater sur iPhone.
- Hypothèse héritée : la version des écritures ne voit que les écritures passant par `ExpoDatabase`. Une écriture hors de cette classe laisserait la feuille sur l'état gardé. La relecture (effet inchangé) le corrigerait dans la feuille ouverte.
- Le créneau déposé par l'Agenda ou le Plan est identique à celui que relit `getOccurrence` : même dérivation (`routineOccurrences` avec le test des créneaux commencés), sur des lectures gardées par la version.

## À vérifier sur iPhone (Routine BMAD)

- Programme → routine terminée : « Routine terminée » grisée d'emblée, sans page blanche ni passage par « Planifier une séance ».
- Programme → routine active : formulaire complet d'emblée.
- Agenda ou Plan → créneau : formulaire d'emblée.
- Journal → routine : formulaire d'emblée.
- Première ouverture après une modification : court instant sans contenu, puis la feuille complète d'un coup.

## À clarifier

- Duplication et ajout d'un créneau (case vide du Plan) : le brouillon est encore lu à l'ouverture, car l'écran appelant n'a pas d'équivalent en mémoire (`prepareDuplicate`, `prepareAddedOccurrence`). Le défaut « état intermédiaire » n'y existe pas. Un court vide reste possible. Non modifié, en attente de décision si Hermann le constate.
- Lecture anticipée de l'état des routines à l'ouverture de l'écran du programme (2 lectures à froid) : choix technique, signalé au titre du budget de requêtes.

## Fichiers modifiés

- `src/features/planning/PlanningScreen.tsx`
- `src/features/planning/PlanningService.ts`
- `src/features/planning/routineOpeningRelay.ts`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/PlanScreen.tsx`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/planning/__tests__/planningAffichageImmediat.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-27_PLANIFIER-AFFICHAGE-IMMEDIAT.md` (ce rapport)

## Commit final et état Git

Un commit unique sur `fix/planifier-affichage-immediat` (hash communiqué dans le compte rendu). Rien n'a été poussé ni fusionné. Le worktree est propre après le commit.
