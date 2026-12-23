# 2026-12-23 — EXERCICE-LIBRE-PRESENTATION-TIROIR

## Identifiant et objectif

Mission « Exercice libre — tiroir du mouvement, mise en conformité avec Figma et la spec §4 ». Elle a d'abord suivi le prompt initial et les compléments de Hermann du 23/12/2026. Elle suit ensuite la **version unique** du prompt `docs/PROMPT-CLAUDE-CODE-EXERCICE-LIBRE-PRESENTATION-2026-12-23.md` (commit `23f3c5f96`), qui fait foi.

Elle présente le tiroir du mouvement de l'exercice libre déplié dans la Composition comme Figma `15249:27521` (séries identiques) et `15271:27562` (séries variables). Elle développe les contrôles nouveaux de la spec `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4 (partie A du prompt).

- Branche : `feat/composition-formats-rail-20261221`.
- Commit de départ : `096d7a03b`.
- Commit final : voir « État Git ».

## Périmètre demandé et traité

**Partie A — à développer :**
1. Stepper à trait ou valeur pour Charge, Pause entre les séries et Bip de cadence.
2. Clavier avec raccourcis.
3. « Égaliser ».
4. Carte « Exécution des deux côtés ? » : Non | Oui, puis Par côté | Alterné, et Pause entre les côtés avec Par côté.

**Partie B — à présenter seulement :**
- Mode, « Autre résultat mesuré » et GPS ;
- Séries, Durée ;
- Phases ;
- tableau des séries variables.

Tout le reste est hors périmètre : les autres formats et la feuille modale.

**Traité :** A.1, A.2, A.4 et la partie B. A.3 (« Égaliser ») n'a pas de cas : voir « Écarts code / Figma ». Le drapeau `freeDrawer` vaut : en ligne, sans format, sans format rapide.

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**
- Transitions du Brouillon : `setSeriesCount`, `setUniformTarget`, `setUniformPause`, `setSideRecovery`, `setLoadEnabled`, `setLoadValue`, `setSideMode`, `setSideOrder`, `setCadenceBeep`, `setVariable`.
- Bornes `EXECUTION_BOUNDS`, défauts du Profil, calculs, GPS, phases.
- Condition `sideSettingsShown`, et l'ordre seulement à N > 1.
- Tableau des séries variables.
- Clavier (`useSheetKeyboard`, `KeyboardField`).
- Feuille modale et tous les formats.
- Comportement par défaut d'`InlineStepper`, de `SegmentedControl` et de `KeyboardAccessoryBar`.
- Aucune donnée nouvelle, aucune migration.

**CHANGE**
- Mise en page du tiroir (`freeDrawerBody`) et gabarits `FreeExerciseDrawer.tsx`.
- Steppers Charge, Pause, Pause entre les côtés et Bip de cadence.
- Raccourcis du clavier.
- Carte des deux côtés.
- Icônes Figma : charge, haut-parleur, points des pictogrammes.
- Libellés i18n `freeDrawer`.
- Props additives :
  - `SegmentedControl` : `fixedOrder`, `inlineGap` ;
  - `InlineStepper` : `valueNode` ;
  - `KeyboardAccessoryBar` : `shortcuts`.

**FORBIDDEN**
- Nouvelle règle de calcul, de borne, de défaut ou de pas non décrite.
- Stepper pour Séries et Durée (partie B : champs existants).
- Toute modification hors exercice libre.

**Preuve PRESERVE**
- Les suites des formats, de la feuille modale et de la Composition n'ont aucun échec nouveau (voir « Tests »).
- Les props ajoutées valent `undefined` ou `null` par défaut. Sans elles, le rendu suit l'ancien chemin.

## Constats et modifications

1. **Mode** : bloc de 74 de haut, marges 6, trois options égales espacées de 4, ordre fixe Distance | Répétitions | Durée. « Autre résultat mesuré » apparaît dessous, avec la même règle qu'avant.
2. **Séries identiques**, cadres de 76 en deux colonnes séparées de 8 :
   - Séries | Durée : champs au clavier existants ;
   - Charge | Pause : stepper.
   Le lien « + Personnaliser chaque série » passe en séries variables (`chooseSeriesType`, existant).
3. **Séries variables** : le tableau existant est dans un cadre. Dessous : « + Ajouter une série » et « Regrouper les séries ».
4. **Stepper** (`freeStepper`, sur `InlineStepper` `appearance="bare"`, boutons − / + de 28) :
   - valeur Bold 18 bleue ; la toucher ouvre le clavier existant ;
   - « — » signifie « sans ».
   Réglages par contrôle :
   - **Pause** : grille des pauses du Profil, bornes du code, « — » à 0.
   - **Charge** :
     - « — » si la charge est désactivée ;
     - + l'active ; − sous 1 kg revient au trait ;
     - toucher le trait active la charge et ouvre le clavier (`chooseLoad`) ;
     - icône de charge devant la valeur.
   - **Bip de cadence** : de 0 à 10, pas de 1 s, 0 = « — », icône haut-parleur, largeur 146.
   - **Pause entre les côtés** : grille des pauses, de 0 à 300.
5. **Raccourcis** (barre au-dessus du clavier) ; un raccourci applique sa valeur, puis le clavier se ferme :
   - Pause : « Sans », 15″, 30″, 45″, 1′ ;
   - Bip : « Sans », 1″, 2″, 3″, 5″ ;
   - Charge : « Sans ».
6. **Carte « Exécution des deux côtés ? »** :
   - première ligne : titre et bascule Non | Oui (`SegmentedControl` partagé, options 35 × 20, ordre fixe) ;
   - Oui écrit `RIGHT_LEFT` avec la pause du Profil (`chooseSide`, existant) ; Non : titre et bascule seuls.
   - Avec Oui et N > 1, deux options :
     - l'option choisie fait 76 de haut, avec son pictogramme (points D D G G ou D G D G) et son libellé ;
     - l'autre fait 44 × 44, pictogramme seul ;
     - Par côté = `BY_SIDE`, Alterné = `BY_SERIES` (`chooseNativeSideOrder`, existant).
   - Pause entre les côtés : à droite, seulement avec Par côté, et dans la condition actuelle `sideSettingsShown`. Avec Alterné, l'option prend toute la largeur.

## Synchronisation code / documentation

**Classe A — conformité.**
- Spec Composition des formats §4 et décisions de Hermann du 22/12/2026, déjà écrites : « un stepper seul (trait « — » pour sans, valeur sinon) … clavier avec raccourcis. Plus de segmenté Sans | Avec sur Charge » ; raccourcis « cadence : 1″, 2″, 3″, 5″ ; pause : 15″, 30″, 45″, 1′ » et « Sans ».
- Carte des deux côtés : prompt, partie A.4.
- Figma `15249:27521` et `15271:27562`.
- Aucune spécification modifiée.
- Tests remplacés annotés `[… — remplacé le 23/12/2026]`.

## Écarts code / Figma

Ces écarts sont décidés dans Figma ou dans la spec, mais je ne les ai pas reproduits. Hermann décide de la suite.

1. **« Égaliser »** (spec §4 ; prompt A.3) : non développé, faute de cas.
   - En séries identiques, le Brouillon n'a qu'une charge et une pause communes (`toUniform` garde la première ligne) : les valeurs ne peuvent jamais différer dans ces cadres.
   - En séries variables, chaque ligne du tableau porte sa valeur, et Figma `15271:27562` ne dessine aucun cadre global Charge ou Pause.
2. **Couleurs de la carte des deux côtés** :
   - Figma : Oui choisi en rose `#ECCCCC`, texte 10 ;
   - code : la bascule Non | Oui utilise le `SegmentedControl` partagé, donc ses couleurs et sa police de sélection standards ;
   - les tuiles suivent Figma (`#F8C6C6`, `#E8EBF0`).
3. **Ordre à N = 1** : avec une seule série, le code n'a pas d'ordre des côtés (`sideOrderShown`, inchangé). La carte affiche alors Oui et la Pause entre les côtés, sans Par côté | Alterné.
4. **Séries | Durée** : Figma dessine des steppers − / +. Le code garde les champs au clavier (partie B : comportements existants).
5. **Détails de stepper non décrits par la spec** (strict minimum) :
   - pas de la charge : 1 kg, plafond 999 ;
   - charge activée à 1 kg quand aucune valeur n'existe ;
   - raccourcis de la charge : « Sans » seul (« selon la spec », qui n'en donne pas) ;
   - pause entre les côtés : aucun raccourci ;
   - fermeture du clavier après un raccourci.
6. **« Récupération après l'exercice »** : non dessinée, conservée en dernier (règle 7 : rien d'existant n'est retiré).

## Arbitrages de Hermann (23/12/2026, après livraison)

Les écarts 1, 2, 3 et 5 sont acceptés tels quels (classe A). Point 4 (classe B) :
- Séries passe en stepper − / + (pas de 1, minimum 1), et un appui sur la valeur ouvre toujours le clavier ;
- Durée garde le clavier seul.

Ces arbitrages sont recopiés dans la spec du lot, `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4. Le stepper Séries est développé (`execution-sheet-series-stepper`) : bornes `EXECUTION_BOUNDS.seriesCount`, transition `setSeriesCount`, nombre hérité inchangé. Un test le couvre : pas de 1, plancher à 1, Par côté | Alterné réapparaissant à 2 séries avec le choix conservé.

## À CLARIFIER

Aucun. Une seule contradiction : la marge basse des cadres de 76 (10 ou 14) ; le prompt l'a tranchée (14).

## Preuves et tests

- `npx tsc --noEmit -p .` : propre.
- ESLint sur `ExecutionParametersSheet.tsx` : mêmes 7 signalements qu'au commit de départ (vérifié par `git show 096d7a03b:… | eslint --stdin`). Aucun nouveau.
- Nouvelle suite `ExecutionParametersSheet.exerciceLibrePresentation2312.test.tsx`, 10 tests PASS :
  - ordre des blocs dans les deux variantes ;
  - Mode en ordre fixe et changement de Mode ;
  - Charge : trait ↔ valeur, et « Sans » au clavier ;
  - Pause : grille, trait à 0, raccourcis ;
  - Bip : trait, +, raccourcis 1″, 2″, 3″, 5″ et « Sans » ;
  - carte des deux côtés :
    - Non / Oui à N = 1 ;
    - Oui + Par côté (pause visible) ;
    - Oui + Alterné (pause masquée) ;
    - retour à Non ;
  - ajout de série en séries variables.
- Tests adaptés à la nouvelle présentation, chacun annoté :
  - `d689`, `distance`, `drawerFollow.r0912`, `tableauFluide0812`, `variablesN1.0412` ;
  - `CompositionScreen.arbitrages0312`, `CompositionScreen.auditFigma0712`, `CompositionScreen.d608` ;
  - `src/shared/i18n/index.test.ts` : « Bip de cadence » n'est plus interdit, puisque Figma en fait le titre de la ligne.
- `src/shared/ui/__tests__/visualAssets.test.ts` : les 6 icônes sont ajoutées au manifeste `assets/icons/manifest.json` ; PASS.
- Suites voisines (`--maxWorkers=2`) : `src/features/activities`, `composition`, `execution`, `preferences`, `sessions` et `src/shared`, soit 4 062 tests.
  - Après correction, il reste 36 échecs. Tous existaient déjà au commit de départ `096d7a03b` : je les ai relancés dans un worktree temporaire à ce commit, avec les mêmes résultats (worktree retiré ensuite).
  - Suites concernées :
    - `ExecutionParametersSheet.test` (D-434, PRE4-3.8/AC7) ;
    - `pre4Story11Controls` ;
    - `CompositionScreen.test`, `CompositionScreen.deposeFormat0412`, `CompositionScreen.r7` ;
    - `ExerciseScreen.test` ;
    - `CompositionMovementFlow`, `movementPhaseDurations.a2b` ;
    - `CatalogueLifecycle.e7`, `ExerciseRecovery` ;
    - `FormatsWindow.tints` (12 tests), `compositionRail` (6 tests), `compositionDeletion`.
  - Aucun échec nouveau.

## Hypothèses non démontrées

- Le rendu (marges, tailles, couleurs, pictogrammes) se juge sur iPhone. Jest ne mesure aucune géométrie.

## Vérifications restant à faire sur iPhone

- Rendu des deux variantes comparé à Figma.
- Toucher de la valeur des steppers et ouverture du clavier.
- Raccourcis au-dessus du clavier.
- Maintien des boutons − / +.
- Tuiles Par côté et Alterné.

## Fichiers modifiés

- `src/features/activities/FreeExerciseDrawer.tsx` (nouveau)
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/shared/ui/ProfileStepper.tsx`, `src/shared/ui/SegmentedControl.tsx`, `src/shared/ui/KodjoIcon.tsx`
- `assets/icons/manifest.json` ; `assets/icons/icon-charge.svg`, `icon-cadence-haut-parleur.svg`, `icon-cotes-point-{plein,contour,petit-plein,petit-contour}.svg` (nouveaux)
- `src/shared/i18n/resources/frExecutionParameters.ts`, `enExecutionParameters.ts`
- Tests listés plus haut, et la nouvelle suite.
- Ce rapport.

## État Git

Voir le compte rendu de clôture : hash du commit de livraison, branche poussée, fusion `--no-ff` dans `integration/fortime-programmes-20261211`.

## Correction de présentation : marges de la carte (23/12/2026)

- Demande de Hermann (textuelle) : « Il n'y a pas de marge entre le contenu de l'exercice et son cadre global, il faut une marge. Il faut une marge avant le contrôle du choix des modes. » Rien de fonctionnel : cahier de recette non modifié (consigne de Hermann).
- PRESERVE : cadres, contrôles, espaces de 8, comportements. CHANGE : marge de 10 tout autour du contenu du tiroir de l'exercice libre (`FREE_CARD_MARGIN`), dessus compris (avant le Mode) ; la largeur utile des cadres retire ces marges. FORBIDDEN : autres cartes et formats.
- Valeur 10 : aucune valeur écrite ; retenue parce que deux cadres de 171 et un espace de 8 tiennent dans la carte avec 10 de chaque côté. À juger sur iPhone.
- Synchronisation code / documentation : classe D (présentation), aucun document modifié.
- Fichiers : `src/features/activities/FreeExerciseDrawer.tsx`, `src/features/activities/ExecutionParametersSheet.tsx`, ce rapport.
- Tests : tsc sans erreur ; suites de l'exercice libre (3 suites, 36 tests) vertes.

## Correction de présentation : hauteurs et récupération (23/12/2026)

- Demandes de Hermann (textuelles) : « Harmonise à l'hauteur des cadres blancs du Mode d'exécution, de l'exécution des deux côtés, du bip de cadence. Retire le cadre de la récupération entre deux exercices, cette donnée sera renseignée directement de la composition de séance » ; puis « Je trouve que la hauteur du Mode est la référence ». Cahier de recette non modifié (consigne de Hermann).
- PRESERVE : ligne du Mode (40), autres cadres, valeur de récupération enregistrée et son effet. CHANGE : en-tête « Exécution des deux côtés ? » 30 → 40 ; ligne Bip de cadence 38 → 40 (`FREE_LINE_HEIGHT`) ; cadre « Récupération » retiré du tiroir de l'exercice libre. FORBIDDEN : formats, données.
- Synchronisation : hauteurs classe B (spec §4, nouvelle puce « hauteurs et récupération », 38 annoté remplacé) ; récupération classe A (§5, D-720) ; marges classe D.
- Tests : tsc sans erreur ; 5 suites ciblées vertes (59 tests). `auditFigma0712` vérifie l'absence du cadre. Deux tests de `CompositionPausesFlow` saisissaient la récupération par le tiroir : passés en `it.skip`, à réécrire quand la saisie se fera depuis la composition. Les 6 suites de composition en échec (rail, dépose, r7…) échouaient déjà avant.

## Correction de présentation : menu « Autre résultat mesuré » (23/12/2026)

- Demande de Hermann (textuelle) : « Harmonise la hauteur du cadre des options (autre résultat mesuré, exécution des deux côtés) à la hauteur du cadre de Durée » ; précision : « Je parle du cadre des options de Autre résultat mesuré, il n'est pas à la même hauteur que Durée ».
- CHANGE : dans le tiroir de l'exercice libre, le menu « Autre résultat mesuré » (et le bouton GPS) passe de 32 à 28, hauteur de l'option Durée du Mode. PRESERVE : largeurs, cadre, autres formats. Classe D (présentation). Cahier non modifié.
- Tests : tsc sans erreur ; suites de l'exercice libre vertes (3 suites, 36 tests).
- Vérification iPhone de Hermann : « les cadres durée et autre ne font PAS la même hauteur ». Mesure de sa capture : Durée 28, menu 26. Cause : le tiroir libre est aussi `frameless`, la hauteur compacte (26) passait avant celle du tiroir. Corrigé : la hauteur du tiroir libre (28) passe en premier. tsc sans erreur, 3 suites (36 tests) vertes.

## Correction de présentation : titres, bascule Non | Oui, steppers (23/12/2026)

- Demandes de Hermann (textuelles) : « Mets les textes de titres de champs à la même taille que Durée » ; « Mets les cadres Non / Oui d'exécution des deux côtés à la même taille que celui de durée » ; « Il me semble que le diamètre des boutons des steppers est petit par rapports aux recommandations Apple. Peuvent il être au moins égal à la hauteur du cadre des options (exemple du cadre durée). »
- CHANGE : titres des cadres du tiroir libre 12 → 13 (`type.parametersText`) ; bascule Non | Oui 20 → 28 de haut (constante commune avec le Mode), largeur 35 conservée. Steppers : déjà 28 (hauteur des options), zone de toucher 44 ; aucun changement.
- Synchronisation : classe B (spec §4, puce « hauteurs et récupération », points 3 et 4 ; « Semi Bold 12 » annoté). Cahier non modifié.
- Tests : tsc sans erreur ; 4 suites (58 tests) vertes.

## Steppers de toute l'application : effet d'appui et signes (23/12/2026)

- Demandes de Hermann (textuelles) : « Il faudrait que lorsqu'on appuie dessus ils grossissent et reviennent à leur taille immédiatement » ; « Tu peux standardiser cet effet à tous les écrans ou un stepper est utilisé » ; « La forme et l'effet, ce doit être standard. D'ailleurs les symboles plus et moins doivent être plus gros dans le cercle ».
- CHANGE : crochet partagé `src/shared/ui/usePressPop.ts` (× 1,2 puis retour, 90 + 90 ms, durées dans `motion.ts` : `MOTION_PRESS_POP_MS`, `MOTION_PRESS_POP_SCALE` ; rien si « Réduire les animations ») appliqué aux trois steppers : `InlineStepper` et `ProfileStepper` (`ProfileStepper.tsx`), compteur du Circuit (`CircuitHeader.tsx`). Signes `stepper-plus` / `stepper-minus` 8 → 12 de large (`KodjoIcon.tsx`). Cercles : 28 partout (inchangé). PRESERVE : couleurs de fond par écran, répétition à l'appui long, zones de toucher, accessibilité.
- Synchronisation : classe B, spec §4 (point 6). Cahier non modifié (présentation).
- Tests : tsc sans erreur ; 14 suites (210 tests : steppers, Profil, Circuit, exercice libre) vertes.
- Complément de Hermann : « tu peux augmenter encore l'effet grossissant » : agrandissement 1,2 -> 1,4 (`MOTION_PRESS_POP_SCALE`).

## Largeurs : menu « Autre résultat mesuré » et bascule Non | Oui (23/12/2026)

- Demandes de Hermann (textuelles) : « Le cadre de l'option Autre résultat... doit être au minimum égal à celui de durée, et sinon il doit aller à gauche jusqu'à Répétition » ; « Augmente la largeur des cadres Oui et Non de "exécution des deux côtés" ».
- CHANGE (tiroir libre) : menu à la largeur de l'option Durée (aucun), ou jusqu'au bord gauche de Répétitions (Répétitions ; Distance avec le bouton GPS) ; bascule Non | Oui 35 → 60 de large. Classe B (spec §4, points 3 et 7). Cahier non modifié.
- Tests : tsc sans erreur ; 3 suites (36 tests) vertes.

## Symboles du bip et de la charge, stepper du bip (23/12/2026)

- Demandes de Hermann (textuelles) : « Déplace le symbole du bip en dehors du stepper et mets le juste à droite de cadence » ; « Aligne le stepper gauche de cadence avec celui de Pause » ; « Déplace le symbole de la charge juste à droite du texte Charge ».
- CHANGE : `FreeFrame` / `FreeLine` acceptent un pictogramme à droite du titre (`titleIcon`) ; haut-parleur et poids sortis des steppers ; stepper du bip de la largeur de celui de Pause (colonne − 28), aligné à 14 du bord droit comme lui. Classe B (spec §4, point 8). Cahier non modifié.
- Tests : tsc sans erreur ; 4 suites (58 tests) vertes.

## Organisation de l'exécution entre les côtés (23/12/2026)

- Demande de Hermann (textuelle, trois points) recopiée dans la spec §4, point 9.
- CHANGE : une série → ligne « Pause entre les côtés » sous l'en-tête, trait de séparation, stepper aligné sur les autres (colonne − 28, 14 du bord droit) ; plusieurs séries → Alterné toujours à gauche, Par côté à droite (Alterné sélectionné : deux cadres de même largeur ; Par côté sélectionné : tuile Alterné, Par côté, cadre de pause inchangé). Transitions : `LinearTransition` (500 ms, `MOTION_MOVE_MS`) pour les largeurs et places, fondu (600 ms) pour la pause ; le cadre des deux côtés et la ligne du bip suivent la hauteur. « Réduire les animations » respecté. PRESERVE : données et commandes de côté (`chooseSide`, `chooseNativeSideOrder`, `setSideRecovery`), conditions d'affichage.
- Hypothèse : dans « la pause entre les séries », Hermann désigne la « Pause entre les côtés » (seule pause de cette carte).
- Synchronisation : classe B (spec §4, point 9 ; règle d'Alterné à droite annotée). Cahier non modifié.
- Tests : tsc sans erreur ; 4 suites (58 tests) vertes. Rendu des transitions à juger sur iPhone.
- Retour de Hermann (spec §4, point 10) : cadres Par côté / Alterné à 76 (Charge), choisis ou non ; largeurs calculées (Alterné choisi : moitiés égales ; Par côté choisi : tuile Alterné de 44, Par côté, pause) ; fonds `tint` / `light` de l'exercice libre (`InlineFormatTintContext`), pastilles `dark` (contour à 35 %). tsc sans erreur ; 4 suites (58 tests) vertes.

## Par côté, libellés, borne de la pause entre les côtés (23/12/2026)

- Demandes de Hermann (textuelles) : « Corrige le format de Par côté (taille des cercles, texte manquant) » ; « Retire la limite de temps du champ pause entre les côtés » ; « Augmente la taille du texte de ces deux contrôles à celle des autres contrôles ».
- CHANGE : Par côté non choisi en cadre large : grands cercles et libellé (regular, #4A4A52) ; libellés 11 → 13. `EXECUTION_BOUNDS.sideRecoverySeconds` 0..300 → 0..5 400 s (même borne que `pauseSeconds`) ; valeurs enregistrées inchangées (élargissement seul).
- Synchronisation : classe B ; spec §4 point 11, « 0 à 300 s » annoté ; chapitre 09 (D-232) annoté pour l'inter-côtés. Cahier non modifié (consigne de Hermann).
- Tests : tsc sans erreur ; test de borne du domaine mis à jour (5 400 / 5 401). Échecs préexistants, identiques sur la ligne d'intégration avant ce changement : `ExecutionParametersSheet.test` (2), `mfnPersistence.a12`, `mfnServices.a13`, `SqliteSessionRepository` (duplication des copies).

## Pause dans l'illustration Par côté, bouton GPS séparé, Charge sans fond rouge (23/12/2026)

- Demandes de Hermann (textuelles) recopiées dans la spec §4, point 12.
- CHANGE : cercle gris (`colors.disabled`, taille des pastilles) au milieu de l'illustration Par côté si `sideRecoverySeconds > 0`, en fondu. `SegmentedControl` : option `trailingSpace` (ajout additif, variante inline, absent ailleurs) ; tiroir libre : Distance choisie raccourcie de 32, bouton GPS séparé de 28 posé dans cet espace (bascule `toggleDistanceMeasurement`, message existant) ; second toucher de Distance sans effet dans le tiroir libre. Charge : `invalid` neutralisé dans le tiroir libre. PRESERVE : comportements hors du tiroir libre, données.
- Synchronisation : classe B (spec §4, point 12 ; D-658 annoté pour le tiroir libre). Cahier non modifié (consigne de Hermann).
- Tests : tsc sans erreur ; 19 suites (173 tests, dont contrôles segmentés et distance) vertes.

## Libellé « Pause entre les séries », défaut du Mode (23/12/2026)

- Demandes de Hermann (textuelles) : « Écrire "Pause ente les séries" à la place de Pause » ; « Corrige le défaut d'affichage introduit sur le mode ».
- Cause du défaut (régression du point 12) : après Distance (option raccourcie, largeurs propres), le Mode repasse à des largeurs communes ; le style animé du cadre de sélection cessait de rendre `width` et Reanimated gardait la largeur raccourcie. Correction dans `SegmentedControl` : largeur toujours rendue en variante inline.
- CHANGE : clé `freeDrawer.seriesPause` (fr « Pause entre les séries », en « Rest between sets ») sur le cadre Pause du tiroir libre. Spec §4 point 13 (classe B) ; correction du défaut : classe D.
- Tests : tsc sans erreur ; 16 suites (174 tests) vertes après mise à jour du libellé attendu dans `auditFigma0712`.

## Synchronisation des cadres, phases du mouvement (23/12/2026)

- Demandes de Hermann (textuelles, avec vidéo) : « Corrige le défaut de synchronisation de déplacement des deux lignes "Exécution des..." et "Bip..." » ; « Met le texte Phases du mouvement au bon format » ; « Intègre le tableau des phases dans le cadre, il déborde ».
- Constat (planche d'images de la vidéo, 120 i/s) : au changement de mode, le contenu se déplace avec le tiroir, mais le cadre des deux côtés et la ligne du bip suivaient 500 ms plus tard (`LinearTransition` ajoutée à l'organisation des côtés) et recouvraient les phases. Régression de cette même mission.
- CHANGE : `LinearTransition` retirée de ces deux cadres ; partie Oui en `DrawerReveal` (tiroir standard, mouvement signalé à la carte). Phases du tiroir libre : groupe sans marges négatives (`freePhasesGroup`, 14 du bord), titre `FreeTitle`. Spec §4 point 14 (classe B) ; synchronisation : classe D.
- Tests : tsc sans erreur ; tests des deux côtés adaptés au tiroir (mesure simulée, minuteurs) ; 13 suites (176 tests) vertes.

## Synchronisation des cadres, suite (23/12/2026)

- Retour de Hermann (2e vidéo, après rechargement) : « C'est ce que je vois maintenant après un reload ». Planche d'images : au passage Durée → Répétitions, les cadres des deux côtés et du bip restent en place environ 330 ms, puis rattrapent ; le cadre des phases (dans `SheetMotionView`) suit le mouvement et passe sur le bip.
- CHANGE (classe D) : cadres des deux côtés et du bip enveloppés dans `SheetMotionView appear={false}`, la même enveloppe que les phases (transition de place de la feuille qui suit le tiroir).
- Tests : tsc sans erreur ; 4 suites (69 tests) vertes. Synchronisation réelle à vérifier sur iPhone.

## Bouton « N phases », pastilles de la carte (23/12/2026)

- Demandes de Hermann (textuelles) : « C'est ok pour la synchronisation des mouvements. » ; « Mets le bouton "N phases" à la bonne largeur (cadre de Durée) » ; « Mets les pastilles sous le nom de l'exercice, il y a l'illustration dans Figma et c'est spécifié ».
- CHANGE : largeur du bouton « N phases » = option du Mode (calcul déplacé avant le contrôle). Pastilles : `freeExerciseCardChips` (séries, objectif, charge), rendues par `FormatChips` (exporté de `FormatCard`, composant partagé) via la nouvelle prop `summaryContent` d'`OccurrenceCard`. Hors circuit et sans format seulement ; texte conservé quand les paramètres sont à compléter ou à vérifier. Spec §4 points 15 (B) et 16 (A).
- Non traité : « Tous les cadres ne sont pas des lignes à gauche ni à droite ». La demande est ambiguë (cadres extérieurs déjà alignés sur la vidéo ; cadres intérieurs à 6, 13 ou 14 du bord selon le contrôle). Question posée à Hermann.
- Tests : tsc sans erreur ; nouveau test `freeExerciseCardChips.2312` (3) ; 16 suites vertes (cartes, exercice libre, audit Figma).

## Alignement, tableaux des séries et des phases, Regrouper (23/12/2026)

- Demandes de Hermann (textuelles, avec deux captures) : « Réponse à ta question : oui, et ce doit être symétrique à gauche. » ; « Positionne correctement le tableau des séries là je vois deux cadres » ; « Ajoute le symbole de regroupement devant le texte "Regrouper les séries" » ; tableau des phases : « retire la colonne des croix […] » ; « décale les colonnes durée et Libellé à droite pour occuper toute la largeur, élargis la largeur dédiée au contrôle du libellé pour qu'il ne soit pas sur deux lignes […] ».
- CHANGE : marges intérieures à `FREE_MODE_INSET` (en-tête et bande des deux côtés, largeurs calculées de la bande et de la pause entre les côtés, bouton « N phases ») ; tableau des séries sans cadre propre dans le tiroir libre (`bare`) ; icône `group-series` (SVG Figma `15275:27623`) ; `WorkPhasesTable` : nouvelle prop `removable` (faux dans le tiroir libre : ni croix ni colonne, Libellé `flexGrow: 2`). Spec §4 points 17 à 20.
- FORBIDDEN respecté : croix des phases inchangées hors du tiroir de l'exercice libre ; steppers et titres non déplacés.
- Tests : tsc sans erreur ; deux tests ajoutés (icône, aucune croix) ; 10 suites (138 tests) puis la suite de présentation (12) vertes. Rendu à vérifier sur iPhone.

## Symbole « Personnaliser chaque série » (23/12/2026)

- Demande de Hermann (textuelle) : « Peux-tu faire un petit symbole pour personnaliser les séries, qui soit l'inverse de celui du regroupement des séries ? Une flèche qui part dans trois directions différentes. Imposer à la place du plus de personnaliser chaque série. »
- CHANGE : SVG dessiné `icon-personnaliser-series.svg` (14 × 12, trait 1,3, même bleu que Regrouper), icône `customize-series`, grisée quand le lien est indisponible ; « + » retiré du libellé (fr, en). Spec §4 point 21 (classe B).
- Tests : tsc sans erreur ; 15 suites (147 tests) vertes.

## Animations Variables ↔ Identiques, tableau des phases (23/12/2026)

- Demande de Hermann (textuelle, vidéo) : « Revois l'animation du passage de séries, variables à des séries identiques, les fondus ne sont pas synchronisés. De même que pour le tableau des phases, la disparition est brutale, alors que le tiroir doit faire disparaître le tableau de bas en haut. »
- Constat (planche d'images) : le tableau est remplacé instantanément par les cadres. Les cadres du dessous glissent ensuite pendant 800 ms et recouvrent un moment Charge et le lien « Personnaliser chaque série ».
- CHANGE (classe B, spec §4 point 22) : les deux branches (tableau, cadres) sont en `Reanimated.View` avec `FadeIn` / `FadeOut` de `MOTION_ZONE_MS`, la durée de la transition de place de la feuille. Dans le tiroir libre, le tableau des phases est en `DrawerReveal` (fondu conservé ailleurs).
- Tests : tsc sans erreur ; 12 suites (149 tests) vertes. Synchronisation à vérifier sur iPhone.

## Clavier de l'exercice libre (23/12/2026)

- Demandes de Hermann (textuelles) : voir spec §4 point 23.
- Constat : un test de parcours a confirmé que les séries identiques suivaient déjà l'ordre Séries, Durée, Charge, Pause (puis pause entre les côtés). Aucun changement sur ce point.
- CHANGE (classe B) :
  - `keyboardFieldOrder` reçoit le paramètre `loadBeforeRest` (vrai dans le tiroir libre) : Cible, Charge, Pause, toujours colonne par colonne.
  - `KeyboardAccessoryBar` : dans la barre animée, les raccourcis occupent les emplacements 2 et 3 (`inlineShortcuts`) ; la rangée séparée n'est plus rendue dans ce cas.
  - Raccourcis : pause et pause entre les côtés 30, 60, 90 s (`setSideRecovery`) ; cadence « Sans » seul ; charge « Sans » inchangé.
- Point à confirmer par Hermann : le « Sans » de la pause n'est plus proposé, puisque sa liste ne cite que 30″, 1′00″, 1′30″. Le stepper ramène toujours au trait.
- Tests : tsc sans erreur ; tests de raccourcis mis à jour ; un test ajouté pour la pause entre les côtés ; 8 suites (188 tests) vertes. L'ordre des séries variables n'a pas de test dédié.
