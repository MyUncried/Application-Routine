# 2026-12-27 — REGLE-ANIMATION-LISTES

## Objectif

Écrire et appliquer d'un coup la règle des animations de listes décidée par Hermann le 27/12/2026 (classe B) :

- proposition : « Une règle écrite pour les animations des listes. Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou au retrait d'une seule carte (duplication, archivage). Je l'appliquerais d'un coup aux listes des catalogues, de l'Agenda et du Journal, au lieu de les corriger une par une quand tu les vois. » — réponse : « oui » ;
- vidéo 23:51 (catalogue Mouvements en liste, effacement du filtre Spécialité : trous, puis cartes qui arrivent en glissant et se chevauchent) : « Je veux une bonne fois pour toute une transition standard. Ça change à chaque fois. » ;
- vidéo 23:05 (Séances) : « L'apparition des cartes n'est pas le standard attendu » — déjà corrigé par `FadeOnKeyChange` (199200e75), modèle repris.

## Branche et commit de départ

- Branche : `fix/regle-animation-listes` (worktree `C:\Dev\KODJO-LISTES`).
- Départ : `origin/integration/fortime-programmes-20261211` à `a042179d2`.

## Périmètre demandé / traité

Demandé : règle écrite + import `CLAUDE.md` ; inventaire exhaustif des listes à changement d'ensemble ; application partout avec un seul composant et une seule clé ; suppression des effets par carte au changement d'ensemble ; animations d'une seule carte conservées ; documents dépendants (patch si la source n'est que sur la branche docs) ; tests.

Traité : tout le demandé (voir inventaire). Fichiers des agents parallèles : `TabbedScreen`, `ScreenTransitionFade`, `motion.ts`, `ActivityEditorForm` non touchés. `Fade.tsx` touché au strict nécessaire : **seule** la fonction `FadeOnKeyChange` (+ constante `CONTENT_FADE`).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : contenu, ordre, données, filtres, recherche, compteurs ; animations d'une seule carte (dépli / repli de pile, archivage, restauration, duplication, suppression, carte figée en tête) ; premier affichage sans fondu ; défilement ; `ScreenTransitionFade`, `TabScreenTransition`, `FadeCrossPresence`, `TAB_SCREEN_FADE` (inchangés) ; position de défilement et `maintainVisibleContentPosition` de l'Agenda ; `gap` des listes en feuille.
- **CHANGE** : changement d'ensemble (filtre, recherche, tri, segment / compteur, vue) → un seul `FadeOnKeyChange` à clé `listContentKey`.
- **FORBIDDEN** : toute animation par carte (entrée, sortie, glissement) déclenchée par un changement d'ensemble ; signature locale de clé ; durée hors `motion.ts`.

Preuve PRESERVE : diff limité aux enveloppes de fondu et aux clés ; tests existants des écrans touchés verts (hors échecs déjà présents sur la base, listés plus bas) ; test « retrait d'une seule carte » (même clé, cartes non remontées, `exiting` actif) et « duplication » (entrée propre de la copie).

## Analyse historique

- Effets par carte du catalogue des Mouvements : primitives `SheetMotion` (B05, `58a2c1697`, 27/10) puis `CatalogueMotionView appear="reveal"` + `LinearTransition` (t-catalogue, `8a5befaf0`, 06/11). Leur commentaire prévoyait explicitement l'animation des entrées « qui apparaissent ou disparaissent ensuite (pile dépliée, filtre, archivage) » : le défaut de la vidéo 23:51 vient de l'application de ces effets au **filtre** (introduction démontrée), détecté le 27/12.
- Séances : effet d'entrée des cartes « réellement ajoutées » par comparaison de listes (`insertedIds`, `0296ffcde`, virtualisation) ; neutralisé au changement de clé par `199200e75` (modèle).
- Autres listes (grille, Programmes, Journal, Agenda, feuilles) : remplacement instantané, sans effet par carte — non conformes à « un seul fondu standard » de la règle, sans défaut d'animation antérieur.
- `TAB_SCREEN_FADE` (durée des onglets, que l'agent « onglets » passe à 300 ms) était employé par `FadeOnKeyChange` : remplacé, dans `FadeOnKeyChange` seulement, par `CONTENT_FADE` à `MOTION_FADE_MS` (600 ms). Signalé.

## Inventaire

| Écran / liste | Mécanisme avant | Conforme avant | Après |
|---|---|---|---|
| Catalogue Mouvements — liste (`MovementCatalogueList`, aussi Bibliothèques personnelles et sélection d'une séance `MovementSelectionScreen`) | révélation / repli par carte (`CatalogueMotionView reveal`, `entering`/`exiting`) + `LinearTransition` des voisines au filtre | Non (trous, chevauchements) | `FadeOnKeyChange` remontant les cartes sous `LayoutAnimationConfig skipEntering/skipExiting`, clé filtres + recherche + compteur |
| Catalogue Mouvements — grille (`MovementCatalogueGrid`) | `FlatList` native, remplacement instantané | Non | `FadeOnKeyChange remount={false}` |
| Catalogue Mouvements — bascule Liste ↔ Grille (`CatalogueScreen`) | bascule instantanée | Non | `FadeOnKeyChange remount={false}`, clé vue |
| Catalogue Séances (`SessionCatalogueList`) | `FadeOnKeyChange` (199200e75), clé locale `filtersSignature` | Oui (clé locale) | clé commune `listContentKey` ; `filtersSignature` supprimée |
| Catalogue Programmes — carrousel et liste (`CatalogueScreen`) | remplacement instantané (statut, recherche, vue) | Non | `FadeOnKeyChange remount={false}`, clé statut + recherche + vue |
| Journal (Routines, `JournalScreen`) | `FlatList`, remplacement instantané | Non | `FadeOnKeyChange remount={false}`, clé filtres + recherche + compteur |
| Agenda / Historique (`CalendarWeekScreen`, filtre des routines) | remplacement instantané | Non | `FadeOnKeyChange remount={false}` autour du `ScrollView` (ancrage natif gardé) |
| Plan (`PlanScreen`) | aucun filtre ni recherche | Sans objet | inchangé |
| Feuille « Catalogue des séances » de la planification (`PlanningSelection`) | instantané | Non | `FadeOnKeyChange remount={false}` dans le `ScrollView` (même `gap`) |
| Feuille de choix du programme (`ProgramChoiceSheet`) | instantané | Non | idem |
| Feuille de filtre des routines (`RoutineFilterSheet`) | instantané | Non | idem |
| Catalogue d'un format (`FormatModelScreen`, résultats) | instantané (glissement seulement pendant un dépli de pile) | Non | idem |
| Exercice libre (`FreeExerciseScreen`) | instantané | Non | idem |
| Recherche de mouvement (`MovementSearchScreen`) | instantané | — | **non modifié** : écran sans point d'entrée (PRE-7, R-8), champ de recherche dans l'en-tête de la liste |
| Bibliothèques d'administration (`LibraryScreens`), sélecteurs de référentiels, feuilles de filtres (`FilterSheetPrimitives`, `sheetTable`, panneaux `CatalogueDimensionFilters`) | listes sans filtre ni recherche (options) | Sans objet | inchangés |

Listes corrigées : **12** (Mouvements liste, grille, bascule de vue ; Séances — clé commune ; Programmes ; Journal ; Agenda / Historique ; 5 feuilles ou listes de sélection).

## Classe et documents

Classe **B** (évolution validée, « oui » de Hermann).

- `.claude/rules/animation-des-listes.md` (nouvelle règle permanente), importée par `CLAUDE.md`.
- Registre (ch. 07) et ch. 12 : n'existent à jour que sur `origin/docs/programmes-paliers-reconciliation-20261210` → **patch préparé, non appliqué** : `_bmad-output/REGLE-ANIMATION-LISTES/integration-documentaire-registre.patch` — D-728 (numéro libre suivant, collisions D-721 à D-727 entre patchs déjà préparés : numérotation technique) ; ch. 12, puce « Animations de mise en page » (B05) : formulation « … archivage, filtres) les réutilise » annotée remplacée pour les filtres. Vérifié : `git apply --cached --check` sur index temporaire issu de la branche docs → OK.

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint (fichiers touchés) : aucune erreur nouvelle (8 erreurs déjà présentes, `FormatModelScreen.tsx` l. 749-751, 1365, 1528 et `FormatModelScreen.c3.test.tsx` l. 125, hors des lignes modifiées).
- React Compiler (`rc.js`) : mêmes composants compilés avant / après (seuls les numéros de ligne des composants déjà ignorés changent).
- Nouveau test de garde : `src/shared/ui/__tests__/animationDesListes.test.tsx` (clé commune ; `FadeOnKeyChange` : pas de fondu au premier affichage, un fondu à `MOTION_FADE_MS` par nouvelle clé, remontage neutralisé ; Mouvements liste : filtre posé / effacé / recherche, retrait d'une seule carte ; grille ; Séances : filtre puis duplication) — 7/7.
- Outil commun : `src/test-utils/listFade.ts` (`listFadeKey`, `expectNoCardMotion`), ajouté aux tests existants : `JournalScreen.integration`, `CalendarWeekScreen.integration`, `PlanningSelection`, `ProgramChoiceSheet`, `RoutineFilterSheet`, `CatalogueScreen.grille4` (bascule de vue), `CatalogueScreen.r0611` (Programmes), `FreeExerciseScreen.d608`, `FormatModelScreen.c3`.
- Jest ciblé (`--maxWorkers=2`) sur les suites des écrans touchés : `npx jest --maxWorkers=2 --testPathPattern "(MovementCatalogueList|MovementCatalogueGrid|CatalogueScreen|JournalScreen|CalendarWeekScreen|PlanningSelection|ProgramChoiceSheet|RoutineFilterSheet|FreeExerciseScreen|FormatModelScreen|SessionCatalogueList|[Ff]ade|animationDesListes|MovementSelectionScreen|PersonalLibrar|calendarAffichage|Calendar)"` → 602 réussis, 32 ignorés, 3 échecs, tous déjà présents sur la base : D-714 « recette 1 / 3 » (`CalendarWeekScreen.integration`) et `calendarTabSwitch.perf` (2 cas, constaté rouge sur `a042179d2` dans un worktree temporaire, retiré ensuite).

## À vérifier sur iPhone

- Catalogue Mouvements en liste : poser puis effacer le filtre Spécialité — un seul fondu, ni trou ni glissement ; déplier une pile, archiver une carte : animations d'avant.
- Grille, bascule Liste ↔ Grille, Programmes (statut, recherche, carrousel ↔ liste), Journal, Agenda (filtre des routines), feuilles de planification, catalogue d'un format, exercice libre : fondu unique.
- Agenda : après filtre, la position et l'ajout de semaines au-dessus restent stables.

## Fichiers modifiés

- `.claude/rules/animation-des-listes.md` (nouveau), `CLAUDE.md`
- `src/shared/ui/Fade.tsx` (`FadeOnKeyChange` seule), `src/shared/ui/listContentKey.ts` (nouveau)
- `src/features/activities/MovementCatalogueList.tsx`, `MovementCatalogueGrid.tsx`
- `src/features/sessions/CatalogueScreen.tsx`, `FormatModelScreen.tsx`, `FreeExerciseScreen.tsx`
- `src/features/planning/JournalScreen.tsx`, `CalendarWeekScreen.tsx`, `PlanningSelection.tsx`, `ProgramChoiceSheet.tsx`, `RoutineFilterSheet.tsx`
- Tests : `src/test-utils/listFade.ts` (nouveau), `src/shared/ui/__tests__/animationDesListes.test.tsx` (nouveau) et les 9 suites citées
- `_bmad-output/REGLE-ANIMATION-LISTES/integration-documentaire-registre.patch` (nouveau)

## À clarifier

- Compteur actif du catalogue des Mouvements (« Familles » / « Mouvements ») et du Journal (Planifiées / Terminées) traité comme un segment (changement d'ensemble → fondu) : au passage à « Mouvements », les piles se déplient désormais d'un seul fondu, sans glissement de leurs membres.
- Fondu de liste à chaque frappe de recherche (comme le modèle Séances).

## Commit final / état Git

Voir le commit de livraison sur `fix/regle-animation-listes` (hash communiqué dans le compte rendu) ; arbre propre après commit, rien poussé.

## Fusion de l'intégration (f651d3b57, agent « onglets »)

`git merge --no-ff origin/integration/fortime-programmes-20261211` lancé par le coordinateur ; un conflit, `CatalogueScreen.tsx`, résolu en gardant les deux : segments dans `TopTabPanes` (conditions `activeSegment === …` remplacées par les panneaux), fondus de liste `FadeOnKeyChange` à l'intérieur (bascule de vue des Mouvements, Programmes), clé commune pour les Séances. `Fade.tsx` fusionné automatiquement : `FadeOnKeyChange` reste à `MOTION_FADE_MS` (600 ms), indépendant de `MOTION_TAB_FADE_MS` (300 ms). `JournalScreen` et `CalendarWeekScreen` : fondus de liste conservés. Correction de typage du test `animationDesListes` (`ReactElement`).

Contrôles après fusion : `tsc` OK ; ESLint sans erreur sur les fichiers fusionnés ; `rc.js` : composants compilés inchangés ; Jest ciblé (`--maxWorkers=2` : `animationDesListes`, `TopTabPanes`, `TabScreenTransition`, `CatalogueScreen*`, `src/features/planning/__tests__` dont `calendarTabSwitch.perf`, les 9 suites, listes Mouvements / Séances) : un seul échec, D-714 « recette 3 » (déjà présent) ; `calendarTabSwitch.perf` passe.
