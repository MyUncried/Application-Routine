# 2026-12-28 — FILTRER-PAR-ROUTINE

## Ce que la mission devait faire

Historique / Agenda, fenêtre « Filtrer par routine ». Demande de Hermann du 28/12/2026, citée telle quelle :

> « Historique / Agenda, fenêtre "Filtrer par routine" :
> * Abaisser la croix et de la coche de manière à ce que la marge avec le bord en haut soit égale à la marge actuellement avec le bord à gauche (croix) et à droite (coche). Centrer verticalement le titre avec les boutons.
> * Remplacer la zone de contexte colorée par un effet de fondu doux et moderne sans coupure nette en haut de la modale « Filtrer par routine », il s'agit d'un dégradé linéaire vertical placé en arrière-plan de la vue principale : […] Couleur haute (0 %) : celle actuelle de la zone de contexte ; Point de transition (35 % à 40 % de la hauteur de l'écran) : Gris système clair iOS (systemGroupedBackground) — #F2F2F7 ; Point d'arrivée (100 %) : #F2F2F7 uni jusqu'en bas de l'écran. (revois les propositions de couleurs pour que ce soit harmonieux en en ligne avec ce qu'on utilise sur KODJO).
> * Appliquer les deux lignes de recherche / tri et des filtres du catalogue des séances à la place de la ligne de recherche et de filtre actuelle »

- Branche : `fix/filtrer-par-routine`, partie de `origin/integration/fortime-programmes-20261211` au commit `011e558b9`. Worktree : `C:\Dev\KODJO-FILTROUT`.
- Ce qui était demandé : l'en-tête, le fond, les lignes de recherche et de filtres de `RoutineFilterSheet`.
- Ce qui a été fait : tout ce qui était demandé. Les animations de la liste n'ont pas été touchées, parce qu'un autre agent s'en occupe.

## Ce qui devait rester, changer ou ne pas être touché

- **Reste identique (PRESERVE)** :
  - les cartes, la sélection et le bouton « Filtrer N routines » ;
  - la recherche (`matchesJournalQuery`) et les critères (`matchesRoutineFilter`) ;
  - la feuille globale des filtres (`SessionFilterSheet` en mode routines) ;
  - la liste et son `ScrollView`, sans aucun fondu ajouté ;
  - les catalogues des Séances et des Mouvements, dont le rendu ne change pas.
- **Change (CHANGE)** :
  - l'en-tête : marge haute `SHEET_ACTIONS_TOP_INSET` ;
  - le fond : `SheetGradient` à la place de `ContextBand` ;
  - les lignes : `TwoLineCatalogueContext` + `DimensionFilterRow` + `DimensionPanelLayer` à la place de la recherche, de `FilterCommand` et du Tri ;
  - la zone du bouton du bas fond maintenant vers #F2F2F7.
- **Interdit (FORBIDDEN)** : `TabbedScreen`, `ScreenTransitionFade` et `motion.ts` (un autre agent les modifie), ainsi que les animations de la liste.

## Historique des commits concernés

- Ce qui a été repris :
  - `20df85190` (27/12) : dégradé `SheetGradient` et `SHEET_ACTIONS_TOP_INSET`, faits pour « Planifier un parcours » et « Paliers » à partir de la même demande ;
  - `bb9598d8e`, `b6616ba41` et `1969d2470` : critères actuels de cette feuille ;
  - refonte des pastilles du 27/12 : `DimensionPanelLayer`.
- Aucune régression n'est à analyser : il s'agit d'une évolution.

## Constats et décisions

- **Coche** : la feuille n'a pas de coche, ni aujourd'hui ni sur aucune branche (vérifié). Seule la croix est abaissée, et le titre est centré sur elle. La validation reste le bouton du bas.
- **Titre** : avec `FixedHeader`, le titre et les boutons sont déjà centrés dans la même hauteur de 48. La correction tient à la marge haute de 11 (16 − 5).
- **Couleurs** :
  - En haut : `#EAEAFF`. C'est la couleur actuelle de la zone (`CALENDAR_PALETTE.context` = `catalogueSessionsContext` = `contextBand`).
  - En bas : `#F2F2F7`, par le jeton existant `colors.groupedBackground`.
  - Pourquoi pas `colors.background` : le fond des écrans de KODJO est `#FFFFFF`. Ce n'est pas proche de `#F2F2F7`, et le blanc ne donnerait aucun dégradé visible vers le bas.
  - Pourquoi `#F2F2F7` : c'est le gris déjà retenu par KODJO pour la même demande (« Planifier un parcours », « Paliers », D-721), de la famille bleutée de `#EAEAFF`.
  - Résultat : un seul composant et un seul dégradé dans l'application.
- **Composant partagé** : `SheetGradient` existe déjà (`src/shared/ui`). Il est réutilisé, sans créer de `ContextGradientBackground`. Deux ajouts :
  - `sheetGradientColorAt`, pour le cache rond du bouton des filtres posé sur le dégradé ;
  - `TWO_LINE_CONTEXT_HEIGHT`, pour poser les deux lignes hors d'une bande de hauteur fixe.
- **Filtres** :
  - Pastilles du catalogue des Séances : Format, Spécialité, Catégorie, Zones, Matériel.
  - Chaque pastille écrit le critère que la feuille savait déjà filtrer :
    - Format → `movementFormats` ;
    - Spécialité → `specialties` (les 18, par mouvement), et non `specialtyIds` ;
    - Matériel → `equipment` (par nom), et non `equipmentIds`.
  - Les résultats ne changent donc pas.
  - Programmes et Familles gestuelles restent dans la feuille globale, sans pastille, comme au catalogue.
  - La pastille Matériel est absente quand il n'y a aucun matériel, comme sa section. C'est une interprétation.
  - Chiffres des fenêtres : ils comptent des routines (règle par facettes) et le pied affiche « N routines correspondantes ». Ce sont deux nouveaux textes, en français et en anglais.
  - Bouton rond : vide, il ouvre la feuille globale ; plein, il efface tout. Le résumé des choix de l'ancienne commande Filtre disparaît.
- **Fenêtre dans une feuille modale** : il n'y a pas de `TabsOverlayHost` dans une feuille native. `DimensionPanelLayer` est rendu dans une couche plein cadre de la feuille, mesurée par `measureInWindow`. La fenêtre a pour limites le bas des deux lignes et le haut du bouton du bas.
- **Lisibilité** :
  - Les textes sombres restent lisibles sur le dégradé.
  - En revanche, le cadre lilas des cartes (`#EAEAFF`) se distingue peu du haut du dégradé ; le trait `#B0B0F2` le délimite.
  - Les couleurs des cartes n'ont pas été modifiées, car ce n'était pas demandé.
- **Effet de bord voulu** : la modale « Rattacher des routines existantes » d'un programme est la même feuille, par décision du 23/11. Elle reçoit le même haut, sans Programmes.
- **Règle des listes du 28/12** : la feuille n'utilise aucun `FadeOnKeyChange`, et la recherche n'entre dans aucune clé de fondu. La liste n'a pas été modifiée.

## Classe documentaire

- Classe **B** (évolution validée).
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` § 9 : formulation remplacée annotée, et ajout de « Haut et lignes de la modale ».
- Registre (ch. 07) : décision D-730, préparée sous forme de patch mais **non appliquée** : `_bmad-output/FILTRER-PAR-ROUTINE/integration-documentaire-registre.patch`.
  - Vérification : `git apply --cached --check` sur un index temporaire de `origin/docs/programmes-paliers-reconciliation-20261210` → OK.
  - D-729 a été sautée, pour éviter une collision avec les agents qui travaillent en parallèle.

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : 0 erreur.
- `rc.js` sur `RoutineFilterSheet.tsx` : le React Compiler saute le composant à cause du `eslint-disable` qui existait déjà ; c'était le même résultat avant. Aucune désactivation n'a été ajoutée.
- Jest (`--maxWorkers=2`) :
  - nouveau fichier `RoutineFilterSheet.lignes2812.test.tsx` : 6 tests OK ;
  - `RoutineFilterSheet.test`, `RoutineFilterSheet.filtres2612`, `ProgramAttachSheet`, `DimensionPanelLayer` : OK ;
  - `JournalScreen`, `agendaHistorique.d714`, `SessionFilterSheet.e6`, `CatalogueScreen.e4` et `cat1`, `PlanningScreen.integration`, `RoutineLevelsSheet`, i18n : OK.
- Échecs déjà présents sur la base, sans lien avec ce travail :
  - `CalendarWeekScreen.integration` (D-714 « recette 1 ») ;
  - `movementCatalogueView.d722` ;
  - `hardcodedUserText` (`programPerfWorld`).

## À vérifier sur iPhone

- La croix est à la même distance du bord haut que du bord gauche, et le titre est centré.
- Le dégradé ne montre aucune coupure sous les lignes ; le cache rond du bouton des filtres est invisible.
- Une pastille ouvre sa fenêtre avec le voile dans la feuille, vers le haut ou vers le bas, sans passer sous le bouton du bas.
- Le bouton rond ouvre bien la feuille des filtres par-dessus la feuille, puis l'applique.
- Lisibilité du cadre des cartes sur le dégradé.

## Fichiers modifiés

- `src/features/planning/RoutineFilterSheet.tsx`
- `src/features/catalogue/catalogueDimensionMenus.ts`
- `src/shared/ui/SheetGradient.tsx`
- `src/features/activities/MovementCatalogueContext.tsx` (export d'une constante)
- `src/features/sessions/SessionFilterSheet.tsx` (export de `readRoutineFilterOptions`)
- `src/shared/i18n/resources/frPlanning.ts`
- `src/shared/i18n/resources/enPlanning.ts`
- `src/features/planning/__tests__/RoutineFilterSheet.lignes2812.test.tsx`
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md`
- `_bmad-output/FILTRER-PAR-ROUTINE/integration-documentaire-registre.patch`
- ce rapport

## Commit final et état Git

Le commit qui contient ce rapport se trouve sur `fix/filtrer-par-routine`. L'arbre de travail est propre après le commit. Rien n'a été poussé.

## Fusion de l'intégration (28/12/2026)

Conflit sur `RoutineFilterSheet.tsx` (imports) résolu : les trois changements sont gardés, ainsi que le fondu de liste de l'intégration (53435bfe0). Règle du 28/12 : la recherche est retirée de la clé `listContentKey` de cette feuille ; seul un filtre refait le fondu de toute la liste. La sortie en fondu et la remontée des cartes sont faites par `fix/listes-recherche-piles`. Tests ajustés : `RoutineFilterSheet.test` (la recherche garde la clé) et `lignes2812` (un filtre change la clé). tsc et ESLint OK ; rc.js inchangé (composant ignoré à cause d'une désactivation ESLint qui existait déjà) ; Jest ciblé : 64/64 OK.
