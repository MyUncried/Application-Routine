# KODJO — Programme : catalogue, création et configuration

**Date :** 20 novembre 2026.

**Décisions :** D-543 à D-552 (demandes et validations explicites de Hermann du 20/11/2026, classe B).

**Périmètre :** les écrans de création et de configuration d'un programme, son catalogue, sa suppression, et le suivi de la douleur. Les écrans de résultats d'un programme relèvent de l'onglet Suivi et ne sont pas traités ici.

**Figma** (fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », ligne Programmes, sous la ligne du catalogue des séances) :

| Écran | Nœud |
|---|---|
| PROG — 8 Catalogue des programmes — État vide | `12848:47330` |
| PROG — 13 Créer ou configurer un programme | `12848:47314` |
| PROG — 7 Catalogue des programmes — Liste | `12848:47040` |
| PROG 7f Catalogue des programmes — Liste, bloc photo en coin (carte en vigueur, 24/12/2026) | `15819:29032` |
| PROG — 7b Catalogue des programmes — Actions glissées | `12863:490` |
| PROG — 7c Modal — Supprimer un programme | `12872:610` |
| PROG — 13b Suivi de la douleur — Consentement | `12848:47353` |
| Profil — Confidentialité | `12839:4036` |

## 1. Principes

1. **Le catalogue construit et configure ; le Suivi montre les résultats.** Ouvrir un programme depuis le catalogue sert à le configurer. Aucun indicateur de résultat n'y figure. [24/12/2026 : sauf les séances faites sur les séances prévues, sur la carte d'un programme en cours.] Les écrans de résultats (indicateurs, volume, contenu semaine par semaine) sont rangés sur la ligne Suivi et seront conçus avec l'onglet Suivi.
2. **Un programme contient des routines.** Une routine planifie des séances ou des exercices. Le rattachement d'une routine à un programme est facultatif. Le contenu d'un programme se lit en séances et en exercices ; un « parcours » n'a pas d'objet propre (ch04).
3. **Les personnes ne sont pas affectées à un programme.** Le partage d'un programme passe par un Espace de la communauté (hors MVP) : l'espace gère les personnes, le programme reste personnel. Un espace en étoile à une seule personne couvre le suivi individuel.

## 2. Catalogue des programmes

**Présentation** : identique aux catalogues des mouvements et des séances.
- Onglets Mouvements · Séances · Programmes, avec Programmes sélectionné.
- Couleurs Programmes : contexte et onglet `#EFE8FF`, fond `#F9F6FF`, y compris derrière les onglets.
- Première ligne **« Actifs N · Terminés N »**. Elle sert de filtre, comme la ligne « Actives · Terminées » du Journal du calendrier. Par défaut, la liste affiche les programmes **actifs**, en cours ou à venir.
- Champ « Rechercher » à gauche ; boutons filtre, tri et créer alignés à droite, à 16 px du bord. [23/11/2026 — D-589 (Hermann : « Tri : la fonction n'est encore définie nulle part et le bouton est inactif. C'est reporté à quand je serai prêt. Filtre : par séance, avec / sans douleur. Mais on ne développe ni l'un ni l'autre pour l'instant. ») : Tri reporté ; critères du Filtre décidés (par séance ; avec / sans douleur), non développés ; les deux boutons restent inactifs.]
- Cartes aux marges de 16 px. Chaque carte affiche le nom, la période et le statut, puis le nombre de planifications et d'exercices. [24/12/2026 — carte remplacée (PROG 7f) : photo du format, statut, durée, séances faites, nom, dates, format et frise des phases ; registre, « Catalogue des programmes — carte « bloc photo en coin » (24/12/2026) ».] [Précisé le 21/11/2026 — D-573 : « N planifications · N séances », séances distinctes des routines rattachées ; « exercices » remplacé.] [23/11/2026 — D-590 (Hermann : « ok ») : pour un programme en cours, « semaine N sur M » suit « En cours » ; M = jours de la période ÷ 7, arrondi au plus proche ; N = semaine en cours depuis le début, plafonnée à M (du 15 sept. au 15 déc., le 1er octobre : « semaine 3 sur 13 »).]

**État vide** : même présentation, avec « Actifs 0 · Terminés 0 ». La recherche, le filtre et le tri restent visibles. [Confirmé le 23/11/2026 (D-592, Hermann : « ok ») ; le fond de « PROG — 13 » qui affiche « 0 programme » n’est pas la référence.]

**Toucher une carte** ouvre la modale de configuration du programme (§4).

**Actions glissées** (glisser la carte vers la gauche), de gauche à droite :

| Action | Couleur | Effet |
|---|---|---|
| Enregistrer comme modèle | violet | crée un modèle à partir du programme [21/11/2026 — D-570 : grisé et inactif tant que le modèle de programme n'existe pas] |
| Dupliquer | gris | crée une copie du programme [21/11/2026 — D-571 : copie sans dates ni routines, nom suivi de « (copie) », objectif et suivi de la douleur repris] |
| Supprimer | rouge `#D92D20` | ouvre la confirmation (§3) |

Ces deux premières actions ne figurent plus dans la fiche du programme. « Archiver le programme » et « Arrêter le programme » sont supprimés : l'état Terminé les remplace.

## 3. Supprimer un programme

Même règle que la suppression d'une routine :
- **sans exécution réalisée**, le programme est supprimé ;
- **avec un historique**, ses créneaux non commencés sont supprimés et le programme passe en **Terminé**. Il reste consultable.

**Modale de confirmation** (composant « DSF / Overlays / Confirmation », variante « Titre, message et action secondaire »), de haut en bas :
1. titre « Supprimer ce programme » ;
2. message, par exemple « 12 créneaux non commencés seront supprimés. Le programme sera terminé. » ; [23/11/2026 — D-592 : sans historique, « Le programme sera supprimé. » (Hermann : « OK ») ; un programme déjà terminé avec historique reste « Terminé », sans suppression définitive (« Ok »).]
3. bouton rouge **« Supprimer avec ses routines »** : les créneaux futurs des routines du programme sont supprimés avec lui. C'est le cas courant ;
4. bouton violet clair **« Garder les routines dans le calendrier »** : les routines continuent, détachées du programme. Ce bouton n'apparaît que si le programme a des routines avec des créneaux à venir ; [Précisé le 21/11/2026 — D-574 : toutes les routines sont détachées, historique compris, aucun créneau supprimé ; programme Terminé s'il a un historique, sinon supprimé. L'historique d'un programme est porté par ses exécutions (programme figé au lancement).]
5. bouton gris **« Annuler »**.

## 4. Créer ou configurer un programme

**Forme** : modale iOS (feuille flottante arrondie aux quatre coins, marges latérales de 8 px, poignée), présentée par-dessus le catalogue des programmes.

**En-tête** (composant « En-tête de modale ») :
- [Cible, 10/12/2026 (Revue indépendante du 10/12/2026, I01) : plein écran, croix et titre, « Enregistrer » en bas au lieu de la coche (D-633). Texte d'origine conservé.] croix à gauche, titre au centre, coche à droite ;
- titre **« Nouveau programme »** à la création, le nom du programme en configuration ;
- la coche enregistre. Elle suit la règle commune des modales (D-499) : active quand les données sont complètes et cohérentes, c'est-à-dire quand le nom, la date de début et la date de fin sont renseignés.

[Cible, 10/12/2026 (I01) : la zone de contexte porte le nom puis Début / Durée / Fin ; objectif ni affiché ni saisi, donnée conservée (D-633). Texte d'origine conservé.] **Zone de contexte** (couleur Programmes, hauteur standard inchangée) : nom puis objectif, modifiables d'un toucher.

**Corps**, sans titre de section sauf « Planifications » ; cartes séparées de 12 px, cartes à une ligne de 44 px :
1. **Période** : une ligne « Du *15 sept. 2026* au *15 déc. 2026* ». Les dates sont en bleu, sans cadre, et se modifient d'un toucher.
2. **Planifications** :
   - la liste des routines du programme : nom, puis créneau et nombre de contenus (« tous les jours, 14 h · 2 contenus ») ;
   - **glisser une routine vers la gauche** la retire du programme sans la supprimer ;
   - **« + Planifier une séance ou un exercice »** ouvre l'écran de planification existant ; la routine créée est rattachée au programme ; [21/11/2026 — D-572 : libellé « + Planifier une séance » (D-449 : la séance est le seul contenu planifiable) ; D-576 : programme présélectionné et non modifiable, dates bornées par la période, « pendant N » plafonné à la fin du programme, sans message.]
   - **« Rattacher une routine existante »** ouvre la liste des routines du calendrier qui n'appartiennent à aucun programme.
3. **Suivi de la douleur** : interrupteur, désactivé par défaut (§5).

Ne figurent pas dans cette modale : les indicateurs de résultats, l'enrôlement de personnes, « Enregistrer comme modèle » et « Dupliquer ».

## 5. Suivi de la douleur

1. **Ce qui est demandé.** Pour une exécution lancée dans le contexte d'un programme dont le suivi est activé : une échelle de douleur avant et après la séance, et la zone concernée (règles de saisie : ch04, « Évaluations et résultats »).
2. **Où il s'active.** Programme par programme, par l'interrupteur de la modale (§4).
3. **Consentement.** Il est recueilli dans le programme, à la première activation, et vaut pour toute l'application. Une feuille de consentement s'ouvre alors (écran 13b) :
   - elle explique ce qui est demandé ; [Contre-recette 3 du 23/11/2026 (x5, texte de Hermann recopié tel quel) : « Une échelle de douleur et la zone concernée vous seront demandés avant et après chaque séance exécutée dans ce programme ». Fenêtre centrée sur un voile gris, la modale du programme restant ouverte (contre-recette 2, constat a) ; titre au format des titres de fenêtre, centré (x5 : « Le format du titre n’est pas conforme, il est trop gros, et pas centré horizontalement »). Remplace le texte provisoire du code « Une échelle de douleur et la zone concernée vous seront demandées avant et après les séances des programmes qui activent ce suivi. »]
   - elle précise que les relevés restent sur le téléphone, ne sont jamais interprétés et peuvent être effacés ;
   - elle propose « Annuler » (gris, à gauche) et « Autoriser » (bleu, à droite), côte à côte.
   Annuler laisse l'interrupteur désactivé. Les activations suivantes, dans ce programme ou un autre, ne redemandent pas l'accord.
4. **Profil › Confidentialité.** L'accord n'y est pas donné : le Profil affiche l'état qui découle des programmes et permet de revenir dessus en un seul endroit. Sans accord : « non utilisé », sans réglage. Avec un accord : date d'accord et programmes concernés, « Retirer mon accord » (désactive le suivi dans tous les programmes) et « Effacer mes relevés ». [21/11/2026 — D-575 : « Effacer mes relevés » grisé tant qu'aucun relevé n'existe ; confirmation prévue.]
5. **Données.** Les relevés restent sur le téléphone, ne sont jamais interprétés par Kodjo et ne sont jamais partagés, même quand l'exécution est visible dans la communauté. La date d'accord est enregistrée. Désactiver l'accord arrête la collecte ; « Effacer mes relevés » supprime les relevés existants.
6. **Évolution.** Au sens du RGPD, un relevé de douleur reste une donnée de santé, même sans interprétation. Une sauvegarde sur un compte ou un partage futur exigera un nouveau consentement, demandé au moment où l'usage apparaît.

## 6. Profil

**Onglets** : Compte · Préférences · Confidentialité.
- « Compte » regroupe le nom, le pseudo, l'accès au compte et les bibliothèques.
- La zone centrale a une couleur uniforme, celle de l'onglet sélectionné (`#EAEAFF`), sans dégradé ni trait sous l'onglet.

**Confidentialité** :
- **Suivi de la douleur** (état déduit des programmes, §5) :
  - avec un accord : « Accordé le 20 nov. 2026 », puis « Utilisé par 1 programme · Rééducation genou » [23/11/2026 — D-591 (Hermann : « Oui ») : seuls les programmes actifs sont comptés] ; « Retirer mon accord » en bleu ; « Effacer mes relevés » en rouge ;
  - sans accord : « non utilisé », sans réglage ;
  - mention : le suivi s'active dans un programme ; retirer l'accord le désactive partout ; les relevés restent sur le téléphone, jamais interprétés, jusqu'à leur effacement.
- **Partage communautaire** (communauté activée) :
  - interrupteur « Mes nouvelles exécutions sont visibles », activé par défaut ; chaque exécution peut être rendue privée ;
  - lignes d'information : le pseudo est visible par tous ; le nom d'affichage reste privé ; le profil est visible par les amis ; les relevés de douleur ne sont jamais partagés ;
  - mention : les exécutions antérieures à l'activation de la communauté ne sont jamais partagées.
- Communauté non activée : la section se réduit à une ligne « Activer la communauté ». Cet état n'a pas d'écran à lui.

## 7. Design system

- **« Zone de contexte »** : variante `Couleur=#EFE8FF` (Programmes) ajoutée (`12839:3960`).
- **« DSF / Overlays / Confirmation »** :
  - variantes « Titre seul » et « Titre et message » : la croix ronde standard remplace la pastille « Annuler ». Les confirmations de routines en héritent ;
  - nouvelle variante « Titre, message et action secondaire » (`12874:28`) : bouton principal, bouton secondaire violet clair `#EAEAFF` en texte bleu, bouton gris « Annuler », sans croix.

## 8. Reste à faire

- **Suivi.** Les écrans de résultats d'un programme (« PROG — 6 Détail d’un programme — Indicateurs et contenu », « PROG — 11 … Indicateur expliqué », « PROG — 12 … Détail d’un indicateur », « PROG — 5 Détail — planification hors période »), rangés sur la ligne Suivi, sont à concevoir avec l'onglet Suivi.
[Avertissement hors période remplacé pour la cible le 10/12/2026 par D-635.] - **Rattachement automatique et avertissement.** La proposition automatique de rattachement des occurrences existantes et l'avertissement « hors période » (ch04, « Ce qui reste à concevoir ») ne sont pas couverts par cette spécification. « Rattacher une routine existante » est le rattachement manuel.


## Complément cible — programmes, phases, paliers et repos (09/12/2026)

**Conception en cours, non implémentée — [D-628 à D-635, D-668](Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md).** [Remplacé pour la cible le 10/12/2026 par D-633 et D-635 (Revue indépendante du 10/12/2026, B02) : les dates de début et de fin d'une routine sont des dates comprises dans le programme, liées à la borne du programme ou propres ; aucune borne de routine ne dépend d'une phase ou d'une transition ; les phases n'agissent que sur le passage des paliers ; la phase initiale n'est qu'un point d'entrée de création. Texte d'origine conservé.] L'ordre de création suggéré devient : informations du programme, phases (ou aucune), routines, paliers et dépendances. Les phases d'exécution sont successives, continues et sans chevauchement ; les routines restent rattachées au programme. Repos ponctuel/périodique et choix A/B à l'ajout du repos périodique (D-631) : réutiliser les contrôles du programme et ajouter seulement les interactions nouvelles. La transition de phase d'exécution peut porter les bornes de routine et le franchissement des paliers, sans phase nommée. Le rendu de ces contrôles n'est pas encore validé.

[Remplacé pour la cible le 10/12/2026 par D-633 (Revue indépendante du 10/12/2026, B01) : aucune modale D-631 ; le choix intégré aux périodes (par défaut) ou inséré entre les périodes est une valeur de la phrase de réglage, suivie de sa conséquence, avec le contrôle de compatibilité ; périodes calendaires de 7 jours alignées sur la semaine du calendrier de l'appareil, sans jour de référence ni choix du jour ; périodicité du repos tous les X jours ou toutes les N semaines. Les exemples A/B et la règle du multiple de 7 jours (calendaire + inséré) restent valables. Texte d'origine conservé.] D-632 : en présence de phases, choisir au niveau du programme périodes glissantes (N jours, 7 par défaut) ou semaines fixes (7 jours, jour de référence modifiable, lundi par défaut). La durée d'une phase est un nombre de périodes. Poser la routine depuis sa phase initiale d'exécution sans l'y enfermer ; sans phases, ajout depuis le programme. Dans la modale du repos périodique, le maintien est toujours disponible ; la prolongation est indisponible en semaines fixes si la durée du repos n'est pas multiple de 7 jours.

D-633 : l'écran passe en plein écran au gabarit de la composition (croix en haut, « Enregistrer » en bas) ; la zone de contexte ne porte plus que le nom et trois blocs Début / Durée / Fin (objectif retiré de l'écran, données conservées) ; la carte « Période » disparaît au profit de ces blocs et d'une phrase de réglage toujours affichée (découpage, repos, intégration du repos) ; « Suivi de la douleur » devient une ligne sous cette phrase ; « + Planifier une séance » et « Rattacher une routine existante » passent dans le bouton flottant « + », avec « Ajouter une phase » ; le plan s'affiche en frise ou en calendrier.

D-635 : « Ajouter une routine existante » applique le bornage strict : routine comprise, rattachement direct ; routine qui déborde, choix Ajuster / Annuler ([scénarios](KODJO-Programme-bornage-routines-2026-12-10.md)).

**Modale des dates — ligne « Thème de couleurs » (Hermann, 22/12/2026).** Un appui sur la ligne la fait monter en haut de la carte et déploie la liste des thèmes en dessous, entièrement visible sans défilement (écran « PROG 13e Créer un programme — Période, choix du thème de couleurs »). Le choix d'un thème referme la liste et la ligne redescend à sa place. Aucun défilement manuel n'est nécessaire pour voir tous les thèmes. **Recette du 25/12/2026 (Hermann : « Modale Date du programme, appui sur thème couleur : le bas de la modale ne doit pas bouger, seul le haut s'élève en tiroir et redescend lorsque le thème est sélectionné »).** Pendant le choix du thème, le bas de la modale reste fixe : à l'ouverture de la liste, la modale grandit uniquement vers le haut, au rythme du tiroir, jusqu'à la limite haute de l'écran (au-delà, son contenu défile comme ci-dessus) ; à la sélection d'un thème (ou au nouvel appui sur la ligne), elle redescend par le haut, le bas toujours immobile, puis reste centrée comme avant l'ouverture. [Modale centrée pendant l'ouverture : elle grandissait vers le haut et vers le bas — remplacé le 25/12/2026.] **Recette du 26/12/2026 (même constat maintenu).** Le bas reste fixe jusqu'à ce que la modale ait retrouvé la hauteur qu'elle avait à l'appui sur la ligne ; si elle reste plus basse (par exemple un calendrier déplié refermé par l'appui sur le thème), son bas ne bouge pas jusqu'à sa fermeture. [Recentrée à heure fixe après la sélection, même plus basse : son bas remontait d'un coup — remplacé.]
