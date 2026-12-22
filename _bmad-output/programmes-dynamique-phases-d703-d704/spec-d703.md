# Lot 1 — D-703 : dynamique des phases du programme

- Demande de Hermann du 15/12/2026 : « Programme — dynamique des phases (D-703) puis page « Nouveau programme » (D-704) », lot 1.
- Sources normatives : registre D-703, annotations de D-633, D-670, D-673 et D-691, contrat CE-PROG-02-C. Elles sont sur la branche `docs/programmes-paliers-reconciliation-20261210` (commit `c91dc3da8`), lues et jamais fusionnées.
- Inventaire préalable et listes PRESERVE / CHANGE / FORBIDDEN : `inventaire-preserve-change-forbidden.md`.
- Départ : `d68cce175`, branche `programmes/lot-5-paliers-20261214`.

## Recette iPhone du 15/12/2026 : causes reproduites avant correction

Cas : fin libre, période hebdomadaire, début un mardi. Chaque cas a été reproduit par un test temporaire, supprimé ensuite ; les cas sont repris dans `phaseDynamics.d703.test.ts`.

| Constat | Cause |
|---|---|
| Impossible de créer 5 phases d'une semaine dans 5 semaines | « + » prenait la moitié de la phase précédente (P5), et le premier « + » coupait la phase unique en deux (P-4). Suite obtenue : 3/2, puis 3/1/1, puis refus `PREVIOUS_SINGLE_PERIOD`. |
| « + » grisé alors que la dernière phase dure 2 semaines | Le contrôle lisait les périodes enregistrées de la dernière phase, alors que son cadre affichait les jours de sa bande. |
| « 2 semaines » affiché « 20 jours » | Les 6 jours du mardi au dimanche étaient ajoutés aux périodes de la phase 1 (P4). L'affichage en jours donnait 14 + 6 = 20 jours. |
| « Les phases dépassent la fin du programme de 6 jours » | La somme des phases valait 35 + 6 = 41 jours, pour une durée prévue de 35 jours. |
| Durée de phase non modifiable | Plausible, non démontré : effet visible de la fraction et du dépassement (le changement ne se voyait pas), plus la phase unique en lecture seule (P-3). |

## Ce qui est livré (classe B, évolution validée)

1. **Les phases font la durée.** Quand les phases sont affichées, la durée du programme est la somme de leurs durées. Il n'y a plus rien à répartir et plus de dépassement. Code : `phasesTotal`, `balancedSetting` (`programCalendar.ts`).
2. **Fin libre** (par défaut) :
   - « + » ajoute une phase de même durée que la précédente, et le programme s'allonge ;
   - changer une durée décale les phases suivantes et la fin ;
   - « Terminer la phase » avance la fin ;
   - aucune question n'est posée ;
   - « Pendant » et « Fin » sont calculés, en gris et non modifiables, sauf avec une seule phase visible : « Pendant » règle alors sa durée.
3. **Fin fixe** :
   - allonger une phase prend sur la phase suivante ;
   - raccourcir une phase, ou « Terminer », allonge la phase suivante ;
   - quand la phase suivante n'a qu'une période, ou qu'il n'y en a pas, une confirmation native propose « Reporter » la fin (« La date de fin est fixée. Elle passera au … ») ;
   - raccourcir la dernière phase demande « Avancer » la fin ;
   - sans accord, rien ne change ;
   - un ajout en fin fixe demande « Reporter ».
4. **Interrupteur « Phases »** (natif, ligne après Début dans la carte des dates) :
   - un nouveau programme n'a pas de phases ; sa phase unique reste dans les données (`phasesHidden`, D-691) ;
   - activé à la création, la phase 1 dure une période ; activé plus tard, elle garde la durée du programme ;
   - la phase 1 est alors sélectionnée et sa carte ouverte : Nom vide avec le libellé gris « Phase 1 ».
5. **Ajouter, insérer, supprimer** :
   - un cadre « + » de 32 pt au bout de la ligne des phases ;
   - un menu contextuel natif à l'appui long (`ContextMenu` d'`@expo/ui/swift-ui`) : « Ajouter une phase avant », « Ajouter une phase après », « Supprimer la phase » (rouge) ou « Terminer la phase » ;
   - le bouton flottant ne garde que les routines et les séances ;
   - une phase insérée en fin fixe prend une période sur la phase qui la suit ;
   - les couleurs suivent l'ordre des phases ;
   - les paliers « Au début de chaque phase » lisent les transitions du calendrier, la nouvelle phase comprise.
6. **Semaine partielle** :
   - la première semaine partielle d'un programme hebdomadaire compte comme une semaine de la phase 1 et peut être une phase à elle seule ;
   - un programme hebdomadaire avec phases finit un dimanche ;
   - le cadre de la frise et la carte de phase affichent la même unité (périodes).
7. **Échéances (D-698) et repos bornés par une phase (D-702)** : ils suivent les phases insérées, supprimées ou redimensionnées, car ils sont résolus dans le calendrier par l'identifiant de phase.
8. **Migration 064**, règle retenue :
   - semaine partielle du début rattachée à la phase 1 : +1 période, mêmes bandes ;
   - phases plus courtes que le programme : la dernière garde ses jours, la fin ne bouge pas ;
   - phases qui dépassaient : la fin recule au bout de la dernière, aucune phase n'est raccourcie ;
   - une phase unique sans nom devient « sans phases » (masquée), avec la même durée et la même fin ;
   - routines, échéances et paliers ne sont pas touchés.

### Règles remplacées (annotées dans le code)

- P4 (fraction ajoutée à la première phase).
- P5 et P-4 (moitié prise sur la précédente, coupe au milieu).
- Question « Repousser / Réduire » et choix de « Terminer » (D-670).
- Option « Ajouter une phase » du bouton flottant (D-633).
- P-2 (nom du programme en bleu), pour une phase sans nom quand les phases sont visibles.
- Cadre `program-phases-sole` (frise uniforme).

## À CLARIFIER (interprétations, sans blocage)

1. **« Pendant » en semaines du calendrier.** En hebdomadaire avec phases, « Pendant » compte les semaines touchées (5 semaines du mardi 15/12 au dimanche 17/01), et non 34 jours.
   - Déduit de la règle 6 : la semaine partielle compte comme une semaine.
   - Cela s'écarte du PRESERVE « semaines si nombre entier, sinon jours » pour ce seul cas.
2. **Fin fixe et nouveau début.** Un nouveau début absorbé par la phase 1 garde la fin.
3. **Fin modifiable sans phases.** Quand les phases sont masquées, « Fin » reste modifiable comme avant. Un programme hebdomadaire sans phases peut donc finir un autre jour que le dimanche.
4. **Menu contextuel.** Une insertion dont la place est passée ou en cours n'est pas proposée. « Terminer la phase » n'apparaît que pour un programme enregistré.
5. **Interrupteur « Phases ».** Il reste activé et grisé à partir de 2 phases ; on désactive en supprimant les phases par leur menu.
6. **Suppression d'une phase.** La règle P6 est conservée : la durée de la phase supprimée est rendue à sa voisine, donc la durée totale ne change pas, même en fin libre.
7. **Calendrier mensuel.** La bande de la phase unique masquée reste affichée dans le calendrier mensuel, avec le nom du programme (PRESERVE).
8. **Phase unique nommée.** À la migration, une phase unique nommée reste affichée.
9. **Largeur du cadre « + ».** Elle est de 32 pt. Sans place après la dernière phase, celle-ci se raccourcit de 34 pt.
10. **« Le extérieur »** (demande précédente, `e2b14def2`) a été lu comme « le texte ».

## Preuve PRESERVE

| PRESERVE | Statut | Preuve |
|---|---|---|
| Carte des dates : lignes, ordre, tiroirs, primitives, modale | Inchangée. Une seule ligne ajoutée : « Phases », demandée (CHANGE 3). | Diff de `ProgramSheetScreen.tsx` : `row(...)` reçoit seulement `rowLocked` ; aucune nouvelle modale. Les tests de la carte (`ProgramScreens`, « Lot 3 — période du programme ») passent. |
| Carte de phase : lignes, styles, actions | Inchangée. La seule nouveauté est la couleur grise du libellé (CHANGE 6, prop `placeholderMuted`). | Diff de `ProgramPhases.tsx`. |
| Durée de la phase unique en lecture seule (P-3) | Inchangée. | Test « interrupteur Phases » : `disabled: true`. |
| « Dupliquer le programme » | Fichiers non modifiés. Le calendrier de la copie garde la durée d'origine. | `ProgramCopySheet.tsx` et `programCopy.ts` absents du diff ; `programCopy.test.ts` est vert (phase 2 recalculée en 9 périodes pleines, même durée de 91 jours et même fin). |
| Géométrie, couleurs et sélection des cadres | Inchangées. Seul ajout : le cadre « + » (CHANGE 4), qui raccourcit la dernière phase quand il n'y a pas de place. | `dayStrip.frise-jour.test.tsx` : positions, liseré et sélection inchangés ; largeur de la dernière phase −34 (annoté). |
| Calendrier, liste, tableau | Inchangés. | Tests D-692 et « Lot 4 » verts ; `ProgramPlanDescriptive`, `planDescription` et `MonthView` non modifiés. |
| Thèmes, échéances, repos, paliers | Règles inchangées. | `phaseTheme.persistence`, `migration062.milestones`, `routineLevels.persistence` et `programLot2b.recouvrements` verts ; règle 7 testée. |
| Valeurs par défaut (4 semaines, « Doux », hebdomadaire, fin fixe désactivée) | Inchangées. | `newProgramSetting` garde 4 semaines et le mode hebdomadaire ; seul ajout : `phasesHidden`. |
| Libellés | Inchangés, sauf les ajouts cités. | Diff de `frPrograms.ts` et `enPrograms.ts` : des ajouts seulement. |
| Échéance ferme (D-669 A01), repos inséré indisponible en fin fixe | Inchangés. | Test `phaseMutations` « repos inséré indisponible avec une fin fixe ». |

## Tests

- Nouveaux : `src/domain/programs/__tests__/phaseDynamics.d703.test.ts` couvre les cas de la recette, les règles 1 à 7 et la migration.
- Mis à jour : les tests des règles remplacées sont annotés « remplacé ».
- Version de base de données attendue : 63 → 64.


## Complément du 15/12/2026 (soir) — « + » de la phase sélectionnée (PROG 19c)

Source : demande de Hermann du 15/12/2026 (« Lot 1 (D-703) — ajustement du bouton d'ajout de phase, à appliquer sur ce qui est déjà développé ») ; registre, branche `docs/programmes-paliers-reconciliation-20261210`, commit `2e9df3afd`, D-703 points « Ajouter une phase » et « Sélection d'une phase » ; Figma « PROG 19c Programme — Ajouter une phase après la phase sélectionnée » (nœud 14876:27200, bouton 14876:27336).

### Inventaire avant code

- **PRESERVE** :
  - appui long : menu contextuel natif (`ContextMenu` d'`@expo/ui`), options et conditions inchangées (avant, après, « Supprimer la phase » en rouge, « Terminer la phase » pour la phase en cours) ;
  - sélection : `selectPhase` (toucher : sélectionne ; à nouveau : désélectionne), `selectRoutine` (déplace la sélection), aucun geste sur les zones vides de la frise. Elle était déjà conforme au point « Sélection d'une phase » (classe A, aucun code modifié) ;
  - règles d'insertion (`insertPhase`) : fin libre, la durée de la phase touchée ; fin fixe, une période prise sur la suivante, sinon confirmation de report. Elles sont déjà conformes à « Une phase insérée prend la durée de la phase sélectionnée en fin libre ; en fin fixe, une période prise sur la phase qui la suit » ;
  - cadres des phases : couleurs, texte centré sur la partie visible, liseré de sélection ;
  - carte de phase et bouton flottant ;
  - `PhaseHeader` : en-tête de repli sans date de début, hors frise.
- **CHANGE** : `DayPhaseFrames` (ProgramPlan.tsx) :
  - le cadre « + » au bout de la ligne et le raccourcissement de la dernière phase sont retirés ;
  - un « + » rond est ajouté sur le bord droit de la phase sélectionnée ;
  - côté écran, le « + » est branché sur l'action existante `insertPhaseAction(id, "AFTER")`.
- **FORBIDDEN** : nouvelle règle de durée, nouvelle modale, remplacement du menu natif, modification de `PhaseHeader` ou du domaine.

### Ce qui est livré (classe B, évolution validée ; source normative déjà à jour sur la branche de documentation, rien à préparer)

- **Le « + »** : rond de 24, fond blanc, liseré bleu KODJO de 1,5, ombre légère, « + » en Inter Regular 18 (PROG 19c). Il est centré sur la jonction entre la phase sélectionnée et la suivante, à mi-hauteur du cadre, et porte le nom accessible « Ajouter une phase après ».
- **Position** :
  - au bout de la ligne, il reste dans le tableau ;
  - si le bord de la phase sort de la fenêtre à droite, il reste collé au bord droit visible (`rightEdgeTrack`, fonction de suivi existante), sans quitter la phase.
- **Affichage** : un seul « + », seulement quand une phase est sélectionnée. Il n'apparaît pas en vue calendrier, qui n'a pas de cadres.
- **Toucher** : il insère une phase juste après la phase sélectionnée, qui devient la phase sélectionnée.

### Interprétations (À CLARIFIER, sans blocage)

1. Quand l'insertion après la phase sélectionnée est refusée (la phase suivante a déjà commencé), le « + » reste affiché, gris et inactif, comme l'était le cadre « + ». Le registre ne dit pas s'il faut plutôt le masquer.
2. Le menu de l'appui long garde « Terminer la phase » pour la phase en cours, « tel que développé ». Le texte du registre au commit `2e9df3afd` cite seulement avant, après et supprimer.
3. L'en-tête de repli `PhaseHeader` est conservé tel quel. Il n'existe qu'avant le choix d'une date de début ; son « + » y est inactif, faute de calendrier.

### Tests

- `dayStrip.frise-jour.test.tsx` : position et style du « + », un seul « + », aucun sans sélection, dernière phase en pleine largeur.
- `ProgramScreens.test.tsx` :
  - nouveau test : insertion entre la phase 1 et « Course », désélection au second toucher ;
  - test de sélection d'une routine complété : plus de « + » ;
  - test de fin fixe adapté : une période et confirmation de report, puis raccourcir et allonger sans question, puis « Avancer ».
- `calendar.prog21.test.tsx` : les props sont renommées.

## Complément du 15/12/2026 (nuit) — repères de début et de fin (vue Plan, frise au jour)

Source : demande de Hermann du 15/12/2026 (« Vue Plan (frise au jour) — repères de début et de fin du programme ») ; registre, branche `docs/programmes-paliers-reconciliation-20261210`, commit `da3fe6245`, D-703 point « Repères de début et de fin (vue Plan, frise) » ; Figma PROG 19c (14876:27200) : « Repère — Début du programme » 14885:1428, « Repère — Fin du programme » 14885:1430, limites 14876:27210 et 14876:27252.

### Inventaire avant code

- **PRESERVE** : grille (`DayGrid` : repos, jour courant, limites de jour, de période, de mois et de phase, limite grise du début), noms des mois et numéros des jours, cadres des phases, barres des routines, sélection, « + » de phase, limite grise au bord gauche de la vue (`dayLeftLimit`, même aspect, descendue avec la frise), défilement (arrêt par semaine, haptique, flèches).
- **CHANGE** :
  - `DayStrip` : 11 de plus en haut ; la frise défilante est posée sous cet espace ;
  - nouvelle couche `DayStripEnds` au premier plan : mâts et drapeaux, déplacés avec le défilement (`scrollX`, fil natif) ;
  - `dayStripLayout.ts` : `programEndIndex`, symétrique de `firstProgramIndex`.
- **FORBIDDEN** : modifier la grille, les mois, les jours, les cadres, les barres, la sélection ou le « + » ; mât séparé ; drapeaux fixes.

### Ce qui est livré (classe B, évolution validée ; source normative déjà à jour sur la branche de documentation, rien à préparer)

- **Espace** : 11 au-dessus de la ligne des mois (Figma : les limites du début et de la fin partent 11 au-dessus de la grille).
- **Mâts** : trait foncé `#14141F` de 1, du haut de l'espace jusqu'au bas de la frise, au début du programme et à la limite du dernier jour. Ils recouvrent exactement les limites grises existantes, qui restent dessous sans changement.
- **Drapeaux** : tracés de Figma repris tels quels (11 × 12), contre le bord droit du mât, en haut de l'espace : bleu KODJO `#0508E5` au début ; damier blanc et `#14141F`, liseré de 0,6, à la fin. Les tracés sont dessinés avec `react-native-svg`, comme les autres pictogrammes de l'écran.
- **Défilement** : les deux repères suivent la frise.

### Interprétations (À CLARIFIER, sans blocage)

1. Le drapeau d'arrivée déborde de 12 dans la marge droite quand la fin du programme est au bord de la vue, comme sur Figma. La couche des repères est donc plus large que la frise de ce débord ; elle reste coupée au bord gauche de la vue.
2. Le mât et le drapeau de fin ne s'affichent que lorsque la dernière barre est dans la vue : sans cela, le drapeau apparaîtrait seul dans la marge.
3. Le mât du début passe devant la limite grise du bord de la vue quand le début du programme est à gauche ; au défilement, il part avec la frise et la limite grise reste.

### Tests

- `dayStrip.frise-jour.test.tsx` : espace de 11 (frise et limite grise), mâts de 1 en `#14141F` sur toute la hauteur, drapeau bleu au début, damier à la fin, position du mât de fin ; drapeau d'arrivée masqué quand la fin est hors de la vue (programme de 12 semaines).

## Complément du 15/12/2026 (fin de soirée) — corrections de la recette du 15/12 (soir)

Source : verdicts de Hermann dans le cahier « Recette Programmes lot 2 », points 101, 95 et 85 et constat m ; accord de Hermann du 15/12/2026 (« ok ») sur la proposition « KO phases et repos d'abord ».

### Inventaire avant code

- **PRESERVE** : domaine des phases et des repos (`phaseMutations.ts`, `programCalendar.ts`, `programMilestones.ts`) ; règles de la planification (choix des échéances, fin compatible, « À redéfinir ») ; structure enregistrée lue quand la planification n'est pas ouverte depuis la modale d'un programme ; dialogue et règle de « Terminer la phase » ; roulette native (`PlanningWheel`), segmenté du rythme, ligne « Date » du repos unique.
- **CHANGE** :
  - `programSheetRelay.ts` : relais `ProgramDraftStructure` ;
  - `ProgramSheetScreen.tsx` : dépôt et retrait de la structure du brouillon ; `terminates` ;
  - `PlanningScreen.tsx` : lecture de la structure du brouillon (échéances, bornes) ;
  - `ProgramPhases.tsx` : prop `terminable` ;
  - `ProgramStructureCard.tsx` : texte entier par valeur de la roulette de la fréquence ; unité de la récurrence personnalisée toujours affichée.
- **FORBIDDEN** : nouvelle primitive de roulette, nouvelle modale, modification du domaine.

### Classes

- **101 a, b, c — planification ouverte depuis la modale d'un programme** (classe A, anomalie) :
  - la planification lisait la structure enregistrée ; elle lit désormais la structure du brouillon de la modale : nouvelle phase, début déplacé, noms des phases ;
  - la règle D-698 (« recalcul quand le programme bouge ») était déjà écrite.
- **101 d** : non reproduit. Le test d'écran couvre deux variantes, 7 jours glissants avec un début un lundi et Hebdomadaire avec un début un mardi : la routine liée à la phase B suit A à 1, 3 puis 4 semaines, dans le plan puis à l'enregistrement. Les étapes exactes sont demandées à Hermann.
- **95 — « Terminer la phase » sans effet** (classe C, interprétation) : quand la phase en cours finit déjà au moment où elle se terminerait (en hebdomadaire, cette semaine ; en glissant, ce soir), l'option est masquée dans la carte et dans l'appui long. **À CLARIFIER** : masquer, ou garder l'option avec un message « La phase se termine déjà dimanche. ».
- **85 et constat m — roulette de la fréquence** (classe B, KO explicite de Hermann : « Pas d'affichage du texte et des unités de définition de la fréquence ») :
  - chaque valeur porte son texte entier : « Une fois », « Chaque période » ou « Chaque semaine », puis « Toutes les N périodes » ou « Toutes les N semaines » ;
  - l'unité de la récurrence personnalisée reste affichée sur « Une fois » ;
  - la décision du 12/12 (« Toutes les » et « période(s) » fixes, rien autour de « Une fois ») est remplacée. La règle n'existait que dans le code et ses commentaires ; aucun document normatif n'est à mettre à jour.
- **Refus « Ce repos chevaucherait un autre repos »** sur la capture IMG_1680 : conforme. Le premier repos (2 jours, début de période, toutes les 2 périodes) occupe ces jours ; toute fréquence en début de période les recoupe.

### Tests

- `ProgramScreens.test.tsx` :
  - routine liée à la phase B, deux variantes ;
  - « Terminer la phase » absent quand il ne changerait rien ;
  - textes de la roulette de la fréquence.
- `PlanningScreen.integration.test.tsx` : échéances de la structure en cours de modification. Le test échoue sans le correctif : la structure enregistrée n'a pas de phases.

## Complément du 16/12/2026 — constats rapides de la recette du 15/12 (d, f, j, l, o)

Source : constats de Hermann dans le cahier « Recette Programmes lot 2 » (document « constats »). Ordre choisi par Hermann le 16/12/2026 (« B ») : constats rapides d'abord, puis le lot 2 (D-704), puis le reste des paliers.

### Inventaire avant code

- **PRESERVE** : matrice des paliers, règles de passage, enregistrement ; roulettes natives ; lignes et tiroirs de la carte des repos (seul l'ordre change) ; cadres de phase, sélection, menu et règles d'ajout de phase ; grille, mois, jours et drapeaux de la frise.
- **CHANGE** :
  - `LevelTriggerSheet.tsx` et la route `routine-levels-trigger` (nouveaux) ;
  - `RoutineLevelsSheet.tsx` (prop `onChooseTrigger`, sélection complète au focus) ;
  - `levelMatrixPresentation.ts` (format 00:00, saisie en minutes et secondes, synthèse) ;
  - `ProgramStructureCard.tsx` (ordre des lignes) ;
  - `ProgramPlan.tsx` (calque du « + ») ;
  - textes fr et en.
- **FORBIDDEN** : domaine, persistance, nouvelle règle de passage.

### Classes

Toutes les corrections sont de classe B : chaque constat est une demande explicite de Hermann qui remplace un comportement. Aucune n'est écrite dans un document normatif hors du code, sauf la synthèse, dont le texte était marqué [interprétation]. Le texte d'origine est conservé dans les commentaires du code.

- **d** : la feuille « Paliers déclenchés » devient une feuille native ajustée à son contenu, avec ✕ Annuler à gauche, sans bouton Valider (modèle D-545). Elle remplace la feuille d'actions iOS et son « Annuler » en bas.
- **f** : ligne « Paliers » : « N paliers définis · P{rang} actif » ; « 1 palier défini · P1 actif » [interprétation de « quelque chose comme »]. Elle remplace « Palier {rang} sur {N} ».
- **j** :
  - durées du tableau des paliers au format « 01:30 » ;
  - chiffres seuls lus en minutes et secondes (« 130 » donne 1:30) ; des secondes de 60 ou plus sont refusées ;
  - tout le champ est sélectionné au focus (sélection posée après l'ouverture, `selectTextOnFocus` ne suffisant pas avec `autoFocus` sur iOS).
- **l** : carte des repos, repos unique : la ligne « Date » passe en tête (Date, Durée, Fréquence, Placement).
- **o** : le « + » de la phase sélectionnée est posé dans un calque au-dessus de la frise, qui déborde de la vue d'une demi-largeur. Le « + » de la dernière phase est centré sur le bord droit du programme, au lieu d'être ramené dans le tableau.

### Reportés

- **k** (catalogue de planification : ouvrir la séance en lecture seule) : la lecture seule ne sert aujourd'hui qu'aux séances archivées. L'ouvrir depuis la planification passe par le brouillon de séance partagé, au risque d'écraser une composition ouverte dessous. Le point est reporté avec les paliers.
- **b, c, h, i**, saisie j complète, **a**, et la note de Hermann sur le point 104 (dates de la routine pas à jour dans la vue Plan avant enregistrement) : la note n'est pas reproduite par le code, les étapes exactes sont demandées.

### Tests

- `LevelTriggerSheet.test.tsx` (nouveau) ;
- `RoutineLevelsSheet.test.tsx` (feuille à croix, sans feuille d'actions) ;
- `levelMatrixPresentation.test.ts` (format, saisie, synthèse) ;
- `dayStrip.frise-jour.test.tsx` (« + » de la dernière phase) ;
- `PlanningScreen.integration.test.tsx` (synthèse).

## Complément du 16/12/2026 — réponses de Hermann (points 105, 96, 101 et 104)

- **105** (arbitrage de Hermann : « La phase se termine déjà dimanche ») : classe B, l'interprétation du 15/12 (option masquée) est remplacée.
  - « Terminer la phase » reste proposé tant que la règle ne le refuse pas.
  - Quand il ne changerait rien, le toucher affiche « La phase se termine déjà dimanche. » en hebdomadaire, sans dialogue de confirmation.
  - En période glissante, le message est « La phase se termine déjà ce soir. » [interprétation].
- **96** : « pas de problème », sans suite.
- **101 et 104** (mêmes étapes, données par Hermann) :
  - **Étapes** : routine créée depuis la modale ouverte (ou routine existante rattachée), début et fin à une même échéance (phase B). Allonger B : la fin de la routine ne change pas. Allonger la phase précédente : le début ne change pas. Après enregistrement et réouverture, tout suit.
  - **Reproduction** : non reproduit en test d'écran, en 7 jours glissants comme en hebdomadaire avec début un mardi. Routine créée après l'ouverture de la modale, focus rendu ; B allongée, puis A : la barre suit.
  - **Suite** : le test est gardé. Une capture ou une vidéo légère est demandée à Hermann, ainsi que la façon dont la routine a été liée (« + Planifier une séance » ou « Rattacher »).

## Complément du 16/12/2026 — points 101 et 104 : cause trouvée sur les vidéos de Hermann

- **Parcours** (8 vidéos, 01:28 à 01:34), programme « Judo Markus » commencé le 14/12, hebdomadaire, fin fixe, 2 repos :
  - la routine « Test » est rattachée au programme ;
  - en planification, elle est réglée « Début de B » et « Fin de B » ;
  - la phase A est allongée de 3 à 4 semaines (B rétrécit), puis B est raccourcie à 1 semaine ;
  - la barre de la routine reste du 4 au 24 janvier jusqu'à l'enregistrement et la réouverture.
- **Cause** (classe A, anomalie ; D-698, les dates suivent les échéances) :
  - les dates de la routine étaient bien recalculées ;
  - mais la barre du plan s'étend pour couvrir les séances de la routine (`buildProgramPlan` : une séance exécutée apparaît à sa date réelle) ;
  - ces séances sont celles de la routine enregistrée (4 au 24 janvier), et la barre recalculée y était ramenée ;
  - les tests d'écran ne le voyaient pas : leur programme ne produisait pas de séances à venir dans la fenêtre.
- **Correction** :
  - nouvelle entrée `previewedRoutineIds` du modèle du plan : les routines dont les dates affichées diffèrent de celles enregistrées ;
  - pour celles-ci, les séances à venir hors des nouvelles dates ne sont ni marquées ni comptées et n'étendent plus la barre ;
  - les séances passées ou réalisées gardent leur place.
- **Hors correction** : une routine rattachée dans la modale, programme pas encore enregistré, ne garde pas d'échéances (la planification ne les écrit que pour une routine rattachée). Ce n'est pas le parcours des vidéos ; non traité.
- **Tests** :
  - `programPlanModel.test.ts` : 3 cas, dont 2 qui échouent sans le correctif ;
  - `ProgramScreens.test.tsx` : parcours des vidéos en non-régression (programme commencé, fin fixe ; hebdomadaire, glissant, 2 repos).

## Complément du 16/12/2026 — écran Paliers : retour au champ clavier de KODJO

- **Demande de Hermann (verbatim)** : « Écran Paliers, clavier : pourquoi cette régression avec un focus qui montre les barres de sélection verticales alors que cela a été abandonné pour Kodjo ? Ne peux tu pas réutiliser le complètement du clavier déjà utilisé dans la solution ? »
- **Cause** :
  - pour le constat j du 15/12, le texte des cellules était sélectionné au focus (`setSelection`) dans un `TextInput` visible, ce qui affiche les poignées de sélection d'iOS ;
  - KODJO les a abandonnées avec le champ clavier unique (D-434, `KeyboardField`).
- **Correction** (classe A, conformité à D-434 ; la règle du constat j, « la frappe remplace la valeur », est conservée) :
  - valeurs et passage utilisent `KeyboardField` en mode cellule : aucune sélection native, curseur masqué, menu désactivé, première frappe qui remplace la valeur ;
  - barre native rattachée au clavier (« Fermer » ; Précédent et Suivant indisponibles), comme `InlineDurationField` de la Composition ;
  - durée : « MM:SS » remplie par la droite ; charge et distance : clavier décimal ; sinon entier.
- **Choix technique** : la durée de passage changeait d'unité par un suffixe tapé (« 10 j »), impossible au clavier numérique. L'unité se choisit maintenant par l'option « En jours » de la barre du clavier (sélectionnée : jours ; sinon semaines).
- **Tests** : `RoutineLevelsSheet.test.tsx` (aucune sélection native, première frappe, « Fermer », option « En jours ») et `levelMatrixPresentation.test.ts` (`valueEntryMode`).

## Complément du 16/12/2026 — premier repos en début ou fin de semaine (classe B)

- **Demande de Hermann (verbatim)** : « mais pourtant il y a bin un "dernier repos" avec "début / fin de semaine", c'est le même principe. Il suffit d'un contrôle qui vérifie la cohérence. Si je mets un premier repos mercredi prochain avec un début de semaine, il commencerait alors le début de semaine après, la date de premier repos serait alors recalculée à la volée pour. Cela fonctionnerait ? » ; choix « A » (« Toutes les N » compté depuis le premier repos).
- **Règle** : RP-3 (« Premier repos » en personnalisé seulement) est remplacée.
  - La ligne « Premier repos » s'affiche dans tous les rythmes. En début ou fin de période, elle accepte une date ou une échéance ; « Début du programme » est la valeur par défaut, sans rien d'enregistré.
  - La série commence au premier créneau du rythme qui commence ce jour-là ou après, puis revient toutes les N périodes à partir de ce créneau.
  - La ligne et la synthèse montrent la date réelle du premier repos.
  - Refus « Aucun repos ne tomberait entre le premier et le dernier repos. » si aucun créneau ne tombe entre les deux.
- **Choix technique** : nouveaux champs `periodFirstDate` et `periodFirstMilestone`. `firstDate` et `firstMilestone` restent propres au personnalisé, conservés sans effet en rythme de période (CP-4). Pas de migration : un champ absent signifie « Début du programme », donc le calcul existant est inchangé.
- **Source normative** : D-690 et RP-3 sont sur la branche de documentation non fusionnée. Annotation à reporter dans le patch du registre : **préparée, non appliquée**.
- **Tests** :
  - `programCalendar.rhythm.test.ts` : 6 cas ;
  - `restSummary.d702.test.ts` ;
  - `ProgramScreens.test.tsx` : ligne affichée, date réelle, enregistrement.

## Complément du 16/12/2026 (soir) — focus standard, durées, passage, roulette de la fréquence

- **Focus standard des champs modifiables** (classe B) :
  - demande de Hermann (verbatim) : « S'il n'y a pas de composant qui définit ce format, créé en maintenant pour qu'il soit réutilisable une bonne fois pour toute, et que tous les focus sur un champ éditable soient les mêmes. » ;
  - nouveau composant `src/features/activities/EditableField.tsx` (`EditableFieldScope`, `EditableCell`, `fieldSequence`), repris du focus de la modale « Paramètres d'exécution » : agrandissement, liseré fin, fond bleu pâle, gabarit et texte des cellules, barre du clavier avec Précédent et Suivant ;
  - appliqué à l'écran Paliers. Précédent et Suivant suivent l'ordre du tableau : paliers modifiables de chaque ligne, puis le nombre de séances du passage. L'aspect des cellules au repos n'a pas changé.
  - Les autres champs modifiables ne sont pas migrés : un inventaire sera soumis à Hermann.
- **Durées des paliers au repos** (classe A, retour à la règle) :
  - format M′SS″ rétabli (`formatPrimeDuration`) ;
  - le constat j décrivait le défaut « 00:00 », il ne demandait pas ce format. [« 01:00 » du 15/12 : remplacé.]
  - Pendant la saisie, la cellule affiche MM:SS, comme dans la modale.
- **Durée de passage** (classe A, retour à l'acquis du 14/12) :
  - demande de Hermann (verbatim) : « je dois pouvoir choisir jours ou semaine, c'est la modale avec le chiffre puis l'unité. C'était comme cela avant » ;
  - la roue nombre puis « jours | sem. » est rétablie telle qu'avant a6a01d91c ;
  - le nombre de séances reste au clavier (demande du 14/12). [Suffixe « 10 j » du 14/12 et option « En jours » du matin : retirés.]
- **Roulette de la fréquence** (classe B, décision de Hermann) :
  - **Correction de classement** : le complément « 85 et constat m » ci-dessus classait en B le texte entier par ligne. C'était une interprétation de deux constats de défaut, pas une demande explicite.
  - Décision de Hermann (verbatim) : « pour la modale Fréquence - Début / Fin de semaine : laisse la modale avec Une fois, puis une ligne "Chaque semaine", puis "Toutes les N semaines"... Mais attention, le texte est tronque. Pour l'option Personnalisé, il manque Tous/Toutes les devant le chiffre (Tous devient Toutes et inversement) » ;
  - rythme de période : texte entier par ligne conservé, colonne élargie de 210 à 260 ;
  - Personnalisé : « Tous les » devant le nombre en jours, « Toutes les » en semaines. Rien devant « Une fois » (interprétation, à confirmer). La colonne du nombre est élargie à 96 pour que « Une fois » s'affiche en entier.
- **Tests** :
  - `RoutineLevelsSheet.test.tsx` : focus standard, Précédent et Suivant, roue du passage ;
  - `levelMatrixPresentation.test.ts` : M′SS″ ;
  - `ProgramScreens.test.tsx` : préfixe de la fréquence personnalisée.
- **Paliers déclenchés** (classe B, décision de Hermann) :
  - verbatim : « Pas de bouton Annuler, cliquer en dehors annule l'action », puis « j'ai déjà répondu oui » (menu déroulant natif) ;
  - iOS : `Menu` SwiftUI posé sur la puce, comme `CircuitNatureMenu`, avec une coche sur le choix actuel ;
  - autres plateformes : feuille d'actions ;
  - [Feuille `LevelTriggerSheet` avec ✕, route `routine-levels-trigger` (constat d du 15/12) : retirées.]

## Complément du 16/12/2026 — modale des repos, problèmes un par un

- **Ordre des lignes** (classe B) :
  - Hermann (verbatim) : « Ordre des lignes : mettre Premier repos avant Fréquence, le nommer Date », puis choix « B », puis « première ligne Date, deuxième Durée, troisième fréquence » ;
  - repos périodique : Date (premier repos), Durée, Fréquence, Dernier repos, Placement ;
  - la ligne s'intitule « Date ». Son contenu, « Dernier repos » et le message de refus sont inchangés ;
  - [Durée, Fréquence, Premier repos, Dernier repos, Placement : remplacé.]
- **Boutons et fermeture** (classe B) :
  - Hermann (verbatim) : « Mettre un bouton d'action Croix en haut à gauche, et Valider en haut à droite, appuyer en dehors de la modale ne la ferme pas. » ;
  - en-tête commun `ModalHeader`, comme « Dupliquer le programme » : croix, titre « Repos », coche ;
  - la croix rétablit le réglage de l'ouverture ; la coche garde les changements ;
  - un toucher en dehors ne fait rien : nouvelle option `dismissOnOutsidePress` de `PlanningPopover`. Par défaut, rien ne change pour les autres popovers ;
  - [Titre seul ; un toucher en dehors fermait en gardant les changements : remplacé.]
- **Source normative** : la carte des repos (D-702, PROG 13h) est décrite sur la branche de documentation non fusionnée. Annotation à reporter dans le patch du registre : **préparée, non appliquée**.
- **Tests** : `ProgramScreens.test.tsx` (ordre des lignes, libellé « Date » ; croix, coche, toucher en dehors).
- **Fluidité de la modale des repos** (classe D, technique : aucun comportement ni format ne change) :
  - signalement de Hermann : « la zone de la modale reste blanche une demi seconde », puis une vidéo et « Il faut résoudre ces problèmes de fluidité » ;
  - fermeture : le fondu de sortie du texte gris (`FadeText`) gardait le panneau blanc affiché. Dans `PlanningPopover`, `LayoutAnimationConfig skipExiting` saute les fondus de sortie des enfants quand toute la modale disparaît ; les fondus pendant l'usage sont gardés ;
  - ouverture d'un repos : la ligne Date avait son propre tiroir, toujours ouvert. Il grandissait après les autres lignes et faisait sauter la modale. Ce tiroir est retiré.
- **Valeurs par défaut d'un repos ajouté** (classe B) :
  - Hermann (verbatim) : « Mets ces Valeurs par défaut : Dates : dates du jour, durée du repos : 1 jour, Fréquence : une fois, placement : intègré », puis « À » ;
  - réponse lue comme A aux deux questions : les valeurs valent pour tous les repos ajoutés ; si aujourd'hui ne convient pas, on prend le premier jour possible à partir d'aujourd'hui, dans le programme et hors des autres repos (`firstFreeDay`, déjà existant) ;
  - RP-1 est remplacée. [Premier repos : 2 jours en fin de période, chaque période ; suivants : « Une fois » de 2 jours au premier jour libre — remplacé.]
  - Source normative (RP-1, D-702) sur la branche de documentation non fusionnée : annotation **préparée, non appliquée**.
- **Tests** : `ProgramScreens.test.tsx`, nouveau test des valeurs par défaut. Les tests des repos périodiques partent maintenant d'un repos réglé à la main sur l'ancien défaut.
- **Segmenté de la fréquence à quatre options** (classe B) :
  - Hermann (verbatim) : « Fréquence contrôle segmenté : mettre quatre options - Fin de semaine (fin de sur la première ligne) - début de semaine (début de sur la première ligne) - une fois - autre » ;
  - réponses : ordre « Début d'abord », « Une fois » retiré des roulettes, « Autre » remplace « Personnalisé » ;
  - options : Début de / semaine, Fin de / semaine, Une fois, Autre. Avec « Une fois », aucune roulette sous le segmenté ;
  - [Trois options Début | Fin | Personnalisé ; « Début\nde semaine », « Fin\nde semaine » ; « Une fois » en tête des roulettes — remplacé.]
  - **À CLARIFIER** (question posée à Hermann) : libellés en période personnalisée de N jours. « Début\nde période » et « Fin\nde période » sont inchangés en attendant sa réponse.
- **Coupure des libellés en période** (classe B) :
  - Hermann (verbatim) : « la coupure doit être la même quand on écrit période ou semaine voyons » ;
  - libellés : « Début de / période », « Fin de / période ». [« Début\nde période », « Fin\nde période » — remplacé.]
  - Le point À CLARIFIER précédent est levé.
- **Règle des mouvements appliquée aux tiroirs** (classe A) :
  - Hermann (verbatim) : « Quand on change d'option du contrôle segmenté Fréquence, la fenêtre change brusquement de taille […] trois durées types pour les transitions, et n'avoir que des fondus, pas d'apparition et de disparition, ou de changement brusque de taille. Retrouve ces composants ou ses règles […] assure toi qu'elle est appliquée systématiquement » ;
  - règle existante : `src/shared/ui/motion.ts`, décision du 06/12/2026, trois niveaux `MOTION_MOVE_MS`, `MOTION_FADE_MS`, `MOTION_ZONE_MS`, composants `Fade`/`FadeView`. Aucune nouvelle règle n'a été créée.
  - **`PeriodDrawer`** (tous les tiroirs des modales Programme, Planification et Copie) : un changement de hauteur est toujours animé, en `MOTION_FADE_MS` par défaut, et le panneau de la modale garde ses mesures pendant le mouvement. [Sans `heightDurationMs`, la hauteur changeait brusquement — remplacé.]
  - **Repos** :
    - les roulettes de la Fréquence apparaissent et disparaissent en fondu, et passent de l'une à l'autre en fondu enchaîné ;
    - la ligne « Dernier repos » s'ouvre et se ferme en tiroir quand la fréquence change (`DrawerReveal appearOpen`).
  - **Période** (carte des dates) : la roulette des jours apparaît en fondu.
  - **Non traité, question posée** : en Planification, le calendrier et la roulette d'échéance (début et fin) se remplacent sans fondu. Le calendrier natif fige l'espacement de ses semaines à sa création (voir `PeriodDrawer`), il faut donc vérifier avant d'y toucher.
- **Recoupement des repos contrôlé par jours** (classe B) :
  - Constat de Hermann : « Je ne peux actionner aucun option de fréquence lorsque le contrôle est ouvert ». Un deuxième repos « Une fois » ne pouvait passer en aucune série, car toute série couvrant le programme recoupait la plage du premier.
  - Choix « À » (A — Par jours) : deux repos sont en conflit dès qu'ils ont un jour de repos en commun, qu'ils soient périodiques ou uniques. [Deux repos périodiques en conflit dès que leurs plages (premier → dernier jour) se chevauchaient — remplacé.]
  - Source D-702 sur la branche de documentation non fusionnée : annotation **préparée, non appliquée**.
- **Agenda : palier projeté à la date de chaque créneau** (classe B, 16/12/2026, recette points 64 et 65) :
  - Hermann : « Il faut les deux... afficher les paliers tels qu'ils seront, et en gardant l'identification du palier actif. Il ne faut pas choisir l'un ou l'autre. » puis « On n'a pas vraiment besoin d'un repère palier actif dans l'agenda. »
  - Règle : chaque créneau du jour et à venir affiche « Palier N » projeté à sa date (durée, transition de phase, ou « Après N séances » en comptant chaque créneau planifié non commencé comme fait) ; un créneau commencé ne compte que s'il est complété. Le palier actif réel (Journal, matrice) n'est pas modifié ; aucune écriture.
  - Code : `projectSlotLevels` (`src/domain/planning/routineLevels.ts`), `RoutineLevelService.projectedRanks`, `CalendarWeekScreen` (`levelPrefixOf`).
  - Documents : `_bmad-output/programmes-lot-5/plan-detaille-lot-5.md` § 4 annoté.
  - Complément du 17/12/2026 (point 64 v2, Hermann : « le palier est modifié rétroactivement, ce ne devrait pas être possible. Si la séance a été réalisée alors qu'il n'y avait pas de palier défini, on ne met rien ou « Palier réf. » ») : un créneau commencé affiche le palier appliqué à son départ (palier figé, C36) ; lancé sans palier, aucune mention (option « rien »). Commit 1b6670be4.
  - Complément du 17/12/2026 (point 64 v2, durée KO) — classe A : la valeur de passage est lue comme l'écran Paliers l'affiche (`passUnitOf`) : en « Après une durée définie », jours si l'unité est DAY, sinon semaines ; en « Après N séances », la valeur quelle que soit l'unité. Une valeur saisie sous une autre nature (« 2 » en séances, affichée « 2 sem. ») bloquait le passage. `durationDays` et `isDue` (`src/domain/planning/routineLevels.ts`).
- **Paliers sur la frise au jour** (classe B, 17/12/2026, D-703 « Paliers sur la frise ») :
  - Source normative : registre chapitre 07 (D-703, point « Paliers sur la frise ») et reconciliation des paliers § 2.7, sur la branche de documentation `docs/programmes-paliers-reconciliation-20261210` (commit 1678736bc), non fusionnée : aucune annotation à appliquer ici. Figma PROG 19d `14902:27262` (lecture seule).
  - Règle : au début de chaque palier, étiquette « P1 », « P2 »… collée sous la barre (7 pt demi-gras blanc sur #3A3D4A, hauteur 11, coins droits côté trait) ; trait vertical à gauche, de l'épaisseur et de la couleur du contour de la barre, ou du trait de grille plus foncé sur lequel il tombe (transition de phase, limite de mois) ; P1 juste après le début de la barre (8, Figma) ; étiquettes qui se toucheraient : tous les traits, seule la première avec « + ». Pas des routines 36 (au lieu de 30), le même avec ou sans palier.
  - Date de début : passages enregistrés, puis passages dérivés par les règles existantes jusqu'à la fin du programme, les créneaux planifiés non commencés comptant comme des séances faites (`projectLevelStarts`, `RoutineLevelService.levelStarts`). Aucun changement de règle de franchissement ; aucun passage manuel futur.
  - Interprétation technique à vérifier : en « Après N séances », le passage prend effet le jour de la N-ième séance (règle existante) ; l'étiquette du palier suivant se place donc sur ce jour-là, alors que l'Agenda montre encore cette séance au palier précédent.
  - Code : `src/domain/planning/routineLevels.ts`, `src/features/programs/RoutineLevelService.ts`, `ProgramSheetScreen.tsx`, `ProgramPlan.tsx` (`DayLevelTags`, `DS.rowPitch`, `DS.levelTag`).
- **Matrice des paliers : « Durée du palier »** (D-705, 17/12/2026 ; classe B pour l'intitulé et la lecture unique, classe A — conformité à D-668 — pour le dernier palier) :
  - Source normative : registre chapitre 07, D-705, sur la même branche de documentation non fusionnée.
  - Ligne « Durée du palier » dans tous les modes, manuel compris ; cellules « 1 séance », « 2 séances », « 1 sem. », « 10 j », nom de la phase (« Mobilité »), « Jusqu’au passage » (manuel) ; dernier palier « Jusqu’à la fin », non modifiable, dans tous les modes. Roulette inchangée. [Intitulés « Nb de séances », « Durée », « Phase », ligne absente en manuel, « Au début de {phase} », valeur « 8 » / « 10 jours », « — » au dernier palier — remplacés.]
  - Code : `levelMatrixPresentation.ts` (`passRowLabel`, `formatPassValue`), `RoutineLevelsSheet.tsx`, `frPrograms.ts`, `enPrograms.ts`.
- **Critère de déclenchement dans la synthèse des paliers** (classe B, 17/12/2026) :
  - Hermann (verbatim) : « Ajoute le critère de déclenchement du palier sur ces deux écrans » (captures : carte de routine de l'écran Programme, ligne « Paliers » de « Planifier un parcours ») ; choix « Libellé complet ».
  - Règle : la synthèse est suivie du critère en toutes lettres, comme la pastille « Paliers déclenchés » : « 3 paliers · Après une durée définie », « 4 paliers définis · P2 actif · Au début de chaque phase » ; « Aucun » sans palier. [Synthèse sans critère — remplacée.]
  - Code : `levelsSummaryText` (`levelMatrixPresentation.ts`), utilisée seulement par ces deux écrans.
- **Occurrences sous la barre de routine (frise au jour)** (classe B, 17/12/2026) :
  - Hermann (verbatim) : « Sous chaque barre de routine, dans la bande des étiquettes de palier, un petit cercle gris (3,5 pt, #B3B5C2) centré sur le jour de chaque occurrence de séance planifiée ; aucun cercle les jours de repos ; une étiquette de palier passe devant le cercle du même jour. »
  - Interprétation technique : toutes les occurrences de la routine affichées sur la frise (faites, partielles, arrêtées, en retard, à venir), sauf les supprimées ; un seul cercle par jour.
  - Code : `ProgramPlan.tsx` (`DayOccurrenceDots`).
- **Phases de la matrice et départ du premier palier** (classe A, 17/12/2026, réponse « Oui » de Hermann aux corrections A et B) :
  - A — conformité D-699/D-705 (« le palier dure la phase ») : sans palier actif, les paliers suivants partent de la phase du dernier palier dont la phase est connue (P1 d'une routine pas commencée), et non de la phase d'aujourd'hui. Routine Squat : P1 Marche, P2 Course, P3 « Jusqu’à la fin ». [P2 « Renforcement » — corrigé.] `levelPhaseIndexOf`.
  - B — conformité Q5-7 A (premier palier actif dès l'enregistrement, ou au début de la routine s'il est postérieur) : tant que le premier palier n'a pas commencé, sa date de départ suit le début actuel de la routine, en lecture (le passage enregistré n'est pas réécrit). `withCurrentStart` (`RoutineLevelService.ts`) ; frise, Agenda, Journal et matrice lisent la même date.
- **« Au début de chaque phase » : phase de départ du palier** (classe A, 17/12/2026, réponse « Oui » de Hermann) :
  - Constat : routine démarrée le 17/01 (début de Marche, 17 et 18/01 en repos intégrés) ; la phase de départ prise sur le dernier jour actif précédent (Renforcement) faisait passer P2 au 19/01, puis P3 au début de Course.
  - Règle appliquée (D-668/D-699, le palier dure la phase) : phase de départ = phase du jour de départ, ou du premier jour qui en a une à partir de là (un repos intégré appartient à sa phase), sinon celle du dernier jour actif avant. Le passage suivant reste au premier jour actif de la phase suivante (A04). `phaseFrom` (`routineLevels.ts`) ; frise, Agenda, Journal et matrice suivent.
- [Remplacé le 17/12/2026 par « D-705 — mode Par phase : une phase de départ par palier » (commit docs `6ff7d8304`) ; texte d'origine conservé ci-dessous.] **Mode « Par phase » : durée de chaque palier en phases** (classe B, 17/12/2026 ; D-705, registre chapitre 07, et réconciliation des paliers § 2.7 annotée sur la branche docs/programmes-paliers-reconciliation-20261210, commit acec99b4d — sources non fusionnées ici, aucune annotation à préparer : déjà portées par ce commit) :
  - Hermann (verbatim) : « il faut pouvoir sélectionner la phase pour chaque palier ».
  - Règles : le mode « Au début de chaque phase » s'intitule « Par phase » ; la durée de chaque palier se règle en phases (roulette native des phases de la routine qui restent : « Marche », « Marche → Course »…), une par défaut ; le palier suivant commence au début de la phase qui suit, même sur un repos intégré (sa première séance est alors la suivante) ; pas de changement en milieu de phase ; dernier palier « Jusqu’à la fin », sans roulette ; palier impossible à atteindre : colonne grisée « Non atteint » et message « La routine se termine avant P3 : supprime un palier ou prolonge la routine. ». [Passage au premier jour actif de la phase suivante (A04), une phase par palier — remplacé par D-705 pour ce mode ; la correction précédente (passage au 16/02 pour la routine Squat) donne désormais le 14/02.]
  - Phase de départ (correction déjà diagnostiquée, conservée) : celle du jour de départ, ou du premier jour qui en a une ; un repos intégré appartient à sa phase.
  - Choix techniques (classe D) : nombre de phases enregistré dans `pass_value` sans unité (`pass_unit` NULL ; la colonne n'admet pas d'unité « phase ») ; une valeur portant une unité (saisie en séances ou en durée avant le changement de mode) vaut une phase — les routines existantes gardent une phase par palier, sans reprise de données. Un nouveau palier en mode Par phase dure une phase (le nombre de phases du précédent n'est pas copié). La fin de la routine borne les phases proposées (« Non atteint »).
  - Interprétation : « colonne grisée » = valeurs et durée en gris ; les valeurs du palier non atteint restent modifiables.
  - Code : `phaseCountOf`, `deriveLevelPassages` (`routineLevels.ts`) ; `routinePhases`, phase de départ des paliers (`RoutineLevelService.editor`) ; `levelPhaseSpans`, `phaseSpanLabel`, `unreachedMessage` (`levelMatrixPresentation.ts`, remplacent `levelPhaseIndexOf`) ; roulette et message (`RoutineLevelsSheet.tsx`) ; `addLevel` (`levelMatrixDraft.ts`). Frise, Agenda et Journal lisent la même dérivation.
- **Jours de la semaine sur la frise au jour** (classe B, 17/12/2026 ; registre chapitre 07 sur la branche docs/programmes-paliers-reconciliation-20261210, commit 17a20db2f — source non fusionnée ici, déjà écrite, rien à préparer ; Figma PROG 19d) :
  - Hermann (verbatim) : « Sous la ligne des numéros de jour, une ligne d'initiales L M M J V S D, une par colonne de jour : 7 pt, gris ; le lundi en demi-gras plus foncé. La frise descend d'autant (11 pt). »
  - Rendu Figma : Inter 7 #8C8F9E ; lundi Inter demi-gras #404252. Ligne de 11 juste sous les numéros (haut 40) ; limites de jour, cadres de phase et barres descendus de 11 (`dayRowEnd` 57, `phaseTop` 58, `routinesTop` 119).
  - Code : `ProgramPlan.tsx` (`DayStripContent`, styles `dayWeekday`, `dayWeekdayMonday`) ; initiales `strings.planning.weekdayLetters`.
  - Retour de Hermann (17/12/2026, capture 14:39 ; verbatim) : « Les jours descendent en escalier sur le plan. Il ne fait pas décaler la frise, mais réduire la taille du texte des jours. » Escalier : version intermédiaire servie par Metro (clé de style en double, initiales sans position absolue), déjà corrigée avant le commit 03d2f4eb6. Appliqué : frise à sa position d'origine (`dayRowEnd` 46, `phaseTop` 47, `routinesTop` 108) ; numéros de jour 8,5 pt (Figma PROG 19d ; haut 26, hauteur 10), police et couleur inchangées ; initiales en haut 37, hauteur 9 (Figma). [Frise descendue de 11, numéros 12 pt — remplacé.] Le registre (branche docs, 17a20db2f et 035bc7754) dit encore « La frise descend d'autant (11 pt) » : à remplacer par la décision ci-dessus lors de la reprise documentaire (non appliqué ici, branche non fusionnée).
- **Alternance des colonnes de la frise au jour** (classe B, 17/12/2026 ; registre sur la branche docs, commit 035bc7754 — source non fusionnée, déjà écrite ; Figma PROG 19d « Alternance — jour N ») :
  - Hermann (verbatim) : « Une colonne de jour sur deux très légèrement éclaircie (blanc à 25 % sur le fond), de la ligne des initiales des jours jusqu'au bas de la frise. Les colonnes de repos et la colonne d'aujourd'hui gardent leur couleur. »
  - Rendu Figma : jours pairs à partir du premier jour de la frise (jour 0, 2, 4…), #FFFFFF40, depuis le haut de la ligne des initiales (37).
  - Code : `DayGrid` (`ProgramPlan.tsx`), `DS_ALTERNATE`.
- **D-706 — début d'une routine verrouillé dès sa première séance réalisée** (classe B, 17/12/2026 ; registre chapitre 07 sur la branche docs/programmes-paliers-reconciliation-20261210, commit 9285b2d13 — source non fusionnée ici, déjà écrite, rien à préparer) :
  - Hermann (verbatim, registre) : « C'est bien A, on ne peut pas déplacer le début d'une routine qui a déjà commencé. » Arbitrage du 17/12/2026 (question « l'heure reste-t-elle modifiable ? ») : « Heure modifiable ».
  - Règle appliquée : routine avec une séance réalisée — date de début grisée (#9E9EA6, gris des valeurs non modifiables de la feuille de copie), non modifiable, sous la ligne « La routine a commencé le <date>. » ; ni calendrier ni échéance de début ; l'heure, la fin, la répétition, les jours, les séances par créneau et les paliers restent modifiables. Routine commencée accrochée à une échéance de début : la phase qui bouge ne déplace plus le début, l'accroche est retirée ; seule la fin suit encore son échéance. Données existantes (migration 065) : début postérieur à la première séance réalisée ramené à cette date, accroche de début retirée.
  - Interprétations techniques (classe D) : « séance réalisée » = Exécution complétée liée à une occurrence de la routine (compte « réalisées » de D-672) ; sa date = jour local de son départ (date où l'Agenda et la frise la montrent, D-553). Le service refuse aussi tout changement de début d'une routine commencée (`updateRoutine`), quelle que soit l'origine.
  - **Correction du 17/12/2026 (classe B)** — Hermann (verbatim) : « Correction D-706 : une "séance réalisée" est toute séance exécutée et enregistrée, complète, partielle ou interrompue. Sa date est celle où elle a été lancée. Une séance partielle ou interrompue verrouille donc aussi le début. Si une séance est supprimée depuis l'écran de synthèse d'exécution : c'était la seule séance de la routine : le début redevient modifiable ; sinon : la date du message « La routine a commencé le … » devient celle de la première séance restante. » [Interprétation « Exécution complétée » ci-dessus — remplacée.] Code : `firstRealizedDates` (toute Exécution avec statut, en cours exclue) ; `migration065` étendue et rejouée en version 66 pour les bases déjà en 65. Suppression (D-683, `discard`) : le lien à l'occurrence est retiré, la date est recalculée à chaque ouverture — aucun code supplémentaire.
  - Barre de la frise : inchangée (elle couvre les dates de la routine et s'étend aux séances hors de ses dates) ; avec le verrou et la migration, aucune séance réalisée n'est plus avant le début. Non modifié : une séance réalisée après la fin (rattrapage lancé tard) étire encore la barre — à arbitrer si nécessaire.
  - **Rattrapage après la fin (classe B, 17/12/2026)** — Hermann (verbatim) : « Rattrapage après la fin : laisse la barre s'étirer jusqu'à la séance réalisée, c'est la réalisation qui fait foi. La fin réglée de la routine ne change pas. » [« à arbitrer si nécessaire » ci-dessus — arbitré.] Comportement déjà en place, code inchangé.
  - Code : `firstRealizedDates` (`occurrenceExecutions.ts`) ; option `startedOn` de `resolveRoutineMilestones` ; `PlanningService.firstRealizedDate`, `followedRoutines`, `updateRoutine` ; ligne Début (`PlanningScreen.tsx`) ; aperçu de la modale du programme (`ProgramSheetScreen.tsx`) ; ouverture depuis le Journal (`routineOpeningRelay.ts`, `JournalScreen.tsx`) ; `migration065.ts`, `DATABASE_VERSION` 65.
- **Écart de recette du 17/12/2026 — carte « 16 déc. au 27 déc. » d'une routine réglée sur le début d'un programme commençant le 17** (classe A : D-698, « la date réelle se calcule depuis le calendrier du programme » ; la date enregistrée est celle de l'échéance résolue) :
  - Cause reproduite : programme commencé (début passé ou aujourd'hui) dont le début est ensuite reporté — la version suivante du calendrier ne vaut qu'à partir de demain (`withNewVersion`), le calendrier garde les jours de l'ancienne version : son premier jour et la bande de la première phase restaient à l'ancien début (16), alors que le programme commence le 17. « Début du programme » et « Début de <phase 1> » se résolvaient au 16. Aucun décalage de fuseau sur l'heure 00:00 (aucune conversion UTC des dates locales sur ce chemin).
  - Correction : échéances résolues dans le programme, jamais avant son début (`programMilestoneCalendar`) — planification, aperçu et enregistrement de la modale du programme. Le calendrier lui-même n'est pas modifié (la frise commence toujours au premier jour du calendrier — non traité, hors demande). Une routine déjà enregistrée au 16 est corrigée au prochain enregistrement du programme.
- **Écart de recette du 17/12/2026 — roulette des échéances** (classe A pour le nom « Phase N », aligné sur la frise ; classe B pour la ligne unique, demande explicite du 17/12/2026) :
  - Phases sans nom : « Phase N » (`strings.programs.phases.defaultName`), comme sur la frise. [Phase sans nom : nom du programme (D-691) — remplacé dans les libellés d'échéance.] Signalé, non appliqué : D-691 (registre, branche docs) dit encore « Vide, le cadre affiche le nom du programme » pour le cadre de phase — sans effet sur la roulette, à préciser lors de la reprise documentaire.
  - « Début de la phase 1 » = « Début du programme », une seule ligne ; « Fin de la dernière phase » = « Fin du programme » (déjà le cas). Une échéance existante sur le début de la première phase s'affiche et se sélectionne comme « Début du programme ». Même règle pour la roulette des repos (`ProgramStructureCard.tsx`). [Maquette D-698 14821:26824 : début de chaque phase, la première comprise — remplacé.]
  - Code : `canonicalMilestone`, `milestoneChoices` (`programMilestones.ts`) ; `milestoneLabel.ts` (paramètre du nom du programme retiré).

- **Recette du 17/12/2026 — palier projeté du créneau : Agenda déplié et lancement** (classe B ; Hermann : « Pour le premier constat, les paramètres ne sont pas repris dans le déplié mais aussi dans l'écran de démarrage de séance et pendant son exécution », puis « oui » le 17/12/2026 à la question « Veux-tu que j'applique les deux corrections en attente (valeurs du palier au lancement, routine à une échéance avant l'enregistrement du programme) […] ? ») :
  - Règle appliquée : la carte dépliée de l'Agenda d'un créneau du jour ou à venir non commencé montre la séance avec les valeurs de son palier projeté (celui de la mention « Palier N ») ; un créneau du jour ou à venir lancé (en avance ou non) applique ce même palier. Un créneau commencé garde son palier figé (C36) ; un rattrapage (créneau passé) garde le palier actif au lancement.
  - Remplacé : [Plan détaillé du lot 5 § 1.2, Q5-2 A : « palier actif au lancement, y compris en rattrapage » — remplacé pour les créneaux du jour et à venir le 17/12/2026 ; inchangé pour le rattrapage.] [Déplié : composition de la séance de référence — remplacé.] Source normative (plan détaillé du lot 5, branche docs) : à annoter lors de la reprise documentaire — signalé, non appliqué.
  - Code : `RoutineLevelService.launchLevel`, `projectedAssignments` ; `applyLevelToStructure` (`levelApplication.ts`) ; `CalendarWeekScreen.tsx` (déplié).
- **Recette du 17/12/2026 — routine accrochée à une échéance avant l'enregistrement du programme** (classe A, D-698 : la référence fait foi, les dates en sont la date calculée ; diagnostic du 17/12/2026, correction acceptée le 17/12/2026) :
  - La planification ouverte depuis la modale part de la routine telle qu'elle sera (échéances recalculées dans le brouillon) ; les créneaux à venir non commencés de la frise suivent la routine affichée, comme sa barre. [Créneaux et planification de la routine enregistrée jusqu'à l'enregistrement du programme — remplacé.]
  - Code : `ProgramSheetScreen.tsx` (`edit` : relais d'ouverture ; `planOccurrences`).

- **Recette du 17/12/2026 — autres remarques a) à d)** (classe B pour chacune ; demande de Hermann : « corrige les 4 points a) b) c) et d) de Autres remarques du cahier de recettes ») :
  - a) « quand on change un palier, en passant par le programme > routine > palier, le bouton enregistrer n'apparaît pas sur l'écran du programme. […] Il faut que la croix annule les modifications avec un message de confirmation, et que le bouton enregistrer soit alors présent. » — Paliers des routines du programme pris à l'ouverture de la modale ; modifiés depuis : « Enregistrer » actif ; la croix demande « Annuler les modifications ? » (« Continuer » / « Annuler les modifications ») et rétablit les paliers. [Paliers enregistrés par leur feuille, sans retour depuis le programme — remplacé.] [Interprétation : libellés du message.]
  - b) « Ecran Routines, carte de routine : retirer la ligne "Palier..." de la carte déployée, écrire sur la troisième ligne de la carte, aligné à droite "1er palier sur N" / "2e palier sur N", ou "2nd palier sur 2", "er", "e", et "nd" en exposant. Si il n'y a pas de palier, ne rien écrire. » — Mention ajoutée sur la ligne 3. **Retrait de la ligne de la carte déployée : en attente** — elle porte « Passer au palier suivant », seul accès au passage manuel ; question posée à Hermann.
  - c) « catalogue des séances lors de la planification d'un parcours / d'une séance : quand on appui sur le bouton c'est la séance qu'il faut ouvrir en lecture seule, pas le fiche de mouvement. » — La photo ouvre la Composition en consultation seule (`consult=1`), en modale. [Fiche du Mouvement (Hermann, 14/12/2026) — remplacé.] [Interprétation : titre « Consulter la séance », sans la mention « Séance archivée ».]
  - d) « Ecran Programme, vue Plan jour : le signe plus de la dernière phase n'est à positionné correctement lorsqu'on fait défiler les phases (il se détache du bord droit de la carte de la phase) » — le « + » de la dernière phase suit toujours le bord droit de sa carte. [Retenu au bord droit de la vue — remplacé pour la dernière phase ; autres phases inchangées (D-703, PROG 19c).]
  - Normes de la branche docs (DSF Routines, DSF Programmes, contrat de planification) : annotations à reporter — signalé, non appliqué.

- **Recette du 17/12/2026 — « + » d'une phase du milieu** (classe B ; Hermann : « Le bouton + se décroche du bord de sa phase », puis choix A le 18/12/2026 : le « + » suit toujours le bord droit de sa phase) : le « + » de toute phase sélectionnée suit le bord droit de sa carte pendant le défilement et sort de la vue avec lui, comme celui de la dernière phase (remarque d). [Constat o / point 111 du cahier : « le + reste collé au bord droit de la frise » quand le bord de la phase sort de l'écran — remplacé.] Code : `ProgramPlan.tsx` (`DayPhaseAdd`). Diagnostic : `.github/orchestration/reports/2026-12-17_PLUS-PHASE-DECROCHE.md`. Normes de la branche docs : aucune formulation du constat o repérée hors de cette spec et du cahier — rien à préparer.

- **D-707 — palier de la date du créneau** (classe A : règle écrite au registre ch. 07, branche docs, commit `7f24d5874` ; Hermann, 17/12/2026 : « Un palier passé devrait conserver ses paramètres ») : rattrapage (créneau passé non commencé) — palier en cours à la date du créneau (date prévue d'un créneau déplacé), passages enregistrés et dérivés compris ; aucun palier à cette date : séance de référence. Seule la date de référence change ; comptage, passages, affichages inchangés. [Plan détaillé § 1.2, Q5-2 A « palier actif au lancement, y compris en rattrapage » — remplacé par D-707 ; annotation déjà faite par le commit `7f24d5874`.] Code : `RoutineLevelService.launchLevel`, `levelAtDate`.

- **D-705 — mode Par phase : une phase de départ par palier** (classe A : règle écrite au registre ch. 07, point « Mode Par phase », et réconciliation des paliers § 2.7 annotée, branche docs/programmes-paliers-reconciliation-20261210, commit `6ff7d8304` — sources non fusionnées ici, déjà écrites, rien à préparer ; Hermann, 17/12/2026 : « chaque palier choisit sa phase conformément à leur progression » ; « P1 est réglable. Avant P1 on utilise les paramètres de référence de la séance ») :
  - Matrice : ligne « Phase » ; chaque palier, P1 et le dernier compris, porte la phase au début de laquelle il commence, choisie à la roulette native (`PlanningWheelPopover`, primitive inchangée) parmi les phases de la routine après celle du palier précédent (P1 : depuis la phase où commence la routine) ; plus de phase : « + Ajouter un palier » grisé et « Plus de phase disponible avant la fin de la routine » ; phase absente de la routine : colonne grisée « Non atteint » et message « La routine se termine avant P3 : … ». Autres modes : « Durée du palier », inchangés.
  - Calcul : un palier commence au premier jour de sa phase, même sur un repos intégré ; routine commencée en milieu de phase : avec la routine ; phase insérée ensuite entre deux phases de paliers : au palier précédent ; avant P1 : référence (aucun palier). Correction du 17/01 (phase de départ = jour de départ, à défaut le premier jour qui a une phase, repos intégré dans sa phase) : déjà en place, conservée.
  - [Durée du palier en phases (« Marche → Course », `phaseCountOf`, `levelPhaseSpans`, `phaseSpanLabel`) — remplacé.]
  - Interprétations [à confirmer] : la roulette d'un palier s'arrête avant la phase du palier suivant (progression imposée dans les deux sens) ; paliers actif et passés non modifiables (déjà commencés) ; « + Insérer après » absent du menu d'un palier quand aucune phase ne reste entre lui et le suivant.
  - Données (classe D) : `routine_levels.phase_id` (migration 067) ; reprise des routines « Au début de chaque phase » : une phase par palier dans l'ordre (palier déjà activé : phase de son activation), au-delà « Non atteint » (signalé dans le journal de l'application au premier lancement : `[migration 067]`). Un enregistrement en Par phase complète de même les paliers sans phase.
  - Code : `levelPhases.ts` (nouveau) ; `deriveLevelPassages` (`routineLevels.ts`) ; `RoutineLevelService` (`withPhaseStart`, `withDefaultPhases`, `firstLevelStart`, `editor.phaseIds`, `routinePhases` depuis le début de la routine) ; `levelMatrixPresentation.ts` (`levelPhasePosition`, `levelPhaseChoices`, `newLevelPhase`, `unreachedMessage`) ; `levelMatrixDraft.ts` (`addLevel`, `setLevelPhase`, `withLevelPhases`) ; `RoutineLevelsSheet.tsx` ; `SqliteRoutineLevelRepository` ; `migration067.ts`. Frise, Agenda et Journal lisent la même dérivation.

- **D-705 — Par phase : aucune phase pré-renseignée, roulette jusqu'à la dernière phase** (classe B ; Hermann, 18/12/2026 : « Ce qui est attendu : aucun phase pré renseignée, l'utilisateur renseigne un palier par phase lui même. Premier palier il peut choisir parmi toutes les phases, du début du programme à la dernière phase. Chaque palier suivant peut choisir les phases qui suivent celle qui a été choisi et ainsi de suite. » ; rectification : « il faut à chaque fois filtrer les phases qui traversent la routine, le reste de la logique est identique » ; réponses : coche « Grisée jusqu'au choix », roulette « Non, jusqu'à la fin », routines migrées « Garder les phases ») :
  - Paliers à venir sans phase : « — » ; aucune phase attribuée à l'ouverture, au choix de « Par phase », à l'ajout ni à l'insertion d'un palier. [Phase attribuée d'office dans l'ordre, nouveau palier sur la phase suivante — remplacé.]
  - Coche grisée tant qu'un palier à venir n'a pas de phase.
  - Roulette : P1, toutes les phases de la routine ; chaque palier suivant, les phases de la routine après celle du palier précédent, jusqu'à la dernière. [Bornée avant la phase du palier suivant — remplacé.] Choisir une phase égale ou postérieure à celle d'un palier suivant vide la phase de ce palier (« — »).
  - « + Ajouter un palier » / « Insérer un palier après » : possibles tant qu'il reste une phase après le palier (palier précédent sans phase : au plus tôt la phase qui suit le précédent).
  - Inchangés : phases déjà enregistrées (migration 067 comprise) ; « Non atteint » pour une phase choisie qui n'est plus dans la routine ; paliers passés ou actif non modifiables.
  - [Interprétation, à confirmer] Palier déjà commencé (passé ou actif) sans phase enregistrée : affiché avec la phase où il a commencé (fait, non pré-remplissage).
  - Code : `levelMatrixPresentation.ts` (`levelPhaseChoices`, `canAddLevelAfter`, `levelUnreached`), `levelMatrixDraft.ts` (`setLevelPhase`, `withStartedLevelPhases`, `missingLevelPhase`), `RoutineLevelsSheet.tsx`. Normes de la branche docs (registre ch. 07 « Mode Par phase », réconciliation § 2.7) : préciser « aucune phase pré-renseignée » et « jusqu'à la dernière phase » — signalé, non appliqué.

## D-708 — Paliers : chaque palier porte ce qui le déclenche (18/12/2026)

Classe B. Décision de Hermann du 18/12/2026 : « Ce doit être simple et cohérent : référence exécutée par défaut ; critère : ce qui déclenche ce palier. » Source normative : registre ch. 07, D-708, branche `docs/programmes-paliers-reconciliation-20261210` (a74884713).

- La référence s'exécute jusqu'au déclenchement de P1.
- La ligne s'intitule « Déclenchement » dans tous les modes, Par phase compris. [« Durée du palier » / « Phase » — remplacés.]
- Chaque cellule, le dernier palier compris, dit ce qui déclenche ce palier :
  - « 8 séances » : séances exécutées dans le palier précédent ;
  - « 2 sem. », « 10 j » : temps passé dans le palier précédent ;
  - Par phase : le nom de la phase ;
  - « Manuel », non modifiable.
- Réf. affiche « — ». [Dernier palier « Jusqu’à la fin », manuel « Jusqu’au passage » — remplacés.]
- P1 :
  - 0 par défaut à la création ; P1 à 0 = dès le début ;
  - minimum 0 pour P1, 1 pour les suivants ;
  - roue de durée de 0 à 52 pour P1, de 1 à 52 sinon.
- Dérivation : le palier k démarre quand sa propre valeur est atteinte dans le palier k−1, la référence pour P1. Un palier s'exécute jusqu'au déclenchement du suivant ; le dernier, jusqu'à la fin.
- Données existantes, migration 068 :
  - la durée de chaque palier devient le déclenchement du suivant ;
  - P1 reçoit 0 ;
  - la valeur du dernier palier disparaît ;
  - toutes les routines à paliers sont converties ; la liste est écrite dans le journal de l'application.

Interprétations, à confirmer :
- [Interprétation, à confirmer] Le déclenchement d'un palier passé ou actif n'est plus modifiable, puisqu'il a déjà eu lieu. C'est la même règle que les phases en Par phase.
- [Interprétation, à confirmer] Les séances de la référence se comptent à partir de son début : le jour d'enregistrement des paliers, ou le début de la routine s'il est postérieur, comme la durée.
- [Interprétation, à confirmer] Un palier ajouté après un P1 à 0 reçoit 1, la copie étant ramenée au minimum.
- [Interprétation, à confirmer] Affichage de la valeur 0 : « 0 séance », « 0 sem. » ou « 0 j ».

Choix techniques, classe D :
- P1 à 0 est enregistré `NULL` et relu 0. La contrainte `pass_value >= 1` de la migration 061 est conservée : reconstruire la table supprimerait en cascade valeurs et passages.
- Le passage `START` marque le début de la référence. Au déclenchement de P1, il devient le passage de déclenchement, la table n'ayant qu'un passage par palier.

Code :
- `routineLevels.ts` : `deriveLevelPassages`, `referenceStart`, `insertLevel` ;
- `RoutineLevelService.ts` : `withReferenceStart`, START enregistré une seule fois ;
- `SqliteRoutineLevelRepository.ts` ;
- `levelMatrixPresentation.ts`, `RoutineLevelsSheet.tsx` ;
- `migration068.ts`, `DATABASE_VERSION` 68 ;
- i18n `triggerRow`, `triggerManual`, `durationSessionNone`.

Normes de la branche docs, signalé, non appliqué : annoter « [Remplacé le 18/12/2026 par D-708] » dans la réconciliation (ligne 96, « Valeur par palier ») et dans le registre ch. 07 (puce « Dernier palier : Jusqu'à la fin » de D-705, ligne 4063).

## Planifier — « Pendant » en durée exacte (18/12/2026)

- Demande (recopiée) : « Pourquoi est ce que la modale affiche deux semaines, et pas dans ce cas le nombre de jours exactes ? À corriger. » Arbitrage : « Toujours » ; « Au-delà de 31 jours, si la durée ne fait pas un nombre entier de semaines : afficher « N semaines et J jours » (ex. « 6 semaines et 3 jours »), comme la ligne d'information de la carte du programme. La roulette s'ouvre alors en semaines sur N ; la tourner donne un nombre entier de semaines. Jusqu'à 31 jours : le nombre de jours. Pas de semaines civiles. »
- Classe **B** : RM-047a annoté (chap. 10, cette branche). D-331 (chap. 07) n'a pas de formulation contraire. Branche de documentation : la même annotation de RM-047a est à reporter (signalé, non appliqué).
- Code : `exactDuring`, `weeksUntil` en semaines de 7 jours, `endDateForCount` (semaines depuis « Début le »), `duringValueLabel` « N semaines et J jours » ; migration 069 (version 69).
- [Interprétation, à confirmer] Durée par défaut d'une nouvelle planification : 4 semaines exactes (« Début le » + 27 jours), au lieu de « Début le » + 28 jours, qui s'afficherait « 29 jours ».
- [Interprétation, à confirmer] Routines enregistrées en « pendant N semaines » qui ne commencent pas un lundi : passées en « jusqu'au » leur date de fin actuelle, pour ne changer aucun créneau.

## D-703 — suppression d'une phase (18/12/2026)

- Source : registre ch. 07, branche de documentation, commit `d18a4e449` (« Fin libre » / « Fin fixe »). Décision de Hermann : « Lorsqu'une phase est supprimée, la phase précédente s'étend d'autant. Il ne faut pas : une phase supprimée devrait raccourcir la durée du programme. »
- Classe **A** : le code rejoint la règle écrite. Aucune formulation contraire dans `docs/` de cette branche ni de la branche de documentation. Les artefacts BMAD clos qui citent P-5 / P6 ne sont pas rouverts.
- Code : `removePhase(…, carry)` (`END` / `PREVIOUS` / `NEXT`), `removalCarries` ; écran : fin libre sans question, fin fixe par la feuille d'actions native « Supprimer la phase <nom> ? ». [Choix « Avancer la fin du programme » et `removalCarries` — remplacés le 22/12/2026 par `removalChoices`, voir « D-703 — fin fixe : la fin ne bouge pas ».]
- Toucher en dehors annule : sur iOS 26, la feuille d'actions n'affiche pas l'action d'annulation et y répond au toucher en dehors. Le mécanisme est le même que les autres menus de l'écran ; sans action d'annulation, le toucher en dehors ne fermerait pas la feuille sur iPhone.

## Programme — croix et « Enregistrer » pour les routines et paliers modifiés depuis le programme (18/12/2026)

- Demande (recopiée) : « regression : maintenant changer la planification d'une routine, ou un palier ne font plus apparaître le bouton enregistrer, appuyer sur annuler n'affiche aucun message de suppression des changements, au contraire cela entregistre les changements ». Arbitrage : planification modifiée depuis le programme — « Oui, l’annuler aussi » (Enregistrer actif, la croix demande confirmation et rétablit la routine telle qu'elle était à l'ouverture, même mécanisme que les paliers).
- Cause des paliers : l'instantané était pris au premier passage de `useFocusEffect` avec le programme chargé. Sur l'iPhone, il n'était pris qu'au retour de la planification, donc après la modification. Rien ne différait alors, et la croix ne rétablissait rien. Correction : les instantanés des routines et des paliers sont pris au chargement du programme (effet sur `storedId`).
- Planification : comparaison sur les réglages de la routine (nom, début, heure, répétition, séances et fréquences, retraits, rappel, échéances). Une coche sans changement n'est pas une modification. Le rétablissement passe par `PlanningService.restoreRoutine`, rappels compris.
- Roulette des paliers : ouverte depuis le programme en cours de modification, elle prend les noms des phases du brouillon (structure du point 101).
- Classe **B** : la règle « la croix de la modale du programme ne l'annule pas » (contre-recette du 23/11, point l) est remplacée. Elle n'était écrite que dans le code ; aucun document normatif ne la porte.
- [Interprétation, à confirmer] Message de la croix quand une routine a changé : « Les routines modifiées depuis le programme, paliers compris, reviendront à leur état d’avant. » Paliers seuls : message existant.

## Paliers sur la frise : « Après N séances » et « Manuellement » (18/12/2026)

- Demande (recopiée) : « Après N séances : KO, les paliers ne s'affichent plus sur la fris jour » ; « Par phase, ou Après Une durée : OK » ; « Manuellement : KO, par définition on ne sait pas quand le palier sera déclencher, il ne faut donc pas en afficher sur le plan (actuellement P1 est affiché). »
- **Après N séances**, classe **A**. Règle D-708 : P1 est déclenché après N séances de la référence. La projection ne comptait pas les créneaux planifiés de la référence : P1 n'était jamais atteint, et aucun palier n'apparaissait. Ces créneaux comptent maintenant comme séances de la référence (`projectSlotLevels`, `projectLevelStarts`). Historique : défaut introduit avec la référence D-708 (`referenceStart`), non couvert par le test de projection de D-703, qui partait d'un P1 déjà actif. Attribution : plausible.
- **Manuellement**, classe **B**. La règle du registre (chapitre 07, D-703 « Paliers sur la frise » : « Au début de chaque palier (y compris le premier […]) ») reçoit une exception : en mode Manuel, aucune étiquette de palier sur la frise.
  - La source normative n'existe que sur `docs/programmes-paliers-reconciliation-20261210` (non fusionnée). L'annotation à ajouter à la fin du point « Paliers sur la frise » est **préparée, non appliquée** : « [18/12/2026, Hermann : « Manuellement : par définition on ne sait pas quand le palier sera déclenché, il ne faut donc pas en afficher sur le plan. » En mode Manuel, aucune étiquette de palier, pas même P1.] »

## Création d'un programme — modale des dates, phases, vue d'ouverture (18/12/2026)

- Demande (recopiée) : « Modale des dates : mettre un bouton croix et valider, mettre le titre "Programme", appuyer en dehors de la modale ne fait rien. remplacer le texte "Pendant" par "Durée", "Phases" par "Structuré par phases". mettre la ligne "Période" sous la ligne Phases, remplacer "Période" par "Rythme des phases", et après la sélection, en dessous la phrase grise […] Hebdomadaire : Chaque phase dure un multiple d'une semaine, du lundi au dimanche. Tous les N jours : Chaque phase dure un multiple de N jours. Phases activées : le champ Durée (anciennement pendant) doit être grisé, non modifiable […] ; le premier écran est la vue Plan, pas la vue calendrier ; on doit pouvoir modifier la durée de la première phase (quand elle est seule) sur l'écran programme ; Ecran programme vue plan : la durée de la première phase doit refléter sa durée réelle […] Ecrire X semaine et Y jours si besoin ; Période personnalisée - Retirer "N périodes" du sous titre des phases ».
- Arbitrages : « La ligne "Rythme des Phases" EST la ligne "Période" actuelle, ce n'est qu'un changement de nom : Utiliser Rythme des phases lorsqu'il y a des phases, utiliser "Période" lorsqu'il n'y en n'a pas » ; sous-titre en personnalisée : « « 30 jours » » ; vue d'ouverture : « Frise au jour, toujours ». Segmenté : « Je n'ai pas demandé à changer le titre du contrôle segmenté » → « Hebdomadaire | Personnalisée » inchangé.
- Classe **B** pour chaque point. Les règles remplacées sont dans le registre (chapitre 07) de la branche de documentation non fusionnée : D-673 (un toucher en dehors ferme la modale, 12/12), D-701 (ligne « Période » juste avant le thème), D-703 (interrupteur « Phases » ; « Pendant » règle la phase unique ; P-3 durée de la phase unique en lecture seule ; cadre en périodes), D-692 (vue d'ouverture). Annotations **préparées, non appliquées**, à ajouter à chacune : « [18/12/2026, Hermann : remplacé — voir la demande recopiée dans spec-d703, section « Création d'un programme — modale des dates ».] »
- Sans phases, les phrases grises de « Période » restent celles d'avant (aucun changement demandé).

## Frise : palier « Après N séances » sur sa première séance (18/12/2026)

- Constat et décision (recopiés) : « L'affichage du palier dans la frise est je pense décalé d'une séance dans ce scénario » ; « oui, car la frise est incorrecte ».
- Classe **A** : la frise suit l'agenda (D-708, palier d'un créneau = celui en vigueur avant lui) ; l'étiquette se pose sur la première séance du palier. Diagnostic : `2026-12-18_FRISE-PALIER-SEANCES-DECALAGE.md`.

## Recette du 18/12/2026 — écarts du cahier et constats a) à j), premier lot

- **Point 147** (recopié) : « le palier est sans cesse repoussé, la référence est la seule séance exécutée. » Classe **B** : les séances de la référence comptent depuis l'enregistrement des paliers, même faites avant le début de la routine (`referenceCountFrom`). [Interprétation D-708 « depuis le début de la référence : le jour d'enregistrement, ou le début de la routine s'il est postérieur » — remplacée.]
- **Point 145 et constat j** (recopié) : « après avoir créé ou modifié des phases dans l'écran du Programme, la modale des phases n'est pas mise à jour dans l'écran Palier. » Classe **A** (D-705 : « Non atteint » pour un palier sans phase dans la routine) : l'écran Paliers ouvert depuis le programme lit le calendrier du brouillon.
- **Constat i** (recopié) : « quand des paliers n'ont plus de phase attribuable, la coche reste inactive sans explication. Attendu : leur colonne est grisée avec « Non atteint » (règle et message existants de D-705), et la coche reste active. » Classe **B**.
- **Constat b** (recopié) : « « Précédent » et « Suivant » […] passent d'une ligne à l'autre dans la colonne d'un palier, puis de la dernière ligne d'un palier à la première du palier suivant (et inversement), sans fermer le clavier. » Classe **B** (ordre par colonne ; ligne du déclenchement en dernier dans chaque colonne [interprétation]).
- **Constat c** (recopié) : « deux phases ne peuvent pas porter le même nom (comparaison sans tenir compte des majuscules ni des espaces en trop). Nom en double : message sous le champ Nom, « Une phase porte déjà ce nom. », et enregistrement impossible tant qu'il n'est pas corrigé. » Classe **B**.
- **Constat e** (recopié) : « le tableau défile pour que la colonne du palier actif soit visible […] » Classe **B**.
- **Point 153** : aucun défaut de code. Le cahier faisait supprimer la première puis la dernière de deux phases restantes ; la phase unique ne se supprime pas (règle existante). Étape réécrite.
- Sources normatives (registre ch. 07) sur la branche de documentation non fusionnée : annotations des constats b, c, e, i et du point 147 **préparées, non appliquées** : « [18/12/2026, Hermann : voir spec-d703, section « Recette du 18/12/2026 — écarts du cahier et constats ».] »
- **Constat g** (recopié) : « l'écran Paliers ouvert depuis la planification utilise les réglages en cours, même non encore validés. » **Constat h** (recopié) : « on peut créer les paliers dès la création de la routine, avant de valider. » Classe **B**. La planification dépose sa routine en cours (relais `RoutineLevelsDraft`) ; nouvelle routine : les paliers validés restent en attente et sont enregistrés à la création de la routine ; fermer la planification sans valider les abandonne [interprétation].
- **Constat f / D-709** (registre ch. 07, branche de documentation, commit e769aad86) : classe **A**. Le mode de chaque palier commencé est celui en vigueur le jour de son passage (historique des modes déjà enregistré, sans migration) ; affiché grisé ; le choix ne vaut que pour les paliers à venir ; grisé s'il n'y en a aucun.
- **Constat a / D-710** (registre ch. 07, branche de documentation, commit 9295b5a30 ; Figma 14964:27204) : classe **A**. « Palier X sur Y » et « Passer au palier suivant » retirés de la carte dépliée (Routines) ; dernière ligne de la synthèse, après « Des commentaires ? » et un séparateur : « Passer au palier N », interrupteur natif éteint par défaut, changements en gris (deux paramètres au plus [interprétation]) ; seulement en mode Manuellement avec un palier après l'actif et une séance rattachée à la routine ; passage appliqué à l'enregistrement, sans modale.
- **Constat d** (frise au jour, phase touchée, clavier ouvert) : classe **B** (demande explicite de Hermann, 18/12/2026, recopiée ici : « la carte et le plan montent et descendent avec le clavier, dans le même mouvement, pour que le champ reste visible »). Pendant la saisie du nom de la phase, le point où le plan se fige recule de la hauteur du clavier, dans l'animation du clavier (iOS). Aucun autre document dépendant.
- **Ordre des lignes du repos** (point `constat-l-ordre-repos`, Hermann, 18/12/2026 : « Mettre la ligne fréquence avant la ligne date », puis « Les deux ») : classe **B**. Fréquence, Date, Durée, Dernier repos, Placement, pour le repos unique et le repos périodique. [Choix B du 16/12/2026 (Date en tête) — remplacé.] Annotation du DSF / contrat d'écran : préparée, non appliquée (source sur la branche de documentation).
- **Durée du programme en mois** (Hermann, 18/12/2026, « Oui » à « Veux-tu ajouter l'unité « mois » à la roulette de la durée du programme ? ») : classe **B**. Roulette jours | semaines | mois ; fin au même quantième moins un jour (règle D-543 déjà écrite) ; l'unité convertit la valeur (plus petite durée qui couvre la période). [Jours | semaines (D-633) — remplacé.] Annotation : préparée, non appliquée.
- **Constat b, reprise du 19/12/2026** (vidéo de Hermann : le clavier se referme à chaque « Suivant » sur iPhone) : classe **B** (même demande). Cause : le champ suivant n'était monté qu'après le toucher et prenait le focus en différé ; entre-temps le clavier se fermait. Correction : le champ précédent et le suivant du champ en saisie sont préparés, invisibles, et reçoivent le focus dans le toucher même (mécanisme des tableaux des Formats). Aucun changement visuel.
- **Constat d, reprise du 19/12/2026** (vidéo de Hermann, 01:00 : le champ Nom passe encore sous le plan figé) : classe **B** (même demande). Cause : le recul du point de blocage était décidé à l'événement « focus », qui arrive en JS après l'annonce du clavier ; il n'était jamais appliqué. Correction : décidé au toucher du champ (avant le clavier), rattrapé si le focus arrive après l'annonce.
- **Constat b, cause démontrée (traces iPhone du 19/12/2026)** : « Suivant » ne recevait jamais le toucher (aucun appel du gestionnaire ; clavier fermé, puis perte du focus). La bande horizontale des paliers avait `keyboardShouldPersistTaps` par défaut (« never ») et captait les touchers de la barre du clavier. Correction : « handled », comme le tableau des Formats. Classe B (même demande). Défaut présent depuis l'introduction de la barre le 16/12 (point `paliers-focus-roue-menu-frequence` KO le 16/12).
- **Constat b, suite (traces iPhone du 19/12/2026)** : « Suivant » reçu, champ suivant prêt et focalisé, mais clavier fermé puis rouvert à chaque passage. Cause probable : l'enveloppe du champ préparé (opacité 0) était aplatie par React Native une fois visible, le champ natif était recréé. Correction : enveloppe native stable (`collapsable={false}`), seule l'opacité change. Classe B.
- **Constat b, recette du 19/12/2026 (vidéos de Hermann)** : clavier encore refermé puis rouvert à chaque passage ; « On utilise déjà un clavier avec le focus par ligne puis colonne dans les paramètres d'exécution » ; « la taille du focus n'est pas conforme » (référence : tableau des Formats). Correction : comme les tableaux des Formats, chaque champ modifiable de l'écran Paliers reste monté en permanence, structure identique au repos et en saisie ; cadre du focus au gabarit de la cellule des Formats (hauteur 24, rayon 10, valeur sur une ligne, débord de la colonne). Classe B. [Seuls le précédent et le suivant préparés ; gabarit des tableaux de la modale — remplacés.]
- **Ligne Déclenchement, présentation (Hermann, 19/12/2026)** : « Mets 3 séances sur deux lignes, le chiffre sur la première ». Valeur en séances : nombre sur la première ligne, « séance(s) » sur la seconde. Jours et semaines inchangés (non demandés). Classe B. [« 3 séances » sur une ligne — remplacé.]
- **Constat d, suite (vidéo de Hermann du 19/12/2026, 10:33)** : clavier ouvert, le Nom reste visible ; à la disparition du clavier, le Nom reste derrière le plan. Cause : réserve basse D-634 (« Enregistrer » + bouton « + » + espacement) qui laissait la page défilable d'environ 200 pt même cadre au-dessus d'« Enregistrer ». Décision de Hermann : « le glissement du cadre des informations de la phase, ou de la routine, ne glisse sous le plan que s'il chevauche le bouton enregistrer lorsqu'il existe, ou le bas du cadre quand il n'existe pas ; sinon il reste "figé" au plan ». Réserve : haut d'« Enregistrer » affiché, sinon nulle. Classe B ; registre D-634 (exception) et DSF-BOUTON-FLOTTANT annotés.
- **Ligne Déclenchement, jours et semaines (Hermann, 19/12/2026)** : « Semaines en entiers, jours aussi, les deux sur deux lignes ». « 3 / semaines », « 1 / semaine », « 8 / jours », « 0 / jour » : nombre sur la première ligne, mot entier sur la seconde. Roulette du passage (« jours | sem. ») inchangée (non demandée). Classe B. [« 3 sem. », « 8 j » sur une ligne — remplacés.]
- **Constat d, bouton « + » (Hermann, 19/12/2026)** : « On ne considère pas le bouton +, il est flottant par nature. » Confirme la réserve basse de l'écran du programme (haut d'« Enregistrer » ou bas de l'écran), sans le bouton « + ». Classe B ; registre D-634 complété.
- **Constat d, régression du défilement (Hermann, 19/12/2026)** : « Tu as bloqué le défilement vertical jusqu'au contrôle segmenté... » — avec la réserve basse réduite (`e19e8c8d1`), une page dont le contenu tient à l'écran ne défilait plus. Correction : la page défile toujours au moins jusqu'au point où le plan se fige (ligne du contrôle segmenté en haut) ; au-delà, la règle du 19/12 s'applique (le cadre ne glisse sous le plan que s'il chevauche « Enregistrer » ou le bas de l'écran). Classe B (rétablit le comportement attendu, même décision).
- **Durée en mois affichée (Hermann, 19/12/2026)** : « Pour les 3 mois, si le choix de l'utilisateur est en mois et que ça tombe juste, oui ». Ligne Durée (zone de contexte et carte) : « N mois » quand l'unité choisie dans la roue est le mois et que la période fait un nombre exact de mois ; sinon durée réelle. Unité non enregistrée avec le programme (valable pendant l'édition) — question posée à Hermann. Classe B ; DSF-PROGRAMMES complétée.
- **Rebond de la page (Hermann, 19/12/2026, vidéo de 11:06)** : « quand tout tient on n'a pas besoin de ce rebond ». Contenu à sa hauteur minimale (tout tient sous le plan figé) : aucun rebond ; contenu plus haut : rebond iOS conservé. Classe B.
- **Unité de la durée enregistrée (Hermann, 19/12/2026 : « Oui »)** : l'unité choisie dans la roue de la durée est enregistrée avec le programme (migration 070, `programs.duration_unit`, `NULL` pour les programmes existants) ; « N mois » retrouvé à la réouverture ; copie d'un programme : unité reprise ; changer d'unité active « Enregistrer ». Classe B ; DSF-PROGRAMMES mise à jour. Choix technique (chapitre 12 non concerné) : colonne nullable, même schéma que `phase_theme` (migration 057).
- **Triangle de défilement des paliers (Hermann, 19/12/2026)** : « je ne voyais pas sur le tableau qu'il y avait une colonne P4… il faut un petit triangle vers la droite, comme dans le tableau des formats ». Même triangle que les tableaux des Formats (8 × 13, #AEB4C6), centré sur l'en-tête, à droite des colonnes tant qu'un palier est caché ; au bout du défilement, inversé avant la première colonne visible ; en fondu. Classe B. Aucun autre document dépendant.
- **Palier dont la phase a été supprimée du programme (Hermann, 19/12/2026 : « ok pour A »)** : constat sur iPhone (trace) — P4 rattaché à une ancienne 4ᵉ phase supprimée (`phase-mxl1ca7b-3`), la Phase 4 actuelle ayant été recréée ensuite (`phase-mxtn1uvy-1`) ; P4 « Non atteint », aucun ajout possible, même routine prolongée. Règle : un palier rattaché à une phase qui n'existe plus dans le programme est traité comme sans phase (« — », phase à choisir) ; une phase encore dans le programme mais hors de la routine reste « Non atteint ». Classe B. [D-705 : phase supprimée → « Non atteint » — remplacé.] Annotation du registre (ch. 07, D-705) : préparée, non appliquée (source sur la branche de documentation).
- **Nettoyage à l'enregistrement du programme (Hermann, 19/12/2026, option B : « oui »)** : à l'enregistrement d'un programme, les paliers à venir (sans passage) de ses routines rattachés à une phase qui n'existe plus dans le programme sont vidés de leur phase, dans la transaction d'édition. Paliers commencés : phase conservée (historique). Classe B ; choix technique : `RoutineLevelRepository.clearVanishedPhases`, une requête SQL, sans migration.
- **Recette du 19/12/2026, autres constats a) (recopié)** : « Écran Paliers : s'il existe au moins un palier et qu'aucun paramètre n'est suivi, la coche est grisée et une phrase grise sous le tableau l'explique : « Ajoute un paramètre pour enregistrer les paliers. » Sans palier, l'enregistrement reste possible. » Classe B. Phrase en fondu, sous le tableau ; la phrase existante « Ajoutez un paramètre pour le faire évoluer… » est conservée (non demandée). Annotation du registre (D-705 et suivantes, branche de documentation) : préparée, non appliquée.
- **Autres constats b) (recopié)** : « un mois se compte à partir de la date de début (19/12 + 1 mois → 18/01), jamais jusqu'à la fin du mois calendaire ; dans un programme, la fin est ensuite ramenée au multiple du rythme des phases le plus proche (7 jours en hebdomadaire, N jours en personnalisé) ; en cas d'égalité, le plus long. […] « Pendant » affiche ensuite la durée réelle […] ; hors programme : seule la correction du décompte des mois s'applique. » Classe B ; RM-047a (ch. 10) annoté. Choix techniques : quantième absent → dernier jour du mois d'arrivée (règle D-543 du programme) ; dans un programme, la roulette garde l'unité « mois » et le nombre choisis (sinon impossible de choisir « 2 mois »), la fin arrondie est enregistrée « jusqu'au » ; migration 071 : routines « pendant N mois » existantes passées en « jusqu'au » leur fin actuelle.
- **Autres constats c) (recopié)** : « Écran Programme, routine sélectionnée, glisser à gauche : garder l'action existante (retirer du programme sans supprimer, D-549) et ajouter « Supprimer » (rouge). Confirmation native : « Supprimer la routine <nom> ? », message « Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées. », bouton « Supprimer » destructif ; toucher en dehors annule. » Classe B ; D-549 (ch. 07) complété. Interprétation : suppression appliquée aussitôt (règle du Journal D-537/D-540), non rétablie par la croix du programme ; feuille d'actions iOS (comme la suppression d'une phase).

## D-703 — fin fixe : la fin ne bouge pas (22/12/2026)

- Source : registre ch. 07, D-703, paragraphe « Fin fixe — la fin ne bouge pas » (remplace « Fin fixe — version du 18/12/2026 », conservé annoté) ; complément du 22/12/2026 dans `docs/DSF-PROGRAMMES-2026-11-23.md`. Branche `docs/programmes-paliers-reconciliation-20261210`, commit `41028e592`, non fusionnée.
- Classe **B** : évolution demandée explicitement par Hermann le 22/12/2026, déjà écrite par lui dans la source normative. Rien à appliquer sur la branche de code : aucune formulation de la fin fixe dans `docs/` de cette branche (recherche ciblée « Avancer la fin », « Reporter la date de fin », « reporter la fin »).
- Code : `phaseMutations.ts` — statut `CHOOSE` (choix `SHORTEN_NEXT`, `ADVANCE_START`, `EXTEND_NEXT`, `EXTEND_PREVIOUS`, `DELAY_START`, chacun avec son réglage et son début), refus `FIXED_END` quand aucun choix n'est possible ; `removalChoices` ; `MutationContext.startMovable`. `deloadCycles.ts` — mêmes règles sur la durée d'un cycle (D-711), `cycleRemovalChoices`. Écran — feuille d'actions native (un seul choix appliqué sans feuille, toucher en dehors annule), alerte native « La date de fin est fixe. Désactivez « Date de fin fixe » pour allonger le programme. » ; un choix qui déplace le début passe par le nouveau début et la fin recalculée reste la même. [Statut `CONFIRM` (`LATER` / `EARLIER`), confirmations « Reporter la date de fin ? » / « Avancer la date de fin ? », « Avancer la fin du programme », ligne de la nouvelle fin dans « Terminer la phase » — remplacés.]
- Le nouveau début n'est jamais avant aujourd'hui ; en hebdomadaire, il se déplace par semaines entières et reste un lundi ; la fin recalculée est vérifiée égale à la fin fixe, sinon le choix est sans objet.
- Programme commencé (interprétation de « n'a pas commencé », D-706) : début aujourd'hui ou passé, ou au moins une séance réalisée. Un début d'aujourd'hui compte comme commencé.
- Ajouter une phase (« + » en fin de ligne) : une période, sans phase suivante — seul « Avancer le début du programme ». Insérer une phase : une période prise sur la phase qui la suit (« Raccourcir <phase> ») ou « Avancer le début ». Cycle ajouté ou inséré : une période de charge et l'allégée [interprétation déjà en place, conservée].
- Raccourcir la dernière phase : « Allonger <précédente> » seulement si la dernière phase n'a pas commencé [interprétation : allonger la précédente déplacerait le début d'une phase en cours ou passée].
- [Résolu le 22/12/2026, voir la ligne suivante.] **À CLARIFIER** — « Terminer la phase » sur la dernière phase, en fin fixe : la règle dit « allonge … la précédente pour la dernière phase ». La précédente est déjà terminée ; l'allonger déplacerait le début de la phase en cours. Seule cette opération est bloquée : l'entrée « Terminer la phase » n'est pas proposée sur la dernière phase en fin fixe. Les autres phases : la suivante s'allonge, sans feuille.
- **Dernière phase en fin fixe — « Terminer le programme »** (Hermann, 22/12/2026 ; registre ch. 07, D-703, branche de documentation, commit `50eefe8ea`), recopié : « À la place de « Terminer la phase », propose « Terminer le programme », avec l’action et la confirmation existantes (celles de la liste des programmes, écran « PROG 7c Modal — Terminer un programme »). Aucune phase n’est allongée et la date de fin planifiée ne bouge pas : seul le programme passe à terminé, comme avec l’action existante. Les autres phases ne changent pas : « Terminer la phase » allonge la phase qui suit. Lève le blocage provisoire. » Classe **B**. Carte de phase et menu de l’appui long ; confirmation `ProgramTerminationDialog` (celle de la liste, partagée) ; puis retour à la liste. Un brouillon non enregistré de l’écran est abandonné avec le programme [interprétation].
- Tests : `phaseDynamics.d703.test.ts` (programme futur ou commencé, suivante d'une seule période ou plus, dernière phase, lundi conservé, début jamais passé, alerte, choix unique, suppression, insertion, fin libre), `phaseMutations.test.ts`, `deloadCycles.d711.test.ts`, `ProgramScreens.test.tsx` (feuilles et libellés, choix unique sans feuille, annulation, alerte d'un programme commencé, suppression avec « Retarder le début »).
