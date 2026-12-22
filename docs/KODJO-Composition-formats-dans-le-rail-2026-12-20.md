# Composition — présentation des formats dans le rail (D-720)

Décision de Hermann du 20/12/2026, complétée jusqu'au 21/12/2026, classe B : amélioration de l'ergonomie de la composition d'une séance. **Aucune règle fonctionnelle ne change** : les règles de chaque format restent applicables (le buy-in garde son nombre de tours propre, la récupération entre les mouvements reste celle de l'Exercice, etc.). Ce document décrit la présentation cible ; il ne prouve pas sa réalisation.

Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » (`510:101`), rangée des écrans listés au §10. Les noms d'écran sont les références.

## 1. Principes

- Aucune modale : les paramètres se règlent dans un tiroir déployé sur place. Un seul tiroir est ouvert à la fois dans la carte d'un format.
- Aucun geste caché : toute ouverture ou fermeture passe par un contrôle visible. L'appui sur la carte la déplie ou la replie, rien d'autre.
- Une information ne s'affiche qu'une fois : une valeur propre à un mouvement est renvoyée au mouvement.
- Dans les contrôles segmentés, l'option sélectionnée est à droite ; le bleu est réservé aux textes modifiables.
- Un cadre garde la même place d'un écran de format à l'autre.
- Termes : « Mouvements exécutés » (ex-« Exécution »), « Récupération entre les mouvements » (À la suite, pas « Pause »), « Pause entre les séries », « Récupération après le tour » (Superset), « Résultat mesuré ».

## 2. Carte d'un format

- **En-tête** : illustration (sans liseré) et nom ; pastilles sous le nom (séries ou tours, intervalle et pause, pause…) ; à droite, la durée en noir, gras, sur une surface de la couleur du format qui porte le signe Réglages (carré 24 × 24 de la couleur de l'en-tête) ; durée sur deux lignes, plus petite, pour « Sans limite » et « À l'échec ». Aucun chevron devant le nom.
- **Deux gestes indépendants** : l'appui sur la carte ouvre et ferme uniquement les mouvements (aucun contrôle supplémentaire, pas de chevron) ; la surface Réglages ouvre et ferme uniquement le tiroir global, sans agir sur la carte. Les deux états se combinent librement. Le bouton Réglages a deux états : clair (tiroir fermé) et actif quand le tiroir est ouvert ; seul le signe Réglages (le petit cadre à gauche) passe en teinte plus foncée de la couleur du format, signe en blanc ; la surface autour du signe et de la durée reste claire. [Remplace la version du 22/12 où toute la surface devenait foncée.] La durée n'est jamais en bleu : noire dans les deux états. (Option « pastille » abandonnée.)
- **Carte compacte (mouvements repliés)** : en-tête inchangé (illustration, nom, pastilles sous le nom, durée à droite sur le bouton Réglages) ; la carte a deux fonds de la couleur du format : le haut (en-tête) plus soutenu, la seconde partie plus claire. Sous le nom, les pastilles dans l'ordre « Buy-in », « N tours », « Buy-out » (seulement celles qui existent), puis le mode d'exécution (« En alternance », « À la suite », « Dans chaque intervalle ») uniquement quand la ligne a la place de l'afficher sans toucher le bouton Réglages (ainsi absent sur le For time à Buy-in et Buy-out). Dessous, au plus trois photos de mouvements, à la taille de celles de la carte dépliée (44 px), de gauche à droite avec 8 px d'espace entre elles, la première photo centrée sur le rail (léger chevauchement toléré si la largeur manque) ; le rail traverse la carte (visible sur les fonds, derrière l'illustration et les photos) ; un trait horizontal, de la couleur du rail, relie les photos entre elles par leur centre ; quand il y a plus de trois mouvements, on privilégie ceux de la boucle, et le « +n » se superpose à la dernière photo (sans place supplémentaire). La liste des noms, qui correspond aux photos affichées, occupe tout le reste de la largeur à droite, sur trois lignes au plus (Hermann, 22/12/2026 : « n'utiliser que trois lignes maximum pour les noms des mouvements »). Écran Figma « Formats repliés — carte compacte (proposition) » (For time, AMRAP, Tabata).
- **Ordre des zones dans la carte (Hermann, 22/12/2026)** : en-tête, puis paramètres globaux (tiroir), puis mouvements ou, mouvements repliés, la seconde partie compacte (photos et noms). Quand le tiroir global s'ouvre alors que les mouvements sont repliés, il s'insère entre l'en-tête et la seconde partie compacte, qui est repoussée vers le bas ; il n'apparaît jamais sous les photos.
- **Transition de pliage (un seul mouvement fluide)** (Hermann, 22/12/2026) : le passage de la carte repliée à la carte dépliée est une seule transition continue. La hauteur de la seconde partie passe de celle de la version compacte à celle de la liste sans saut, et le contenu se met à jour pendant ce mouvement (photos et noms qui s'estompent, mouvements qui apparaissent), sans disparition brutale ni double tiroir. Ce qui est en dessous (cartes, rail) suit la hauteur en continu. Quand les paramètres globaux et les mouvements sont tous deux déployés, un appui sur la carte replie les deux en même temps ; la seconde partie compacte réapparaît ensuite, dans un second temps, par le même mouvement continu. La transition est interruptible (un nouvel appui repart de l'état courant) et respecte la réduction des animations du système. [Remplace les deux tiroirs successifs.]
- **Déroulé (frise)** : commandé par « Liste / Déroulé » ; dans le tiroir il suit le choix de « Mouvements exécutés ». Légende : un élément par mouvement, plus « Pause » (ou « Récupération » au Superset).
- **Rail** : mouvements en cartes miroir ; boucle avec son propre rail et son retour ; libellé de zone = bouton d'ajout (« + En boucle · À la suite », « + En boucle · En alternance » au Superset, « 1× · + Buy-in · 3 tours », « + Dans chaque intervalle »…). Aucune ligne « Ajouter un mouvement » distincte.
  - Recette de Hermann du 21/12/2026 : « Le rail doit relier le gabarit carré de l'illustration du for Time » ; « Le rail de la boucle n'est pas aligné avec celui qui part du compte à rebours, ce sont les mêmes, même alignement, même couleur, même épaisseur » ; « Il manque le symbole de la boucle à gauche de "+ En boucle" » ; « Le rail doit remonter jusqu'a la photo et repartir de la photo. La flèche qui remonte doit être centrée entre les deux photos ». Le rail de la séance entre dans la carte de format jusqu'à l'illustration et en repart [carte de format : « le rail ne doit pas traverser la carte » (03/12/2026) — remplacé le 21/12/2026] ; l'axe de la boucle est ce même rail, avec le symbole de boucle devant le libellé ; le retour relie les photos.
- Couleur du format : aplat et pastilles (For time vert, Tabata rouge, Death by et À l'échec rose, Renforcement lilas, Progression doré, Superset turquoise…).

## 3. Paramètres globaux : tiroir (4 cadres au plus, 173 × 76)

Steppers : cercles gris argent, signes − et + agrandis et écartés, valeur 18 gras saisissable ; **un stepper à deux valeurs** (Intervalle · Pause) donne d'abord le focus à une valeur sans clavier (− et + agissent dessus), un second appui ouvre le clavier, dont la flèche passe d'une valeur à l'autre. Un paramètre marqué * est aussi local : le stepper global affiche « Égaliser » quand les mouvements diffèrent.

| Format | Ligne 1 | Ligne 2 |
|---|---|---|
| Tabata, 30/30, HIIT | Résultat mesuré pleine largeur (première ligne), puis Charge · Intervalle · Pause (Global \| Personnaliser) | Carte « Exécution des deux côtés ? » | Cadence (ligne en bas) |
| Death by | Départ · ± / tour | Carte « Exécution des deux côtés ? » | Charge, puis Cadence (ligne en bas) |
| Superset (tours identiques ou variables) | Objectif · « + Personnaliser chaque tour » (tours identiques) | Charge · Pause, puis carte « Exécution des deux côtés ? » | Cadence (ligne en bas) |
| Renforcement | Séries · Objectif | Charge · Pause entre les séries, puis carte « Exécution des deux côtés ? » | Cadence (ligne en bas) |
| Progression, À l'échec | Séries · Pause entre les séries | Carte « Exécution des deux côtés ? » | Charge, puis Cadence (ligne en bas) |
| For time | Charge · Pause | Carte « Exécution des deux côtés ? » (sans pause entre les côtés) | Cadence (ligne en bas) |
| Exercice libre, séries identiques | Séries · Durée, puis Charge · Pause avec le lien « + Personnaliser chaque série » juste sous Charge | Carte « Exécution des deux côtés ? » (pleine largeur du tiroir) | Cadence (ligne en bas) |
| Exercice libre, séries variables | Tableau (Série, Durée, Charge, Pause) ; pas de cadres Charge ni Pause, leurs valeurs sont dans le tableau | Carte « Exécution des deux côtés ? » | Cadence (ligne en bas) |

**Carte « Mouvements exécutés »** (Hermann, 22/12/2026) : pleine largeur ; libellé au-dessus, aligné à gauche ; **une colonne par option**, côte à côte (deux, ou trois au Death by), l'option choisie à droite, chaque colonne avec un pictogramme de l'ordre d'exécution au-dessus du libellé (En alternance : A B A B ; À la suite : A A B B ; Dans chaque intervalle : deux colonnes A sur B). « Récupération entre les mouvements » n'a plus de cadre propre : sa ligne (libellé et valeur) apparaît dans la même carte, sous les options, seulement quand « À la suite » est choisi. Le Death by perd ainsi son cadre de récupération de la ligne 1 (case libre).

**Carte « Mouvements exécutés » avec « À la suite » choisi (Hermann, 22/12/2026, dessinée sur le Death by).** Sur une seule ligne : à gauche une bande verticale de deux miniatures empilées (44 px) montrant le pictogramme des deux autres modes, un appui sur l'une la sélectionne directement ; à côté, la carte du mode choisi (pictogramme et libellé) ; à droite, le champ « Récupération entre les mouvements » dans un cadre de la moitié de la largeur, comme s'il n'y avait que deux cadres (libellé au-dessus, stepper dessous) ; la bande et la carte du mode choisi se partagent l'autre moitié. Seul « À la suite » réorganise la carte ; avec « En alternance » ou « Dans chaque intervalle », les trois options restent côte à côte, une colonne par option. L'animation est latérale : les cartes non choisies glissent vers la bande, la carte choisie se place à gauche, le champ apparaît en fondu. Les miniatures portent un libellé d'accessibilité. Même mise en page pour tous les formats à deux ou trois modes quand « À la suite » est choisi (Tabata, For time, Renforcement, Progression, À l'échec, Death by) ; avec deux modes la bande ne contient qu'une miniature, centrée verticalement. Pour le For time, le champ de récupération est un champ de saisie (et non un stepper) centré sous le libellé.

La « Pause entre les séries » du Renforcement n'existe qu'au niveau du mouvement. La « Récupération entre les mouvements » n'a d'effet qu'en « À la suite ».

## 4. Paramètres d'un mouvement : tiroir

Sur l'Exercice libre, le choix du mode et la ligne « Autre résultat mesuré » partagent un même cadre blanc, sans filet de séparation. Choix du mode (Durée | Distance | Répétitions, Répétitions à droite) au-dessus des cadres, sauf Tabata, 30/30 et HIIT (durée imposée). Ordre fixe : les segments ne sont pas réordonnés selon l'option choisie (Hermann, 21/12/2026 : « Non » à la question « réordonner pour que l'option choisie soit toujours à droite ? ») ; l'ordre « Distance | Répétitions | Durée » de l'écran Figma de l'exercice libre n'est pas suivi. Cadres de 152 × 76 sur deux colonnes ; **la carte « Exécution des deux côtés ? » (pleine largeur ; le cadre de l'option sélectionnée a la hauteur d'un cadre Charge, 76) remplace les anciens cadres « Par côté » et « Pause entre les côtés » dans tous les formats ; « Bip de cadence » en ligne fine pleine largeur (cadre de 38 de haut : libellé, stepper), toujours tout en bas.**

| Format | Rangée 1 | Rangée 2 | Rangée 3 |
|---|---|---|---|
| Tabata, 30/30, HIIT | Résultat mesuré pleine largeur (première ligne), puis Charge · Intervalle · Pause (Global \| Personnaliser) | Carte « Exécution des deux côtés ? » pleine largeur (Non \| Oui ; si Oui : Par côté \| Alterné, et Pause entre les côtés avec Par côté) | Cadence (ligne en bas) |
| Death by | Départ · ± / tour | Charge · Par côté | Pause entre les côtés · Cadence |
| Superset | Objectif · « + Personnaliser chaque tour » | Charge · Par côté | Pause entre les côtés, puis Pause · Cadence |
| Renforcement | Séries · Objectif | Charge · Par côté | Pause entre les côtés, puis Pause entre les séries · Cadence |
| Progression, À l'échec | Séries · Pause entre les séries | Charge · Par côté | Pause entre les côtés · Cadence |
| For time | existant : Charge · Par côté ; Pause · Cadence | | |

- **Résultat mesuré** (Durée) : sélecteur « Aucune | Nombre de répétitions | Distance parcourue » et bouton GPS ; sur Tabata, 30/30 et HIIT il porte l'objectif de répétitions facultatif et le résultat saisi après l'exécution.
- **Superset, tours variables** : le lien « + Personnaliser chaque tour » ouvre un tableau Tour | Objectif | Charge | Pause (valeurs par tour, « Égaliser » dans les cadres) ; « Regrouper les tours » revient aux valeurs identiques.
- **Pause entre les côtés** (oubli signalé par Hermann le 21/12/2026 : « On a oublié le champ « pause entre les côtés » ») : le champ existant est repris dans le tiroir du mouvement, avec sa condition d'affichage actuelle (mouvement de chaque côté ; absent au For time et à l'EMOM en Répétitions, valeur conservée). Il est porté par la carte « Exécution des deux côtés ? » : construite comme « Mouvements exécutés » (titre, puis bande dont le cadre central fait 76 de haut comme un cadre Charge), avec un contrôle segmenté Non | Oui à côté du titre ; le reste ne s'affiche que si Oui est sélectionné. Avec Oui : modes Par côté | Alterné (l'option sélectionnée devient la carte centrale, l'autre une tuile à gauche, pictogramme seul) ; avec Par côté sélectionné, le cadre « Pause entre les côtés » (stepper, 0 à 300 s, 10 s par défaut, initialisée depuis le Profil) apparaît à droite ; avec Alterné, il n'y a pas de pause entre les côtés : les deux options (Par côté à gauche, Alterné sélectionné à droite) se partagent alors toute la largeur de la bande, à parts égales. Au For time, où la pause entre les côtés est absente, la carte est dessinée avec Alterné sélectionné (deux options à parts égales, sans cadre de pause). Dessinée en position Oui ; les états Non et Alterné (hors For time) se déduisent de cette règle.
- **Bip de cadence** et **Pause** (Hermann, 22/12/2026 : « soit il y a un trait, soit il y a une valeur sur le stepper, et on peut mettre les raccourcis sur le clavier ») : plus de contrôle segmenté Sans | Bip ni Sans | Avec (Cadence, Pause, Charge) ; le stepper affiche un trait « — » pour « sans » ou une valeur (bip : une impulsion toutes les N secondes, seul son possible ; pause : durée). Au toucher sur la valeur (bleue, éditable), le clavier numérique s'ouvre avec les raccourcis de valeurs courantes (cadence : 1″, 2″, 3″, 5″ ; pause : 15″, 30″, 45″, 1′) et « Sans » pour revenir au trait. Les pastilles 15″ 30″ 45″ 1′ et le crayon de saisie libre quittent le cadre Pause. **Charge** et **Pause entre les séries** suivent le même modèle (Hermann, 22/12/2026) : valeur facultative par série, un stepper seul (trait « — » pour sans, valeur sinon) ; « Égaliser » remplace la valeur quand les séries diffèrent et, au toucher, remet toutes les séries à la même valeur ; clavier avec raccourcis. Plus de segmenté Sans | Avec sur Charge.
- Valeurs identiques en cadres, différentes en tableau ; option activée gris foncé, texte bleu ; fond du tableau blanc.

## 5. Récupération

La récupération après un exercice, un format ou un circuit quitte les paramètres de l'exercice et du format ; elle sera réintégrée dans le bouton « + » de la composition (second lot). Les valeurs enregistrées et leur effet à l'exécution sont conservés. « Récupération entre les mouvements » (À la suite) et « Récupération après le tour » restent affichées dans les tiroirs ci-dessus.

## 6. À clarifier

- [Affichage de « Récupération entre les mouvements » quand « Mouvements exécutés » n'est pas « À la suite » : grisée ou masquée — tranché le 21/12/2026, Hermann : « Cette récupération n'est valable que dans l'option « à la suite », sinon elle est grisée » : **grisée**. [Remplacé le 22/12/2026 : la ligne n'apparaît que quand « À la suite » est choisi, dans la carte « Mouvements exécutés » (§3).]]

## 7. Hors périmètre

Récupération dans le « + » ; variantes dessinées uniquement par leur format de référence (30/30, HIIT = Tabata ; EMOM, AMRAP = For time) ; calcul des durées, exécution, schéma de données.

## 8. Base de développement

Branche `feat/composition-formats-rail-20261221`, issue de `integration/fortime-programmes-20261211` (formats et programmes en test) : tout l'existant est conservé, la présentation du rail s'y applique en delta.

## 9. Documents liés

Registre D-720 ; document des formats (§9.10, navigation de D-608 remplacée pour les formats du rail) ; prompt `PROMPT-CLAUDE-CODE-COMPOSITION-FORMATS-RAIL-2026-12-20.md`.

## 10. Écrans Figma

« P-Formats — Choix du format, deux colonnes » ; « Exercice, format et circuit repliés (déroulé affiché) » ; « Exercice libre et format AMRAP — exercices dans le rail » (deux) ; « Format AMRAP — paramètres globaux (tiroir) » ; « For time — paramètres globaux du format, option B (bouton Réglages) » ; « … dans un cycle — rails imbriqués » ; « For time — paramètres du mouvement déployé (tiroir) » ; « Exercice libre — paramètres du mouvement déployé (tiroir) » et « … séries variables (tiroir) » ; « Exercice libre et format EMOM — exercices dans le rail » ; « Format Death by », « Format Tabata », « Format Superset » (identiques et tours variables), « Format Renforcement », « Format Progression », « Format À l'échec » — « paramètres globaux et locaux (tiroir) » ; « Format 30/30 » et « Format HIIT — exercices dans le rail ».
