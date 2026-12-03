# 2026-12-03 — COMPOSITION-CIRCUIT-CYCLE — en-têtes de Circuit et de Cycle, Liste / Déroulé, clavier des séries

## Identifiant et objectif

- Mission : COMPOSITION-CIRCUIT-CYCLE (Hermann, 03/12/2026) — « développer les nouveaux écrans de Composition en réutilisant strictement l'existant ».
- Sources : `docs/PROMPT-CLAUDE-CODE-COMPOSITION-CIRCUIT-CYCLE-ABANDON-2026-12-02.md` (Partie 0 comprise), `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`, registre ch07 (D-618 à D-626) — lus sur `origin/docs/planification-grille-creneaux` @ `9a41119cf`, sans fusion. `PROMPT-CLAUDE-CODE-ABANDON-FORMAT-2026-12-02.md` lu pour le contexte seulement.
- Branche : `feat/composition-circuit-cycle` (worktree `C:\Dev\KODJO-COMPO`), départ `9731fc209` (recette `recette/agenda-axe-20261124`).

## Étape 1 — Inventaire 0.1 (aucun code modifié)

Ce commit ne contient que ce rapport. Les sections « Modifications », « Tests » et « Commit final » sont complétées par les commits suivants.

### Table de renumérotation (branche docs → recette)

Comparaison entrée par entrée avec le registre de la recette (`9731fc209`) : aucun des numéros D-618 à D-625 de la branche docs ne désigne la même décision sur la recette (D-618 à D-627 y sont les décisions « Format objet », douleur, vidéo…).

| Branche docs | Contenu | Recette | Motif |
|---|---|---|---|
| D-618 | En-tête de Circuit et repos entre les tours | **D-638** | numéro pris (Structure et Format conteneur) |
| D-619 | Cycle (position, alignement des compteurs) | **D-639** | numéro pris (AMRAP sans blocs) |
| D-620 | Durées de Circuit et de Cycle en gris | **D-640** | numéro pris (Formats dans un circuit) |
| D-621 | Zone de contexte : Liste / Déroulé | **D-641** | numéro pris (EMOM) |
| D-622 | Saisie des séries au clavier | **D-642** | numéro pris (entrée/sortie d'un format) |
| D-623 | « Passer » en pause | **D-635** | même décision (abandon de format, réécrite « Passer ») — mission ABANDON, hors périmètre |
| D-624 | Symbole « Fait » | **D-637** | réservé par la session principale — mission ABANDON, hors périmètre |
| D-625 | Réutilisation des écrans de référence | **D-643** | numéro pris (précisions du Format) |
| D-626 | Exercice formaté dans un Circuit (ARB-27) | **D-636** | même décision, déjà livrée (`962af8073`) |

### Inventaire par écran

Légende des actions : rien / réutiliser en l'adaptant / signalé (non appliqué) / nouveau (avec preuve de recherche).

#### « Exercice, format et circuit repliés (déroulé affiché / masqué) » `13531:24258`, `13635:24341`

| Élément | Existant (chemin) | Conforme / écart | Action |
|---|---|---|---|
| En-tête de Circuit, ligne 1 (repère, chevron, « Circuit », compteur, durée) | `src/features/sessions/CircuitHeader.tsx` (`CircuitHeader`, `CountStepper`, `useContainerColumns`) | écart D-638 : nature sur la ligne 1 (« N tours · groupées ») | réutiliser en l'adaptant : nature déplacée sur une ligne 2, même menu natif `CircuitNatureMenu` |
| Ligne 2 « Séries groupées / alternées » | `CircuitNatureMenu.tsx` (menu natif iOS), libellés `circuit.natureAdjective`, options « Séries groupées / alternées » | écart D-638 (absente) | réutiliser : même déclencheur, préfixe « Séries » (texte) |
| Chiffre de « N tours » Inter Bold 18 bleu, unité 13 | `CountStepper` (`type.compactCardTitle` SemiBold 15) | écart D-638 | réutiliser en l'adaptant (style du chiffre) |
| Durée du Circuit en gris `rgb(172,175,194)` | `CircuitHeader` style `duration` (noir) | écart D-640 | réutiliser : jeton ajouté dans `tokens.ts` |
| Ligne « Repos entre les tours » (sablier encerclé sur le rail, durée modifiable) | stockage `tours.recovery_seconds` (migration 046, `SqliteSessionRepository`), modèle `formatObject.ts` (`recoverySeconds`) ; **absent** du brouillon d'édition (`SessionDraft`, `SessionStructure`, `CompositionScreen`) — recherches `recoverySeconds`, `entre les tours`, `restBetweenRounds` | écart D-638 | **signalé, non appliqué** : `SCOPE_EXPANSION_REQUIRED` (voir § Écarts signalés) |
| Repères et rail | `compositionRail.ts`, `CompositionScreen.tsx` (anneau centré sur la ligne d'en-tête `onRowLayout`) | conforme (rail inchangé, DSF « Inchangé ») | rien |
| Contrôle Liste │ Déroulé (146 × 30, pastille 72 × 24) | recherche `shared/ui` et catalogues : `ListGridToggle.tsx` (Liste/Grille 56 × 24), `SegmentedControl.tsx`, `SessionViewToggle.tsx` — aucun « Liste │ Déroulé » | écart D-641 (absent) | **signalé, non appliqué** (voir § Écarts signalés) |
| Illustrations de déroulé sur les cartes (AMRAP, EMOM) | `domain/sessions/formatTimeline.ts` (calcul depuis les réponses du questionnaire), rendu dans `FormatModelScreen.tsx` seulement ; aucune carte de Composition ne l'affiche | écart D-641 (absent des cartes) | **signalé, non appliqué** |
| Puce Étiquette | `CompositionContextHeader.tsx` (`labelChip`) → `LabelPickerModal` ; seul point d'accès (`onOpenLabelPicker`, `CompositionScreen.tsx` l. 4910) | à remplacer selon D-641 | laissée en l'état (prompt : seul accès) — À CLARIFIER |
| Carte d'exercice (deux lignes) | `OccurrenceCard.tsx` (D-617) | contenu Figma illustratif (D-643) | rien |
| Compte à rebours, durée de séance, bouton Créer, Continuer | `CompositionContextHeader.tsx`, `FloatingCreateButton.tsx`, `PrimaryActionZone.tsx` | conformes | rien |

#### « Format EMOM déplié dans un circuit » `13531:24564`, « … mouvement déployé » `13650:24348`

| Élément | Existant | Conforme / écart | Action |
|---|---|---|---|
| Cycle au-dessus des formats et du Circuit, « Cycle A », « N passage(s) », durée | `CycleHeader.tsx` (`CountStepper` partagé, `useContainerColumns`) | position conforme ; écart D-639 : chiffre calé à droite dans 18 pt (bord gauche variable) | réutiliser : chiffre calé à gauche (même bord gauche que « N tours », colonnes mesurées communes) |
| Durée du Cycle en gris `rgb(150,154,182)` | `CycleHeader` style `duration` (noir) | écart D-640 | réutiliser : jeton |
| Espace avant la 1ʳᵉ carte : 57 sous la bande du Circuit | `CompositionScreen.tsx` (`CIRCUIT_PADDING_VERTICAL` 14, `CIRCUIT_GAP` 9) | 14 + 18 + ligne 2 (16) + 9 = 57 dès que la ligne 2 existe | rien de plus |
| Espace de 50 sous la bande du Cycle, bandes réduites | `CompositionScreen.tsx` (marges du Cycle) | écart D-639, mesure de référence ambiguë | **signalé, non appliqué** (À CLARIFIER) |
| Format EMOM déplié dans la liste (tableau en place) | `FormatTables.tsx`, `ForTimeBlocks.tsx`, feuille `ExecutionParametersSheet` | dépliage en place dans la Composition : absent (feuille) | signalé (même cause que D-642) |

#### « Nombre de séries : clavier numérique » `13547:24251`, « Répétitions : clavier numérique » `13745:24860`

| Élément | Existant | Conforme / écart | Action |
|---|---|---|---|
| Barre du clavier, 4 emplacements égaux, Précédent 2, Suivant 3, Fermer 4, emplacement 1 vide | `features/activities/KeyboardAccessoryBar.tsx` (D-447 : 4 emplacements égaux ; 1 = « À l'échec » ou vide réservé ; primitive native `InputAccessoryView`) | conforme pour les champs Séries et Répétitions (emplacement 1 vide hors cellule Cible) ; rendu des boutons (fond blanc, Fermer bleu plein) ≠ Figma (textes seuls) | rien ; différence de rendu signalée (D-643 : composant existant fait foi) |
| Saisie sans feuille, sans voile, sans barre d'action ; contenu remonté de 56 | paramètres d'un exercice édités dans `ExecutionParametersSheet.tsx` (`presentation="compositionCard"` : feuille + voile) via `useMovementExerciseIntake.tsx` ; aucun dépliage en place dans `CompositionScreen.tsx` | écart D-642 | **signalé, non appliqué** : `CHANGE_REQUEST_REQUIRED` |
| Clavier numérique iOS | `KeyboardField.tsx`, `useSheetKeyboard.ts` | conforme (clavier iOS gardé) | rien |

#### Écrans « à vérifier seulement »

`13531:24738`, `13543:24368`, `13574:24318`, `13590:24362`, `13608:24324`, `13627:24347`, `13664:24286`, `13677:24309`, `13685:1333`, `13685:1528`, `13703:24378`, `13706:24547`, `13705:24401`, `13705:24627`, `13705:24858`, `13705:25071`, `13705:25289` : tableaux de format et exercice libre déjà développés (`FormatModelScreen.tsx`, `FormatTables.tsx`, `ForTimeBlocks.tsx`, `ExecutionParametersSheet.tsx`, `FreeExerciseScreen.tsx`). Écart commun observé : ces écrans montrent le dépliage **en place** dans la liste de Composition, alors que l'existant ouvre une feuille — même cause que D-642, signalé, non appliqué. Contenu des cartes illustratif (D-643). Aucun écart propre à D-638–D-642 dans les tableaux eux-mêmes.

#### Hors périmètre

- D-635 (« Passer » en pause) et D-637 (« Fait ») : mission ABANDON (`C:\Dev\KODJO-ABANDON`), `src/features/execution` non touché. Point 7 de la Partie 1 du prompt : confié à l'autre mission.
- D-636 (ex-D-626, Exercice formaté dans un Circuit) : déjà livré (`962af8073`), cas C1 / C2 déjà couverts.

### Écarts signalés, non appliqués

1. **Repos entre les tours (D-638)** — `SCOPE_EXPANSION_REQUIRED`. La valeur existe en stockage (`tours.recovery_seconds`) et dans le modèle « Format objet », mais n'est portée ni par le brouillon d'édition (`SessionDraft`, `SessionStructure`) ni par l'écran ; dans la Composition, le repos entre deux tours est aujourd'hui la récupération du dernier exercice du Circuit, affichée sur sa carte (D-617). Afficher et modifier la ligne exige de faire transiter cette valeur par le brouillon et l'enregistrement (modèle d'édition, hors PRESERVE) et de trancher quelle valeur la ligne montre (récupération du circuit ou du dernier exercice). Aucun stockage créé.
2. **Contrôle Liste │ Déroulé (D-641)** — `SCOPE_EXPANSION_REQUIRED`. Ni le contrôle (146 × 30) ni les illustrations de déroulé sur les cartes n'existent ; `formatTimeline.ts` calcule le déroulé depuis les réponses du questionnaire, pas depuis un Format enregistré. De plus la puce Étiquette est le seul accès à `LabelPickerModal` : elle est laissée en l'état (À CLARIFIER), donc le contrôle n'a pas d'emplacement décidé.
3. **Saisie des séries sans feuille (D-642)** — `CHANGE_REQUEST_REQUIRED`. L'existant édite les paramètres dans une feuille (`ExecutionParametersSheet`, voile, en-tête) ; la cible déplie la carte en place dans la liste de Composition. C'est une substitution de composant d'écran, pas un réglage. La barre du clavier, elle, est déjà conforme.
4. **Espace de 50 sous la bande du Cycle (D-639)** — À CLARIFIER : point de mesure de « la bande » non défini dans la DSF ; le Circuit atteint 57 par construction.
5. **Rendu des boutons de la barre du clavier** — différence Figma / composant existant (D-643 : le composant fait foi).
6. **Ligne des noms du Circuit replié** — la DSF ne dit rien du Circuit replié (« pas de troisième ligne ») ; la ligne des noms existante (ARB-12) est conservée sous la ligne de nature. À CLARIFIER.

### PRESERVE / CHANGE / FORBIDDEN (établis avant modification)

- PRESERVE : modèle et stockage (`domain/sessions/*`, `infrastructure/*`), calculs de durée, de tours et de passages, gestes (appui, appui long, glissé, placement), accessibilité (valeurs « N tours » / « N passages » annoncées avec l'unité), carte D-617, claviers AMRAP et Progression, `KeyboardAccessoryBar`, modale Étiquettes et sa puce, feuilles existantes, rail.
- CHANGE : présentation de l'en-tête de Circuit (nature en ligne 2, chiffre Bold 18), alignement du chiffre (Circuit et Cycle), couleurs des durées de Circuit et de Cycle, jetons correspondants.
- FORBIDDEN : remplacer une primitive native, toucher calculs ou stockage, réécrire les tests en masse, toucher `src/features/execution`.

## Étape 2 — Écarts appliqués (D-638 à D-640)

Commit code `43f5a4648`, commit documentaire `f0d17ba4f`.

| Écart | Composant réutilisé | Modification |
|---|---|---|
| D-638 : nature en seconde ligne (« Séries groupées / alternées ») | `CircuitHeader.tsx` (`CircuitNatureLine`, déclencheur `CircuitNatureMenu` inchangé, menu natif iOS conservé) | adjectif et point médian retirés de la ligne 1 ; ligne 2 à l'abscisse du nom (chevron + 8) ; cible de la nature : déborde de 9 vers le bas seulement (jamais sur la ligne du nom) ; préfixe `circuit.natureLinePrefix` (fr « Séries », en « Sets ») |
| D-638 : chiffre « N tours » Inter Bold 18 bleu | `CountStepper` (partagé avec `CycleHeader`) | jeton `type.containerCount` (Bold 18/22) |
| D-638 : aucune information de repos dans l'en-tête | — | conforme (aucune avant non plus) |
| D-639 : même bord gauche sur le chiffre | `CountStepper`, colonnes mesurées `useContainerColumns` | chiffre calé à gauche, plus de largeur réservée de deux chiffres ; références de la colonne du compteur sans adjectif |
| D-640 : durées en gris | `CircuitHeader` (Circuit standard et issu d'un format), `CycleHeader` | jetons `colors.circuitDurationMuted` `#ACAFC2`, `colors.cycleDurationMuted` `#969AB6` ; durées des Circuits porteurs (valeurs modifiables bleues) et des cartes inchangées |
| Espace de 57 sous la bande du Circuit | `CompositionScreen.tsx` inchangé | 14 + 18 + 16 + 9 = 57 par la ligne 2 |

Documentation (classe B) : registre ch07 (sections D-638 à D-642 et D-643, mention de renumérotation, état d'implémentation), `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` (copié, renuméroté), annotations du ch13 (CE composition, puce Étiquette), `KODJO-Composition-conteneurs-2026-10-28.md`, `DSF-CARTE-EXERCICE-DEUX-LIGNES-2026-11-29.md` (patch du commit docs `44302427b`, numéros réécrits). Classe D : jetons au ch12.

## PRESERVE démontré

`git diff 9731fc209..HEAD --stat -- src/domain src/infrastructure src/features/execution src/features/activities src/features/sessions/CompositionScreen.tsx src/features/sessions/OccurrenceCard.tsx src/features/sessions/CompositionContextHeader.tsx src/features/sessions/CircuitNatureMenu.tsx src/features/reference-data` : vide (modèle, stockage, calculs, exécution, clavier et sa barre, carte D-617, puce et modale Étiquettes, menu natif). Gestes : `onPress` / `onLongPress` du nom, du chevron et de la durée inchangés ; accessibilité : valeur « N tours » / « N passages » annoncée avec l'unité (testé). Tests modifiés : assertions ciblées seulement (4 tests de `CircuitHeader.test.tsx`, 1 de `CompositionScreen.test.tsx`, 1 de `recette3.circuits.test.tsx`, 1 de `i18n/index.test.ts`), textes d'origine annotés.

FORBIDDEN respecté : aucune primitive native remplacée, aucun calcul ni stockage touché, `src/features/execution` intact.

## Tests

- `npx tsc --noEmit` : OK (aucune erreur).
- Jest ciblé `--maxWorkers=1 src/features/sessions src/domain/sessions src/shared` : **interrompu par Claude Code (mémoire du système critique)** après 13 suites ; non relancé (consigne). Résultat partiel : 10 PASS ; FAIL `ExerciseScreen` ×3 (connus), `CompositionScreen` T01-S10 (connu) et 2 échecs dus à la mission, corrigés.
- Relancés un par un ensuite, tous verts sauf échecs connus : `CircuitCycleHeader.d638` 5/5 (nouveau), `CircuitHeader.test` 44/44, `CircuitHeaderCarrier.c4` 5/5, `CompositionScreen.test` 430/431 (échec connu T01-S10), `CompositionScreen.b1b` 10/10, `.b3` 6/6, `.d608` 9/9, `.emom0711` 2/2, `.tdepli` 7/7, `CompositionExerciseFlow.integration` 5/5, `compositionCard.d582` 7/7, `recette3.circuits` 7/7, `CatalogueScreen.cat1` 11/11, `SessionCard` 36/36, `shared/i18n/index.test` 57/57, `shared/ui/__tests__/tokensSpecification` 4/4.
- Non exécutées : les autres suites de `src/features/sessions`, `src/domain/sessions` (aucun fichier touché) et `src/shared` (hors i18n et jetons), à cause de l'arrêt mémoire.

## À CLARIFIER

1. Emplacement du point d'entrée de l'Étiquette (D-641) — la puce reste le seul accès.
2. Valeur de la ligne « Repos entre les tours » : récupération du circuit (`tours.recovery_seconds`) ou récupération du dernier exercice (actuelle, sur sa carte) ; autorisation de la faire transiter par le brouillon d'édition.
3. Point de mesure des 50 pt sous la bande du Cycle (D-639).
4. Circuit replié : ligne des noms conservée sous la ligne de nature (trois lignes) — à confirmer.
5. D-642 : remplacement de la feuille de paramètres par un dépliage en place (CHANGE_REQUEST_REQUIRED).

## Vérifications sur iPhone

En-tête de Circuit sur deux lignes et lisibilité ; toucher de « groupées » (menu natif) sans déclencher le repli, toucher de « Circuit » qui replie ; chiffre Bold 18 centré sur la ligne de la durée ; alignement de « N tours » et « N passages » (1 et 10) ; durées en gris ; Circuit replié (hauteur, ligne des noms) ; rail et anneau du Circuit ; Circuit issu d'un format (nature qui ouvre la page du format) ; Circuit porteur. Une suite verte ne remplace pas cette validation.

## Cas de recette

Rendus à la session principale (le cahier n'est pas modifié par cette mission). A5, A6, B1, B2 (contrôle Liste | Déroulé, saisie sans feuille) ne sont pas proposés : non livrés. A1 (ligne de repos) réduit à l'en-tête.

## État Git final

Branche `feat/composition-circuit-cycle`, commits `2c73de125` (inventaire), `43f5a4648` (code), `f0d17ba4f` (documentation), puis ce complément de rapport. Restent non suivis, hors mission : aucun.
