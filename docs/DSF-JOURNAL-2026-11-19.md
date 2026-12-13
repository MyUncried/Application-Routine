# DSF — Journal des routines (Calendrier)

Date : 19/11/2026 — décision D-535 (registre, ch07). Écran Figma : « Calendrier — Journal — MVP ».
Remplace la vue Jour du calendrier (supprimée le 19/11/2026). Rendu non vérifié visuellement (contrôle géométrique seul).

## 1. Contenu

Le Journal est la **liste des routines créées**, et non leur planification dans le temps. Une carte par routine. Aucune séparation horizontale, aucune date de regroupement, aucun bouton d’action (Terminer, Démarrer…) ; les cartes sont espacées de 8 px.

## 2. Zone de contexte

Bande de 402 × 115 (inchangée), onglet « Journal » actif (voir DSF Barre de titre à onglets).
- Ligne 1 : « Actives N · Terminées N » (compteurs). [Remplacé en partie le 23/11/2026 (D-584 ; Hermann : « la liste est filtrée par défaut sur les routines actives, il faut que dans ce cas le filtre Actives soit actif en bleu. Appuyer sur le filtre pour l'enlever, idem pour les Terminées, ne rien sélectionner affiche toutes les routines sans filtre ») : « Actives » est sélectionné par défaut, en bleu ; un appui le désélectionne ; « Terminées » suit la même règle (sélection unique) ; sans sélection, toutes les routines. Remplace « sans choix, la liste par défaut (routines actives) » ci-dessous.] [« Planifiées N · Terminées N » depuis la recette du 19/11/2026 au soir (j1-compteurs).] [Recette du 21/11/2026 (Hermann : « Cliquer sur Actives ou Terminées doit filtrer la liste ») : chaque libellé filtre la liste sur ce statut, comme la bascule « Un exercice · Plusieurs » du Catalogue (libellé actif en bleu ; retoucher le retire) ; sans choix, la liste par défaut (routines actives, D-540).] **D-540 (20/11/2026)** : une routine est active si elle a au moins un créneau à venir ou rattrapable, terminée sinon (état calculé). La liste n’affiche par défaut que les routines actives ; les terminées s’obtiennent avec le statut « Terminées » du filtre [remplace « Archivées »].
- Ligne 2 : champ Rechercher, contrôle Filtre, contrôle Tri, bouton Planifier.
- Aucune navigation par date.

## 3. Carte de routine

[Remplacé le 13/12/2026 (D-695) : onglet « Routines » ; colonne gauche = date de début, « au » date de fin et jauge d'avancement, centrées ; routines groupées par programme (en-tête : pastille, nom, dates ; « Sans programme » en dernier) ; ligne 1 = nom (14) ; ligne 2 = liste des exercices (sans les zones) ; ligne 3 = fréquence en toutes lettres ; hauteur 84 ; tri par date de début dans chaque groupe ; composant Figma « Carte routine » 14706:26801. Le détail ci-dessous est conservé pour mémoire.]

Famille de la carte d’agenda (DSF Agenda § 5), hauteur 72, teinte unique `#EAEAFF` (couleur de l’onglet Journal sélectionné) pour le cadre et la bande, repères épais gauche et droite en bleu-violet moyen. [Remplacé le 19/11/2026 au soir (constat E) : bleu pour une routine planifiée (au moins une occurrence à venir), gris sinon.]
- Colonne gauche (cadre) : **date de création** de la routine.
- Ligne 1 : nom de la routine (16), précédé du chevron de déploiement.
- Ligne 2 : spécialité · zones corporelles. [Recette du 20/11/2026 (r20-j-deploye) : précédée du symbole des zones corporelles.]
- Ligne 3 : récurrence (ex. « Chaque lundi et jeudi · jusqu’au 28 déc. »). [Remplacé le 20/11/2026 (r20-j-deploye) : « N créneaux, du X mois au Y mois », « Aucun créneau à venir » ; la récurrence reste au déployé [retirée du déployé le 21/11/2026, a31-journal]. [Recette du 22/11/2026 (constat c — Hermann : « la mention d'une entrée à venir dans le journal et du filtre est incorrecte (cela doit faire mention des occurrences planifiées) ») : un créneau à venir déjà exécuté (séance faite en avance) n'est plus compté, ici comme dans la modale « Filtrer par routine » de l'Agenda.] Routine à plusieurs séances : repère « P » cerclé devant le nom (constat A).]
- À droite : bouton « Modifier la planification » — composant `DSF / Actions / Édition — carré` (32 × 32, crayon `icon/modifier`, fond `#F3F4F9`, coins 10). [Retiré le 20/11/2026 (r20-j-navigation, r20-j-deploye : « Retirer le crayon ») ; le cadre de gauche ouvre la planification.]

## 4. Comportement

- Toucher la carte (ou le chevron) la **déploie** : le déployé est identique à celui de l’Agenda et du catalogue des séances (filet de séparation, puis composition de la séance : exercices, cycles et circuits). [Recette du 19/11/2026 au soir : cadre de gauche → planification, centre → déployer, droite → crayon (constat B) ; le déployé commence par la récapitulation des jours planifiés (constat A) et « N occurrences à venir · du … au … » (constat E) ; glisser vers la gauche découvre Dupliquer et Supprimer (constat C).] [Recette du 20/11/2026 (r20-j-deploye) : sans filet en tête ; récapitulation sans symbole ; plus de ligne « N occurrences à venir » ; séances d'un parcours rapprochées.] [Recette du 21/11/2026 (a31-journal — Hermann : « supprimer la première ligne avec les jours de la semaine affichés (informations visible en regardant la planification) ») : plus de récapitulation des jours planifiés en tête du déployé. Validation d'une modification sans changement : ni message de confirmation ni enregistrement ; « Annuler » et « Confirmer » côte à côte, même taille, dans « Modifier cette routine » (Hermann : « mettre « Annuler » sur la même ligne que « Confirmer », avec les mêmes dimensions »). Supprimer (constat D) : « Supprimer cette routine », « La routine et ses N créneaux seront supprimés. »] [Recette du 22/11/2026 (r22-j-supprimer — Hermann : « Journal : Changer le Nom de l'option glisser gauche, de Supprimer à Terminer. Modifier le titre de la fenêtre de dialogue avec "Terminer cette routine". ») : action glissée « Terminer », fenêtre « Terminer cette routine » ; messages et effet inchangés (D-537, D-540). Constat d (Hermann : « Modifier la séquence d'un parcours (déjà exécuté / ou pas) modifie la séquence de son nom sans qu'on s'en rende compte. Un message de type snackbar pour informer "Le nom du parcours a été changé pour refléter l'ordre des séances", pendant 1 seconde. ») : message noir temporaire d'une seconde, sans action, sur le Journal, quand l'enregistrement change le nom généré [remplacé le 23/11/2026 (c35-journal-nom — Hermann : « le snackbar apparaît après le message de confirmation de la modification, au lieu d'apparaître dès que le changement d'ordre est effectué. Il faut mettre une durée de 2s ») : dans la modification de la routine, dès le déplacement d'une séance qui change le nom généré, pendant deux secondes].]
- Le bouton « Modifier la planification » **ouvre la routine**.
- Tri par défaut : date de création / modification, la plus récente en haut.
- Filtres : spécialité, catégorie, format, zones corporelles, programme.
- « Active » : la routine a au moins une occurrence en cours ou à venir ; « Terminée » : sa récurrence est arrivée à son terme (plus aucune occurrence à venir). Définition retenue par Claude (19/11/2026) ; une routine sans date de fin reste active.

## 5. Modifier la routine depuis le Journal (D-536)

La modification porte toujours sur la routine entière, sans choix. Elle ne s’applique qu’aux occurrences **non commencées** ; les occurrences commencées (une séance lancée) restent inchangées, séquence et statut. Un changement global ne remplace que les réglages non modifiés à la main sur l’occurrence, par groupe : date et heure ; séances ; rappel. À la sauvegarde : « N créneaux non commencés seront modifiés. ». [Remplacé pour la cible le 10/12/2026 par D-635 : bornage strict, plus d'occurrence future hors période pour une routine rattachée ; comportement implémenté inchangé.] [Routine d’un programme dont des créneaux à venir sortent de la période (D-566) : depuis le 23/11/2026 (D-587 ; Hermann : « il ne faut pas afficher la deuxième fenêtre » ; « titre : Modifier la routine ; Texte primaire : "X créneaux..." inchangé ; puis les trois boutons »), une seule fenêtre « Modifier la routine » — « Les supprimer », « Les garder dans le calendrier », « Annuler » — dont la réponse enregistre directement, sans cette confirmation à la suite.] Les occurrences à venir déjà modifiées à la main (exceptions) restent comptées dans « X à venir ».

## 6. Suppression d’une routine (D-537)

Une occurrence commencée n’est jamais supprimée. Routine sans occurrence commencée : supprimée avec toutes ses occurrences (« La routine et ses N créneaux seront supprimés. »). Routine avec au moins une occurrence commencée : ses occurrences non commencées sont supprimées, la routine est archivée (filtre « Archivées »), son historique est conservé (« N créneaux non commencés seront modifiés ; La routine sera archivée. ») [remplacé le 20/11/2026 par D-540 : plus d’archivage ; la routine devient terminée (filtre « Terminées ») ; message « N créneaux non commencés seront supprimés. La routine sera terminée. » ; l’action glissée « Archiver » est supprimée, « Supprimer » reste]. Un seul dialogue : titre « Supprimer cette routine », message (selon la présence d’historique), « Confirmer », « Annuler » en haut à gauche. Écrans Figma : « P-Modal — Supprimer une routine — Journal » (sans historique), « P-Modal — Supprimer une routine avec historique — Journal » (avec historique ; [ancien nom « Supprimer et archiver une routine » remplacé le 20/11/2026]) : deux messages du même dialogue. Composant : `DSF / Overlays / Confirmation`, variantes « Titre seul » et « Titre et message ».

## 6 bis. Nom des routines (D-580)

- Le nom d'une routine est **unique parmi les routines actives**, sans distinguer majuscules, minuscules, accents ni espaces de bord. Un nom vide est refusé (« Nom obligatoire »).
- À la création, le champ Nom est prérempli avec le nom par défaut (celui de la séance, ou les noms reliés par « + »). Si ce nom est déjà pris par une routine active, le champ propose le premier nom libre : « Tabata (2) ». L'utilisateur peut le modifier. Si l'utilisateur saisit lui-même un nom déjà pris : « Ce nom est déjà utilisé » sous le champ ; rien n'est enregistré. [Précisé le 23/11/2026, réponses de Hermann : 1 « oK » — un nom suffixé (« Tabata (2) ») est un nom personnalisé et ne suit plus la composition ; 2 « oK » — en modification, un nom saisi déjà pris est gardé, avec le message ; 3 « Non, pendant la saisie » — en modification, le nom d’une routine active est vérifié pendant la saisie (message, coche désactivée) ; une routine terminée que la modification réactive reste contrôlée à l’enregistrement. Contrôle à la seule coche en modification — remplacé.]
- Une routine **terminée** garde son nom et libère l'unicité ; elle se distingue par la date de création du cadre de gauche et par sa période.
- Une modification qui **réactive** une routine terminée (période étendue, créneaux ajoutés) vérifie le nom : s'il est pris par une routine active, l'écran reste ouvert avec la proposition du premier nom libre.
- L'unicité des noms de séances ne change pas.

## 7. À clarifier

- Écran de filtre du Journal (valeurs des cinq critères) : non dessiné.
- « Spécialité » : propriété à définir (voir DSF Agenda).
- Code couleur des cartes : proposé = bleu s’il reste des occurrences à venir, gris sinon (teinte de l’Agenda pour le futur) ; non arbitré, la teinte actuelle `#EAEAFF` est provisoire. [Tranché par la recette du 19/11/2026 au soir (constat E, § 3) : bleu pour une routine planifiée, gris sinon.] Compteurs : « Actives · Terminées » ne couvre pas une routine jamais planifiée.

[Contre-recette du 20/11/2026 et missions D-536 / D-537 (classe B, registre ch07) :
- carte, ligne 3 : précédée du symbole du calendrier (r21-j-carte) ;
- déployé : sans répétition, ni ligne vide ni filet sous le cadre ; nom de chaque séance toujours affiché (r21-j-deploye) ;
- glisser vers la gauche : la liste reste figée (constat A) ;
- modifier la routine : confirmation « N créneaux à venir seront modifiés. » ; seules les occurrences non commencées changent, et seulement dans les groupes non modifiés à la main (D-536) ;
- supprimer : sans historique, « La routine et ses N créneaux seront supprimés. » ; avec historique, « N créneaux non commencés seront supprimés ; La routine sera archivée. » ; sans créneau à supprimer, titre « La routine <nom> sera supprimée » sans message ; « Annuler » en haut à gauche, « Confirmer » pleine largeur (D-537, `DSF / Overlays / Confirmation` « Titre seul » / « Titre et message ») ;
- routine archivée : visible avec le filtre « Archivées » seulement.]

[Recette du 20/11/2026 (Hermann) : repère « P » d'un parcours après le nom, cercle affiné, comme l'Agenda. Classe B ; rapport `2026-11-20_JOURNAL-REPERE-PARCOURS.md`.] [Conservé le 21/11/2026 (D-553) : Ⓟ après le nom de Routine ; Figma `12736:25026`.]

[Mise en œuvre du 20/11/2026 — D-540 (§ 2 et § 6 de la branche `docs/planification-grille-creneaux`, commit 171f9ca3, non fusionnée) : routine active (créneau à venir ou rattrapable) ou terminée, état calculé ; liste par défaut = actives ; statut « Terminées » du filtre ; compteurs « Actives · Terminées » ; plus d'archivage : suppression avec historique = créneaux non commencés retirés, « N créneaux non commencés seront supprimés. La routine sera terminée. ». Classe A ; rapport `2026-11-20_CYCLE-VIE-ROUTINE.md`.]

[Recette du 20/11/2026 (Hermann) : fenêtre « Supprimer cette routine » — « Annuler » et « Confirmer » côte à côte, même format. [« Annuler » en haut à gauche — remplacé.]]

## Évolution validée du 21/11/2026 — Journal / filtre

La représentation du Journal reste **une carte par Routine**. Une Routine à plusieurs Séances (Parcours) est présentée sur **une seule ligne** avec le symbole Ⓟ et le nom de Routine ; la composition reste au déployé. Une Routine à Séance unique est présentée par son nom de Routine dans le Journal. Le filtre de l'Agenda reprend exactement cette représentation compacte, sans dérouler les Séances d'un Parcours en lignes distinctes. Les noms de Routines ne sont plus uniques et peuvent être générés ou personnalisés. [Unicité remplacée le 23/11/2026 (D-580, nom unique parmi les routines actives) : voir § 6 bis.] **Les clauses antérieures incompatibles de ce DSF sont supersédées** par [la décision du 21/11/2026](KODJO-Agenda-seances-journal-filtre-2026-11-21.md). Figma ajusté le 21/11/2026, à valider : carte « Mobilité du matin » (`12736:25026`) de « Calendrier — Journal — MVP » (`1992:5510`), Ⓟ après le nom (règle du 20/11/2026) ; ligne `12798:26926` du filtre `12795:25088` ; vue filtrée `12799:24881`.

## Bouton flottant — 22/11/2026 (D-558)

« Planifier » quitte la zone de contexte. Le bouton flottant (calendrier « + ») crée une routine. Le champ « Rechercher » s'élargit, le filtre et le tri passent à droite. Voir [DSF Bouton flottant](DSF-BOUTON-FLOTTANT-2026-11-22.md).
