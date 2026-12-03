# 2026-12-02 — EXEC-MEDIA-RECETTE-LOT39 (état : transféré à la session locale, sans correction)

## Objectif
Demande de Hermann : « J'ai testé le lot 40, corriger les écarts, et dans autres remarques la remarque c) ». Fiche « Recette Programmes » (artefact `DYbwwvFJZPq2HHKm2W8dAy`, collection `results`).

## Branche et commit de départ
`claude/admiring-babbage-5v0tzs` @ `9c563d39`.

## Lecture de la fiche
- Dans la fiche, **lot 39** = « média d'exécution (D-203, D-611, D-627) · `d0104796e` » ; **lot 40** = « abandon d'un format (D-635) · `f9edd8f0e` ».
- Les verdicts saisis portent sur les lignes `me-*` (lot 39) ; **aucun verdict** n'est enregistré pour les lignes `af-*` (lot 40). La remarque c) porte aussi sur le média. Lecture retenue : la demande vise le lot du média (à confirmer).

| Ligne | Verdict | Note de Hermann (résumé) |
|---|---|---|
| me-sans-media, me-video-lecture, me-fin-exercice, me-memoire, me-annonce | OK | — |
| me-glisse | KO | a) au démarrage du chrono du 1er exercice, la photo s'affiche puis disparaît au profit des infos ; b) une seule photo : glisser à droite alterne photo / infos / photo… ; c) l'image doit occuper au maximum le cadre gris (marges en haut et en bas). Vidéo jointe. |
| me-galerie | KO | une photo et deux vidéos : seule la photo est affichée. Vidéo jointe. |
| me-plein-ecran | KO | a) cadre « flottant » posé au-dessus du média ; b) bouton pause avec un cadre carré blanc ; c) boutons annonce vocale et bip à écarter vers les bords ; d) vidéo pas en plein écran ; f) bouton en bas à droite (cadre pointillé, trois traits) qui apparaît / disparaît ; g) pas de déplacement dans la vidéo par la barre de progression ; h) toucher la vidéo doit la mettre en pause / la relancer ; i) en fin de vidéo, impossible de la relancer. |
| me-indisponible | KO (comportement accepté) | photo supprimée de la Photothèque toujours visible : question sur le mécanisme. |
| Autres constats c) | — | « lorsqu'on sélectionne le mode photo pour un exercice d'une séance, les exercices suivants doivent se dérouler avec le mode photo aussi. Et inversement avec le mode information. » |

## Constat bloquant
- Le commit testé `d0104796e` (lot 39) **n'existe pas sur GitHub** (absent de toutes les branches distantes ; recette distante `recette/agenda-axe-20261124` @ `60aed12b`, lot 33).
- Les enregistrements d'écran montrent une version **différente** de `5831eb9e` : la vue suit le doigt pendant le glissé (pages infos / média partiellement visibles), ce que `5831eb9e` ne fait pas (bascule au relâché). Le lot 39 a donc été retouché lors de son intégration locale.
- Corriger sur `5831eb9e` reviendrait à travailler sur une base qui n'est pas celle testée : `WORKTREE_LOCKED` / base non vérifiable. Aucune correction n'est faite avant d'obtenir le code de `d0104796e` (poussé sur une branche distante).

## Éléments déjà établis
- me-indisponible : à l'import, le média est **copié** dans le stockage interne de l'application (`src/infrastructure/media/LocalMediaStore.ts`, `Paths.document` ; règles D-066 / D-068 / D-333). Le supprimer de la Photothèque ne touche pas cette copie : comportement conforme. « Média indisponible » ne s'obtient que si la copie interne manque (fichier effacé, restauration partielle) ; la ligne de recette est à reformuler.
- Remarque c) : contredit la règle écrite (CONCEPTION-EXECUTION-MEDIA § 4, D-203 : face mémorisée **par exercice**, infos par défaut). Demande explicite de Hermann → **classe B** (évolution validée) : la vue choisie (infos / média) devient celle de la séance et s'applique aux exercices suivants qui ont un média ; un exercice sans média reste sur les infos ; nouvelle séance : infos. À consigner au registre et au § 4 avec le correctif.
- me-glisse c) / rule « photo entière, ratio conservé » : un recadrage contredirait D-203 ; « occuper au maximum » peut s'obtenir en réduisant les marges du cadre (sans recadrer) — à vérifier sur le code testé.

## Hypothèses non démontrées
- me-galerie (vidéos non affichées) et me-plein-ecran d), f), g), h), i) : causes à établir sur le code de `d0104796e`.

## Modifications réalisées
Aucune modification applicative (ni avant ni après le transfert) ; ce rapport seulement.

## Tests
Aucun (pas de correction).

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-02_EXEC-MEDIA-RECETTE-LOT39.md`

## Mise à jour du 03/12/2026 — transfert
- La session locale a confirmé que le lot 39 est sa propre implémentation (`feat/execution-media` : `738ee8cc4`, `0b25a1a8b`, `1e0441a3a`, `ba6f2aeab` ; rapport `2026-12-02_EXEC-MEDIA-IMPLEMENTATION.md`). La branche de recette a été fusionnée dans cette branche (`ba287c43`) et le code du média a été lu.
- Instruction de Hermann du 03/12/2026 : « c'est l'autre session qui a développé le media... du coup c'est à elle de corriger ». **Les corrections du lot 39 et la remarque c) reviennent à la session locale.** Cette session s'arrête sans modifier de code.
- Pistes relevées pendant la lecture, à confirmer par la session locale (non démontrées) :
  - me-glisse b) : `SwipeBetweenViews.tsx` change de vue dans les deux sens de glissement (seuil `SWITCH_RATIO`), d'où l'alternance photo / infos en glissant toujours vers la droite ;
  - remarque c) : `MediaSessionMemory` (`executionMedia.ts`) mémorise la vue **par exercice** ; il faudra une vue unique pour la séance, avec l'index de média gardé par exercice ;
  - me-plein-ecran g), i) : la barre de progression `VideoProgress` (`ExecutionMediaFullscreen.tsx`) est en lecture seule ; le lecteur est créé avec `loop = false`, sans retour au début après la fin, donc « Lecture » ne relance rien une fois la vidéo terminée ;
  - me-plein-ecran h) : aucun geste de toucher sur la vidéo en plein écran.
- me-indisponible : explication déjà donnée plus haut (copie interne à l'import) ; la ligne de recette reste à reformuler.

## Commit final / état Git
Commit documentaire sur `claude/admiring-babbage-5v0tzs`, poussé ; arbre propre.
