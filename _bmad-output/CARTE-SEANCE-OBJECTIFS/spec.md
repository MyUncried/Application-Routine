# Carte de séance du catalogue — objectifs à gauche (30/12/2026)

[Présentation « objectifs à gauche » décrite dans les sections suivantes, jusqu'à « colonne des objectifs au plus près » : remplacée le 30/12/2026 par le carrousel structuré — voir la dernière section « Nouvelle présentation — carrousel structuré ». Texte d'origine conservé.]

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

## Nouvelle présentation — carrousel structuré (Hermann, 30/12/2026, recopiée textuellement)

> Carte de séance du catalogue — nouvelle présentation (Hermann, 30/12/2026). Remplace le prompt précédent sur la colonne des objectifs (deux colonnes, alignement à droite) : ne pas le poursuivre. Classe B, règle : registre D-730 (branche docs/programmes-paliers-reconciliation-20261210), Figma « Catalogue des séances — Carrousel structuré (proposition) ».
>
> Carte, de haut en bas :
> 1. Ligne 1 : titre (2 lignes au plus puis « … ») ; pastille de spécialité alignée à droite, sur la première ligne du titre.
> 2. Ligne 2, gris 12, 2 pt sous le titre : « <format> · N mouvements · Équipements : <liste> » (« Sans équipement » si aucun). Plusieurs formats : les deux premiers puis « +N ». Plus de pastille de format.
> 3. Cadre arrondi 12 pt, fond #ECEEF2, à 8 pt des bords de la carte ; marges intérieures 8 pt (haut, gauche, bas, entre carrousel et bouton), sans marge à droite. Il contient :
>    a) Le carrousel horizontal, une vignette par mouvement dans l'ordre de la séance : photo 96 pt ; nom sur 2 lignes au plus (texte entre parenthèses retiré) ; objectif propre du mouvement en gris (« 45″ », « 2 × 30″ », « 2 × 15 rép. » ; séries variables en plage « 3 × 10–15 rép. », « 3 × 1′39″–2′01″ » ; « 2 × échec » ; incréments conservés). Première photo alignée sur le titre. Le carrousel va jusqu'au bord droit du cadre, où la dernière photo visible disparaît dans un fondu (32 pt, vers #ECEEF2).
>    b) Au-dessus des vignettes, la structure : trait fin gris avec étiquette (fond #ECEEF2) couvrant les vignettes du bloc — circuit « 2 tours » ; format « AMRAP 12′ », « EMOM 10′ », « Tabata · 8 tours » ; cycle « 2 passages » sur un niveau au-dessus. Mouvement libre : aucun trait. Le nombre de tours n'est jamais répété dans l'objectif. Sans bloc : aucune hauteur réservée.
>    c) Le bouton de démarrage, à la largeur de son contenu, centré : triangle lecture bleu sans cercle (taille de l'horloge), « Démarrer la séance », « · », horloge, durée. Même action que le bouton actuel.
>
> Supprimés : notation « N tours de : » et « N × / + », colonne d'objectifs à gauche des photos, ligne « Équipements » sous les photos, pastille de format, cercle autour du symbole lecture.
>
> PRESERVE : données et calculs (durée, équipements, formats), tri, filtres, recherche, appui sur la carte.
> FORBIDDEN : modale, nouvelle donnée.
>
> Recette iPhone : une séance libre, une séance en circuit, une séance cycle + circuit + format (traits et étiquettes corrects), une séance sans équipement. Pas de test de migration, pas de contrôle du rendu.

[Objectifs à gauche (« N tours : », « + », « N × », en-têtes de format), étiquettes de format à droite du nom, carrousel de photos 64 dans une colonne de 148, « Équipements : … » sous les photos, pastille de spécialité en bas à gauche, bouton rond Démarrer avec capsule de durée, « 2 × à l’échec » — remplacés le 30/12/2026.]

Classe **B**. Source normative citée : D-730, sur `docs/programmes-paliers-reconciliation-20261210` (absente de cette branche) — complément de registre **préparé, non appliqué** :

> D-730, complément du 30/12/2026 (Hermann) — carte de séance du catalogue, carrousel structuré : titre (deux lignes) et pastille de spécialité à droite ; ligne 2 « <format> · N mouvements · Équipements : <liste> » (« Sans équipement ») ; cadre #ECEEF2 contenant un carrousel d'une vignette par mouvement dans l'ordre de la séance (photo 96, nom deux lignes sans parenthèses, objectif propre « 2 × 15 rép. », plages, « 2 × échec »), surmonté de traits de structure étiquetés (circuit « N tours », format « AMRAP 12′ » / « Tabata · 8 tours », cycle « N passages » un niveau au-dessus ; mouvement libre sans trait ; nombre de tours jamais répété dans l'objectif), et le bouton « ▶ Démarrer la séance · ⏱ durée ». Remplace la colonne des objectifs (« N tours : », « + », « N × ») du même jour.

Interprétations (à confirmer si besoin) :
- Durées des étiquettes dans la notation de l'app « M′SS″ » (Hermann, 08/11/2026 : « Partout veut bien dire partout ») : « AMRAP 12′00″ », « EMOM 10′00″ », « For time ≤ 20′00″ » (Hermann écrit « AMRAP 12′ »).
- Niveaux : un bloc qui en contient d'autres est au-dessus d'eux ; les blocs les plus intérieurs (circuits, formats) sont tous sur le niveau du bas, y compris hors d'un cycle (Figma : « AMRAP 12′ » au niveau de « 2 tours »). Cycle sans circuit : niveau du bas.
- Pas de trait pour un circuit d'un tour sans format ni pour un cycle d'un passage (règle des en-têtes précédente) ; circuit d'un format compté en tours joué une fois : nom du format seul (« Tabata »).
- N mouvements = nombre de vignettes (un mouvement repris dans deux blocs compte deux fois, comme ses deux vignettes) ; formats séparés par « , ».
- Vignette sans photo ou photo illisible : illustration de son format, sinon Libre (une vignette doit rester pour que les traits couvrent les bons mouvements) ; séance sans mouvement : illustration Libre seule.
- Mouvement au format non compté en tours hors d'un circuit (AMRAP sur l'exercice) : trait sur sa seule vignette.
- Séance archivée : horloge et durée seules, sans Démarrer (inchangé). Bouton sans action : présent, atténué, annoncé indisponible (inchangé).
- Écarts Figma retenus du texte : nom sur deux lignes (Figma : une) ; fond de carte blanc inchangé (Figma : gris clair) ; pastille de spécialité à la largeur de son texte (Figma : 138 fixe).

### Réponses de Hermann (30/12/2026, après livraison du carrousel)

Questions : « Sur les étiquettes, préfères-tu « AMRAP 12′ » comme dans ton texte, ou « AMRAP 12′00″ » […] ? » — « Un circuit d'un seul tour doit-il quand même avoir son trait « 1 tour » ? »

> « - la deuxième
> - non »

- Étiquettes de format : minutes rondes sans secondes (« AMRAP 12′ », « EMOM 10′ », « For time ≤ 20′ ») ; une durée non ronde garde ses secondes (« AMRAP 12′30″ »). Classe B (complément D-730 préparé, non appliqué).
- Circuit d'un tour, cycle d'un passage : aucun trait (confirmé, inchangé).

### Écart de recette (Hermann, 31/12/2026)

> « L'affichage ne correspond pas exactement à la séance »

Séance « HIIT » : EMOM de 6 tours (intervalle 1′00″, Bhujangasana, Bitilasana), puis HIIT de 6 séries 40″ / 20″ (Deadlift, Bhujangasana). La carte montrait « EMOM 1′ » sans le nombre de tours, un trait « EMOM » sur chaque mouvement de l'EMOM, « 6 × 12″ » / « 6 × 12 rép. » (tours répétés dans l'objectif) et « HIIT · 6 tours » là où la Composition dit « 6 séries ».

Correction (classe A : rejoint « Le nombre de tours n'est jamais répété dans l'objectif », « Mouvement au format non compté en tours hors d'un circuit » et la Composition) :
- étiquette d'un format = nom (et durée pour AMRAP, EMOM, Death by, For time avec temps limite) puis le compte de la pastille de la carte de format de la Composition : « EMOM 1′ · 6 tours », « HIIT · 6 séries », « Tabata · 8 séries », « For time ≤ 20′ · 3 tours » ; AMRAP et Death by sans compte ; circuit ordinaire « N tours » inchangé ;
- aucun trait propre aux mouvements d'un circuit (le trait du format couvre ses mouvements) ;
- dans un format, séries d'un mouvement égales au compte de l'étiquette omises (« 12″ ») ; dans un circuit ordinaire, les séries propres restent (« 3 tours », « 3 × 12 rép. »).
- [Exemple « Tabata · 8 tours » du texte du 30/12 : la Composition écrit « séries » pour Tabata, 30/30, HIIT ; la carte suit la Composition.]

### Ligne 2 et étiquettes (Hermann, 31/12/2026)

> « Texte sous le nom :
> - Retirer la mention du format ou du format livre
> - retirer les doublons dans les équipements
> - ne pas indiquer "Aucun" lorsque la séance a des exercices qui utilisent des équipements.
>
> Carrousel : écrire le nom du format en noir pour le faire ressortir »
>
> « Carrousel : écrire le nom du format en gras »
>
> « Retirer le nombre de mouvements sous le nom. »

Classe B :
- ligne 2 = « Équipements : <liste> », ou « Sans équipement » ; [« <format> · N mouvements · Équipements : <liste> », deux formats puis « +N », « Format libre » (30/12/2026) — remplacé le 31/12/2026] ;
- équipements : noms tels qu'écrits, un seul par emplacement de matériel (« Barre » et « Barre, disques » : le premier rencontré ; un texte importé couvrant un seul emplacement reste entier) ; texte sans emplacement une fois, casse ignorée ; « Aucun » / « Poids du corps » jamais écrit (seul : « Sans équipement ») ;
- étiquettes du carrousel : nom du format en noir et en gras, durée et compte en gris.
- Interprétation : « Aucun » seul → « Sans équipement » (même sens ; la règle du 30/12 écrit « Sans équipement » si aucun).

### Pastille et marge du haut (Hermann, 31/12/2026)

> « Ne change pas la hauteur des cartes et aligne le texte de la spécialité verticalement avec le nom de la séances, à à droite avec le cadre gris du carrousel »
>
> « Abaisse légèrement la hauteur du cadre de la séance pour que la marge en haut avec la pastille soit égale à la marge à droite et en bas entre les cadres »

Classe B (présentation) : pastille centrée sur la première ligne du titre, bord droit sur celui du cadre gris, sans changer la largeur du titre ; marge du haut de la carte ramenée pour que la pastille soit à 8 du haut, comme le cadre à 8 du bord droit et du bas (carte plus basse de 2). [Marge du haut 12 (D-723) — remplacée le 31/12/2026.]

### Séance à un seul mouvement (Hermann, 31/12/2026)

> « Carte de séance du catalogue — cas d'une séance à un seul mouvement (Hermann, 31/12/2026). Classe B, règle : registre D-730, Figma « Catalogue des séances — Carrousel structuré (proposition) », carte « Air squat New ».
>
> Quand la séance ne contient qu'un seul mouvement, pas de carrousel. Dans le cadre (mêmes fond, arrondi et marges) :
> - à gauche, la photo (96 pt, comme les vignettes) ;
> - à droite, un bloc centré verticalement sur la photo, contenant :
>   1. le format ou le circuit en petite étiquette grise (« Death by », « AMRAP 12′ »), à la place du trait au-dessus des vignettes ;
>   2. le nom du mouvement, 14 Medium (texte entre parenthèses retiré) ;
>   3. l'objectif, en gris (même notation que les vignettes) ;
>   4. le bouton de démarrage actuel, centré horizontalement sur la zone comprise entre la photo et le bord droit du cadre.
> - Plus de bouton sur une ligne à part sous le carrousel dans ce cas.
>
> À partir de deux mouvements : carrousel inchangé.
>
> PRESERVE : tout le reste de la carte tel que développé. »

Classe B. Interprétations : étiquette au style des étiquettes de blocs (nom du format en noir et gras, règle du 31/12 sur les noms de format, reste en gris) ; plusieurs blocs (cycle + circuit) : une étiquette par ligne, l'extérieur en premier ; écart de 12 entre la photo et le bloc. Séance sans mouvement : inchangée (illustration Libre seule, bouton dessous). Complément D-730 (registre, branche docs) : préparé, non appliqué.

> « Cas de la séance a un exercice : il faut préserver la large entre la pastille démarrer et le bord du cadre » (31/12/2026) — retrait de 8 à droite du bloc, comme le bouton des cartes à plusieurs mouvements.

> « Formats : écrire les durées/intervalles 1'00" plutôt que 1' » (Hermann, 31/12/2026) — étiquettes de format en notation de l'app (« AMRAP 12′00″ », « EMOM 1′00″ · 6 tours »). [« AMRAP 12′ » (réponse « la deuxième », 30/12/2026) — remplacé le 31/12/2026.] Classe B.

> « La marge à droite du bouton est encore un peu plus petite je crois » (31/12/2026) — retrait de droite porté à 12, comme l'écart entre la photo et le bloc.

### Couleur du nom de format (Hermann, 31/12/2026)

> « Carte de séance du catalogue — couleur du nom de format (Hermann, 31/12/2026). Classe B, règle : registre D-730.
>
> Dans les étiquettes de structure au-dessus des vignettes (« Tabata · 2 séries », « AMRAP », « Death by ») et dans l'étiquette d'une séance à un seul mouvement : le NOM DU FORMAT seul s'écrit en Semi Bold dans la couleur du format, catalogueFormatColor(format) (src/features/sessions/catalogueFormatColors.ts).
> - Contraste minimal 4,5:1 sur le fond du cadre #ECEEF2 : si la couleur est en dessous, la foncer avec darkenedColor par pas de 0,02 jusqu'à l'atteindre (calcul en fonction pure, testée). Résultats attendus : Tabata #D12323, EMOM #256FAA, HIIT #5F712E ; les autres formats inchangés.
> - Restent en gris : la suite de l'étiquette (« · 2 séries »), « N tours », « N passages » et le trait.
>
> PRESERVE : tout le reste de la carte, et les couleurs des formats ailleurs (menu Format, libellés sur photos). »

Classe B. [Nom du format en noir et en gras (31/12/2026) — remplacé.] Constat : AMRAP garde sa couleur de catalogue #37406D (bleu nuit), proche du noir à l'œil (« J'ai l'impression que tous les formats ont une couleur sauf AMRAP ») — question posée à Hermann. Complément D-730 : préparé, non appliqué.

> « Une couleur plus vive uniquement pour le catalogue. » (31/12/2026) — AMRAP : base indigo #5B6CF0 foncée par la règle 4,5:1 (#505FD3), étiquettes de la carte seulement ; menu Format et libellés sur photos inchangés (#37406D). Choix de teinte : à confirmer à l'œil par Hermann.
