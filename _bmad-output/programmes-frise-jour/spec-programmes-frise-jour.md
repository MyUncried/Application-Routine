# Spec BMAD — Écran du programme : frise au jour conforme à Figma (12/12/2026)

Branche `programmes/frise-jour-20261212`, créée depuis `693040c64` (`programmes/structure-d690-20261212`). Aucune fusion.

Sources : Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page Prototype MVP, **PROG 19b « Programme en cours — Frise au jour — cases colorées (variante) » (`14566:1365`)**, version retenue, lue avant de coder (contexte de design et capture). PROG 19 (`14207:25691`) est l'ancienne. PROG 20 (frise à la semaine) non revue, **non modifiée**. Documentation : branche `docs/programmes-paliers-reconciliation-20261210` (commit `3099cd61`), D-633 (en-tête des frises, délimitations), D-672 (comptage, navigation), D-691 (phase unique), contrat CE-PROG-02-C, calendrier du programme « Repos à une transition ». Branche non fusionnée.

## Historique de la demande

1. Première demande (12/12/2026) sur PROG 19 : livrée en `c231837d4` (titre au-dessus de la barre, marques de séance ; repos inséré rattaché à la phase qu'il suit ou précède, y compris à une transition).
2. Correction de Hermann (12/12/2026) : « C'est l'écran PROG 19b et pas PROG 19 la référence », avec la demande recopiée ci-dessous. Elle précise aussi la règle des repos à une transition : la modification du calendrier de `c231837d4` est retirée, et le patch documentaire « préparé, non appliqué » est supprimé (la documentation existante était juste).

## Demande de Hermann (12/12/2026), recopiée

> C'est l'écran PROG 19b et pas PROG 19 la référence
> Mets l'écran du programme en conformité avec Figma pour la frise au jour.
>
> Point essentiel : largeur des phases
> - Le cadre de chaque phase est placé sur le même axe de temps que les colonnes de jours : x = (premier jour de la phase − premier jour affiché) × largeur d'un jour ; largeur = nombre de jours calendaires de la phase × largeur d'un jour.
> - Les jours de repos comptent dans la phase, qu'ils soient intégrés ou insérés. Un repos inséré appartient à la phase de la période qu'il suit (repos en fin de période) ou qu'il précède (repos en début de période) ; il allonge donc sa phase, et le cadre s'élargit d'autant.
> - Les limites de transition de phase tombent exactement sur les bords des cadres. Une phase coupée par le bord de la fenêtre est tronquée au bord.
> - Ne répartis jamais les cadres en largeurs égales ou arrondies : la largeur se calcule en jours.
>
> Tableau de la frise (de haut en bas, sous la ligne de titre du plan)
> 1. Ligne des mois : nom du mois en entier s'il a la place, abrégé sinon, taille 13, non gras, aligné sur le début du mois. Seules la limite du début de mois et la limite gauche de la frise montent jusqu'à cette ligne.
> 2. Ligne des jours : jour de début de chaque période. Marges plus grandes que celles de la ligne des mois (voir Figma).
> 3. Ligne des phases : cadres dans le tableau, au premier plan, hauteur 50, nom et durée centrés verticalement, fond blanc ; phase sélectionnée sur le fond bleu clair des valeurs actives (#E8EAFF). Espace sous les phases comme dans Figma.
>
> [Remplacé le 15/12/2026, Hermann : fond de la phase conservé, texte en bleu KODJO, liseré bleu de 2 — voir `programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.]
> 4. Routines : une ligne par routine. Barre de 22 points, fond blanc, bord gris ; titre de la routine dans la barre, à gauche, tronqué par « … » si la barre est trop courte (nom complet dans la carte). Pas de marque de statut de séance sur la frise. Coupures de repos en pointillé alignées sur la hauteur de la barre. Écart entre barres comme dans Figma.
> - Délimitations : jour, trait plein 0,5 pt gris très clair ; période, trait plein 1 pt gris moyen ; mois, pointillé 1 pt gris foncé ; transition de phase, trait plein 1 pt noir ; repos, fond gris clair sans trait, de la ligne des jours au bas du tableau.
>
> Espacements de l'écran
> - 6 points de plus avant le séparateur au-dessus de « Suivi de la douleur » et après le séparateur au-dessous.
> - 10 points de plus entre le bas du tableau et la carte de la phase sélectionnée.
> - La carte de phase garde Nom, Durée, Volume et l'action.
> - Les jours de repos situés à l'intérieur d'une phase comptent dans sa largeur, qu'ils soient intégrés ou insérés. Repos à une transition : intégré, il appartient à la phase qui commence ; inséré, il n'appartient à aucune phase et laisse un écart entre les deux cadres (calendrier du programme, « Repos à une transition »).

**Lecture retenue** : le dernier point précise le « Point essentiel ». Un repos inséré à l'intérieur d'une phase (il suit ou précède une période de cette phase) l'allonge ; à une transition, il n'appartient à aucune phase et laisse un écart. C'est la règle documentée (D-633, calendrier « Repos à une transition »), déjà appliquée par le calendrier avant `c231837d4`.

## Mesures relevées dans Figma (PROG 19b, tableau de 354 × 229 à x = 24, y = 347)

| Élément | Figma | Code |
|---|---|---|
| Ligne des mois | 0 à 22 ; nom à 3,5 de la limite, haut 3, Inter Regular 13, #595E66 | `monthLabel`, `MONTH_LABEL_OFFSET` |
| Ligne des jours | 22 à 42 ; numéro du jour à 2,5 de la limite, haut 26, Inter Medium 8,5, #595E66 | `dayAxis` |
| Limites | jour 0,5 #E0E3EB dès 42 ; période 1 #9EA3B2 dès 22 ; transition 1 #141414 dès 22 ; mois pointillé 1 #4A4F61 dès 0 ; limite gauche 1 #9EA3B2 dès 0 | `DayGrid` |
| Repos, aujourd'hui | #EBEDF2, #DBDEFF, de 22 au bas | `DayGrid` |
| Cadres de phase | haut 43, hauteur 50, rayon 7, fond blanc ; sélection #E8EBFF (Hermann : #E8EAFF, retenu) [Remplacé le 15/12/2026, Hermann : fond de la phase conservé, texte en bleu KODJO, liseré bleu de 2 — voir `programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.] ; nom Inter Medium 12 (sélection Semi Bold), durée Inter Regular 11 #595E66, centrés ; retrait de 2 de part et d'autre de l'étendue de la phase | `DayPhaseFrames` |
| Routines | première barre à 12 sous les phases (105) ; barres de 22 au pas de 30 ; rayon 7, fond blanc, bord 1 #595E66 ; 12 sous la dernière barre | `DayStrip`, `DayBar` |
| Titre dans la barre | Inter Medium 10,5 #141414, à 6 du bord gauche, haut 4,5, hauteur 13, largeur barre − 12, « … » | `dayRoutineName` |
| Marques de séance | aucune | — |
| Coupures de repos | fond #EBEDF2, bords haut et bas pointillés #595E66, à la hauteur de la barre ; bout arrondi pointillé au début ou à la fin de la barre ; titre par-dessus | `DayBar` |
| Ligne de titre → tableau | 4 sous le contrôle de vue | `dayStrip.marginTop: 1` |
| Tableau → carte de phase | 18 dans Figma ; demande : +10 sur l'écart actuel (12) | `phaseCardGap` |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : ligne de titre du plan (titre, flèches, contrôle « Vue du plan ») ; frise à la semaine (PROG 20) et ses phases au-dessus ; calendrier ; carte de phase (Nom, Durée, Volume, action) ; carte de routine ; sélecteurs de période et de structure ; phrase de réglage ; règle du calendrier pour les repos à une transition.
- **CHANGE** : tableau de la frise au jour (mois, jours, phases dans le tableau, routines au format 19b, délimitations) ; espaces autour des séparateurs du suivi de la douleur (+6) ; espace avant la carte de phase (+10).
- **FORBIDDEN** : PROG 20 ; fusion de la branche de documentation ; changement de style hors de la frise au jour.

## Règles appliquées et choix

- **Largeur des phases (A)** : `dayStripLayout.phaseFrames` — x = indice du premier jour de la phase dans la fenêtre × largeur d'un jour ; largeur = jours calendaires de la phase dans la fenêtre × largeur d'un jour ; tronquée au bord de la fenêtre. Les repos à l'intérieur d'une phase comptent (le calendrier les rattache à la phase).
- **Repos à une transition (A)** : intégré, phase qui commence ; inséré, aucune phase, écart entre les deux cadres (D-633 ; calendrier « Repos à une transition »). Le calendrier n'est pas modifié sur ce point (retour à la règle d'avant `c231837d4`).
- **Repos inséré au début du programme** (début de période, avant le premier jour actif) : il est à l'intérieur de la première phase, pas à une transition ; il appartient donc à la première phase. Avant ce lot, il restait sans phase : le cadre de la première phase commençait après lui (classe A : « les jours de repos situés à l'intérieur d'une phase comptent dans sa largeur »).
- **Transitions (A)** : la limite au début d'un jour porte la nature la plus forte : transition, puis mois, puis période, puis jour (`stripBoundaries`). Phases contiguës : la transition est sur le bord commun. Repos inséré entre deux phases : un seul trait noir, au début de la phase suivante (premier jour après le repos) ; le bord gauche de l'écart est une limite de période (gris), sauf début de mois (pointillé). [Transition sur les deux bords — remplacé, F-1.]
- **Retrait des cadres (Figma)** : la boîte de chaque phase est exactement son étendue en jours ; le fond blanc est en retrait de 2 de chaque côté, comme dans Figma (113,81 pour 118). Entre deux phases contiguës, la limite tombe au milieu des 4 points qui séparent les cadres.
- **Ligne des mois (A)** : nom entier s'il tient avant le début du mois suivant (ou la fin du programme dans la fenêtre), abrégé sinon ; largeur estimée (`estimateTextWidth`, choix D).
- **Routines (PROG 19b)** : une ligne par routine ; titre dans la barre, à gauche, tronqué par « … » ; pas de marque de séance (le comptage reste dans la carte de phase et la frise à la semaine).
- **Phase unique (D-691)** : son cadre est dans le tableau, au même style, avec « + » à droite (pas de maquette dans ce format ; déduction de la règle « au style des autres phases, avec + »).
- **Messages des phases** (avis de passage en manuel, dépassement) : au-dessus du tableau, à la place de l'ancien en-tête.
- **Choix D** : pointillés `3 3` (mois) et `3 2` (coupures), le motif Figma n'étant pas exposé.

## Écarts relevés, non corrigés (hors demande)

- Ligne de titre du plan : Figma 14 Semi Bold, code 15 ; fond du contrôle de vue : Figma blanc 60 %, code #E6E7EC. Non modifiés.

## Arbitrages de Hermann (12/12/2026), recopiés

- **F-1** (proposé : un trait noir sur chacun des deux bords de l'écart) — « F-1 : non. Un seul trait noir de transition, au début de la phase suivante (premier jour après le repos inséré), conformément au calendrier du programme (« Transition de phase » = premier jour de la phase suivante). Le bord gauche de l'écart reste une limite de période (trait plein gris) ; le fond de repos et la fin du cadre de la phase précédente suffisent à montrer l'écart. » Appliqué dans `stripBoundaries` (classe A : calendrier du programme, « Transition de phase »).
- **F-2** (cadre de la phase unique dans le tableau avec « + » à droite) — « F-2 : oui, garde ce rendu (D-691 + frise au jour PROG 19b). » Conservé (classe A : D-691, PROG 19b).

## Recette du 12/12/2026 — liseré des cadres

- Hermann : « Mets un liseré fin au bord du cadre des phases. Ce bord ne doit pas toucher les séparations verticales ».
- Appliqué : liseré fin (`StyleSheet.hairlineWidth`, `colors.border` #E0E3E8, comme les cadres des phases de la frise à la semaine) sur le cadre de chaque phase de la frise au jour, phase unique comprise, sélectionnée ou non. Le cadre reste en retrait de 2 de part et d'autre de l'étendue de la phase : 1,5 d'écart avec une limite verticale de 1 centrée sur le bord (transition, période, mois, limite gauche). Les limites internes à une phase passent derrière le cadre, comme dans Figma.
- Synchronisation : rendu, sans règle métier (D). Écart à Figma demandé par Hermann : PROG 19b (cadres sans liseré) à aligner dans Figma.

## Recette du 13/12/2026 — défilement fluide de la frise au jour

- Hermann : « Est il possible de faire déplacer les semaines de manière fluide lors du glisser gauche et droit ? Déplacement fluide, arrêt avec un ralenti, pas brutalement. »
- Frise au jour seulement (frise à la semaine et calendrier inchangés : glissement par saut).
- Défilement horizontal natif (`ScrollView`) : le contenu suit le doigt, élan au lâcher, ralenti, arrêt en douceur sur un début de semaine du programme (`snapToInterval` d'une semaine ; mêmes bornes que les flèches : début du programme, dernière plage de 6 semaines). Un lancer rapide peut franchir plusieurs semaines.
- Le titre (« 22 sept. – 2 nov. ») suit la plage visible pendant le défilement ; à l'arrêt, la plage devient celle du plan (flèches grisées aux bornes).
- Les flèches font défiler en douceur d'une semaine.
- Le tableau couvre tout le programme : une phase coupée par le bord n'est plus tronquée mais coupée au défilement ; son nom et sa durée restent centrés sur sa partie visible ; le nom du mois et le titre d'une routine restent collés au bord gauche de la vue ; le « + » de la phase unique reste visible ; limite gauche (trait de période) au bord de la vue.
- Conséquence : une ligne par routine du programme (et non plus seulement par routine présente dans les 6 semaines affichées), pour que la hauteur du tableau ne saute pas pendant le défilement.
- Synchronisation : A — « flèches et glissement horizontal » (spec du lot 4, S3 ; D-633) conservés, sans pas imposé ; rendu du mouvement : D. Aucun document à modifier.
- F-3 (lignes des routines absentes de la plage affichée, vides, pour une hauteur stable) — arbitré par Hermann le 13/12/2026 : « F-3 oui ok ». Conservé. [Point ouvert, recommandation « garder » — résolu.]

## Recette du 13/12/2026 — plusieurs semaines et retour haptique

- Hermann : « Et de pouvoir se déplacer de plus d'une semaine à la fois, si mon mouvement de glisser est plus rapide ou ample. Avec un retour haptique à chaque semaine passée. »
- Plusieurs semaines à la fois : l'arrêt est la semaine la plus proche du point où mène l'élan (`snapToInterval`, `disableIntervalMomentum={false}`, ralenti normal) ; un geste ample déplace d'autant de semaines que le doigt parcourt.
- Retour haptique à chaque semaine franchie (`Haptics.selectionAsync`, le même tic que les roulettes), un par semaine même si l'élan en franchit plusieurs entre deux positions ; seulement pendant le geste de l'utilisateur (glisser puis élan), pas au défilement des flèches. Suivi isolé dans `WeekScrollTracker` (`dayStripLayout.ts`).
- Correction au passage : le titre suivait encore l'ancienne plage après « ‹ » lorsque la plage revenait à une semaine déjà vue ; il est réinitialisé à chaque nouvelle plage.
- Synchronisation : D (comportement du geste, sans règle métier) ; aucun document à modifier.

## Recette du 13/12/2026 — clé React en double `phase-1`

- Constat de Hermann (13/12/2026, après un rechargement, à l'ouverture d'un programme) : « Encountered two children with the same key, `phase-1` ».
- Cause (démontrée par test) : une phase peut avoir plusieurs cadres dans la frise au jour quand des jours hors programme coupent sa bande — calendrier à plusieurs versions du réglage (début déplacé après coup, ou prolongation après la fin). Exemple reproduit : phase unique `phase-1`, début repoussé de 10 jours avec effet au 5ᵉ jour → cadres aux jours 0–4 et 10–37. Les cadres étaient indexés par l'identité de la phase : deux cadres, même clé. Le défilement continu (tableau sur tout le programme) rend le cas plus fréquent ; il existait déjà dans une plage de 6 semaines.
- Correction : clé par cadre (`phase@premier jour`) dans `DayPhaseFrames`. Aucun changement du calendrier ni des données.
- Sans lien : routines partageant des séances avec un autre programme (aucune liste indexée par séance dans l'écran du programme).
- Test : `dayStrip.frise-jour.test.tsx` « phase en plusieurs cadres » (échoue sans la correction, passe avec).
- Synchronisation : D (technique). Observation non arbitrée, non traitée : l'affichage de jours hors programme au milieu d'une phase après un début déplacé relève du calendrier (versions), pas de cette correction.

## Recette du 13/12/2026 — vidéo du défilement

- Source : enregistrement d'écran de Hermann (13/12/2026, 00:44, « Réeducation de mon genou », 13 déc. 2026 – 27 févr. 2027, 7,75 s, sans commentaire), lu image par image. Défilement continu observé (positions intermédiaires), arrêt sur les semaines, titre qui suit.
- Défaut 1 — noms de phases qui débordent : une phase coupée par le bord droit (« Course ») a son nom centré sur sa partie visible, plus large que celle-ci ; il débordait sur le cadre voisin (« 1 semai…2 semaine »). Correction : le cadre coupe son contenu (`overflow: "hidden"`). Classe D.
- Défaut 2 — repères « 13 » et « 14 » collés : le programme commencé le 13 déc. a été modifié le jour même (phases) ; la nouvelle version du réglage prend effet le lendemain, et le plan marquait toute date d'effet comme début de période. Correction : la date d'effet ne commence une période que si elle change le découpage (ancrage, mode, durée de la période, repos). Classe A : périodes glissantes « tous les N jours depuis l'ancrage » (D-633) ; le repère à chaque date d'effet était un choix d'implémentation du lot 4, non documenté [remplacé].
- Non modifié (comportement attendu) : le nom d'un mois poussé hors de la vue par le mois suivant est coupé par le bord (« mbre ») ; le repère « 31 » est traversé par le pointillé du 1er février (déjà le cas avant le défilement).
- Tests : `programPlanModel.test.ts` « nouvelle version sans changement de découpage » (échoue sans la correction, passe avec ; date d'effet qui change la durée de la période : repère conservé). Suites programmes, planification, domaine et i18n : 3 279 tests passés, 4 ignorés ; tsc et eslint sans erreur.

## Recette du 13/12/2026 — noms des phases au bord droit

- Hermann : « Voici le mouvement à corriger lors du glisser droit, les objects ne disparaissent pas au bon moment à droite et chevauchent d'autres objets » (même vidéo, 00:44).
- Constat image par image (bord droit, glisser vers la droite) : le nom et la durée d'une phase coupée par le bord droit (« Course ») restaient centrés sur sa partie visible, qui se rétrécit ; le texte glissait vers la gauche, sortait de son cadre et recouvrait le cadre voisin (« MarcheCours », « 1 semai2 semai »). La coupe ajoutée juste avant (`overflow`) supprimait le chevauchement, mais laissait un texte coupé au milieu.
- Correction (`visibleCenterTrack`) : le texte est centré sur la partie visible tant qu'il y tient ; ensuite il reste collé au bord intérieur du cadre (gauche pour une phase qui sort à droite, droit pour une phase qui sort à gauche) et quitte la vue avec lui. Texte plus large que le cadre : centré, sans décalage (tronqué par « … »). Classe D.
- Test : `dayStrip.frise-jour.test.tsx` « nom d'une phase coupée par le bord » (le texte ne sort jamais du cadre ; collé au bord quand la partie visible est trop étroite). Suites programmes, planification, domaine et i18n : 3 280 tests passés, 4 ignorés ; tsc et eslint sans erreur.

## Recette du 13/12/2026 — durée de la dernière phase (cadre et carte)

- Capture de Hermann (13/12/2026, 01:08, sans commentaire) : « Réeducation de mon genou », 12 semaines ; cadre « Phase 5 — 2 semaines » (sélectionné) et carte « Durée 1 semaine ».
- Cause : la carte lisait la durée enregistrée de la phase ; la dernière phase s'étend jusqu'à la fin du programme (P3 ; P-3 : « Sa durée enregistrée est sans effet : la dernière phase s'étend jusqu'à la fin ») et le programme a été allongé après coup (11 → 12 semaines) : 1 période enregistrée, 2 réelles. Le cadre lisait la bande, d'où l'écart. La roue partait aussi de 1, et l'écart appliqué à la fin était compté depuis 1 (choisir 3 aurait repoussé la fin de 2 semaines au lieu d'une).
- Correction (classe A, P3 ; même lecture que P-4 pour la phase unique) : `currentPeriods` (`phaseMutations.ts`) — dernière phase : durée de sa bande en périodes (jours de la bande en intégré, jours actifs en inséré), au moins une ; autres phases : durée enregistrée. Utilisée par la carte (« Durée »), la valeur de départ de la roue et `resizePhase` (écart compté depuis la durée courante).
- Non modifié (reporté par Hermann le 12/12/2026 : « Non pas pour l'instant ») : le « + » (`addPhase`) lit toujours la durée enregistrée de la dernière phase (diagnostic `2026-12-12_PROGRAMMES-AJOUT-PHASE-DIAGNOSTIC.md`, même cause).
- Test : `phaseMutations.test.ts` « dernière phase allongée par la durée du programme » (durée courante 3 pour 1 enregistrée ; roue à 4 : une période de plus). Suites programmes, planification, domaine et i18n : 3 281 tests passés, 4 ignorés ; tsc et eslint sans erreur.

## Recette du 13/12/2026 — numéros des jours

- Hermann : « Augmente la taille des numéros de jours, à l'identique du mois ».
- Appliqué (`dayAxis`) : Inter Regular 13, gris secondaire, comme le nom du mois ; centré dans la ligne des jours (haut 24, hauteur de ligne 16). [Inter Medium 8,5 (mesure PROG 19b) — remplacé.]
- Test : `dayStrip.frise-jour.test.tsx` (police, taille et couleur identiques au mois). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu). Écart à Figma demandé par Hermann : PROG 19b (numéros en 8,5) à aligner.

## Recette du 13/12/2026 — espace sous les numéros des jours

- Hermann : « Augmente un peu l'espace après les numéros de jours ».
- Appliqué : ligne des jours, cadres des phases et barres descendus de 4 (`DS` : fin de la ligne des jours 46, cadres à 47, première barre à 109) ; 7 entre le bas des numéros et les cadres, au lieu de 3. Les traits fins des jours commencent toujours à la fin de la ligne des jours. [42, 43, 105 — remplacés.]
- Test : `dayStrip.frise-jour.test.tsx` (cadres à 47, barre à 109). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu) ; Figma PROG 19b à aligner.

## Recette du 13/12/2026 — numéros des jours un peu plus petits

- Hermann : « Tu peux légèrement réduire la taille du numéro de jour ».
- Appliqué : numéros des jours en Inter Regular 12 (au lieu de 13), même couleur que le mois, même position. Test mis à jour ; `npx jest -w 2 src/features/programs` : 174 tests passés ; eslint sans erreur.
- Synchronisation : D (rendu).

## Recette du 13/12/2026 — libellé « Date de fin fixe »

- Capture et demande de Hermann (13/12/2026, 01:35, carte de période) : « La police et la couleur du texte de la dernière ligne ne semble pas la même que pour les autres lignes ».
- Cause : « Date de fin fixe » utilisait le style `label` (Inter Medium 14) ; Début, Pendant et Fin utilisent `periodRowLabel` (texte courant, 15).
- Correction (`ProgramSheetScreen.tsx`) : « Date de fin fixe » en `periodRowLabel`. « Suivi de la douleur » (autre usage de `label`, hors de la carte) inchangé. Hors du lot frise au jour (carte de période, D-673), corrigé à la demande directe de Hermann.
- Test : `ProgramScreens.test.tsx` (D-673 : style du libellé identique à celui de « Fin »). `npx jest -w 2 src/features/programs` : 174 tests passés ; tsc et eslint sans erreur.
- Synchronisation : D (rendu).

## À CLARIFIER

Aucun.

## Synchronisation code et documentation

- **Classe A** — tableau de la frise au jour (mois, jours, phases dans le tableau, routines, délimitations) : D-633 « En-tête des frises », CE-PROG-02-C « Tableau des frises », Figma PROG 19b.
- **Classe A** — largeur des phases en jours et repos à une transition : D-633 « Repos à une transition de phase », calendrier du programme « Repos à une transition ». Aucun document à modifier. Le patch « préparé, non appliqué » de `c231837d4` (`doc-repos-insere-phase.patch`) est **retiré** : il reposait sur une lecture que la correction de Hermann écarte.
- **Classe A** — espaces autour des séparateurs du suivi de la douleur : D-633, précisions du 12/12/2026 ; valeurs de Hermann.
- **Classe D** — espace de 10 avant la carte de phase, estimation des largeurs de texte, motifs de pointillés.
- **Classe B** — référence PROG 19b, routines (une ligne, titre dans la barre tronqué par « … ») et **aucune marque de statut de séance sur la frise au jour** : demande explicite de Hermann recopiée ci-dessus. Elle précise D-633 (« Plan », « Programme en cours », liste Figma), D-672 (« Marques ») et CE-PROG-02-C (« Programme en cours »), qui prévoyaient une marque par séance sur le plan et citaient PROG 19. Source sur la branche non fusionnée `docs/programmes-paliers-reconciliation-20261210` : patch **préparé, non appliqué**, `_bmad-output/programmes-frise-jour/doc-frise-jour-19b.patch` (annotations datées, textes d'origine conservés ; marques conservées au calendrier), vérifié par `git apply --check --cached` sur un index temporaire à `3099cd61`.
- Tests : `programCalendar.test.ts` (C08 inchangé ; cas fin et début de période ajoutés, dont le repos au début du programme).
