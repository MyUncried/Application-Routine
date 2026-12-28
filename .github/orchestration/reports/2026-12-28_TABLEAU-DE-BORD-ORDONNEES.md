# 2026-12-28 — TABLEAU-DE-BORD-ORDONNEES

## Objectif

Tableau de bord d'un programme (`ProgramDashboardScreen`, D-722). Demandes de Hermann du 28/12/2026, citées :

1. « Les Graphiques : il manque l'ordonnée du tableau »
2. « On change de format de ces contrôles segmentés :
   - pas de cadre coloré
   - l'option active en gras et bleu, les autres en noir regular
   - les options séparées par une barre verticale par exemple
   - séance et durée doivent apparaître sur les trois graphiques, à la même place en face du titre du cadre, les trois contrôles sont dépendants
   - il manque les quatre tuiles en haut de la page avec les indicateurs »
   (précision de Hermann : le dernier point concerne la page, pas le contrôle segmenté)
3. « Retire l'option Spécialité du graphique répartition dans le temps
   Les deux courbes : chaque phase doit avoir la couleur de fond utilisée dans le programme. »

## Branche et commit de départ

- Branche : `fix/tableau-de-bord-ordonnees`, worktree `C:\Dev\KODJO-ORD`.
- Base : `origin/integration/fortime-programmes-20261211` @ `ced0609be`.
- Rien n'a été poussé ni fusionné.

## Périmètre demandé et périmètre traité

| Point | Demandé | Traité |
|---|---|---|
| Ordonnées | Axe gradué pour Évolution et Répartition, en Séances et en Durée | Fait |
| A. Format des contrôles | Variante partagée, sans cadre, option active en gras bleu, barre verticale | Fait : variante `text` de `SegmentedControl` |
| B. Unité sur les trois cartes | Séances \| Durée en face du titre, contrôles liés | Fait : Cumul, Évolution, Répartition |
| C. Quatre tuiles | Calculées sans estimation, règle écrite | **Programme** faite. **Adhérence, Complètes, Douleur bloquées** : aucune règle écrite (voir « À clarifier ») |
| D. Spécialités retirées | Contrôle Catégories \| Zones, calcul simplifié | Fait. Calcul retiré aussi |
| E. Couleur des phases | Couleur de la phase du programme sur les bandes | Fait. Source : `ProgramSummaryPhase.color` |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - les couleurs des données (bleu pour le réalisé, orange seulement pour le manqué) ;
  - le repère « maintenant » ;
  - le comportement de l'écran : menu, Replanifier, manquées, programme terminé, unité mémorisée pour la session ;
  - les calculs de `programDashboard.ts` (Synthèse, Cumul, Évolution, Répartition par catégorie et par zone) ;
  - les variantes `standard`, `parameters` et `inline` de `SegmentedControl`, ainsi que tous ses autres usages ;
  - l'axe des semaines, aligné sur les barres et les points.
- **CHANGE** :
  - l'axe des ordonnées : graduations, filets, et tracés rapportés au maximum de l'axe ;
  - le nouveau format des contrôles, l'unité sur les trois cartes, la tuile Programme ;
  - Spécialités retirées ;
  - la couleur des bandes de phase.
- **FORBIDDEN** :
  - aucune valeur estimée ;
  - aucun orange hors du manqué ;
  - aucun contrôle dessiné à la main dans l'écran ;
  - aucune règle de tuile inventée ;
  - aucune fusion ni aucun push.

Vérification de PRESERVE :
- `git diff` ne touche ni aux couleurs `BLUE` et `MISSED`, ni à `computeProgramDashboard`, sauf deux points : le retrait de la dimension SPECIALTY et l'ajout de la couleur portée par les bandes.
- Les tests existants « orange seulement sur le manqué », « programme terminé », « Replanifier » et « menu natif » restent verts.
- Les suites `SegmentedControl*` existantes restent vertes.

## Analyse historique

- `6c726acc0` : création de l'écran. Les graphiques n'avaient qu'une ligne de base ; la rangée de tuiles avait été exclue (« indicateurs non encore spécifiés »).
- `a3165c039` : ajout des programmes terminés.
- `ced0609be` : la pastille d'unité et le contrôle de répartition passent en variante `inline`. Ce format est remplacé ici, à la demande de Hermann.
- Il n'y a pas de régression : ce sont des évolutions demandées.

## Constats et décisions

### Ordonnées

`dashboardAxis(max, minimum, pas)` est une fonction pure de `programDashboard.ts` :
- les pas sont ronds ;
- le maximum de l'axe est arrondi au pas supérieur ;
- l'axe compte de 3 à 5 graduations depuis 0.

Échelles par graphique et par unité :

| Graphique | Unité | Échelle | Libellés |
|---|---|---|---|
| Évolution | Séances | 0 à 100 %, par pas de 25 | Format de Figma (« 50% », clé existante `percentAxis`) |
| Évolution | Durée | Pas de 5, 10, 15 et 30 min, puis 1, 2, 3, 5, 10 h… | « 0 », « 1 h », « 30 min » |
| Répartition | Séances ou minutes | Pas de 1, 2, 5, 10… | Nombres seuls, comme le prévoit la DSF § 7 (« Axe vertical en nombres seuls ») |

Échelle minimale sans donnée : 2 séances, 60 minutes ou 1 h. Il n'y a aucune division par zéro.

Mise en page :
- une colonne de 30 px à gauche du tracé, comme dans Figma (tracé à x = 41) ;
- des filets `GRID` ;
- l'axe des semaines est décalé de la même largeur.

Valeurs relevées sur le jeu de test (programme de 3 semaines, 3 séances réalisées : 45 + 30 min la 1ʳᵉ semaine, 60 min la 2ᵉ) :

| Graphique | Unité | Graduations |
|---|---|---|
| Évolution | Séances | 0%, 25%, 50%, 75%, 100% |
| Évolution | Durée | 0, 1 h, 2 h, 3 h (2 h 15 cumulées) |
| Répartition | Séances | 0, 1, 2 |
| Répartition | Durée | 0, 20, 40, 60, 80 (75 et 60 min) |

### Figma

Le nœud `16019:30399` dessine bien un axe des ordonnées : 0% à 100% par 25 pour l'Évolution, 0 à 3 pour la Répartition, avec des filets `#E2E5EC`. Le rendu suit ce relevé, avec deux écarts :
- les libellés gardent le style `axisText` existant (Medium 9), alors que Figma les dessine en Regular 9 ;
- les modes Durée ne sont pas dessinés dans Figma.

### Contrôles

La variante `text` du contrôle segmenté partagé :
- n'a ni cadre, ni fond, ni indicateur ;
- affiche l'option active en `editableValue` (Semi Bold 13/16) et en `colors.primary`, les autres en `parametersText` (Regular 13/16) et en `colors.textPrimary` ;
- sépare les options par un filet `colors.divider` de 1 × 12 ;
- donne à chaque option 28 de haut, portés à 44 par la zone tactile (`hitSlop`) ;
- utilise les rôles `tablist` et `tab`, avec l'état sélectionné ;
- remplace le libellé en fondu commun (`FadeText` est remonté quand l'état change).

Écart avec Figma : la proposition Figma montre encore des contrôles encadrés. La demande de Hermann prévaut.

### Unité

`UnitControl` est placé à droite de l'en-tête de chacune des trois cartes. Il s'appuie sur l'état `unit` partagé : un appui sur l'une change les trois, et tout l'écran.

### Tuiles

Seule la tuile **Programme** a une règle écrite :
- DSF § 2 : « cet écran est celui de la tuile Programme (sélectionnée) » ;
- D-717 : « x / N séances ».

Elle est calculée par `programTile` sur le pourcentage de séances réalisées sur N, arrondi. Pour N = 0, elle affiche 0 %. Pour un programme terminé, les mêmes `counts` portent sur toute sa durée. Son style vient de Figma `16019:30575` (fond `#EDF3FF`, contour `#2451BE` de 1,5, 90 × 62).

Sur le jeu de test, programme en cours comme programme terminé : « 30 % », « 3 / 10 ».

### Spécialités

L'option est retirée du contrôle. Le calcul est retiré aussi, car le changement était simple et sans risque :
- `DashboardDimension = "CATEGORY" | "ZONE"` ;
- le champ `specialties` disparaît de `DashboardSession` et de la projection d'écran ;
- les clés i18n `dimensionSpecialties` et `noteSessions/noteMinutes.SPECIALTY` sont supprimées.

La dimension choisie n'était pas mémorisée (simple état du composant, Catégories par défaut). Il n'y a donc pas de retour à prévoir.

### Couleur des phases

La source est `ProgramSummaryPhase.color`, calculée par `phaseColorMap(program.phaseTheme, …)`. C'est la couleur utilisée par la frise de la carte (`ProgramCardFrieze`) et par la frise du catalogue. Aucune nouvelle palette n'a été créée.

- Les bandes sont opaques, comme sur la frise, et les tracés et les barres sont dessinés par-dessus. Les bandes actuelles n'utilisaient pas d'opacité.
- Le nom de la phase prend la couleur de texte de la frise (`phaseTextColor`).
- La phase en cours se distingue par un nom en Semi Bold. Le fond un peu plus marqué n'est plus possible, puisque la couleur est imposée.

## Documentation

Classe **B** : évolutions validées par Hermann. Le patch est préparé et vérifié, mais **non appliqué** : `_bmad-output/TABLEAU-DE-BORD-ORDONNEES/integration-documentaire-registre.patch`.

- Il annote la DSF § 2, § 4, § 6, § 7 et § 8, et ajoute l'axe des ordonnées et le format des contrôles. Le texte d'origine est conservé, avec des annotations datées.
- Il ajoute D-723 au registre (chapitre 07).
- Vérification : `git apply --cached --check` avec un index temporaire, à partir de `origin/docs/programmes-paliers-reconciliation-20261210` (`b33f0ae1b`) : **OK**.

## Tests

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | OK |
| ESLint sur les fichiers modifiés | 0 erreur, 0 avertissement |
| `rc.js` (React Compiler) | `ProgramDashboardScreen.tsx` : 17 composants compilés, aucun échec. `SegmentedControl.tsx` : « skipped » déjà présent avant (désactivation ESLint existante dans le composant) |
| Jest `--maxWorkers=2` : `ProgramDashboardScreen.test.tsx` | 15 / 15 |
| Jest : `programDashboard.test.ts`, `SegmentedControl*.test.tsx`, `demoPrograms.test.ts` | 73 / 73 (5 suites) |
| Jest `--maxWorkers=2` `src/features/programs` complet | 56 / 57 suites, 630 / 631 tests ; seul échec : `ProgramCreationAbandon.integration`, déjà présent (signalé à ignorer) |
| `hardcodedUserText.test.ts` | Échec déjà présent (`programPerfWorld.ts`), aucun fichier de cette livraison cité |

Tests ajoutés :
- `dashboardAxis` : pas ronds, maximum, cas zéro et cas NaN ;
- `programTile` ;
- couleur portée par les bandes dans le calcul ;
- à l'écran :
  - les 4 combinaisons d'axes, avec les valeurs chiffrées et le nombre de filets ;
  - le tracé rapporté au maximum de l'axe (y = 42) ;
  - le format des contrôles sur les trois cartes et leur synchronisation ;
  - Catégories | Zones, sans Spécialités ;
  - la tuile Programme, en cours et terminé ;
  - les couleurs des 4 bandes ;
  - l'affichage en un temps, qui inclut maintenant la tuile et l'axe ;
- variante `text` du composant partagé : styles, séparateurs, absence de cadre, zone tactile de 44, accessibilité.

## Hypothèses non démontrées

- La lisibilité du tracé bleu sur les phases les plus soutenues (par exemple les thèmes Bleu, Violet, Terracotta) n'est pas vérifiée.
- Avec le thème Terracotta, des bandes orangées apparaissent : c'est la couleur de phase choisie par l'utilisateur, pas une donnée manquée.

## À clarifier (Hermann)

🔵 Les trois tuiles suivantes n'ont aucune règle de calcul écrite (ni DSF, ni registre D-717, D-721 ou D-722, ni ancienne maquette « PROG 6 », qui en propose d'ailleurs d'autres) :

| Tuile | Ce que montre Figma `16019:30399` | Ce qu'il faut décider |
|---|---|---|
| **Adhérence** | « 90 % » puis « 18 / 20 · Début » | Le dénominateur : réalisées + manquées ? créneaux échus, rattrapables compris ? Et le sens de « · Début » : depuis le début, ou nom de phase ? |
| **Complètes** | « 89 % » puis « 16 / 18 » | Vraisemblablement les séances terminées parmi les réalisées (D-717 : terminée, partielle, abandonnée), mais ce n'est écrit nulle part |
| **Douleur** | « 2,4 / 10 » puis « ↓ 1,6 pt » en vert | Quelle douleur (avant ou après la séance), quelle moyenne (sur tout le programme, sur la dernière semaine ?), quelle référence pour la variation, et l'affichage quand le suivi de la douleur est désactivé |

Elles ne sont pas affichées d'ici là. Le DSF § 2 dit aussi que ces tuiles mènent chacune à leur écran, qui n'est pas spécifié.

## À vérifier sur iPhone

- Les libellés de l'axe sont lisibles, sans débordement de la carte, et alignés sur leur filet.
- L'axe des semaines reste aligné sur les barres et les points.
- Les contrôles texte : taille, barre, bleu et gras, appui facile.
- Le fondu du libellé au changement d'option.
- La tuile Programme et son style.
- Les couleurs des bandes avec plusieurs thèmes de phases.

## Fichiers modifiés

- `src/features/programs/ProgramDashboardScreen.tsx`
- `src/features/programs/programDashboard.ts`
- `src/shared/ui/SegmentedControl.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`
- `src/test-utils/programDashboardFixtures.ts`
- Tests :
  - `src/features/programs/__tests__/ProgramDashboardScreen.test.tsx`
  - `src/features/programs/__tests__/programDashboard.test.ts`
  - `src/features/programs/__tests__/demoPrograms.test.ts`
  - `src/shared/ui/__tests__/SegmentedControl.test.tsx`
- Patch documentaire : `_bmad-output/TABLEAU-DE-BORD-ORDONNEES/integration-documentaire-registre.patch`
- Ce rapport.

## Commit final et état Git

Le hash du commit et l'état Git sont donnés dans la réponse de livraison (commit unique sur `fix/tableau-de-bord-ordonnees`).
