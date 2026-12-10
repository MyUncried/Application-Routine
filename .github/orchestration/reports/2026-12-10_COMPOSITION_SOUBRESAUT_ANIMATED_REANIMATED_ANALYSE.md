# KODJO — Composition : soubresaut au dépôt et impact d’une migration vers Reanimated

## Identification, portée et statut

| Champ | Valeur |
|---|---|
| Mission | `COMPOSITION_SOUBRESAUT_ANIMATED_REANIMATED_ANALYSE` |
| Date | 10 décembre 2026, Europe/Paris |
| Auteur | ChatGPT, analyse des sources avec contre-lectures spécialisées |
| Destinataire | Claude Code, pour confrontation au correctif en cours |
| Dépôt | `MyUncried/Application-Routine` |
| Branche de référence de l’analyse | `feat/distance-lot-1-socle-exercice-libre`, au commit ci-dessous ; ce n’est pas une affirmation sur son HEAD actuel |
| Commit applicatif effectivement lu | `b07648c8b57860d8a9af93a2c2456f1011019a9f` |
| Branche documentaire de livraison | `docs/analyse-soubresaut-composition-20261210`, créée depuis le commit analysé |
| Mode / écrivain de cette livraison | `CLOUD` / ChatGPT ; autorisation explicite de Hermann de rédiger et déposer l’analyse |
| Périmètre modifié | Le présent rapport uniquement |
| Statut technique | Analyse de mécanismes étayée par les sources ; attribution du défaut iPhone NON VÉRIFIABLE sans traces natives |
| Correctif applicatif réalisé par cette mission | Aucun |
| Essai décrit par Hermann | Suppression du timer de synchronisation à 0 ms ; `flushNativeStale` dans un `useLayoutEffect` après chaque commit, avec filet à 1 000 ms |
| Vérification de cet essai | Code du nouvel essai non lu dans cette analyse ; résultat iPhone non disponible au moment de la rédaction |
| Commit de livraison du rapport | Le SHA du commit contenant cette version est communiqué avec le lien de remise ; il est également disponible dans l’historique Git du fichier |

Ce rapport restitue l’analyse communiquée à Hermann. Il ne constitue ni une décision de migration, ni un `PLAN_APPROVED` pour une refonte, ni une validation du correctif de Claude. Les autorisations de travail déjà données à Claude restent celles de sa mission en cours.

Le sujet est le déplacement et le dépôt des cartes de Composition. Le défaut d’ouverture du tiroir « Paramètres avancés » évoqué auparavant est un autre sujet ; ses essais et ses résultats ne prouvent rien sur le présent soubresaut.

### Niveaux de preuve

- **DÉMONTRÉ** : comportement établi dans les sources des versions citées, sous les conditions indiquées.
- **PLAUSIBLE** : mécanisme compatible avec le symptôme, sans preuve de son occurrence dans le binaire testé.
- **INDÉTERMINÉ / NON VÉRIFIABLE** : information nécessitant la version actuelle, une mesure ou une trace native.
- **PROPOSITION** : protocole de correction ou de vérification à évaluer ; aucune API inexistante n’est supposée disponible.

Une possibilité établie par le code natif n’est pas une preuve que cette possibilité a causé l’image observée. La validation visuelle sur iPhone et la lecture des sources sont deux preuves différentes.

## Synthèse pour Claude

1. **L’hypothèse principale est un échange non atomique entre disposition Fabric et translations natives.** Une remise à zéro appliquée alors que l’ancienne disposition est encore montée explique le retour visuel des voisines.
2. **Remplacer le timer par `useLayoutEffect` est un essai pertinent, mais pas une preuve d’atomicité.** Sous le scheduler moderne de RN 0.86.2, la demande de montage peut encore être en attente pendant les layout effects.
3. **La priorité du setter dépend du vrai chemin du geste.** RNGH `.runOnJS(true)` et un `onResponderRelease` RN direct ne donnent pas nécessairement la même lane. Le snapshot lu utilise encore des responders pour certains blocs.
4. **Même avec `DefaultLane`, le rendu ordinaire de cette version n’est normalement pas découpé en tranches concurrentes.** Une tâche peut attendre avant de commencer ; un timer JS ne peut pas interrompre un rendu synchrone déjà en cours.
5. **`onLayout` et le RAF JS ne sont pas des accusés de montage UIKit.** Ils ne suffisent pas à fermer la course.
6. **B1 ne fournit pas de garantie supplémentaire pour l’échange de coordonnées.** Une shared value écrite depuis JS reste asynchrone ; le commit hook Reanimated fusionne les propriétés déjà enregistrées, sans attendre une écriture encore en route.
7. **B2 retire cette course du chemin critique si les origines physiques restent stables.** Si React reprend ensuite le placement Yoga et remet les translations à zéro, le même problème est réintroduit.
8. **Recommandation : poursuivre l’essai Animated dans Composition et tracer le dépôt avant de migrer les 86 usages annoncés.** Une migration B1 uniquement motivée par ce soubresaut n’est pas justifiée par une garantie démontrée.

# Partie 1 — Cause

## 1. Contexte et éléments effectivement vérifiés

Versions déclarées dans le [package.json du commit analysé](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/package.json) : React Native 0.86.2, React 19.2.3, Reanimated 4.5.1, Gesture Handler `~2.32.0`, Worklets 0.10.1 et Expo SDK 57. Les flags du binaire iPhone ne se déduisent pas de ces seules dépendances.

Le [registre lu dans Git](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/useAnimatedShift.ts) comporte :

- une `Animated.Value` par clé ;
- des poses natives, des animations à pilote natif et un démarrage différé par microtâche ;
- une préparation de changement de layout avec valeurs JS seules et marquage `nativeStale` ;
- un `setTimeout(..., 0)` de synchronisation native ;
- un `apply` exécuté dans un layout effect ;
- une resynchronisation native après changement de taille ;
- un filtre de recopie native reposant sur une méthode privée.

Le transfert au lâcher est visible dans [CompositionScreen.tsx, L3398–3423](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/CompositionScreen.tsx#L3398-L3423). L’utilisation du registre et de la préférence de réduction des animations est visible aux [L4486–4494](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/CompositionScreen.tsx#L4486-L4494).

**Éléments fournis par Hermann, non reproduits par cette mission :** une image d’enregistrement à 24 i/s ressemble à l’ancien ordre sans translations, puis la suivante au nouvel ordre ; le petit prototype A à six cartes ne reproduit pas le défaut ; l’essai `flushNativeStale` est en cours. Les 86 usages constituent le périmètre annoncé, non un comptage exhaustif réalisé ici.

## 2. Invariant géométrique du dépôt

Pour une carte, dans un même repère de défilement :

```text
Y_visible = Y_layout + T_registre + T_doigt
```

Au dépôt, le changement de `Y_layout` doit être compensé par celui des translations. Cette relation est un raisonnement géométrique, pas une API particulière.

| État | Conséquence géométrique |
|---|---|
| Ancien layout + translations d’aperçu | Position d’aperçu cohérente |
| Nouveau layout + compensations adaptées | Continuité attendue après dépôt |
| Ancien layout + translations nulles | Retour visuel des voisines à leur ancienne place |
| Nouveau layout + anciennes translations d’aperçu | Double décalage temporaire |

La vidéo ne révèle pas directement les origines de layout ni les valeurs natives. Le diagnostic doit distinguer « positions ressemblant à l’ancien ordre » et « ancien layout natif avec transformations réellement nulles ».

## 3. Identifier le moteur Animated réellement exécuté

### 3.1 Configuration de base du tag RN v0.86.2

**DÉMONTRÉ dans les sources :**

| Flag | Défaut du tag | Portée utile pour ce diagnostic |
|---|---:|---|
| `cxxNativeAnimatedEnabled` | `false` | Nouveau module Animated C++ non activé par ce défaut |
| `useSharedAnimatedBackend` | `false` | Backend partagé non activé par ce défaut |
| `enableFabricCommitBranching` | `false` | Ne pas supposer le mécanisme de branches de commits actif |
| `overrideBySynchronousMountPropsAtMountingAndroid` | `true` | Protection explicitement Android ; ne démontre pas une protection iOS équivalente |
| `animatedShouldDebounceQueueFlush` | `false` | Pas de report `setImmediate` ajouté par ce flag au flush JS |

Sources : [ReactNativeFeatureFlagsDefaults.h](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h), [ReactNativeFeatureFlags.js](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/src/private/featureflags/ReactNativeFeatureFlags.js), [OverridesOSSStable](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsOverridesOSSStable.h).

Sur iOS Bridgeless, avec `cxxNativeAnimatedEnabled=false`, [shouldUseTurboAnimatedModule.js, L14–19](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Animated/shouldUseTurboAnimatedModule.js#L14-L19) choisit **NativeAnimatedTurboModule**. Le chemin pertinent est alors `RCTNativeAnimatedTurboModule.mm`, pas seulement l’ancien `RCTNativeAnimatedModule.mm`.

**INDÉTERMINÉ dans le client installé :** les overrides de flags, le fournisseur de modules et le chemin réellement exécuté. Relever notamment `global.RN$Bridgeless`, les flags natifs pertinents et le passage dans les fonctions instrumentées. Ne pas généraliser à iOS une annonce de synchronisation dont le flag concerné est Android.

### 3.2 Si le moteur C++ est activé

**DÉMONTRÉ :** le fournisseur standard crée `AnimatedModule` lorsque **les deux flags** `cxxNativeAnimatedEnabled` et `useSharedAnimatedBackend` sont vrais. Source : [DefaultTurboModules.cpp, L67–71](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/nativemodule/defaults/DefaultTurboModules.cpp#L67-L71).

Dans ce chemin :

- `start`, `stop` et `setAnimatedNodeValue` sont mis en file ; `finishOperationBatch` transfère le lot à `scheduleOnUI` : [AnimatedModule.cpp, L23–43 et L108–132](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/animated/AnimatedModule.cpp#L23-L43).
- Le gestionnaire traite les tâches lors de la collecte des modifications d’animation : [NativeAnimatedNodesManager.cpp, L1042–1058](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/animated/NativeAnimatedNodesManager.cpp#L1042-L1058).
- Le backend applique les propriétés nécessitant du layout par commit et les autres par mise à jour native directe : [AnimationBackend.cpp, L79–89 et L159–205](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/animationbackend/AnimationBackend.cpp#L79-L89).

**Conclusion limitée :** la chronologie Objective-C ci-dessous ne doit pas être transposée telle quelle à ce moteur. Aucun de ces passages n’associe automatiquement un reset à la transaction React précise du prochain `setState`. Le nom « backend partagé » n’est pas une preuve d’atomicité du dépôt.

## 4. Ordonnancement du chemin Objective-C normalement utilisé

### 4.1 Route des opérations Animated

**DÉMONTRÉ :** `Animated.Value.setValue` modifie sa valeur JS et envoie l’opération native lorsque la valeur est native. Le batch JS n’est pas une barrière de montage. Sources : [AnimatedValue.js, L197–210](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Animated/nodes/AnimatedValue.js#L197-L210), [NativeAnimatedHelper.js, L188–197](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/src/private/animated/NativeAnimatedHelper.js#L188-L197).

Les méthodes void du TurboModule passent par l’invocation native asynchrone : [RCTTurboModule.mm, L441–481](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/nativemodule/core/platform/ios/ReactCommon/RCTTurboModule.mm#L441-L481).

`startAnimatingNode`, `stopAnimation` et `setAnimatedNodeValue` utilisent `queueFlushedOperationBlock`, qui :

1. programme un bloc sur la file UIManager ;
2. ajoute l’opération ;
3. appelle `flushOperationQueues` ;
4. programme sur main les préopérations, puis les opérations, puis `updateAnimations`.

Source : [RCTNativeAnimatedTurboModule.mm, L112–136 et L255–308](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/NativeAnimation/RCTNativeAnimatedTurboModule.mm#L255-L308).

Le graphe finit par appeler la mise à jour native Fabric, qui peut écrire directement `layer.transform` : [RCTPropsAnimatedNode.mm, L60–72](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/NativeAnimation/Nodes/RCTPropsAnimatedNode.mm#L60-L72), [RCTMountingManager.mm, L285–330](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/RCTMountingManager.mm#L285-L330).

**Le terme `synchronouslyUpdateViewOnUIThread` décrit cette dernière étape sur main. Il ne signifie pas que l’appel JS `setValue()` attend un montage React ni qu’il a déjà modifié UIKit à son retour.**

### 4.2 `willMount`, `didMount`, préopérations et opérations

Le gestionnaire natif appelle dans cet ordre les notifications avant montage, les instructions de montage et les notifications après montage : [RCTMountingManager.mm, L252–270](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/RCTMountingManager.mm#L252-L270).

Cependant, les callbacks Animated `willMountComponentsWithRootTag` et `didMountComponentsWithRootTag` passent de main à UIManager puis reviennent sur main. Les `setValue`, `stop` et `start` disposent en outre de leur flush indépendant. Source : [RCTNativeAnimatedTurboModule.mm, L313–340](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/NativeAnimation/RCTNativeAnimatedTurboModule.mm#L313-L340).

**DÉMONTRÉ :** le nom des callbacks ne garantit pas que toute opération Animated attend le montage de la transaction React suivante. Le retour de `stopAnimation(callback)` concerne la valeur du nœud, pas un accusé de montage de la vue.

### 4.3 Pourquoi `useLayoutEffect` peut encore précéder le montage UIKit

**Chaîne établie dans les sources :**

1. React exécute les mutations du commit puis les layout effects : [ReactFabric-dev.js, L14444–14446](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Renderer/implementations/ReactFabric-dev.js#L14444-L14446).
2. `completeRoot` demande `mountSynchronously: false` : [UIManagerBinding.cpp, L480–485](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/uimanager/UIManagerBinding.cpp#L480-L485).
3. Le Scheduler transmet cette demande à `scheduleRenderingUpdate` : [Scheduler.cpp, L313–332](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/scheduler/Scheduler.cpp#L313-L332).
4. Sous Bridgeless, le scheduler moderne est sélectionné : [RuntimeScheduler.cpp, L26–31](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/runtimescheduler/RuntimeScheduler.cpp#L26-L31).
5. Le scheduler moderne conserve les callbacks dans `pendingRenderingUpdates` : [RuntimeScheduler_Modern.cpp, L187–194](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/runtimescheduler/RuntimeScheduler_Modern.cpp#L187-L194).
6. Il les traite après la tâche JS et son checkpoint de microtâches : [même fichier, L294–357](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/runtimescheduler/RuntimeScheduler_Modern.cpp#L294-L357).
7. La transaction iOS rejoint ensuite main, ou s’y exécute directement si l’appel s’y trouve déjà : [RCTMountingManager.mm, L187–202](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/RCTMountingManager.mm#L187-L202).

**Ordre possible, non mesuré dans l’application :**

```mermaid
sequenceDiagram
    participant R as React / JS
    participant F as Scheduler Fabric
    participant A as Files Animated
    participant U as UIKit
    R->>F: completeRoot du nouvel ordre
    F->>F: Conserver le montage en attente
    R->>A: useLayoutEffect et setValue(0)
    A->>U: Appliquer éventuellement le reset
    Note over U: Ancienne disposition encore montée
    R->>F: Fin de tâche et des microtâches
    F->>U: Monter la nouvelle disposition
```

**PLAUSIBLE :** les files Animated peuvent progresser avant que le montage soit posté sur main. Cela dépend de l’avancement des files et du thread d’exécution ; ce n’est ni systématique ni démontré sur l’iPhone concerné. Un argument FIFO sur main ne suffit pas lorsque la demande de montage n’y a pas encore été postée.

Sous le scheduler legacy, `scheduleRenderingUpdate` appelle immédiatement son callback ; il ne faut pas transposer ce comportement au scheduler moderne. Source : [RuntimeScheduler_Legacy.cpp, L182–189](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/runtimescheduler/RuntimeScheduler_Legacy.cpp#L182-L189).

### 4.4 De la mutation native à l’image présentée

Core Animation regroupe les modifications de couches dans des transactions. Plusieurs écritures natives peuvent donc être effectuées sans que leur état intermédiaire apparaisse à l’écran. Source : [Apple — CATransaction](https://developer.apple.com/documentation/quartzcore/catransaction).

**Conséquence pour la preuve :** démontrer « reset avant montage » ne suffit pas à démontrer « reset visible avant montage ». Il faut relier cette chronologie à une image présentée ou capturée. Une lecture isolée de `layer.transform`, un callback de montage ou un tick ne prouve pas à lui seul les pixels effectivement vus.

## 5. Priorité React, timer et concurrence

### 5.1 Cas du geste RNGH côté JS décrit par Hermann

RNGH `.runOnJS(true)` sélectionne la route JS et l’événement iOS est transmis comme DeviceEvent. Sources : [gesture.ts, L428–435](https://github.com/software-mansion/react-native-gesture-handler/blob/v2.32.0/packages/react-native-gesture-handler/src/handlers/gestures/gesture.ts#L428-L435), [attachHandlers.ts, L76–95](https://github.com/software-mansion/react-native-gesture-handler/blob/v2.32.0/packages/react-native-gesture-handler/src/handlers/gestures/GestureDetector/attachHandlers.ts#L76-L95), [RNGestureHandlerManager.mm, L455–465](https://github.com/software-mansion/react-native-gesture-handler/blob/v2.32.0/packages/react-native-gesture-handler/apple/RNGestureHandlerManager.mm#L455-L465), [eventReceiver.ts](https://github.com/software-mansion/react-native-gesture-handler/blob/v2.32.0/packages/react-native-gesture-handler/src/handlers/gestures/eventReceiver.ts).

`requestUpdateLane` traite les cas particuliers puis utilise `resolveUpdatePriority`, qui consulte la priorité React explicite, celle de l’événement Fabric et, à défaut, la priorité par défaut. Sources : [ReactFabric-dev.js, L12908–12920](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Renderer/implementations/ReactFabric-dev.js#L12908-L12920), [L15936–15950](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Renderer/implementations/ReactFabric-dev.js#L15936-L15950).

**Conclusion conditionnelle démontrée :** un setter ordinaire appelé directement par ce callback RNGH, sans transition ni contexte spécial, reçoit normalement `DefaultLane = 32`. « Hors événement React » ne suffit pas à déterminer universellement la priorité. `.runOnJS(true)` de RNGH et `runOnJS(fn)` depuis un worklet ne désignent pas la même route.

### 5.2 Différence avec les responders encore présents dans le snapshot Git

Le snapshot analysé expose `onResponderRelease` dans `useBlockDragGesture` : [LayoutDragParts.tsx, L123–181](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/LayoutDragParts.tsx#L123-L181).

**DÉMONTRÉ pour un setter direct dans la pile du `touchEnd` correspondant :** ce chemin hérite normalement d’une priorité discrète, donc `SyncLane = 2`, et non de la lane 32. Sources : [TouchEventEmitter.cpp, L94–101](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/components/view/TouchEventEmitter.cpp#L94-L101), [EventQueueProcessor.cpp, L56–96](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/core/EventQueueProcessor.cpp#L56-L96), [UIManagerBinding.cpp, L156–164](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/uimanager/UIManagerBinding.cpp#L156-L164).

Un report par timer, attente asynchrone ou transfert de runtime peut perdre ce contexte. `onResponderTerminate` peut provenir d’un autre événement ; ne pas généraliser la priorité discrète à tous les callbacks responder.

**À vérifier dans la version actuelle :** le chemin qui appelle réellement le setter du dépôt problématique. Un `GestureDetector` servant au swipe ne prouve rien sur le mécanisme du déplacement vertical. Le snapshot historique ne réfute pas une modification ultérieure vers RNGH.

### 5.3 Même DefaultLane ne signifie pas rendu découpé dans cette version

**DÉMONTRÉ :** le renderer RN 0.86.2 choisit normalement le rendu concurrent lorsque le masque `(lanes & 127)` est nul, hors cas particuliers. La lane 32 ne satisfait pas cette condition et passe normalement par `renderRootSync`. Source : [ReactFabric-prod.js, L8958–8968](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Renderer/implementations/ReactFabric-prod.js#L8958-L8968).

Une tâche de priorité par défaut peut néanmoins attendre avant de commencer : [ReactFabric-prod.js, L2187–2217](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/Renderer/implementations/ReactFabric-prod.js#L2187-L2217).

Ainsi :

- un timer peut être exécuté avant le démarrage d’un rendu planifié, selon les files et la priorité réelle ;
- il ne peut pas interrompre au milieu une tâche JS de rendu synchrone déjà en cours ;
- des opérations natives déjà émises peuvent continuer pendant ce rendu ;
- le batching React de setters ne constitue pas un accusé de montage UIKit.

**INFÉRENCE :** un rendu lourd peut agrandir une fenêtre de désynchronisation, mais ne crée pas lui-même un reset. Les 12 500 lignes d’un écran ne mesurent pas la durée de cette fenêtre. L’absence de soubresaut dans le prototype léger ne tranche pas la cause.

## 6. Classement des scénarios

| Scénario | Statut | Compatibilité avec le symptôme | Vérification discriminante |
|---|---|---|---|
| a. Timer émet le reset avant le commit React | PLAUSIBLE, surtout si rendu planifié en priorité par défaut ; non démontré dans l’application | Explique directement un ancien placement visible sans les translations d’aperçu | Horodatages du timer, de l’opération native réellement exécutée et du commit |
| b. Reset du layout effect exécuté avant montage UIKit | Possibilité établie par les sources ; occurrence PLAUSIBLE | Explique le même état et reste possible après suppression du timer | Commit React terminé, reset natif exécuté, puis transaction de montage |
| c. Recalcul d’une transformation périmée au changement de taille | Mécanisme natif DÉMONTRÉ ; attribution conditionnelle | À examiner pour les vues changeant de taille, notamment les surfaces de Circuit | Anciennes/nouvelles props, taille, transformation avant/après `updateLayoutMetrics` |
| d. Autre écrivain natif du registre | Chemins présents dans le code ; responsabilité INDÉTERMINÉE | Peut reproduire a ou b même après suppression du timer | Auteur de toute écriture : flush, apply, reset, resync, fallback, reprise |

### 6.1 Conditions nécessaires au scénario c

`updateProps` évite l’écriture de `transform` lorsque la clé est gérée par Animated, mais remplace tout de même `_props`. `updateLayoutMetrics` recalcule ensuite la transformation si la taille change, sans reprendre ce garde. Sources : [RCTViewComponentView.mm, L350–359](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L350-L359), [L611 et L654–657](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L611-L657).

Le montage applique les props avant les métriques : [RCTMountingManager.mm, L112–129](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/React/Fabric/Mounting/RCTMountingManager.mm#L112-L129).

Il faut montrer simultanément : des props périmées, leur remplacement dans `_props`, un changement de taille et l’absence de réparation avant présentation. Un simple déplacement à taille constante ne satisfait pas cette condition. Un changement de taille seul ne prouve pas que `_props` était périmé.

Si l’écriture fautive survient dans le montage complet du nouvel ordre, elle produit plus naturellement « nouvel ordre + mauvaise transformation ». Pour expliquer un ancien placement, rechercher aussi un montage intermédiaire ou une identification visuelle trompeuse de l’ordre natif.

### 6.2 Écrivains du registre à ne pas oublier

Le snapshot contient deux chemins particulièrement utiles à tracer :

- `resyncNative` retire la clé de `nativeStale` puis appelle `setValue(target)` : [useAnimatedShift.ts, L236–244](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/useAnimatedShift.ts#L236-L244).
- `setJsValue` retombe sur le vrai `setValue` natif si la méthode privée `__onAnimatedValueUpdateReceived` n’existe pas : [L457–461](https://github.com/MyUncried/Application-Routine/blob/b07648c8b57860d8a9af93a2c2456f1011019a9f/src/features/sessions/useAnimatedShift.ts#L457-L461).

Tracer aussi `apply`, `reset`, les arrêts, les reprises et les échos natifs. La suppression du timer ne prouve pas qu’aucun autre chemin ne peut écrire trop tôt.

**INFÉRENCE :** un défaut du transfert « valeur du doigt → registre » explique surtout la carte soulevée. Il explique moins naturellement le retour simultané de toutes les voisines ; il reste un invariant à vérifier séparément.

## 7. Évaluation de l’essai en cours

**PROPOSITION / appréciation :** remplacer le timer par un layout effect est pertinent pour rattacher le flush au commit React. La documentation RN recommande ce hook pour des mesures récentes et des ajustements dans la même frame ; elle ne promet pas une transaction commune avec Native Animated. Source : [RN 0.86 — Measuring the Layout](https://reactnative.dev/docs/0.86/the-new-architecture/layout-measurements).

Deux vérifications sont prioritaires :

1. **Le bon dépôt et le bon ordre.** Un effet après chaque commit peut rencontrer un commit sans rapport avec le réordonnancement préparé. Associer `dropId` et révision d’ordre attendue au flush pour qu’une autre révision ne consomme pas la préparation.
2. **Le filet de 1 000 ms.** Un délai écoulé ne prouve pas quelle disposition est montée. Définir le traitement d’un dépôt annulé, retardé ou ne produisant finalement aucun changement ; rendre ce chemin observable.

Ces identifiants sont une proposition de protocole applicatif, pas une nouvelle API React ou Animated.

**Saut inverse PLAUSIBLE :** le nouvel ordre peut être monté avant les compensations natives, laissant temporairement les translations d’aperçu sur les nouvelles origines. L’essai peut supprimer le défaut observé, déplacer sa fenêtre ou rester sans effet. Son résultat iPhone est NON VÉRIFIABLE dans cette mission.

## 8. Correctifs conservant Animated

### 8.1 Coordination native avec le montage — robustesse structurelle forte

**PROPOSITION, pas API publique identifiée :** préparer les compensations du dépôt et les appliquer dans la même séquence de montage sur main que la disposition correspondante, avant présentation d’un état intermédiaire. Traiter ensemble la carte, le doigt, les voisines, les rails et les bandes de Circuit, puis mettre le graphe à jour.

Aucune API publique lue ne fournit « associer ce lot Animated au commit React produit par ce setState ». Une intégration native spécifique doit identifier la disposition effectivement montée et neutraliser les préparations devenues obsolètes. Un callback `didMount` suivi d’un aller-retour sur d’autres files ne suffit pas.

- **Preuve attendue :** transaction identifiée, pose du lot et recalcul du graphe dans la même séquence native avant sortie, aucun autre écrivain concurrent.
- **Risque :** maintenance d’internals RN et build natif personnalisé.

### 8.2 Positions explicites à origines stables, en conservant Animated

**PROPOSITION robuste pour la course ciblée :** garder les origines stables et porter les positions par les valeurs animées. L’ordre métier React peut alors changer sans nécessiter un reset de compensation au même instant.

Le choix du modèle de placement et celui du moteur sont distincts. Cette architecture peut être envisagée avec Animated ; son coût de restructuration ressemble cependant à celui de B2.

### 8.3 Layout effect associé à la révision — premier essai proportionné

**PROPOSITION pragmatique :** conserver l’essai décrit, associer le flush au bon dépôt, centraliser les écritures natives et rendre le filet observable.

- **Preuve attendue :** disparition du défaut dans Composition avec chronologie du montage et des poses.
- **Risque :** absence de garantie générale d’atomicité ; variation selon charge et chemin du dépôt.

### 8.4 Lot de poses natives — utile mais insuffisant pour le layout React

Regrouper les poses évite certains états partiels entre registre, doigt et dépendances des rails. Cela ne crée pas une transaction commune avec React. Le batch de `NativeAnimatedHelper` vide sa propre file : [L188–197](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/src/private/animated/NativeAnimatedHelper.js#L188-L197).

### 8.5 `onLayout`, RAF ou délai — heuristiques, pas accusés de montage

**DÉMONTRÉ :** `ShadowTree` émet les événements de layout avant `mount` : [ShadowTree.cpp, L455–460](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/mounting/ShadowTree.cpp#L455-L460). Les événements sont construits depuis les métriques de layout et peuvent être coalescés : [BaseViewEventEmitter.cpp, L37–112](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/renderer/components/view/BaseViewEventEmitter.cpp#L37-L112).

Le RAF du runtime RN est implémenté dans cette version comme un timer de délai zéro : [TimerManager.cpp, L360–367](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/ReactCommon/react/runtime/TimerManager.cpp#L360-L367). Ne pas le confondre avec la boucle UI Worklets.

Ces reports peuvent améliorer un timing observé ou créer le saut inverse. Ils ne constituent pas une preuve de correction structurelle.

## 9. Instrumentation minimale sur iPhone

### 9.1 Échantillon et traces JS

**PROTOCOLE PROPOSÉ :** suivre d’abord la carte déplacée, deux voisines et un rail ou une surface de Circuit concernée. Utiliser un petit tampon mémoire, puis le vider après le geste ; éviter des logs console massifs par frame.

Chaque événement porte `dropId`, révision d’ordre, clé, auteur et `performance.now()`.

| Point JS | Données |
|---|---|
| Lâcher | Ancien/nouvel ordre, translation du doigt, chemin du geste |
| `prepareLayoutCommit` | Valeurs préparées, clés `nativeStale` |
| Timer / filet | Programmation, déclenchement, annulation |
| Layout effect | Révision du commit React concerné |
| `apply` / flush / `resyncNative` / `reset` | Auteur, clé, valeur demandée |
| Départ différé / écho | Identifiant d’animation, valeur reçue, rejet ou acceptation |
| `onLayout` / RAF | Repères secondaires, sans les qualifier de montage UIKit |

Une instrumentation temporaire de `requestUpdateLane` permet de lever directement l’incertitude de priorité pour le dépôt réel.

### 9.2 Quatre points natifs discriminants

Dans le chemin effectivement actif du build :

1. exécution réelle de `setAnimatedNodeValue` ;
2. application effective de la transformation à la vue ;
3. début et fin du montage portant le nouvel ordre ;
4. `updateLayoutMetrics` des vues suivies : taille précédente/nouvelle et transformation avant/après.

Pour le chemin Objective-C, les points sont dans `RCTNativeAnimatedNodesManager`, `RCTMountingManager` et `RCTViewComponentView`, cités plus haut. Relever les tags natifs et les identifiants de transaction disponibles ; ne pas assimiler un log de demande JS à l’exécution native.

Utiliser une horloge native commune pour ces traces. Ne pas soustraire directement ses valeurs à `performance.now()` sans calibration. Les identifiants d’opérations permettent déjà de relier les deux chronologies. Un échantillonnage léger via `CADisplayLink` peut compléter les traces, sans être qualifié d’accusé de pixels présentés.

| Chronologie constatée | Attribution étayée |
|---|---|
| Reset exécuté avant commit React | Scénario a |
| Commit React, reset natif, puis montage | Scénario b |
| Transform remplacé dans `updateLayoutMetrics` sans reset correspondant | Scénario c |
| Montage du nouvel ordre puis compensations | Fenêtre du saut inverse |

### 9.3 Vidéo et preuve visuelle

Une image d’un enregistrement à 24 i/s ne prouve pas une seule frame physique à 120 Hz. Utiliser une fréquence de capture supérieure si disponible, voire une caméra externe rapide, et contrôler la fréquence réelle du fichier.

**Preuve recherchée :** une image incohérente associée à un ordre natif connu et à des transformations mesurées. Comparer des builds et des scènes comparables ; distinguer diagnostic, développement et release. Les traces JS et `onLayout` seuls ne suffisent pas.

# Partie 2 — Impact Reanimated

## 10. Synchronisation des shared values et commits React

### 10.1 Écriture depuis JS

**DÉMONTRÉ :** dans Reanimated 4.5.1, le setter depuis le runtime RN programme la modification avec `scheduleOnUI`. L’API `.set()` ne crée pas une transaction React : [mutables.ts, L69–81 et L198–225](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/mutables.ts#L198-L225).

L’exemple conceptuel suivant contient deux opérations distinctes :

```ts
compensation.value = nextCompensation;
setOrder(nextOrder);
```

La documentation confirme l’asynchronisme d’une écriture depuis JS et la synchronie d’une écriture exécutée sur UI : [useSharedValue — Remarks](https://docs.swmansion.com/react-native-reanimated/docs/core/useSharedValue/).

### 10.2 Ce que garantit et ne garantit pas le commit hook

`ReanimatedCommitHook` collecte les propriétés **déjà présentes dans le registre**, les fusionne au ShadowTree du commit React et organise la pause des commits Reanimated pendant la coordination de ce commit React avec son montage. Le mount hook réautorise ensuite ces commits ; il ne s’agit pas d’une pause pendant tout le geste. Sources : [ReanimatedCommitHook.cpp, L89–104](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/Common/cpp/reanimated/Fabric/ReanimatedCommitHook.cpp#L89-L104), [UpdatesRegistry.cpp, L177–197](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/Common/cpp/reanimated/Fabric/updates/UpdatesRegistry.cpp#L177-L197), [ReanimatedMountHook.cpp, L53–59](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/Common/cpp/reanimated/Fabric/ReanimatedMountHook.cpp#L53-L59).

**DÉMONTRÉ :** ce mécanisme de réconciliation existe. **NON DÉMONTRÉ :** une attente automatique d’un setter JS, de son mapper UI ou des compensations du prochain ordre métier.

Reanimated peut également produire son propre commit de ShadowTree avec `mountSynchronously: true`. Cela décrit son commit, pas une transaction commune avec le prochain commit React : [ReanimatedModuleProxy.cpp, L1039–1093](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/Common/cpp/reanimated/NativeModules/ReanimatedModuleProxy.cpp#L1039-L1093).

### 10.3 Flags et chemin synchrone iOS

| Flag Reanimated | Défaut 4.5.1 | Portée |
|---|---:|---|
| `IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS` | `false` | Certaines props sans layout peuvent passer directement aux vues si activé |
| `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS` | `true` | Limite la fusion du registre aux commits concernés |
| `FORCE_REACT_RENDER_FOR_SETTLED_ANIMATIONS` | `true` | Synchronisation périodique ultérieure des styles stabilisés, pas protocole de dépôt |
| `USE_ANIMATION_BACKEND` | `false` | Autre chemin d’intégration si activé ; à identifier dans le binaire |

Source des valeurs : [staticFlags.json au tag 4.5.1](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/featureFlags/staticFlags.json). Ces valeurs ne prouvent pas les overrides de l’application installée.

La séparation des mises à jour directes et de celles restant à committer est visible dans [ReanimatedModuleProxy.cpp, L1006–1023](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/Common/cpp/reanimated/NativeModules/ReanimatedModuleProxy.cpp#L1006-L1023).

La [documentation des feature flags](https://docs.swmansion.com/react-native-reanimated/docs/guides/feature-flags/) précise que les mises à jour synchrones directes et celles de `ShadowTree::commit` ne sont pas synchronisées, avec une possibilité d’incohérence sur une frame. La section iOS reprend ces limites. La documentation en ligne peut évoluer ; les défauts de version sont donc cités séparément dans le fichier du tag.

**Conclusion :** appliquer plus vite une transformation ne garantit pas son atomicité avec un changement d’origine Yoga.

## 11. Comparaison B1 / B2

### 11.1 B1 : mêmes layouts, valeurs remplacées

**Conclusion déduite des mécanismes : B1 ne supprime pas le soubresaut par construction.**

Deux ordres restent possibles :

- les nouvelles compensations sont appliquées au layout encore ancien ;
- React monte le nouvel ordre avec les anciennes propriétés déjà présentes dans le registre.

B1 peut changer la fréquence du défaut, améliorer certains comportements ou éviter un problème particulier du graphe Native Animated. Une réussite ne se déduit pas de l’API utilisée.

Passer en plus les gestes sur UI peut améliorer le suivi lorsque JS est occupé, mais ne ferme pas la course si React change toujours les origines physiques au lâcher.

### 11.2 B2 : géométrie portée par le modèle UI

**Conclusion par construction, sous conditions :** cette architecture retire la nécessité d’échanger simultanément origine Yoga et compensation.

Conditions :

- origines stables des enveloppes ;
- positions visibles provenant du modèle d’animation ;
- nouvel ordre React sans déplacement de ces origines ;
- rails, bornes de Circuit et positions issus du même état géométrique ;
- aucun transfert final réintroduisant nouveau layout Yoga et remise à zéro ;
- identité et présence des vues préservées ou explicitement gérées lors des déplacements entre conteneurs.

Une enveloppe toujours à `top: 0`, traduite vers sa position absolue, illustre le principe. Une enveloppe dont React change `top`, avec compensation temporaire, conserve le problème de B1.

Le changement de parent React est un point majeur pour Circuit/Cycle/séquence : une clé stable ne suffit pas à garantir la conservation d’un composant ailleurs dans l’arbre. Source générale : [React — Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state). Son impact exact dans Composition doit être vérifié.

B2 implique de gérer hauteurs variables, étendue du ScrollView, insertions/suppressions, z-order, accessibilité et remontages. Ce sont des travaux à concevoir, pas des capacités déjà démontrées du prototype à six cartes.

## 12. Équivalence des briques

| Brique Animated | Reanimated | Limite à conserver |
|---|---|---|
| Valeur par élément | `SharedValue`, `useSharedValue` ou `makeMutable` selon propriétaire | Instance stable par ID et nettoyage |
| `add` / `subtract` | Expression dans `useAnimatedStyle` ou `useDerivedValue` | Origine stable et bons voisins |
| Interpolation | `interpolate` et calculs worklet | Reproduire bornes, extrapolation et origine |
| `timing` | `withTiming` | Durée et courbe explicites |
| `__makeNative` | Pas de conversion équivalente du graphe Animated à demander | Styles et vues correctement attachés |
| Filtre de recopie native privé | Le filtre spécifique Native Animated disparaît | Toujours invalider callbacks métier tardifs |
| Démarrage en microtâche | Plus nécessaire pour la raison spécifique du graphe Animated | Le démontage et l’identité restent à traiter |
| Resynchronisation après taille | À réévaluer selon chemin Reanimated actif | Aucune promesse générale d’absence de conflit de props |

### 12.1 Dépendances et registre dynamique

`useDerivedValue` crée un mapper dont la sortie est enregistrée ; les mappers sont triés selon leurs dépendances. Sources : [useDerivedValue.ts, L66–78](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/hook/useDerivedValue.ts#L66-L78), [mappers.ts, L31–110](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/mappers.ts#L31-L110).

**Piège précis :** l’extraction des entrées parcourt tableaux et objets simples, pas les `Map`. Un `Map<ID, SharedValue>` peut rester un registre JS ; sa seule capture dans un worklet ne suffit pas à déclarer ses dépendances. Passer les shared values concernées. Source : [mappers.ts, L178–193](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/mappers.ts#L178-L193).

`makeMutable` ne fournit pas à lui seul le nettoyage React de `useSharedValue`. Le registre doit conserver l’instance, annuler les animations devenues inutiles et retirer les références. Source : [useSharedValue.ts, L24–40](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/hook/useSharedValue.ts#L24-L40).

### 12.2 Arrêt et reprise depuis UI

Exemple conceptuel dans un worklet de début de geste :

```ts
cancelAnimation(positionY);
startY.value = positionY.value;
```

L’annulation depuis UI est immédiate ; depuis JS elle est planifiée. Source : [animation/util.ts, L584–595](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/animation/util.ts#L584-L595).

Cela évite le protocole particulier arrêt natif, recopie JS puis filtrage d’écho. Cela n’autorise pas à ignorer un dépôt obsolète ou un callback métier d’une animation précédente.

### 12.3 `propKeysManagedByAnimated` après migration

**Nuance démontrée :** Reanimated n’utilise pas exactement le même ownership permanent que Native Animated. Son wrapper iOS sauvegarde les clés gérées, appelle la mise à jour RN, puis restaure l’ancien ensemble. Source : [REANodesManager.mm, L161–174](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/apple/reanimated/apple/REANodesManager.mm#L161-L174).

Une migration complète peut éviter une dépendance particulière à ce mécanisme ; elle ne démontre pas l’atomicité du changement d’ordre. Un ensemble préexistant est conservé par le wrapper. Mélanger les deux moteurs sur le même `transform` nécessite une analyse spécifique, non réalisée ici.

## 13. Gestes UI, autoscroll et verrouillage

RNGH choisit Reanimated lorsque les callbacks définis sont reconnus comme worklets et que `.runOnJS(true)` n’est pas demandé : [gesture.ts, L428–435](https://github.com/software-mansion/react-native-gesture-handler/blob/v2.32.0/packages/react-native-gesture-handler/src/handlers/gestures/gesture.ts#L428-L435). Retirer cette option ne rend pas automatiquement utilisables sur UI toutes les fonctions métier capturées.

**PROPOSITION :** suivre le doigt, calculer l’aperçu et animer sur UI ; conserver les mises à jour métier React côté JS et leur transmettre les décisions nécessaires sans aller-retour par image.

Le `scrollTo` Reanimated passe par `dispatchCommand`, qui retourne sans action lorsqu’il s’exécute dans le runtime RN : [scrollTo.ts, L27–34](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/platformFunctions/scrollTo.ts#L27-L34), [dispatchCommand.ts, L23–47](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/platformFunctions/dispatchCommand.ts#L23-L47).

L’autoscroll UI nécessite une référence valide et les données de doigt, offset réel, viewport, étendue et vitesse. Une boucle UI proposée doit utiliser le temps écoulé, sans supposer une durée fixe par frame.

**INDÉTERMINÉ dans le correctif courant :** le propriétaire et les écrivains de `scrollEnabled`, l’arbitrage du pan natif et la remise à zéro du verrou. Vérifier activation, fin, annulation, échec et démontage. Ne pas ajouter une écriture impérative concurrente d’une prop React sans examiner leur interaction. Tester ensemble l’autoscroll programmatique et l’interdiction du scroll tactile.

## 14. Coût, performances, Jest et mouvement réduit

### 14.1 Coût et performances

**Estimation qualitative, non chiffrage :** B1 touche le graphe, les styles, les reprises et les tests ; B2 ajoute la gestion de la géométrie imbriquée et des hauteurs dynamiques. Les 86 usages ne se réduisent pas à changer un constructeur.

Native Animated pilote déjà les animations natives via une boucle native, notamment `CADisplayLink` : [RCTNativeAnimatedNodesManager.mm, L440–470](https://github.com/react/react-native/blob/v0.86.2/packages/react-native/Libraries/NativeAnimation/RCTNativeAnimatedNodesManager.mm#L440-L470). Reanimated permet ici surtout de déplacer aussi la logique de geste et de positionnement vers UI.

**NON VÉRIFIABLE sans profilage :** le gain global de performances. Mesurer mappers réellement exécutés, recalculs, dépendances et commits ; ne pas déduire un gain du seul nombre de valeurs. Dériver rails et bandes des positions courantes, pas seulement des cibles, et contrôler le changement de prédécesseur au dépôt.

### 14.2 Tests Jest

Les shared values ne sont pas illisibles depuis JS. Leur lecture peut devoir attendre UI et leur écriture depuis JS n’a pas la sémantique d’une variable locale immédiatement à jour. Source : [mutables.ts, L198–225](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/mutables.ts#L198-L225).

Le mock livré dans 4.5.1 simplifie fortement le comportement : `useDerivedValue` calcule une fois, `withTiming` retourne la cible et appelle son callback immédiatement, `cancelAnimation` est vide et `makeMutable` est l’identité. Source : [mock.ts, L84–92, L124–150 et L308–314](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/mock.ts).

Adapter les tests concernés selon le mock réellement utilisé. Tester les calculs, ordres, identités et invalidations de dépôts ; ne pas utiliser ces mocks comme preuve de continuité native ou de synchronisation Fabric.

### 14.3 Durées, courbes et accessibilité

`withTiming` fournit `duration`, `easing` et `reduceMotion`, avec `ReduceMotion.System` par défaut. Les défauts de durée et de courbe ne doivent pas remplacer implicitement ceux de l’application. Source : [timing.ts, L18–32 et L87–99](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/animation/timing.ts#L18-L32).

Conserver explicitement les durées de 320 à 800 ms et les courbes demandées. Lorsque le mouvement est réduit, l’animation peut atteindre immédiatement sa cible : [animation/util.ts, L499–515](https://github.com/software-mansion/react-native-reanimated/blob/4.5.1/packages/react-native-reanimated/src/animation/util.ts#L499-L515).

**Déduction :** le protocole de dépôt et de fin ne doit pas dépendre de l’écoulement d’une durée non nulle. Inclure mouvement réduit, interruption et reprise dans la vérification des trois options.

## 15. Recommandation et prototype de décision

**Recommandation technique, non décision de migration :** poursuivre d’abord le correctif Animated dans Composition, avec l’instrumentation ciblée. B1 uniquement motivée par ce soubresaut n’apporte pas la garantie recherchée. Considérer B2 si le transfert reste instable ou si le projet souhaite aussi déplacer la logique du geste vers UI et accepte la gestion explicite de toute la géométrie.

Le prototype représentatif doit conserver :

- le vrai registre et le vrai chemin de lâcher ;
- des hauteurs hétérogènes et du contenu représentatif ;
- un Circuit avec fond, en-tête, bas et rails ;
- un transfert entre conteneurs lorsqu’il existe ;
- l’autoscroll et son verrou ;
- le dépôt pendant que les voisines bougent encore ;
- la reprise immédiate, l’annulation et le mouvement réduit ;
- un build et un iPhone comparables à ceux du défaut.

**Critère de preuve :** reproduire d’abord le défaut en A dans cette scène, ou utiliser directement Composition comme banc d’essai, puis démontrer sa disparition avec le correctif. Un prototype A sans défaut ne permet pas d’attribuer sa correction à B1 ou B2.

## 16. Points à confronter par Claude à son travail actuel

1. Identifier son HEAD, ses modifications locales pertinentes et le chemin exact de dépôt ; ne pas revenir au commit historique du rapport.
2. Lire son implémentation réelle de `flushNativeStale`, son ordre relatif à `apply` et le traitement du filet à 1 000 ms.
3. Vérifier si un commit sans changement d’ordre peut consommer `nativeStale`.
4. Recenser tous les écrivains des valeurs concernées, notamment `resyncNative`, `reset` et le fallback de `setJsValue`.
5. Identifier le pilote natif et les flags effectivement actifs dans le binaire ; ne pas les inférer de l’installation de Reanimated.
6. Mesurer le chemin et la priorité du setter réel ; ne pas supposer DefaultLane pour un responder direct.
7. Examiner les changements de taille uniquement pour les vues susceptibles du scénario c.
8. Proposer le plus petit contrôle discriminant restant, puis poursuivre le correctif déjà autorisé dans son périmètre.
9. Séparer résultats de code, tests unitaires, traces natives et validation iPhone ; ne pas convertir une absence de reproduction en preuve causale.
10. Si une migration ou une refonte devient nécessaire, présenter le blocage, le périmètre et les risques selon le protocole de changement du projet ; ce rapport ne l’autorise pas implicitement.

## 17. Livraison documentaire, contrôles et limites

### Périmètre demandé et traité

La demande est une restitution Markdown de l’analyse, son dépôt dans GitHub et un prompt de prise de connaissance pour Claude. Le seul fichier livré est :

`.github/orchestration/reports/2026-12-10_COMPOSITION_SOUBRESAUT_ANIMATED_REANIMATED_ANALYSE.md`

Ce rapport est informatif et technique. Il n’introduit aucune nouvelle règle fonctionnelle, décision produit ou décision de migration. La propagation normative vers PRODUCT, INDEX, MVP, modèle de données, API, registre des décisions ou Figma n’est donc pas applicable à cette restitution. Aucune conformité générale de ces corpus n’est déclarée.

### Preuves disponibles et absentes

| Axe | Statut | Évidence / limite |
|---|---|---|
| Registre historique | VÉRIFIÉ sur le commit cité | Timer à 0 ms, layout effect, `resyncNative` et fallback lus |
| Sources RN / Reanimated / RNGH | VÉRIFIÉ pour les passages cités | Tags explicitement versionnés ; comportement conditionné aux flags |
| Correctif `flushNativeStale` courant | NON VÉRIFIABLE ici | Décrit par Hermann ; code de cet essai non lu |
| Ordonnancement du binaire iPhone | NON VÉRIFIABLE ici | Aucune trace native du dépôt réalisée |
| Résultat visuel du correctif | NON VÉRIFIABLE ici | Aucun essai iPhone exécuté par cette mission |
| Attribution unique de la cause | NON VÉRIFIABLE ici | Hypothèses classées, instrumentation proposée |
| Modification applicative | Aucune | Mission limitée à la publication du rapport |

**Tests applicatifs : aucun exécuté ; non applicable à une restitution documentaire seule.** Les contrôles de publication portent sur le Markdown, l’UTF-8, les références, la contre-lecture et le delta Git documentaire. Ils ne sont pas des tests du correctif.

**Seconde passe documentaire :** deux contre-lectures spécialisées indépendantes de la rédaction ont contrôlé les sections priorité/scheduling et Reanimated/B1/B2. Aucun bloquant n’a été relevé dans ces périmètres. Les formulations sur la durée de pause des commits Reanimated et sur les effets attendus des options ont été précisées à leur suite. Les contrôles locaux ont vérifié l’encodage UTF-8, l’absence de caractères dégradés, la fermeture des blocs de code, la séparation des titres/listes et la forme des 75 liens Markdown. Ce contrôle de forme ne prétend pas revalider en direct la disponibilité de chaque URL externe.

Le commit exact et l’état distant après publication doivent être communiqués dans le message de remise. Le dépôt se fait sur une branche documentaire dédiée, depuis la référence analysée, pour permettre une lecture par lien ou `git show` sans changer la branche de travail de Claude. Aucun merge, reset, rebase ni changement de branche de développement n’est nécessaire à la prise de connaissance.

## 18. Tableau de synthèse

| Option | Supprime le soubresaut ? | Coût | Risque principal | Preuve nécessaire |
|---|---|---|---|---|
| Animated : layout effect associé à la révision attendue | Peut le supprimer ; aucune garantie générale d’atomicité | Faible à modéré | Reset avant montage ou double décalage après montage | Traces natives et répétitions dans Composition |
| Animated : reset après `onLayout`, RAF ou délai | Pas de garantie | Faible | Déplacer la fenêtre sans la fermer | Ne pas confondre callback reçu et montage achevé |
| Animated : poses et montage coordonnés dans une même séquence native | Empêche cette course si le protocole est correctement réalisé ; effet sur le défaut réel à vérifier | Modéré à élevé | Maintenance des internals, correspondance avec le bon dépôt | Montage et compensations appliqués ensemble avant présentation |
| Animated : origines stables et positions explicites | Retire le transfert layout/translation ciblé ; effet sur le défaut réel à vérifier | Élevé | Géométrie, conteneurs, scroll et remontages | Ordre React sans effet sur les origines physiques |
| Reanimated B1 : mêmes layouts, valeurs remplacées | Non garanti ; conserve la course structurelle | Modéré à élevé | Migration large sans résolution de la synchronisation | Prototype reproduisant A puis chronologie de dépôt corrigée |
| Reanimated B1 avec gestes UI | Peut améliorer le chemin du geste sans garantir le dépôt | Élevé | Transfert final vers le layout React et coordination du scroll | Vérifier séparément suivi du doigt et changement d’ordre |
| Reanimated B2 : positions entièrement portées par UI | Retire cette course par construction sous les conditions du §11.2 ; effet sur le défaut réel à vérifier | Élevé | Hauteurs, rails, Circuits/Cycles, identité des vues, accessibilité | Prototype représentatif avec géométrie et identité stables pendant le dépôt |
