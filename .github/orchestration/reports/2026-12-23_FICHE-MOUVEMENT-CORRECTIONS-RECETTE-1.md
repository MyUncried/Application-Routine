# Fiche Mouvement — corrections de recette n° 1 (23/12/2026)

- **Identifiant** : FICHE-MOUVEMENT-CORRECTIONS-RECETTE-1
- **Objectif** : appliquer les cinq corrections demandées par Hermann après essai de la nouvelle fiche.
- **Branche / commit de départ** : `claude/zealous-feynman-kv9ge9`, `b6900170e`.
- **Classe code / documentation** : B (demandes explicites de Hermann, recopiées dans la spec du lot).

## Périmètre demandé et traité

| Demande | Réalisation |
| --- | --- |
| « la photo ne doit pas glisser vers le haut, c'est la zone de texte qui doit glisser au dessus de la photo » | Photo immobile ; le panneau passe par-dessus (décalage opposé au défilement, pilote natif). |
| Numéros de liste au format de la fiche importée | Étapes : pastille bleue en consultation, modification et création. Phases : sans numéro partout sur la fiche. |
| « il faut une ombre autour des boutons » | Fermer ou retour, crayon, livre et coche ombrés sur la photo ; rendu habituel sur la barre pleine. |
| Modales Catégorie et Zones à la hauteur du contenu | Feuille native SwiftUI (`BottomSheet`, `fitToContents`) ; défilement au-delà de la hauteur disponible, clavier déduit. |
| Champs déjà sur la fiche retirés du cadre | Matériel, Consignes de sécurité, Spécialités, Familles gestuelles retirés du cadre du livre. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : création, sélection, menu d'appui long, renommage et suppression des Catégories et Zones ; médias ; étapes ; phases ; brouillon ; feuille Étiquette ; éditeur d'un Exercice ; Android (`Modal`). Les tests existants de ces mécanismes passent.
- **CHANGE** : les cinq points ci-dessus.
- **FORBIDDEN** : remplacement d'une primitive native par une imitation. La feuille reste native ; `@expo/ui` est déjà dans l'application, aucune recompilation prévue.

## Constats

- Les feuilles à grande hauteur venaient d'une décision du 06/11/2026 (x-dedans) ; elle est annotée comme remplacée pour ces deux feuilles seulement.
- Pendant le développement, la liste (modale pour VoiceOver) masquait le menu d'appui long devenu son voisin direct. Corrigé avant livraison.

## Preuves et tests

- `tsc --noEmit` : sans erreur. ESLint sur les fichiers modifiés : sans erreur. Une exception locale `react-hooks/refs`, motivée dans le code (références lues à l'évènement).
- Jest, activités, séances, écrans, partagé, catalogue : 301 suites, 3 796 tests, 33 échecs, tous présents avant la mission (base `ba455d409` : 3 791 tests, mêmes 33 échecs) ; aucun nouveau.
- Jest, données de référence : 125 tests, aucun échec.
- Jest, reste du dépôt : 386 suites, 4 869 tests, 12 échecs ; les 12 mêmes échouent sur `b6900170e`, rejoué dans une copie séparée. Suites concernées : `ExecutionScreen.suppressionSynthese`, `mfnPersistence.a12`, `mfnServices.a13`, `copiesAndSnapshots.story13`, `SqliteSessionRepository`, `legacyModeConfinement`, `migration069.pendantSemaines`.
- Tests ajoutés : photo fixe, format des listes, ombre des boutons. Attentes remplacées annotées : feuille, clavier, fermeture, cadre d'informations.
- `jest.setup.js` : simulacre du `Host` et du `BottomSheet`. Jest ne prouve donc ni la hauteur réelle, ni les gestes, ni le mouvement de la photo.
- Aucun navigateur ni contrôle visuel automatique.

## Hypothèses non démontrées et choix à confirmer

- Phases sans numéro aussi pendant la saisie.
- À la création, la photo est dans un cadre du formulaire et défile toujours avec lui.
- Pastille Niveau et compteur de photos sans ombre.
- Feuille courte agrandie le temps du menu d'appui long.

## Non corrigé / hors périmètre

- Feuille Étiquette, non citée : inchangée.
- Les 45 échecs Jest préexistants (33 et 12).

## À vérifier sur iPhone

1. Fiche avec photo : la photo ne bouge pas, le texte la recouvre ; boutons et photo répondent au toucher.
2. Ombre visible sur photo claire et sombre, absente sur la barre pleine.
3. Feuilles Catégorie et Zones : pas de vide dessous ; liste longue défilante ; création avec clavier ; appui long, modifier, supprimer ; VoiceOver.
4. Les mêmes feuilles depuis l'éditeur d'un Exercice.
5. Fiche importée : cadre du livre sans les quatre champs.

## Fichiers

- Code : `ActivityEditorForm.tsx`, `DescriptionSteps.tsx`, `MovementPhasesEditor.tsx`, `MovementScreen.tsx`, `ImportedMovementBadge.tsx`, `FittedPickerSheet.tsx` (créé), `CategoryPickerModal.tsx`, `BodyZonePickerModal.tsx`, `ReferenceValueDialog.tsx`, `ExerciseScreen.tsx`, `HeaderCircleAction.tsx`, `ScreenShell.tsx`.
- Tests : `jest.setup.js`, `EditorAccessibility.story46`, `MovementScreen.b2.integration`, `CategoryPickerModal`, `BodyZonePickerModal`, `ExerciseScreen`.
- Documentation : DSF Mouvements, contrat CE-MVT-01 (ch. 13), registre (ch. 07), spec `_bmad-output/fiche-mouvement-presentation/spec.md`.

## Commit final et état Git

Rapport inclus dans le commit de livraison (hash communiqué dans la conversation), poussé sur `claude/zealous-feynman-kv9ge9`. Aucune fusion ni PR.
