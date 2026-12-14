# Prompt Claude Code — Routines : séparation et couleurs des programmes, cartes en verre argenté (D-638, 14/12/2026)

À copier dans la session de développement. Valeurs exactes dans le DSF.

```
Mission : onglet Routines, rendre visibles la séparation des programmes et leur code couleur, et passer les cartes de routine en verre argenté neutre. Décision D-638 de Hermann (14/12/2026). Figma : écran « Calendrier — Journal — MVP » (déjà modifié, il fait foi pour la mise en page).

Lis d'abord la décision et le DSF (valeurs exactes de tous les effets) :
git fetch origin docs/planification-grille-creneaux
git show origin/docs/planification-grille-creneaux:"docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md" | grep -A 16 "D-638"
git show origin/docs/planification-grille-creneaux:docs/DSF-ROUTINES-PROGRAMMES-COULEURS-2026-12-14.md

À faire, rien d'autre :
1. En-tête de programme : bande pleine largeur d'écran, angles droits, 42 px de haut, sans liseré ; deux barres verticales de 6 px aux bords de l'écran (hauteur 42) de la teinte foncée du programme ; nom en petites capitales imitées (tout en majuscules, première lettre de chaque mot en 15, le reste en 12, Semi Bold, espacement +6 %) et dates à droite ; pas de pastille ronde. Couleur : couleur n° 1 du thème de couleurs du programme (PHASE_THEME_COLORS, D-694) en aplat pour la bande ; barres = même teinte, saturation max(sat, 60 %), luminosité 28 %. Réutiliser la source unique de couleur des thèmes ; ne pas inventer de palette.
2. « Sans programme » : même bande, en argent (dégradé vertical #EEF0F4 → #DADEE6, sans liseré), barres argent foncé (#96A0AA → #707989), même titre.
3. Cartes de routine (toutes), verre argenté neutre, pas de teinte par programme : cadre des dates, corps de la carte et jauge avec les dégradés, contours, reflets et ombres du DSF (sections 3). Contour à reflets miroir = celui des boutons flottants verre déjà développés : réutilise ce composant ou ce style ; à défaut, dégradé linéaire diagonal blanc avec les mêmes arrêts (95 / 15 / 85 / 15 / 95 %). Jauge : 6 px visibles.
4. Traits épais gauche et droit des cartes : teinte foncée du programme (argent foncé sans programme). Ils ne codent plus l'état sur cette liste.
5. Espacement : éléments empilés sans écart ; carte de 90 px avec 3 px de marge interne haut et bas (6 px visibles entre deux cadres) ; 28 px au-dessus de chaque bande (12 px pour la première) et 12 px sous la bande.
Ne rien changer d'autre : contenus, gestes, filtres, composant de ligne partagé avec l'Agenda (n'applique le style qu'à la liste des Routines, par une variante ou une prop). Pas de refonte, pas de nouvelle bibliothèque tierce pour les dégradés si l'app en a déjà une.

Avant de coder : liste PRESERVE / CHANGE / FORBIDDEN. Rapport de mission Markdown dans .github/orchestration/reports/, commit, puis chemin, hash, état Git, tests. Tests ciblés : couleur de la bande et des barres selon le thème (dont un thème pâle et Ardoise), « Sans programme » en argent, écarts. À vérifier sur iPhone par Hermann : lisibilité des reflets, bandes de plusieurs thèmes, titres longs.
```
