# Carte de séance du catalogue — objectifs à gauche (30/12/2026)

## Décision de Hermann (recopiée textuellement)

> Carte de séance du catalogue des Séances (SessionCard) : nouvelle présentation. Figma (page « Prototype MVP ») : écran « Catalogue des séances — Filtre actif Archivé — Cartes objectifs à gauche » `16218:31014`. […] Ne change ni les comportements, ni le bouton Démarrer avec durée, ni la pastille de spécialité (menu inchangé).
>
> Noms de mouvements : tout texte entre parenthèses est retiré à l'affichage, systématiquement (ex. « Squats sautés (haltères) » devient « Squats sautés »). Un seul utilitaire d'affichage, sans toucher à la donnée stockée. Applique-le dans cette carte et signale-moi les autres écrans du catalogue qui affichent encore des noms avec parenthèses, sans les modifier.
>
> 1. Ligne 1 : nom de la séance à gauche, étiquette de format à droite (couleurs du format inchangées ; libellé « Format libre » à la place de « Libre »). Le format n'apparaît plus sur les photos.
> 2. Corps en deux colonnes. À droite (148 de large) : un carrousel horizontal de photos 64 × 64, écart 4, une photo par mouvement, défilement horizontal, zone coupée de façon à voir deux photos entières et le début de la troisième ; plus de mosaïque ni de case « +N » ; sous le carrousel, « Équipements : <valeur> » en gris 12, « Équipements : aucun » s'il n'y en a pas, une ligne tronquée. À gauche : les objectifs.
> 3. Objectifs (quatre mouvements au plus, texte 12 / 16) : si la séance est en tours, une première ligne « N tours de : » en Medium. Puis une ligne par mouvement en quatre colonnes fixes, identiques sur toute la carte : séries (alignées à droite, 16), « × » (centré, 14), objectif (aligné à gauche, 44 : « 20’’ », « 15 rép. », distance), espace 6, nom du mouvement en gris, une ligne tronquée. Un mouvement sans série laisse vides les colonnes séries et « × » : son objectif reste sur la même verticale que les autres. Valeurs prises dans la prescription réelle des mouvements de la séance (ne rien inventer ; si un champ manque, signale-le-moi).
> 4. Ligne du bas : la pastille de spécialité à gauche, le bouton Démarrer avec durée à droite. Le matériel n'y figure plus (il est dans « Équipements »). Les zones corporelles ne figurent plus sur la carte.
> 5. Marges 12 haut / 8 bas / 16 côtés, écart 8 entre blocs ; hauteur selon le contenu (environ 166 à 170).

> Photos : le carrousel réutilise le rendu d'image existant de SessionCard (cadrage `crop` avec `view`, indicateur vidéo, ordre et dédoublonnage par mouvement de `distinctMovementsOf`). Seuls changent la disposition (une rangée horizontale défilante, 64 × 64) et la taille. Ne réécris pas ce rendu et ne perds aucune gestion de vue, de cadrage ou de vidéo. Retire seulement la logique de mosaïque 2 × 2 et de case « +N » (sessionMosaic / mosaicLayout) de cette carte, sans supprimer ce qui sert encore ailleurs.

## Synchronisation code / documentation

- **Classe B** (évolution validée) : présentation de la carte du catalogue des Séances (révision de D-723 § 1 du 28/12/2026) et règle d'affichage des noms de mouvements (parenthèses retirées, affichage seul).
- Source normative (D-723, DSF « Carte de séance du catalogue — révision ») : absente de cette branche et de `main` (seulement dans des patchs de registre d'autres lots). Décision recopiée ici ; entrée de registre ci-dessous **préparée, non appliquée** (pas de `git apply --check` possible tant que D-723 n'est pas dans un registre commun).

### Entrée de registre préparée (à placer sous D-723)

> Révision du 30/12/2026 (Hermann ; Figma `16218:31014`) — présentation seule, comportements inchangés : ligne 1 = nom + étiquette du format de la séance (« Format libre » à la place de « Libre ») ; corps en deux colonnes : objectifs à gauche (quatre mouvements au plus ; « N tours de : » pour une séance en tours ; colonnes séries / « × » / cible / nom), carrousel de photos 64 × 64 à droite (148, écart 4) puis « Équipements : … » (« aucun ») ; ligne du bas = pastille de spécialité + Démarrer avec durée. Noms de mouvements : texte entre parenthèses retiré à l'affichage, donnée intacte. [Un ou deux mouvements à côté des photos, trois et plus dessous ; quatre photos au plus, « +N » ; format sur chaque photo ; matériel sur la ligne du bas — remplacés le 30/12/2026.]

### Interprétations techniques (D, à confirmer si besoin)

- [Format de l'étiquette : premier format porté par un mouvement de la composition, sinon Libre — remplacé le 30/12/2026.]

### Complément de Hermann (30/12/2026, recopié)

> L'étiquette affiche les formats utilisés, s'il y en a trop ils peuvent défiler avec le carrousel.

Mise en œuvre : formats distincts des mouvements, dans l'ordre de la composition ; « Format libre » seulement sans aucun format (règle de D-601). Un format : étiquette seule à droite du nom. Plusieurs : rangée horizontale qui défile comme le carrousel, dans une zone de 148 (largeur du carrousel), alignée à droite.
- « Séance en tours » : la séance entière est un seul circuit standard (sans format) en tours, joué au moins deux fois. Les autres séances comptent les tours dans les séries, comme avant.
- Une seule série (« 1 × 30″ ») : colonnes séries et « × » vides (Figma : « 30’’ Mollets »).
- Cible plus large que 44 (volumes réunis « … + … », séries variables, incrément) : la colonne s'élargit pour toute la carte, sans couper le texte.

### Complément de Hermann (30/12/2026, recopié) — notation des répétitions

> 1. Oui, partout : « N × » sur le premier mouvement du circuit, « + » sur les suivants, et la ligne « N tours de : » disparaît, puisque l'information ne s'affiche qu'une fois. Deux exceptions :
> - circuit dont le format ne se compte pas en tours (AMRAP, EMOM, For time avec temps limite, Death by) : on garde une ligne d'en-tête avec le format (« AMRAP 12′ : », « EMOM 10′ : »), et tous les mouvements du circuit commencent par « + », y compris le premier ;
> - cycle : même règle avec le nombre de passages (« 2 × » sur le premier élément du cycle).
>
> 2. Oui pour « + 2 × 30″ Bhujangasana », mais sans casser les colonnes : « + 2 × » se place tout entier dans la colonne du multiplicateur (aligné à droite), et « 30″ » reste dans la colonne de l'objectif, comme sur les autres lignes. Les séries du mouvement s'ajoutent à chaque tour du circuit.

> Aligne le nom du format à droite de la carte

[« N tours de : » pour une séance d'un seul circuit ; colonnes séries 16 et « × » 14 séparées — remplacés le 30/12/2026.]

Interprétations techniques : un compte de 1 ne s'écrit pas ; premier mouvement avec séries propres : « 3 × 2 × » ; circuit de séries alternées : les séries du mouvement sont les tours (non répétées) ; Tabata et autres modèles sans format d'exécution : comptés en tours ; For time sans temps limite : compté en tours ; durées dans la notation de l'app (« 12′00″ ») ; objectifs dans l'ordre de la structure (un mouvement repris apparaît à chaque place), quatre mouvements au plus ; colonne du multiplicateur de 30 au moins.

### Révision de Hermann (30/12/2026, recette du rendu, recopiée) — colonne des objectifs

> Carte de séance du catalogue — colonne des objectifs (Hermann, 30/12/2026, recette du rendu actuel). Classe B, règle : registre D-730 (branche docs/programmes-paliers-reconciliation-20261210), Figma « Catalogue des séances — Filtre actif Archivé — Cartes objectifs à gauche ».
>
> Constats : textes trop décalés à droite, noms tronqués (« Air… », « Con… »), multiplicateurs empilés (« 2 × 2 × 2 × 12 rép. »), séries variables trop longues (« 1′39″ · 2′01″ · 2′01″ », « 2 séries à l'échec »).
>
> Corrections :
> 1. Deux colonnes seulement : l'objectif complet en un seul texte (préfixe de circuit, séries, cible), ALIGNÉ À DROITE ; puis le nom du mouvement, aligné à gauche. Plus de colonnes séparées pour le multiplicateur et le « × ».
> 2. Largeur de la colonne objectif = l'objectif le plus large de la carte, plafonnée à 45 % de la zone de texte ; au-delà, l'objectif est tronqué (…), jamais le nom en dessous d'une dizaine de caractères. Aucune colonne vide réservée : sans circuit, le texte part du bord gauche.
> 3. Circuit en tours : « N × » sur le premier mouvement, « + » sur les suivants (ligne « N tours de : » supprimée, inchangé). Mouvement avec ses propres séries dans le circuit : « + 2 × 30″ ».
> 4. Un seul multiplicateur : circuit dans un cycle → nombre total de tours faits (2 passages × 2 tours → « 4 × ») ; jamais « 2 × 2 × ».
> 5. Séries variables en plage, au plus court : « 3 × 1′39″–2′01″ », « 3 × 10–15 rép. » ; à l'échec : « 2 × échec ». Incréments inchangés (« 12 rép. +2/10″ »).
> 6. Formats non comptés en tours (AMRAP, EMOM, For time avec temps limite, Death by) : ligne d'en-tête du format (« AMRAP 1′00″ : »), puis tous les mouvements précédés de « + ».
> 7. Noms de mouvements : retirer le texte entre parenthèses.
>
> PRESERVE : photos, équipements, pastilles de format, spécialité, durée et bouton lecture.
> FORBIDDEN : modifier le contenu des séances ou les calculs de durée.

[Colonnes multiplicateur (30) / cible (44) séparées ; « + 2 × » dans la colonne du multiplicateur ; multiplicateurs empilés (« 2 × 3 × 3 × ») ; séries variables « 1′39″ · 2′01″ · 2′01″ » ; « 2 séries à l'échec » — remplacés le 30/12/2026.]

Classe **B**. Source normative citée : D-730, sur `docs/programmes-paliers-reconciliation-20261210` (absente de cette branche) — complément de registre ci-dessous **préparé, non appliqué** :

> D-730, complément du 30/12/2026 (Hermann, recette du rendu) : colonne des objectifs en deux colonnes — objectif complet en un seul texte aligné à droite (largeur du plus large, 45 % de la zone de texte au plus, tronqué au-delà), puis le nom ; aucune largeur réservée. Un seul multiplicateur : les comptes qui se suivent sur une même ligne se multiplient (2 passages × 2 tours → « 4 × »). Séries variables en plage (« 3 × 10–15 rép. »), à l'échec « 2 × échec » ; incréments inchangés.

Interprétations techniques (règle 4 appliquée à toute la ligne) : premier mouvement d'un circuit avec ses propres séries → séries multipliées par les tours (3 tours × 2 séries → « 6 × 20″ ») ; mouvement suivant : « + 2 × 30″ » (séries par tour) ; une seule série à l'échec : « à l'échec » (inchangé) ; plage d'une seule valeur : la valeur (« 2 × 12 rép. ») ; unité commune écrite une fois (« 400–800 m ») ; séries variables dont une partie va à l'échec : plage chiffrée puis « · échec ». [Premier mouvement « 3 × 2 × » — remplacé le 30/12/2026.]

### Complément de Hermann (30/12/2026, recopié)

> "2 séries à l'échec" est trop long, écrire "2x à l'échec"

Mise en œuvre : « 2 × à l’échec » (signe « × » de la notation de l'app, comme « 2 × 12 rép. »). [« 2 × échec » — remplacé le 30/12/2026.]

### Complément de Hermann (30/12/2026, recopié) — tours sur une ligne à part

> Écrire maintenant systématiquement "N tours" sur une ligne à part.

Mise en œuvre : circuit compté en tours joué plus d'une fois → en-tête « 3 tours : », puis ses mouvements, « + » à partir du deuxième (le premier sans « + ») ; séries propres d'un mouvement avec sa cible (« 2 × 20″ », « + 2 × 30″ »), plus multipliées par les tours ; cycle joué plus d'une fois → en-tête « 2 tours : » (passages), puis ses éléments ; circuit suivant d'un cycle : « + 3 tours : » ; cycle d'un seul circuit en tours : une seule ligne « 4 tours : » (règle 4, total des tours) ; un tour ou un passage : pas d'en-tête. Formats non comptés en tours : inchangés. Nom accessible : en-têtes lus sans les deux-points. [« N × » sur le premier mouvement d'un circuit ou d'un cycle ; « 4 × » d'un circuit dans un cycle ; premier mouvement « 6 × 20″ » — remplacés le 30/12/2026.]

### Complément de Hermann (30/12/2026, recopié) — « + » sous les en-têtes de format

Question posée : « Je retire le « + » du premier mouvement sous les en-têtes AMRAP, EMOM, For time avec temps limite et Death by ? » — réponse de Hermann :

> Oui

Règle unique : un en-tête (« N tours : », « AMRAP 12′00″ : »…), puis les mouvements, « + » à partir du deuxième. [« tous les mouvements du circuit commencent par « + », y compris le premier » — remplacé le 30/12/2026.]

### Complément de Hermann (30/12/2026, recopié) — colonne des objectifs au plus près

> Il faut aligner garder les alignements mais aligner au maximum vers la gauche pour laisser le plus de place possible au nom, et pas trop d'espace entre les chiffres / unités et leur nom

Mise en œuvre (technique, D) : chaque objectif garde la largeur de son texte et est poussé au bord droit de la colonne, qui prend exactement la largeur du plus large (45 % au plus) ; écart de 6 avant le nom inchangé (Figma). Cause probable du rendu : un texte aligné à droite (`textAlign: "right"`) se mesure sur iOS à toute la largeur disponible, la colonne montait à 45 %. Non vérifié sur l'appareil.
