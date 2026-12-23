# Fiche Mouvement — nouvelle présentation (développement)

## Mission

- Identifiant : `FICHE-MOUVEMENT-NOUVELLE-PRESENTATION`, 23/12/2026.
- Objectif, demande de Hermann : « Ok développe la nouvelle fiche de mouvement, affiche mais laisse pour l'instant en grisé les trois lignes pas encore développées Matériel, Spécialité et Famille gestuelle. Je rappelle, les mécanismes de création, d'ajout de médias, d'ajout d'une catégorie et des zones corporelles existe déjà, on ne change pas ces mécanismes. »
- Complément reçu pendant la mission : « La nouvelle fiche sera affichée non seulement à la création et du catalogue, mais partout où on affiche la fiche de mouvement (composition de séance, catalogue de sélection) »
- Branche : `claude/zealous-feynman-kv9ge9`. Commit de départ : `ba455d409`.
- Périmètre demandé et traité : présentation de la création, de la modification et de la consultation d'un Mouvement ; fiches en lecture seule ouvertes de la Composition, de la sélection de mouvements, des formats, de l'exercice libre et des programmes. Aucune donnée, migration ni dépendance ajoutée.

## PRESERVE / CHANGE / FORBIDDEN

| Élément | État |
| --- | --- |
| Liste des étapes, tableau des phases, clavier et barre du clavier | PRESERVE : mêmes composants et testID ; options de rendu ajoutées |
| Médias (ajout, lecture, retrait, ordre), Catégorie, Zones, menu Niveau natif, suggestions de nom | PRESERVE : mêmes composants et mêmes actions |
| Validation, protection du brouillon, dialogues C03, fermeture | PRESERVE |
| Éditeur d'Exercice (`ExerciseScreen`) | PRESERVE : nouvelle présentation seulement si `movementPresentation` est fournie |
| Mise en page de la fiche Mouvement, place de la commande de création, remontée du contenu au clavier | CHANGE |
| Remplacer une primitive native, saisir Matériel, Spécialité ou Familles gestuelles | FORBIDDEN : non fait |

## Modifications

- `ActivityEditorForm.tsx` : champs existants extraits en blocs communs ; second rendu pour la fiche Mouvement (photo, panneau arrondi, cartes).
- `MovementSheetCards.tsx` (nouveau) : cartes, étiquettes, consigne, lignes de classification.
- `MovementScreen.tsx` : en-tête posé sur la photo, « Créer le mouvement » en bas, plus de coche à la création.
- `ExerciseSheet.tsx` (photo d'une carte de la Composition) : même présentation, carte « Dans cette séance ». Les autres points d'entrée utilisent déjà `MovementSheet`.
- `DescriptionSteps`, `MovementPhasesEditor`, `ActivityMediaList`, `MovementLevelMenu`, `ExerciseScreen` (en-tête) : options de rendu, valeur par défaut inchangée.
- Traductions française et anglaise, icône Matériel et son entrée au manifeste.
- Tests : attentes de l'ancienne présentation remplacées, quatre scénarios ajoutés ou réécrits (gabarit et en-tête, lignes grisées, blocs vides, nom sur plusieurs lignes).
- Documentation, classe B : DSF Mouvements, contrat CE-MVT-01, registre (chapitre 07), spec du lot. Textes remplacés conservés et annotés.

## Choix non décidés par Hermann, à confirmer

- Menu Niveau ouvert par la pastille de la photo.
- Classification affichée dans la fiche en plus du livre.
- Titre de l'en-tête masqué tant que la photo est visible.
- Blocs Description et Phases vides absents en consultation ; photo réduite sans média (bande vide sous l'en-tête).
- Valeurs connues d'un mouvement importé affichées en gris dans les trois lignes non développées.
- Dégradé standard au-dessus du bouton du bas, au lieu du trait de Figma.
- En Séance, le bouton du bas garde le libellé « Créer un exercice » et l'écran son titre « Choisir ou créer un mouvement ».

## Preuves et tests

- Jest, mêmes suites (`src/features/activities`, `src/features/sessions`, `src/features/catalogue`, `src/shared`, `app`) sur les deux versions :
  - commit de départ `ba455d409` : 301 suites, 3 791 tests, 33 échecs ;
  - après modification : 301 suites, 3 794 tests, les mêmes 33 échecs, aucun nouveau.
- Échecs communs aux deux versions, par fichier :
  - `CatalogueLifecycle.e7.integration.test.tsx` : 1
  - `CompositionMovementFlow.integration.test.tsx` : 2
  - `CompositionScreen.r7.test.tsx` : 1
  - `CompositionScreen.test.tsx` : 2
  - `ExecutionParametersSheet.test.tsx` : 2
  - `ExerciseRecovery.integration.test.tsx` : 2
  - `ExerciseScreen.test.tsx` : 3
  - `compositionDeletion.test.ts` : 1
  - `compositionRail.test.ts` : 6
  - `formatsWindowRoute.test.tsx` : 10
  - `movementPhaseDurations.a2b.integration.test.tsx` : 1
  - `pre4Story11Controls.test.ts` : 1
  - `visualAssets.test.ts` : 1
- `tsc --noEmit` : aucune erreur. ESLint sur les fichiers modifiés : aucune erreur.
- Fusion d'essai avec `integration/fortime-programmes-20261211` (`bea69b989`), non conservée : aucun conflit, `tsc` sans erreur, fiche Mouvement 59 tests réussis ; Composition, fiche de l'exercice et exercice libre 34 réussis, 2 échecs dans `CompositionMovementFlow`, présents à l'identique sur l'intégration seule.

Les tests n'affichent rien : ils ne prouvent ni le rendu, ni le clavier, ni les gestes. Le calcul de position au clavier n'est pas couvert par une assertion de valeur (mesures natives absentes sous Jest).

## Non corrigé, hors périmètre

- Éditeur d'un Exercice (`/exercise`) : présentation antérieure conservée ; la Composition ne l'ouvre plus pour une carte d'Exercice.
- Saisie de Matériel, Spécialité et Familles gestuelles.
- Échecs de tests déjà présents au commit de départ, listés ci-dessus.

## À vérifier sur iPhone

1. Description puis Phases, clavier ouvert : la ligne en saisie et la ligne suivante restent visibles.
2. Suggestions pendant la saisie du nom, à la création et en modification.
3. Pastille Niveau sur la photo : ouverture du menu, ajout d'un niveau.
4. Défilement horizontal des étiquettes et des photos.
5. En-tête au passage de la photo ; boutons lisibles sur une photo claire ou sombre.
6. Hauteur des fiches en lecture seule : photo d'une carte de la Composition, de la sélection de mouvements, d'un format.
7. Texte agrandi, nom long, VoiceOver.

## Livraison

- Fichiers : liste exacte dans le commit qui contient ce rapport (code, tests, documents et rapport ensemble).
- Commits : `9aff07dd2` (livraison), puis `b02736b31` (déplacements sans effet, pour éviter deux conflits de fusion) et celui qui met à jour ce rapport ; hash communiqué dans la conversation.
- État Git : arbre propre après commit, branche poussée ; aucune fusion faite.
