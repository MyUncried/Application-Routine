# Modales des paramètres d'exécution : textes à 13, cadres à 32 (28/11/2026) — lot 27

## Identifiant et objectif

Messages de Hermann du 28/11/2026, dans l'ordre :
- « Sur la modale des paramètres de la modale d'un exercice libre, mets tous les textes à 13, et les cadres à 32 de hauteur, ajuste les
  largeurs si nécessaires » ;
- « J'ai juste demandé un ajustement de taille sur une modale pour tester avant de déployer sur l'ensemble des modales » ;
- « Réduis un peu la marge à l'intérieur, des cadres de la condition d'arrêt et du mode. De manière à ce que le titre condition d'arrêt
  puisse se retrouver sur une seule ligne » ;
- « Applique ce format pour toutes les modales des paramètres d'execution, sans exception, dans la solution finale, assure toi de bien
  utiliser les tokens ».

Un essai a d'abord été servi par Metro depuis le worktree, sans commit, sur la modale d'un exercice de séance. Il a été validé par la
dernière instruction. La solution finale ci-dessous le remplace : l'essai (prop `largeSizes`, contexte) n'est pas conservé.

## Branche et commit de départ

- Base : recette `recette/agenda-axe-20261124` @ `00d261f0e` (lot 26).
- Branche : `fix/recette-30-tailles` (worktree `C:\Dev\KODJO-R29`).

## Périmètre traité

- Toutes les modales des paramètres d'exécution (`ExecutionParametersSheet`) : exercice de séance, de circuit, de Format, Exercice
  libre.
- Le segmenté `inline` n'est utilisé que par ces modales (vérifié par recherche).

| Objet | Avant | Après (jeton) |
|---|---|---|
| Titres de ligne, options non sélectionnées, messages sous les cadres, en-têtes et message d'annulation des tableaux | 12 / 11 / 14 | 13/16 (`type.parametersText`) |
| Options sélectionnées, notation de l'Enchaînement (police réduite comprise) | 12 (10) | 13 |
| Valeurs | 13 | 13 (`type.editableValue`, inchangé) |
| Exercice libre : accroche, intitulé, « Mouvement », « Changer » | 14 / 11 / 12 / 12 | 13 |
| Exercice libre : nom, niveau et zones de la carte du mouvement (variante ligne seulement) | 15 / 12 / 12 | 13 |
| Numéros de ligne des tableaux de la modale | 14 | 13 (Niveaux du mouvement inchangés : `compactNumber`) |
| Options des segmentés, champs dans une option, cellules des tableaux | 26 / 24 | 32 (`dimensions.parametersSheet.fieldHeight`) |
| Pastilles de valeur | 32 | 32 (même jeton) |
| Cadre du segmenté (marge 3) | 32 | 38 (`segmentedHeight`, `segmentedPadding`) |
| Options de Mode et de Condition d'arrêt | 106 | 94 (`executionOptionWidth`) ; option mixte 2 × 94 + 2 |

Autres largeurs ajustées :
- notation de l'Enchaînement : 84 → 91 ;
- option Phases fermée : 110 → 114 ;
- Charge et Séries : libellés mesurés en 13 (avances de 12 au prorata de `type.parametersText.fontSize`) ;
- place minimale de « Séries » : 36 → 39.

Les cibles tactiles sont dérivées des jetons (charge commune : 44, cellules : 36).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - titre de l'en-tête, graisses, couleurs ;
  - comportements, calculs, clavier, focus ;
  - Niveaux du mouvement, Planning ;
  - carte du mouvement (variante carte) ;
  - stepper `InlineStepper` (Profil).
- CHANGE :
  - `tokens.ts` (2 jetons ajoutés) ;
  - `SegmentedControl.tsx` (variante `inline`) ;
  - `ExecutionParametersSheet.tsx`, `sheetTable.tsx`, `WorkPhasesTable.tsx` ;
  - `SelectedMovementCard.tsx` (variante ligne) ;
  - `loadOptionWidth.ts`, `seriesTypeOptionWidths.ts`.
- FORBIDDEN : nouveau composant, primitive remplacée, taille écrite en dur hors des jetons.

## Classe documentaire et documents touchés

- Classe B (décisions explicites de Hermann).
- Registre ch. 07, D-447 : complément daté après « Hauteurs et formes de la Feuille (B3) ». Les options de 26, les libellés de 12 et
  les options de 106 sont marqués remplacés.
- Ch. 12 : ligne `type.parametersText` dans la table des jetons de typographie, avec renvoi à `dimensions.parametersSheet`.

## Preuves et tests

- `npx tsc --noEmit` : OK. `npx eslint` (fichiers modifiés) : OK.
- Jest (`-w 1`) sur `src/features/activities`, `src/shared/ui`, `src/features/sessions`, `src/features/planning` : voir le message de
  livraison.
- Les 4 suites qui échouaient déjà sur la base `00d261f0e` échouent toujours, aux mêmes tests (vérifié par `git stash` sur la base) :
  - `CompositionScreen` (1 test) ;
  - `ExerciseScreen` (3 tests) ;
  - `CatalogueLifecycle.e7` (1 test) ;
  - `pre4Story11Controls` (empreinte de `tokens.ts`, déjà différente au départ).
- Tests mis à jour : valeurs de géométrie figées (32 → 38, 26/24 → 32, 12 → 13, largeurs).
- La vérification de débordement des Séries ne couvre plus que l'état fermé : la Feuille n'ouvre plus le stepper depuis le 06/11 ; en
  13, le stepper ouvert ne tiendrait plus à 360.
- Jest ne prouve ni le rendu ni l'absence de texte tronqué.

## Hypothèses non démontrées

- Largeurs estimées par les avances d'Inter (pas de mesure Figma). Libellés qui peuvent être serrés : « 1 série identique », rôles du
  Circuit à 70, Cadence à 62.
- À 375 de large, l'option non sélectionnée de Séries se réduit à 95 (mécanisme RC-17 existant).

## Vérifications restant à faire sur iPhone

1. Exercice de séance, de circuit, de Format, Exercice libre : textes à 13, cadres à 32, titre de l'en-tête inchangé.
2. « Condition d'arrêt » sur une ligne ; « À l'objectif et à l'échec » lisible.
3. Aucun libellé tronqué :
   - Séries ;
   - Enchaînement et son déroulant ;
   - Phases ;
   - Cadence (Autre, valeur personnalisée) ;
   - Charge (« 20 kg », saisie) ;
   - Rôle à trois options.
4. Niveaux du mouvement et Planning inchangés.

## Fichiers modifiés

Voir PRESERVE / CHANGE, les tests mis à jour, le registre ch. 07, le ch. 12 et ce rapport.

## Commit final et état Git

Renseignés dans le message de livraison ; aucune fusion dans main (accord de Hermann requis).
