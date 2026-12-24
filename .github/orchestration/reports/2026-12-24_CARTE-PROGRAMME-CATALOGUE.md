# Carte du catalogue des programmes, « bloc photo en coin » — 24/12/2026

## Mission

- **Identifiant** : CARTE-PROGRAMME-CATALOGUE.
- **Objectif** (Hermann, textuel) : « Prends connaissance de la nouvelle version des cartes du catalogue des programmes : PROG 7f Catalogue des programmes — Liste, bloc photo en coin. Mets à jour la documentation et ne développe que la carte. »
- **Départ** : branche `claude/zealous-feynman-kv9ge9`, commit `faf2d5965`.

## Périmètre

- **Demandé** : lire l'écran Figma `15819:29032`, mettre la documentation à jour, développer la carte seule.
- **Traité** : carte du catalogue, et les deux données qu'elle affiche et que l'application ne fournissait pas : le format du programme et les séances faites.
- **Hors périmètre, laissé tel quel** : pastilles « Actifs · À venir · Terminés », recherche, onglets et bouton flottant de l'écran 7f ; cartes de « Rattacher un programme » et de « Partir d'un de mes programmes » (carte précédente).

## Constats

- Le format choisi à la création n'était pas enregistré (D-704). La carte en a besoin pour la photo et la ligne de format : colonne `programs.format` ajoutée (migration 076, additive).
- Dans la maquette, un nom de phase est entier ou absent, sans légende : « Spécifique », « Course » et « Transition » manquent dans « Saison triathlon ». Règle reprise ; VoiceOver lit toutes les phases.
- D-694 et D-704 ne sont pas au registre de cette branche ; leur texte est sur `docs/programmes-paliers-reconciliation-20261210`.

## Contrôle code / documentation : classe B

- Mis à jour : chapitres 07, 09, 12 et 13 (CE-PROG-01), `DSF-PROGRAMMES-2026-11-23.md`, `KODJO-Programme-catalogue-creation-configuration-2026-11-20.md`. Anciennes formulations annotées, texte d'origine conservé.
- **À reporter, non appliqué** : sur `docs/programmes-paliers-reconciliation-20261210`, annoter D-694 (frise de 42 points et légende de la carte PROG 7), D-704 (aucun lien entre le programme et son format) et la place du symbole de la douleur (20/12/2026) comme remplacés le 24/12/2026 pour la carte du catalogue.

## Modifications

- Code : `migration076.ts`, `constants.ts`, `migrateDatabase.ts`, `SqliteProgramRepository.ts`, `Program.ts`, `programCopy.ts`, `programFormats.ts` (commentaire), `PlanningService.periodProgress`, `ProgramService` (`format`, `progress`), `ProgramSheetScreen` (format transmis à la création), `ProgramCatalogueCard.tsx`, `ProgramCatalogueFrieze.tsx`, `catalogueFriezeLayout.ts`, `programPresentation.ts`, `ProgramCatalogue.tsx`, `ProgramNewScreen.tsx` (silhouette relue avec la liste), textes français et anglais.
- Inchangés : `ProgramCard`, `ProgramCardFrieze`, actions glissées, toucher de la carte, tri et recherche.

## Preuves et tests

- Suite complète : 711 fichiers, 8 895 tests réussis, 49 ignorés, 1 échec. Cet échec existait avant la mission : `ExecutionParametersSheet`, « PRE4-3.8/AC7 — texte agrandi ».
- Pendant cette suite, les tailles de texte de la carte et de la frise ont été plafonnées. Tests des programmes, de « Rattacher un programme » et des textes rejoués ensuite sur le code final : 543 réussis.
- TypeScript et ESLint (fichiers modifiés) : sans erreur.
- Nouveaux tests : migration 076, frise, séances faites et prévues, format enregistré et gardé, étiquette VoiceOver, carte en cours, à venir et terminée.
- Aucun navigateur ni contrôle visuel automatique.

## Hypothèses non démontrées et choix à confirmer

1. Séance faite : dernière exécution complète ou partielle ; une séance arrêtée ne compte pas.
2. Programmes déjà créés : format inconnu, donc photo du programme libre et pas de ligne de format, sauf « Cycles avec allègement ».
3. Programme terminé (non dessiné) : pastille grise, sans séances faites.
4. La largeur des noms de phase est estimée, pas mesurée : un nom peut être omis alors qu'il tiendrait de justesse, ou l'inverse.

## À vérifier sur iPhone

Rien n'a été essayé sur iPhone.

- Lisibilité du statut sur la photo, et des textes de 7 et 9 points de la frise.
- Arrondis de la photo, ombre de la carte, dégradé.
- Actions glissées à la nouvelle hauteur de la carte.
- Photo du jeu femme ou homme selon le Profil ; « 9/39 » après une séance faite.
- Création d'un programme depuis chaque format, puis sa duplication.
- Texte agrandi d'iOS.

## Livraison

- Fichiers : liste ci-dessus, tests associés et ce rapport.
- Commit final : celui qui contient ce rapport, sur `claude/zealous-feynman-kv9ge9`.
- État Git : arbre propre après le commit ; aucune pull request.

## Suite du 24/12/2026 — réponses de Hermann

- **Départ** : `8af1fe1bd`, même branche. Classe B.
- **Réponses, textuelles** : « 1. Ok 2. Ok 3. Oui 4. Oui ». Donc : séance arrêtée non comptée ; programme terminé en gris, sans nombre ; nouvelle carte aussi dans « Rattacher un programme » et « Partir d'un de mes programmes » ; quatre choix du catalogue des séances confirmés.
- **Modifié** : `ProgramCatalogueCard` (place du bouton radio), `ProgramChoiceSheet`, `ProgramCopySourceScreen`, leurs tests ; chapitres 07, 12 et 13, DSF des programmes. Remplace, plus haut, la mention « carte précédente » pour ces deux écrans et les choix 1 et 3 « à confirmer ».
- **Non dessiné** : le bouton radio est placé à droite, centré sur la hauteur de la photo.
- **Conservé sans usage** : `ProgramCard`, `ProgramCardFrieze` et leur mise en page.
- **Tests** : suite complète, 711 fichiers, 8896 réussis, 49 ignorés, 1 échec (le même, connu avant la mission) ; TypeScript et ESLint sans erreur.
- **À vérifier sur iPhone** : les deux écrans, en particulier la place du bouton radio et un nom long avec suivi de la douleur.
- **Commit** : celui qui contient cette section ; arbre propre ensuite.
