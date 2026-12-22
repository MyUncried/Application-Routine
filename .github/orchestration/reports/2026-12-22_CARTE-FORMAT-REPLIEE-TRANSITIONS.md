# Mission — Carte de format repliée, bouton Réglages actif, transitions de pliage (22/12/2026)

## Mission

- Identifiant : CARTE-FORMAT-REPLIEE-TRANSITIONS (suite de D-720 « Composition : formats dans le rail »).
- Objectif : prompt `docs/PROMPT-CLAUDE-CODE-CARTE-FORMAT-REPLIEE-TRANSITIONS-2026-12-22.md` (points 1 à 7), plus la correction du point 2 donnée par Hermann en cours de mission (mode d'exécution en dernière pastille, omis faute de place).
- Branche : `feat/composition-formats-rail-20261221` ; commit de départ `fe37d19de` (avance rapide sur les commits documentaires de Hermann `91f85c872`, `238bd56e0`, `fe37d19de`).
- Sources : spec `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §2 (« Deux gestes indépendants », « Carte compacte », « Transitions de pliage ») ; Figma « Formats repliés — carte compacte (proposition) » `15497:28233` (cartes For time `15503:28271`, AMRAP `15503:28290`, Tabata `15503:28309`).

## Périmètre demandé / traité

| Point | Traité | Réalisation |
|---|---|---|
| 1. Deux fonds | oui | Haut : teinte du format (inchangée, = « Fond — haut de la carte » #E8F5E0) ; seconde partie : jeton `params` (« Fond — bas de la carte » #F4FAF0, #F1F4FD). Arrondis de la carte inchangés. |
| 2. Pastilles (+ correction) | oui | `formatCardChips` : « Buy-in », pastilles du format, « Buy-out » ; `formatCardExecutionChip` : mode d'exécution (`showsExecution`), dernière pastille. `FormatChips` mesure la ligne (colonne du nom, à 12 du bouton Réglages) et n'affiche le mode d'exécution que si la ligne entière tient ; jamais de troncature ni de retour à la ligne. |
| 3. Photos et noms | oui | `formatCardCompact` : boucle d'abord, complétée par buy-in/buy-out, trois au plus, ordre du format ; photos 44 (rayon 8, liseré blanc 1,5) à 13 du bord, écart 4 ; « +n » superposé à la dernière (voile #00000073, Inter Semi Bold 15 blanc) ; noms des photos affichées, sur toute la largeur restante, autant de lignes que nécessaire. « +n mouvements » retiré du texte. |
| 4. Bouton Réglages actif | oui | `SettingsSurface` : cadre du signe `settingsOpen`, signe blanc ; surface toujours `tint` ; durée noire. |
| 5. Dépliage des mouvements | oui | `FormatCard` : la seconde partie (tiroir `useCircuitCardsReveal`) se replie ; à la fin de son repli seulement, les mouvements s'ouvrent (tiroir de la carte, ou tiroir des mouvements de `FormatModelScreen` via `FormatMovementsShownContext` quand le tiroir global est déjà ouvert). |
| 6. Repliement des deux | oui | `toggleInlineFormat` : mouvements et tiroir global ouverts, l'appui sur la carte ferme les deux (spec §2) ; la zone dépliée se replie d'un seul tenant (contenu figé), puis la seconde partie s'ouvre. |
| 7. Primitives, réduction des animations, gestes | oui | Tiroir existant `useCircuitCardsReveal` (Reanimated, durées de `motion.ts`, durée 0 si « réduire les animations ») ; aucune nouvelle primitive. Le bouton Réglages n'agit que sur le tiroir global. |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : en-tête (illustration, nom, durée, rail traversant), tiroir global et ses contrôles, glisser-pour-options, saisie/déplacement (repli complet à la saisie), cartes hors Composition (sans `settings` : aucune séquence), données du format.
- CHANGE : seconde partie de la carte compacte, pastilles, cadre du signe Réglages actif, enchaînement des tiroirs, appui sur la carte quand les deux tiroirs sont ouverts.
- FORBIDDEN : nouvelle primitive d'animation, modification des données ou des règles de calcul, tiroir global (étape 2 de D-720), tiroir du mouvement.

Preuve PRESERVE : diff limité à `FormatCard.tsx`, `SettingsSurface.tsx`, `CompositionSequence.tsx` (contexte), `FormatModelScreen.tsx` (lecture du contexte, 4 lignes), `CompositionScreen.tsx` (appui sur la carte, deux appels), i18n (`chipBuyIn`, `chipBuyOut` ; `moreMovements*` retirés) ; suites existantes de la carte et des formats vertes (voir Tests).

## Constats et décisions techniques

- Point 7 du prompt (« les gestes restent indépendants ») et point 6 (« appui sur la carte […] les mouvements et le tiroir des paramètres globaux se replient ») : appliqué tel que la spec §2 l'écrit — l'appui sur la carte ne ferme le tiroir global que quand les mouvements sont aussi ouverts.
- Pastilles « Buy-in » / « Buy-out » et mode d'exécution : l'en-tête étant le même carte repliée ou dépliée, les pastilles sont les mêmes dans les deux états.
- Mode d'exécution omis faute de place : seule pastille retirable ; si les autres ne tiennent pas seules, elles restent sur une ligne, rognées au bord de la colonne (cas non décrit, jamais sous le bouton Réglages).
- Fond de la seconde partie : jeton `params` pour tous les formats (Figma Tabata montre #FEF6F6 = `light`, les autres `params` ; le cadre du signe fermé, même couleur que la seconde partie sur Figma, est `params`).

## Tests

- `npx tsc --noEmit` : propre.
- `FormatCard.d713.test.tsx` : 20/20 (dont : photos 44/rayon 8, « +n » dans la dernière photo, sélection boucle d'abord, fonds, bouton actif, pastilles Buy-in/tours/Buy-out, mode d'exécution affiché ou omis selon la largeur mesurée, quatre tests d'enchaînement des tiroirs avec fins de tiroir libérées une à une : ordre des étapes, contenu figé au repli des deux, jamais seconde partie et mouvements ouverts ensemble).
- `CompositionScreen.formatsRail0720.test.tsx` : 7/7 (repli des deux par l'appui sur la carte, cadre du signe actif).
- 14 autres suites touchant la carte de format (`--maxWorkers=2`) : 13 vertes après mise à jour de `auditFigma0712` (pastille « Buy-in » désormais en tête : 22/22) ; `deposeFormat0412` : 1 échec, identique avant la mission (constaté au lot précédent).

## Recette de Hermann du 22/12/2026 (carte repliée)

- « décale les mini photos sur la gauche de manière à ce que la photo soit centrée sur le rail » : marge gauche de la seconde partie = axe du rail − 22 (arrondie au pixel) ; la première photo est centrée sur le rail.
- « fait traverser la carte par le rail » : trait du rail (`RAIL_WIDTH`, `RAIL_COLOR`) de haut en bas de la seconde partie, à l'abscisse du rail qui sort de l'illustration, sous les photos.
- « ajoute un trait horizontal qui relie les mini photos entre elles » : trait du rail du centre de la première photo au centre de la dernière, sous les photos (absent avec une seule photo).
- Espace entre les photos porté à 8 px (spec §2 de Hermann, `03df14101`).
- Classe B : spec §2 (« Carte compacte ») complétée ; Hermann l'ayant écrite en parallèle (`3588eab1a`, `b5bdfc07d`, `03df14101`), sa formulation est retenue à la fusion. Présentation : aucune ligne de cahier.
- Tests : `FormatCard.d713` 22/22, `formatsRail0720` 7/7, `tsc` propre.

- « n'utiliser que trois lignes maximum pour les noms des mouvements » : `numberOfLines={3}` (fin coupée par « … » au-delà) ; spec §2 complétée (classe B).

## Hypothèses non démontrées / vérifications sur iPhone (Routine BMAD)

- Rendu des transitions (seconde partie qui remonte, puis mouvements qui descendent ; repli des deux puis réapparition) : non vu à l'écran.
- Largeur réelle de la ligne de pastilles : le For time avec Buy-in et Buy-out doit omettre « À la suite ».
- Aucun saut de hauteur entre les étapes : prouvé seulement par l'ordre des montages (Jest), pas visuellement.

## Synchronisation code / documentation

- Classe B : correction de Hermann sur les pastilles (mode d'exécution, une seule ligne, omission), d'abord recopiée dans la spec §2 ; Hermann ayant écrit la même règle en parallèle (`7bfda1f4b`), sa formulation est retenue à la fusion (conflit résolu en sa faveur). Points 1, 3 à 6 : classe A (spec §2 déjà mise à jour par Hermann, commits `91f85c872`, `238bd56e0`, `fe37d19de`).
- Cahier de recette (artifact « Recette Programmes », version 1797954205-f4cd) : nouvelle version `d720-appui-carte@v3` (lot 85) — les deux tiroirs ouverts, l'appui sur la carte replie les deux. Pastilles, fonds, photos, couleurs et transitions : présentation, non ajoutés (vérifiés en direct par Hermann).

## Fichiers modifiés

- `src/features/sessions/FormatCard.tsx`
- `src/features/sessions/SettingsSurface.tsx`
- `src/features/sessions/CompositionSequence.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/CompositionScreen.tsx`
- `src/shared/i18n/resources/fr.ts`, `src/shared/i18n/resources/enScreensComposition.ts`
- `src/features/sessions/__tests__/FormatCard.d713.test.tsx`, `src/features/sessions/__tests__/CompositionScreen.formatsRail0720.test.tsx`
- `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md`
- ce rapport

## Commit final et état Git

Code : `7ccea8cd5` ; fusion de la spec de Hermann : `c14631802` ; branche poussée, propre ; intégration `integration/fortime-programmes-20261211` : fusion `17abb1f72`, poussée. Ce rapport : commit documentaire suivant.
