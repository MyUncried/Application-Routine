# 2026-12-28 — BOUTONS-ENTETE-VERRE

## Objectif

Demande de Hermann (28/12/2026, vidéo d'un iPhone sous iOS 26) : « Reproduit cette animation pour le bouton de la croix, du retour et de la coche en haut des différents écrans, des modales et des fenêtres ».

L'effet visé est l'effet d'appui natif « Liquid Glass » d'iOS 26 sur un bouton rond de barre de navigation : le rond grossit légèrement, un reflet traverse le verre, puis il revient à sa taille. Rien n'est brusque. L'analyse image par image de la vidéo a été faite par la session de coordination ; je ne l'ai pas refaite.

## Branche et commit de départ

- Branche : `feat/boutons-entete-verre` (worktree `C:\Dev\KODJO-VERRE`).
- Base : `origin/integration/fortime-programmes-20261211` @ `ced0609be`.
- Rien n'a été poussé ni fusionné.

## Périmètre

### Demandé

Les boutons croix, retour et coche en haut des écrans, des feuilles modales et des fenêtres, traités par le ou les composants partagés.

### Traité

1. **Primitive native** : `GlassView` d'`expo-glass-effect` (~57.0.1), déjà dans `package.json` et dans la build. Elle est déjà utilisée par le bouton flottant, la barre de navigation et la fiche Mouvement.
   - Le bouton utilise `isInteractive`, c'est-à-dire `UIGlassEffect.isInteractive`, l'effet d'appui du système.
   - Aucune nouvelle dépendance native et aucun nouveau build.
   - Repli : `liquidGlassAvailable()` (`src/shared/ui/liquidGlass.ts`, déjà existant). Si elle renvoie faux (iOS antérieur à 26, Android), le bouton est rendu comme avant, sans verre.
2. **Composant partagé ajouté** : `HeaderGlassButton` (`src/shared/ui/HeaderCircleAction.tsx`). C'est le `Pressable` d'origine, avec les mêmes props, la même action, la même désactivation, le même `hitSlop`, la même accessibilité et le même `testID`.
   - Un `GlassView` interactif est posé dans le rond. Il est teinté de la couleur du rond (`glassTint`) et contient l'icône.
   - Le rond garde son fond, son liseré et son ombre.
   - Le verre n'est plus interactif quand le bouton est désactivé.
3. **Composants partagés branchés** :
   - `CloseCircleAction` : croix ou retour des feuilles, fenêtres et dialogues ;
   - `ModalCancelAction` et `ModalHeader` (par `CloseCircleAction`) ;
   - `ModalValidateAction` : coche bleue ou grise ;
   - `FixedHeader` : retour ou croix des écrans, et coche par `ModalValidateAction`.
4. **Changement d'icône** d'un même bouton (croix ↔ retour, dans `FixedHeader` ou `CloseCircleAction`) : fondu standard par le composant existant `FadeOnKeyChange` (`MOTION_FADE_MS` = 600 ms).
   - Aucun fondu au premier affichage, conformément à la règle « Affichage en un temps ».
   - Pas de flou : la primitive ne le fournit pas pour une icône SVG. Seules les icônes SF Symbols des boutons système en bénéficient.
5. **Boutons faits à la main, branchés sur `HeaderGlassButton`** : style, `hitSlop`, `testID` et action sont repris tels quels, donc le rendu au repos est inchangé.
   - `FilterSheetPrimitives` : coche « Appliquer » des feuilles de filtres ;
   - `BodyZonePickerModal` et `LabelPickerModal` : coche « Confirmer » ;
   - `FormatModelScreen` : croix de l'en-tête de la modale du Format ;
   - `DurationWheelPicker` et `NumberWheelPicker` : croix et coche de la barre des fenêtres à roulette.

### Non traité (hors composant, listé)

- `MediaConsultation` (croix de la consultation photo) : la pastille est dans une zone tactile plus large. Le verre remplirait cette zone, pas le rond, ce qui changerait le rendu.
- `CreateMenu.CloseCircleButton` : croix du menu Créer, à l'emplacement du bouton flottant. Ce n'est pas un en-tête.
- `MovementSuggestionPanel` (retour dans le panneau de suggestions), `sheetTable` (retrait d'une ligne), et les croix d'effacement de recherche de `FreeExerciseScreen` et `FormatModelScreen` : ce ne sont pas des boutons d'en-tête.
- Morphing du groupe de boutons de droite (`GlassContainer`) : nos en-têtes n'ont pas de groupe de verre qui change de forme, donc il n'a pas été ajouté. La consigne était de ne pas inventer de morphing.
- `ProgramDashboardScreen.tsx` : un autre agent le modifie ; je ne l'ai pas touché. Ses boutons d'en-tête éventuels passent par les composants partagés.

## PRESERVE / CHANGE / FORBIDDEN

| | Élément |
|---|---|
| PRESERVE | `onPress`, `disabled`, `hitSlop`, `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, `testID` (y compris `*-icon`), styles des ronds (taille 38, fond, liseré, ombre, `PHOTO_ACTION_SHADOW`), icônes et teintes, `onLayout` de `FixedHeader` (centrage du titre). Vérifié par les suites existantes (toutes vertes) et par les nouveaux tests. |
| CHANGE | Verre natif interactif dans le rond (iOS 26) ; fondu de l'icône quand elle change sur un même bouton. |
| FORBIDDEN | Imitation Reanimated de l'effet ; nouvelle dépendance native ; changement du rendu au repos ; retard de l'action ; `ProgramDashboardScreen.tsx`. |

## Analyse historique

- `8c16bf9dd` (D-593, 24/11/2026) : un seul cercle blanc pour la croix et le retour (`CloseCircleAction`).
- `e712e447c` (§18–§19) : coche d'en-tête `ModalValidateAction`.
- `cf5c639a6` et `bdc6ee860` (D-608) : variante Retour et en-têtes de modale.
- `9c5e9bf98` (D-595) : `liquidGlass.ts` et premier usage du verre natif.

Aucun effet d'appui n'existait jusqu'ici sur ces boutons. Il n'y a ni régression ni défaut à attribuer : c'est une évolution.

## Documentation : classe B (préparée, non appliquée)

`docs/DSF-CARTES-ICONES-APPUIS-2026-09-30.md` (§ « Animations d'appui », D-237) contient une règle écrite : motif « Rebond ×1,2 pour actions rondes ». La demande de Hermann la précise pour les boutons ronds d'en-tête.

- Patch préparé, non appliqué : `_bmad-output/BOUTONS-ENTETE-VERRE/dsf-appuis-boutons-entete.patch`. Il ajoute une ligne au tableau et une annotation datée.
- Vérification : `git apply --cached --check` sur un index temporaire construit depuis `HEAD` → OK.

## Tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | OK (0 erreur) |
| `npx eslint <9 fichiers modifiés>` | 7 erreurs et 2 avertissements, tous déjà présents dans `FormatModelScreen.tsx` (`react-hooks/refs`, `set-state-in-effect`), aucun ajouté. L'import `Pressable` devenu inutile dans `ScreenShell` a été retiré. |
| `node rc.js ../KODJO-VERRE/<9 fichiers>` (React Compiler) | `HeaderGlassButton`, `CloseCircleAction`, `ModalValidateAction`, `FixedHeader` et les `PickerToolbar` sont compilés. Les sauts restants étaient déjà présents (règles ESLint désactivées dans ces composants). |
| `npx jest --maxWorkers=2 src/shared/ui/__tests__/HeaderGlassButton.test.tsx` (nouveau) | 8/8 PASS : primitive native interactive et teinte ; verre désactivé ; repli sans verre ; changement d'icône sur le même verre ; familles écran (`FixedHeader`), feuille (`ModalHeader`), coche seule, fenêtre centrée (`DecisionDialog`). |
| `npx jest --maxWorkers=2` ModalHeaderActions, ScreenShell, FilterSheetFrame (×3), BodyZonePickerModal, LabelPickerModal, DurationWheelPicker, NumberWheelPicker, DecisionDialog (×2), FormatModelScreen (×16) | 27 suites PASS, 369 tests PASS (32 ignorés, déjà marqués ainsi) |
| `npx jest --maxWorkers=2` CategoryPickerModal, ReferenceValueDialog, FormatsWindow.c2 | 3 suites PASS, 56 tests |

Jest ne prouve pas l'effet visuel.

## À vérifier sur iPhone (iOS 26)

- Appui maintenu sur la croix, le retour et la coche (écran Planifier, feuille de filtres, modale du Format, fenêtre « Terminer un programme », feuilles Étiquette et Zones, roulettes) : le rond grossit légèrement et un reflet traverse le verre ; au relâchement, il revient à sa taille et l'action est immédiate.
- Au repos, chaque bouton doit être identique à avant (couleur, liseré, ombre, icône). La teinte native du verre peut ajouter un léger liseré lumineux : à juger par Hermann.
- Coche grise : aucun effet à l'appui.
- Écran dont la croix devient retour : l'icône change en fondu.
- iPhone sous iOS antérieur à 26 : boutons inchangés, sans erreur.

## Incidents de méthode

- J'ai utilisé une fois `sed -i`, pourtant interdit par les règles communes, sur `HeaderCircleAction.tsx` et `ScreenShell.tsx`. Il a converti leurs fins de ligne en LF. J'ai rétabli le CRLF par script et vérifié l'absence de `\r\r\n` ; le contenu est inchangé.
- Des copies `base_*.tsx` de 9 fichiers ont été écrites à la racine du scratchpad partagé et peuvent avoir écrasé des fichiers de même nom d'une autre session.

## Fichiers modifiés

- `src/shared/ui/HeaderCircleAction.tsx`
- `src/shared/ui/ModalHeaderActions.tsx`
- `src/shared/ui/ScreenShell.tsx`
- `src/features/activities/FilterSheetPrimitives.tsx`
- `src/features/reference-data/BodyZonePickerModal.tsx`
- `src/features/reference-data/LabelPickerModal.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/DurationWheelPicker.tsx`
- `src/features/sessions/NumberWheelPicker.tsx`
- `src/shared/ui/__tests__/HeaderGlassButton.test.tsx` (nouveau)
- `_bmad-output/BOUTONS-ENTETE-VERRE/dsf-appuis-boutons-entete.patch` (nouveau, non appliqué)
- ce rapport

## Commit final et état Git

Le hash du commit est communiqué dans la réponse de livraison. La branche est locale, non poussée, et l'arbre de travail est propre après le commit.
