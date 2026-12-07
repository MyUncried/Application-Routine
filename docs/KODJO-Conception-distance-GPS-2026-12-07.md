# KODJO — Conception : distance et mesure GPS

**Date :** 7 décembre 2026.

**Décisions :** D-656 à D-665 (registre ch07), classe B. Règles : RM-284 à RM-291 (ch10). Contrats d'écran : CE-DIST-01 à CE-DIST-03 (ch13).

**Sources :**
- conception « Distance et mesure GPS » v1.2 du 7 décembre 2026 (document de travail de Hermann), qui consolide les décisions DIST-01 à DIST-24, UNI-01 à UNI-13, FMT-D01 à FMT-D16, GPS-01 à GPS-04 et les arbitrages ARB-1 à ARB-3 du 5 décembre ;
- [contre-revue du 5/12/2026](https://github.com/MyUncried/Application-Routine/blob/a2fca9340c1fc2561c2a1d9f7276af45e9291f6e/.github/orchestration/reports/2026-12-05_DISTANCE-GPS-CONCEPTION-CONTRE-REVUE.md) (branche `docs/contre-revue-distance-gps`) ;
- mandat Figma du 7/12/2026 et décisions de Hermann prises pendant sa réalisation (même jour) ;
- spike GPS : Issue #465, PR #466 (prototype, **ne pas fusionner**), revue finale `5022d5ff`.

**Statut :** conception validée ; Figma finalisé (page « Prototype MVP ») ; prochaine étape : plan technique puis développement.

## 1. Principes

1. KODJO conserve ses objets (Mouvement, Exercice, Séance, Circuit, Cycle, Routine, Programme) et ses parcours (création, composition, lancement, exécution, synthèse).
2. **Distance** est un troisième mode d'exécution de l'Exercice, à côté de Durée et Répétitions.
3. Le **GPS** est un choix de mesure porté par l'exercice. Aucun format de course, aucune carte, aucun tracé, aucun historique de positions.
4. La valeur et l'unité saisies ou mesurées font foi ; les conversions se font à la demande, sans arrondi intermédiaire.

## 2. Mode Distance et prescription

- **Éligibilité.** Tous les mouvements, sous réserve des règles du format (§ 5). Aucun filtrage par la fiche Mouvement.
- **Cible.** Une distance positive de 1 m à 180 km, contrôlée sur la valeur physique exacte (3 ft et 1 yd sont sous 1 m ; 111,9 mi dépasse 180 km). Aucune valeur initiale inventée. Le 0 volontaire reste distinct de « non renseigné » et de « À l'échec » (D-607).
- **Condition d'arrêt.** À l'objectif (la série se termine à la distance) ou À l'échec (distance maximale réalisée, fin déclarée, jamais automatique).
- **Séries.** Identiques ou variables ; une seule unité pour toutes les séries d'un exercice.
- **De chaque côté.** Sémantique de dédoublement existante : 3 × 10 m de chaque côté = 60 m de travail. Le GPS ne détermine pas le côté.
- **Cadence et phases.** Règles de compatibilité existantes inchangées ; aucune phase ni cadence métrique.
- **Durée calculée.** Une série en distance n'a pas de durée nominale : classe « omise », comme les répétitions non cadencées. La durée d'un exercice se présente avec « ≥ » quand seules les pauses sont connues. Aucun temps n'est inventé.
- **Sécurité de 2 h sans activité (RM-069).** Conservée. Une progression GPS fiable vaut preuve d'activité (un simple point reçu ne suffit pas) ; sans GPS, la garde existante s'applique.

## 3. Unités

- **Profil.** Ligne « Unités de distance » dans « Langue et unités » : Métrique ou Impérial, initialisée selon le système de mesure réglé dans iOS (Réglages › Langue et région) — « métrique » et « Royaume-Uni » donnent Métrique, « États-Unis » donne Impérial —, indépendante de la langue et de l'unité de charge. Un changement de préférence ne convertit pas les prescriptions enregistrées.
- **Référentiel.** m, km (métrique) ; ft, yd, mi (impérial). Facteurs exacts : 1 ft = 0,3048 m ; 1 yd = 0,9144 m ; 1 mi = 1 609,344 m. Exemple : 6 × 25 yd = 150 yd = 137,16 m (jamais 138 m).
- **Saisie.** Pavé décimal iOS (`decimal-pad`) : séparateur décimal selon la région, virgule ou point acceptés. Un bouton d'unité dans la barre au-dessus du clavier (à gauche de « Précédent · Suivant · Fermer ») fait défiler les unités : celles du système du Profil, de la plus petite à la plus grande, puis celles de l'autre système (métrique : m → km → ft → yd → mi).
- **Barre du clavier.** bouton d'unité et « À l'échec » à gauche ; navigation par les chevrons iOS ⌃ ⌄ (au lieu de « ← Précédent » et « Suivant → ») puis « Fermer » à droite ; en Répétitions ou en Durée, la barre garde la même disposition sans le bouton d'unité.
- **Unité de départ.** La plus petite du système du Profil : m en métrique, ft en impérial.
- **Décimales.** Au plus 3 en km et mi, au plus 1 en m, ft et yd.
- **Changement d'unité avec des séries déjà remplies.** Le bouton d'unité qualifie le nombre en cours de saisie : ce nombre garde sa valeur avec la nouvelle unité (« 2,4 » puis km = 2,4 km) ; les autres séries gardent leur distance réelle, converties dans l'unité commune à la validation (400 m → 0,4 km), sans arrondi intermédiaire en mémoire. Fermer le clavier sans valider annule le changement. Stockage : longueur exacte de chaque série en micromètres entiers (toute valeur saisible — 0,001 mi, 0,1 ft, 0,1 yd, 0,1 m — y est exacte), avec l'unité commune de l'exercice ; une valeur convertie s'affiche arrondie aux décimales de l'unité (400 m → « 1 312,3 ft ») ; rouvrir puis valider une valeur convertie sans la modifier ne remplace pas la longueur exacte par la valeur arrondie.
- **Affichage.** L'unité figure dans la valeur (« 400 m ») ; l'en-tête de colonne reste « Distance », sans unité ni chevron.
- **Résultat sans GPS.** Unité par défaut : la plus petite du système du Profil (m ou ft) ; si l'utilisateur en choisit une autre, elle est mémorisée sur l'exercice de la séance (pas sur le mouvement, pas seulement pour l'exécution en cours).
- **Résultat GPS.** Présenté dans l'unité la plus lisible du système du Profil (m puis km ; yd puis mi).

## 4. Mesure GPS

- **Choix par exercice.** Pas de réglage de séance. Le choix GPS ou saisie se fait sur l'exercice :
  - en mode Distance : l'option « Distance » du contrôle Mode porte un bouton GPS (icône de localisation dans un cercle, pleine si actif, barrée si désactivé) ; toucher l'option déjà sélectionnée bascule le GPS ;
  - en mesure du résultat « Distance parcourue » (§ 6) : bouton GPS à droite du chevron.
- **Valeur par défaut.** GPS activé, en mode Distance comme pour « Distance parcourue » ; l'utilisateur le désactive en intérieur.
- **Confirmation.** Un message temporaire à chaque bascule : « GPS activé : distance mesurée par le téléphone » / « GPS désactivé : distance saisie en fin de série ». Pas de message au simple choix du mode.
- **Séance.** La séance mesure le GPS dès qu'un de ses exercices est en GPS. L'autorisation de localisation est demandée au premier choix GPS ; en cas de refus, le choix est conservé et la saisie manuelle prend le relais, de façon visible.
- **Mesure.** Seules les étapes de travail choisies en GPS sont mesurées. Pause, repos et récupération : cumul suspendu, nouvel ancrage à la reprise, aucun segment reliant deux fenêtres. Lots de positions tardifs attribués par horodatage d'acquisition, exécution, série, côté et fenêtre ; jamais à l'effort suivant.
- **Cible atteinte.** GPS fiable : la transition existante se déclenche une fois. Saisie : commande « Suivant » existante.
- **Signal indisponible ou dégradé.** Mesure incomplète identifiée ; saisie de repli et « Suivant » disponibles ; aucune partie manquante inventée ; un incident GPS n'est jamais un échec sportif.
- **Arrière-plan (ARB-1).** GPS actif et disponible : l'exécution se poursuit en arrière-plan, repos et efforts déclaratifs compris. Sans GPS disponible, la Pause automatique à la sortie du premier plan (11/11/2026) reste la règle. Pause manuelle toujours possible.
- **Confidentialité.** Coordonnées transitoires uniquement ; aucun tracé, carte, export ou partage de positions, y compris dans les erreurs et journaux.

## 5. Formats

| Format | Distance | Règle |
|---|---|---|
| Libre | Mode Distance | À l'objectif ou à l'échec ; séries identiques ou variables |
| Renforcement, Superset / Tri-set / Giant set, Progression, À l'échec | Mode Distance | Règles générales ; pas de mesure du résultat |
| Tabata, 30/30, HIIT | Mesure du résultat | Durée seule ; plus de ligne Mode (§ 6) |
| EMOM | Mode Distance, ou mesure du résultat en Durée | À l'objectif ; repos résiduel si atteint avant la fin de la fenêtre, sinon partiel |
| AMRAP (simple ou circuit) | Mode Distance | Au moins un membre non temporel fixe dans la boucle (Répétitions ou Distance) ; incrément signé, cible calculée d'au moins 1 m |
| For time | Mode Distance | À l'objectif ; au moins un membre de rôle Tour en Répétitions ou Distance (buy-in et buy-out exclus) |
| Death by | Mode Distance | À l'échec pour le défi ; départ en distance, incrément positif d'au moins 1 m |

Une distance **mesurée en résultat** sur un exercice en Durée ne compte pas comme membre fixe pour l'AMRAP ou le For time.

## 6. Mesure du résultat (exercice en Durée)

- **Objet.** Le temps est fixé et termine la série ; on note en plus ce qui a été produit. Cas d'usage : tests à temps fixe (Cooper, marche de 6 minutes, pompes en 1 minute), intervalles chiffrés (Tabata, 30/30, HIIT), rameur en EMOM.
- **Choix.** Un menu déroulant, popover à trois choix : « Aucune » (par défaut), « Nombre de répétitions », « Distance parcourue ». **Aucune cible.** Pour la distance : bouton GPS à droite du chevron, activé par défaut. Deux zones tactiles : libellé et chevron (menu) ; bouton GPS (44 pt).
- **Où.**
  - Exercice libre : en Durée **à l'objectif** seulement, sous « Condition d'arrêt ». À l'échec, la ligne n'existe pas : Distance à l'échec ou Répétitions à l'échec couvrent ces cas, le temps étant toujours enregistré.
  - EMOM, exercice en Durée : sous « Mode ».
  - Tabata, 30/30, HIIT : première ligne des paramètres du mouvement.
  - Pas de mesure du résultat dans Renforcement, Superset, Progression, À l'échec, AMRAP, For time ni Death by.
- **Tabata, 30/30, HIIT.** La ligne « Mode » est retirée (seule la Durée est admise) ainsi que la mention « (durée) » sous les mouvements. L'objectif chiffré de répétitions est remplacé par la mesure du résultat, sans cible.

## 7. Exécution

- **Écran commun.** Aucun écran de course ; chronomètre, commandes et quatre coins (D-529) conservés.
- **Grande valeur.** Elle affiche la grandeur qui termine la série :
  - mode Distance : distance parcourue au centre (« 238 m », unité plus petite), bouton GPS au-dessus de l'unité ; temps de la série sur la ligne secondaire ; l'anneau suit la progression vers la cible ;
  - Durée avec distance mesurée : chronomètre au centre, ligne secondaire « bouton GPS + distance » ; l'anneau suit le temps.
  - Formats à horloge propre (EMOM, AMRAP, For time, Death by) : le grand chiffre reste l'horloge du format ; la distance mesurée occupe la ligne secondaire.
- **Coins.** L'objectif de distance va en haut à gauche, comme tout objectif ; un coin sans information reste vide.
- **Ligne secondaire.** Une seule information à la fois : en AMRAP et For time, la distance mesurée par GPS remplace la consigne « Appuyez… » (transition automatique) ; sans GPS, la consigne reste.
- **États GPS** (spécifiés, non dessinés) : recherche (icône grisée, « Recherche GPS… ») ; mesure incomplète (icône barrée orange, « Mesure incomplète », saisie en fin de série) ; pause : valeur figée en gris ; repos EMOM : pas de distance affichée.
- **À l'échec.** Jamais de fin automatique.

## 8. Guidage sonore

- **Annonce d'approche.** Ligne « Approche de l'objectif de distance » dans « Annonces vocales » (Profil, modale « Guidage sonore » de la composition), activée par défaut, héritage Profil → Séance existant. Seuils : 100, 50, 10 m en métrique ; 100, 50, 10 yd en impérial.
- **Règles d'approche** : seulement les seuils strictement inférieurs à la cible ; plusieurs seuils franchis d'un coup : annoncer le plus proche de la cible ; la fin prime ; réarmement à une nouvelle série, un nouveau côté ou une remise à zéro, pas à la reprise d'une pause ; pas d'annonce en mesure non fiable. Le seuil de 10 m est vérifié en recette sur appareil.
- **Libellé.** « Objectifs de durée et de répétition » devient « Objectifs : durée, répétitions, distance » : l'objectif de série en mode Distance est annoncé comme les autres.
- Pas de nouvelle table de sons, pas d'annonce de kilométrage ni d'allure.

## 9. Résultats et synthèse

- **« Valeurs saisies »** (D-613, D-665) : l'écran de fin n'affiche que les valeurs saisies à la main, pour pouvoir les corriger.
  - Distance saisie sans GPS : case « 400 m », modifiable.
  - Mesure GPS incomplète : case vide, à saisir.
  - Durées capturées et distances mesurées par GPS : non affichées ; un exercice sans valeur saisie n'a pas de ligne.
  - Présentation (écran Figma « P-Synthèse de séance — Terminée — Valeurs par série », référence pour tous les états de fin) : sans titre de section ; colonnes Exercice (sans titre), « Cycle », « Série / Tour », « Valeur saisie » ; une ligne par valeur, dans l'ordre d'exécution ; cycle « C1 », série « S1 » ou tour de circuit « T1 », « — » hors cycle ; une valeur identique à la ligne précédente dans la même colonne et le même groupe n'est pas répétée (nom d'exercice, cycle, série ou tour) ; la case affiche la valeur avec son unité (« 10 rép. », « 400 m », « 2,45 km ») ; bloc centré verticalement entre les séparateurs.
- **Données.** Résultat avec sa valeur et son unité d'enregistrement ; origine GPS ou saisie, et « correction » quand une valeur est modifiée dans « Valeurs saisies » après la fin (seule la valeur effective est gardée) ; la saisie de repli d'une mesure GPS incomplète a l'origine « saisie » et conserve la distance partielle mesurée comme trace ; une seule valeur effective ; non renseigné ≠ 0 m. Vitesse et allure calculées à partir des couples distance / temps valides (vitesse = somme des distances / somme des temps), jamais avec une distance nulle.
- **Suivi.** Pas de suivi par exercice, de records ni d'évolution longitudinale au MVP (D-262, MFN-13) ; restitution dans la synthèse et les vues existantes.

## 10. Figma

Page « Prototype MVP » :
- **créés :**
  - « Exercice libre déplié — Distance, mesure GPS » ;
  - « Distance : clavier numérique » (bouton d'unité dans la barre du clavier, touche virgule) ;
  - « Exercice libre déplié — Durée, mesure du résultat » et « … (popover) » ;
  - « Exercice libre déplié — Durée, distance parcourue (GPS) » ;
  - « Format EMOM déplié dans un circuit, mouvement en durée — mesure du résultat » ;
  - « Exécution d'une séance — Objectif en distance, GPS actif » ;
  - « Exécution d'une séance — Objectif en durée, distance mesurée (GPS) » ;
- **modifiés :**
  - « Profil — Préférences » et « (suite) » ;
  - « Composition séance — Guidage sonore (modale) » et « (modale, suite) » ;
  - formats Tabata, 30/30, HIIT dépliés ;
  - « Format EMOM déplié dans un circuit, mouvement déployé » (alignement des valeurs).

Design system : « DSF / Forms / Mode d'exécution » (Durée · Distance · Répétitions) ; icônes `icon/localisation` et `icon/localisation-desactivee`.

Non dessinés, spécifiés ici : états GPS de l'exécution.

## 11. Plan technique — points d'attention

- Contrainte SQL `CHECK execution_mode IN ('DURATION','REPETITIONS')` (migration010) : migration nécessaire ; `results.ts:133` classe tout mode non Durée en Répétitions.
- Version des paramètres et des instantanés d'exécution ; préférences ; permissions natives (`NSLocationWhenInUseUsageDescription`, Android) ; politique de confidentialité.
- Android : faisabilité non démontrée, à qualifier en début de lot (permissions, service de premier plan, optimisation de la batterie).
- Le spike n'est ni fusionné ni repris tel quel ; ses seuils sont expérimentaux (pas anti-dérive environ 14 m, dérive à l'immobilité 30 à 49 m en intérieur).
