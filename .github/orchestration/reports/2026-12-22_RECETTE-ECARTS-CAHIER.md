# 2026-12-22 — RECETTE-ECARTS-CAHIER

## Identifiant et objectif
Hermann : « Corrige les écarts relevés dans le cahier de test. » Cahier « Recette Programmes lot 2 ».

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221` @ `85a445b20`.

## Écarts ouverts relevés (verdict KO ou note, sans version suivante OK)
- 203 `d711-ajout-cycle` : « La nouvelle phase n'a pas son palier immédiatement, il faut enregistrer le programme pour que le palier apparaisse. »
- 204 `d711-suppression-cycle` : « Le palier reste même après enregistrement et réouverture. Il n'a pas de valeur mais un trait, la phase est
  modifiable, et le dernier palier devient alors Non atteint. La frise est alignée avec le palier. »
- 208 `abandon-creation` (note, capture IMG_1899) : « New programme libre, planifier une séance, fréquence personnalisée, sélection des
  jours puis Valider : L'écran retourne sur l'écran Nouveau format, bouton + sur l'écran, écran figé et il faut fermer l'application. Au
  retour programme apparaît dans le catalogue. »
- 209 `abandon-navigation` : KO, note complétée le 22/12 (capture IMG_1901) : « rattacher une routine existante, sélectionne des
  routines > appuyer sur valider, puis rapidement après annuler le programme : on retourne sur la page nouveau programme, la page est
  figée, le bouton flottant est par dessus la page, il est actif mais ne génère aucune action. »

## Traité
- 203 — classe A (D-711 « la nouvelle charge reçoit un palier copié du précédent ») : la règle (`extendedCycleLevels`) est partagée par
  l'enregistrement (`extendCycleLevels`, comportement inchangé) et la lecture sur le brouillon (`derivationInput` avec les versions du
  brouillon : frise, fenêtre Paliers). Une routine « Fin du programme » suit la fin du brouillon. Rien n'est écrit avant la coche.
  Commit `24e022ded`. Cahier : point 203 v2.

- 204 — classe B. Décision de Hermann du 22/12/2026, recopiée dans la spec D-711 (`_bmad-output/programmes-cycles-d711/spec-cycles.md`) ;
  registre ch. 07, D-711, mis à jour par Hermann (`7eefcc1d3`, branche de documentation). `glidedCycleLevels` : à partir du premier
  palier à venir dont la charge a disparu, chaque palier prend la charge qui suit celle du précédent ; les derniers sans charge passent
  sans phase (« Non atteint »). Les valeurs et identifiants des paliers sont conservés. Les paliers franchis et le palier actif (passage
  enregistré) ne bougent pas. Appliqué à l'enregistrement du programme (`ProgramService.commitEdit`, avant `clearVanishedPhases`) et
  sur le brouillon (frise, Paliers). `extendedCycleLevels` réaffecte d'abord les paliers « Non atteint » aux charges ajoutées.
- 208 et 209 — classe D. Cause (déduite de la note du 209 et des deux captures) : la croix (ou l'enregistrement) touchée pendant que la
  feuille de Rattacher ou de la planification se referme ferme l'écran côté JavaScript ; l'écran natif reste affiché, vide, et seul le
  bouton « + » natif réagit encore au toucher. La fermeture attend désormais la fin de la transition de retour (`useHostScreenFocused`,
  déjà utilisé pour la même cause le 26/11/2026).
  Commit `4b7c04297`. Cahier : points 204, 208 et 209 en v2.

## Hypothèses non démontrées
- 208 : la note ne mentionne pas la croix. Si le blocage survient sans toucher la croix, la cause est ailleurs et reste à chercher.
- Mécanisme natif exact (écran retenu par iOS) déduit du comportement observé, non reproduit hors de l'iPhone.

## Preuves et tests
- `npx tsc --noEmit` : OK ; eslint (2 fichiers) : 0 erreur.
- Jest (après le dernier correctif) : cycleLevels.d711 6/6 ; 11 suites (programLot1, PlanningScreen.cycles.d711, programMilestones.phaseMove,
  programLot2.bornage, ProgramService, programMembership.lot4, RoutineLevelsSheet, levelSchedule.d713, routineLevels.persistence,
  manualLevelPass, ProgramNew.d704) : 162/162 ; ProgramScreens : 88/88.

## Fichiers modifiés
`src/features/programs/RoutineLevelService.ts`, `src/features/programs/ProgramService.ts`, `src/features/programs/ProgramSheetScreen.tsx`,
`src/features/programs/__tests__/cycleLevels.d711.persistence.test.ts`, `src/features/programs/__tests__/ProgramNew.d704.test.tsx`,
`_bmad-output/programmes-cycles-d711/spec-cycles.md`, le présent rapport.

## Vérifications sur iPhone
Points 203, 204, 208 et 209 en v2 dans le cahier.

## Commit final et état Git
Correctifs `24e022ded` (203) et `4b7c04297` (204, 208, 209) ; rapport d'état `966c90205` ; rapport final : commit suivant.
Branche poussée.

## Complément du 22/12/2026 — analyse de la vidéo du point 209 (ScreenRecording 10:35:52, 37 s)
Analyse seule, aucun fichier applicatif modifié.
- Tentatives 1 (0–9 s) et 2 (15–22 s) : Rattacher validé, la feuille se referme, croix touchée aussitôt : retour au catalogue
  Programmes, rien de figé. La page « Nouveau programme » réapparaît environ 2 s plus tard (réouverture par Hermann supposée, non
  démontrée).
- Tentative 3 (28–37 s) : la croix n'est pas touchée. Au premier toucher d'une case dans la feuille Rattacher (≈ 30,8 s), l'écran du
  programme disparaît d'un coup derrière la feuille (en-tête « Nouveau programme » visible au-dessus). Après « Rattacher 3 routines »,
  la feuille se ferme sur la page « Nouveau programme » avec le « + » de l'écran du programme : état figé du 209.
- Disparition instantanée (pas de fondu de 600 ms) : compatible avec un écran du programme remonté (opacité initiale 0, carte non
  présentable sous la feuille) ou retiré par iOS sous la feuille ; cause non démontrée.
- Journal Metro : aucune erreur JavaScript.
- Conclusion : le correctif de la croix (4b7c04297) se comporte comme attendu dans les deux cas filmés ; la tentative 3 est un autre
  défaut, non corrigé. Questions posées à Hermann (réouverture de « Nouveau programme » ; autre toucher que les cases).

## Complément du 22/12/2026 (après-midi) — point 209 : traces de navigation sur iPhone
Traces temporaires `[DIAG-209]` (pile de navigation, montage de l'écran du programme et de Rattacher, sortie demandée) ajoutées dans
`app/_layout.tsx`, `app/program-attach.tsx`, `ProgramSheetScreen.tsx` : non committées, à retirer.
- Côté JavaScript, tout est cohérent à chaque essai, blocages compris : pile juste, aucun remontage, sorties exécutées.
- Au blocage : `program-sheet` toujours en haut de la pile, monté ; la croix n'atteint plus le gestionnaire (aucune « sortie demandée »).
  Le défaut est natif (présentation iOS), après « Rattacher » posé sur l'écran du programme ouvert depuis un format (transparentModal).
- La page « Nouveau programme » ne revenait pas seule : chaque retour correspond à un nouvel appui (nouvelle route `program-new`).
  [Hypothèse « réapparition seule » du complément précédent — infirmée.]
- Correctif de la croix différée (4b7c04297) : jamais sollicité dans ces essais (croix toujours touchée après la fin de transition).
- Hypothèses infirmées : opacité du fondu réappliquée (correctif essayé puis retiré) ; nombre de tentatives ; délai depuis le lancement.
- Sans Rattacher : 20 fermetures sans blocage. Avec Rattacher : blocage intermittent (2e à 4e tentative avec Rattacher dans trois
  sessions ; aucun sur une douzaine dans une autre).
- Cause non trouvée. Pistes : modale React Native de la carte présentée sur le même écran (interaction avec les modales de
  react-native-screens 4.26.2) ; react-native-screens précompilé dans les versions EAS récentes.

## Complément du 22/12/2026 (fin d'après-midi) — point 209 : cause, correctif, fondu de fermeture
- Constat décisif (Hermann) : au blocage, le « + » reste affiché et actif. Seul le contenu de `ScreenFade` (conteneur Reanimated dont
  l'opacité est animée) devenait invisible, donc inerte : iOS ne transmet aucun toucher à une vue d'opacité quasi nulle. Le « + » est
  posé hors de ce conteneur. Cause native exacte de la perte d'opacité : non démontrée (style animé réappliqué après Rattacher).
- Correctif (classe D) : le fondu terminé, le conteneur n'a plus de style animé (`settled`, opacité 1 portée par React). Fondu
  d'apparition inchangé. iPhone : « Plus aucun blocage ».
- Effet observé ensuite : à la fermeture, on voyait la page des formats descendre sous l'écran du programme (séquence identique à la
  vidéo de 10:35, antérieure au correctif). Demande de Hermann : « Rien. Juste la page des catalogues. »
  1. Fondu reposé sur l'écran juste avant la fermeture : sans effet (vidéo 13:14, analysée image par image).
  2. Page « Nouveau programme » fermée en fondu, transparente : voile gris (le plein écran retire le catalogue de l'affichage).
  3. Page « Nouveau programme » en `transparentModal` (le catalogue reste derrière), transparente et en fondu à la fermeture
     (paramètre `closeFade`) : iPhone, « la c'est bon ».
- Traces `[DIAG-209]` retirées.
- Cahier : les points 211 à 247 partageaient des identifiants d'enregistrement (« D-633 », « D-711 », « D-713 »…) ; un OK sur le 212
  effaçait celui du 211. Identifiant propre à chaque point (version 1797945049-78cc) ; ordre des versions du 211 et du 213 rétabli (la
  version à retester est la courante) ; OK de Hermann reportés sur le 211 et le 212. Seule la réponse partagée « D-633 » avait servi.

### Tests
- `npx tsc --noEmit` : 0 erreur.
- `npx eslint` sur les quatre fichiers touchés : 0 problème.
- `npx jest ProgramNew.d704.test.tsx ProgramScreens.test.tsx` : 114/114 (vérification ajoutée : la page des formats reçoit
  `closeFade` à la fermeture).

### Fichiers modifiés
`app/_layout.tsx`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/ProgramNewScreen.tsx`,
`src/features/programs/__tests__/ProgramNew.d704.test.tsx`, `_bmad-output/programmes-cycles-d711/spec-cycles.md`, ce rapport.

### À vérifier sur iPhone
- Point 209 v3 du cahier (règle de gestion : retour au catalogue, rien de figé, après Rattacher, sur plusieurs tentatives).
- Point 208 : vraisemblablement la même cause (fermeture après la feuille de planification), à confirmer par le cahier.
