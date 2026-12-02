# Mission 2026-12-01_FORMAT-ENTREE-SORTIE-DOC

## Identifiant et objectif
Documenter l'entrée dans un format et la sortie d'un format selon le modèle « Format = conteneur » (D-618), sur validation de Hermann du 01/12/2026 23:23 : « 1. On peut rester sur le principe actuel et ne pas identifier les valeurs reprises. 2. Oui [supprimer la confirmation du §13]. 3. Il faut le mettre à jour. »

## Branche et commit de départ
`docs/format-objet-unique`, départ `3dca0279`.

## Périmètre demandé / traité
Mise à jour documentaire de §6 et §13 du document des formats et de leurs dépendants. Aucun fichier applicatif.

## Constats
- §6 (entrée) : déjà conforme sur le fond (paramètres compatibles repris, autres à compléter, sans confirmation).
- §13 (sortie) : proposait « Conserver le format » / « Adopter un format libre » ; contraire à D-618 (plus d'exercice autonome portant un format).
- Statuts rouge « Paramètres à compléter » et orange « à vérifier », trait sur champ non renseigné : déjà documentés (ch07 D-448, constats e et cr4, t-coche-direct).

## Modifications réalisées (classe B)
Annotations datées (texte d'origine conservé, vérifié par script) : Formats §6 (intro et point 2), §13, table des composants ; ch08 (ligne Entrée/Sortie), ch10, ch13 (dialogue AMRAP), DSF Formats de séance, ch07 (note ligne 15) ; nouvelle décision D-622 au registre.

## Hypothèses non démontrées / hors périmètre
- Comportement du code actuel (dialogue de sortie, statuts) non vérifié ni modifié.
- Circuits d'exercices EMOM « À la suite » / « En alternance » : validation en attente (§0.4), non modifiés.
- Maquette Figma `11410:20123` du dialogue de sortie : non modifiée.
- Plafond de temps du For time, intervalle de l'EMOM par mouvement et par tour : non validés, non documentés ici.

## Tests
Aucun test applicable (documentation). Vérification : chaque ligne d'origine reste présente dans les fichiers modifiés.

## À vérifier sur appareil réel
Sans objet pour cette mission documentaire ; le développement du dialogue de sortie reste à faire.

## Fichiers modifiés
Formats d'entraînement ; ch07, ch08, ch10, ch13 ; DSF Formats de séance ; ce rapport.
