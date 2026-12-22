# 2026-12-23 — EXERCICE-LIBRE-PRESENTATION-TIROIR

## Identifiant et objectif

Mission « Exercice libre — nouvelle présentation du tiroir du mouvement » (prompt `docs/PROMPT-CLAUDE-CODE-EXERCICE-LIBRE-PRESENTATION-2026-12-23.md` et quatre compléments de Hermann du 23/12/2026). Elle présente le tiroir du mouvement de l'exercice libre déplié dans la Composition comme dans Figma `15249:27521` (séries identiques) et `15271:27562` (séries variables). Elle crée aussi le stepper « − / + avec clavier et raccourcis » de la spec `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4 pour Charge, Pause et Pause entre les côtés.

- Branche : `feat/composition-formats-rail-20261221`.
- Commit de départ : `096d7a03b`.
- Commit final : voir « État Git ».

## Périmètre demandé et traité

**Demandé** : le tiroir du mouvement de l'exercice libre seulement. Les autres formats et la feuille modale restent inchangés.

Blocs, dans l'ordre :
- cadre Mode et « Autre résultat mesuré » ;
- Séries | Durée ;
- Charge | Pause et le lien « + Personnaliser chaque série » ;
- carte « Exécution des deux côtés ? » ;
- Bip de cadence ;
- Phases ;
- en séries variables : le tableau, « + Ajouter une série » et « Regrouper les séries ».

Compléments de Hermann :
- présentation seulement ;
- réutiliser l'existant ;
- les écarts entre le code et Figma vont dans « Écarts code / Figma », pas dans « À CLARIFIER » ;
- stepper §4 à développer pour Charge, Pause et Pause entre les côtés, et « Égaliser » s'il est décrit.

**Traité** : tout le périmètre. Le drapeau `freeDrawer` vaut : en ligne, sans format, sans format rapide.

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**
- Transitions du Brouillon : `setSeriesCount`, `setUniformTarget`, `setUniformPause`, `setSideRecovery`, `setLoadEnabled`, `setLoadValue`, `setSideMode`, `setSideOrder`, `setCadenceBeep`, `setVariable`.
- Bornes `EXECUTION_BOUNDS`, défauts du Profil, calculs, GPS, phases.
- Affichage conditionnel (pause entre les côtés si bilatéral, ordre si N > 1).
- Tableau des séries variables (`seriesTable`).
- Clavier (`useSheetKeyboard`, `KeyboardField`).
- Feuille modale et tous les formats (Circuit, AMRAP, EMOM, For Time, Tabata, etc.).
- `InlineStepper` : comportement par défaut.
- `SegmentedControl` : comportement par défaut.
- `KeyboardAccessoryBar` sans raccourcis.

**CHANGE**
- Mise en page du tiroir de l'exercice libre (`freeDrawerBody`).
- Gabarits `FreeExerciseDrawer.tsx`.
- Steppers Charge, Pause et Pause entre les côtés.
- Raccourcis du clavier pour Pause et Charge.
- Libellés i18n `freeDrawer`.
- Props additives :
  - `SegmentedControl` : `fixedOrder`, `inlineGap` ;
  - `InlineStepper` : `valueNode` ;
  - `KeyboardAccessoryBar` : `shortcuts`.

**FORBIDDEN**
- Toute nouvelle règle de calcul, de borne ou de défaut.
- Les tuiles Par côté / Alterné (non demandées à développer).
- Un stepper pour Séries, Durée ou Bip.
- Toute modification hors exercice libre.

**Preuve PRESERVE**
- Les suites des formats et de la feuille modale passent (voir « Tests »).
- Les nouvelles props valent `undefined` ou `null` par défaut. Sans elles, le rendu suit l'ancien chemin.

## Constats et modifications

1. **Mode** : bloc de 74 de haut, marges 6, trois options égales, écart 4, ordre fixe Distance | Répétitions | Durée (`fixedOrder`). « Autre résultat mesuré » apparaît dessous, avec la même règle qu'avant.
2. **Séries identiques**, cadres de 76 en deux colonnes séparées de 8 :
   - Séries | Durée (ou Répétitions, Distance) : champs au clavier existants ;
   - Charge | Pause : stepper §4.
   Le lien « + Personnaliser chaque série » ouvre le tableau des séries variables (`chooseSeriesType("VARIABLE")`, existant).
3. **Séries variables** : le tableau existant est dans un cadre. Dessous :
   - « + Ajouter une série » (existant) ;
   - « Regrouper les séries », qui revient aux séries identiques (`chooseSeriesType("UNIFORM")`, existant).
4. **Carte « Exécution des deux côtés ? »** : le titre, puis le contrôle existant Avec | Sans avec le menu d'ordre. La bande « Pause entre les côtés » (stepper §4) suit l'affichage conditionnel du code.
5. **Bip de cadence** : ligne de 38 avec le contrôle existant. Les phases et la récupération suivent dans leurs cadres.
6. **Stepper §4** (`freeStepper`, sur `InlineStepper` `appearance="bare"`, boutons − / + existants), valeur Bold 18 bleue :
   - toucher la valeur ouvre le clavier existant ;
   - « — » signifie « sans » ;
   - Pause : pas sur la grille des pauses du Profil (`nextGridValue` / `previousGridValue`), bornes `EXECUTION_BOUNDS.pauseSeconds`, « — » à 0 ;
   - Charge :
     - « — » si la charge est désactivée ;
     - + l'active avec les valeurs gardées (1 kg si aucune) ;
     - ± 1 kg ;
     - − sous 1 kg revient au trait ;
     - toucher le trait active la charge et ouvre le clavier (`chooseLoad("WITH")`, existant) ;
   - Pause entre les côtés : grille des pauses, bornes `EXECUTION_BOUNDS.sideRecoverySeconds`.
7. **Raccourcis du clavier** (barre au-dessus du clavier) :
   - Pause : « Sans », 15″, 30″, 45″, 1′ ;
   - Charge : « Sans ».
   Un raccourci applique sa valeur, puis le clavier se ferme.

## Synchronisation code / documentation

**Classe A — conformité.**
- Spec Composition des formats §4 (Hermann, 22/12/2026) : « un stepper seul (trait « — » pour sans, valeur sinon) … clavier avec raccourcis. Plus de segmenté Sans | Avec sur Charge » ; raccourcis de pause « 15″, 30″, 45″, 1′ » et « Sans ».
- Figma `15249:27521` / `15271:27562`.
- Aucune spécification modifiée.
- Les tests remplacés portent l'annotation `[… — remplacé le 23/12/2026]`.

## Écarts code / Figma

Ces écarts sont décidés dans Figma ou dans la spec, mais absents du code. Hermann décide de la suite.

1. **« Égaliser »** (spec §4) : non développé, faute de cas. En séries identiques, le Brouillon ne porte qu'une charge et une pause communes (`toUniform` garde la première ligne). Les valeurs ne peuvent donc jamais différer dans ces cadres. En séries variables, chaque ligne du tableau a sa valeur et Figma `15271:27562` ne dessine aucun cadre global.
2. **Tuiles Par côté / Alterné avec pictogrammes** (Figma) : non créées. La carte garde le contrôle existant Avec | Sans et le menu d'ordre (BY_SIDE ≈ Par côté, BY_SERIES ≈ Alterné). Les libellés Non / Oui de Figma ne sont donc pas affichés, et l'état « Non » n'est pas dessiné.
3. **Pause entre les côtés** : Figma la montre avec Par côté. Le code l'affiche pour les deux ordres (affichage conditionnel inchangé).
4. **Séries | Durée** : Figma dessine des steppers − / +. Le code garde les champs au clavier, car ces cadres n'ont pas été cités pour le stepper.
5. **Bip de cadence** : Figma dessine un stepper et une icône de haut-parleur. Le code garde le contrôle Autre / 1″ / Sans ; aucune icône n'existe dans `KodjoIcon`.
6. **Icônes** : l'icône de charge et celle de « Regrouper les séries » sont absentes de `KodjoIcon`, donc non affichées.
7. **Stepper**, détails non décrits par la spec. Je n'ai fait que le strict minimum :
   - pas de la charge : 1 kg, plafond 999 ;
   - raccourcis de la charge et de la pause entre les côtés : non décrits (Charge : « Sans » seul ; Pause entre les côtés : aucun) ;
   - fermeture du clavier après un raccourci ;
   - activation de la charge à 1 kg.
8. **« Récupération après l'exercice »** : non dessinée, conservée en dernier.

## À CLARIFIER

Aucun. Une seule contradiction de la spec (marge basse de 10 ou de 14 dans les cadres de 76) ; le prompt l'a tranchée (14).

## Preuves et tests

- `npx tsc --noEmit -p .` : propre.
- ESLint sur les fichiers modifiés : aucune nouvelle erreur. Les 5 erreurs `react-hooks` et les 2 avertissements relevés existaient avant, hors des lignes modifiées.
- Nouvelle suite `ExecutionParametersSheet.exerciceLibrePresentation2312.test.tsx`, 7 tests PASS :
  - ordre des blocs dans les deux variantes ;
  - Mode en ordre fixe et changement de Mode ;
  - stepper Charge (trait ↔ valeur) ;
  - stepper Pause (grille, trait à 0) ;
  - raccourcis de la Pause ;
  - carte des deux côtés (Avec ↔ Sans, Pause entre les côtés en stepper, valeur du Profil) ;
  - ajout de série en séries variables.
- Tests adaptés à la nouvelle présentation, chacun annoté :
  - `d689`, `distance`, `drawerFollow.r0912`, `tableauFluide0812` ;
  - `CompositionScreen.arbitrages0312`, `CompositionScreen.auditFigma0712`, `CompositionScreen.d608` ;
  - `variablesN1.0412` (en place, liens au lieu du segmenté) ;
  - `src/shared/i18n/index.test.ts` (« Bip de cadence » n'est plus interdit, puisque Figma en fait le titre de la ligne).
- Suites voisines (`--maxWorkers=2`) : résultat consigné ci-dessous.

Suites lancées :
- `src/features/activities`, `src/features/composition`, `src/features/execution`, `src/features/preferences`, `src/shared` : 1 753 tests ;
- `CompositionScreen*`, `CompositionMovementFlow`, `movementPhaseDurations`, `ExerciseScreen`.

Après correction, tous les échecs restants existaient déjà au commit de départ `096d7a03b`. Je l'ai vérifié en relançant les mêmes suites dans un worktree temporaire à ce commit (13 échecs identiques, worktree retiré ensuite) :
- `ExecutionParametersSheet.test` : D-434, PRE4-3.8/AC7 ;
- `pre4Story11Controls` : empreinte de `tokens.ts` ;
- `CompositionScreen.test` : D-511, réhydratation ;
- `CompositionScreen.deposeFormat0412` ;
- `CompositionScreen.r7` ;
- `ExerciseScreen.test` : 3 tests ;
- `CompositionMovementFlow` : 2 tests ;
- `movementPhaseDurations.a2b`.

Aucun échec nouveau.

## Hypothèses non démontrées

- Le rendu (marges, tailles, bordures `#D6DBEB`, largeur des colonnes de 171) n'est jugé que sur iPhone. Jest ne mesure aucune géométrie.

## Vérifications restant à faire sur iPhone

- Rendu des deux variantes comparé à Figma.
- Toucher de la valeur des steppers et ouverture du clavier.
- Raccourcis au-dessus du clavier.
- Maintien des boutons − / +.

## Fichiers modifiés

- `src/features/activities/FreeExerciseDrawer.tsx` (nouveau)
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/shared/ui/ProfileStepper.tsx`
- `src/shared/ui/SegmentedControl.tsx`
- `src/shared/i18n/resources/frExecutionParameters.ts`, `enExecutionParameters.ts`
- Tests listés plus haut, et la nouvelle suite.
- Ce rapport.

## État Git

Voir le compte rendu de clôture : hash du commit de livraison, branche poussée, fusion `--no-ff` dans `integration/fortime-programmes-20261211`.
