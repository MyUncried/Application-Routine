# 2026-12-28 — CLASSIFICATION-VOILE-VALIDE

## Objectif

Fenêtres de classification centrées de la fiche de mouvement : un appui sur le voile valide.

Question posée à Hermann le 28/12/2026 : « Dans les fenêtres de classification centrées, un appui sur le voile ne fait rien. Faut-il qu'il ferme la fenêtre sans enregistrer, comme ✕ ? »

Réponse : « non un appui sur le voile valide »

## Branche et commit de départ

- Branche : `fix/classification-voile-valide` (worktree `C:\Dev\KODJO-VOILEOK`).
- Départ : `origin/integration/fortime-programmes-20261211` = `9d59edbce`.

## Périmètre demandé / traité

| Demandé | Traité |
| --- | --- |
| `CenteredDialog` : prop `onPressVeil`, voile touchable seulement si elle est fournie ; commentaire avec citation et annotation de remplacement | Fait |
| Prop transmise par `FittedPickerSheet` jusqu'aux sélecteurs centrés ; appui sur le voile = ✓ (même fonction, même fermeture en fondu) | Fait : `FittedPickerSheet.onPressVeil` → `CenteredDialog`. `ReferentialPickerModal` (Zones, Matériel, Spécialité) passe `handleConfirm`, la fonction de ✓ |
| Catégorie (pas de ✓) : le voile ferme en gardant la catégorie | Fait : `onClose`, la fonction de ✕ ; rien n'est en attente, la catégorie choisie reste en place |
| Menu d'appui long, confirmation, champ de création ouvert | Voir « Choix » ci-dessous |
| Éditeur d'un exercice (feuilles non centrées) inchangé | Inchangé : `RaisedSheet` et la feuille Android ignorent `onPressVeil` |

### Choix pendant un menu, une confirmation ou un formulaire

- **Menu d'appui long (Modifier / Supprimer) ou confirmation de suppression ouverts** : leur calque (`ReferenceValueDialog`, `inFittedSheet`, en position absolue sur toute la fenêtre) recouvre l'en-tête, donc ✓ (ou ✕ pour la Catégorie) n'est pas accessible. Le sélecteur ne passe pas `onPressVeil` : l'appui sur le voile ne fait rien. Une fois le menu refermé, le voile valide de nouveau.
- **Formulaire de création ou de modification ouvert** : ✓ reste visible et actif. Il enregistre la sélection, mais pas le nom en cours de saisie : ↑ crée, « Enregistrer » renomme. L'appui sur le voile fait comme ✓ : la sélection est enregistrée, la fenêtre se ferme, et le nom en cours n'est ni créé ni renommé. ✓ n'enregistrerait pas ce nom, donc le voile ne le fait pas non plus.
- **Fondu de sortie** : le voile ne répond plus (`disabled={!visible}`), donc pas de second enregistrement.
- **VoiceOver** : la surface du voile est retirée de l'accessibilité, car la fenêtre est modale. ✓ reste le chemin accessible.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - couleur, opacité et fondu du voile, testID `…-veil` conservé ;
  - cadre, centrage, hauteur et clavier ;
  - contenu des fenêtres et contrôles ✕ / ✓, appui long, création, limite de trois spécialités ;
  - feuille montée du bas de l'Éditeur d'Exercice ;
  - Android sans `centered` ;
  - `RoutineFilterSheet.tsx`, non touché.
- **CHANGE** :
  - `CenteredDialog` : voile touchable si `onPressVeil` ;
  - `FittedPickerSheet` : relais de la prop ;
  - `ReferentialPickerModal` et `CategoryPickerModal` : la prop est fournie.
- **FORBIDDEN** : aucune modification des appelants (`MovementScreen`, `ActivityEditorForm`). Le comportement est lié à `centered`, déjà passé pour les quatre sélecteurs de la fiche.

## Analyse historique

- `011e558b9` (27/12) : sélecteurs de la fiche au format des fenêtres de filtre.
- `1597bce03` (28/12) : fenêtre centrée `CenteredDialog`, voile `pointerEvents="none"` (« L'appui sur le voile ne fait rien »). Cette mission remplace ce seul point.

## Classe et documentation

**Classe B** (évolution validée par la réponse de Hermann).

- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`, section « Fenêtres de la Classification au centre de l'écran — 28/12/2026 » :
  - l'ancienne phrase est annotée `[… — remplacé le 28/12/2026]` ;
  - une puce « Appui sur le voile » est ajoutée, avec la question et la réponse.
- `_bmad-output/CLASSIFICATION-FENETRE-CENTREE/integration-documentaire-registre.patch` : même annotation, et ajout d'une puce « Appui sur le voile ». En-tête de bloc `@@ -4324,3 +4324,14 @@`. **Préparé, non appliqué.**
- Vérification sur un index temporaire (patch lu sans `\r`) :
  - `read-tree 40685157a^`, la branche docs avant D-721 ;
  - `apply --cached` du patch du 27/12 (`FICHE-MOUVEMENT-SELECTEURS-FILTRE`) ;
  - `apply --cached --check` du patch mis à jour : **OK**.
- **Écart constaté** : sur la tête actuelle de `origin/docs/programmes-paliers-reconciliation-20261210` (`b33f0ae1b`, D-721 et D-722 ajoutées le 28/12 à la fin du registre), le patch du 27/12 échoue déjà, et celui du 28/12 aussi.
  - Les deux patchs n'ont du contexte qu'avant leurs lignes : `git apply` les ancre donc à la fin du fichier, qui a changé.
  - Ce défaut précède cette mission. Les deux patchs sont à régénérer contre la tête docs, avec contexte final, au moment de l'intégration. Je ne l'ai pas fait ici : le patch du 27/12 appartient à une autre mission.

## Tests

- `npx jest --maxWorkers=2 src/features/reference-data src/features/activities/__tests__/MovementScreen src/features/activities/__tests__/ActivityEditorForm.test.tsx` : 16 suites, 320 tests, **PASS**. Aucun des échecs connus de la base n'est dans ce périmètre.
- Nouveaux tests (`ReferentialPickerModal.centre.test.tsx`, bloc « un appui sur le voile valide ») :
  - Zones, Matériel, Spécialité : le voile transmet les mêmes valeurs que ✓ (appels comparés), la sélection avant la fermeture, puis ferme ;
  - fondu de sortie, puis second appui sans effet ;
  - Catégorie : le voile ferme, `onSelect` n'est pas appelé ;
  - menu d'appui long ouvert (Zones, Catégorie) : pas de surface touchable, aucune action ; menu refermé : le voile valide ;
  - champ de création ouvert avec un nom saisi : sélection transmise, `createEquipment` non appelé ;
  - Éditeur d'Exercice : pas de surface touchable, voile en `pointerEvents="none"`, aucune action.
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les 5 fichiers modifiés : aucun message.
- `rc.js` (React Compiler) :
  - `CenteredDialog`, `FittedPickerSheet` et `RaisedSheet` compilés ;
  - `BodyZonePickerModal` et `CategoryPickerModal` : mêmes « skip » que sur la base, une règle ESLint désactivée déjà présente.

## Hypothèses non démontrées / à vérifier sur iPhone

- Un appui sur le voile (hors de la fenêtre) valide et ferme en fondu. Un appui sur une zone vide de la fenêtre ne ferme pas.
- Clavier ouvert (création), un appui sur le voile au-dessus du clavier valide et ferme.
- Jest ne prouve pas le rendu sur iPhone.

## Cahier de recette

OK si, dans la fiche de mouvement, un appui sur le voile autour des fenêtres Zones, Matériel ou Spécialité enregistre la sélection comme ✓ et ferme (Catégorie : ferme sans changer la catégorie), sans effet tant qu'un menu Modifier / Supprimer est ouvert.

## Fichiers modifiés

- `src/shared/ui/CenteredDialog.tsx`
- `src/features/reference-data/FittedPickerSheet.tsx`
- `src/features/reference-data/BodyZonePickerModal.tsx`
- `src/features/reference-data/CategoryPickerModal.tsx`
- `src/features/reference-data/__tests__/ReferentialPickerModal.centre.test.tsx`
- `docs/DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md`
- `_bmad-output/CLASSIFICATION-FENETRE-CENTREE/integration-documentaire-registre.patch`
- `.github/orchestration/reports/2026-12-28_CLASSIFICATION-VOILE-VALIDE.md`

## Commit final et état Git

Commit unique sur `fix/classification-voile-valide` (hash communiqué dans la réponse finale) ; rien n'est poussé ni fusionné. Arbre propre après le commit.
