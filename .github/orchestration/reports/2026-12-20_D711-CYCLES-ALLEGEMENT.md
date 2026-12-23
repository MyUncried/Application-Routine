# 2026-12-20 — D711-CYCLES-ALLEGEMENT

## Identifiant et objectif
D-711 — programme « Cycles avec allègement » : une seule routine sur tout le programme, des semaines allégées calculées (séries réduites ou pause), des paliers créés d'office, des cycles entiers ajoutés ou supprimés, et leur rendu sur la frise.

## Branche et commit de départ
- Branche : `programmes/lot-5-paliers-20261214` (worktree `C:\Dev\kodjo-programmes-lot2`).
- Départ : `75144f108`.
- Source normative : `origin/docs/programmes-paliers-reconciliation-20261210` @ `6738d3ce5` (registre ch. 07, D-711).
- Figma : PROG 18c, 18d, 18e et « P-Planifier une séance — Format en lignes, Semaines allégées », en lecture seule.

## Périmètre demandé
Mission D-711 de Hermann et décisions du 20/12/2026 :
- « + » / « Ajouter avant / après » ajoutent un cycle entier ;
- supprimer une charge supprime aussi son Allégée ;
- séries, tableaux et tours sont réduits.

Volets : planification préréglée et verrouillée ; ligne « Semaines allégées » ; paliers ; frise ; fiche de la routine ; tests ; recette ; rapport.

## Périmètre réellement traité
Tout le périmètre demandé. Le prérequis D-704 (renommage « Cycles avec allègement » / « Allégée N ») était déjà livré (`6e72d2a6d`).

## Inventaire PRESERVE / CHANGE / FORBIDDEN
Voir `_bmad-output/programmes-cycles-d711/spec-cycles.md`.

PRESERVE est démontré par les suites existantes, restées vertes :
- planification hors cycles ;
- paliers ;
- frise ;
- occurrences ;
- mutations D-703 ;
- application d'un palier.

Tous les changements sont conditionnés à un programme en cycles, c'est-à-dire un programme dont les phases portent `cycle`.

## Constats et modifications
- **Domaine**
  - Rôle des phases `PhaseSetting.cycle` (LOAD / DELOAD), posé par le format.
  - `deloadCycles.ts` : `addCycle`, `insertCycle`, `removeCycle`, `cycleRemovalCarries`, renumérotation, jours allégés.
  - `phaseMutations.removePhases`.
  - `Routine.deload` : réglage daté et jours allégés dérivés.
  - `reduceVolume` : séries identiques, lignes des tableaux variables, tours des circuits et des cycles, `max(1, ceil(n × (100 − p) / 100))`.
  - Occurrences : aucun créneau généré un jour allégé en Pause (sauf une occurrence commencée ou placée à la main).
- **Persistance** : migration 072 (`routines.deload_json`), version 72, lecture et écriture dans `SqliteRoutineRepository`.
- **Planification (PlanningScreen)**
  - Valeurs par défaut :
    - Début « Début de Charge 1 », ou aujourd'hui en cours de programme ;
    - Fin du programme ;
    - −50 %.
  - Verrous : Début (heure modifiable), Pendant et Fin.
  - Phrase grise sous la carte Répétition.
  - Ligne « Semaines allégées » : menu SwiftUI sur iOS, liste du système sur Android.
  - Aperçu « N paliers » et synthèse « ; semaines allégées : … ».
  - Paliers créés d'office après la création.
- **Paliers** : `createCycleLevels`, `extendCycleLevels` (appelé à l'enregistrement d'un programme en cycles), roulette limitée aux charges, rappel gris sous le tableau. Un cycle supprimé laisse son palier en « Non atteint », par la règle existante `clearVanishedPhases`.
- **Exécution et Agenda déplié** : réduction appliquée après le palier quand le créneau tombe un jour allégé (`deloadPercent`).
- **Fiche du programme** : « + », « Ajouter avant / après » et « Supprimer » agissent par cycle entier (reports D-703 en fin fixe).
- **Frise** :
  - séries réduites : trame de points, bords en pointillé, badge « −N % » ;
  - Pause : barre coupée en morceaux reliés par un pointillé à mi-hauteur, nom repris sur chaque morceau.
- **Fiche de la routine** : mention des semaines allégées.
- **Textes** : fr et en.

## Synchronisation code / documentation
- **Classe A** sur D-711 (registre @ `6738d3ce5`).
- **Classe C** pour les interprétations consignées dans la spec BMAD :
  - « Début de Charge 1 » affiché même pour la première phase, uniquement dans un programme en cycles ; ailleurs, la règle du 17/12 reste en vigueur ;
  - Pendant grisé avec sa durée (Figma) ;
  - cycle inséré en fin fixe ;
  - renumérotation des phases ;
  - suppression demandée sur une Allégée ;
  - paramètres suivis ;
  - « couleur de la routine » prise comme couleur du contour de la barre ;
  - solution de repli sur Android.
- **Classe D** pour le technique.
- Aucun document normatif n'a été modifié.

## Preuves et tests
- Nouveaux tests :

  | Suite | Résultat |
  |---|---|
  | `deloadVolume.d711` | 7/7 |
  | `deloadCycles.d711` | 8/8 |
  | `occurrencesDeload.d711` | 3/3 |
  | `cycleLevels.d711.persistence` (base SQLite réelle) | 4/4 |
  | `PlanningScreen.cycles.d711` | 2/2 |
  | `dayStrip.deload.d711` | 3/3 |
  | `ExecutionService.levels` (cas D-711 ajouté) | 5/5 |
  | `migration072.deload` | 1/1 |

- Suites de version passées de 71 à 72 : 48 suites, 264 tests, PASS.
- Passe ciblée finale (nouvelles suites et suites existantes des fichiers touchés) : 30 suites, 450 tests, PASS.
- `tsc --noEmit` : OK.
- eslint sur les fichiers touchés : aucune nouvelle erreur. Des erreurs `react-hooks` existaient déjà dans `ExecutionScreen.tsx` (l. 2167 et suivantes) et `ExecutionMediaFullscreen.tsx`, hors des lignes modifiées.
- La migration est testée par Jest seulement ; elle n'apparaît pas dans la recette iPhone.

## Hypothèses non démontrées
- Le rendu réel du menu SwiftUI « Semaines allégées », de la trame de points (motif SVG) et de la barre coupée n'est vérifié que par la structure des composants : vérification sur iPhone nécessaire.
- La date d'effet d'un changement de réglage est celle de l'horloge de l'appareil (`todayLocal`).

## Éléments non corrigés ou hors périmètre
- Erreurs eslint antérieures citées ci-dessus.
- Programmes « Cycles avec décharge » créés avant ce lot : sans marque de rôle, ils restent traités comme des programmes libres (interprétation C, aucune migration).

## Vérifications restant à faire sur iPhone
Cahier « Recette Programmes lot 2 », points 197 à 207 (version 1797777418-9eb1) :
- création verrouillée ;
- paliers d'office ;
- séries réduites ;
- Pause ;
- changement du réglage ;
- routine créée en cours de programme ;
- ajout et suppression d'un cycle ;
- frise, séries réduites et Pause ;
- fiche de la routine.

## Fichiers modifiés
Commit `98678a426`, 86 fichiers.
- Domaine : `Routine.ts`, `levelApplication.ts`, `occurrences.ts`, `ProgramStructure.ts`, `phaseMutations.ts`, `programFormats.ts`, `deloadCycles.ts` (nouveau).
- Persistance : `migration072.ts` (nouveau), `migrateDatabase.ts`, `constants.ts`, `SqliteRoutineRepository.ts`.
- Écrans et services :
  - planification : `PlanningScreen.tsx`, `PlanningService.ts`, `planningDraft.ts`, `planningSummary.ts`, `CalendarWeekScreen.tsx` ;
  - exécution : `ExecutionScreen.tsx`, `ExecutionService.ts` ;
  - programmes : `ProgramPlan.tsx`, `programPlanModel.ts`, `dayStripLayout.ts`, `ProgramService.ts`, `ProgramSheetScreen.tsx`, `RoutineLevelService.ts`, `RoutineLevelsSheet.tsx`.
- Textes : `frPlanning.ts`, `enPlanning.ts`, `frPrograms.ts`, `enPrograms.ts`.
- Spec : `_bmad-output/programmes-cycles-d711/spec-cycles.md`.
- Tests : 8 suites nouvelles ou complétées ; 48 suites de version (71 → 72).

## Commit final et état Git
- Code : `98678a426`, poussé sur `origin/programmes/lot-5-paliers-20261214`.
- Rapport : commit documentaire rattaché au code `98678a426` (voir le message de commit).
- Aucune fusion, aucun rebase, aucun force-push.
