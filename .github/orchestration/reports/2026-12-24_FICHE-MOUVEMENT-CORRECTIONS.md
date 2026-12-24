# FICHE-MOUVEMENT-CORRECTIONS-20261224

## Objectif

Corriger la fiche Mouvement, la création d'un mouvement et le choix de la catégorie et des zones, d'après la recette de Hermann du 24/12/2026 (deux vidéos, une capture).

- Branche : `claude/zealous-feynman-kv9ge9`. Commit de départ : `20ba03526`.
- Classe du contrôle code / documentation : **B** (demande explicite).

## Périmètre demandé

> - l'ancien titre réapparaît lorsqu'on déplace le contenu vers le haut
> - une zone blanche apparaît au moment du rebond
> - les pastilles des catégories et des zones corporelles apparaissent en mode puzzle avec la modale
> - catégorie : retirer la coche en haut à droite, appuyer sur une catégorie doit fermer la modale (l'appui long permet toujours de modifier la pastille)
> - à l'ouverture des modales de catégorie et de zone corporelle, la modale de la fiche de mouvement ne doit pas se fermer.
> - nouveau mouvement : supprimer le titre Nouveau mouvement, la taille du gabarit pour le média n'est pas le même et ne prend pas la même place que la fiche lorsqu'elle est créée. Quand on écrit le nom du mouvement, il faudrait que la taille, la grasse et la couleur devienne celle de la cible pendant qu'on écrit. Retirer le bouton "Créer le mouvement" tant que toutes les informations obligatoires ne sont pas renseignées. Que sont titre soit simplement "Enregistrer"

Périmètre traité : tous ces points.

## Constats et modifications

| Constat | Correction |
|---|---|
| Le titre était rendu avec la barre pleine | Titre jamais visible, encore lu par VoiceOver |
| Le fond de la page se découvrait au-dessus de la photo pendant le rebond | Photo étirée ; sans photo, fond de la zone média prolongé |
| La feuille prenait sa hauteur pendant sa montée, au fil de l'arrivée des pastilles | Liste lue d'abord, puis montée (secours : 600 ms) |
| iOS abaisse la feuille ouverte dessous à la hauteur de la nouvelle feuille native | Couche transparente posée sur l'écran (`FittedPickerSheet`), la fiche ne change pas |
| Catégorie marquée puis confirmée par ✓ | Le toucher choisit et ferme ; appui long inchangé |
| Création : cadre de 172 dans la page, en-tête séparé | Même photo, même place et même panneau que la fiche en modification |
| Nom en création dans un style de champ | Style du nom de la fiche dès le premier caractère |
| « Créer le mouvement » désactivé | « Enregistrer », absent tant que nom, catégorie et zone manquent ou que le nom est pris |

**Exception à la primitive native.** Les feuilles Catégorie et Zones n'utilisent plus la feuille SwiftUI sur iOS : son effet sur la feuille du dessous contredit la demande explicite « la modale de la fiche de mouvement ne doit pas se fermer ». Android inchangé.

Conséquence du retrait de la coche : une catégorie créée avec ↑ rejoint la liste ; un toucher la choisit.

## Preuves et tests

- Suite complète (12 parties, 705 fichiers) : 8 862 tests réussis, 2 échecs, 49 ignorés. Les 2 échecs :
  - `EditorAccessibility.story46.test.tsx`, « AC9 — Zones » : cherchait encore la feuille SwiftUI. Test adapté, fichier relancé seul : 8 réussis sur 8. La suite complète n'a pas été relancée après cette retouche, qui ne touche que ce fichier de test.
  - `ExecutionParametersSheet.test.tsx`, « PRE4-3.8/AC7 — texte agrandi » : échec volontairement conservé (voir plus bas).
- `tsc` : aucune erreur. ESLint : aucune erreur dans les fichiers modifiés.
- Tests ajoutés dans `MovementScreen.b2.integration.test.tsx` : photo et place identiques en création et en modification, fond prolongé pour le rebond ; style du nom pendant la saisie ; apparition d'« Enregistrer ».
- Tests existants adaptés à la décision du 24/12/2026 : coche de la catégorie, feuille des deux choix, titre transparent, bouton absent au lieu de désactivé.

Aucun navigateur ni contrôle visuel automatique. Ces tests ne valident pas le rendu sur iPhone.

## Hypothèses non démontrées

- La cause « iOS abaisse la feuille du dessous » est déduite des vidéos et du code, pas mesurée sur appareil.
- Fluidité de la montée des feuilles et du rebond.

## Non corrigé ou hors périmètre

- Libellé « Créer un exercice » de la création ouverte depuis une Séance (décision du 06/11/2026) : conservé.
- `ExecutionParametersSheet.test.tsx`, « PRE4-3.8/AC7 — texte agrandi » : échec volontairement conservé, arbitrage de Hermann attendu.
- ESLint : une erreur antérieure dans `CompositionScreen.arbitrages0312.test.tsx`, hors des lignes modifiées.

## À vérifier sur iPhone

1. La fiche ne bouge plus à l'ouverture de Catégorie et de Zones ; les pastilles sont en place pendant la montée.
2. Rebond vers le bas, avec et sans photo ; aucun titre quand le contenu monte.
3. Création : photo à la même place qu'après l'enregistrement ; nom pendant la saisie ; apparition d'« Enregistrer ».
4. Clavier ouvert dans la création d'une catégorie ou d'une zone ; VoiceOver sur ces feuilles.

## Documents mis à jour

Registre des décisions (07 : D-343, D-350, entrée du 24/12/2026), processus (10), contrats d'écran (13), `docs/PRODUCT.md`, `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`.

## Fichiers modifiés

- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`
- `docs/PRODUCT.md`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`
- `src/features/activities/ActivityEditorForm.tsx`
- `src/features/activities/ActivityMediaList.tsx`
- `src/features/activities/MovementScreen.tsx`
- `src/features/activities/MovementSheetCards.tsx`
- `src/features/activities/__tests__/EditorAccessibility.story46.test.tsx`
- `src/features/activities/__tests__/MovementScreen.b2.integration.test.tsx`
- `src/features/reference-data/BodyZonePickerModal.tsx`
- `src/features/reference-data/CategoryPickerModal.tsx`
- `src/features/reference-data/FittedPickerSheet.tsx`
- `src/features/reference-data/__tests__/BodyZonePickerModal.test.tsx`
- `src/features/reference-data/__tests__/CategoryPickerModal.test.tsx`
- `src/features/reference-data/__tests__/ReferentialAccessibility.story46.test.tsx`
- `src/features/sessions/ExerciseScreen.tsx`
- `src/features/sessions/ExerciseSheet.tsx`
- `src/features/sessions/__tests__/CompositionExerciseFlow.integration.test.tsx`
- `src/features/sessions/__tests__/CompositionMovementFlow.integration.test.tsx`
- `src/features/sessions/__tests__/CompositionSaveFlow.integration.test.tsx`
- `src/features/sessions/__tests__/ExerciseEditingPaths.integration.test.tsx`
- `src/features/sessions/__tests__/ExerciseScreen.r5.integration.test.tsx`
- `src/features/sessions/__tests__/ExerciseScreen.test.tsx`
- `src/features/sessions/__tests__/movementPhaseDurations.a2b.integration.test.tsx`
- `src/shared/i18n/resources/enExecutionParameters.ts`
- `src/shared/i18n/resources/enScreensMovement.ts`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/frExecutionParameters.ts`
- `.github/orchestration/reports/2026-12-24_FICHE-MOUVEMENT-CORRECTIONS.md`

## Commit final et état Git

Code et documents : `a3d8e9a60`. Dernier test adapté et rapport : commit documentaire suivant (son hash est communiqué dans la réponse et visible par `git log -- <ce fichier>`). Branche poussée, arbre de travail propre après le push. Aucune fusion effectuée.

---

# Seconde recette du 24/12/2026

Départ : `129db1e5d`, même branche. Classe **B**. Vidéo fournie : `ScreenRecording_12-24-2026_02-11-19_1.mp4` (4,9 s).

> - l'ancien titre ne réapparaît plus mais une zone blanche apparaît toujours lorsqu'on déplace le contenu vers le haut
> - nouveau mouvement : la hauteur du gabarit "Ajouter un média" est plus petite que celle qui est prise lorsque le média est chargé. Quand on écrit le nom du mouvement,
> - Phases du mouvement : il manque le numéro de le phase avant le libellé

| Constat | Correction |
|---|---|
| La vidéo montre une barre blanche et son filet en haut, dès que la photo est presque recouverte : la barre de l'ancien titre, dont la première correction n'avait retiré que le texte | Plus de barre ; le contenu passe sous les boutons, toujours ombrés. Aussi pour la fiche ouverte depuis une Séance |
| Gabarit de 212, média de 329 (pour 402 de large) | Même hauteur, en création et en modification |
| Phases sans numéro (décision du 23/12/2026) | Pastille numérotée des étapes, en consultation, modification et création |

Non traité : la phrase « Quand on écrit le nom du mouvement, » est incomplète ; précision demandée à Hermann.

Tests : suite complète (12 parties, 705 fichiers) : 8 864 réussis, 49 ignorés, 1 échec, celui volontairement conservé (« texte agrandi »). `tsc` et ESLint sans erreur. Test ajouté pour les numéros des phases ; tests du titre, du gabarit et de l'ombre adaptés.

À vérifier sur iPhone : contenu monté sans zone blanche, lisibilité sous les boutons ; gabarit puis média ajouté sans changement de hauteur ; numéros des phases en consultation et en saisie, clavier ouvert.

Fichiers : `ActivityEditorForm.tsx`, `MovementScreen.tsx`, `MovementSheetCards.tsx`, `MovementPhasesEditor.tsx`, `DescriptionSteps.tsx`, `ExerciseSheet.tsx`, `MovementScreen.b2.integration.test.tsx`, DSF Mouvements, registre des décisions, ce rapport.

Commit : celui qui contient cette section. Branche poussée, arbre propre après le push, aucune fusion effectuée.

---

# Geste de fermeture (24/12/2026)

Départ : `9f0bf361c`. Demande : « quand on déplace la modale vers le bas à partir de la zone de la photo, la modale doit se fermer vers le bas. » Classe **B**.

- Constat : les fiches de mouvement sont des modales natives iOS dont le geste de fermeture était désactivé (`gestureEnabled: false`).
- Modification : geste natif activé pour `/movement`, `movement-sheet` et `exercise-sheet`. Un brouillon modifié passe par la garde existante (`usePreventRemove`), donc par la confirmation d'abandon : chemin lu dans le code de `react-native-screens` et d'expo-router, non essayé sur appareil.
- Exception : fiche d'un mouvement choisi posée sur une création, geste inactif (il fermerait aussi la création).
- Effet associé, non demandé : le geste natif agit aussi depuis le reste de la fiche quand elle est en haut de sa course.
- Tests : suite complète (705 fichiers) : 8 864 réussis, 49 ignorés, 1 échec, celui volontairement conservé. Ensuite, contrôle de l'exception ajouté dans `MovementScreen.b2`, fichier relancé seul : 63 réussis sur 63. `tsc` et ESLint sans erreur. Le geste lui-même n'est pas testable sans iPhone.
- À vérifier sur iPhone : fermeture depuis la photo, avec et sans média, à une ou plusieurs photos ; confirmation avec une modification en cours ; défilement normal de la fiche inchangé.
- Fichiers : `app/_layout.tsx`, `app/(creation)/_layout.tsx`, `app/movement.tsx`, `movementRoutePresentation.ts`, `MovementScreen.tsx`, tests `rootLayoutGesture`, `creationLayout`, `MovementScreen.b2`, DSF Mouvements, registre, ce rapport.
- Commit : celui qui contient cette section ; branche poussée, arbre propre après le push, aucune fusion.
