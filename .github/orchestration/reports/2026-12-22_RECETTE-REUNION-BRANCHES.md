# 2026-12-22 — RECETTE-REUNION-BRANCHES : branche de recette commune

## Identifiant et objectif

- Demande de Hermann, 22/12/2026 : « réunis les toutes ».
- Objectif : une seule branche pour tester sur iPhone, avec un seul Metro, les trois corrections du jour.

## Branche et commit de départ

- Branche `programmes/recette-20261222`, créée depuis `origin/programmes/lot-5-paliers-20261214` au commit `4243c54ba`.
- Worktree : `C:\Dev\kodjo-programmes-recette`.

## Périmètre

Fusions `--no-ff`, dans cet ordre :

1. `programmes/fin-fixe-d703-20261222` (`4755dddba`) : D-703, fin fixe, et « Terminer le programme ».
2. `programmes/modale-repos-d702-20261222` (`7c4676fd8`) : D-702, photo en tête de la modale Repos.
3. `programmes/theme-couleurs-liste-20261222` (`9dbf05472`) : liste des thèmes entièrement visible.

`main` et les branches de documentation ne sont pas touchées. Les trois branches d'origine restent inchangées.

## Constats

- La fusion 3 a produit un conflit dans `src/features/programs/ProgramSheetScreen.tsx` : deux ajouts au même endroit, juste avant le retour anticipé de l'écran.
  - D'un côté, l'état de « Terminer le programme ».
  - De l'autre, la logique de défilement du thème.
- Résolution : les deux ajouts sont conservés tels quels, sans autre changement.

## Modifications réalisées

Aucune en dehors des fusions et de la résolution ci-dessus.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `npx eslint` sur les fichiers touchés par les trois branches : 0 erreur.
- `npx jest` sur `ProgramScreens`, `ProgramNew.d704`, `cycleLevels.d711.persistence` et `src/domain/programs` : 299 tests verts sur 300.
  - Le seul échec est un dépassement du délai de 30 s, sur la machine chargée, d'un test long qui fait quatre rendus de l'écran (« D-703, fin fixe : supprimer une phase… »).
  - Relancé seul : vert.

## Synchronisation code / documentation

Aucune nouvelle (classe D). Chaque branche porte déjà sa propre trace (classe B).

## À vérifier sur iPhone

Les recettes des trois rapports :

- `2026-12-22_D703-FIN-FIXE.md` et `2026-12-22_D703-TERMINER-PROGRAMME.md` ;
- `2026-12-22_D702-MODALE-REPOS-PHOTO.md` ;
- `2026-12-22_THEME-COULEURS-LISTE.md`.

## Fichiers modifiés

- Ceux des trois branches.
- Résolution de conflit : `src/features/programs/ProgramSheetScreen.tsx`.
- Ce rapport.

## Commit final et état Git

Indiqués dans le message de livraison.
