# 2026-12-28 — PROGRAMMES-DEMONSTRATION

## Objectif

Outil de développement « Créer un programme de démonstration », pour évaluer le « Tableau de bord d'un programme » sur des données réalistes. Demande de Hermann (28/12/2026), citée textuellement :

> « Oui, mais alors crée trois programmes déjà terminés : - Un programme de marathon de 16 semaines - un programme cycle de 12 semaines - un programme reprise de 6 semaines. Et un programme libre pas encore terminé, de 8 semaines, déroulé depuis 5 semaines. Tu peux créer tout ce dont tu as besoin, mouvement, séances, routines, paliers, et t'inspirer de véritables programmes ou de programmes réalistes »

Proposition acceptée : un bouton dans le Profil, visible seulement dans Routine BMAD (variante de développement), jamais en production. Les données existantes ne sont pas modifiées.

## Branche et commit de départ

- Branche : `feat/programmes-demonstration`, dans le worktree `C:\Dev\KODJO-DEMO`.
- Départ : `origin/integration/fortime-programmes-20261211` @ `1716c0236`.
- Aucun push, aucune fusion.

## Périmètre

- **Demandé** : un générateur de 4 programmes (marathon 16 semaines, cycle 12, reprise 6, libre 8 déroulé depuis 5) avec leur historique ; un bouton dans le Profil pour la variante de développement ; des libellés fr/en ; des tests ; ce rapport.
- **Traité** : tout le périmètre demandé, sans migration et sans changement de comportement existant.

## PRESERVE / CHANGE / FORBIDDEN

| | Élément | Vérification |
|---|---|---|
| PRESERVE | Profil en production et hors `__DEV__` : aucun nouvel élément | test `ProfileScreen.demoPrograms` (absent) + `isDemoProgramsAvailable(…, "com.ankusha.kodjo")` est faux |
| PRESERVE | Données existantes : aucune ligne modifiée ; un mouvement de même nom est réutilisé tel quel | test « mouvement existant réutilisé tel quel », « second appui … sans modifier le premier » |
| PRESERVE | Services, dépôts, schéma (aucune migration), moteur d'exécution, tableau de bord | aucun de ces fichiers n'est modifié (`git diff --stat` : seulement `ProfileScreen.tsx`, `fr.ts`, `enScreensMovement.ts`) |
| PRESERVE | Tests existants du Profil | `src/features/preferences` est vert (fichier `ProfileScreen.test.tsx` inchangé) |
| CHANGE | Profil (variante de développement) : groupe « Développement », ligne « Créer un programme de démonstration » et message de fin bref | nouveau test `ProfileScreen.demoPrograms.test.tsx` |
| CHANGE | Nouveaux modules : `demoPrograms.ts` (contenu), `createDemoPrograms.ts` (écriture), `runDemoPrograms.ts` (base de l'iPhone), `demoAvailability.ts` | `demoPrograms.test.ts` |
| FORBIDDEN | Migration, SQL d'écriture ad hoc, modification d'un programme ou d'une séance existants, bouton en production, push, fusion | respecté |

## Analyse historique

Il ne s'agit ni d'un échec ni d'une régression : c'est un nouvel outil de développement. Le précédent le plus proche est l'export de la base du menu développeur (`src/shared/utils/devDatabaseExport.ts`) : connexion dédiée `openDatabaseAsync(DATABASE_NAME, { useNewConnection: true })`. Le monde de test `programPerfWorld.ts` sert de modèle d'écriture : `ProgramService.commitEdit`, `PlanningService.createRoutine`, schéma des cycles `startCycleSchema` + `saveMatrix`.

## Interprétation

Les formats viennent de D-704 (`programFormats.ts`). Chaque mot de Hermann est relié à un format existant, sans en créer de nouveau.

| Mot de Hermann | Format | Phases |
|---|---|---|
| marathon | « Objectif date » (TARGET_DATE) | Base / Développement / Affûtage ; course le dernier dimanche |
| cycle | « Cycles avec allègement » (DELOAD) | 3 cycles de 3 semaines de charge + 1 semaine allégée à 40 % (Charge 1, Allégée 1, …). Paliers D-719 : un palier par charge, objectif et charge suivis, environ +10 % par palier (ex. squat 8 × 40 kg → 9 × 44 → 10 × 48) |
| reprise | « Reprise » (RECOVERY) | Mobilité / Renforcement / Retour au sport |
| libre | « Libre » (FREE) | sans phase |

## Contenu créé à chaque appui

- **Socle** : 20 mouvements, réutilisés s'ils existent déjà par leur nom (catégories, zones, matériel, spécialités renseignés). 16 séances, renommées « (2) »… si le nom est déjà pris. 21 routines, 9 paliers et environ 140 exécutions.
- **Historique** : il passe par le vrai moteur d'exécution (début et fin réels, de 10 minutes avant à 30 minutes après le créneau) et par `finalizeExecution` (ressenti, distance GPS des séries courues, à l'allure de la séance ±4 %). Les paliers sont appliqués au lancement et la semaine allégée réduit le volume.
- **Chronologie** (relative à l'appui, sans chevauchement), pour un appui le lundi 28/12/2026 :

| Programme | Dates | Créneaux | Terminées | Partielles | Interrompues | Manquées | À venir |
|---|---|---|---|---|---|---|---|
| Marathon — 16 semaines | 16/02 → 07/06 | 76 | 67 | 4 | 1 | 4 | 0 |
| Cycle de renforcement — 12 semaines | 22/06 → 13/09 | 36 | 32 | 1 | 2 | 1 | 0 |
| Reprise — 6 semaines | 05/10 → 15/11 | 18 | 12 | 3 | 1 | 2 | 0 |
| Programme libre — 8 semaines | 23/11 → 17/01/2027 | 32 | 15 | 1 | 0 | 3 | 12 |

La répartition entre terminées, partielles, interrompues et manquées dépend des identifiants : elle varie légèrement d'un appui à l'autre, avec 7 % de manquées, 8 % de partielles et 3 % d'abandons en moyenne.

**Programme libre.** En plus des créneaux ordinaires :

- une manquée encore rattrapable : le dernier créneau passé, « Mobilité douce » du dimanche 27/12, rattrapable jusqu'au prochain créneau ;
- une manquée de la semaine 3, replanifiée (D-721) puis réalisée ;
- une manquée de la semaine 4, replanifiée demain à 12 h 30 et pas encore faite ;
- les créneaux des semaines 6 à 8, à venir.

**Tableau de bord du programme libre** (valeurs du test, base en mémoire, le 28/12/2026 à 14 h) :

- Semaine 6 / 8.
- Séances 15 / 32, dont 4 manquées :
  - « Sortie longue 1 h 15 » du 05/12 (23 j) ;
  - « Mobilité douce » du 06/12 (22 j) ;
  - « Force — bas du corps » du 10/12 (18 j) ;
  - « Force — bas du corps » du 17/12 (11 j), celle qui est replanifiée et pas encore faite.
- Durée cumulée 10,4 h ; cette semaine 0 min (lundi, rien de fait encore). Distance 84 km.
- Cumul par catégorie : Cardio 9/16, Renforcement 3/8, Respiration 3/8, Mobilité 3/8, Étirements 3/8.
- Écart à la courbe prévue : 5.

## Classement documentaire (synchronisation code / documentation)

Classe **D — technique** : outil de développement invisible en production, sans règle métier ni contrat nouveaux. Aucun document à mettre à jour (aucun (D)). Libellés ajoutés aux catalogues fr/en (`screens.profile.demo`).

## Tests et résultats

| Vérification | Résultat |
|---|---|
| `npx tsc --noEmit -p .` | PASS (aucune sortie) |
| ESLint sur les fichiers créés et modifiés | PASS (aucune sortie) |
| `rc.js` (React Compiler) sur `ProfileScreen.tsx` | `ok: 1 ProfileScreen`, identique à la version de départ |
| `jest src/features/programs/__tests__/demoPrograms.test.ts` (14 tests) | PASS |
| `jest src/features/preferences/__tests__/ProfileScreen.demoPrograms.test.tsx` (3 tests) | PASS |
| `jest src/features/preferences src/shared/i18n src/features/programs --maxWorkers=2` | 757 / 759 ; échecs préexistants listés seulement : `ProgramCreationAbandon`, `hardcodedUserText` (`programPerfWorld.ts` seulement ; aucun de mes fichiers) |
| `jest src/features/planning --maxWorkers=2` | 409 / 412 (1 ignoré) ; 2 échecs dans `CalendarWeekScreen.integration` sous charge, qui passe seul (46 / 46) : instabilité de durée, aucun fichier de planification modifié |

Les tests du générateur, sur une vraie base SQLite en mémoire, vérifient :

- les 4 programmes, leurs formats, leurs durées et leurs phases ;
- la chronologie, les statuts (3 terminés, le libre en cours) et les paliers du cycle ;
- les nombres enregistrés égaux au rapport, les vraies durées (course de 3 h 50 environ) et les distances ;
- la manquée rattrapable ;
- la replanifiée réalisée (absente des manquées) et la replanifiée à venir (toujours manquée) ;
- les valeurs du tableau de bord ;
- la réutilisation d'un mouvement existant et un second appui qui ne modifie pas le premier ;
- la disponibilité du bouton.

## Vérifications restant à faire sur iPhone (Routine BMAD)

- OK si le Profil de Routine BMAD montre, en bas, le groupe « Développement » avec « Créer un programme de démonstration ».
- OK si un appui affiche « En cours… » puis le message « Programmes de démonstration créés », qui s'efface seul.
- OK si Programmes montre, dans « Terminés », Marathon — 16 semaines, Cycle de renforcement — 12 semaines et Reprise — 6 semaines, et en cours « Programme libre — 8 semaines » (semaine 6 / 8).
- OK si le Tableau de bord du programme libre montre des séances faites et manquées, une durée, une distance et des répartitions non vides.
- OK si un second appui ajoute un nouveau jeu complet sans changer le premier ni les séances existantes.
- Temps d'écriture : 1,5 s en test. Sur iPhone, il reste à mesurer (base réelle plus lente).

## Limites

- La répartition des statuts varie d'un appui à l'autre (identifiants aléatoires).
- Un effort en durée ne dépasse pas 59 min (bornes des paramètres) : les sorties longues et la course sont des blocs enchaînés sans pause (course : 4 × 57 min 30).
- Les séances créées apparaissent dans le catalogue des séances : elles sont nécessaires aux programmes.

## Fichiers

Créés :

- `src/domain/programs/demoPrograms.ts`
- `src/features/programs/demo/createDemoPrograms.ts`
- `src/features/programs/demo/runDemoPrograms.ts`
- `src/features/programs/demo/demoAvailability.ts`
- `src/features/programs/__tests__/demoPrograms.test.ts`
- `src/features/preferences/__tests__/ProfileScreen.demoPrograms.test.tsx`
- ce rapport

Modifiés :

- `src/features/preferences/ProfileScreen.tsx`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/enScreensMovement.ts`

## Commit final et état Git

Commit sur `feat/programmes-demonstration` (hash communiqué dans le compte rendu). Arbre propre après commit, non poussé.
