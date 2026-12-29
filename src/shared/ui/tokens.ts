/**
 * Design tokens canoniques du MVP.
 *
 * Source : docs/Specifications-fonctionnelles/12 – Architecture technique,
 * « Design tokens canoniques ».
 */

/**
 * Valeurs canoniques partagées — chacune correspond à une variable
 * sémantique Figma (`KODJO / Sémantiques`, relevé direct du 07/10/2026,
 * mission d'alignement DSF). Les tokens d'usage ci-dessous qui portent le
 * même rôle visuel en sont des alias : deux valeurs voisines ne coexistent
 * plus pour un même rôle.
 */
const canonical = {
  primary: "#0508E5",
  primarySoft: "#8283F2",
  surface: "#F5F7FA",
  surfaceSubtle: "#F9FAFC",
  textPrimary: "#141414",
  textSecondary: "#595E66",
  textLabel: "#46464C",
  border: "#E0E3E8",
  danger: "#D92D20",
  mediaBorder: "#CDCEFA",
} as const;

export const colors = {
  primary: canonical.primary,
  selection: "#5F60EE",
  selectionSurface: "#E5F0FF",
  background: "#FFFFFF",
  surface: canonical.surface,
  surfaceSubtle: canonical.surfaceSubtle,
  textPrimary: canonical.textPrimary,
  textSecondary: canonical.textSecondary,
  // Alignement DSF 07/10 (D7) : `color/icon-neutral` est un alias Figma de
  // `color/text-secondary` — l'ancienne valeur `#5C636E` est historique.
  iconNeutral: canonical.textSecondary,
  // `color/text-label` — libellés et message de dialogue (D3).
  textLabel: canonical.textLabel,
  border: canonical.border,
  // D7/D8 : `color/divider` est un alias Figma de `color/border` ; les deux
  // noms coexistent, l'ancienne valeur `#DBE0E8` est historique.
  divider: canonical.border,
  // `color/cards/border` — bordure renforcée (choix de silhouette du Profil).
  cardsBorder: "#CCD1E0",
  // PRE-8 (epic E, E.2 et E.3 ; relevé DSF Catalogue des séances du 27/10) : bordure de la carte
  // archivée (`color/cards/archive-border`), titre (`color/observed/14171c`) et lignes grisées de la
  // composition déployée (`color/observed/80858c`), portée Catalogue des séances.
  cardsArchiveBorder: "#D9D9D9",
  catalogueSessionTitle: "#14171C",
  catalogueSessionMuted: "#80858C",
  // D-640 (ex-D-620 de la branche docs, 02/12/2026 ; DSF En-têtes de Circuit et de Cycle §3) : durées des en-têtes de Circuit
  // et de Cycle, totaux indicatifs, en gris ton sur ton avec leur fond — `rgb(172,175,194)` sur le Circuit, `rgb(150,154,182)`
  // sur le Cycle. Les durées des cartes restent en noir.
  circuitDurationMuted: "#ACAFC2",
  cycleDurationMuted: "#969AB6",
  // `color/primary-soft` — décor, jamais un fond portant du texte blanc de
  // taille normale.
  primarySoft: canonical.primarySoft,
  // `color/media/surface` (alias Figma de `color/surface`) et
  // `color/media/border`.
  mediaSurface: canonical.surface,
  mediaBorder: canonical.mediaBorder,
  // Fond lavande du stepper ouvert (`DSF / Controls / Stepper / Profil`,
  // `5544:4732`, variable Figma `color/observed/f2f2ff`) — valeur observée,
  // sans token sémantique Figma à ce jour.
  stepperSurface: "#F2F2FF",
  disabled: "#BEC2CC",
  snackbar: "#292B33",
  // Recette 2 (T-58, 12/10) : fond de l’action d’un message temporaire —
  // blanc « transparent à 90 % » (opacité 10 %) ; le texte blanc reste lisible.
  snackbarActionSurface: "rgba(255, 255, 255, 0.1)",
  positive: "#4F9F83",
  warning: "#FF8D28",
  danger: canonical.danger,
  dangerSurface: "#FFF1F0",
  // R4 (`[ChatGPT] REWORK04 IMPLEMENTATION AUTHORIZED — DESIGN COMPLEMENTS
  // REVIEWED`, 2026-09-03 ; `12 – Architecture technique.md`, tokens
  // `color.wheelAction*`) : actions Annuler/Valider de la roulette
  // compacte. Alias sémantiques explicites — `wheelActionCancelBackground`
  // = `surface`, `wheelActionValidateBackground` = `primary`,
  // `wheelActionCancelIcon` = `textPrimary` — jamais réutilisés en dur via
  // le nom du token primitif, pour exprimer l'intention au point d'usage.
  wheelActionCancelBackground: "#F5F7FA",
  wheelActionValidateBackground: "#0508E5",
  // REWORK07B (`[ChatGPT] PLAN_APPROVED — REWORK07B — contrôles canoniques
  // + structure Tour`, 2026-09-04) : `PickerToolbar` (`DurationWheelPicker
  // .tsx`) consomme désormais les actifs SVG canoniques (`wheel-action-
  // cancel.svg`/`wheel-action-validate.svg`, `3089:81`/`3089:83`) au lieu
  // des glyphes Unicode `✕`/`✓` — leur couleur est portée nativement par
  // le tracé du SVG (identique à ces valeurs), sans `tintColor` requis.
  // Ces deux tokens n'ont donc plus de consommateur direct dans le code,
  // mais sont conservés pour la traçabilité DSF (`color.wheelAction*Icon`,
  // registre `12 – Architecture technique.md`) et une éventuelle
  // réutilisation future (ex. `tintColor` sur un contexte non standard).
  wheelActionCancelIcon: "#141414",
  wheelActionValidateIcon: "#FFFFFF",
  // REWORK07B (`[ChatGPT] PLAN_APPROVED — REWORK07B — contrôles canoniques
  // + structure Tour`, 2026-09-04 ; `12 – Architecture technique.md`,
  // « Anatomie canonique — Nombre de tours ») : fond bleu propre à la
  // **structure extérieure** de `Composition / Tour Section` (`3067:270`)
  // — distinct de `selectionSurface` (`#E5F0FF`), jusqu'ici réutilisé par
  // erreur pour ce rôle alors que la source canonique documente `#CDCEFA`.
  // Alignement DSF 07/10 : alias de `mediaBorder` (même valeur Figma).
  tourSurface: canonical.mediaBorder,
  // REWORK09 (mission directe utilisateur, 2026-09-04, « CORRECTIONS
  // CONNEXES DÉJÀ VALIDÉES — COMPOSITION » ; `12 – Architecture
  // technique.md`, `color.sessionNameBorder`) : liseré du champ `Nom de la
  // séance` (`Session / Name Field — Source exact`, `2537:1480`) sur la
  // surface colorée de Composition — variable Figma canonique
  // `color/session-name-border` (`VariableID:3163:4015`), jamais une
  // couleur locale en dur.
  sessionNameBorder: "#FFFFFF",
  // REWORK09, point 6/7 « Rangée compacte des paramètres » — `Activity /
  // Parameter Row — Source exact` : fond du cadre compact englobant
  // (`#f6f6ff`), liseré des contrôles `Forms / Select Field` (`#dbdbe5`),
  // texte de valeur (`#14171c`) et libellé de colonne (`#1f1f26`) — quatre
  // valeurs canoniques distinctes vérifiées directement sur les nœuds
  // Figma `1992:9166`/`1992:9246`, aucune ne coïncidant avec un token
  // existant.
  //
  // Alignement DSF 07/10 (D3) : ramenées aux tokens canoniques
  // (`mediaSurface`, `divider`, `textPrimary`) — les anciennes valeurs
  // `#F6F6FF`/`#DBDBE5`/`#14171C`/`#1F1F26` sont historiques.
  exerciseParameterCardBackground: canonical.surface,
  exerciseParameterControlBorder: canonical.border,
  exerciseParameterValueText: canonical.textPrimary,
  exerciseParameterLabelText: canonical.textPrimary,
  // REWORK10 (`[ChatGPT] CHANGES_REQUESTED — REWORK10 — dialogue
  // d'abandon de création`, 2026-09-04) : `Overlay / Decision Dialog`
  // (`2590:2961`, instance `2591:3083` sur la frame CE-T01-08 `2028:11298`)
  // — six valeurs canoniques vérifiées directement sur ce nœud, aucune ne
  // coïncidant avec un token existant (notamment le rouge destructif,
  // `#E62B1E`/`#DB2E2E`, distinct de `color.danger`, `#D92D20`, déjà
  // utilisé ailleurs pour un rouge différent).
  //
  // Alignement DSF 07/10 (D3) : titre → `textPrimary`, message →
  // `textLabel`, fond neutre → `surface`, rouge destructif → `danger`
  // (`DSF / Overlays / Confirmation` `5544:6095` lie désormais le bouton
  // destructif à `color/danger`). `dialogNeutralActionText` reste `#292E38`
  // (exception explicite de D3).
  dialogTitleText: canonical.textPrimary,
  dialogMessageText: canonical.textLabel,
  dialogNeutralActionBackground: canonical.surface,
  dialogNeutralActionText: "#292E38",
  dialogDestructiveActionBackground: canonical.danger,
  dialogDestructiveActionBorder: canonical.danger,
  // REWORK12-bis (`[ChatGPT] Applique impérativement le protocole KODJO
  // actif...`, 2026-09-04, complétion REWORK12 après mise à jour Figma/
  // documentaire) : fond de la « Zone bleue — Contexte séance et nom de
  // l'activité » (`3261:4151`, vérifié directement) — `#F7F7FF`, distinct
  // d'un demi-point de `exerciseParameterCardBackground` (`#F6F6FF`) mais
  // conservé comme token propre : rôle sémantique différent (bandeau de
  // contexte plein écran vs cadre compact de paramètres), jamais réutilisé
  // à tort l'un pour l'autre.
  //
  // Alignement DSF 07/10 (D3) : ramené à `surface` ; l'ancienne valeur
  // `#F7F7FF` est historique.
  exerciseContextBandBackground: canonical.surface,
  // Voile modal UNIQUE (complément d'alignement du 07/10, ajout A) :
  // variable Figma `color/overlay/scrim` = `#1F2129` à 34 %, pour tous les
  // voiles existants (dialogues de décision, feuilles de sélection,
  // roulettes, options de création). Remplace l'ancienne approximation
  // `rgba(20, 20, 20, 0.5)`. Ne pas confondre avec
  // `compositionDraggedCardShadow` (`color/overlay-scrim`, `#14171F` plein),
  // réservé à la teinte d'ombre de la carte déplacée.
  overlayScrim: "rgba(31, 33, 41, 0.34)",
  // Contrôle segmenté standard (`DSF / Controls / Segmenté`, variante
  // `Deux options — 1 sélectionné` `7388:13779`, ajout C) : cadre blanc à
  // 50 % (`color/background` `2290:54`, opacité du remplissage 0,5 — jamais
  // une opacité du conteneur) et fond des options inactives `#EAEAFF`
  // (peinture locale du maître, sans variable Figma).
  segmentedSurface: "rgba(255, 255, 255, 0.5)",
  segmentedInactiveSurface: "#EAEAFF",
  // Recette PRE-3 (X-1, D-341, 12/10) — variante « Paramètres » du segmenté,
  // figés 6407-9805 et 6665-26185 : cadre blanc à contour #DBDEE3, options
  // inactives #FCFCFE, sous-titre de l’option sélectionnée #E0E3FF.
  parametersSegmentedBorder: "#DBDEE3",
  parametersSegmentedOption: "#FCFCFE",
  selectionSubtitle: "#E0E3FF",
  // Recette PRE-3 (X-3, 12/10) — zone de contexte de Créer/Modifier un exercice
  // (« Zone bleue » figée 3542:4656 ; ch. 12 « #EAEAFF→transparent ») et fond du
  // groupe Séries variables (figé 6665:24616). Distincts de
  // `exerciseContextBandBackground`, que la Composition continue d’utiliser.
  exerciseEditorContextBand: "#EAEAFF",
  // PRE-8, correction UX « clavier » (27/10) : surface de la couche éditable de la fiche Mouvement
  // lorsqu'elle passe devant le média — blanc à 90 % (recette du 27/10 : « légèrement plus translucide »).
  movementEditableSurface: "rgba(255, 255, 255, 0.9)",
  // PRE-8 (27/10) : bouton de lecture du gabarit photo (Figma `7872:14696`) — voile blanc 22 %,
  // contour blanc 35 %, sur le verre natif iOS 26.
  mediaPlaySurface: "rgba(255, 255, 255, 0.22)",
  mediaPlayBorder: "rgba(255, 255, 255, 0.35)",
  variableSeriesGroupSurface: "#F3F3F6",
  // T01-S09, correction VISUAL (2e contre-recette suivante, commentaire de
  // revue post-`1f28a09`) — `Controls / Disclosure — Source exact`
  // (`12 – Architecture technique.md`, `2537:1033` `State=Collapsed` /
  // `2537:1038` `State=Expanded`), quatre valeurs canoniques vérifiées
  // directement sur ces nœuds, aucune ne coïncidant avec un token existant
  // (notamment `#FBFCFF`, distinct d'un demi-point de `colors.background`,
  // `#FFFFFF`) — remplace l'ancien cadre non sourcé de `SessionCard.tsx`
  // (`colors.tourSurface`/opacité `0.45`, jamais documentés pour ce
  // contrôle).
  //
  // Alignement DSF 07/10 : `DSF / Controls / Disclosure` (`5544:4650`) porte
  // TOUJOURS `#FBFCFF`, `#D6D9E3` et `#8282F2` (variables `color/observed/…`,
  // relevé direct) — Figma faisant foi pour le rendu, ces trois valeurs ne
  // sont pas ramenées à `surfaceSubtle`/`divider`/`primarySoft` comme le
  // proposait l'annexe A.3 du brief. Seule la bordure déployée, liée dans
  // Figma à une variable de même valeur que `color/primary-soft`, en devient
  // l'alias.
  disclosureBackground: "#FBFCFF",
  disclosureBorderCollapsed: "#D6D9E3",
  disclosureBorderExpanded: canonical.primarySoft,
  disclosureChevronCollapsed: "#8282F2",
  // T02-S01 — état transitoire `Composition d'une séance — Appui long —
  // carte soulevée` (`3518:4576`/`3518:4621`), valeurs littéralement
  // documentées par D-129 et `13 – Contrats d'écran.md` (CE-T02-02) : la
  // carte soulevée reçoit le fond `#F7F7FF` (déjà porté par
  // `exerciseContextBandBackground`, RÉUTILISÉ tel quel plutôt que dupliqué
  // — même valeur, D-129 la décrit d'ailleurs comme « repris du bandeau
  // supérieur »), un contour `1` point `#D1D1D6` et une ombre périphérique
  // `#14171F` à `22 %`. Ces deux dernières valeurs n'ont aucun équivalent
  // parmi les tokens existants (`border` = `#E0E3E8`, `textPrimary` =
  // `#141414`), d'où deux tokens propres.
  compositionDraggedCardBorder: "#D1D1D6",
  compositionDraggedCardShadow: "#14171F",
  // PRE-8, recette A/B (B04, D04, B11 ; Figma `Carte — Mouvement`, `10579:21580`, `10465:23141`) :
  // description des cartes, ombre des cartes et de la navigation, fond des actions d'ajout de
  // Niveau, archivage, filet de famille, feuilles de pile, champ Rechercher.
  movementCardDescription: "#7A7A80",
  movementCardShadow: "#1A1A26",
  // Grille du catalogue des Mouvements (Figma `12530:27177`, 16/11/2026) : nom de la carte de grille (`#14171c`).
  movementGridCardName: "#14171C",
  // Liseré de la pile déployée en grille (Figma `12478:26998`) : bleu KODJO à 60 %.
  movementGridRail: "rgba(5, 8, 229, 0.6)",
  movementLevelAction: "#8C8C94",
  movementArchiveAction: "#F08C33",
  movementFamilyRail: "rgba(5, 8, 229, 0.35)",
  movementPileLeafBorder: "#E0E3ED",
  searchFieldSurface: "#F3F4F9",
  // D-501 (Hermann, 06/11/2026 ; KODJO-Catalogues-cartes-modales-2026-11-06 §3) : couleurs propres à chaque
  // catalogue — `color/catalogue/{mouvements,seances,programmes}/{context,background}` (« KODJO / Sémantiques »).
  // `…Context` : zone de contexte et onglet sélectionné ; `…Background` : fond d'écran, barre d'état, en-tête fixe.
  // Programmes : jetons prêts, aucun écran.
  // D-501 révisée (Hermann, 08/11/2026) : fond = 40 % de la couleur de contexte sur blanc ; contexte des Mouvements
  // #DDEBFF. [Avant : Mouvements #E5F0FF / #F7FAFF, fond des Séances #F8F8FF, des Programmes #FAF8FF — remplacé.]
  catalogueMovementsContext: "#DDEBFF",
  catalogueMovementsBackground: "#F1F7FF",
  catalogueSessionsContext: "#EAEAFF",
  catalogueSessionsBackground: "#F7F7FF",
  // D-722 (27/12/2026, Figma `15972:29645`) : pastille de dimension active (fond, trait de la croix), menu ancré (filet du pied, compteur).
  filterPillActiveSurface: "#E8EBFF",
  filterPillSeparator: "rgba(5, 8, 229, 0.35)",
  filterMenuDivider: "#E5E8F2",
  filterMenuCount: "#6B7080",
  // D-723 (Figma `15797:31248`) : pastille Spécialité de la carte (fond, liseré) et durée de la capsule de Démarrer.
  filterChipSurface: "#F9FAFC",
  filterChipBorder: "#E0E3E8",
  sessionDurationText: "#141414",
  // D-600 (25/11/2026) : case « +N » de la mosaïque de la carte de séance (Figma `13169:28168` / `13169:28169`).
  sessionMosaicCounterSurface: "#E3E6F2",
  sessionMosaicCounterText: "#404573",
  catalogueProgramsContext: "#EFE8FF",
  // Tableau de bord du programme (Hermann, 29/12/2026, DSF § 9 et § 10) : textes du manqué en orange foncé, lisible en petit sur fond blanc
  // (les barres gardent l'orange des graphiques) ; pied de carte des actions de l'écran Adhérence, lavande clair.
  missedText: "#B45309",
  adherenceActionSurface: "#F4F3FF",
  catalogueProgramsBackground: "#F9F6FF",
  // D-509 : bandeau de contexte des écrans hors catalogue (Composition, fiche Mouvement…) — #EAEAFF prévu par le
  // chapitre 06 ; `selectionSurface` reste réservé aux éléments sélectionnés.
  contextBand: "#EAEAFF",
  // Recette du 27/12/2026 (Hermann, « Planifier un parcours » et « Paliers ») : « Gris système clair iOS (systemGroupedBackground) —
  // #F2F2F7 », point de transition et bas du dégradé de fond des feuilles (`SheetGradient`). Gris froid, de la même famille bleutée que
  // `contextBand` (#EAEAFF) et que les cadres `surfaceSubtle` (#F9FAFC), qui s'en détachent.
  groupedBackground: "#F2F2F7",
  // D-510 : `color/status/positive-text` — fond du badge « New » du catalogue des mouvements.
  statusPositiveText: "#1F804F",
  // Recette iPhone du 07/11/2026 (Hermann, constat G) : fond désactivé unique de tous les interrupteurs,
  // gris distinct du fond d'écran blanc et des cadres `surface` (le gris système iOS se confondait avec eux).
  switchTrackOff: "#C2C7CF",
  // D-599 (24/11/2026, Figma « P-Calendrier — Semaine — Icônes d’état (essai) » `13149:26608` et légende `13149:26915`) :
  // teintes de cadre de l’Agenda (même contraste, seule la teinte change) et couleurs des icônes d’état.
  agendaStartFrame: "#E0E4F5",
  agendaStartBar: "#8F9BCC",
  agendaLateFrame: "#F5E0E0",
  agendaLateBar: "#CC8F8F",
  agendaDoneFrame: "#E0F5E8",
  agendaDoneBar: "#8FCCA8",
  // Recette du 24/11/2026 (Hermann : « les couleurs orange des cadres ressemblent à du marron, mieux s'aligner avec le orange
  // du symbole partielle ») : teinte de #F58C1A, saturée. [#F5EBE0 / #CCAD8F de Figma — remplacés.]
  agendaPartialFrame: "#FDE9D3",
  agendaPartialBar: "#F4B571",
  agendaDeletedFrame: "#F0F0F5",
  agendaDeletedBar: "#B8BAC9",
  agendaIconStopped: "#CC3838",
  agendaIconCompleted: "#1A995C",
  agendaIconPartial: "#F58C1A",
  agendaIconPartialTrack: "#D6D6DB",
  agendaIconMuted: "#8C919E",
  agendaIconGlyph: "#FFFFFF",
  agendaIconRaisedTop: "#FFFFFF",
  agendaIconRaisedBottom: "#E3E5F0",
  agendaIconRaisedStroke: "#D6D9E3",
  agendaIconPressed: "#E8EBF5",
  // Cartes de l'Historique et de l'Agenda (Hermann, 23/12/2026 ; Figma `15714:28800`, `15714:29221`) : troisième ligne et mentions
  // (« un gris légèrement plus doux (#64748B) »), rail du parcours, jour sélectionné de l'Historique.
  agendaCardDetail: "#64748B",
  agendaParcoursRail: "#A5A9B4",
  historyDaySelected: "#CCEDD9",
} as const;

/**
 * Couleurs communes de tous les interrupteurs (`Switch` natif) de l'application (constat G du 07/11/2026) :
 * `ios_backgroundColor` colore la piste désactivée sur iOS, `trackColor.false` sur Android.
 */
export const switchOffColors = {
  trackColor: { false: colors.switchTrackOff },
  ios_backgroundColor: colors.switchTrackOff,
} as const;

const regular = { fontFamily: "Inter_400Regular", fontWeight: "400" } as const;
const medium = { fontFamily: "Inter_500Medium", fontWeight: "500" } as const;
const semiBold = { fontFamily: "Inter_600SemiBold", fontWeight: "600" } as const;
const bold = { fontFamily: "Inter_700Bold", fontWeight: "700" } as const;

/**
 * Alignement DSF 07/10 (D2) : les interlignes reproduisent le rendu « Auto »
 * de Figma pour Inter, `round(1,2102 × corps)` ; un style Figma à interligne
 * EXPLICITE conserve sa valeur (`dialogMessage` 21 et `contextLine` 17,
 * vérifiés sur les nœuds Figma). L'ancien `timerPrimary` (Inter 58/64, sans
 * consommateur) est retiré : le chronomètre d'Exécution utilisera Roboto
 * Condensed lorsque cet écran sera développé (chapitre 12, Typographie).
 */
export const type = {
  activityTitle: { ...semiBold, fontSize: 28, lineHeight: 34 },
  metricPrimary: { ...semiBold, fontSize: 22, lineHeight: 27 },
  screenTitle: { ...semiBold, fontSize: 20, lineHeight: 24 },
  // PRE-8, recette A/B du 27/10 (r9-a02) : tous les titres d'écran en Inter Medium 17 (interligne
  // Auto `round(1,2102 × 17)` = 21). `screenTitle` reste le style des noms saisis (Mouvement, Séance).
  screenHeaderTitle: { ...medium, fontSize: 17, lineHeight: 21 },
  modalTitle: { ...semiBold, fontSize: 18, lineHeight: 22 },
  sectionTitle: { ...semiBold, fontSize: 16, lineHeight: 19 },
  cardTitle: { ...semiBold, fontSize: 16, lineHeight: 19 },
  // Alignement DSF 07/10 (D9) : `15/18` Semi Bold (Figma `KODJO / Texte /
  // Inter Semi Bold 15`, Auto) — remplace le `14/18` de R4-03.
  compactCardTitle: { ...semiBold, fontSize: 15, lineHeight: 18 },
  // D-638 (ex-D-618 de la branche docs, 02/12/2026 ; DSF En-têtes de Circuit et de Cycle §1, §2) : chiffre de « N tours » et de
  // « N passage(s) », Inter Bold 18 (interligne Auto `round(1,2102 × 18)` = 22), à la taille de la durée.
  containerCount: { ...bold, fontSize: 18, lineHeight: 22 },
  // Alignement DSF 07/10 (§ 5.1 du brief) : titre des cartes de Séance et
  // d'Exercice (`DSF / Cards / Séance` `6214:7276`, `DSF / Cards / Exercice`
  // `6214:7278`), rôle distinct de `cardTitle` (16, conservé hors famille
  // Cartes).
  listCardTitle: { ...semiBold, fontSize: 15, lineHeight: 18 },
  // Alignement DSF 07/10 (D11) : durée affichée sans cadre sur les cartes,
  // Inter Semi Bold 12, Auto.
  cardDuration: { ...semiBold, fontSize: 12, lineHeight: 15 },
  // `DSF / Forms / Valeur modifiable` (`6944:26423`), variante `Texte=13` :
  // Inter Semi Bold 13, Auto — valeur d'un réglage, fermé ou en stepper.
  editableValue: { ...semiBold, fontSize: 13, lineHeight: 16 },
  // Recette PRE-3 (D-341, 12/10) : options « Changement de côté », Regular 13/16, deux lignes.
  segmentedCompactLabel: { ...regular, fontSize: 13, lineHeight: 16 },
  body: { ...regular, fontSize: 14, lineHeight: 17 },
  label: { ...medium, fontSize: 14, lineHeight: 17 },
  button: { ...semiBold, fontSize: 14, lineHeight: 17 },
  supporting: { ...regular, fontSize: 12, lineHeight: 15 },
  // Recette iPhone du 28/11/2026, Hermann : « Sur la modale des paramètres […], mets tous les textes à 13, et les cadres à 32 de hauteur, ajuste les largeurs si nécessaires » ; « Réduis un peu la marge à l'intérieur des cadres de la condition d'arrêt et du mode, de manière à ce que le titre condition d'arrêt puisse se retrouver sur une seule ligne » ; « Applique ce format pour toutes les modales des paramètres d'exécution, sans exception […] assure-toi de bien utiliser les tokens ».
  // Textes des modales « Paramètres d'exécution » (titre de l'en-tête excepté) : 13/16. Regular (titres de ligne, options non
  // sélectionnées, messages) ; Semi Bold (options sélectionnées, valeurs) : `editableValue` (13/16).
  parametersText: { ...regular, fontSize: 13, lineHeight: 16 },
  // Alignement DSF 07/10 (D2/D9) : `11/13` (Inter Regular 11, Auto) —
  // remplace le `11/14` de R4-03.
  caption: { ...regular, fontSize: 11, lineHeight: 13 },
  // `captionStrong` (`11/14` Semi Bold) a existé le temps d'une continuation,
  // pour le libellé `Récupération` d'une carte de Composition. La seconde
  // recette visuelle (T02-S02, point 8) en demande une taille SUPÉRIEURE :
  // ce libellé consomme désormais `compactCardTitle` (`14/18` Semi Bold,
  // token déjà canonique, même graisse), et `captionStrong` est supprimé
  // plutôt que laissé sans consommateur.
  navLabel: { ...regular, fontSize: 11, lineHeight: 13 },
  // REWORK09 (mission directe utilisateur, 2026-09-04) — vérifiés sur les
  // nœuds Figma actuels de `Activity / Parameter Row — Source exact`
  // (`1992:9166`/`1992:9246`), sans équivalent parmi les tokens existants.
  //
  // Libellé de colonne (« Durée »/« Pause »/« Séries »/« Répétitions »),
  // `15px` Semi Bold — hauteur de ligne `18` reprise de la hauteur réelle
  // du nœud texte Figma (`18`), non documentée explicitement en tant que
  // telle par Figma (« leading: normal »).
  parameterColumnLabel: { ...semiBold, fontSize: 15, lineHeight: 18 },
  // Valeur saisie dans `Forms / Text Field — Source exact` (`2537:1075`),
  // `13px` Regular, interligne Auto Figma — `16` selon D2 (l'ancienne
  // estimation `18` est remplacée).
  exerciseFieldValue: { ...regular, fontSize: 13, lineHeight: 16 },
  // REWORK10 (`Overlay / Decision Dialog`, `2590:2961`/`2591:3083`,
  // vérifié directement sur `2028:11298`) : message du dialogue, `14px`
  // Regular, hauteur de ligne `21` (documentée explicitement par Figma,
  // `leading-[21px]` — contrairement aux tokens `parameterColumnLabel`/
  // `exerciseFieldValue` ci-dessus, ici une vraie valeur Figma, pas une
  // estimation) — distincte de `type.body` (`14/20`), à `1pt` près, donc
  // un token dédié plutôt qu'une réutilisation approximative.
  dialogMessage: { ...regular, fontSize: 14, lineHeight: 21 },
  // Libellé de l'action neutre (« Annuler »), `16px` Semi Bold.
  dialogNeutralActionLabel: { ...semiBold, fontSize: 16, lineHeight: 19 },
  // Libellé de l'action destructive (« Confirmer »), `16px` MEDIUM —
  // vérifié explicitement distinct en graisse du libellé neutre
  // ci-dessus sur le nœud Figma (`font-['Inter:Medium']` vs `Inter:Semi_
  // Bold`), pas une incohérence à corriger silencieusement.
  dialogDestructiveActionLabel: { ...medium, fontSize: 16, lineHeight: 19 },
  // REWORK12-bis : `Contexte — Nom de la séance` (`3261:4152`, bandeau
  // Activité), vérifié directement `Inter Regular`, `14/17` — hauteur de
  // ligne `17` documentée explicitement par Figma (`leading-[17px]`),
  // distincte de `body` (`14/20`) et de `dialogMessage` (`14/21`), donc un
  // token propre plutôt qu'une réutilisation approximative (même principe
  // que `dialogMessage` en son temps).
  contextLine: { ...regular, fontSize: 14, lineHeight: 17 },
  // Libellés des contrôles segmentés (ajout C) : style Figma `KODJO / Section
  // title`, Inter Semi Bold 16 à interligne EXPLICITE 20 (vérifié sur
  // `7388:13781`), pour l'option sélectionnée comme pour les inactives.
  segmentedLabel: { ...semiBold, fontSize: 16, lineHeight: 20 },
  // PRE-8, recette A/B (B02, B03, B10, D04, D05, D06 ; Figma `10579:21580`, `10465:23141`,
  // `10460:23176`) : description et Niveau des cartes du Catalogue des Mouvements (le titre
  // reprend `compactCardTitle`, 15/18), libellé des actions glissées, champ Rechercher,
  // commande Filtrer étendue, action Réinitialiser.
  movementCardDescription: { ...regular, fontSize: 12, lineHeight: 16 },
  movementCardLevel: { ...medium, fontSize: 12, lineHeight: 15 },
  // Grille du catalogue des Mouvements à quatre colonnes (Figma `12530:27177`, décision de Hermann du 16/11/2026 : « Écrire le
  // texte plus petit » ; « Le texte pas en gras ») : nom de la carte de grille, Inter Regular 10,5, deux lignes au plus.
  movementGridCardName: { ...regular, fontSize: 10.5, lineHeight: 13 },
  swipeActionLabel: { ...semiBold, fontSize: 11, lineHeight: 13 },
  searchField: { ...regular, fontSize: 15, lineHeight: 18 },
  filterCommandTitle: { ...medium, fontSize: 11, lineHeight: 13 },
  filterCommandSummary: { ...regular, fontSize: 10, lineHeight: 12 },
  resetActionLabel: { ...medium, fontSize: 12, lineHeight: 15 },
} as const;

export const spacing = {
  2: 2,
  4: 4,
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
} as const;

/**
 * PRE-8, recette A/B (A01, arbitrage de Hermann du 27/10/2026) : marge horizontale STANDARD des
 * contenus d'écran, 16 à toutes les largeurs (auparavant 24, ou 16 sous 390). Source unique : les
 * écrans et composants la lisent ici, jamais un littéral. Exceptions conservées : médias pleine
 * largeur, Safe Areas, barre de navigation et géométries propres aux modales.
 */
export const layout = {
  screenGutter: spacing[16],
} as const;

export const fixedRadii = {
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  17: 17,
  20: 20,
  24: 24,
} as const;

export const borderWidths = {
  1: 1,
  2: 2,
  /** Liseré de la carte d'Exercice de la Composition dans un Circuit ou un Cycle (D-511). */
  exerciseCard: 0.5,
  /**
   * Hermann, 08/11/2026 au soir : « Sur l'écran de composition de séance, change uniquement le liseré de la carte d'exercice lorsqu'elle est hors circuit (directement dans la séance, pas dans un circuit ni un cycle). Épaisseur : 0,75 pt (au lieu de 0,5 pt). Couleur #CCD1E0, tracé à l'intérieur de la carte, rayon 12 pt : inchangés. Le liseré de la carte d'exercice dans un circuit reste à 0,5 pt. Centralise la valeur dans une constante de thème ».
   * Carte d'Exercice directement dans la Séance (ni Circuit ni Cycle).
   */
  exerciseCardSessionLevel: 0.75,
} as const;

export const icon = {
  control: 14,
  compact: 16,
  section: 18,
  standard: 24,
  action: 28,
  navigation: 32,
  status: 32,
} as const;

export const dimensions = {
  primaryButton: { minHeight: 48, radius: 24, width: "100%" },
  compactSecondaryButton: { visualHeight: 32, radius: 16, minTouchTarget: 48 },
  // ch13 §4.5 (recette A/B, D01/D04/D05) : commandes de Catalogue — cercle visible 34, pictogramme
  // 20, cible ≥ 44, écart visuel 12 ; champ Rechercher et pilule étendue à la même hauteur visible.
  catalogueCommand: { visual: 34, radius: 17, icon: 20, touchTarget: 44, gap: 12 },
  // Recette A/B (D06, Figma `10460:23176`) : action Réinitialiser des filtres, icône 28 à gauche.
  resetAction: { width: 150, height: 32, radius: 16, icon: 28, iconLeft: 9 },
  header: { contentHeight: 48 },
  finalAction: { buttonHeight: 48 },
  mainNavigation: { visualHeight: 66, radius: 33 },
  activeDestination: { visualHeight: 56, radius: 28 },
  globalSearch: { visualDiameter: 58, radius: 29 },
  standardCard: { radius: 12 },
  // T01-S09, correction VISUAL — `Controls / Disclosure — Source exact`
  // (`12 – Architecture technique.md`, `2537:1033`/`2537:1038`) : cible
  // tactile `48 × 48` (`minTouchTarget`, réutilisé — jamais dupliqué ici),
  // cadre visible centré `28 × 28`, rayon `6`. `chevronDisplaySize` (`16`)
  // dérive la taille d'affichage de `control-chevron-down`/`-up.svg`
  // (`viewBox` `24 × 24`, tracé occupant `12 × 6` en son centre) nécessaire
  // pour obtenir le chevron `8 × 4` exact documenté par le DSF : `16 = 24 ×
  // (8 / 12)` — même asset SVG existant, jamais redessiné, recoloré via
  // `tintColor` (`colors.disclosureChevronCollapsed`/`disclosureBorderExpanded`).
  catalogueDisclosure: { frame: 28, radius: 6, chevronDisplaySize: 16 },
  // R4-02 (`Action / Back`, `2624:3105`) : cible tactile inchangée
  // (`minTouchTarget`), cercle visuel et chevron réduits — auparavant un
  // cercle unique confondu avec la cible tactile elle-même.
  // T02-S02 (D-142, `12 – Architecture technique.md` § « Action / Back ») :
  // les actions CIRCULAIRES (Retour, Annuler, Confirmer) partagent une
  // géométrie unique — cercle visible `38 × 38`
  // (`component/action/circular-visual-box`), icône `24 × 24`
  // (`component/action/circular-icon`) et cible tactile `48 × 48`
  // (`size/touch-target-min`). Révise R4-02, qui donnait un cercle `28 × 28`
  // et un chevron `14 × 14` : ces deux valeurs sont antérieures à D-142 et
  // ne sont plus canoniques. La cible tactile, elle, est INCHANGÉE — c'est
  // toujours le `hitSlop` autour du cercle qui la porte, jamais le cercle.
  backAction: { visualCircle: 38, icon: 24, touchTarget: 48 },
  // R4-07/R4-09 (`Picker / Popover — Source exact`, variante
  // `Type=Duration`) : géométrie canonique de la roulette compacte —
  // D-098 (`07 – Registre des décisions`, « Validée post-Figma ») pour la
  // hauteur ; `12 – Architecture technique.md` pour les cibles d'action.
  // La zone roue (`wheelContentMinHeight`) est un plancher (`minHeight`),
  // pas une hauteur figée — voir `DurationWheelPicker.tsx` pour la
  // justification (ne pas reproduire le défaut D-04 corrigé au cycle
  // précédent).
  //
  // **T02-S02 — alignement DSF (D-098 révisée par D-142, `13 – Contrats
  // d'écran.md` CE-T01-07/CE-T01-14)** : la tension documentaire résolue en
  // REWORK04 (`toolbar 48`/`zone roue 196` contre `40 + 150`) est tranchée
  // par la documentation mise à jour — la barre d'actions mesure `53` et la
  // zone roue `150`, soit une hauteur canonique de `203`. `53` est une
  // hauteur de MISE EN PAGE (conteneur Figma `48 × 53`, `7,5` points de
  // respiration verticale autour du cercle) : elle n'agrandit jamais la
  // cible tactile, qui reste `48 × 48`. Largeurs canoniques publiées :
  // `330` pour `Type=Duration`, `144` pour `Type=Numeric wheel`.
  wheelPicker: {
    toolbarHeight: 53,
    wheelContentMinHeight: 150,
    totalHeight: 203,
    durationWidth: 330,
    numericWidth: 144,
    actionVisualCircle: 38,
    actionIcon: 24,
    actionTouchTarget: 48,
  },
  // R4-12 (`Composition / Tour Section`, `3067:270`) : le conteneur Tour
  // est plus large que la carte qu'il héberge (rôle de conteneur, pas une
  // carte elle-même) — inversion explicite de `T-01` (cycle précédent, qui
  // avait unifié la largeur de Tour avec celle des cartes limites).
  // `radius` ajouté par REWORK07B (`[ChatGPT] PLAN_APPROVED — REWORK07B —
  // contrôles canoniques + structure Tour`, 2026-09-04 ; « Anatomie
  // canonique — Nombre de tours ») : rayon canonique de la **structure
  // extérieure** elle-même (`10`), distinct du rayon `12` partagé par
  // `limitCardBase`/`standardCard` (cartes limites) — cette structure n'est
  // plus une carte au sens `limitCardBase`, mais la seule surface visuelle
  // englobante du bloc Tour (voir `TourCard` dans `CompositionScreen.tsx`).
  compositionTourSection: { containerWidth: 374, cardWidth: 354, inset: 10, closedHeight: 54, radius: 10 },
  // REWORK07-A (`[ChatGPT] CHANGES_REQUESTED — REWORK07-A — ICON /
  // STRUCTURE / MOVABLE UNIQUEMENT`, 2026-09-04) : géométrie canonique du
  // pictogramme structurel `Icon / Structure / Movable` (`3066:4676`) —
  // `glyph` est la taille intrinsèque du dessin exporté (`sizes` de
  // `KodjoIcon.tsx`), `slot` la taille du conteneur qui l'entoure quand un
  // écran en a besoin (`CompositionScreen.tsx`, `boundaryRowHandleSlot` →
  // `structureIconSlot`). Source unique partagée par les deux fichiers,
  // remplace les littéraux locaux `24×24`/`32×32` introduits par REWORK04/
  // REWORK06 sur la base d'un asset provisoire (`composition-reorder.svg`,
  // `2537:1456`, `16×16`, encre ne couvrant que `x=5…11`) — le diagnostic
  // REWORK07-A a établi que l'agrandissement de l'affichage d'un glyphe
  // sous-dimensionné n'en corrige pas la proportion visuelle ; seul le
  // remplacement par l'export canonique le corrige réellement.
  structureMovableIcon: { glyph: 20, slot: 28 },
  // REWORK09 (mission directe utilisateur, 2026-09-04) — géométrie
  // canonique vérifiée directement sur les nœuds Figma actuels
  // (`1992:9132`/`1992:9430`/`1992:9212`, page `Prototype MVP`), pas sur
  // une ancienne capture ni sur l'implémentation précédente.
  //
  // `Forms / Text Field — Source exact` (`2537:1075`, `Type=Single line`).
  exerciseTextField: { height: 46, radius: 8, paddingHorizontal: 14 },
  // `Controls / Segmented` (`2586:2759`) : conteneur `354×42`, padding `4`,
  // chaque segment `34` de haut (strictement égaux), rayon interne `10`.
  // Ajout C (07/10, `DSF / Controls / Segmenté` `7388:13779`) : rayon
  // externe `12` → `14`, écart entre segments `14` → `4`, cadre sans
  // contour.
  // Recette iPhone du 28/11/2026, Hermann (« les cadres à 32 de hauteur ») — modales « Paramètres d'exécution » : cadres de champ et d'option de 32 (options des
  // segmentés, pastilles, champs dans une option, cellules des tableaux) ; segmenté de 38 (marge intérieure 3 autour des options de 32) ;
  // options de Mode et de Condition d'arrêt de 94 (marge réduite pour que « Condition d'arrêt » tienne sur une ligne).
  parametersSheet: { fieldHeight: 32, segmentedHeight: 38, segmentedPadding: 3, executionOptionWidth: 94 },
  segmentedControl: {
    height: 42,
    containerRadius: 14,
    padding: 4,
    gap: 4,
    segmentHeight: 34,
    segmentRadius: 10,
  },
  // `Activity / Parameter Row — Source exact` : cadre compact englobant
  // `354` large, padding `8`, rayon `16` ; rangée utile `338×66` ; colonnes
  // Durée/Pause `124` large, Séries/Répétitions `74` large, écart
  // horizontal `8`, écart vertical libellé/contrôle `6` ; contrôle
  // (`Forms / Select Field — Source exact`, `2537:1095`) hauteur `42`,
  // rayon `10`, padding gauche `12`/droite `4` ; carré du chevron `28×28`,
  // rayon `6` ; chevron lui-même `14×14`.
  exerciseParameterRow: {
    cardWidth: 354,
    cardPadding: 8,
    cardRadius: 16,
    rowWidth: 338,
    rowHeight: 66,
    wideColumnWidth: 124,
    narrowColumnWidth: 74,
    columnGap: 8,
    labelGap: 6,
    controlHeight: 42,
    controlRadius: 10,
    controlPaddingLeft: 12,
    controlPaddingRight: 4,
    chevronBox: 28,
    chevronBoxRadius: 6,
    chevronGlyph: 14,
  },
  // Cadre récapitulatif sous la rangée de paramètres — largeur utile
  // complète (`354`), rayon `12`, marges internes horizontales `12`/
  // verticales `8` ; hauteur `76` en illustration Figma uniquement (le
  // cadre réel grandit avec le texte, jamais figé — voir `ExerciseScreen
  // .tsx`).
  exerciseSummaryCard: { radius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  // REWORK10 — `Overlay / Decision Dialog` (`2590:2961`), vérifié
  // directement sur l'instance `2591:3083` de `2028:11298` : carte
  // `354` large, rayon `18`, padding `24` (haut/bas/horizontal — dérivé
  // par construction : contenu 306 = 354 − 2×24 ; bas 194 − 122 − 48 =
  // 24) ; deux actions `147×48` chacune, rayon `24` (pleinement arrondi,
  // = hauteur/2), écart horizontal `12` ; écart vertical entre chaque
  // bloc (titre→message, message→actions) `16` (`spacing/16`, seule
  // valeur explicitement documentée par Figma pour cet interstice —
  // appliquée uniformément aux deux, cohérente avec la mesure observée
  // sur l'instance concrète). Hauteur totale (`194` en illustration
  // Figma) volontairement NON figée en dur dans le code — dérivée de ce
  // padding/gap plutôt qu'imposée, pour ne jamais tronquer un message
  // qui recevrait davantage de texte ou une échelle de police plus
  // grande (même principe que `exerciseSummaryCard` ci-dessus).
  decisionDialog: {
    width: 354,
    radius: 18,
    padding: 24,
    gap: 16,
    actionWidth: 147,
    actionHeight: 48,
    actionRadius: 24,
    actionGap: 12,
  },
  // Bandeau contextuel canonique des écrans Catalogue, Composition et
  // Activité (`3261:4151`) : `402 × 115`, accolé au séparateur d'en-tête.
  // Le contenu interne s'y distribue sans espacement local par écran.
  // `paddingHorizontal` réutilise `spacing/24`, déjà la valeur canonique
  // partagée par tous les corps d'écran de ce projet.
  contextBand: {
    height: 115,
    paddingTop: 12,
    paddingBottom: 16,
  },
  // T01-S09 — `Selection / Category Tag` (`3302:4166`, CE-T01-11) : pilule
  // visuelle `30` de haut, centrée dans une cible tactile de hauteur
  // minimale `48` (même patron déjà documenté par `BodyZoneSelector.tsx`
  // pour les Zones corporelles, ici la valeur canonique exacte de la
  // Catégorie plutôt qu'une approximation).
  categoryTag: { visualHeight: 30, radius: 15 },
  // T02-S01 — `Composition / Activity Row` (`2588:2679`, D-128) et ses deux
  // états T02, littéralement documentés :
  //
  // - repos : carte `354 × 69` ;
  // - soulevée (`3518:4621`, D-129/CE-T02-02) : `362 × 71`, centrée à
  //   `x = 6`, rayon `8`, contour `1`, ombre `0/0` flou `10` étalement `2`.
  //
  // La LARGEUR n'est jamais codée en dur (la carte au repos occupe la
  // largeur utile réelle — plan §9.2) : seul l'ÉCART entre les deux états
  // l'est, appliqué symétriquement (`widthDelta / 2` de chaque côté, soit
  // exactement le `x = 6` documenté sur une section de `354`), de même que
  // l'écart de hauteur (`heightDelta / 2` de padding vertical
  // supplémentaire).
  //
  // Limite disclosée : React Native n'expose AUCUNE propriété d'étalement
  // d'ombre (`spread`). L'étalement `2` documenté par D-129 n'est donc pas
  // exprimable tel quel — `draggedElevation` porte l'équivalent Android
  // (`elevation`), iOS s'appuyant sur `shadowOffset`/`Opacity`/`Radius`
  // exacts. Écart à vérifier sur appareil réel.
  //
  // **T02-S02 — géométries CONDITIONNELLES du bloc Activité + Récupération**
  // (D-095/D-128/D-129, révisées par D-138 ; CE-T01-09 « carte au repos
  // `354 × 69` sans Récupération ou bloc `354 × 93` avec Récupération » ;
  // CE-T02-02 « Le bloc avec Récupération passe de `354 × 93` à
  // `362 × 97` … un rayon `12` ») :
  //
  // - `restHeight` (`60`) : carte principale à trois lignes, avec Zones corporelles ;
  // - `compactRestHeight` (`44`) : carte principale à deux lignes lorsque les Zones,
  //   facultatives, sont absentes ; elle conserve exactement le même padding vertical ;
  // - `recoveryCardHeight` (`24`) : sous-carte `Récupération X min Y s`,
  //   strictement inchangée ; les blocs complets valent donc `84` ou `68` ;
  // - `heightDelta` (`4`) : agrandissement constant de l'état soulevé ;
  // - `draggedRadius` (`12`) : rayon de l'état soulevé publié par D-129 —
  //   révise le `8` de T02-S01, antérieur à la publication de la décision.
  compositionActivityRow: {
    restHeight: 60,
    compactRestHeight: 44,
    recoveryCardHeight: 24,
    widthDelta: 8,
    heightDelta: 4,
    draggedRadius: 12,
    draggedShadowOpacity: 0.22,
    draggedShadowRadius: 10,
    draggedElevation: 8,
  },
  // T02-S01 — `Composition d'une séance — actions glissées` (`2028:11808`,
  // D-128) : groupe superposé `144 × 60` sur la partie DROITE de la carte
  // (qui ne se déplace pas), composé de `Dupliquer` et `Supprimer`, chacun
  // `72 × 60`, libellés centrés horizontalement et verticalement. La
  // sous-carte Récupération conserve sa hauteur propre de `24` points.
  compositionSwipeActions: { groupWidth: 144, actionWidth: 72 },
  // T02-S01 — sélecteur `Nombre de tours` (D-130/CE-T02-01) : `66 × 34`,
  // bord droit aligné sur celui des cartes, valeur numérique seule (jamais
  // `x` ni `×`), AUCUN chevron de repli. Remplace la géométrie `78 × 44`
  // avec carré violet de chevron issue de REWORK06 (T-04a/b/c), antérieure
  // à la publication de D-130.
  //
  // T02-S02 : `12 – Architecture technique.md` (« Sélecteur du nombre de
  // tours ») publie l'anatomie complète — « carré violet `28 × 28` avec `3`
  // points de marge en haut, à droite et en bas ; icône `#CDCEFA` issue de
  // la référence `2028:12051` ; aucun chevron de repli ». Les deux règles
  // coexistent sans se contredire : le carré porte le CHEVRON D'OUVERTURE
  // de la roulette (`Forms / Select Field`), jamais un chevron de REPLI
  // (haut/bas) — c'est ce dernier, et lui seul, qui reste proscrit.
  // `28 + 3 + 3 = 34` : la hauteur du cadre est dérivée, jamais recodée.
  compositionTourControl: {
    width: 66,
    height: 34,
    radius: 10,
    chevronBox: 28,
    chevronBoxRadius: 6,
    chevronBoxMargin: 3,
  },
} as const;

export const minTouchTarget = 48;
