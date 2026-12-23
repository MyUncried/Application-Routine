# 2026-12-23 — FORMATS-LOT1-SOCLE

## Identifiant et objectif

Mission « Formats — Lot 1 : socle de composants partagés (référence : exercice libre) » (Hermann, 23/12/2026). Extraire de l'exercice libre un socle de composants partagés, puis l'appliquer au tiroir des paramètres d'un mouvement dans un format. L'exercice libre ne change pas.

## Branche et commit de départ

`feat/composition-formats-rail-20261221`, départ `22a7d62f5`. Intégration sur la ligne iPhone `integration/fortime-programmes-20261211` (`C:\Dev\KODJO-INTEG-FT-PROG`, Metro 8081).

## Périmètre demandé

Voir le prompt (points 1 à 4, principes, PRESERVE, FORBIDDEN, tests, recette iPhone en deux points).

## PRESERVE / CHANGE / FORBIDDEN (établi avant le code)

- PRESERVE :
  - le rendu et le comportement du tiroir de l'exercice libre (séries identiques et variables, clavier, animations) ;
  - les règles des formats et le modèle de données ;
  - la feuille des paramètres hors Composition ;
  - les départs rapides (Superset, Renforcement, Progression, À l'échec, Tabata…), qui ne font pas partie de ce lot ;
  - les tiroirs de réglages globaux des formats.
- CHANGE :
  - socle partagé `MovementDrawerKit.tsx`, issu de `FreeExerciseDrawer.tsx` : tokens de mise en page, cadre pleine largeur et demi-largeur, ligne, colonnes, titre, lien à icône ;
  - le tiroir d'un mouvement dans un format, en place dans la Composition, passe sur le corps du tiroir de l'exercice libre (`movementDrawerBody`), avec les seuls réglages que les règles existantes des formats affichent.
- FORBIDDEN :
  - les tiroirs de réglages globaux des formats ;
  - toute règle métier ;
  - tout refactoring hors de ces écrans ;
  - toute réimplémentation d'une primitive native.

## Périmètre réellement traité

- Extraction du socle (classe D) : `FreeExerciseDrawer.tsx` est renommé `MovementDrawerKit.tsx`.
  - Noms génériques : `DrawerBlock`, `DrawerColumns`, `DrawerFrame`, `DrawerLine`, `DrawerTitle`, et un nouveau `DrawerLink`.
  - Valeurs de mise en page centralisées dans `MOVEMENT_DRAWER_LAYOUT`.
  - L'exercice libre consomme le socle. Les trois liens (« + Ajouter une série », « Regrouper les séries », « Personnaliser chaque série ») passent par `DrawerLink`.
  - Les constantes locales (fond des boutons − / +, taille des segmentés, largeur Non | Oui, tuile des côtés, place du GPS) lisent le socle.
- Tiroir d'un mouvement de format (classe A, Figma `15170:27366`) : concerne For time et AMRAP, dépliés en place dans la Composition (`formatDrawer`, `movementDrawer`). Le corps du tiroir libre est réutilisé et le bloc des séries est remplacé par `formatMovementRows`.
  - Contrôles et conditions inchangés : Nombre de séries / tours (Buy-in / Buy-out), Type de série, Charge Avec / Sans, Pause entre les séries Sans / Avec (`seriesPauseControl`, extrait et partagé avec la feuille), messages de refus.
  - Mêmes paramètres qu'avant (preuve : inventaire des lignes avant et après, ci-dessous).
- Non traités : EMOM, Death by, Tabata / 30/30 / HIIT, départs rapides (lots suivants) ; tiroirs globaux (FORBIDDEN). Le clavier des formats (ordre, raccourcis) n'est pas modifié.

## Composants partagés et valeurs de mise en page

| Composant | Rôle | Valeurs |
|---|---|---|
| `DrawerBlock` | cadre blanc à liseré | fond blanc, liseré 1 px `#D6DBEB`, rayon 10 |
| `DrawerColumns` | deux cadres demi-largeur | écart 8 |
| `DrawerFrame` | cadre de réglage (titre + contrôle − / + ou valeur au clavier) | hauteur 76 ; titre à 14 du bord, haut à 9 ; contrôle de 28 à 14 des bords gauche, droit et bas |
| `DrawerLine` | ligne pleine largeur (Bip, Charge seule, Tours…) | hauteur 40 ; titre à 14 de la gauche, contrôle à 14 de la droite |
| `DrawerTitle` | titre de champ | Inter Semi Bold 13 (`type.parametersText`), `#121217` |
| `DrawerLink` | lien à icône facultative | Semi Bold 10,5, couleur primaire ; icône à 6 du texte ; zone de toucher +8 |
| `MOVEMENT_DRAWER_LAYOUT` | jetons | écart 8 ; marge de carte 10 ; contrôles intérieurs à 6 ; cadre du Mode 74 ; segmentés 28 (options 28, sans marge) ; Non \| Oui 60 ; tuile des côtés 44 ; GPS 28 + 4 ; boutons − / + `#E8EBF0` |

Contrôles réutilisés tels quels (primitives inchangées) : `SegmentedControl` partagé (Mode, Non | Oui, Type de série, Charge, Pause Sans / Avec), stepper − / + du tiroir (`freeStepper`), champs au clavier (`scalarField`), menu natif d'« Autre résultat mesuré », bloc « Exécution des deux côtés ? », ligne Bip, tableau des séries variables (`seriesTable`, exercice libre), en-tête de carte (inchangé, dans la Composition).

## Inventaire des lignes avant / après (test jetable, supprimé)

- For time, membre en tour :
  - avant : Mode, Type de série, Charge, « Autres paramètres » (De chaque côté, Pause entre les séries, Cadence) ;
  - après : Mode, Type de série, Charge | Pause entre les séries, Exécution des deux côtés, Bip de cadence.
- AMRAP :
  - avant : Mode, Charge, « Autres paramètres » (De chaque côté, Pause entre les côtés, Cadence) ;
  - après : Mode, Charge, Exécution des deux côtés (Pause entre les côtés avec Oui / Par côté), Bip de cadence.
- EMOM : inchangé (hors lot).

## PRESERVE démontré

- Exercice libre :
  - suites `exerciceLibre`, `libre`, `auditFigma0712`, `tableauFluide0812`, `variablesN1` et `drawerFollow` vertes après l'extraction ;
  - aucun test modifié ;
  - mêmes testID, mêmes styles (valeurs reprises à l'identique dans le socle).
- Règles des formats et modèle de données : aucun fichier du domaine ou de la persistance n'a été modifié ; les contrôles et les conditions sont repris tels quels.

## Preuves et tests

- `tsc --noEmit` : aucune erreur.
- Jest (`--maxWorkers=1|2`) :
  - Suites `ExecutionParametersSheet|FormatModel|forTime|ForTime|amrap|Amrap|AMRAP` : 75 vertes sur 76. Le seul échec, `ExecutionParametersSheet.test.tsx` (2 tests), est connu et antérieur au lot.
  - Suites `src/features/sessions` : 13 suites en échec. Comparées au commit de départ `22a7d62f5` dans un worktree temporaire (supprimé depuis) :
    - 11 échouent à l'identique au départ ;
    - `CompositionScreen.test.tsx` : 13 échecs, liste identique au départ (diff vide) ;
    - `CompositionScreen.mouvementsFormats0612.test.tsx` : régression liée au lot, traitée ci-dessous.
  - Après mise à jour, `mouvementsFormats0612` : 55 tests sur 55 verts.
- Tests mis à jour (présentation remplacée, assertions fonctionnelles conservées) : `CompositionScreen.mouvementsFormats0612.test.tsx`.
  - Lignes AMRAP et For time du `it.each` « lignes affichées » remplacées par un test du tiroir du socle : seuls les paramètres autorisés, sans « Autres paramètres ».
  - Ouvertures d'« Autres paramètres » retirées des tests D-681.
  - « Avec / Sans ne referme pas Autres paramètres » devient « Avec / Sans laisse en place les cadres des deux côtés et du bip ».
  - `row-series-type-line` devient `row-series-type`.

## Synchronisation code / documentation

- Extraction : classe D.
- Tiroir des mouvements For time / AMRAP : classe A (Figma `15170:27366`, demande de Hermann).
- Documents mis à jour :
  - spec `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` §4, paragraphe « Formats — Lot 1 » ;
  - registre chapitre 07 : D-673 (2), D-677, D-679 (2) et la règle 3 de l'AMRAP du 17/12, annotés `[… — remplacé]` pour les mouvements For time / AMRAP.

## Hypothèses non démontrées

- Largeur du Type de série « 3 tours identiques | Variables » dans la ligne de 40 : non vérifiée visuellement (Jest ne mesure pas le rendu).
- Charge Avec / Sans et Pause Sans / Avec dans les cadres demi-largeur : contrôles centrés, largeur des options étroites. Rendu à confirmer sur iPhone.

## Écarts et éléments hors périmètre

- Figma montre dans le cadre Charge un stepper − / + avec « Égaliser », et dans le cadre Pause une valeur 45″ avec − / +. Le code garde Charge Avec / Sans et Pause Sans / Avec : les valeurs se saisissent par tour sur la carte (D-681, `loadOnHost`). Passer à « Égaliser » ou à une pause unique changerait une règle (FORBIDDEN dans ce lot).
- Figma montre l'ordre Par côté / Alterné pour un mouvement de For time. Le code n'affiche pas les réglages de côté au For time (recette du 17/11/2026, `sideSettingsShown`), et ce point reste inchangé.

## Vérifications restant à effectuer sur iPhone

1. Exercice libre inchangé, en séries identiques et variables.
2. Mouvement dans un For time ou un AMRAP : même présentation que l'exercice libre, avec seulement les paramètres autorisés.

## Fichiers modifiés

- `src/features/activities/MovementDrawerKit.tsx` (renommé depuis `FreeExerciseDrawer.tsx`)
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

- Commit de code et de documentation : `8ac1b7c80` sur `feat/composition-formats-rail-20261221`, poussé.
- Intégration : `8a91a3b95` sur `integration/fortime-programmes-20261211`, poussé ; Metro 8081 se recharge automatiquement.
- Ce paragraphe est livré dans un commit documentaire qui suit `8ac1b7c80`.
- Worktree temporaire `C:\Dev\KODJO-BASE-LOT1` : jonction `node_modules` supprimée d'abord, puis worktree retiré.
- Cahier de recette : non modifié. Les deux vérifications iPhone portent sur la présentation, que Hermann contrôle en direct.

## Reprise : placement par rapport aux rails (23/12/2026, après la recette)

- Demande de Hermann : « Ton développement ne respecte pas Figma, pourquoi ? Conserve les espacements définis mais Déjà au minimum reproduit l'emplacement des cartes sur l'écran par rapport aux rails ».
- Cause : le lot avait changé le contenu du tiroir, mais pas son contenant. Les réglages restaient posés pleine largeur du bloc, sur fond blanc, sous un filet. Dans Figma `15170:27366`, ils sont dans la carte miroir du mouvement, entre le rail de la boucle et le bord droit.
- Correction (classe A) : `ForTimeBlocks.tsx`, `expandedInCard`, activé pour le For time et l'AMRAP par `FormatModelScreen.tsx`.
  - Haut de la carte miroir sous la ligne ouverte (`OpenedRowFill`, mode carte), bas de la carte autour des réglages (`OpenedAfter`, mode carte).
  - Même retrait que les cartes (6 + rail de la boucle), rayon 12, pas de filet, nom sur le fond de la carte.
  - Autres formats inchangés.
- Tests :
  - `tsc` sans erreur ;
  - suites `mouvementsFormats0612`, `FormatModel`, `forTime`, `ForTime` et `amrap` : 462 tests verts ;
  - `src/features/sessions` : 12 suites en échec, les mêmes qu'au départ (44 tests).
