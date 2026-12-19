# 2026-12-20 — D704-CARTE-SUR-FORMATS

## Objectif
Recette du 20/12/2026 (Hermann) : « Création d'un nouveau programme : cliquer sur un format ouvre d'abord l'écran du programme vierge, puis la modale. Il faut ouvrir la modale sur l'écran du choix du format, puis basculer sur l'écran du programme formaté. »

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `ec4f1fd65`.

## Périmètre demandé / traité
Ouverture d'un format depuis la page « Nouveau programme ». Traité tel quel ; rien d'autre.

## Constats
`program-sheet` était présenté en plein écran (glissement), puis la carte (modale `PlanningPopover`, fondu) s'ouvrait par-dessus l'écran vierge.

## Modifications
- `app/_layout.tsx` : options de `program-sheet` selon le paramètre `format` ; avec un format : `transparentModal`, animation `fade`, fond transparent ; sans format : `fullScreenModal` inchangé.
- `ProgramSheetScreen.tsx` : état `screenShown` (faux à la création depuis un format), composant `ScreenFade` (opacité 0 → 1 en `MOTION_FADE_MS`, sans fondu à l'ouverture) autour de l'écran ; `validateCard` affiche l'écran. Aucun blocage des touchers (la carte couvre l'écran tant qu'il est invisible).
- Test ajouté dans `ProgramNew.d704.test.tsx`.
- `spec-d704.md` : demande recopiée, réalisation ; patch D-704 complété.

## PRESERVE
Croix de la carte (retour aux formats), contenu et règles de la carte, ouverture d'un programme existant (plein écran), enregistrement (`dismiss(2)`).

## Synchronisation code / documentation
Classe B. Spec BMAD mise à jour ; annotation ajoutée au patch `_bmad-output/programmes-nouveau-programme-d704/d704-premier-developpement.patch` — préparé, non appliqué (`git apply --check --cached` sur un index lu depuis `origin/docs/programmes-paliers-reconciliation-20261210` : OK).

## Tests
- `ProgramNew.d704` + `ProgramScreens` : 94/94.
- `tsc --noEmit` : OK. eslint sur les fichiers touchés : 0 problème.

## Hypothèses non démontrées
Rendu natif de la modale transparente avec la carte (`Modal` RN) présentée pendant le fondu de la route : à vérifier sur iPhone.

## Vérifications sur appareil
Point de recette 185 du cahier « Recette Programmes lot 2 ».

## Fichiers modifiés
app/_layout.tsx ; src/features/programs/ProgramSheetScreen.tsx ; src/features/programs/__tests__/ProgramNew.d704.test.tsx ; _bmad-output/programmes-nouveau-programme-d704/spec-d704.md ; _bmad-output/programmes-nouveau-programme-d704/d704-premier-developpement.patch ; ce rapport.

## Commit final
Code `92a5f00a2` ; rapport : commit suivant.
