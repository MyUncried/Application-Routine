# Composant de fondu commun, passe 1 (06/12/2026)

## Identifiant et objectif

Demande de Hermann (06/12/2026) : « tu peux commencer ce lot spécifique avec un composant fondu appliqué partout », suite de sa décision du même jour : « rien ne doit jamais se faire brusquement mais toujours en fondu » (règle générale des mouvements, rapport `2026-12-06_REGLE-GENERALE-MOUVEMENTS.md`).

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `0ac7db0e2`. Aucune fusion, aucun rebase, aucun push.

## Composant (`src/shared/ui/Fade.tsx`)

- `FADE_ENTERING` / `FADE_EXITING` : fondu à `MOTION_FADE_MS` (600 ms, `motion.ts`), « Réduire les animations » respecté.
- `FadeView`, `FadeText`, `FadePressable` : le fondu porté par l'élément lui-même, sans cadre ajouté (mise en page, styles et `testID` inchangés). Forme choisie après lecture des sites : une enveloppe ajoutée changerait le placement des éléments en ligne ou en position absolue.
- `Fade` : enveloppe, pour un composant qui ne transmet pas ces propriétés (barres d'action).
- `FadeScope` / `fadeScreenLayout` : sur chaque écran (`screenLayout` des trois navigateurs : `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(creation)/_layout.tsx`), les éléments présents à l'ouverture apparaissent sans fondu ; seuls les changements pendant l'usage fondent (`LayoutAnimationConfig skipEntering`).

## Sites passés en fondu (passe 1)

| Zone | Éléments |
|---|---|
| Composants partagés | coche de la case à cocher ; croix d'effacement de la recherche ; nombre de résultats ; message d'erreur du pas à pas du Profil ; surfaces et cadres « à compléter » / « à vérifier » des sélecteurs segmentés |
| Composition | barre de placement ; barre d'enveloppe (Circuit / Cycle) ; zone « Enregistrer / Fermer » ; messages For time, EMOM, erreur d'enregistrement ; bande des séries et carte dépliée d'un exercice libre |
| Cartes de format | zone dépliée de la carte ; charge sous la valeur (For time, tableaux) ; repères de colonnes masquées |
| Écran d'un format | croix de la recherche ; « Aucun résultat » ; tableau déplié ; alertes EMOM, Death by, répétitions verrouillées, maximum ; zone des mouvements figés |

Critère de choix : un élément qui apparaît ou disparaît pendant l'usage (geste, saisie, choix). Les variantes fixées à l'ouverture (icône selon le type, ligne selon la nature) ne sont pas des apparitions et ne changent pas. Les rails et les places du glisser suivent déjà les mouvements animés de la Composition.

## Reste à passer (recensement, conditions d'affichage par fichier)

Feuille des paramètres (`ExecutionParametersSheet.tsx`, 49), exécution (`ExecutionScreen.tsx` 26, Avant / Fin de séance, médias), Bibliothèque (`LibraryScreens.tsx` 24, `libraryUi.tsx` 13, chargement 12), fiche Mouvement (`ActivityEditorForm.tsx` 21, médias 12, `MovementScreen.tsx` 8), Catalogue des mouvements (16, grille 7), Agenda et Planifier (`PlanScreen.tsx` 14, `PlanningScreen.tsx` 13, Journal 6, semaine 5), Profil (7), Programmes (≈ 15), fenêtres de choix (Catégorie, Zones, Labels : 17), et dans les séances : `CatalogueScreen.tsx` 8, `ExerciseScreen.tsx` 6, `OccurrenceCard.tsx` 7, `CircuitHeader.tsx` 6, `SessionCard.tsx` 4, `FreeExerciseScreen.tsx` 4. Chaque site se lit avant d'être passé : beaucoup sont des variantes fixes, pas des apparitions.

## Incident corrigé pendant la passe

Un formatage automatique (Prettier téléchargé par `npx`, absent du projet) a réécrit tout `CompositionScreen.tsx`. Fichier rétabli à son état du commit de départ (`git checkout --` de ce seul fichier, modifications de la passe seulement), puis passe réappliquée : diff final de 41 lignes.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Mise en page, styles, `testID`, accessibilité, transitions natives des modales, ouverture des écrans sans animation | Apparition / disparition en fondu des sites listés | Fusion, rebase, reset, push, stash ; enveloppe ajoutée là où elle change le placement |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur. ESLint sur les fichiers touchés : aucune nouvelle erreur.
- `src/shared` + `app` : 11 tests en échec, les mêmes qu'avant la passe (D-605 de la fenêtre des formats, empreinte de `tokens.ts`).
- `src/features/sessions` : 7 suites en échec, les mêmes qu'avant (rail, couleurs R-7, `composition-save-action`, feuille de l'Exercice…), 15 tests — moins qu'avant la règle des mouvements (18), aucun nouveau.
- Après toute la passe : `src/features/sessions` + `app` (195 suites) : 25 tests en échec, tous préexistants (15 séances, 10 fenêtre des formats D-605), aucun nouveau.
- Jest ne joue pas les fondus (Reanimated simulé) : il prouve que rien n'est cassé, pas le rendu.

## Vérifications restant à faire sur iPhone

1. Ouvrir un écran : rien ne fond à l'ouverture.
2. Composition : appui long → placement, la barre apparaît en fondu, « Enregistrer » disparaît en fondu ; déplier un exercice libre ; message d'erreur.
3. Format : déplier une carte ; passer la charge à « Avec » ; rechercher puis effacer ; alerte EMOM.
4. Cocher une case (filtre de l'Agenda) ; zone « à compléter » d'un sélecteur.

## Synchronisation code / documentation

Classe B (décision de Hermann citée) : composant commun de fondu, appliqué à la règle générale. À reporter avec la règle dans la documentation normative (branche de documentation) : à reporter, non appliqué.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash donné dans le compte rendu.
