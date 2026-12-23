# Mission TABLEAU-SERIES-FLUIDE — recette iPhone du 08/12/2026, bascule Identiques ↔ Variables

## Identifiant et objectif

- Identifiant : `TABLEAU-SERIES-FLUIDE`.
- Objectif : supprimer l'effacement / la réapparition du tableau des séries de l'exercice libre déplié (Composition) lors de la bascule Identiques ↔ Variables.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-DIST-TABLEAU`, branche `fix/tableau-series-fluide-0812` créée depuis `feat/distance-lot-1-socle-exercice-libre`.
- Commit de départ : `71394f1c9` (docs(rapport): mission VALEURS-SAISIES — écran de fin de séance).
- Jonction `node_modules` → `C:\Dev\Application-routine\node_modules`.

## Périmètre demandé

Texte exact de Hermann (recette iPhone du 08/12/2026), il fait foi :

> « Lors du passage de la série fixe à variable, le tableau et les colonnes du tableau s'effacent et réapparaissent. Les colonnes identiques ne doivent pas changer, le tableau doit s'étendre et se raccourcir de manière fluide, sans apparition / disparition. »

Attendu (prompt de mission) : même cadre et même en-tête en place ; colonnes communes (cible, Charge, Pause, croix) immobiles, titres et valeur de la première ligne compris ; seule la colonne de tête change (« Nb séries » ↔ « # », nombre ↔ « Série 1 ») en fondu enchaîné sur place ; extension vers le bas en tiroir (lignes 2..N, « + Ajouter une série »), raccourcissement de bas en haut sans disparition brusque ; rien de changé hors exercice libre déplié (`advancedInline`).

## Périmètre réellement traité

Exercice libre déplié uniquement (`advancedInline`, feuille `presentation="inline"`). Feuille modale, formats (dont Progression) et catalogue : chemin de rendu inchangé (`VariableTable` sans `persistent`, toujours dans `<Fade>`).

## Constats (cause)

- En Identiques, le tableau était un élément distinct (`SheetMotionView` `testID="execution-sheet-uniform-table"`), rendu **sous** le groupe `execution-sheet-variable-group` ; en Variables, un autre élément (`VariableTable`) rendu **dans** le groupe, enveloppé dans `<Fade>`.
- À la bascule, l'un était démonté (sortie Q41 : découpe refermée + contenu qui descend) pendant que l'autre apparaissait en fondu (`<Fade>`) : cadre, en-tête et colonnes communes disparaissaient puis réapparaissaient.

## Correction

Mécanisme réutilisé : la transition de place existante de la feuille (`SheetMotionView`, E-20 : le cadre découpe son contenu et le révèle en s'agrandissant). `useCircuitCardsReveal` (option `drawer`) n'a pas été retenu : il anime un bloc à partir d'une hauteur nulle, alors qu'ici la première ligne doit rester en place et les lignes partagent un même ensemble de clés d'identité (glisser des lignes, RC-5) qu'un second conteneur aurait cassé.

1. **Un seul tableau** (`VariableTable`, nouvelle propriété `persistent`) monté dans le groupe en Identiques comme en Variables : même cadre (`SheetMotionView` à transition de place et découpe), même en-tête. En Identiques, la ligne est celle d'avant (`uniformInlineRow` : mêmes champs `count`, `uniformTarget`, Charge, `pause`, croix inactive, mêmes testID). Le `testID` du cadre suit le type (`execution-sheet-uniform-table` / `execution-sheet-table`) sans démontage.
2. **Colonne de tête en fondu enchaîné** : titre « Nb séries » ↔ « # » (`FadeText` à clés distinctes, l'un sort, l'autre entre, sur place) ; tête de ligne nombre ↔ poignée + « Série 1 » (`FadeView` autour du nombre ; `DraggableRow` propriété `leadFade` : vue de fondu de la tête, entrée réactivée pour la seule première ligne au passage en Variables).
3. **Colonnes communes** : à la bascule, les cellules de la première ligne sont remplacées sur place, sans animation propre, par des cellules de même rendu (alignement au pixel du 07/12) ; la cible de la ligne 1 n'a plus de fondu de sortie au retour en Identiques.
4. **Extension** (Identiques → Variables) : les lignes sont montées d'un bloc (`SheetMotionGroupMount`, aucune révélation propre) ; le cadre et le groupe s'agrandissent par leur transition de place et les révèlent de haut en bas ; « + Ajouter une série » et son séparateur, désormais dans le groupe, sont révélés de même.
5. **Raccourcissement** (Variables → Identiques), en deux rendus : un rendu préparatoire (`seriesSwitch = "closing"`, rien de visible) pose la sortie de chaque élément — ligne 1 sans animation propre (tête en fondu), lignes 2..N et zone « + Ajouter une série » / séparateur en sortie « tiroir » (`SheetMotionView exit="hold"`, nouvelle animation `revealHoldExiting` : l'élément reste affiché, immobile, pendant `SHEET_MOTION_MS`) ; le passage est appliqué au rendu suivant (effet), le cadre se raccourcit et recouvre ces éléments de bas en haut.
6. Durées : uniquement celles de `motion.ts` (fondus `FADE_ENTERING`/`FADE_EXITING` = `MOTION_FADE_MS` ; transition de place et maintien = `SHEET_MOTION_MS` = `MOTION_ZONE_MS`). « Réduire les animations » : aucune animation (fournisseur `NO_MOTION`, `ReduceMotion.System`).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : valeurs, brouillon (`setVariable`, `setVariableFromSingleSeries`, `withoutUntouchedSecondSeries`), glisser des lignes (clés d'identité, RC-5), croix, clavier, testID existants, rendu de la feuille modale, des formats et du catalogue — démontré par les suites existantes (voir Tests) et par le chemin `persistent === undefined` inchangé.
- CHANGE : structure du tableau des séries de l'exercice libre déplié ; place dans l'arbre du séparateur sous « + Ajouter une série » (dans le groupe au lieu de sous le groupe, même position à l'écran) ; message d'annulation d'un retrait rendu dans la même zone, à la même place.
- FORBIDDEN (respecté) : aucune primitive remplacée, aucune réimplémentation de mécanisme d'animation (extension de `SheetMotionView` et de `DraggableRow`, composants partagés existants).

## Preuves et tests

- `npx tsc --noEmit -p .` : aucune erreur.
- `npx eslint` sur les 4 fichiers touchés : 0 erreur (1 avertissement antérieur : `toVerifyColors` inutilisé). Règle `react-hooks/set-state-in-effect` levée localement, avec justification, sur l'effet de bascule (rendu en cascade voulu).
- Nouveau test `src/features/activities/__tests__/ExecutionParametersSheet.tableauFluide0812.test.tsx` (texte de Hermann en commentaire) : un seul cadre monté au travers des deux bascules, **même instance** du cadre et des titres Charge / Pause / écart de tête, « Nb séries » ↔ « # », 0 ↔ 3 lignes, valeurs cible et pause de la première ligne identiques à celles des séries identiques, « + Ajouter une série » et séparateur présents en Variables seulement — PASS.
- Suites existantes (Jest `--maxWorkers=1`, fichiers ciblés) :
  - `src/features/activities/__tests__/ExecutionParametersSheet*.test.tsx` (26 suites existantes + la nouvelle), `fieldFocus.recette2711matin`, `MovementLevelsScreen.a32` : **27 suites, 501 tests, PASS**.
  - `CompositionScreen.auditFigma0712`, `CompositionScreen.arbitrages0312`, `ExecutionParametersSheet.distance`, `.glisserFige0812`, `.variablesN1.0412` (lot ciblé) : **5 suites, 50 tests, PASS**.
  - `CompositionScreen.mouvementsFormats0612`, `ExerciseEditingPaths.integration`, `FormatModelScreen.c3`, `.emomSerieTour`, `.tableauUnique`, `seriesToVerify.recette2911` : PASS.
  - `ExerciseScreen.test.tsx` : 3 échecs (« Feuille des paramètres MFN (PRE-7, story A2.1) » : occurrence copiée d'un geste ; recette JA R-3 ; création locale) — **antérieurs** : mêmes 3 échecs reproduits sur le code de départ (fichiers de la mission restaurés temporairement), sans lien avec le tableau des séries.

## Hypothèses non démontrées

- Jest ne joue aucune animation : le fondu enchaîné de la colonne de tête, l'agrandissement « tiroir », le maintien des lignes 2..N pendant le raccourcissement et l'absence de tout clignotement des colonnes communes ne sont pas démontrés hors iPhone.
- Le maintien des lignes repose sur le comportement natif de Reanimated 4.5.1 (sortie animée d'un enfant gardée tant que son animation dure, sous-vues non animées retirées si aucun ancêtre n'a de sortie ; `LayoutAnimationsProxy`, lu dans les sources) — non observé sur appareil.

## Éléments non corrigés ou hors périmètre

- Passage en Identiques par retrait des lignes jusqu'à une seule (croix) : comportement inchangé (non cité).
- Bas du cadre : pendant l'agrandissement, ses coins arrondis suivent le bord animé (découpe portée par le cadre lui-même) ; aucun autre élément de la feuille modifié.

## Vérifications à faire sur iPhone

1. Exercice libre déplié, Identiques (3 séries) → Variables : cadre et en-tête immobiles ; « Nb séries » se change en « # » et le nombre en « Série 1 » en fondu sur place ; Répétitions/Durée/Distance, Charge, Pause et croix de la ligne 1 ne bougent pas ; le tableau s'étend vers le bas en révélant les lignes 2 et 3 puis « + Ajouter une série ».
2. Variables → Identiques : le tableau se raccourcit de bas en haut en recouvrant les lignes 2..N et « + Ajouter une série » (aucune disparition brusque) ; « Série 1 » redevient le nombre en fondu ; colonnes communes immobiles.
3. Identiques à 1 série → Variables (deuxième série à renseigner) : même comportement, deux lignes.
4. Non-régression : glisser d'une ligne (écran figé, dépose fluide), croix d'une ligne, « + Ajouter une série », saisie au clavier dans les cellules et dans le nombre de séries ; feuille modale et formats dépliés inchangés.

## Synchronisation code / documentation

Classe A — conformité à la règle générale des mouvements (`src/shared/ui/motion.ts`, décision de Hermann du 06/12/2026 : « rien ne doit jamais se faire brusquement mais toujours en fondu ») et à la demande de recette ci-dessus ; aucune règle fonctionnelle touchée. Documents mis à jour : aucun (A). Cahier de recette : aucun test visuel ajouté (règle « pas de test visuel »).

## Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/activities/SheetMotion.tsx`
- `src/features/activities/sheetTable.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.tableauFluide0812.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-08_TABLEAU-SERIES-FLUIDE.md` (ce rapport)

## Commit final et état Git

- Commit de code : `f15892a5f` — fix(exercice-libre): tableau des séries unique et fluide à la bascule Identiques ↔ Variables.
- Commit du rapport : voir `git log` de la branche (commit documentaire rattaché au commit de code).
- État Git : branche `fix/tableau-series-fluide-0812`, non poussée, arbre propre après le commit du rapport (aucun push, merge ni rebase).
