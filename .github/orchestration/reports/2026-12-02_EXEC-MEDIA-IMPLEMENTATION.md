# EXEC-MEDIA-IMPLEMENTATION — Média de l'écran d'exécution d'un exercice

**Statut : livré en trois commits (a), (b), (c) + commit documentaire ; un point bloqué en `SCOPE_EXPANSION_REQUIRED`
(rotation du plein écran, voir « Non traité »).**

## Identification
- **Mission** : implémenter la consultation des médias pendant l'Exécution d'un exercice (D-203, D-216, D-611, D-627,
  `docs/CONCEPTION-EXECUTION-MEDIA.md` § 3 à 10), suite à l'arrêt `SCOPE_EXPANSION_REQUIRED` de EXEC-MEDIA-CONFORMITE,
  levé par les décisions de Hermann du 02/12/2026.
- **Branche** : `feat/execution-media`, créée depuis `origin/main@55131e268`.
- **Commit de départ** : `55131e268337d94cc328985a91a5ed0adba837b9`.

## PRESERVE / CHANGE / FORBIDDEN (établi avant code)

### PRESERVE (doit rester inchangé)
- `src/features/activities/MediaConsultation.tsx`, `ActivityMediaList.tsx`, `MediaPreview.tsx` (lecteur et galerie de
  l'Éditeur, AD-17) : aucune modification.
- `src/infrastructure/media/VideoPoster.ts` : aucune modification.
- Moteur et instantanés : `src/domain/**` (dont `src/domain/execution/**`, `sessionSnapshot.ts`, `exerciseSnapshot.ts`) :
  aucune modification.
- `src/features/execution/ExecutionService.ts`, `ExecutionServiceContext.tsx` et les autres fichiers de
  `src/features/execution/` hors `ExecutionScreen.tsx` : aucune modification.
- `ExecutionScreen.tsx` : tout ce qui n'est pas un point de branchement média — haut de l'écran (titre, cadran, gros
  chiffres, appuis de la zone du haut), barre de commandes et sa logique, dialogues, feuilles, voile, fin de séance.
  Le contenu de la zone du bas (Série / Tour / Cycle, piste, cadre Temps écoulé / À suivre) est rendu à l'identique ;
  **un exercice sans média rend exactement la même arborescence qu'avant** (aucun geste, aucune vue ajoutée).
- `ExecutionVoice.ts` : texte prononcé, choix de la voix, interruption, délai de départ, session audio inchangés.
- Session audio de l'Exécution (`ExecutionSounds.ts`) : inchangée.
- `src/shared/gestures/*` : réutilisé tel quel, non modifié.

### CHANGE (autorisé par les décisions du 02/12/2026)
- Nouveau module `src/features/execution/media/` : état de séance par exercice, liste des médias de l'exercice tirée de
  l'instantané, geste de glissé réutilisable à deux vues, vue média en demi-écran, plein écran KODJO avec cadre flottant,
  lecteur `expo-video` partagé demi-écran / plein écran, abaissement du volume pendant les annonces.
- `ExecutionScreen.tsx` : points de branchement seulement — exercice courant et ses médias, enveloppe de la zone du bas,
  contenu du cadre flottant (réutilisant la barre de commandes existante).
- `ExecutionVoice.ts` : signal début / fin d'annonce, sans autre changement.
- i18n (`frExecution.ts`, `enExecution.ts`), tests, documentation (registre ch. 07 en annotation datée de D-611 / D-627,
  `CONCEPTION-EXECUTION-MEDIA.md`, AD-17 de `ARCHITECTURE-SPINE.md`, contrat d'écran CE-MEDIA-EXEC-01/02 si dépendant,
  chapitre 12 si choix technique).

### FORBIDDEN
- Lecteur vidéo, barre de contrôle native ou plein écran réimplémentés en composants React Native (le lecteur reste
  `VideoView` natif ; le plein écran est un écran KODJO plein écran *contenant* le `VideoView` natif, décision 1).
- Lecture automatique (apparition, changement de média, ouverture ou fermeture du plein écran, retour sur un exercice).
- Bouton ⇄ ou retournement 3D (D-611 (2), décision 5).
- Modification du moteur, des instantanés, des résultats ou de l'avancement par la consultation.
- Glissé qui change de média (D-611 (3)) ; galerie circulaire.
- Permutation de la zone du haut (cadran ↔ gros chiffres) : hors lot (décision 2).
- Nouveau numéro de décision D-6xx.
- Toute modification hors des deux fichiers autorisés, du nouveau module, de l'i18n, des docs et des tests.

## Périmètre
- **Demandé** : règles 1 à 9 + D-627 ; trois commits (a) zone du bas à deux vues, galerie, vidéo en demi-écran ;
  (b) plein écran + cadre flottant + fermeture en fin d'exercice ; (c) son abaissé pendant les annonces ; classe B
  documentaire ; tests ciblés ; Jest complet.
- **Traité** : tout, sauf la rotation du plein écran (voir « Non traité »).

## Constats préalables
- Fonctionnalité absente du code (rapport EXEC-MEDIA-CONFORMITE) ; données disponibles dans l'instantané
  (`ExerciseSnapshot.media`, positions de la galerie) mais pas dans le plan exécutable ni la projection : l'exercice
  courant est lu dans l'état du moteur (`state.leaf.spec.exerciseId`), ses médias dans l'instantané de la Séance
  préparée (`prepared.snapshot`), sans toucher au moteur.
- L'application est verrouillée en portrait (`app.json` : `"orientation": "portrait"`). Un `Modal` React Native ne peut
  pas tourner au-delà des orientations déclarées dans l'Info.plist (documentation RN) ; le lecteur natif non plus.
- `ExecutionDialog` est un `Modal` « toujours monté » (recette du 09/11/2026) ; un second `Modal` (plein écran) l'aurait
  empêché de se présenter sur iOS (dialogues Réinitialiser / Suivant ouverts depuis le cadre flottant). Le plein écran est
  donc une vue KODJO superposée à l'écran d'exécution (zIndex 5 : au-dessus du voile et des commandes, sous les feuilles
  d'Exécution à 10 ; les dialogues `Modal` restent au-dessus).
- `import("expo-speech")` (import dynamique d'`ExecutionVoice`) n'est pas exécutable sous Jest sans
  `--experimental-vm-modules` : l'émission du signal par la parole réelle n'est pas testable en Jest.

## Réalisation
### (a) `738ee8cc4` — zone du bas à deux vues, galerie, vidéo en demi-écran
- `executionMedia.ts` (pur) : médias de l'exercice dans l'ordre de la galerie (position de l'instantané, type déduit du
  MIME à défaut), exercice courant (`ACTIVITY`, `SERIES_PAUSE`, `SIDE_RECOVERY` appartiennent à l'exercice ; toute autre
  étape = exercice terminé), navigation bornée non circulaire, mémoire de séance par exercice remise à zéro par Exécution.
- `SwipeBetweenViews.tsx` (réutilisable, décision 2) : `Pan` natif RNGH via `useSwipeRevealPan` (seuils de la règle unique),
  translation `Animated` qui suit le doigt, à gauche comme à droite ; relâché au-delà du quart de la largeur ou lancé :
  permutation, sinon retour ; action d'accessibilité `switchView` ; vue cachée retirée des touchers et de l'accessibilité.
- `ExecutionMediaStage.tsx` : photo `expo-image` `contain`, vidéo `VideoView` natif sans contrôles natifs, `contain` ;
  Lecture central à l'arrêt (disparaît en lecture, D-216) ; flèches (inactives à la borne) ; pagination annoncée ;
  « Média indisponible » discret à la place du média.
- `useExecutionVideoPlayer.ts` : lecteur `createVideoPlayer` par vidéo affichée, à l'arrêt, sans boucle, son actif,
  `audioMixingMode = duckOthers` (aligné sur la session de l'Exécution) ; libéré au changement de média / d'exercice ; état
  lu par `useSyncExternalStore`.
- `ExecutionScreen.tsx` : enveloppe `ExecutionMediaZone` autour de la zone du bas (contenu inchangé).
### (b) `0b25a1a8b` — plein écran, cadre flottant, fermeture en fin d'exercice
- `useExecutionMedia.ts` : état partagé zone / plein écran ; plein écran rattaché à l'exercice (fermé dès qu'il se termine,
  jamais rouvert au retour) ; ouvrir / fermer ne change jamais la lecture (D-627).
- `ExecutionMediaFullscreen.tsx` : fond `#0A0A0C`, même lecteur (la vue du demi-écran le cède : une seule vue branchée),
  flèches + pagination, barre média Lecture/Pause + progression (`timeUpdate`), Fermer (bouton de réduction) ; cadre
  flottant : nom, côté · phase, chrono, Série / Tour, barre de commandes de l'écran **rendue telle quelle** (bloc de
  146 lignes déplacé dans `commandButtons`, identité vérifiée par comparaison textuelle avec `55131e268` : IDENTIQUE).
### (c) `1e0441a3a` — son abaissé pendant les annonces
- `ExecutionVoice.ts` : `voiceAnnouncements` (début juste avant `Speech.speak`, fin sur onDone / onError / onStopped de la
  même annonce, sur interruption et sur échec natif). Rien d'autre.
- Lecteur : volume 0,2 pendant l'annonce puis 1 (demi-écran et plein écran), jamais de pause ni de coupure du son.

## Preuves et tests
- `npx tsc --noEmit` : 0 erreur. `eslint` sur les fichiers touchés : 0 problème.
- Tests ciblés (ajoutés) :
  - `src/features/execution/media/__tests__/executionMedia.test.ts` (8) : ordre de galerie, type, exercice courant / fin
    d'exercice, bornes non circulaires, mémoire de séance et remise à zéro.
  - `src/features/execution/media/__tests__/ExecutionMediaZone.test.tsx` (17) : zone inchangée sans média ; permutation par
    glissé natif (seuil, retour, deux sens) et par action d'accessibilité ; galerie bornes / ordre / pagination ; `contain` ;
    média indisponible (photo, vidéo) ; vidéo sans lecture automatique, Lecture disparaît ; pause au retour aux infos ;
    changement de média = libération ; mémoire par exercice et nouvelle Exécution ; plein écran (fond, cadre flottant,
    flèches, Fermer → même média) ; D-627 (même lecteur, aucune lecture / pause induite) ; progression ; fermeture en fin
    d'exercice ; volume abaissé / restauré pendant l'annonce (demi-écran, plein écran, annonce déjà en cours, désabonnement).
  - `src/features/execution/__tests__/ExecutionScreen.media.test.tsx` (2) : écran réel, moteur réel : zone à deux vues
    pendant l'exercice à médias, l'Exécution continue pendant la lecture, fin d'exercice ferme le média (lecteur libéré) ;
    plein écran : cadre flottant, Pause / Démarrer du cadre pilotent le moteur, fermeture à la fin de l'exercice.
  - `src/infrastructure/speech/__tests__/ExecutionVoice.announcements.test.ts` (3) : contrat du signal, échec natif et
    interruption ne laissent jamais le volume abaissé.
- Suites existantes de `src/features/execution` (25 suites, 195 tests) et `src/shared/i18n` : vertes.
- Jest complet (`--maxWorkers=2`, sur `1e0441a3a` + docs) : 526 suites, 7 211 tests — 521 suites vertes, **5 suites / 7 tests en échec, tous préexistants sur `origin/main@55131e268`** (relancés à l’identique sur un worktree temporaire détaché à `55131e268` : mêmes 5 suites, 7 tests en échec ; worktree retiré, jonction `node_modules` retirée seule d’abord) : `src/features/sessions/__tests__/CompositionScreen.test.tsx`, `CompositionScreen.recette1.test.tsx`, `ExerciseScreen.test.tsx`, `CatalogueLifecycle.e7.integration.test.tsx`, `src/shared/ui/__tests__/pre4Story11Controls.test.ts` (empreinte de `tokens.ts`, fichier non modifié par cette mission). Aucun échec introduit.

## Hypothèses non démontrées (à vérifier sur iPhone)
- Passage du même `VideoPlayer` de la vue du demi-écran à celle du plein écran **sans coupure** sur iOS (le lecteur est
  indépendant de la vue ; non démontrable en Jest).
- `audioMixingMode = duckOthers` ne perturbe ni les bips ni la voix de l'Exécution.
- Coexistence du `Pan` horizontal de la zone du bas avec les appuis des flèches / Lecture / extension.
- Commandes du cadre flottant réduites à 70 % (`scale`) : cibles tactiles suffisantes.

## Modifications (fichiers)
- Code : `src/features/execution/ExecutionScreen.tsx` (branchements), `src/infrastructure/speech/ExecutionVoice.ts`
  (signal), `src/features/execution/media/*` (nouveau), `src/shared/i18n/resources/frExecution.ts` et `enExecution.ts`.
- Tests : voir ci-dessus, + `src/features/execution/media/testing/fakeExpoVideo.ts` (simulacre).
- Docs (classe B) : voir « Synchronisation code / documentation ».

## PRESERVE démontré inchangé
`git diff --name-only 55131e268 HEAD -- src/domain src/features/activities src/infrastructure/media
src/features/execution/ExecutionService.ts src/features/execution/ExecutionServiceContext.tsx src/infrastructure/audio
src/shared/gestures app app.json package.json` → **0 fichier**. Hors `ExecutionScreen.tsx` / `ExecutionVoice.ts`, seuls
le nouveau module, l'i18n, les tests et les docs sont modifiés. Dans `ExecutionScreen.tsx`, le contenu de la zone du bas et
la barre de commandes sont inchangés (bloc de commandes comparé ligne à ligne : identique) ; `ExecutionMediaZone` rend
`<View style={styles.zone}>{children}</View>` sans média (test « zone rendue telle quelle »).

## Non traité / hors périmètre
- **Rotation du plein écran — `SCOPE_EXPANSION_REQUIRED`** (décision 1 : « rotation suivie ») : l'application est
  verrouillée en portrait par `app.json` ; suivre la rotation demande de modifier `app.json` (orientation) et d'ajouter un
  verrouillage par écran (par exemple `expo-screen-orientation`, nouvelle dépendance native et nouveau build), hors des
  fichiers autorisés. Le plein écran est conçu pour se recomposer (mise en page en flex) le jour où l'orientation est
  ouverte. Rien d'autre ne dépend de ce point.
- Exécution **reprise** (application relancée, Séance non préparée dans l'écran) : aucun média affiché, car l'instantané
  n'est exposé que par la Séance préparée (`ExecutionService` hors périmètre). À CLARIFIER si ce cas doit être couvert
  (il demanderait d'exposer l'instantané de l'Exécution reprise dans `ExecutionService`).
- Permutation de la zone du haut : hors lot (décision 2) ; `SwipeBetweenViews` est prêt à la recevoir.
- Valeur d'abaissement du volume (0,2) : choix technique, aucune valeur dans les sources.

## À CLARIFIER
1. Rotation : autoriser l'évolution `app.json` + verrouillage par écran (nouveau build) ?
2. Exécution reprise après relance de l'application : médias attendus ?
3. Interprétation de « fin de l'Exercice » (§ 9) : le média reste ouvert pendant la pause entre Séries et la pause entre
   les côtés du même exercice ; il se ferme à la récupération après l'exercice, au repos de fenêtre (EMOM) / de bloc, au
   Point d'arrêt.

## À vérifier sur iPhone
1. Exercice sans média : zone du bas identique à avant, aucun glissé.
2. Exercice avec média : glissé à gauche et à droite → infos ↔ média, la vue suit le doigt ; petit glissé = retour ;
   aucun bouton ⇄ ; rien d'autre ne bouge à l'écran.
3. Flèches : un média par appui, ordre de la galerie, flèche inactive à la borne ; pagination.
4. Photo et vidéo entières, ratio conservé.
5. Vidéo : jamais de lecture automatique ; Lecture central disparaît en lecture ; retour aux infos = pause ; retour
   immédiat = reprise par Lecture.
6. Bouton d'extension → plein écran fond noir #0A0A0C, cadre flottant (nom, côté · phase, chrono, Série / Tour,
   commandes, Son / Voix) ; les commandes du cadre pilotent bien la séance (Pause, Démarrer, Suivant, Réinitialiser + son
   dialogue au-dessus du plein écran).
7. D-627 : vidéo en lecture → plein écran sans coupure ; Fermer → même état ; vidéo à l'arrêt reste à l'arrêt.
8. Barre média : Lecture/Pause et progression ; flèches en plein écran.
9. Fin de l'exercice en plein écran ou en face Média : fermeture, transition normale, aucun média précédent affiché.
10. Retour sur un exercice (tour suivant) : face et média restaurés, sans lecture automatique ; nouvelle séance : infos.
11. Annonce vocale pendant une vidéo : volume abaissé puis rendu ; bips et voix normaux.
12. Média introuvable : « Média indisponible » discret, navigation possible.

## Synchronisation code / documentation
Classe **B** (nouvelle fonctionnalité conforme à D-203 / D-611 / D-627, décisions de Hermann du 02/12/2026). Documents :
- Registre ch. 07 : annotation datée de D-611 (décisions 2 et 5, textuelles) et de D-627 (décision 1, textuelle) ; aucun
  nouveau numéro.
- `docs/CONCEPTION-EXECUTION-MEDIA.md` : § 3 (retournement 3D remplacé, aucun bouton ne reste), § 7 (plein écran KODJO
  contenant le lecteur natif), § 12 (animation 3D remplacée), § 14 (1).
- `ARCHITECTURE-SPINE.md` PRE-4, AD-17 : exception datée (texte de la décision 1).
- Ch. 12 « Architecture cible — média pendant l'Exécution » : réalisation et choix techniques ; bullets retournement et
  rotation annotés.
- Ch. 13 CE-MEDIA-EXEC-01 (§ 1 états, § 12, § 13, § 14, § 18) et CE-MEDIA-EXEC-02 (§ 3, § 13) : annotations D-611 / 02/12.
- Ch. 08 « Face Information et Face Média » : annotation.

## Commits
- `738ee8cc4` (a), `0b25a1a8b` (b), `1e0441a3a` (c), puis commit documentaire (docs + ce rapport) : voir état Git.

## État Git
Branche `feat/execution-media`, non poussée (consigne). État final : voir la réponse de clôture.
