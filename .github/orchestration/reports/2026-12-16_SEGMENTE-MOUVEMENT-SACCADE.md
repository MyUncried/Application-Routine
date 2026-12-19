# 2026-12-16 — Contrôle segmenté : mouvement saccadé (recette du 15/12/2026)

## Mission

- **Demande de Hermann (recopiée)** : « Tout formats, le mouvement du contrôle segmenté es saccadé » (vidéo `ScreenRecording_12-15-2026_23-42-29_1.mp4`).
- **Branche / commit de départ** : `feat/formats-presentation-champs` @ `07dcd03e1`.
- **Périmètre demandé** : glissement du cadre de sélection des contrôles segmentés, tous formats.
- **Périmètre traité** : composant partagé `SegmentedControl` (cadre de sélection), utilisé par la ligne Mode et les autres segmentés.

## Constats (vidéo lue image par image, 10 images/s)

Composition, For time, carte de mouvement sans Mode. Hermann touche « Répétitions » :

1. le cadre apparaît sur « Distance », la première option, au lieu de l'option touchée ;
2. il glisse jusqu'à « Durée », y reste figé environ 0,8 s, le temps que le tiroir des paramètres se déploie (D-689) ;
3. puis il saute d'un coup sur « Répétitions ».

## Causes démontrées

- **Glissement calculé côté JS.** Le code utilisait `Animated.timing` avec `useNativeDriver: false`. Le déploiement du tiroir occupe le fil JS, l'animation s'y fige, puis saute à l'arrivée.
- **Départ de l'index 0.** Sans option choisie, la position du cadre restait à l'index 0. Au premier choix, le cadre glissait donc depuis la première option au lieu d'apparaître.

## PRESERVE / CHANGE / FORBIDDEN

| | Élément |
|---|---|
| **PRESERVE** | Positions, largeurs, hauteurs, couleurs et teinte de format du cadre ; tuiles ; durée du glissement (`MOTION_MOVE_MS`) ; cadre posé sans animation au premier rendu ; absence de cadre sans option, à surface propre ou signalée. |
| **CHANGE** | Animation du cadre portée par le fil UI (Reanimated, comme les autres objets animés de l'app) ; première sélection : cadre posé sur l'option choisie et apparition en fondu (`MOTION_FADE_MS`). |
| **FORBIDDEN** | Toute modification des options, des libellés, de l'ordre ou des règles d'affichage de la ligne Mode ; tout autre composant. |

## Modifications

- **`src/shared/ui/SegmentedControl.tsx`** :
  - `Animated.Value` remplacée par `useSharedValue` et `useAnimatedStyle` de Reanimated, avec `withTiming` (`MOTION_MOVE_MS` pour le glissement, `MOTION_FADE_MS` pour le fondu) ;
  - interpolation de la position et de la largeur par un petit worklet (`valueAtPosition`) ;
  - largeur au repos posée en style statique.
- **`src/shared/ui/__tests__/SegmentedControl.mouvement1512.test.tsx`** (nouveau) : sans option au départ, puis choix d'une option. Le test vérifie que le cadre apparaît en fondu (`withTiming(1, MOTION_FADE_MS)`), sans glissement.

Un premier essai avec `useNativeDriver: true` (Animated) a été abandonné. Il plantait (« Unable to find node on an unmounted component ») quand le cadre était démonté pendant une animation, et cassait 16 tests.

## Synchronisation code / documentation

**Classe A** : conformité à la règle générale des mouvements (Hermann, 06/12/2026, `src/shared/ui/motion.ts`) : « rien ne doit jamais se faire brusquement mais toujours en fondu ».

**Classe D** pour le passage à Reanimated (choix technique).

Aucun document modifié. Aucune ligne de cahier : le rendu des mouvements se vérifie en direct.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `jest src/shared/ui/__tests__/SegmentedControl` : 38/38.
- Suites `CompositionScreen.test`, `ExecutionParametersSheet.test`, `CompositionScreen.recette1`, `CompositionScreen.r7`, `CompositionScreen.mouvementsFormats0612`, `FormatModelScreen.tableauUnique` :
  - **avant la modification** : 7 échecs, 812 réussis ;
  - **après la modification** : les 7 mêmes échecs, 812 réussis.
- Ces 7 échecs sont antérieurs :
  - `ExecutionParametersSheet.test` AC7 et D-434 ;
  - le For time pause de `mouvementsFormats0612` ;
  - REWORK04 et la réhydratation dans `CompositionScreen.test` ;
  - `recette1` ;
  - `r7`.
- La série complète (83 suites) n'a pas été relancée jusqu'au bout : Claude Code l'a coupée pour manque de mémoire.

## Hypothèses non démontrées

Sous Jest, les effets d'un changement d'option ne se déclenchent pas toujours séparément du rendu initial. Le glissement d'une option à l'autre n'est donc pas couvert par un test automatique. Il reste à vérifier sur l'iPhone.

## À vérifier sur iPhone

Ligne Mode, ou tout segmenté d'un format déplié :

- premier choix sans Mode : le cadre apparaît en fondu sur l'option touchée ;
- changement d'option pendant le déploiement du tiroir : glissement continu, sans arrêt ni saut.

## Fichiers modifiés

- `src/shared/ui/SegmentedControl.tsx`
- `src/shared/ui/__tests__/SegmentedControl.mouvement1512.test.tsx`
- `.github/orchestration/reports/2026-12-16_SEGMENTE-MOUVEMENT-SACCADE.md`

## Commit final et état Git

Voir le message de commit ; ce commit est ensuite fusionné dans `integration/fortime-programmes-20261211`, puis poussé.
