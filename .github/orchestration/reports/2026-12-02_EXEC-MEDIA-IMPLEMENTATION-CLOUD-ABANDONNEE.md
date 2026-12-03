# 2026-12-02 — EXEC-MEDIA-IMPLEMENTATION (session cloud) — ABANDONNÉE

> [03/12/2026] Implémentation abandonnée : le média d'exécution retenu est celui développé localement sur `feat/execution-media` (`738ee8cc4`, `0b25a1a8b`, `1e0441a3a`, `ba6f2aeab`), intégré à `recette/agenda-axe-20261124` (lot 39) et testé par Hermann. Le commit `5831eb9e` est annulé sur `claude/admiring-babbage-5v0tzs` pour éviter deux versions du média ; ce rapport est conservé comme trace (renommé pour ne pas écraser le rapport homonyme du lot 39).

## Identifiant et objectif

- **Mission** : mettre le média de l'écran d'exécution d'un exercice en conformité (classe A ; une seule précision nouvelle, D-627, déjà consignée au registre).
- **Règles** : `docs/CONCEPTION-EXECUTION-MEDIA.md` § 3–10 ; registre D-203, D-216, D-611, D-627 ; Figma `4997:6113`, `5588:4363`, `5009:6069`.
- **Rapport précédent (constat, non remplacé)** : `2026-12-02_EXEC-MEDIA-CONFORMITE.md`.

## Branche et commit de départ

- Branche : `claude/admiring-babbage-5v0tzs`.
- Départ : `fb9a5229` (fusion de `origin/main` = `55131e26` dans la branche, après le lot « phases sur une ligne » `aae8648`).

## Arrêt préalable et arbitrage

Avant tout code, arrêt `SCOPE_EXPANSION_REQUIRED` : (1) AD-17 interdisait tout lecteur `expo-video` côté Exécution ; (2) Figma montre aussi la permutation de la zone du haut ; (3) plan : nouveau module + raccordements minimaux. Réponse de Hermann (02/12/2026) :

1. **Autorisé** — exception à AD-17 : `expo-video` natif à l'Exécution, plein écran en `Modal` KODJO contenant le `VideoView` natif.
2. **Non** — la permutation cadran ↔ gros chiffres de la zone du haut n'entre pas dans ce lot.
3. **Ok** — plan approuvé.

## Périmètre demandé / traité

| Règle | Traité | Mise en œuvre |
|---|---|---|
| 1. Deux vues infos/média seulement avec ≥ 1 média ; glissé horizontal ; pas de ⇄ ; reste de l'écran immobile | Oui | `ExecutionMediaZone` enveloppe la zone existante ; couche média superposée (absoluteFill), informations toujours montées ; glissé = `isHorizontalSwipe` (≥ 40 pt, dominante horizontale) |
| 2. Un média, ordre galerie, flèches, non circulaire, borne inactive, pagination discrète | Oui | `mediaByExercise` trié par `position` ; `stepIndex` → `null` à la borne (flèche `disabled`) ; points de pagination ; le glissé ne change jamais de média |
| 3. Photo/vidéo entière, ratio conservé | Oui | `expo-image` `contentFit="contain"`, `VideoView` `contentFit="contain"` |
| 4. Pas de lecture auto ; Play central disparaissant ; son actif ; ducking ; pause au retour infos / changement de média, nouveau média non lancé | Oui | `replaceAsync` après `pause()` ; bouton Play central seulement à l'arrêt ; volume 1, 0,25 pendant `subscribeVoiceSpeaking` puis 1 |
| 5. Plein écran uniquement par le bouton d'extension ; fond `#0A0A0C` ; flèches ; Play/Pause, progression, Fermer ; cadre flottant | Oui, sauf rotation (voir laissés) | `Modal` `presentationStyle="fullScreen"`, `supportedOrientations` toutes ; toucher du média sans effet ; `ExecutionFloatingFrame` (nom, côté · phase, chrono, Série/Tour, commandes de la barre, son/vocal) |
| 6. D-627 | Oui (à confirmer sur iPhone) | Même `player` dans le demi-écran et le plein écran ; aucun `play`/`pause` à l'ouverture ni à la fermeture |
| 7. Fermeture → même média ; fin d'exercice ferme média + plein écran avant transition ; Exécution jamais arrêtée | Oui | état plein écran réinitialisé au changement d'exercice ; couche keyée par exercice ; aucun appel au moteur |
| 8. Mémoire par exercice pendant la séance seulement, défaut infos | Oui | `memoryForExecution(executionId)` ; rien de persisté |
| 9. Média manquant : erreur discrète, navigation conservée | Oui | `statusChange` erreur / `onError` image / rejet `replaceAsync` → texte `media.unavailable`, flèches actives |

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE (démontré inchangé)**
- Moteur d'Exécution, domaine, sessions, Éditeur et `ActivityMediaList.tsx` (consultation de l'Éditeur, AD-17) : `git diff --cached --stat -- src/domain src/features/sessions src/features/activities` → vide.
- Contenu de la zone d'informations : enfants de la zone passés tels quels à `ExecutionMediaZone` (même style `styles.zone`, même couleur).
- Barre de commandes : bloc déplacé à l'identique dans `commandButtons` ; `git diff --color-moved` sur `ExecutionScreen.tsx` : 292 lignes déplacées, 51 lignes réellement ajoutées/modifiées (raccordements, cadre flottant, styles du cadre).
- Textes et séquencement des annonces vocales (`ExecutionVoice.ts` : seul un signal « en train de parler » est ajouté).
- Zone du haut (cadran / gros chiffres) : non touchée (réponse « 2. Non »).

**CHANGE** : `src/features/execution/media/` (nouveau), raccordements minimaux dans `ExecutionScreen.tsx`, `ExecutionService.currentSnapshot()`, signal `subscribeVoiceSpeaking` dans `ExecutionVoice.ts`, clés `execution.media` (fr/en), 6 icônes Figma + manifeste.

**FORBIDDEN (respecté)** : aucun remplacement de lecteur ni réimplémentation de vidéo (`VideoView` natif) ; aucun lecteur partagé avec l'Éditeur ; aucune bibliothèque ajoutée ; aucune modification du moteur ni de la persistance.

## Constats / écarts

**Corrigés** : absence complète du média à l'Exécution (rapport de constat) → règles 1 à 9 mises en œuvre comme ci-dessus.

**Laissés**
- **Rotation en plein écran** : `app.json` fixe `orientation: "portrait"` ; la `Modal` déclare toutes les orientations mais iOS restreint l'application. Rendre la rotation effective exige une modification de configuration (et vraisemblablement `expo-screen-orientation`), hors du composant média → non fait, à décider (`SCOPE_EXPANSION_REQUIRED`).
- **Retournement 3D horizontal** (D-203, § 3, § 12) : non remplacé explicitement par D-611 mais absent des règles de la mission ; la bascule est instantanée (opacité). À arbitrer.
- **Zone du haut** (Série/Tour dans le cadran en vue média, permutation cadran ↔ gros chiffres) : exclue par Hermann (« 2. Non »).
- **Pause de la vidéo en demi-écran** : aucun contrôle spécifié ; la pause se fait par retour aux infos, changement de média ou en plein écran.

## Hypothèses non démontrées

- Volume abaissé à 0,25 pendant l'annonce : valeur technique, non spécifiée.
- Continuité D-627 lors du démontage/remontage du `VideoView` sur le même `player` : conforme à la documentation expo-video, non vérifiable hors appareil.
- Affiche de la vidéo à l'arrêt = première image rendue par le `VideoView` natif.

## Synchronisation code / documentation

- Code : **classe A** (rejoint D-203, D-216, D-611, D-627, CONCEPTION-EXECUTION-MEDIA § 3–10).
- Exception AD-17 : **classe B** (décision explicite de Hermann du 02/12/2026) → annotation datée entre crochets dans `ARCHITECTURE-SPINE.md` § AD-17 (« Indépendance du moteur »), texte d'origine conservé.
- Signal vocal, `currentSnapshot` : **classe D**.

## Preuves et tests

- Nouveaux : `executionMedia.test.ts` (4), `ExecutionMediaZone.test.tsx` (14 : bouton d'extension seul ouvre le plein écran, toucher du média sans effet, lecture conservée à l'ouverture/fermeture, vidéo à l'arrêt non lancée, glissé = vue / flèches = média, bornes, pause au retour infos, réinitialisation entre séances, ducking, erreur), `ExecutionScreen.media.test.tsx` (1, parcours réel : cadre flottant, Exécution continue, fermeture à la fin de l'exercice) → PASS.
- Suites exécution / voix / haptique / i18n : PASS. `tsc --noEmit` et `eslint` : sans erreur. `visualAssets.test.ts` : PASS (manifeste complété).
- Suite complète : 4 suites en échec (`pre4Story11Controls` empreinte de `tokens.ts`, `CompositionScreen`, `ExerciseScreen`, `CatalogueLifecycle.e7`) — **préexistantes** : rejouées avec mes changements remisés (`git stash`) → mêmes suites en échec (7 tests ; 6 avec les changements, aucun nouvel échec). `tokens.ts` n'est pas modifié.
- Aucun navigateur ni contrôle visuel automatique.

## À vérifier sur iPhone

1. Lecture continue au passage en plein écran et au retour (D-627) ; vidéo à l'arrêt reste à l'arrêt.
2. Seul le bouton d'extension ouvre le plein écran ; toucher du média sans effet.
3. Rotation (attendue non fonctionnelle tant que l'app est verrouillée en portrait).
4. Cadre flottant : lisibilité, chrono, Série/Tour, commandes utilisables.
5. Son abaissé pendant une annonce vocale puis rétabli.
6. Glissé horizontal sans déplacement du reste de l'écran ; flèches inactives aux bornes.
7. Mémoire par exercice (§ 4) [précisé le 02/12/2026 : il n'existe pas de commande « Précédent » ; on revient sur un exercice quand il réapparaît dans la même séance] : circuit de deux exercices × deux tours, A avec au moins deux médias ; au tour 1 sur A, glisser vers le média puis flèche vers le 2ᵉ ; laisser passer à B (informations, média de A fermé) ; au tour 2, A s'affiche en vue média sur le 2ᵉ média, vidéo à l'arrêt. Une nouvelle séance repart sur les informations.

## Fichiers modifiés

- `src/features/execution/media/executionMedia.ts`, `ExecutionMediaZone.tsx`, `__tests__/executionMedia.test.ts`, `__tests__/ExecutionMediaZone.test.tsx` (nouveaux)
- `src/features/execution/__tests__/ExecutionScreen.media.test.tsx` (nouveau)
- `src/features/execution/ExecutionScreen.tsx`, `ExecutionService.ts`
- `src/infrastructure/speech/ExecutionVoice.ts`
- `src/shared/i18n/resources/frExecution.ts`, `enExecution.ts`
- `assets/icons/execution-media-{agrandir,bouton-rond,lire,precedent,reduire,suivant}.svg`, `assets/icons/manifest.json`
- `_bmad-output/planning-artifacts/architecture/architecture-kodjo-pre4-2026-10-16/ARCHITECTURE-SPINE.md`
- ce rapport

## Commit final et état Git

Commit de livraison unique contenant code, tests, documentation et ce rapport, poussé sur `claude/admiring-babbage-5v0tzs` (hash communiqué dans la conversation ; `git log -1` sur la branche). Arbre propre après push.
