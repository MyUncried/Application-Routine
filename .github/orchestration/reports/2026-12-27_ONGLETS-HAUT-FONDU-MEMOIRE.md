# 2026-12-27 — ONGLETS-HAUT-FONDU-MEMOIRE

## Objectif

Appliquer deux décisions de Hermann du 27/12/2026, prises après le rapport PERF-TRANSITIONS-AGENDA :

- Question : « Pour les seuls onglets du haut (Calendrier, Catalogues, Profil), on passe le fondu de 600 à 300 ms ? » Réponse : « ok ».
- Question : « Les onglets déjà ouverts restent en mémoire (retour presque immédiat, mais chacun garde sa recherche, ses filtres, sa position et ses cartes dépliées) ? » Réponse : « ok ».

## Branche et commit de départ

- Branche : `perf/onglets-haut-fondu-memoire`, worktree `C:\Dev\KODJO-ONGLETS`.
- Départ : `origin/integration/fortime-programmes-20261211` à `a042179d2`.

## Périmètre demandé et périmètre traité

| Demandé | Traité |
|---|---|
| Fondu de 300 ms pour les onglets du haut (Calendrier, Catalogues, Profil), exception nommée dans `motion.ts` | Fait : `MOTION_TAB_FADE_MS = 300`, avec la citation. Les autres fondus restent à 600 ms. |
| Barre du bas : signaler si elle passe par le même fondu | Oui, le Profil passe par le même mécanisme. Ses trois onglets sont des routes de la barre du bas (`TabScreenTransition`). On passe à 300 ms seulement entre routes montrées sous la même destination (Compte, Préférences, Confidentialité). L'arrivée d'un écran par la barre du bas reste à 600 ms. |
| Onglets gardés en mémoire, montage paresseux | Calendrier : fait (les 4 vues). Catalogues : fait (les 3 segments). Profil : déjà le cas avant (le navigateur des onglets garde ses écrans), inchangé. |
| Onglet masqué : ni appui, ni VoiceOver, aucune relecture, aucun effet de premier plan | Fait, voir « Mécanisme ». |
| Affichage en un temps | L'onglet réaffiché n'est pas reconstruit. Son premier rendu prend 2 ms au banc. |
| Remises à zéro du « retour au premier plan » inchangées | Vérifié, voir PRESERVE. |
| Menus et feuilles fermés quand on quitte l'onglet | Catalogues : le menu ancré (couche `TabsOverlayHost`) se ferme au changement de segment. Calendrier : ses feuilles sont des routes poussées par-dessus, et le tiroir ouvert se ferme déjà au masquage (`setRevealed(null)`, nettoyage de l'effet de premier plan). |
| Documentation classe B | Patch préparé et non appliqué, voir « Documentation ». |

## Analyse historique

- `5e6b6c312` (FONDU-TRANSITIONS-ECRANS, 27/12) introduit trois éléments :
  - `ScreenTransitionFade`, qui remonte le corps à chaque changement d'onglet avec `FADE_ENTERING` (600 ms) ;
  - la mémoire de clé `lastKey` / `rememberKey` ;
  - `TabScreenTransition`, pour la barre du bas.
- `0e98a36f0` (PERF-TRANSITIONS-AGENDA) mesure la bascule :
  - le fondu représente de 0,45 à 0,5 s ;
  - le remontage représente de 0,2 à 0,4 s.

  Le remontage et la réinitialisation des onglets y sont classés PRESERVE, en attente de la décision.
- `0d3dcb741` (PERF-CALENDRIER-AFFICHAGE-IMMEDIAT) signalait déjà, dans sa section « À clarifier », que garder les écrans montés serait l'étape suivante.
- Il n'y a pas de régression : c'est une évolution décidée (classe B). Le défaut mesuré, une bascule lente, est **démontré** par le banc et par le code. Il vient de la somme du fondu de 600 ms et du remontage.

## Mécanisme (`src/shared/ui/TopTabPanes.tsx`, nouveau)

- **`TopTabPanes`** :
  - monte chaque onglet à sa première ouverture, puis le garde ;
  - un onglet masqué passe par `ResourceSavingView` (`expo-router/react-navigation`). C'est le mécanisme des écrans d'onglets de React Navigation, sans imitation : le contenu est déplacé hors de l'écran, avec `removeClippedSubviews` sur iOS et `pointerEvents="none"` ;
  - un onglet masqué porte aussi `accessibilityElementsHidden` et `importantForAccessibility="no-hide-descendants"` ;
  - un onglet masqué n'est pas redessiné (`memo`).
- **Clé React du contenu changée** :
  - l'onglet affiché est remonté sur place, sans fondu. C'est le cas de l'Agenda ramené au jour quand on touche l'onglet Calendrier ;
  - un onglet masqué est retiré, puis monté à neuf à sa prochaine ouverture.
- **`useVisibleFocusEffect`** remplace `useFocusEffect` dans `JournalScreen`, `CalendarWeekScreen`, `PlanScreen` et `FloatingCreateSlot`.
  - Masquer l'onglet arrête ses effets de premier plan comme une sortie d'écran : lecture annulée, tiroir refermé, bouton flottant retiré.
  - L'afficher les rejoue comme un retour : relecture seulement après une écriture (caches par version déjà en place), message laissé par une feuille, bouton flottant.
  - Cela passe par abonnement, sans redessiner l'écran.
  - Hors d'un onglet du haut, le hook se comporte exactement comme `useFocusEffect`.
- **`TopTabFade`** : fondu d'opacité sur le fil d'interface (`withTiming`, `MOTION_TAB_FADE_MS`, `ReduceMotion.System`). Pendant qu'un onglet est masqué, son opacité est remise à 0, pour que rien ne clignote à son retour.
  - Calendrier : le fondu porte sur le corps de `TabbedScreen`. L'en-tête et la zone de contexte s'affichent d'emblée.
  - Catalogues : chaque segment fond.
  - Pendant l'arrivée d'un écran par la barre du bas, il n'y a pas de second fondu. C'est le cas d'un arrivage D-562 qui change la vue du Calendrier.
- **`ScreenTransitionsHost sameScreen`** (`app/(tabs)/_layout.tsx`, à partir de `ROUTES_SHOWN_AS`) donne 300 ms entre onglets du Profil et 600 ms depuis un autre écran.
- **`app/(tabs)/calendar.tsx`** : les quatre vues passent par `TopTabPanes`. Leurs éléments sont stables (`useMemo` et `useCallback` sur `setView`), si bien qu'une vue réaffichée n'est pas redessinée, que le React Compiler soit actif ou non. Jest n'applique pas le compilateur, ce qui a été vérifié.
- **`ScreenTransitionFade` et la mémoire de clé sont retirés**. `TabbedScreen` ne remonte plus son corps au changement d'onglet.

### PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE**, avec la preuve associée :
  - contenu, libellés et ordre des onglets ; en-tête et zone de contexte. Preuve : suites `CatalogueScreen*`, `JournalScreen`, `CalendarWeekScreen`, `PlanScreen`, `TabbedScreen` et `TabsLayoutSearch` vertes, sans modification sauf le test du fondu du Catalogue ;
  - toucher l'onglet Calendrier ramène l'Agenda et l'Historique au jour. Les clés sont inchangées, et l'onglet masqué est monté à neuf ;
  - retour au premier plan des Catalogues : cartes refermées (`movementsReloadToken`) et relecture des segments périmés ; inchangé ;
  - quitter Modifier le profil abandonne une saisie refusée. Les routes et `useFocusEffect` sont inchangés ;
  - quitter le segment Programmes rétablit « Actifs » et la vue par défaut (écart c du 26/12) : inchangé, voir « À clarifier » ;
  - pastilles « New » retirées au changement de segment : inchangé ;
  - arrivée par la barre du bas en 600 ms ; aucun fondu à l'ouverture de l'application. Preuve : `TabScreenTransition.test.tsx` ;
  - relecture après une écriture. Preuve : banc, test « après une écriture ».
- **CHANGE** :
  - durée du fondu des onglets du haut ;
  - onglets gardés en mémoire ;
  - menu ancré du Catalogue fermé au changement de segment ;
  - retrait de `ScreenTransitionFade`.
- **FORBIDDEN, respecté** :
  - `ActivityEditorForm` et les sélecteurs (autre agent) ;
  - les autres durées de `motion.ts` ;
  - les présentations natives des feuilles et modales ;
  - la ligne d'intégration.

## Banc `calendarTabSwitch.perf.test.tsx` : retour sur un onglet (à chaud, sans écriture)

Médiane de 5 bascules, en mode développement sous Jest. Deux passages par colonne, sur la même machine, dans un worktree temporaire de la base retiré ensuite.

| Onglet | 1er rendu avant (ms) | 1er rendu après (ms) | Tous les rendus avant (ms) | Tous les rendus après (ms) | Requêtes avant / après |
|---|---|---|---|---|---|
| Routines | 189 – 247 | **2** | 190 – 249 | **2** | 0 / 0 |
| Historique | 27 | **2** | 47 | **12 – 13** | 0 / 0 |
| Agenda | 371 – 386 | **2** | 585 – 600 | **18 – 19** | 0 / 0 |
| Plan | 178 – 236 | **2** | 286 – 366 | **99 – 101** | 0 / 0 |

Lecture du tableau :
- Le second rendu du Plan, environ 100 ms, existait déjà. Après sa lecture gardée, le Plan reprend l'heure de chargement (`setLoadedAt`) pour recalculer l'expiration des créneaux, une règle classée PRESERVE par PERF-TRANSITIONS-AGENDA. Il n'a pas été touché.
- Avant, l'Historique ne montait d'abord qu'une partie de la liste (montage progressif), d'où un premier rendu court mais incomplet.
- À froid (après une écriture), le premier rendu après est de 2 ms. La relecture reste dans le budget : Routines 29 requêtes, Historique et Agenda 45, Plan 22.

## Documentation (classe B)

- **Source de la règle des mouvements** : il n'y a aucune source dans `.claude/rules` ni dans `docs`. On ne trouve rien en cherchant « 500/600/800 », `MOTION_FADE_MS` ou « règle générale des mouvements » sur la branche, sur `e0c85ab33` et sur `origin/docs/programmes-paliers-reconciliation-20261210`. La règle n'est écrite que dans `motion.ts`, mis à jour avec la citation et l'annotation `[… — remplacé]`, et dans la mémoire de session `regle-generale-mouvements.md`, non modifiée par l'agent.
- **Patch préparé et non appliqué** : `_bmad-output/ONGLETS-HAUT-FONDU-MEMOIRE/integration-documentaire.patch`, base `e0c85ab33`.
  - Registre (chapitre 07) : nouvelle décision **D-728**, « Onglets du haut : fondu de 300 ms et onglets gardés en mémoire ». Elle cite les deux questions et les deux réponses. Elle liste ce qui reste à 600 ms et ce qui est inchangé. Elle marque comme remplacés, avec date, la durée de 600 ms et le remontage de D-723 « Transitions d'écran », ainsi que le « repartent de zéro » de PERF-TRANSITIONS-AGENDA.
  - D-723 « Transitions d'écran » n'existe que dans le patch non appliqué `_bmad-output/FONDU-TRANSITIONS-ECRANS/`. Le numéro D-728 a été choisi après les numéros déjà pris par les patchs préparés (jusqu'à D-727).
  - Chapitre 12 : nouvelle entrée « Onglets du haut gardés en mémoire » et précision sur `FloatingCreateSlot`.
  - Vérification : `GIT_INDEX_FILE=<temp> git read-tree e0c85ab33` puis `git apply --cached --check` donne **OK**. L'index réel n'a pas été touché.
- `docs/KODJO-Badge-Nouveau-catalogue-mouvements-2026-11-06.md` (« vidé au changement d'onglet ») reste vrai, puisque les pastilles sont toujours retirées. Il n'a pas été touché.

## Tests

- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les 15 fichiers touchés : 0 erreur, 0 avertissement.
- `rc.js` : tout est compilé (`TopTabPanes` 4/4, `Fade` 11/11, `TabbedScreen`, `FloatingCreateHost`, `calendar`, `_layout`, `CatalogueScreen`, `JournalScreen`, `PlanScreen`). `CalendarWeekScreen` reste sauté, comme avant, à cause de son `eslint-disable`.
- Nouveau test `src/shared/ui/__tests__/TopTabPanes.test.tsx`, 7 tests PASS :
  - montage paresseux ;
  - onglet revisité non remonté (compteur de montage), avec recherche et carte dépliée conservées ;
  - onglet masqué non touchable et masqué pour l'accessibilité ;
  - fondu de 300 ms, sans fondu à l'ouverture ;
  - effets de premier plan arrêtés et rejoués ;
  - clé changée ;
  - corps de `TabbedScreen` en fondu dans une vue gardée.
- `TabScreenTransition.test.tsx` (renommé depuis `ScreenTransitionFade.test.tsx`), 5 tests PASS :
  - 600 ms par la barre du bas ;
  - 300 ms entre onglets du Profil ;
  - un seul fondu pendant une arrivée ;
  - 300 ms pour un onglet du haut.
- `calendarTabSwitch.perf.test.tsx` : nouveau test « onglet revisité : pas remonté, recherche conservée, aucune requête sans écriture ». Il vérifie la même liste, la recherche « R1 » et 0 requête. Les 4 tests existants sont verts : 0 requête sans écriture, relecture groupée après écriture, affichage en un temps.
- `CatalogueScreen.test.tsx` : le test du fondu a été réécrit. Il vérifie un fondu de 300 ms sur le segment, le corps non remonté, le segment quitté monté mais masqué, et aucun fondu d'entrée au-dessus du corps.
- `npx jest --maxWorkers=2 src/shared/ui/__tests__ src/features/sessions/__tests__/CatalogueScreen src/features/planning/__tests__ src/features/preferences app/__tests__` : 86 suites PASS, 1 ignorée ; 805 tests PASS. Les 4 échecs sont déjà présents sur la base et figurent dans la liste à ignorer : `visualAssets`, `pre4Story11Controls`, `tokensSpecification` ×2. D-714 « recette 1 / 3 » a échoué au premier passage et est passé au second : test instable, déjà connu.

## À clarifier

🔵 **Segment Programmes.** La règle du 26/12 (écart c : « Quand on quitte l'écran du catalogue des programmes, et qu'on y retourne, la vue par défaut doit être Actif + Carrousel ») remet « Actifs » et le carrousel en quittant le segment. Elle est conservée telle quelle : c'est une règle explicite, plus précise que la décision générale du 27/12. Faut-il qu'en revenant sur Programmes par les onglets du haut, on retrouve « Terminés » ou la Liste, comme on les avait laissés ?

## À vérifier sur iPhone

- Bascule Routines, Historique, Agenda et Plan : retour quasi immédiat, corps en fondu d'environ 300 ms, aucun clignotement ni contenu vide.
- Position de défilement conservée après un aller-retour. Point de risque : `ResourceSavingView` et `removeClippedSubviews` sur des listes longues.
- VoiceOver : les éléments d'un onglet masqué ne sont pas lus.
- Bouton flottant correct après chaque bascule (Calendrier : Planifier ; Catalogues : bon type).
- Message laissé par une feuille (« Planifier ») affiché dans la vue visible seulement.
- Profil : 300 ms entre Compte, Préférences et Confidentialité ; 600 ms en arrivant depuis un autre écran.
- Mémoire et fluidité avec les trois segments des Catalogues et les quatre vues du Calendrier montés en même temps.

## Fichiers modifiés

- `src/shared/ui/motion.ts`
- `src/shared/ui/TopTabPanes.tsx` (nouveau)
- `src/shared/ui/Fade.tsx`
- `src/shared/ui/TabbedScreen.tsx`
- `src/shared/ui/FloatingCreateHost.tsx`
- `app/(tabs)/_layout.tsx`
- `app/(tabs)/calendar.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/PlanScreen.tsx`
- Tests :
  - `src/shared/ui/__tests__/TopTabPanes.test.tsx` (nouveau) ;
  - `src/shared/ui/__tests__/TabScreenTransition.test.tsx` (renommé et réécrit) ;
  - `src/features/sessions/__tests__/CatalogueScreen.test.tsx` ;
  - `src/features/planning/__tests__/calendarTabSwitch.perf.test.tsx`.
- `_bmad-output/ONGLETS-HAUT-FONDU-MEMOIRE/integration-documentaire.patch` (préparé, non appliqué)
- Ce rapport.

## Commit final et état Git

Le hash du commit de livraison est communiqué dans la réponse finale : un commit ne peut pas contenir son propre hash. Branche `perf/onglets-haut-fondu-memoire`, rien n'est poussé, et le worktree est propre après le commit.
