# 2026-12-26 — RECETTE-2612-PALIERS-REPOS

## Mission

Corriger deux lignes KO du cahier « Recette Programmes » (recette du 26/12/2026) :

- **r2512-repetition-jours**. Note de Hermann : « Si Répétition est sélectionné, "Grille des séances" est toujours sélectionné. "Grille des séances" ne peut pas être désélectionné si Répétition est sélectionné. "Grille des séances" peut être sélectionné seul, sans Répétition. »
- **cycles-repos-perso-v3**. Note de Hermann : « la roulette propose les deux unités et toutes les valeurs possible. »

Contexte :

- Branche : `fix/recette-2612-paliers-repos`, créée depuis `origin/integration/fortime-programmes-20261211` @ `7fa6290f5`.
- Worktree temporaire : `C:\Dev\KODJO-R2612-PAL`.
- Périmètre traité : les deux lignes, rien d'autre.

## Constats

- **« Grille des séances »** est le paramètre de Planification `weekdays`, c'est-à-dire la ligne « Jours » du tableau Paliers. Il est coché dans « Paramètres suivis » (`RoutineLevelsSheet`, `tracked-planning-weekdays`).
  - Le correctif du 25/12 (3c7d6900d, point I) cochait la Grille avec la Répétition, mais laissait chacune décochable seule.
  - Hermann demande maintenant que la Grille ne puisse pas être décochée tant que la Répétition est cochée.
- **Repos « Autre » en cycles de 10 jours.** Le parcours exact de la ligne a été rejoué en test (`ProgramStructureCard`) :
  1. « Ajouter un repos » ;
  2. Placement « Intégrés » (valeur par défaut) ;
  3. Fréquence « Autre ».

  Résultat : unité Jours seule, roulette 10, 20, 30… jours, avec le code actuel. Ce que Hermann voit (deux unités, toutes les valeurs) correspond exactement à la branche **non cyclique** du code (`isCycleSetting(setting) === false` : `UNITS` et `range(2, 365)`).
  - Aucun chemin du code n'a été trouvé qui retire les rôles de cycle des phases. J'ai vérifié : la création « Cycles », `changePeriodMode`, `balancedSetting`, `settingForDuration`, `togglePhases`, la lecture et l'écriture du réglage et l'ajout d'un cycle.
  - Il n'existe qu'un seul point d'entrée de la modale Repos, et il reçoit le réglage courant.

## Modifications

- `RoutineLevelsSheet.tsx` (« Paramètres suivis ») :
  - Répétition cochée : la Grille des séances est cochée, et sa case est désactivée (`disabled`, `accessibilityState.disabled`).
  - Répétition décochée : la Grille reste cochée et redevient décochable.
  - Grille seule : elle se coche et se décoche librement.
  - À l'ouverture, une Répétition suivie entraîne la Grille.
- `levelMatrixDraft.ts` (`planningTrackedOf`) : une Répétition suivie implique la Grille suivie, y compris pour un choix enregistré avant cette règle.
- Tests :
  - `RoutineLevelsSheet.test.tsx` : 3 attentes remplacées, annotées `[… — remplacé]`, et cas « Grille seule » ajouté.
  - `ProgramStructureCard.cycles.d711.test.tsx` : test du parcours exact « Ajouter un repos » → « Autre ».
- Documentation (classe B pour la règle de la Grille) :
  - annotations `[Remplacé le 26/12/2026 …]` dans `_bmad-output/recette-2512-paliers/spec-recette-2512-paliers.md` et dans le patch préparé du registre ;
  - nouvelle spec du lot : `_bmad-output/recette-2612-paliers-repos/spec-recette-2612-paliers-repos.md`.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - les paramètres d'élément de « Paramètres suivis » ;
  - le tableau Paliers ;
  - la persistance (`SqliteRoutineLevelRepository` n'est pas touché) ;
  - la modale Repos et ses roulettes natives (`@expo/ui`) : code applicatif non modifié.
- **CHANGE** : seulement le couplage Répétition → Grille des séances.
- **FORBIDDEN** :
  - remplacer la primitive de roulette ;
  - modifier les données enregistrées ;
  - fusionner dans l'intégration.

## Preuves et tests

Commandes lancées :

- `npx tsc --noEmit` ;
- `npx jest RoutineLevelsSheet.test.tsx ProgramStructureCard.cycles.d711.test.tsx --maxWorkers=2`.

Résultats : voir la section « Résultats ».

Patch du registre :

- `git apply --cached --check` sur un index temporaire de `f8dd2f340`, sa base : OK.
- Il ne s'applique pas à `8a200e84e`, la tête actuelle de la branche docs. C'était déjà le cas avant cette mission.

## Hypothèses non démontrées

**cycles-repos-perso-v3.** Sur l'iPhone, le programme testé n'est probablement pas vu comme « en cycles » : aucune de ses phases n'a le rôle charge/allégée. C'est le cas, par exemple, d'un programme dont les phases ont été créées ou recréées sans ces rôles. La cause n'est pas démontrée, car je n'ai pas accès à la base de l'iPhone.

Vérification ciblée proposée :

1. créer un **nouveau** programme « Cycles avec allègement » ;
2. passer la période en « Personnalisée » de 10 jours ;
3. refaire la ligne.

Si c'est OK, l'ancien programme n'avait pas les rôles de cycle. Si c'est KO, il faut une capture de l'écran Programme (phases) pour remonter le chemin.

## Non corrigé / hors périmètre

- Aspect visuel de la case Grille verrouillée : aucun style ajouté, la coche reste visible. Rien n'a été demandé à ce sujet.

## Vérifications sur iPhone

- Écran Paliers › « + Paramètre » : cocher Répétition. OK si la Grille des séances se coche et ne peut pas être décochée.
- Décocher Répétition. OK si la Grille reste cochée et se décoche ensuite seule.
- Repos « Autre » sur un nouveau programme Cycles de 10 jours, selon le parcours ci-dessus.

## Fichiers modifiés

- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/features/programs/levelMatrixDraft.ts`
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`
- `src/features/programs/__tests__/ProgramStructureCard.cycles.d711.test.tsx`
- `_bmad-output/recette-2512-paliers/spec-recette-2512-paliers.md`
- `_bmad-output/recette-2512-paliers/integration-documentaire-registre.patch`
- `_bmad-output/recette-2612-paliers-repos/spec-recette-2612-paliers-repos.md`
- ce rapport

## Résultats

- `npx tsc --noEmit` : 0 erreur.
- `ProgramStructureCard.cycles.d711.test.tsx` : PASS ; `RoutineLevelsSheet.test.tsx` : PASS — 58 tests réussis sur 58.
- Aucune autre suite lancée (consigne : seuls les fichiers de test qui couvrent les fichiers modifiés).

## Commit final et état Git

Commit sur `fix/recette-2612-paliers-repos`, poussé. Branche non fusionnée.
