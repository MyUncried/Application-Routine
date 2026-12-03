# DSF — Carte d'exercice de Composition à deux lignes (29/11/2026, D-617)

Décision de Hermann du 29/11/2026 (classe B), remplaçant la carte à trois lignes de D-511 dans la Composition. Composant Figma `DSF / Cards / Exercice — Composition` (`11810:2159`), variantes Hors circuit `11810:2102` et Dans un circuit `11810:2132`. Comparaison conservée dans le board « Essai — Carte d'exercice (deux lignes) » (`13453:27743`, colonne « Essai B »).

## Contenu

| Zone | Contenu |
|---|---|
| Ligne 1, à gauche | Nom de l'exercice, Inter SemiBold 15, tronqué par « … » |
| Ligne 1, à droite | « Buy-in » / « Buy-out » (Inter Regular 12, gris clair), seulement si l'exercice a ce rôle |
| Ligne 2, à gauche | « N × prescription » (N = nombre de séries ; « 3 × 12 rép. », « 2 × 45’’ », « 3 × 10 · 12 · 14 rép. »), Inter Regular 13, gris foncé `#3F434F`, sans gras ; puis, à 6 pt, l'indicateur de changement de côté si le changement de côté est « Avec » |
| Ligne 2, à droite | Durée de récupération (Inter Regular 12, gris clair) suivie du sablier 13 × 13, dont le bas est sur la ligne de base du texte ; seulement si la récupération existe |

Le niveau, la catégorie et les zones corporelles ne sont plus affichés sur la carte ; les propriétés Figma correspondantes (Niveau, Catégorie, Zones, Afficher le niveau) sont supprimées du composant.

## Géométrie

Carte 362 × 56 (au lieu de 72) ; photo 48 × 48 à x4/y4 (au lieu de 64) ; pictogramme de nature 24 × 24 centré (x12/y12) ; texte dès x60 ; ligne 1 à y8 (hauteur 20, largeur 290) ; ligne 2 à y32 (hauteur 16) ; bloc récupération 52 × 16 aligné à droite (bord droit x350). Rayon, liseré (0,75 pt hors circuit, 0,5 pt dans un Circuit ou un Cycle) et fond inchangés.

## Inchangé

Règles de la prescription : nombre de séries et cible seulement ; pour un exercice à incrément, départ et incrément avec leur unité ; jamais d'estimation « ≈ » ou « ≥ » ; formats de durée `S″` / `M′SS″` / `Hh MM′` (D-511, demande du 08/11/2026). Pictogramme noir hors circuit, gris dans un Circuit. Gestes, appui, accessibilité, options glissées.

## Rail, repères et fonds dans la Composition

L'axe du rail passe par le centre de la photo (48 pt), soit x = 24 dans la séquence (au lieu de 32 avec la photo de 64) : rail de 2 pt à x = 23, repères (Compte à rebours, Circuit, Fin, anneau du Cycle) et point d'intersection des Points d'arrêt centrés sur cet axe. Chaque segment relie le bas d'un repère ou d'une photo au haut du suivant (le rail passe derrière un repère de Circuit replié placé entre deux autres). L'aplat d'un Circuit ou d'un Cycle épouse le cadre de son étape ; chaque Point d'arrêt est centré dans son espace. Ces positions sont recalées sur les 128 écrans de Composition du Prototype MVP ; le développement les calcule depuis la mise en page réelle (D-435) et ne reprend aucune valeur de Figma.

## En-tête de Circuit et de Cycle (29/11/2026)

Le chevron de repli du Circuit est à gauche de son nom (chevron puis nom, 8 pt d'écart, le chevron aligné sur le début des libellés « Compte à rebours » et « Fin de séance »). La durée du Circuit ou du Cycle (« ≥ 19’ ») s'aligne à droite sur le texte de la valeur du compte à rebours (« 10’’ »), c'est-à-dire à 10 pt du bord droit de la séquence, comme les valeurs en pastille. Appliqué aux écrans de Composition du Prototype MVP ; les deux écrans où l'en-tête est décalé par un glissé (`11515:21221`, `11551:21479`) gardent leur décalage.

Ligne du Cycle : le repère du Cycle (rond de 10 pt dans un anneau de 16 pt) est centré sur l'axe du rail (x = 24, même axe que les repères de Circuit) ; « Cycle » commence à la même abscisse que « Compte à rebours » et « Fin de séance » (x = 45, sans chevron, le Cycle n'étant pas repliable) ; « N répétitions » est aligné à gauche sur « N tours » des Circuits (x = 148) [remplacé le 02/12/2026 : « N passage(s) » et « N tours » sont alignés à gauche sur le chiffre, x = 207 à la référence 402 ; durées en gris ton sur ton ; repos entre les tours en ligne de fin de Circuit — voir [DSF En-têtes de Circuit et de Cycle](DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md), D-638 à D-640] ; la durée du Cycle est alignée à droite comme celle des Circuits. Écran de référence : Composition séance — Cycle (`10744:20108`).
