# Figma — fiche Mouvement : haut de l'écran et jointure avec le titre

- **Mission** : revoir le haut de la consultation selon l'image de Hermann du 23/12/2026. Demande verbatim : `_bmad-output/fiche-mouvement-presentation/spec.md`.
- **Branche et commit de départ** : `claude/zealous-feynman-kv9ge9`, `7f68b7955`.
- **Périmètre demandé et traité** : Figma (`G6RY5Ebhgwb4AHIOYDwwvg`, « Prototype MVP ») et consignation des décisions ; aucun code.

## Modifications Figma

- `15763:28943` (vue haute) : barre de titre retirée, photo 402 × 329 sur toute la largeur, boutons ronds posés dessus ; panneau arrondi recouvrant la photo de 20 ; « Départ • Position » retirée, Niveau en bas à gauche ; nom en 26 ; repères sur une ligne à défilement horizontal, une étiquette par zone ; consigne réduite au symbole et au texte.
- `15763:29145` (vue basse) : même contenu, barre « Mouvement » conservée.
- `15767:29149` (nouveau) : état sans consigne de sécurité, sans cadre.

Correction des niveaux, même jour (Hermann : « pour les niveau, on a des numéros 1, 2, 3... et pas de libellé ») :
- consultation (trois écrans) : « Niveau 2 » avec l'icône de niveau KODJO, et « 2 » dans Classification ;
- création et modales (`15763:29252`, `15763:29427`, `15763:29504`, `15763:29673`) : sélecteur Déb. / Inter. / Avancé / Tous retiré, car le rang est calculé dans la famille et non saisi. Classe A : règle existante (`levelMenu`, « Niveau {rank} »).

Phases à la création, même jour (Hermann : « juste la zone de création quand il n'y a rien ») :
- `15763:29427`, `15763:29504`, `15763:29673` : carte des phases remplacée par une ligne « + Ajouter » sous la description ; cadre du média réduit de 180 à 172 ; tout le formulaire tient sans défiler ;
- `15763:29252` (vue haute de création, proposition) supprimé : devenu identique à `15763:29427` ; cadres suivants décalés d'un cran à gauche ;
- consultation : carte des phases inchangée. Elle avait été retirée par erreur de `15767:29149` pendant ce travail, puis remise.

Description à la création, même jour (Hermann : « Même + Ajouter pour la description il me semble. Appuyer dessus active la liste ou le tableau en dessous ») :
- `15763:29427`, `15763:29504`, `15763:29673` : « + Ajouter » à la place du chevron ;
- `15771:29058` (nouveau) : description et phases activées, avec les lignes de saisie existantes (copies de l'écran `10415:21706`). La durée d'une phase apparaît, comme aujourd'hui, une fois la phase nommée ; elle n'est pas dessinée.

En-tête de création, même jour (Hermann : « il n'y a pas de bouton enregistrer en haut à droite, uniquement le livre pour l'affichage de classification si besoin ») : « Enregistrer » retiré de `15763:29427`, `15763:29504`, `15763:29673` et `15771:29058` ; titre toujours centré ; emplacement réservé au livre, vide sur une création sans classification.

## Constats et écarts à l'image

- Photo moins haute que sur l'image (329 au lieu d'environ 380) : les illustrations KODJO (1206 × 987) ont exactement ce format ; plus haut, les pieds et les mains seraient coupés.
- Une seule icône de zone corporelle existe dans KODJO : elle sert pour toutes les zones, l'image en montrait une par zone. [Remplacé le 23/12/2026, Hermann : « avoir une silhouette pour chaque zone corporelle est redondant » — silhouettes retirées des trois écrans de consultation, texte seul.]
- La taille 26 du nom n'a pas de style de texte dans le design system.
- Écrans de création et modales inchangés, sauf le retrait du sélecteur de niveau.

## Contrôle code / documentation

Classe B : décisions explicites de présentation, consignées dans la spec du lot. Le DSF des mouvements sera mis à jour avec le développement. Les points À CLARIFIER restent ouverts.

## Preuves, tests, limites

Captures Figma relues après correction ; pas de validation visuelle à la place de Hermann. Aucun test applicable. Vérification sur appareil réel : au développement (défilement horizontal, lisibilité des boutons sur une photo claire ou sombre).

## Fichiers et état Git

Ce rapport et la spec du lot. Commit final : celui qui contient ce rapport. Arbre propre après envoi.
