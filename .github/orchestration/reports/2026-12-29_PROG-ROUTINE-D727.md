# PROG-ROUTINE-D727 — Écran du programme : routine sélectionnée, paliers, paramètres, frise

## Objectif

Appliquer la décision D-727 de Hermann (29/12/2026), Figma PROG 18e (`16158:30627`) et PROG 14d (`16158:30952`) :

- nouvelle carte de la routine sélectionnée sous la frise, avec une ligne Planification et une ligne Paliers ;
- accès direct à la matrice des paliers, ou à « Choisir les paramètres » quand la routine n'a pas de palier ;
- page « Choisir les paramètres » pour créer des paliers ;
- ajustements de la frise (classe D).

## Branche et commit de départ

- Worktree : `C:\Dev\KODJO-PROG-ROUTINE`.
- Branche : `feat/prog-routine-d727-20261229`, créée depuis `origin/integration/fortime-programmes-20261211`.
- Commit de départ : `325b5f90435a5ce437cbc26eb130a3eba1e7da89`.

## Périmètre demandé

1. Carte de la routine sélectionnée :
   - nom sur une ligne, puis les noms des séances ;
   - ligne Planification : rythme, puis « Séance de … à … » ;
   - ligne Paliers : « Palier N en cours », puis « Palier N+1 dans … », ou « Ajouter des paliers » ;
   - chevrons, sans le mot « Modifier », sans phrase de synthèse ;
   - bouton « + » masqué tant qu'une routine est sélectionnée.
2. « Choisir les paramètres » :
   - titre seul et croix ;
   - liste dépliée ;
   - une ligne Tours ou Passages par circuit et par cycle ;
   - « Valider » fixe, inactif sans paramètre coché, qui fait glisser la matrice dans la même feuille.
3. Frise (classe D) :
   - numéro du premier jour de chaque période en 10,5 ;
   - 8 pt de plus sous les initiales des jours ;
   - barres de 26 et pas de 46 entre deux routines ;
   - grille arrêtée juste sous la dernière routine.

## Périmètre réellement traité

Tout le périmètre demandé, avec les réserves de la section « À clarifier ».

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié par les suites existantes, toutes vertes) :
  - matrice des paliers (`RoutineLevelsSheet`, page MATRIX inchangée, à part une enveloppe `Reanimated.View`) ;
  - écran de planification et sa ligne Paliers (aucune modification de `PlanningScreen.tsx`) ;
  - règles de calcul des paliers (`projectLevelStarts` et `deriveLevelPassages` sont réutilisés sans changement) ;
  - gestes de la frise ;
  - page « Paramètres suivis » ouverte par « + Ajouter un paramètre » (inchangée, testée) ;
  - glisser vers la gauche de la carte (Retirer / Supprimer).
- **CHANGE** :
  - `ProgramRoutineCard` ;
  - textes de la carte ;
  - lignes de la carte touchables séparément ;
  - bouton « + » effacé en fondu ;
  - page « Choisir les paramètres » ;
  - constantes de la frise (`DS`, `dayAxis`).
- **FORBIDDEN**, respecté :
  - aucune modale ajoutée ;
  - aucune variante de l'écran de planification ;
  - pas de « Modifier » dans la carte.

## Analyse historique

Les commits récents de l'intégration qui touchent ces fichiers ne contredisent pas la demande :

- `199878d83` : affichage en un temps ;
- `293d815bd` et `4a9ca4022` : performances des programmes ;
- `7db6f0060` : D-719 ;
- `a5831d49d` : frise du tableau de bord.

Le budget de requêtes (`programs.perfBudget`) est conservé : l'aperçu des paliers (`levelOutlook`) remplace l'appel `levelStarts` du brouillon, sans requête supplémentaire. La frise reprenait déjà D-703 et le 13/12 ; ses valeurs sont annotées « remplacées » dans le code.

## Classe et documents

- **Carte et « Choisir les paramètres » : classe B.** D-727 est déjà au registre (branche `docs/programmes-paliers-reconciliation-20261210`). Une recherche ciblée y a trouvé des formulations contraires non annotées :
  - registre, D-633 : « carte en lecture seule à deux sections, chacune avec « Modifier › » » ;
  - registre, accès aux paliers : « Paliers — Modifier › » ;
  - contrats d'écran, ch. 13 : *Routine sélectionnée* et la synthèse D-633 ;
  - `DSF-PROGRAMMES-2026-11-23.md` ;
  - ch. 06.
- **Patch préparé, non appliqué** : `_bmad-output/PROG-ROUTINE-D727/integration-documentaire-d727.patch`. Il ajoute des annotations datées entre crochets et conserve le texte d'origine. Vérification : `git read-tree origin/docs/programmes-paliers-reconciliation-20261210` sur un index temporaire, puis `git apply --cached --check` : OK.
- **Frise : classe D.** Rien à documenter.
- **Ligne Paliers masquée sans répétition (classe A)** : D-715, déjà appliquée par la planification.

## Constats techniques

- « Palier N dans … » ne crée aucune règle. Le calcul (`RoutineLevelService.levelOutlook`) reprend la projection de la frise :
  - passage après N séances : créneaux non commencés d'ici le début du palier suivant (les séances manquées ne comptent pas, comme sur la frise) ;
  - autres modes : temps jusqu'à ce début, en semaines quand il tombe juste, en jours sinon.
- Accès direct depuis la carte :
  - la carte ouvre la fenêtre Paliers liée au brouillon du programme (`seedPendingRoutineLevels`) ;
  - sa coche valide dans le brouillon (D-716), sans écrire ;
  - au retour, les paliers rejoignent les modifications du programme ;
  - une routine dont seuls les paliers changent n'est pas réécrite (`draft: null` dans `ProgramRoutineChange` et `ProgramRoutineWrite`).

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : 0 erreur (avertissements déjà présents, aucun ajouté par ce lot).
- Jest `--maxWorkers=2`, fichiers couvrant directement les fichiers modifiés :
  - i18n : `hardcodedUserText`, `translationParity`, `index` ;
  - nouveaux tests : `routineCardPresentation.d727`, `levelOutlook.d727.persistence` ;
  - feuille et frise : `RoutineLevelsSheet`, `dayStrip.frise-jour`, `dayStrip.deload.d711`, `deloadLabels.recette2512`, `calendar.prog21` ;
  - programmes : `programs.perfBudget`, `programs.reactCompiler`, `routineLevels.persistence`, `cycleLevels.d711.persistence`, `cycleSchema.d719.persistence`, `ProgramDraft.refonteA`, `ProgramScreens`.

  Résultat : voir la section « Résultat final des tests » ci-dessous.
- Tests ajoutés :
  - textes de la carte (séances, rythme, séance, paliers) ;
  - calcul « Palier N dans … » en base réelle (séances, durée, manuel, dernier palier, sans palier) ;
  - « Choisir les paramètres » : titre seul, pas de coche, liste dépliée, Tours / Passages, « Valider » inactif puis matrice dans la même feuille, croix qui abandonne ;
  - bouton « + » effacé quand une routine est sélectionnée ;
  - ligne Paliers vers `create=1` sans palier, et vers la matrice avec paliers ;
  - parcours complet dans le brouillon du programme (rien n'est écrit avant « Enregistrer », routine non réécrite).
- Tests adaptés : appuis sur la carte remplacés par la ligne Planification ; textes de la carte ; géométrie de la frise.

## Hypothèses non démontrées / À clarifier

1. Passage « à la transition de phase » : la ligne grise donne le temps jusqu'au début de la phase (semaines ou jours), pas un nombre de séances.
2. Passage manuel : date inconnue, donc aucune ligne grise.
3. Avant le premier palier (aucun palier actif) : la ligne principale garde la synthèse existante (« 3 paliers »).
4. « +N » après deux noms de séances (« Séance A · Séance B · +1 ») ; les noms en double ne sont écrits qu'une fois.
5. Les réglages de format d'un circuit (autres que les tours) restent sous l'en-tête du circuit, avec retrait. Plusieurs circuits donnent plusieurs lignes « Nombre de tours », sans nom.
6. Le bouton « + » est effacé en fondu (règle des mouvements), et non retiré d'un coup.
7. Grille de la frise : 2 pt sous l'étiquette de palier de la dernière routine.

## À vérifier sur iPhone

- Routine à deux séances : noms des séances sous le nom.
- Ligne Paliers d'une routine avec paliers : la matrice s'ouvre directement.
- Ligne Paliers sans palier : « Choisir les paramètres », « Valider » inactif tant que rien n'est coché, puis la matrice glisse dans la même feuille.
- « Palier 3 dans N séances » exact.
- Bouton « + » absent tant qu'une routine est sélectionnée.
- Frise : numéros en 10,5, écart sous les initiales, barres de 26, pas de 46, fin de la grille.

## Fichiers modifiés

- Application :
  - `app/routine-levels.tsx` ;
  - `src/features/programs/{ProgramPlan.tsx, ProgramRoutineCard.tsx, ProgramService.ts, ProgramSheetScreen.tsx, RoutineLevelService.ts, RoutineLevelsSheet.tsx, programSheetRelay.ts, routineCardPresentation.ts (nouveau)}` ;
  - `src/shared/ui/KodjoIcon.tsx` ;
  - `assets/icons/{icon-planification.svg, icon-paliers.svg, icon-chevron-ouvrir.svg}` (nouveaux) ;
  - `src/shared/i18n/resources/{frPrograms.ts, enPrograms.ts}`.
- Tests :
  - `src/features/programs/__tests__/{levelOutlook.d727.persistence.test.ts, routineCardPresentation.d727.test.ts}` (nouveaux) ;
  - `RoutineLevelsSheet.test.tsx`, `ProgramDraft.refonteA.test.tsx`, `ProgramScreens.test.tsx`, `dayStrip.frise-jour.test.tsx`, `dayStrip.deload.d711.test.tsx` ;
  - `src/features/planning/__tests__/PlanningScreen.integration.test.tsx` (type seul).
- Documentation : `_bmad-output/PROG-ROUTINE-D727/integration-documentaire-d727.patch` (préparé) et ce rapport.

## Commit final et état Git

Le hash est communiqué dans le compte rendu de livraison : il dépend de ce fichier. État visé : arbre propre sur `feat/prog-routine-d727-20261229`, rien poussé, rien fusionné.

## Résultat final des tests

`npx jest --maxWorkers=2` sur les 17 fichiers de test de la section « Tests » : 358 réussis, 1 échec.

- L'échec : `hardcodedUserText`. Il signale des textes en français dans `src/features/programs/testing/programPerfWorld.ts` (lignes 69, 74, 151, 195).
- Ce fichier d'outil de test n'est pas touché par ce lot. L'échec existait avant ce lot et ne vient pas de lui.
- Aucun texte écrit en dur n'a été ajouté par ce lot.

Résultats des autres vérifications :

- `npx tsc --noEmit -p .` : OK.
- ESLint : 0 erreur.
