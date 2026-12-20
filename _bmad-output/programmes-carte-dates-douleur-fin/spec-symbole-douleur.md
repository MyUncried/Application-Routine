# Suivi de la douleur — symbole et emplacements (20/12/2026)

Source : `origin/docs/programmes-paliers-reconciliation-20261210` @ `cde2850c0` (registre ch. 07 « Suivi de la douleur » ; DSF-PROGRAMMES, complément du 20/12/2026). Figma : `icon/suivi-douleur` `15429:3470` et ses instances (lecture seule).

Décisions de Hermann citées (registre) : « Suivi de la douleur, un symbole quelque part serait sympa ? » ; « Oui » ; « il faut qu'il soit présent au moment où on active la douleur, dans le profil, puis dans le programme. Mets les traits plus fins, agrandis-le, et entoure-le dans un cercle transparent sans liseré ».

## Inventaire
- PRESERVE : ligne « Suivi de la douleur » avant « Thème de couleurs », mention dans la phrase de synthèse, consentement, date de fin et cadenas (livrés le 20/12, `d0355f654` à `17439482f`) ; alignements (interrupteurs à droite, dates de l'en-tête de groupe à droite) ; contenu des cartes, des en-têtes et de la section du profil.
- CHANGE : symbole partagé `PainTrackingSymbol` (icône `pain-tracking`, export Figma) aux quatre emplacements.
- FORBIDDEN : écran du programme (aucun symbole) ; nouvelle modale ; réécriture de composant ; date de fin.

## Mesures Figma (instances)
| Emplacement | Taille | Écart après le texte | VoiceOver |
|---|---|---|---|
| Profil › Confidentialité, titre de section | 22 | 10 | décoratif |
| Carte de création / modale des dates, ligne | 20 | 6 | décoratif |
| Liste des programmes, après le nom | 22 | 6 | « Suivi de la douleur activé » (ajouté au libellé de la carte) |
| Vue Routines, en-tête de groupe | 20 | 8 | « Suivi de la douleur activé » |

Liste des programmes : l'écart de l'instance Figma est mesuré contre la largeur du texte rendu (boîte de texte fixe de 300 dans la maquette) ; 6, comme la carte de création.

## Effet de bord signalé
`ProgramCard` est aussi la carte de « Rattacher un programme » : le symbole y apparaît également (même carte, même règle).

## Synchronisation
Classe A : règle déjà écrite au registre et dans DSF-PROGRAMMES (branche docs, `cde2850c0`). Aucun document modifié, aucun patch nécessaire.
