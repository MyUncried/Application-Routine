# Mission CLAVIER-TABLEAU-FGI — recette iPhone du 08/12/2026, écarts f, g, i

## Identifiant et objectif

- Identifiant : `CLAVIER-TABLEAU-FGI`.
- Objectif : corriger trois écarts constatés par Hermann en recette iPhone (texte exact ci-dessous, il fait foi), un commit par point, test Jest ciblé par point.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-DIST-CLAVIER`, branche `fix/clavier-tableau-0812` créée depuis `feat/distance-lot-1-socle-exercice-libre`.
- Commit de départ : `1cd2466f5` (fix(distance): appui long sur le bouton d'unité…).
- Jonction `node_modules` → `C:\Dev\Application-routine\node_modules` (destination réelle de celle de `C:\Dev\KODJO-DISTANCE`).

## Périmètre demandé

- f) « AMRAP un seul exercice en boucle : sélection du mode durée, après le message la durée reste sélectionnée. Il faut que durée ne soit pas sélectionné (si un autre mode était déjà sélectionné, revenir dessus, si aucun mode ne l'était, n'en sélectionner aucun). »
- g) « Clavier incrément (AMRAP, Death by) : le bouton +/- n'apparaît pas sur Death by ; le bouton +/- a changé : les deux signes doivent être l'un juste au dessus de l'autre, sans cet espace important qu'il y a entre les deux. »
- i) « tableau de séries variables : déplacement d'une ligne : après l'appui long, l'écran bouge en même temps que la ligne, il faut que l'écran reste figé pendant le déplacement. »

## Périmètre réellement traité

- f : traité (AMRAP déplié en place dans la Composition).
- g : resserrement des signes traité ; « +/- sur Death by » **non traité — À CLARIFIER** (voir plus bas).
- i : traité (tableau des séries variables de la feuille des paramètres d'exécution).

## Constats et causes

### f — Durée refusée restant sélectionnée

- Un AMRAP d'un seul mouvement est posé dans la Composition comme une carte de format (Circuit d'origine `AMRAP`, D-645) ; déplié en place, `FormatModelScreen` ouvre la feuille sur une Composition provisoire où ce mouvement unique est produit en **Exercice seul** (`buildModelElements`, pas de Circuit).
- `forTimeDurationRefused` (qui grise la Durée avec le message sous le cadre) exige un Circuit AMRAP : il renvoie faux, la Durée reste proposée.
- Le choix Durée était appliqué au Brouillon de la feuille, puis refusé au commit (`refused` → `Alert.alert(lastRepetitionsLocked)`), l'unité du tableau restant inchangée — mais la feuille dépliée ne se ferme pas, et le segmenté (variante `inline` de `SegmentedControl`, entièrement contrôlée par `draft.mode`) restait sur Durée.

### g — Bouton ±

- Chaque signe (« + », « − ») occupe sa propre ligne de 17 (police 22) : centres à 17 l'un de l'autre, d'où le vide. Aucun changement de ce style dans le code depuis son introduction (1d7084965, 26/11) ; la sensation de « changement » n'a pas pu être rattachée à un commit.
- Death by : la règle écrite impose un incrément positif (doc Formats l. 1111 : « Le Death by conserve un incrément positif, au minimum +1 dans l’unité choisie (§13 du complément du 5 novembre) » ; l. 718 : « l'ajouter au Death by : À CLARIFIER ») ; registre des paramètres `DEATH_BY_INCREMENT` `min: 1` (validation `elementFormat.ts`) ; exécution `deathByScopeOf` (`plan.ts`) ramène toute valeur ≤ 0 à 1.

### i — Écran qui bouge pendant le glisser

- Pendant le glisser d'une ligne (`DraggableRow`, responder JS), seule la ScrollView propre de la feuille était coupée (`scrollEnabled={!isDraggingRow && !inlineMode}`). Dépliée en place dans la Composition, la feuille n'a pas de défilement propre : la liste de la Composition (ScrollView du corps) continuait de défiler sous le doigt.
- Mécanisme existant réutilisé : `SwipeScrollLockContext` / `useSwipeScrollLock` (`src/shared/ui/swipeScrollLock.ts`), fourni par la Composition (`lockSwipeScroll` → `setNativeScrollLock("swipe")`, `scrollEnabled` coupé tout de suite par `setNativeProps`, puis par l'état de l'écran).

## Modifications réalisées

| Point | Commit | Fichiers |
| --- | --- | --- |
| f | `004170c66` fix(formats): AMRAP déplié en place — la Durée refusée n'est plus sélectionnée (recette du 08/12, f) | `src/features/activities/ExecutionParametersSheet.tsx` (prop `modeRefused`, garde dans `chooseMode`), `src/features/sessions/FormatModelScreen.tsx` (AMRAP déplié en place : `modeRefused` annonce le message et refuse), tests `src/features/sessions/__tests__/FormatModelScreen.amrapDureeRefusee0812.test.tsx`, `src/features/activities/__tests__/ExecutionParametersSheet.modeRefuse0812.test.tsx` |
| g | `bd55f4512` fix(clavier): bouton ± — « + » et « − » resserrés l'un au-dessus de l'autre (recette du 08/12, g) | `src/features/activities/KeyboardAccessoryBar.tsx` (`SIGN_STACK_TIGHTEN = 8`, style `signPartBelow`), test `src/features/activities/__tests__/KeyboardAccessoryBar.signe0812.test.tsx` |
| i | `9f4646f27` fix(feuille): glisser d'une série variable — la liste hôte reste figée (recette du 08/12, i) | `src/features/activities/ExecutionParametersSheet.tsx` (`useSwipeScrollLock` pris/rendu dans `onDraggingChange` du tableau des séries variables), test `src/features/activities/__tests__/ExecutionParametersSheet.glisserFige0812.test.tsx` |

PRESERVE / CHANGE / FORBIDDEN :

- PRESERVE : message `lastRepetitionsLocked` (même texte, même alerte native) ; modale non dépliée de la page du format ; For time ; Tabata/30/30/HIIT ; couleurs et tailles du bouton ± ; tableau des phases ; mécanique `DraggableRow` ; défilement propre de la feuille modale.
- CHANGE : sélection du Mode refusée (AMRAP déplié) ; position verticale du « − » ; verrou de la liste hôte pendant le glisser d'une série variable.
- FORBIDDEN : primitive native remplacée (aucune) ; règle d'incrément du Death by (non modifiée).

## Preuves et tests

Toutes les commandes avec `--maxWorkers=1`, uniquement sur les fichiers concernés.

- `npx jest src/features/sessions/__tests__/FormatModelScreen.amrapDureeRefusee0812.test.tsx src/features/activities/__tests__/ExecutionParametersSheet.modeRefuse0812.test.tsx` : PASS, 3/3. Avec la garde neutralisée temporairement : 3/3 FAIL (le test détecte bien le défaut).
- `npx jest src/features/activities/__tests__/KeyboardAccessoryBar.signe0812.test.tsx src/features/activities/__tests__/ExecutionParametersSheet.recette2611soir.test.tsx` : PASS, 8/8.
- `npx jest src/features/activities/__tests__/ExecutionParametersSheet.glisserFige0812.test.tsx` : PASS, 1/1. Avec la prise du verrou neutralisée temporairement : 1/1 FAIL.
- Non-régression : `npx jest src/features/activities/__tests__/ExecutionParametersSheet.test.tsx src/features/activities/__tests__/SwipeActionsRow.scrollLock.test.tsx src/features/sessions/__tests__/FormatModelScreen.amrapRepetitions0212.test.tsx` : PASS, 283/283.
- `npx tsc --noEmit -p .` : sortie 0, aucune erreur.

## Hypothèses non démontrées

- g : la remontée de 8 (centres à 9) est calculée sur les métriques supposées d'Inter SemiBold à 22 ; le rendu exact ne se juge que sur iPhone.
- i : Jest ne joue aucun défilement natif ; le test prouve la prise et la restitution du verrou de la Composition, pas l'immobilité réelle de l'écran.
- f : le scénario « aucun mode choisi » est couvert au niveau de la feuille (`ExecutionParametersSheet.modeRefuse0812`) ; le parcours complet dans la Composition n'a pu être reconstruit qu'avec Répétitions déjà choisi (la réédition d'une carte relit toujours une unité).

## Éléments non corrigés ou hors périmètre

- **g, Death by — À CLARIFIER** : afficher ± sur l'incrément du Death by contredit la règle écrite (incrément positif, au moins + 1) et exigerait de décider l'incrément négatif du Death by : borne (1 comme l'AMRAP ?), comportement à l'exécution quand l'objectif atteint la borne, validation (`min: 1`), réédition. Sans ces décisions, le bouton produirait une valeur refusée à la validation et ignorée à l'exécution. Question à Hermann : « Le Death by peut-il avoir un incrément négatif ? Si oui, l'objectif est-il borné à 1 comme l'AMRAP, et que se passe-t-il une fois la borne atteinte ? »
- f : appliqué au seul AMRAP déplié en place (cité par Hermann). Le For time utilise la même alerte au même endroit mais n'a pas été modifié (non cité).
- i : tableau des phases (`WorkPhasesTable`) non modifié (non cité).

## Vérifications restant à effectuer sur iPhone

1. f : Composition → carte AMRAP d'un seul mouvement dépliée → mouvement déplié → toucher Durée : message affiché, segment revenu sur Répétitions ; mouvement sans unité : message, aucun segment sélectionné.
2. g : clavier sur l'Incrément par tour de l'AMRAP : « + » juste au-dessus de « − », sans grand vide, groupe centré dans le bouton.
3. i : exercice libre (et format) déplié dans la Composition, séries variables : glisser une ligne par sa poignée — la liste ne défile pas pendant le glisser, elle redéfile après le lâcher.

## Synchronisation code / documentation

- f : classe A (règle du 05/11/2026, n-charge-colonne, et texte de Hermann) — aucun document modifié.
- g : classe D pour le resserrement (rendu) ; classe C pour Death by (non arbitré, À CLARIFIER ci-dessus, aucune règle créée).
- i : classe A (règle appliquée aux cartes, recette du 16/11/2026, constat e) — aucun document modifié.

## Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/activities/KeyboardAccessoryBar.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.amrapDureeRefusee0812.test.tsx` (nouveau)
- `src/features/activities/__tests__/ExecutionParametersSheet.modeRefuse0812.test.tsx` (nouveau)
- `src/features/activities/__tests__/KeyboardAccessoryBar.signe0812.test.tsx` (nouveau)
- `src/features/activities/__tests__/ExecutionParametersSheet.glisserFige0812.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-08_CLAVIER-TABLEAU-FGI.md` (ce rapport)

## Commit final et état Git

- Commits de code : `004170c66` (f), `bd55f4512` (g), `9f4646f27` (i).
- Commit final : le commit documentaire qui contient ce rapport, directement après `9f4646f27` sur `fix/clavier-tableau-0812` (hash communiqué dans le compte rendu).
- Aucun push, merge, rebase ni reset. `C:\Dev\KODJO-DISTANCE` non touché. Metro non lancé ni arrêté.
