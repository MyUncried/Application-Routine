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

## Complément — bouton flottant (constat du 20/12/2026)
Constat de Hermann : « Le bouton flottant a changé » (capture : bouton « + » réduit à un contour transparent, sans verre ni voile).

- Cause : régression introduite par `92a5f00a2`. Le verre natif (`GlassView`) du bouton « + » ne se rend plus quand une vue qui le contient a une opacité animée (`ScreenFade`). Il ne se rétablissait pas une fois l'écran revenu à l'opacité 1. Attribution démontrée par la capture et par le code ; le rétablissement sera confirmé sur iPhone.
- Correction `7a79c1d54` : le bouton « + » et le menu Créer sont sortis de `ScreenFade`. L'empilement ne change pas, car toutes les fenêtres qui suivent sont des modales natives. Le bouton reste effacé (`faded`) tant que l'écran est caché, puis réapparaît par son propre fondu.
- Classe A (retour au rendu déjà validé).
- Tests : `ProgramNew.d704` 10/10, avec une assertion indiquant que le bouton est hors de la couche en fondu ; `ProgramScreens` + `ProgramNew.d704` 94/94 avant cette assertion ; tsc et eslint OK.
- Recette : point 186.

## Complément — croix de la carte rouverte (recette du 20/12/2026)
Constat de Hermann : la carte des dates rouverte depuis l'écran du programme, puis annulée, ramenait aux formats. Règle : « Quand on annule la modale de date à partir de l'écran du Programme on doit retourner sur le programme, pas sur le format. »

- Cause : la croix de l'en-tête du format appelait toujours `router.back()`.
- Correction `c771bafe5` : après la première coche, la croix appelle `cancelCard` ; elle ferme la carte et annule ses changements, comme la carte des dates d'origine. En-tête et lignes de la carte sont inchangés.
- Classe B : spec et patch D-704 complétés (préparé, non appliqué, `git apply --check` OK).
- Tests : `ProgramNew.d704` + `ProgramScreens` 95/95 ; tsc et eslint OK.
- Recette : point 187.
- En attente : bouton « + » (verre natif) ; la correction sur le composant partagé est proposée et attend la réponse de Hermann.
