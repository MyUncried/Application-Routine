# Catalogue des séances — nouvelle carte (Figma)

- **Mission** : `CARTE-SEANCE-CATALOGUE-FIGMA`, conception Figma, 24/12/2026.
- **Départ** : branche `claude/zealous-feynman-kv9ge9`, commit `c11cd8764`.
- **Demande** : « Reprendre l'écran "P-Catalogue des séances — Liste par défaut" et l'adapter avec la nouvelle version de la carte. Il y a le cas avec 1 ou deux mouvements, et celui avec 3 mouvements ou plus. » (image fournie)
- **Traité** : la carte et cet écran. **Non traité** : application, autres écrans du catalogue des séances, zone de contexte.

## Réalisé dans Figma (`G6RY5Ebhgwb4AHIOYDwwvg`)

- Composant `15797:31248` « DSF / Cards / Séance — catalogue, photos », variantes 1, 2, 3 mouvements ou plus. 370 de large ; 172,5 de haut, ou 222,5 avec 3 mouvements ou plus.
- Écran `1992:9910` : cinq anciennes cartes remplacées par trois nouvelles (2, 5 et 1 mouvements) ; fond sous la barre de navigation prolongé.
- Ancien composant `5544:6426` inchangé : d'autres écrans l'utilisent. Version du fichier enregistrée avant et après.

## Écarts avec l'image

- Couleurs, police, bouton flottant et barre de navigation de KODJO ; durées écrites comme dans l'application (12’).
- Photos prises dans le fichier Figma ; noms d'exemple adaptés à ces photos.
- Recherche et étiquettes de l'image : d'abord non reprises, puis ajoutées à la demande (voir complément).

## Constats pour le développement

- **Matériel** : absent du modèle `Movement` ; présent seulement dans le fichier du catalogue importé (`MovementCatalogueFile.equipment`). À arbitrer.
- La nouvelle carte remplacerait D-601 et D-602 (carte de 72, mosaïque, zones retirées) : chapitres 07 et 13 à mettre à jour au développement. Aucune documentation normative modifiée ici.
- États à dessiner ou à confirmer : séance sans photo, incomplète, à vérifier, archivée, en sélection.

## Preuves et tests

Captures Figma du composant et de l'écran relues. Aucun test applicable : aucun fichier de l'application modifié. Rien à vérifier sur iPhone à ce stade.

## État Git

Fichier modifié : ce rapport. Commit : celui qui le contient. Branche poussée, arbre propre après le push, aucune fusion.

## Complément du 24/12/2026

- Demande : « mettre le bouton démarrer en bas plutôt qu'en haut ». Bouton placé en bas à droite, sur la ligne de la durée, dans les trois variantes ; écran `1992:9910` réajusté. Écart avec l'image fournie, où il est en haut.
- Emplois de l'ancienne carte, vérifiés : 8 écrans du prototype. Repliée : `4168:11149`, `1992:10014`, `1992:10628`, `1992:10518`, `4592:6217`, `1992:10937`, `4593:6285` ; Sélection : `7599:14197` (planification). Aucun modifié.
- Demande : « utiliser le bouton de l'écran "Catalogue des séances — Liste condensée — actions glissées — Dos et mobilité" ». Bouton bleu plein remplacé dans les trois variantes par une copie de « Bouton — Démarrer (icône) » (`13168:28151`, 28 × 28), celui de l'ancienne carte.
- Demande : « mettre aussi les filtre en deuxième ligne, la recherche en premier avec les boutons d'action ». Écran `1992:9910` : ligne 1, recherche arrondie, Filtre et Tri ; ligne 2, « Toutes (5) », « 1-2 mouv. », « 3+ mouv. », « Tabata », « For time », « AMRAP » en défilement horizontal. Champ et étiquettes repris de l'écran Mouvements (`10266:20575`). « Un exercice N · Plusieurs N » retiré de cet écran ; « AMRAP » ajouté pour montrer la suite de la ligne. Règles de cumul des étiquettes à arbitrer avant développement.
