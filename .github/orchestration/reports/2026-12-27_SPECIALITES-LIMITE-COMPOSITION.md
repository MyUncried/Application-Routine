# 2026-12-27 — SPECIALITES-LIMITE-COMPOSITION (trois spécialités au plus ; spécialités saisies affichées dans la fiche ouverte depuis la Composition)

## Objectif

Appliquer les deux décisions de Hermann du 27/12/2026, qui répondent aux deux points « À clarifier » de `2026-12-27_SPECIALITES-MOUVEMENTS-PERSONNELS.md`.

1. « Oui, limiter à trois. La spec dit « une à trois spécialités principales ». Au-delà de trois, une spécialité n'est plus « principale » et les filtres perdent leur sens. Quand trois sont cochées, les autres sont grisées, avec une ligne grise « 3 spécialités au plus » ; décocher en libère une. Classe A. »
2. « Oui, les montrer. La fiche doit afficher la même information quel que soit le chemin d'accès. Une ligne vide alors que des spécialités sont saisies est un défaut. Sans spécialité saisie, la ligne est masquée plutôt qu'affichée vide. Classe A. »

## Branche et commit de départ

- Branche : `fix/specialites-limite-composition`, worktree `C:\Dev\KODJO-SPEC3`.
- Départ : `origin/integration/fortime-programmes-20261211` = `fdf1f957d`.

## Périmètre demandé / traité

| Demandé | Traité |
|---|---|
| Feuille Spécialité : à trois cochées, les autres pastilles sont grisées et ne se cochent plus | Oui. La feuille commune reçoit une option facultative `maxSelected` (`ReferentialPickerSource`), réglée seulement pour les Spécialités. La pastille (`BodyZoneSelector`) reçoit un état désactivé facultatif, `uncheckedDisabled`. Cet état reprend celui des puces à 0 des filtres (`FilterChip`) : opacité 0,4, `disabled`, `accessibilityState.disabled`. Les pastilles cochées restent décochables. |
| Ligne grise « 3 spécialités au plus » | Oui. Elle s'affiche quand la limite est atteinte ou dépassée, en fondu (`FadeText`), comme les avis. **Emplacement** : là où la feuille place déjà ses avis (« au moins une Zone », erreur d'écriture), en tête du contenu, sous l'en-tête et juste au-dessus de « N sélectionnées ». Style : `type.body`, `colors.textSecondary`. |
| Décocher libère les autres | Oui. |
| Validation au domaine | Oui. `MOVEMENT_SPECIALTY_MAX = 3`. `validateMovement` refuse une liste plus longue (`OUT_OF_RANGE`, `movement.specialtyIds`). |
| Données existantes au-delà de 3 : rien n'est tronqué | Oui, voir plus bas. |
| Feuilles Matériel et Zones inchangées | Oui : l'option est absente de leurs sources. |
| Fiche ouverte depuis la Composition (`ExerciseSheet`) : spécialités saisies d'un mouvement personnel, libellés des 18, même source | Oui. Elles sont lues par `listMovementSpecialties`, la source de la fiche du Catalogue et des filtres. L'ordre et le dédoublonnage passent par `movementSpecialtyIds`, les libellés par `specialtyLabel`. La lecture se fait **avec celle du matériel**, en une seule mise à jour. |
| Mouvement importé : affichage actuel | Oui, inchangé : libellés de la fiche importée, rattachés aux 18 par `specialtyDisplayLabels`. |
| Ligne masquée sans spécialité, là où la fiche est en consultation | Oui, dans `ActivityEditorForm`, la fiche commune : en consultation, la ligne et son séparateur sont retirés quand il n'y a aucune spécialité. |
| Autres chemins d'accès | Vérifiés, voir plus bas. |

### Données déjà au-delà de trois

C'était possible depuis `d7332036b`. Le comportement est le suivant :

- **Lecture** : la lecture d'un mouvement (`SqliteMovementRepository`, contrôle du contrat à la relecture) tolère ce seul écart (`isStoredSpecialtyExcess`). Le mouvement se lit avec toutes ses spécialités, et la fiche les affiche toutes.
- **Feuille** : toutes ces spécialités sont cochées, les autres sont grisées et la ligne grise est affichée. Elles se décochent. Le grisé reste tant qu'il en reste trois ou plus.
- **Enregistrement** : la règle du domaine s'applique. Avec plus de trois spécialités, le mouvement est refusé (`INVALID`, et ✓ de la fiche inactif, par la validation existante). C'est vrai **même si seul un autre champ a changé**. Pour enregistrer, il faut d'abord ramener les spécialités à trois. Voir « À clarifier ».

### Autres chemins d'accès à la fiche

Seuls deux composants passent `movementPresentation` à la fiche commune :

- **`MovementScreen`** (route `movement`) : catalogue des Mouvements, catalogue de sélection d'une Séance, création, variantes. Il affichait déjà les spécialités saisies (`draft.specialtyIds`), par le même chargement. Seul changement : en consultation, la ligne est masquée quand elle est vide.
- **`ExerciseSheet`** (route `exercise-sheet`) : fiche ouverte depuis la Composition. C'est ici que la ligne restait vide. Elle est corrigée.

**En modification d'un mouvement personnel**, et en création, la ligne reste visible avec « Facultatif ». Sinon, on ne pourrait plus la saisir.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - feuilles Zones et Matériel (aucune option `maxSelected`) ;
  - pastilles des Zones et du Matériel : `disabled` n'est pas passé hors limite, l'état accessible reste `{ checked }` ;
  - ordre des lignes de la carte Classification ;
  - ligne Spécialité en modification et en création ;
  - affichage des spécialités d'un mouvement importé ;
  - chargement de `MovementScreen` ;
  - Famille gestuelle et Matériel ;
  - `SessionFilterSheet` et Journal ;
  - React Compiler : mêmes fonctions compilées ou sautées que sur la base, pour les 6 fichiers vérifiés.
- **CHANGE** :
  - règle du domaine (trois au plus) et tolérance à la lecture ;
  - feuille Spécialité (grisé, ligne grise) ;
  - ligne Spécialité masquée en consultation quand elle est vide ;
  - `ExerciseSheet` : lecture des spécialités saisies, et attente des lectures de classification avant d'afficher la fiche.
- **FORBIDDEN** (respecté) :
  - aucun nouveau composant de pastille ni de feuille ;
  - aucune fusion, aucun push ;
  - aucune modification de `SessionFilterSheet` ni du Journal ;
  - aucune écriture dans l'intégration.

## Analyse historique (commits concernés)

- `d7332036b` (fusionné par `fdf1f957d`) : saisie manuelle des spécialités, sans limite de nombre. Ses deux « À clarifier » sont tranchés ici. Ce n'est pas une régression : la limite n'avait pas été décidée.
- `013f6f21e` : patron du matériel. `ExerciseSheet` lit le matériel propre à part. La même lecture porte maintenant aussi les spécialités.
- `ba9d66cfd` (D-722) : DSF filtres § 5, « Un mouvement ne porte que ses une à trois spécialités principales ».

Rien n'est attribué à une optimisation : c'est une mise en conformité.

## Constats

- Le grisé utilise l'état désactivé des puces à 0 des filtres (`FilterChip`, opacité 0,4). La pastille des feuilles (`BodyZoneSelector`) n'avait pas d'état désactivé : il est ajouté en option, avec la même valeur.
- **Affichage en un temps** (`.claude/rules/affichage-en-un-temps.md`) : masquer une ligne vide aurait fait apparaître la ligne Spécialité après coup, une fois la fiche importée ou les spécialités saisies lues. `ExerciseSheet` attend donc la fiche importée et la lecture matériel + spécialités avant de rendre son contenu, comme il attendait déjà les niveaux (`levelPending`).
  - Une lecture en échec ne bloque pas la fiche (règle 6) : la fiche s'affiche sans ces valeurs.
  - Effet de bord : le Matériel propre de cette fiche s'affiche lui aussi en un temps.
  - **Conflit possible** avec la branche parallèle `fix/affichage-en-un-temps-lot1` si elle reprend `ExerciseSheet`. Elle ne touchait pas ce fichier au moment du contrôle : `ExerciseSheet` n'apparaît pas dans son état de travail.
- Le libellé « 3 spécialités au plus » est fixe (texte de Hermann). La limite elle-même vient de `MOVEMENT_SPECIALTY_MAX`.

## Classe et documentation

**Classe A** (conformité). Aucune modification de spécification, aucun patch.

- Règle appliquée : DSF filtres § 5 / D-722, « Un mouvement ne porte que ses une à trois spécialités principales ».
- Décisions citées : les deux décisions de Hermann du 27/12/2026 ci-dessus.

Le patch préparé par SPECIALITES-MOUVEMENTS-PERSONNELS dit « aucune limite de nombre (À clarifier) » (DSF § 5, registre D-724). Cette mention devient fausse. Ce n'est pas un nouveau patch : il faudra l'ajuster au moment de son application, en remplaçant « aucune limite » par « trois au plus » et en retirant le point « À clarifier ».

## Tests et résultats

- `npx jest --maxWorkers=2`, suites ciblées :
  - `src/domain/activities` ;
  - `src/features/reference-data` ;
  - `BodyZoneSelector` ;
  - `MovementScreen*` et `ActivityEditorForm` ;
  - `ExerciseSheet*` ;
  - `SqliteMovementRepository*`, `migration080.specialites`, `specialitesTroisAuPlus` ;
  - Composition : `CompositionMovementFlow`, `CompositionSaveFlow`, `CompositionScreen` (`.test`, `b1b`, `d608`, `recette1`, `recette2lot3`) ;
  - `ExerciseEditingPaths`.

  Résultat : 64 suites, 1909 tests verts, 4 sautés. Une seule suite reste rouge : `legacyModeConfinement` (« aucun module de production ne teste une Cible par null »). Elle met en cause `src/shared/ui/RevealScrollView.tsx`, fichier non touché : l'échec existe déjà sur la base.
- Premier passage : 12 échecs. La pastille recevait `disabled={false}` hors limite, ce qui ajoutait `disabled: false` à son état accessible. C'est corrigé : la propriété n'est passée que lorsque la pastille est grisée. Les suites ont été relancées et sont vertes.
- **Tests ajoutés** :
  - `src/features/reference-data/__tests__/SpecialtyPickerModal.limite.test.tsx` :
    - grisage à trois, avec la ligne « 3 spécialités au plus » ;
    - décocher libère les autres ;
    - données existantes à cinq : aucune troncature, grisé tant qu'il en reste trois ou plus, ✓ applique la liste restante ;
  - `src/infrastructure/database/__tests__/specialitesTroisAuPlus.test.ts` :
    - domaine : trois acceptées, quatre refusées ;
    - écriture de quatre refusée, rien n'est écrit ;
    - cinq déjà en base : relues toutes, par `findById` et `search` ; quatre refusées à l'enregistrement, trois acceptées ;
  - `src/features/sessions/__tests__/ExerciseSheet.specialites2712.test.tsx` :
    - mouvement personnel : « Musculation, Yoga » ;
    - sans spécialité : ligne masquée ;
    - mouvement importé : « Hyrox, Inconnue », comme avant ;
    - **affichage en un temps** (`displayInOneStep`, lecture des spécialités retenue) : ligne Spécialité et « Cyclisme » présentes dès le premier rendu. Le test est **rouge sans l'attente** : le premier rendu n'a pas la ligne. Il est vert avec.
- **Test modifié** : `ExerciseSheet.test.tsx`. La ligne Spécialité vide est maintenant absente. La décision est citée et l'ancienne attente annotée « remplacé ».
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les 14 fichiers modifiés et créés : 0 erreur, 0 avertissement.
- `rc.js` sur `BodyZonePickerModal`, `SpecialtyPickerModal`, `BodyZoneSelector`, `ExerciseSheet` et `ActivityEditorForm` : mêmes fonctions compilées ou sautées que sur `fdf1f957d`.
- Aucun navigateur ni test visuel.

## À clarifier

1. **Mouvement enregistré avec plus de trois spécialités** (données d'avant la limite). La règle du domaine refuse de le réenregistrer tant que ses spécialités ne sont pas ramenées à trois, **même pour un autre changement** : ✓ inactif, sans message dans la fiche. Rien n'est tronqué.
   - Faut-il plutôt tolérer l'enregistrement tant qu'on n'ajoute pas de spécialité ?
   - Ou afficher un message dans la fiche ?

   Les données concernées sont des données de recette du 27/12.

## Vérifications sur iPhone

- Feuille Spécialité :
  - gris des pastilles à la limite, dans les 4 familles ;
  - ligne grise « 3 spécialités au plus » : emplacement au-dessus de « 3 sélectionnées », fondu à l'apparition ;
  - libération au décochage.
- Fiche ouverte depuis la Composition :
  - mouvement personnel avec spécialités : ligne affichée, libellés ;
  - sans spécialité : ligne absente, sans espace vide ni double séparateur ;
  - mouvement importé inchangé ;
  - fiche affichée en une fois.
- Fiche du Catalogue en consultation : ligne absente sans spécialité. En modification : ligne visible, « Facultatif ».

## Fichiers modifiés

- **Code** :
  - `src/domain/activities/Movement.ts` ;
  - `src/infrastructure/database/repositories/SqliteMovementRepository.ts` ;
  - `src/features/reference-data/ReferentialPickerSource.ts`, `BodyZonePickerModal.tsx`, `SpecialtyPickerModal.tsx` ;
  - `src/features/sessions/BodyZoneSelector.tsx`, `ExerciseSheet.tsx` ;
  - `src/features/activities/ActivityEditorForm.tsx` ;
  - `src/shared/i18n/resources/fr.ts`, `enCore.ts`.
- **Tests** :
  - `SpecialtyPickerModal.limite.test.tsx`, `specialitesTroisAuPlus.test.ts` et `ExerciseSheet.specialites2712.test.tsx` (nouveaux) ;
  - `ExerciseSheet.test.tsx`.
- Ce rapport.

## Commit final et état Git

Commit unique sur `fix/specialites-limite-composition`, communiqué dans le compte rendu. Aucun push, aucune fusion.
