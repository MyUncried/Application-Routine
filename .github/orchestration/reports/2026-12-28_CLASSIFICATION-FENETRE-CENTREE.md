# 2026-12-28 — CLASSIFICATION-FENETRE-CENTREE

## Objectif

Décision de Hermann du 28/12/2026. Question posée : « Fiche mouvement : les fenêtres Zones, Matériel et Spécialité montent toujours du bas, avec ✕ et ✓. Faut-il plutôt le cadre de la fenêtre de filtre, ancrée à la ligne et validée par un appui à l'extérieur ? » Réponse : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de l'écran avec voile grisé ».

## Branche et commit de départ

- Branche : `fix/classification-fenetre-centree` (worktree `C:\Dev\KODJO-CLASSIF`).
- Départ : `origin/integration/fortime-programmes-20261211` à `f651d3b57`.

## Périmètre demandé et traité

Demandé : toutes les fenêtres ouvertes depuis la carte Classification de la fiche mouvement, présentées dans une fenêtre centrée, en fondu, sur un voile grisé. Contrôles inchangés. Feuille Zones de l'éditeur d'un Exercice inchangée.

Fenêtres recensées depuis la carte Classification (`ActivityEditorForm`, présentation de la fiche de mouvement) :

| Ligne | Création | Modification | Consultation | Fenêtre | Traitement |
|---|---|---|---|---|---|
| Catégorie | oui | oui | non (lecture) | `CategoryPickerModal` (tenue par `MovementScreen`) ; toucher = choisit et ferme, ✕ seul | centrée |
| Zones corporelles | oui | oui | non | `BodyZonePickerModal` `filterLayout` (tenue par `ActivityEditorForm`) ; ✕ / ✓ | centrée |
| Matériel | oui | oui | non | `EquipmentPickerModal` (tenue par `MovementScreen`) ; ✕ / ✓ | centrée |
| Spécialité | oui (mouvement personnel) | oui (mouvement personnel) | non ; mouvement importé : lecture seule | `SpecialtyPickerModal` ; ✕ / ✓, limite de 3 | centrée |
| Familles gestuelles | — | — | — | aucune fenêtre (ligne grisée) | sans objet |
| Niveau | menu natif iOS ancré à la ligne (`MovementLevelMenu`) | lecture seule | lecture seule | menu natif iOS (UIMenu) ; hors iOS : `MovementLevelPanel` | **non traité** : primitive native (voir 🔵) |

Catégorie est un sélecteur à choix unique (toucher = choisit et ferme). Ce n'est pas un menu ancré : la décision (« toutes ») lui est appliquée.

La fiche ouverte depuis la Composition (`ExerciseSheet`) passe aussi par `presentation`, mais son contenu est verrouillé : aucune fenêtre ne s'y ouvre.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : contenu des fenêtres (groupes et puces du filtre, 27/12), titre, ✕, ✓, choix de la catégorie au toucher, création, appui long (Modifier / Supprimer), limite de 3 spécialités et sa ligne grise, zone retirée affectée (Q53), retour du focus VoiceOver après fermeture (`useReferenceSheet`), affichage en un temps (fenêtre montrée une fois la liste lue) ; feuilles Catégorie et Zones de l'éditeur d'un Exercice (`ExerciseScreen` / `ActivityEditorForm` sans présentation) ; menu Niveau natif.
- **CHANGE** : contenant des quatre fenêtres de la fiche de mouvement. La feuille montée du bas (`RaisedSheet`) devient une fenêtre centrée en fondu (`CenteredDialog`).
- **FORBIDDEN** : `FadeOnKeyChange`, `listContentKey`, listes des catalogues et de la planification, `RoutineFilterSheet` (agents parallèles) ; remplacement du menu natif Niveau ; validation par appui sur le voile (non inventée).

Preuve PRESERVE :
- les suites existantes `BodyZonePickerModal`, `CategoryPickerModal`, `ReferentialPickerModal.filtre`, `SpecialtyPickerModal.limite`, `ReferentialAccessibility.story46`, `EditorAccessibility.story46` et `ExerciseScreen` passent sans modification ;
- les tests de la feuille d'exercice (`-panel` arrondi en haut, voile `overlayScrim`) restent verts ;
- le nouveau test « Éditeur d'Exercice (sans `centered`) » le vérifie aussi.

## Réalisation

- **`src/shared/ui/CenteredDialog.tsx`** (nouveau). Aucun conteneur centré générique n'existait : `MovementSaveDialog`, `ExecutionDialog` et `OccurrenceDeleteDialog` sont des alertes au contenu figé. Le nouveau conteneur :
  - est un `Modal` transparent, avec un voile `VEIL_COLOR` (noir 27 %, celui des panneaux de filtre) sur tout l'écran ;
  - affiche une fenêtre centrée, aux marges `layout.screenGutter` ;
  - reprend le cadre de la fenêtre de filtre : coins 16, liseré 1 `cardsBorder`, ombre `MENU_SHADOW` (exportée sous le nom `FILTER_WINDOW_SHADOW`), fond blanc ;
  - fait apparaître et disparaître voile et fenêtre ensemble en fondu `MOTION_FADE_MS`, sans glissement, et respecte « Réduire les animations » ;
  - montre la fenêtre une fois le contenu prêt, avec un repli à 600 ms ;
  - limite la hauteur à l'écran moins les zones sûres (ou le clavier, s'il est plus haut) et les marges ; au-delà, la `ScrollView` du contenu défile (défilement iOS standard) ;
  - utilise un `KeyboardAvoidingView` en `padding` (iOS) pour que la fenêtre reste au-dessus du clavier ;
  - est modale pour VoiceOver (`accessibilityViewIsModal`) et masquée pendant le fondu de sortie ;
  - ne fait rien à l'appui sur le voile.
- **`FittedPickerSheet`** : nouvelle prop `centered`, qui rend `CenteredDialog` avec la même place réservée au menu d'appui long. Sans `centered`, rien ne change.
- **`BodyZonePickerModal` / `ReferentialPickerModal`** (et donc Matériel et Spécialité) et **`CategoryPickerModal`** : prop `centered`, transmise à `FittedPickerSheet`.
- **Appelants** :
  - `MovementScreen` passe `centered` à Catégorie, Matériel et Spécialité ;
  - `ActivityEditorForm` passe `centered={presentation !== null}` aux Zones ;
  - `ExerciseScreen` est inchangé.
- **`CatalogueDimensionFilters`** : seul ajout, l'export de `FILTER_WINDOW_SHADOW` et `FILTER_WINDOW_BORDER` (alias des constantes existantes).
- **Appui sur le voile** : la fermeture se faisait déjà par les boutons seulement (`FittedPickerSheet` : « Fermeture par ses boutons seulement »). L'appui sur le voile ne fait donc toujours rien. Aucune validation n'a été ajoutée.

## Analyse historique

- `8a5befaf0` (06/11) : feuilles natives `formSheet` (x-dedans).
- `94e129772` (23/12) : feuilles à la hauteur du contenu.
- `a3d8e9a60` (24/12) : couche transparente, feuille montée du bas, voile en fondu (`FittedPickerSheet` / `RaisedSheet`).
- `011e558b9` (27/12) : contenu des feuilles au format du filtre.

Le présent commit ne change que le contenant, et seulement pour la fiche de mouvement. Ce n'est pas un défaut ni une régression : c'est une évolution décidée, sans attribution à rechercher.

## Classe documentaire

**B — Évolution validée** (décision explicite du 28/12).
- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md` :
  - nouvelle section « Fenêtres de la Classification au centre de l'écran — 28/12/2026 » ;
  - annotations datées sur la règle du 24/12 (« Ces deux feuilles se posent sur la fiche… ») et sur la section des sélecteurs du 27/12 (« Cadre… »).
- Registre (ch. 07, branche `origin/docs/programmes-paliers-reconciliation-20261210` seulement) :
  - patch préparé, non appliqué : `_bmad-output/CLASSIFICATION-FENETRE-CENTREE/integration-documentaire-registre.patch` ;
  - vérifié sur un index temporaire (`read-tree` de la branche docs, puis `apply --cached` du patch du 27/12, puis `apply --cached --check` du nouveau) : OK ;
  - il s'applique **après** le patch du 27/12 (`_bmad-output/FICHE-MOUVEMENT-SELECTEURS-FILTRE/…`).
  - Le dépôt est en `core.autocrlf=true`. Les patchs extraits en CRLF dans le worktree ne s'appliquent pas tels quels : il faut les lire depuis le blob (`git show <commit>:<patch> | git apply …`) ou retirer les `\r`. Cela vaut aussi pour le patch du 27/12.

## Tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | OK |
| `npx eslint` (9 fichiers touchés) | 0 erreur ; 1 avertissement déjà présent (`takeMovementHandedToFreeExercise` inutilisé, test b2) |
| `node rc.js` (React Compiler) sur `CenteredDialog`, `FittedPickerSheet`, `BodyZonePickerModal`, `CategoryPickerModal`, `MovementScreen`, `ActivityEditorForm` | `CenteredDialog` et `FittedPickerSheet` compilés ; les autres gardent les mêmes « skip » que sur la base `f651d3b57` (comparaison faite) |
| `npx jest --maxWorkers=2 src/features/reference-data src/features/activities/__tests__/MovementScreen src/features/activities/__tests__/ActivityEditorForm.test.tsx src/features/activities/__tests__/EditorAccessibility.story46.test.tsx` | 17 suites, 320 tests, tous verts |
| `npx jest --maxWorkers=2 src/features/sessions/__tests__/ExerciseScreen.test.tsx src/shared/ui/__tests__/DimensionPanelLayer.test.tsx` | 2 suites, 63 tests, tous verts |

Tests ajoutés :

1. `src/features/reference-data/__tests__/ReferentialPickerModal.centre.test.tsx` (16 tests).
   - Pour Catégorie, Zones, Matériel et Spécialité :
     - fenêtre centrée (pas de `-panel`, cadre du filtre, `maxHeight`, centrage et marges) ;
     - voile `VEIL_COLOR` plein écran ;
     - fenêtre modale VoiceOver ;
     - fondu d'entrée et de sortie à `MOTION_FADE_MS`, sans aucune autre durée, puis démontage.
   - ✕ annule sans valider ; ✓ valide (Matériel, Zones, Spécialité).
   - Appui long conservé, avec la place du menu réservée.
   - Limite de 3 et ligne grise conservées.
   - Catégorie : un toucher choisit.
   - Feuilles de l'éditeur d'Exercice inchangées.
2. `MovementScreen.b2.integration` : depuis la fiche en création, les quatre lignes ouvrent une fenêtre centrée, qui se referme par ✕.

Jest ne prouve pas le rendu sur iPhone.

## À vérifier sur iPhone

- Fondu simultané du voile et de la fenêtre, à l'ouverture comme à la fermeture, sans glissement.
- Fenêtre centrée, aux marges latérales.
- Ombre visible : l'ombre est portée par le cadre extérieur, la fenêtre intérieure rogne son contenu.
- Liste longue (Matériel, Spécialité) : défilement avec élan et rebond, fenêtre jamais plus haute que l'écran.
- Création d'une zone ou d'un matériel : clavier ouvert, la fenêtre remonte au-dessus de lui et le champ reste visible.
- Appui long : menu Modifier / Supprimer dans la fenêtre.
- VoiceOver : focus enfermé dans la fenêtre, puis rendu à la ligne après fermeture.
- Éditeur d'un Exercice : feuilles Catégorie et Zones toujours montées du bas.

## Non traité / hors périmètre

- **Niveau** : menu natif iOS (UIMenu, `MovementLevelMenu`). Le remplacer par une fenêtre centrée enfreindrait la règle des primitives natives (`NATIVE_PRIMITIVE_EXCEPTION_REQUIRED`). Signalé en 🔵.
- **Android** : `centered` s'applique aussi à Android (même `Modal` transparent). Le clavier Android n'est pas réservé, car `useKeyboardHeight` n'écoute que les événements « Will ». Non vérifié.

## Fichiers modifiés

- `src/shared/ui/CenteredDialog.tsx` (nouveau)
- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/reference-data/FittedPickerSheet.tsx`
- `src/features/reference-data/BodyZonePickerModal.tsx`
- `src/features/reference-data/CategoryPickerModal.tsx`
- `src/features/activities/MovementScreen.tsx`
- `src/features/activities/ActivityEditorForm.tsx`
- `src/features/reference-data/__tests__/ReferentialPickerModal.centre.test.tsx` (nouveau)
- `src/features/activities/__tests__/MovementScreen.b2.integration.test.tsx`
- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`
- `_bmad-output/CLASSIFICATION-FENETRE-CENTREE/integration-documentaire-registre.patch` (nouveau)
- ce rapport

## Commit final et état Git

Commit unique sur `fix/classification-fenetre-centree` (hash donné dans la réponse de livraison). Rien n'est poussé ni fusionné. Worktree propre après commit.
