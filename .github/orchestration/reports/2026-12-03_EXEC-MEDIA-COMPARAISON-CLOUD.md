# 2026-12-03 — EXEC-MEDIA-COMPARAISON-CLOUD

## Objectif
Demande de Hermann (03/12/2026) : lancer à part la version cloud du média d'exécution (`5831eb9e`, annulée par `8da09721`) pour la comparer à celle de la recette (lot 39, session locale), « tant qu'on ne perturbe pas ce qui se fait par ailleurs ».

## Branche et commit de départ
Nouvelle branche `claude/media-cloud-comparaison`, créée depuis `origin/recette/agenda-axe-20261124` @ `350e7a81`, puis `cherry-pick` de `5831eb9e`.

## Périmètre
- Branche **de comparaison uniquement** : à ne jamais fusionner dans la recette ni dans `main`. La recette, `feat/execution-media` et la session locale ne sont pas touchées.
- Seul le média diffère de la recette : la version cloud remplace celle de la session locale.

## Résolution des conflits (modifications réalisées)
- `ExecutionScreen.tsx` : branchement cloud du média (`ExecutionMediaZone` à props, cadre flottant `ExecutionFloatingFrame`) ; branchement de la recette retiré (`useExecutionMedia`, `ExecutionMediaFullscreen`) ; tout le reste de la recette conservé (lot 40 / D-635 : Pause du Format, « Abandon format », `settingMode`).
- Fichiers du média de la session locale non utilisés supprimés **sur cette branche seulement** : `ExecutionMediaFullscreen`, `ExecutionMediaStage`, `SwipeBetweenViews`, `mediaGlyphs`, `useExecutionMedia`, `useExecutionVideoPlayer`, `testing/fakeExpoVideo`. `executionMedia.ts`, `ExecutionMediaZone.tsx` et leurs tests : version cloud.
- `ExecutionVoice.ts` : signal d'annonce de la recette conservé ; `subscribeVoiceSpeaking` / `isVoiceSpeaking` ajoutés comme simples accès à ce signal.
- `ExecutionService.ts` : `currentSnapshot()` cloud ; instantané v2 (Formats, arrivé sur la recette après `5831eb9e`) non retenu → repli sur la séance préparée.
- URI des médias résolues par `useMediaUriResolver` (comme la recette ; `5831eb9e` utilisait l'URI brute).
- Libellés `media` : bloc cloud conservé, bloc de la recette retiré (doublon de clé).
- Rapport `2026-12-02_EXEC-MEDIA-IMPLEMENTATION.md` et `ARCHITECTURE-SPINE.md` : versions de la recette conservées (le rapport cloud est `2026-12-02_EXEC-MEDIA-IMPLEMENTATION-CLOUD-ABANDONNEE.md`, sur `claude/admiring-babbage-5v0tzs`).

## Preuves et tests
- `npx tsc --noEmit` : 0 erreur.
- `npx jest src/features/execution src/infrastructure/speech` : 30 suites, 225 tests PASS.
- `eslint` sur les fichiers touchés : 4 erreurs `react-hooks` dans `BeforeSessionFade` (`ExecutionScreen.tsx`), **identiques sur la recette** (préexistantes, hors média).

## Hypothèses non démontrées
- Comportement sur iPhone de la version cloud (jamais testée) ; base de données partagée avec la recette : aucune migration dans `5831eb9e`, donc compatible.

## Synchronisation code / documentation
Classe **D** (branche de comparaison technique, non livrée) : aucun document normatif modifié.

## Lancement (PC de Hermann)
```
git fetch origin claude/media-cloud-comparaison
git worktree add C:\Dev\KODJO-MEDIA-CLOUD origin/claude/media-cloud-comparaison
cd C:\Dev\KODJO-MEDIA-CLOUD
npm install
npx expo start --port 8082
```
Sur l'iPhone, choisir le serveur `:8082` dans l'écran de lancement de l'application de développement ; `C:\Dev\KODJO-SERVE` (8081) reste intact.

## À vérifier sur appareil réel
Glissé, galerie photo + vidéos, plein écran, mémoire de vue, son pendant les annonces — en comparaison avec la recette.

## Retour de Hermann (03/12/2026)
« ok, vu, le comportement est très similaire, mais il est plus stable dans cette version ». Nature exacte de la stabilité observée (arrêts de l'application, glissé, vidéo, plein écran) : à préciser. Différences techniques connues entre les deux versions, candidates (non démontrées) : glissé à bascule au relâché (cloud) contre vue qui suit le doigt (recette) ; un lecteur vidéo par composant (cloud) contre lecteur partagé entre demi-écran et plein écran (recette).

## Fichiers modifiés
Voir le commit (cherry-pick résolu + ce rapport).

## Commit final / état Git
Voir le compte rendu de la session ; branche poussée, arbre propre.
