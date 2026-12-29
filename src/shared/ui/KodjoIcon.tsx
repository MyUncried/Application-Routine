import { Image, type ImageRef } from "expo-image";

import { dimensions } from "./tokens";

const sources = {
  "action-add": require("../../../assets/icons/action-add.svg"),
  "action-start": require("../../../assets/icons/action-start.svg"),
  // Alignement DSF 07/10 : export exact de `icon/retour` (`6959:15940`) —
  // même tracé que l'ancien `control-back.svg` (`2884:4426`, supprimé de
  // Figma), trait `#141414` au lieu de `#1F2023`.
  "control-back": require("../../../assets/icons/icon-retour.svg"),
  // PRE-4 story 4.2 (FR-02-03, AC4) : export exact de `icon/fermer` (`6959:15825`,
  // déposé le 2026-10-06), ✕ de l'en-tête de l'Éditeur d'Exercice (`Action / Fermer`).
  "control-close": require("../../../assets/icons/icon-fermer.svg"),
  "control-chevron-down": require("../../../assets/icons/control-chevron-down.svg"),
  "control-chevron-up": require("../../../assets/icons/control-chevron-up.svg"),
  // Lot 1 Distance / GPS (D-658) : `icon/localisation` (`13890:3424`, GPS actif, SF Symbol location.fill) et
  // `icon/localisation-desactivee` (`13890:3433`, location.slash.fill), exports SVG exacts (`exportAsync` en lecture seule) ;
  // tracé monochrome `#1A1A1A`, recoloré par `tintColor` selon l'état de l'option.
  "gps-on": require("../../../assets/icons/icon-localisation.svg"),
  "gps-off": require("../../../assets/icons/icon-localisation-desactivee.svg"),
  "navigation-sessions-active": require("../../../assets/icons/navigation-sessions.svg"),
  "navigation-sessions-inactive": require("../../../assets/icons/navigation-sessions-inactive.svg"),
  "navigation-calendar-active": require("../../../assets/icons/navigation-calendar-active.svg"),
  "navigation-calendar-inactive": require("../../../assets/icons/navigation-calendar.svg"),
  "navigation-history-active": require("../../../assets/icons/navigation-history-active.svg"),
  "navigation-history-inactive": require("../../../assets/icons/navigation-history.svg"),
  "navigation-community-active": require("../../../assets/icons/navigation-community-active.svg"),
  "navigation-community-inactive": require("../../../assets/icons/navigation-community.svg"),
  "navigation-profile-active": require("../../../assets/icons/navigation-profile-active.svg"),
  "navigation-profile-inactive": require("../../../assets/icons/navigation-profile.svg"),
  "navigation-search": require("../../../assets/icons/navigation-search.svg"),
  // PRE-8 (E01) : exports de `Navigation / Bottom — 5 onglets` (`6513:20151`), actif et inactif.
  "nav5-catalogue-active": require("../../../assets/icons/nav5-catalogue-active.svg"),
  "nav5-catalogue-inactive": require("../../../assets/icons/nav5-catalogue.svg"),
  "nav5-calendar-active": require("../../../assets/icons/nav5-calendar-active.svg"),
  "nav5-calendar-inactive": require("../../../assets/icons/nav5-calendar.svg"),
  "nav5-history-active": require("../../../assets/icons/nav5-history-active.svg"),
  "nav5-history-inactive": require("../../../assets/icons/nav5-history.svg"),
  "nav5-community-inactive": require("../../../assets/icons/nav5-community.svg"),
  "nav5-profile-active": require("../../../assets/icons/nav5-profile-active.svg"),
  "nav5-profile-inactive": require("../../../assets/icons/nav5-profile.svg"),
  "composition-initial-countdown": require("../../../assets/icons/composition-initial-countdown.svg"),
  "composition-end-session": require("../../../assets/icons/composition-end-session.svg"),
  "composition-reorder": require("../../../assets/icons/composition-reorder.svg"),
  "state-selected": require("../../../assets/icons/state-selected.svg"),
  "icon-tour": require("../../../assets/icons/icon-tour.svg"),
  // Recette PRE-3 (X-2, 12/10) : master `icon/categorie` (`6296:10530`), identité
  // vérifiée contre l’extraction figée du 08/10 ; preuve
  // `docs/preparation/PRE-3/planification/execution/preuves/x2-icone-categorie/`.
  "icon-categorie": require("../../../assets/icons/icon-categorie.svg"),
  // PRE-4 story 4.3 (FR-02-05 ; ch. 13 l. 588) : états « plein » de la planche
  // `7245:13718` (lecture seule MCP, 2026-10-18) — même tracé que les maîtres
  // contour (`6296:10530`, `6322:10874`, `6322:10877`), affiché pendant
  // l'ouverture de la feuille ; le contour reste le maître déjà accepté.
  "icon-categorie-plein": require("../../../assets/icons/icon-categorie-plein.svg"),
  "body-zone-homme-plein": require("../../../assets/icons/body-zone-homme-plein.svg"),
  "body-zone-femme-plein": require("../../../assets/icons/body-zone-femme-plein.svg"),
  "wheel-action-cancel": require("../../../assets/icons/wheel-action-cancel.svg"),
  "wheel-action-validate": require("../../../assets/icons/wheel-action-validate.svg"),
  // Suivi de la douleur (20/12/2026) : composant DSF `icon/suivi-douleur` (`15429:3470`), export SVG de l'outil MCP Figma en lecture
  // seule, attributs racine preserveAspectRatio/overflow/style retirés ; tracé inchangé.
  "pain-tracking": require("../../../assets/icons/icon-suivi-douleur.svg"),
  "select-field-chevron": require("../../../assets/icons/select-field-chevron.svg"),
  // Guidage sonore (DSF / Actions / Guidage sonore `12145:2108`, Phosphor « faders » light / fill ; chevron « Aller »
  // de la liste Sons et vibrations `12093:25010`) : exports SVG exacts.
  "guidance-sound-light": require("../../../assets/icons/icon-guidage-sonore-light.svg"),
  "guidance-sound-fill": require("../../../assets/icons/icon-guidage-sonore-fill.svg"),
  "chevron-aller": require("../../../assets/icons/icon-chevron-aller.svg"),
  // D-727 (Hermann, 29/12/2026 ; Figma PROG 18e `16158:30627`) : icônes de la carte de la routine sélectionnée — calendrier
  // (« Icône — Planification » `16171:30749`), marches (« Icône — Paliers » `16171:30752`) et chevron gris (« Chevron — Ouvrir »
  // `16158:30864`) ; exports SVG de l'outil MCP Figma en lecture seule, attributs racine preserveAspectRatio/overflow/style retirés.
  "routine-planning": require("../../../assets/icons/icon-planification.svg"),
  "routine-levels": require("../../../assets/icons/icon-paliers.svg"),
  "chevron-ouvrir": require("../../../assets/icons/icon-chevron-ouvrir.svg"),
  // Modale Guidage sonore `12132:27436` (chevron 4 × 10) et Choix d'un son `12068:25044` (« Coche — Son choisi »).
  "chevron-aller-modale": require("../../../assets/icons/icon-chevron-aller-modale.svg"),
  "check-sound-chosen": require("../../../assets/icons/icon-coche-son-choisi.svg"),
  // V2-PRE-1 (#287, masters Figma `6322:10874`/`6322:10877`) ; V2-PRE-2
  // (plan §6.5, T13) : silhouette de Zone corporelle — variante homme/femme,
  // affichée dans Modifier le profil (choix) et la modale Zones (icône
  // résolue selon la silhouette du Profil, `BodyZoneIcon.tsx`).
  "body-zone-homme": require("../../../assets/icons/body-zone-homme.svg"),
  "body-zone-femme": require("../../../assets/icons/body-zone-femme.svg"),
  // Révision r4 (demande de changement, run 37214282333) : export canonique
  // du composant Figma `4916:6386` « Icône — Étiquette — cil:tag »
  // (20×20, trait #0508E5, dans le cadre `2028:11204`), octets exacts
  // (2087, sha256 `6b3a4b0c73…`). Utilisé par la pilule d'Étiquette de la
  // Composition lorsqu'aucune Étiquette n'est choisie (R7a).
  "label-outline": require("../../../assets/icons/label-outline.svg"),
  // Alignement DSF 07/10 (annexe E.7) : signes « − » et « + » du stepper,
  // jusqu'ici rendus en caractères typographiques. Figma les dessine en
  // texte Inter Medium 16 (`DSF / Controls / Stepper / Profil`, `5826:4101`
  // et `5826:4105`) : ces assets sont l'export vectorisé exact de ces deux
  // glyphes (`SVG_STRING`, `svgOutlineText`), jamais redessinés.
  "stepper-minus": require("../../../assets/icons/stepper-minus.svg"),
  "stepper-plus": require("../../../assets/icons/stepper-plus.svg"),
  // Exercice libre (présentation du 23/12/2026, Figma `15249:27521`) : icônes du stepper de la Charge (`15442:28335`) et du Bip de
  // cadence (`15442:28344`), pictogrammes des options Par côté (`15613:28533`, `15613:28535`) et Alterné (`15613:28538`,
  // `15613:28539`) — exports SVG de l'outil MCP Figma, attributs racine preserveAspectRatio/overflow/style et identifiants retirés.
  "load-weight": require("../../../assets/icons/icon-charge.svg"),
  "cadence-speaker": require("../../../assets/icons/icon-cadence-haut-parleur.svg"),
  // Hermann, 23/12/2026 : « Ajoute le symbole de regroupement devant le texte "Regrouper les séries" » (Figma `15275:27623`).
  "group-series": require("../../../assets/icons/icon-regrouper-series.svg"),
  // Hermann, 23/12/2026 : « Peux-tu faire un petit symbole pour personnaliser les séries, qui soit l'inverse de celui du regroupement des séries ? Une flèche qui part dans trois directions différentes. Imposer à la place du plus de personnaliser chaque série. »
  "customize-series": require("../../../assets/icons/icon-personnaliser-series.svg"),
  "sides-dot-filled": require("../../../assets/icons/icon-cotes-point-plein.svg"),
  "sides-dot-outline": require("../../../assets/icons/icon-cotes-point-contour.svg"),
  "sides-dot-small-filled": require("../../../assets/icons/icon-cotes-point-petit-plein.svg"),
  "sides-dot-small-outline": require("../../../assets/icons/icon-cotes-point-petit-contour.svg"),
  // PRE-6 story 2.1 (D-303, Figma `8328:41087` « Sablier — Récupération ») : couche
  // vectorielle servie par l’outil MCP Figma en lecture seule (`download_assets`, svgAssets),
  // attributs racine preserveAspectRatio/overflow/style retirés, identifiant de groupe réparé.
  "recovery-hourglass": require("../../../assets/icons/icon-sablier-recuperation.svg"),
  // PRE-6 story 2.2 (RM-243, D-407, ARB-2) : indicateur NEUTRE de changement de côté, sans
  // direction — Figma `9522:20651` (carte d'occurrence), tracé identique à `6238:8587`
  // (carte de sélection) : un seul fichier. Même procédé d'export que `recovery-hourglass`.
  "side-change": require("../../../assets/icons/icon-changement-de-cote.svg"),
  // PRE-6 story 2.2 : sablier de la durée totale, carte de sélection « Choix composition »
  // (`DSF / Cards / Exercice`, `6214:4410`). Distinct du sablier de récupération (autre tracé).
  "duration-hourglass": require("../../../assets/icons/icon-duree-sablier.svg"),
  // PRE-6 story 3.4 (CE-CIR-03) : `icon/oeil` (`8165:13756`), œil de l’en-tête du Circuit qui
  // ouvre « Volumes du circuit ». Export SVG de l’outil MCP Figma en lecture seule ; le fond de
  // canevas ajouté par l’export est retiré, l’identifiant doublement encodé réparé.
  "view-volumes": require("../../../assets/icons/icon-oeil.svg"),
  // PRE-6 story 4.1 : action d’en-tête « Ajouter un arrêt » (`8328:28622`) — icône standard
  // `8328:28624` et icône pleine de l’état actif pendant le placement (`8328:29289`). Exports SVG
  // de l’outil MCP Figma en lecture seule (boîte 25 × 25 de l’export : le halo blanc déborde d’un
  // point le cadre 24 × 24).
  "add-stop": require("../../../assets/icons/icon-ajouter-un-arret.svg"),
  "add-stop-active": require("../../../assets/icons/icon-ajouter-un-arret-actif.svg"),
  // PRE-6 story 4.1 : sablier des puces « Récupération » du placement (`8328:40909` sur la puce à
  // ajouter, `8328:40907` en blanc sur la puce ajoutée). Tracé distinct du sablier 13 de la ligne
  // structurelle (`recovery-hourglass`).
  "placement-recovery": require("../../../assets/icons/icon-recuperation-placement.svg"),
  "placement-recovery-added": require("../../../assets/icons/icon-recuperation-placement-ajoutee.svg"),
  // PRE-6 story 4.2 : sablier blanc 12 de la bulle « Retirer la récupération » (`8328:41025`,
  // dans `8328:29267`). Ressource servie par `get_design_context` (outil MCP Figma, lecture seule) :
  // attributs racine preserveAspectRatio/overflow/style retirés, identifiant de groupe décodé
  // (export doublement encodé) ; tracé inchangé — même dessin que `8328:40907` à l’échelle 12/14,
  // dont le second sous-chemin reste ouvert comme dans Figma (sans effet sur le remplissage).
  "remove-recovery": require("../../../assets/icons/icon-retirer-recuperation.svg"),
  // PRE-6 story 5.1 (D-435, carte v2 `9798:44464`) : icônes de la carte d’occurrence de la
  // Composition, exports SVG de l’outil MCP Figma en lecture seule (attributs racine
  // preserveAspectRatio/overflow/style retirés, identifiant de groupe décodé) :
  // - gabarit média 24 (`9798:19907`, même tracé que la variante Circuit `9819:19963`) ;
  // - pastilles 13 de Catégorie (`9798:19913`) et de Zone corporelle (`9798:19919`) ;
  // - symbole 13 de la synthèse de travail (`9798:19927`) ;
  // - sablier 13 de la récupération (`9798:19932`) : tracé plus grand que `recovery-hourglass`
  //   (`8328:41087`), qui n’est donc pas réutilisé ;
  // - changement de côté 16 (`9798:19925`) : même tracé que `side-change`, mais rempli
  //   `#7A7A80` au lieu de `#9499A8` ; la carte de sélection garde `side-change`.
  "card-media-exercise": require("../../../assets/icons/icon-nature-exercice.svg"),
  // Carte d’exercice de la Composition (DSF / Cards / Exercice — Composition `11810:2159`, 08/11/2026) : pictogramme NOIR
  // (`#141414`) de la variante « Hors circuit » `11810:2102` — même tracé que `card-media-exercise` (export MCP Figma en lecture
  // seule, `11810:2104`), qui reste le pictogramme gris de la variante « Dans un circuit » `11810:2132`.
  "card-media-exercise-out-of-circuit": require("../../../assets/icons/icon-nature-exercice-hors-circuit.svg"),
  "card-category-badge": require("../../../assets/icons/icon-pastille-categorie.svg"),
  "card-body-zone-badge": require("../../../assets/icons/icon-pastille-zone-corporelle.svg"),
  "card-work-duration": require("../../../assets/icons/icon-symbole-duree.svg"),
  "card-recovery-hourglass": require("../../../assets/icons/icon-sablier-recuperation-v2.svg"),
  "card-side-change": require("../../../assets/icons/icon-changement-de-cote-v2.svg"),
  // PRE-7 story A2.2 (D-438, relevé Figma MFN du 23/10) : `icon/modifier` (`9925:41240`), crayon au
  // trait bleu KODJO de l’action « Modifier le geste » (`9952:44374`). Export SVG de l’outil MCP
  // Figma en lecture seule, attributs racine preserveAspectRatio/overflow/style retirés.
  "edit-movement": require("../../../assets/icons/icon-modifier.svg"),
  // Catalogue connecté A1 (correction du 11/11/2026, mise en page Figma des écrans Bibliothèques, page
  // 510:101) : exports SVG de l'outil MCP Figma en lecture seule, attributs racine
  // preserveAspectRatio/overflow/style retirés, identifiant doublement encodé réparé ; tracés inchangés.
  // Chevron — Aller du Profil (12119:25649) et de Bibliothèque installée (12105:165).
  "library-chevron-go": require("../../../assets/icons/icon-bibliotheque-chevron-aller.svg"),
  // Chevron — Aller des cartes d'Ajouter une bibliothèque (12116:25097).
  "library-chevron-go-small": require("../../../assets/icons/icon-bibliotheque-chevron-aller-petit.svg"),
  // Icône — Ajouter (12119:25658) et Icône — Envoyer (12119:25659) du Profil.
  "library-add": require("../../../assets/icons/icon-bibliotheque-ajouter.svg"),
  "library-send": require("../../../assets/icons/icon-bibliotheque-envoyer.svg"),
  // Livre d'une bibliothèque : Profil (12119:25646, trait #595966), Bibliothèques disponibles
  // (12118:25145, trait #595E66), liste vide (12119:25297, trait 2), pastille de provenance d'un
  // Mouvement importé (12119:25409, trait bleu).
  "library-book-profile": require("../../../assets/icons/icon-bibliotheque-livre-profil.svg"),
  "library-book": require("../../../assets/icons/icon-bibliotheque-livre.svg"),
  "library-book-empty": require("../../../assets/icons/icon-bibliotheque-livre-vide.svg"),
  "library-book-source": require("../../../assets/icons/icon-bibliotheque-source.svg"),
  // Ajouter une bibliothèque : Depuis un fichier (12116:25094), Depuis l'administration (12116:25099).
  "library-file": require("../../../assets/icons/icon-bibliotheque-fichier.svg"),
  "library-computer": require("../../../assets/icons/icon-bibliotheque-pc.svg"),
  // Coche — Succès (12116:25195), Icône — Erreur (12116:25233), Icône — Avertissement (12118:25201),
  // Icône — Wi-Fi (12116:25258), Icône — Reprise (12119:25266).
  "library-success": require("../../../assets/icons/icon-bibliotheque-succes.svg"),
  "library-error": require("../../../assets/icons/icon-bibliotheque-erreur.svg"),
  "library-warning": require("../../../assets/icons/icon-bibliotheque-avertissement.svg"),
  // Fiche Mouvement, nouvelle présentation (23/12/2026) : étiquette Matériel (icône posture) et cadre « Ajouter un média ».
  "movement-equipment": require("../../../assets/icons/icon-materiel.svg"),
  "movement-media-add": require("../../../assets/icons/icon-photo-ajouter.svg"),
  "library-wifi-off": require("../../../assets/icons/icon-bibliotheque-wifi.svg"),
  "library-resume": require("../../../assets/icons/icon-bibliotheque-reprise.svg"),
  // Bibliothèques personnelles (12/11/2026) : « Icône — list-plus » normale (12214:26126) et sélectionnée (12230:26279),
  // menu de l'écran « … » inactif (12233:26280) et actif (12191:2106), icônes des partages réservés au compte (12217:26267,
  // 12240:26292, 12240:26300, opacité 40 % incluse dans l'export).
  "library-list-plus": require("../../../assets/icons/icon-bibliotheque-liste-plus.svg"),
  "library-list-plus-selected": require("../../../assets/icons/icon-bibliotheque-liste-plus-selection.svg"),
  // Calendrier (19/11/2026) : « Planifier » de la zone de contexte du Journal et de l'Agenda (`icon-planifier.svg`, 18 × 18).
  "calendar-plan": require("../../../assets/icons/icon-planifier.svg"),
  "screen-menu-inactive": require("../../../assets/icons/icon-menu-ecran-inactif.svg"),
  "screen-menu-active": require("../../../assets/icons/icon-menu-ecran-actif.svg"),
  "library-share-users": require("../../../assets/icons/icon-bibliotheque-utilisateurs.svg"),
  "library-share-spaces": require("../../../assets/icons/icon-bibliotheque-espaces.svg"),
  "library-share-public": require("../../../assets/icons/icon-bibliotheque-publique.svg"),
  // Modifier le profil aligné sur Figma `12119:25611` (11/11/2026) : fond de l'avatar sans photo, pastille
  // appareil photo, tracés des silhouettes homme/femme (teintés selon la sélection par l'écran).
  "profile-avatar-initials": require("../../../assets/icons/icon-profil-avatar-initiales.svg"),
  "profile-photo-camera": require("../../../assets/icons/icon-profil-appareil-photo.svg"),
  "profile-silhouette-homme": require("../../../assets/icons/icon-profil-silhouette-homme.svg"),
  "profile-silhouette-femme": require("../../../assets/icons/icon-profil-silhouette-femme.svg"),
  // Tableau de bord, écran Adhérence (D-728, 29/12/2026) : ampoule du pied d'action des cartes (Figma `16212:30787`, export MCP en lecture seule).
  "dashboard-suggestion": require("../../../assets/icons/icon-suggestion.svg"),
} as const;

const sizes = {
  "action-add": [24, 24],
  "action-start": [28, 28],
  // R4-02 (cycle REWORK04) : affichage réduit de `24×24` à `14×14` — la
  // cible tactile (`minTouchTarget`, inchangée) était portée par le
  // `hitSlop`/conteneur de l'appelant, jamais par cette taille d'affichage.
  // REWORK07B (`[ChatGPT] PLAN_APPROVED — REWORK07B — contrôles canoniques
  // + structure Tour`, 2026-09-04) : **revenu à `24×24`** — le registre de
  // traçabilité canonique (`12 – Architecture technique.md`, `Action /
  // Back`, `2624:3105`) documente explicitement le cadre SVG à `24×24`
  // (cible tactile `48×48` et cercle visible `28×28` inchangés, toujours
  // portés par `dimensions.backAction`/`hitSlop` dans `ScreenShell.tsx`,
  // jamais par cette taille d'affichage). `14×14` était non conforme.
  // Effet de bord accepté, déjà documenté au cycle R4-02 : `ExerciseScreen
  // .tsx` (hors périmètre de cette revue, non modifié) consomme la même
  // icône partagée et hérite donc de la même taille d'affichage — aucun
  // fichier de cet écran n'est modifié, seul le rendu de l'icône change,
  // effet inhérent à la correction d'un token DSF réellement partagé.
  "control-back": [24, 24],
  // Cadre 24 × 24 du `viewBox` exact ; cercle 38 et cible 48 portés par `dimensions.backAction`.
  "control-close": [24, 24],
  "control-chevron-down": [24, 24],
  "control-chevron-up": [24, 24],
  "gps-on": [24, 24],
  "gps-off": [24, 24],
  "navigation-sessions-active": [24, 24],
  "navigation-sessions-inactive": [24, 24],
  "navigation-calendar-active": [24, 24],
  "navigation-calendar-inactive": [24, 24],
  "navigation-history-active": [24, 24],
  "navigation-history-inactive": [24, 24],
  "navigation-community-active": [26, 26],
  "navigation-community-inactive": [26, 26],
  "navigation-profile-active": [24, 24],
  "navigation-profile-inactive": [24, 24],
  "navigation-search": [26, 26],
  // Cadres des `viewBox` exacts ; boîte 32 et cible tactile portées par la barre (`app/(tabs)/_layout.tsx`).
  "nav5-catalogue-active": [24, 24],
  "nav5-catalogue-inactive": [24, 24],
  "nav5-calendar-active": [24, 24],
  "nav5-calendar-inactive": [24, 24],
  "nav5-history-active": [24, 24],
  "nav5-history-inactive": [24, 24],
  "nav5-community-inactive": [23.9932, 20.0716],
  "nav5-profile-active": [24, 24],
  "nav5-profile-inactive": [24, 24],
  "composition-initial-countdown": [24, 24],
  "composition-end-session": [24, 24],
  // R4-04 (cycle REWORK04) : affichage porté de `16×16` à `20×20`. REWORK06
  // (addendum « écarts visuels encore ouverts », 2026-09-04) : porté à
  // `24×24` sur la base de l'asset provisoire alors en place
  // (`composition-reorder.svg`, `2537:1456`, `16×16`). REWORK07-A
  // (`[ChatGPT] CHANGES_REQUESTED — REWORK07-A — ICON / STRUCTURE /
  // MOVABLE UNIQUEMENT`, 2026-09-04) : diagnostic indépendant établi —
  // l'ancien master ne dessinait son encre que dans `x=5…11` de son
  // `viewBox` `16×16`, donc agrandir sa boîte d'affichage n'agrandissait
  // pas proportionnellement le tracé visible, expliquant l'aspect « encore
  // trop petit » malgré les deux hausses précédentes. **Asset remplacé**
  // par l'export canonique du composant Figma/DSF `Icon / Structure /
  // Movable` (`3066:4676`, octets exacts, jamais redessiné) et la taille
  // ramenée à son glyphe intrinsèque réel (`dimensions.structureMovableIcon
  // .glyph`, `20×20`) — cette baisse numérique n'est pas un retour en
  // arrière : le tracé du nouvel asset couvre l'essentiel de son canevas,
  // contrairement à l'ancien.
  "composition-reorder": [dimensions.structureMovableIcon.glyph, dimensions.structureMovableIcon.glyph],
  "state-selected": [24, 24],
  // R4-11 (`[ChatGPT] REWORK04 IMPLEMENTATION AUTHORIZED — DESIGN
  // COMPLEMENTS REVIEWED`, 2026-09-03) : export canonique `icon-tour.svg`
  // (composant Figma `3066:4685`, octets exacts téléchargés depuis
  // l'asset MCP fourni par l'autorisation, jamais redessiné).
  //
  // REWORK12-bis (`.github/orchestration/reports/2026-09-04_icon-tour-
  // canonical-source-alignment.md`, `DESIGN_ICON_TOUR_CANONICAL_SOURCE_
  // ALIGNED`) : `Icon / Tour` (`3066:4685`) a été reconstruit sur le dessin
  // validé de `Nouvelle séance — Nom renseigné` (`2028:12003`) — géométrie
  // canonique désormais `18×18` (`20×20` R4-11 abandonné, pas une
  // régression : c'est le même composant DSF, reconstruit sur une
  // géométrie différente et republiée). `assets/icons/icon-tour.svg`
  // lui-même a été remplacé par le nouvel export (octets exacts, commit
  // `890b1e7`) — seule cette taille d'affichage est corrigée ici pour
  // suivre l'actif. `composition-main-content` (ancienne source
  // concurrente, `icon/contenu-principal`) est retiré de ce registre : le
  // manifeste Figma (`assets/icons/manifest.json`) ne porte plus aucune
  // entrée pour cette icône.
  "icon-tour": [18, 18],
  "icon-categorie": [24, 24],
  // Boîtes intrinsèques des exports de la planche (22 et 26) : le tracé y est
  // celui du maître à l'échelle 22/24 et 26/24 — à taille d'affichage égale à
  // celle du contour, le glyphe plein se superpose exactement (story 4.3).
  "icon-categorie-plein": [22, 22],
  "body-zone-homme-plein": [26, 26],
  "body-zone-femme-plein": [26, 26],
  // REWORK07B (`[ChatGPT] PLAN_APPROVED — REWORK07B — contrôles canoniques
  // + structure Tour`, 2026-09-04) : actifs SVG canoniques `wheel-action-
  // cancel.svg`/`wheel-action-validate.svg` (`3089:81`/`3089:83`),
  // remplaçant les glyphes Unicode `✕`/`✓` de `PickerToolbar` dans
  // `DurationWheelPicker.tsx`. Cadre `24×24`, matching le `viewBox` exact
  // de chaque export — le cercle visible `28×28` et la cible tactile
  // `48×48` restent portés par `dimensions.wheelPicker`, jamais par cette
  // taille d'affichage (même patron que `control-back`).
  "wheel-action-cancel": [24, 24],
  "wheel-action-validate": [24, 24],
  "pain-tracking": [24, 24],
  // REWORK09 (mission directe utilisateur, 2026-09-04) : chevron interne
  // de `Forms / Select Field — Source exact` (`2537:1095`), consommé par
  // les contrôles `Durée`/`Pause`/`Séries`/`Répétitions` de `Activity /
  // Parameter Row` dans `ExerciseScreen.tsx`. `14×14`, matching le
  // `viewBox` exact de l'export — distinct de `control-chevron-down`
  // (fonction graphique différente, `24×24`, réutilisée ailleurs pour
  // `Controls/Disclosure`) : pas de substitution/redimensionnement
  // générique entre familles d'icônes (voir `2026-09-04_repetition-pull-
  // down-canonical-icon.md`, § « Contrôle des icônes similaires »).
  "select-field-chevron": [14, 14],
  "guidance-sound-light": [20, 20],
  "guidance-sound-fill": [20, 20],
  "chevron-aller": [7.8, 13.8],
  // D-727 (PROG 18e) : dimensions racine des exports.
  "routine-planning": [18, 18],
  "routine-levels": [18, 18],
  "chevron-ouvrir": [7, 12],
  "chevron-aller-modale": [5.50003, 11.5001],
  "check-sound-chosen": [17.2, 13.2],
  // V2-PRE-1/#287, V2-PRE-2 (T13) : glyphe intrinsèque `24×24` (export SVG
  // exact) — taille d'affichage par défaut (`BodyZoneIcon.tsx`, modale
  // Zones) ; `ProfileEditScreen.tsx` passe `size={44}` explicitement pour
  // le sélecteur de silhouette (deux cercles `64`, icône `44` — CE-UI-01
  // L2001).
  "body-zone-homme": [24, 24],
  "body-zone-femme": [24, 24],
  // Révision r4 : glyphe intrinsèque 20×20 (viewBox exact de l'export, R7a).
  "label-outline": [20, 20],
  // Boîtes intrinsèques des glyphes exportés (centrés par l'appelant dans
  // le cercle `28 × 28` du stepper).
  // Hermann, 23/12/2026 : « les symboles plus et moins doivent être plus gros dans le cercle » — tous les steppers. [8 × 2 et 8 × 8 —
  // remplacé.]
  "stepper-minus": [12, 3],
  "stepper-plus": [12, 12],
  // Exercice libre (23/12/2026) : cadres des `viewBox` exacts.
  "load-weight": [12, 12],
  "cadence-speaker": [17, 17],
  "group-series": [14, 12],
  "customize-series": [14, 12],
  "sides-dot-filled": [10, 10],
  "sides-dot-outline": [10, 10],
  "sides-dot-small-filled": [6, 6],
  "sides-dot-small-outline": [6, 6],
  // Cadre 13 × 13 du `viewBox` exact (ligne structurelle de récupération).
  "recovery-hourglass": [13, 13],
  // Cadres 16 × 16 des `viewBox` exacts.
  "side-change": [16, 16],
  "duration-hourglass": [16, 16],
  // Cadre 24 × 24 du `viewBox` exact ; cercle 32 et cible 44 portés par `CircuitHeader`.
  "view-volumes": [24, 24],
  // Boîtes 25 × 25 des exports ; cercle 34 et cible 44 portés par `CompositionContextHeader`.
  "add-stop": [25, 25],
  "add-stop-active": [25, 25],
  // Cadres 14 × 14 des `viewBox` exacts (puces du placement).
  "placement-recovery": [14, 14],
  "placement-recovery-added": [14, 14],
  // Cadre 12 × 12 du `viewBox` exact (bulle « Retirer la récupération »).
  "remove-recovery": [12, 12],
  "card-media-exercise": [24, 24],
  "card-media-exercise-out-of-circuit": [24, 24],
  "card-category-badge": [13, 13],
  "card-body-zone-badge": [13, 13],
  "card-work-duration": [13, 13],
  "card-recovery-hourglass": [13, 13],
  "card-side-change": [16, 16],
  // Cadre 20 × 20 de l’instance (`9952:44375`), tracé débordant de 3,75 % de chaque côté : 21,5.
  "edit-movement": [21.5, 21.5],
  // Catalogue connecté A1 : boîtes intrinsèques des exports (le tracé y déborde de la boîte Figma
  // de la demi-épaisseur du trait) ; rendues à cette taille, centrées dans leur emplacement.
  "library-chevron-go": [7.8, 13.8],
  "library-chevron-go-small": [5.50003, 11.5001],
  "library-add": [14.5, 14.5],
  "library-send": [15.5, 15.5],
  "library-book-profile": [18.5, 14.5984],
  "library-book": [18.5, 14.5984],
  "library-book-empty": [19, 15.0984],
  "library-book-source": [17.4, 14.3997],
  "library-file": [13.5, 17.5],
  "library-computer": [17.5, 13.5],
  "library-success": [21.0001, 18.0001],
  "library-error": [17.5, 15.5],
  "library-warning": [17.5, 15.5],
  "movement-equipment": [16, 16],
  "movement-media-add": [28, 28],
  "library-wifi-off": [18, 16],
  "library-resume": [13.5002, 13.5002],
  "library-list-plus": [20, 20],
  "library-list-plus-selected": [20, 20],
  "calendar-plan": [18, 18],
  "screen-menu-inactive": [40, 32],
  "screen-menu-active": [40, 32],
  "library-share-users": [18, 18],
  "library-share-spaces": [18, 18],
  "library-share-public": [18, 18],
  "profile-avatar-initials": [64, 64],
  "profile-photo-camera": [16, 16],
  "profile-silhouette-homme": [9.30769, 27.5],
  "profile-silhouette-femme": [9.01882, 27.5],
  "dashboard-suggestion": [18, 18],
} as const;

/**
 * Opacité par défaut intrinsèque à un nom d'icône — REWORK07-A (`[ChatGPT]
 * CHANGES_REQUESTED — REWORK07-A — ICON / STRUCTURE / MOVABLE UNIQUEMENT`,
 * 2026-09-04) : jusqu'ici, l'opacité `0.5` du pictogramme
 * `Icon / Structure / Movable` était un littéral local (`opacity={0.5}`)
 * répété à chaque appelant (`CompositionScreen.tsx`, rangées limites et
 * ligne Exercice) — aucune garantie qu'un futur appelant l'applique aussi.
 * Portée ici comme valeur par défaut du composant partagé : tout appel
 * `<KodjoIcon name="composition-reorder" />` sans prop `opacity` obtient
 * automatiquement `0.5`, sans paramètre d'écran. Absente de ce registre
 * pour un nom = opacité par défaut `1`, comportement inchangé pour toutes
 * les autres familles d'icônes. La prop `opacity` explicite reste
 * disponible et prioritaire si un appelant a un besoin réellement différent
 * (aucun cas actuel).
 */
const defaultOpacities: Partial<Record<keyof typeof sources, number>> = {
  "composition-reorder": 0.5,
};

export type KodjoIconName = keyof typeof sources;

export type KodjoIconProps = {
  name: KodjoIconName;
  /**
   * Opacité explicite — remplace la valeur par défaut intrinsèque de `name`
   * (`defaultOpacities`, `1` si absente) pour CETTE instance uniquement.
   * Optionnel ; la plupart des appelants n'ont pas besoin de la fournir,
   * REWORK07-A ayant justement supprimé les littéraux locaux redondants
   * pour `composition-reorder`.
   */
  opacity?: number;
  /**
   * Recolore l'icône (`Image.tintColor`, `expo-image`) — correction T-04
   * (contre-recette iPhone, `[ChatGPT] DEVICE NO-GO — PHASE02 REWORK03
   * CUMULATIVE CORRECTION`, 2026-09-03) : premier appelant, le chevron
   * blanc du contrôle Tour sur fond violet. Optionnel, `undefined` par
   * défaut — n'affecte aucun des appels existants (rendu SVG source
   * inchangé). Rendu réel non vérifiable sans device
   * (`NON_VERIFIABLE_DEVICE`, voir le rapport de mission) : `tintColor`
   * recolore fiablement une image à canal alpha uniforme, mais son effet
   * exact sur un SVG multicolore n'est pas garanti — n'utiliser que sur des
   * glyphes monochromes connus (chevrons, flèches).
   */
  tintColor?: string;
  /**
   * Taille d'affichage explicite, en points (carrée) — remplace la taille
   * par défaut de `name` pour CETTE instance uniquement, sans jamais
   * modifier la taille par défaut des autres appelants du même nom.
   * Correction T-04/R4-10 (contrôle Tour, `[ChatGPT] REWORK04
   * IMPLEMENTATION AUTHORIZED — DESIGN COMPLEMENTS REVIEWED`, 2026-09-03) :
   * premier appelant, le chevron du contrôle Tour (`28×28`), trop petit
   * pour la taille par défaut de `control-chevron-down` (`24×24`,
   * partagée avec `SessionCard`/`ExerciseScreen`, non modifiable
   * globalement sans les affecter). Optionnel, `undefined` par défaut —
   * n'affecte aucun appel existant qui ne le fournit pas. Un
   * redimensionnement d'affichage d'un SVG vectoriel n'altère pas son
   * tracé (contrairement à un remplacement d'asset).
   */
  size?: number;
  testID?: string;
};

/**
 * Point d'entrée unique des icônes KODJO.
 *
 * Les sources sont les exports SVG exacts du Design System Figma. Les
 * dimensions logiques restent celles des nœuds de référence ; le SVG assure
 * un rendu indépendant de la densité de pixels, sans glyphe de substitution.
 */
export function KodjoIcon({ name, opacity, tintColor, size, testID }: KodjoIconProps) {
  const [defaultWidth, defaultHeight] = sizes[name];
  const width = size ?? defaultWidth;
  const height = size ?? defaultHeight;
  const resolvedOpacity = opacity ?? defaultOpacities[name] ?? 1;

  return (
    <Image
      source={preloaded.get(name) ?? sources[name]}
      style={{ width, height, opacity: resolvedOpacity, tintColor }}
      contentFit="contain"
      accessible={false}
      testID={testID}
    />
  );
}

/**
 * Recette iPhone du 07/11/2026 (Hermann, remarque D : « l'affichage se fait en deux temps : le symbole de la zone corporelle
 * (pas son cercle) apparait avec un décalage d'une seconde environs ») et du 08/11/2026 (b-cat-fondu : « puis arrivent les
 * zones corporelles bien après ») : les icônes sont des SVG affichés par `expo-image`, chargés et décodés de façon asynchrone.
 * [07/11 : préchargement `Image.prefetch(…, "memory-disk")` — remplacé le 08/11/2026 : `prefetch` range l'image dans le cache
 * des originaux, alors qu'une icône (`cachePolicy` « disk » par défaut) n'interroge jamais la mémoire ; chaque pastille
 * repassait par une lecture disque et un décodage SVG asynchrones (sources `expo-image` 57.0.3, `ImageModule.swift`
 * « prefetch » et `ImageUtils.swift` `createSDWebImageContext`).]
 * Préchargement en image native (`Image.loadAsync`, référence gardée ici) : une icône préchargée reçoit cette image pour
 * source et s'affiche dès son montage, sans chargement ni décodage. Sans effet sur le tracé ; tout échec est ignoré
 * (affichage normal, asynchrone).
 */
const preloaded = new Map<KodjoIconName, ImageRef>();
const preloading = new Map<KodjoIconName, Promise<boolean>>();

function preloadOne(name: KodjoIconName): Promise<boolean> {
  if (preloaded.has(name)) return Promise.resolve(true);
  const pending = preloading.get(name);
  if (pending !== undefined) return pending;
  const task = (async () => {
    try {
      const ref: ImageRef | null | undefined = await Image.loadAsync(sources[name]);
      if (ref === null || ref === undefined) return false;
      preloaded.set(name, ref);
      return true;
    } catch {
      return false;
    } finally {
      preloading.delete(name);
    }
  })();
  preloading.set(name, task);
  return task;
}

/** Précharge des icônes en image native ; vrai si toutes sont prêtes. */
export function preloadKodjoIcons(names: readonly KodjoIconName[]): Promise<boolean> {
  return Promise.all(names.map(preloadOne)).then((ready) => ready.every(Boolean));
}

/** Icônes préchargées, ou abandon après `timeoutMs` (l'écran n'est jamais bloqué) : vrai si toutes sont prêtes. */
export function whenKodjoIconsReady(names: readonly KodjoIconName[], timeoutMs: number): Promise<boolean> {
  if (names.every((name) => preloaded.has(name))) return Promise.resolve(true);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  return Promise.race([preloadKodjoIcons(names), timeout]).finally(() => clearTimeout(timer));
}

/** Image native d'une icône préchargée (tests et diagnostic). */
export function preloadedKodjoIcon(name: KodjoIconName): ImageRef | undefined {
  return preloaded.get(name);
}

/** Tests : oublie les images préchargées. */
export function resetPreloadedKodjoIconsForTests(): void {
  preloaded.clear();
  preloading.clear();
}
