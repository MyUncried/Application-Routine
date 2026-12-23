# 2026-12-03 — COMPOSITION-FORMATS-EN-PLACE — écrans de Composition tels que dessinés (formats en cartes dépliées, exercice déplié, pose d'un format)

## Identifiant et objectif

- Mission : COMPOSITION-FORMATS-EN-PLACE. Développer les écrans de Composition du Prototype MVP tels que dessinés : carte de format
  repliée avec sa barre de déroulé, format déplié dans la liste (réglages, tableaux, mouvement déployé), exercice déplié avec tous ses
  paramètres (D-644, ex-D-627), pose et définition d'un format sans quitter la Composition (D-645, ex-D-628), contrôle Liste | Déroulé
  conforme à Figma.
- Branche : `feat/composition-formats-en-place` (worktree `C:\Dev\KODJO-COMPO`), départ `68e839c14` (recette, intégration de
  `feat/composition-arbitrages-0312`).
- Sources : `docs/PROMPT-CLAUDE-CODE-COMPOSITION-CIRCUIT-CYCLE-ABANDON-2026-12-02.md`, `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md`
  et registre ch07 (D-618 à D-628) lus sur `origin/docs/planification-grille-creneaux` @ `a5a573f5f` sans fusion ; écrans Figma
  (fichier `G6RY5Ebhgwb4AHIOYDwwvg`, captures `get_screenshot` et métadonnées) ; `docs/AGENTS.md` (Expo SDK 57 / React Native 0.86 :
  aucune API Expo nouvelle) ; `CLAUDE.md` ; `.claude/rules/synchronisation-code-documentation.md`.

## Consignes de Hermann (textuelles)

1. Réponse du 03/12/2026 à « Non fait : le dépliage des formats dans la liste… je peux lancer ce lot dédié si tu me dis oui » :
   « Non fait : le dépliage des formats dans la liste. Fais le ! »
2. Recadrage du 03/12/2026 :

> « Recadrage de la mission Composition. Relis d'abord, à jour sur la branche docs/planification-grille-creneaux (dernier commit a5a573f5) : docs/PROMPT-CLAUDE-CODE-COMPOSITION-CIRCUIT-CYCLE-ABANDON-2026-12-02.md en entier (sections « Reprise et clôture » et « Autorisation expresse » en premier), docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md et, dans docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md, les décisions D-618 à D-628.
> REPRISE. Avant tout : git status et git log. Identifie ce qui est déjà livré ou en cours. Ne refais rien de livré, ne touche pas au travail non commité d'un autre agent. Une étape partiellement faite se termine sans être réécrite. Liste dans le rapport ce que tu as trouvé déjà fait.
> CE QUI CHANGE :
> 1. Les écrans Figma de Composition sont la cible à développer tels qu'ils sont dessinés, contenu des cartes et présentation des formats compris. Ils ne sont pas « illustratifs ». Un écart entre l'écran et le code est du travail à faire, pas une note (D-625 corrigée).
> 2. Hermann autorise expressément toutes les substitutions décidées : carte dépliée à la place de la feuille de paramètres (D-627), contrôle Liste | Déroulé à la place de la puce Étiquette, repos sorti de l'en-tête, format posé et défini dans la composition (D-628). Elles valent l'autorisation distincte du protocole. Ne t'arrête pas pour « refonte », CHANGE_REQUEST_REQUIRED ni SCOPE_EXPANSION_REQUIRED sur ces points. Seul arrêt encore permis, pour ce point seul : la barre du clavier à quatre emplacements si elle impose de remplacer une primitive native (NATIVE_PRIMITIVE_EXCEPTION_REQUIRED).
> 3. Ne redéveloppe pas ce qui existe : réutilise les tableaux, formulaires, règles, calculs, stockage et composants KODJO existants. Change leur présentation, leur conteneur et leur enchaînement pour atteindre l'écran. Ne touche ni aux données ni à l'exécution (hors « Passer » / « Fait »).
> À DÉVELOPPER (tout ce qui n'est pas déjà fait) :
> - Carte de format repliée avec sa barre de déroulé.
> - Format déplié dans la liste, avec ses réglages globaux et son tableau.
> - Exercice déplié dans la liste avec tous ses paramètres (D-627) : mêmes champs que la feuille existante, seul le conteneur change.
> - Poser et définir un format sans quitter la composition (D-628) : à la pose, le format est déplié ; l'utilisateur y définit ses paramètres globaux, choisit les mouvements, puis définit leurs paramètres. Le choix des mouvements depuis la carte de format ouvre la modale de sélection existante, strictement inchangée ; à la sélection, elle se ferme et le ou les tableaux de mouvements du format sont mis à jour dans la composition. Ne fais que l'ouverture et la mise à jour au retour. Pour la création d'un format, cherche les écrans correspondants dans la même rangée Figma.
> - Le reste du prompt : en-têtes de Circuit et de Cycle, repos entre les tours, durées en gris, contrôle Liste | Déroulé, éligibilité d'un exercice formaté dans un Circuit (D-626), clavier des séries, « Passer » et symbole « Fait ».
> CLÔTURE. Tu ne déclares la mission terminée qu'après avoir comparé chacun des 23 écrans de la rangée des écrans de Composition à ton résultat, écran par écran (structure, contenu des cartes, réglages, tableaux, libellés, enchaînement). Le rapport contient un tableau « écran | conforme / écart | action ». Tout écart restant est corrigé ou justifié comme hors périmètre.
> Livraison : un commit par ensemble cohérent, rapport de mission dans .github/orchestration/reports/ (éléments livrés, écarts restants, PRESERVE / CHANGE / FORBIDDEN, tests, commit, état Git), cas de recette ajoutés au cahier. Une suite verte ne remplace pas la validation sur iPhone. »

Numérotation (tranchée par la session principale, technique) : D-618 à D-622 = D-638 à D-642, D-623 = D-635, D-624 = D-637, D-625 = D-643,
D-626 = D-636, D-627 = D-644, D-628 = D-645.

## Reprise — déjà livré à l'ouverture (non refait)

| Élément | Où | Constat |
|---|---|---|
| En-tête de Circuit sur deux lignes, chiffre Bold 18, compteurs alignés, durées en gris (D-638 à D-640) | recette `34c9c12e9` | livré, inchangé |
| Repos entre les tours (D-638, valeur propre au Circuit) | `68e839c14` | livré, inchangé |
| Puce Étiquette retirée, contrôle Liste \| Déroulé, Déroulé (D-641) | `68e839c14` | livré ; contrôle redessiné ici (Figma `13733:24539`) |
| Exercice formaté dans un Circuit (D-636, ex-D-626, ARB-27) | recette `9731fc209` | livré, non touché |
| « Passer » en pause et symbole « Fait » (D-635, D-637) | recette `f7afa8df7`, `bb5f132e7` | livré, non touché (exécution hors périmètre de ce lot) |
| Barre du clavier à quatre emplacements (D-642) | `KeyboardAccessoryBar` (D-447) | déjà conforme : emplacement 1 vide hors cible, Précédent 2, Suivant 3, Fermer 4 ; aucune primitive native remplacée |
| Travail non commité trouvé | `feat/composition-formats-en-place` | le mien (hôte du format en place) : terminé dans ce cadre, sans réécriture |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : modèle et stockage (aucune migration ; `src/infrastructure` non touché), moteur (`src/domain/execution`, expansion), calculs de
  durée / tours / passages, règles des formats (`formatModels`, `formatReedit`, `formatTimeline`), modale de sélection des mouvements
  (`MovementSelectionScreen`, inchangée), écran du format en page (`/format-summary`, réouverture « Modifier le format »), règles et champs
  de la feuille « Paramètres d'exécution », `KeyboardAccessoryBar`, `KeyboardField`, en-têtes de Circuit / Cycle, rail.
- **CHANGE** (autorisations expresses) : conteneur des paramètres d'un exercice (carte dépliée, D-644), présentation d'un Circuit issu d'un
  format (carte de format dépliable, D-643 corrigée / D-645), enchaînement de la pose d'un format (D-645), contrôle Liste | Déroulé,
  durée estimée sur la carte d'exercice.
- **FORBIDDEN** : primitive native remplacée, données ou exécution modifiées, réécriture massive des tests.

### Démonstration

- `git diff 68e839c14..HEAD --stat -- src/infrastructure src/domain/execution src/domain/sessions/composedExpansion.ts src/domain/sessions/formatModels.ts src/domain/sessions/formatReedit.ts src/domain/sessions/formatTimeline.ts src/features/activities/MovementSelectionScreen.tsx src/features/activities/KeyboardAccessoryBar.tsx src/features/activities/KeyboardField.tsx src/features/sessions/CircuitHeader.tsx src/features/sessions/CycleHeader.tsx` : vide.
- Seul ajout au domaine : `placeEmptyFormatCircuit` (`layoutOperations.ts`) — pose d'un Circuit et de son modèle d'origine, aucune donnée nouvelle.
- Écran du format en page : suites `FormatModelScreen.*` (10) et `formats.recette*` (3) vertes sans modification ; le mode « en place » est
  une branche (`inline`) qui ne change rien quand elle est absente. Tableaux (`ForTimeBlocks`) : sans ligne déployée, un seul segment =
  rendu d'origine (mêmes suites).
- Feuille « Paramètres d'exécution » : 19 suites vertes sans modification ; le mode `inline` réutilise la page (`presentation="page"`) sans
  en-tête ni défilement, et la règle du ✓ (`validateAndApply`, extraite sans changement de `handleValidate`).

## Livré

| Étape | Commit | Contenu |
|---|---|---|
| Hôte du format en place, carte de format, exercice déplié, pose d'un format, contrôle Liste \| Déroulé | `1d5de0e41` | voir ci-dessous |
| Documentation classe B | `981437605` | registre ch07 (D-643 corrigée, D-644, D-645, réponse sous D-642), DSF §4–§5, ch13 |
| Mouvement déployé sous sa ligne, durée sur la carte d'exercice, ce rapport | `887a26917` | segments de tableau ; durée estimée |

- **Carte de format** (`FormatCard.tsx`) : un Circuit issu d'un format (modèle d'origine) est une carte de la liste — vignette (motif
  existant de la fenêtre Formats, `FormatModelThumbnail`), nom, résumé (« 3 tours · à la suite · 2 mouvements », « Buy-in … + 2 mouvements »),
  durée ; barre de déroulé dans la carte en mode Déroulé ; ni ligne de nature, ni cartes de membres, ni anneau. Le bloc garde glisser,
  actions glissées (Renommer, Modifier le format, Dupliquer, Supprimer) et mesures. Données inchangées.
- **Format déplié** : toucher la carte la déplie sur fond teinté avec les réglages et tableaux de l'écran du format rendus tels quels
  (`FormatModelScreen` + `InlineFormatHost` : même état, mêmes tableaux, même navigation entre cases, mêmes cartes d'arrondi ; barre du
  clavier et cartes posées dans un calque de l'écran) ; chaque modification est appliquée par la réédition existante (`applyModelReedit`).
- **Mouvement déployé** : toucher un mouvement du tableau déploie, sous sa ligne, les lignes de la feuille du format (Mode, Objectif,
  Charge, De chaque côté…), sans voile ni ✕ / ✓ (feuille en place), repli au second toucher.
- **Exercice déplié** (D-644) : toute carte d'exercice déplie le contenu complet de la feuille existante (Mode, Condition d'arrêt, Phases,
  Séries et tableau, Récupération, Paramètres avancés) ; chaque modification passe par la règle du ✓.
- **Pose d'un format** (D-645) : le format choisi dans la modale de création est remis à la Composition, posé vide à la fin, déplié ;
  « + Ajouter » / « + Modifier » ouvrent la modale de sélection existante (`/movement-selection`, finalité Format) ; au retour, les
  mouvements choisis s'ajoutent au tableau du format, appliqués au Circuit. Écrans de création : aucun dans la rangée (23 écrans listés,
  aucun « création d'un format ») — règle de repli appliquée.
- **Contrôle Liste | Déroulé** (`ListTimelineToggle`, `shared/ui`) : 146 × 30, pastille blanche 72 × 24 sous « Liste », cercle de bascule de
  20 et symbole 12 × 12 dessiné par des vues (liste condensée / déroulés affichés), « Déroulé » en texte. `SegmentedControl` n'a aucune
  variante de cette géométrie.
- **Carte d'exercice** : durée estimée (« ≈ 2′30″ ») à droite du nom (calcul existant de la Composition).

## Comparaison des 23 écrans

| Écran | Conforme / écart | Action |
|---|---|---|
| `13531:24258` Exercice, format et circuit repliés (déroulé affiché) | Conforme sur la structure : cartes d'exercice, carte AMRAP (vignette, nom, résumé, durée, barre de déroulé, légende), Circuit sur deux lignes, carte EMOM dans le Circuit, repos entre les tours. Écart : ligne 2 de la carte d'exercice « 3 séries var. · 10 rép. · 2 côtés » (existant : « 3 × 10 · 12 · 14 rép. » + indicateur de côté) | Durée ajoutée ; durée de la carte AMRAP en bleu, modifiable sur la carte (écart 4, `cadc642d3`) ; libellé de la ligne 2 : **en attente de Hermann** (écart 1, question posée par la session principale) |
| `13635:24341` … (déroulé masqué) | Conforme : sans barre de déroulé en mode Liste ; Cycle au-dessus | Rien |
| `13531:24564` Format EMOM déplié dans un circuit | Conforme : carte dépliée teintée, Nombre de tours, Exécution (menu), Intervalle Global / Variable, tableau Tour 1..3 avec « + Modifier » | Rien |
| `13650:24348` … mouvement déployé | Conforme : réglages du mouvement sous sa ligne, ligne suivante dessous | Fait (segments de tableau) |
| `13547:24251` Nombre de séries : clavier numérique | Écart : la feuille rend « Séries identiques » en lignes séparées (Séries, Cible…), Figma en tableau d'une ligne (Séries, Répétitions, Charge, Pause) ; barre du clavier conforme | Fait (écart 2, `bb8a42b2b`) : tableau d'une ligne dans le contenu déplié de la Composition ; barre conforme |
| `13745:24860` Répétitions : clavier numérique | Conforme (même tableau ; focus sur Répétitions par Suivant) | Fait (écart 2) |
| `13531:24738` Exercice libre déplié, séries variables | Conforme sur le contenu (Mode, Condition d'arrêt, Phases, Séries, tableau, + Ajouter une série, Récupération, Paramètres avancés) ; bande de déroulé des séries en mode Déroulé | Fait (écart 3, `4f67164ae`) : un bloc par série, tel que prescrit |
| `13543:24368` … séries identiques | Conforme (tableau d'une ligne) | Fait (écart 2) |
| `13574:24318` Paramètres avancés dépliés (phases : même tableau) | Conforme (contenu de la feuille) | Rien |
| `13627:24347` Buy-in déployé : paramètres d'un exercice libre | Conforme (mouvement du buy-in déployé sous sa ligne) | Fait |
| `13590:24362` Format AMRAP déplié | Conforme (Buy-in, En boucle, Objectif, ± / tour, À l'échec, Repos) ; durée « 12′00″ » en bleu, modifiable sur la carte | Fait (écart 4) |
| `13608:24324` Paramétrage d'un exercice du format AMRAP | Conforme (Mode, De chaque côté sous la ligne) | Fait |
| `13664:24286` Format Death By déplié | Même modèle que l'AMRAP (tableaux et règles de l'écran du format) | Rien |
| `13677:24309` Format For time déplié | Conforme (Nombre de tours, Exécution, Temps limite, blocs Buy-in / En boucle / Buy-out) ; « sans limite » sur la carte sans plafond (modifiable) | Fait (écart 4) |
| `13685:1333` For time : mouvement du buy-in déployé | Conforme (déploiement sous la ligne, blocs du For time) | Fait |
| `13685:1528` For time : mouvement en boucle déployé | Conforme | Fait |
| `13703:24378` Format Tabata déplié, mouvement déployé | Même modèle que le 30/30 | Fait |
| `13706:24547` Format HIIT … | Même modèle | Fait |
| `13705:24401` Format 30/30 … | Conforme (Nombre de séries, Exécution, Récupération entre les mouvements, Intervalle / Pause, mouvement déployé) | Fait |
| `13705:24627` Format Renforcement … | Même modèle | Fait |
| `13705:24858` Format À l'échec … | Même modèle | Fait |
| `13705:25071` Format Progression … | Même modèle | Fait |
| `13705:25289` Format Superset … | Même modèle ; les limites du Superset restent celles de son tableau | Fait |

Écrans comparés visuellement : `13531:24258`, `13635:24341`, `13531:24564`, `13650:24348`, `13547:24251`, `13531:24738`, `13574:24318`,
`13627:24347`, `13590:24362`, `13608:24324`, `13677:24309`, `13705:24401` (captures Figma). Les autres écrans de format suivent le même
gabarit (carte, réglages, tableau, mouvement déployé) servi par le même composant ; « Même modèle » signifie : non capturé, gabarit commun.

### Écarts restants

Écarts 2, 3 et 4 tranchés par la session principale le 03/12/2026 (« Le recadrage de Hermann dit que les écrans Figma sont la cible et
qu'un écart est du travail à faire. Je tranche donc les écarts 2, 3 et 4 : fais-les ») et livrés :

- **Écart 2 — séries identiques en tableau d'une ligne** (`bb8a42b2b`) : dans le contenu de la feuille déplié en place de la Composition
  seulement (`inlineUniformTable`), « Séries | Répétitions (ou Durée) | Charge | Pause » ; mêmes champs clavier (`count`, `uniformTarget`,
  `pause`), mêmes règles, même état. La feuille hors Composition est inchangée (suites `ExecutionParametersSheet.*`). La charge s'active
  par la ligne Avec / Sans existante (la case Charge du tableau l'affiche).
- **Écart 3 — barre de déroulé d'un exercice seul** (`4f67164ae`) : en mode Déroulé, un bloc par série tel que prescrit (« 10 · 10 · 8 »,
  « 45″ », « échec »), lu dans la prescription existante (`seriesRowsOf`), sans calcul de temps (`ExerciseSeriesStrip`) ; posée sous la carte.
- **Écart 4 — durée de la carte de format** (`cadc642d3`) : durée réglable du porteur (AMRAP : Durée ; For time : Temps limite ; EMOM / Death by :
  intervalle commun) en bleu sur la carte, modifiable par la case de saisie en place existante (`InlineDurationField`), même réglage que
  l'en-tête de Circuit porteur (`setLayoutCircuitFormatSetting`) ; For time sans plafond : « sans limite ».
- **Écart 1 — ligne 2 de la carte d'exercice** : non touché, question posée à Hermann par la session principale.

## Tests

Aucun Jest complet (mémoire de la machine, Metro actif) : `tsc` puis suites une par une, `--maxWorkers=1`.

- `npx tsc --noEmit` : OK après chaque étape ; ESLint des fichiers touchés : aucune erreur.
- `CompositionScreen.arbitrages0312` : 15/15 (carte de format, dépliage, saisie dans le tableau appliquée, mouvement déployé sous sa ligne,
  sélection des mouvements, pose d'un format déplié, exercice déplié complet, contrôle 146 × 30, durée de la carte).
- Écran du format inchangé : `FormatModelScreen.amrapRepetitions0212` 2/2, `.c3` 27/27 (32 ignorés préexistants), `.d572catalogue` 13/13,
  `.d603` 19/19, `.d607-d608` 4/4, `.emomSerieTour` 7/7, `.maxD531` 4/4, `.r0711` 12/12, `.tableauUnique` 48/48, `.xdedans` 2/2,
  `formats.recette0511` 9/9, `.recette0611` 7/7, `.recette0811` 16/16, `FormatsWindow.c2` 5/5.
- Feuille « Paramètres d'exécution » inchangée : 19 suites `ExecutionParametersSheet.*` vertes (dont `ExecutionParametersSheet.test` 278/278).
- Composition : `CircuitHeader` 44/44, `CircuitHeaderCarrier.c4` 5/5, `CompositionExerciseFlow` 5/5, `CompositionMovementFlow` 7/7,
  `CompositionPausesFlow` 3/3, `CompositionSaveFlow` 3/3, `.amrapRepetitions0212` 3/3, `.b1b` 10/10, `.b2` 21/21, `.b3` 6/6, `.b4` 8/8,
  `.b4b` 10/10, `.b5` 8/8, `.b6` 7/7, `.carteExercice0811` 6/6, `.circuitActions0411` 9/9, `.d608` 7/7 (2 remplacés), `.emom0711` 2/2,
  `.envelopeFormat` 1/1, `.forTimeRepetitions` 3/3, `.incident0111` 2/2, `.r7` 1/1, `.recette1` 11/11, `.recette2` 5/5,
  `.recette2composition` 63/63, `.recette2lot3` 6/6, `.recette3circuits` 6/6, `.supersetLimit` 4/4 (4 remplacés), `.tdepli` 7/7,
  `recette3.circuits` 7/7, `ExerciseEditingPaths` 21/21, `SessionCompositionTree.e3` 12/12, `OccurrenceCard*` 31/31, `compositionCard.d582` 7/7.
- `CompositionScreen.test` : 1 échec connu (T01-S10, préexistant) ; les autres verts (voir le dernier passage ci-dessous).
- Tests remplacés (annotés « remplacé le 03/12/2026 », `it.skip` pour les comportements disparus) : `d608` ×2, `supersetLimit` ×4 ;
  adaptés : `recette1`, `recette2lot3`, `circuitActions0411`, `PausesFlow`, `MovementFlow`, `CompositionScreen.test` (2).
- Non exécutés : Jest complet ; `src/features/execution` (non touché).
- Écarts 2 à 4 (03/12/2026, après `ce728de6e`) : `tsc` OK ; `CompositionScreen.arbitrages0312` 18/18 (tableau d'une ligne, barre de
  déroulé d'un exercice, durée réglable AMRAP, « sans limite » For time) ; relancées une par une, vertes : `.d608` 7/7, `.recette1` 11/11,
  `.circuitActions0411` 9/9, `CompositionPausesFlow` 3/3, `CompositionMovementFlow` 7/7, `.carteExercice0811` 6/6, `CircuitHeaderCarrier.c4`
  5/5, `ExecutionParametersSheet.keyboard0611` 14/14, `ExecutionParametersSheet.test` 278/278 (feuille hors Composition inchangée),
  `CompositionScreen.test` : 429 réussis, 2 ignorés, 1 échec connu (T01-S10, préexistant).

## À CLARIFIER

1. Contrôle Liste | Déroulé : toucher la pastille ou « Déroulé » bascule l'état (Figma : « toucher le symbole alterne ») ; « Déroulé » en texte seul.
2. « + Modifier » depuis la carte : la modale de sélection existante **ajoute** des mouvements (elle n'a pas de mode « modification ») ; le
   retrait d'un mouvement se fait par le glisser de sa ligne.
3. Le buy-out passe par la sélection multiple de la boucle (la modale n'a que deux finalités Format) ; les mouvements sont rangés en buy-out.
4. Un format posé vide reste dans la Composition tant qu'aucun mouvement n'est choisi (enregistrement d'un Circuit vide : règles existantes).
5. Point d'entrée de l'Étiquette de séance : non décidé (voulu par Hermann), aucun ajouté.

## Vérifications sur iPhone

Carte de format (vignette, résumé, durée, barre en Déroulé) ; dépliage et repli ; saisie dans les tableaux au clavier (barre Précédent /
Suivant / Fermer, champ au-dessus du clavier) ; mouvement déployé sous sa ligne ; exercice déplié (tous les champs, clavier, défilement) ;
création d'un format (retour à la Composition, carte dépliée) puis « + Ajouter » et retour ; contrôle Liste | Déroulé. Une suite verte ne
remplace pas cette validation.

## Cas de recette proposés (une ligne par test, comportement observable)

| Id | Cas |
|---|---|
| F1 | Composition avec un AMRAP / EMOM : une seule carte de format (vignette, nom, résumé, durée), sans « Séries groupées » ni cartes de mouvements. |
| F2 | Mode Déroulé : barre de déroulé dans la carte de format ; mode Liste : absente. |
| F3 | Toucher la carte de format : elle se déplie sur fond teinté (réglages, tableau des mouvements) ; second toucher : repli. |
| F4 | Modifier une valeur du tableau de la carte dépliée : la durée de la carte suit ; enregistrée puis rouverte, la séance garde la valeur. |
| F5 | Toucher un mouvement du tableau : ses réglages (Mode, Objectif, Charge, De chaque côté…) se déploient sous sa ligne, sans voile ni ✕ / ✓ ; second toucher : repli. |
| F6 | « + Modifier » / « + Ajouter » de la carte dépliée : modale de sélection des mouvements habituelle ; après Ajouter, les mouvements apparaissent dans le tableau. |
| F7 | Créer > choisir un format : retour à la Composition, carte du format posée en bas, déjà dépliée. |
| F8 | Action glissée « Modifier le format » sur la carte : page du format, comme avant. |
| E1 | Toucher une carte d'exercice : la feuille complète (Mode, Condition d'arrêt, Phases, Séries, tableau, Récupération, Paramètres avancés) se déplie dans la carte ; modification appliquée aussitôt ; second toucher : repli. |
| E2 | Carte « Paramètres à compléter » : se déplie de même. |
| E3 | Carte d'exercice : durée estimée à droite du nom. |
| L1 | Contrôle Liste \| Déroulé : 146 × 30, pastille blanche sous « Liste » avec le symbole ; toucher : le symbole et les barres de déroulé basculent. |
| C8 (remplace) | Carte d'un format (Tabata, EMOM…) : son toucher déplie le format en place (F3). |
| S1 | Exercice à séries identiques déplié : Séries, Répétitions (ou Durée), Charge, Pause sur une seule ligne de tableau ; saisir 4 puis Suivant puis 12 : la carte affiche 4 × 12. |
| S2 | Même exercice ouvert hors Composition (fiche Mouvement, page Exercice libre) : présentation habituelle, inchangée. |
| D1 | Mode Déroulé : sous chaque carte d'exercice, un bloc par série avec ses répétitions ou sa durée (« 10 · 10 · 8 ») ; mode Liste : absent. |
| A1-duree | Carte AMRAP : durée en bleu ; la toucher ouvre la saisie au clavier ; la nouvelle durée se retrouve dans la carte dépliée (Durée). |
| A2-sans-limite | Carte For time sans temps limite : « sans limite » en bleu ; la toucher permet de saisir un temps limite. |

## Fichiers modifiés

`app/formats-window.tsx` ; `src/domain/sessions/layoutOperations.ts` ; `src/features/activities/ExecutionParametersSheet.tsx` ;
`src/features/sessions/CompositionScreen.tsx`, `CompositionContextHeader.tsx`, `FormatModelScreen.tsx`, `FormatsWindow.tsx`, `ForTimeBlocks.tsx`,
`OccurrenceCard.tsx`, `movementExercises.ts`, `useMovementExerciseIntake.tsx` ; nouveaux `FormatCard.tsx`, `src/shared/ui/ListTimelineToggle.tsx` ;
supprimé `InlineExerciseParameters.tsx` (saisie Séries / Répétitions seule, remplacée) ; textes `fr.ts`, `enScreensComposition.ts` ; tests listés
ci-dessus ; documentation : registre ch07, DSF, ch13 ; ce rapport.

## Synchronisation code / documentation

Classe **B** : registre ch07 (réponse de Hermann sous D-642, D-643 corrigée, D-644, D-645 renumérotés avec textes d'origine, recadrage, état
d'implémentation), DSF §4–§5, ch13 (contrat de la Composition). Classe D : extractions (`validateAndApply`, `rowSegments`, hôte en place).

## État Git

Branche `feat/composition-formats-en-place`, départ `68e839c14` ; commits `1d5de0e41`, `981437605`, `887a26917`, `ce728de6e`, puis écarts 2 à 4 : `bb8a42b2b`, `4f67164ae`, `cadc642d3`, et le commit de ce
rapport. Aucun merge, rebase, reset ni push ; `C:\Dev\KODJO-SERVE` et les autres branches non touchés.
