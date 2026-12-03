# 2026-12-03 — COMPOSITION-ARBITRAGES-0312 — repos entre les tours, Liste / Déroulé, saisie en place

## Identifiant et objectif

- Mission : COMPOSITION-ARBITRAGES-0312 — appliquer les trois arbitrages de Hermann du 03/12/2026 (D-638 repos entre les tours, D-641
  contrôle Liste | Déroulé, D-642 saisie en place) laissés non appliqués par COMPOSITION-CIRCUIT-CYCLE, puis le complément de périmètre
  du même jour (formats dépliés en place, « D-642 formats en place »).
- Branche : `feat/composition-arbitrages-0312` (worktree `C:\Dev\KODJO-COMPO`), départ `34c9c12e9` (recette `recette/agenda-axe-20261124`).
- Sources : rapport `2026-12-03_COMPOSITION-CIRCUIT-CYCLE.md`, `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` §1 à §6, registre ch07
  (D-638 à D-643), `docs/AGENTS.md` (documentation Expo SDK 57 consultée : React Native 0.86 ; aucune API Expo nouvelle utilisée, seules
  des primitives et composants déjà présents dans le projet), `CLAUDE.md`, `.claude/rules/synchronisation-code-documentation.md`.

## Périmètre demandé / traité

| Point | Demandé | Traité |
|---|---|---|
| A — D-638 | ligne « Repos entre les tours », valeur propre au Circuit, brouillon / chargement / enregistrement, cohérence moteur | livré |
| B — D-641 | puce Étiquette retirée, contrôle Liste \| Déroulé (composant partagé), Déroulé sur les cartes de format | livré |
| C — D-642 | carte d'exercice dépliée en place, Séries / Répétitions au clavier iOS, barre existante, contenu remonté | livré (cartes d'exercice complètes à séries identiques) |
| Complément — D-642 formats en place | formats dépliés en place en réutilisant leurs tableaux | **arrêté : `SCOPE_EXPANSION_REQUIRED`** (voir § Formats en place) ; feuille / page gardées pour tous les formats |

## PRESERVE / CHANGE / FORBIDDEN (établis avant le code, démontrés après)

- **PRESERVE** : moteur d'exécution (`src/domain/execution`, `composedExpansion.ts`, `planExpansion.ts`), migrations (aucune nouvelle),
  règle Q8 pour un Circuit sans valeur propre, aller-retour ancien → Format → ancien (D-626), `KeyboardAccessoryBar`,
  `InlineDurationField` / `InlineDurationKeyboardBar`, `KeyboardField`, `SegmentedControl`, `ExecutionParametersSheet` (comportement),
  `FormatModelScreen` (rendu du Déroulé), questionnaire des formats, `FormatTables.tsx`, `ForTimeBlocks.tsx`, `LabelPickerModal` (code),
  carte D-617 (`OccurrenceCard`), en-têtes de Circuit et de Cycle (D-638 à D-640 livrés), rail, gestes et accessibilité existants.
- **CHANGE** : chaîne du repos propre au Circuit (type, conversion, relecture SQLite de l'ancienne forme, instantané, brouillon) ; ligne
  « Repos entre les tours » ; zone de contexte (puce → contrôle segmenté) ; Déroulé sur les Circuits issus d'un format ; dépliage en place
  d'une carte d'exercice.
- **FORBIDDEN** : remplacer une primitive native, toucher le moteur, créer une migration non indispensable, réécrire les tests en masse,
  modifier les écrans de format hors Composition.

### Démonstration

- `git diff 34c9c12e9..HEAD --stat -- src/domain/execution src/domain/sessions/composedExpansion.ts src/domain/sessions/planExpansion.ts src/infrastructure/database/migrations src/features/activities/KeyboardAccessoryBar.tsx src/features/activities/KeyboardField.tsx src/shared/ui/SegmentedControl.tsx src/features/sessions/FormatTables.tsx src/features/sessions/ForTimeBlocks.tsx src/features/reference-data src/features/sessions/OccurrenceCard.tsx src/features/sessions/CircuitHeader.tsx src/features/sessions/CycleHeader.tsx src/features/sessions/CarrierDurationSheet.tsx` : **vide**.
- `ExecutionParametersSheet.tsx` : seul changement, `export` ajouté sur `UNIFORM_DURATION_BOUNDS` / `UNIFORM_REPETITIONS_BOUNDS` (annoté) — aucun comportement modifié.
- `FormatModelScreen.tsx` : le Déroulé (`TimelineFrame`, `groupedBlocks`, `movementShade`, constantes et styles) est déplacé tel quel
  dans `FormatTimelineFrame.tsx` et importé ; seul ajout au composant : une prop facultative `containerStyle` (absente dans
  `FormatModelScreen`, rendu identique). Suites `FormatModelScreen.c3` et `.tableauUnique` (testIDs `format-timeline*`) vertes.
- Règle Q8 et aller-retour D-626 : `formatObject.step1` 63/63 (dont les aller-retours exacts), `formatObject.step3` (moteur) 70/70.
- Primitive native : la saisie en place utilise `KeyboardField` (TextInput natif, `number-pad`) et la barre rattachée
  `InputAccessoryView` de `KeyboardAccessoryBar` ; la durée du repos utilise `InlineDurationField` existant. Aucune réimplémentation.

## Constats et réalisations

### A — D-638, ligne « Repos entre les tours » (commit `9ff239050`)

- **Constat** : la valeur existe en base (`tours.recovery_seconds`, migration 046) et dans le modèle à Formats, mais l'ancien modèle
  (brouillon, relecture des séances sans Format, instantané v1) ne la portait pas ; à chaque écriture la règle Q8 la recalculait
  (Récupération du dernier exercice). Aucune migration n'est nécessaire.
- **Réalisé** : `StructureCircuit.recoverySeconds` (facultatif) ; `legacyToFormatStructure` préfère la valeur propre à Q8 ;
  `formatToLegacy` et `assembleLegacyStructure` (relecture SQLite) la portent quand elle diffère de Q8 (`ownCircuitRecovery`) ;
  `createSessionSnapshot` la recopie ; `setLayoutCircuitRecovery` (0..5999 s) ; signature de modification du brouillon.
- **Moteur** : le moteur (`composedExpansion`, Q8) lit déjà `recoverySeconds` du Circuit à Formats et le joue entre deux passes ; la
  valeur lui parvient désormais par l'instantané — moteur inchangé (test : récupérations jouées 45, 45 puis 20 pour 3 tours).
- **Écran** : `CircuitRestLine` (nouveau, aucun composant existant ne dessinait cette ligne : recherches « entre les tours »,
  `restBetweenRounds`, `recoverySeconds` dans `features/sessions`) — sablier « Récupération » existant du manifeste (`recovery-hourglass`)
  dans un rond de 20 sur le rail, libellé à l'abscisse du texte des cartes, trait de 1,33 `#7A7A80`, pastille « Valeur modifiable »
  existante (`EditableValuePill`, extraite de `BoundaryStep` sans changement). Toucher : saisie en place existante (`InlineDurationField`,
  clavier numérique + barre Fermer), la même que la durée d'un Circuit porteur et les bornes de la Séance.
- **Écart avec la consigne** : la consigne parlait de « roulette native existante » ; dans la Composition, les durées se saisissent au
  clavier depuis la décision de Hermann du 06/11/2026 (roulettes remplacées). La primitive réutilisée est donc la case de saisie en place.
- **Ligne affichée** pour un Circuit standard de plusieurs tours ; absente pour un tour, un Circuit porteur ou un EMOM « À la suite »
  (devenus Formats : leur repos est un réglage du Format).

### B — D-641, contrôle Liste | Déroulé (commit `1e7d89ff5`)

- Puce Étiquette retirée de `CompositionContextHeader` (styles et props annotés) ; plus d'accès à `LabelPickerModal` depuis la
  Composition (modale conservée, ses tests inchangés) ; référentiel des Étiquettes de l'écran retiré avec la puce. L'Étiquette déjà
  affectée (`draft.labelId`) est réenregistrée telle quelle.
- Contrôle : `SegmentedControl` partagé, variante standard (« Liste » à gauche, sélectionnée par défaut), cadre de 146.
  **Différence signalée (D-643, composant existant fait foi)** : hauteur du segmenté standard (42) au lieu de 30, options texte au lieu
  de la pastille 72 × 24 portant un symbole de bascule.
- « Déroulé » : `CircuitFormatTimeline` sous l'en-tête des Circuits issus d'un format (replié ou non) — réponses reconstruites par
  `modelStateOfCircuit` (« Modifier le format ») puis `modelTimeline`, rendu `TimelineFrame` de la page du format.
  **Rien n'est affiché** pour un Circuit sans modèle d'origine (composé à la main, porteur ancien) ni pour un exercice formaté seul
  (aucun modèle à partir duquel calculer le déroulé), ni si la reconstruction échoue.

### C — D-642, saisie en place (commit `c748928a6`)

- Toucher une carte d'exercice **complète, à séries identiques, en Répétitions ou Durée, hors format** la déplie dans la liste
  (`InlineExerciseParameters`) : « Séries » et « Répétitions » (ou « Durée »), focus sur Séries à l'ouverture ; second toucher : repli.
  Plus de feuille ni de voile pour ces cartes.
- Clavier : `KeyboardField` (cellules de la feuille, `cellInteger` / `cellDuration`) + `KeyboardAccessoryBar` rattachée
  (`KeyboardAccessoryContext`, primitive `InputAccessoryView`) : Précédent / Suivant entre les deux champs, Fermer.
- Règles : mêmes que la feuille — `openSheetDraft` (N hérité d'un Circuit de séries : Séries en lecture), `setSeriesCount`,
  `setUniformTarget`, `cellIntegerValue` / `cellDurationSeconds`, bornes de la Cible commune de la feuille, `validateForSave` avec la
  ligne de base d'ouverture, puis application par la règle du ✓ de la feuille, extraite sans changement
  (`withAppliedExerciseParameters`, utilisée par la feuille et par la saisie en place).
- Contenu remonté : mesure du panneau et défilement de la Composition si le champ passe sous le clavier (mécanisme d'`InlineDurationField`),
  réserve de la hauteur du clavier sous la liste.
- **Restent dans la feuille existante** (ouverte par « Tous les paramètres » depuis la carte dépliée) : phases, charges, côtés, cadence,
  récupération, durée de l'exercice, séries variables. **Feuille directe inchangée** pour les cartes « à compléter », « à vérifier »,
  à défauts du Profil en attente, à séries variables, et les membres d'un format (Tabata, Superset, porteurs, départ rapide).

### Complément — D-642 formats en place : `SCOPE_EXPANSION_REQUIRED`

Aucun format n'a pu être déplié en place sans refonte ; la feuille (membres) et la page du format (« N tours · … ») restent pour **tous
les formats** (AMRAP, EMOM, For time, Death by, Tabata, 30/30, HIIT, Superset, Renforcement, Progression, Jusqu'à l'échec) :

- les tableaux (`FormatTables.tsx` : `AmrapTable`, `DeathByTable`, `ObjectivePauseTable`, `SeriesTable` ; `ForTimeBlocks.tsx`) ne sont
  pas autonomes : ils reçoivent un état de questionnaire (`ModelAnswers`, `ModelMovement`), des liaisons de cellules (`CellBinding`,
  ordre Précédent / Suivant `tableCellOrder`), des accès de lignes (`RowKit`, `SeriesAccess`), des dialogues d'arrondi, et
  l'enregistrement en place `applyModelReedit` — tout cela vit dans `FormatModelScreen.tsx` (~3 000 lignes) ;
- côté membres, les lignes de format de la feuille (`format.rows`, intervalles EMOM, À l'échec imposé du Death by…) font partie de la
  machine d'état interne d'`ExecutionParametersSheet`.

Les déplier en place demande d'extraire le contrôleur du récapitulatif de `FormatModelScreen` (ou celui de la feuille) en composant
partagé : refonte d'écrans de format hors Composition, interdite par la consigne. Proposition : lot dédié « contrôleur de récapitulatif
de format partagé » (extraction sans changement de rendu, puis hôte en place dans la Composition), à autoriser explicitement.

## Tests

Aucun Jest complet (mémoire de la machine, Metro de recette actif) : `tsc` puis suites touchées une par une, `--maxWorkers=1`.

- `npx tsc --noEmit` : OK (aucune erreur), après chaque point. ESLint des fichiers créés ou modifiés : aucune erreur ni alerte.
- Nouveaux tests : `src/domain/sessions/__tests__/circuitRecovery.d638.test.ts` 5/5 (valeur affichée, aller-retour écriture /
  relecture, Q8 inchangée, instantané + moteur : récupérations 45, 45, 20) ; `src/infrastructure/database/__tests__/circuitRecovery.d638.test.ts`
  1/1 (SQLite réel : écriture, relecture dans le brouillon, modification, relecture) ;
  `src/features/sessions/__tests__/CompositionScreen.arbitrages0312.test.tsx` 9/9 (D-638 ligne, 0 sans repos, saisie ; D-641 absence
  de la puce, contrôle, bascule Déroulé ; D-642 dépliage / repli, saisie Séries et Répétitions, barre Précédent / Suivant / Fermer et
  « Tous les paramètres », carte « à compléter » inchangée).
- Suites existantes, vertes : `formatObject.step1` 63/63, `sessionSnapshot.d2` 5/5, `SessionDraft` 67/67, `layoutOperations.b1b` 6/6,
  `formatObject.step3` (moteur) 70/70, `SqliteSessionRepository` 102/102, `migration046.formatObject` 9/9, `copiesAndSnapshots.story13`
  14/14, `shared/i18n/index` 57/57, `translationParity` 1/1, `hardcodedUserText` 1/1, `visualAssets` 8/8, `FormatModelScreen.c3` 27/27
  (32 ignorés, préexistants), `FormatModelScreen.tableauUnique` 48/48, `FormatsWindow.c2` 5/5, `CompositionScreen.b1b` 10/10, `.b2`
  21/21, `.b3` 6/6, `.b4` 8/8, `.b4b` 10/10, `.b5` 8/8, `.b6` 7/7, `.tdepli` 7/7, `.circuitActions0411` 9/9, `.emom0711` 2/2,
  `.recette3circuits` 6/6, `.amrapRepetitions0212` 3/3, `.carteExercice0811` 6/6, `.forTimeRepetitions` 3/3, `.r7` 1/1, `.recette2` 5/5,
  `.recette2composition` 63/63, `.supersetLimit` 8/8, `.d608` 9/9, `.recette2lot3` 6/6, `recette3.circuits` 7/7,
  `CompositionExerciseFlow.integration` 5/5, `CompositionPausesFlow.integration` 3/3, `CompositionSaveFlow.integration` 3/3,
  `ExerciseEditingPaths.integration` 21/21.
- `CompositionScreen.test.tsx` : après B, 429 réussis, 2 ignorés (annotés D-641), 1 échec connu (T01-S10, « modale plein écran …
  Démarrer », préexistant) ; après C, 426 réussis et 4 échecs — l'échec connu et 3 tests qui ouvraient la feuille par la carte,
  adaptés à D-642 puis relancés à part : verts.
- Tests adaptés (assertions ciblées, annotées « remplacé le 03/12/2026 ») : `CompositionScreen.test.tsx` (puce Étiquette, carte →
  feuille ×3), `.d608` ×2, `.recette2lot3` ×1, `CompositionPausesFlow.integration` ×2 (feuille ouverte par « Tous les paramètres »),
  `shared/i18n/index.test.ts` (clé ajoutée).
- Non exécutés : Jest complet ; suites de `src/features/execution` et `ExerciseScreen` (aucun fichier touché ; échecs connus
  ExerciseScreen ×3 et PRE-8 E.7 non concernés). Le test « Demande de Hermann du 29/10/2026 — carte à compléter » n'est pas touché : la
  carte « à compléter » garde l'ouverture directe de la feuille.

## Synchronisation code / documentation

Classe **B** (décisions explicites de Hermann du 03/12/2026), commit `b0de73bff` : registre ch07 (réponses textuelles sous D-638, D-641,
D-642, état d'implémentation), DSF Circuit / Cycle / Liste / Déroulé §1, §4, §5, ch13 (contrat de la Composition, contexte d'entrée et
contenu de la modale Étiquettes), ch06 (puce Étiquette). Textes d'origine conservés, annotations datées. Classe D pour les extractions
sans effet (`TimelineFrame`, `EditableValuePill`, `withAppliedExerciseParameters`, export des bornes) : rien à documenter.

## À CLARIFIER

1. D-638 — Circuit de plusieurs tours sans repos : ligne affichée à 0′00″, modifiable (choix technique).
2. D-638 — Circuit sans valeur propre (créé dans la Composition) : la ligne montre la Récupération du dernier exercice (règle Q8) ; tant
   que la valeur du Circuit égale cette Récupération, elle reste implicite (aller-retour D-626 exact) et suit une modification de la
   Récupération du dernier exercice.
3. D-641 — rendu du contrôle : segmenté standard (hauteur 42, deux libellés) au lieu de la pastille 72 × 24 à symbole de bascule de Figma.
4. D-641 — emplacement du Déroulé : sous l'en-tête du Circuit issu d'un format (replié ou non), à l'abscisse du texte des cartes.
5. D-642 — « Fermer » range le clavier, la carte reste dépliée (second toucher pour replier) ; libellé et place du lien
   « Tous les paramètres » choisis sans maquette.
6. D-642 — formats en place : `SCOPE_EXPANSION_REQUIRED` (ci-dessus).

## Cas de recette proposés (une ligne par test, comportement observable)

| Id | Cas |
|---|---|
| A1-repos | Circuit de 3 tours : sa dernière ligne est « Repos entre les tours » avec une durée à droite ; un Circuit d'un tour n'en a pas. |
| A2-repos-saisie | Toucher la ligne du repos : la durée passe en saisie au clavier ; saisir 1′30″ puis Fermer : la ligne affiche 1′30″, la récupération du dernier exercice est inchangée. |
| A3-repos-enreg | Enregistrer, rouvrir la séance : le repos entre les tours affiche toujours 1′30″. |
| A4-repos-exec | Lancer la séance : entre deux tours, la récupération jouée est 1′30″ ; après le dernier tour, celle du dernier exercice. |
| A5-repos-zero | Circuit de 2 tours sans aucune récupération : la ligne affiche 0″ et se modifie. |
| B1-etiquette | Zone de contexte : plus de puce Étiquette ; à sa place « Liste / Déroulé », Liste sélectionnée. |
| B2-deroule | Toucher « Déroulé » : un Tabata (ou autre Circuit issu d'un format) montre son déroulé sous son en-tête ; un Circuit composé à la main n'en montre pas ; « Liste » le retire. |
| B3-etiquette-gardee | Séance qui avait une Étiquette : modifiée puis enregistrée, elle garde son Étiquette (visible au Catalogue). |
| C1-depli | Toucher une carte d'exercice complète : elle se déplie dans la liste (Séries, Répétitions), sans feuille ni voile ; le clavier numérique s'ouvre sur Séries. |
| C2-saisie | Saisir 4 séries, Suivant, 12 répétitions, Fermer : la carte affiche 4 × 12. |
| C3-precedent | Sur Répétitions, Précédent ramène sur Séries. |
| C4-visible | Carte en bas de liste : à l'ouverture du clavier, la liste remonte et le champ reste visible au-dessus de la barre. |
| C5-repli | Toucher de nouveau la carte : elle se replie. |
| C6-tous | « Tous les paramètres » ouvre la feuille habituelle des paramètres de cet exercice. |
| C7-a-completer | Carte rouge « Paramètres à compléter » : son toucher ouvre toujours directement la feuille. |
| C8-format | Carte d'un exercice d'un Tabata ou d'un EMOM : son toucher ouvre toujours la feuille (format non déplié en place). |

## Vérifications sur iPhone

Ligne « Repos entre les tours » (sablier encerclé sur le rail, trait, saisie au clavier et remontée) ; contrôle Liste | Déroulé (bascule,
Déroulé sur un Tabata, rien sur un Circuit composé à la main) ; dépliage en place (clavier numérique, barre Précédent / Suivant / Fermer
rattachée, champ visible au-dessus du clavier, repli) ; « Tous les paramètres ». Une suite verte ne remplace pas cette validation.

## Fichiers modifiés

- Domaine : `src/domain/sessions/structure.ts`, `formatObjectConversion.ts`, `layoutOperations.ts`, `sessionSnapshot.ts`, `SessionDraft.ts`.
- Stockage : `src/infrastructure/database/repositories/SqliteSessionRepository.ts` (relecture de l'ancienne forme).
- Écran : `src/features/sessions/CompositionScreen.tsx`, `CompositionContextHeader.tsx`, `CompositionSequence.tsx`, `FormatModelScreen.tsx`,
  `useMovementExerciseIntake.tsx`, `src/features/activities/ExecutionParametersSheet.tsx` (export de deux constantes).
- Nouveaux : `src/features/sessions/CircuitRestLine.tsx`, `FormatTimelineFrame.tsx`, `InlineExerciseParameters.tsx`.
- Textes : `src/shared/i18n/resources/fr.ts`, `enScreensComposition.ts`.
- Tests : `src/domain/sessions/__tests__/circuitRecovery.d638.test.ts`, `src/infrastructure/database/__tests__/circuitRecovery.d638.test.ts`,
  `src/features/sessions/__tests__/CompositionScreen.arbitrages0312.test.tsx` (nouveaux) ; `CompositionScreen.test.tsx`, `.d608`,
  `.recette2lot3`, `CompositionPausesFlow.integration`, `src/shared/i18n/index.test.ts` (adaptés).
- Documentation : registre ch07, ch13, ch06, `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` ; ce rapport.
- Icônes : aucune nouvelle (sablier « Récupération » existant du manifeste).

## Commits

| Commit | Contenu |
|---|---|
| `9ff239050` | A — D-638, ligne « Repos entre les tours » (+ squelette du rapport, PRESERVE / CHANGE / FORBIDDEN) |
| `1e7d89ff5` | B — D-641, contrôle Liste \| Déroulé |
| `c748928a6` | C — D-642, carte d'exercice dépliée en place |
| `b0de73bff` | Documentation, classe B |
| (ce commit) | Rapport final |

« D-642 formats en place » : aucun commit de code (arrêt `SCOPE_EXPANSION_REQUIRED`, voir plus haut).

## État Git

Branche `feat/composition-arbitrages-0312`, départ `34c9c12e9`, aucun merge, rebase, reset ni push ; aucune autre branche ni
`C:\Dev\KODJO-SERVE` touchés. Arbre propre après le commit du rapport.
