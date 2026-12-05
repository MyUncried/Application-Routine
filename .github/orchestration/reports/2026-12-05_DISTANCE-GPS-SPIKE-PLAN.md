# 2026-12-05 — DISTANCE-GPS-SPIKE-PLAN

## Identifiant et objectif
Issue #465 — « KODJO — Distance — Spike GPS / exécution écran verrouillé (étape 6) ». Phase : production du plan technique (statut `PLAN_READY_FOR_REVIEW`). Demande de Hermann du 05/12/2026.

## Branche et commit de départ
`spike/distance-gps-20261204` = `main` @ `55131e268337d94cc328985a91a5ed0adba837b9` (vérifié par `git rev-parse` sur `origin/spike/distance-gps-20261204` et `origin/main`).

## Périmètre demandé
Plan technique dans l'Issue, conforme au protocole (V1.3) ; aucune modification applicative avant `PLAN_APPROVED` ; aucune fusion dans `main` ; décisions fonctionnelles des étapes 1 à 5 non rouvertes.

## Périmètre réellement traité
- Lectures : Issue #465 (corps, aucun commentaire antérieur), protocole d'orchestration, `CLAUDE.md`, `docs/AGENTS.md`, `package.json`, `app.json`, `app.config.js`, `eas.json`, `kernel.ts` (`next`, `reset`, cibles `clé#tentative`), `plan.ts` (`LeafSpec`, `activityLeaf`), `ExecutionService.ts` (`dispatch`, `onForeground`, `pulse`, `schedule`), gestionnaire `AppState` de `ExecutionScreen.tsx`, `ScheduledSounds.ts`, `ScreenAwake.ts`, `SoundDiagnosticScreen.tsx` (modèle d'écran technique par lien).
- Documentation Expo versionnée SDK 57 : `sdk/location` et `sdk/task-manager` (v57.0.0).
- Plan publié : https://github.com/MyUncried/Application-Routine/issues/465#issuecomment-7435604515

## Constats
- `expo-location` / `expo-task-manager` absents du projet ; versions SDK 57 disponibles : 57.0.24.
- `watchPositionAsync` ne fonctionne qu'au premier plan ; l'écran verrouillé exige `startLocationUpdatesAsync` + `TaskManager.defineTask` + `UIBackgroundModes: location` + development build.
- Le moteur offre une garde native contre la double transition (`target` = `clé#tentative`, commande hors cible ignorée) ; Réinitialiser crée une nouvelle tentative (nouveau compteur).
- `ExecutionScreen` met la séance en Pause dès le passage en arrière-plan (verrouillage compris) : sans une dérogation limitée à la variante spike, AC04 ne peut pas être testé. Point soumis à la revue.
- Aucun mode « Distance » dans le domaine ni en base : le plan simule l'objectif via le diagnostic sur les Séries `MANUAL`.

## Preuves et tests
Aucun test exécuté : phase de plan, aucun code modifié. Contrôles : `git rev-parse` (branche = baseline), relecture du commentaire publié (contient `PLAN_READY_FOR_REVIEW`).

## Hypothèses non démontrées
- Poursuite du JS, des minuteries, des sons programmés et de la voix écran verrouillé avec localisation en arrière-plan.
- Suffisance de l'autorisation « When In Use » pour la poursuite écran verrouillé.
- Seuils de filtrage et critères chiffrés (propositions du plan).

## Modifications réalisées
Aucune modification applicative. Ce rapport seulement.

## Non traité / hors périmètre
Implémentation, build EAS, essais physiques (après `PLAN_APPROVED`). Android : configuré dans le plan, non testé physiquement.

## À vérifier sur appareil réel
AC01 à AC09 selon le protocole du plan (iPhone, variante « Routine GPS »).

## Synchronisation code / documentation
Sans objet (aucun code) ; propagation documentaire définitive exclue avant conclusion du spike (Issue #465).

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-05_DISTANCE-GPS-SPIKE-PLAN.md`

## Statut
`PLAN_READY_FOR_REVIEW` — attente de revue indépendante et `[ChatGPT] PLAN_APPROVED`.

## Approbation du propriétaire (05/12/2026)
Hermann : « J'approuve le plan ». À sa demande, la barrière est maintenue : attente de `[ChatGPT] PLAN_APPROVED` (mode CLOUD + écrivain) avant tout code. État de reprise publié : https://github.com/MyUncried/Application-Routine/issues/465#issuecomment-7435670927

## Révision R1 (05/12/2026) — réponse à la revue PLAN_CHANGES_REQUESTED
- Revue : https://github.com/MyUncried/Application-Routine/issues/465#issuecomment-7435718942 (rapport `bf3db05f`). HEAD avancé de `7b25f48f` à `bf3db05f` par avance rapide (aucune divergence, aucun code dans le delta).
- Delta publié (F1 audio / TICK-pulse, F2 routage explicite par séance et rôles, F3 temporalité des lots, F4 tâche sans interface et permissions, compléments de qualification) : lien dans le compte rendu de session et dans l'Issue.
- Vérifications nouvelles : `ExecutionScreen` l.313-337, `ExecutionService.pulse` / `scheduleAhead`, `kernel.transition` l.936-944, `systemClock` = `Date.now()`, matrice `bundledNativeModules.json` (`expo-location` / `expo-task-manager` ~57.0.13).
- Aucune modification applicative ; aucun test exécuté (plan).
- Statut : `PLAN_READY_FOR_REVIEW`.

## Commit final / état Git
Commit documentaire sur `spike/distance-gps-20261204`, poussé ; arbre propre (voir compte rendu de session).
