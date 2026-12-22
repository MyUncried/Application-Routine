# DSF — Programmes : période, routines, rattachement (23/11/2026)

Décisions de Hermann du 23/11/2026 (D-577 à D-579, registre, chapitre 07 ; numérotées D-560 à D-562 jusqu’au 24/11/2026, puis renumérotées à la consolidation). Écrans Figma : « PROG — 13 Créer ou configurer un programme » (période et routines), « P-Planifier une séance — Choix du programme (proposition) » (rattachement). Le Programme reste facultatif (D-332).

## 1. Définition de la période d'un programme (D-577)

Écran « PROG — 13 Créer ou configurer un programme », carte Période. Trois lignes :

[Remplacé en partie le 23/11/2026 (contre-recettes 4 et 5, report du 24/11/2026) — D-581 : le calendrier des dates est celui de Planifier, en popover, sans marquage de la période (Hermann : « Pour le calendrier du programme utilisé exactement celui de la planification (format, dimensions). On oublie le marquage des périodes dans le calendrier. ») ; D-582 : « Du » en 15, dates en pastilles, « au » / « pendant » basculé d’un toucher (pas de menu), unité en pastille qui passe à la suivante à chaque toucher (jours → semaines → mois) avec conversion automatique de la valeur, nombre à la roulette ; en mode « pendant », ligne d’information « Se termine le … » (jours), « X jours, se termine le … » (semaines), « X semaines, se termine le … » (mois). Texte d’origine conservé ci-dessous.]

1. **« Du [date] »** : date de début, toujours présente.
2. **Au choix : « au [date] »** (fin) **ou « pendant [N] [jours / semaines / mois] »** (durée). Le mot « au » ou « pendant » est une valeur modifiable qui ouvre un petit menu pour changer de mode.
3. **Ligne d'information en gris, non modifiable** :
   - mode dates : « N jours, soit S semaines », plus « et J jour(s) » si N n'est pas un multiple de 7 (92 jours : « 92 jours, soit 13 semaines et 1 jour » ; 91 jours : « 91 jours, soit 13 semaines ») ; moins d'une semaine : « N jours » seul ;
   - mode durée : « Se termine le 14 décembre 2026 ».

Règles :
- La fin est comprise dans la période : durée en jours ou semaines = début + N − 1 jour (une semaine = 7 jours) ; durée en mois = du même quantième du mois suivant moins un jour (du 15 septembre pendant 3 mois : fin le 14 décembre) ; si le quantième n'existe pas, dernier jour du mois (31 janvier + 1 mois : 28 février).
- Changement de mode : la période est conservée. De dates vers durée, elle s'exprime en jours, ou en semaines si le nombre de jours est un multiple de 7.
- Bornes : la fin ne précède pas le début ; la durée est d'au moins 1.
- Raccourcir la période : si des créneaux d'une planification dépassent la nouvelle fin, une confirmation indique « N créneaux seront supprimés ».

État Figma : le mode dates et la ligne « N jours, soit S semaines » sont dessinés ; le mode « pendant » n'est pas dessiné (à réaliser d'après cette spécification). Le bloc passe de 44 à 64 de hauteur (mode dates).

## 2. Routines d'un programme (D-578)

Carte « Planifications » de l'écran « PROG — 13 Créer ou configurer un programme » : chaque routine est présentée au format des routines du Journal.

- [Remplacé le 23/11/2026 par D-583 (Hermann : « la date affichée dans le cadre doit être celle du début de la routine pour le programme » ; « Le texte doit afficher le nombre de créneaux dans le programme et la date de fin (jour et mois) » ; « la date de fin de la routine affichée dans le programme ne peut pas excéder la date de fin du programme ») : cadre = début de la routine dans le programme ; seconde ligne « N créneaux, jusqu’au 15 déc. », fin bornée par celle du programme. Texte d’origine conservé ci-dessous.]
- **Cadre à gauche** (80 × 44) : date de création de la routine, jour et mois abrégé en gras (« 12 sept. »), année dessous (« 2026 ») ; trait d'état épais à gauche (6 × 44) ; bande de prolongement jusqu'au trait d'état épais à droite (6 × 44), couleurs de l'état « prévu » du Journal.
- **Bloc de texte**, à 14 du cadre : nom de la routine (Inter Semi Bold 15) ; seconde ligne (Inter Regular 12) = synthèse de la répétition, **« du X au Y »** : jours en chiffres, mois en toutes lettres, sans l'année (« du 15 septembre au 15 décembre »). La fréquence (« tous les jours », « tous les lundis ») et l'heure ne sont plus affichées sur la ligne.
- Deux routines en exemple ; 8 d'écart entre les lignes ; les actions « + Planifier une séance » et « Rattacher une routine existante » restent sous les routines, séparées par un filet.
- Le trait et le cadre restent à l'intérieur de la carte (flush avec ses bords).

## 3. Rattachement d'un programme lors de la planification (D-579)

La ligne « Programme » de l'écran « P-Planifier une séance — Création » ouvre une **modale « Rattacher un programme »** (écran Figma « P-Planifier une séance — Choix du programme (proposition) »), à la place du menu iOS.

- Feuille modale iOS sur la zone de contexte du catalogue des programmes : bouton ✕ Annuler en haut à gauche avec son halo (courbure de la zone de contexte), titre centré « Rattacher un programme », **pas de bouton Valider**.
- Contenu : champ Rechercher, filtre et tri, libellé « Actifs 2 · Terminés 1 », puis les cartes du « PROG — 7 Catalogue des programmes — Liste » (nom, période · état, nombre de planifications et de séances).
- **Sélection unique** : un bouton radio (composant DSF / Controls / Radio) à droite de chaque carte. Toucher une carte non sélectionnée la sélectionne et ferme la modale. Toucher la carte déjà sélectionnée retire le rattachement (valeur « Aucun », D-332) et ferme la modale. À l'ouverture, le programme actuel est sélectionné.
- Le Programme reste facultatif ; sa période borne les dates (D-332).


## Complément cible — programmes, phases, paliers et repos (09/12/2026)

**Conception en cours, non implémentée — [D-628 à D-635, D-668](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md).** [Remplacé pour la cible le 10/12/2026 par D-633 (Revue indépendante du 10/12/2026, B01) : aucune modale D-631 ; le choix intégré aux périodes (par défaut) ou inséré entre les périodes est une valeur de la phrase de réglage, suivie de sa conséquence, avec le contrôle de compatibilité ; périodes calendaires de 7 jours alignées sur la semaine du calendrier de l'appareil, sans jour de référence ni choix du jour ; périodicité du repos tous les X jours ou toutes les N semaines. Les exemples A/B et la règle du multiple de 7 jours (calendaire + inséré) restent valables. Texte d'origine conservé.] [Références Figma remplacées le 10/12/2026 par la liste de D-633 (PROG 13, PROG 16 à 21, PROG 13b, PROG 14 et 14b, planification avec paliers) ; les anciens nœuds de phases et les propositions 14072 sont historiques (Revue indépendante du 10/12/2026, M01). Texte d'origine conservé.] Contrôle Figma du 09/12/2026 : « PROG — 13 Créer ou configurer un programme » (12848:47314), « PROG — 15 Phases d’un programme » (14037:25614, 14037:25798), matrice et paramètres des paliers (13973:25338, 13993:25406). Les nouveaux états à concevoir sont le repos ponctuel/périodique, le choix A/B avec projection, et le paramétrage d'une règle de franchissement commune à la routine avec valeurs par palier. Le rendu des cartes et les contrôles existants sont conservés sauf adaptation démontrée ; aucune nouvelle disposition graphique n'est actée par cette annotation.

[Remplacé pour la cible le 10/12/2026 par D-633 (Revue indépendante du 10/12/2026, B01) : aucune modale D-631 ; le choix intégré aux périodes (par défaut) ou inséré entre les périodes est une valeur de la phrase de réglage, suivie de sa conséquence, avec le contrôle de compatibilité ; périodes calendaires de 7 jours alignées sur la semaine du calendrier de l'appareil, sans jour de référence ni choix du jour ; périodicité du repos tous les X jours ou toutes les N semaines. Les exemples A/B et la règle du multiple de 7 jours (calendaire + inséré) restent valables. Texte d'origine conservé.] D-632 : ajout d'un réglage commun de structuration (glissant N jours, 7 par défaut ; semaines fixes de 7 jours, jour de référence modifiable, lundi par défaut). Le nombre de périodes est propre à chaque phase. Dans la modale D-631, B est indisponible en semaines fixes pour un repos non multiple de 7 jours ; afficher l'explication et les projections. Les propositions A/B/C 14072:26088, 14072:26157, 14072:26226 restent des explorations ; adapter les contrôles réellement nouveaux et la frise sans imposer de nouvelle présentation des routines. Ajouter une routine depuis sa phase initiale d'exécution ou depuis le programme sans phases.

D-633 : écran du programme conçu (Figma PROG 13 et PROG 16 à 21), en plein écran au gabarit de la composition de séance (croix en haut, « Enregistrer » en bas, bouton flottant « + » à trois choix) : zone de contexte nom + trois blocs Début / Durée / Fin (objectif retiré) ; phrase de réglage « Par périodes [glissantes | calendaires] de [7] jours, [sans | avec] repos… [intégrés | insérés] (conséquence) » remplaçant la modale D-631 ; calendaire = 7 jours, semaine de l'iPhone ; repos tous les X jours ou N semaines ; suivi de la douleur en ligne ; ligne de titre du plan (période ou mois, flèches, contrôle « Vue du plan » : frise au jour, frise à la semaine, calendrier mensuel ; sans pincement) ; cartes de phase, de routine (« Modifier › » vers la planification et vers les paliers) et du jour (calendrier) ; « À la transition de phase » dans les paliers, sans « Me demander de confirmer ». D-634 : marges de défilement sous les boutons d'action.

D-635 : bornage strict des routines d'un programme : aucune occurrence future hors période ; rattachement d'une routine qui déborde par « Ajuster » ou « Annuler », sans segmentation ; bornes de routine liées à celles du programme ; détection des recouvrements ; passé protégé. Scénarios B01 à B24 et points ouverts : [bornage des routines](KODJO-Programme-bornage-routines-2026-12-10.md).

D-668 : « À la transition de phase » fait passer au palier suivant à chaque transition, sans nombre de transitions ; un palier identique au précédent permet d'en franchir une sans changement ; le dernier palier atteint est conservé jusqu'à la fin de la routine.

## Complément — suivi de la douleur et date de fin (20/12/2026)

- **Symbole `icon/suivi-douleur`** (composant DSF, planche « DSF V2 / Icônes — navigation et catégorie ») : pansement à traits fins (0,5 px) dans un cercle gris translucide (#8E8E96 à 16 %) sans contour ; non touchable ; tailles d'usage 20 et 22 pt. Placé juste après le libellé « Suivi de la douleur » (titre de la section du profil, ligne de la carte de création et de la modale des dates) et juste après le nom d'un programme qui suit la douleur (carte de la liste des programmes, en-tête de groupe de la vue Routines), sans déplacer les éléments alignés. Absent de l'écran du programme, où la phrase de synthèse dit « avec suivi de la douleur ».
- **Ligne « Suivi de la douleur »** : dans la carte de création et la modale des dates, juste avant « Thème de couleurs » ; retirée de l'écran du programme.
- **Date de fin** : ligne « Date de fin » ; devant la date, cadenas bleu touchable (ouvert = libre, fermé = fixe), gris et non modifiable en Objectif date ; plus de ligne « Date de fin fixe ».
- Registre : chapitre 07, points « Suivi de la douleur » et « Date de fin libre ou fixe ».

## Complément — répétition et jours par palier (21/12/2026, D-713)

- Fenêtre Paliers : section « Planification » (Répétition, Jours) en tête du tableau ; case Répétition → clavier numérique avec bouton d'unité (jours, semaines) ; case Jours → ligne de pastilles L M M J V S D sous le tableau.
- Jours dans la case : lettres collées (Ma, Me) → plages « L-MeV » → nombre « 4 j » ; « Tous » pour sept jours.
- « Paliers déclenchés » et « Déclenchement » dans un cadre séparé sous le tableau.
- Accès direct depuis la ligne « Paliers » de la carte de la routine (PROG 18) : hors lot 6, après la revue de la présentation de la routine ; pas de tiroir.
- Créneaux : planification du palier en vigueur à leur date ; recalcul au passage quand la date du passage n'est pas connue d'avance.
- Figma : PROG 14 (13973:25338), PROG 14c Cycles avec allègement (15491:28371).

## Complément — date de fin fixe (22/12/2026, D-703)

- En fin fixe, aucun geste sur les phases ne déplace la date de fin ; pour la changer, désactiver « Date de fin fixe ».
- Allonger ou ajouter une phase : « Raccourcir <phase suivante> » ou « Avancer le début du programme ». Raccourcir une phase : « Allonger <phase suivante> » (précédente pour la dernière) ou « Retarder le début du programme ». Supprimer : « Allonger <précédente> », « Allonger <suivante> » ou « Retarder le début du programme ».
- Le début ne bouge que si le programme n'a pas commencé (début futur, aucune séance réalisée) ; en hebdomadaire, par semaines entières.
- Un seul choix possible : appliqué sans feuille ; aucun : alerte « La date de fin est fixe. Désactivez « Date de fin fixe » pour allonger le programme. »

## Complément — modale Repos (22/12/2026, D-702)

- Photo en tête (« Repos » en blanc, croix et coche existantes sur la photo), format de la carte de création.
- Ordre des lignes : Placement, Durée du repos, Fréquence, Premier repos, Dernier repos.
- Repos inséré : fréquence = écart en périodes, sans choix début / fin de semaine ; durée sans lien avec la fréquence, multiple de la semaine en hebdomadaire, libre en jours sinon. Repos intégré périodique : durée strictement inférieure à l'intervalle de la récurrence. Roulettes bornées à 8 semaines.
- Durée du programme = Début → Fin, repos insérés compris ; ligne grise « dont N semaines de repos » sous la Durée quand il y a des repos insérés.
