# Lot 6 — Répétition et jours par palier (D-713) — 21/12/2026

Source : registre ch. 07, D-713, et DSF-PROGRAMMES « Complément — répétition et jours par palier (21/12/2026) », branche
`docs/programmes-paliers-reconciliation-20261210` @ `93a12b618`. Liées : D-707, D-708, D-709, D-710, D-711. Figma : PROG 14
(13973:25338), PROG 14c (15491:28371). Base : `programmes/lot-5-paliers-20261214` @ `4243c54ba` ; branche
`programmes/lot-6-repetition-jours-20261221`.

## Inventaire

### PRESERVE
- Fenêtre Paliers : modale, en-tête, croix, coche (grisée sans paramètre suivi, D-712), « + Paramètre », paramètres d'exécution et
  leur saisie (champ KODJO, Précédent / Suivant), « + Ajouter un palier », actions de colonne, défilement des paliers et triangles.
- Modes de déclenchement (D-708, D-709), passage manuel (D-710), semaines allégées (D-711), rattrapage (D-707).
- Heure de la routine commune ; accès à la fenêtre Paliers depuis la planification.
- Routine sans paliers, ou paliers sans valeur propre de planification : créneaux identiques à aujourd'hui (aucune ligne de
  planification enregistrée → génération inchangée).

### CHANGE
1. Section « Planification » (Répétition, Jours) en tête du tableau ; Réf. = planification de la routine ; palier sans valeur propre
   = Réf. ; grisé et flèches selon les règles du tableau.
2. Répétition : champ clavier KODJO (pavé numérique) + bouton d'unité existant de la barre (`unitMenu`, modèle Distance) — jours,
   semaines ; « Toutes les N jours / semaines » (libellés de la synthèse de planification) ; case « 1 sem. », « 10 j ».
3. Jours : case encadrée ; pastilles L M M J V S D de la planification sous le tableau (composant extrait de la planification,
   rendu identique) ; « — » quand la répétition est en jours (D-520).
4. Écriture des jours : lettres collées (Ma, Me) → plages « L-MeV » → « N j » ; « Tous ».
5. Mise en page PROG 14 : filet sous le tableau ; cadre « Paliers déclenchés » + « Déclenchement » (déjà séparé) ; légende ;
   « + Ajouter un palier ». Aucune ligne « Séances / sem. » n'existe dans la fenêtre (rien à retirer).
6. Créneaux : planification datée de la routine (`routine_level_schedules`), recalculée aux points d'écriture des paliers
   (enregistrement de la matrice, création d'office, consolidation des passages — départ de séance, passage manuel, programme —,
   fin de séance). Temps passé et Par phase : créneaux de chaque palier posés d'avance ; N séances et Manuel : palier actif, recalcul
   au passage. Une modification ne vaut qu'à partir d'aujourd'hui ; les créneaux passés et les séances réalisées ne changent pas.
7. Paliers franchis : cases figées, grisées (D-709) ; palier actif modifiable, à partir d'aujourd'hui.
8. Cycles avec allègement : mêmes lignes, Par phase ; rappel des semaines allégées inchangé.

### FORBIDDEN
Accès direct depuis la carte de la routine ; tiroir ; remplacement d'un composant ou d'une primitive ; règle non citée ; grille de
séances, remplacement de routine ou heure par palier.

## Choix techniques (classe D)
- `RoutineLevel.repetition` (`{ unit, every }`) et `RoutineLevel.weekdays`, facultatifs (absents = Réf.) ; colonnes
  `routine_levels.repetition_json`, `weekdays_json` ; table `routine_level_schedules` (une ligne par routine, liste datée
  `[{ from, unit?, every?, weekdays? }]`, champs absents = Réf.) ; migration 073. Le dépôt des routines lit la liste ; la génération
  des créneaux l'applique par tranche de dates (avant la première date : planification de la routine, inchangée).
- Tranche dont la planification effective égale celle de la routine : ancrage de la routine (cadence conservée) ; sinon ancrage au
  début de la tranche.
- Palier passé en semaines sans jours propres alors que Réf. est en jours : jour de la semaine du début de la routine.
- Valeurs : semaines 1 à 12, jours 1 à 31 (bornes de la planification).

## À CLARIFIER (sans blocage)
1. Flèches ▲ / ▼ de la planification : interprétation — Jours : plus de jours = ▲ (Figma : « 4 j ▲ » après LMeV) ; Répétition :
   période plus courte = ▲ ; égalité : aucune marque.
2. Routine sans répétition (créneau unique) : section affichée, Réf. et paliers « — », non modifiables.
3. Modifier la planification de la routine (Réf.) change les paliers qui la reprennent, avec la règle actuelle de modification d'une
   routine (créneaux non commencés régénérés) — aucune règle nouvelle.
4. Toucher de nouveau la case Jours encadrée referme les pastilles (interprétation : D-713 dit seulement « toucher une autre case
   change de palier »).
5. Répétition et jours modifiés : reportés aux paliers suivants non passés, comme les valeurs (recette du 14/12/2026 : « toutes les
   valeurs à sa droite changent »).

## Réalisation (21/12/2026)
- Domaine : `levelPlanning.ts` (écriture des jours, héritage de Réf., flèches, fusion de la planification datée) ; `occurrences.ts`
  (créneaux par tranche) ; `insertLevel` copie répétition et jours ; `setLevelPlanning` (brouillon, report à droite, passé figé).
- Persistance : migration 073 ; `SqliteRoutineLevelRepository` (colonnes, `schedule` / `setSchedule`, instantané) ;
  `SqliteRoutineRepository` (liste datée lue avec la routine).
- Service : `refreshScheduleIn` — palier en vigueur à partir d'aujourd'hui ; passages « Après un temps passé » et « Au début de chaque
  phase » posés d'avance ; appelé à la consolidation (fin de séance : passage « Après N séances »), à l'enregistrement des paliers, au
  passage manuel (D-710) et à l'enregistrement du programme. Tranches passées conservées.
- Fenêtre Paliers : section « Planification » (Répétition, Jours) en tête du tableau ; Répétition au champ clavier KODJO (number-pad)
  avec le bouton d'unité de la barre (« jours | semaines », modèle Distance) ; Jours : case encadrée en fondu, pastilles de la
  planification (`WeekdayPills`, extraites de `PlanningScreen` sans changement) sous le tableau, après un filet, dans le tiroir
  existant (`PeriodDrawer`) ; « — » en répétition en jours et pour une routine sans répétition.
- « Séances / sem. » : aucune ligne de ce nom dans la fenêtre Paliers (rien à retirer).
- Cycles avec allègement : mêmes lignes (fenêtre commune), Par phase et rappel inchangés.

## Synchronisation
Classe A pour chaque comportement (règles écrites : D-713 et complément DSF du 21/12 ; D-709 pour le grisé ; D-520 pour Jours en
jours) ; points À CLARIFIER ci-dessus non promus en règle ; choix techniques classe D. Aucun document modifié.

## Corrections de recette du 21/12/2026 (Figma PROG 14, 14b, 14c)

Demande de Hermann (verbatim, point 4) : « Les paramètres de Planification (Répétition, Grille des séances) sont proposés dans
« + Paramètre » (Paramètres suivis, PROG 14b), comme les autres paramètres. La section « Planification » du tableau Paliers n'est
affichée que si au moins un de ces paramètres est suivi, et seules les lignes suivies apparaissent. Elle n'est plus systématique. »

1. Titre « Planification » : taille 15, comme le nom d'un élément (graisse 600, couleur du texte inchangées) — classe A (Figma).
2. Ligne de titre « Planification » : sans le fond de la colonne Réf. (fond conservé sur les autres lignes) — classe A (Figma).
3. Circuit et cycle : aucun gabarit photo devant le nom, sans vide à gauche, dans le tableau et dans « Paramètres suivis » — classe A.
4. Paramètres de Planification suivis — classe B :
   - « Paramètres suivis » : section « Planification » en tête, carte « Répétition » et « Grille des séances » (PROG 14b), coche bleue ;
   - tableau : section affichée seulement si l'un des deux est suivi ; lignes suivies seulement ; Répétition retirée de l'ordre des
     champs du clavier quand elle n'est pas suivie ; pastilles des jours refermées quand Jours n'est plus suivi.
   - Choix techniques (classe D) : enregistrés dans `routine_tracked_parameters` comme paramètres sans séance (séance vide, élément
     `PLANNING`, clés `REPETITION` / `WEEKDAYS`), filtrés au chargement — aucune migration ; une matrice qui ne les donne pas (création
     d'office des cycles, phases renumérotées) les laisse inchangés. Paliers saisis avant ce choix : une valeur propre d'un palier non
     franchi garde la ligne affichée.
   - Documentation : registre ch. 07 (D-713, complément daté et annotation de la section), DSF-PROGRAMMES (complément D-713) et
     contrats d'écran ch. 13 (PROG 14b) — sources sur `docs/programmes-paliers-reconciliation-20261210` @ `93a12b618`, absente de la
     branche : correction **préparée, non appliquée** dans `integration-documentaire-planification-suivie.patch` (`git apply --check`
     sur un index temporaire : OK).

5. Ligne du choix des jours — classe B. Demande de Hermann (verbatim) : « Faire apparaître / disparaître la ligne du choix des jours
   juste au dessous de la ligne Jours ». [Remplace « pastilles … sous le tableau » (points 3 et 5 du lot, D-713).]
   - La ligne s'ouvre dans le tableau, sous la ligne Jours, sur toute sa largeur, et repousse les lignes suivantes ; elle se referme de
     même. Mouvement inchangé (durées et courbe du tiroir qu'elle remplace, `PeriodDrawer`).
   - Choix technique (classe D) : un même avancement anime la ligne, un intervalle sous la case Jours de chaque colonne et le
     décalage des lignes d'éléments.
   - Documentation : registre ch. 07 (D-713, « Jours ») et DSF-PROGRAMMES (complément D-713) annotés dans le même patch préparé,
     non appliqué (`git apply --check` : OK).

## Correction hors lot du 21/12/2026 — plantage de la roulette du Début

Constat de Hermann (verbatim) : « Nouveau programme > programme libre, hebdomadaire : lorsqu'on fait défiler les dates, l'application
plante » ; « Ça plante sans arriver au bout » ; « L'écran se ferme » (vidéo : fermeture de l'appli, puis « the development build crashed »).
- [Première correction (6ab9e9c2a, libellés de la roue mémorisés) — retirée : plantage reproduit par Hermann (« Ça a planté de nouveau
  sur le programme libre, même roulette »).]
- Cause démontrée par les rapports de plantage iOS (22/12/2026, 00:46 et 00:47) : assertion de `UICalendarView`
  (`_updateCollectionViewContentInsets`) dans `UIDatePicker setMinimumDate`. Le calendrier de la Fin, replié mais monté, recevait comme
  borne basse le Début, qui change à chaque cran de la roulette.
- Classe D (technique) : la borne basse des calendriers de Fin (programme libre, Objectif date) n'est posée que tiroir de Fin ouvert.
  Règle inchangée : la Fin ne se choisit pas avant le Début. Aucune documentation touchée.

### À CLARIFIER (recette du 21/12/2026)
6. Libellés : « Grille des séances » dans « Paramètres suivis » (PROG 14b), « Jours » dans le tableau (PROG 14) — même paramètre.
7. Paramètre de Planification décoché : comme un paramètre retiré (Q5-5), il quitte les paliers — valeurs propres des paliers non
   franchis effacées, Réf. s'applique ; paliers franchis inchangés.
8. Seule la Planification suivie (aucun paramètre d'élément) : enregistrement possible (elle compte comme paramètre suivi pour le
   constat a du 19/12/2026).
9. Routine sans répétition : Répétition et Grille des séances restent proposées (PROG 14b) ; les lignes suivies affichent « — ».

[Remplacé le 25/12/2026 (recette, H et I) : liste des unités de la Répétition sans cadre « Distance » ni libellé, deux cadres de même largeur centrés ; cocher « Répétition » coche aussi « Grille des séances ». Voir `_bmad-output/recette-2512-paliers/spec-recette-2512-paliers.md`.]
