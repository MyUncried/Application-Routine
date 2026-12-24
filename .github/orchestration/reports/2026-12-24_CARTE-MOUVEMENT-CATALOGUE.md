# Carte Mouvement du Catalogue — catégorie en pastille, niveau sur la photo

- **Mission** : `CARTE-MOUVEMENT-CATALOGUE`, développement, 24/12/2026. Classe **B** (demande explicite de Hermann).
- **Départ** : branche `claude/zealous-feynman-kv9ge9`, commit `d9071da88`.
- **Périmètre demandé** : trois changements de présentation de `MovementCatalogueCard`, le reste inchangé ; tests, rapport, vérifications iPhone. **Traité** : la totalité, sauf les vérifications iPhone, impossibles depuis cet environnement.

## Constats

Figma `15780:31050` relu avant codage : ses mesures sont celles de la demande. Relevés complémentaires utilisés : catégorie en Medium 11, zones en Regular 12 `#595E66`, pastilles de rayon 10 et 8. Exemple `#20B2AA` → texte `#167D77`, identique au calcul × 0,7.

## Modifications

| Demande | Réalisation |
|---|---|
| Catégorie en pastille, zones à 8 séparées par « • », bloc centré | `categoryPillColors` calcule fond et texte ; nom (18) + 4 + ligne 2 (20), centrés dans 72 : 15 et 37 du haut |
| Point de couleur supprimé | Élément et styles retirés |
| Niveau sur la photo, niveau bleu supprimé | « Niv. N » (anglais : « Lv. N »), pastille 46 × 16 à 4 du bas et de la gauche |

**Conservé** : hauteur de 72, photo, chevron, case de sélection, badge « New », coin « dans la séance », archivés, piles, gestes, grille, carte « Mouvement sélectionné », annonce VoiceOver « Niveau N ».

**Choix non demandés** : la pastille de catégorie est limitée à 60 % de la ligne, nom tronqué au-delà ; les pastilles grandissent avec le texte agrandi d'iOS ; une catégorie sans couleur garde le gris déjà utilisé.

## Tests

- Ciblés (catalogue en liste et couleurs) : 54 réussis sur 54. `tsc` et ESLint sans erreur.
- Suite complète (12 parties) : 706 fichiers, 8866 réussis, 49 ignorés, 1 échec : « texte agrandi » (`ExecutionParametersSheet`), déjà présent avant ce lot et en attente d'une décision de Hermann.
- Ces tests ne prouvent pas le rendu ; aucun navigateur ni contrôle visuel automatique.

## Hypothèse non démontrée

Le contraste du texte × 0,7 n'est pas garanti pour une couleur de catégorie très claire (jaune, par exemple).

## À vérifier sur iPhone

1. Alignement du nom et de la ligne 2, avec et sans zone ou catégorie.
2. Lisibilité de « Niv. N » sur photo claire, sombre, et sans photo.
3. Catégories de couleur claire ; nom de catégorie long avec plusieurs zones.
4. Carte avec « New » : zones arrêtées avant l'onglet.
5. Pile repliée et déployée, déplacement d'une carte (niveau mis à jour), sélection pour une séance, mouvement archivé.
6. Texte agrandi.

## Fichiers et état Git

`MovementCatalogueList.tsx`, `categoryPillColors.ts` (nouveau), `fr.ts`, `enScreensMovement.ts`, tests `MovementCatalogueList.{b5,d510,fam,r0611}` et `categoryPillColors`, chapitres 07, 12 et 13, ce rapport.

Commit du code : `23a02a98f` ; résultat de la suite complète ajouté par le commit documentaire suivant. Branche poussée, arbre propre après le push, aucune fusion effectuée.
