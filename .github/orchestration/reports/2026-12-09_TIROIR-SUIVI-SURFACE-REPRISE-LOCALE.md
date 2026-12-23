# 2026-12-09 — TIROIR-SUIVI-SURFACE-REPRISE-LOCALE

## Identifiant et objectif

Reprise locale (Claude Code) de l'essai publié par ChatGPT pour le tiroir « Paramètres avancés » : vérifier le commit d'essai, le placer dans le worktree servi à l'iPhone, rejouer les contrôles statiques et préparer la recette. Autorisation de l'essai : Hermann, « OK, peux tu appliquer la solution robuste en essai ? ».

**Statut : correctif implémenté et contrôlé statiquement ; disparition du défaut sur iPhone non confirmée.** La cause (réinterpolation de la géométrie du tiroir par la surface et le corps, qui découpent leur contenu) reste une hypothèse.

## Branche et commit de départ

- Dépôt `MyUncried/Application-Routine`, worktree `C:\Dev\KODJO-DISTANCE`.
- État trouvé : branche `feat/distance-lot-1-socle-exercice-libre`, HEAD `d5f3148c99405e85af521d171e2e540aa48b1478` (identique à `origin`), cinq fichiers modifiés non committés (`ExecutionParametersSheet.tsx`, `SheetMotion.tsx`, `CircuitHeader.tsx`, `CompositionScreen.tsx`, `DrawerReveal.tsx`), aucun fichier non suivi.
- Contrôle : `git diff 23bd446 -- src` vide → copie de travail identique à la baseline `23bd4467625002d37e129a6b336893764d7b570e` (parent `d5f3148`).

## Périmètre demandé / traité

Demandé et traité : récupération à l'identique du commit d'essai `19fdd70cf0fee965437707b3913eb53b93760bb4` (branche `diag/tiroir-suivi-surface-20261209`), vérification du diff, contrôles ciblés, préparation de la recette iPhone. Aucune adaptation : la baseline était exacte.

## Opérations Git

1. `git add` des cinq fichiers (index = baseline, vérifié par `git diff --cached --quiet 23bd446 -- src`).
2. `git switch --detach 23bd446` (index identique à la cible : rien de perdu, arbre propre).
3. `git switch -c diag/tiroir-suivi-surface-20261209 --track origin/diag/tiroir-suivi-surface-20261209` → HEAD `19fdd70`.

Aucun reset, rebase, stash ni force-push. La branche `feat/distance-lot-1-socle-exercice-libre` (PR #468) reste à `d5f3148`, sans les essais de diagnostic (conservés dans `23bd446`). La branche `diag/tiroir-parametres-avances` n'est pas modifiée. Le worktree est désormais sur la branche d'essai : revenir sur la branche feat après la recette (`git switch feat/distance-lot-1-socle-exercice-libre`).

## Constats (relecture du diff 23bd446 → 19fdd70)

Conforme à la description de l'essai :
- `SheetMotion.tsx` : `followDrawerLayout` (quatre cibles dans `initialValues` et `animations`, objets distincts ; hors garde, transition normale intégrale), `useDrawerFollowingLayout` (mémoïsé sur layout + SharedValue), `useDrawerLayoutFollow` (`begin` par `runOnUISync`, `finish` avec génération capturée côté RN avant `scheduleOnUI`, deux `requestAnimationFrame` signalés comme séquencement d'essai, invalidation au démontage), prop `followDrawer` destructurée sur `SheetMotionView` et `SheetMotionScrollView`.
- `ExecutionParametersSheet.tsx` : `toggleAdvanced` arme le garde avant `setAdvancedOpen` ; même garde sur la surface et le corps, seulement si `advancedInline` ; corps `transition={advancedInline || (!inlineMode && advancedStill)}` ; `finish()` dans `reportAdvancedMotion` ; contours magenta (surface) et orange (corps) en `hairlineWidth`.
- `CircuitHeader.tsx` : révision `transitionRevision` (effet de mise en page sur `collapsed`, démontage), vérifiée au début de `finish`, de `start` et de la relance tardive avant `progress.set(0)`. Bézier `[0.4, 0, 0.2, 1]`, 800 ms, 90 / 450 ms, formules et `flowOpening` inchangés.
- `DrawerReveal.tsx`, `CompositionScreen.tsx`, `motion.ts` : inchangés.

Versions vérifiées dans `node_modules` : Reanimated 4.5.1, react-native-worklets 0.10.1 (exporte `runOnUISync` et `scheduleOnUI`), React Native 0.86.2, Expo 57.0.16.

## Preuves et tests (au HEAD `19fdd70`)

- `npx tsc --noEmit -p .` : 0 erreur.
- `git diff --check 23bd446 HEAD` : aucun défaut.
- Transformation Babel (`babel-preset-expo`, iOS, Hermes, dev) : réussie ; worklets 12 (`SheetMotion.tsx`), 4 (`ExecutionParametersSheet.tsx`), 6 (`CircuitHeader.tsx`).
- Jest (`--maxWorkers=2`), les dix suites de la livraison : 10 / 10 réussies, 366 réussis, 2 ignorés (désactivés d'origine dans `CompositionScreen.d608`), 0 échec. Cette exécution inclut la copie séparée `initialValues` / `animations` (les dix suites n'avaient pas été rejouées après elle à la livraison).

Ni compilation Xcode ni exécution native : la transformation Babel n'en tient pas lieu.

## Hypothèses non démontrées

- Cause du défaut (ancêtres qui réinterpolent et découpent) : non confirmée sur iPhone.
- Les deux trames UI de `finish()` ne sont pas un acquittement du montage Fabric.
- `onLayout` / `measure()` ne mesurent pas les pixels affichés.

## Modifications réalisées

Aucun fichier applicatif modifié par cette reprise (commit publié récupéré tel quel). Ajout de ce rapport.

## Non traité / hors périmètre

Rendus par image restants avec cycle et circuit ; retrait des traces et couleurs ; décision de reporter ou non l'essai sur la branche feat (après recette).

## Vérifications sur iPhone (à faire par Hermann)

Lancer Metro depuis `C:\Dev\KODJO-DISTANCE` (branche d'essai) : `$env:EXPO_NO_METRO_LAZY='1'; $env:APP_VARIANT='development'; npx expo start -c --tunnel --port 8081`, puis ouvrir l'URL https du tunnel dans Routine BMAD, recharger.

Box jump seul, ouverture puis fermeture : observer ensemble le bas de la carte, le vert, le rouge (Cadence), le magenta (surface), l'orange (corps). Attendu : plus de bande vide variable (~20–25 pt) ni de second bord en retard ; la découpe par le bord du tiroir reste normale ; un écart fixe d'un trait fin vient des contours. Puis : cycle + circuit ; ouvrir → fermer → rouvrir rapidement ; inversion pendant la mesure initiale ; ouverture pendant une autre transition de hauteur ; fin sans saut ; transitions au repos (ajout/retrait d'une série) ; tiroir de la carte d'exercice libre ; paramètres d'un mouvement dans un format ; « Réduire les animations » ; contrôles natifs jamais tassés. Si le défaut persiste : ne pas valider, identifier quel bord reste en retard avant toute autre modification.

## Synchronisation code / documentation

Classe A (comportement déjà documenté : chapitre 12 complément du 08/12, registre B05 / D-644, `motion.ts`) ; aucun document modifié.

## Fichiers modifiés

`.github/orchestration/reports/2026-12-09_TIROIR-SUIVI-SURFACE-REPRISE-LOCALE.md` (ce rapport).

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `diag/tiroir-suivi-surface-20261209` (parent `19fdd70`), poussé sur `origin`. Non fusionné ; PR #468 intacte.

## Complément — recette iPhone 11:24 et correction de l'essai (option B, Hermann)

**Constat (vidéo `ScreenRecording_12-09-2026_11-24-18_1.mp4`, lue image par image à 10 i/s)** : essai chargé (contour magenta visible). Pendant l'ouverture et tout le temps où le tiroir est ouvert (≈ 0,7 s → 3,0 s), le contour magenta (surface) reste à sa hauteur fermée ; la carte réserve la place (≈ 70 pt vides) ; le contenu n'apparaît qu'en mince bande au départ (0,9–1,1 s) puis à la fermeture (3,1–3,4 s). Régression par rapport à la baseline ; elle désigne la surface comme le bord qui découpe.

**Cause trouvée dans Reanimated 4.5.1 (lecture du code, non tracée sur l'appareil)** :
- `LayoutAnimationsProxy_Legacy.cpp` (mutation `Update`, l. 339–366) : quand une animation de layout démarre, la mutation est retenue ; la vue native ne reçoit sa géométrie que par la progression de l'animation (`progressLayoutAnimation` → `updateMap`).
- `endLayoutAnimation` (l. 102–137) marque l'animation « réglée » ; au début de la transaction suivante (l. 47–55), une animation réglée est effacée **avec sa mise à jour en attente** (`updateMap.erase`).
- `styleAnimation.ts` (l. 213–225) : une cible numérique devient `withTiming(valeur, { duration: 0 })` ; `animationsManager.ts` : progression puis fin dans la même exécution. La cible est donc effacée avant d'être montée : la surface garde son ancienne géométrie.

**Correction** (`SheetMotion.tsx`, `followDrawerLayout`) : animations `withTiming(cible, { duration: 100 })` partant de la cible (`initialValues` = cible) : valeur constante, aucun mouvement visible, la cible est montée avant la fin. Rien d'autre ne change (garde, libération, courbe, 800 ms, tiroir).

**Contrôles** : `tsc` 0 erreur ; Babel (worklets 12) ; Jest `SheetMotion.drawerFollow`, `ExecutionParametersSheet.drawerFollow`, `drawerCompletion` : 12 / 12 (le simulacre Reanimated rend `withTiming` → valeur : il ne juge pas ce point). Recette iPhone à refaire (Box jump, même procédure).

## Recette iPhone après correction (09/12/2026)

Hermann : « ça y est, là ça marche correctement » (ouverture des paramètres avancés, après reload sur `6000a053f`). Le défaut de la dernière ligne disparaît avec le suivi de la surface et du corps : l'hypothèse (ancêtres qui réinterpolent et découpent) est soutenue par l'appareil. Restent à vérifier : cas avec cycle et circuit, inversions rapides, tiroirs de la carte et des paramètres d'un mouvement, « Réduire les animations ». Report sur la branche de la PR #468 (sans traces ni couleurs) : non fait.
