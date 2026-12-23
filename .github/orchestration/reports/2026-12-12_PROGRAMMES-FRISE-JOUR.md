# 2026-12-12 — PROGRAMMES-FRISE-JOUR — Écran du programme : frise au jour conforme à Figma

## Identifiant et objectif

PROGRAMMES-FRISE-JOUR. Demande de Hermann du 12/12/2026 : « Mets l'écran du programme en conformité avec Figma pour la frise au jour. » Point essentiel : la largeur des phases se calcule en jours, sur l'axe des colonnes, repos compris. Méthode BMAD ; spec du lot : `_bmad-output/programmes-frise-jour/spec-programmes-frise-jour.md` (demande recopiée textuellement, mesures Figma, PRESERVE / CHANGE / FORBIDDEN, À CLARIFIER, synchronisation).

## Branche et commit de départ

- Dépôt `C:\Dev\kodjo-programmes-lot2`, branche `programmes/frise-jour-20261212` créée depuis `693040c64` (`programmes/structure-d690-20261212`).
- Documentation lue sur `docs/programmes-paliers-reconciliation-20261210` @ `3099cd61` (non fusionnée).

## Périmètre demandé

Tableau de la frise au jour (ligne des mois, ligne des jours, ligne des phases dans le tableau, routines, délimitations) selon PROG 19 (`14207:25691`) ; largeur et position des phases en jours ; espacements de l'écran (+6 autour des séparateurs du suivi de la douleur, +10 avant la carte de phase) ; tests ; spec ; synchronisation ; rapport ; points à vérifier sur iPhone. Exclus : PROG 19b, PROG 20.

## Périmètre réellement traité

Tout le périmètre demandé. La frise à la semaine, le calendrier, la ligne de titre du plan et les cartes sont inchangés.

## Constats

- Avant : phases au-dessus de la frise, en `flex: 1` (largeurs égales), sans lien avec les colonnes ; repères « 15 sept. » en 9 pt sur 18 pt ; barres de 14 ; pas de ligne des mois ; délimitations aux couleurs anciennes.
- Le calendrier laissait **sans phase** un repos inséré situé à une transition (D-633, « entre les deux phases, sans bande ») : la phase ne pouvait donc pas s'allonger de ce repos. La demande de Hermann remplace cette règle (classe B).
- Figma place le fond de chaque cadre en retrait de 2 de part et d'autre de l'étendue de la phase (113,81 pour 118) : la transition tombe au milieu de l'écart de 4. La boîte de la phase est exactement son étendue en jours ; le retrait de Figma est conservé.

## Modifications réalisées

- `src/domain/programs/programCalendar.ts` : un repos inséré prend la phase de la période qu'il suit (fin de période, et personnalisé, F-1) ou qu'il précède (début de période).
- `src/features/programs/dayStripLayout.ts` (nouveau) : calcul pur des cadres de phase (`phaseFrames`), des délimitations (`stripBoundaries`, priorité transition > mois > période > jour), de la limite gauche, des noms de mois (entier ou abrégé), des suites de repos d'une barre.
- `src/features/programs/ProgramPlan.tsx` : frise au jour réécrite selon PROG 19 (`DayGrid`, `DayPhaseFrames`, `DayBar`, `DayStrip`) ; nouvelles props `dayPhases` et `phaseNotices` ; frise à la semaine inchangée.
- `src/features/programs/ProgramSheetScreen.tsx` : phases et messages passés à la frise au jour ; séparateurs du suivi de la douleur à 12 et 9 (au lieu de 6 et 3) ; 10 de plus avant la carte de phase.
- Tests : `src/features/programs/__tests__/dayStrip.frise-jour.test.tsx` (nouveau, 10 tests) ; `src/domain/programs/__tests__/programCalendar.test.ts` (C08 inséré remplacé, cas fin et début de période ajoutés).
- Documentation : spec du lot ; patch documentaire préparé, non appliqué (`_bmad-output/programmes-frise-jour/doc-repos-insere-phase.patch`).

## Preuves et tests

- `npx jest -w 2 src/features/programs src/features/planning src/domain src/shared/i18n` : 196 suites passées, 1 ignorée ; **3 275 tests passés**, 4 ignorés, 0 échec.
- Nouveaux tests : cadres en jours avec repos intégrés ; repos insérés en fin de période (A 18 j, B 18 j, C tronquée à 6 j, suite de C au bord gauche de la fenêtre suivante) ; repos insérés en début de période ; largeurs inégales (7, 21, 14 jours) ; transitions sur les bords communs des cadres ; seule la limite de début de mois monte (1er octobre, indice 16) ; transition un 1er du mois ; noms de mois entier puis abrégé ; rendu (left, width, top 43, hauteur 50, fond blanc, sélection #E8EAFF ; mois et numéros de jour).
- `npx tsc --noEmit` : aucune erreur (hors `.expo/types` généré par Metro). `npx eslint src/features/programs src/domain/programs` : aucune erreur.

## Hypothèses non démontrées

- Rendu exact sur iPhone (pointillés, retrait des cadres, lisibilité des noms dans un cadre d'une semaine) : à vérifier sur appareil ; une suite verte ne le prouve pas.
- La largeur des noms de mois est estimée (choix entier / abrégé), sans mesure réelle du texte.

## Éléments non corrigés ou hors périmètre

- Ligne de titre du plan : 15 pt dans le code, 14 pt dans Figma ; fond du contrôle de vue différent. Non modifiés (pas demandé).
- PROG 20 (frise à la semaine) : inchangée, à revoir quand Hermann l'aura revue.
- À CLARIFIER : F-1 (repos inséré personnalisé à une transition) ; F-2 (cadre de la phase unique dans le tableau, avec « + »).

## Synchronisation code / documentation

- **B** : repos inséré rattaché à sa phase, cadres en jours — demande de Hermann recopiée dans la spec ; patch **préparé, non appliqué** sur la branche documentaire (registre D-633, « Repos à une transition de phase » ; calendrier, « Repos à une transition »), `git apply --check --cached` OK sur `3099cd61`.
- **A** : tableau de la frise au jour (D-633 « En-tête des frises », CE-PROG-02-C « Tableau des frises », PROG 19) ; espaces des séparateurs (D-633, précisions du 12/12/2026).
- **D** : estimation des largeurs de texte, motifs de pointillés, espace avant la carte.

## Vérifications restant à effectuer sur iPhone

1. Ligne des mois : « septembre », « octobre » en entier, taille 13, non gras ; pointillé du début de mois seul à monter jusqu'à cette ligne, avec la limite gauche.
2. Ligne des jours : numéro du jour de début de chaque période, sous la ligne des mois, avec plus d'air.
3. Phases : cadres de 50 dans le tableau, au premier plan, nom et durée centrés ; phase sélectionnée sur fond bleu clair ; chaque trait noir de transition au milieu de l'écart entre deux cadres.
4. Repos insérés (fin de période) : le cadre de la phase s'élargit du repos qui suit sa dernière période ; début de période : du repos qui précède sa première période. Sa durée affichée compte alors ces jours (par exemple « 18 jours »).
5. Programme de plus de 6 semaines : la phase coupée par le bord est tronquée ; flèche ›, la suite repart du bord gauche.
6. Routines : titre au-dessus de la barre de 22, marques centrées, coupures de repos grises à bords pointillés à la hauteur de la barre.
7. Espaces : 6 de plus au-dessus et au-dessous des séparateurs du suivi de la douleur ; 10 de plus entre le bas du tableau et la carte de la phase.
8. Phase unique : cadre pleine largeur dans le tableau avec « + » à droite (F-2).
9. Frise à la semaine et calendrier : inchangés.

## Fichiers modifiés

- `src/domain/programs/programCalendar.ts`
- `src/domain/programs/__tests__/programCalendar.test.ts`
- `src/features/programs/dayStripLayout.ts` (nouveau)
- `src/features/programs/ProgramPlan.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/dayStrip.frise-jour.test.tsx` (nouveau)
- `_bmad-output/programmes-frise-jour/spec-programmes-frise-jour.md` (nouveau)
- `_bmad-output/programmes-frise-jour/doc-repos-insere-phase.patch` (nouveau)
- `.github/orchestration/reports/2026-12-12_PROGRAMMES-FRISE-JOUR.md` (ce rapport)

## Commit final et état Git (première livraison)

`c231837d4` sur `programmes/frise-jour-20261212` (code, tests, spec, patch et ce rapport). Pas de PR, pas de fusion.

---

## Correction — référence PROG 19b (12/12/2026, soir)

### Demande

Hermann : « C'est l'écran PROG 19b et pas PROG 19 la référence » — PROG 19b « Programme en cours — Frise au jour — cases colorées (variante) » (`14566:1365`), version retenue ; PROG 19 est l'ancienne. Demande recopiée dans la spec, avec un point nouveau : « Repos à une transition : intégré, il appartient à la phase qui commence ; inséré, il n'appartient à aucune phase et laisse un écart entre les deux cadres (calendrier du programme, « Repos à une transition »). »

Départ : `c231837d4`. Nœud Figma lu avant de coder (contexte de design et capture).

### Constats

- PROG 19b garde le tableau de PROG 19 jusqu'aux phases (mêmes mesures). Les routines changent : une ligne par routine, barres de 22 au pas de 30, première à 12 sous les phases, 12 sous la dernière (tableau de 229) ; titre dans la barre (Inter Medium 10,5, à 6 du bord, « … ») ; aucune marque de séance.
- Le nouveau point sur les repos à une transition est la règle documentée (D-633 ; calendrier « Repos à une transition »). Le changement du calendrier de `c231837d4` (repos inséré rattaché à une phase même à une transition) la contredisait : il est retiré, ainsi que le patch `doc-repos-insere-phase.patch`.
- Cas limite trouvé en relisant le calendrier : un repos inséré en début de période, au début du programme (avant le premier jour actif), restait sans phase. Il est à l'intérieur de la première phase, pas à une transition : il lui appartient désormais.
- D-633, D-672 et CE-PROG-02-C prévoient une marque par séance sur le plan et citent PROG 19 : la demande de Hermann les précise (classe B).

### Modifications

- `programCalendar.ts` : retour à la règle d'avant `c231837d4` (repos inséré à une transition : aucune phase) ; seul ajout, le repos avant le premier jour actif appartient à la première phase.
- `dayStripLayout.ts` : avec un repos inséré entre deux phases, une limite de transition sur chacun des deux bords de l'écart (F-1).
- `ProgramPlan.tsx` : routines au format PROG 19b (titre dans la barre, tronqué, pas de marque, pas 30, marges 12).
- Tests : `dayStrip.frise-jour.test.tsx` (11 tests ; écarts aux transitions insérées, limites sur les deux bords, titre dans la barre, aucune marque) ; `programCalendar.test.ts` (C08 d'origine rétabli ; fin et début de période, repos au début du programme).
- Documentation : spec mise à jour ; patch **préparé, non appliqué** `_bmad-output/programmes-frise-jour/doc-frise-jour-19b.patch` (D-633 « Plan », « Programme en cours », liste Figma ; D-672 « Marques » ; CE-PROG-02-C « Programme en cours ») — `git apply --check --cached` OK sur `3099cd61` ; `doc-repos-insere-phase.patch` supprimé.

### Synchronisation

- **B** : PROG 19b retenue, routines avec titre dans la barre, pas de marque de statut de séance sur la frise au jour (patch préparé, non appliqué ; marques conservées au calendrier).
- **A** : largeur des phases en jours et repos à une transition (documentation existante, aucun document à modifier) ; tableau (D-633, CE-PROG-02-C) ; espaces des séparateurs.
- **D** : estimation des largeurs de texte, pointillés, espace avant la carte.

### Preuves et tests

`npx jest -w 2 src/features/programs src/features/planning src/domain src/shared/i18n` : 196 suites passées, 1 ignorée ; **3 276 tests passés**, 4 ignorés, 0 échec. `npx tsc --noEmit` : aucune erreur (hors `.expo/types`). `npx eslint src/features/programs src/domain/programs` : aucune erreur.

### Vérifications sur iPhone (remplacent les points 4 et 6 ci-dessus)

- Routines : une ligne par routine, barre blanche de 22 à bord gris, titre dans la barre à gauche, « … » si la barre est trop courte ; aucune pastille de séance ; coupures de repos grises pointillées à la hauteur de la barre, le titre passant par-dessus.
- Repos insérés : un repos à l'intérieur d'une phase élargit son cadre ; à une transition, écart gris entre les deux cadres ; un seul trait noir, au début de la phase suivante (F-1 arbitré, voir plus bas).
- Repos inséré en début de période dès le premier jour : le cadre de la première phase commence au premier jour.

### À CLARIFIER

- F-1 : arbitré le 12/12/2026, voir « Arbitrages F-1 et F-2 ».
- F-2 : arbitré le 12/12/2026 (gardé).

### Arbitrages F-1 et F-2 (Hermann, 12/12/2026)

- F-1 : « F-1 : non. Un seul trait noir de transition, au début de la phase suivante (premier jour après le repos inséré), conformément au calendrier du programme (« Transition de phase » = premier jour de la phase suivante). Le bord gauche de l'écart reste une limite de période (trait plein gris) ; le fond de repos et la fin du cadre de la phase précédente suffisent à montrer l'écart. »
  - Modification : `dayStripLayout.stripBoundaries` — début d'un repos inséré sans phase : limite de période (pointillé si début de mois) ; transition seulement au premier jour de la phase suivante. Test mis à jour (transitions aux indices 18 et 36 ; début d'écart en période, ou en mois le 1er octobre).
  - Synchronisation : classe A (calendrier du programme, « Transition de phase » = premier jour de la phase suivante) ; aucun document à modifier.
- F-2 : « F-2 : oui, garde ce rendu (D-691 + frise au jour PROG 19b). » Aucun changement de code ; classe A (D-691).
- Vérification sur iPhone : à une transition avec repos inséré, un seul trait noir, au bord gauche du cadre de la phase suivante ; le bord gauche de l'écart en trait gris de période.
- Plus aucun point À CLARIFIER. Tests après F-1 : même suite, 196 suites passées, 1 ignorée ; **3 276 tests passés**, 4 ignorés, 0 échec ; tsc et eslint sans erreur.

### Recette — liseré des cadres (Hermann, 12/12/2026)

- Demande : « Mets un liseré fin au bord du cadre des phases. Ce bord ne doit pas toucher les séparations verticales ».
- Modification : `ProgramPlan.tsx`, style `dayPhase` — liseré fin (`hairlineWidth`, #E0E3E8) ; retrait de 2 conservé, soit 1,5 d'écart avec les limites verticales de 1 centrées sur les bords des phases.
- Test : `dayStrip.frise-jour.test.tsx` (liseré présent ; bord du cadre à plus de 0,5 de la limite). `npx jest -w 2 src/features/programs` : 170 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu) ; Figma PROG 19b sans liseré, à aligner.
- iPhone : liseré fin visible autour de chaque cadre (phase unique comprise) ; un petit espace entre le liseré et chaque trait vertical au bord de la phase (transition noire, période grise, mois pointillé, limite gauche).

### Recette — défilement fluide de la frise au jour (Hermann, 13/12/2026)

- Demande : « Est il possible de faire déplacer les semaines de manière fluide lors du glisser gauche et droit ? Déplacement fluide, arrêt avec un ralenti, pas brutalement. »
- Frise au jour seulement (frise à la semaine et calendrier inchangés : glissement par saut).
- Défilement horizontal natif (`ScrollView`) : le contenu suit le doigt, élan au lâcher, ralenti, arrêt en douceur sur un début de semaine du programme (`snapToInterval` d'une semaine ; mêmes bornes que les flèches : début du programme, dernière plage de 6 semaines). Un lancer rapide peut franchir plusieurs semaines.
- Le titre (« 22 sept. – 2 nov. ») suit la plage visible pendant le défilement ; à l'arrêt, la plage devient celle du plan (flèches grisées aux bornes).
- Les flèches font défiler en douceur d'une semaine.
- Le tableau couvre tout le programme : une phase coupée par le bord n'est plus tronquée mais coupée au défilement ; son nom et sa durée restent centrés sur sa partie visible ; le nom du mois et le titre d'une routine restent collés au bord gauche de la vue ; le « + » de la phase unique reste visible ; limite gauche (trait de période) au bord de la vue.
- Conséquence : une ligne par routine du programme (et non plus seulement par routine présente dans les 6 semaines affichées), pour que la hauteur du tableau ne saute pas pendant le défilement.
- Fichiers : `ProgramPlan.tsx` (DayStrip, DayStripContent, DayPhaseFrames, DayGrid), `dayStripLayout.ts` (`dayStripLength`, suivis du défilement), `ProgramSheetScreen.tsx` (`onScrollWindow`), tests `dayStrip.frise-jour.test.tsx` (phase C entière) et `ProgramScreens.test.tsx` (arrêt après élan, geste lent sans élan, flèches).
- Tests : `npx jest -w 2 src/features/programs src/features/planning src/domain src/shared/i18n` : 196 suites passées, 1 ignorée ; 3 276 tests passés, 4 ignorés ; tsc et eslint sans erreur. Le mouvement lui-même (fluidité, ralenti) n'est pas testable en Jest : à vérifier sur iPhone.
- Synchronisation : A (glissement horizontal documenté) et D (mouvement) ; aucun document à modifier.
- iPhone : glisser lentement (la frise suit le doigt, s'arrête sur une semaine) ; lancer (élan puis ralenti, arrêt doux sur un début de semaine) ; titre qui change pendant le défilement ; flèches qui font défiler en douceur ; nom de phase, nom du mois et titre de routine lisibles quand ils sont coupés par le bord ; aucun saut de hauteur.
- F-3 arbitré par Hermann le 13/12/2026 : « F-3 oui ok » — lignes des routines hors de la plage affichée conservées (hauteur stable). Aucun changement de code ; aucun point À CLARIFIER restant.

### Recette — plusieurs semaines et retour haptique (Hermann, 13/12/2026)

- Demande : « Et de pouvoir se déplacer de plus d'une semaine à la fois, si mon mouvement de glisser est plus rapide ou ample. Avec un retour haptique à chaque semaine passée. »
- Plusieurs semaines à la fois : l'arrêt est la semaine la plus proche du point où mène l'élan (`snapToInterval`, `disableIntervalMomentum={false}`, ralenti normal) ; un geste ample déplace d'autant de semaines que le doigt parcourt.
- Retour haptique à chaque semaine franchie (`Haptics.selectionAsync`, le même tic que les roulettes), un par semaine même si l'élan en franchit plusieurs entre deux positions ; seulement pendant le geste de l'utilisateur (glisser puis élan), pas au défilement des flèches. Suivi isolé dans `WeekScrollTracker` (`dayStripLayout.ts`).
- Correction au passage : le titre suivait encore l'ancienne plage après « ‹ » lorsque la plage revenait à une semaine déjà vue ; il est réinitialisé à chaque nouvelle plage.
- Tests : `dayStrip.frise-jour.test.tsx` (une semaine franchie = un signal, plusieurs d'un coup, borne, haptique pendant le geste seulement) ; `ProgramScreens.test.tsx` (trois tics pour trois semaines franchies pendant le glisser, titre après « ‹ »). `npx jest -w 2 src/features/programs src/features/planning src/domain src/shared/i18n` : 196 suites passées, 1 ignorée ; 3 277 tests passés, 4 ignorés ; tsc et eslint sans erreur.
- Synchronisation : D ; aucun document à modifier.
- iPhone : lancer rapide ou glisser ample (plusieurs semaines, arrêt doux sur une semaine) ; un tic par semaine passée, aucun tic avec les flèches.

### Recette — clé React en double `phase-1` (13/12/2026)

- Constat de Hermann (13/12/2026, après un rechargement, à l'ouverture d'un programme) : « Encountered two children with the same key, `phase-1` ».
- Cause (démontrée par test) : une phase peut avoir plusieurs cadres dans la frise au jour quand des jours hors programme coupent sa bande — calendrier à plusieurs versions du réglage (début déplacé après coup, ou prolongation après la fin). Exemple reproduit : phase unique `phase-1`, début repoussé de 10 jours avec effet au 5ᵉ jour → cadres aux jours 0–4 et 10–37. Les cadres étaient indexés par l'identité de la phase : deux cadres, même clé. Le défilement continu (tableau sur tout le programme) rend le cas plus fréquent ; il existait déjà dans une plage de 6 semaines.
- Correction : clé par cadre (`phase@premier jour`) dans `DayPhaseFrames`. Aucun changement du calendrier ni des données.
- Sans lien : routines partageant des séances avec un autre programme (aucune liste indexée par séance dans l'écran du programme).
- Test : `dayStrip.frise-jour.test.tsx` « phase en plusieurs cadres » (échoue sans la correction, passe avec) ; suites programmes, planification, domaine et i18n : 3 278 tests passés, 4 ignorés ; tsc et eslint sans erreur.
- Synchronisation : D (technique). Observation non arbitrée, non traitée : l'affichage de jours hors programme au milieu d'une phase après un début déplacé relève du calendrier (versions), pas de cette correction.
- iPhone : rouvrir le programme concerné après rechargement : plus de message ; la phase apparaît en deux cadres de part et d'autre des jours hors programme.

### Recette — vidéo du défilement (13/12/2026)

- Source : enregistrement d'écran de Hermann (13/12/2026, 00:44, « Réeducation de mon genou », 13 déc. 2026 – 27 févr. 2027, 7,75 s, sans commentaire), lu image par image. Défilement continu observé (positions intermédiaires), arrêt sur les semaines, titre qui suit.
- Défaut 1 — noms de phases qui débordent : une phase coupée par le bord droit (« Course ») a son nom centré sur sa partie visible, plus large que celle-ci ; il débordait sur le cadre voisin (« 1 semai…2 semaine »). Correction : le cadre coupe son contenu (`overflow: "hidden"`). Classe D.
- Défaut 2 — repères « 13 » et « 14 » collés : le programme commencé le 13 déc. a été modifié le jour même (phases) ; la nouvelle version du réglage prend effet le lendemain, et le plan marquait toute date d'effet comme début de période. Correction : la date d'effet ne commence une période que si elle change le découpage (ancrage, mode, durée de la période, repos). Classe A : périodes glissantes « tous les N jours depuis l'ancrage » (D-633) ; le repère à chaque date d'effet était un choix d'implémentation du lot 4, non documenté [remplacé].
- Non modifié (comportement attendu) : le nom d'un mois poussé hors de la vue par le mois suivant est coupé par le bord (« mbre ») ; le repère « 31 » est traversé par le pointillé du 1er février (déjà le cas avant le défilement).
- Tests : `programPlanModel.test.ts` « nouvelle version sans changement de découpage » (échoue sans la correction, passe avec ; date d'effet qui change la durée de la période : repère conservé). Suites programmes, planification, domaine et i18n : 3 279 tests passés, 4 ignorés ; tsc et eslint sans erreur.
- iPhone : faire défiler jusqu'à couper « Course » au bord droit (son nom reste dans son cadre) ; au début du programme, un seul repère « 13 ».

### Recette — noms des phases au bord droit (13/12/2026)

- Hermann : « Voici le mouvement à corriger lors du glisser droit, les objects ne disparaissent pas au bon moment à droite et chevauchent d'autres objets » (même vidéo, 00:44).
- Constat image par image (bord droit, glisser vers la droite) : le nom et la durée d'une phase coupée par le bord droit (« Course ») restaient centrés sur sa partie visible, qui se rétrécit ; le texte glissait vers la gauche, sortait de son cadre et recouvrait le cadre voisin (« MarcheCours », « 1 semai2 semai »). La coupe ajoutée juste avant (`overflow`) supprimait le chevauchement, mais laissait un texte coupé au milieu.
- Correction (`visibleCenterTrack`) : le texte est centré sur la partie visible tant qu'il y tient ; ensuite il reste collé au bord intérieur du cadre (gauche pour une phase qui sort à droite, droit pour une phase qui sort à gauche) et quitte la vue avec lui. Texte plus large que le cadre : centré, sans décalage (tronqué par « … »). Classe D.
- Test : `dayStrip.frise-jour.test.tsx` « nom d'une phase coupée par le bord » (le texte ne sort jamais du cadre ; collé au bord quand la partie visible est trop étroite). Suites programmes, planification, domaine et i18n : 3 280 tests passés, 4 ignorés ; tsc et eslint sans erreur.
- iPhone : glisser lentement vers la droite et regarder le bord droit : le nom d'une phase qui sort reste dans son cadre, collé à son bord gauche, et disparaît avec lui ; aucun texte sur le cadre voisin. Même chose au bord gauche dans l'autre sens.

### Recette — durée de la dernière phase, cadre et carte (13/12/2026)

- Capture de Hermann (13/12/2026, 01:08, sans commentaire) : « Réeducation de mon genou », 12 semaines ; cadre « Phase 5 — 2 semaines » (sélectionné) et carte « Durée 1 semaine ».
- Cause : la carte lisait la durée enregistrée de la phase ; la dernière phase s'étend jusqu'à la fin du programme (P3 ; P-3 : « Sa durée enregistrée est sans effet : la dernière phase s'étend jusqu'à la fin ») et le programme a été allongé après coup (11 → 12 semaines) : 1 période enregistrée, 2 réelles. Le cadre lisait la bande, d'où l'écart. La roue partait aussi de 1, et l'écart appliqué à la fin était compté depuis 1 (choisir 3 aurait repoussé la fin de 2 semaines au lieu d'une).
- Correction (classe A, P3 ; même lecture que P-4 pour la phase unique) : `currentPeriods` (`phaseMutations.ts`) — dernière phase : durée de sa bande en périodes (jours de la bande en intégré, jours actifs en inséré), au moins une ; autres phases : durée enregistrée. Utilisée par la carte (« Durée »), la valeur de départ de la roue et `resizePhase` (écart compté depuis la durée courante).
- Non modifié (reporté par Hermann le 12/12/2026 : « Non pas pour l'instant ») : le « + » (`addPhase`) lit toujours la durée enregistrée de la dernière phase (diagnostic `2026-12-12_PROGRAMMES-AJOUT-PHASE-DIAGNOSTIC.md`, même cause).
- Test : `phaseMutations.test.ts` « dernière phase allongée par la durée du programme » (durée courante 3 pour 1 enregistrée ; roue à 4 : une période de plus). Suites programmes, planification, domaine et i18n : 3 281 tests passés, 4 ignorés ; tsc et eslint sans erreur.
- iPhone : sélectionner « Phase 5 » : la carte affiche « 2 semaines », comme le cadre ; la roue part de 2 ; passer à 3 repousse la fin d'une semaine (13 mars 2027).

### Recette — numéros des jours (13/12/2026)

- Hermann : « Augmente la taille des numéros de jours, à l'identique du mois ».
- Appliqué (`dayAxis`) : Inter Regular 13, gris secondaire, comme le nom du mois ; centré dans la ligne des jours (haut 24, hauteur de ligne 16). [Inter Medium 8,5 (mesure PROG 19b) — remplacé.]
- Test : `dayStrip.frise-jour.test.tsx` (police, taille et couleur identiques au mois). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu). Écart à Figma demandé par Hermann : PROG 19b (numéros en 8,5) à aligner.
- iPhone : numéros des jours de la taille du nom du mois, dans la ligne des jours, sans toucher les cadres des phases ; vérifier « 31 » à côté du pointillé du 1er février.

### Recette — espace sous les numéros des jours (13/12/2026)

- Hermann : « Augmente un peu l'espace après les numéros de jours ».
- Appliqué : ligne des jours, cadres des phases et barres descendus de 4 (`DS` : fin de la ligne des jours 46, cadres à 47, première barre à 109) ; 7 entre le bas des numéros et les cadres, au lieu de 3. Les traits fins des jours commencent toujours à la fin de la ligne des jours. [42, 43, 105 — remplacés.]
- Test : `dayStrip.frise-jour.test.tsx` (cadres à 47, barre à 109). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu) ; Figma PROG 19b à aligner.
- iPhone : un peu plus d'air entre les numéros des jours et les cadres des phases ; le reste du tableau descend d'autant.

### Recette — numéros des jours un peu plus petits (13/12/2026)

- Hermann : « Tu peux légèrement réduire la taille du numéro de jour ».
- Appliqué : numéros des jours en Inter Regular 12 (au lieu de 13), même couleur que le mois, même position. Test mis à jour ; `npx jest -w 2 src/features/programs` : 174 tests passés ; eslint sans erreur.
- Synchronisation : D (rendu).
- iPhone : numéros légèrement plus petits que le nom du mois.

### Recette — libellé « Date de fin fixe » (13/12/2026)

- Capture et demande de Hermann (13/12/2026, 01:35, carte de période) : « La police et la couleur du texte de la dernière ligne ne semble pas la même que pour les autres lignes ».
- Cause : « Date de fin fixe » utilisait le style `label` (Inter Medium 14) ; Début, Pendant et Fin utilisent `periodRowLabel` (texte courant, 15).
- Correction (`ProgramSheetScreen.tsx`) : « Date de fin fixe » en `periodRowLabel`. « Suivi de la douleur » (autre usage de `label`, hors de la carte) inchangé. Hors du lot frise au jour (carte de période, D-673), corrigé à la demande directe de Hermann.
- Test : `ProgramScreens.test.tsx` (D-673 : style du libellé identique à celui de « Fin »). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu).
- iPhone : ouvrir la carte de période ; « Date de fin fixe » écrit comme « Début », « Pendant » et « Fin ».

### Commit final et état Git

Commit de correction sur `programmes/frise-jour-20261212` (code, tests, spec, patch et ce rapport) ; hash et état Git communiqués dans le message de livraison. Pas de PR, pas de fusion.
