# 2026-12-27 — MODALE-MOUVEMENT-UNIQUE

## Mission

- **Identifiant** : MODALE-MOUVEMENT-UNIQUE (refonte, option A de l'analyse `2026-12-27_ANALYSE-DEFILEMENT-MODALE.md`).
- **Demande de Hermann** (27/12/2026, verbatim) : « A. Fait un composant propre d'un point de vue de code et de sa structure, si possible réutilisable. »
- **Option A** (telle que proposée) : « Un seul moteur. Une seule animation pilote à la fois la liste, le défilement et la hauteur de la carte, à l'ouverture comme à la fermeture. »
- **Branche** : `refactor/reveal-scroll`, créée depuis `integration/fortime-programmes-20261211` @ `b26b5dccd`.
- **Worktree** : `C:\Dev\KODJO-REVEAL` (temporaire).

## Périmètre

- **Demandé** : le défilement de la modale à l'ouverture et à la fermeture d'une liste en tiroir (ligne « Thème de couleurs » de la modale des dates du programme). Code propre et réutilisable.
- **Réellement traité** :
  - un composant partagé `RevealScrollView` et son calcul pur `revealPlan` ;
  - le raccordement de `PeriodDrawer` (prop `revealAnchor`) ;
  - le raccordement de `PlanningPopover` en mode centré (la zone qui défile devient `RevealScrollView`, le bas est figé pendant le dévoilement) ;
  - le retrait de la logique propre à l'écran du programme (`themeLift`, valeur animée du défilement, mesures et origine du défilement).

## PRESERVE / CHANGE / FORBIDDEN

| | Élément | Résultat |
|---|---|---|
| PRESERVE | Primitive de défilement : `ScrollView` (version `Reanimated.ScrollView`, même composant natif) | inchangée |
| PRESERVE | Tiroir `PeriodDrawer` : progression, durées (`CIRCUIT_REVEAL_DURATION_MS` / `CIRCUIT_HIDE_DURATION_MS`), courbe, `contentAtTop`, rapport de mouvement `DrawerMotionContext` | inchangé |
| PRESERVE | Bas fixe de la carte pendant le thème (recette du 25/12) et relâche à hauteur retrouvée seulement (écart d du 26/12) | conservé, désormais déclenché par le dévoilement ; tests « bas fixe » verts sans modification |
| PRESERVE | Modes `fixedTop` (Repos, structure), carte centrée simple (calendrier), en-tête fixe (photo du format) | inchangés (aucun dévoilement demandé : `maxHeight` libre) |
| PRESERVE | Ligne du thème : appui, choix d'un thème qui referme la liste, autres lignes | inchangé |
| CHANGE | Défilement à l'ouverture / la fermeture de la liste des thèmes | une seule progression (UI thread) mène hauteur visible et position, au rythme du tiroir |
| CHANGE | API `PlanningPopover` | `fixedBottom`, `scrollRef`, `onScrollMetrics`, type `PopoverScrollMetrics` retirés (utilisés uniquement par l'écran du programme) |
| FORBIDDEN | Autres modales, `ProgramCopySheet` (sa propre `Modal`), règles métier, documents | non touchés |

## Analyse historique (avant correction)

- Parcours : modale des dates du programme → « Thème de couleurs » → choix d'un thème.
- 22/12 : défilement animé de l'écran (`scrollTo` natif, lancé après l'ouverture).
- 25–26/12 : bas fixe piloté par l'écran (`themeLift`, minuterie de relâche), corrigé par l'écart d (relâche à hauteur retrouvée).
- `b35d45594` (THEME-DEFILE-ENTETE) puis `e1de9722f` (THEME-DEFILE-CONTINU) : défilement mené par une valeur animée Reanimated, la hauteur de la carte restant posée par la mise en page React et la fermeture par le `scrollTo` animé d'iOS.
- `2d91e0301` (analyse) : quatre mouvements, trois moteurs. Attribution des à-coups **plausible** (bornage d'iOS quand la position demandée dépasse « contenu − zone visible », hauteur posée par React, fermeture sur un autre moteur), non démontrée sur appareil.
- Ce lot ne corrige pas un défaut introduit par un commit précis. Il remplace les trois moteurs par un seul.

## Conception

- `revealPlan.ts` (pur) :
  - `openingPlan` / `closingPlan` calculent les bornes de départ et d'arrivée (zone visible, position) ;
  - `revealAt(plan, t)` donne la position intermédiaire ;
  - les deux bornes respectent `position ≤ contenu − zone visible`, donc toute position intermédiaire aussi : iOS ne ramène jamais la position demandée.
- `RevealScrollView` :
  - fournit un contexte à ses descendants ;
  - à la demande d'un tiroir, mesure la ligne d'ancrage (`measureLayout` dans le contenu), prend la même durée et la même courbe que le tiroir, puis mène `maxHeight` et `scrollTo` image par image sur le fil de l'interface (`useAnimatedReaction`) ;
  - `onRevealChange(true/false)` signale le début et le retour à l'état d'avant.
- `PeriodDrawer` :
  - avec `revealAnchor`, sa demande part du même effet de mise en page que sa propre animation ;
  - sans `revealAnchor`, le comportement est inchangé.
- `PlanningPopover` (centré) :
  - `onRevealChange(true)` fige le bas avant l'affichage ;
  - `false` relâche le bas, selon la règle de l'écart d ;
  - la hauteur maximale de la zone qui défile tient compte du bas figé, des marges et de l'en-tête fixe.

## Synchronisation code / documentation

- **Classe D (technique)** : comportement décidé inchangé (22/12, 25/12, 26/12), seul le mécanisme change. Aucun document normatif touché.

## Preuves et tests

- `npx tsc --noEmit -p .` : aucune erreur.
- `npx jest` (`--maxWorkers=2`) sur `ProgramScreens`, `ProgramNew.d704`, `ProgramSheet.dureeRepos.d702`, `ProgramStructureCard.cycles.d711`, `ProgramStructureCard.repos.d702`, `revealPlan`, `RevealScrollView` : **7 suites, 183/183 PASS**.
- Tests ajoutés :
  - `revealPlan.test.ts` (5) : bornes, et faisabilité à chaque pas de la progression ;
  - `RevealScrollView.test.tsx` (2) : demande, durée et courbe du tiroir, retour signalé ; aucun dévoilement sans ancre.
- Test remplacé dans `ProgramScreens` : l'ancien test vérifiait l'ancien mécanisme (`withTiming` de l'écran vers 708) ; le nouveau vérifie la liste dévoilée dans la zone qui défile puis refermée.
- ESLint, sur les nouveaux fichiers et `PeriodDrawer` : aucune erreur. Sur `PlanningWheelPopover`, 2 erreurs `react-hooks` déjà présentes sur la base (3 avant).

## Hypothèses non démontrées / à vérifier sur iPhone

- Fluidité réelle : une seule progression doit supprimer l'arrêt et la reprise. Non vérifiable sans iPhone.
- `measureLayout` (Fabric) appelé de façon synchrone avant la première image du tiroir. Si sa réponse est retardée, le défilement démarrerait une image après le tiroir.
- À vérifier sur iPhone : modale des dates, ouverture et fermeture du thème, avec la carte entièrement visible et avec la carte qui défile ; bas de la carte immobile ; modales Repos et Calendrier inchangées.

## Fichiers modifiés

- `src/shared/ui/revealPlan.ts` (nouveau)
- `src/shared/ui/RevealScrollView.tsx` (nouveau)
- `src/shared/ui/__tests__/revealPlan.test.ts` (nouveau)
- `src/shared/ui/__tests__/RevealScrollView.test.tsx` (nouveau)
- `src/features/programs/PeriodDrawer.tsx`
- `src/features/planning/PlanningWheelPopover.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport

## Commit final et état Git

Voir le commit de livraison sur `refactor/reveal-scroll` et sa fusion `--no-ff` dans `integration/fortime-programmes-20261211`.
