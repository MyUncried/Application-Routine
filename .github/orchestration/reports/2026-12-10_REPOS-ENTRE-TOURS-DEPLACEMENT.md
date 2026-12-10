# Ligne « Repos entre les tours » : suivi du déplacement et alignement du texte — 10/12/2026

## Mission

- Demande de Hermann, en conversation, après la recette de `e4-deplacement@v5` :
  - « déplacement de au dessus ou sous un circuit déplié, la ligne de repos entre les tours se déplace après » ;
  - « il faut que le texte soit aligné à gauche avec les autres textes ».
- Branche : `feat/distance-lot-1-socle-exercice-libre` (PR #468). Commit de départ : `c5d40ea65`.

## Analyse historique (règle du 06/10)

- La ligne a été introduite par `9ff239050` (03/12, D-638).
  - Dès l'origine, elle n'est portée par aucune translation. Pendant l'aperçu d'un glisser, le fond et le rail du Circuit suivent `motion.bottom`, mais pas la ligne : elle ne rejoint sa place qu'au rendu de la nouvelle disposition, après le lâcher.
  - Défaut présent depuis l'introduction, et non une régression de `c5d40ea65` (`e4-deplacement@v5`). Attribution **démontrée** par lecture du code ; sa détection est plus récente.
- Le libellé est placé à `SEQUENCE_LABEL_INSET + CARD_OUTSET` depuis `9ff239050`, c'est-à-dire à l'abscisse des bornes (« Compte à rebours »).
  - La DSF (D-638, §1, reprise dans l'en-tête de `CircuitRestLine.tsx`) prescrit « libellé à l'abscisse du texte des cartes ».
  - Écart à la règle écrite, présent depuis l'origine.

## Modifications

- `CompositionScreen.tsx` :
  - la ligne est enveloppée dans un `Animated.View` translaté par `motion.bottom` ;
  - `labelInset` passe à `OCCURRENCE_CARD_TEXT_LEFT`, soit 60 depuis le bord des cartes.
- `OccurrenceCard.tsx` : export de `OCCURRENCE_CARD_TEXT_LEFT`. La valeur est inchangée.
- Test ajouté dans `CompositionScreen.arbitrages0312.test.tsx`.

## Synchronisation code / documentation

- Alignement : classe **A** (conformité à D-638, DSF §1). Aucun document modifié.
- Suivi du bas du Circuit : classe **D** (rendu).

## Tests

- `npx jest --maxWorkers=2` sur `CompositionScreen*`, `Circuit*` et `OccurrenceCard*` : 859 réussis.
- 3 échecs, ceux qui existaient déjà (D-511, T01-S10, R-7), vérifiés sur la base dans la mission `2026-12-10_E4-DEPLACEMENT-V5`.
- `arbitrages0312` : 19 réussis.
- `tsc --noEmit` : aucune erreur dans `src/features/sessions/`.

## Hors périmètre

- Les points d'arrêt rendus en fin de Circuit (`LayoutStopRows`, position finale) ne suivent pas `motion.bottom` non plus. Rien n'a été observé à leur sujet ; ils ne sont pas modifiés.

## À vérifier sur iPhone (8081)

- Ces deux points sont visuels. Hermann les vérifie en direct ; ils ne sont pas ajoutés au cahier.
- Déplacer une carte au-dessus puis au-dessous d'un Circuit déplié de plusieurs tours : la ligne doit suivre le bas du Circuit.
- Le texte « Repos entre les tours » doit être aligné sur le nom des cartes.

## Reprise — vidéo de recette du 10/12/2026, 13:33 (ligne disparue après un dépôt)

**Constat (vidéo `ScreenRecording_12-10-2026_13-33-42_1.mp4`, planches à 8 images/s).** Le libellé est bien aligné sur le texte des cartes. Après le dépôt d'EMOM dans le Circuit (≈ 2,2 s), « Repos entre les tours » disparaît. Le fond du Circuit garde sa place, vide sous EMOM. La ligne ne réapparaît qu'au geste suivant (≈ 4,6 s).

**Comparaison historique.**
- Le défaut a été introduit par `71da4c4c6`, qui place la ligne en permanence dans une vue translatée par `motion.bottom`. La vidéo est postérieure à ce commit (10:59).
- Avant ce commit, la ligne n'avait aucune translation : elle était en retard pendant le geste, mais ne disparaissait jamais.
- Attribution : démontrée pour l'introduction, c'est-à-dire que la seule modification de cette ligne est l'enveloppe. Le mécanisme exact est plausible et non prouvé sur appareil : au dépôt, le registre renouvelle ses valeurs (`e4-deplacement@v5`) et la vue translatée garde la translation de l'aperçu, qui cache la ligne sous la carte suivante.
- Les autres éléments du bord bas, le fond (`layered`) et la queue du rail (`LayoutRailTail`), n'utilisent ces translations que pendant le geste (`motion.active`). Ils ne présentent pas ce défaut.

**Correction (classe D, aucun document).** `RestLineShift` enveloppe la ligne dans la translation seulement pendant le geste. Au repos, la ligne est rendue sans enveloppe : la vue est neuve et ne porte aucune translation résiduelle. C'est le même principe que pour le fond et le rail.

**Tests.**
- Nouveau test dans `CompositionScreen.recette2.test.tsx` :
  - au repos, aucune translation ;
  - pendant l'aperçu, la ligne suit le bas du fond (translation > 0) ;
  - après le dépôt, l'enveloppe est retirée.
- `arbitrages0312` : le test de 11:00 est ajusté, avec annotation de remplacement. Il vérifie qu'il n'y a pas de translation au repos.
- `src/features/sessions` : 2151 réussis et 17 échecs. Ces 17 échecs sont identiques sur la base non modifiée `e79fd190e` (worktree temporaire, retiré). Ils sont donc préexistants et sans lien avec cette correction.
- `tsc` : propre pour `sessions/`.

**À vérifier sur iPhone.** Déposer une carte dans un Circuit de plusieurs tours, puis en retirer une : la ligne doit rester visible à sa place après chaque dépôt.

## Reprise — retour de recette du 10/12/2026, 14 h (sans vidéo)

**Retour de Hermann.**
1. Le repos « se déplace mais disparaît ensuite ».
2. Il « réapparaît après avoir fait autre chose, déployé un mouvement par exemple ».
3. « Les cartes ne se déplacent pas toutes dans un circuit. »
4. « Le repos se déplace au dessus de la carte, il doit passer en dessous de la carte déplacée. »

**Analyse, à partir du code et de la vidéo de 13:33.**

*Points 1 à 3.* Au dépôt, `prepareLayoutCommit(pose)` donne une nouvelle valeur à chaque clé déplacée (e4-deplacement@v5). Les éléments déplacés au niveau Séance et dans un Cycle sont remontés (`useRemountDisplaced`), mais les cartes d'un Circuit ne l'étaient pas (`key={exercise.id}`). Une carte décalée par l'aperçu et restée montée reste liée à l'ancienne valeur, que plus rien n'écrit. Elle est donc figée à sa translation d'aperçu et peut recouvrir la ligne de repos, ce qui explique les points 1 et 2. Elle ne réagit pas non plus au geste suivant, ce qui explique le point 3 : dans la vidéo de 13:33, entre 4,6 et 6,6 s, EMOM, déposée au geste précédent, ne descend pas quand Bhujangasana entre dans le Circuit. Un autre rendu la relie à la nouvelle valeur, d'où sa réapparition.

Attribution :
- démontrée pour l'absence de remontage des cartes de Circuit (code) et pour le point 3 (vidéo) ;
- plausible pour le recouvrement de la ligne, faute de vidéo de ce cas.

Le défaut a été introduit par `c5d40ea65`. Sur le prototype validé (8083), seuls les déplacements au niveau Séance avaient été éprouvés.

*Point 4.* La carte saisie est élevée (`dragElevated`) à l'intérieur de son `CardMotionBlock`. Cette élévation ne vaut pas face aux rangées sœurs du Circuit : la ligne de repos, rendue après les cartes, passe au-dessus. C'est démontré par le code.

**Corrections (classe D, aucun document).**
- La clé React d'une carte de Circuit suit l'identité de sa valeur de translation (`shiftValueKey`) : une nouvelle valeur entraîne une nouvelle vue. Une carte jamais décalée garde sa vue.
- La carte de format posée dans un Circuit garde sa clé. Sa valeur change d'objet pendant la saisie, ce qui casserait le geste (`glisserFormat0412`).
- Le bloc d'une carte de Circuit saisie, tenue ou en retour reçoit `dragElevated` (`LayoutCircuitCard`, `LayoutNestedFormatCard`) et passe au-dessus de la ligne de repos.

**Tests.**
- Nouveau test dans `CompositionScreen.recette2.test.tsx` :
  - a2, décalée par l'aperçu, reçoit une vue neuve au dépôt et sa translation est nulle ;
  - a1, jamais décalée, garde la même vue ;
  - la carte saisie a un zIndex de 3.
- `src/features/sessions` : 2152 réussis et 17 échecs. Ce sont les mêmes 17 échecs préexistants que sur `e79fd190e`.
- `tsc` : propre pour `sessions/`.

**À vérifier sur iPhone.**
- Dans un Circuit déplié de plusieurs tours, enchaîner plusieurs déplacements, en y entrant, en en sortant et à l'intérieur. Après chaque dépôt, toutes les cartes doivent être à leur place et la ligne visible ; au geste suivant, toutes les cartes doivent se décaler.
- La ligne doit passer sous la carte déplacée.
- Les cartes de format posées dans un Circuit ne sont pas couvertes par la correction du remontage.

## Reprise — cartes de format posées dans un Circuit (10/12/2026, demande de Hermann : « mais tu vas le corriger après ? »)

**Cause.** La carte de format posée dans un Circuit (`LayoutNestedFormatCard`) lisait sa translation sous la clé `item:EXERCISE:<ancre>`. Or l'aperçu, la pose du lâcher et le retour animent la clé de rangée `rail:row:<ancre>`, comme pour les autres cartes du Circuit. La clé lue n'étant pas dans les cibles du registre, `apply` la retirait à chaque pose et le rendu suivant la recréait.

Conséquences :
- la carte de format restait immobile pendant l'aperçu, sans faire de place à la carte amenée ;
- sa valeur changeait d'objet à chaque rendu, ce qui interdisait de lui appliquer `shiftValueKey`, puisque la remonter pendant le geste l'annulait.

**Historique.** Le défaut existe depuis `865f58d77` (04/12/2026, D-631, glisser une carte de format dans et hors d'un Circuit). Ce n'est pas une régression des corrections du jour. Attribution : démontrée par le code et par le test, qui échoue avec l'ancienne clé.

**Correction (classe D).**
- La carte de format lit `rail.shiftOf(railRowKey(ancre))`.
- Sa clé React suit l'identité de cette valeur (`shiftValueKey`), comme pour les autres cartes du Circuit.

**Tests.**
- Nouveau test dans `CompositionScreen.glisserFormat0412.test.tsx` :
  - une carte amenée entre a1 et la carte EMOM fait descendre la carte EMOM (translation > 0) ;
  - après le dépôt, la carte EMOM a une vue neuve, à translation nulle.
- Le test échoue avec l'ancienne clé, ce qui a été vérifié.
- `src/features/sessions` : 2153 réussis et 17 échecs. Ce sont les mêmes 17 échecs préexistants.
- `tsc` : propre pour `sessions/`.

**À vérifier sur iPhone.** Une carte de format posée dans un Circuit doit se décaler quand une autre carte passe ; après chaque dépôt, elle doit être à sa place.

## Fin de recette et fusion (10/12/2026)

Hermann : « J'ai terminé les tests. Il reste un problème de synchronisation du clavier, mais je reviendrai dessus plus tard. Peut-on fusionner ? »

- La PR #468 (`feat/distance-lot-1-socle-exercice-libre`) est fusionnée dans sa base `recette/agenda-axe-20261124`. Ce n'est pas `main` ; la PR #466 (spike) n'est pas touchée.
- La fusion est faite par commit de fusion, sans rebase ni squash. La base est contenue dans la branche et GitHub indique la PR « mergeable / CLEAN ».
- Le worktree `C:\Dev\KODJO-SERVE`, qui a la base extraite, n'a pas été mis à jour localement.
- Point ouvert, reporté par Hermann : la synchronisation du clavier, non décrite à ce jour.
