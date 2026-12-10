# 2026-12-09 — RECETTE-0912-COPIE-RESULTAT-REPLI

## Identifiant et objectif

Recette iPhone du 09/12/2026, Hermann :
1. « lorsqu'on copie un exercice, il faut retirer l'information "(copie N)" dans le titre de l'exercice. Il n'est plus nécessaire de changer le nom. »
2. « Vérifie si l'affichage de "Résultat mesuré" ne doit pas être adapté aussi, car je me rends compte que l'animation n'est pas en mode tiroir. » (vidéo `ScreenRecording_12-09-2026_11-43-45_1.mp4`)
3. Repli d'une carte : « d'abord on ferme totalement le tiroir sans bouger la carte, puis lorsqu'il est refermé on peut repositionner le compte à rebours en haut si on peut voir toute la composition uniquement, sinon il ne faut rien bouger d'autre. »
4. « l'option glisser gauche "Dupliquer" une carte d'exercice est inactive » — précisé : exercice libre hors Circuit ou dans un Cycle, rien ne se passe à l'écran, mais la copie est enregistrée ; dans un Circuit, la copie apparaît.

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre`, `a95233ca9` (PR #468, sans fusion).

## 1. Copie sans « (copie N) »

- `duplicateActivity` (`composition.ts`) : la copie ne reçoit plus de numéro de copie et n'hérite pas de celui de sa source ; titre identique à la source. Les copies déjà enregistrées gardent leur numéro (non demandé). Duplication de Séance inchangée.
- Classe B. Annotations datées (texte d'origine conservé) : registre D-124 (ch07), RM-021 et règle de duplication (ch10), contrat d'écran de la Composition (ch13).
- Tests : assertions de numérotation remplacées (annotées) dans `composition.test`, `SessionDraft.test`, `sharedCorrection.a13.test`, `CompositionSaveFlow.integration.test` ; trois cas de numérotation passés en `it.skip` « [remplacé le 09/12/2026] ».

## 2. « Résultat mesuré » en tiroir (commit `766bab842`)

- Exercice libre déplié (en place) : la ligne est portée par `DrawerReveal` (tiroir commun, 800 ms), comme « Paramètres avancés » ; posée ouverte avec la carte (`appearOpen`) ; séparateur immobile au-dessus (`fixedTop`, recette du 08/12). Feuille hors exercice libre déplié : inchangée.
- Garde de suivi (`useDrawerLayoutFollow`) armé au rendu qui montre ou retire la ligne, libéré à la fin du tiroir ; transmis à toutes les vues de la feuille par `DrawerFollowContext` (les lignes sous le tiroir suivent son bord sans seconde interpolation).
- Effet de bord possible, à vérifier sur iPhone : pendant ce tiroir, les autres changements de place de la feuille déclenchés par le même choix (mode Durée ↔ autre, condition d'arrêt) suivent le tiroir au lieu de leur propre glissement.
- Classe A (demande de la recette du 08/12 : « ligne en tiroir »).
- Test : `ExecutionParametersSheet.drawerFollow.r0912.test.tsx` (tiroir posé ouvert, garde armé au retrait).

## 3. Repli d'un tiroir sans mouvement de la carte

- Cause : liste défilée vers son bas ; le contenu raccourci par le tiroir ramenait le décalage de défilement dans ses bornes (iOS) — toute la liste, carte comprise, descendait jusqu'à ce que le haut apparaisse.
- Correction (`CompositionScreen.tsx`, `drawerFloor`) : pendant le mouvement d'un tiroir d'une carte (paramètres dépliés, tiroirs intérieurs), le contenu garde au moins sa hauteur du départ (`minHeight`). À la fin d'une fermeture : si toute la composition tient à l'écran, défilement doux vers le haut (`MOTION_MOVE_MS`, courbe des tiroirs ; immédiat sous « Réduire les animations ») ; sinon la place gardée ne diminue qu'avec le défilement de l'utilisateur (rien ne bouge de lui-même).
- Classe A/D (comportement demandé par Hermann pour le repli ; aucune règle métier).
- Non prouvé en Jest (défilement natif) : vérification iPhone requise.

## 4. Dupliquer invisible (exercice direct de la Séance ou d'un Cycle)

- Preuve : vidéo `ScreenRecording_12-09-2026_12-49-41` — Dupliquer sur SkiErg (exercice direct de la Séance, après un Cycle) : aucune place ne s'ouvre, « Fin de séance » ne bouge pas, Fermer devient Enregistrer ; après enregistrement et réouverture, deux SkiErg.
- Analyse : la copie est montée en apparition (`CardMotionBlock`, mode `APPEARING` : opacité 0, place fermée) et n'ouvre sa place qu'après réception de sa hauteur (`onLayout` de la vue intérieure, garde de la recette n° 2 du 31/10). En test, sans mesure, la copie reste en `APPEARING` (cachée) ; dès qu'une mesure est envoyée, elle s'ouvre et devient opaque. Sur l'iPhone, la mesure n'arrive donc pas pour une carte posée dans sa place fermée.
- Attribution : la cause exacte de l'absence de la mesure sur l'appareil (pourquoi elle arrive pour une carte de Circuit et pas pour une carte directe) est **indéterminée** ; le blocage, lui, est démontré par le code et le test.
- Correction (`LayoutDragParts.tsx`) : sans mesure reçue à l'image suivante, la hauteur est lue sur la mise en page (`measure`) ; à défaut, l'ouverture part après 150 ms. La copie n'est plus jamais laissée cachée.
- Test : `CompositionScreen.dupliquer0912.test.tsx` — « copie sans mesure reçue : elle s'ouvre quand même » (structure de la vidéo) ; plus quatre cas de présence de la copie.
- À vérifier sur iPhone : la copie apparaît avec ouverture de sa place et fondu ; si elle surgit d'un coup à la fin, la mesure n'arrive toujours pas (seul le dernier recours a joué).

## Tests

- `npx tsc --noEmit -p .` : OK.
- `npx jest --maxWorkers=2 src/domain/sessions` + suites liées à la copie : PASS (cas de numérotation remplacés en `it.skip`).
- `npx jest --maxWorkers=2 src/features/activities/__tests__/ExecutionParametersSheet*` : 498 PASS (avant l'ajout du test r0912), puis r0912 : 4 PASS.
- `npx jest --maxWorkers=2 src/features/sessions` : 21 échecs, dont 17 identiques sur le commit de départ `a95233ca9` (worktree temporaire, mêmes suites : `CatalogueLifecycle.e7`, `CompositionScreen.r7`, `CompositionScreen.test`, `ExerciseRecovery`, `ExerciseScreen`, `compositionDeletion`, `compositionRail`, `movementPhaseDurations.a2b`) — préexistants, hors périmètre. Les 4 autres (attentes « (copie) » et test de diagnostic) ont été corrigés : `CompositionScreen.test -t "Dupliquer|AC-06"` 27 PASS ; `CompositionScreen.dupliquer0912` 6 PASS.
- Lint : aucune nouvelle erreur (comptes identiques au commit de départ sur les fichiers touchés).

## Vérifications sur iPhone

1. Copie d'un exercice : même titre que la source, sans « (copie N) ».
2. « Résultat mesuré » : apparition et retrait en tiroir sous « Condition d'arrêt », séparateur immobile.
3. Repli d'un tiroir, liste défilée en bas : la carte ne bouge pas ; remontée douce seulement si toute la composition tient à l'écran.
4. Dupliquer un exercice direct (Séance, Cycle) : la copie apparaît (place qui s'ouvre, fondu).

## Fichiers modifiés

`src/domain/sessions/composition.ts`, `src/features/activities/{ExecutionParametersSheet,SheetMotion}.tsx`, `src/features/sessions/{DrawerReveal,CompositionScreen,LayoutDragParts}.tsx`, tests associés, chapitres 07, 10 et 13 des spécifications, ce rapport.

## État Git

Branche `feat/distance-lot-1-socle-exercice-libre` (PR #468), poussée ; commits `a397dcb67`, `766bab842` et le commit de ce rapport.
