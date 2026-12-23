# Figma — catalogue des mouvements : nouvelle présentation

- **Mission** : FIGMA-CATALOGUE-MOUVEMENTS-PRESENTATION. Adapter trois écrans à l'image de Hermann du 23/12/2026. Demandes verbatim et interprétations : `_bmad-output/catalogue-mouvements-presentation/spec.md`.
- **Branche et commit de départ** : `claude/zealous-feynman-kv9ge9`, `94e129772`.
- **Périmètre demandé et traité** : les trois écrans, dans Figma. Aucun code applicatif modifié.

## Modifications Figma

- `10266:20575` (Piles), `10471:23291` (Pile déployée) : nouvelle zone de recherche, ligne des catégories, cartes compactes.
- `12530:27177` : grille à deux colonnes ; écran renommé « Mouvement — Catalogue — Grille — 2 colonnes ».
- Design system, section « Mouvement » : deux composants, `15780:31050` (liste compacte) et `15780:31060` (grille). L'ancienne carte, utilisée par d'autres écrans, est inchangée.
- Version enregistrée avant modification dans l'historique Figma : « Avant la nouvelle présentation du catalogue des mouvements ».

## Constats

- Contenu d'exemple changé pour correspondre aux photos : 9 mouvements dont deux familles ; « Fentes avant » remplacé par « Étirement quadriceps » ; Pompes, Planche et Burpees remplacés par Balasana et Bhujangasana.
- Photos d'exemple extraites de l'image fournie, donc peu nettes, et photos déjà présentes dans le fichier. L'étiquette incrustée à droite a été effacée par retouche du mur.
- L'étiquette en haut à gauche couvrait la tête de la personne debout sur « Squats sautés ». Corrigé le même jour (Hermann : « En bas à gauche ») dans le composant `15780:31060` ; les six cartes de la grille suivent.

## Preuves, tests, limites

Captures Figma relues après correction ; elles ne valent pas validation par Hermann. Aucun test applicable. Hypothèses : voir « Interprétations » de la spec. Vérification sur appareil réel : au développement.

## Non traité

Écrans voisins du catalogue ; pile déployée en grille ; développement ; contrats et registre.

## Fichiers et état Git

Ce rapport et la spec du lot. Commit final : celui qui contient ce rapport. Arbre propre après envoi.
