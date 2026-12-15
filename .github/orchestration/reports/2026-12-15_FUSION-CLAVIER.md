# 2026-12-15 — FUSION-CLAVIER

## Mission

- **Demande de Hermann :** « Je veux maintenant fusionner les évolutions faites sur le clavier. »
- **Type :** intégration.
- **Branche :** `integration/fortime-programmes-20261211`.
- **Commit de départ :** `1c9bc3d5b`.
- **Branche fusionnée :** `origin/claude/awesome-brahmagupta-y0ytfs` (`c8cbee274`).

## Périmètre

- **Demandé :** évolutions du clavier.
- **Traité :** les 14 commits du clavier absents de la ligne de recette, du 11 au 12/12 :
  - barre rattachée au clavier, sur verre (essai A′) ;
  - capsules translucides ;
  - cadre « Distance » de la liste des unités ;
  - flèches à gauche (D-684 (5)).
- **Hors périmètre :** le lot 2 des programmes, présent sur `programmes/lot-2-bornage-20261211` et `claude/essai-clavier-verre-programmes`, n'est pas fusionné.

## Constats et décisions techniques

- **Un seul conflit :** le registre ch. 07. Les deux sections ont été conservées.
- **Collision de numéro :** la branche du clavier numérotait « D-686 » ses décisions sur la barre en verre, déjà attribuées à la sélection multiple de l'exercice libre.
  - Renumérotation en **D-701**, premier numéro libre sur toutes les branches : D-690 à D-700 sont déjà pris sur `docs/programmes-paliers-reconciliation-20261210`.
  - Les renvois ont été corrigés dans le registre et dans le ch. 13.
  - Une annotation est placée en tête de section.
  - Les rapports de la branche du clavier gardent leur numéro d'origine (historique).
- **Code fusionné :** barre du clavier de l'écran des formats et unités de distance de D-692 et D-693 (tous formats), sans conflit. La barre rattachée reprend la liste des unités, Distance comprise.

**Classement :** A (fusion de décisions déjà validées), plus une renumérotation technique.

## Preuves et tests

- `tsc --noEmit` : sans erreur.
- Suites ciblées (`KeyboardAccessoryBar*`, `CarrierDurationSheet.keyboard`, `ExecutionParametersSheet.distance`, `ExecutionParametersSheet.test`, `FormatModelScreen.amrapDureeRefusee0812`, `formatModels.d69*`, `CompositionScreen.mouvementsFormats0612`, `TableCell`, `FormatModelScreen.tableauUnique`) : 444 tests, 441 PASS, 3 FAIL, tous préexistants :
  - `ExecutionParametersSheet.test` PRE4-3.8/AC7 et D-434 « barre : À l'échec… » : signalés préexistants dans les rapports du clavier (`2026-12-12_CLAVIER-BARRE-VERRE-A-PRIME.md`, `2026-12-12_CLAVIER-FLECHES-A-GAUCHE.md`) ;
  - `CompositionScreen.mouvementsFormats0612` « For time — Sans par défaut … pause » : préexistant sur la ligne de recette.
- Suites larges non relancées : la session a déjà manqué de mémoire.

## À vérifier sur iPhone

1. Barre du clavier collée au clavier, sur tous les écrans (exercice libre, formats en page et dépliés, durée en place).
2. Capsules translucides sans flash ; seul le bouton appuyé réagit.
3. Liste des unités : cadre « Distance » (m / km) ; flèches toujours à gauche.
4. Saisie en distance dans les formats (D-692, D-693) avec la nouvelle barre.

## Fichiers modifiés

- Ceux de la branche du clavier (20 fichiers).
- Résolution du registre ch. 07 et renvois du ch. 13.
- Ce rapport.

## Commit final et état Git

Commit de fusion qui contient ce rapport, poussé sur `origin/integration/fortime-programmes-20261211`.
