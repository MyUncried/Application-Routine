# 2026-12-10 — PROGRAMME-PLAN-COMPTAGE-NAVIGATION

## Identifiant et objectif

Traiter trois suites de la revue indépendante du 10/12/2026 demandées par Hermann :
1. maquette Figma PROG 14 (matrice des paliers) : retirer la carte « Me demander de confirmer » ;
2. corriger le texte de la maquette PROG 18 ;
3. décrire comment le plan compte les séances et comment on y navigue (constats I02 et I03).

Le quatrième point (plan de développement) est hors périmètre de cette mission, sur instruction de Hermann.

## Branche et commit de départ

- Branche : `docs/programmes-paliers-reconciliation-20261210`
- Commit de départ : `9fd6f650`

## Constats et modifications

| Point | Constat | Action |
|---|---|---|
| PROG 14 (13973:25338) | La ligne « Me demander de confirmer » avait déjà été retirée le 10/12 au matin (D-633) ; la capture actuelle ne la montre plus (constat conforme à la revue, § 7). | Aucune modification nécessaire. |
| PROG 18 (14171:25857) | Synthèse de la routine : « du 29 sept. à la transition de phase », contraire à D-633 et D-635. | Texte remplacé par « du 29 sept. au 12 oct. », cohérent avec l'écran de planification 14177:25942. |
| I02, I03 | Comptage et navigation non spécifiés. | Décision D-672 (registre) ; contrat CE-PROG-02-C (chapitre 13) : sections « Comptage » et « Navigation », la ligne « À compléter » est réduite à « Enregistrer » et A01 ; chapitre 10 : règle résumée. |

## Choix faits pour D-672, à contrôler en revue

- « Réalisées » = séances complétées (A12 : aucune convention existante ne compte les partielles).
- Durée réalisée = durée enregistrée des séances complétées, pour comparer des séances comparables.
- Séance supprimée : aucune marque dans le plan (elle reste dans l'Agenda).
- Séance lancée non terminée : marque « à venir » jusqu'à son état final.
- Couleurs de la frise à la semaine : vert (toutes), orange (une partie), rouge (aucune) pour une semaine passée ; bleu en cours ; gris à venir.
- Fenêtres : 6 semaines (frise au jour), 13 semaines (frise à la semaine), un mois (calendrier) ; flèches d'une fenêtre, grisées aux bornes.
- Vue mémorisée prioritaire sur la vue par défaut ; choix de vue hors brouillon.

## Preuves et tests

Aucun test applicable (documentation et maquette). Figma vérifié par capture de PROG 14 et PROG 18.

## Hors périmètre / non traité

Plan de développement (autre mission). Conditions d'activation de « Enregistrer » et marquage d'une échéance ferme (A01), restés « à compléter » dans CE-PROG-02-C.

## Vérifications sur appareil réel

Aucune (conception non implémentée).

## Fichiers modifiés

- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` (D-672)
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` (CE-PROG-02-C)
- `docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md`
- ce rapport
- Figma : nœud 14187:1359 (PROG 18)

## Commit final et état Git

Communiqués dans le compte rendu de livraison.

## Complément du 10/12/2026 — sélecteur de période (D-673)

- Demande de Hermann : sélecteur unique de la période (Début, Pendant, Fin, interrupteur « Date de fin fixe »), sur le modèle de Rappels ; règle le marquage d'une échéance ferme (A01).
- Figma : PROG 13c Créer un programme — Période, sélecteur unique (14409:25937) ; variantes à sélecteurs séparés supprimées.
- Registre D-673 ; CE-PROG-02-C (zone de contexte, sélecteur de période, « À compléter » réduit à « Enregistrer »). Aucun test applicable.
- Précision D-673 : avec une fin fixe, la durée est la variable (Pendant en lecture seule) ; le début ne change qu'à la main.

## Complément du 11/12/2026 — séances et jours de repos (D-674)

- Règles A et B de Hermann et précisions 1 à 3 : registre D-674 ; annotations D-669 A04, D-672, calendrier du programme ; chapitre 10 ; contrat CE-PROG-02-C. Aucun test applicable.
- Précisions validées par Hermann (« ok sur les deux ») : repos inséré, toute la suite est décalée de la durée du repos et la fin du programme recule (perte du jour de semaine acceptée en mode glissant) ; « + Planifier une séance », séance du jour choisi manuelle (B3), répétitions générées (A). Registre D-674 et chapitre 10. Classe B. Aucun test applicable.

## Complément du 12/12/2026 — structure du programme (D-690)

- Demande de Hermann : sélecteur unique pour la structure et date du premier repos choisie ; proposition validée (« Validé »).
- Figma : écran PROG 13d (14489:1425), copie de PROG 13c ; carte « Structure du programme » (Périodes, Repos, Durée du repos, Tous les, Premier repos avec calendrier, Placement) ; phrase de réglage en résumé.
- Documentation : registre D-690 et annotation D-669 A02 ; calendrier du programme (règle commune) ; contrat CE-PROG-02-C ; chapitre 10. Classe B.
- Hors périmètre : le plan de développement (arbitrage Q3-1 pour les repos) est sur une autre branche ; correction à transmettre à la session qui le tient. Aucun test applicable.
- Précision du 12/12/2026 (Hermann) : comme pour les dates, la carte se pose par-dessus l'écran avec un voile grisé. PROG 13d corrigé (voile, carte au premier plan, écran ramené à 874 et placé sous PROG 13c sur la grille) ; D-690 et CE-PROG-02-C précisés, sélecteur de période compris.
- Reprise du 12/12/2026 (Hermann) : PROG 13d intercalé après PROG 13c dans la rangée des écrans PROG (écrans suivants décalés d'un rang) ; cartes centrées verticalement ; carte de PROG 13c refaite sur le rendu développé (lignes, calendrier au style iOS, voile grisé), carte de PROG 13d au même style. D-690 et CE-PROG-02-C précisés (carte centrée).
- Précision du 12/12/2026 (Hermann) : la durée de la période puis son type, sur deux lignes. PROG 13d, D-690 et CE-PROG-02-C mis à jour.
- Précision du 12/12/2026 (Hermann) : ligne d'explication grise sous le type de période. PROG 13d, D-690 et CE-PROG-02-C mis à jour.
- Demande du 12/12/2026 (Hermann) : date de dernier repos. PROG 13d (ligne « Dernier repos », « Fin du programme » par défaut) ; D-690, CE-PROG-02-C, calendrier du programme, chapitre 10.
- Précision du 12/12/2026 (Hermann) : Premier repos avant la cadence ; « Tous les » renommé « Récurrence » (valeur « Tous les 10 jours »). PROG 13d, D-690, CE-PROG-02-C.
- Précisions du 12/12/2026 (Hermann) : « Tous les » écrit avant la valeur de Récurrence ; explication grise sous Placement. PROG 13d, D-690, CE-PROG-02-C.
- Précision du 12/12/2026 (Hermann) : sur l'écran du programme, la phrase de réglage ne change pas, sans la conséquence du repos. Figma : conséquence retirée de PROG 17 à 21 (contenu remonté d'une ligne), phrase de PROG 13d sans « à partir du » ; D-690, D-633 (annotation) et CE-PROG-02-C.

## Complément du 12/12/2026 — phase unique (D-691)

- Question de la session de développement (afficher et rendre réelle une phase sans découpage) ; recommandation validée par Hermann.
- Figma : PROG 16 renommé « Programme à phase unique » ; le cadre « Sans phase » devient le cadre de la phase unique (nom et durée) sur PROG 13, 13b, 13c, 13d et 16.
- Documentation : registre D-691 et annotations (D-633 phases, D-669 A10, D-690) ; CE-PROG-02-C ; calendrier du programme (M1, M4) ; chapitre 10. Classe B. Aucun test applicable.
- Demande du 12/12/2026 (Hermann) : repos calés sur les périodes (fin ou début de période, toutes les N périodes) ou personnalisés. PROG 13d : ligne Récurrence ouverte (segmenté + roulette « Toutes les 1 période »), Premier repos masqué hors Personnalisé. D-690, CE-PROG-02-C, calendrier du programme.
- Précision du 12/12/2026 (Hermann) : pas de grisé de « Début de période » en repos inséré ; les trois choix restent disponibles. D-690.
- Demande du 12/12/2026 (Hermann) : ligne des mois au-dessus de la ligne des jours, cadres des phases dans le tableau des frises. Figma PROG 19 et PROG 20 ; D-633 (en-tête des frises) et CE-PROG-02-C.
- Précision du 12/12/2026 (Hermann) : cadres de phase sur fond blanc, limites verticales partant de la ligne des jours, mois en entier et en gras quand la place le permet. PROG 19 et 20 ; D-633, CE-PROG-02-C.
- Précision du 12/12/2026 (Hermann) : mois en taille 13, non gras ; la limite du début de mois monte jusqu'à la ligne des mois. PROG 19 et 20 ; D-633, CE-PROG-02-C.
- Précisions du 12/12/2026 (Hermann) : bord gauche et début de mois jusqu'à la ligne des mois (barres existantes), cadres des phases au premier plan, marges de la ligne des mois, repos jusqu'à la ligne des jours, hiérarchie des délimitations (jour, période, mois en pointillé, transition, repos). PROG 19 et 20 ; D-633, CE-PROG-02-C.
- Précisions du 12/12/2026 (Hermann) : variantes PROG 19b et 20b (titre dans la barre, sans statut de séance, non arbitrées) ; espace autour des séparateurs du suivi de la douleur sur les écrans du programme ; phase sélectionnée sur le fond bleu clair des valeurs actives. D-633, CE-PROG-02-C.
- Décision du 12/12/2026 (Hermann) : PROG 19b retenue comme référence de la frise au jour (titre dans la barre, sans marque de statut) ; largeur des phases = jours calendaires, repos compris. D-633 (programme en cours, en-tête des frises), D-672 (marques), CE-PROG-02-C, calendrier du programme. Frise à la semaine non revue. Renommage de PROG 19b après le développement.

## Complément du 13/12/2026 — vues descriptives (D-692)

- Figma : PROG 20c (première ébauche), 20d (liste par semaine, exercices), 20e (différentiel, écarté), 20f (tableau par phase), insérés après PROG 20 et 20b.
- Décision de Hermann : développer 20d et 20f pour essai, à la place de la frise à la semaine. Registre D-692, annotations D-672 ; CE-PROG-02-C. Classe B. Aucun test applicable.
- Décision du 13/12/2026 (Hermann) : modification en cours de programme, structure immédiate et séances du jour protégées. Registre D-693 ; calendrier du programme (Prospectif, P8). Classe B. Aucun test applicable.
- Précision du 13/12/2026 (Hermann) : calendrier du programme, numéros plus petits, pastilles dans la bande de phase, nom de phase en petites capitales dans l'espace libre. PROG 21 ; D-633 (calendrier).
- Précision du 13/12/2026 (Hermann) : calendrier, nom de phase au début de chaque phase, pastilles alignées à droite et cerclées de blanc, bandes claires. PROG 21 ; D-633.
- Précision du 13/12/2026 (Hermann) : calendrier, semaines en bandes blanches espacées, séparations des jours limitées à la semaine, nom de phase une seule fois. PROG 21 ; D-633.
- Précision du 13/12/2026 (Hermann) : calendrier, jour sélectionné en rond bleu, jours hors programme atténués, repos hachurés sur la bande seulement ; numéro de semaine non appliqué (semaines du calendrier ≠ périodes glissantes). PROG 21 ; D-633.
- Mise à jour du 13/12/2026 (Hermann) : composant « Contrôle — Vue du plan » à quatre symboles (frise, liste, tableau, calendrier) repris du développement, variante « tableau sélectionné » ajoutée ; instances mises à jour sur les écrans du programme, flèches recalées ; titres « Semaines planifiées » (PROG 20d) et « Progression hebdo » (PROG 20f). D-692 annoté.
- Nettoyage du 13/12/2026 (Hermann) : écrans PROG 20, 20b, 20c et 20e supprimés de Figma ; rangée des écrans PROG recompactée. CE-PROG-02-C annoté.

## Complément du 13/12/2026 — couleurs des phases (D-694)

- Planche Figma des thèmes (14656:26238), sous la rangée des écrans PROG. Règles de Hermann : couleur selon l'ordre des phases, thèmes multicolores et monochromes, reprise du thème au-delà de 6 phases. Registre D-694 (en conception). Aucun test applicable.
- Illustration du 13/12/2026 (Hermann) : thème Nature appliqué sur PROG 19b, 20d, 20f, 21 et PROG 7 ; ligne « Couleurs des phases » dans la carte de structure (PROG 13d). D-694.
- Précisions du 13/12/2026 (Hermann) : vue liste, couleur sur l'en-tête des semaines ; carte programme, frise des phases avec nom et durée, triangle d'aujourd'hui, ligne « planifications · séances » retirée. PROG 7, 20d ; D-694, CE catalogue des programmes.
- Précisions du 13/12/2026 (Hermann) : carte programme, cadres plus hauts, triangle sous la frise, thème Océan sur le second programme, frise contrainte à la largeur de la carte (pas de glissement). D-694.
- Décision du 13/12/2026 (Hermann) : légende sous la frise de la carte programme quand un nom est tronqué ou masqué. PROG 7 (troisième carte « Saison triathlon », thème Rose, 8 phases). D-694.

## Complément du 13/12/2026 — choix du thème dans la carte de période (D-694)

- Demande de Hermann : « Il faut la modale de choix des couleurs […] Le mettre avec le choix des dates » ; « Retirer le titre du thème à côté des couleurs ».
- Figma : nouvel écran PROG 13e (14687:26238), inséré après PROG 13c, rangée décalée de 482 ; ligne « Thème de couleurs » (six pastilles, sans nom) ouverte sur la liste des 9 thèmes. Ligne « Couleurs des phases » retirée de la carte de structure (PROG 13d, 14502:1506).
- Docs : D-694 (choix du thème annoté remplacé ; hauteur des cadres de la carte du catalogue corrigée à 42 pt) ; CE-PROG-02-C (sélecteur de période complété).
- Classe B. Aucun test applicable (documentation et maquette).

## Complément du 13/12/2026 — vue tableau, nom de phase dans l'en-tête

- Demande de Hermann : « mets le nom de la phase sur la première ligne du tableau et le nombre de semaine juste en dessous » ; « c'est déjà développé comme ça ».
- Figma PROG 20f (14615:26381) mis en conformité : nom et durée dans l'en-tête de chaque carte, intertitres retirés.
- Docs : D-692 précisé. Classe A (conformité au développement), rien à développer. Aucun test applicable.

## Complément du 13/12/2026 — analyse des formats de programme

- Demande de Hermann : analyse des programmes (sport, fitness, yoga, remise en forme) en vue d'une page de formats de programme, sur le modèle des formats de séance.
- Livrable : `docs/KODJO-Formats-programmes-analyse-2026-12-13.md` (proposition non arbitrée : 12 modèles, questionnaires, préremplissage sur le modèle actuel, 2 points à arbitrer).
- Aucune règle validée, aucune modification Figma. Aucun test applicable.

## Complément du 13/12/2026 — formats de programme, orientation validée

- Orientation validée par Hermann : trois niveaux (libre, format, modèle) pour les programmes comme pour les séances ; contenu packagé fourni par Kodjo, à construire ; six formats retenus ; choix guidé des séances par type.
- Analyse mise à jour : `docs/KODJO-Formats-programmes-analyse-2026-12-13.md`. Pas de modification Figma. Aucun test applicable.

## Complément du 13/12/2026 — vue Routines alignée sur le développement

- Demande de Hermann : mettre Figma à jour d'après la capture de la vue Routines développée.
- Figma : écrans « Calendrier — Journal — MVP » (1992:5510), « Supprimer une routine — Journal », « … avec historique », « Filtre par routine — Choix de la routine » : onglet « Routines », spécialité retirée, zones en ligne 2, ligne 3 « N créneaux, du … au … » avec symbole calendrier.
- Classe A (conformité au développement), aucune modification documentaire. Aucun test applicable.

## Complément du 13/12/2026 — carte de routine (D-695) et copie de programme (D-696)

- Figma : composant « Carte routine » (page « Cartes - Icônes », 14706:26801) ; 20 lignes remplacées par des instances sur « Calendrier — Journal — MVP », « Supprimer une routine — Journal », « … avec historique », « Filtre par routine — Choix de la routine ».
- Docs : D-695 (carte : dates, pastille programme, répétition · zones, tri par date de début), D-696 (copie d'un programme) ; DSF Journal § 3 annoté.
- Classe B. Aucun test applicable.
- 13/12/2026, suite D-695 : alignement des lignes, trait d'avancement, date de début en 14, repère droit retiré, répétition en Regular ; composant icon/déplier (14710:28577) appliqué à deux cartes pour comparaison du chevron.
- 13/12/2026 : écran PROG 7d « Dupliquer un programme » (14724:26587), inséré après PROG 7 (rangée décalée de 482) ; D-696 complété (date de début au plus tôt aujourd'hui, dates relatives au programme, écran).
- 13/12/2026 : composant « DSF / Overlays / Confirmation », variante « Titre, message et action secondaire » : bouton Annuler remplacé par la croix de fermeture ; PROG 7c message adapté. Contrat d'écran et doc catalogue annotés. Classe B.
- 13/12/2026 : D-697, planification au format en lignes (Figma 14734:26662, dépliages 14737:26984/27095/27245) ; CE-UI-12 annoté. Mise en conformité Figma : contrôle segmenté au style développé (PROG 13d, essais), poignées de déplacement et titre « Séance par créneau ». Classe B.
- 14/12/2026 : D-698 (fin d'une routine à une échéance du programme : segmenté « À une date | À une échéance », roulette des échéances sans date), Figma 14820:26788 ; D-697 annoté (Pendant / Jusqu'au en deux lignes, conforme au développement). Classe B.
- 14/12/2026 : D-698 étendu au début des routines et aux premier / dernier repos ; Figma 14821:26824 (début à une échéance) et PROG 13f 14821:26963 (dernier repos à une échéance). Classe B.
- 14/12/2026 : D-699, libellés « Au début de chaque phase » / « Au début de <phase> » à la place de « À la transition de phase » ; D-668 et document de réconciliation des paliers annotés. Classe B.
- 14/12/2026 : D-700, valeur minimale 1 pour le passage d'un palier (séances, durée) ; réconciliation des paliers § 2.7 complétée. Classe B.
- 15/12/2026 : D-698 corrigé, format en lignes conservé — le choix « À une date | À une échéance » se fait dans le dépliage de Jusqu'au et de la date de Début, sans ligne supplémentaire ; Figma refait (14826:26924, 14826:27085), anciens écrans supprimés.

## 2026-12-15 — D-701 Période du programme (hebdomadaire / personnalisée)

- Périmètre : décision documentaire et maquettes Figma ; aucun fichier applicatif.
- Registre : D-701 créée, annotation datée dans D-690. Contrat d'écran CE-PROG-02-C annoté.
- Figma : ligne « Période » dans PROG 13c et 13e (avant « Thème de couleurs », ajouté en état replié dans 13c) ; PROG 13g « Période personnalisée » (14827:26928) créé ; cartes de structure PROG 13d et 13f réduites aux repos, vocabulaire « semaine ».
- Classe B. Tests : aucun test applicable (documentation).
- À vérifier sur iPhone après développement : segmenté, roulette N jours, explication grise.
- 2026-12-15 (complément) : D-701 précisée — vue liste par semaine calendaire, vue tableau par période (« P5 », « Progression par période ») ; annotation datée dans D-692. Aucun test applicable.

## 2026-12-15 — D-702 Plusieurs repos par programme

- Registre : D-702 créée ; annotation datée dans D-690. Contrat CE-PROG-02-C annoté.
- Figma : « PROG 13h Créer un programme — Plusieurs repos » (14830:26981), placé après PROG 13d ; écrans suivants de la rangée décalés de 482.
- Classe B. Aucun test applicable (documentation). À vérifier sur iPhone après développement : dépliage, grisage des dates en conflit, suppression par glissement.
- 2026-12-15 (complément) : D-702 — titre « Repos » de la carte ; PROG 13h montre un repos périodique déplié (avec Premier et Dernier repos) et un repos unique replié. Aucun test applicable.

## 2026-12-15 — D-703 dynamique de création, D-704 page « Créer un programme »

- Constat de recette (iPhone, 15/12/2026) : 5 phases impossibles sur 5 semaines, « + » grisé avec une dernière phase de 2 semaines, durée de phase non modifiable (fin non fixe), « 2 semaines » affichées « 20 jours » avec un début un mardi. Cause dans le code non diagnostiquée : à faire vérifier par la session de développement.
- Registre : D-703 et D-704 créées ; annotations datées dans D-670 et D-691. Contrat CE-PROG-02-C et analyse des formats annotés.
- Classe B. Aucun test applicable (documentation). Figma de la page « Créer un programme » et de « Découper en » : non dessinés.
- 2026-12-15 (complément) : Figma « PROG 12 Créer un programme — Choix du format » (14841:27036), placé après PROG 8 ; D-704 précisée (fenêtre, phrases). D-703 : « Découper en » en attente, répartition des durées à régler. Aucun test applicable.
- 2026-12-15 (complément) : PROG 12 refait en page plein écran, cartes illustrées par la frise des phases, entrée « Utiliser un modèle » ajoutée ; D-704 réécrite. Aucun test applicable.
- 2026-12-15 (complément) : deux variantes à comparer pour la page « Créer un programme » — PROG 12 (liste, photo à droite, frise proportionnelle, 14841:27036) et PROG 12b (carrousel, 14852:27122) ; photos générées dans Figma. D-704 sera précisée après choix. Aucun test applicable.
- 2026-12-15 (complément) : D-704 — deux jeux de photos (homme / femme) selon la préférence « silhouette » du profil, défaut homme ; planche Figma 14856:27076. Photos générées dans Figma. Aucun test applicable.
- 2026-12-15 (complément) : jeux de photos diversifiés (origines différentes dans chaque jeu), six photos régénérées ; PROG 12 et 12b mis à jour. Aucun test applicable.
- 2026-12-15 (complément) : D-704 — Programme libre sans durée affichée (« Une phase »), durée par défaut de la création inchangée. Aucun test applicable.
- 2026-12-15 (complément) : D-704 — Programme libre « Des phases à composer librement », frise Phase 1 + cadres pointillés. Aucun test applicable.
- 2026-12-15 (complément) : pictogrammes « Utiliser un modèle » (K stylisé) et « Partir d'un de mes programmes » (deux documents) sur PROG 12 / 12b. Aucun test applicable.
- 2026-12-15 (complément) : D-703 réécrite — les phases font la durée (fin libre : Pendant/Fin calculés, ajout à la fin) ; fin fixe : compensation par la phase suivante uniquement, sinon confirmation pour reporter la fin ; « Découper en » abandonné. CE-PROG-02-C annoté. Aucun test applicable.
- 2026-12-15 (complément) : D-703 — interrupteur « Phases » du programme libre, « + » au bout de la ligne des phases, appui long (avant / après / supprimer), bouton flottant réservé aux routines et séances. D-704 réécrite — page « Nouveau programme », carte de création avec photo par format, Objectif date à rebours (affûtage 1 à 3 périodes). Figma PROG 13i et 13j. Aucun test applicable.
- 2026-12-15 (complément) : D-704 — mise en page liste (PROG 12) retenue pour l'instant ; « Utiliser un modèle » affichée désactivée ; K du logo décalqué en haute résolution. Aucun test applicable.
- 2026-12-15 (complément) : D-703 — « + » sur le bord droit de la phase sélectionnée (insère après), pas d'ajout avant la première phase, pas d'appui long ; règles de sélection / désélection d'une phase ; Figma PROG 19c. Aucun test applicable.
- 2026-12-15 (complément) : D-703 — appui long conservé (Ajouter une phase après, Supprimer / Terminer la phase). Aucun test applicable.
- 2026-12-15 (complément) : D-703 — appui long conservé tel que développé (avant / après / supprimer). Delta pour le lot 1 développé : le cadre « + » au bout de la ligne est remplacé par le « + » de la phase sélectionnée (PROG 19c). Aucun test applicable.
- 2026-12-15 (complément) : D-703 — repères de début (fanion) et de fin (drapeau à damier) sur la frise ; Figma PROG 19c. Aucun test applicable.
- 2026-12-17 : D-703 — paliers affichés sous les barres de routine de la frise (P1, P2…, cran au changement), écart entre routines 36 pt ; Figma PROG 19c. Aucun test applicable.
- 2026-12-17 (complément) : paliers sur la frise — cercle « Pn » relié par une tige ; Figma PROG 19d (base : écran développé). Aucun test applicable.
- 2026-12-17 : D-705 — matrice des paliers, ligne « Durée du palier » à lecture unique, dernier palier « Jusqu'à la fin » ; reconciliation des paliers § 2.7 annotée. Aucun test applicable.
- 2026-12-17 (complément) : D-705 — mode « Par phase » (durée du palier en phases, palier non atteint signalé) ; reconciliation des paliers annotée. Aucun test applicable.
- 2026-12-17 (complément) : D-703 — frise : jours de la semaine, alternance des colonnes, séparations manquantes corrigées sur PROG 19d ; calendrier : bouton « + » pour afficher le mois suivant (PROG 21b). Aucun test applicable.
- 2026-12-17 (complément) : D-706 — début d'une routine verrouillé dès sa première séance réalisée. Écarts de recette relevés (classe A, à corriger) : carte de routine affichant un début (16 déc.) antérieur au début du programme (17 déc.) alors qu'elle est réglée sur le début du programme ; roulette des échéances proposant « Début de Test v2 » (première phase nommée comme le programme, en double avec « Début du programme ») au lieu de « Phase 1 » ; barre de routine étirée jusqu'à une séance réalisée hors de ses dates. Aucun test applicable.

- 17/12/2026 — D-706 précisé : une séance partielle ou interrompue verrouille aussi le début ; la supprimer depuis la synthèse d’exécution déverrouille si c’était la seule (classe B, registre 07).
- 17/12/2026 — D-706 : une séance réalisée après la fin (rattrapage tardif) étire la barre de la routine ; la fin réglée ne change pas (classe B, registre 07).
- 17/12/2026 — Calendrier multi-mois sans couture (PROG 21d 14948:27440) : semaines continues, trait en escalier entre les mois, « 1 nov. », titre « Oct. – nov. » (classe B, registre 07, D-703).
- 17/12/2026 — Ménage Figma : frise de 19d reportée dans PROG 16, 17, 18 ; 21b reporté dans PROG 21 ; PROG 17b, 19, 19b, 19c, 19d, 21b supprimés, rangée recompactée ; références annotées (registre 07, ch06, ch13).
- 17/12/2026 — Paliers dépliés dans la carte de la routine, sans modale (PROG 18b 14954:27142 ; classe B, registre 07).
- 17/12/2026 — D-707 : palier appliqué à la date du créneau (rattrapage compris) ; annotations contre-revue, conception, réconciliation (classe B).
- 18/12/2026 — D-708 : ligne « Déclenchement », référence par défaut, P1 dès le début avec 0 (classe B, registre 07 ; D-705 annoté).
- 18/12/2026 — D-703 : suppression d’une phase (fin libre : le programme raccourcit ; fin fixe : confirmation, allonger la précédente / la suivante / avancer la fin) (classe B).
- 18/12/2026 — D-701 : « Période » devient « Rythme des phases », explications « Chaque phase dure un multiple de… » ; Figma PROG 13c, 13e, 13g, 13i, 13j (classe B).
- 18/12/2026 — D-709 : déclenchement figé pour les paliers passés et actif ; mode pour les seuls paliers à venir (classe B).
- 18/12/2026 — D-710 : passage manuel au palier suivant depuis la synthèse de séance ; retrait de la carte de routine (classe B).
- 19/12/2026 — D-704 : Blocs par « Pendant » et répartition 45/35/20 % ; libellé Rythme des phases dans la carte de création (classe B).
- 19/12/2026 — Figma : cartes de création Blocs (PROG 13k) et Objectif date (PROG 13l) ; D-704 complété.
- 20/12/2026 — D-704 après revue externe : format Reprise (PROG 13m), Cycles avec allègement, Blocs Volume/Intensité/Pic de forme plafonné à 12, Objectif date à Début réglable et Durée calculée, « Durée » dans les cartes ; Figma PROG 12, 13i à 13m, jeu de photos (classe B).
- 20/12/2026 — D-701 / D-704 : début un lundi en rythme hebdomadaire, plus de semaine partielle ; Figma PROG 13i à 13m (débuts « lun. 21 déc. 2026 », fins recalculées) (classe B).
- 20/12/2026 — D-711 : Cycles avec allègement, routine unique, paliers par phase de charge, ligne « Semaines allégées » (−30 à −60 %, Pause) ; Figma PROG 18c, 18d, 18e et planification (classe B).
- 20/12/2026 — D-711 : parcours de création de bout en bout (routine verrouillée sur le programme en cycles) ; Figma planification mise à jour (classe B).
- 20/12/2026 — Suivi de la douleur dans la carte de création et la modale des dates (retiré de la vue Plan) ; « Date de fin » avec Libre | Fixe et cadenas ; Figma PROG 13i à 13m, 16 à 21d, 18b à 18e (classe B).
- 20/12/2026 — Composant DSF icon/suivi-douleur (15429:3470) et instances (profil, cartes de création, liste des programmes, vue Routines) ; DSF-PROGRAMMES complété (classe B).
- 20/12/2026 — D-711 : repos en Cycles avec allègement, récurrence limitée aux multiples du rythme, repos ponctuel libre (classe B).
- 21/12/2026 — D-713 : lot 6 réduit (répétition et jours par palier), fenêtre Paliers conservée avec accès direct depuis le programme ; PROG 14 mis à jour, PROG 14c créé, PROG 18b/18e/18f supprimés ; D-703 et D-711 annotés (classe B).
- 21/12/2026 — D-713 complété : accès direct hors lot 6, tiroir jamais développé, règle des créneaux par palier, dépendance Répétition / Jours (classe B).
- 22/12/2026 — D-711 : suppression d'un cycle, les paliers glissent, le dernier sans charge passe en « Non atteint » (classe B).
- 22/12/2026 — D-703 : fin fixe immobile, allongement / raccourcissement / suppression par la phase voisine ou le début si le programme n'a pas commencé (classe B).
- 22/12/2026 — D-702 : modale Repos coiffée d'une photo, format de la carte de création (PROG 13h, 13d, 13f) (classe B).
- 22/12/2026 — D-703 : en fin fixe, « Terminer la phase » sur la dernière phase devient « Terminer le programme » (classe B).
- 22/12/2026 — D-702 : repos inséré, durée en multiples de la période (classe B).
- 22/12/2026 — D-702 : ordre des lignes de la modale Repos (Placement en premier) ; DSF complété (classe B).
- 22/12/2026 — D-702 : Durée du programme repos insérés compris, ligne « dont N de repos » ; P1 du 11/12 annoté (classe B).
- 22/12/2026 — D-702 : durée d'un repos liée à la fréquence (intégré) ou libre (inséré, semaine en hebdomadaire) ; D-690 annoté (classe B).
- 22/12/2026 — D-704 : carte Cycles avec allègement (Période, Semaines de charge, ordre), « Durée du programme » dans toutes les cartes ; Figma PROG 13i, 13j, 13k, 13l, 13m (classe B).
- 22/12/2026 — D-704 : « Fin du programme » remplace « Date de fin » dans les cartes de création (classe B).
- 23/12/2026 — D-714 : Historique (date réelle) et Agenda (date prévue) séparés ; D-064 et D-553 annotés (classe B).
- 23/12/2026 — D-714 : onglet Historique du Calendrier, présentation reprise de l'Agenda (classe B).
- 25/12/2026 — D-540 précisé : expiration d'un créneau limitée à sa routine, sans effet d'une autre routine contenant la même Séance (classe A pour le code).
- 26/12/2026 — D-715 : paliers pour toute routine, avec ou sans programme (classe B).
- 26/12/2026 — D-716 : enregistrement d'un programme, une seule sauvegarde au niveau le plus haut (classe B).
- 26/12/2026 — D-717 : tableau de bord du programme, même ensemble de séances pour l'avancement et le ressenti (classe B).
- 26/12/2026 — D-717 : séance réalisée = terminée, partielle ou abandonnée, définition unique (classe B).
- 26/12/2026 — D-718 : archivage d'une séance utilisée par des routines (confirmation, routine terminée, séance grisée dans un parcours) ; D-023 annoté (classe B).
- 26/12/2026 — D-716 complété : visibilité du bouton « Enregistrer » sur le brouillon entier du programme (classe B).
- 26/12/2026 — D-714 précisé : détail déplié, valeurs du palier (Agenda) et valeurs exécutées (Historique) (classe A).
- 26/12/2026 — D-713 corrigé : projection des paliers N séances sur les créneaux planifiés, passage effectif sur l'exécuté (classe A).
- 26/12/2026 — D-719 : paliers d'un programme en cycles, schéma répété à chaque cycle ; rattachement d'une routine existante ; D-711 annoté (classe B).
- 26/12/2026 — D-719 : ligne « Cycle » de la fenêtre Paliers ; PROG 14c mis à jour (classe B).
- 26/12/2026 — D-719 : autres programmes, paliers rattachés tels que définis (classe B).
- 26/12/2026 — D-714 précisé : détail d'une séance partielle ou abandonnée, éléments non faits en gris avec « — » (classe B).
- 26/12/2026 — D-714 précisé : Historique, valeurs « réalisé / prévu » (classe B).
- 26/12/2026 — D-719 précisé : menu du mode limité aux paliers suivants, « Début charge » gris et fixe (classe B).
- 26/12/2026 — D-719 : critères hétérogènes dans un cycle hors périmètre ; multi-palier par cycle en revue.
- 26/12/2026 — D-719 : correctif du déclenchement multi-palier par cycle (critère par palier, saisi dans le Cycle 1) (classe B).
- 26/12/2026 — D-719 corrigé : seul le déclenchement du premier palier de chaque cycle change (valeur dans le critère, 0 par défaut) (classe B).
- 26/12/2026 — D-719 : aucun palier par défaut dans un programme en cycles (classe B).
- 26/12/2026 — D-719 : planification dans un programme en cycles, Début / Pendant / Jusqu'au exprimés en cycle (classe B).
- 26/12/2026 — D-720 : semaine allégée, réduction du volume de l'extérieur vers l'intérieur, garde-fous intervalle et intensité (classe B).
- 26/12/2026 — D-715 précisé : ligne Paliers seulement avec une répétition (classe B).
- 26/12/2026 — D-719 : en cycles, Début / Jusqu'au modifiables dans le cycle, « Aucune » = une séance par cycle (classe B).
- 28/12/2026 : D-721 (séance manquée d'un programme : Rattraper ou Planifier une séance qui la remplace ; tableau de bord, carte « Séances manquées »).
- 28/12/2026 : D-722 et DSF Tableau de bord d'un programme (docs/DSF-TABLEAU-DE-BORD-PROGRAMME-2026-12-28.md) ; INDEX.
- 28/12/2026 : D-723 (douleur de fin de séance rattachée aux exercices ; écran Figma de proposition).
- 29/12/2026 : D-725 (onglet Routines, filtres en pastilles ; écran Figma de proposition).
- 29/12/2026 : D-727 (routine sélectionnée dans l'écran du programme, accès direct aux paliers, Choisir les paramètres) ; écrans Figma PROG 18e et 14d.
- 2026-12-29 : Adhérence, carte Par routine — « Modifier la séance » et « Espacer les séances » remplacent « Alléger la routine » (Figma, DSF § 10, D-728).
- 2026-12-29 : Adhérence — ordre des cartes Semaine > Jour > Routine (Figma, DSF § 10, D-728).
- 2026-12-30 : écran Complètes (Figma « Programme · Suivi — Complètes (proposition) », DSF § 11, D-729).
- 2026-12-30 : D-730 — notation des circuits dans les objectifs d'une carte de séance (Figma « Mobilité du matin »).
- 2026-12-30 : D-730 — vues Objectifs / Photos de la liste des séances (Figma).
- 2026-12-31 : D-730 — carte d'une séance à un seul mouvement (photo à gauche, texte et bouton à droite).
- 2026-12-31 : D-731 — filtre Format « Uniquement ces formats » (Figma).
- 2026-12-31 : D-732 — couleurs des familles de spécialités (pastille de carte, fenêtre de filtre).
- 2026-12-31 : Complètes, proposition 2 (causes) — DSF § 11, D-729 ; D-733 données de suivi des arrêts.
- 2026-12-31 : Complètes, proposition 3 (visuels adaptés à chaque donnée) — DSF § 11.

- 2027-01-01 : écran Complètes — cartes d'analyse toujours présentes, repliées avec verdict si rien n'est signalé, dépliables ; sous le seuil, constat d'ensemble + analyses repliées (D-729, DSF § 11). Figma : Fatigue repliée dans les deux écrans proposition 3. Classe B.
- 2027-01-01 : carte Fatigue accumulée — semaine type à la place de la grille des semaines (DSF § 11). Classe B.
- 2027-01-01 : séance manquée replanifiée — ouverture à aujourd'hui avec date prévue en rouge ; statut « Replanifiée », « Modifier » sans doublon (D-721, DSF § 5). Classe B (écart de code constaté : ligne conservée, doublons possibles).
- 2027-01-01 : séances replanifiées gérées dans la fenêtre Planifier de la routine d'origine, sans carte dans la vue Routines (D-721, DSF § 5). Figma : « P-Planifier une séance — Séances replanifiées (proposition) ». Classe B.
- 2027-01-01 : écran Adhérence — verdict en tête, lignes Par routine sans navigation (D-728, DSF § 10). Figma « Programme · Suivi — Adhérence (proposition) ». Classe B.
- 2027-01-01 : séances manquées traitées dans Adhérence › Par routine (Ignorer, Replanifier, Faire maintenant) ; Programme › Par routine en lecture seule (D-721, D-728, DSF § 5 et § 10). Classe B.
- 2027-01-01 : écran de fin d'une séance partielle — une seule question de raison pour tous les exercices écourtés (D-733). Classe B.
- 2027-01-02 : comptage des séances replanifiées à la place des manquées ; routine retirée/supprimée/terminée : séances replanifiées non faites supprimées, ligne de frise depuis la date de début (D-721). Classe B.
- 2027-01-02 : action « Retirer » supprimée ; balayage d'une routine de programme = Supprimer (jamais commencée) ou Terminer (commencée) (D-549 remplacé, contrat d'écran). Classe B.
- 2027-01-02 : D-734 fenêtres de filtre des catalogues (question, bandes illustrées, Effacer, bouton de résultat). Figma « … Menu Matériel en bandes illustrées (proposition) ». Classe B.
- 2027-01-02 : D-734 compléments — spécialités en 5 familles, Natation et Glisse séparées, titres Famille gestuelle et Format, grande fenêtre Filtres alignée. Classe B.
- 2027-01-02 : D-734 — fenêtres Catégories, Formats, Programmes alignées. Classe B.
