# 2026-12-27 — AFFICHAGE-EN-UN-TEMPS

## Objectif

Demande de Hermann du 27/12/2026, sur deux vidéos iPhone d'écrans qui s'affichent en plusieurs temps : « Là aussi des problème d'affichage de la page. Ne peux tu pas appliquer des principes d'affichage et des tests automatiques sur ce sujet ? »

Le principe est déjà posé par sa décision du même jour sur le Calendrier (D-725) : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite ».

La mission comprend quatre volets :

1. écrire la règle permanente ;
2. écrire un outil de test commun ;
3. corriger « Modifier le programme », l'écran de la vidéo de 19:08 ;
4. inventorier les autres écrans.

## Branche et commit de départ

- Branche : `fix/affichage-en-un-temps`, dans le worktree `C:\Dev\KODJO-UNTEMPS`.
- Départ : `origin/integration/fortime-programmes-20261211`, au commit `d24b93e57`.

## Périmètre demandé et traité

| Volet | Traité |
|---|---|
| 1. Règle `.claude/rules/affichage-en-un-temps.md`, importée par `CLAUDE.md` comme `performance-listes.md` (`@…`, seul mécanisme trouvé) | Fait |
| 1. Patch du registre (classe B), numéro suivant D-725 | Fait : **D-726**, préparé mais non appliqué |
| 2. Outil Jest `expectDisplayedInOneStep`, avec ses propres tests | Fait : `src/test-utils/displayInOneStep.tsx` |
| 2. Outil rouge sur l'éditeur avant correction, vert après | Fait (voir Tests) |
| 2. Outil appliqué aux trois tests du Calendrier, sans affaiblir leurs assertions | Fait : Agenda, Routines et Plan, cache froid et cache chaud |
| 3. Correction de l'éditeur de programme | Fait |
| 4. Inventaire de l'application | Fait (voir plus bas), sans aucune correction |

## Constat de la vidéo de 19:08 et cause

L'écran « Modifier le programme » (`ProgramSheetScreen`) se composait au fil de **quatre lectures indépendantes**, chacune posée à son arrivée :

1. **Programme et versions du calendrier** (`getProgram`, `calendarVersions`).
   - Avant : page blanche, car le brouillon de l'écran vaut `null`.
   - Puis : en-tête, zone de contexte et phrase de réglage.
   - La frise exige la vue mémorisée, pas encore lue. L'écran affiche donc, à sa place, la rangée des phases seule (`phasesBlock`, prévu pour un plan sans début).
   - C'est la **rangée de puces** de la vidéo.
2. **Vue mémorisée** (`planView`, lecture séparée depuis le lot 4, `282e0c1eb`, 12/12/2026).
   - La frise apparaît, avec la plage, la bascule des vues, les mois et les phases.
   - Les routines, elles, viennent du brouillon. C'est la **frise vide** de la vidéo.
3. **Brouillon du programme** (`ProgramService.draft`, refonte A, `ebce856f7`, 27/12/2026).
   - Il est calculé avant l'affichage des routines.
   - Les routines arrivent ensuite dans la frise : **troisième temps** de la vidéo.
4. **Catalogue des séances** (`CatalogueProjections`, lot 4).
   - Il fournit les durées et les séances planifiables, à un moment quelconque.

### Analyse historique

- L'affichage en plusieurs temps est d'origine : chaque lecture du lot 4 pose son état à son arrivée.
- La refonte A (`ebce856f7`) a allongé le troisième temps : le brouillon est complet à chaque ouverture.
- PERF-PROGRAMMES (`4a9ca4022`, `293d815bd`) a réduit ce coût, sans changer l'ordre d'arrivée. Son rapport note : « rien n'est affiché avant le brouillon ». C'est exact pour les routines, mais pas pour le reste de l'écran.
- Attribution démontrée par la lecture du code et par le test rouge.
- Ce n'est pas une régression de l'optimisation : le défaut a été introduit au lot 4 et révélé par la vidéo du 27/12.

## Correction (`ProgramSheetScreen.tsx` uniquement)

### Cache froid

- Un programme ouvert n'affiche son contenu qu'une fois **tout** prêt : programme, vue mémorisée, catalogue des séances et premier brouillon (`contentReady`).
- Pendant l'attente, l'écran garde la même coquille de fond qu'avant le chargement du programme.
- La frise, ses phases et ses routines apparaissent ensemble.
- Si le brouillon ou le catalogue échoue, l'écran s'affiche quand même, comme avant (`settled` dans `runDraftQueue`, `onSettled` dans `CatalogueProjections`).

### Cache chaud

- Une réouverture du même programme, sans écriture en base, le même jour, reprend l'ouverture complète gardée : programme, versions, réglage, vue, routines, projections du catalogue, et brouillon de l'édition vide avec la clé de sa demande.
- Mécanisme : `displayMemory` de `calendarMemory.ts`, le même que pour D-725.
- Clé : version des écritures, jour et programme. Capacité : 4 programmes.
- L'écran est complet au premier rendu, sans relire ni recalculer.
- Une écriture, ou un autre jour, invalide la clé ; l'écran charge alors comme en cache froid.
- Seule une ouverture sans modification est gardée, et seulement si aucune écriture n'a eu lieu depuis le montage.

### Catalogue des séances

- Il est lu à la racine de l'écran, au même emplacement pendant l'attente et après.
- Il n'est donc ni démonté ni relu au moment où le contenu s'affiche.

### Ce qui ne change pas

- **Brouillon** : il est toujours calculé avant l'affichage (rapport PERF-PROGRAMMES). En cache chaud, on reprend le résultat du calcul de la même édition, à la même version et le même jour. C'est déjà la règle « jamais deux fois le même calcul » de PERF-PROGRAMMES (1b).
- **Heure de référence du plan** (`loadedAt`) : elle reste celle de l'ouverture.
- **Création** (« Créer un programme », formats) : inchangée.

## PRESERVE / CHANGE / FORBIDDEN

### PRESERVE

À l'écran :

- contenu, vues, plage et vue d'ouverture ;
- gestes, glisser « Retirer / Supprimer », menus, primitives natives et fondus.

Comportement du brouillon :

- brouillon calculé avant l'affichage ;
- `differs` et Enregistrer ;
- croix et enregistrement ;
- planification ouverte depuis l'écran : `withSaved` / `withDraft`, F02 ;
- relecture au retour après une écriture.

Création et compilation :

- création depuis un format ;
- compilation par le React Compiler.

### CHANGE

- Moment du premier affichage d'un programme ouvert : une fois tout prêt.
- Réouverture sans écriture : complète dès le premier rendu.

### FORBIDDEN, non touché

- La feuille de planification (« Planifier une séance » / « Routine terminée »), confiée à `fix/planifier-affichage-immediat`.
- `ActivityEditorForm`, `RoutineFilterSheet` et `SessionFilterSheet`.

### Preuve des éléments PRESERVE

- Les 53 suites de `src/features/programs` sont inchangées et vertes, hors un échec préexistant identique (voir Tests).
- Aucun test existant de l'éditeur n'a été modifié.
- Le React Compiler compile les mêmes fonctions qu'à la base : 6/6 (`ProgramSheetScreen`, `EndLock`, `LockGlyph`, `CatalogueProjections`, `ScreenFade`, `SaveFade`).

## Budget de requêtes

| Scénario | Avant | Après |
|---|---|---|
| Ouverture à froid (`programs.perfBudget.test.ts`) | budget vert | inchangé (mêmes lectures) ; vert |
| Réouverture du même programme sans écriture (banc `ProgramSheet.affichageEnUnTemps`, 1 routine) | ouverture complète, **83** requêtes, brouillon recalculé | **0** requête, aucun brouillon |
| Après une écriture | ouverture complète | ouverture complète (1 brouillon) |

Les mesures sur iPhone n'ont pas été faites : elles reviennent à Hermann.

## Outil de test (`src/test-utils/displayInOneStep.tsx`)

### Utilisation

1. Appeler `recordDisplay()` juste avant le `render`.
2. Rendre `display.wrap(<Écran />)`.
3. Appeler `expectDisplayedInOneStep(display, { final, forbidden, warm, within, except })`.

### Enregistrement

- Un `Profiler` relève l'arbre affiché à **chaque rendu validé**, à travers les lectures asynchrones.
- L'arbre est lu avec `toJSON` sur le moteur de test créé par le `render`, que l'outil retient.

### Vérifications

- Le premier rendu non vide contient tous les marqueurs finaux (`testID`, texte ou expression régulière), et les rendus suivants les gardent.
- Aucun marqueur interdit n'apparaît jamais.
- En cache chaud (`warm`), le tout premier rendu est déjà l'état final.
- `within` et `except` limitent l'examen à la région de contenu, quand le cadre permanent (onglets, en-tête du tableau) s'affiche avant les données.

### Tests propres de l'outil (7)

- Il détecte :
  - un contenu partiel puis complété ;
  - un rendu vide en cache chaud ;
  - un état provisoire affiché un seul rendu ;
  - un contenu retiré ensuite ;
  - un élément non enveloppé.
- Il accepte un écran vide puis complet (vraie lecture).
- La région de contenu fonctionne.

## Documentation (classe B)

- **Règle permanente** : `.claude/rules/affichage-en-un-temps.md`, importée par `CLAUDE.md` (section « Affichage en un temps »).
- **Registre (chapitre 07)** : il n'existe que sur `origin/docs/programmes-paliers-reconciliation-20261210`.
  - Patch **préparé, non appliqué** : `_bmad-output/AFFICHAGE-EN-UN-TEMPS/integration-documentaire-registre.patch`, nouvelle entrée **D-726**.
  - Vérification : `git read-tree` sur un index temporaire, puis `git apply --cached --check` : OK.
  - Numéro choisi : D-725 est déjà pris deux fois par des patchs en attente (PERF-CALENDRIER et PLANIFIER-GRILLE-CRENEAUX, collision qui n'est pas de mon fait). D-726 est libre sur les branches suivies.
  - Le contexte du patch est la fin du registre (après D-720), comme les autres patchs en attente. L'ordre d'application pourra demander d'ajuster le contexte (point technique).
- **Formulations contraires** recherchées dans le registre (« progressiv », « en deux temps », « dans un second temps », « page blanche », « écran vide ») : aucune. Les occurrences trouvées portent sur des fondus, ou vont dans le même sens (w-liste : « Tout doit apparaître en même temps »).
- **Code** : citations et date dans les commentaires ; règle remplacée annotée `[… — remplacé]`.

## Tests

Tous lancés avec `--maxWorkers=2`.

### Nouveaux tests

- `npx jest src/test-utils` : **7/7 PASS** (l'outil).
- `npx jest src/features/programs/__tests__/ProgramSheet.affichageEnUnTemps.test.tsx` : **2/2 PASS**.
  - Cache froid : brouillon retenu, rien d'affiché, puis tout ensemble.
  - Cache chaud : complet au premier rendu, 0 requête, aucun brouillon recalculé.
  - Après une écriture : un seul temps, un seul brouillon.

### Preuve rouge, sur le code de départ

Même test, avec `ProgramSheetScreen.tsx` du commit `d24b93e57` : **2/2 FAIL**. Message de l'outil :

```
premier rendu non vide incomplet (rendu 3 : « Par périodes glissantes de 7 jours, sans repos programmé. », « Modifier le programme », … « Enregistrer ») — absents : testID program-plan-layer, testID program-plan-view, testID program-plan-day, testID program-plan-routine-r-4
```

Le cache froid échouait aussi : la zone de contexte était affichée pendant le calcul du brouillon.

### Suites existantes

- `npx jest src/features/planning/__tests__/calendarAffichageImmediat.test.tsx` : **4/4 PASS**. Les assertions existantes sont conservées, et l'outil est ajouté sur Agenda, Routines et Plan, cache froid (région de contenu) et cache chaud (écran entier).
- `npx jest src/features/programs` : **53 suites, 581 PASS, 1 FAIL**.
  - L'échec est `ProgramCreationAbandon.integration`, « croix après une routine planifiée depuis le programme ».
  - Il est **préexistant et identique** sur le code de départ : même message, « Unable to find … Routine du programme abandonné », 1 échec / 5. Il est déjà signalé par PERF-PROGRAMMES (« transaction requise »).
  - Cette suite comprend `ProgramScreens`, `ProgramDraft.refonteA`, `programs.perfBudget` et `programs.reactCompiler`.
- `migration041.hiit` n'a pas été lancé : il ne couvre pas les fichiers modifiés, et son échec est connu et préexistant.

### Contrôles statiques

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : 0 erreur. Les 10 avertissements (imports inutilisés) sont préexistants, identiques à la base.
- `rc.js` (`../KODJO-UNTEMPS/src/features/programs/ProgramSheetScreen.tsx`) : 6 fonctions compilées, identique à la base.

## Hypothèses non démontrées

- **Largeur de la frise** : `ProgramPlan` démarre à `DEFAULT_WIDTH = 354` puis se mesure (`onLayout`). Sur un iPhone d'une autre largeur, un léger réajustement après la première image reste possible. Jest ne l'exerce pas, et la règle 12 l'exclut des preuves Jest. Ce point n'a pas été modifié, faute d'être cité.
- **Première ouverture après le lancement de l'application** : elle reste une vraie lecture. On voit un fond vide, puis l'écran complet d'un coup, environ au moment où les routines arrivaient auparavant (≈ 2 s dans la vidéo). L'affichage immédiat dès la **première** ouverture exigerait de calculer le brouillon à l'avance, depuis le carrousel ou le catalogue (voir À clarifier).

## À vérifier sur iPhone (Routine BMAD)

1. Ouvrir « Modifier le programme » depuis le carrousel (« Gérer le plan et les phases »). Attendu : fond vide, puis frise, phases et routines d'un coup, sans rangée de puces ni frise vide.
2. Fermer sans modifier, puis rouvrir le même programme. Attendu : écran complet dès l'ouverture.
3. Après une séance faite, une planification ou un changement de vue, puis réouverture. Attendu : court chargement, puis écran complet d'un coup.
4. Création d'un programme (formats, « Nouveau programme »). Attendu : comportement inchangé.

## À clarifier

- **Première ouverture instantanée** : le carrousel et le catalogue ne lisent pas le brouillon, qui est calculé avant l'affichage. Une première ouverture complète dès la première image demanderait de le précalculer à l'avance, ce qui est coûteux (≈ 150 requêtes par programme au banc). Décision de Hermann nécessaire. Aujourd'hui, l'ouverture se fait en un seul temps, après une attente sur fond vide.
- **Compteurs de Routines (Calendrier)** : en cache froid, la zone de contexte montre « Actives · Terminées » sans chiffres pendant la lecture, puis avec les chiffres. Il s'agit d'un libellé puis d'un compteur. Ce point est hors périmètre et reste à traiter dans un lot suivant ; les tests du Calendrier examinent la liste (`within`).
- **Collision D-725** dans deux patchs en attente : la renumérotation est technique, à faire à l'application.

## Inventaire des écrans affichés en plusieurs temps (lecture du code, aucune correction)

Il compte **32 lignes** : 25 écrans ou groupes à traiter, 7 déjà traités ou confiés à un autre lot.

| Écran | Fichier | Symptôme probable | Données en mémoire | Difficulté |
|---|---|---|---|---|
| Calendrier (Agenda, Historique, Routines, Plan) | `planning/CalendarWeekScreen.tsx`, `JournalScreen.tsx`, `PlanScreen.tsx` | déjà traité (D-725) ; reste les compteurs de Routines, voir À clarifier | `displayMemory`, `fromLastRead` | — |
| Modifier le programme | `programs/ProgramSheetScreen.tsx` | traité ici | `displayMemory` | — |
| Catalogue, liste et grille des Mouvements | `sessions/CatalogueScreen.tsx` l.806-826 et l.156-171 | traité (D-722) ; reste `movementView` à `null` jusqu'au Profil : rien avant le choix liste ou grille | partiel : préférence du Profil sans cache | faible |
| Planifier une séance / Routine terminée | `planning/PlanningScreen.tsx` | confié à `fix/planifier-affichage-immediat` | `fromLastRead` | — |
| ActivityEditorForm, RoutineFilterSheet, SessionFilterSheet (dont le filtre de l'Agenda, `app/agenda-routine-filter.tsx`) | `activities/ActivityEditorForm.tsx`, `planning/RoutineFilterSheet.tsx`, `sessions/SessionFilterSheet.tsx` | confiés à un autre agent | — | — |
| Catalogue, onglet Séances (accueil) | `sessions/CatalogueScreen.tsx` l.129, 739, 750-755 ; `useSessionCatalogue.ts` l.97 | roue, puis liste ; la marge basse change au passage à `ready` | partiel : `lastRead` existe, mais sans les références de carte (`forCatalogue`) | moyenne |
| Catalogue, onglet Programmes et carrousel | `sessions/CatalogueScreen.tsx` l.236, 776-798 ; `programs/ProgramCatalogue.tsx` l.318, 430 ; `ProgramActiveCarousel.tsx` l.152-209 | vide, puis cartes ; carrousel carte par carte (« — », puis la prochaine séance) ; photos « homme », puis selon la silhouette | non (ni résumés ni Profil en cache) | moyenne |
| Fiche mouvement | `activities/MovementScreen.tsx` l.346-354, 391, 395-452 | chargement, puis contenu ; consultation, puis édition (`openInEdit`) ; matériel ajouté ensuite | partiel : `cachedEntries` contient le Mouvement | moyenne |
| Niveaux du mouvement | `activities/MovementLevelsScreen.tsx` l.67, 89-127 | chargement, puis niveaux | non | faible |
| Sélection de mouvements | `activities/MovementSelectionScreen.tsx` l.147-168, 324 | roue, puis liste (sans `fromMemory`) ; mouvements épinglés ensuite | oui : `cachedEntries`, `fromMemory` | faible |
| Filtres des Mouvements | `activities/MovementFilterSheet.tsx` l.116-140 | Catégories et Zones vides, puis remplies : la hauteur de la feuille saute | oui : `cachedCategories`, `cachedBodyZones` | faible |
| Résumé du format / fenêtre des formats | `sessions/FormatModelScreen.tsx` l.756-794 | carrés gris, puis images et niveaux ; valeurs par défaut `null` jusqu'au Profil | partiel : `cachedEntries` oui, Profil non | faible à moyenne |
| Exercice libre | `sessions/FreeExerciseScreen.tsx` l.60-95 | liste vide, puis remplie ; valeurs du domaine, puis du Profil | partiel | faible |
| Composition de séance | `sessions/CompositionScreen.tsx` l.571-597, 1064-1089 ; `SessionDraftProvider.tsx` l.76, 146-170 ; `useMovementExerciseIntake.tsx` l.136-205 | cartes sans zones, catégorie ni « - Nn », puis complétées ; en modification, brouillon vide puis réhydraté | partiel : `cachedBodyZones` et `cachedCategories` non branchés ; positions de niveau sans `peek` | moyenne |
| Édition d'exercice | `sessions/ExerciseScreen.tsx` l.89-170, 570, 659 | pastille de catégorie et zones vides, puis remplies ; valeurs du Profil ensuite ; statut « importé » tardif | partiel | faible |
| Fiche exercice (feuille) | `sessions/ExerciseSheet.tsx` l.75, 89-131 | cinq lectures indépendantes : niveau, sécurité, matériel et spécialités à des moments différents | partiel : zones | moyenne |
| Guidage sonore | `sessions/SessionGuidanceSheet.tsx` l.52-87, 134 | contenu absent, puis présent ; unité « METRIC », puis la vraie | partiel : `initial` venant de la Composition | faible |
| Son d'un événement | `app/profile-sound.tsx` l.23-36, 69 | liste vide, puis choix | non ; l'écran appelant pourrait transmettre le Profil | faible |
| Exécution / Avant la séance | `execution/ExecutionScreen.tsx` l.146, 175-198, 306 | séance `null`, puis présente ; Sons et Voix vrais, puis selon le Profil | non | forte |
| Profil, onglet Compte | `preferences/ProfileEditScreen.tsx` l.105-133 ; `account/AccountSection.tsx` l.24-67 ; `catalogue/ProfileLibrariesSection.tsx` l.47-70 | identité vide, puis remplie ; section Compte ensuite ; bibliothèques après trois `await` successifs | non | moyenne |
| Profil, onglet Préférences | `preferences/ProfileScreen.tsx` l.66-85, 162 | corps vide, puis tout ; notification activée, puis désactivée | non | faible |
| Profil, onglet Confidentialité | `programs/PrivacyScreen.tsx` l.36-44, 89, 112 | carte « Douleur » absente, puis présente ; bouton d'effacement désactivé, puis activé | non | faible |
| Nouveau programme | `programs/ProgramNewScreen.tsx` l.45-62, 126 | photos « homme », puis selon la silhouette | non (Profil) | faible |
| Choisir un programme | `planning/ProgramChoiceSheet.tsx` l.49-80 | roue, puis cartes ; photos selon la silhouette | partiel : résumés lus par le Catalogue, non partagés | moyenne |
| Copier un programme | `programs/ProgramCopySourceScreen.tsx` l.30-39 | liste vide, puis remplie | partiel | faible |
| Rattacher des routines | `programs/ProgramAttachSheet.tsx` l.59-70, 131 | roue, puis choix | non | faible |
| Sélection de séances (planification) | `app/planning-selection.tsx` l.17-41 | déjà atténué (séances transmises, `preloaded`) | oui (relais) | — |
| Paliers de la routine | `programs/RoutineLevelsSheet.tsx` l.343-420, 481 | roue, puis matrice | partiel : brouillon du programme en mémoire, mais lu en asynchrone | moyenne |
| Sélecteurs Zones, Catégorie, Étiquette | `reference-data/BodyZonePickerModal.tsx` l.96, 151 ; `CategoryPickerModal.tsx` l.74, 132 ; `LabelPickerModal.tsx` l.59, 108 | modale vide, puis liste | oui pour Zones et Catégories, non pour Étiquettes | faible |
| Ma bibliothèque / Modifier une bibliothèque | `catalogue/PersonalLibraryScreens.tsx` l.74-90, 393-437, 505, 758 | bibliothèques `null`, puis remplies ; liste sans `fromMemory` | oui : `cachedEntries` | faible |
| Écrans Bibliothèque (disponibles, aperçu, fiche, reprise, installée) | `catalogue/LibraryScreens.tsx` l.375-1080 | attente (`Busy`), puis contenu ; deux `await` en cascade | non | faible (peu fréquents) |
| Portes de démarrage (compte, reprise d'exécution, migration) ; écrans de chargement du catalogue et de diagnostic | `account/AccountGate.tsx` l.16-51 ; `execution/ExecutionRecoveryGate.tsx` l.24-40 ; `migration/MigrationNoticeGate.tsx` l.61-69 ; `catalogue/CatalogueLoadScreen.tsx`, `diagnostics/*` | `null`, puis porte ou modale au démarrage ; vide, puis contenu | non | moyenne (démarrage) ; sans enjeu pour les écrans techniques |

### Les cinq plus visibles

1. **Fiche mouvement** : c'est l'écran le plus ouvert ; elle passe du chargement à la consultation, puis à l'édition, puis le matériel arrive. Le Mouvement est déjà dans `cachedEntries`.
2. **Catalogue, onglet Séances** : c'est l'écran d'accueil ; la roue précède la liste, et la marge change au même moment.
3. **Composition de séance** : les cartes se complètent sous les yeux (zones, catégorie, niveau).
4. **Résumé du format / fenêtre des formats** : les carrés gris se changent en images.
5. **Profil, onglet Compte** : trois sections arrivent l'une après l'autre et poussent le contenu vers le bas.

**Levier commun** : un cache synchrone du Profil (`peek` sur `ProfileService`) supprimerait les valeurs provisoires d'une dizaine d'écrans (formats, exercice libre, édition d'exercice, guidage, exécution, photos selon la silhouette, choix liste ou grille).

## Fichiers modifiés

- `.claude/rules/affichage-en-un-temps.md` (nouveau)
- `CLAUDE.md` (import de la règle)
- `src/test-utils/displayInOneStep.tsx` (nouveau)
- `src/test-utils/__tests__/displayInOneStep.test.tsx` (nouveau)
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramSheet.affichageEnUnTemps.test.tsx` (nouveau)
- `src/features/planning/__tests__/calendarAffichageImmediat.test.tsx` (outil ajouté, assertions conservées)
- `_bmad-output/AFFICHAGE-EN-UN-TEMPS/integration-documentaire-registre.patch` (nouveau, préparé, non appliqué)
- `.github/orchestration/reports/2026-12-27_AFFICHAGE-EN-UN-TEMPS.md` (ce rapport)

## Commit final et état Git

- Un seul commit sur `fix/affichage-en-un-temps` ; son hash est donné dans le compte rendu de remise.
- Rien n'a été poussé ni fusionné.
- Le worktree est propre après le commit.
