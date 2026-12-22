# 2026-12-21 — RECETTE-PALIERS-PLANIFICATION-SUIVIE

## Identifiant et objectif
Corrections de recette de la feuille Paliers (`RoutineLevelsSheet`), Figma PROG 14 (13973:25338), PROG 14b (13993:25406), PROG 14c
(15491:28371) : (1) taille du titre « Planification » ; (2) ligne de titre sans fond Réf. ; (3) circuit et cycle sans photo ;
(4) paramètres de Planification proposés dans « + Paramètre », section affichée seulement s'ils sont suivis.

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221` @ `9fb90e005`.

## Périmètre demandé / traité
Les quatre points, tests écrits, documentation du point 4 (classe B), rapport, recette. Rien d'autre.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE (inchangés, vérifiés par les 38 tests existants de la feuille, tous verts) : saisie de la Répétition au clavier KODJO et
  bouton d'unité ; pastilles des jours dans le tiroir sous le tableau ; écriture des jours ; héritage de Réf. ; flèches ; palier franchi
  grisé ; ordre des champs du clavier ; tableau des paramètres d'éléments ; cadre « Paliers déclenchés » ; légende ; « + Ajouter un
  palier » ; photo des exercices ; contenu et comportement des cartes d'éléments de « Paramètres suivis » ; schéma de base (aucune
  migration) ; libellé « Jours » du tableau.
- CHANGE : `styles.planningTitle` 13 → 15 ; fond blanc de la ligne de titre dans la colonne Réf. ; photo retirée devant Circuit/Cycle
  (tableau et « Paramètres suivis ») ; carte « Planification » (Répétition, Grille des séances) en tête de « Paramètres suivis » ;
  section « Planification » du tableau conditionnelle, lignes suivies seulement ; enregistrement des paramètres de Planification suivis.
- FORBIDDEN (respecté) : aucun autre format ni comportement ; pas de migration ; pas de fusion de la branche documentaire ; Figma en
  lecture seule.

## Constats
- PROG 14b : section « Planification » au-dessus des séances, carte de deux lignes « Répétition » et « Grille des séances », coche
  bleue. « Grille des séances » correspond à la ligne « Jours » du tableau (PROG 14).
- Les documents normatifs de D-713 sont sur `docs/programmes-paliers-reconciliation-20261210` @ `93a12b618`, absente de la branche.

## Modifications réalisées
- `RoutineLevelsSheet.tsx` : points 1 à 4 (carte Planification de « Paramètres suivis », section conditionnelle, Répétition hors de
  l'ordre des champs si non suivie, pastilles refermées si Jours n'est plus suivi ; un paramètre de Planification suivi compte pour la
  coche d'enregistrement).
- `levelMatrixDraft.ts` : `planningTracked` du brouillon, `planningTrackedOf`, `setPlanningTracked` (décoché : valeurs propres des
  paliers non franchis effacées), transmis par `matrixInput`.
- `RoutineLevelRepository.ts` / `SqliteRoutineLevelRepository.ts` : type `PlanningTracked` ; enregistrement dans
  `routine_tracked_parameters` comme paramètres sans séance (séance vide, élément `PLANNING`), filtrés au chargement ; matrice sans
  `planningTracked` : lignes conservées.
- `RoutineLevelService.ts` : `LevelMatrixInput.planningTracked` (facultatif).
- Libellés fr/en : `planning.grid` (« Grille des séances » / « Session grid »).
- Spec BMAD `spec-lot6.md` : section « Corrections de recette du 21/12/2026 », À CLARIFIER 6 à 9.
- Patch documentaire `_bmad-output/programmes-lot6-repetition-jours/integration-documentaire-planification-suivie.patch`.

## Synchronisation code / documentation
- Points 1 à 3 : classe A (Figma). Point 4 : classe B, décision de Hermann du 21/12/2026 recopiée dans la spec du lot.
- Registre ch. 07 (D-713 : annotation datée de la section, complément avec la décision), DSF-PROGRAMMES (complément D-713), contrats
  d'écran ch. 13 (PROG 14b : annotation datée) : **préparé, non appliqué** (source absente de la branche) ; `git apply --cached --check`
  sur un index temporaire à `93a12b618` : OK.
- Choix techniques : classe D (aucune migration).

## Preuves et tests
- `RoutineLevelsSheet.test.tsx` : 45/45 (38 existants, dont les 5 D-713 adaptés à la section désormais suivie ; 7 nouveaux).
- `planningTracked.persistence.test.ts` (base réelle) : 1/1.
- Non-régression `src/features/programs` (contient tous les tests qui importent le dépôt ou le brouillon des paliers) : 419/419.
- `tsc --noEmit` : OK. eslint sur les fichiers touchés : 0 erreur (1 avertissement déjà présent : import `tableCellStyle` inutilisé).
- Aucun test de migration (aucune migration).

## Hypothèses non démontrées / À CLARIFIER
Voir spec, points 6 à 9 : libellés « Grille des séances » / « Jours » ; décoché = valeurs propres des paliers non franchis effacées ;
Planification seule suivie = enregistrement possible ; routine sans répétition : paramètres proposés, lignes « — ».

## Hors périmètre / non corrigé
Échecs préexistants signalés au rapport du lot 6 (hors `src/features/programs`) non relancés.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », points 241 à 247.

## Fichiers modifiés
Voir le commit `222a425f9` (11 fichiers) et ce rapport.

## Commit final et état Git
Code : `222a425f9`. Rapport : commit qui contient ce fichier (communiqué dans le compte rendu). Branche poussée vers `origin`.
