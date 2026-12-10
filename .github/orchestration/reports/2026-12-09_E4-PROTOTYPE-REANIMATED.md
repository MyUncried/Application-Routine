# Prototype e4 — déplacement des cartes avec Reanimated (09/12/2026)

## Identifiant et objectif

- Mission : `E4-PROTOTYPE-REANIMATED`.
- Écart : `e4-deplacement@v4`. Hermann : « Le soubresaut des cartes existe toujours. »
- Choix de Hermann (09/12/2026) : option B, « Prototype d'abord ».
- But : juger sur iPhone, avant toute migration de la Composition, si Reanimated supprime l'image de saut au lâcher.

## Branche et commit de départ

- Branche dédiée : `spike/e4-reanimated-deplacement`, créée depuis `b07648c8b` (branche du lot Distance, PR #468).
- Worktree : `C:\Dev\KODJO-E4-PROTO`. Son `node_modules` est une jonction vers `C:\Dev\Application-routine\node_modules`. Avant de supprimer le worktree, supprimer cette jonction seule.

## Périmètre

- **Demandé :** un prototype, puis la migration seulement si le prototype est concluant.
- **Traité :** le prototype seul. La Composition et `useAnimatedShift.ts` ne sont pas modifiés.

## Constats préalables (mesure du code)

- Les décalages du registre sont combinés à la translation du doigt, aux rails et aux fonds de Circuit (étirement). Une migration complète toucherait donc d'un bloc les cartes, les gestes, les rails, les fonds de Circuit et `layoutDragShifts`.
- Reanimated 4.5.1 réapplique ses valeurs à chaque rendu de React (`ReanimatedCommitHook`). En revanche, une valeur posée depuis JS reste appliquée de façon asynchrone. Le seul changement de bibliothèque (B1) ne supprime donc pas à coup sûr le saut ; des positions portées entièrement par Reanimated (B2) le suppriment par construction. Ces deux points sont déduits de la lecture du code et de la documentation, pas démontrés.

## Réalisation

- Écran technique `app/diagnostic-deplacement.tsx` → `src/features/diagnostics/ShiftPrototypeScreen.tsx`. Aucun écran du produit n'y mène.
- Six cartes de hauteurs différentes, réordonnées par appui long puis glisser. Durée et courbe des mouvements reprises de `compositionMotion.ts` / `motion.ts`.
- Trois modes :
  - **A :** le registre actuel (`AnimatedShiftRegistry`, `pose` pendant le glisser, `prepareLayoutCommit` au lâcher). Il doit reproduire le soubresaut, ce qui valide la représentativité du prototype.
  - **B1 :** le même enchaînement avec des valeurs Reanimated.
  - **B2 :** les positions portées par Reanimated (cartes posées en absolu) ; le rendu du nouvel ordre ne déplace rien.

## Preuves et tests

- `tsc` et ESLint sur les fichiers ajoutés : propres. Une désactivation ciblée de `react-hooks/refs` est justifiée en commentaire : les rappels du geste ne lisent la référence qu'aux événements.
- Jest : `src/features/diagnostics/__tests__/ShiftPrototypeScreen.test.tsx`, 1/1. Les trois modes s'affichent sans erreur.
- Metro 8083 (tunnel `https://su9cfl0-uncried-8083.exp.direct`) : bundle iOS construit (HTTP 200).

## À faire sur iPhone (Hermann)

Dans Routine BMAD, comparer le lâcher en A, B1 et B2 :

- A doit montrer le soubresaut ; sinon le prototype n'est pas représentatif.
- B1 ou B2 sans soubresaut → migration de la Composition selon le mode retenu (demande de changement formelle).
- B2 implique de poser les cartes de la Composition en positions calculées (hauteurs mesurées), ce qui est plus lourd que B1.

## Modifications et état

- Fichiers ajoutés : `app/diagnostic-deplacement.tsx`, `src/features/diagnostics/ShiftPrototypeScreen.tsx`, `src/features/diagnostics/__tests__/ShiftPrototypeScreen.test.tsx`, ce rapport.
- Commit du prototype : `df233300a`. Le commit de ce rapport le suit sur la même branche, poussée.
- Synchronisation code / documentation : classe D (écran technique, sans effet sur le produit).

## Addendum du 10/12/2026 — accès à l'écran sur iPhone

- Constat de Hermann : `routine-bmad://diagnostic-deplacement` ouvert depuis Safari affiche « écran introuvable ».
- Vérifié : le bundle servi par Metro 8083 contient bien la route (`diagnostic-deplacement.tsx`, `ShiftPrototypeScreen`) et l'iPhone est connecté à 8083.
- Cause plausible (non démontrée sur appareil) : Metro 8083 tourne avec `APP_VARIANT=development` (obligatoire avec la jonction node_modules) ; le schéma de lien de cette variante n'est pas `routine-bmad`, donc le lien n'est pas reconnu par le routeur.
- Correctif (branche du prototype seulement) : entrée « Prototype déplacement (e4) » dans le menu développeur (`src/shared/utils/devSoundDiagnosticMenu.ts`), comme le diagnostic des sons. Lint OK ; aucun test ajouté (menu de développement).

### Suite de l'addendum (10/12/2026, 02:20) — cause démontrée

- L'entrée du menu affichait elle aussi « Écran introuvable ». Trace temporaire : l'appui sur l'entrée est bien reçu (`router.push`), mais l'écran « introuvable » affiché n'était pas celui du prototype.
- Preuve : le bundle exact demandé par l'iPhone (URL du manifeste, `transform.bytecode=1`, `reactCompiler=true`) listait les routes de `C:\Dev\KODJO-DISTANCE\app` (pas de `diagnostic-deplacement.tsx`), tandis que `src/` venait bien de `KODJO-E4-PROTO`.
- Cause : les deux Metro (8081, recette du lot, et 8083) partagent le même `node_modules` par la jonction et le même cache de transformation (dossier temporaire système). Le module de contexte d'expo-router, qui porte le chemin du dossier `app` du projet, a été relu depuis le cache écrit par 8081. Le lien `routine-bmad://` n'était donc pas la cause (l'hypothèse de l'addendum précédent est remplacée).
- Correctif : Metro 8083 redémarré avec `TEMP`/`TMP` dédiés (cache séparé). Vérifié : le bundle de l'iPhone ne cite plus `KODJO-DISTANCE` et contient `./diagnostic-deplacement.tsx`. Metro 8081 n'a pas été touché ; son cache ne contient que des transformations faites avec ses propres chemins.
- Traces temporaires retirées (`git restore`) ; l'entrée du menu est conservée.

## Essai A dans la vraie Composition (10/12/2026)

- Retour de Hermann sur le prototype : en A, les cartes ne sautent pas, et le rendu n'est pas celui de la Composition. Le prototype n'est donc pas représentatif.
- B2 dans la vraie Composition : réécriture du placement de toute la séquence (12 566 lignes, 86 usages d'Animated). Choix de Hermann : « Essayer A sur la branche du prototype ».
- Cause visée : `prepareLayoutCommit` programmait la synchronisation native par `setTimeout(…, 0)`. Le rendu React d'un lâcher (mise à jour hors événement React) peut arriver après ce délai : la remise à 0 native part alors avant le montage du nouvel ordre. Hypothèse plausible, non démontrée sur appareil.
- Changement (`useAnimatedShift.ts`, primitive Animated conservée) :
  - `flushNativeStale()` : renvoie au pilote natif les valeurs posées côté JS, hors clés en animation ;
  - appelé après chaque rendu par un `useLayoutEffect` de `useAnimatedShiftRegistry` ;
  - le délai devient un filet de 1 000 ms si aucun rendu ne suit.
- Tests : `useAnimatedShift`, `compositionMotion`, `CompositionScreen.recette2composition` : 94/94. Lint OK.
- À vérifier sur iPhone (8083 contre 8081) : plus d'image de l'ancien ordre au lâcher ; aucun saut inverse (nouvel ordre avec les translations de l'aperçu) ; rails et fonds de Circuit continus.
