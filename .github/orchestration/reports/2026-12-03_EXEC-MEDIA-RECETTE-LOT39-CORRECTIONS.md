# 2026-12-03 — EXEC-MEDIA-RECETTE-LOT39-CORRECTIONS

## Identifiant et objectif
Corriger les écarts de la recette iPhone du lot 39 (média pendant l'exécution, D-203 / D-611 / D-627, exception AD-17) notés par
Hermann dans le cahier le 02/12/2026 (lignes me-glisse, me-galerie, me-plein-ecran, me-indisponible) et appliquer la remarque c)
des « Autres constats » (vue de la séance, classe B).

## Branche et départ
- Worktree `C:\Dev\KODJO-MEDIA`, branche `fix/media-recette-lot39`, partie de `recette/agenda-axe-20261124` @ `9731fc209`.
- Le code testé (`d0104796e`) est un ancêtre du départ ; le module média n'a pas changé entre les deux (`git log d0104796e..9731fc209 -- src/features/execution/media` vide).
- Analyse préalable d'une autre session (`origin/claude/admiring-babbage-5v0tzs`, rapport `2026-12-02_EXEC-MEDIA-RECETTE-LOT39.md`) : pistes vérifiées ci-dessous, non reprises sans preuve.

## Périmètre demandé / traité
Demandé : me-glisse a) b) c), me-galerie, me-plein-ecran a) b) c) d) f) g) h) i), explication me-indisponible, remarque c).
Traité : tous les points ; b) (carré blanc) et la rotation sont signalés sans correction (voir « Non corrigé »).

## Analyse historique (règle du 06/10)
Parcours : recette iPhone du lot 39 (cahier « Recette Programmes », lignes 294 à 302). Dernière preuve comparable : aucune, premier
passage du lot 39 sur iPhone (`d0104796e`). Introduction des comportements fautifs : commits du lot `738ee8cc4` (zone à deux vues,
galerie, vidéo) et `0b25a1a8b` / `1e0441a3a` (plein écran, cadre flottant) de `feat/execution-media` ; détection : recette du
02/12/2026. Aucun commit postérieur n'a touché ces fichiers : attribution démontrée au lot 39 lui-même pour a), b), c) de me-glisse et
a), d), g), h), i), f) de me-plein-ecran ; aucune optimisation ni autre lot en cause.

## Constats, causes et corrections

| Écart | Cause | Statut de la cause | Correction |
|---|---|---|---|
| me-glisse a) photo affichée puis remplacée par les infos au démarrage du 1er exercice | Au passage compte à rebours → exercice, la zone passe d'une `View` simple à `SwipeBetweenViews` (montage). Avant la mesure (`onLayout`), la largeur vaut 0 et le calcul utilise `w = 1` : la vue cachée (média) n'est décalée que d'un point et recouvre la vue affichée jusqu'à la mesure. | Démontrée par lecture du calcul (`interpolate` avec `w = Math.max(width, 1)`) et par test (opacité avant mesure) ; perception exacte à confirmer sur iPhone | Vue cachée transparente (`opacity: 0`) tant que la largeur n'est pas mesurée (`SwipeBetweenViews`). |
| me-glisse b) une photo : le glissé droit alterne photo / infos / photo | `SwipeBetweenViews` permutait dans les deux sens depuis chaque vue (`commit = dx !== 0 && …`, aucun contrôle du sens). | Démontrée (code + test) | Deux pages côte à côte : depuis les infos, seul le glissé vers la gauche mène au média ; depuis le média, seul le glissé vers la droite ramène aux infos ; l'autre sens ne bouge pas (translation bornée, `towardOther`). |
| me-glisse c) marge en haut et en bas autour de l'image | Le média était posé dans les marges intérieures de la zone grise (`paddingTop: 20`, `paddingBottom: 16`, gouttières) et dans un cadre à coins de 16. | Démontrée (styles) | Les marges intérieures de la zone ne s'appliquent plus qu'aux informations (`ExecutionMediaZone`, `splitPadding`) ; le média remplit la zone, découpée à ses coins arrondis (`overflow: hidden`) ; photo toujours entière (`contain`, D-203). |
| me-galerie une photo, deux vidéos : seule la photo | Chemin de données vérifié de bout en bout : médias du Mouvement (`SqliteSessionRepository` → `record.mediaLinks`, toutes natures) → instantané (`createExerciseSnapshot`, toutes natures) → `exerciseMediaOf` (type par `kind` / MIME) → flèches → `VideoView`. Aucun filtre par type. Test ajouté (photo + 2 vidéos : les flèches atteignent v2 puis v3, pagination 3/3). me-memoire (2ᵉ média retrouvé) est OK : les flèches fonctionnent sur iPhone. | **Indéterminée** | Aucune correction de code spécifique. Vérification ciblée proposée (voir À CLARIFIER). Hypothèse non démontrée : l'exercice joué n'avait qu'un média (mêmes mots dans me-glisse b : « une seule photo »), par exemple vidéos ajoutées à un autre Mouvement que celui de la séance. |
| me-plein-ecran a) cadre au-dessus du média, pas flottant ; d) vidéo pas en plein écran | Mise en page en colonne : cadre, puis média (`flex: 1`, marges 12), puis barre média ; le média n'occupait que l'espace restant. | Démontrée (styles) | Média sur tout l'écran (`fullStage` absolu, `contain` sur `#0A0A0C`) ; cadre flottant et barre média absolus, superposés ; Fermer et la pagination remontés au-dessus de la barre (`chromeBottom`). |
| me-plein-ecran b) bouton Pause avec un cadre carré blanc | Les icônes partagées de la barre de commandes contiennent un rectangle blanc : `assets/icons/execution-pause.svg` (`<rect width="72" height="72" … fill="white"/>`) et `execution-pause-56.svg`. Sur l'écran (fond blanc) il ne se voit pas ; dans le cadre flottant (`#F4F4F6`) il apparaît. Même nature que la Pause grisée corrigée par la mission `feat/passer-effort` (`execution-pause-desactive.svg`, carré blanc retiré). | Démontrée (fichiers SVG) | **Non corrigé** (composant partagé, hors module média, consigne). Signalé : retirer le `<rect … fill="white"/>` de `execution-pause.svg` et `execution-pause-56.svg`, comme pour `execution-pause-desactive.svg`. |
| me-plein-ecran c) annonce vocale et bip à écarter vers les bords | Les cinq commandes étaient groupées au centre (`justifyContent: center`, `gap: 30`). | Démontrée | `ExecutionScreen` fournit Son, commandes centrales et Voix en trois parties (rendu de la barre de l'écran inchangé) ; le cadre flottant pose Son et Voix aux bords (`space-between`), le centre reste groupé, même réduction ×0,7. |
| me-plein-ecran f) bouton en bas à droite (cadre pointillé, trois traits) qui apparaît / disparaît | Bouton « Texte en direct » d'iOS : analyse d'image VisionKit sur une vidéo à l'arrêt. `VideoView.allowsVideoFrameAnalysis` vaut `true` par défaut (iOS 16+) — documentation versionnée SDK 57 et `node_modules/expo-video` 57.0.5 (`VideoView.types.d.ts`). | Plausible forte (pictogramme et comportement conformes au Texte en direct ; non reproduit sur iPhone) | `allowsVideoFrameAnalysis={false}` sur la vue vidéo (demi-écran et plein écran). |
| me-plein-ecran g) barre de progression non déplaçable | `VideoProgress` était une piste en lecture seule. | Démontrée | iOS : curseur natif SwiftUI (`Slider` d'`@expo/ui` 57, déjà dans l'application) ; le déplacer règle `player.currentTime` (documentation expo-video SDK 57) ; la position du lecteur n'écrase pas le curseur pendant le geste. Hors iOS : piste en lecture seule (inchangée). Primitive native retenue (règle « primitives natives »). |
| me-plein-ecran h) toucher la vidéo doit la mettre en pause / la relancer | Aucun geste sur la vidéo en plein écran. | Démontrée | Zone tactile sur la vidéo en plein écran (`execution-media-full-toggle`) : même action que Lecture/Pause de la barre. |
| me-plein-ecran i) en fin de vidéo, impossible de relancer | Lecteur `loop = false` : à la fin, il reste au bout ; `play()` ne repart pas du début. | Démontrée (code ; comportement natif à confirmer sur iPhone) | État `ended` (événement `playToEnd`) ; `startVideoPlayback` : au bout (ou après `playToEnd` près de la fin), `currentTime = 0` puis `play()` ; sinon reprise sur place. Appliqué au Lecture central du demi-écran, au Lecture/Pause et au toucher du plein écran. |
| me-indisponible (question) | À l'import, chaque média est **copié** dans le stockage interne de l'application (`src/infrastructure/media/LocalMediaStore.ts`, `<documents>/kodjo-media/<assetId><ext>`, `Paths.document`) ; la base ne garde que l'URI relative (`kodjo-media/…`, D-333 / D-066 / D-068). Supprimer la photo de la Photothèque (et de « Supprimés récemment ») ne touche pas cette copie. « Média indisponible » n'apparaît que si la copie interne manque ou est illisible. | Démontrée (code) | Aucune (comportement accepté par Hermann). La ligne de recette est à reformuler pour un cas reproductible. |
| Remarque c) vue de la séance | `MediaSessionMemory` mémorisait la vue par exercice (CONCEPTION § 4 d'origine). | — (évolution) | **Classe B.** La vue (infos / média) est celle de la séance ; elle s'applique aux exercices suivants qui ont un média ; exercice sans média : zone d'informations ; nouvelle Exécution : infos ; index du média gardé par exercice. Le plein écran se ferme toujours à la fin de l'exercice (§ 9). |

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** (vérifié par les tests existants restés verts) : zone sans média rendue exactement comme avant ; aucun bouton ⇄ ; flèches un média par appui, non circulaires, inactives aux bornes ; pagination ; lecteur natif `expo-video` unique partagé demi-écran / plein écran (D-627, ouverture / fermeture sans changer la lecture) ; jamais de lecture automatique ; pause au retour aux infos ; volume abaissé pendant les annonces ; média indisponible discret ; fermeture du média et du plein écran à la fin de l'exercice ; fond `#0A0A0C` ; contrôles vidéo limités à Lecture/Pause, progression, Fermer + flèches ; barre de commandes de l'écran (contenu et ordre identiques, seul le découpage du JSX change).
- **CHANGE** : sens du glissé (deux pages) ; vue cachée transparente avant mesure ; média sur toute la zone grise ; vue de la séance ; plein écran superposé ; Son / Voix aux bords du cadre flottant ; curseur natif de progression ; toucher Lecture/Pause ; relance depuis le début ; Texte en direct désactivé.
- **FORBIDDEN** (respecté) : aucun lecteur ni plein écran réimplémenté ; aucun retournement 3D ; composant partagé de la Pause (`assets/icons/execution-pause*.svg`, `IconCommand`) non modifié ; `app.json` et orientation non modifiés ; aucun push / merge / rebase / reset / stash ; `C:\Dev\KODJO-SERVE` et autres worktrees non touchés ; `node_modules` (jonction) non modifié.

## Classe documentaire et documents touchés
- **B — évolution validée** (citations de Hermann recopiées) :
  - remarque c) : registre ch07 D-203 (annotation datée, texte d'origine conservé) ; `CONCEPTION-EXECUTION-MEDIA.md` § 4 ; formulations dépendantes contraires annotées : ch08 « Face Information et Face Média » (« conservés par Exercice »), ch09 état UI volatile (« face … par Exercice rencontré »). RM-203.8 (ch10) et PRODUCT.md ne contredisent pas : inchangés.
  - me-glisse b) (sens du glissé) : D-611 annoté ; CONCEPTION § 3.
  - me-plein-ecran g) h) i) : D-627 annoté ; CONCEPTION § 7.
- **A — conformité** : me-plein-ecran a) c) d) (décision du 02/12 « écran KODJO … pour superposer le cadre flottant », CONCEPTION § 8 « cadre flottant superposé au média ») ; me-glisse c) (§ 5 « affichés intégralement, ratio conservé », marges admises seulement autour de l'image) — précision consignée en CONCEPTION § 3 et § 7.
- **D — technique** : me-glisse a) (vue cachée avant mesure), me-plein-ecran f) (Texte en direct d'iOS).

## Tests
Voir section « Résultats » (complétée après exécution).

Tests nouveaux ou adaptés (`src/features/execution/media/__tests__/`) :
- `ExecutionMediaZone.test.tsx` : deux pages (sens du glissé, une seule photo) ; vue cachée transparente avant mesure ; média sans marges intérieures ; galerie mixte photo + 2 vidéos ; vue de la séance (média puis infos sur les exercices suivants, exercice sans média, index par exercice) ; plein écran superposé, Son / Voix aux bords, `allowsVideoFrameAnalysis` faux ; curseur de progression (valeur, déplacement → `currentTime`, pas d'écrasement pendant le geste) ; toucher Lecture/Pause, relance depuis le début (plein écran et demi-écran). Attente adaptée et annotée : exercice suivant en vue Média (remarque c) ; barre de progression (curseur natif au lieu de la piste en lecture seule).
- `executionMedia.test.ts` : mémoire de séance (vue de la séance, index par exercice), attente annotée.

## À CLARIFIER
1. **me-galerie** : cause non trouvée dans le code. Vérification ciblée sur iPhone : sur l'exercice « une photo, deux vidéos », vue média — combien de points de pagination, la flèche droite est-elle active ? Si un seul point : l'exercice de la séance n'a qu'un média (les vidéos sont sur un autre Mouvement ou ajoutées ailleurs) ; si trois points et que la flèche ne mène à rien de visible : le décrire, la cause serait alors native (lecture du fichier vidéo).
2. **Rotation du plein écran** (D-627 « rotation suivie », CONCEPTION § 7) : non réalisée. `app.json` est en portrait ; il faut `expo-screen-orientation` et une nouvelle version installée de l'application. Décision de lot / calendrier à prendre par Hermann.
3. **Pause carré blanc (me-plein-ecran b)** : correction à faire dans les icônes partagées (`execution-pause.svg`, `execution-pause-56.svg`), hors module média ; à rattacher à la mission qui corrige `execution-pause-desactive.svg` ou à une mission dédiée.

## Vérifications restant à faire sur iPhone
- Démarrage d'un exercice avec média (après compte à rebours, après récupération) : plus aucun éclair de la vue cachée.
- Une photo : glisser à droite depuis les infos ne fait rien ; à gauche → média ; encore à gauche → rien ; à droite → infos.
- Photo : occupe toute la zone grise (coins arrondis), entière.
- Vue média choisie sur un exercice → exercices suivants avec média en vue média ; exercice sans média → infos ; infos choisies → suivants en infos ; nouvelle séance → infos ; retour sur un exercice → son média courant.
- Plein écran : vidéo sur tout l'écran, cadre et barre par-dessus ; Son et Voix aux bords du cadre ; plus de bouton Texte en direct ; curseur déplaçable (avance / retour) ; toucher la vidéo = pause / lecture ; fin de vidéo → Lecture repart du début (plein écran et demi-écran).
- Le curseur `Slider` d'`@expo/ui` est rendu par la version installée (module natif déjà présent pour les autres vues SwiftUI ; à confirmer).
- me-galerie : vérification ciblée ci-dessus.

## Résultats

### Tests exécutés
- `npx tsc --noEmit` : aucune erreur (code de sortie 0).
- `npx jest --maxWorkers=1 src/features/execution/media` : 2 suites, 32 tests, tous PASS.
- `npx jest --maxWorkers=1 src/features/execution` : 29 suites, 237 tests, tous PASS (code de sortie 0).
- Non exécutés : Jest complet (consigne mémoire du PC) ; `src/shared/i18n` (aucun texte modifié) ; aucun test sur iPhone (fait par Hermann).

### Fichiers modifiés (commit `5fd6a4f2f`)
- `src/features/execution/media/SwipeBetweenViews.tsx`
- `src/features/execution/media/ExecutionMediaZone.tsx`
- `src/features/execution/media/ExecutionMediaStage.tsx`
- `src/features/execution/media/ExecutionMediaFullscreen.tsx`
- `src/features/execution/media/executionMedia.ts`
- `src/features/execution/media/useExecutionMedia.ts`
- `src/features/execution/media/useExecutionVideoPlayer.ts`
- `src/features/execution/ExecutionScreen.tsx` (point de branchement : barre de commandes découpée en Son / centre / Voix, rendu inchangé ; props du plein écran)
- `src/features/execution/media/__tests__/ExecutionMediaZone.test.tsx`, `src/features/execution/media/__tests__/executionMedia.test.ts`
- `docs/CONCEPTION-EXECUTION-MEDIA.md` ; `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` ; `08 – Conception fonctionnelle détaillée.md` ; `09 – Modèle de données fonctionnel.md`
- Ce rapport (commit documentaire rattaché à `5fd6a4f2f`).

### Commits et état Git
- Code, tests et documentation : `5fd6a4f2f`.
- Rapport : commit documentaire suivant, rattaché à `5fd6a4f2f` (hash communiqué dans la réponse de la mission).
- Branche `fix/media-recette-lot39`, non poussée (consigne) ; arbre propre après le commit du rapport.

### Point de vigilance de fusion
`ExecutionScreen.tsx` est aussi modifié par `feat/passer-effort` (même zone de la barre de commandes). Les changements de cette
mission se limitent aux bornes du bloc (`soundToggle`, `centerCommands`, `voiceToggle`, `commandButtons`) et à l'appel du plein
écran ; un conflit textuel reste possible à la fusion.

## Complément du 03/12/2026 (session principale)
- me-plein-ecran b) : rectangle blanc retiré de `assets/icons/execution-pause.svg` et `execution-pause-56.svg` (commit `d6fb754ca`, branche `fix/pause-carre-blanc`), comme `execution-pause-desactive.svg` (af-pause).
- Régression relevée à l'intégration de `feat/passer-effort` : `execution-fait-72-inactif.svg` absent du manifeste des icônes (`visualAssets.test.ts`, « no asset without an entry ») ; entrée ajoutée à `assets/icons/manifest.json`. `npx jest src/shared/ui/__tests__/visualAssets.test.ts` : 8/8.
