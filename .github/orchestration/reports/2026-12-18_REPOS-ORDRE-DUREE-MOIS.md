# 2026-12-18 — REPOS-ORDRE-DUREE-MOIS

## Identifiant et objectif
Mission `REPOS-ORDRE-DUREE-MOIS`. Hermann a répondu le 18/12/2026 aux trois questions de la mission RECETTE-ECARTS-CONSTATS :
1. « Oui » : appliquer le KO de `constat-l-ordre-repos`, « Mettre la ligne fréquence avant la ligne date ». À la question de portée, il a répondu : « Les deux », repos unique et repos périodique.
2. « Oui » : ajouter l'unité « mois » à la roulette de la durée du programme.
3. « Oui » : retirer le point 151 (contrôle de migration) du cahier.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `596948c61`.

## Périmètre demandé / traité
Les trois points, rien d'autre.

## Modifications
- **Ordre des lignes du repos.** Nouvel ordre : Fréquence, Date, Durée, Dernier repos, Placement, pour les deux types de repos. Comme la Date est au même rang dans les deux cas, choisir « Une fois » ne déplace aucune ligne. Classe B.
  - Fichier : `ProgramStructureCard.tsx`, déplacement du bloc Fréquence, sans autre changement.
- **Durée du programme en mois.** Roulette jours | semaines | mois.
  - Changer d'unité convertit la valeur : on prend la plus petite durée qui couvre la période (règle existante).
  - Fin en mois : même quantième moins un jour (D-543).
  - La phase unique dure les jours de la période.
  - À la réouverture, l'unité « mois » est gardée tant que la période fait un nombre exact de mois.
  - Classe B.
  - Fichier : `ProgramSheetScreen.tsx`.
- **Cahier.** Le point 151 `pendant-routines-existantes` est ajouté à la liste des points retirés (version 1797624018-027d). L'en-tête du cahier est mis à jour avec le dernier commit.

Les classes sont consignées dans `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`. Les annotations du DSF et des contrats d'écran sont **préparées, non appliquées** : leur source se trouve sur la branche de documentation non fusionnée.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** : contenu de chaque ligne du repos, tiroirs, transitions ; affichage de la durée réelle dans la ligne Durée ; jours et semaines de la roulette.
- **CHANGE** : ordre des lignes du repos ; troisième unité de la roulette.
- **FORBIDDEN** : aucune migration, aucune fusion.

## Preuves et tests (ciblés)
- `ProgramScreens.test.tsx -t "repos|récurrence|Repos"` : 21/21. L'attendu d'ordre est mis à jour et un contrôle d'ordre est ajouté pour le repos unique.
- `ProgramScreens.test.tsx -t "Durée"` : 12/12. Valeurs de l'unité [0, 1, 2] et nouveau test « Durée en mois ».
- `tsc --noEmit` : aucune erreur. eslint : aucune erreur sur les fichiers touchés.
- Aucune migration.

## Hypothèses non démontrées
- La ligne Durée continue d'afficher la durée réelle (par exemple en semaines et jours), même quand on choisit des mois. Seule la roulette affiche les mois.

## À vérifier sur iPhone
Les deux changements se voient immédiatement : ordre des lignes dans la modale Repos, unité « mois » dans la roulette de la durée. Rien n'est ajouté au cahier, conformément à ta règle.

## Fichiers modifiés
- `src/features/programs/ProgramStructureCard.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `spec-d703.md`
- ce rapport

## Commits
`a74f44124` (code), puis le commit de ce rapport.

## État Git
Branche propre après commit, poussée vers `origin`.
