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

## Confrontation avec l'analyse ChatGPT (`db5705198`, 10/12/2026)

Rapport lu : `.github/orchestration/reports/2026-12-10_COMPOSITION_SOUBRESAUT_ANIMATED_REANIMATED_ANALYSE.md` (branche `docs/analyse-soubresaut-composition-20261210`), sans changer de branche.

### A. Contexte au moment de la lecture

- Worktree `C:\Dev\KODJO-E4-PROTO`, branche `spike/e4-reanimated-deplacement`, HEAD `dfac12684` (essai A v1), qui contient le lot `b07648c8b`.
- Fichier en jeu : `src/features/sessions/useAnimatedShift.ts`.
- Résultat iPhone de l'essai v1 (vidéo `ScreenRecording_12-10-2026_08-06-16`, 55 i/s, un seul lâcher d'EMOM) : aucune image de l'ancien ordre au lâcher. En revanche, pendant le glisser, Death by reste sous EMOM environ 0,2 s, puis rejoint sa place après le lâcher (environ 0,3 s). Un seul essai : sans valeur causale.

### B. Confrontation (lecture de code)

| Point du rapport | Statut | Preuve |
|---|---|---|
| Chemin du geste : responder RN direct, priorité discrète | **Retenu, et c'est le chemin réel** | Cartes de la séquence : `handleTouchEnd` → `onDragEnd` (CompositionScreen.tsx, vers la l. 8027). Cartes de format et blocs : `useBlockDragGesture` → `onTouchEnd` / `onResponderRelease` → `finish` → `onEnd` (LayoutDragParts.tsx, l. 131-179). Pas de RNGH `.runOnJS(true)` pour le dépôt ; ma description à ChatGPT (« runOnJS ») était fausse. |
| Scénario a (timer avant le commit) | **Non applicable au chemin réel** | En priorité discrète, le rendu et ses layout effects ont lieu dans la tâche de l'événement. Le `apply` du layout effect synchronise les clés `nativeStale` des cibles et efface le timer (`clearNativeSyncIfIdle`) : le timer à 0 ms ne partait pratiquement jamais. |
| Scénario b (reset du layout effect avant le montage UIKit) | **Retenu comme hypothèse principale** | L'écrivain réel est `apply` (`if (this.nativeStale.delete(key)) shift.setValue(...)`), dans le layout effect, donc avant la fin de la tâche où le montage est demandé (scheduler moderne). |
| Essai v1 (`flushNativeStale` dans un layout effect) | **Réfuté comme correctif** | Il s'exécute après `apply`, dans la même phase : il ne retarde aucune écriture. L'absence de soubresaut dans la vidéo de 08:06 n'est donc pas expliquée par v1. |
| Consommation de `nativeStale` par un commit sans rapport | Risque faible | En priorité discrète, `settle.applied()` et `updateDraft` sont rendus dans le même commit. Seul un commit déjà en attente avant le dépôt pourrait s'intercaler. |
| Autres écrivains | Vérifiés | `pose` (carte lâchée, ancien layout, même tâche que la remise à 0 du doigt) : cohérent. `resyncNative` (onLayout après un changement de taille) : peut écrire pendant la fenêtre, neutralisé en v2. `reset` / `stopAll` : nouveau geste ou démontage, ils annulent la retenue. Repli de `setJsValue` : non emprunté (`__onAnimatedValueUpdateReceived` existe, AnimatedValue.js l. 293). |
| Scénario c (transformation périmée au changement de taille) | Restant à mesurer | Ne concerne que des vues qui changent de taille (fonds de Circuit) ; non concerné par la vidéo d'EMOM. |
| Moteur Animated actif | Restant à relever | Entrée de menu « Moteur Animated (e4) » ajoutée ; elle écrit les drapeaux dans le journal Metro. |
| B1 sans garantie, B2 sous conditions, poursuivre Animated | Retenu | Aucune migration engagée. |

### C. Ce qui change dans le correctif : essai A v2

- Pendant un dépôt (`prepareLayoutCommit` avec clés `nativeStale`), toutes les écritures natives du registre sont retenues :
  - poses de synchronisation dans `apply` ;
  - départs d'animation (`start`) ;
  - `resyncNative`.
- `flushNativeStale`, dans le layout effect du rendu, programme leur libération à la tâche JS suivante (`setTimeout(…, 0)`). Le montage du rendu a alors déjà été demandé : il est posté sur le fil principal à la fin de la tâche du rendu.
- `releaseDeferred` pose les valeurs natives, puis lance les départs, dans cet ordre. Une clé en attente de départ est posée à son point de départ.
- Filet de 1 000 ms si aucun rendu ne suit. `reset` et `stopAll` annulent la retenue.
- Limite : ce n'est pas une garantie d'atomicité. Le saut inverse est possible (nouvel ordre avec encore les translations de l'aperçu pendant une image) si les opérations natives arrivent sur le fil principal une image après le montage. Seule une coordination native avec le montage le garantirait, ce qui demande un nouveau client de développement : hors du périmètre de l'essai.

### E. Preuves

- Lecture de code : ci-dessus.
- Tests unitaires : `useAnimatedShift`, `compositionMotion`, `CompositionScreen.recette2composition` : 94/94. Deux tests adaptés à la retenue : `prepareLayoutCommit` et `prepareLayoutCommit(pose)`.
- Traces natives : aucune (impossibles sans nouveau binaire). Relevé JS des drapeaux du moteur : en attente.
- iPhone : en attente. Vidéos à 55-60 i/s, plusieurs lâchers vers le haut et vers le bas, à comparer au 8081. Rechercher l'image de l'ancien ordre (soubresaut) et l'image de double décalage (saut inverse).

## Retour de Hermann et comparaison historique (10/12/2026)

Hermann : « si tu ne vois pas le soubresaut et la disparition / apparition des cartes c'est que ton analyse vidéo n'est pas suffisamment précise. Elle existe entre deux exercices libres, entre plusieurs formats, sur une carte lourde ou plus légère (séance "Test saut simple"). Par ailleurs, sur une séance simple ce problème n'a pas toujours existé. »

- Correction de ma lecture de la vidéo de 08:06 : Death by masqué sous EMOM, puis réapparu en glissant, est bien le défaut (disparition / apparition) ; je l'avais pris à tort pour un retard. L'essai v1 n'a donc rien corrigé.
- L'essai v2 (retenue des écritures natives) n'est **pas enregistré** : il ne visait que la synchronisation du registre, pas l'origine du défaut. Sauvegardé hors dépôt (`scratchpad/e4v2_deferral.patch`). `useAnimatedShift.ts` est revenu à sa version du lot (`b07648c8b`), ce qui retire aussi v1.

### Comparaison historique (règle VNext)

- Parcours : déplacement d'une carte du niveau Séance (ou d'un Cycle), voisines décalées.
- Dernier succès comparable : avant le 04/12. Selon Hermann, le défaut n'existait pas sur une séance simple. Le rapport du 07/12 signale déjà qu'aucun clignotement n'était relevé avant `e4-deplacement@v2`.
- Premiers échecs conservés : `e4-deplacement@v2` (05/12, « les cartes sautent »), puis `@v3` (07/12, « les cartes déplacées disparaissent et réapparaissent »), `@v4` (09/12).
- Commit introduisant le mécanisme : `81e214b9d` (04/12, « liste à plat »). Avant ce commit, chaque élément rendait un tableau imbriqué dont la clé implicite était son rang : un élément dont le rang changeait était démonté et remonté. Ses vues natives naissaient à leur nouvelle place avec la translation portée par le rendu (0), dans la même transaction de montage. Depuis, les mêmes vues sont déplacées par Fabric et gardent leur translation native d'aperçu, remise à 0 par un autre canal (Animated natif) : c'est la course décrite par le rapport ChatGPT (scénario b et saut inverse).
- Le commit `81e214b9d` corrigeait la carte de format dépliée « coupée en deux » au lâcher (relue de zéro au remontage).
- Attribution : **plausible et forte** (mécanisme et chronologie concordent) ; non démontrée sur appareil.

### Essai v3 (branche spike) : remontage des seules voisines déplacées

- `useRemountDisplaced` (CompositionScreen.tsx, listes de la Séance et du Cycle) : quand un dépôt change l'ordre des mêmes éléments, chaque voisine dont le rang change reçoit une nouvelle génération de clé (`clé#n`), donc un remontage, comme avant le 04/12.
- L'élément saisi (`layoutElementHolds`) garde sa clé : le correctif de `81e214b9d` (carte de format non relue de zéro) est conservé pour lui.
- Pas de remontage lors d'un ajout ou d'une suppression (ensemble de clés différent), ni en dehors d'un dépôt.
- Hors périmètre de l'essai : les cartes à l'intérieur d'un Circuit (autre liste).
- Tests :
  - `CompositionScreen.recette2composition` et `CompositionScreen.deposeFormat0412` : verts.
  - 3 échecs **attendus par construction**. Ces tests imposent que les voisines ne soient pas remontées :
    - `CompositionScreen.lacherVoisines0712` (2 tests) ;
    - `CompositionScreen.deplacement0412` : « … même bloc (aucun démontage), e0 aussi ». Le bloc déplacé reste bien le même ; seule l'assertion sur la voisine e0 échoue.
  - Ils seront réécrits si l'essai est retenu, avant tout report sur le lot.
- Risques à observer sur iPhone :
  - une voisine qui est une carte de format dépliée peut être relue de zéro (une ou deux images sans ses mouvements) ;
  - aucune animation d'aperçu ne doit être perdue au lâcher.

## Essai v4 (10/12/2026)

- Résultats iPhone de v3 (Hermann) : séance simple à deux exercices libres « ok », puis « des fois ça marche, des fois non » ; séance à 4 formats : KO.
- Moteur relevé sur l'iPhone (journal Metro, `E4-MOTEUR`) : `bridgeless: true`, `cxxNativeAnimatedEnabled: false`, `useSharedAnimatedBackend: false`, `animatedShouldDebounceQueueFlush: false`, `enableFabricCommitBranching: false`. C'est le module Objective-C classique (`RCTNativeAnimatedTurboModule`), chemin étudié par le rapport ChatGPT.
- Vidéo `09-08-11` (59,99 i/s, 4 déplacements, le dernier KO), lue image par image de 10,45 à 11,13 s :
  - lâcher rapide d'Air squat, avant que Bitilasana ait commencé à s'écarter ;
  - à 10,767 s (une image), Air squat passe d'un coup de sa position sous le doigt à la première place : c'est la carte lâchée, non remontée en v3, qui saute ;
  - Bitilasana, remontée, apparaît à son ancienne place, cachée sous Air squat, puis glisse vers la deuxième place en 0,2 s (suite de son chemin, comportement prévu).
- v4 : l'élément saisi est remonté lui aussi, sauf s'il s'agit d'une carte de format dépliée (`expandedFormatKey`, pour conserver le correctif de `81e214b9d`).
- Tests : mêmes 3 échecs attendus par construction ; les autres verts. Lint : aucune nouvelle erreur.

## Résultat iPhone de v4 et journal (10/12/2026)

- Hermann : « Seul le déplacement lent sur séance simple fonctionne ». Lâcher rapide sur la séance simple, puis lent et rapide sur la séance lourde : KO. v4 ne corrige pas.
- Vidéo `09-21-52` (séance lourde, 59,99 i/s, lue image par image de 2,45 à 3,00 s) :
  - Death by, lâché rapidement au-dessus d'EMOM, saute en une image de la position du doigt à sa place ;
  - l'image d'avant, EMOM est absent de l'écran, puis il réapparaît sous Death by et glisse jusqu'à sa place.
- Vidéo `09-22-14` (séance simple, lue de 2,00 à 2,55 s) : pendant la saisie, Air squat reste environ 0,15 s cachée sous Bitilasana avant de s'écarter. Aucun saut au lâcher lent.
- Conclusion : la recréation des vues au lâcher (v3, v4) n'est pas une correction démontrée. Les essais à l'aveugle sont arrêtés.
- Commit `575df60f6` : journal `E4-TRACE` (lâcher, poses, `apply`, démarrages et fins d'animation, recréations), affiché dans le journal Metro 8083 en développement. En attente d'un lâcher rapide filmé et journalisé.

## Premier journal E4-TRACE (10/12/2026, vidéo `09-29-05`, séance lourde, Death by lâché rapidement au-dessus d'EMOM)

Journal (ms) :
- 47342 : début de l'animation de la voisine EMOM (bords du Circuit `2fff…`, cible +69) ;
- 47674 : lâcher, `translationY` −79 ;
- 47691 : pose native de Death by à −79 ;
- 47700-47701 : animation d'EMOM arrêtée en cours de route (`finished: false`), valeurs JS d'EMOM posées à 0 et de Death by à −10 ;
- 47727 : recréation de Death by et d'EMOM ;
- 47842-47846 : `apply` 168 ms après le lâcher, avec `apply.stale` (Death by −10, EMOM 0) ;
- 47903 : départ de l'animation de Death by (−10 → 0), puis fin à 48414.

Vidéo (59,99 i/s, de 1,95 à 2,77 s) :
- Death by : passage de la dernière position du doigt jusqu'à sa place (−10 pt, glissé en 0,5 s). Le journal l'explique entièrement.
- EMOM : à l'apparition de la nouvelle disposition, recul d'environ 13 px vers le haut, puis glissement vers le bas pendant environ 0,18 s. Le registre n'a relancé aucune animation pour EMOM : il l'a seulement posé à 0. Le mouvement observé ne vient donc pas des écritures du registre côté JS.
- Démontré : il existe un écart entre ce que le registre écrit et ce que l'iPhone affiche pour la voisine interrompue.
- Cause non démontrée : arrêt natif tardif, animation native poursuivie, ou translation périmée réappliquée par Fabric.
- Étape suivante, commit suivant : relevé image par image des valeurs natives de chaque clé pendant 900 ms après le lâcher (`E4-TRACE val`, par `addListener`).

## Relevé natif et cause démontrée (10/12/2026, vidéo `09-35-11` + journal)

Journal :
- 14037 : lâcher, −100,3 ;
- 14060 : pose native de Death by à −100,3 ;
- 14070 : valeurs JS de la disposition suivante (Death by −31,3, EMOM 0) ;
- 14095 : recréation des vues ;
- 14207-14211 : `apply.stale`, c'est-à-dire écriture native de ces valeurs dans l'effet de mise en page ;
- 14269 puis 14387 : le pilote natif renvoie d'abord les anciennes valeurs (EMOM 69, Death by −100,3), puis les nouvelles (0, −31,3).

Vidéo, lue image par image de 2,60 à 3,15 s :
- de +0,283 à +0,333 s (4 images, environ 67 ms), l'**ancienne** disposition est affichée avec les **nouvelles** translations : EMOM revenu à son ancienne place, Death by descendu de 31 pt sous la position du doigt ;
- à +0,350 s, la nouvelle disposition apparaît, puis Death by glisse jusqu'à sa place.

**Cause démontrée** (journal et vidéo concordants) : l'écriture native de `apply` sur les valeurs existantes, faite dans l'effet de mise en page, atteint les anciennes vues environ 4 images avant le montage Fabric de la nouvelle disposition. C'est le scénario « écriture native avant montage » du rapport ChatGPT. On voit aussi une image isolée à +0,133 s, carte tenue tout en haut, cause non analysée.

v5 (ce commit) : à la pose de la disposition suivante (`prepareLayoutCommit`), chaque clé native reçoit une **nouvelle** valeur `Animated.Value`, créée native et déjà à sa pose. Les vues recréées au lâcher (v3/v4) la portent dès leur montage. L'ancienne valeur n'est plus écrite, si bien que les anciennes vues restent en place jusqu'à leur retrait.

Limites :
- les vues non recréées qui changent de valeur (rails, carte de format dépliée) restent exposées au même décalage ;
- un composant mémorisé qui garderait l'ancienne valeur ne s'animerait plus : à vérifier sur iPhone.

Tests :
- `useAnimatedShift` : 19/19 ;
- suites `CompositionScreen*` : 765 réussis, 6 échecs ;
  - 3 échecs attendus par construction (`lacherVoisines0712` ×2, `deplacement0412`) ;
  - 3 échecs sans lien avec les animations (D-511 `numberOfLines`, R-7 couleur de fond, réhydratation T01-S10). Je les crois antérieurs, sans l'avoir vérifié sur la base.

## Complément ChatGPT (10/12/2026) : confrontation

### Référentiels

- Dépôt `MyUncried/Application-Routine`, branche `spike/e4-reanimated-deplacement`.
- Vidéos `09-21-52` et `09-22-14` : v4, `06d54e798582627228201378233a2c8b08d37a8f`. Le registre y est identique à `b07648c8b` (blob `576b3443…`).
- Rapport général ChatGPT : `db5705198` ; il n'intègre pas ce complément.
- Mes analyses portent sur les fichiers d'origine (59,99 i/s, numérotation par temps). ChatGPT a travaillé sur des copies à 30 i/s (512 × 1112), d'où ses numéros d'image.
- Vidéo de la preuve suivante : `09-35-11`, commit `82efd561a` (v4 + `E4-TRACE` + relevé `val`).

### Ce que je retiens

- v4 ne supprime pas le défaut, et le défaut existe avec deux exercices libres. Preuve visuelle, concordante avec mes lectures.
- Point 6 : les nouvelles clés React (v3, v4) laissent la même `Animated.Value` au registre. Lecture de code, confirmée. Une écriture sur cette valeur déplace aussi les anciennes vues encore affichées.
- Point 4 : à l'image fautive, le fond de sélection et « Enregistrer » sont encore présents. Ces indices visuels montrent que l'arbre affiché est encore l'ancien. Je n'en conclus pas que le brouillon React a été annulé puis réappliqué.
- Point 7 : la piste `restoreDefaultValues` est écartée. Je ne l'avais pas retenue.
- Point 8 : l'échec de v1 ne démontrait rien sur l'ordre des écritures. D'accord.

### Ce que mes traces tranchent (vidéo `09-35-11`)

- Traces JS :
  - aucun `timer.sync` au lâcher ;
  - ordre : `commit.pose` (14070), `remount` (14095), `apply.stale` (14207-14211).
  - Ici, l'écrivain qui consomme `nativeStale` est donc **`apply.stale`**, pas la minuterie.
- Preuve visuelle : pendant 4 images à 60 i/s (environ 67 ms), l'ancienne disposition est affichée avec les valeurs de la disposition suivante (Death by à −31,3 pt sous le doigt, EMOM à 0).
- Le seul appel JS qui écrit nativement −31,3 et 0 est `apply.stale`. `pose` avait écrit −100,3, et les `val` renvoyés par le pilote natif passent de (69 ; −100,3) à (0 ; −31,3).
- Conclusion **démontrée** par traces JS et preuve visuelle : la commande native d'`apply.stale` est appliquée aux anciennes vues avant que la nouvelle disposition soit visible.
- **Non démontré** :
  - l'ordre exact sur le fil principal (étiquettes des vues, transaction de montage) : pas de trace native UIKit ;
  - le cas de la séance simple (`09-22-14`) n'a pas été journalisé. Il est compatible mais non mesuré.

### Ce qui reste à mesurer

- Avec v5 : refaire un lâcher rapide journalisé, sur la séance simple et sur la séance lourde.
- Si le défaut persiste : identifiant de dépôt, ordres ancien et nouveau, générations, clés et écrivain par carte, comme ChatGPT le demande. Puis, si nécessaire, une corrélation native (étiquettes, écritures de transform, montage).
- L'image isolée à +0,133 s de `09-35-11` (carte tenue affichée tout en haut, pendant la saisie) n'est pas analysée.

### Impact sur le correctif

- v5 (`c32424519`) découle directement de l'écrivain identifié : la clé reçoit une nouvelle valeur native, et l'ancienne n'est plus écrite.
- Ce n'est pas une garantie. v5 protège les vues recréées au lâcher, pas les vues conservées (rails, format déplié).
- Pas de changement de primitive, pas de migration. Le changement de clé et `useLayoutEffect` ne sont présentés comme garantie dans aucune des versions.

## Résultat iPhone de v5 (10/12/2026)

- Hermann, séance lourde : « J'ai observé une fois un saut mais de nombreux tests de déplacement sont concluants ».
- Journal Metro depuis le rechargement : 28 lâchers. 102 poses de la disposition suivante, toutes sur une nouvelle valeur. **Aucun** `apply.stale` ni `timer.sync` : plus aucune écriture native sur une ancienne valeur au lâcher.
- Le saut isolé n'a été ni filmé ni rattaché à un lâcher : cause non analysée. Pistes possibles, non démontrées :
  - une vue conservée (rail, format déplié) ;
  - l'image isolée observée pendant la saisie dans `09-35-11`.
- Reste à faire : tester la séance simple, puis filmer le prochain saut pour le relier au journal.

## Séance simple : v5 sans effet, essai v6 (10/12/2026)

- Hermann, vidéo `09-50-09` : « Séance simple de nombreux sauts ».
- Journal : la séance simple n'a pas de disposition générale (`richLayout` nul). Ses rangées passent par `ActivityZoneList` avec des clés `rail:row:…`, et non `native|layout:…`.
- On n'y trouve ni `drop` ni `remount` : v3 à v5 ne s'appliquaient pas à ce chemin. À chaque lâcher, en revanche, on trouve `pose`, puis `commit.pose`, puis **`apply.stale`**. C'est le même écrivain que celui démontré sur la séance lourde (traces JS). Pas de nouvelle vidéo lue image par image pour ce chemin.
- v6 :
  - `ActivityZoneList` recrée les rangées (cartes, Points d'arrêt) dont le rang change, comme v3 ;
  - au dépôt seulement (`prepareLayoutCommit` avec une pose), toutes les clés reçoivent une nouvelle valeur. Une clé `rail:` reste JS jusqu'à sa première animation : sa translation part avec les propriétés du rendu, dans la même transaction que la mise en page ;
  - hors dépôt (feuille, placement), le comportement d'origine est conservé. Renouveler aussi dans ces cas cassait la fermeture de la feuille de paramètres (`recette1`).
- Tests :
  - 783 réussis, 7 échecs ;
  - attendus par construction : 3 tests de non-recréation, plus 1 test unitaire du registre (pose JS sur la même valeur au dépôt) ;
  - sans lien avec les animations : 3 (D-511, R-7, T01-S10).

## Résultat iPhone de v6 (10/12/2026)

- Hermann : « Globalement ça ne saute plus. Il arrive que ça saute, souvent au premier déplacement. »
- Journal depuis le rechargement :
  - 85 poses de dépôt, 31 recréations ;
  - **aucun** `apply.stale` ni `timer.sync`, sur les deux séances. L'écrivain identifié n'agit plus.
- Le saut résiduel n'a pas été filmé, et sa cause n'est pas analysée. Pistes non démontrées :
  - l'image isolée pendant la saisie (`09-35-11`, +0,133 s) ;
  - un premier rendu plus lent après le rechargement ;
  - le rechargement des images d'une rangée recréée.
- Une vidéo d'un premier déplacement fautif est demandée.

## Saut du premier déplacement : cause et essai v7 (10/12/2026)

Vidéo `10-20-29` (séance lourde, 5 déplacements), alignée sur le journal (début de la vidéo vers 29000 ms) :
- 1er lâcher : For time (Circuit `a357…`) montée de −64 pt au-dessus de Bitilasana.
  - Journal : `drop` à 31439, `pose` du bloc à −64 à 31446, puis `commit.pose` à 31478, environ 32 ms plus tard. Le calcul du dépôt (`runLayoutMove`) se fait entre les deux.
  - Vidéo à 60 i/s : à +0,300 et +0,317 s, deux images avec For time environ 48 px (64 pt) **au-dessus** de sa place. Elle recouvre « Compte à rebours », dans l'ancienne disposition (Bitilasana à sa position d'aperçu). Puis retour normal.
  - Lecture : la translation du registre (−64) et celle du doigt (−64, pas encore remise à 0) s'additionnent.
  - Lecture de code : `useBlockDragGesture.finish` remettait la translation du doigt à 0 **après** `onEnd`, c'est-à-dire après tout le calcul du dépôt, alors que `pose` écrivait au début.
  - Le moteur relevé (`animatedShouldDebounceQueueFlush: false`) ne regroupe pas les commandes natives : chacune part aussitôt. Ce point est déduit, il n'a pas été vérifié dans le code natif.
- Plausible : la durée du calcul du dépôt est plus grande au premier geste, d'où « souvent au premier déplacement ». Non mesuré.
- Côté carte (`handleTouchEnd`), le défaut inverse était possible : la remise à 0 du doigt partait **avant** le calcul du dépôt et la pose. Ce n'est pas observé dans cette vidéo.

v7 : `deferFingerReset`. Le geste (bloc et carte) confie sa remise à 0 au registre, qui l'exécute juste après l'écriture de `pose`. S'il n'y a pas de pose, le geste l'exécute lui-même après `onEnd`.

Tests : 798 réussis, 7 échecs, identiques à v6.
