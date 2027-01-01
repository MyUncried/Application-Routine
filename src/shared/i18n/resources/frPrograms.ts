/**
 * J1.8 « Gestion des langues » (24/11/2026) : textes des Programmes et de Profil › Confidentialité, déplacés à
 * l'identique dans le catalogue. Exposés par `strings.programs`.
 *
 * Libellés des programmes (PROG-CAT-01, 21/11/2026). Sources : spécification
 * `docs/KODJO-Programme-catalogue-creation-configuration-2026-11-20.md` et Figma `G6RY5Ebhgwb4AHIOYDwwvg` (PROG — 7, 7b, 7c, 8,
 * 13, 13b ; Profil — Confidentialité `12839:4036`). Les libellés qui ne figurent dans aucune source sont marqués
 * « [interprétation] » et sont listés dans le rapport de mission.
 */
export const programs = {
  /**
   * J1.8 (24/11/2026) : dates des programmes, assemblées jusque-là dans `programPresentation.ts` et `programPeriod.ts`.
   * Figma « PROG — 7 » : « 15 sept. », « 1er nov. » ; « PROG — 13 » : « 15 sept. 2026 » ; information de la période :
   * « 14 décembre 2026 » (noms complets, comme la planification).
   */
  dates: {
    monthsShort: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    /** Quantième du premier jour du mois (« 1er nov. »). */
    firstDay: "1er",
    dayMonth: "{day} {month}",
    dayMonthYear: "{day} {month} {year}",
    /** Période de la carte : « 15 sept. – 15 déc. ». */
    period: "{start} – {end}",
    /** « 14 h », « 8 h 30 » (Figma « PROG — 13 » : « tous les jours, 14 h »). */
    // Fonctions : horloge de 12 heures (AM / PM) choisie par `clockTime` selon le réglage de l’iPhone (Hermann, 24/11/2026).
    hour: (hours: number) => `${hours} h`,
    hourMinutes: (hours: number, minutes: string) => `${hours} h ${minutes}`,
  },

  catalogue: {
    segment: "Programmes",
    /** D-545 : ligne « Actifs N · Terminés N », filtre. */
    active: "Actifs",
    finished: "Terminés",
    filterSelectHint: "Affiche les programmes de ce statut",
    searchPlaceholder: "Rechercher",
    searchAccessibility: "Rechercher un programme",
    searchClear: "Effacer la recherche",
    filter: "Filtrer",
    sort: "Trier",
    // [create : « Créer un programme » (bouton de la zone de contexte) — retiré le 24/11/2026, UI-FAB-01 : bouton flottant.]
    /** Figma « PROG — 8 » (`12862:208`). */
    empty: "Vous verrez ici vos programmes dès que vous en aurez créé un. Un programme réunit des planifications sur une période et en suit l’exécution.",
    /** [interprétation] Aucun programme du statut choisi, ou aucun résultat de recherche. */
    noMatch: "Aucun programme.",
    loadError: "Les programmes n’ont pas pu être chargés.",
    retry: "Réessayer",
    actionError: "L’action n’a pas pu être effectuée.",
    phase: { IN_PROGRESS: "En cours", UPCOMING: "À venir", TERMINATED: "Terminé" },
    /** Figma « PROG — 7 » : « semaine 3 sur 13 » (PROG-CAT-01, point 2, 23/11/2026). */
    week: "semaine {week} sur {total}",
    routinesOne: "1 planification",
    routinesMany: "{count} planifications",
    /** Hermann, 21/11/2026, point 2 : « N séances » (séances distinctes des routines rattachées). */
    sessionsOne: "1 séance",
    sessionsMany: "{count} séances",
    /** D-546 et décision du 21/11/2026 : actions glissées. */
    saveAsTemplate: "Enregistrer comme modèle",
    duplicate: "Dupliquer",
    /** Hermann, 13/12/2026 (PROG 7b) : « Terminer » au lieu de « Supprimer », comme pour les routines. [delete : « Supprimer » — remplacé.] */
    finish: "Terminer",
    openAccessibility: "Configurer le programme",
    /** D-694 : frise des phases de la carte (PROG 7) ; durée entière, abrégée quand la place manque, et légende. */
    phaseWeeksOne: "{count} semaine",
    phaseWeeksMany: "{count} semaines",
    phaseDaysOne: "{count} jour",
    phaseDaysMany: "{count} jours",
    phaseWeeksShort: "{count} sem.",
    /** Hermann, 24/12/2026 : programme arrêté avant la fin. */
    stoppedShort: "{week}/{total} sem.",
    stoppedAccessibility: "arrêté à la semaine {week} sur {total}",
    phaseDaysShort: "{count} j",
    /** Figma PROG 7f (24/12/2026) : durée dans la frise. */
    phaseWeeksMark: "{count}S",
    phaseDaysMark: "{count}J",
    progressAccessibility: "séances faites : {done} sur {total}",
    friezeAccessibility: "Phases : {phases}",
    todayAccessibility: "Aujourd’hui",
  },
  /**
   * D-721 (24/12/2026) : carrousel des programmes actifs (Figma « PROG 7g » `15825:29106`). Hermann, 24/12/2026 : bascule « Liste |
   * Carrousel » (contrôle segmenté, option sélectionnée à droite).
   */
  carousel: {
    viewList: "Liste",
    viewCarousel: "Carrousel",
    viewAccessibility: "Présentation des programmes",
    active: "Actifs ({count})",
    finished: "Terminés ({count})",
    finishedAccessibility: "Voir les programmes terminés",
    /** [interprétation] Aucun programme actif. */
    empty: "Aucun programme actif.",
    week: "Semaine {week} sur {total}",
    dashboard: "Tableau de bord & suivi",
    sessions: "{done} / {total} séances",
    percent: "{percent} % réalisé",
    pain: "Douleur : {value}/10",
    painNone: "Douleur : —",
    feeling: "Ressenti : {value}",
    feelingNone: "Ressenti : —",
    evolutionOne: "{value} pt",
    evolutionMany: "{value} pts",
    next: "Prochaine séance · {when}",
    /** Hermann, 24/12/2026 : bloc toujours présent. */
    nextLabel: "Prochaine séance",
    nextNone: "Aucune séance planifiée",
    today: "aujourd’hui à {time}",
    tomorrow: "demain à {time}",
    onDay: "{day} à {time}",
    manage: "Gérer le plan et les phases",
    pageAccessibility: "Programme {index} sur {total}",
  },
  /**
   * Tableau de bord d'un programme (D-722, DSF du 28/12/2026 ; Figma « Programme · Suivi — Programme (proposition) » `16019:30399`).
   * Textes de la DSF et de Figma ; « [interprétation] » pour ceux qui n'y figurent pas.
   */
  dashboard: {
    title: "Tableau de bord",
    back: "Retour",
    changeProgram: "Changer de programme",
    /** DSF § 2 : « S7 / 12 · Phase 2/3 ». */
    weekPill: "S{week} / {total}",
    phasePill: "Phase {index}/{total}",
    durationLabel: "durée cumulée",
    distanceLabel: "distance cumulée",
    thisWeek: "{value} cette semaine",
    variationUp: "+{percent} %",
    variationDown: "−{percent} %",
    doneOne: "{count} réalisée",
    doneMany: "{count} réalisées",
    missedOne: "{count} manquée",
    missedMany: "{count} manquées",
    endOfProgram: "{count} en fin de programme",
    cumulTitle: "CUMUL À CE JOUR",
    byCategory: "Par catégorie",
    byZone: "Par zone",
    unitSessions: "Séances",
    unitDuration: "Durée",
    ratio: "{done} / {planned}",
    // Hermann, 28/12/2026 : Cumul en anneaux — « Autres », « (N) » des manquées, Agrandir / Réduire, durée courte des secteurs.
    // [others: "{count} autres" — remplacé.]
    cumulOthers: "Autres",
    missedCount: "({count})",
    shortMinutes: "{count}min",
    shortHours: "{hours}h",
    shortHoursMinutes: "{hours}h{minutes}",
    // Hermann, 01/01/2027 : carte « N SÉANCES MANQUÉES » retirée de l'écran Programme. [missedTitleOne: "{count} SÉANCE MANQUÉE",
    // missedTitleMany: "{count} SÉANCES MANQUÉES" — remplacé par la carte Par routine en lecture seule.]
    routineProgressTitle: "PAR ROUTINE",
    routineFinishedOne: "{count} routine terminée",
    routineFinishedMany: "{count} routines terminées",
    routineProgressNote: "Séances réalisées, manquées et à venir, sur tout le programme",
    lateOne: "{count} jour de retard",
    lateMany: "{count} jours de retard",
    replan: "Replanifier",
    evolutionTitle: "ÉVOLUTION GLOBALE",
    // Hermann, 28/12/2026 : retiré de l'Évolution. [progress: "Avancement · {done} / {total} séances" — remplacé.]
    // Hermann, 28/12/2026 : retiré de l'Évolution. [cumulatedTime: "Temps cumulé · {value}" — remplacé.]
    gapOne: "−{count} séance",
    gapMany: "−{count} séances",
    legendDone: "Réalisé",
    legendPlanned: "Prévu",
    distributionTitle: "RÉPARTITION DANS LE TEMPS",
    dimensionCategories: "Catégories",
    dimensionZones: "Zones",
    /** DSF § 7 : mention sous le graphique. */
    noteSessions: {
      CATEGORY: "Séances réalisées par semaine et par catégorie",
      ZONE: "Séances réalisées par semaine et par zone",
    },
    noteMinutes: {
      CATEGORY: "Séances réalisées par semaine et par catégorie, en minutes",
      ZONE: "Séances réalisées par semaine et par zone, en minutes",
    },
    // Hermann, 28/12/2026 : légende de la Répartition avec les noms seuls. [legendItem: "{name} · {value}" — remplacé.]
    weekAxis: "S{week}",
    minutes: "{count} min",
    hours: "{hours} h",
    hoursMinutes: "{hours} h {minutes}",
    percentAxis: "{value}%",
    // Hermann, 28/12/2026 : programme en cycles, une bande par cycle dans les graphiques (« C1 » quand la place manque).
    cycleBand: "Cycle {n}",
    cycleBandShort: "C{n}",
    // Hermann, 28/12/2026 : « il manque les quatre tuiles en haut de la page avec les indicateurs » — tuile Programme (Figma `16019:30575`).
    tileProgram: "Programme",
    tilePercent: "{value} %",
    // Hermann, 28/12/2026 : règles des tuiles Adhérence, Complètes et Douleur (Figma `16019:30582`, `16019:30589`, `16019:30596`).
    tileAdherence: "Adhérence",
    tileComplete: "Complètes",
    tilePain: "Douleur",
    /** Dénominateur nul : aucune valeur (jamais de division par zéro). */
    tileNoValue: "—",
    painValue: "{value} / 10",
    painNoValue: "— / 10",
    painDown: "↓ {value} pt",
    painUp: "↑ {value} pt",
    // Hermann, 28/12/2026 : tuile Ressenti à la place de la Douleur quand la douleur n'est pas suivie.
    tileFeeling: "Ressenti",
    feelingUp: "↑ en hausse",
    feelingDown: "↓ en baisse",
    // Hermann, 29/12/2026 (D-721) : « Ignorer » à gauche de « Replanifier » ; mot « prévu » au bout de la ligne pointillée de l'Évolution.
    ignore: "Ignorer",
    // Hermann, 01/01/2027 (D-721) : créneau manqué déjà replanifié, pas encore réalisé.
    replanned: "Replanifiée · {date}",
    modifyReplan: "Modifier",
    // Hermann, 01/01/2027 : séances manquées dans la carte Par routine de l'écran Adhérence.
    doNow: "Faire maintenant",
    plannedEnd: "prévu",
    // Écran Adhérence (D-728, DSF § 10 ; Hermann, 29/12/2026 ; Figma « Programme · Suivi — Adhérence (proposition) »).
    adherenceRoutineTitle: "PAR ROUTINE",
    // Hermann, 30/12/2026 : sans le mot « séance », entre parenthèses, à côté du taux. [« {done} / {planned} séance(s) » — remplacé.]
    adherenceRoutineSessions: "({done}/{planned})",
    adherenceAllDoneOne: "{count} routine suivie à 100 %",
    adherenceAllDoneMany: "{count} routines suivies à 100 %",
    adherenceRoutineNote: "Séances réalisées sur prévues, depuis le début du programme",
    adherenceRoutineAction: "{routine} n’est suivie qu’à {percent} %.",
    // Hermann, 29/12/2026 (D-728) : deux liens côte à côte. [« Alléger la routine → » — remplacé.]
    adherenceRoutineSessionLink: "Modifier la séance →",
    adherenceRoutineSpaceLink: "Espacer les séances →",
    adherenceWeekdayTitle: "PAR JOUR DE LA SEMAINE",
    adherenceWeekdayNote: "Séances réalisées sur prévues, selon le jour prévu, depuis le début du programme",
    adherenceWeekdayAction: "{day} à {percent} % : {routine} souvent manquée.",
    adherenceWeekdayLink: "Déplacer les séances du {day} →",
    adherenceWeekTitle: "ADHÉRENCE PAR SEMAINE",
    /** Mention : « réalisées » en bleu, « manquées » en orange foncé (trois morceaux). */
    adherenceWeekNote: { before: "Séances ", done: "réalisées", between: ", ", missed: "manquées", after: " et à venir, sur les séances prévues de la semaine" },
    adherenceWeekAction: "L’adhérence baisse depuis {count} semaines.",
    adherenceWeekLink: "Alléger le programme →",
    adherencePercentAxis: "{value} %",
    // Verdict en tête de l'écran Adhérence (Hermann, 01/01/2027, DSF § 10 ; Figma « 00 · Verdict »).
    verdictFix: "À corriger : {text}",
    verdictNothing: "Rien à corriger : {text}",
    verdictAllFollowed: "chaque routine et chaque jour sont suivis à plus de 80 %.",
    verdictNoneYet: "aucune séance prévue n’est encore passée.",
    verdictRoutine: "{routine} n’est suivie qu’à {percent} %.",
    verdictRoutineDay: "{routine} n’est suivie qu’à {percent} %, surtout le {day}.",
    verdictSee: "Voir {cards}.",
    verdictCards: { WEEKS: "Adhérence par semaine", WEEKDAYS: "Par jour de la semaine", ROUTINES: "Par routine" },
    verdictAnd: " et ",
    verdictSingleBoth: "{routine} et le {day} sont à {percent} %, mais pour une seule séance manquée.",
    verdictSingleBothApart: "{routine} est à {percent} % et le {day} à {dayPercent} %, mais pour une seule séance manquée.",
    verdictSingleRoutine: "{routine} est à {percent} %, mais pour une seule séance manquée.",
    verdictSingleDay: "Le {day} est à {percent} %, mais pour une seule séance manquée.",
    toTreatOne: "{count} séance manquée à traiter →",
    toTreatMany: "{count} séances manquées à traiter →",
    // Écran Complètes (D-729, DSF § 11 ; Hermann, 31/12/2026 ; Figma « Programme · Suivi — Complètes (proposition 3 — visuels) »).
    completes: {
      reasons: { NO_TIME: "Pas le temps", PAIN: "Douleur", FATIGUE: "Fatigue", TOO_HARD: "Trop difficile", OTHER: "Autre" },
      tracks: { PAIN: "la douleur", PROGRESSION: "la progression", DURATION: "la durée", RHYTHM: "le rythme" },
      trackNames: { PAIN: "douleur", PROGRESSION: "progression", DURATION: "durée", RHYTHM: "rythme" },
      trackOf: { PAIN: "de la douleur", PROGRESSION: "de la progression", DURATION: "de la durée", RHYTHM: "du rythme" },
      trackPain: "Suivre la douleur pour comprendre ces arrêts →",
      // Hermann, 01/01/2027 (D-729) : encart en tête sous le seuil. [« Peu d’interruptions ({count} sur {total}). Les tendances apparaîtront si les arrêts se répètent. » — remplacé.]
      neutralHead: "{count} séances sur {total} non terminées.",
      neutralHeadOne: "{count} séance sur {total} non terminée.",
      neutralMany: "C’est beaucoup, mais trop peu pour en identifier la cause : la comparaison commence à 5.",
      neutralFew: "Trop peu pour en identifier la cause : la comparaison commence à 5.",
      notEnough: "Pas encore assez de séances pour comparer",
      // Verdicts des cartes repliées (sans signal).
      painQuiet: "Rien de marquant : les arrêts ne sont pas plus fréquents quand la douleur dépasse 5.",
      feelingQuiet: "Rien de marquant : les arrêts ne sont pas plus fréquents quand le ressenti est Mal ou Très mal.",
      durationQuiet: "Rien de marquant : les arrêts ne dépendent pas de la durée de la séance.",
      progressionQuiet: "Rien de marquant : les arrêts ne suivent pas une hausse de la cible, de la charge ou du palier.",
      fatigueQuiet: "Rien de marquant : les arrêts ne dépendent pas du repos avant la séance.",
      priority: "Priorité",
      priorityFirst: "Priorité : régler d’abord {track}",
      observing: "En observation",
      waiting: "En attente : observation {track} en cours",
      observationFooter: "{action} le {date}. On observe les {count} prochaines séances avant de proposer autre chose.",
      remainingOne: "Encore 1 séance",
      remainingMany: "Encore {count} séances",
      /** Complément du nom : « d’Accélérations » devant une voyelle ou un h, « de Squats » sinon. */
      ofSubjectElided: "d’{subject}",
      ofSubject: "de {subject}",
      appliedActions: {
        PAIN_TARGET: "Cible {ofSubject} réduite",
        PAIN_VARIANT: "Mouvement changé pour {subject}",
        PROGRESSION_LEVEL: "Retour au palier {subject}",
        PROGRESSION_TARGET: "Cible {ofSubject} réduite",
        DURATION_CAP: "Séances raccourcies à {subject}′",
        DURATION_END: "Fin de séance allégée",
        RHYTHM_SPACE: "Séances espacées",
      },
      natureTitle: "NATURE DES INTERRUPTIONS",
      natureCount: "{count} séances non terminées sur {total}",
      natureCountOne: "1 séance non terminée sur {total}",
      legendCompleted: "{count} terminées",
      legendPartial: "{count} partiellement exécutées", // Hermann, 01/01/2027 : « Écrire "0 partiellement exécutées" ». [« {count} partielles », puis « partiellement terminée(s) » — remplacés.]
      legendAbandoned: "{count} abandonnées",
      legendCompletedOne: "1 terminée",
      legendPartialOne: "1 partiellement exécutée",
      legendAbandonedOne: "1 abandonnée",
      reasonTitle: "Raison déclarée",
      reasonNone: "Aucune raison déclarée",
      familyTitle: "Famille gestuelle", // Hermann, 01/01/2027 : « retirer "taux d'échec" ». [« Famille gestuelle · taux d’échec » — remplacé.]
      familyRatio: "{failed} / {total}",
      familyNone: "Aucune famille renseignée",
      painTitle: "TOLÉRANCE ET DOULEUR",
      painLow: "Douleur ≤ 5",
      painHigh: "Douleur > 5",
      feelingLow: "Ressenti Bien ou Neutre",
      feelingHigh: "Ressenti Mal ou Très mal",
      zoneRate: "{percent} % d’arrêts",
      zoneCount: "{count} séances interrompues sur {total}",
      zoneCountOne: "{count} séance interrompue sur {total}",
      painLegendDone: "Séances terminées",
      painLegendRise: "dont écart de douleur ≥ 2 sur la séance",
      painLegendPainStop: "Séances interrompues à cause de la douleur",
      painLegendOtherStop: "pour une autre raison",
      painStopsOne: "{count} séance arrêtée, dont {pain} pour douleur.",
      painStops: "{count} séances arrêtées, dont {pain} pour douleur.",
      painRise: "douleur +2 sur la séance", // Hermann, 01/01/2027 : « Remplacer pendant par sur dans la légende ». [« pendant la séance » — remplacé.]
      painRatio: "{ratio} fois plus d’arrêts quand la douleur dépasse 5.",
      feelingRatio: "{ratio} fois plus d’arrêts quand le ressenti est Mal ou Très mal.",
      painNoGap: "Les arrêts ne sont pas plus fréquents quand la douleur dépasse 5.",
      painExerciseSessions: " · {session} · {count} séances",
      painExerciseSessionsOne: " · {session} · 1 séance",
      painExceptionTitle: "{exercise} interrompu, désigné douloureux",
      painExceptionLine: "{date} · {routine} · {status}",
      painExceptionText: "Une douleur de {value} a interrompu {exercise}.",
      statusAbandoned: "séance abandonnée",
      statusPartial: "séance partielle",
      reduceTarget: "Réduire la cible →",
      // Réponse de Hermann du 31/12/2026 : « « Variante plus facile » est renommé « Changer de mouvement → » ». [« Variante plus facile → » — remplacé.]
      easierVariant: "Changer de mouvement →",
      adjustExercise: "Ajuster l’exercice →",
      axisZero: "0",
      axisMid: "5",
      axisTen: "10",
      durationTitle: "DURÉE DE LA SÉANCE",
      durationEnd: "fin de séance",
      durationCapMark: "≈ {minutes}′",
      durationY: "Moment de l’arrêt",
      durationX: "Durée prévue de la séance",
      durationMinutes: "{minutes}′",
      durationCapText: "Les arrêts surviennent vers {minutes} minutes, quelle que soit la durée prévue.",
      durationEndText: "Les arrêts surviennent en fin de séance.",
      durationCapLink: "Raccourcir les séances à {minutes}′ →",
      durationEndLink: "Alléger la fin de séance →",
      durationLegend: "Séances",
      durationLegendDone: "terminées",
      durationLegendStopped: "interrompues",
      durationLegendNote: "(hors manque de temps)",
      progressionTitle: "PROGRESSION",
      progressionNote: "Taux d’arrêt selon chaque facteur, du plus marqué au moins marqué",
      factorTarget: "Cible de l’exercice",
      factorLoad: "Charge prévue",
      factorLevel: "Palier",
      factorUnchanged: "inchangée · {percent} %",
      factorRaised: "en hausse · {percent} %",
      factorLevelValue: "Palier {rank} · {percent} %",
      factorRatio: "×{ratio}",
      progressionTogether: "Ces facteurs évoluent souvent ensemble : un passage de palier relève la cible, la charge et la durée.",
      excludedNoTime: "Hors arrêts pour manque de temps",
      progressionLevelText: "Les arrêts suivent le passage au palier {rank}.",
      progressionTargetText: "Les arrêts suivent une hausse de la cible de {exercise}.",
      levelBack: "Revenir au palier {rank} →",
      fatigueTitle: "FATIGUE ACCUMULÉE",
      fatigueDone: "terminées",
      fatigueStopped: "interrompues",
      fatigueNoTime: "manque de temps",
      fatigueNote: "Taux d’arrêt selon le repos avant la séance",
      fatigueRested: "Au moins un jour de repos",
      fatigueVeille: "Séance la veille",
      fatigueRatio: " · ×{ratio}",
      fatiguePercent: "{percent} %",
      fatigueText: "Les arrêts suivent une séance la veille.",
      fatigueLink: "Espacer les séances →",
      // Semaine type (Hermann, 01/01/2027, DSF § 11).
      fatigueWeekMention: "Arrêts sur séances, par jour · 7 dernières semaines",
      fatigueDayCount: "{stops}/{sessions}",
      fatigueAfterSession: "lendemain de séance",
      fatigueDayText: "Les arrêts tombent le {day}, lendemain de la séance du {previous}.",
      weekShort: "S{n}",
      listTitle: "SÉANCES NON TERMINÉES",
      listRecent: "Les 2 plus récentes",
      listAll: "La plus récente en premier, depuis le début du programme",
      listSeeAll: "Voir les {count} séances",
      listCollapse: "Voir les 2 plus récentes",
      listHeader: "{date} · {routine}",
      statusTagAbandoned: "Abandonnée",
      statusTagPartial: "Partielle",
      exerciseLine: "{parts}",
      doneStopped: "Arrêt à {done} sur {target}",
      donePartial: "Écourté : {done} sur {target}",
      previousLevel: " — palier {rank} : {target}",
      unitRepetitions: "{value} rép.",
      unitSeconds: "{value} s",
      levelTagFirst: "1re séance au palier {rank}",
      levelTag: "{order}e séance au palier {rank}",
      painTag: "Douleur {value} / 10",
      feelingTag: "Ressenti : {feeling}",
      reasonTag: "Raison : {reason}",
    },
  },
  /**
   * CE-PROG-03 (Figma « PROG — 7c »). Hermann, 13/12/2026 (« Terminer un programme ») : titre sur une ligne, croix de fermeture à la
   * place d'« Annuler » (`cancel` : nom accessible de la croix), plus de message ; effets inchangés (D-547, D-574, D-592). [title :
   * « Supprimer ce programme » ; withRoutines : « Supprimer avec ses routines » ; keepRoutines : « Garder les routines dans le
   * calendrier » — remplacés.] Les textes du message (`slots*`, `terminated`, `deleted`) ne sont plus affichés ; conservés pour
   * `deletionMessage`.
   */
  deletion: {
    title: "Terminer ce programme ?",
    slotsOne: "1 créneau non commencé sera supprimé.",
    slotsMany: "{count} créneaux non commencés seront supprimés.",
    terminated: "Le programme sera terminé.",
    /** [interprétation] Sans historique : le programme est supprimé (D-547). */
    deleted: "Le programme sera supprimé.",
    withRoutines: "Avec ses routines",
    keepRoutines: "En gardant ses routines",
    cancel: "Annuler",
  },
  /** D-696 (Hermann, 13/12/2026) : feuille « Dupliquer le programme » (Figma PROG 7d `14724:26587`). */
  copy: {
    title: "Dupliquer le programme",
    /** [interprétation] Noms accessibles de la croix et de la coche ; message d'échec. */
    cancel: "Fermer sans dupliquer",
    validate: "Dupliquer le programme",
    name: "Nom",
    nameAccessibility: "Nom de la copie",
    start: "Début",
    during: "Pendant",
    end: "Fin",
    footnote: "Les routines sont recréées à partir de la nouvelle date de début. L’historique n’est pas copié.",
    saveFailed: "Le programme n’a pas pu être dupliqué.",
  },
  /** CE-PROG-02 (Figma « PROG — 13 »). */
  sheet: {
    /**
     * Contre-recette du 23/11/2026 (m, Hermann) : « titre de la modale de programme : "Créer un programme" en mode création,
     * "Modifier le programme" en mode modification ». [« Nouveau programme » ; nom du programme en configuration — remplacés.]
     */
    titleNew: "Créer un programme",
    titleEdit: "Modifier le programme",
    /** Contre-recette du 23/11/2026 (l) : toucher la ligne d'une routine l'ouvre en modification. */
    routineEditAccessibility: "Modifier la planification",
    cancel: "Fermer sans enregistrer",
    save: "Enregistrer le programme",
    namePlaceholder: "Nom du programme",
    nameAccessibility: "Nom du programme",
    objectivePlaceholder: "Objectif",
    objectiveAccessibility: "Objectif du programme",
    from: "Du",
    to: "au",
    /** [interprétation] Date pas encore choisie (programme dupliqué, sans dates). */
    chooseDate: "Choisir",
    startAccessibility: "Date de début",
    endAccessibility: "Date de fin",
    plannings: "Planifications",
    /** Hermann, 21/11/2026, point 1 : « + Planifier une séance » (D-449). */
    plan: "+ Planifier une séance",
    attach: "Rattacher une routine existante",
    detach: "Retirer",
    detachAccessibility: "Retirer {name} du programme",
    /** Recette du lot 2 (11/12/2026, B24) : confirmation de « Retirer ». [Message « La routine et ses créneaux restent dans le
     * Journal. » — retiré le 12/12/2026 (Hermann : « retirer le sous-titre »).] */
    detachTitle: "Retirer « {name} » du programme ?",
    detachCancel: "Annuler",
    /** Hermann, 19/12/2026 (autres constats, c) : supprimer la routine depuis l'écran du programme. */
    deleteRoutine: "Supprimer",
    deleteRoutineTitle: "Supprimer la routine {name} ?",
    deleteRoutineMessage: "Ses créneaux à venir sont supprimés. Les séances réalisées sont conservées.",
    // Hermann, 26/12/2026 : routine commencée.
    endRoutine: "Terminer",
    endRoutineTitle: "Terminer la routine ?",
    endRoutineMessage: "Ses séances réalisées restent dans le programme.",
    /** [Interprétation : créneau unique → « le 18 nov., 14 h ».] */
    onDate: "le {date}",
    /** Répétition en tête de ligne, minuscule initiale (« tous les jours, 14 h »). */
    recurrenceStart: (recurrence: string): string => recurrence.charAt(0).toLocaleLowerCase("fr") + recurrence.slice(1),
    contentsOne: "1 contenu",
    contentsMany: "{count} contenus",
    painTracking: "Suivi de la douleur",
    // D-733 (Hermann, 31/12/2026) : option du programme, désactivée par défaut.
    effortTracking: "Effort de la séance",
    saveFailed: "Le programme n’a pas pu être enregistré.",
    /** [interprétation] « + Planifier une séance » d'un nouveau programme : il est d'abord enregistré. */
    saveBeforePlanning: "Renseignez le nom et la période pour planifier une séance.",
    /**
     * Lot 5, 23/11/2026 (point 4, D-544 — Hermann : « Le texte doit afficher le nombre de créneaux dans le programme et la date
     * de fin (jour et mois) ») : « 12 créneaux, jusqu'au 15 déc. ». [« du 15 septembre au 15 décembre » — remplacé.]
     */
    routineSlotsOne: "1 créneau, jusqu’au {end}",
    routineSlotsMany: "{count} créneaux, jusqu’au {end}",
    /** Lot 3 (D-633, CE-PROG-02-C) : blocs de la zone de contexte et lignes de la carte unique. */
    start: "Début",
    duration: "Durée",
    end: "Fin",
    /** D-673 : interrupteur en dernier dans la carte unique. */
    endFixed: "Date de fin fixe",
    /**
     * D-633, 20/12/2026 (Hermann : « au lieu d'avoir une ligne dédiée […] juste après le titre Fin, qu'on pourrait renommer Date de fin »,
     * « uniquement le cadenas barré ou pas », « Oui ») : ligne « Date de fin » de la carte, cadenas devant la date. [Ligne « Fin » et
     * interrupteur « Date de fin fixe » — remplacés.]
     */
    endDate: "Date de fin",
    endFree: "Date de fin libre",
    /**
     * D-704, carte de création (Hermann, 22/12/2026) : « Durée du programme » et « Fin du programme » dans toutes les cartes de création ;
     * l’en-tête de l’écran garde « Début », « Durée », « Fin ».
     */
    programDuration: "Durée du programme",
    programEnd: "Fin du programme",
    /** D-702, durée repos compris (Hermann, 22/12/2026, « je valide ») : ligne grise sous la durée, seulement avec des repos insérés. */
    durationRests: "dont {value} de repos",
    /** D-703 (Hermann, 15/12/2026) : « Programme libre, avec ou sans phases : interrupteur « Phases » ». */
    /** Hermann, 18/12/2026 : « remplacer […] "Phases" par "Structuré par phases" ». [« Phases » (D-703) — remplacé.] */
    phases: "Structuré par phases",
    /** Hermann, 18/12/2026 : modale des dates — titre « Programme », croix et valider. */
    periodCardTitle: "Programme",
    /** [Choix du lot 3, C16] raison de l'interrupteur indisponible (D-673 : des repos insérés reportent la fin). */
    endFixedUnavailable: "Des repos insérés reportent la fin : passez-les en intégrés pour fixer la date de fin.",
    /**
     * D-701 (Hermann, 14 et 15/12/2026 : « La ligne Période doit être intégrée à la modale de date du programme, juste avant le choix du
     * thème » ; « "hebdomadaire" par défaut » ; « il faut conserver la phrase explicative en gris sous la ligne ») : ligne « Période »,
     * segmenté « Hebdomadaire | Personnalisée », roulette « N jours » en personnalisée. [Durée et Type de période dans la carte de
     * structure (D-690) — remplacés.]
     */
    period: "Période",
    periodWeekly: "Hebdomadaire",
    periodCustom: "Personnalisée",
    periodWeeklyHint: "Du lundi au dimanche, selon le calendrier.",
    periodCustomHint: "Comptées à partir du début du programme.",
    /** Hermann, 18/12/2026 : avec des phases, la ligne « Période » s'appelle « Rythme des phases » ; phrases grises de ce cas. */
    phaseRhythm: "Rythme des phases",
    phaseRhythmWeeklyHint: "Chaque phase dure un multiple d’une semaine, du lundi au dimanche.",
    phaseRhythmCustomHint: "Chaque phase dure un multiple de {days} jours.",
    periodDays: "jours",
    periodDaysAccessibility: "Durée de la période, {value} jours",
    /** D-633 : « Enregistrer » pleine largeur en bas. */
    saveLabel: "Enregistrer",
    /** Recette du 17/12/2026 (autres remarques, a) : croix après une modification des paliers depuis le programme. */
    discardTitle: "Annuler les modifications ?",
    discardMessage: "Les paliers modifiés depuis le programme reviendront à leur état d’avant.",
    /** Hermann, 18/12/2026 : planification d'une routine modifiée depuis le programme, annulée par la croix [libellé, interprétation]. */
    discardRoutinesMessage: "Les routines modifiées depuis le programme, paliers compris, reviendront à leur état d’avant.",
    /** D-716 (Hermann, 26/12/2026) : croix du programme avec des modifications non enregistrées — « Enregistrer » ou « Abandonner ». */
    // Recette du 26/12/2026 (r2512-routine-rattachee-croix) : boutons « Confirmer » / « Annuler ». [« Abandonner » — remplacé.]
    leaveMessage: "Confirmer rétablit le programme, ses routines et leurs paliers tels qu’ils étaient à l’ouverture.",
    leaveDiscard: "Confirmer",
    leaveCancel: "Annuler",
    discardKeep: "Continuer",
    discardConfirm: "Annuler les modifications",
    /** CE-PROG-02-C, état vide. */
    /** D-633 : options du bouton « + ». */
    addPhase: "Ajouter une phase",
    planSession: "Planifier une séance",
  },
  /**
   * Lot 3 (D-633) : phrase de réglage — « Par périodes [glissantes | calendaires] de [7] jours, [sans | avec] [2] jours de repos
   * tous les [10] [jours | semaines], [intégrés aux périodes | insérés entre les périodes] (conséquence). » Conséquences : D-633 ;
   * en inséré, jours de repos ajoutés (P1). Raisons d'indisponibilité : D-632, D-673, M8, P9 [libellés : choix du lot 3, C16].
   */
  setting: {
    byPeriods: "Par périodes ",
    rolling: "glissantes",
    calendar: "calendaires",
    of: " de ",
    daysAfterOne: " jour, ",
    daysAfterMany: " jours, ",
    with: "avec",
    without: "sans",
    noRest: " repos programmé.",
    /** D-633, 20/12/2026 : suivi de la douleur activé, la phrase se termine par « avec suivi de la douleur » (valeur bleue). */
    painTrackingLead: ", ",
    painTracking: "avec suivi de la douleur",
    restDayOne: " jour de repos ",
    restDayMany: " jours de repos ",
    everyDays: "tous les ",
    everyWeeks: "toutes les ",
    /** Rythme calé sur les périodes (D-690 mis à jour, CP-2) : « … de repos en fin de période, toutes les 2 périodes, … ». */
    atPeriodEnd: " en fin de période",
    atPeriodStart: " en début de période",
    /** Recette du 12/12/2026 : « en fin de 2ᵉ période » (exposant typographique ᵉ). [« , toutes les {count} périodes » — remplacé.] */
    atNthPeriodEnd: " en fin de {count}ᵉ période",
    atNthPeriodStart: " en début de {count}ᵉ période",
    dayOne: "jour",
    dayMany: "jours",
    weekOne: "semaine",
    weekMany: "semaines",
    integrated: "intégrés aux périodes",
    inserted: "insérés entre les périodes",
    reasonCalendarWeeks: "En périodes calendaires, des repos insérés doivent durer un nombre entier de semaines.",
    reasonFixedEnd: "Avec une date de fin fixe, les repos ne peuvent pas être insérés : ils reporteraient la fin.",
    /** D-690 mis à jour (RP-4, CP-6). */
    reasonRestLongerThanPeriod: "La durée du repos doit rester inférieure à la durée de la période.",
    reasonStarted: "Le type de périodes ne change plus une fois une séance passée ou commencée.",
    reasonWeeks: "La périodicité n’est pas un nombre entier de semaines.",
    reasonInvalid: "Ce réglage n’est pas possible.",
    periodAccessibility: "Longueur des périodes, {value} jours",
    restAccessibility: "Durée du repos, {value} jours",
    cadenceAccessibility: "Périodicité du repos, {value}",
    cancel: "Annuler",
    validate: "Valider",
    openAccessibility: "Régler la structure du programme",
    /** D-701 : en hebdomadaire, « semaine » remplace « période » (« Par semaines calendaires, avec 2 jours de repos en fin de semaine, une semaine sur 2, intégrés aux semaines. »). */
    byWeeks: "Par ",
    weeksCalendar: "semaines calendaires",
    plainWith: ", avec ",
    atWeekEnd: " en fin de semaine",
    atWeekStart: " en début de semaine",
    oneWeekIn: ", une semaine sur {count}",
    integratedWeeks: "intégrés aux semaines",
    insertedWeeks: "insérés entre les semaines",
    /** D-702 : plusieurs repos, « Par semaines calendaires, avec 2 repos. » (détail dans la carte). */
    restCount: "{count} repos",
    /** D-702 : repos unique, « … avec 1 semaine de repos le lun. 16 nov., insérés entre les semaines. » [Choix de Claude, à valider.] */
    onceOn: "le {date}",
  },
  /**
   * D-690 (12/12/2026, PROG 13d) : sélecteur de structure. Libellés et explications : textes de D-690.
   */
  structure: {
    // D-711, repos cycliques : récurrence qui n'est plus un multiple du rythme des phases.
    offCycle: "Ne suit plus les cycles",
    periodLength: "Durée de la période",
    periodType: "Type de période",
    rolling: "Glissante",
    calendar: "Calendaire",
    rollingHint: "Comptées à partir du début du programme.",
    calendarHint: "Semaines du calendrier de l'appareil.",
    rest: "Repos",
    restLength: "Durée du repos",
    firstRest: "Premier repos",
    /** Recette du 12/12/2026 (Hermann : « remplacer Récurrence par Fréquence »). [« Récurrence » — remplacé.] */
    recurrence: "Fréquence",
    every: "Tous les ",
    /** Récurrence en semaines (recette du 12/12/2026, Hermann : « Tous devient Toutes lorsqu'on passe en semaine »). */
    everyWeeks: "Toutes les ",
    /** Récurrence (D-690 mis à jour, Figma PROG 13d « Segmenté — Rythme des repos », « Roulette — Toutes les N périodes »). */
    /** Segmenté sur mesure (recette du 12/12/2026) : deux lignes. [Une ligne pour le segmenté natif — remplacé.] */
    /** Hermann, 16/12/2026 : même coupure qu'en semaines (« Début de » sur la première ligne). [« Début\nde période » — remplacé.] */
    periodStart: "Début de\npériode",
    /** Recette du 12/12/2026 (Hermann : « début de période ensuite fin de période ensuite personnalisée »). [« Autre » — remplacé.] */
    /** Hermann, 16/12/2026 : option « Autre » du segmenté de la fréquence. [« Personnalisé » — remplacé.] */
    custom: "Autre",
    /** Hermann, 16/12/2026 : même coupure qu'en semaines. [« Fin\nde période » — remplacé.] */
    periodEnd: "Fin de\npériode",
    /** Recette du 12/12/2026 (Hermann : « Écrit "Début/Fin de période, 1 fois sur N" que je vois comment ça déborde »). [« En fin de période », « En fin de {count}ᵉ période » (ordinal, recette du soir), « , toutes les {count} périodes » — remplacés.] */
    /** Chaque période (recette du 12/12/2026, Hermann : « Mettre aussi "Chaque début / fin de période" ») ; formulation A gardée (« B ne tient pas »). */
    atPeriodEnd: "Chaque fin de période",
    atPeriodStart: "Chaque début de période",
    atNthPeriodEnd: "Fin de période, 1 fois sur {count}",
    atNthPeriodStart: "Début de période, 1 fois sur {count}",
    wheelEvery: "Toutes les",
    /** Hermann, 16/12/2026 : préfixe de la fréquence personnalisée en jours (« Toutes les » en semaines). */
    wheelEveryDays: "Tous les",
    /**
     * Recette du 15/12/2026, point 85 (Hermann : « Pas d'affichage du texte et des unités de définition de la fréquence ») : chaque
     * valeur de la roulette porte son texte entier. [« Toutes les » et « période(s) » fixes autour du nombre, rien autour de
     * « Une fois » (recette du 12/12/2026) — remplacé.]
     */
    wheelEachPeriod: "Chaque période",
    wheelEachWeek: "Chaque semaine",
    wheelEveryPeriods: "Toutes les {count} périodes",
    wheelEveryWeeks: "Toutes les {count} semaines",
    periodOne: "période",
    periodMany: "périodes",
    everyPeriodsAccessibility: "Toutes les {value} périodes",
    lastRest: "Dernier repos",
    programEnd: "Fin du programme",
    placement: "Placement",
    integrated: "Intégrés aux périodes",
    inserted: "Insérés entre les périodes",
    /** Libellés courts du contrôle segmenté (recette du 12/12/2026, Q-D690-2, Hermann : « B. ») ; la ligne garde le libellé complet. */
    integratedShort: "Intégrés",
    insertedShort: "Insérés",
    /**
     * Recette du 12/12/2026 (Hermann : « les périodes de repos sont comptées dans la durée du programme, sa date de fin ne change pas
     * / les périodes de repos sont ajoutées à la durée programme, sa date de fin est décalée. »). [« Comptés dans la durée ; la fin ne
     * change pas. » / « Ajoutés à la durée ; la fin recule de N jours. » — remplacés.]
     */
    integratedHint: "Les périodes de repos sont comptées dans la durée du programme, sa date de fin ne change pas.",
    insertedHint: "Les périodes de repos sont ajoutées à la durée du programme, sa date de fin est décalée.",
    unitAccessibility: "Unité, {value}",
    /**
     * D-702 (Hermann, 15/12/2026 : « pas d'interrupteur ; une ligne ajouter un repos ; une ligne par repos avec chacun sa synthèse ») :
     * titre « Repos » centré, une ligne par repos, « Ajouter un repos » (Figma PROG 13h). [Interrupteur « Repos » — remplacé.]
     */
    title: "Repos",
    addRest: "Ajouter un repos",
    deleteRest: "Supprimer",
    expandRest: "Afficher le réglage de ce repos",
    /** Repos unique (D-702) : première valeur de la roulette de la fréquence ; ligne « Date » à la place du premier et du dernier repos. */
    once: "Une fois",
    date: "Date",
    /** Synthèse d'un repos (D-702, PROG 13h) : « 2 jours toutes les 2 semaines » / « Fin de semaine · Accumulation → Intensification ». */
    summaryEveryPeriods: "{duration} toutes les {count} {unit}",
    summaryEachPeriod: "{duration} chaque {unit}",
    summaryCustom: "{duration} {every}{cadence}",
    summaryOnce: "{duration} le {date}",
    detailStart: "Début de {unit}",
    detailEnd: "Fin de {unit}",
    detailCustom: "Personnalisé",
    detailOnce: "Une fois",
    detailInsertedOne: "inséré entre les {units}",
    detailInsertedMany: "insérés entre les {units}",
    programStart: "Début du programme",
    /** Vocabulaire hebdomadaire (D-701) de la carte des repos. */
    /** Hermann, 16/12/2026 : « début de » et « fin de » sur la première ligne. [« Début\nde semaine », « Fin\nde semaine » — remplacé.] */
    periodStartWeek: "Début de\nsemaine",
    periodEndWeek: "Fin de\nsemaine",
    weekOne: "semaine",
    weekMany: "semaines",
    atWeekEnd: "Chaque fin de semaine",
    atWeekStart: "Chaque début de semaine",
    atNthWeekEnd: "Fin de semaine, 1 fois sur {count}",
    atNthWeekStart: "Début de semaine, 1 fois sur {count}",
    everyWeeksAccessibility: "Toutes les {value} semaines",
    integratedWeeks: "Intégrés aux semaines",
    insertedWeeks: "Insérés entre les semaines",
    /** D-702 : recoupement refusé. [Choix de Claude, à valider.] */
    reasonOverlap: "Ce repos chevaucherait un autre repos.",
    /** Recette du 16/12/2026 : premier repos calé sur les semaines (périodes) sans créneau avant le dernier repos. */
    reasonNoOccurrence: "Aucun repos ne tomberait entre le premier et le dernier repos.",
  },
  /**
   * Lot 3 (D-633, D-670, A07, P7) : phases de l'écran du programme. Libellés des choix : D-670 (textes de Hermann) ; noms par
   * défaut, raisons et messages : choix du lot 3 (C19, C21).
   */
  /**
   * Lot 4 (D-633, D-672) : plan du programme. Libellés des vues et des marques : D-633, D-672 ; textes de navigation, du volume
   * et de la carte de routine : choix du lot 4 (C28, C29).
   */
  plan: {
    views: { DAY: "Frise au jour", LIST: "Liste par semaine", TABLE: "Tableau par phase", MONTH: "Calendrier" },
    previous: "Période précédente",
    next: "Période suivante",
    marks: {
      COMPLETED: "Complétée",
      PARTIAL: "Partielle",
      STOPPED: "Arrêtée",
      LATE: "En retard",
      UPCOMING: "À venir",
      DELETED: "Supprimée",
    },
    weekdays: ["L", "M", "M", "J", "V", "S", "D"],
    minutes: "{m} min",
    hours: "{h} h {m}",
    weekCount: "{done} réalisées sur {planned} prévues",
    restDay: "Jour de repos",
    noSession: "Aucune séance",
    sessionsOne: "{count} séance",
    sessionsMany: "{count} séances",
    noSessionPlanned: "Aucune séance prévue",
    edit: "Modifier",
    levels: "Paliers",
    noLevels: "Aucun",
    // Carte de la routine sélectionnée (Hermann, 13/12/2026) : « Planning : » puis durée d'une séance, séances par semaine, total sur
    // la phase en cours ; « Paliers : » puis le palier.
    routineCard: {
      planning: "Planning\u00a0: ",
      levels: "Paliers\u00a0: ",
      perWeek: "{sessions} par semaine",
      everyWeeks: "{sessions} toutes les {n} semaines",
      everyDays: "{sessions} tous les {n} jours",
      phaseTotal: "{count} sur la phase {name}",
      separator: " · ",
      // D-711 (20/12/2026) : « la synthèse mentionne « semaines allégées : séries −50 % » ou « en pause pendant les phases Allégée » ».
      deloadSeries: "semaines allégées : séries −{n} %",
      // Recette du 25/12/2026, point G (Hermann : « remplacer Pause par Aucune séance » ; « Oui tous les deux pour être cohérent. »).
      // [« en pause pendant les phases Allégée » — remplacé.]
      deloadPause: "aucune séance pendant les phases Allégée",
      // D-711 (PROG 18c) : badge de la semaine allégée sur la frise.
      deloadBadge: "−{n} %",
      /*
       * D-727 (Hermann, 29/12/2026 ; Figma PROG 18e) : carte de la routine sélectionnée — noms des séances sous le nom, ligne
       * Planification (« 2 jours toutes les 2 semaines », sans nom des jours ; « Séance de 12'35" à 8 h ») et ligne Paliers (« Palier 2
       * en cours », « Palier 3 dans 4 séances », « Ajouter des paliers »). [« Planning : » et « Paliers : » suivis d'une synthèse, dont
       * « N séances sur la phase » et les semaines allégées (13/12/2026, D-711) — remplacés : la carte n'écrit pas ce que la frise montre.]
       */
      sessionsMore: "+{count}",
      daysPerWeekOne: "{count} jour par semaine",
      daysPerWeek: "{count} jours par semaine",
      daysEveryWeeksOne: "{count} jour toutes les {n} semaines",
      daysEveryWeeks: "{count} jours toutes les {n} semaines",
      everyDay: "Tous les jours",
      everyNDays: "Tous les {n} jours",
      noRepetition: "Sans répétition",
      sessionAt: "Séance de {duration} à {time}",
      sessionAtTime: "Séance à {time}",
      planningAccessibility: "Planification : {value}",
      levelCurrent: "Palier {rank} en cours",
      // Hermann, 29/12/2026 : avant le premier palier, « Afficher \"paramètres de référence\" ». [« N paliers » — remplacé.]
      levelReference: "Paramètres de référence",
      levelNextSessionOne: "Palier {rank} dans 1 séance",
      levelNextSessions: "Palier {rank} dans {count} séances",
      levelNextDayOne: "Palier {rank} dans 1 jour",
      levelNextDays: "Palier {rank} dans {count} jours",
      levelNextWeekOne: "Palier {rank} dans 1 semaine",
      levelNextWeeks: "Palier {rank} dans {count} semaines",
      addLevels: "Ajouter des paliers",
    },
    // D-692 (13/12/2026, essai) : liste par semaine (PROG 20d) et tableau par phase (PROG 20f).
    descriptive: {
      /** Titre de la ligne du contrôle de vue (Hermann, 13/12/2026). [La période du programme — remplacé.] */
      titleList: "Semaines planifiées",
      titleTable: "Progression hebdo",
      /** D-701 : tableau en période personnalisée. */
      titleTablePeriods: "Progression par période",
      /** D-701 : liste en période personnalisée, changement de phase dans une semaine. */
      phaseChange: "Début de {name} · {day}",
      phaseChangeElided: "Début d’{name} · {day}",
      openMovement: "Fiche du mouvement {name}",
      week: "Semaine {n}",
      period: "Période {n}",
      weekShort: "S{n}",
      periodShort: "P{n}",
      thisWeek: "Cette semaine",
      nextWeek: "Semaine prochaine",
      weeksOne: "1 semaine",
      weeksMany: "{count} semaines",
      periodsOne: "1 période",
      periodsMany: "{count} périodes",
      sessionsOne: "1 séance",
      sessionsMany: "{count} séances",
      rest: "Repos · {days}",
      restRange: "du {from} au {to}",
      and: " et ",
      repetitions: "rép.",
      minutes: "min",
      minutesLong: "minutes",
      atLeast: "≥ ",
      none: "–",
      footerSessions: "Séances",
      footerRest: "Repos",
      restDays: "{count} j",
      noSession: "Aucune séance prévue",
    },
  },
  phases: {
    noPhase: "Sans phase",
    addAccessibility: "Ajouter des phases",
    defaultName: "Phase {n}",
    name: "Nom",
    nameAccessibility: "Nom de la phase",
    duplicateName: "Une phase porte déjà ce nom.",
    duration: "Durée",
    volume: "Volume",
    durationAccessibility: "Durée de la phase, {value}",
    periodsOne: "1 période de {days} jours",
    periodsMany: "{count} périodes de {days} jours",
    periodsUnit: "× {days} jours",
    delete: "Supprimer la phase",
    /** Recette du 26/12/2026, point N (Hermann) : programme en cycles, appui long sur une phase. */
    deleteCycle: "Supprimer le cycle",
    terminate: "Terminer la phase",
    /** Recette du 25/12/2026, point F (Hermann) : phase déjà terminée, option grisée et inactive. */
    terminatedManually: "Phase terminée manuellement",
    /** D-703 (Hermann, 22/12/2026) : dernière phase en fin fixe. */
    terminateProgram: "Terminer le programme",
    /** D-703 (Hermann, 15/12/2026) : menu contextuel d'une phase (appui long). */
    addBefore: "Ajouter une phase avant",
    addAfter: "Ajouter une phase après",
    /**
     * Recette du 25/12/2026, point N (Hermann : « programme en cycle, appui long sur une phase pour ajouter un cycle : remplacer « une
     * phase » par « un cycle » dans le popover. »).
     */
    addCycleBefore: "Ajouter un cycle avant",
    addCycleAfter: "Ajouter un cycle après",
    /** D-703 (Hermann, 18/12/2026) : fin fixe, suppression d'une phase — feuille d'actions native. */
    deleteTitle: "Supprimer la phase {name} ?",
    extendPhase: "Allonger {name}",
    /**
     * D-703, « Fin fixe — la fin ne bouge pas » (Hermann, 22/12/2026) : choix des feuilles d'actions et alerte quand aucun choix n'est
     * possible. [Confirmations « Reporter la date de fin ? » / « Avancer la date de fin ? » et « Avancer la fin du programme » —
     * remplacées.]
     */
    shortenPhase: "Raccourcir {name}",
    advanceStart: "Avancer le début du programme",
    delayStart: "Retarder le début du programme",
    fixedEndAlert: "La date de fin est fixe. Désactivez « Date de fin fixe » pour allonger le programme.",
    lengthenTitle: "Allonger « {name} »",
    shortenTitle: "Raccourcir « {name} »",
    pushProgram: "Repousser le programme",
    reduceNext: "Réduire la phase suivante",
    extendNext: "Allonger la phase suivante",
    cancel: "Annuler",
    terminateTitle: "Terminer « {name} » ?",
    terminateTonight: "La phase se termine ce soir ; la suivante commence demain.",
    terminateWeek: "La phase se termine à la fin de la semaine.",
    /** Hermann, 16/12/2026 (point 105) ; version glissante [interprétation]. */
    terminateAlreadyWeek: "La phase se termine déjà dimanche.",
    terminateAlreadyTonight: "La phase se termine déjà ce soir.",
    terminateAlreadyOk: "OK",
    draftTitle: "Modifications non enregistrées",
    draftMessage: "Enregistrez ou annulez les modifications avant de terminer la phase.",
    draftSave: "Enregistrer",
    draftDiscard: "Annuler les modifications",
    back: "Retour",
    overflowOne: "Les phases dépassent la fin du programme de 1 jour : prolongez le programme ou réduisez une phase.",
    overflowMany: "Les phases dépassent la fin du programme de {count} jours : prolongez le programme ou réduisez une phase.",
    reasons: {
      fixedEnd: "La date de fin est fixe : elle ne peut pas être déplacée.",
      nextTooShort: "La phase suivante doit garder au moins une période.",
      belowConsumed: "La phase ne peut pas être plus courte que la partie déjà passée.",
      tooShort: "Le programme doit durer au moins deux périodes pour être découpé en phases.",
      previousSingle: "La dernière phase n’a qu’une période : allongez-la pour en ajouter une.",
      pastOrCurrent: "Une phase passée ou en cours ne se supprime pas.",
      invalid: "Cette modification n’est pas possible.",
    },
  },
  /** D-543 (Hermann, 23/11/2026 ; DSF Programmes § 1) : période d'un programme. */
  /** D-694 : thèmes de couleurs des phases (planche Figma 14656:26238). */
  phaseThemes: {
    label: "Thème de couleurs",
    names: {
      DOUX: "Doux",
      NATURE: "Nature",
      OCEAN: "Océan",
      BLEU: "Bleu",
      VIOLET: "Violet",
      ROSE: "Rose",
      SAUGE: "Sauge",
      ARDOISE: "Ardoise",
      TERRACOTTA: "Terracotta",
    },
  },
  period: {
    /** Le mot « au » / « pendant » est une valeur modifiable qui bascule d'un toucher (lot 5, 23/11/2026, y4 ; [menu — remplacé]). */
    // Lot 6 (23/11/2026, y4 — Hermann : « Remplacer "jusqu'au" par "au" »). [« jusqu’au » du lot 5 ter — remplacé.]
    modeDates: "au",
    modeDuration: "pendant",
    /** [interprétation] Libellés d'accessibilité des menus et de la roulette. */
    modeAccessibility: "Fin de la période, {value}",
    countAccessibility: "Durée, {value}",
    unitAccessibility: "Unité de la durée, {value}",
    units: {
      DAY: { one: "jour", many: "jours" },
      WEEK: { one: "semaine", many: "semaines" },
      MONTH: { one: "mois", many: "mois" },
    },
    daysOne: "1 jour",
    daysMany: "{count} jours",
    weeksOne: "1 semaine",
    weeksMany: "{count} semaines",
    /** « 91 jours, soit 13 semaines » ; « 92 jours, soit 13 semaines et 1 jour ». */
    datesInfo: "{days}, soit {weeks}",
    datesInfoRest: "{line} et {rest}",
    endsOn: "Se termine le {date}",
    /**
     * Lot 5, 23/11/2026 (y3 — Hermann : « Jours : « Se termine le… » ; Semaines : « X jours, se termine le… » ; Mois :
     * « X semaines, se termine le… » ») : « 21 jours, se termine le 5 octobre 2026 ».
     */
    endsOnAfter: "{length}, se termine le {date}",
    /** Raccourcir la période : « N créneaux seront supprimés ». [Singulier, Annuler et Confirmer : interprétation.] */
    shortenedOne: "1 créneau sera supprimé",
    shortenedMany: "{count} créneaux seront supprimés",
    shortenedCancel: "Annuler",
    shortenedConfirm: "Confirmer",
    /** [interprétation] Roulette du nombre hors iOS. */
    validate: "Valider",
    /** Lot 3 (PROG 13c) : ligne « Pendant » de la carte unique. */
    during: "Pendant",
  },
  /** « Rattacher une routine existante » (D-549). */
  attach: {
    /** Recette du 23/11/2026 (p4-rattacher) : plusieurs routines à la fois. [« Rattacher une routine » — remplacé.] */
    title: "Rattacher des routines",
    cancel: "Fermer",
    validate: "Rattacher",
    /** Bouton du bas (même patron que « Filtrer N routines »). */
    applyOne: "Rattacher 1 routine",
    applyMany: "Rattacher {count} routines",
    /** Hermann, 23/11/2026 (p4-rattacher) : « X créneaux sur la période, Y en dehors ». */
    slots: "{inside} créneaux sur la période, {outside} en dehors",
    slotsOne: "1 créneau sur la période, {outside} en dehors",
    /** [interprétation] Aucune routine sans programme. */
    empty: "Toutes vos routines appartiennent déjà à un programme.",
    /**
     * D-566 (23/11/2026) : créneaux à venir hors de la période. Contre-recette du 23/11/2026, lot 4 — rattachement (x9, Hermann :
     * « titre : "de ce programme" et non pas "du programme", enlever le point final ») ; modification depuis le Journal (x10 :
     * « Enlever le point final dans le titre de la fenêtre de confirmation »). [« … de la période du programme. » — remplacé.]
     */
    outsideMany: "{count} créneaux sont en dehors de la période de ce programme",
    outsideOne: "1 créneau est en dehors de la période de ce programme",
    outsideManyJournal: "{count} créneaux sont en dehors de la période du programme",
    outsideOneJournal: "1 créneau est en dehors de la période du programme",
    /**
     * Lot 2 des programmes (D-635 ; D-669 A11, O6) : « Ajuster les dates » / « Annuler ». [x9 et x10 : « Les garder dans le
     * calendrier » et « Les supprimer » — remplacés : plus de créneaux hors programme pour une routine rattachée.]
     */
    outsideAdjust: "Ajuster les dates",
    outsideCancel: "Annuler",
    /** D-635, B04 : débordement des deux côtés, comptés séparément. [Formulation : interprétation.] */
    outsideSides: "{before} avant le début, {after} après la fin",
    /** D-635, B21 : routine sans aucune date dans la période. */
    noneTitle: "Aucune séance de cette routine ne tombe dans le programme",
    noneEdit: "Modifier les dates",
  },
  /**
   * Figma « PROG — 13b » (`12848:47353`). Contre-recette du 23/11/2026 (a) : fenêtre de confirmation centrée sur un voile gris,
   * la modale du programme restant ouverte. [Feuille native posée sur la modale — remplacée.]
   */
  // Symbole du suivi de la douleur (20/12/2026) : libellé VoiceOver sur les cartes et en-têtes.
  painSymbol: { active: "Suivi de la douleur activé" },
  consent: {
    title: "Suivi de la douleur",
    /**
     * Lot 4 du 23/11/2026 (x5, Hermann) : texte recopié tel quel (« demandés » : accord signalé, non corrigé). [« Une échelle de
     * douleur et la zone concernée vous seront demandées avant et après les séances des programmes qui activent ce suivi. » —
     * remplacé.]
     */
    body: "Une échelle de douleur et la zone concernée vous seront demandés avant et après chaque séance exécutée dans ce programme",
    note: "Ces relevés restent sur votre téléphone et ne sont jamais interprétés. Vous pouvez retirer votre accord et effacer vos relevés à tout moment dans Profil › Confidentialité.",
    cancel: "Annuler",
    allow: "Autoriser",
  },
  /** CE-PRF-01 (Figma « Profil — Confidentialité » `12839:4036`). */
  privacy: {
    tab: "Confidentialité",
    painTitle: "Suivi de la douleur",
    /** Spécification §5.4 : sans accord, « non utilisé », sans réglage. */
    painUnused: "Non utilisé",
    grantedOn: "Accordé le {date}",
    usedByNone: "Utilisé par aucun programme",
    usedByOne: "Utilisé par 1 programme · {names}",
    usedByMany: "Utilisé par {count} programmes · {names}",
    withdraw: "Retirer mon accord",
    erase: "Effacer mes relevés",
    painNote:
      "Le suivi s’active dans un programme. Retirer votre accord le désactive dans tous les programmes ; les relevés restent sur votre téléphone, jamais interprétés, jusqu’à leur effacement.",
    /** [interprétation] Confirmations (« Effacer mes relevés demande une confirmation »). */
    eraseConfirmTitle: "Effacer mes relevés",
    eraseConfirmMessage: "Tous vos relevés de douleur seront supprimés de ce téléphone.",
    eraseConfirm: "Effacer",
    /**
     * Contre-recette du 23/11/2026 (constat b, Hermann) : « Retirer mon accord » demande une confirmation qui nomme les
     * programmes concernés. Message : texte de Hermann, « rapporté » accordé. Titre et libellé d'action : [interprétation].
     */
    withdrawConfirmTitle: "Retirer mon accord",
    withdrawConfirmMessage:
      "L’information de douleur rapportée avant et après l’exécution d’une séance ne sera plus mesurée ni partagée dans les programmes suivants : {names}",
    withdrawConfirm: "Retirer",
    withdrawFailed: "L’accord n’a pas pu être retiré.",
    communityTitle: "Partage communautaire",
    visibleExecutions: "Mes nouvelles exécutions sont visibles",
    visibleExecutionsHint: "Rendez-en une privée à tout moment",
    pseudo: "Pseudo",
    pseudoValue: "@hermann — visible par tous",
    displayName: "Nom d’affichage",
    displayNameValue: "Privé",
    profile: "Profil",
    profileValue: "Visible par vos amis",
    painReadings: "Relevés de douleur",
    painReadingsValue: "Jamais partagés",
    communityNote: "Les exécutions réalisées avant l’activation de la communauté ne sont jamais partagées.",
    /** Mission PROG-CAT-01 §5. */
    unavailable: "Disponible avec la gestion des comptes",
    cancel: "Annuler",
  },
  /**
   * Lot 5 — paliers d'une routine (CE-PROG-04 ; Figma PROG 14 `13973:25338`, PROG 14b `13993:25406` ; plan détaillé § 4) :
   * « franchi », jamais « validé ». Libellés absents de Figma marqués [interprétation].
   */
  levels: {
    title: "Paliers",
    // D-713 (Hermann, 21/12/2026 ; Figma PROG 14) : section « Planification » en tête du tableau.
    planning: {
      section: "Planification",
      repetition: "Répétition",
      weekdays: "Jours",
      weeksShort: "{n} sem.",
      daysShort: "{n} j",
      daysCount: "{n} j",
      allDays: "Tous",
      unitDays: "jours",
      unitWeeks: "semaines",
      unitSpoken: "Unité : {unit}",
      selectedDays: "Jours du palier {rank}",
      // Hermann, 21/12/2026 (Figma PROG 14b) : paramètres de Planification dans « Paramètres suivis ».
      grid: "Grille des séances",
    },
    cancel: "Annuler",
    save: "Enregistrer les paliers",
    activeSince: "{program} · palier {rank} actif depuis le {date}",
    activeSinceNoProgram: "Palier {rank} actif depuis le {date}",
    /** [interprétation] Aucun palier encore. */
    none: "Aucun palier",
    // Recette du 15/12/2026 (Hermann : « Écran palier : changer le texte "Passer au palier suivant" par "Paliers déclenchés" »).
    passNext: "Paliers déclenchés",
    natures: { MANUAL: "Manuel", DURATION: "Durée", SESSIONS: "Séances", PHASE_TRANSITION: "Par phase" },
    /** [interprétation] Choix de la règle de passage (feuille d'actions). */
    natureChoices: {
      MANUAL: "Manuellement",
      DURATION: "Après une durée définie",
      SESSIONS: "Après N séances",
      // D-699 (Hermann, 14/12/2026) : « Au début de chaque phase » remplace « À la transition de phase ». [« En début de phase », livré le
      // 14/12/2026 avant D-699 — remplacé.]
      // D-705 (Hermann, 17/12/2026) : « Par phase ». [« Au début de chaque phase » (D-699) — remplacé.]
      PHASE_TRANSITION: "Par phase",
    },
    // Recette du 27/12/2026 (Hermann) : dernière ligne du tableau « + Ajouter un paramètre ». [« + Paramètre » (en-tête) — remplacé.]
    addParameter: "+ Ajouter un paramètre",
    reference: "Réf.",
    levelColumn: "P{rank}",
    active: "actif",
    passAfter: "Passage après",
    /** Hermann, 14/12/2026 : intitulé de la ligne du passage selon le critère ; ligne absente en passage manuel. [Remplacé le 17/12/2026 par D-705.] */
    passRow: { DURATION: "Durée", SESSIONS: "Nb de séances", PHASE_TRANSITION: "Phase" },
    /** D-705 (Hermann, 17/12/2026) : une seule lecture, la durée de chaque palier, dans tous les modes. */
    durationRow: "Durée du palier",
    /** D-708 (Hermann, 18/12/2026) : chaque palier porte ce qui le déclenche ; « 0 séance » : P1 dès le début. [« Durée du palier », « Jusqu’au passage », « Jusqu’à la fin » — remplacés.] */
    triggerRow: "Déclenchement",
    triggerManual: "Manuel",
    /** D-719 (registre ch. 07, 26/12/2026) : premier palier de chaque cycle ; ligne « Cycle » au-dessus des en-têtes (« C1 » quand la place manque). */
    cycleRow: "Cycle",
    cycleColumn: "Cycle {n}",
    cycleColumnShort: "C{n}",
    durationSessionNone: "0 séance",
    durationSessionOne: "1 séance",
    durationSessions: "{count} séances",
    // Hermann, 19/12/2026 : « Semaines en entiers, jours aussi, les deux sur deux lignes ». [« {count} j », « {count} sem. » — remplacés.]
    durationDayNone: "0 jour",
    durationDayOne: "1 jour",
    durationDays: "{count} jours",
    durationWeekNone: "0 semaine",
    durationWeekOne: "1 semaine",
    durationWeeks: "{count} semaines",
    durationManual: "Jusqu’au passage",
    /** D-705 : dernier palier, sans passage (D-668), dans tous les modes. */
    durationLast: "Jusqu’à la fin",
    /** D-705, Par phase : palier sur plusieurs phases (« Marche → Course »), palier impossible à atteindre et message sous la matrice. */
    durationPhases: "{first} → {last}",
    durationUnreached: "Non atteint",
    unreached: "La routine se termine avant P{rank} : supprime un palier ou prolonge la routine.",
    /** D-699 : passage d'un palier associé à une phase, « Au début de Renforcement ». */
    passPhase: "Au début de {name}",
    legend: "* Palier actif     ▲ plus difficile     ▼ plus facile     Palier grisé : franchi",
    // D-711 (20/12/2026) : rappel gris sous le tableau, programme en cycles.
    deloadSeries: "Semaines allégées : séries −{n} % du palier en cours.",
    // Recette du 25/12/2026, point G (Hermann : « Oui tous les deux pour être cohérent. »). [« Semaines allégées : en pause. » — remplacé.]
    deloadPause: "Semaines allégées : aucune séance.",
    activeMark: " *",
    // Recette du 27/12/2026 (Hermann : « mettre "+ Palier" ») : en-tête de la colonne des libellés. [« + Ajouter un palier » (sous le tableau) — remplacé.]
    addLevel: "+ Palier",
    /** D-705, Par phase : ajout grisé faute de phase. */
    noPhaseLeft: "Plus de phase disponible avant la fin de la routine",
    /** Hermann, 19/12/2026 : paliers sans paramètre suivi, enregistrement impossible. */
    noParameter: "Ajoute un paramètre pour enregistrer les paliers.",
    modified: "modifié",
    none_value: "—",
    noLoad: "Sans",
    failure: "Échec",
    seriesCount: "{count} séries",
    days: "jours",
    weeks: "sem.",
    sessions: "séances",
    /** [interprétation] Matrice vide. */
    empty: "Ajoutez un paramètre pour le faire évoluer d’un palier à l’autre.",
    parameters: {
      SERIES_COUNT: "Séries",
      TARGET_REPETITIONS: "Objectif (rép.)",
      TARGET_DURATION: "Objectif (durée)",
      TARGET_DISTANCE: "Objectif (distance)",
      SERIES_TABLE: "Séries variables",
      LOAD: "Charge",
      PAUSE: "Pause / séries",
      ROUNDS: "Tours",
      MOVEMENT: "Niveau",
      durationSeconds: "Durée",
      blockSeconds: "Durée du bloc",
      incrementPerRound: "Incrément par tour",
      timeCapSeconds: "Temps limite",
      intervalSeconds: "Intervalle",
      windowSeconds: "Fenêtre",
    },
    /** Noms longs des réglages dans « Paramètres suivis » (Figma PROG 14b). */
    parameterNames: {
      SERIES_COUNT: "Séries",
      TARGET_REPETITIONS: "Objectif (répétitions)",
      TARGET_DURATION: "Objectif (durée)",
      TARGET_DISTANCE: "Objectif (distance)",
      LOAD: "Charge",
      PAUSE: "Pause entre les séries",
      ROUNDS: "Nombre de tours",
      MOVEMENT: "Niveau du mouvement",
    },
    /** Lot 5 (C46 ; Hermann, 14/12/2026) : niveau du mouvement dans sa famille — cellule et feuille d'actions. */
    movementLevel: "Niv. {rank}",
    movementLevelOption: "Niveau {rank} · {name}",
    movementLevelTitle: "Niveau du mouvement",
    circuit: "Circuit",
    cycle: "Cycle",
    /** [interprétation] Actions d'une colonne de palier (feuille d'actions). */
    levelActions: "Palier {rank}",
    insertAfter: "Insérer un palier après",
    removeLevel: "Supprimer le palier",
    trackedTitle: "Paramètres suivis",
    trackedSubtitle: "Réglages qui évoluent d’un palier à l’autre",
    trackedNone: "Aucun réglage suivi",
    trackedCancel: "Revenir aux paliers",
    trackedSave: "Valider les paramètres suivis",
    /**
     * D-727 (Hermann, 29/12/2026 ; Figma PROG 14d) : « Choisir les paramètres » (création des paliers) — titre seul, croix, « Valider »
     * fixe en bas ; une seule ligne « Nombre de tours » (circuit) ou « Nombre de passages » (cycle).
     */
    chooseTitle: "Choisir les paramètres",
    chooseCancel: "Abandonner la création des paliers",
    chooseValidate: "Valider",
    /**
     * Hermann, 29/12/2026 : « une ligne par circuit, sans retrait, placée juste avant les mouvements de ce circuit : « Nombre de tours ·
     * <titre du circuit> » (« Circuit 1 », « Circuit 2 »… si le circuit n'a pas de titre) » ; cycles : « Nombre de passages · <titre du
     * cycle> » ; AMRAP et EMOM : « Durée · <circuit> ». [« Nombre de passages » seul, en tête de la séance — remplacé.]
     */
    chooseRounds: "Nombre de tours · {name}",
    choosePasses: "Nombre de passages · {name}",
    chooseDuration: "Durée · {name}",
    /**
     * Hermann, 29/12/2026 : « AMRAP en plusieurs blocs : […] « Durée par bloc · <circuit> » (« Durée · <circuit> » pour un AMRAP d'un
     * seul bloc), dans « Choisir les paramètres » comme dans la matrice » ; « EMOM : oui, même libellé et même unité partout. La
     * matrice affiche une durée (« 12 min ») ». [Matrice : « Durée du bloc » (AMRAP), « Tours » (EMOM) — remplacés.]
     */
    chooseDurationPerBlock: "Durée par bloc · {name}",
    blockDurationEach: "Durée par bloc",
    blockDurationSingle: "Durée",
    emomDuration: "Durée",
    emomMinutes: "{count} min",
    circuitNumbered: "Circuit {n}",
    cycleNumbered: "Cycle {n}",
    saveFailed: "Les paliers n’ont pas pu être enregistrés.",
    wheel: "{label}, {value}",
    /** Étape 5D : ligne « Paliers [Aucun | synthèse] » (plan détaillé § 4) ; synthèse [interprétation]. */
    row: "Paliers",
    rowNone: "Aucun",
    /**
     * Recette du 15/12/2026, constat f (Hermann : « Texte de la ligne Paliers : remplacer "Palier 1 sur N" par quelque chose comme
     * "N paliers définis, P #1 actif" ») [interprétation : « P1 » comme l'en-tête de colonne du tableau]. [« Palier {rank} sur
     * {count} » — remplacé.]
     */
    summary: "{count} paliers définis · P{rank} actif",
    summaryOneActive: "1 palier défini · P1 actif",
    summaryWaiting: "{count} paliers",
    summaryOne: "1 palier",
    rowAccessibility: "Paliers : {value}",
    edit: "Modifier",
    /** Journal : palier actif et passage manuel ; Agenda : mention sans action. */
    journalLevel: "Palier {rank} sur {count}",
    passManually: "Passer au palier suivant",
    lastLevel: "Dernier palier",
    agendaLevel: "Palier {rank}/{count}",
    /**
     * Recette du 17/12/2026 (autres remarques, b — Hermann : « écrire sur la troisième ligne de la carte, aligné à droite "1er palier
     * sur N" / "2e palier sur N", ou "2nd palier sur 2", "er", "e", et "nd" en exposant ») : rang, exposant, suite.
     */
    cardFirst: "er",
    cardOther: "e",
    cardSecondOfTwo: "nd",
    cardRest: " palier sur {count}",
  },
  /**
   * D-704 (Hermann, 15/12/2026) : page « Nouveau programme » (Figma PROG 12 `14841:27036`) et carte de création (PROG 13i, 13j).
   * Hermann, 19/12/2026 : Blocs et Objectif date affichés, inactifs, jusqu'à leur spécification.
   */
  newProgram: {
    title: "Nouveau programme",
    close: "Fermer sans créer de programme",
    free: "Programme libre",
    freeUsage: "Des phases à composer librement",
    freePhase: "Phase 1",
    /** D-704 (20/12/2026) : Reprise. */
    recovery: "Reprise",
    recoveryUsage: "Revenir après une blessure, étape par étape",
    recoveryPhases: ["Mobilité", "Renfo.", "Retour"],
    recoveryNames: ["Mobilité", "Renforcement", "Retour au sport"],
    blocks: "Blocs",
    blocksUsage: "Enchaîner volume, intensité et pic de forme",
    blocksPhases: ["Volume", "Intensité", "Pic"],
    blocksNames: ["Volume", "Intensité", "Pic de forme"],
    // D-704 (20/12/2026) : « Cycles avec allègement » [« Cycles avec décharge » — remplacé : en rééducation, « décharge » veut dire « sans appui »].
    deload: "Cycles avec allègement",
    deloadUsage: "3 semaines de charge, 1 semaine allégée, répétées",
    deloadLoad: "Charge",
    deloadShort: "A",
    targetDate: "Objectif date",
    targetDateUsage: "Être prêt le jour J, phases calculées à rebours",
    targetDatePhases: ["Base", "Dévelop."],
    targetDateDay: "Jour J",
    targetDateNames: { base: "Base", development: "Développement", taper: "Affûtage", single: "Préparation" },
    /** PROG 13l : aide sous la ligne Fin. */
    targetDateHint: "Jour J : les phases sont calculées à rebours.",
    unavailable: "{name}, bientôt disponible",
    startFrom: "Ou partir de",
    template: "Utiliser un modèle",
    templateUsage: "Séances et volumes fournis par Kodjo",
    copy: "Partir d’un de mes programmes",
    copyUsage: "Dupliquer un programme existant",
    /** [Interprétation] Écran de la liste des programmes à dupliquer : titre, liste vide, échec. */
    copyTitle: "Partir d’un programme",
    copyEmpty: "Aucun programme à dupliquer.",
    copyFailed: "Les programmes n’ont pas pu être chargés.",
    /** Carte de création (PROG 13j). */
    cardCancel: "Revenir aux formats",
    cardValidate: "Valider",
    name: "Nom",
    cycles: "Nombre de cycles",
    /**
     * D-704, Cycles avec allègement (Hermann, 22/12/2026 : « on ne parle plus de phase pour ce type de programme ») : « Période »
     * (« Semaine » ou « N jours », « Unité de durée des cycles. »), « Semaines de charge » / « Périodes de charge » (nombre seul,
     * « Puis 1 semaine allégée. »). [« Rythme des phases », « Charge », « Suivie d’une semaine allégée. » — remplacés.]
     */
    cyclePeriod: "Période",
    cyclePeriodWeek: "Semaine",
    cyclePeriodHint: "Unité de durée des cycles.",
    load: "Charge",
    loadWeeks: "Semaines de charge",
    loadPeriods: "Périodes de charge",
    loadHintWeek: "Puis 1 semaine allégée.",
    loadHintPeriod: "Puis 1 période allégée.",
    loadPhase: "Charge {n}",
    deloadPhase: "Allégée {n}",
  },
} as const;
