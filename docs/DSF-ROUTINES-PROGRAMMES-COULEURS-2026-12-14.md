# DSF — Routines : séparation et code couleur des programmes, cartes en verre argenté

Date : 14/12/2026 — décision D-638 (registre, ch07 ; numéro provisoire, renuméroté à la fusion). Écran Figma : « Calendrier — Journal — MVP » (onglet Routines). Ce document donne les valeurs exactes pour reproduire les effets ; le rendu n'a pas été vérifié visuellement dans Figma (captures non exportables), il l'est sur iPhone.

## 1. Structure de la liste (colonne de contenu : 16 px de marge d'écran, largeur 370, écran 402)

Éléments empilés sans écart entre eux (écart de 0) : en-têtes de programme et cartes de routine. Une carte fait 90 px de haut et porte **3 px de marge interne en haut et en bas** (le cadre des dates fait 84 px) : l'écart visible entre deux cartes est donc de 6 px.

| Élément | Hauteur | Détail |
|---|---|---|
| En-tête du premier programme | 66 | 12 au-dessus, bande 42, 12 au-dessous |
| En-tête des programmes suivants et de « Sans programme » | 82 | 28 au-dessus, bande 42, 12 au-dessous |
| Carte de routine | 90 | marge interne 3 haut et bas |

## 2. Bande de programme

- Pleine largeur d'écran (402 px, de bord à bord), **angles droits**, 42 px de haut, sans liseré, texte centré verticalement.
- Deux **barres verticales de 6 px** aux bords gauche et droit de la bande, hauteur 42 px (même position que les traits épais des cartes), de la teinte la plus foncée du programme.
- Contenu : nom du programme à gauche (alignement de la colonne de contenu, 16 px), dates à droite (gris #595E66, marge droite de 10 px dans la colonne), **pas de pastille ronde**.
- Nom en petites capitales **imitées** (la police Inter n'a pas la fonction) : tout le texte en majuscules, Inter Semi Bold, couleur #141414, **première lettre de chaque mot en taille 15, les autres lettres en taille 12**, espacement des lettres +6 %.
- **Couleur du programme (décision de Hermann du 14/12/2026)** : issue du thème de couleurs du programme (D-694 : 9 thèmes de 6 couleurs ordonnées, `PHASE_THEME_COLORS`). Bande = **couleur n° 1 du thème, en aplat**. Barres = même teinte, saturation max(saturation de la couleur, 60 %), luminosité 28 %. Aucune teinte propre aux programmes n'est inventée. Même règle pour les thèmes multicolores (Doux, Nature, Océan) : couleur n° 1 du thème, quelle que soit la phase affichée ou active ; la couleur du programme ne change donc pas quand les phases sont réordonnées. Exemples dessinés : « Préparation trail » (thème Océan) bande #D3E6F5, barres #1A4D74 ; « Rééducation genou » (thème Nature) bande #D3E2CC, barres #38721D.
- **« Sans programme »** : même bande en argent, dégradé vertical #EEF0F4 (haut) → #DADEE6 (bas), sans liseré, barres en argent foncé (voir 4), même titre.

## 3. Cartes de routine : verre argenté neutre (toutes les routines)

Aucune teinte par programme (pas de patchwork). Trois pièces, du fond vers le dessus : corps de la carte (bande de prolongement, 332 × 84), cadre des dates (80 × 84, à gauche), jauge. Les dégradés « diagonale » vont du coin haut-gauche au coin bas-droit ; « vertical » de haut en bas.

**Cadre des dates (80 × 84, bord haut-droit arrondi de 10 px comme l'existant)**
- Fond : dégradé linéaire diagonale : 0 % blanc à 98 % d'opacité ; 55 % #ECEEF2 à 95 % ; 100 % #D4D8E0 à 95 %.
- Contour : 1,2 px, à l'intérieur, **dégradé angulaire blanc** (même contour que les boutons flottants verre de l'app) : arrêts 0 % blanc 95 %, 25 % blanc 15 %, 50 % blanc 85 %, 75 % blanc 15 %, 100 % blanc 95 % ; orientation 45° (matrice [[0,7071 ; 0,7071 ; −0,2071] ; [−0,7071 ; 0,7071 ; 0,5]]). C'est ce qui donne les reflets clairs de type miroir sur les bords.
- Reflet de bord haut : ombre intérieure blanche à 95 %, décalage (0 ; 1), flou 0.
- Ombre portée légère : #141929 à 10 %, décalage (0 ; 2), flou 8.

**Corps de la carte (prolongement, 332 × 84)**
- Fond : dégradé linéaire horizontal : blanc à 70 % (gauche) → #E2E5EB à 55 % (droite).
- Contour : le même dégradé angulaire, 1 px à l'intérieur.
- Reflet de bord haut : ombre intérieure blanche à 90 %, décalage (0 ; 1), flou 0.

**Jauge (largeur 54, épaisseur visible 6 px, extrémités arrondies de 3 px)**
- Fond : dégradé vertical #CED3DC → #E2E5EB ; ombre intérieure #1A1F2E à 18 %, décalage (0 ; 1), flou 1.
- Partie faite : dégradé vertical 0 % #B0B7C4, 50 % #8B93A2, 100 % #707989 ; reflet : ombre intérieure blanche à 90 %, décalage (0 ; 1), flou 0.
- Épaisseur : 4 px de corps + contour extérieur de 1 px de même dégradé = 6 px visibles.

## 4. Traits épais gauche et droit des cartes

6 px, aux bords d'écran, sur la hauteur du cadre des dates. Couleur = teinte foncée du programme (même valeur que les barres de la bande). Routines sans programme : argent foncé, dégradé vertical #96A0AA (haut) → #707989 (bas). Ces traits ne codent plus l'état (sur cette liste, toutes les routines sont « prévues »).

## 5. Ce qui ne change pas

Contenus, textes, chevrons, ordre des routines, filtres, gestes ; composant de ligne partagé avec l'Agenda : non modifié ici.

## 6. Points à valider

- Rendu des reflets sur iPhone (contour blanc sur fond argenté clair : discret) ; si trop discret, foncer légèrement l'argent du fond.
- En React Native, le contour en dégradé angulaire n'existe pas : réutiliser le contour des boutons flottants verre déjà développés ; à défaut, dégradé linéaire diagonal avec les mêmes arrêts.
