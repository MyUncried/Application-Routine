# Figma — nouvelle présentation de la fiche Mouvement

- **Mission** : construire dans Figma la refonte de présentation de la fiche Mouvement, à partir de deux maquettes fournies par Hermann.
- **Demande (verbatim)** : « Voici la conception de la nouvelle fiche mouvement, c'est une refonte de sa présentation, il n'y a pas d'information supplémentaire qui n'existe déjà. Il faut copier l'écran "P-Création activité — Nom Description Media" et construire leur nouvelle version dans Figma »
- **Branche et commit de départ** : `claude/zealous-feynman-kv9ge9`, `67d6a86b1`.
- **Périmètre demandé et traité** : Figma uniquement, aucun code. Fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP ».

## Réalisé

Écran source `8328:36853` dupliqué ; l'original n'a pas été modifié. Six cadres 402 × 874 sur la même rangée (y = 8268), à droite des écrans existants :

| Cadre | Nœud |
| --- | --- |
| Consultation, vue haute | `15763:28943` |
| Consultation, vue basse | `15763:29145` |
| Création, état vide, vue haute (**proposition**, absente des maquettes) | `15763:29252` [supprimé le 23/12/2026, identique à `15763:29427`] |
| Création, état vide, vue basse | `15763:29427` |
| Modale à choix unique, Catégorie | `15763:29504` |
| Modale à choix multiple, Zones corporelles | `15763:29673` |

Textes, icônes et couleurs éditables ; styles de texte, variables et composants KODJO réutilisés. Les modales sont des copies de `10415:22000` et `10415:22282`. La photo est l'illustration KODJO `FIT-YOG-002` (branche `assets/illustrations-60-20261117`), recadrée.

## Adaptations par rapport aux maquettes

- Bleu, police, coches, pastilles et couleur de la catégorie Mobilité (verte) : ceux de KODJO.
- Titre « Catégorie du mouvement » (libellé Figma existant) au lieu de « Catégorie de l'exercice ».
- Listes réelles de catégories et de zones corporelles (écrans existants) au lieu des exemples et des blocs gris.
- Bulles et bandeaux des maquettes non repris : ce sont des annotations.

## Constats : informations des maquettes et application

1. **Niveau** Débutant / Intermédiaire / Avancé / Tous : introuvable dans `src`. Le Niveau actuel est un rang dans une famille (« Niveau 2 sur 3 »). [Tranché par Hermann le 23/12/2026 : numéros, pas de libellé ; voir `2026-12-23_FIGMA-FICHE-MOUVEMENT-HAUT.md`.]
2. **Matériel, Spécialité, Familles gestuelles** (et Consignes de sécurité) : présents uniquement pour un Mouvement importé, en lecture, dans la fenêtre d'information (`ImportedMovementBadge.tsx`). Aucun champ de saisie dans le formulaire de création (`ActivityEditorForm.tsx`). Le contrat du 11/11/2026 précise qu'ils « ne deviennent pas automatiquement des champs modifiables ».
3. **Choix unique sans ✓** : change le comportement dessiné aujourd'hui (modale Catégorie validée par ✓).
4. **« Enregistrer » et « Créer le mouvement »** : deux commandes pour la même action. [Tranché par Hermann le 23/12/2026 : pas d'« Enregistrer ».]
5. Les accès au changement et à l'ajout de niveau dans une famille, présents sur la fiche actuelle, ne figurent pas dans les maquettes.

## Contrôle code / documentation

Classe C pour les points 1 à 5 : maquettes à arbitrer avant développement, aucune règle modifiée. Documents mis à jour : aucun.

## Preuves, tests et limites

- Relecture Figma : six cadres présents, police Inter seule, textes éditables, source intacte (nom, position, taille, quatre enfants). Captures des maquettes relues ; elles ne valent pas validation visuelle, qui revient à Hermann.
- Aucun test applicable (aucun fichier applicatif modifié).
- Non fait : états d'édition, erreurs, mouvement sans média ou sans information facultative, modales Matériel, Spécialité et Familles, composants dans le design system, liens de prototype.
- Vérification sur appareil réel : sans objet avant développement.

## Fichiers et état Git

Fichier modifié : ce rapport. Commit final : celui qui contient ce rapport. Arbre propre après commit et envoi.
