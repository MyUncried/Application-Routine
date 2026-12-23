# 2026-12-10 — FORMATS-ALIGNES : lignes, paramètres avancés, tiroirs, clavier

## Identifiant et objectif

- Mission : FORMATS-ALIGNES (décision D-673).
- Demande de Hermann du 10/12/2026 : « Ok, je veux maintenant reprendre chaque format un par un et qu'on lui applique les principes de présentation des champs, des tableaux qu'on a validé avec l'exercice libre et qui sont applicables au format. » ; puis « Tu peux déjà aligner tous les formats avec les changements suivants : - Lignes - Paramètres avancés - Tiroirs - Clavier ».

## Branche et commit de départ

- Branche `feat/formats-presentation-champs`, créée depuis `origin/recette/agenda-axe-20261124` à `616685325` (fusion de la PR #468).

## Périmètre demandé

Aligner tous les formats dépliés sur quatre principes de l'exercice libre déplié : Lignes, Paramètres avancés, Tiroirs, Clavier. Les tableaux seront repris format par format sur les points de Hermann (« tous les formats ne sont pas traités de la même manière »).

## Périmètre réellement traité

| Principe | Où | Changement |
|---|---|---|
| Lignes | Paramètres d'un mouvement d'un format déplié (`ExecutionParametersSheet`, en place) | +2 en haut et en bas de chaque ligne (`RowExtraPaddingContext` = 2), comme l'exercice libre déplié. |
| Lignes | Paramètres du format déplié (`FormatModelScreen`, `Row` des récapitulatifs) | 31 → 35 (+2 / +2), uniquement en place (`InlineRowsContext`). |
| Paramètres avancés | Paramètres d'un mouvement d'un format déplié | « De chaque côté » (+ pause entre les côtés) et « Cadence » regroupés sous « Paramètres avancés », replié par défaut, lignes en retrait. |
| Tiroirs | Idem | « Paramètres avancés » s'ouvre et se ferme en tiroir, avec le même suivi des ancêtres (`followDrawer`) que l'exercice libre. |
| Clavier | Tableaux des formats (`tableCellOrder`) | Précédent / Suivant colonne par colonne, bloc par bloc (Buy-in, En boucle, Buy-out) ; tableau des séries : par série, objectifs puis charges. |

Mise en œuvre : `alignedInline = inlineMode` remplace `advancedInline` pour les seules règles de lignes, d'avancés et de tiroir ; les règles de tableau et de distance restent sur `advancedInline` (exercice libre seul).

### PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : feuille modale et page du format hors Composition (non en place) ; géométrie des tableaux des formats (colonnes de 44, charge sous la valeur, alignements) ; tableau des séries de l'exercice libre ; règles de distance ; primitives natives (aucune substitution).
- CHANGE : les quatre points ci-dessus, en place uniquement.
- FORBIDDEN : toute modification de tableau des formats autre que l'ordre du clavier ; tout changement de primitive.

Preuve PRESERVE : le seul fichier de tableau touché est `FormatTables.tsx`, dans la seule fonction `tableCellOrder` ; `FormatModelScreen` n'applique la hauteur 35 que sous `inline !== undefined` ; dans `ExecutionParametersSheet`, toutes les conditions de tableau et de distance sont restées sur `advancedInline` (liste dans le diff).

## Comparaison historique (obligatoire)

- Principes de l'exercice libre : audit Figma du 07/12 (D-627), recette iPhone du 08/12 (lignes +2, tiroir des avancés), D-633 (2) (clavier colonne par colonne), réservés à l'exercice libre par la condition `advancedInline` et par la mention « Pages des formats non concernées » de D-633 (2).
- Il n'y a ni défaut ni régression : c'est une évolution demandée (classe B). Aucun succès antérieur n'est reclassé.
- Ordre du clavier des formats avant cette mission : ligne par ligne (MAJ 04/11 §6 quater bis, r-suivant du 06/11, c-tabata-recap du 08/11). Il est remplacé et annoté dans le code et dans les tests.

## Constats

- Le tiroir des lignes du tableau des séries d'un mouvement était déjà commun aux formats. Les lignes des tableaux des formats eux-mêmes (`ForTimeBlocks`, apparition en `FadeView`) n'ont pas de tiroir. Les ajouter toucherait la géométrie des tableaux, que Hermann reprendra format par format : le changement n'a pas été fait (voir non corrigé).

## Preuves et tests

- `tsc --noEmit` : aucune erreur dans `src/features/sessions` ni dans `src/features/activities`.
- Tests ajustés, avec annotations de remplacement :
  - `CompositionScreen.mouvementsFormats0612` : lignes affichées, puis lignes des avancés après dépliage, pour les 11 formats ;
  - `formats.recette0611` : ordre colonne par colonne ;
  - `ExecutionParametersSheet.drawerFollow.r0912` : tiroir et garde présents pour un format.
- Tests ajoutés :
  - lignes des paramètres du format à 35 pour TABATA, EMOM, AMRAP, FOR_TIME et STRENGTH ;
  - ordre série par série (EMOM) ;
  - bloc Buy-in parcouru avant la boucle (AMRAP).
- Suites `src/features/sessions` et `src/features/activities` (`--maxWorkers=2`) : 3231 réussis, 17 échecs, 40 ignorés. Les 17 échecs existaient déjà sur la base (8 fichiers : CatalogueLifecycle.e7, CompositionScreen.r7, CompositionScreen, ExerciseRecovery, ExerciseScreen, compositionDeletion, compositionRail, movementPhaseDurations.a2b). Aucun nouvel échec.

## Hypothèses non démontrées

- Rendu et fluidité du tiroir « Paramètres avancés » dans un format déplié sur iPhone.

## Modifications réalisées

Voir la liste des fichiers modifiés. Documentation (classe B) :

- D-673 ajoutée au registre (chapitre 07) ;
- D-633 (2) annotée comme remplacée ;
- commentaire de code contraire annoté.

## Éléments non corrigés ou hors périmètre

- Géométrie et comportement des tableaux des formats : en attente des points de Hermann, format par format.
- Tiroir pour l'apparition et le retrait des lignes des tableaux des formats (ajout ou suppression d'un mouvement) : non fait, rattaché aux points sur les tableaux.
- Problème de synchronisation du clavier signalé le 10/12 : en attente de la description de Hermann.

## Vérifications restant à faire sur appareil réel

- Format déplié, toucher un mouvement :
  - lignes plus hautes ;
  - « Paramètres avancés » replié, avec un résumé ;
  - ouverture et fermeture en tiroir.
- Paramètres du format déplié : lignes plus hautes.
- Clavier dans un tableau de format : Suivant descend la colonne, puis passe à la colonne suivante.

## Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/FormatTables.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.drawerFollow.r0912.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `src/features/sessions/__tests__/formats.recette0611.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Consignés dans le commit de livraison (le rapport fait partie de ce commit) et dans le compte rendu de la mission.
