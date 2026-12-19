# 2026-12-12 — CLAVIER-LISTE-UNITES-CADRE-DISTANCE

## Identifiant et objectif

Mission `CLAVIER-LISTE-UNITES-CADRE-DISTANCE`. Hermann, recopié textuellement : « Redéveloppe uniquement le bouton « Distance » de la liste des unités de la barre du clavier numérique (formats et exercice libre : même barre). Tout le reste est déjà développé et ne change pas ». Référence Figma : écran « Distance : clavier numérique, liste des unités » (nœud `14479:25882`), cadre « Cadre — Distance » (`14479:26029`).

## Branche et commit de départ

- Branche : `claude/awesome-brahmagupta-y0ytfs`.
- Commit de départ : `3e807a0db` (barre du clavier, capsules translucides à 80 %, D-686 (6)).
- Branche d'essai iPhone : `claude/essai-clavier-verre-programmes` (version 50 de la base de données), où la livraison est reportée par fusion.

## Périmètre demandé

Spécification 1 à 6 (cadre unique de la largeur de deux boutons et de leur écart ; libellé « Distance » d'environ 70 pt ; deux cadres d'unité égaux avec une marge de 4 pt ; unité sélectionnée sur fond blanc en gras, non sélectionnée sur fond bleu à 8 % avec contour bleu à 35 % ; appui sur une unité = choix, appui sur le libellé = rien ; les unités suivent le système courant).

**Liste PRESERVE / CHANGE / FORBIDDEN :**
- **PRESERVE** : le reste de la barre et son comportement, à savoir les 4 unités, l'ouverture par appui court, le masquage des flèches, de « Fermer » et de « À l'échec », les boutons « Répétitions » et « Durée », l'appui long et le choix du système.
- **CHANGE** : le rendu des deux unités de distance dans la liste.
- **FORBIDDEN** : nouvelle modale, nouveau geste, changement des unités ou des systèmes.

## Périmètre réellement traité

`KeyboardAccessoryBar.tsx`, seulement le bloc `unitList`, plus des styles et constantes dédiés. J'ai ajouté le libellé `keyboardBar.distance` en français et en anglais, mis à jour les tests et annoté le registre D-684.

## Constats (Figma)

Métadonnées du nœud `14479:26029` :
- cadre de 185 × 32, soit 2 × 88,5 + 8 d'écart ;
- libellé « Distance » à x = 6, largeur 58 ;
- unités « m » à x = 74 et « km » à x = 129,5, chacune de 51,5 × 24 à y = 4 : marges de 4 en haut, en bas, à droite et entre les deux ;
- ordre : cadre « Distance », « Répétitions », « Durée » ;
- capture : m sélectionné sur fond blanc, km dans un cadre violet clair à contour.

## Modifications réalisées

**Bloc `unitList` :**
- Les choix autres que `REPETITIONS` et `DURATION` sont regroupés dans un `View` `keyboard-unit-distance`, avec le style des boutons (`styles.button`, et sous iOS 26 `buttonGlass` avec liseré `glassRim`).
- Sa largeur vaut deux boutons et leur écart : `flexGrow: 2`, `flexBasis: BAR_SLOT_GAP`, à côté des boutons en `flexGrow: 1`, `flexBasis: 0`. On a alors (W − 3g)/2 + g = 2 × (W − 3g)/4 + g.
- Il porte le libellé « Distance » dans une zone de 70 pt, centré verticalement et non actionnable.
- Il contient les deux `Pressable` d'unité, avec `flexGrow: 1` et `flexBasis: 0`, donc de même taille :
  - hauteur 28 pt (36 − 2 × 4), rayon 14 ;
  - marges de 4 pt, réglées par `paddingVertical`, `paddingRight` et `gap`.
- Unité sélectionnée : fond `#FFFFFF`, texte `labelSelected` (graisse 600).
- Unité non sélectionnée : fond `rgba(92,77,255,0.08)`, contour de 1 pt `rgba(92,77,255,0.35)`, texte normal. Le bleu est celui du texte de la barre, `#5C4DFF`.
- Unité refusée (D-684 (2)) : désactivée, son cadre reste visible et seul le libellé est atténué.
- `hitSlop` vertical de 12 pt, pour étendre la zone de toucher.
- Accessibilité : VoiceOver annonce chaque unité « Distance, m » ; le libellé est masqué.
- « Répétitions » et « Durée » restent rendus par le même `button()` qu'avant.

**Systèmes :** aucune logique ajoutée. Les unités proposées sont celles que l'écran fournit déjà (`unitMenu.choices`, système courant), donc la liste change dès que le système change.

## Preuves et tests

- `npx tsc --noEmit` : OK.
- ESLint sur les fichiers touchés : aucun problème.
- Nouveau `KeyboardAccessoryBar.distance1212.test.tsx` : **8/8 PASS**. Il couvre :
  - le rendu dans les deux systèmes (m/km, yd/mi), sans jamais les unités de l'autre système ;
  - le changement de système qui remplace les unités aussitôt ;
  - la sélection de chaque unité dans chaque système (fond blanc, graisse 600, choix appelé, liste refermée) ;
  - le cadre non sélectionné, ni blanc ni transparent ;
  - la largeur égale à deux boutons et leur écart (calcul flexbox pour W = 354, 370 et 390), la même hauteur, les marges de 4, les cadres égaux et le rayon ;
  - l'appui sur le libellé, qui ne fait rien.
- Tests adaptés :
  - `KeyboardAccessoryBar.uniteListe1112` : l'assertion « 4 boutons de même taille » est remplacée pour m/km et conservée pour Répétitions et Durée ;
  - `KeyboardAccessoryBar.verreA1112` : une unité désactivée garde son cadre et seul son libellé est atténué.
- `KeyboardAccessoryBar*`, `ExecutionParametersSheet*` (dont `.distance`) et `src/shared/i18n` : **597 PASS, 2 FAIL préexistants**. Ces deux tests de `ExecutionParametersSheet.test` (PRE4-3.8/AC7 et « barre : À l'échec… », D-434) échouaient déjà sur la base non modifiée.
- `FormatModelScreen.uniteListe1112`, `CarrierDurationSheet.keyboard0611`, `CompositionScreen.mouvementsFormats0612` : **60/60 PASS**.

## Hypothèses non démontrées

- La barre fait 36 pt de haut, pas 32 comme dans Figma. Les cadres d'unité font donc 28 pt de haut, au lieu de 24.
- Jest ne mesure ni les largeurs réelles en pixels, ni le rendu translucide.

## Éléments non corrigés ou hors périmètre

- Les échecs Jest préexistants listés ci-dessus.
- L'icône « GPS actif » de l'option Distance du Mode, dans la feuille : hors de la barre, non concernée.

## Vérifications restant à effectuer sur iPhone

- Marges de 4 pt autour et entre les cadres d'unité.
- Lisibilité du libellé « Distance » et des unités, sur fond clair comme sur fond foncé.
- Cadre non sélectionné visible.
- Zones de toucher de m/km et yd/mi.
- Alignement sur la ligne de « Répétitions » et « Durée ».
- Changement de système par appui long.

## Documentation (règle de synchronisation code / documentation)

Classe B : registre, chapitre 07.
- D-684, texte de recette : « 4 boutons de même taille » est annoté comme remplacé pour les deux unités de distance.
- **D-684 (4)** est ajouté, avec la demande recopiée textuellement, les éléments inchangés et le choix technique.
- Contrats d'écran (chapitre 13) : aucune formulation sur la liste des unités, rien à annoter.

## Fichiers modifiés

- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/features/activities/__tests__/KeyboardAccessoryBar.distance1212.test.tsx` (nouveau)
- `src/features/activities/__tests__/KeyboardAccessoryBar.uniteListe1112.test.tsx`
- `src/features/activities/__tests__/KeyboardAccessoryBar.verreA1112.test.tsx`
- `src/shared/i18n/resources/frExecutionParameters.ts`
- `src/shared/i18n/resources/enExecutionParameters.ts`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `.github/orchestration/reports/2026-12-12_CLAVIER-LISTE-UNITES-CADRE-DISTANCE.md` (ce rapport)

## Commit final et état Git

Commit de livraison unique (code, tests, documentation et ce rapport) sur `claude/awesome-brahmagupta-y0ytfs`, poussé sur `origin`, puis fusionné dans `claude/essai-clavier-verre-programmes`. Le hash et l'état final sont communiqués dans la réponse de clôture : un rapport ne peut pas contenir le hash du commit qui le contient.

---

## Reprise — proportions (12/12/2026)

**Retour de Hermann (classe B)** : « En terme de proportion, Répétition et Durée doivent prendre la place d'un bouton chacun, Distance doit prendre la place de deux boutons. Tu as mal proportionné les boutons ».

**Départ** : `c1874b87e`.

**Constat** : la livraison précédente reposait uniquement sur des parts flexibles. Le calcul théorique donne le bon rapport, mais je ne peux pas mesurer le rendu sur l'appareil ; l'écart que voit Hermann n'est donc pas expliqué avec certitude. Un écart connu existe : Yoga ne descend pas une base flexible sous le rembourrage d'un élément. Les boutons « Répétitions » et « Durée » ont un rembourrage horizontal de 2 × 2 pt, le cadre « Distance » une base de 6 pt ; cela ne fait que quelques points d'écart.

**Modification** (`KeyboardAccessoryBar.tsx`, bloc `unitList`) : les largeurs ne dépendent plus d'une répartition flexible. Elles sont posées à partir de la largeur mesurée de la barre, sur la grille des quatre emplacements de la barre habituelle (`keyboardBarSlotWidth`) :
- « Répétitions » et « Durée » : chacun dans un emplacement `keyboard-unit-cell-*` de la largeur d'un emplacement ; le bouton le remplit ;
- cadre « Distance » : 2 emplacements + 1 écart ;
- avant la première mesure de la barre : retour aux parts flexibles équivalentes.

**Tests** :
- `tsc` OK ; ESLint OK.
- `KeyboardAccessoryBar*` : **25/25 PASS**. Nouveau test : pour une barre de 390, 402 ou 430 pt, « Répétitions » et « Durée » font un emplacement chacun, « Distance » fait 2 emplacements + 1 écart, et l'ensemble occupe exactement les quatre emplacements.
- `ExecutionParametersSheet*` : 495 PASS, 2 FAIL préexistants (`ExecutionParametersSheet.test` PRE4-3.8/AC7 et « barre : À l'échec… », D-434).
- Formats, durée en place, Composition : 60/60 PASS. Un échec isolé lors d'un premier passage était le test « For time » instable déjà connu ; il est passé lors de deux nouvelles exécutions.

**Documentation** : registre D-684 (4) annoté.

**À vérifier sur iPhone** : proportions 1 / 1 / 2, alignement avec la grille de la barre habituelle.

---

## Reprise — vidéo iPhone du 12/12/2026 (03:18) : liste écrasée

**Départ** : `38e3e21b9`.

**Constat (vidéo de 3,5 s, images extraites)** : dans « Modifier une séance », exercice libre « Sauts 2 jambes », l'appui sur « Durée » ouvre la liste des unités. « Distance », « Répétitions » et « Durée » sont alors écrasés et superposés dans une boîte d'environ 50 pt à gauche de la barre, avec des traits verticaux : les cadres d'unité réduits à leur contour. La barre habituelle, elle, s'affiche normalement.

**Cause (démontrée par calcul à partir du code et de la vidéo ; la mesure elle-même n'a pas été journalisée)** :
- La reprise précédente posait des largeurs fixes à partir de `barWidth`, mesuré par l'`onLayout` de la barre.
- Une boîte d'environ 50 pt implique `keyboardBarSlotWidth(barWidth)` proche de 0, donc une largeur mesurée d'au plus 34 pt environ, alors que la barre affichée occupe toute la largeur.
- La mesure de la barre rattachée au clavier (`InputAccessoryView`) n'est donc pas fiable. Sa cause native n'est pas établie.
- La barre habituelle, qui n'utilise que des parts flexibles, n'est pas touchée.
- Le défaut a été introduit par `38e3e21b9` et détecté par la vidéo.

**Modification** (`KeyboardAccessoryBar.tsx`, bloc `unitList`) :
- Les largeurs tirées de la mesure sont supprimées.
- La liste compte trois emplacements flexibles, sans rembourrage, donc dont la base flexible est respectée :
  - `keyboard-unit-cell-REPETITIONS` et `keyboard-unit-cell-DURATION` : base 0, une part ;
  - `keyboard-unit-cell-distance` : base d'un écart, deux parts.
- Le cadre « Distance » et les boutons remplissent leur emplacement.
- On obtient exactement (W − 3g)/4 par emplacement et 2 emplacements + 1 écart pour « Distance », la même grille que la barre habituelle. Cela corrige aussi le léger écart de la première version, où la base flexible était posée sur des boutons à rembourrage horizontal de 2 pt.

**Tests** :
- `tsc` OK ; ESLint OK.
- `KeyboardAccessoryBar*` : **25/25 PASS**.
  - Le test des largeurs mesurées est remplacé : pour une mesure de 0, 30 ou 402 pt, aucune largeur n'est tirée de la mesure, et les parts restent 1 / 1 / 2 avec une base d'un écart.
  - Le calcul flexbox est vérifié pour W = 354, 370 et 390 pt.
- `ExecutionParametersSheet*` : 495 PASS, 2 FAIL préexistants (PRE4-3.8/AC7 et « barre : À l'échec… »).
- Formats, durée en place, Composition : 60/60 PASS.

**Documentation** : registre D-684 (4) annoté (correction du choix technique, règle inchangée).

**À vérifier sur iPhone** : liste pleine largeur, proportions 1 / 1 / 2, alignement avec la barre habituelle.
