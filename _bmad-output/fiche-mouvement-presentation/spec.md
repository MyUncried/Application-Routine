# Fiche Mouvement — nouvelle présentation (spec du lot)

Statut : développé le 23/12/2026 ; à valider sur iPhone. Contrôle code / documentation : classe B (DSF Mouvements, contrat CE-MVT-01, registre).

## Décisions de Hermann (23/12/2026, verbatim)

> Exploite cette image pour revoir le haut de l'écran et la jointure avec la zone de titre
> Retire la pastille "Départ . Position" sur la photo.
> A noter que la ligne des catégories, des zones corporelles et du matériel défile à gauche et à droite s,'il ny a pas assez de place.
> S'il n'y a pas de consigne de sécurité, on n'affiche pas le cadre.
> On peut retirer le texte "consigne de sécurité" et ne garder que le symbole
> Pour le développement on conserve les mécanismes existant (liste des étapes et tableau des phases), pas de réécriture mais intégration dans la nouvelle présentation.

Puis, le même jour, sur les étiquettes de zones :

> avoir une silhouette pour chaque zone corporelle est redondant

Puis, le même jour, sur les niveaux :

> pour les niveau, on a des numéros 1, 2, 3... et pas de libellé

Puis, le même jour, sur les phases :

> pour ce qui est des phases du mouvements, cela fait beaucoup de place alors que la plupart des fois il n'y aura pas de phase, peut-on optimiser l'espace par défaut ?
> juste la zone de création quand il n'y a rien

Puis, le même jour, sur la description :

> Même + Ajouter pour la description il me semble. Appuyer dessus active la liste ou le tableau en dessous

Puis, le même jour, sur l'en-tête :

> il n'y a pas de bouton enregistrer en haut à droite, uniquement le livre pour l'affichage de classification si besoin. Le bouton en bas dit déjà "Créer le mouvement"

Puis, le même jour, pour le développement :

> Ok développe la nouvelle fiche de mouvement, affiche mais laisse pour l'instant en grisé les trois lignes pas encore développées Matériel, Spécialité et Famille gestuelle. Je rappelle, les mécanismes de création, d'ajout de médias, d'ajout d'une catégorie et des zones corporelles existe déjà, on ne change pas ces mécanismes.

Puis, pendant le développement, sur la portée :

> La nouvelle fiche sera affichée non seulement à la création et du catalogue, mais partout où on affiche la fiche de mouvement (composition de séance, catalogue de sélection)

Puis, le même jour, après essai (corrections de recette) :

> Corrections à apporter :
> - la photo ne doit pas glisser vers le haut, c'est la zone de texte qui doit glisser au dessus de la photo
> - l'affichage des numéros de liste est différent entre une fiche créée et une fiche importée, garder à l'affichage le format de la fiche importée
> - il faut une ombre autour des boutons pour qu'ils ressortent de la photo
> - les modales de catégorie et de zone corporelle ne doivent remonter que de la hauteur nécessaire à l'affichage du contenu, ne pas laisser de large espace vide dessous.
> - retirer du cadre déplié des données techniques les champs qui sont affichés sur la fiche : matériel, consigne de sécurité, spécialité, famille gestuelle

Développées le 23/12/2026 (classe B ; DSF Mouvements « Présentation de la fiche », contrat CE-MVT-01, registre). Rapport : `.github/orchestration/reports/2026-12-23_FICHE-MOUVEMENT-CORRECTIONS-RECETTE-1.md`.

## Lecture pour le développement

- **Conserver** : mécanismes de la liste des étapes et du tableau des phases, tels quels, intégrés dans les nouvelles cartes.
- Photo sur toute la largeur, boutons Fermer et Informations posés dessus ; panneau de contenu à coins arrondis qui recouvre le bas de la photo (20).
- Repères sur une seule ligne, une étiquette par zone corporelle (texte seul, sans silhouette), défilement horizontal si la place manque.
- Consigne de sécurité : symbole et texte ; aucun cadre sans consigne.
- Niveau : règle existante du rang dans la famille (« Niveau 2 »), jamais de libellé de difficulté.
- Description et Phases à la création, tant qu'elles sont vides : une ligne chacune, avec « + Ajouter ». Toucher « + Ajouter » active, sous la ligne, la liste des étapes ou le tableau des phases existants. Consultation : présentation des phases inchangée.
- En haut à droite : uniquement le livre, si besoin. À la création, la seule commande de validation est « Créer le mouvement », en bas.

Interprétations, non décidées par Hermann :
- « si besoin » : le livre s'affiche quand il y a une classification à consulter ; il est absent sur une création vide ;
- hauteur de photo de 329, celle du gabarit actuel, qui montre les illustrations KODJO en entier ;
- barre « Mouvement » rétablie une fois la photo défilée (première maquette) ;
- libellé « Consignes de sécurité » conservé pour VoiceOver ;
- « + Ajouter » disparaît une fois le bloc activé, le curseur est placé dans la première ligne ; un bloc laissé vide reprend sa forme compacte ;
- pas de ligne Niveau à la création d'un mouvement indépendant (il n'a pas encore de rang) ;
- pas de pastille ni de ligne Niveau en consultation pour un mouvement sans famille.

## À CLARIFIER

- [Tranché le 23/12/2026 : numéros, pas de libellé] ~~Niveau Débutant / Intermédiaire / Avancé par rapport au rang dans la famille.~~
- Emplacement du menu Niveau : développé sur la pastille de la photo (choix technique, à confirmer).
- Saisie de Matériel, Spécialité et Familles gestuelles pour tous les mouvements.
- [Tranché le 23/12/2026 : pas d'« Enregistrer »] ~~« Enregistrer » et « Créer le mouvement » en double à la création.~~
- En consultation, le livre et la carte Classification : garder les deux ? Développé avec les deux.

Figma : `15763:28943` (haut), `15763:29145` (bas), `15767:29149` (sans consigne), `15763:29427` (création vide), `15771:29058` (création, description et phases activées). Rapport : `.github/orchestration/reports/2026-12-23_FIGMA-FICHE-MOUVEMENT-HAUT.md`.
