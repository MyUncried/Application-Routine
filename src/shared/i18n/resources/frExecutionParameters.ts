/**
 * J1 « Gestion des langues » (23/11/2026) : section `executionParameters` sortie à l'identique de
 * `src/shared/i18n/index.ts`, pour avoir un fichier par langue.
 */
/**
 * PRE-3 (#340) — libellés des surfaces Paramètres d'exécution, médias et
 * cartes. Regroupés ici, à côté du catalogue `fr` (fichier de ressources
 * hors du périmètre d'écriture PRE-3) ; textes repris des écrans Figma de
 * référence (`docs/preparation/PRE-3/figma/ecrans`). Aucun nouveau moteur de
 * traduction : français MVP uniquement.
 */
export const executionParameters = {
  card: {
    title: "Paramètres d’exécution",
    // PRE-4 story 4.2 (Q23, AC14) : `chooseMode` (« Choisir un mode ») est retiré
    // avec le bouton de Mode à droite du titre de la Carte.
    // E-21 (décision de Hermann du 2026-10-18) : l'invite H22 de la Carte vide est retirée.
    // PRE-5 story 3.1 : `descriptionPlaceholder` retiré avec le champ libre de la Description
    // (invites des étapes : `screens.exercise.instruction`).
    // Recette 3 (N-05) : action ↑ du champ Description.
    descriptionSubmitAccessibilityLabel: "Valider la description",
    openAccessibilityLabel: "Modifier les paramètres d’exécution",
    // Recette iPhone du 30/10/2026 (Hermann : « Il faut enlever le point après "compléter" »).
    incomplete: "Paramètres à compléter",
    // Complément du 5 novembre 2026 (§10) : fiche de l’Exercice ouverte par sa photo dans la Composition (Figma `11580:21528`).
    inThisSession: "Dans cette séance",
    exerciseSheetTitle: "Fiche de l’exercice",
    recoveryBeforeNext: "Récupération de {duration} avant l’exercice suivant.",
    noRecoveryBeforeNext: "Aucune récupération avant l’exercice suivant.",
    // PRE-9, recette iPhone n° 2 du 31/10/2026 (constat e, Hermann : « avec le texte « Paramètre à
    // vérifier » à la place de « Paramètre à compléter » ») : texte exact de Hermann (singulier) ;
    // « Paramètres à compléter » prime.
    toVerify: "Paramètre à vérifier",
    // PRE-5 story 3.2 (R-14, FR-36) : `countdown` et `end` retirés avec les lignes
    // Compte à rebours / Fin de la Carte (la Feuille garde les siennes : `sheet`).
  },
  sheet: {
    title: "Paramètres d’exécution",
    cancelAccessibilityLabel: "Annuler les paramètres",
    // D-606 (Hermann, 25/11/2026 ; Figma « Exercice libre — Modale de type format » `13242:26255`) : modale d’un exercice libre de type format.
    freeTitle: "Exercice libre",
    freeTagline: "Réglez librement chaque paramètre de l’exercice.",
    freeSection: "Paramètres d’exécution",
    // D-608 (D-573 point 5, Figma « Exercice libre — Modale de type format » `13269:26160`) : ligne « Mouvement » du cadre du mouvement.
    freeMovement: "Mouvement",
    // D-608 (D-573 point 5, 26/11/2026) : page « Exercice libre » de la création — lien « Changer » et Retour vers le choix du mouvement ;
    // écran « Exercice libre — Choix du mouvement » (Figma `13259:25991`).
    freeChange: "Changer",
    freeChangeAccessibilityLabel: "Changer de mouvement",
    freeBackAccessibilityLabel: "Retour au choix du mouvement",
    freeChooseCloseAccessibilityLabel: "Fermer l’exercice libre",
    freeChooseValidateAccessibilityLabel: "Valider le mouvement choisi",
    // Recette iPhone du 27/11/2026 (matin), Hermann : bouton d'action en bas du catalogue de l'exercice libre.
    freeChooseAdd: "Ajouter ce mouvement",
    // Recette du 11/12/2026 (sélection multiple) : plusieurs mouvements choisis, tous posés ensemble.
    freeChooseAddMany: "Ajouter ces {count} mouvements",
    validateAccessibilityLabel: "Valider les paramètres",
    // PRE-5 story 2.4 (PR-01, FR-44) : ligne « Mode » du cadre Exécution, segmenté en ligne.
    mode: "Mode",
    // PRE-4 (story 1.1, AC22, FR-05-01) : deux Modes seulement ; « à l’échec »
    // désigne une Cible, jamais un Mode (FR-05-04) : voir `failureTarget`.
    modes: { DURATION: "Durée", REPETITIONS: "Répétitions", DISTANCE: "Distance" },
    // Lot 1 Distance / GPS (D-658, D-659 ; Figma « Exercice libre déplié — Distance, mesure GPS », « … Durée, mesure du résultat »).
    distance: {
      gpsOnNotice: "GPS activé : distance mesurée par le téléphone",
      gpsOffNotice: "GPS désactivé : distance saisie en fin de série",
      gpsOnSpoken: "Mesure GPS activée",
      gpsOffSpoken: "Mesure GPS désactivée, saisie en fin de série",
      gpsToggleSpoken: "Mesure GPS : {state}. Toucher pour basculer",
      on: "activée",
      off: "désactivée",
      goal: "Distance",
      unitSpoken: "Unité : {unit}. Toucher pour changer d’unité, appui long pour changer de système",
      // Recette iPhone du 08/12/2026 (Hermann : « Système métrique ou Système impérial »).
      systems: { METRIC: "Système métrique", IMPERIAL: "Système impérial" },
      // Recette iPhone du 07/12/2026 (Hermann : « Remplacer "Mesure du résultat" par "Résultat mesuré" ») ; D-666 (3). [« Mesure du résultat » — remplacé.]
      // Hermann, 14/12/2026 : « Change le titre "Résultat mesuré" par "Autre résultat mesuré" pour tous les paramètres de mouvement,
      // exercice libre et formats ». [« Résultat mesuré » — remplacé.]
      resultMeasure: "Autre résultat mesuré",
      // Recette iPhone du 07/12/2026 (Hermann : « Remplacer "Aucune" par "Aucun" », avec « Résultat mesuré »). [« Aucune » — remplacé.]
      resultMeasures: { NONE: "Aucun", REPETITIONS: "Nombre de répétitions", DISTANCE: "Distance parcourue" },
    },
    unset: "—",
    // PRE-4 story 3.8 (AC2, AC4, FR-22-08, H23) : annonce VoiceOver d’une valeur affichée
    // « — » (Mode, Changement de côté, Cible non renseignés) : jamais lue « tiret ».
    unsetSpoken: "aucune valeur",
    series: "Séries",
    seriesSingular: "série",
    seriesPlural: "séries",
    // Recette iPhone du 26/11/2026 (après-midi, Hermann) : modale du Renforcement — ligne « Nombre de séries » (cadre 2).
    seriesCountRow: "Nombre de séries",
    // Recette du 12/12/2026 (autres remarques, a) : For time, buy-in ou buy-out à plusieurs mouvements (D-681 (14)).
    roundCountRow: "Nombre de tours",
    // D-632 (Hermann, 04/12/2026 ; Figma « Format Progression déplié, mouvement déployé — séries identiques » 13844:25132) : ligne
    // unique du tableau des séries identiques de la Progression.
    eachSeries: "Chaque série",
    // PRE-5 story 2.4 (PR-01, FR-26, FR-27, FR-44) : ligne « Type de série » (Variables à
    // gauche avec son chevron, Identiques à droite) et ligne « Condition d’arrêt » (À l’échec
    // à gauche, À l’objectif à droite ; résultat dérivé mixte en variables, FR-20). Le Régime
    // de PRE-4 (champ, panneau et sous-titres) est retiré. Recette du 20/10 (RC-15) : plus de
    // ligne « Nombre de séries » ; le nombre est porté par l’option sélectionnée du Type de
    // série (« 3 séries identiques », « 3 séries variables », accord au singulier à N = 1), le
    // stepper révélé garde son nom accessible `series` et sa valeur « 3 séries ».
    // Recette du 20/10 (RC-17, décision de Hermann, Figma `9436:18101`) : la ligne s’intitule
    // « Séries » (au lieu de « Type de série ») ; même texte pour le nom accessible du segmenté.
    seriesType: "Séries",
    // Hermann, 11/12/2026 (For time) : ligne comptée en tours — en boucle, ou buy-in / buy-out à plusieurs mouvements.
    seriesTypeRounds: "Tours",
    seriesCountUniform: "{n} séries identiques",
    seriesCountUniformSingular: "{n} série identique",
    seriesCountVariable: "{n} séries variables",
    seriesCountVariableSingular: "{n} série variable",
    // Formats — saisie par la modale (16/11/2026, Hermann : exercice en boucle, « tours identiques / variables » au lieu de
    // « séries identiques / variables ») : mêmes options, comptées en tours.
    roundCountUniform: "{n} tours identiques",
    roundCountUniformSingular: "{n} tour identique",
    roundCountVariable: "{n} tours variables",
    roundCountVariableSingular: "{n} tour variable",
    seriesTypes: { VARIABLE: "Variables", UNIFORM: "Identiques" },
    stopCondition: "Condition d’arrêt",
    // D-447 (PRE-7 story B.2) : « À l’objectif » et « À l’objectif et à l’échec » remplacent
    // « À la cible… » dans tous les états ; identifiants `TARGET` et `MIXED` inchangés.
    stopConditions: { FAILURE: "À l’échec", TARGET: "À l’objectif", MIXED: "À l’objectif et à l’échec" },
    showTable: "Afficher le tableau des séries",
    hideTable: "Masquer le tableau des séries",
    // PRE-4 story 3.3 (AC8) : action accessible qui range un champ ± ouvert.
    closeField: "Fermer",
    durationTarget: "Durée d’une série",
    // PRE-9 (ordre de Hermann du 01/11/2026, point 4 ; CE-UI-10, D-413) : en séries identiques,
    // mode Durée, la ligne de la cible commune de la Feuille s’intitule « Objectif de durée »
    // (remplace « Durée d’une série » dans la Feuille ; `durationTarget` reste celui de l’étape
    // de complétion, hors périmètre). « Durée de l’exercice » et les en-têtes du tableau des
    // séries variables (`columns`) sont inchangés.
    durationGoal: "Objectif de durée",
    // PRE-4 story 3.5 (H14, décision de Claude du 2026-10-17, révisable par Hermann) :
    // ligne de la Cible commune, symétrique de « Durée d’une série ». Seule la Feuille
    // l’emploie ; l’en-tête de colonne du tableau reste `columns.REPETITIONS`.
    repetitionsTarget: "Nombre de répétitions",
    // D-607 / D-608 (Hermann, 25-26/11/2026) : AMRAP à l’échec — ligne grisée, valeur « — ».
    repetitionsPerRound: "Nombre de répétitions par tour",
    // D-607 / D-608 : Tabata, 30/30, HIIT — objectif de répétitions facultatif.
    repetitionsGoal: "Objectif de répétitions",
    durationPerRound: "Durée par tour",
    repetitionsUnit: "rép.",
    pause: "Pause après chaque série",
    // D-607 (D-572 point 6, Hermann, 25/11/2026) : EMOM — colonne Intervalle du tableau par série.
    columns: { DURATION: "Durée", REPETITIONS: "Répétitions", DISTANCE: "Distance", pause: "Pause", interval: "Intervalle", load: "Charge" },
    row: "Série {n}",
    // Audit Figma du 07/12/2026 (Progression 13844:24930) : en-tête de la colonne des séries.
    seriesColumn: "Série",
    // Recette iPhone du 07/12/2026 (Hermann) : exercice libre déplié — « séries variables : remplacer le titre de colonne par "#" » ;
    // « séries identiques : le titre de la colonne doit être "Nb de séries" (si tu peux raccourcir c'est ok) ».
    seriesNumberColumn: "#",
    seriesCountColumn: "Nb séries",
    rowTarget: "Série {n}, {field}",
    rowPause: "Série {n}, pause",
    rowInterval: "Série {n}, intervalle",
    // PRE-5 story 2.2 (FR-23 à FR-25, AD-26) : ligne « Charge » (Avec / Sans), cellule de
    // charge d’une ligne du tableau, et barre du clavier décimal (Précédent / Suivant /
    // « Fermer ») ; les flèches ne sont jamais lues (`…Spoken`).
    load: "Charge",
    // Nom accessible du champ de la charge commune (distinct du segmenté « Charge »).
    loadValue: "Valeur de la charge",
    loadWith: "Avec",
    loadWithout: "Sans",
    rowLoad: "Série {n}, charge",
    // D-434 (décision de Hermann du 19/10) : « À l’échec » à gauche de la barre (cellule Cible
    // d’une série) ; flèches seules quand la largeur manque, annoncées par `…Spoken`.
    keyboardBar: {
      failure: "À l’échec",
      previous: "← Précédent",
      previousArrow: "←",
      previousSpoken: "Précédent",
      next: "Suivant →",
      nextArrow: "→",
      nextSpoken: "Suivant",
      close: "Fermer",
      // Mise à jour consolidée des écrans Formats du 04/11/2026 (§4.5, §6 quater) : unité de l'objectif.
      // Figma 14479:25882 (« Cadre — Distance ») : libellé du cadre des unités de distance dans la liste des unités.
      distance: "Distance",
      repetitions: "Répétitions",
      duration: "Durée",
      unitSpoken: "Unité de l’objectif : {unit}, toucher pour changer",
      // Recette du 04/11/2026 : signe de l'incrément de charge EMOM.
      sign: "±",
      signSpoken: "Changer le signe",
    },
    moveUp: "Monter la série {n}",
    moveDown: "Descendre la série {n}",
    moveHandle: "Déplacer la série {n}",
    // PRE-4 story 3.6 (FR-12-05, AC9, AC13) : croix de retrait et message de retrait.
    removeRow: "Supprimer la série {n}",
    seriesRemoved: "Série supprimée",
    // Croix non active (un champ ou un sélecteur est ouvert) : l'appui le ferme sans retirer.
    removeRowClosesFieldHint: "Ferme d’abord le champ ouvert, sans supprimer la série",
    // PRE-5 story 2.8 (FR-4 à FR-9, FR-44, D-432, D-434) : ligne « Phases de l’exercice » en tête
    // du cadre Séries (Avec / Sans ; Avec sélectionné affiche « n phases », n ≥ 2, avec le stepper
    // existant et le chevron du tableau), tableau des phases (Libellé, Durée), libellé par défaut
    // « Phase n » (affiché pour un libellé vide, stocké au ✓) et message de retrait d’une phase.
    // PRE-7 (D-448, point 8) : libellé « Phases du mouvement » (remplace « Phases de l’exercice » de D-432).
    workPhases: "Phases du mouvement",
    workPhaseChoices: { WITH: "Avec", WITHOUT: "Sans" },
    workPhaseCount: "{n} phases",
    // Une seule phase relue des données (le modèle l’admet) : accord au singulier.
    workPhaseCountSingular: "{n} phase",
    // Nom accessible du stepper du nombre de phases (2..6).
    workPhaseCountLabel: "Nombre de phases",
    showPhases: "Afficher le tableau des phases",
    hidePhases: "Masquer le tableau des phases",
    // Recette du 20/10 (RC-16) : pendant le réglage du nombre de phases, le chevron du tableau est
    // visible mais indisponible ; l’indice est annoncé par le réglage ajustable.
    phasesTableToggleUnavailableHint: "Tableau des phases : chevron indisponible pendant le réglage",
    phaseColumns: { phase: "Phase", label: "Libellé", duration: "Durée" },
    phaseDefault: "Phase {n}",
    phaseRow: "Phase {n}",
    phaseLabel: "Phase {n}, libellé",
    phaseDuration: "Phase {n}, durée",
    phaseMoveUp: "Monter la phase {n}",
    phaseMoveDown: "Descendre la phase {n}",
    phaseMoveHandle: "Déplacer la phase {n}",
    removePhase: "Supprimer la phase {n}",
    // D-608 (D-573 point 6, Hermann, 26/11/2026) : son de chaque phase désactivable.
    phaseSound: "Son de la phase {n}",
    phaseRemoved: "Phase supprimée",
    // Décision de Hermann du 09/11/2026 (recette PRE-10, constat d) : durée de série et phases du mouvement.
    phaseCycleBelow: "La durée de la série est inférieure à la durée des phases du mouvement ({cycle}).",
    phaseCycleRoundTitle: "Arrondir la durée de la série ?",
    phaseCycleRoundMessage: "{target} n’est pas un multiple de la durée des phases du mouvement ({cycle}).",
    phaseCycleRoundMessageRow: "Série {n} : {target} n’est pas un multiple de la durée des phases du mouvement ({cycle}).",
    phaseCycleRoundTo: "Arrondir à {duration}",
    totalRoundTitle: "Arrondir la durée de l’exercice ?",
    totalRoundMessage: "{total} ne correspond pas à un nombre entier de séries.",
    removePhaseClosesFieldHint: "Ferme d’abord le champ ouvert, sans supprimer la phase",
    // PRE-5 story 2.5 (FR-15, FR-16, FR-44) : ligne « Changement de côté », segmenté « Avec | Sans »,
    // sans désignation anatomique. Les libellés anatomiques (`sideModes`, `sideModeOptions`) sont
    // retirés ; recette du 19/10 (RC-6) : le chevron de repli d’Avec aussi (`showSideSettings`,
    // `hideSideSettings`).
    sideMode: "Changement de côté",
    // PRE-9 (ordre de Hermann du 01/11/2026, point 5 ; CE-UI-10 §7) : la ligne visible du
    // Changement de côté s’intitule « De chaque côté », sur une ligne (même texte pour le nom
    // accessible du segmenté, comme « Séries », RC-17). Le concept reste Changement de côté.
    sideModeRow: "De chaque côté",
    // Audit Figma du 07/12/2026 (exercice libre déplié 13531:24738 / 13543:24368 / 13574:24318 ; D-627) : groupe repliable de l'exercice libre déplié.
    // Recette iPhone du 10/12/2026 (Hermann : « Quand l'exercice est bilatéral et avec une cadence de 10", le texte rogne sur le titre
    // "Paramètres avancés" : Remplacer "Paramètres avancés" par "Autres paramètres" ; Remplacer le texte "De chaque côté" par "Chaque
    // côté" »). [« Paramètres avancés » — remplacé.]
    advancedParameters: "Autres paramètres",
    // Résumé du groupe replié (« Chaque côté · cadence 10″ »). [« De chaque côté » — remplacé le 10/12/2026 ; ligne inchangée.]
    advancedSummarySides: "Chaque côté",
    addSeries: "+ Ajouter une série",
    // Exercice libre, présentation du tiroir (prompt du 23/12/2026 ; Figma 15249:27521 et 15271:27562).
    freeDrawer: {
      sidesNo: "Non",
      sidesYes: "Oui",
      sideOrders: { BY_SIDE: "Par côté", BY_SERIES: "Alterné" },
      sidesTitle: "Exécution des deux côtés ?",
      // Hermann, 23/12/2026 : « Peux-tu faire un petit symbole pour personnaliser les séries, qui soit l'inverse de celui du regroupement des séries ? Une flèche qui part dans trois directions différentes. Imposer à la place du plus de personnaliser chaque série. » [« + » en tête du texte — remplacé.]
      customizeSeries: "Personnaliser chaque série",
      groupSeries: "Regrouper les séries",
      // Hermann, 23/12/2026 : « Écrire "Pause entre les séries" à la place de Pause » (cadre du tiroir de l'exercice libre).
      seriesPause: "Pause entre les séries",
      // Hermann, 24/12/2026 (correction du For time, paramètres des mouvements) : « remplacer "Pause entre les séries" par "Pause (séries)" » — cadre Pause du mouvement d'un For time.
      seriesPauseShort: "Pause (séries)",
      // Spec §3 et §4 (For time, Figma `15438:28331`) : valeurs des tours différentes ; au toucher, toutes à la même valeur.
      equalize: "Égaliser",
      beep: "Bip de cadence",
    },
    showAdvancedParameters: "Afficher les autres paramètres",
    hideAdvancedParameters: "Masquer les autres paramètres",
    sideModeChoices: { WITH: "Avec", WITHOUT: "Sans" },
    // PRE-5 story 2.5 (FR-17, D-431) ; recette du 19/10 (RC-6) : plus de ligne « Enchainement » ;
    // l’option Avec porte la notation et ouvre le menu des deux notations, nommé « Enchainement » ;
    // nom accessible des notations = `sideOrders`. Recette du 19/10 (RC-12) : notation D-431
    // complète rétablie (option Avec de 146), après le raccourcissement de RC-11.
    sideSequence: "Enchainement",
    // PRE-9 (ordre de Hermann du 01/11/2026, point 5 ; CE-UI-10 §8, D-431) : notations
    // « DD… → GG… » (un côté après l’autre, par défaut) et « DG → DG → … » (les deux côtés à
    // chaque série), à la taille standard des options ; D et G désignent les côtés 1 et 2, jamais
    // la droite et la gauche. Libellés accessibles : « Chaque série d’un côté, puis chaque série
    // de l’autre » et « Les deux côtés à chaque série ». [Remplacé le 01/11/2026 : notations
    // « (D1 → D2) ➜ (G1 → G2) » / « (D1 → G1) ➜ (D2 → G2) » en police réduite et libellé
    // accessible « Un côté après l’autre ».]
    sideOrders: { BY_SIDE: "Chaque série d’un côté, puis chaque série de l’autre", BY_SERIES: "Les deux côtés à chaque série" },
    sideOrderSubtitles: { BY_SIDE: "DD… → GG…", BY_SERIES: "DG → DG → …" },
    sideRecovery: "Pause entre les côtés",
    // Hermann, 10/12/2026 (For time : « Ajoute une ligne "Pause entre les séries" sous Autres paramètres »).
    // Recette du 16/12/2026 (Hermann : « Il faut donc juste changer le libellé, "Pause entre les tours", pas entre les séries, c'est une
    // demande qui avait déjà été faite ») : vocabulaire D-635 (11/12/2026, Figma `13685:1528`). [« Pause entre les séries » — remplacé.]
    seriesPause: "Pause entre les tours",
    // PRE-9 (ordre de Hermann du 01/11/2026, point 2 ; CE-UI-10 ligne 14) : bloc 6, seule ligne
    // « Récupération » (Récupération après exercice de l’Exercice de Séance).
    // Hermann, 11/12/2026 (D-634 (2), vocabulaire) : « Récupération après l’exercice », exercice libre et tous les formats. [« Récupération » — remplacé.]
    recovery: "Récupération après l’exercice",
    // PRE-9 (même ordre) : indice VoiceOver d’une valeur reprise d’un défaut du Profil, rendue sur fond
    // orange jusqu’au premier ✓ de l’Exercice (rendu choisi sans maquette).
    profileDefaultHint: "Valeur par défaut du Profil, à confirmer par ✓.",
    // PRE-5 story 2.5 (FR-30, AD-24) : ligne « Cadence » (remplace « Bip de cadence »), segmenté
    // Autre / 5 s / 2 s / 1 s / Sans ; Autre révèle le ± existant.
    cadence: "Cadence",
    // Recette du 19/10 (RC-10) : Autre / 1 s / Sans.
    // Hermann, 08/11/2026 au soir : « Partout veut bien dire partout » — « 1″ ». [« 1 s » — remplacé le 08/11/2026 au soir.]
    cadenceOptions: { OTHER: "Autre", "1": "1″", NONE: "Sans" },
    // PRE-5 story 2.5 (FR-31, AD-28) : ligne « Durée de l’exercice » (remplace « Durée totale »
    // dans la Feuille ; celle de la Phrase reste), chevron qui replie Compte à rebours et Fin.
    exerciseDuration: "Durée de l’exercice",
    exerciseDurationEditAccessibilityLabel: "Durée de l’exercice, ajuster le nombre de séries",
    showExerciseSignals: "Afficher le compte à rebours et la fin d’exercice",
    hideExerciseSignals: "Masquer le compte à rebours et la fin d’exercice",
    // PRE-4 story 3.7 (AC7, FR-14-05, AD-11) : annonces VoiceOver de la ligne Durée de l’exercice
    // en lecture seule — nature du total (≈ « estimation », ≥ « total prévisionnel
    // partiel ») et caractère non modifiable ; le symbole n'est jamais lu, ni un tiret.
    totalEstimatedSpoken: "estimation",
    totalLowerBoundSpoken: "total prévisionnel partiel",
    totalReadOnlySpoken: "non modifiable",
    // Revue de la story 3.7 : ligne affichée « — » (saisie invalide hors Cible à
    // renseigner) ; annoncée après la nature quand elle est connue, jamais par le tiret.
    totalInvalidSpoken: "montant indisponible tant qu’une valeur est invalide",
    // D-433 (décision de Hermann du 19/10) : ligne « Durée de l’exercice » toujours affichée ;
    // durée exclue par la configuration seule, et annonce de « — » (données manquantes).
    totalNotCalculable: "Non calculable",
    totalMissingSpoken: "données manquantes",
    countdown: "Compte à rebours",
    end: "Fin d’exercice",
    secondsUnit: "secondes",
    incompleteMode: "Choisissez un mode d’exécution.",
    incompleteSeries: {
      DURATION: "Série {n} : renseignez la durée.",
      REPETITIONS: "Série {n} : renseignez les répétitions.",
    },
    incompleteUniform: {
      DURATION: "Renseignez la durée d’une série.",
      REPETITIONS: "Renseignez les répétitions.",
    },
    // PRE-4 (story 1.1) : indice choisi selon la violation — Cible à renseigner
    // (« Valeur à renseigner ») ou valeur hors des valeurs admises.
    invalidHint: "Valeur à renseigner",
    invalidValueHint: "Valeur non admise",
    validateUnavailableSuffix: "indisponible tant qu’une valeur est invalide",
    // PRE-4 (story 1.1, AC22) : texte d'une Cible à l'échec, affiché en lecture
    // dans la Cible commune et dans chaque cellule du tableau.
    failureTarget: "à l’échec",
    // PRE-4 story 3.4 (FR-07-02) : option échec du Sélecteur de cible en Durée ; son
    // état est annoncé par l’état natif « sélectionné » (FR-07-08).
    durationFailureOption: "Aucune durée, à l’échec",
    // PRE-4 story 3.5 (Q14, FR-07-08) : ligne de tête de la roue en Répétitions, et
    // annonce d’un nombre de la roue avec son unité (H13) ; « rép. » reste l’affichage.
    repetitionsFailureOption: "Aucune répétition, à l’échec",
    repetitionsSpokenSingular: "{n} répétition",
    repetitionsSpokenPlural: "{n} répétitions",
    adjusted: "Durée ajustée à {duration} pour respecter un nombre entier de séries.",
    disabledSuffix: "sans effet pour une seule série",
  },
  // PRE-6 story 3.3 (AD-37, AD-44) : Feuille d’un exercice d’un Circuit de Séries — nombre de
  // séries indisponible : suffixe du nom accessible et indice (nombre et croix de retrait). Hors de
  // `sheet`, dont le lexique proscrit « Circuit » depuis PRE-4 (`PRE4-3.8/AC4`), terme repris par PRE-6.
  circuit: {
    inheritedSeriesCountSuffix: "imposé par le circuit",
    inheritedSeriesCount: "Nombre de séries imposé par le circuit",
  },
  // PRE-9 — réglages de Format dans la modale de l’Exercice (CE-FMT-04 ; mise à jour consolidée des écrans Formats
  // du 04/11/2026 §6 bis 2, §4.4).
  format: {
    title: "{format}",
    names: { AMRAP: "AMRAP", FOR_TIME: "For time", EMOM: "EMOM", DEATH_BY: "Death by" },
    role: "Rôle",
    roles: { BUY_IN: "Buy-in", TOUR: "Tour", BUY_OUT: "Buy-out" },
    incrementPerRound: "Incrément par tour",
    incrementPerInterval: "Incrément par intervalle",
    // Recette iPhone du 07/11/2026 (Figma « Death by — Modale exercice, standard » `8598:31210` et « …, dans chaque intervalle » `11373:20396` ; référence Formats §12 et §14) : valeur du champ Séries d'un Death by autonome.
    seriesUntilFailure: "Jusqu’à l’échec",
    repetitionsUnit: "rép.",
    interval: "Intervalle",
    duration: "Durée de l’exercice",
    timeCap: "Durée maximum du For time",
    noCap: "Aucune",
    noLimit: "Sans limite",
    stopCondition: "Condition d’arrêt",
    atFailure: "À l’échec",
    emomOverflow: "La durée atteint ou dépasse l’intervalle : il ne reste pas de temps pour le reste du travail ni pour le repos.",
    // Recette iPhone du 08/11/2026 au soir (Hermann) : durée de la série d'un Exercice qui atteint seule l'intervalle.
    emomSeriesOverflow: "La durée de la série dépasse la durée de l’intervalle.",
    // Correction 2 de Hermann du 14/11/2026 (For time, règle 5 ; « aucune valeur perdue en silence ») : changement de Rôle qui
    // retire des séries (tours moins nombreux, bloc de séries plus court).
    roleLossTitle: "Retirer des séries ?",
    roleLossMessageOne: "En {role}, cet exercice garde {kept} séries : la dernière valeur sera retirée.",
    roleLossMessageMany: "En {role}, cet exercice garde {kept} séries : les {count} dernières valeurs seront retirées.",
    blockLossMessageOne: "Les autres exercices du {role} passent aussi à {kept} séries : une valeur sera retirée.",
    blockLossMessageMany: "Les autres exercices du {role} passent aussi à {kept} séries : {count} valeurs seront retirées.",
    roleLossCancel: "Annuler",
    roleLossConfirm: "Continuer",
    // Recette iPhone du 26/11/2026 (soir, Hermann : « Death by : Incrément par tour d'un exercice qui a un mouvement avec des phases :
    // l'incrément doit être un multiple de la somme des phases (message d'information avec proposition inférieure, supérieure, ou
    // annuler). Ce n'est pas une obligation. ») : Annuler garde la valeur saisie.
    incrementCycleTitle: "Arrondir l’incrément ?",
    incrementCycleMessage: "L’incrément ({increment}) n’est pas un multiple de la durée des phases du mouvement ({cycle}).",
    incrementCycleRoundTo: "Arrondir à {duration}",
    incrementCycleKeep: "Annuler",
  },
  media: {
    section: "Médias",
    add: "Ajouter des photos ou vidéos",
    importing: "Importation…",
    photo: "Photo",
    video: "Vidéo",
    item: "{type} {rank} sur {total}",
    remove: "Retirer {item}",
    moveUp: "Monter {item}",
    moveDown: "Descendre {item}",
    menuRemove: "Retirer",
    menuMoveUp: "Monter",
    menuMoveDown: "Descendre",
    menuCancel: "Annuler",
    // PRE-4 story 4.5 (Q31, H23, Q51 b) : le toucher consulte ; le menu du Média s’ouvre par
    // l’appui long ou, avec VoiceOver, par les actions de la tuile. Aucune option n’est
    // listée : elles dépendent de la position (bornes exclues). « Lire la vidéo » /
    // « Agrandir le média » par analogie du ch. 13 l. 1957.
    videoHint: "Lire la vidéo. Menu du média par appui long ou par les actions",
    photoHint: "Agrandir le média. Menu du média par appui long ou par les actions",
    // PRE-7 story A2.2 (MFN-09, MFN/AC28) : contenu de geste verrouillé — consultation seule,
    // sans menu (libellés « Lire la vidéo » / « Agrandir le média » du ch. 13 l. 3467).
    videoHintLocked: "Lire la vidéo",
    photoHintLocked: "Agrandir le média",
    closeConsultation: "Fermer",
    // Story 4.5 (FR-21-58, AC6) : erreur locale de consultation, lien du Média conservé.
    unavailable: "Média indisponible.",
    retry: "Réessayer",
    retryAccessibilityLabel: "Réessayer l’import de {item}",
    errors: {
      COPY_FAILED: "Import impossible.",
      STORAGE_FULL: "Espace de stockage insuffisant.",
      INCOMPATIBLE: "Format non pris en charge.",
      ERROR: "La photothèque n’a pas pu être ouverte.",
    },
    permissionDenied: "Accès à la photothèque refusé.",
    openSettings: "Ouvrir les réglages",
    limitedAccess: "Accès limité : seuls les médias autorisés sont proposés.",
    missingFile: "Fichier introuvable",
  },
  summary: {
    variableSeries: "{n} séries variables",
    variableSeriesPerSide: "{n} séries variables par côté",
  },
  referenceSheets: {
    categoryTitle: "Catégorie de l’exercice",
    // Décision propriétaire D-8 (12/10) : confirmation explicite de la Catégorie.
    categoryConfirmAction: "Confirmer la catégorie",
    // Recette 3 (N-03, D-355) : confirmation explicite de l’Étiquette de séance.
    labelConfirmAction: "Confirmer l’étiquette",
    zoneCreateAction: "Créer une zone corporelle",
  },
} as const;
