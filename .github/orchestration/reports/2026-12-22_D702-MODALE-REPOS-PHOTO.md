# 2026-12-22 — D702-MODALE-REPOS-PHOTO : photo en tête de la modale Repos

## Identifiant et objectif

- Mission : modale Repos, photo en tête au format de la carte de création (D-702).
- Objectif : mettre en tête de la modale Repos l'en-tête de la carte de création (photo, dégradé, titre « Repos » en blanc, croix et coche sur la photo), et retirer le titre texte et son séparateur.

## Branche et commit de départ

- Branche `programmes/modale-repos-d702-20261222`, créée depuis `origin/programmes/lot-5-paliers-20261214` au commit `4243c54ba`.
- Worktree : `C:\Dev\kodjo-programmes-repos`.
- Source : registre ch. 07, D-702, branche de documentation, commit `1632e1ad4`. Figma G6RY5Ebhgwb4AHIOYDwwvg, consulté en lecture seule.

## Périmètre demandé et traité

Les quatre points CHANGE sont traités :
1. réutilisation du composant d'en-tête ;
2. titre « Repos » ;
3. croix et coche sur la photo ;
4. titre texte et séparateur retirés.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - comportement de la croix et de la coche : les mêmes gestionnaires (`cancel`, `close`) sont réutilisés, et les tests de la carte des repos sont verts ;
  - contenu de la modale : seul l'en-tête change dans le diff, les tests du contenu sont verts ;
  - règles des repos : aucun code du domaine n'est touché ;
  - carte de création et photos des formats : props et identifiants inchangés, photos des formats non touchées, test `ProgramNew.d704` vert.
- CHANGE : l'en-tête de la modale Repos.
- FORBIDDEN :
  - pas de duplication : `ProgramFormatHeader` est réutilisé, et il accepte désormais une photo et un titre fournis ;
  - aucune règle ni contenu modifié ;
  - pas de refactoring hors périmètre.

## Modifications réalisées

- `src/features/programs/ProgramFormatHeader.tsx` : variante photo + titre, avec noms accessibles et préfixe d'identifiants de test. La silhouette du profil n'est lue que pour un format.
- `src/features/programs/ProgramStructureCard.tsx` :
  - l'en-tête photo passe dans `fixedHeader` de la modale, comme pour la carte de création ;
  - la carte est en deux parties (coins de 12 en haut sur l'en-tête, en bas sur le corps) ;
  - `ModalHeader` et le séparateur sont retirés.
- `assets/programmes-formats/repos.jpg` : photo exportée de Figma (nœud 15542:28347).
- `src/features/programs/__tests__/ProgramScreens.test.tsx` :
  - identifiants `program-structure-header-*` ;
  - assertions : photo présente, en-tête hors de la zone qui défile.
- Spec : `_bmad-output/programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.

## Synchronisation code / documentation

Classe **B** : règle déjà écrite (D-702, `1632e1ad4`), rien à appliquer sur la branche de code.

## Hypothèses non démontrées

- Résolution de la photo : la source Figma est en paysage (1792 × 768), alors que les photos des formats sont carrées (640 × 640).
- Un recadrage carré couperait le sujet dans l'en-tête de 150 points.
- La photo est donc gardée en paysage, en JPEG de 640 px de haut (1494 × 640). C'est la même hauteur de pixels que les formats, et la même forme de fichier et de dossier.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `npx eslint` sur les fichiers modifiés : 0 erreur.
- `npx jest` sur `ProgramScreens.test.tsx` et `ProgramNew.d704.test.tsx` : 2 suites, 112 tests, tous verts.

## À vérifier sur iPhone

Les deux points de recette soumis à Hermann : ouverture de la modale avec la photo, et défilement quand un sélecteur est déplié. Aucun contrôle visuel n'a été fait par Claude.

## Fichiers modifiés

- `src/features/programs/ProgramFormatHeader.tsx`
- `src/features/programs/ProgramStructureCard.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `assets/programmes-formats/repos.jpg`
- `_bmad-output/programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`
- ce rapport.

## Commit final et état Git

Le commit unique et le push sont indiqués dans le message de livraison.
