# DSF — Carte d'exercice de Composition à deux lignes (29/11/2026, D-582)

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

## Points de vigilance Figma

Les écrans de Composition qui contiennent des éléments de position fixe (rail vertical, aplat du Circuit, pastille « Point d'arrêt ») n'ont pas tous été recalés sur la nouvelle hauteur de 56 : par exemple `8328:28605` montre l'aplat du Circuit plus haut que ses cartes et le rail traversant la carte « Étirement du quadriceps ». Le développement calcule le rail et l'aplat depuis la mise en page réelle (D-435) : ne pas les reprendre de ces écrans.
