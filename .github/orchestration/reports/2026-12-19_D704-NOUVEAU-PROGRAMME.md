# 2026-12-19 — D-704 : page « Nouveau programme » (Programme libre et Cycles avec décharge)

## Identifiant et objectif

- **Mission** : D704-NOUVEAU-PROGRAMME, développement BMAD (spec `_bmad-output/programmes-nouveau-programme-d704/spec-d704.md`).
- **Objectif** (Hermann, 19/12/2026) : « on peut développer ce qui existe (libre et décharge), et laisser désactiver le reste en attendant que je les spécifie. Cela donnera déjà la page, et l'accès aux deux formats existants. »
- **Contrainte** (Hermann, 19/12/2026) : « ne change rien de ce qui a été validé pour le programme libre en terme de comportements et de règle de gestion. Ce qu'on développé la c'est un point d'entrée vers le format libre, donc la première modale à les même règles que la modale actuelle de date. »

## Branche et commit de départ

- Branche `programmes/lot-5-paliers-20261214` (worktree `C:\Dev\kodjo-programmes-lot2`), départ `294567f67`.

## Périmètre demandé

Page « Nouveau programme » avec Programme libre et Cycles avec décharge actifs ; Blocs, Objectif date et « Utiliser un modèle » grisés ; « Partir d'un de mes programmes » ; carte de création. Réponses de Hermann : croix = retour aux formats ; rythme Hebdomadaire et Personnalisée ; liste au format du catalogue.

## Périmètre réellement traité

Tout le périmètre demandé. Rien d'autre : le catalogue ne change que pour l'action « Créer un programme » ; l'écran du programme sans format est inchangé.

## Constats / réalisation

- `src/domain/programs/programFormats.ts` : formats, disponibilité, `deloadSetting` (phases Charge N / Décharge N, durée = cycles × (charge + 1) périodes, rythme, repos et thème gardés).
- `ProgramNewScreen` (route `program-new`, plein écran) : cartes de format 124 points, photo à droite, diagonale blanche puis colorée, frise schématique ; section « Ou partir de ».
- `ProgramFormatHeader` : photo de 150 points, dégradé, titre blanc, croix et coche sur la photo.
- `ProgramSheetScreen` : paramètre `format` ; carte ouverte dès l'ouverture ; ligne Nom ; Cycles avec décharge : Nombre de cycles, Charge (aide), Durée et Fin calculées (verrou existant « les phases font la durée »), Date de fin fixe, Rythme des phases, Thème, « Structure créée » ; structure de départ calculée à l'initialisation (3 × 3 + 1). Créé depuis un format, « Enregistrer » ferme l'écran et la page des formats.
- `ProgramCopySourceScreen` (route `program-copy-source`) : cartes `ProgramCard`, puis `ProgramCopySheet` / `duplicateProgram` (D-696), retour au catalogue.
- Huit photos 640 × 640 et six SVG Figma dans `assets/programmes-formats/`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE vérifié : la carte des dates du Programme libre garde ses lignes et ses règles (test « Programme libre : … mêmes lignes et règles ») ; l'écran du programme sans format est inchangé (ProgramScreens 84 tests verts, sans modification) ; « Dupliquer le programme » réutilisé tel quel ; catalogue inchangé sauf l'action de création (CatalogueScreen 35 tests verts).
- CHANGE : comme ci-dessus.
- FORBIDDEN respecté : aucun objet « format » persistant, aucun lien programme ↔ format, pas de carrousel, Blocs, Objectif date et modèles inactifs.

## Preuves et tests

- `npx jest src/domain/programs/__tests__/programFormats.test.ts` : 3/3.
- `npx jest src/features/programs/__tests__/ProgramNew.d704.test.tsx` : 9/9.
- `npx jest src/features/programs/__tests__/ProgramScreens.test.tsx src/domain/programs/__tests__/programFormats.test.ts` : 87/87.
- `npx jest src/features/sessions/__tests__/CatalogueScreen.r0611.test.tsx src/features/sessions/__tests__/CatalogueScreen.test.tsx` : 35/35.
- `npx tsc --noEmit` : OK. `npx eslint` sur les fichiers touchés : 0 erreur, 0 avertissement.
- Échec préexistant non traité, hors périmètre : `ExecutionScreen.suppressionSynthese` (5 échecs, signalé au rapport précédent).

## Hypothèses non démontrées (interprétations, classe C)

- Bornes des roulettes : 1 à 12 cycles, 1 à 8 périodes de charge.
- « Structure créée » : couleurs par rang de phase (règle existante des thèmes) ; la maquette montre une couleur pour toutes les charges et une autre pour les décharges.
- Retour au catalogue après une copie ; titre « Partir d'un programme » de la liste.
- Aucun test ne monte le catalogue pour prouver que « Créer un programme » ouvre `/program-new` (changement d'une ligne, vérifié à la lecture et en recette, point 177).

## Synchronisation code / documentation

- A : conformité à D-704 (registre, branche de documentation).
- B : décision de Hermann du 19/12/2026 (formats non spécifiés inactifs, croix, liste). Annotation de D-704 **préparée, non appliquée** : `_bmad-output/programmes-nouveau-programme-d704/d704-premier-developpement.patch`, vérifiée par `git apply --check --cached` sur un index temporaire lu depuis `origin/docs/programmes-paliers-reconciliation-20261210`.
- D : routes plein écran, initialisation de l'état.

## Éléments non corrigés ou hors périmètre

- Blocs, Objectif date et modèles : en attente de spécification par Hermann.
- Lot 6 (planification par palier) : trois questions toujours ouvertes.

## Vérifications restant à faire sur iPhone

Cahier « Recette Programmes lot 2 », section « Nouveau programme (D-704) », points 177 à 184. Le rendu (photos, diagonales, frise) reste à valider par Hermann.

## Fichiers modifiés

`app/_layout.tsx`, `app/program-sheet.tsx`, `app/program-new.tsx`, `app/program-copy-source.tsx`, `src/domain/programs/programFormats.ts`, `src/domain/programs/__tests__/programFormats.test.ts`, `src/features/programs/ProgramNewScreen.tsx`, `src/features/programs/ProgramFormatHeader.tsx`, `src/features/programs/ProgramCopySourceScreen.tsx`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/__tests__/ProgramNew.d704.test.tsx`, `src/features/sessions/CatalogueScreen.tsx`, `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`, `assets/programmes-formats/*` (8 JPG, 6 SVG), `_bmad-output/programmes-nouveau-programme-d704/*`.

## Commit final et état Git

- Code : `8b70b8194`. Rapport et test du point 182 : commit qui contient ce fichier (voir message final).
- État Git attendu : propre, identique à `origin/programmes/lot-5-paliers-20261214`.
