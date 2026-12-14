# Mission D638-ROUTINES-COULEURS-PROGRAMMES — 14/12/2026

## Objectif

Onglet Routines : rendre visibles la séparation des programmes et leur code couleur ; cartes de routine en verre argenté neutre. Décision D-638 de Hermann (14/12/2026), DSF `docs/DSF-ROUTINES-PROGRAMMES-COULEURS-2026-12-14.md` (branche `docs/planification-grille-creneaux`, `912eb1d66`), Figma « Calendrier — Journal — MVP ».

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, `aa5524d5e` (propre, synchronisée avec origin).

## Périmètre demandé

1. En-tête de programme en bande (42, pleine largeur, barres de 6 à la teinte foncée, petites capitales imitées, dates à droite, sans pastille) ; couleur 1 du thème (`PHASE_THEME_COLORS`) ; barres : même teinte, saturation max(s, 60 %), luminosité 28 %.
2. « Sans programme » en argent.
3. Cartes de routine en verre argenté (cadre, corps, jauge ; DSF § 3).
4. Traits épais à la teinte foncée du programme (argent foncé sans programme).
5. Espacements : carte de 90 (3 + 84 + 3), 28 / 12 au-dessus des bandes, 12 au-dessous.

## Périmètre traité

Les cinq points, sur la seule liste des Routines (`JournalScreen`), par une variante `glass` de `JournalRoutineCard` et `JournalRoutineExpansion`.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : contenus de la carte (dates, nom, Ⓟ, exercices, fréquence), chevron et tiroir, gestes (toucher cadre / corps, glisser Dupliquer / Terminer), recherche, filtres, compteurs, ordre des groupes et des routines, variantes `compact` (modale du programme) et `selection` (filtre, rattachement) de `JournalRoutineCard`, Agenda (`CalendarWeekScreen`, `OccurrenceCard`), `SessionCompositionTree`, `tokens.ts`.
- **CHANGE** : en-tête de groupe ; carte complète et zone dépliée de la vue Routines (variante `glass`) ; espacements de la liste ; `JOURNAL_ROW_HEIGHT` 80 → 84 (cadre de 84, DSF § 1).
- **FORBIDDEN** : nouvelle bibliothèque (dégradés par `react-native-svg`, déjà présent), palette inventée, refonte, modification des composants partagés hors variante.

Contrôle après modification : diff limité à `phaseThemes.ts` (ajout de `phaseDeepColor`), `journal.ts` (ajout de `journalGroupDeepColor`), `JournalRoutineCard.tsx` (branches `glass` ; rendu sans `glass` identique), `JournalScreen.tsx`, nouveau `silverGlass.tsx`, tests. Les variantes `compact` / `selection` et l'Agenda ne sont pas touchés (tests `RoutineFilterSheet`, `ProgramAttachSheet`, `CalendarWeekScreen` verts).

## Constats

- Les boutons flottants verre développés (`FloatingCreateButton`) portent un liseré blanc uniforme de 1,2 (95 %) : pas de contour en dégradé angulaire à réutiliser (écart déjà consigné au rapport UI-FAB-01). Repli du DSF § 6 appliqué : dégradé linéaire diagonal blanc 95 / 15 / 85 / 15 / 95 %.
- L'app n'a pas de bibliothèque de dégradés (`expo-linear-gradient` absent) ; `react-native-svg` (15.15.4) est déjà dans la build : `LinearGradient` de SVG.
- Formule de la teinte foncée vérifiée sur les exemples du DSF : Océan #D3E6F5 → #1A4D74, Nature #D3E2CC → #38721D. Ardoise #EEF0F3 → #1D3F72 ; Doux #E6E1FA → #29147A.

## Modifications

- `src/domain/programs/phaseThemes.ts` : `phaseDeepColor(hex)` (source unique des couleurs de thèmes).
- `src/features/planning/journal.ts` : `journalGroupDeepColor(program)`.
- `src/features/planning/silverGlass.tsx` (nouveau) : `GradientFill`, `GlassSurface` (fond, reflet haut, contour diagonal), `AccentBar` (aplat ou argent foncé), `SilverGauge`, arrêts du DSF.
- `src/features/planning/JournalRoutineCard.tsx` : prop `glass` (carte complète et zone dépliée) ; cadre de 84.
- `src/features/planning/JournalScreen.tsx` : bandes de programme, `SmallCapsTitle` / `smallCapsParts`, écarts, `glass` passé aux cartes.
- Spec du lot : section « D-638 » ; `patch-D695-hauteur-80.patch` annoté « devenu sans objet ».

## Preuves et tests

- `npx jest -w 2 src/features/planning src/features/programs src/domain/programs src/shared/ui` : 782 réussis, 1 ignoré, 1 échec préexistant (`pre4Story11Controls`, empreinte de `tokens.ts`, fichier non modifié).
- Tests ajoutés / adaptés :
  - `JournalScreen.integration.test.tsx` : bande et barres selon le thème (Océan #D3E6F5 / #1A4D74, Ardoise #EEF0F3 / #1D3F72), sans pastille, sans liseré ni angle arrondi ; « Sans programme » en argent (dégradés de la bande et des barres) ; petites capitales (initiales en 15, reste en 12, +6 %) ; écarts 12 / 28 / 12, cartes 3 + 84 + 3 ; cartes en verre, traits à la teinte du programme, argent foncé sans programme.
  - `phaseDeepColor.d638.test.ts` : exemples du DSF, thème pâle (Doux) et Ardoise, règle sur les 9 thèmes, `smallCapsParts`.
  - `JournalRoutineCard.c2311.test.tsx` : hauteur 84.
- `tsc --noEmit` : 0 erreur (après mise de côté du fichier généré corrompu `.expo/types/router.d.ts`, non suivi). ESLint : propre.

## Hypothèses non démontrées / interprétations

- Ombres intérieures rendues par un trait de 1 au bord haut ; ombre portée `shadowRadius` 4 (flou 8 / 2).
- Zone dépliée d'une carte en verre : fond du corps (dégradé), traits du programme.
- Écart sous la bande : 12 de l'élément d'en-tête + 3 de marge interne de la carte = 15 visibles (tableau du DSF § 1) ; le registre parle d'écarts « mesurés entre le bord d'une carte et la bande » : À CLARIFIER.
- Rendu visuel non vérifié (aucun contrôle automatique de rendu).

## Non corrigé / hors périmètre

- Registre : rien à appliquer ici (D-638 est la source, sur sa branche documentaire).
- `patch-D695-hauteur-80.patch` (préparé plus tôt dans la journée) : sans objet, à ne pas appliquer.

## À vérifier sur iPhone (Hermann)

- Lisibilité des reflets (contour blanc sur argent clair) ; si trop discret, le DSF prévoit de foncer légèrement l'argent du fond.
- Bandes de plusieurs thèmes (dont Doux, Ardoise, Océan, Nature) et « Sans programme ».
- Titres longs (petites capitales tronquées sur une ligne, dates à droite).
- Ombre du cadre, jauge, glisser (actions de 84), tiroir de la zone dépliée.

## Fichiers modifiés

- `src/domain/programs/phaseThemes.ts`
- `src/domain/programs/__tests__/phaseDeepColor.d638.test.ts` (nouveau)
- `src/features/planning/journal.ts`
- `src/features/planning/silverGlass.tsx` (nouveau)
- `src/features/planning/JournalRoutineCard.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/__tests__/JournalScreen.integration.test.tsx`
- `src/features/planning/__tests__/JournalRoutineCard.c2311.test.tsx`
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `.github/orchestration/reports/2026-12-14_D638-ROUTINES-COULEURS-PROGRAMMES.md`

## Commit final et état Git

Voir le commit qui contient ce rapport (message « feat(routines): D-638 … ») ; branche poussée, propre.

## Complément — recette des écarts (14/12/2026)
- Demandes de Hermann : « Réduit de 2px en haut et en bas la marge des cartes » ; « Réduit de 8 px l'espace entre le programme et la carte du dessus ».
- Modification (`JournalScreen.tsx`) : marge interne des cartes 3 → 1 (carte de 86, 2 visibles entre deux cadres) ; espace au-dessus des bandes suivantes 28 → 20. Interprétation : « la carte du dessus » = dernière carte du programme précédent ; 12 au-dessus de la première bande inchangé (pas de carte au-dessus).
- Synchronisation : classe B ; spec du lot. Registre D-638 / DSF § 1 (3, 6, 28) : à annoter sur la branche documentaire, non fait ici.
- Tests : `npx jest -w 2 src/features/planning src/domain/programs` 345 réussis, 1 ignoré (écarts mis à jour) ; `tsc` 0 erreur ; eslint propre.
- À vérifier sur iPhone : écart entre cartes (2) et au-dessus des bandes.

## Complément — transparence au glisser (14/12/2026)
- Demande de Hermann (vidéo iPhone de 2,6 s) : « Il y a une transparence quand on affiche et retire les options ».
- Constat (images extraites de la vidéo) : pendant le retour de la carte, « Dupliquer » et « Terminer » se voient à travers le corps en verre. Cause : la ligne verre était sans fond (`glassRow` transparent) et le corps est translucide (blanc 70 % → #E2E5EB 55 %).
- Modification (`JournalRoutineCard.tsx`) : `glassRow` prend le fond de l'écran (`colors.background`, #FFFFFF). Au repos, le verre est composé sur le même blanc qu'avant : rendu inchangé. Cadre, ombre, jauge, traits et zone dépliée inchangés.
- Synchronisation : A/D (anomalie, aucune règle modifiée) ; ligne ajoutée dans la spec du lot.
- Tests : assertion du fond plein ajoutée à `JournalScreen.integration.test.tsx` ; `npx jest -w 2 src/features/planning src/domain/programs` 345 réussis, 1 ignoré ; `tsc` 0 erreur ; eslint propre.
- À vérifier sur iPhone : glisser puis refermer les actions, sans transparence ; aspect du verre au repos inchangé.

## Complément — marges des cartes réduites, emplacements inchangés (14/12/2026, 15 h 40)
- Demande de Hermann : « Réduire de 20e la marge en haut et en bas des cartes des routines (déployées aussi), ne pas changer leur position pour augmenter l'espace entre les cartes ». Interprétation : « 20e » = 2, comme la demande du matin (`a79059830`). 20 aurait ramené la carte de 84 à 44, sans place pour ses lignes.
- Modifications :
  - `JOURNAL_ROW_HEIGHT` passe de 84 à 80 ; la marge de liste passe de 1 à 3 en haut et en bas. Le pas de la liste reste à 86 : emplacements inchangés, 6 visibles entre deux cadres (au lieu de 2).
  - Zone dépliée (`JournalRoutineExpansion`, nouvelle prop `topPadding`) : 2 de moins en haut et en bas, marges toujours égales. Nom en tête : 6 / 6 (au lieu de 8 / 8), la marge propre de la composition étant reprise de 2 par une marge négative. Composition en tête : 10 / 10 (au lieu de 12 / 12).
- Synchronisation : classe B ; spec du lot. Registre D-638 et DSF § 1 : à annoter sur la branche documentaire, non fait ici.
- Tests : `npx jest -w 1 src/features/planning` → 267 réussis, 1 ignoré ; `tsc` 0 erreur ; eslint propre.
- À vérifier sur iPhone : cartes plus basses de 4 aux mêmes emplacements, contenu (dates, jauge, trois lignes) non coupé ; zone dépliée.
