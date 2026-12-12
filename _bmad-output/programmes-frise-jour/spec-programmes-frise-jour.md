# Spec BMAD — Écran du programme : frise au jour conforme à Figma (12/12/2026)

Branche `programmes/frise-jour-20261212`, créée depuis `693040c64` (`programmes/structure-d690-20261212`). Aucune fusion.

Sources : Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page Prototype MVP, **PROG 19 « Programme en cours — Frise au jour » (`14207:25691`)**, lu avant de coder (contexte de design et capture). PROG 19b ignorée (variante non retenue) ; PROG 20 (frise à la semaine) non revue, **non modifiée**. Documentation : branche `docs/programmes-paliers-reconciliation-20261210` (commit `3099cd61`), D-633 (en-tête des frises, délimitations), D-672 (comptage, navigation), D-691 (phase unique), contrat CE-PROG-02-C. Branche non fusionnée.

## Demande de Hermann (12/12/2026), recopiée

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
> 4. Routines : titre au-dessus de la barre, barre de 22 points ; marques de séance centrées verticalement ; coupures de repos en pointillé alignées sur la hauteur de la barre.
> - Délimitations : jour, trait plein 0,5 pt gris très clair ; période, trait plein 1 pt gris moyen ; mois, pointillé 1 pt gris foncé ; transition de phase, trait plein 1 pt noir ; repos, fond gris clair sans trait, de la ligne des jours au bas du tableau.
>
> Espacements de l'écran
> - 6 points de plus avant le séparateur au-dessus de « Suivi de la douleur » et après le séparateur au-dessous.
> - 10 points de plus entre le bas du tableau et la carte de la phase sélectionnée.
> - La carte de phase garde Nom, Durée, Volume et l'action.

## Mesures relevées dans Figma (PROG 19, tableau de 354 × 307 à x = 24, y = 347)

| Élément | Figma | Code |
|---|---|---|
| Ligne des mois | 0 à 22 ; nom à 3,5 de la limite, haut 3, Inter Regular 13, #595E66 | `monthLabel`, `MONTH_LABEL_OFFSET` |
| Ligne des jours | 22 à 42 ; numéro du jour à 2,5 de la limite, haut 26, Inter Medium 8,5, #595E66 | `dayAxis` |
| Limites | jour 0,5 #E0E3EB dès 42 ; période 1 #9EA3B2 dès 22 ; transition 1 #141414 dès 22 ; mois pointillé 1 #4A4F61 dès 0 ; limite gauche 1 #9EA3B2 dès 0 | `DayGrid` |
| Repos, aujourd'hui | #EBEDF2, #DBDEFF, de 22 au bas | `DayGrid` |
| Cadres de phase | haut 43, hauteur 50, rayon 7, fond blanc ; sélection #E8EBFF (Hermann : #E8EAFF, retenu) ; nom Inter Medium 12 (sélection Semi Bold), durée Inter Regular 11 #595E66, 2 entre les deux, centrés ; retrait de 2 de part et d'autre de l'étendue de la phase | `DayPhaseFrames` |
| Routines | fond du titre à 15 sous les phases (108), haut 15, rayon 3, blanc 60 %, titre Inter Semi Bold 10,5 ; barre 16,5 sous le haut du fond, 22, rayon 7, contour 1 #595E66 ; pas 52,17 ; 4 sous la dernière barre | `DayStrip`, `DayBar` |
| Marques | 9, centrées sur le jour et sur la barre (6,5) | `dayMark` |
| Coupures de repos | fond #EBEDF2, bords haut et bas pointillés #595E66, à la hauteur de la barre ; bout arrondi pointillé au début ou à la fin de la barre | `DayBar` |
| Ligne de titre → tableau | 4 sous le contrôle de vue | `dayStrip.marginTop: 1` (ligne de titre de 44, contrôle de 38) |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : ligne de titre du plan (titre, flèches, contrôle « Vue du plan ») ; frise à la semaine (PROG 20) et ses phases au-dessus ; calendrier ; carte de phase (Nom, Durée, Volume, action) ; carte de routine ; sélecteurs de période et de structure ; phrase de réglage ; interrupteur du suivi de la douleur.
- **CHANGE** : tableau de la frise au jour (mois, jours, phases dans le tableau, routines, délimitations) ; rattachement des repos insérés à une phase (calendrier) ; espaces autour des séparateurs du suivi de la douleur (+6) ; espace avant la carte de phase (+10).
- **FORBIDDEN** : PROG 19b, PROG 20 ; fusion de la branche de documentation ; changement de style hors de la frise au jour.

## Règles appliquées et choix

- **Largeur des phases (B)** : `dayStripLayout.phaseFrames` — x = indice du premier jour de la phase dans la fenêtre × largeur d'un jour ; largeur = jours calendaires de la phase dans la fenêtre × largeur d'un jour ; tronquée au bord de la fenêtre. Les repos comptent : le calendrier rattache chaque jour, repos compris, à sa phase.
- **Repos inséré (B)** : `programCalendar.stepDay` — début de période : la phase que le prochain jour actif consommera ; fin de période : celle du dernier jour actif. [Inséré à une transition : entre les deux phases, sans phase (D-633) — remplacé.] Effet de bord voulu : la durée affichée d'une phase (`phaseDays`, jours de sa bande) et son Volume comptent ce repos, comme les repos insérés à l'intérieur de la phase le faisaient déjà.
- **Transitions (B)** : la limite au début d'un jour porte la nature la plus forte : transition, puis mois, puis période, puis jour (`stripBoundaries`). La transition est donc sur le bord commun des deux cadres. Un début de mois qui est aussi une transition : pointillé dans la ligne des mois, trait noir en dessous.
- **Retrait des cadres (A, Figma)** : la boîte de chaque phase est exactement son étendue en jours ; le fond blanc est en retrait de 2 de chaque côté, comme dans Figma (113,81 pour 118). La limite tombe au milieu des 4 points qui séparent deux cadres.
- **Ligne des mois (A)** : nom entier s'il tient avant le début du mois suivant (ou la fin du programme dans la fenêtre), abrégé sinon ; largeur estimée (`estimateTextWidth`, choix D).
- **Phase unique (D-691)** : son cadre est dans le tableau, au même style, avec « + » à droite (PROG 16 n'est pas redessinée dans ce format ; déduction de la règle « au style des autres phases, avec + »).
- **Messages des phases** (avis de passage en manuel, dépassement) : au-dessus du tableau, à la place de l'ancien en-tête.
- **Frise à la semaine** : inchangée (en-tête des phases au-dessus, repères « mois / jour »).
- **Choix D** : pointillés `3 3` (mois) et `3 2` (coupures), le motif Figma n'étant pas exposé ; libellé de routine maintenu dans la largeur du tableau ; titre de routine au premier jour sans repos de la barre (Figma, « Course fractionnée »).

## Écarts relevés, non corrigés (hors demande)

- Ligne de titre du plan : Figma 14 Semi Bold, code 15 ; fond du contrôle de vue : Figma blanc 60 %, code #E6E7EC. Non modifiés (Hermann : ne pas changer ce qui n'est pas demandé).

## À CLARIFIER

- **F-1** — Repos inséré en récurrence **personnalisée** à une transition de phase : il n'est ni « en fin » ni « en début de période ». Appliqué : phase du dernier jour actif (comme un repos de fin), et phase suivante s'il précède tout jour actif. Recommandation : garder ainsi.
- **F-2** — Cadre de la phase unique dans le tableau avec « + » à droite (pas de maquette PROG 16 dans ce format). Recommandation : garder ; redessiner PROG 16 si Hermann le souhaite.

## Synchronisation code et documentation

- **Classe B** — rattachement des repos insérés à leur phase et largeur des cadres en jours : demande explicite de Hermann du 12/12/2026, recopiée ci-dessus. Source normative sur la branche non fusionnée `docs/programmes-paliers-reconciliation-20261210` : patch **préparé, non appliqué**, `_bmad-output/programmes-frise-jour/doc-repos-insere-phase.patch` (registre D-633, « Repos à une transition de phase » ; `KODJO-Programme-calendrier-repos-phases-2026-12-10.md`, « Repos à une transition »), vérifié par `git apply --check --cached` sur un index temporaire à `3099cd61`.
- **Classe A** — tableau de la frise au jour (mois, jours, phases dans le tableau, routines, délimitations) : D-633 « En-tête des frises », CE-PROG-02-C « Tableau des frises », Figma PROG 19.
- **Classe A** — espaces autour des séparateurs du suivi de la douleur : D-633, précisions du 12/12/2026 (« espace autour des séparateurs du suivi de la douleur sur les écrans du programme ») ; valeurs de Hermann.
- **Classe D** — espace de 10 avant la carte de phase, estimation des largeurs de texte, motifs de pointillés.
- Tests ajustés : `programCalendar.test.ts`, C08 inséré (« le repos est entre les deux phases, sans phase » remplacé), cas fin et début de période ajoutés.
