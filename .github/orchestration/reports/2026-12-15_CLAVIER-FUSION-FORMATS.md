# 2026-12-15 — CLAVIER-FUSION-FORMATS

## Mission

- **Objectif :** fusionner la barre du clavier validée sur iPhone le 12/12/2026 dans `feat/formats-presentation-champs`, pour la tester dans Routine BMAD. Procédure fournie par Hermann le 15/12/2026, avec son complément sur le rattachement natif (essai A′).
- **Type :** intégration.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `cc2c03b75`, égal à `origin/feat/formats-presentation-champs`.
- **Source :** `origin/claude/awesome-brahmagupta-y0ytfs` :
  - dernier commit `c8cbee274` ;
  - dernier commit de code `10372e772` ;
  - base `6f04987c5`.

## Périmètre

- **Demandé :** fusion `--no-ff` du clavier seul, sans `programmes/lot-2-bornage-20261211` ; contrôles des étapes 3 et 4 et du complément.
- **Réellement traité :**
  - la fusion demandée ;
  - les contrôles de cohérence ;
  - la propagation sur `integration/fortime-programmes-20261211`.
- **Antécédent :** la même fusion avait été faite d'abord directement sur la ligne de recette (`958b6df22`, rapport `2026-12-15_FUSION-CLAVIER.md`), avant réception de la procédure. La présente fusion la refait sur la branche des formats, comme demandé. Les deux résolutions du registre sont identiques.

## Constats

1. **Un seul conflit**, dans le registre ch. 07, comme attendu. Les deux côtés sont gardés : les décisions des formats, puis les compléments du clavier. Aucune section n'est dupliquée et aucune décision n'est supprimée.
2. **Écart à la procédure — numérotation.** La procédure demande de ne pas renuméroter et situe les décisions des formats de D-687 à D-693. Or **D-686 existe déjà sur la branche des formats** : « Exercice libre : plusieurs mouvements posés en une fois », commit `2b3d537b3`, 12/12/2026.
   - Garder « D-686 (1) à (6) » du clavier aurait créé deux décisions D-686 différentes.
   - Les décisions du clavier sont donc renumérotées **D-701**, premier numéro libre sur toutes les branches : D-690 à D-700 sont pris sur `docs/programmes-paliers-reconciliation-20261210`.
   - Une annotation est placée en tête de section, et les renvois du registre (bloc B9) et du ch. 13 sont corrigés.
   - Les rapports de la branche du clavier gardent leur numéro d'origine (historique).
   - D-684 (4) « Cadre Distance » et D-684 (5) « Flèches à gauche » sont inchangés.
3. **Écart au complément — `INLINE_FORMAT_BAR_RESERVE`.** Le complément la dit retirée. La branche du clavier elle-même la garde dans `CompositionScreen.tsx` : 3 usages, contre 4 dans sa base `6f04987c5`. La fusion ne la réintroduit donc pas. `barHeight`, `KEYBOARD_BAR_HEIGHT` et `durationBarHeight` sont absents du code. Point à surveiller sur iPhone (Composition, format déplié) : une marge en trop au-dessus du clavier est possible.
4. **Aucune barre posée sur l'écran.** Les sources de `KeyboardAccessoryBar` sont rattachées (`attached`) ou propres à leur écran, comme sur la branche du clavier. `KeyboardAccessoryBar.tsx` et `CarrierDurationSheet.tsx` sont identiques à la branche du clavier.
5. **Cases de saisie des tableaux de formats.** Elles passent toutes par `TableCell` (`FormatTables.tsx`) : `useAttachedKeyboardBar`, `inputAccessoryViewID={bar.id}` et `{bar.accessory}`. Cela vaut pour les cases de distance ajoutées par D-692 et D-693, et pour les colonnes du For time, d'EMOM, de Superset et de Progression (`ForTimeBlocks`). La branche des formats n'a ajouté aucun `TextInput` depuis `6f04987c5`.
6. **Flèches à gauche dans la feuille.** `ExecutionParametersSheet.distance.test.tsx` attend l'ordre chevrons, unité, échec, Fermer (voir les tests).

## Preuves et tests

Voir la section « Résultats » ajoutée à la fin.

## Hypothèses non démontrées

- Rendu et synchronisation de la barre sur iPhone : contrôle de Hermann.
- Largeur mesurée de la barre animée des formats (`slotWidth` / `barWidth`), signalée par la procédure.

## Modifications réalisées

- Fusion `--no-ff` de `origin/claude/awesome-brahmagupta-y0ytfs`.
- Résolution du registre ch. 07 et renumérotation D-701 (ch. 07 et ch. 13).
- Ce rapport.

## Non corrigé / hors périmètre

- `INLINE_FORMAT_BAR_RESERVE` (constat 3), laissé tel que la branche du clavier l'a livré.
- Lot 2 des programmes : non fusionné.

## À vérifier sur iPhone

1. Barre collée au clavier, sur tous les écrans : feuille d'exercice, formats en page et dépliés, durée en place.
2. Aucune cellule cachée sous la barre quand le clavier est ouvert, et pas de marge excessive dans la Composition (constat 3).
3. Dans un format, boutons de la barre animée bien placés, ni décalés ni écrasés (`slotWidth`).
4. Flèches à gauche ; cadre « Distance » de la liste des unités ; seul le bouton appuyé réagit.

## Fichiers modifiés

- Les 20 fichiers de la branche du clavier.
- Registre ch. 07 et ch. 13 (résolution, renumérotation).
- Ce rapport.

## Commit final et état Git

Commit de fusion qui contient ce rapport sur `feat/formats-presentation-champs`, poussé sans forcer, puis fusionné dans `integration/fortime-programmes-20261211`.

## Résultats

- **Types :** `npx tsc --noEmit` sans erreur.
- **Jest** (`KeyboardAccessoryBar`, `ExecutionParametersSheet`, `FormatModelScreen`, `CarrierDurationSheet`, `CompositionScreen.mouvementsFormats0612`) : 49 suites, 808 tests ; 772 PASS, 32 ignorés, 4 FAIL.
- **Trois échecs connus,** non imputables au clavier :
  - `ExecutionParametersSheet.test`, PRE4-3.8/AC7 ;
  - `ExecutionParametersSheet.test`, D-434 « barre : À l'échec… » ;
  - `CompositionScreen.mouvementsFormats0612`, « For time — Sans par défaut … pause ».
- **Quatrième échec,** comparé avec la branche des formats non fusionnée comme le demande la procédure : `FormatModelScreen.uniteListe1112`, « Renforcement : … m / km grisés (Distance non admise) ».
  - Il est **imputable à D-693** (`cc2c03b75`, Distance admise en Renforcement), pas au clavier : il échoue avant la fusion, et les suites larges de D-693 avaient été interrompues par manque de mémoire.
  - Le test a été mis à jour (m / km actifs, ancienne attente annotée « remplacé ») : 2/2 PASS.
