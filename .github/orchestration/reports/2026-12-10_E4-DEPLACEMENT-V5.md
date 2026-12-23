# e4-deplacement@v5 — soubresaut au lâcher d'une carte (Composition) — 10/12/2026

## Mission

- Objectif : supprimer le soubresaut au lâcher d'une carte dans la Composition. Symptômes : la carte lâchée saute, les cartes poussées disparaissent puis réapparaissent. KO de `e4-deplacement@v4`, vidéos de Hermann des 09 et 10/12.
- Branche : `feat/distance-lot-1-socle-exercice-libre` (PR #468, non fusionnée). Commit de départ : `b07648c8b`.
- Mise au point faite dans le prototype `spike/e4-reanimated-deplacement` (worktree `C:\Dev\KODJO-E4-PROTO`, Metro 8083), essais v1 à v7. Le détail des essais, des mesures et de l'analyse historique est dans le rapport `.github/orchestration/reports/2026-12-09_E4-PROTOTYPE-REANIMATED.md` de cette branche. Dernier commit du prototype : `1a2b07dbb`.
- Validation iPhone de v7 sur 8083 par Hermann : « Tout semble fonctionner maintenant ».

## Périmètre

- Demandé : le soubresaut au lâcher.
- Traité : report sur le lot des correctifs validés v4, v5, v6 et v7, **sans** le journal de diagnostic `E4-TRACE`.
- Non reporté : l'écran prototype `/diagnostic-deplacement`, l'entrée du menu développeur, le journal `E4-TRACE` et le relevé `e4Watch`.

## Analyse historique (règle du 06/10), résumé

- Introduction du défaut : `81e214b9d` (04/12, liste à plat). Avant, un élément dont le rang changeait était démonté puis remonté. Depuis, les mêmes vues sont déplacées.
- Cause du soubresaut principal, démontrée par la combinaison du journal JS et de la vidéo `09-35-11` image par image : l'écriture native de la translation (`apply.stale`) atteignait les **anciennes** vues environ 4 images avant le montage de la nouvelle disposition.
- Cause du saut au premier déplacement, établie sur la vidéo `10-20-29` et le journal : la remise à 0 de la translation du doigt partait environ 32 ms après la pose du registre, d'où deux décalages additionnés pendant 2 images. Que le premier geste soit plus lent n'est que plausible : ce n'est pas mesuré.
- `2d4bed4da` (07/12) et le correctif `d10075001` (09/12, voisines lancées aussitôt sur le pilote natif) visaient l'aperçu pendant le glisser, pas le lâcher. Ils sont conservés.

## Modifications

| Fichier | Changement |
|---|---|
| `CompositionScreen.tsx` | `useRemountDisplaced` remonte au dépôt les éléments dont le rang change, élément saisi compris, sauf une carte de format dépliée. Il est utilisé dans `LayoutSequence`, `LayoutCycleBlock` et `ActivityZoneList` (séances sans disposition générale). `handleTouchEnd` remet le doigt à 0 juste après la pose (`deferFingerReset`). |
| `useAnimatedShift.ts` | `prepareLayoutCommit` avec une pose (dépôt) donne à chaque clé une valeur neuve (`renew`) au lieu d'écrire l'ancienne. Sans pose, le comportement d'origine est inchangé. `deferFingerReset` : `pose` exécute la remise à 0 du doigt juste après son écriture. |
| `LayoutDragParts.tsx` | `useBlockDragGesture.finish` remet sa translation à 0 par `deferFingerReset`. |
| Tests | Réécrits, avec annotation datée « Remplacé le 10/12/2026 » : `lacherVoisines0712` ×2, `deplacement0412` (Circuit replié), `useAnimatedShift` (`prepareLayoutCommit(pose)`). |

## Synchronisation code / documentation

- Classe **D** (rendu, aucune règle métier ni contrat). Règle générale des mouvements (`motion.ts`) inchangée. Aucun document mis à jour.

## Tests

- `npx jest --maxWorkers=2` sur `useAnimatedShift`, `CompositionScreen*` et `LayoutDrag*` : 802 réussis, 3 échecs, 8 ignorés.
- Les 3 échecs existent déjà sur `b07648c8b` sans la modification. Vérifié dans un worktree temporaire, retiré depuis (428 réussis, mêmes 3 échecs) :
  - D-511 `numberOfLines` ;
  - T01-S10, en-tête de réhydratation ;
  - R-7, fond `dangerSurface`.
  Ils sont sans lien avec les animations.
- `tsc --noEmit` : aucune erreur dans `src/features/sessions/`.

## Hypothèses non démontrées

- Le moteur relevé (`animatedShouldDebounceQueueFlush` faux) envoie chaque commande native aussitôt. C'est déduit du comportement, pas vérifié dans le code natif.
- L'image isolée pendant le maintien dans la vidéo `09-35-11` (+0,133 s) n'est pas analysée.

## À vérifier sur iPhone (8081)

- Ligne de cahier `e4-deplacement@v5` (n° 369).

## Fichiers modifiés

- `src/features/sessions/CompositionScreen.tsx`
- `src/features/sessions/useAnimatedShift.ts`
- `src/features/sessions/LayoutDragParts.tsx`
- `src/features/sessions/__tests__/CompositionScreen.lacherVoisines0712.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.deplacement0412.test.tsx`
- `src/features/sessions/__tests__/useAnimatedShift.test.ts`
- ce rapport

## Nettoyage du prototype (10/12/2026, accord de Hermann)

- Metro 8083 arrêté ; port 8083 libéré.
- Worktree `C:\Dev\KODJO-E4-PROTO` retiré (jonction `node_modules` supprimée seule d'abord ; `C:\Dev\KODJO-DISTANCE\node_modules` vérifié intact).
- Branche `spike/e4-reanimated-deplacement` conservée, propre et poussée (`1a2b07dbb`).
- Dossier temporaire `scratchpad\metro8083tmp` supprimé.
- Aucun fichier applicatif modifié ; aucun test applicable.
