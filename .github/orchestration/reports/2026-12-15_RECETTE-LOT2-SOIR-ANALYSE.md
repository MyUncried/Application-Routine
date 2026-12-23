# Recette Programmes lot 2 — analyse des verdicts du 15/12/2026 (soir)

- **Mission** : vérifier le cahier « Recette Programmes lot 2 » après la passe iPhone de Hermann (verdicts, notes, constats) ; expliquer « Terminer la phase ».
- **Type** : diagnostic, sans modification applicative.
- **Branche et départ** : `programmes/lot-5-paliers-20261214`, `91130b188`.
- **Sources** : base du cahier (collection `results`), pièce jointe IMG_1680 ; code `phaseMutations.ts`, `ProgramSheetScreen.tsx`, `programMilestones.ts`.

## Verdicts de la passe (build `91130b188`)

OK :
- 103 (drapeaux) : verdict enregistré sous l'identifiant `D-703`, celui que porte le point 103 ;
- 102, 100, 99, 98, 97, 94, 93, 92, 91 ;
- 90, 89, 88, 87, 86 ;
- 83, 82, 81 ;
- 80.

OK avec remarque : 84 (« je ne suis pas certain de comprendre ce charabia ») ; le texte du point est à réécrire.

KO :

| Point | Constat de Hermann | Analyse |
|---|---|---|
| 101 échéances | a) routine calée sur l'ancienne phase 2 en planification, affichée sur la nouvelle dans le plan ; b) nouvelle phase absente de la planification avant enregistrement ; c) « Début du programme » non proposé quand il est dans le futur ; d) phase A allongée de 2 semaines : la routine liée à B ne se décale que d'une semaine | a, b : même famille que le constat n et D-698 (17:41) : les dates des routines liées ne sont recalculées qu'à l'enregistrement (plausible, non démontré). c : le domaine (`milestoneChoices`) propose bien « Début du programme » ; l'écart vient de l'appel côté planification (à reproduire). d : à reproduire. |
| 96 Pendant/Fin gris | KO sans note | Précision demandée à Hermann. |
| 85 carte Repos | « Pas d'affichage du texte et des unités de définition de la fréquence » (IMG_1680) | La roulette Fréquence n'affiche que « 1, 2, 3 », sans « toutes les » ni « périodes ». Sur la capture, le refus « Ce repos chevaucherait un autre repos » est fondé : le 1er repos (2 jours toutes les 2 périodes, début de période) occupe les mêmes jours. |
| 79 | « déjà décrit par ailleurs » | Doublon de 101 d. |

Point 95, partie calendaire : voir ci-dessous.

## « Terminer la phase » (point 95)

- **Règle (D-633, A07, P7, D-703)** : la phase en cours s'arrête plus tôt.
  - En période glissante, elle s'arrête ce soir.
  - En hebdomadaire, elle s'arrête à la fin de la semaine en cours (dimanche).
  - En fin libre, les phases suivantes et la fin du programme avancent d'autant.
  - En fin fixe, la phase suivante s'allonge d'autant.
- **Reproduction du domaine** (`terminatePhase`, hebdomadaire, aujourd'hui mardi 15/12, phases de 3 puis 2 semaines) :
  - programme commencé le 15/12, le 14/12 ou le 08/12 : la phase 1 finit le 20/12 et tout avance ;
  - programme commencé le 01/12 : la phase 1 finissait déjà le 20/12, donc rien ne change, alors que le dialogue de confirmation s'affiche quand même.
- **Cause probable du « rien ne se passe »** : la phase en cours était dans sa dernière semaine. Le résultat est un réglage inchangé, sans message.
- **À arbitrer** :
  - masquer « Terminer la phase » quand la phase finit déjà cette semaine (hebdomadaire) ;
  - ou dire « La phase se termine déjà dimanche. ».

## Constats généraux (a–n), non traités à ce jour

| Domaine | Constats |
|---|---|
| Paliers | b, c, d, f, h, i, j |
| Modale Repos | l, m (avec le point 85) |
| Modale des dates | a |
| Catalogue de planification | k |
| Recalcul des routines liées avant enregistrement | n (avec 101 a, b et D-698 suivi) |

Les KO plus anciens (D-698 suivi, l5-agenda, l5-niveau, l5-seances) restent ouverts.

## Hypothèses non démontrées

- Recalcul des routines seulement à l'enregistrement (101 a et b, n).
- Cas exact de Hermann pour « Terminer la phase ».

## Modifications réalisées

Aucune modification applicative.

## Tests

Une reproduction ponctuelle de `terminatePhase` a été écrite dans un fichier jetable, exécutée puis supprimée (5 cas, résultats ci-dessus). Aucune suite n'a été relancée, faute de changement de code.

## À vérifier sur appareil réel

- Point 95 en hebdomadaire, avec une phase en cours à au moins 2 semaines restantes.
- Précision attendue de Hermann sur le point 96.

## Fichiers modifiés

Ce rapport.

## Commit final et état Git

Voir le message final.

## Complément — 15/12/2026 (fin de soirée) : corrections des KO phases et repos

- **Demande** : accord de Hermann (« ok ») pour corriger d'abord les KO phases et repos (101, 95, 85), avant le lot 2 « Nouveau programme ».
- **Départ** : `37f4ebeb9`.
- **Inventaire, classes et interprétations** : `spec-d703.md`, section « Complément du 15/12/2026 (fin de soirée) ».
- **Modifications** :
  - **101 a, b, c** : la planification ouverte depuis la modale d'un programme lit la structure du brouillon (relais `ProgramDraftStructure`) : nouvelle phase, début déplacé et noms des phases avant enregistrement ;
  - **95** : « Terminer la phase » masqué (carte et appui long) quand il ne changerait rien ;
  - **85 et constat m** : roulette de la fréquence en texte entier par valeur, et unité de la récurrence personnalisée toujours affichée.
- **Non reproduit** : 101 d. Deux tests d'écran le couvrent désormais ; les étapes exactes sont à fournir par Hermann.
- **PRESERVE démontré** : domaine (`src/domain`) absent du diff ; les tests existants de la planification, des phases et des repos passent. Un seul test existant est adapté : le préfixe fixe de la roulette, remplacé.
- **Tests** :
  - `tsc --noEmit` propre ; `eslint` propre sur les fichiers touchés ;
  - `jest -w 2 src/features/programs src/domain/programs src/features/planning` : 68 suites et 712 tests réussis, 1 test ignoré ;
  - `src/shared` : 1 échec, l'empreinte de `tokens.ts` (PRE4-1.1/AC25). Il est identique sans ces changements (vérifié par `git stash`) et sans lien avec eux.
- **À vérifier sur iPhone** : voir les points 104 à 106 du cahier.

## Complément — 16/12/2026 : constats rapides (d, f, j, l, o)

- **Demande** : choix « B » de Hermann : constats rapides d'abord.
- **Départ** : `dac97b357`.
- **Détail, inventaire et classes** : `spec-d703.md`, section « Complément du 16/12/2026 ».
- **Fait** :
  - **d** : feuille « Paliers déclenchés » à croix ;
  - **f** : synthèse « N paliers définis · Pn actif » ;
  - **j** : format 00:00, saisie en minutes et secondes, champ entièrement sélectionné ;
  - **l** : la ligne « Date » passe en tête ;
  - **o** : « + » de la dernière phase centré sur le bord.
- **Reporté** : k (risque sur le brouillon de séance partagé), b, c, h, i, a.
- **Non reproduit** : la note de Hermann sur le point 104 (les dates de la routine ne suivent pas dans la vue Plan avant enregistrement). La vidéo (21 Mo) n'a pas pu être lue dans la session ; les étapes sont demandées.
- **Tests** :
  - `tsc` et `eslint` propres ;
  - `jest src/features/programs src/features/planning src/domain/programs` : 715 tests réussis, 1 ignoré ;
  - `jest app src/shared/i18n` : 124 réussis et 10 échecs, tous dans `formatsWindowRoute.test.tsx`. Ces échecs sont identiques sans les changements (vérifié par `git stash`) : antérieurs, sans lien.
- **À vérifier sur iPhone** : points 107 à 111 du cahier.

## Complément — 16/12/2026 : réponses de Hermann (105, 96, 101 et 104)

- **105** : message « La phase se termine déjà dimanche. » quand « Terminer la phase » ne changerait rien. L'option n'est plus masquée.
- **96** : sans objet (Hermann : « pas de problème »).
- **101 et 104** :
  - étapes de Hermann rejouées en test d'écran, en glissant et en hebdomadaire : non reproduit ;
  - test gardé ;
  - capture ou vidéo légère demandée.
- **Tests** : `ProgramScreens.test.tsx` complet, 67 réussis ; `tsc` et `eslint` propres.

## Complément — 16/12/2026 : points 101 et 104, cause trouvée et corrigée

- **Preuve** : 8 vidéos de Hermann (01:28 à 01:34), lues en planches d'images.
- **Historique** :
  - l'extension de la barre aux séances vient du lot 4 (D-672, « une séance exécutée apparaît à sa date réelle ») ;
  - le défaut apparaît avec le recalcul des échéances dans le brouillon (D-698, D-703), qui change les dates affichées sans changer les séances enregistrées.
  - Attribution : démontrée par le test du modèle, qui échoue sans le correctif.
- **Correction** : `programPlanModel.ts` (`previewedRoutineIds`) et `ProgramSheetScreen.tsx`.
- **Tests** :
  - `jest src/features/programs src/features/planning src/domain/programs` : 723 réussis, 1 ignoré ;
  - `tsc` et `eslint` propres.
- **À vérifier sur iPhone** : point 112 du cahier.

## Complément — 16/12/2026 : écran Paliers, champ clavier de KODJO

- **Constat** de Hermann : les poignées de sélection verticales réapparaissent au focus.
- **Historique** :
  - régression introduite par le constat j (`b2d60b577`, sélection posée au focus d'un `TextInput` visible) ;
  - le mécanisme de référence est D-434 (`KeyboardField`) ;
  - attribution démontrée par la lecture du diff.
- **Correction** : `RoutineLevelsSheet.tsx` (`LevelEntryCell` : `KeyboardField` en mode cellule, barre `KeyboardAccessoryBar` rattachée), `levelMatrixPresentation.ts` (`valueEntryMode`, durée en chiffres « MMSS ») et i18n (`passInDays`).
- **Tests** :
  - `jest src/features/programs src/features/planning src/domain/programs src/shared/i18n` : 803 réussis, 1 ignoré ;
  - `tsc` et `eslint` propres.
- **À vérifier sur iPhone** : point 113 du cahier.

## Complément — 16/12/2026 : premier repos en début ou fin de semaine

- **Livré** sur demande explicite de Hermann (option A) :
  - domaine : `programCalendar.ts`, `ProgramStructure.ts`, `phaseMutations.ts`, `programCopy.ts` ;
  - carte des repos et synthèse ;
  - i18n.
- **Effet de bord corrigé** : en rythme de période, la synthèse affichait `firstMilestone`, une borne du personnalisé sans effet sur le calendrier.
- **Tests** :
  - `jest src/features/programs src/features/planning src/domain/programs src/shared/i18n` : 810 réussis, 1 ignoré ;
  - `tsc` et `eslint` propres.
- **À vérifier sur iPhone** : point 114 du cahier.

## Complément — 16/12/2026 (soir) : focus standard, retours à l'acquis, roulette de la fréquence

- **Constats de Hermann** : plusieurs changements ont été faits sans qu'il les demande.
  - Paliers déclenchés : feuille radio à la place de la feuille d'actions native.
  - Durées des paliers : 00:00 au lieu de M′SS″.
  - Passage : la roue jours | semaines a été perdue lors du passage au clavier du 14/12, puis remplacée par une option « En jours » inventée.
  - Roulette de la fréquence : texte entier par ligne ; unités affichées sur « Une fois ».
  - Focus des cellules : hors du standard de la modale « Paramètres d'exécution ».
- **Cause commune** : la description d'un défaut a été traitée comme une demande de changement de conception, puis classée « évolution validée » sans décision explicite. Règle enregistrée en mémoire : aucun changement de format ou de comportement sans demande explicite.
- **Livré** :
  - Focus : composant réutilisable `EditableField.tsx`, appliqué à l'écran Paliers (demande explicite, « 4. Oui »).
  - Durées : M′SS″ rétabli.
  - Passage : roue nombre puis unité rétablie, comme avant le 14/12.
  - Fréquence : en rythme de période, texte entier conservé et colonne élargie (décision de Hermann). En Personnalisé, « Tous les » ou « Toutes les » devant le nombre, et colonne élargie pour « Une fois ».
- **Cahier, point 85** : il n'avait pas disparu. Les points 81 à 92 avaient été insérés après le point 60, et non entre 93 et 80. Le bloc est replacé avant le point 80, sans toucher aux verdicts.
- **En attente de Hermann** : Paliers déclenchés en menu déroulant natif (sans code tant qu'il n'a pas répondu).
- **Hors périmètre** : inventaire des autres champs modifiables à soumettre ; lot D-704.
- **Tests** : voir le message de commit et le point 115 du cahier.
- **Paliers déclenchés** (accord de Hermann) : menu déroulant natif sous la puce, sans « Annuler », fermé quand on touche en dehors. La feuille à croix et sa route sont retirées.
- **Tests** :
  - `tsc` et `eslint` propres ;
  - `jest src/features/programs src/features/planning src/features/activities/__tests__ src/domain/programs src/shared/i18n` : 1 911 réussis, 1 ignoré, 2 échecs.
- **Échecs antérieurs, hors périmètre** : les 2 échecs sont dans `ExecutionParametersSheet.test.tsx` (ordre des boutons de la barre du clavier ; texte agrandi). Ils viennent du commit 10372e772 (D-684 (5), flèches au premier emplacement), antérieur à cette session ; les tests attendent encore l'ancien ordre. Aucun fichier de cette livraison ne touche cette modale ni la barre. Non corrigés.
- **À vérifier sur iPhone** : point 115 du cahier.

## Complément — 16/12/2026 : modale des repos (problèmes un par un)

- **Ordre des lignes** : Date (ancien « Premier repos »), Durée, Fréquence, Dernier repos, Placement (choix B de Hermann).
- **Boutons** : croix en haut à gauche (annule les changements faits dans la modale), coche en haut à droite (garde) ; un toucher en dehors ne ferme plus. Composant réutilisé : `ModalHeader`.
- **À vérifier sur iPhone** : point 116 du cahier.
- **Fluidité (vidéo de Hermann, 10:40)** :
  - panneau blanc à la fermeture : fondu de sortie de `FadeText` → `LayoutAnimationConfig skipExiting` dans `PlanningPopover` ;
  - saut à l'ouverture d'un repos : tiroir toujours ouvert de la ligne Date, retiré.
  - Tests : ProgramScreens et planningPopover, 76 sur 76.
- **Valeurs par défaut d'un repos ajouté** :
  - Date du jour, ou le premier jour possible ; 1 jour ; Une fois ; intégré ;
  - s'appliquent à tous les repos ajoutés (réponse « À » de Hermann).
  - Tests : ProgramScreens, 74 sur 74.
- **Segmenté de la fréquence** :
  - quatre options : Début de semaine, Fin de semaine, Une fois, Autre ;
  - « Une fois » retiré des roulettes ;
  - libellés en période personnalisée : en attente de Hermann.
  - Tests : ProgramScreens, 74 sur 74.
- **Coupure en période** : « Début de / période », « Fin de / période », comme en semaines. Tests : ProgramScreens, 74 sur 74.
- **Transitions des tiroirs** :
  - règle `motion.ts` retrouvée, elle existe depuis le 06/12 ;
  - `PeriodDrawer` anime désormais toujours ses changements de hauteur ;
  - fondus sur les roulettes de la Fréquence et de la Période ; « Dernier repos » en tiroir.
  - Tests : ProgramScreens et PlanningScreen.integration, 123 sur 123.
  - Planification : remplacement calendrier ↔ roulette non traité, question posée.
- **Options de fréquence refusées** :
  - cause : le contrôle de recoupement comparait les plages de dates, non les jours de repos ;
  - correction : le contrôle compare désormais les jours (choix A de Hermann).
  - Tests : programCalendar.d702 et ProgramScreens, 82 sur 82.
- **Erreur « Locally defined function passed to scheduleOnRN »** (PeriodDrawer.tsx:126) :
  - introduite par `b13adc164` : la fin du mouvement de hauteur passait à `scheduleOnRN` une fonction créée dans le worklet ;
  - détectée sur iPhone ; le moteur Worklets simulé de Jest ne la signale pas ;
  - correction : fonction définie côté React Native, passée par référence, comme `finish` dans le même composant ;
  - classe D. Tests : ProgramScreens et PlanningScreen.integration, 123 sur 123.
- **Cahier de recette, point 115 découpé** :
  - Hermann : « je ne veux plus ce genre de cas de test à rallonge avec 250 lignes et les sujets qui n'ont rien à voir les uns avec les autres » ;
  - le point 115 ne garde que le focus des cellules des Paliers ;
  - nouveaux points courts : 123 (menu « Paliers déclenchés »), 124 (roue de la durée du passage), 125 (texte de la roulette Fréquence) ;
  - parties devenues obsolètes retirées : « Une fois » dans les roulettes, « Personnalisé », question sur « Une fois » (remplacées par les points 119 et 121) ;
  - règle retenue pour la suite : un point par sujet. Aucun test applicable.
- **Cahier de recette, découpage (suite)** :
  - Hermann : « Non, c'est trop tard pour le 115, découpe les autres » ;
  - point 115 rétabli tel qu'il était, car testé KO à 18 h 50, avant le découpage ; les points 123 à 125 de ce découpage sont retirés ;
  - découpés, parmi les points non encore testés qui mêlaient plusieurs sujets :
    - 114 → 114, 123 à 126 ;
    - 106 → 106, 127 ;
    - 112 → 112, 128, 129.
  - Les points déjà testés ne sont pas touchés, leurs verdicts restent attachés. Aucun test applicable.
- **Cahier de recette, lisibilité** :
  - Hermann : « fait commencer chaque numéro à un début de ligne » ;
  - l'affichage du cahier passe à la ligne avant chaque étape « 1) », « 2) »…, et « A) », « B) »…, pour tous les points, présents et futurs ;
  - aucun texte de point modifié. Aucun test applicable.
- **Cahier de recette, règles de gestion seulement** (accord de Hermann : « Oui d'accord ») :
  - le cahier ne garde que les règles de gestion difficiles à observer sur le moment ;
  - points visuels ou d'interaction non testés ou KO retirés de l'affichage (données et verdicts conservés) : 106, 108, 110, 113, 115, 127, 63 ;
  - points déjà jugés conservés.
  - KO restants signalés à Hermann, pour décision :
    - 115 : Suivant et Précédent ferment le clavier ;
    - 113 : Suivant et Précédent doivent passer à la ligne puis à la colonne ;
    - 110 : ordre des lignes du repos, déjà repris par le point 116 (OK) ;
    - 63 : carte de routine, couvert par le constat i.
  - Aucun test applicable.

## Complément du 16/12/2026 — point 65 KO (« l'agenda ne montre pas le palier suivant ») : vérification avant correction

- Demande : confirmer le problème avant de le résoudre. Aucun fichier applicatif modifié.
- Code lu : `src/domain/planning/routineLevels.ts` (`deriveLevelPassages`, nature SESSIONS : créneaux **complétés** au palier actif ≥ valeur de passage), `src/features/programs/RoutineLevelService.ts` (`levelCompletions` : seuls les créneaux au statut COMPLETED comptent, A09), `src/domain/planning/occurrenceExecutions.ts` (`occurrenceExecutionStatus`), `src/features/planning/AgendaStatusIcon.tsx` (anneau orange = Partielle).
- Constats sur les captures du 15/12 23:09–23:10 : les trois séances du 15/12 (17h48, 2e ligne, 18h14 à 33″) portent l'anneau orange « Partielle » ; aucune n'est complétée, donc aucune ne compte pour « Après N séances » (règle A09, rappelée dans l'énoncé du point 65). La matrice affiche « Paliers déclenchés : Au début de chaque phase », pas « Après N séances ».
- Conclusion : défaut non confirmé à ce stade ; le comportement observé est conforme à la règle si les séances étaient partielles. Hypothèse non démontrée : séance faite jusqu'au bout mais enregistrée partielle (à vérifier avec Hermann). Question posée à Hermann ; aucune correction engagée.
- Tests : aucun test applicable.

## Complément du 16/12/2026 — Agenda : palier projeté à la date de chaque créneau (points 64 et 65)

- Demande de Hermann : « Il faut les deux... afficher les paliers tels qu'ils seront, et en gardant l'identification du palier actif » ; « On n'a pas vraiment besoin d'un repère palier actif dans l'agenda ».
- Défaut confirmé : `CalendarWeekScreen.levelPrefixOf` affichait le rang du palier actif d'aujourd'hui sur tous les créneaux du jour et à venir.
- Correction (classe B) : `projectSlotLevels` (domaine, lecture pure) applique la règle de passage à la date de chaque créneau ; « Après N séances » compte chaque créneau planifié non commencé comme fait ; un créneau commencé ne compte que complété. `RoutineLevelService.projectedRanks` fournit les rangs par clé d'occurrence jusqu'à la fin de la fenêtre de l'Agenda. Palier actif réel inchangé, aucune écriture.
- Documents : spec-d703.md (complément), plan-detaille-lot-5.md § 4 annoté.
- Tests : routineLevels.test, routineLevels.persistence.test, CalendarWeekScreen.integration.test — 55/55 ; tsc et eslint propres.
- À vérifier sur iPhone : créneaux de janvier en phase Renforcement → « Palier 2 ».

## Complément du 17/12/2026 — point 64 v2 KO : séances déjà faites, durée

- Retour de Hermann (v2) : « le palier est modifié rétroactivement, ce ne devrait pas être possible. Si la séance a été réalisée alors qu'il n'y avait pas de palier défini, on ne met rien ou « Palier réf. ». 1) Palier 3 ok, palier 2 KO ; 2) KO ; 3) OK ». Captures IMG_1712/1713/1716/1717 : séances partielles du 15/12 affichées « Palier 2 » ; « Après une durée définie », 2 sem. par palier, P1 actif depuis le 14/12 : tous les créneaux à venir (13/01 → février) en « Palier 2 ».
- Correction (classe B) : un créneau commencé affiche le palier appliqué à son départ (palier figé du créneau, C36) ; lancé sans palier : aucune mention (option « rien » retenue, la première citée). `RoutineLevelService.projectedRanks`.
- Durée : la règle seule (test jetable, supprimé) donne bien 30/12 → P2, 13/01 → P3. Hypothèse non démontrée : le calendrier du programme (fin du programme antérieure aux créneaux, ou repos insérés) borne la dérivation (`lastDay`). Données du programme demandées à Hermann ; pas de correction engagée sur ce point.
- Tests : routineLevels.persistence.test + CalendarWeekScreen.integration.test 41/41 ; tsc et eslint propres.
- Suite (17/12, après les captures du programme : 13/12 → 06/03, glissant 7 j, 2 j de repos intégrés en début de 2e période, phases Mobilité 1, Renforcement 4, Marche 4, Course 1, Phase 5 2) : hypothèse `lastDay`/repos insérés **infirmée** — avec ce calendrier exact (test jetable, supprimé) la règle donne 30/12 → P2, 13/01 → P3. Cause démontrée par lecture : `passUnitOf` affiche « sem. » pour toute unité autre que DAY, alors que `durationDays` ne lisait que DAY/WEEK ; un palier dont la valeur avait été saisie en séances (unité SESSION copiée d'un palier à l'autre) affichait « 2 sem. » sans jamais être franchi. Même écart inverse pour « Après N séances ». Correction classe A : dérivation alignée sur l'affichage. Test ajouté. Tests : routineLevels, routineLevels.persistence, RoutineLevelsSheet, JournalScreen.integration — 63/63 ; tsc et eslint propres. Point 1 (« palier 2 KO » au début de phase) : interprétation — les séances du 15/12 affichées « Palier 2 » (rétroactif), corrigé par 1b6670be4 ; à confirmer au retest.

## Complément du 17/12/2026 — paliers sur la frise au jour (D-703) et matrice « Durée du palier » (D-705)

- Demande de Hermann : implémenter D-703 « Paliers sur la frise » et D-705 (source : branche `docs/programmes-paliers-reconciliation-20261210`, commit 1678736bc ; Figma PROG 19d `14902:27262`). Départ : `programmes/lot-5-paliers-20261214` à 2b1c8a624.
- Périmètre traité :
  - frise au jour : étiquettes « PN » sous les barres, trait vertical, regroupement « P2+ », pas des routines 30 → 36, étiquette comprise dans la hauteur de la frise ;
  - date de début des paliers : `projectLevelStarts` (domaine, lecture pure) et `RoutineLevelService.levelStarts`, chargés par l'écran Programme pour les routines enregistrées, jusqu'à la fin du programme ;
  - matrice : ligne « Durée du palier » dans tous les modes, formats D-705, « Jusqu’à la fin » au dernier palier (D-668).
- Hors périmètre / inchangé : règles de franchissement, roulette, autres vues (semaine, mois, liste, tableau), Agenda.
- Hypothèse non démontrée / à vérifier : en « Après N séances », l'étiquette du palier suivant tombe le jour de la N-ième séance (le passage prend effet ce jour-là selon la règle existante), alors que l'Agenda affiche cette séance au palier précédent.
- Routine en cours de rattachement (pas encore enregistrée) : pas d'étiquette avant l'enregistrement (ses paliers n'existent pas encore).
- Classes : D-703 B, D-705 B (intitulé, lecture) et A (dernier palier, D-668). Sources sur une branche non fusionnée : aucune annotation appliquée ici ; détail dans spec-d703.md.
- Tests : routineLevels.test, dayStrip.frise-jour.test, routineLevels.persistence.test — 48/48 ; RoutineLevelsSheet.test, levelMatrixPresentation.test — 34/34 ; ProgramScreens.test, PlanningScreen.integration.test — 123/123 ; calendar.prog21 compris dans le premier passage (111/111) ; tsc et eslint propres.
- À vérifier sur iPhone :
  - frise au jour de « Rééducation de mon genou » : P1 juste après le début de chaque barre, étiquettes collées sous la barre, trait sans traverser la barre, noir sur une transition de phase ;
  - écart identique entre routines avec et sans palier ;
  - paliers rapprochés : « P2+ » ;
  - matrice : « Durée du palier » dans les quatre modes, « Jusqu’à la fin » au dernier palier, « Jusqu’au passage » en manuel, nom de la phase en début de phase.
- Fichiers modifiés : `src/domain/planning/routineLevels.ts`, `src/features/programs/RoutineLevelService.ts`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/ProgramPlan.tsx`, `src/features/programs/RoutineLevelsSheet.tsx`, `src/features/programs/levelMatrixPresentation.ts`, `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`, les tests correspondants, spec-d703.md, ce rapport.

## Complément du 17/12/2026 — critère de déclenchement dans la synthèse des paliers

- Demande de Hermann : « Ajoute le critère de déclenchement du palier sur ces deux écrans » (carte de routine de l'écran Programme, ligne « Paliers » de « Planifier un parcours ») ; arbitrage : libellé complet.
- Modification (classe B) : `levelsSummaryText` ajoute « · <critère en toutes lettres> » (« Après une durée définie », « Après N séances », « Au début de chaque phase », « Manuellement »). Aucun autre écran n'utilise cette synthèse.
- Tests : levelMatrixPresentation.test, PlanningScreen.integration.test, ProgramScreens.test — 135/135 après mise à jour d'une attente ; tsc et eslint propres.
- À vérifier sur iPhone : texte complet lisible sur les deux écrans (la ligne de la planification peut passer sur deux lignes avec « P2 actif »).
- Fichiers : `src/features/programs/levelMatrixPresentation.ts`, deux tests, spec-d703.md, ce rapport.

## Complément du 17/12/2026 — occurrences sous la barre de routine (frise au jour)

- Demande de Hermann : petit cercle gris (3,5, #B3B5C2) centré sur le jour de chaque occurrence planifiée, dans la bande des étiquettes ; aucun les jours de repos ; l'étiquette de palier passe devant.
- Modification (classe B) : `DayOccurrenceDots` dans `ProgramPlan.tsx`, rendu avant les étiquettes. Occurrences supprimées exclues ; un cercle par jour ; toutes les routines, avec ou sans palier.
- Tests : dayStrip.frise-jour.test 24/24, ProgramScreens.test + calendar.prog21.test 92/92 ; tsc et eslint propres.
- À vérifier sur iPhone : cercles centrés sous les jours des séances, absents les jours de repos, masqués par l'étiquette P1, P2… le même jour.

## Complément du 17/12/2026 — questions sur la routine « 3× 30″ Squat… » (paliers au début de chaque phase) : diagnostic

- Questions de Hermann (captures 09:20, 09:21) : la matrice montre P1 « Marche », P2 « Renforcement » alors que le plan montre Renforcement puis Marche ; P1 devrait débuter au début de Marche et P2 « en Renforcement ». Aucun fichier applicatif modifié.
- Constat 1, démontré par lecture (`levelPhaseIndexOf`, `levelMatrixPresentation.ts`) : sans palier actif (routine pas encore commencée), la phase des paliers à venir part de la phase d'aujourd'hui (Mobilité) + 1, et non de la phase de P1 ; d'où P2 « Renforcement ». Par la règle « Au début de chaque phase », P2 dure la phase suivant celle de P1 : Course. La frise, qui applique la règle de passage, place bien P2 au 14/02 (début de Course).
- Constat 2 : P1 est placé au 31/01 sur la frise et non au 17/01 (début de la routine, début de Marche). Le passage de départ est enregistré une seule fois, à l'enregistrement des paliers, à la date de début de la routine de ce moment-là (`saveMatrix`, `firstLevelActivation`) ; il ne suit pas un déplacement ultérieur du début de la routine. Hypothèse non démontrée (base de l'iPhone non lue) : le début de la routine valait le 31/01 lors de l'enregistrement des paliers.
- Corrections proposées, non engagées (attente de Hermann) : (A) phases de la matrice ancrées sur le dernier palier dont la phase est connue (classe A, D-699/D-705) ; (B) passage de départ encore à venir recalé sur le début actuel de la routine (classe A, Q5-7 A).
- Tests : aucun test applicable.

## Complément du 17/12/2026 — corrections A et B (phases de la matrice, départ du premier palier)

- Accord de Hermann : « Oui ».
- A (classe A) : `levelPhaseIndexOf` ancre les phases à venir sur le palier actif, sinon sur le dernier palier dont la phase est connue, sinon sur aujourd'hui.
- B (classe A) : `withCurrentStart` — passage de départ encore à venir recalé en lecture sur `firstLevelActivation(début actuel de la routine, date d'enregistrement)` ; aucune écriture.
- Tests : levelMatrixPresentation, routineLevels.persistence, RoutineLevelsSheet, routineLevels — 61/61 ; CalendarWeekScreen.integration, JournalScreen.integration — 49/49 ; tsc et eslint propres.
- À vérifier sur iPhone (routine « 3× 30″ Squat… ») : matrice P1 « Marche », P2 « Course », P3 « Jusqu’à la fin » ; frise P1 au début de la barre (17/01), P2 au 14/02.

## Complément du 17/12/2026 — « P3 ne devrait pas se déclencher » (routine Squat, au début de chaque phase) : diagnostic

- Constat de Hermann (captures 09:51, 09:52) : frise « P1+ » au 17/01 et « P3 » au 14/02 ; attendu : P1 sur Marche, P2 sur Course jusqu'à la fin de la routine, pas de P3. La matrice affiche bien Marche, Course, Jusqu’à la fin. Aucun fichier applicatif modifié.
- Cause, démontrée par lecture (`deriveLevelPassages`, nature PHASE_TRANSITION) : la phase de départ du palier est celle du dernier jour actif **avant** l'activation (`phaseBefore`). P1 démarre le 17/01, premier jour de Marche, mais les 17 et 18/01 sont des repos (2 jours en début de 2e période) ; la phase retenue reste Renforcement, et le premier jour actif de Marche (19/01) est pris pour une transition : P2 dès le 19/01 (« P1+ »), puis P3 au début de Course.
- Correction proposée, non engagée : phase de départ = phase du jour d'activation, ou du premier jour qui en a une à partir de là (un repos intégré appartient à sa phase) ; à défaut, la règle actuelle. Classe A (règle « au début de chaque phase », D-668/D-699). Effet : P2 au premier jour actif de Course (16/02, les 14 et 15/02 étant des repos, règle A04), pas de P3 avant la fin de la routine (20/02). Touche aussi l'Agenda et le Journal (même dérivation).
- Tests : aucun test applicable.

## Complément du 17/12/2026 — correction de la phase de départ (au début de chaque phase)

- Accord de Hermann : « Oui ».
- Modification (classe A) : `deriveLevelPassages` part de la phase du jour de départ du palier ou du premier jour qui en a une (`phaseFrom`), sinon de la règle précédente (`phaseBefore`).
- Tests : nouveau cas (repos en début de Marche et de Course : un seul passage, P2 au 16/02) ; routineLevels, routineLevels.persistence, RoutineLevelsSheet, CalendarWeekScreen.integration, JournalScreen.integration — 98/98 ; tsc et eslint propres.
- À vérifier sur iPhone (routine Squat) : frise P1 au début de la barre, P2 au 16/02, pas de P3 ; Agenda : créneaux de Marche en « Palier 1 », de Course en « Palier 2 ».

## Complément du 17/12/2026 — D-705, mode « Par phase » (durée de chaque palier en phases)

- Demande de Hermann (source : branche docs/programmes-paliers-reconciliation-20261210, commit acec99b4d) ; départ : ec75c7117.
- Modifications (classe B ; détail dans `spec-d703.md`) :
  - libellé « Par phase » ;
  - durée en phases à la roulette (une par défaut) ;
  - passage au début de la phase qui suit, repos intégré compris ;
  - palier non atteint grisé « Non atteint » avec message sous la matrice ;
  - nouveau palier à une phase ;
  - aucune reprise de données (une valeur avec unité vaut une phase).
- Fichiers : `routineLevels.ts`, `RoutineLevelService.ts`, `levelMatrixPresentation.ts`, `levelMatrixDraft.ts`, `RoutineLevelsSheet.tsx`, `frPrograms.ts`, `enPrograms.ts`, tests associés.
- Tests :
  - cas ajoutés ou mis à jour : une et plusieurs phases, palier non atteint, début de phase sur un repos intégré (14/02), routine démarrant sur des repos (17/01) ;
  - routineLevels, levelMatrixPresentation, RoutineLevelsSheet, routineLevels.persistence, ProgramScreens, PlanningScreen.integration, CalendarWeekScreen.integration, JournalScreen.integration : 234/234 ;
  - phaseDynamics.d703 : 29/29 ;
  - tsc et eslint propres.
- Non traité : le passage d'un palier vers un palier non atteint après la fin de la routine reste calculé jusqu'à la fin du programme (sans créneau, sans effet visible sur la frise ni dans l'Agenda).
- À vérifier sur iPhone :
  - fenêtre Paliers : pastille « Par phase » ; roulette sur la durée, phases restantes ;
  - P2 sur deux phases : P3 « Non atteint », grisé, message sous la matrice ;
  - frise de la routine Squat : P2 au 14/02.

## Complément du 17/12/2026 — frise au jour : jours de la semaine (D-703)

- Demande de Hermann (commit docs 17a20db2f, Figma PROG 19d) ; départ : ad1f6f6cc.
- Modification (classe B) : ligne d'initiales L M M J V S D sous les numéros de jour, une par colonne (7 pt, #8C8F9E ; lundi demi-gras #404252) ; frise descendue de 11 pt. Fichier : `ProgramPlan.tsx` ; test `dayStrip.frise-jour`.
- Tests : dayStrip.frise-jour, calendar.prog21, ProgramScreens — 116/116 ; tsc et eslint propres.
- À vérifier sur iPhone (vue Plan, frise au jour) : une initiale sous chaque jour, le lundi plus foncé ; espacement régulier entre initiales et limites de jour ; phases et routines plus bas, sans chevauchement.

## Complément du 17/12/2026 — jours de la semaine : frise non décalée, numéros réduits

- Retour de Hermann (capture 14:39) : « Les jours descendent en escalier sur le plan. Il ne fait pas décaler la frise, mais réduire la taille du texte des jours. »
- Cause de l'escalier : la capture montre la version intermédiaire servie par Metro, où une clé de style en double laissait les initiales sans position absolue ni taille de 7 pt. Elle était corrigée avant le commit 03d2f4eb6.
- Modification (classe B) : frise remise à sa position d'origine ; numéros de jour en 8,5 pt (Figma) ; initiales en haut 37, hauteur 9 (Figma).
- Documentation : le registre de la branche docs dit encore « la frise descend de 11 pt ». La correction est signalée dans `spec-d703.md`, non appliquée (branche non fusionnée).
- Tests : dayStrip.frise-jour, calendar.prog21, ProgramScreens — 116/116 ; tsc et eslint propres.
- À vérifier sur iPhone : initiales alignées sur une ligne, sous des numéros plus petits ; phases et routines à leur position d'avant.

## Complément du 17/12/2026 — frise au jour : alternance des colonnes (D-703)

- Demande de Hermann (commit docs 035bc7754, Figma PROG 19d) ; départ : d65f76172.
- Modification (classe B) : un jour sur deux (jours pairs depuis le début de la frise) éclairci en blanc à 25 %, de la ligne des initiales jusqu'en bas ; repos et aujourd'hui inchangés. Fichier : `ProgramPlan.tsx` ; test `dayStrip.frise-jour`.
- Tests : dayStrip.frise-jour, calendar.prog21, ProgramScreens — 116/116 ; tsc et eslint propres.
- À vérifier sur iPhone : alternance discrète visible d'une colonne à l'autre, depuis les initiales ; colonnes de repos et d'aujourd'hui inchangées.

## Complément du 17/12/2026 — deux constats de Hermann (captures 14:46, 14:47, 15:05) : diagnostic

Aucun fichier applicatif modifié.

### 1. Agenda : valeurs du palier absentes du déplié
- Constat : routine « 3x Pont fessier… » au 22/12, « Palier 2 ». P2 vaut 4 séries de 20 répétitions, mais le déplié montre « Ponts Adducteurs 3 × 15 rép. ».
- Cause, démontrée par lecture : le déplié (`CalendarWeekScreen.tsx`, `SessionCompositionTree`) affiche la composition de la séance de référence (`projections`). Le palier n'apparaît que dans la mention « Palier N » (`projectedRanks`). Les valeurs du palier ne sont appliquées qu'au lancement (`launchLevel`).
- Règle : la réconciliation des paliers dit « l'Agenda : mention du palier, sans action ». Rien n'est écrit sur le déplié : classe C, décision de Hermann nécessaire.
- Correction proposée : le déplié applique au créneau les valeurs du palier projeté (même calcul que le lancement : paramètres suivis, « — » laisse la référence). Le créneau commencé garde son palier figé.

### 2. Échéances « Début de Course » et « Fin de Course » : créneaux arrêtés à la première durée
- Constat : routine « Sauts 2 jambes », tous les jours, de « Début de Course » à « Fin de Course ». Course passe de 1 à 2 semaines. La barre de la frise va jusqu'au 27/02, mais les créneaux s'arrêtent vers le 20/02. La planification ouverte depuis le programme affiche « Pendant 7 jours » et « jusqu'au 20 février 2027 ».
- Cause, démontrée par lecture :
  - Avant « Enregistrer », la modale recalcule les échéances avec le calendrier du brouillon (`withMilestones`, `resolveRoutineMilestones`) pour dessiner la barre et le libellé « Fin de Course ».
  - Les créneaux de la frise (`programPlanModel`, marques) restent ceux de la routine enregistrée.
  - La planification ouverte depuis la modale charge aussi la routine enregistrée (par son identifiant) : ses dates, donc « Pendant » et « jusqu'au », sont les anciennes. Seule la structure du brouillon est partagée (`shareProgramDraftStructure`).
  - À l'enregistrement du programme, `followProgramPeriod` recalcule bien la fin (UNTIL 27/02).
- Hypothèse non démontrée (base de l'iPhone non lue) : le programme n'était pas encore enregistré. Si les créneaux restent arrêtés après « Enregistrer », la cause est ailleurs et à rechercher.
- Correction proposée (classe A, D-698 : la référence fait foi, les dates en sont la date calculée) :
  - La planification ouverte depuis la modale part de la routine telle qu'elle sera : échéances recalculées dans le calendrier du brouillon, soit « Pendant 14 jours » et « jusqu'au 27 février ».
  - Les créneaux de la frise suivent la routine prévisualisée, comme la barre.

- Tests : aucun test applicable.

### 1 bis. Précision de Hermann : valeurs du palier absentes aussi de l'écran « Avant la séance » et pendant l'exécution — diagnostic
- Lecture : au lancement, `ExecutionScreen.resolveLaunch` appelle `RoutineLevelService.launchLevel`. Le palier retenu est le palier figé du créneau s'il est déjà commencé, sinon le **palier actif aujourd'hui**, y compris pour un rattrapage (plan détaillé du lot 5 § 1.2, Q5-2 A). Ses valeurs sont appliquées à la séance (`applyLevel`, `ExecutionService.prepare`). L'écran « Avant la séance » et l'exécution montrent donc les valeurs du palier actif, pas celles du palier affiché dans l'Agenda pour un créneau à venir.
- Routine « 3x Pont fessier… » (capture 14:47) : P1 actif depuis le 15/12, et P1 vaut la référence (1 tour, 3 séries, 3 × 15). Une séance lancée aujourd'hui montre donc 3 × 15, ce qui est conforme. Une séance d'un créneau affiché « Palier 2 » (22/12), lancée en avance, montre aussi P1 : la mention de l'Agenda et le lancement divergent.
- Hypothèses non démontrées (créneau lancé inconnu) : (a) lancement d'un créneau en P1, conforme ; (b) lancement en avance d'un créneau projeté P2, conforme à Q5-2 A mais incohérent avec la mention de l'Agenda ; (c) valeurs non appliquées malgré un palier différent de la référence, défaut à rechercher.
- Question posée à Hermann : date du créneau lancé, et palier attendu.
- Tests : aucun test applicable.

## Complément du 17/12/2026 — D-706 (début de routine verrouillé) et deux écarts de recette

- Mission : brief « Programme — début de routine verrouillé (D-706) et deux écarts de recette » (source : branche docs/programmes-paliers-reconciliation-20261210, commit 9285b2d13).
- Branche `programmes/lot-5-paliers-20261214`, départ `3c88c56d5`.
- Arbitrage demandé en cours de mission : l'heure de la ligne « Début » d'une routine commencée — réponse de Hermann : « Heure modifiable ».

### 1. D-706 — début verrouillé dès la première séance réalisée (classe B)
- Planification d'une routine commencée : date de début grisée, non modifiable, explication « La routine a commencé le <date>. » ; ni calendrier ni échéance de début. Heure, fin, répétition, jours, séances par créneau, paliers : modifiables.
- Le service garde le début d'une routine commencée à l'enregistrement et retire son accroche de début, quelle que soit l'origine.
- Routine commencée accrochée à une échéance de début : un déplacement ultérieur de la phase ne déplace plus le début (aperçu de la modale du programme et enregistrement) ; la fin suit encore son échéance.
- Migration 065 : début postérieur à la première séance réalisée ramené à cette date, accroche de début retirée. **Routines corrigées : non listables ici** — la base de l'iPhone n'est pas lue ; la migration s'applique au prochain lancement de l'application.
- « Séance réalisée » = Exécution complétée liée à la routine ; date = jour local de son départ (interprétation technique, consignée dans la spec).
- Barre de la frise : non modifiée. Avec le verrou et la migration, plus aucune séance réalisée n'est avant le début. Reste possible (non traité, hors demande) : une séance réalisée après la fin de la routine étire encore la barre.

### 2. Carte « 16 déc. au 27 déc. » (classe A)
- Cause reproduite par test : programme commencé dont le début est reporté (du 16 au 17) — le calendrier garde le jour de l'ancienne version (nouvelle version à partir de demain) ; « Début du programme » et « Début de la phase 1 » se résolvaient au 16. Pas de décalage de fuseau sur 00:00.
- Hypothèse non démontrée : historique exact du programme « Test v2 » sur l'iPhone (début initial au 16, puis reporté au 17) — la base n'est pas lue ; c'est le seul chemin trouvé qui produit ce décalage.
- Correction : les échéances se résolvent dans le programme, jamais avant son début (planification, aperçu et enregistrement de la modale). La routine existante au 16 se corrige au prochain enregistrement du programme. Non traité : la frise commence toujours au premier jour du calendrier (le 16 dans ce cas).

### 3. Roulette des échéances (classe A pour « Phase N », B pour la ligne unique)
- Phase sans nom : « Phase N », comme sur la frise (au lieu du nom du programme).
- « Début de la phase 1 » n'est plus proposé : une seule ligne « Début du programme » ; « Fin du programme » couvre la fin de la dernière phase (déjà le cas). Même règle pour la roulette des repos.
- Signalé, non appliqué : D-691 (registre, branche docs) décrit encore le nom du programme pour une phase sans nom dans le cadre de phase.

### Tests
- Nouveaux : `routineStart.d706.test.ts` (première séance réalisée ; phase qui bouge après le début ; début ramené ; cas du 16/17 ; roulette), `migration065.routineStart.test.ts` (migration des routines incohérentes, idempotente), `PlanningScreen.integration` (début grisé avec l'explication, heure modifiable ; enregistrement : début gardé, accroche retirée, fin modifiable).
- Ajustés : roulette sans « Début de la phase 1 » (`programMilestones.d698`, `PlanningScreen.integration`) ; ouverture depuis le Journal (le Journal transmet la date de première séance réalisée) ; numéro de version de la base 64 → 65 (46 fichiers, assertions de version seules).
- Exécutés : 58 suites ciblées (fichiers touchés et importeurs : planification, Journal, Agenda, programmes, migrations) — 523/524, l'échec (ouverture depuis le Journal) corrigé puis relancé : PlanningScreen et Journal 77 tests, puis le test corrigé, verts. `tsc` et `eslint` propres.

### À vérifier sur iPhone
1. Ouvre en planification une routine dont une séance est réalisée. Attendu : date de début grise, non touchable, et dessous « La routine a commencé le <date de la séance> » ; l'heure s'ouvre et se change.
2. Sur cette routine, change la fin (Pendant ou Fin) et enregistre. Attendu : la fin est prise ; le début ne bouge pas.
3. Routine commencée réglée sur « Début de B » et « Fin de B » : dans le programme, allonge A d'une semaine et enregistre. Attendu : le début de la routine ne bouge pas ; sa fin suit la fin de B.
4. Routine « Test » de « Test v2 » : rouvre le programme et enregistre-le. Attendu : la carte de la vue Routines affiche « 17 déc. au 27 déc. ».
5. Planification d'une routine rattachée à un programme à phases, Début « À une échéance ». Attendu : « Début du programme », puis les phases suivantes ; aucune « Début de <phase 1> » ; une phase sans nom s'appelle « Phase N ».

### Fichiers modifiés
- Code : `src/domain/planning/occurrenceExecutions.ts`, `src/domain/planning/routineMilestones.ts`, `src/domain/programs/programMilestones.ts`, `src/features/planning/PlanningScreen.tsx`, `src/features/planning/PlanningService.ts`, `src/features/planning/JournalScreen.tsx`, `src/features/planning/routineOpeningRelay.ts`, `src/features/programs/ProgramService.ts`, `src/features/programs/ProgramSheetScreen.tsx`, `src/features/programs/ProgramStructureCard.tsx`, `src/features/programs/milestoneLabel.ts`, `src/infrastructure/database/migrations/migration065.ts`, `src/infrastructure/database/migrateDatabase.ts`, `src/infrastructure/database/constants.ts`, `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts`.
- Tests : voir ci-dessus. Documentation : `spec-d703.md` (classes et documents), ce rapport.

## Complément du 17/12/2026 (suite) — correction D-706 : séance réalisée, suppression depuis la synthèse ; rattrapage après la fin

- **Demande (Hermann, verbatim)** : « Correction D-706 : une "séance réalisée" est toute séance exécutée et enregistrée, complète, partielle ou interrompue. Sa date est celle où elle a été lancée. Une séance partielle ou interrompue verrouille donc aussi le début. Si une séance est supprimée depuis l'écran de synthèse d'exécution : c'était la seule séance de la routine : le début redevient modifiable ; sinon : la date du message « La routine a commencé le … » devient celle de la première séance restante. Ne modifie aucune autre règle. Ajoute ces deux cas aux tests. » Puis : « Rattrapage après la fin : laisse la barre s'étirer jusqu'à la séance réalisée, c'est la réalisation qui fait foi. La fin réglée de la routine ne change pas. Ne modifie rien d'autre. »
- **Départ** : `programmes/lot-5-paliers-20261214` à `2f7b9b035`.
- **Modifications** : `firstRealizedDates` retient toute Exécution enregistrée (complétée, partielle, interrompue) ; seule une Exécution en cours (sans statut) est exclue. `migration065` étendue de la même façon, rejouée en version 66 pour les bases déjà en 65 (idempotente) ; `DATABASE_VERSION` 66.
- **Suppression depuis la synthèse** : aucun code ajouté. « Supprimer » (D-683, `discard`) retire le lien entre l'Exécution et l'occurrence ; la date de première séance est recalculée à chaque ouverture de la planification. Seule séance supprimée → début modifiable ; sinon → date de la première séance restante. Le début enregistré, déjà ramené, n'est pas avancé (non demandé).
- **Rattrapage après la fin** : comportement déjà en place (la barre s'étend jusqu'à la séance, la fin réglée ne change pas) ; décision consignée, code inchangé.
- **Synchronisation** : classe B (deux décisions recopiées dans `spec-d703.md`, interprétation « Exécution complétée » marquée remplacée). Registre chapitre 07 sur la branche docs : à compléter lors de la reprise documentaire (signalé, non appliqué).
- **Tests** : nouveaux — `routineStart.deletion.d706.test.ts` (base SQLite réelle : partielle et interrompue verrouillent ; seule séance supprimée → début modifiable ; première supprimée → date de la suivante) ; `migration065.routineStart.test.ts` (partielle ramenée depuis 64 ; interrompue ramenée depuis 65 par la 66) ; `routineStart.d706.test.ts` (statuts). Numéro de version 65 → 66 dans 47 fichiers (assertions de version seules).
- **À vérifier sur iPhone** :
  1. Routine sans séance : lance une séance de la routine, arrête-la en cours d'exercice (Interrompue), enregistre. Ouvre la routine en planification. Attendu : date de début grise, « La routine a commencé le <jour de la séance> ».
  2. Sur la synthèse de cette séance (seule de la routine), touche « Supprimer ». Rouvre la routine en planification. Attendu : la date de début se touche de nouveau, plus de message.
  3. Routine déjà commencée un jour précédent (message affiché) : lance une nouvelle séance aujourd'hui, termine-la, puis touche « Supprimer » sur sa synthèse. Rouvre la routine. Attendu : « La routine a commencé le <jour de la séance restante> », inchangé.
  - Limite : « Supprimer » n'existe que sur la synthèse affichée en fin de séance ; supprimer la plus ancienne séance quand une plus récente existe ne se reproduit pas sur iPhone. Ce cas est couvert par le test sur base réelle.
- **Tests exécutés** : 52 suites ciblées (fichiers touchés, planification, Journal, modale du programme, migrations) — 403/403 ; `tsc` : une erreur de typage dans le nouveau test (dépendances du service), corrigée, puis `tsc` propre et le test relancé (3/3) ; `eslint` propre.
- **Fichiers modifiés** : `src/domain/planning/occurrenceExecutions.ts`, `src/infrastructure/database/migrations/migration065.ts`, `src/infrastructure/database/migrateDatabase.ts`, `src/infrastructure/database/constants.ts` ; tests ci-dessus ; `spec-d703.md` ; ce rapport.

## Complément du 17/12/2026 — nettoyage du cahier de recette

- **Demande (Hermann)** : « le test 129 est maintenant sans objet, il faut nettoyer le cahier de test de ceux qui ne sont plus pertinents ».
- **Fait** : cahier « Recette Programmes lot 2 » mis à jour (version 1797537455-b385) ; 10 points retirés par la liste `RETIRES` déjà utilisée le 16/12. Leurs verdicts restent enregistrés.
  - 129 `barre-seance-realisee` : scénario impossible depuis D-706.
  - 56 `l5-feuille` : « actif » au-dessus du tableau, « Passer au palier suivant » — remplacés par l'astérisque (70) et « Paliers déclenchés » (78).
  - 61 `l5-enregistrer` : « Palier 1 sur 3 », « actif » sur fond lavande — remplacés (70, constat f).
  - 59 `l5-regle`, 72 `l5-debut-phase`, 107 `constat-d-paliers-declenches` : libellés « À la transition / En début de phase », feuille d'actions — remplacés par le menu iOS et « Par phase » (D-705).
  - 69 `l5-passage` : durée au clavier et phase non modifiable — remplacées par la roue (nombre, jours | sem.) et les paliers « Par phase » (133).
  - 76 `d698-repos` : « Premier / Dernier repos », récurrence Personnalisée — remplacés par la modale des repos (ligne Date, 114-125).
  - 83 `d701-vocabulaire` : « Début de semaine | Personnalisé | Fin de semaine » — remplacé par les quatre options (119).
  - 86 `d702-repos-unique` : « Une fois » dans la roulette — remplacé par le segment « Une fois » (119).
- **Gardés** : les points de mise à jour de base déjà jugés (règle du 16/12), et ceux dont seul un libellé a changé sans contredire la règle testée.
- **Tests** : aucun test applicable (cahier seulement). Aucun fichier applicatif modifié.

## Complément du 17/12/2026 — corrections en attente appliquées (accord de Hermann : « oui »)

- **Départ** : `32b7f3edd`.
- **1. Palier projeté du créneau (classe B)** : le déplié de l'Agenda d'un créneau du jour ou à venir non commencé montre les valeurs de son palier projeté ; un créneau du jour ou à venir lancé applique ce palier (écran « Avant la séance », exécution). Rattrapage : palier actif (Q5-2 A, inchangé) ; créneau commencé : palier figé. Q5-2 A remplacée pour les créneaux du jour et à venir ; annotation du plan détaillé (branche docs) signalée, non appliquée.
- **2. Routine à une échéance avant l'enregistrement du programme (classe A, D-698)** : la planification ouverte depuis la modale part de la routine recalculée ; les créneaux à venir de la frise suivent la routine affichée.
- **3. Point 126 (dernier repos avant le premier)** : non corrigé. Avec les valeurs de la note (premier repos le 17/01, fin de semaine, dernier repos le 23/01), le domaine accepte la date : un repos tombe le 23/01 (week-end des 23 et 24), donc aucun message n'est attendu. Le défaut « date non reportée dans la ligne » n'est pas reproduit par lecture ; question posée à Hermann.
- **Cahier** : point 84 réécrit (v2), points 62 et 68 en v2, point 141 ajouté, bandeau en version 66.
- **Tests** : nouveaux — `routineLevels.persistence.test.ts` (créneau à venir lancé en avance : palier projeté ; valeurs projetées par créneau et par séance) ; `ProgramScreens.test.tsx` (toucher la routine avant l'enregistrement : planification avec les dates recalculées). Exécutés : 8 suites ciblées (importeurs de `RoutineLevelService`, `CalendarWeekScreen`, `ProgramSheetScreen`, `levelApplication`) — 200 passés, 1 suite de mesure ignorée comme d'habitude ; `tsc` et `eslint` propres. Non couvert par un test automatique : rendu du déplié de l'Agenda et marques de la frise (vérification iPhone).
- **À vérifier sur iPhone** : points 62 (v2), 68 (v2), 141 du cahier.
- **Fichiers** : `src/features/programs/RoutineLevelService.ts`, `src/domain/planning/levelApplication.ts`, `src/features/planning/CalendarWeekScreen.tsx`, `src/features/programs/ProgramSheetScreen.tsx`, tests ci-dessus, `spec-d703.md`, ce rapport.

## Complément du 17/12/2026 (soir) — autres remarques a) à d) du cahier

- **Départ** : `ca6f2a100`. Demande : « corrige les 4 points a) b) c) et d) de Autres remarques du cahier de recettes ».
- **a)** Paliers modifiés depuis programme > routine > paliers : instantané des paliers (tables 061) à l'ouverture de la modale, comparaison au retour ; « Enregistrer » actif ; la croix demande confirmation et rétablit l'instantané (`snapshot` / `restore`, dépôt SQLite, transaction des paliers).
- **b)** Carte de l'écran Routines : « 1er palier sur N », « 2e palier sur N », « 2nd palier sur 2 » à droite de la ligne 3, suffixe en exposant ; rien sans palier. Retrait de la ligne « Palier N sur M » du déployé **non fait** : elle porte « Passer au palier suivant », seul accès au passage manuel → question à Hermann.
- **c)** Catalogue des séances de la planification : la photo ouvre la séance en consultation seule (Composition, modale, `consult=1`) au lieu de la fiche du Mouvement.
- **d)** Vue Plan au jour : le « + » de la dernière phase suit le bord droit de sa carte au défilement (n'est plus retenu au bord de la vue). Cause : la dernière phase utilisait la règle « collé au bord de la vue » des autres phases.
- **Classe** : B pour les quatre ; interprétations signalées dans `spec-d703.md` (libellés de la confirmation, titre de la consultation).
- **Tests ajoutés** : instantané puis retour des paliers (base réelle) ; écran du programme (Enregistrer actif, confirmation de la croix, paliers rétablis) ; carte (suffixes er/e/nd, rien sans palier) ; consultation d'une séance active (fournisseur du brouillon) ; photo du catalogue de planification ; « + » de la dernière phase au début du défilement.
- **À vérifier sur iPhone** : a) parcours programme > routine > paliers puis croix ; b) rendu de l'exposant ; c) ouverture de la modale de consultation par-dessus la feuille du catalogue ; d) défilement de la frise avec la dernière phase sélectionnée.
- **Tests exécutés** : 18 suites ciblées (écrans et services touchés, route de la Composition, fournisseur du brouillon) — 714 passés ; 2 échecs dans `CompositionScreen.test.tsx` (D-511, « modale plein écran … Démarrer ») **préexistants** : identiques sur l'arbre sans ces modifications (`git stash`). `compositionCreateEntry` corrigé (4/4). `tsc` propre ; `eslint` sans erreur sur les fichiers touchés, hors erreurs préexistantes de `CompositionScreen.tsx` (lignes non modifiées).
