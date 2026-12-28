# 2026-12-28 — LISTES-RECHERCHE-PILES

## Objectif

Appliquer les décisions de Hermann du 28/12/2026 sur l'animation des listes :

1. Pile : « Il y a une réapparition du contenu. » — déplier/replier une pile est une action sur une seule carte ; le fondu d'ensemble ne montre jamais le nouveau contenu net avant le fondu (vidéo 00:29 : effacement d'un filtre, liste nette, puis transparente, puis nette).
2. Recherche : « La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ».
3. Programmes (« Actifs », carrousel au retour sur le segment) : aucune modification.

## Branche et commit de départ

- Base : `origin/integration/fortime-programmes-20261211` à `b989fa027`.
- Branche : `fix/listes-recherche-piles` (worktree `C:\Dev\KODJO-LISTES2`). Aucun push, aucune fusion.

## Périmètre

- Demandé : composant commun du fondu (`FadeOnKeyChange`), recherche animée carte par carte dans toutes les listes à recherche, dépli de pile, règle `.claude/rules/animation-des-listes.md`, patch D-728, tests.
- Traité : tout le demandé. Hors périmètre, non touchés : `RoutineFilterSheet.tsx` (refonte par un autre agent ; garde `query` dans la clé), `ReferentialPickerModal`, `SpecialtyPickerModal`, `ActivityEditorForm`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : animations propres d'une seule carte (pile, archivage, duplication, restauration), contenu, ordre, données, gestes, primitives natives, transitions d'écran (D-723), premier affichage sans fondu, « Réduire les animations » (immédiat), fondu d'ensemble pour filtre/tri/statut/segment/vue/effacement des filtres. Vérifié par les suites existantes (inchangées sauf adaptation de la clé) et par le test de garde.
- CHANGE : `FadeOnKeyChange` (opacité à 0 pendant le rendu) ; recherche hors de la clé (sauf grille des Mouvements et carrousel des Programmes) ; animations de recherche par carte.
- FORBIDDEN : Programmes « Actifs » / carrousel au retour ; fichiers réservés ci-dessus ; Metro et worktrees tiers.

## Analyse historique (règle du 6 octobre)

- Parcours : effacement d'un filtre dans une liste sous `FadeOnKeyChange` (vidéo 00:29, Mouvements).
- Introduction du mécanisme : `199200e75` (27/12, liste des séances en fondu) — opacité remise à 0 dans un `useLayoutEffect` et vue animée remontée avec la clé ; généralisé à toutes les listes par `53435bfe0` (27/12, règle « Animation des listes »), qui ajoute `LayoutAnimationConfig skipEntering skipExiting` autour de plusieurs enfants.
- Détection : vidéo de Hermann du 28/12 (00:29). Aucune preuve de succès comparable conservée pour ce parcours après `199200e75`.
- Cause (démontrée à la lecture du code et par le test Jest qui échoue sur l'ancien code ; non observée sur appareil) : la mise à 0 de l'opacité avait lieu dans un effet, donc après la validation du rendu. Le fil UI montait et peignait le nouveau contenu à l'opacité 1 pendant que le fil JS exécutait encore les effets ; arrivaient ensuite l'opacité 0 et le fondu. Au remontage par clé, la nouvelle vue animée n'était en outre rattachée à son style animé qu'à son montage. Attribution : démontrée pour le mécanisme (test), plausible pour l'image exacte de la vidéo.
- Défaut secondaire, introduit par `53435bfe0` : `LayoutAnimationConfig skipExiting` posé sur plusieurs enfants enveloppe chacun dans sa propre configuration — la sortie d'une carte retirée seule (archivage) était supprimée dans la liste des Mouvements. Corrigé par un seul enfant.
- Dépli de pile : il ne change pas la clé (`expanded` hors de `listContentKey`) ; la « réapparition » vue venait du défaut ci-dessus (changement de clé : filtre, compteur Familles ↔ Mouvements), pas du dépli.

## Modifications

- `src/shared/ui/Fade.tsx` : clé affichée en état ajusté pendant le rendu ; opacité mise à 0 sur le fil UI (`runOnUISync`) dans le rendu qui porte la nouvelle clé, avant le montage du nouveau contenu ; montée de l'opacité dans l'effet ; vue animée gardée, contenu remonté sous un seul enfant (`View`) de `LayoutAnimationConfig`.
- `src/shared/ui/searchListMotion.tsx` (nouveau) : `useSearchListMotion` (phase calculée pendant le rendu : recherche changée, clé égale, cartes affichées changées), `SearchMotionProvider`, `SearchMotionItem`, `SearchMotionFlatList`, `useSearchComposedMotion`, `useSearchItemLayout`. Sortie en fondu (`MOTION_FADE_MS`), puis glissement (`MOTION_MOVE_MS`), puis entrée en fondu ; rien hors de l'écran ; rien sous « Réduire les animations ».
- `src/shared/ui/listContentKey.ts` : documentation (recherche hors de la clé, sauf grille et carrousel).
- Listes : `MovementCatalogueList` (cadres de cartes composés avec les animations propres), `SheetMotion` (`searchMotion`, `itemLayoutAnimation`), `SessionCatalogueList` + `CatalogueScreen` (Séances, Programmes en liste), `ProgramCatalogue`, `JournalScreen` (`SearchMotionFlatList`), `PlanningSelection`, `ProgramChoiceSheet` (liste visible mémorisée pour le React Compiler), `FormatModelScreen` (catalogue d'un format), `FreeExerciseScreen`. `MovementCatalogueGrid` : commentaire seul.
- Règle `.claude/rules/animation-des-listes.md` : points 1, 2, 2 bis, 5, 6, 6 bis, 8, 8 bis, 9, 10, citations et annotations « — remplacé ».
- Tests : `src/shared/ui/__tests__/animationDesListes.test.tsx`, `src/test-utils/listFade.ts` (`expectSearchFadeOut`, `expectSearchFadeIn`, `expectSearchSlide`, `expectNoSearchFadeOut`, `hasOwnMotion`) et les six suites adaptées ci-dessous.

## Documentation (synchronisation code / documentation)

- Classe B (décisions explicites du 28/12). Règle permanente mise à jour dans la branche.
- Registre (ch. 07, D-728) et ch. 12 : source absente de la branche → **patch préparé, non appliqué** : `_bmad-output/REGLE-ANIMATION-LISTES/integration-documentaire-registre.patch`, reconstruit sur `e0c85ab33`. Vérifié : `GIT_INDEX_FILE=<tmp> git read-tree e0c85ab33` puis `git apply --cached --check` → OK. Sur `origin/docs/programmes-paliers-reconciliation-20261210` (`9fa706da3`, antérieure : pas de D-721 à D-723) il ne s'applique plus — base retenue : `e0c85ab33`, comme demandé.

## Tests et résultats

- `npx tsc --noEmit -p .` : OK, aucune erreur.
- ESLint (fichiers modifiés) : aucune erreur ajoutée (FormatModelScreen 9 = base, FreeExerciseScreen 1 avertissement = base).
- React Compiler (`rc.js`) : mêmes composants compilés qu'à la base ; `ProgramChoiceSheet` rétabli (1/1) après mémorisation de la liste visible.
- Test de garde : 12/12. Le test « aucune image du nouveau contenu à une opacité supérieure à 0 au changement de clé » échoue sur l'ancien `Fade.tsx` (opacité 1 constatée) et passe sur le nouveau. Le simulacre de Reanimated recréant chaque valeur partagée à chaque rendu, le test garde la valeur d'un rendu à l'autre (simulacre local).
- Jest ciblé (`--maxWorkers=2`, suites des fichiers modifiés) : 63 suites (fichiers qui importent les composants modifiés) : premier passage 52 PASS / 10 FAIL. Échecs déjà présents sur la base, ignorés : `ExecutionParametersSheet` (PRE4-3.8), `ProgramCreationAbandon.integration`, `CatalogueLifecycle.e7`, `visualAssets`. Six suites adaptées à la décision du 28/12 : `JournalScreen.integration`, `ProgramChoiceSheet`, `FreeExerciseScreen.d608` (la recherche ne change plus la clé) ; `MovementCatalogueList.r0611`, `FormatModelScreen.r0711`, `SessionCatalogueList.virtualisation` (« aucune animation propre » vérifiée au repos par `hasOwnMotion` : les cartes portent toujours les fonctions de la recherche). Second passage de ces six suites et du test de garde : 7/7 PASS, 88/88 tests.

## Hypothèses non démontrées / À clarifier

- 🔵 Grille des Mouvements et carrousel des Programmes : la recherche y garde le fondu d'ensemble (cartes en rangées / pages : une carte qui change de rangée est remontée et ne peut pas glisser).
- 🔵 Effacement de la recherche par ✕ : traité comme la frappe (cartes revenues en fondu), non comme un effacement de filtre.
- Listes en `ScrollView` : toutes les cartes sont montées ; seules les cartes hors de l'écran ne sont pas animées.
- Cas limite : un rendu abandonné par React après la mise à 0 pourrait laisser l'opacité à 0 jusqu'au rendu suivant (non observé).

## À vérifier sur iPhone

- Mouvements (liste) : effacer un filtre → nouvelle liste en un seul fondu, jamais nette avant.
- Mouvements (liste) : taper dans la recherche → cartes retirées en fondu, puis les autres remontent ; effacer des lettres → les autres s'écartent, puis les cartes revenues apparaissent en fondu.
- Pile dépliée/repliée : glissement de ses cartes, sans fondu de la liste.
- Séances, Programmes (liste), Journal, sélection de la planification, choix du programme, catalogue d'un format, exercice libre : même recherche.

## Fichiers modifiés

`.claude/rules/animation-des-listes.md`, `_bmad-output/REGLE-ANIMATION-LISTES/integration-documentaire-registre.patch`, `src/shared/ui/Fade.tsx`, `src/shared/ui/searchListMotion.tsx` (nouveau), `src/shared/ui/listContentKey.ts`, `src/shared/ui/__tests__/animationDesListes.test.tsx`, `src/test-utils/listFade.ts`, `src/features/activities/MovementCatalogueList.tsx`, `src/features/activities/MovementCatalogueGrid.tsx`, `src/features/activities/SheetMotion.tsx`, `src/features/sessions/SessionCatalogueList.tsx`, `src/features/sessions/CatalogueScreen.tsx`, `src/features/programs/ProgramCatalogue.tsx`, `src/features/planning/JournalScreen.tsx`, `src/features/planning/PlanningSelection.tsx`, `src/features/planning/ProgramChoiceSheet.tsx`, `src/features/sessions/FormatModelScreen.tsx`, `src/features/sessions/FreeExerciseScreen.tsx`, tests `MovementCatalogueList.r0611`, `JournalScreen.integration`, `ProgramChoiceSheet`, `FormatModelScreen.r0711`, `FreeExerciseScreen.d608`, `SessionCatalogueList.virtualisation`, ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport (branche `fix/listes-recherche-piles`, non poussée).
