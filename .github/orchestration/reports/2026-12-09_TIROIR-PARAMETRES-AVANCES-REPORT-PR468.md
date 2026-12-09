# 2026-12-09 — TIROIR-PARAMETRES-AVANCES-REPORT-PR468

## Identifiant et objectif

Report sur la branche de la PR #468 de la correction du tiroir « Paramètres avancés » validée sur iPhone (Hermann : « ça y est, là ça marche correctement » ; « Ça marche dans un circuit et dans un cycle » ; accord pour le report : « Oui ok »).

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` à `d5f3148c9` (worktree `C:\Dev\KODJO-DISTANCE`). État validé : `a86c73039` (branche `diag/tiroir-suivi-surface-20261209`).

## Périmètre

Code source de l'état validé (`a86c73039`) repris tel quel, moins les traces Metro et les couleurs de diagnostic (vert, bleu, rouge, jaune, magenta, orange). Les essais antérieurs restent (mesures retenues pendant le mouvement, élément de la zone figé, `flowOpening`, `SheetMotionWithoutEntering`, rappel du conteneur lu par référence) : c'est la combinaison testée ; en retirer une partie donnerait une combinaison jamais vue sur l'appareil. Rapports de diagnostic et d'essai repris pour la traçabilité.

## Constats

Cause (soutenue par l'appareil, lue dans Reanimated 4.5.1) : pendant le tiroir, la surface et le corps de la feuille réinterpolaient chacun la géométrie déjà animée par le tiroir (transition de place `LinearTransition` relancée à chaque image) et découpaient leur contenu : bord en retard, dernière ligne coupée. Correction : pendant le mouvement, surface et corps adoptent directement les cibles du tiroir (`followDrawerLayout`, garde UI `useDrawerLayoutFollow`), chaque cible tenue 100 ms à valeur constante pour être montée avant la fin de l'animation (sinon le proxy Fabric l'efface : surface bloquée, vidéo 11:24).

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur ; `git diff --check` : rien.
- Jest (`--maxWorkers=2`) : feuille, tiroirs, CircuitHeader, Composition — 67 suites, 1 309 réussis, 8 ignorés, 4 échecs : `r7` (1), `CompositionScreen.test` (2), `recette1` (1) ; les quatre échouent aussi sur `d5f3148` (vérifié pour `recette1` et `r7` : « toucher d'une carte à compléter », et rapport du 08/12 pour `r7` et `CompositionScreen.test`).
- ESLint : nouvelles erreurs `react-hooks/refs` (lecture de référence pendant le rendu) dans `CircuitHeader.tsx` (+2) et `DrawerReveal.tsx` (+7) — viennent des essais validés (`measuredHeight`, élément figé) ; `CompositionScreen.tsx` en avait déjà 8.

## Hypothèses non démontrées

Les deux trames de libération du garde ne sont pas un acquittement du montage Fabric. Cas non revus sur l'appareil après retrait des couleurs : inversions rapides, « Réduire les animations », tiroirs de la carte et des paramètres d'un mouvement.

## Synchronisation code / documentation

Classe A (tiroir déjà documenté : chapitre 12, complément du 08/12 ; registre B05 / D-644 ; `motion.ts`). Aucun document modifié.

## Fichiers modifiés

`src/features/activities/ExecutionParametersSheet.tsx`, `SheetMotion.tsx`, `src/features/sessions/CircuitHeader.tsx`, `CompositionScreen.tsx`, `DrawerReveal.tsx`, trois tests `r0912`, rapports du 09/12 (diagnostic, essai, reprise locale, ce rapport).

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `feat/distance-lot-1-socle-exercice-libre`.
